const cp=require('node:child_process'),readline=require('node:readline'),path=require('node:path')
let proc,queue=[],idle
function translate(texts){
 return new Promise((resolve,reject)=>{
 if(queue.length>=6)return reject(Error('Translation queue full'))
 if(!proc){
 const env={...process.env};delete env.OPENAI_API_KEY
 const child=cp.spawn('python',['-X','utf8',path.join(__dirname,'translate.py')],{env,stdio:['pipe','pipe','inherit'],windowsHide:true})
 proc=child
 const fail=()=>{if(proc!==child)return;proc=null;for(const job of queue.splice(0))job.reject(Error('Local translator unavailable'))}
 child.once('exit',fail);child.once('error',fail);child.stdin.on('error',fail)
 readline.createInterface({input:child.stdout}).on('line',line=>{
 if(child!==proc)return
 const job=queue.shift();if(!job)return
 try{
 const data=JSON.parse(line)
 if(!Array.isArray(data.texts)||data.texts.length!==job.size||data.texts.some(x=>typeof x!=='string'||!x.trim()))throw Error(data.error||'Incomplete translation')
 job.resolve(data.texts)
 }catch(e){job.reject(e)}
 if(!queue.length)idle=setTimeout(()=>{if(proc===child&&!queue.length){proc=null;child.stdin.end()}},60000).unref()
 })
 }
 clearTimeout(idle)
 const child=proc,timer=setTimeout(()=>{if(proc===child)child.kill()},180000)
 queue.push({size:texts.length,resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}})
 child.stdin.write(JSON.stringify(texts)+'\n')
 })
}
function warnings(src,dst){
 const flags=[]
 src.forEach((s,i)=>{
 const label=i?'Choice '+String.fromCharCode(64+i):'Stem'
 const nums=x=>(x.match(/\d+(?:\.\d+)?/g)||[]).sort().join(',')
 const signs=v=>(v.normalize('NFKC').replace(/[−–]/g,'-').match(/[±÷×%≤≥≠=<>+]/g)||[]).sort().join('')
 if(signs(s)!==signs(dst[i]))flags.push(label+' · math symbols changed')
 if(s.trim().length>100&&dst[i].length<s.trim().length*.22)flags.push(label+' · possible omitted passage')
 if(/(?:\.\s*){12,}/.test(s))flags.push(label+' · long gaps in the input')
 if(nums(s)!==nums(dst[i]))flags.push(label+' · numbers changed')
 if(/[\u0b80-\u0bff]/.test(dst[i])||dst[i].includes('<unk>'))flags.push(label+' · incomplete translation')
 if(/அல்ல(?!து)|இல்லை|தவிர|தவறான|கிடையாது|வில்லை/.test(s)!==/\b(not|except|no|false|incorrect|never|excluding|wrong)\b|n't/i.test(dst[i]))flags.push(label+' · verify negation')
 })
 if(new Set(dst.slice(1).map(s=>s.trim().toLowerCase())).size!==dst.length-1)flags.push('Duplicate translated options')
 return flags
}
module.exports={translate,warnings,close:()=>proc?.stdin.end()}
