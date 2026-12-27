async function align(req,send){
 try{
 let raw=''
 for await(const chunk of req){raw+=chunk.toString('latin1');if(raw.length>12000)return send(413,'Too large')}
 const {a,b}=JSON.parse(Buffer.from(raw,'latin1').toString())
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length||a.length<2||a.length>26||![...a,...b].every(x=>typeof x==='string'&&x.trim()&&x.length<=300))return send(400,'Check option counts and lengths.')
 const model='qwen3-embedding:0.6b'
 const response=await fetch('http://127.0.0.1:11434/api/embed',{method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),headers:{'Content-Type':'application/json'},body:JSON.stringify({model,input:[...a,...b],truncate:false})})
 if(!response.ok)throw Error()
 const {embeddings:v}=await response.json()
 if(v.length!==2*a.length)throw Error()
 const scores=a.map((_,i)=>b.map((_,j)=>v[i].reduce((s,x,k)=>s+x*v[a.length+j][k],0)))
 let back=null
 if(b.some(x=>/[\u0b80-\u0bff]/.test(x)))try{back=await require('./translator').translate(b)}catch{}
 send(200,JSON.stringify({model,scores,back}),'application/json')
 }catch{send(502,'Local embeddings unavailable. Check Ollama and qwen3-embedding:0.6b.')}
}
module.exports=align
