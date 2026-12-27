const {fork}=require('node:child_process')
const path=require('node:path')
let busy=false
module.exports=async(req,send)=>{
 if(busy)return send(429,'Another PDF is being processed. Try again shortly.')
 if(req.headers['content-type']!=='application/pdf')return send(415,'Select a PDF.')
 const chunks=[];let size=0
 try{
 for await(const chunk of req){size+=chunk.length;if(size>60000000)return send(413,'Maximum PDF size is 60 MB.');chunks.push(chunk)}
 const data=Buffer.concat(chunks)
 if(!data.subarray(0,1024).includes('%PDF-'))return send(400,'Invalid PDF header.')
 if(busy)return send(429,'Another PDF is being processed.')
 busy=true
 try{
 const result=await new Promise((resolve,reject)=>{
 const env={...process.env};delete env.OPENAI_API_KEY
 const child=fork(path.join(__dirname,'pdf-reader.js'),[],{env,execArgv:['--max-old-space-size=768']})
 const timer=setTimeout(()=>{child.kill();reject(Error('PDF processing timed out. Split the paper into smaller files.'))},240000)
 child.once('message',v=>{clearTimeout(timer);resolve(v)})
 child.once('error',reject)
 child.once('exit',()=>{clearTimeout(timer);reject(Error('Could not process this PDF.'))})
 child.send({range:req.headers['x-pages']||'',data:data.toString('base64'),lang:req.headers['x-language']==='tam'?'tam':'eng',force:req.headers['x-ocr']==='yes'})
 })
 if(result.error)return send(422,result.error)
 return send(200,JSON.stringify(result),'application/json')
 }finally{busy=false}
 }catch(e){send(422,e.message)}
}
