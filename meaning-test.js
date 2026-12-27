const assert=require('node:assert/strict'),audit=require('./audit'),qs=require('./examples')
const {compare,verify,pairOnly}=require('./meaning')
const {en,ta,a,b}=qs[0],input={en,ta,a,b,key:'SECRET_KEY',reason:'SECRET_NOTES',approve:true}
const output={verdict:'changed',english:'not',tamil:ta,reason:'Negation omitted',draft:'எது இரட்டைப்படை எண் அல்ல?'}
let calls=0
async function mock(url,req){
 calls++;assert.equal(url,'https://api.openai.com/v1/responses')
 const packet=JSON.parse(req.body)
 assert.equal(packet.store,false)
 assert.deepEqual(JSON.parse(packet.input),{en,ta,a,b})
 assert(!req.body.includes('SECRET'))
 return {ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(output)}]}]})}
}
;(async()=>{
 await assert.rejects(compare({...input,approve:false},true,mock,'test'))
 await assert.rejects(compare(input,true,mock,''))
 assert.equal(calls,0)
 assert.equal((await compare(input,true,mock,'test')).verdict,'changed')
 assert.equal(calls,1)
 assert.equal(verify(input,{...output,tamil:'unmatched'}).verdict,'uncertain')
 assert.throws(()=>pairOnly({...input,a:[]}))
 const cases=[
 ['At least 5','அதிகபட்சம் 5',true],
 ['At most 5','குறைந்தது 5',true],
 ['Before sunrise','சூரிய உதயத்திற்குப் பிறகு',true],
 ['Choose the largest','மிகச்சிறிய எண்ணைத் தேர்ந்தெடு',true],
 ['8 − 2','2 − 8',true],
 ['15 ÷ 3','3 ÷ 15',true],
 ['At most 5','அதிகபட்சம் 5',false],
 ['Choose the smallest','மிகச்சிறிய எண்ணைத் தேர்ந்தெடு',false],
 ['2 + 8','8 + 2',false],
 ['2 < 8','8 > 2',false],
 ['15 ÷ 3','15 / 3',false],
 ['5 × 2','2 * 5',false]]
 for(const [en,ta,expected] of cases){
 const issues=audit({...qs[0],en,ta}).issues
 assert.equal(!!issues.length,expected,en+' '+JSON.stringify(issues))
 }
 console.log('Cloud mock, approval, privacy, evidence and 12 rule fixtures passed')
})()
