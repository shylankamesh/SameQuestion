import json, pathlib, subprocess,hashlib,concurrent.futures
import sys
here=pathlib.Path(__file__).resolve().parent
work=here/'runtime'
work.mkdir(exist_ok=True)
d=json.loads((here/'indic-manifest.json').read_text())
subprocess.run([sys.executable,'-m','pip','install','--target',str(work/'translation-libs'),'--only-binary=:all:','-r',str(here/'translation-requirements.txt')],check=True)
root=work/'indic';root.mkdir(exist_ok=True)
def download(x):
 n=x['rfilename']
 if not (n.endswith(('.onnx','.data','.SRC','.TGT')) or n in ['dict.SRC.json','dict.TGT.json','config.json','generation_config.json']):return
 f=root/n
 if not f.exists() or f.stat().st_size!=x['size']:
  subprocess.run(['curl.exe','-fsSL','--retry','3','-o',str(f),'https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8/resolve/'+d['sha']+'/'+n],check=True)
 assert f.stat().st_size==x['size']
 if hashlib.sha256(f.read_bytes()).hexdigest()!=x['sha256']:raise ValueError('Checksum mismatch for '+n)
 print(n,flush=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(download,d['siblings']))
