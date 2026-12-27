const assert=require('node:assert/strict'),audit=require('./audit')
const {compareSets,compareAI,pairChoices,reviewedSolve,localCheck}=require('./solver')
const yes='supported',no='contradicted'
const pick=(n,...on)=>Array.from({length:n},(_,i)=>on.includes(i)?yes:no)
const q={en:'Which planet is closest to the Sun?',ta:'சூரியனுக்கு மிக அருகில் உள்ள கோள் எது?',a:['Alpha','Beta','Gamma'],b:['பீட்டா','ஆல்ஃபா','காமா'],key:'B',tkey:'A'}
// Worded choices need a match before their answers can be compared.
assert.equal(pairChoices(q),null)
assert.match(compareSets(q,pick(3,1),pick(3,0)).status,/verify option alignment/)
const confirmed={...q,optionMap:[1,0,2]}
assert.equal(pairChoices(confirmed).source,'confirmed')
assert.match(compareSets(confirmed,pick(3,1),pick(3,0)).status,/sets match/)
assert.match(compareAI(confirmed,pick(3,1),pick(3,1)).status,/AI answers differ/)
assert.equal(compareSets({...q,alignment:{map:[1,0,2]}},pick(3,1),pick(3,0)).matching,'suggested')
// Incomplete or invalid matches are ignored, and exact matches cannot be overridden.
for(const map of [[1,-1,2],[1,1,2],[1,0],[1,0,3],'102'])assert.equal(pairChoices({...q,optionMap:map}),null)
const exact={...q,a:['1','2','3'],b:['2','1','3']}
assert.deepEqual(pairChoices({...exact,optionMap:[0,1,2]}),{map:[1,0,2],source:'exact'})
assert.equal(pairChoices({...q,a:['1','Beta','Gamma'],b:['பீட்டா','1','காமா'],optionMap:[0,1,2]}),null)
assert.match(localCheck(require('./examples')[0]).status,/^Answer set changed/)
// A confirmed match exposes a broken combined option and a wrong key.
const water={en:'Which elements make up water?',ta:'நீரை உருவாக்கும் தனிமங்கள் எவை?',a:['Hydrogen','Nitrogen','Oxygen','Both A and C'],b:['நைட்ரஜன்','ஹைட்ரஜன்','ஆக்சிஜன்','A மற்றும் C இரண்டும்'],key:'D',tkey:'D',optionMap:[1,0,2,3]}
assert(audit(water).issues.some(i=>i.level==='Critical'&&i.msg.includes('refer to B and C')))
assert(!audit(confirmed).issues.some(i=>i.msg.includes('aligned uniquely')))
assert(audit({...confirmed,tkey:'B'}).issues.some(i=>i.msg.includes('Expected Tamil key A')))
;(async()=>{
 const send=async({a,b})=>({left:a.map(x=>x==='Beta'?yes:no),right:b.map(x=>x==='பீட்டா'?yes:no)})
 assert.match((await reviewedSolve({...confirmed,model:'mock'},send)).status,/sets match/)
 console.log('Option matching and answer comparison checks passed')
})().catch(e=>{console.error(e);process.exitCode=1})
