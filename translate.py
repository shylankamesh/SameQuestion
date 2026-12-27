"""Local Tamil to English translation. No English original or key enters this process."""
import sys,json,re,unicodedata
from pathlib import Path
work=Path(__file__).resolve().parent/'runtime'
sys.path.insert(0,str(work/'translation-libs'))
import numpy as np,onnxruntime as ort,sentencepiece as sp
root=work/('indic-large' if '--large' in sys.argv else 'indic')
def vocab(side):return json.loads((root/f'dict.{side}.json').read_text(encoding='utf8'))
source=vocab('SRC')
target={v:k for k,v in vocab('TGT').items()}
tokenizer=sp.SentencePieceProcessor(model_file=str(root/'model.SRC'))
opts=ort.SessionOptions()
opts.intra_op_num_threads=3
opts.inter_op_num_threads=1
def session(name):return ort.InferenceSession(str(root/(name+'.onnx')),sess_options=opts,providers=['CPUExecutionProvider'])
encoder,decoder,cached=map(session,['encoder_model','decoder_model','decoder_with_past_model'])
def normalize(s):
 s=unicodedata.normalize('NFC',s).replace('\u200c','').replace('\u200b','')
 s=re.sub(r'([,;:!?()"])',r' \1 ',s)
 s=re.sub(r'(?<!\d)\.|\.(?!\d)',' . ',s)
 return ''.join(chr(ord(c)-0x280) if '\u0b80'<=c<='\u0bef' else c for c in s).strip()
def infer(pieces):
 ids=np.array([[source['tam_Taml'],source['eng_Latn']]+[source.get(p,3) for p in pieces]+[2]],dtype=np.int64)
 mask=np.ones_like(ids)
 hidden=encoder.run(None,{'input_ids':ids,'attention_mask':mask})[0]
 kv=None;word=2;out=[]
 for step in range(min(252,len(pieces)*3+30)):
  feed={'input_ids':np.array([[word]],dtype=np.int64),'encoder_attention_mask':mask}
  if kv is None:
   feed['encoder_hidden_states']=hidden
   result=decoder.run(None,feed)
  else:
   feed.update(kv)
   result=cached.run(None,feed)
  word=int(result[0][0,-1].argmax())
  if word==2:break
  out.append(target.get(word,'<?>'))
  kv={f'past_key_values.{i}.{side}.{kind}':result[4*i+offset+1] for i in range(18) for offset,(side,kind) in enumerate([('decoder','key'),('decoder','value'),('encoder','key'),('encoder','value')])}
 else:raise ValueError('Incomplete translation')
 text=''.join(out).replace('▁',' ').strip()
 return re.sub(r'\s+([.,;:?!])',r'\1',text)
def translate_chunk(tokens,depth=0):
 if not tokens:return ''
 if len(tokens)<=250:
  try:
   answer=infer(tokens)
   if not answer or re.search(r'(.{10,60})\1{3}',answer):raise ValueError('Repetitive translation')
   return answer
  except ValueError:
   if len(tokens)<20 or depth>=4:raise
 if depth>=4:raise ValueError('Passage exceeds translation limit')
 middle=len(tokens)//2
 boundaries=[i for i in range(max(1,middle-len(tokens)//4),min(len(tokens),middle+len(tokens)//4)) if tokens[i].startswith('▁')]
 if not boundaries:raise ValueError('No safe split point')
 cut=min(boundaries,key=lambda i:(tokens[i-1].strip('▁') not in '.?!,;:',abs(i-middle)))
 return translate_chunk(tokens[:cut],depth+1)+' '+translate_chunk(tokens[cut:],depth+1)
def translate(text):
 if not re.search('[\u0b80-\u0bff]',text):return text
 text=re.sub(r'(?:\.\s*){6,}', ' ... ',text)
 parts=[];chunk=[]
 for sentence in re.split(r'(?<=[.?!])\s+|\n+',text):
  tokens=tokenizer.encode(normalize(sentence),out_type=str)
  if len(tokens)>1500:raise ValueError('Sentence exceeds translation limit')
  if chunk and len(chunk)+len(tokens)>220:parts.append(translate_chunk(chunk));chunk=[]
  chunk.extend(tokens)
 if chunk:parts.append(translate_chunk(chunk))
 return ' '.join(parts)
if __name__=='__main__':
 for line in sys.stdin:
  try:
   strings=json.loads(line)
   print(json.dumps({'texts':[translate(x) for x in strings]}),flush=True)
  except Exception as e:print(json.dumps({'error':str(e)[:240]}),flush=True)
