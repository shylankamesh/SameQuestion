const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const nodes={}
const element=()=>({style:{},children:[],replaceChildren(...c){this.children=c},append(...c){this.children.push(...c)}})
const document={getElementById:id=>nodes[id]??=element(),createElement:element}
const ctx=vm.createContext({document,structuredClone,Option:class{},location:{protocol:'http:'}})
for(const f of ['examples.js','audit.js','solver.js','index.html']){
 const s=fs.readFileSync(f,'utf8')
 vm.runInContext(f.endsWith('html')?s.split('<script>')[1].split('</script>')[0]:s,ctx)
}
assert.equal(nodes.queue.children.length,11)
nodes.flagged.onclick();assert.equal(nodes.queue.children.length,8)
nodes.next.onclick();assert.equal(nodes.qtitle.textContent,'Question 02')
nodes.search.value='mass';nodes.search.oninput();assert.equal(nodes.queue.children.length,1)
nodes.queue.children[0].onclick();assert.equal(nodes.qtitle.textContent,'Question 06')
assert(nodes.next.disabled)
nodes.add.onclick();assert.equal(nodes.editora.hidden,false)
nodes.a.value='one\ntwo\nthree';nodes.a.oninput();assert.equal(nodes.editora.hidden,false)
nodes.edita.onclick();assert.equal(nodes.editora.hidden,true)
nodes.lista.children[1].onclick();assert.equal(nodes.key.value,'B')
nodes.decision.value='Confirm issue';nodes.decision.oninput();assert.equal(nodes.progressLabel.textContent,'1 of 12 reviewed')
console.log('Queue, filter, navigation, new pair, answer selection and progress passed')
