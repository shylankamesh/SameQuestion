function mathSolve(stem,options){
 if(options.length>=3&&optionId(options.at(-1))==='answer not known'){
 const r=mathSolve(stem,options.slice(0,-1))
 return r&&r.includes('supported')?[...r,'contradicted']:null
 }
 options=options.map(numericText)

 const s=numericText(stem), nums=options.map(x=>/^\d+(?:\.\d+)?$/.test(x.trim())?Number(x):NaN)
 if(nums.length<2)return null
 const quantity=structuredArithmetic(s,options)||examArithmetic(s,options)||appliedMath(s,options)||extendedSolve(s,options)||quantitySolve(s,options)
 if(quantity)return quantity
 if(nums.some(x=>!Number.isSafeInteger(x)||x>1e9))return null
 const expression=s.match(/^(?:what is |calculate |find )?(\d+)\s*([+×÷−-])\s*(\d+)(?: இன் மதிப்பு என்ன)?[?.]?$/i)
 let test
 if(expression){
  const [,a,op,b]=expression,x=+a,y=+b
  const result={'+':x+y,'×':x*y,'÷':x/y,'−':x-y,'-':x-y}[op]
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||!Number.isSafeInteger(result))return null
  test=n=>n===result
 }else if(/^(which (?:number )?is (?:not )?(?:even|odd|prime)|all are prime except|எது (?:இரட்டைப்படை|ஒற்றைப்படை|பகா) எண்(?: அல்ல)?|பகா எண்களைத் தேர்ந்தெடுக்கவும்)[?.]?$/i.test(s)){
  const negate=/\b(not|except)\b|அல்ல/i.test(s)
  test=n=>{
   let ok=n%2===0
   if(/odd|ஒற்றைப்படை/i.test(s))ok=!ok
   if(/prime|பகா/i.test(s)){
    ok=n>1
    for(let i=2;ok&&i*i<=n;i++)if(n%i===0)ok=false
   }
   return ok!==negate
  }
 }else return null
 return nums.map(n=>test(n)?'supported':'contradicted')
}
// Match every English choice to one Tamil choice. Exact matches always win.
// Otherwise use a reviewer-confirmed match, then a complete AI suggestion.
function validMap(map,n){
 return Array.isArray(map)&&map.length===n&&new Set(map).size===n&&map.every(j=>Number.isInteger(j)&&j>=0&&j<n)
}
function pairChoices(q){
 const a=q.a.map(optionId),b=q.b.map(optionId),n=a.length
 if(b.length!==n||new Set(a).size!==n||new Set(b).size!==n)return null
 const exact=a.map(x=>b.indexOf(x))
 if(validMap(exact,n))return {map:exact,source:'exact'}
 for(const [source,map] of [['confirmed',q.optionMap],['suggested',q.alignment?.map]])
 if(validMap(map,n)&&exact.every((j,i)=>j<0||j===map[i]))return {map:[...map],source}
 return null
}
function compareSets(q,left,right){
 const describe=(opts,states)=>opts.flatMap((v,i)=>states[i]==='supported'?[String.fromCharCode(65+i)+' · '+v]:[])
 const a=describe(q.a,left),b=describe(q.b,right)
 const result={english:a,tamil:b,left,right}
 const pair=pairChoices(q)
 if(pair)result.matching=pair.source
 if([...left,...right].some(x=>!['supported','contradicted'].includes(x)))result.status='Uncertain · unresolved options'
 else if(!pair)result.status='Uncertain · verify option alignment'
 else if(pair.map.some((j,i)=>left[i]!==right[j]))result.status='Answer set changed · review translation'
 else if(a.length!==1)result.status='Matching sets · check for zero or multiple answers'
 else result.status='Answer sets match · reviewer sign-off needed'
 return result
}
// A model can answer wrongly in either language, so a difference is not proof of a bad translation.
function compareAI(q,left,right){
 const r=compareSets(q,left,right)
 if(r.status.startsWith('Answer set changed'))r.status='AI answers differ · check the translation and the AI answers'
 return r
}
function localCheck(q){
 const a=mathSolve(q.en,q.a),b=mathSolve(q.ta,q.b)
 return a&&b?compareSets(q,a,b):null
}
if(typeof module!=='undefined')module.exports={localCheck,compareSets,compareAI,pairChoices,validMap}
function quantitySolve(s,opts){
 const speed=s.match(/^(?:convert )?(\d+(?:\.\d+)?) (km\/h|m\/s) (?:to |வேகத்தை )(km\/h|m\/s)(?: ஆக மாற்றுக)?[.?]?$/i)
 const mass=s.match(/^(?:how many grams are in )?(\d+(?:\.\d+)?) (kg|g)(?: என்பது எத்தனை கிராம்)?[.?]?$/i)
 const decay=s.match(/^half-life is (\d+) days?\. what fraction remains after (\d+) days?\?$/i)||s.match(/^அரை ஆயுள் (\d+) நாட்கள்\. (\d+) நாட்களுக்குப் பின் எஞ்சும் பகுதி எது\?$/)
 let value
 if(speed)value=Number(speed[1])*(speed[2].toLowerCase()===speed[3].toLowerCase()?1:speed[2].toLowerCase()==='km/h'?1/3.6:3.6)
 else if(mass&&/how many grams|எத்தனை கிராம்/i.test(s))value=Number(mass[1])*(mass[2].toLowerCase()==='kg'?1000:1)
 else if(decay&&+decay[1]>0)value=2**(-Number(decay[2])/Number(decay[1]))
 else return null
 const vals=opts.map(t=>{
 const m=t.trim().match(/^(\d+(?:\.\d+)?)(?:\/(\d+))?$/)
 return m?+m[1]/Number(m[2]||1):NaN
 })
 if(!Number.isFinite(value)||vals.some(n=>!Number.isFinite(n)))return null
 if(value===0&&decay)return null
 const matches=vals.map(n=>n===value||Math.abs(n-value)<Math.abs(value)*1e-12)
 if(speed&&!matches.includes(true))return vals.map(n=>n===Number(value.toFixed(2))?'supported':'contradicted')
 return matches.map(ok=>ok?'supported':'contradicted')
}
function incompletePair(q){
 for(const [language,stem,opts] of [['English',q.en,q.a],['Tamil',q.ta,q.b]]){
 if(!stem.trim()||opts.length<2||opts.some(x=>!x.trim()))return language+' · missing stem or choice'
 if(/(?:\.\s*){12,}\s*$/.test(stem)&&stem.replace(/(?:\.\s*){12,}\s*$/,'').trim().length>60)return language+' · question may be cut off after a passage'
 if(new Set(opts.map(optionId)).size!==opts.length)return language+' · duplicate or equivalent choices'
 }
 if(q.a.length!==q.b.length)return 'The two versions have different numbers of choices'
 return ''
}
async function reviewedSolve(input,send){
 const missing=incompletePair(input)
 if(missing)return {model:input.model,method:'review',status:'Manual review · '+missing,raw:[]}
 const {en,ta,a,b,model}=input
 const first=await send({en,ta,a,b,model})
 const math=localCheck(input)
 if(math){
 const conflict=['left','right'].some(k=>String(first[k])!==String(math[k]))
 return {...math,model,method:'calculation',raw:[first],conflict}
 }
 if([...a,...b,en,ta].some(t=>/\bboth\b|\babove\b|\bbelow\b|இரண்டும்|மேலே|\b[A-Z]\b.*\b[A-Z]\b/.test(t.toLowerCase())||/\b(?:option|choice|answer) +[A-Z]\b/i.test(t)||/\b[A-Z] (?:and|or|மற்றும்|அல்லது) [A-Z]\b/.test(t))){
 return {model,method:'review',status:'Manual review · possible option references',raw:[first]}
 }
 const second=await send({en,ta,a:a.slice(1).concat(a[0]),b:b.slice(1).concat(b[0]),model})
 const raw=[first,second]
 for(const [key,list] of [['left',a],['right',b]]){
 if(first[key].length!==list.length||second[key].length!==list.length||first[key].some((v,i)=>v!==second[key][(i+list.length-1)%list.length]||!['supported','contradicted'].includes(v)))
 return {model,method:'review',status:'Manual review · uncertain or inconsistent AI answers',raw}
 }
 if(['qwen3:4b-instruct','qwen3.5:4b'].includes(model)){
 const verifier=await send({en,ta,a,b,model:model==='qwen3.5:4b'?'qwen3:4b-instruct':'qwen3:1.7b'})
 raw.push(verifier)
 if(['left','right'].some(k=>String(first[k])!==String(verifier[k])))return {model,method:'review',status:'Manual review · models disagree',raw}
 const rules=typeof audit==='function'?audit({...input,key:'A',tkey:'A'}):require('./audit')({...input,key:'A',tkey:'A'})
 if(rules.issues.some(issue=>issue.msg.includes('verify terminology')||issue.msg.includes('negation')))return {model,method:'review',status:'Manual review · verify the wording flagged below',raw}
 }
 return {...compareAI(input,first.left,first.right),method:raw.length===3?'cross-checked':'two passes',model,raw}
}
if(typeof module!=='undefined')Object.assign(module.exports,{reviewedSolve,mathSolve,incompletePair})
const glossary=new Map(Object.entries({
 'இதயம்':'heart','நுரையீரல்':'lung','கல்லீரல்':'liver','செம்பு':'copper','இரும்பு':'iron','டோக்கியோ':'tokyo','ஒசாகா':'osaka','சியோல்':'seoul','நிலக்கரி':'coal','எண்ணெய்':'oil','சூரிய ஒளி':'sunlight','காகம்':'crow','புலி':'tiger','சிறுத்தை':'cheetah','செவ்வாய்':'mars','வெள்ளி':'venus','பூமி':'earth','புதன்':'mercury','வியாழன்':'jupiter','சனி':'saturn','கழுகு':'eagle','திமிங்கலம்':'whale','வௌவால்':'bat','பசிபிக் பெருங்கடல்':'pacific','இந்தியப் பெருங்கடல்':'indian','அட்லாண்டிக் பெருங்கடல்':'atlantic','கிழக்கு':'east','மேற்கு':'west','வடக்கு':'north','தெற்கு':'south','நீர்':'water','காற்று':'air','நெருப்பு':'fire','சிவப்பு':'red','நீலம்':'blue','பச்சை':'green','மஞ்சள்':'yellow','சூரியன்':'sun','நிலா':'moon'
}))
function optionId(x){
 const s=numericText(x).replace(/−/g,'-')
 const words=['zero one two three four five six seven eight nine ten','பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து']
 for(const row of words){const i=row.split(' ').indexOf(s.toLowerCase());if(i>=0)return String(i)}
 const metre=s.match(/^(\d+(?:\.\d+)?)\s*மீ([²³]?)$/)
 if(metre)return optionId(metre[1]+' m'+metre[2])
 const litre=s.match(/^(\d+(?:\.\d+)?)\s*(?:ltrs?|litres?|லி\.?|லிட்டர்|L)$/)
 if(litre)return litre[1]+' L'
 if(/^(answer not known|விடை தெரியவில்லை)$/i.test(s))return 'answer not known'
 if(/^\d+\s*(days?|நாட்கள்)$/i.test(s))return parseInt(s)+' days'
 if(/^[a-zA-Z]{1,2}$/.test(s)||/[0-9₀-₉]/.test(s)){
 const m=s.match(/^(\d+(?:\.\d+)?)\s*(kg|g|km|m|cm|mm|km\/h|m\/s)$/)
 if(m){const [factor,u]=({kg:[1000,'g'],g:[1,'g'],km:[1000,'m'],m:[1,'m'],cm:[.01,'m'],mm:[.001,'m'],'km/h':[1/3.6,'m/s'],'m/s':[1,'m/s']})[m[2]];return Number((+m[1]*factor).toPrecision(12))+' '+u}
 return s
 }
 return glossary.get(s)||s.toLowerCase()
}
function extendedSolve(stem,opts){
 const s=stem.trim().normalize().replace(/[?.]$/,'').replace(/\s+/g,' ').toLowerCase()
 const label=f=>opts.map(x=>f(x.trim())?'supported':'contradicted')
 const unit=s.match(/^(?:what is the si unit of (mass|weight|force|length|time|energy|power)|(நிறையின்|எடையின்|விசையின்|நீளத்தின்|நேரத்தின்) si அலகு எது)$/)
 if(unit){
 const u=({mass:'kg',weight:'N',force:'N',length:'m',time:'s',energy:'J',power:'W','நிறையின்':'kg','எடையின்':'N','விசையின்':'N','நீளத்தின்':'m','நேரத்தின்':'s'})[unit[1]||unit[2]]
 if(opts.every(x=>/^(kg|g|N|m|s|J|W|K|A|V|Pa|Hz|cm|km)$/.test(x.trim())))return label(x=>x===u)
 }
 const heat=s.match(/^(?:what is the sign of δh for an (exothermic|endothermic) reaction|வெப்பம் (கொள்|உமிழ்) வினையில் δh இன் குறி என்ன)$/)
 if(heat&&opts.every(x=>/^[+−0-]$/.test(x.trim())))return label(x=>x.replace('−','-')===((heat[1]==='exothermic'||heat[2]==='உமிழ்')?'-':'+'))
 const number=x=>{const m=x.trim().replace(/−/g,'-').match(/^(-?\d+(?:\.\d+)?)(?:\/(\d+))?$/);return m?Number(m[1])/Number(m[2]||1):NaN}
 const ns=opts.map(number)
 if(!ns.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e9))return null
 const result=v=>Number.isFinite(v)&&Math.abs(v)<=1e9?label(x=>number(x)===v||Math.abs(number(x)-v)<=Math.abs(v)*1e-13):null
 const expr=s.match(/^(?:what is |calculate |find )?([−-]?\d+(?:\.\d+)?)\s*([+×*÷\/−-])\s*([−-]?\d+(?:\.\d+)?)(?: இன் மதிப்பு என்ன)?$/)
 if(expr){
 const x=number(expr[1]),y=number(expr[3])
 if(Math.abs(x)>1e9||Math.abs(y)>1e9)return null
 return result(({'+':x+y,'-':x-y,'−':x-y,'/':x/y,'÷':x/y,'*':x*y,'×':x*y})[expr[2]])
 }
 const pct=s.match(/^(?:what is )?(\d+(?:\.\d+)?)% of (\d+(?:\.\d+)?)$/)||s.match(/^(\d+(?:\.\d+)?) இல் (\d+(?:\.\d+)?)% எவ்வளவு$/)
 if(pct)return result(+pct[1]* +pct[2]/100)
 const names={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,'ஒரு':1,'இரண்டு':2,'மூன்று':3,'நான்கு':4,'ஐந்து':5,'ஆறு':6,'ஏழு':7,'எட்டு':8,'ஒன்பது':9,'பத்து':10}
 const num=t=>Object.hasOwn(names,t)?names[t]:/^\d+$/.test(t)?+t:NaN
 const time=s.match(/^how many (minutes|seconds|hours) are in (\S+) (hours?|minutes?|days?)$/)||s.match(/^(\S+) (மணி நேரத்தில்|நாட்களில்|நிமிடங்களில்) எத்தனை (நிமிடங்கள்|மணிநேரம்|வினாடிகள்) உள்ளன$/)
 if(time){
 const scale={minute:60,hour:3600,day:86400,second:1,'மணி நேரத்தில்':3600,'நாட்களில்':86400,'நிமிடங்களில்':60,'நிமிடங்கள்':60,'மணிநேரம்':3600,'வினாடிகள்':1}
 const en=s.startsWith('how')
 return result(num(time[en?2:1])*scale[time[en?3:2].replace(/s$/,'')]/scale[time[en?1:3].replace(/s$/,'')])
 }
 const multiple=s.match(/^(?:select all|which (?:numbers )?are) multiples of (\S+)$/)||s.match(/^(\S+) மடங்குகள் அனைத்தையும் தேர்ந்தெடுக்கவும்$/)
 if(multiple){
 const n=num(({'மூன்றின்':'3','இரண்டின்':'2','ஐந்தின்':'5','நான்கின்':'4'})[multiple[1]]||multiple[1])
 if(n>0&&ns.every(Number.isInteger))return label(x=>number(x)%n===0)
 }
 if(/^(which of these numbers are perfect squares|select all perfect squares|இவற்றில் முழு வர்க்க எண்கள் எவை)$/.test(s))return label(x=>Number.isInteger(Math.sqrt(number(x))))
 if(/^(which (fraction|number) is the (smallest|largest)|(மிகப்பெரிய|மிகச்சிறிய) (பின்னம்|எண்) எது)$/.test(s))return result(/largest|மிகப்பெரிய/.test(s)?Math.max(...ns):Math.min(...ns))
 const shapes={triangle:3,square:4,rectangle:4,pentagon:5,hexagon:6,octagon:8,'முக்கோணத்தின்':3,'சதுரத்தின்':4,'செவ்வகத்தின்':4,'ஐங்கோணத்தின்':5,'அறுகோணத்தின்':6,'எண்கோணத்தின்':8}
 const shape=s.match(/^how many sides does (?:a|an) (\w+) have$/)||s.match(/^(\S+) பக்கங்களின் எண்ணிக்கை என்ன$/)
 if(shape)return result(shapes[shape[1]])
 const solid=s.match(/^how many (faces|edges|vertices) does a (cube|cuboid) have$/)||s.match(/^(?:கனசதுரத்திற்கு|கனசெவ்வகத்திற்கு) எத்தனை (முகங்கள்|விளிம்புகள்|முனைகள்) உள்ளன$/)
 if(solid)return result(({faces:6,edges:12,vertices:8,'முகங்கள்':6,'விளிம்புகள்':12,'முனைகள்':8})[solid[1]])
 return null
}
if(typeof module!=='undefined')Object.assign(module.exports,{optionId,extendedSolve})
function appliedMath(stem,options){
 const s=stem.trim().normalize().toLowerCase().replace(/[,](?=\d{3}\b)/g,'').replace(/\s+/g,' ').replace(/[?.]+$/,'')
 const clean=x=>x.trim().replace(/^(?:rs\.?|ரூ\.?|₹)\s*/i,'').replace(/,(?=\d{3}\b)/g,'').replace(/\s*(?:days?|நாட்கள்)$/i,'')
 const skip=x=>/^(answer not known|விடை தெரியவில்லை)$/i.test(x.trim())
 const label=fn=>options.map(x=>!skip(x)&&fn(clean(x))?'supported':'contradicted')
 const numbers=options.every(x=>skip(x)||/^\d+(?:\.\d+)?$/.test(clean(x)))
 const match=n=>numbers&&Number.isFinite(n)&&n>0&&n<=1e9?label(v=>Math.abs(+v-n)<1e-8):null
 const ratio=s.match(/^if a\s*:\s*b\s*=\s*(\d+)\s*:\s*(\d+) and b\s*:\s*c\s*=\s*(\d+)\s*:\s*(\d+),? then find the ratio between ([ac]) and ([ac])$/)||s.match(/^a\s*:\s*b\s*=\s*(\d+)\s*:\s*(\d+) மற்றும் b\s*:\s*c\s*=\s*(\d+)\s*:\s*(\d+) எனில் ([ac]) மற்றும் ([ac]) இவற்றின் விகிதம் காண்க$/)
 if(ratio&&ratio[5]!==ratio[6]&&options.every(x=>skip(x)||/^\d+\s*:\s*[1-9]\d*$/.test(clean(x)))){
 const p=ratio.slice(1,5).map(Number)
 if(!p.every(v=>v>0&&v<1e6))return null
 const factors={a:p[0]*p[2],c:p[1]*p[3]}
 return label(x=>{const [a,b]=x.split(':').map(Number);return BigInt(a)*BigInt(factors[ratio[6]])===BigInt(b)*BigInt(factors[ratio[5]])})
 }
 const gcd=(a,b)=>b?gcd(b,a%b):a
 const lcm=s.match(/^(?:the )?ratio of two numbers is (\d+)\s*:\s*(\d+) and h\.?c\.?f\.? is (\d+)\. their l\.?c\.?m\.? is$/)||s.match(/^இரண்டு எண்களின் விகிதம் (\d+)\s*:\s*(\d+) மேலும் அதன் மீ\.பொ\.வ மதிப்பு (\d+) எனில் அவைகளின் மீ\.சி\.ம$/)
 if(lcm){
 const [a,b,g]=lcm.slice(1).map(Number)
 if([a,b,g].every(n=>n>0&&n<1e6))return match(a*b*g/gcd(a,b)**2)
 }
 const interest=s.match(/^find the simple interest on (?:rs\.?|₹)\s*(\d+) at (\d+(?:\.\d+)?)(?: (\d+)\/(\d+))?% per annum for (\d+) months?$/)||s.match(/^ரூ\.?\s*(\d+)க்கு (\d+) மாதங்களுக்கு (\d+(?:\.\d+)?)(?: (\d+)\/(\d+))?% வருட வட்டி விகிதத்தில் தனி வட்டி காண்க$/)
 if(interest){
 const en=s.startsWith('find'),i=en?2:3
 const rate=+interest[i]+Number(interest[i+1]||0)/Number(interest[i+2]||1)
 return match(+interest[1]*rate* +interest[en?5:2]/1200)
 }
 const remainder=s.match(/^a number x is divisible by (\d+)\. when this number is divided by (\d+), (\d+), (\d+) it leaves a remainder (\d+) in each case\. the least value of x is$/)||s.match(/^ஒரு எண் x ஆனது (\d+) ஆல் வகுபடும்\. இந்த எண் (\d+), (\d+) மற்றும் (\d+) ஆல் வகுக்கும் போது ஒவ்வொரு முறையும் மீதி (\d+) கிடைக்கிறது எனில் x ன் மிகச்சிறிய மதிப்பு$/)
 if(remainder){
 const [d,a,b,c,r]=remainder.slice(1).map(Number)
 if(![d,a,b,c].every(n=>n>0&&n<=1000)||r>=Math.min(a,b,c))return null
 const step=[a,b,c].reduce((x,y)=>x*y/gcd(x,y))
 for(let k=r?0:1;k<=d;k++)if((step*k+r)%d===0)return match(step*k+r)
 return null
 }
 const split=s.match(/^divide rs\. (\d+) between a and b, so that the amount of a at the end of (\d+) years is equal to the amount of b at the end of (\d+) years, compound interest being at (\d+)% per annum$/)||s.match(/^ஆண்டுக்கு (\d+)% கூட்டுவட்டியில் (\d+) வருடங்களில் a க்கு கிடைக்கும் தொகையானது (\d+) வருடங்களில் b ன் தொகைக்குச் சமமாக இருக்கும் எனில் ரூ\. (\d+)ல் a மற்றும் bன் பங்குகள்$/)
 if(split){
 const en=s.startsWith('divide'),total=+split[en?1:4],rate=+split[en?4:1],years=+split[3]- +split[2]
 if(total>1e9||rate>100||Math.abs(years)>100)return null
 const second=total/(1+(1+rate/100)**years)
 if(!options.every(x=>skip(x)||/^\d+\s*,\s+\d+$/.test(clean(x))))return null
 return label(x=>{const [a,b]=x.split(',').map(Number);return a+b===total&&Math.abs(second-b)<1e-6})
 }

 const work=s.match(/^p and q can do a piece of work in (\d+) days and (\d+) days respectively\. they started the work together and q left after some days of work and p finished the remaining work in (\d+) days\. after how many days from the start did q leave$/)||s.match(/^p மற்றும் q ஆகியோர் ஒரு வேலையை முறையே (\d+) மற்றும் (\d+) நாட்களில் முடிப்பர்\. அவர்கள் இருவரும் ஒன்றாக சேர்ந்து வேலையை தொடங்கினர்\. சில நாட்கள் வேலை செய்த பிறகு q என்பவர் சென்றுவிடுகிறார்\. மீதமுள்ள வேலையை p என்பவர் (\d+) நாட்களில் முடிக்கிறார்\. எனில் தொடங்கியதிலிருந்து எத்தனை நாட்களுக்குப் பிறகு q வேலையை விட்டுச் சென்றார்$/)
 if(work){const [p,q,d]=work.slice(1).map(Number);if(p&&q&&d<p)return match((p-d)*q/(p+q))}
 return null
}

function numericText(value){
 return value.normalize().replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/[௦-௯]/g,x=>String(x.charCodeAt(0)-3046)).replace(/\s+/g,' ').trim()
}
function examArithmetic(stem,opts){
 const s=numericText(stem).toLowerCase().replace(/[.?]+$/,'')
 const n=(s.match(/\d+/g)||[]).map(Number)
 if(!n.length||n.some(x=>x>1e7)||/\d[.,]\d{2,}[% ]|\d\.\d|[-−]\s*\d/.test(s)&&!/^in the series/.test(s))return null
 function result(value,unit=''){
 if(!Number.isFinite(value)||value<0||value>1e9)return null
 const values=opts.map(raw=>{
 const x=optionId(raw)
 if(x==='answer not known')return -1
 const m=x.match(/^(\d+(?:\.\d+)?)\s*(%|L)?$/)
 return m&&(m[2]||'')===unit?+m[1]:NaN
 })
 if(values.some(Number.isNaN)||values.filter(v=>Math.abs(v-value)<1e-8).length!==1)return null
 return values.map(v=>Math.abs(v-value)<1e-8?'supported':'contradicted')
 }
 const gcd=(a,b)=>b?gcd(b,a%b):a
 if(/^(?:the h\.?c\.?f\.? of two numbers is \d+ and their l\.?c\.?m\.? is \d+\. if one of the numbers? is \d+, find the other|இரு எண்களின் மீ\.பொ\.வ\.? \d+ மற்றும் அவற்றின் மீ\.சி\.ம\.? \d+\. ஓர் எண் \d+ எனில் மற்றொரு எண் என்ன)$/.test(s)){
 const [h,l,a]=n,b=h*l/a
 if(h>0&&l>0&&a>0&&Number.isInteger(b)&&gcd(a,b)===h)return result(b)
 }
 if(n.length===2&&n.every(x=>x>0)&&(/^(?:a merchant has \d+ ltrs and \d+ ltrs of two kinds of oil\. he wants to sell oil by filling the two kinds of oil in tins of equal volumes\. what is the greatest capacity of such a tin|வியாபாரி ஒருவர் இரண்டு வகையான எண்ணெய்களை முறையே \d+ லி, \d+ லி என இரு கலன்களில் வைத்துள்ளார்\. சம அளவு கொண்ட கலனில் அந்த இரண்டு எண்ணெய்களை நிரப்பி விற்க விரும்பினார்\. கலன் கொள்ளும் அதிகபட்ச கொள்ளளவு என்ன)$/.test(s)))return result(gcd(...n),'L')
 if(/^(?:there are \d+ students in a class\. if \d+% are absent on a particular day\. find the number of students present in the class|ஒரு வகுப்பில் \d+ மாணவர்கள் உள்ளனர்\. ஒரு குறிப்பிட்ட நாளில் \d+% பேர் வருகைபுரியவில்லை எனில் வருகை புரிந்த மாணவர்களின் எண்ணிக்கையைக் கண்டறியவும்)$/.test(s)&&n[1]<=100&&n[0]*(100-n[1])%100===0)return result(n[0]*(100-n[1])/100)
 if(/^(?:the ratio of boys and girls in a class is \d+\s*:\s*\d+\. if \d+% of boys and \d+% of girls failed in an examination, then find the percentage of passed students|ஒரு வகுப்பிலுள்ள மாணவர்கள் மற்றும் மாணவிகளின் விகிதம் \d+\s*:\s*\d+ ஆகும்\. ஒரு தேர்வில் \d+% மாணவர்களும், \d+% மாணவிகளும் தேர்ச்சி பெறவில்லை எனில் தேர்ச்சி பெற்ற மாணவ\s*-?\s*மாணவிகளின் சதவீதத்தைக் காண்க)$/.test(s)){
 const [a,b,x,y]=n
 if(a&&b&&x<=100&&y<=100)return result(100-(a*x+b*y)/(a+b),'%')
 }
 if(/^(?:find the sum of|தொடரின் கூடுதல் காண்க\.?)\s*\d+\s*\+\s*\d+\s*\+\s*\d+\s*\+\s*(?:…|\.{3,})\s*\+\s*\d+$/.test(s)){
 const [a,b,c,z]=n,d=b-a,k=(z-a)/d+1
 if(d>0&&c-b===d&&k>=4&&Number.isInteger(k))return result(k*(a+z)/2)
 }
 const series=s.match(/^in the series ((?:\d+ ){2,}\d+) how many pairs of successive numbers have a difference of (\d+) each$/)
 if(series){const v=series[1].split(' ').map(Number);return result(v.filter((x,i)=>i&&Math.abs(x-v[i-1])===+series[2]).length)}
 return null
}
if(typeof module!=='undefined')Object.assign(module.exports,{numericText,examArithmetic})

// Use only complete supported question forms. Missing units, ambiguous
// choices and unsupported wording must fall through to human/AI review.
function structuredArithmetic(stem,opts){
 const s=numericText(stem).toLowerCase().replace(/[,](?=\d{3}\b)/g,'').replace(/[\s.,?:]+$/,'')
 const positive=v=>v.every(n=>Number.isSafeInteger(n)&&n>0&&n<=1e6)
 const gcd=(a,b)=>b?gcd(b,a%b):a
 function pick(value,unit=''){
 if(!Number.isFinite(value)||value<0||value>1e9)return null
 const v=opts.map(x=>{
 const m=numericText(x).replace(/^(?:rs\.?|ரூ\.?|₹)\s*/i,'').match(/^(\d+(?:\.\d+)?)\s*(m³|மீ³|m|மீ|%)?$/)
 return m&&(m[2]||'').replace('மீ','m')===unit?+m[1]:NaN
 })
 if(!v.every(Number.isFinite))return null
 return unique(v.map(x=>Math.abs(x-value)<1e-7))
 }
 function unique(hits){
 return hits.filter(Boolean).length===1?hits.map(ok=>ok?'supported':'contradicted'):null
 }
 function ratio(a,b){
 if(!positive([a,b]))return null
 const pairs=opts.map(x=>numericText(x).match(/^(\d+)\s*:\s*(\d+)$/))
 if(!pairs.every(m=>m&&positive(m.slice(1).map(Number))))return null
 return unique(pairs.map(([,x,y])=>x*b===y*a))
 }
 let m=s.match(/^find the ratio between h\.?c\.?f\.? and l\.?c\.?m\.? of (?:the numbers )?(\d+) and (\d+)$/)||s.match(/^(\d+) மற்றும் (\d+) ஆகிய எண்களின் மீ\.பொ\.[வக]ா? மற்றும் மீ\.சி\.ம வின் விகிதத்தைக் காண்க$/)
 if(m){
 const [a,b]=m.slice(1).map(Number)
 if(positive([a,b])){const d=gcd(a,b);return ratio(1,(a/d)*(b/d))}
 }
 m=s.match(/^the lcm of two numbers is (\d+) times their hcf\. if the hcf is (\d+) and one of the numbers is (\d+), then find the other number$/)||s.match(/^இரு எண்களின் மீ\.சி\.ம ஆனது மீ\.பொ\.கா-வின் (\d+) மடங்காகும்\. மீ\.பொ\.கா (\d+) மற்றும் ஓர் எண் (\d+) எனில், மற்றோர் எண்ணைக் காண்க$/)
 if(m){
 const [r,h,a]=m.slice(1).map(Number)
 if(!positive([r,h,a])||a%h||r%(a/h))return null
 const b=r/(a/h)*h
 if(gcd(a,b)===h)return pick(b)
 }
 m=s.match(/^find the volume of a cylinder whose height is (\d+) m and whose base area is (\d+) m²$/)||s.match(/^உயரம் (\d+) மீ மற்றும் அடிப்பரப்பு (\d+) ச\.மீ கொண்ட ஓர் உருளையின் கனஅளவைக் காண்க$/)
 if(m&&positive(m.slice(1).map(Number)))return pick(m[1]*m[2],'m³')
 m=s.match(/^find the length of the longest pole that can be placed in a room (\d+) m\s*:?\s*long[,;] (\d+) m broad and (\d+) m high$/)||s.match(/^(\d+) மீ நீளம், (\d+) மீ அகலம் மற்றும் (\d+) மீ:? உயரம் உள்ள ஒரு அறையினுள் வைக்க முடிந்த மிகப் பெரிய கம்பியின் நீளம் என்ன$/)
 if(m&&positive(m.slice(1).map(Number)))return pick(Math.hypot(...m.slice(1).map(Number)),'m')
 const expr=s.replace(/\s+/g,'')
 m=expr.match(/^(?:if)?x:y=(\d+):(\d+),?(?:then|எனில்)\(x²[−-]y²\):\(x²\+y²\)(?:is|என்பது)$/)
 if(m&&positive(m.slice(1).map(Number)))return ratio(m[1]**2-m[2]**2,m[1]**2+m[2]**2)
 m=expr.match(/^(?:if)?(\d+)x\+(\d+)y:(\d+)x\+(\d+)y=(\d+):(\d+)(?:then|எனில்)x:y(?:is|என்பது)$/)
 if(m&&positive(m.slice(1).map(Number))){
 const [a,b,c,d,p,q]=m.slice(1).map(Number),x=p*d-q*b,y=q*a-p*c
 if(x*y>0)return ratio(Math.abs(x),Math.abs(y))
 }
 m=expr.match(/^(?:if)?1³\+2³\+3³\+(?:…|\.{3})\+k³=(\d+)(?:thenfind|எனில்)1\+2\+3\+(?:…|\.{3})\+k(?:யின்மதிப்புகாண்க)?$/)
 if(m){
 const sum=Math.sqrt(+m[1]),k=(Math.sqrt(1+8*sum)-1)/2
 if(Number.isInteger(k)&&k>=4)return pick(sum)
 }
 return null
}
