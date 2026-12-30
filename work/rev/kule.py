"""Voices of the controllers: a calm, official woman in the tower and on the ground
frequency, another one on approach and on the information broadcast.
usage: kule.py model-dir   (Supertonic 3 for sherpa-onnx, MIT code, Turkish)
Run after telsiz.py, ikaz.py, betty.py and gemises.py: it records the k: and r: clips
of telsiz.py anew and puts them in the place of the old ones."""
import sys,json
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import resample_poly,butter,sosfilt
import telsiz
from telsiz import encode,RATE
CAST=dict(k=(4,1.12,280,3700,3),r=(3,1.12,320,3500,5)) # speaker, speed, band, noise
def record(job):
 role,items,d=job;import sherpa_onnx as so
 v=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1,supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=d+'/duration_predictor.int8.onnx',text_encoder=d+'/text_encoder.int8.onnx',vector_estimator=d+'/vector_estimator.int8.onnx',vocoder=d+'/vocoder.int8.onnx',tts_json=d+'/tts.json',unicode_indexer=d+'/unicode_indexer.bin',voice_style=d+'/voice.bin'))))
 sid,speed,lo,hi,noise=CAST[role];sos=butter(4,[lo,hi],'bandpass',fs=RATE,output='sos');rs=np.random.RandomState(3);out=[]
 for key,(shown,spoken) in items:
  g=so.GenerationConfig();g.sid=sid;g.speed=speed;g.num_steps=6;g.extra['lang']='tr'
  best=None
  for text in (spoken,spoken.rstrip(' ,.')+'.',spoken.rstrip(' ,.')):# very short phrases sometimes lose a word: say them again
   a=v.generate(text[0].upper()+text[1:],g);x=np.array(a.samples,dtype='f8');x=resample_poly(x,RATE,a.sample_rate)
   e=np.sqrt(np.convolve(x*x,np.ones(110)/110,'same'));on=np.flatnonzero(e>max(.006,.03*e.max()));x=x[max(0,on[0]-160):on[-1]+400]
   if best is None or len(x)>len(best):best=x
   if len(best)/RATE>.045*len(spoken):break
  x=best
  y=sosfilt(sos,x);y=np.tanh(y/np.percentile(abs(y),99.6)*1.15);y=y/abs(y).max()*.82+rs.randn(len(y))*.0011*noise
  n=60;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);out.append((role+':'+key,shown,np.clip(y*32767,-32768,32767).astype(int)))
 return out
def ship():
 """The phrases of TCG Anadolu, from gemises.py."""
 g={};exec(''.join(l for l in open('gemises.py') if l[:2] in('n=','K=','R=')),g)
 for role in 'KR':getattr(telsiz,role.lower()).update({k:(v,v) for k,v in g[role].items()})
def main():
 ship()
 table=json.load(open('src/telsiz.json'));data=open('../../konya/telsiz.bin','rb').read()
 only=sys.argv[2:];jobs=[]
 for role in 'kr':
  items=[(a,b) for a,b in getattr(telsiz,role).items() if not only or role+':'+a in only];n=2
  jobs+=[(role,items[i::n],sys.argv[1]) for i in range(n) if items[i::n]]
 with ProcessPoolExecutor(4) as ex:clips={k:(s,x) for part in ex.map(record,jobs) for k,s,x in part}
 out=bytearray();new={};odd=[]
 for key,(at,n,shown) in table.items():
  if key in clips:
   s,x=clips.pop(key);b=encode(x)
   if not .5<len(x)/n<1.9:odd.append((key,round(n/RATE,2),round(len(x)/RATE,2),s))
   new[key]=[len(out),len(x),s]
  else:b=data[at:at+(n+1)//2];new[key]=[len(out),n,shown]
  out+=b
 for key,(s,x) in clips.items():new[key]=[len(out),len(x),s];out+=encode(x)
 open('../../konya/telsiz.bin','wb').write(out);json.dump(new,open('src/telsiz.json','w'),ensure_ascii=False,separators=(',',':'))
 print(len(new),'ifade',len(out),'bayt');print('uzunluğu değişen:',odd)
if __name__=='__main__':main()
