const audit=require('./audit'),qs=require('./examples'),assert=require('node:assert/strict')
for(const q of qs){
 const r=audit(q)
 console.log(q.id,r.issues.map(i=>i.msg).join(' / ')||r.notes.join(' / '))
 assert.equal(r.issues.length>0,q.id<=8)
}
assert.match(audit(qs[6]).issues[0].msg,/A and B/)
assert.match(audit(qs[9]).notes[0],/Equivalent/)
for(const [patch,pattern] of [[{tkey:'B'},/Expected Tamil key A/],[{b:['7','7','5']},/duplicate/],[{tkey:'Z'},/invalid key/],[{b:['7','5']},/counts/],[{ta:'3 × 4'},/symbols/]]){
 assert(audit({...qs[8],...patch}).issues.some(i=>pattern.test(i.msg)))
}
const {localCheck,compareSets}=require('./solver'),judge=require('./server')
assert.deepEqual(localCheck(qs[0]).english,['B · 3'])
assert.deepEqual(localCheck(qs[0]).tamil,['A · 2','C · 4'])
assert.match(localCheck(qs[1]).status,/changed/)
assert.match(localCheck(qs[8]).status,/sets match/)
assert.deepEqual(localCheck({...qs[8],key:'A',tkey:'C'}),localCheck(qs[8]))
assert.match(localCheck(qs[4]).status,/changed/)
assert.match(compareSets(qs[8],['ambiguous'],[]).status,/Uncertain/)
async function verify(){
 const mock=async(url,{body})=>{
 const {prompt}=JSON.parse(body)
 assert.deepEqual(JSON.parse(prompt.split('Input: ')[1]),{stem:'English only',options:{A:'yes',B:'no'}})
 return {ok:true,json:async()=>({response:JSON.stringify({answers:['A']})})}
 }
 assert.deepEqual(await judge('English only',['yes','no'],'mock',mock),['supported','contradicted'])
 await assert.rejects(judge('test',['a','b'],'mock',async()=>({ok:true,json:async()=>({response:'{"states":["bad"]}'})})),/Invalid/)
 console.log('Solver and mock model checks passed')
}
verify().catch(e=>{console.error(e);process.exitCode=1})
async function checkOrder(){
 const {reviewedSolve,mathSolve}=require('./solver')
 const yes='supported',no='contradicted'
 const stable=await reviewedSolve({...qs[10],en:'Choose a number',ta:'தேர்ந்தெடு'},async({a,b})=>({left:a.map(n=>n==='3'?yes:no),right:b.map(n=>n==='3'?yes:no)}))
 assert.equal(stable.method,'two passes')
 const unstable=await reviewedSolve({...qs[10],en:'Choose a number',ta:'தேர்ந்தெடு'},async()=>({left:[yes,no,no],right:[yes,no,no]}))
 assert.equal(unstable.method,'review')
 assert.equal(unstable.english,undefined)
 assert.deepEqual(mathSolve('Convert 72 km/h to m/s.',['20','10']),[yes,no])
 assert.deepEqual(mathSolve('Half-life is 3 days. What fraction remains after 9 days?',['1/4','1/8']),[no,yes])
 assert.deepEqual(mathSolve('How many grams are in 2.5 kg?',['2500','250']),[yes,no])
 console.log('Order and additional numerical checks passed')
}
checkOrder().catch(e=>{console.error(e);process.exitCode=1})
async function validateLabels(){
 const reply=answers=>async()=>({ok:true,json:async()=>({response:JSON.stringify({answers})})})
 for(const [labels,expected] of [[['C','A'],['supported','contradicted','supported']],[['NONE'],Array(3).fill('contradicted')],[['?'],Array(3).fill('ambiguous')],[['B','B'],Array(3).fill('ambiguous')]]){
 assert.deepEqual(await judge('test',['m','n','o'],'mock',reply(labels)),expected)
 }
 await assert.rejects(judge('test',['m','n'],'mock',reply(['Z'])),/Invalid/)
 console.log('Label validation passed')
}
validateLabels().catch(e=>{console.error(e);process.exitCode=1})
const {mathSolve:math}=require('./solver')
for(const [stem,opts,idx] of [
 ['The ratio of two numbers is 6 : 10 and H.C.F is 2. Their L.C.M is',['60','30','10'],1],
 ['If a : b = 2 : 5 and b : c = 3 : 7, then find the ratio between a and c',['6:35','2:7'],0],
 ['Find the simple interest on Rs. 12,000 at 5% per annum for 6 months.',['500','600','300'],2],
 ['ரூ. 12,000க்கு 6 மாதங்களுக்கு 5% வருட வட்டி விகிதத்தில் தனி வட்டி காண்க.',['300','500'],0]
])assert.equal(math(stem,opts).indexOf('supported'),idx)
assert.equal(math('Divide Rs. 221 between A and B, so that the amount of A at the end of 2 years is equal to the amount of B at the end of 4 years, compound interest being at 10% per annum.',['121, 100','100, 121'])[0],'supported')
assert.equal(math('A number x is divisible by 7. When this number is divided by 2, 3, 4 it leaves a remainder 1 in each case. The least value of x is',['13','49'])[1],'supported')
const {incompletePair}=require('./solver')
assert.match(incompletePair({...qs[0],ta:'தமிழ் '.repeat(25)+'. '.repeat(20)}),/cut off/)
assert.equal(incompletePair({...qs[0],en:'Fill in the blank ...'}),'')
assert.match(incompletePair({...qs[0],b:['1 kg','1000 g','2 kg']}),/duplicate/)
assert(require('./translator').warnings(['5 + 4'],['5 × 4']).some(s=>s.includes('symbols')))
