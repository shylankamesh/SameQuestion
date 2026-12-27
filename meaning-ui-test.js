const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const nodes={}
function element(){return {children:[],replaceChildren(){this.children=[]},append(...children){this.children.push(...children)}}}
const document={createElement:element,getElementById:id=>nodes[id]??=element()}
const requests=[]
const ctx=vm.createContext({document,structuredClone,Option:class{},location:{protocol:'http:'},fetch:async(url,opts)=>{
 const input=JSON.parse(opts.body)
 requests.push([url,input])
 assert(!('key' in input||'tkey' in input||'reason' in input))
 return {ok:true,json:async()=>url==='/review-config'?{enabled:true,model:'mock'}:require('./meaning-smoke.json')[0]}
}})
for(const f of ['examples.js','audit.js','solver.js','index.html']){
 const s=fs.readFileSync(f,'utf8')
 vm.runInContext(f.endsWith('html')?s.split('<script>')[1].split('</script>')[0]:s,ctx)
}
;(async()=>{
 await nodes.localReview.onclick()
 assert.equal(requests.length,1)
 assert.equal(requests[0][0],'/review-local')
 assert(!nodes.meaningResult.children.some(n=>n.textContent?.includes('Proposed replacement')))
 nodes.cloudPanel.open=true;await nodes.cloudPanel.ontoggle()
 await nodes.cloudReview.onclick();assert.equal(requests.length,2)
 nodes.consent.checked=true;nodes.consent.onchange()
 nodes.ta.value+=' ';nodes.ta.oninput()
 await nodes.cloudReview.onclick();assert.equal(requests.length,2)
 assert.equal(nodes.consent.checked,false)
 nodes.consent.checked=true;nodes.consent.onchange()
 await nodes.cloudReview.onclick();assert.equal(requests.length,3)
 assert.equal(requests[2][0],'/review-cloud')
 assert.equal(nodes.consent.checked,false)
 await nodes.cloudReview.onclick();assert.equal(requests.length,3)
 assert.equal(requests[2][1].approve,true)
 console.log('Preview and one-time consent, edit invalidation and evidence display passed')
})()
