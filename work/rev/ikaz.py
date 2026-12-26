"""English cockpit warnings, spoken by a male voice, added after the radio phrases.
usage: ikaz.py voices-dir   (Piper en_US john, public domain recordings from LibriVox)
Extends konya/telsiz.bin and src/telsiz.json; running it again replaces its own clips.
Run it after telsiz.py, which writes both files from scratch."""
import sys,json,io,wave
import numpy as np
from scipy.signal import resample_poly,butter,sosfilt
from telsiz import encode,RATE
HOURS='One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split()
LINES={'missile':'Missile! Missile!','lock':'Locked.','flare':'Flare!','chaff':'Chaff!','flare2':'Flare! Flare!','chaff2':'Chaff! Chaff!',
 'left':'Break left! Break left!','right':'Break right! Break right!','clear':'Missile defeated.','empty':'Countermeasures empty.','fox2':'Fox two!','fox3':'Fox three!',
 **{'at.%d'%(i+1):h+" o'clock!" for i,h in enumerate(HOURS)}}
PITCH=1.07 # below 1 is higher, above is deeper
def main():
 from piper import PiperVoice,SynthesisConfig
 b=sys.argv[1]+'/vits-piper-en_US-john-medium/en_US-john-medium.onnx';v=PiperVoice.load(b,b+'.json')
 table=json.load(open('src/telsiz.json'));old=[k for k in table if k.startswith('c:w.')]
 data=open('../../konya/telsiz.bin','rb').read()
 if old:data=data[:min(table[k][0] for k in old)]
 for k in old:del table[k]
 sos=butter(3,[230,4300],'bandpass',fs=RATE,output='sos')
 for key,text in LINES.items():
  f=io.BytesIO()
  with wave.open(f,'wb') as w:v.synthesize_wav(text,w,syn_config=SynthesisConfig(length_scale=.74/PITCH,noise_scale=.45,noise_w_scale=.45))
  f.seek(0)
  with wave.open(f) as w:x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f8')/32768;fs=w.getframerate()
  x=resample_poly(x,int(RATE*PITCH),fs)
  e=np.sqrt(np.convolve(x*x,np.ones(110)/110,'same'));on=np.flatnonzero(e>max(.006,.03*e.max()));x=x[max(0,on[0]-120):on[-1]+300]
  # hard and close, as it sounds in a helmet: levelled, pushed, band limited
  level=np.sqrt(np.convolve(x*x,np.ones(500)/500,'same'));x=x/(level+.12*level.max());y=sosfilt(sos,x/abs(x).max());y=np.tanh(y*2.6);y=y/abs(y).max()*.92
  n=50;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);y=np.clip(y*32767,-32768,32767).astype(int)
  table['c:w.'+key]=[len(data),len(y),text];data+=encode(y)
 open('../../konya/telsiz.bin','wb').write(data);json.dump(table,open('src/telsiz.json','w'),ensure_ascii=False,separators=(',',':'))
 print(len(LINES),'ikaz',len(data),'bayt')
if __name__=='__main__':main()
