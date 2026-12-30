"""Record the radio phrases. Numbers are read as numbers, in whole phrases.
usage: telsiz.py voices-dir   (Piper tr_TR fahrettin and fettah, both CC0)
Writes konya/telsiz.bin (IMA ADPCM, 11.025 kHz mono) and src/telsiz.json."""
import sys,json,io,wave,re
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.signal import resample_poly,butter,sosfilt
RATE=11025
ones='sıfır bir iki üç dört beş altı yedi sekiz dokuz'.split();tens=' on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split(' ')
def say(n):
 if n<10:return ones[n]
 t=''
 if n>=1000:t+=('' if n//1000==1 else say(n//1000)+' ')+'bin ';n%=1000
 if n>=100:t+=('' if n//100==1 else ones[n//100]+' ')+'yüz ';n%=100
 if n>=10:t+=tens[n//10]+' ';n%=10
 if n:t+=ones[n]
 return t.strip()
fields=json.load(open('src/meydanlar.json'))
ports=dict(ltag='İncirlik',ltaf='Şakirpaşa',ltdb='Çukurova',ltfg='Gazipaşa',ltan='Konya')
ports.update({f['icao'].lower():f['name'] for f in fields})
radars=dict(adana='Adana Yaklaşma',konya='Konya Yaklaşma',antalya='Antalya Yaklaşma',ankara='Ankara Kontrol',
 istanbul='İstanbul Yaklaşma',izmir='İzmir Yaklaşma',dalaman='Dalaman Yaklaşma',esenboga='Esenboğa Yaklaşma',samsun='Samsun Yaklaşma',
 trabzon='Trabzon Yaklaşma',erzurum='Erzurum Yaklaşma',diyarbakir='Diyarbakır Yaklaşma',gaziantep='Gaziantep Yaklaşma',kayseri='Kayseri Yaklaşma')
runways=sorted({'05','23','03L','21R','03R','21L','08','26','01L','19R','01R','19L',*(e for f in fields for r in f['runways'] for e in r['ends'])})
bands=json.load(open('src/frekans.json'))
freqs=sorted({'122.1','126.5','124.4','124.35','132.7','121.9','120.5','119.5','119.225','119.1','118.175','120.1','118.1',
 *(str(float(v)) for b in bands.values() for v in b.values())})
def rw(r):
 n=int(r[:2]);return ('sıfır '+ones[n] if n<10 else say(n))+dict(L=' sol',R=' sağ',C=' orta').get(r[2:],'')+' pisti'
def fr(f):
 a,b=f.split('.');return say(int(a))+' nokta '+say(int(b))
p,k,r,c={},{},{},{}
# text shown, optional text spoken, trailing sign gives the intonation
for role in (p,k,r):
 for key,name in (('solo','Solotürk 21'),('fantom','Fantom 303'),('raptor','Raptor 191'),('typhoon','Tayfun 47'),('lightning','Şimşek 242'),('asena','Asena 01'),('baris','Barış 01'),('hornet','Hornet 105'),('kaan','MMU Kaan'),('turkish','Turkish 1923')):
  spoken=dict(solo='Solotürk yirmi bir',fantom='Fantom üç yüz üç',raptor='Raptır yüz doksan bir',typhoon='Tayfun kırk yedi',lightning='Şimşek iki yüz kırk iki',asena='Asena sıfır bir',baris='Barış sıfır bir',hornet='Hornet yüz beş',kaan='Me me u Kaan',turkish='Törkiş on dokuz yirmi üç')[key]
  role[key]=(name+',',spoken+',');role[key+'.']=(name+'.',spoken+'.')
for a,n in ports.items():
 for role in (p,k):role['tower.'+a]=(n+' Kule,',)*2
 r['to.'+a]=(n+' Kule ile temas kurun,',)*2;p['to.'+a]=(n+' Kule,',)*2;k['to.'+a]=r['to.'+a]
 r['for.'+a]=(n+' Meydanı için,',)*2
for a,n in radars.items():
 for role in (p,r):role['radar.'+a]=(n+',',)*2
 k['to.'+a]=(n+' ile temas kurun,',)*2;r['to.'+a]=(n+' ile temas kurun,',)*2
for f in freqs:
 for role in (p,k,r):role['f.'+f]=('frekans '+f+'.' if role is not p else f+',','frekans '+fr(f)+'.' if role is not p else fr(f)+',')
for n in runways:
 for role in (p,k,r):role[n]=('Pist '+n+',',rw(n)+',')
for w,v in ((50,6),(230,8),(30,5),(210,9),(80,7),(260,10),(10,6),(190,11)):
 k['w.%d'%w]=('rüzgâr %d derece %d knot,'%(w,v),'rüzgâr %s derece, %s nat,'%(say(w),say(v)))
for n in range(1,41):
 p['a.%d'%n]=('%d.000 feet'%n+',',say(n*1000)+' fit,')
for n in (3,4,6,8,10,12,15,18):
 r['up.%d'%n]=('%d.000 feet’e tırmanış serbest.'%n,say(n*1000)+' fite tırmanış serbest.')
 r['down.%d'%n]=('%d.000 feet’e alçalma serbest.'%n,say(n*1000)+' fite alçalma serbest.')
 p['up.%d'%n]=('%d.000 feet’e tırmanıyoruz,'%n,say(n*1000)+' fite tırmanıyoruz,');p['down.%d'%n]=('%d.000 feet’e alçalıyoruz,'%n,say(n*1000)+' fite alçalıyoruz,')
for n in range(10,361,10):
 r['h.%d'%n]=('yön %d,'%n,'yön '+say(n)+',');p['h.%d'%n]=('yön %d,'%n,'yön '+say(n)+',')
for n in range(200,701,20):p['s.%d'%n]=('hız %d knot,'%n,'hız '+say(n)+' nat,')
# Ground control and the information broadcast.
for a,n in ports.items():
 b=bands.get(a.upper(),{})
 if 'gnd' in b:
  p['ground.'+a]=(n+' Yer,',)*2;k['ground.'+a]=(n+' Yer,',)*2
 if 'atis' in b:r['atis.'+a]=(n+' Meydanı bilgi yayını.',)*2
for w,v in ((50,6),(230,8),(30,5),(210,9),(80,7),(260,10),(10,6),(190,11)):
 r['wind.%d'%w]=('Rüzgâr %d derece %d knot.'%(w,v),'Rüzgâr %s derece, %s nat.'%(say(w),say(v)))
r['inuse']=('Kullanılan',)*2
r['wx']=('Görüş on kilometreden fazla. Basınç bin on üç. İlk temasta bilgiyi aldığınızı bildirin.',)*2
p['atisok']=('yayın bilgisini aldık,',)*2
def add(role,**kw):
 for key,t in kw.items():role[key]=(t,t) if isinstance(t,str) else t
add(p,start='apronda motor çalıştırma için hazırız.',startok='motor çalıştırma serbest, basınç bin on üç,',taxi='taksi için hazırız.',taxiok='bekleme noktasına taksi ediyoruz,',
 line='piste girip bekliyoruz,',ready='kalkışa hazırız.',go='kalkış serbest,',bye='iyi görevler,',hello='sizinle temas.',climb='kalkış sonrası, tırmanıştayız.',level='irtifa',
 inbound='yaklaşma için geliyoruz.',cont='yaklaşmaya devam,',final='son yaklaşmadayız, takımlar açık ve kilitli.',land='iniş serbest,',around='pas geçiyoruz.',
 touch='teker koyduk, yavaşlıyoruz.',vacate='müsait çıkıştan pisti terk edeceğiz,',clear='pisti terk ettik.',roger='anlaşıldı,',thanks='teşekkürler, iyi günler,',cleared='yaklaşma serbest,')
add(k,start='günaydın. Motor çalıştırma serbest, basınç bin on üç.',taxi='bekleme noktasına taksi serbest.',line='piste girin ve bekleyin.',go='kalkış serbest.',air='havada görüyoruz.',
 cont='sizi görüyoruz, yaklaşmaya devam edin, son yaklaşmada bildirin.',land='iniş serbest.',around='anlaşıldı, pas geçin. Pist istikametinde tırmanın, turda bildirin.',
 touch='hoş geldiniz. Müsait çıkıştan pisti terk edin.',clear='anlaşıldı. Yer kontrol ile temas,')
add(r,contact='radar teması var.',swap='radar değişimi tamamlandı, sizi ekranda görüyoruz.',leave='hava sahamızdan çıkıyorsunuz.',report='irtifanızı ve hızınızı bildirin.',roger='anlaşıldı, uçuşa devam edin.',
 cleared='yaklaşma serbest.',vector='radar vektörü,',here='Yaklaşma hattındasınız.',bye='iyi uçuşlar.')
add(c,ready=('Kalkış hızı hazır.','Kalkış hızı hazır.'),rotate=('Burun kalkıyor.',)*2,positive=('Pozitif tırmanış, takımlar yukarı.',)*2,down=('Takımlar açık, üç yeşil.',)*2,
 minimum=('Pist görüldü, iniyoruz.',)*2,power=('Tam güç, göstergeler normal.',)*2)
for n in (80,100,120,140,150):c['v.%d'%n]=('%d knot.'%n,say(n)+' nat.')
for n in (1000,500,200,100,50,30,10):c['h.%d'%n]=('%d feet.'%n,say(n)+' fit.')
# Cockpit announcements: countermeasures, weapon release and the Raptor's own.
for key,shown,spoken in (('flare','Flare.','Fleyr.'),('chaff','Chaff.','Çaf.'),('cm.empty','Karşı tedbir bitti.','Karşı tedbir bitti.'),
 ('missile','Füze! Füze!','Füze, füze!'),('fox2','Fox iki.','Foks iki.'),('fox3','Fox üç.','Foks üç.'),('rifle','Rifle.','Rayfıl.'),
 ('pickle','Bomba bırakıldı.','Bomba bırakıldı.'),('guns','Top ateşi.','Top ateşi.'),('raptor.ready','Raptor sistemleri hazır.','Raptır sistemleri hazır.'),
 ('raptor.bay','Silah yuvası açılıyor.','Silah yuvası açılıyor.'),('raptor.cruise','Süper seyir.','Süper seyir.'),('raptor.g','Yüksek G.','Yüksek ge.'),
 ('typhoon.ready','Tayfun sistemleri hazır.','Tayfun sistemleri hazır.'),('typhoon.brake','Hava freni açık.','Hava freni açık.'),('typhoon.chute','Paraşüt açıldı.','Paraşüt açıldı.'),('typhoon.meteor','Meteor yolda.','Meteor yolda.'),('typhoon.gear','İniş takımı kilitli.','İniş takımı kilitli.'),('typhoon.cruise','Ses üstü seyir.','Ses üstü seyir.'),('typhoon.g','Yüksek G.','Yüksek ge.'),
 ('solo.ready','Solotürk sistemleri hazır.','Solotürk sistemleri hazır.'),('fantom.ready','Fantom sistemleri hazır.','Fantom sistemleri hazır.'),('lightning.ready','Şimşek sistemleri hazır.','Şimşek sistemleri hazır.'),
 ('lightning.lift','Dikey uçuş, kapaklar açılıyor.','Dikey uçuş, kapaklar açılıyor.'),('lightning.hover','Askıdayız.','Askıdayız.'),('lightning.forward','İleri uçuşa geçiyoruz.','İleri uçuşa geçiyoruz.'),('lightning.land','Dikey iniş tamam.','Dikey iniş tamam.'),
 ('asena.ready','Asena sistemleri hazır.','Asena sistemleri hazır.'),('hornet.ready','Hornet sistemleri hazır.','Hornet sistemleri hazır.'),('kaan.ready','MMU Kaan sistemleri hazır.','Me me u Kaan sistemleri hazır.'),('turkish.ready','Kabin hazır, kapılar kapalı.','Kabin hazır, kapılar kapalı.'),('baris.ready','Barış Kartalı hazır.','Barış Kartalı hazır.'),('baris.radar','Radar yayında.','Radar yayında.'),('baris.link','Veri bağı açık.','Veri bağı açık.'),('baris.contact','Yeni temas.','Yeni temas.'),('baris.intercept','Önleme rotası gönderildi.','Önleme rotası gönderildi.'),('baris.clear','Gökyüzü temiz.','Gökyüzü temiz.'),('baris.warn','Dikkat, düşman yaklaşıyor.','Dikkat, düşman yaklaşıyor.'),('asena.boom','Kol iniyor.','Kol iniyor.'),('asena.contact','Temas. Yakıt akıyor.','Temas. Yakıt akıyor.'),
 ('w.fire','Motor yangını!','Motor yangını, motor yangını!')):
 c[key]=(shown,spoken)
CAST=dict(p=('fahrettin',.86,1,300,3300,3),k=('fettah',.88,1,320,3200,4),r=('fettah',.97,1.1,360,3000,7),c=('fahrettin',.84,1,110,4700,0))
def record(job):
 role,items,folder=job
 from piper import PiperVoice,SynthesisConfig
 name,length,pitch,lo,hi,noise=CAST[role]
 b='%s/vits-piper-tr_TR-%s-medium/tr_TR-%s-medium.onnx'%(folder,name,name);v=PiperVoice.load(b,b+'.json')
 sos=butter(4,[lo,min(hi,5200)],'bandpass',fs=RATE,output='sos');rs=np.random.RandomState(3);out=[]
 for key,(shown,spoken) in items:
  f=io.BytesIO()
  with wave.open(f,'wb') as w:v.synthesize_wav(spoken[0].upper().replace('I','I')+spoken[1:],w,syn_config=SynthesisConfig(length_scale=length*pitch,noise_scale=.5,noise_w_scale=.6))
  f.seek(0)
  with wave.open(f) as w:x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f8')/32768;fs=w.getframerate()
  x=resample_poly(x,RATE,int(fs*pitch))
  e=np.sqrt(np.convolve(x*x,np.ones(110)/110,'same'));on=np.flatnonzero(e>max(.006,.02*e.max()))
  x=x[max(0,on[0]-220):on[-1]+500];x=x/np.percentile(abs(x),99.6)
  y=sosfilt(sos,x)
  y=np.tanh(y*(1.75 if role!='c' else 1.15));y=y/abs(y).max()*.82+rs.randn(len(y))*.0011*noise
  n=60;y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n)
  out.append((role+':'+key,shown,np.clip(y*32767,-32768,32767).astype(int)))
 return out
STEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
MOVE=[-1,-1,-1,-1,2,4,6,8]
def encode(x):
 p=i=0;out=bytearray()
 for j,s in enumerate(x):
  t=STEP[i];d=int(s)-p;n=8 if d<0 else 0;d=abs(d);v=t>>3
  if d>=t:n|=4;d-=t;v+=t
  if d>=t>>1:n|=2;d-=t>>1;v+=t>>1
  if d>=t>>2:n|=1;v+=t>>2
  p=max(-32768,min(32767,p-v if n&8 else p+v));i=max(0,min(88,i+MOVE[n&7]))
  if j&1:out[-1]|=n<<4
  else:out.append(n)
 return bytes(out)
if __name__=='__main__':
 add='--add' in sys.argv # record only what is missing and append it
 old=json.load(open('src/telsiz.json')) if add else {}
 jobs=[]
 for role,d in (('p',p),('k',k),('r',r),('c',c)):
  items=[(a,b) for a,b in d.items() if role+':'+a not in old];half=len(items)//2 if role=='p' and not add else 0
  if not items:continue
  jobs+=[(role,items[:half],sys.argv[1]),(role,items[half:],sys.argv[1])] if half else [(role,items,sys.argv[1])]
 with ProcessPoolExecutor(4) as ex:clips=[v for part in ex.map(record,jobs) for v in part]
 with ProcessPoolExecutor(4) as ex:bodies=list(ex.map(encode,[v[2] for v in clips],chunksize=20))
 table=old;data=open('../../konya/telsiz.bin','rb').read() if add else b''
 for (key,shown,x),b in zip(clips,bodies):
  table[key]=[len(data),len(x),shown];data+=b
 open('../../konya/telsiz.bin','wb').write(data)
 json.dump(table,open('src/telsiz.json','w'),ensure_ascii=False,separators=(',',':'))
 print(len(table),'ifade',round(sum(len(v[2]) for v in clips)/RATE),'sn',len(data),'bayt')
