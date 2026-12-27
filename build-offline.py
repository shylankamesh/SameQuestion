from pathlib import Path
import re
root=Path(__file__).resolve().parent
s=(root/'index.html').read_text(encoding='utf8')
for name in ['solver','examples','audit']:
 src=(root/(name+'.js')).read_text(encoding='utf-8-sig')
 assert '</script' not in src.lower()
 s=s.replace('<script src="'+name+'.js"></script>','<script>\n'+src+'\n</script>')
s=s.replace('<meta charset=utf-8>',"""<meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">""")
s=s.replace('</head>',"""<style>
#run,#model,#meaning,#singleLabel,#alignChoices,#mapping,#mapping+br,.serverOnly{display:none!important}
.portable{padding:12px 16px;border-radius:12px;background:#e7f7f4;color:#155b57;margin:10px 0;font-size:14px}
</style></head>""")
s=s.replace('<main>','<main><div class="portable"><b>Offline edition</b> · Review examples, paste text or import JSON. Export your review before closing. AI and PDF scanning require the server edition.</div>')
s=s.replace('Import exam papers · PDF and scanned pages','Import text or saved reviews').replace('English extracted text','English text').replace('Tamil extracted text','Tamil text')
i=s.index('<p>Choose two PDFs')
j=s.index('<small>Use separate lines',i)
s=s[:i]+'<div hidden class="serverOnly">'+s[i:j]+'</div>'+s[j:]
s=s.replace('<h4>Option alignment</h4>','').replace("location.protocol==='file:'",'true').replace('For AI, run node server.js in the app folder and open http://127.0.0.1:4325','Offline rule checks only. Confirm answers with a reviewer.')
s=s.replace("if(!t.passed)return","if(t.passed){t.status='Rule checks passed. Meaning still requires separate review in the server edition.';labView()}\n return")
s=s.replace('Only passing rule checks go to local AI for a separate meaning review.','The offline test only compares rule-based answer sets.')
assert '<script src=' not in s
(root/'SameQuestion-Offline.html').write_text(s,encoding='utf8')
