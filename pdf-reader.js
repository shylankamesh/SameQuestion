const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url')
const dep=require
async function extract(bytes,lang,force,range=""){
 const pdf=await import(pathToFileURL(dep.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href)
 const {createCanvas}=dep('@napi-rs/canvas')
 const task=pdf.getDocument({data:new Uint8Array(bytes),wasmUrl:path.dirname(dep.resolve('pdfjs-dist/package.json')).replaceAll('\\','/')+'/wasm/',isEvalSupported:false,useSystemFonts:true,disableFontFace:true,maxImageSize:25000000});const doc=await task.promise
 let worker
 const pages=[]
 try{
 const bounds=range?range.split('-').map(Number):[1,doc.numPages]
 const start=bounds[0],end=bounds[1]??start
 if(bounds.length>2||![start,end].every(Number.isInteger)||start<1||end<start||end>doc.numPages||end-start>=30)throw Error('Select up to 30 consecutive pages. This file has '+doc.numPages+' pages.')
 for(let i=start;i<=end;i++){
 const page=await doc.getPage(i)
 const content=await page.getTextContent()
 let text='',prev
 for(const item of content.items){
 if(!item.str)continue
 const y=item.transform[5]
 text+=prev!==undefined&&Math.abs(y-prev)>Math.max(3,item.height*.5)?'\n':' '
 text+=item.str;prev=y
 }
 text=text.trim()
 let method='text',confidence=null
 if(force||text.length<18||text.includes('�')||(lang==='tam'&&!/[\u0B80-\u0BFF]/.test(text))){
 if(!worker){
 const languages=lang==='tam'?['tam','eng']:['eng']
 const langPath=path.join(path.dirname(dep.resolve('tesseract.js/package.json')),'..','.samequestion-ocr')
 fs.mkdirSync(langPath,{recursive:true})
 for(const code of languages){
 const name=code+'.traineddata.gz'
 fs.copyFileSync(path.join(dep('@tesseract.js-data/'+code).langPath,name),path.join(langPath,name))
 }
 worker=await dep('tesseract.js').createWorker(languages,1,{cacheMethod:'none',langPath})
 }
 const v=page.getViewport({scale:1})
 const viewport=page.getViewport({scale:Math.min(3,3200/Math.max(v.width,v.height))})
 const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 const result=await worker.recognize(canvas.toBuffer('image/png'))
 text=result.data.text.trim();confidence=result.data.confidence;method='OCR'
 canvas.width=canvas.height=1
 }
 pages.push({page:i,method,confidence,text});page.cleanup()
 }
 return pages
 }finally{if(worker)await worker.terminate();await task.destroy()}
}
if(require.main===module)process.once('message',async({data,lang,force,range})=>{
 try{const pages=await extract(Buffer.from(data,'base64'),lang,force,range);process.send({pages},()=>process.exit(0))}
 catch(e){process.send({error:e.message.slice(0,200)},()=>process.exit(1))}
})
module.exports=extract




