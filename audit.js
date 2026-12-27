const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
function audit(q){
 const {a,b,key,tkey}=q, issues=[],notes=[]
 const normalize=typeof numericText==='function'?numericText:require('./solver').numericText
 const en=normalize(q.en),ta=normalize(q.ta)
 const identify=typeof optionId==='function'?optionId:require('./solver').optionId
 const flag=(level,msg)=>issues.push({level,msg})
 if(!en.trim()||!ta.trim())flag('Uncertain','Enter both question stems')
 const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
 const units={'kg':[1000,'g'],g:[1,'g'],'km/h':[1/3.6,'m/s'],'m/s':[1,'m/s'],km:[1000,'m'],m:[1,'m']}
 const convert=(_,n,u)=>u?Number((+n*units[u][0]).toPrecision(12))+' '+units[u][1]:String(+n)
 const re=/(\d+(?:\.\d+)?)\s*(kg|g|km\/h|m\/s|km|m)\b|(\d+(?:\.\d+)?)/g
 const values=s=>[...s.matchAll(re)].map(([v,n,u,d])=>convert(v,n||d,u)).sort().join(', ')
 const x=values(en),raw=values(ta)
 const words='பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து'.split(' ')
 const expanded=ta.replace(/[\u0b80-\u0bff]+/g,w=>words.includes(w)?String(words.indexOf(w)):w)
 const y=x!==raw&&values(expanded)===x?x:raw
 if(y!==raw)notes.push('Tamil number words match the source quantities')
 if(x!==y)flag('High','Quantities differ · '+(x||'none')+' → '+(y||'none'))
 else if(y===raw&&x&&String(en.match(re))!==String(ta.match(re)))notes.push('Equivalent quantities after conversion · '+x)
 const ops=s=>(s.replace(/([\u0b80-\u0bff])\s*-\s*(?=[\u0b80-\u0bff])/g,'$1 ').replace(/>=/g,'≥').replace(/<=/g,'≤').replace(/[<>]/g,'<').replace(/[≤≥]/g,'≤').replace(/−/g,'-').replace(/\*/g,'×').replace(/(\d)\s*\/(?=\s*\d)/g,'$1÷').replace(/([a-z])-([a-z])/gi,"$1$2").match(/[+−=<>≤≥×÷^²³%±-]/g)||[]).sort().join('')
 if(ops(en)!==ops(ta))flag('High','Math symbols differ')
 if(/\b(not|except|incorrect|false|never)\b/i.test(en)!==/அல்ல(?!து)|இல்லை|தவிர|தவறான|கிடையாது/.test(ta))flag('High','Check negation or exception wording')
 for(const [e,t] of [['exothermic','வெப்பம் கொள்'],['endothermic','வெப்பம் உமிழ்'],['mass','எடை'],['weight','நிறை'],['cheetah','சீதா']])
 if(new RegExp('\\b'+e+'\\b','i').test([en,...a].join(' '))&&[ta,...b].join(' ').includes(t))flag('Review',e+' ↔ '+t+' · verify terminology')
 if(a.length!==b.length)flag('Critical','Option counts differ')
 for(const [side,list,k] of [['English',a,key],['Tamil',b,tkey]]){
 if(list.length<2||list.length>26||list.some(s=>!norm(s))||new Set(list.map(identify)).size!==list.length)flag('Critical',side+' · missing, duplicate or invalid options')
 if(!k||!/^[A-Z]+$/.test(k)||new Set(k).size!==k.length||[...k].some(c=>letters.indexOf(c)>=list.length))flag('Critical',side+' · invalid key')
 }
 const canonical=typeof optionId==='function'?optionId:require('./solver').optionId
 const refs=s=>/both|இரண்டும்/i.test(s)?s.match(/\b[A-Z]\b/g)||[]:null
 const map=a.map(s=>b.findIndex(t=>canonical(t)===canonical(s)))
 // A reviewer-confirmed match fills only the gaps that exact matching left.
 const om=q.optionMap
 if(a.length===b.length&&Array.isArray(om)&&om.length===a.length&&new Set(om).size===a.length&&om.every(j=>Number.isInteger(j)&&j>=0&&j<b.length)&&map.every((j,i)=>j<0||j===om[i]))om.forEach((j,i)=>map[i]=j)
 a.forEach((s,i)=>{
 const r=refs(s);if(!r)return
 const j=b.findIndex(t=>refs(t));if(j<0)return
 const expected=r.map(c=>letters[map[letters.indexOf(c)]])
 if(expected.includes(undefined)||r.length!==2)return
 if(expected.sort().join()!==refs(b[j]).sort().join())flag('Critical','Combined option should refer to '+expected.join(' and ')+' after reordering')
 else map[i]=j
 })
 if(map.includes(-1)||new Set(map).size!==a.length)flag('Uncertain','Some options could not be aligned uniquely')
 else if(a.length===b.length){
 notes.push('Option mapping · '+map.map((j,i)=>letters[i]+'→'+letters[j]).join('  '))
 const k=[...(key||'')].map(c=>letters[map[letters.indexOf(c)]]).sort().join('')
 if(k&&k!==[...(tkey||'')].sort().join(''))flag('Critical','Expected Tamil key '+k+', found '+tkey)
 }
 if(/\b(?:successive|consecutive|adjacent) (?:numbers|terms|digits)\b/i.test(en)&&!/அடுத்தடுத்த|அடுத்தடுத்து|தொடர்ச்சியான|அருகருகே|அடுத்துள்ள/.test(ta))flag('Review','Check whether the Tamil wording requires adjacent terms')
 const cube=en.replace(/\s+/g,'').match(/^(?:if)?1³\+2³\+3³\+(?:…|\.{3})\+k³=(\d+)(?:thenfind|[,.?]|$)/i)
 if(cube&&Number.isSafeInteger(+cube[1])){
 const endpoint=(Math.sqrt(1+8*Math.sqrt(+cube[1]))-1)/2
 if(!Number.isInteger(endpoint)||endpoint<4)flag('Review','The sum of consecutive cubes has no valid integer endpoint. Verify the printed total.')
 }
 for(const msg of meaningCues(en,ta))flag('High',msg)
 return {issues,notes}
}
if(typeof module!='undefined')module.exports=audit


function meaningCues(en,ta){
 const pairs=[
 [/\bat least\b|\bminimum\b/i,/குறைந்த(?:து|பட்ச)|குறைந்த அளவு/,/\bat most\b|\bmaximum\b/i,/அதிகபட்ச|அதிகமாகாமல்/],
 [/\bgreater than\b|\bmore than\b/i,/அதிகமான|அதிகமாக|விட அதிகம்/,/\bless than\b|\bfewer than\b/i,/குறைவான|குறைவாக|விட குறைவு/],
 [/\bincreas(?:e|es|ed|ing)\b/i,/அதிகரி|அதிகரிக்|உயரும்/,/\bdecreas(?:e|es|ed|ing)\b/i,/குறைகி|குறையு|குறைந்தது/],
 [/\blargest\b|\bgreatest\b/i,/மிகப்பெரிய|மிகப் பெரிய/,/\bsmallest\b|\bleast value\b/i,/மிகச்சிறிய|மிகச் சிறிய/],
 [/\bbefore\b/i,/முன்பு|முன்னர்/,/\bafter\b/i,/பின்னர்|பிறகு|பின்\s/],
 [/\bparallel\b/i,/இணையான|இணைக்கோடு/,/\bperpendicular\b/i,/செங்குத்து/],
 [/\bclockwise\b/i,/கடிகார திசையில்/,/\b(?:counterclockwise|anticlockwise)\b/i,/எதிர்க் கடிகார|கடிகார திசைக்கு எதிராக/],
 [/\bmelting\b/i,/உருகு/,/\bfreezing\b/i,/உறை/],
 [/\bnumerator\b/i,/தொகுதி/,/\bdenominator\b/i,/பகுதி/]
 ]
 const out=[]
 for(const [a,b,c,d] of pairs){
 const l=en.match(a),r=en.match(c),t=ta.match(b),u=ta.match(d)
 if(!!l===!!r||!!t===!!u)continue
 if(l&&u||r&&t)out.push('Check opposite meanings · '+(l||r)[0]+' ↔ '+(t||u)[0])
 }
 const expr=s=>[...s.matchAll(/(\d+(?:\.\d+)?)\s*(≤|≥|<=|>=|[<>÷×+−*/-])\s*(\d+(?:\.\d+)?)/g)].map(([,a,op,b])=>{
 op=({'−':'-','÷':'/','×':'*','<=':'≤','>=':'≥'})[op]||op
 if(['+','*'].includes(op)&&+a>+b)[a,b]=[b,a]
 if(['>','≥'].includes(op)){[a,b]=[b,a];op=op==='>'?'<':'≤'}
 return a+op+b
 }).sort()
 const x=expr(en),y=expr(ta)
 if(x.length&&x.length===y.length&&String(x)!==String(y))out.push('Check operand order or operation · '+x.join(', ')+' ↔ '+y.join(', '))
 return out
}
