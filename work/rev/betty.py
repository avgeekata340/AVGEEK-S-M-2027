"""The voice of the aircraft: the calm woman pilots know from real cockpits, added after ikaz.py.
usage: betty.py voices-dir   (Piper en_US ljspeech, public domain recordings)
Extends konya/telsiz.bin and src/telsiz.json; running it again replaces its own clips."""
import sys,json,io,wave
import numpy as np
from scipy.signal import resample_poly,butter,sosfilt
from telsiz import encode,RATE
# What is said twice in the cockpit is written once here and repeated.
LINES={'pull':('Pull up!',2,.16),'altitude':('Altitude.',2,.2),'bingo':('Bingo.',2,.24),'fuel':('Fuel low.',2,.24),'warning':('Warning.',2,.2),'caution':('Caution.',2,.2),
 'fire':('Engine fire.',2,.2),'speed':('Speed low. Recover.',1,0),'gear':('Landing gear.',2,.2),'hyd':('Flight controls.',2,.2),'sink':('Sink rate.',2,.16),'bank':('Bank angle.',2,.16)}
def main():
 from piper import PiperVoice,SynthesisConfig
 b=sys.argv[1]+'/vits-piper-en_US-ljspeech-medium/en_US-ljspeech-medium.onnx';v=PiperVoice.load(b,b+'.json')
 table=json.load(open('src/telsiz.json'));old=[k for k in table if k.startswith('c:b.')]
 data=open('../../konya/telsiz.bin','rb').read()
 if old:data=data[:min(table[k][0] for k in old)]
 for k in old:del table[k]
 sos=butter(3,[300,4600],'bandpass',fs=RATE,output='sos')
 for key,(text,times,gap) in LINES.items():
  f=io.BytesIO()
  with wave.open(f,'wb') as w:v.synthesize_wav(text,w,syn_config=SynthesisConfig(length_scale=.92 if key=='pull' else 1,noise_scale=.25,noise_w_scale=.2))
  f.seek(0)
  with wave.open(f) as w:x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f8')/32768;fs=w.getframerate()
  x=resample_poly(x,RATE,fs)
  e=np.sqrt(np.convolve(x*x,np.ones(110)/110,'same'));on=np.flatnonzero(e>max(.004,.03*e.max()));x=x[max(0,on[0]-120):on[-1]+300]
  y=sosfilt(sos,x);y/=abs(y).max();y=np.tanh(y*1.8);y=y/abs(y).max()*.9
  n=60;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n)
  out=[]
  for i in range(times):out+=[y]+([np.zeros(int(gap*RATE))] if i<times-1 else [])
  y=np.clip(np.concatenate(out)*32767,-32768,32767).astype(int)
  table['c:b.'+key]=[len(data),len(y),' '.join([text]*times)];data+=encode(y)
  print(key,round(len(y)/RATE,2),'s')
 open('../../konya/telsiz.bin','wb').write(data);json.dump(table,open('src/telsiz.json','w'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':main()
