"""Turkish airfields from OurAirports runways and Overture ground plans, town names and the
country chart. usage: meydan.py raw-dir data-dir src-dir   (after turkiye.py)"""
import sys,csv,gzip,json,math,collections,numpy as np,pyarrow.parquet as pq,shapely
from pathlib import Path
from PIL import Image
raw=Path(sys.argv[1]);out=Path(sys.argv[2]);src=Path(sys.argv[3])
sys.argv=['x',str(raw),str(out)]
sys.path.insert(0,str(Path(__file__).parent))
import turkiye as T
NICE={'LTAB':'Güvercinlik','LTAC':'Esenboğa','LTAD':'Etimesgut','LTAE':'Akıncı','LTAH':'Afyon','LTAI':'Antalya','LTAJ':'Gaziantep','LTAL':'Kastamonu','LTAO':'Tulga','LTAP':'Merzifon','LTAR':'Sivas','LTAS':'Zonguldak','LTAT':'Malatya','LTAU':'Kayseri','LTAV':'Sivrihisar','LTAW':'Tokat','LTAY':'Denizli Çardak','LTAZ':'Kapadokya','LTBA':'Atatürk','LTBD':'Aydın','LTBF':'Balıkesir','LTBG':'Bandırma','LTBH':'Çanakkale','LTBI':'Eskişehir','LTBJ':'Adnan Menderes','LTBL':'Çiğli','LTBN':'Kütahya','LTBO':'Uşak','LTBP':'Yalova','LTBQ':'Cengiz Topel','LTBR':'Yenişehir','LTBS':'Dalaman','LTBT':'Akhisar','LTBU':'Çorlu','LTBV':'Imsık','LTBX':'Samandıra','LTBY':'Hasan Polatkan','LTBZ':'Zafer','LTCA':'Elazığ','LTCB':'Ordu Giresun','LTCC':'Diyarbakır','LTCD':'Erzincan','LTCE':'Erzurum','LTCF':'Kars','LTCG':'Trabzon','LTCI':'Van','LTCJ':'Batman','LTCK':'Muş','LTCL':'Siirt','LTCM':'Sinop','LTCN':'Kahramanmaraş','LTCO':'Ağrı','LTCP':'Adıyaman','LTCR':'Mardin','LTCS':'Şanlıurfa','LTCT':'Iğdır','LTCU':'Bingöl','LTCV':'Şırnak','LTCW':'Yüksekova','LTDA':'Hatay','LTFA':'Kaklıç','LTFB':'Selçuk','LTFC':'Isparta','LTFD':'Koca Seyit','LTFE':'Milas Bodrum','LTFH':'Samsun Çarşamba','LTFJ':'Sabiha Gökçen','LTFK':'Gökçeada','LTFM':'İstanbul','LTFO':'Rize Artvin','TR-0018':'Bolu','TR-0295':'Sivrihisar SHM'}
DONE={'LTAG','LTAF','LTDB','LTFG','LTAN'}
A,rw=T.fields();X,Z=T.X,T.Z
water=np.load(raw/'frac.npz')['f'][2];H=np.load(raw/'h.npy')
freq=collections.defaultdict(dict)
for r in csv.DictReader(open(raw/'freq.csv')):
 v=float(r['frequency_mhz'])
 if 117.9<v<137:freq[r['airport_ident']].setdefault(r['type'],v)
ports=collections.defaultdict(list)
for r in pq.read_table(raw/'ports.parquet').to_pylist():
 g=shapely.from_wkb(r['geometry'])
 for q in getattr(g,'geoms',[g]):
  pts=np.array(q.exterior.coords if q.geom_type=='Polygon' else q.coords)
  if len(pts)<2:continue
  p=np.c_[X(pts[:,0]),Z(pts[:,1])];ports[r['class']].append((p.mean(0),p,q.geom_type))
def near(cls,c,r):return [v for v in ports[cls] if np.hypot(*(v[0]-c))<r]
def ends(a,r):
 """Projected thresholds of a runway, from the table or else from the mapped runway."""
 c=np.array([X(float(a['longitude_deg'])),Z(float(a['latitude_deg']))])
 if r['le_latitude_deg'] and r['he_latitude_deg']:
  p=np.array([X(float(r['le_longitude_deg'])),Z(float(r['le_latitude_deg']))]);q=np.array([X(float(r['he_longitude_deg'])),Z(float(r['he_latitude_deg']))])
  return p,q
 length=int(r['length_ft'])*.3048
 hd=float(r['le_heading_degT']) if r['le_heading_degT'] else int(''.join(filter(str.isdigit,r['le_ident'])) or 0)*10+6
 d=np.array([math.sin(math.radians(hd)),-math.cos(math.radians(hd))])
 lines=[v for v in near('runway',c,3500) if np.ptp(v[1]@d)>length*.6]
 if lines:
  side={'L':-1,'R':1}.get(r['le_ident'][-1],0);across=np.array([-d[1],d[0]])
  v=sorted(lines,key=lambda v:v[0]@across)[0 if side<0 else -1 if side>0 else len(lines)//2];c=(v[1][np.argmin(v[1]@d)]+v[1][np.argmax(v[1]@d)])/2
 return c-d*length/2,c+d*length/2
fields=[];plans=[];RUNS={}
for code in sorted(rw):
 if code in DONE:continue
 a=A[code];R=[]
 for r in rw[code]:
  p,q=ends(a,r);v=q-p;L=float(np.hypot(*v))
  if L<400:continue
  R.append(dict(p=p,q=q,c=(p+q)/2,L=L,w=max(30,min(60,round(int(r['width_ft'] or 150)*.3048))),h=math.degrees(math.atan2(v[0],-v[1]))%360,ends=[r['le_ident'],r['he_ident']]))
 if not R:continue
 RUNS[code]=[(r['p'],r['q']) for r in R]
 main=max(R,key=lambda r:r['L']);hd=main['h']
 for r in R:
  if abs((r['h']-hd+180)%360-180)>90:r['p'],r['q']=r['q'],r['p'];r['ends']=r['ends'][::-1];r['h']=(r['h']+180)%360
 d=np.array([math.sin(math.radians(hd)),-math.cos(math.radians(hd))]);across=np.array([-d[1],d[0]])
 par=[r for r in R if abs((r['h']-hd+180)%360-180)<7]
 par.sort(key=lambda r:(r is not main,abs((r['c']-main['c'])@across)))
 groups=[]
 for r in par:
  x=(r['c']-main['c'])@across
  for g in groups:
   if len(g)<2 and 150<abs((g[0]['c']-main['c'])@across-x)<1200:g.append(r);break
  else:groups.append([r])
 el=float(a['elevation_ft'])*.3048 if a['elevation_ft'] else float(H[int((main['c'][1]-T.N)/500),int((main['c'][0]-T.W)/500)])
 kind='base' if 'Air Base' in a['name'] else 'civil' if a['scheduled_service']=='yes' else 'small'
 for gi,g in enumerate(groups[:3]):
  g.sort(key=lambda r:(r['c']-main['c'])@across)
  centre=np.mean([r['c'] for r in g],0);pair=0.
  if len(g)==2:pair=float(abs((g[1]['c']-g[0]['c'])@across)/2)
  length=max(r['L'] for r in g)
  # ground plan: widest apron beside this runway group
  best=None
  for m,p,t in near('apron',centre,2600):
   u=(m-centre)@across;v=(m-centre)@d
   if t!='Polygon' or abs(u)>850 or abs(u)<pair+60 or abs(v)>length/2+200:continue
   area=shapely.Polygon(p).area
   if not best or area>best[0]:best=(area,u,v)
  side=1.;stand=pair+270;along=0.
  if best:side=1. if best[1]>0 else -1.;stand=float(np.clip(abs(best[1]),pair+210,600));along=float(np.clip(best[2],-length/2+260,length/2-260))
  lane=max(pair+110,stand-110)
  cc=[centre+d*s*length/2+across*t for s in(-1,-.5,0,.5,1) for t in(-900,-500,0,500,900)]
  wet=np.mean([water[min(3039,max(0,int((z-T.N)/250))),min(6999,max(0,int((x-T.W)/250)))] for x,z in cc])/255
  name=NICE.get(code) or a['municipality'].split(',')[0]
  f=dict(code=code+('' if not gi else str(gi+1)),icao=code,name=name,kind=kind,h=round(el,1),x=round(float(centre[0]),1),z=round(float(centre[1]),1),heading=round(hd,2),length=round(length),width=g[0]['w'],pair=round(pair,1),
   runways=[dict(x=round(float(r['c'][0]),1),z=round(float(r['c'][1]),1),length=round(r['L']),width=r['w'],ends=r['ends']) for r in g],
   ramp=[round(side*lane),round(side*stand),round(along)],wet=bool(wet>.12),intl='International' in a['name'],
   twr=freq[code].get('TWR'),app=freq[code].get('APP'),lat=round(float(a['latitude_deg']),4),lon=round(float(a['longitude_deg']),4))
  fields.append(f)
 for cls,kind_ in(('apron','a'),('taxiway','t')):
  for m,p,t in near(cls,main['c'],3600):
   q=shapely.simplify(shapely.LineString(p),3)
   plans.append([kind_,[[round(float(x)),round(float(z))] for x,z in q.coords]])
# Fields shared by airliners and the air force.
for f in fields:f['joint']=f['code'] in('LTAU','LTCC','LTAT','LTBF','LTAP','LTCE','LTCJ')
def local(f,x,z):
 a=math.radians(f['heading']);dx,dz=math.sin(a),-math.cos(a);x-=f['x'];z-=f['z']
 return -dz*x+dx*z,dx*x+dz*z
def ring(p,tol):
 q=shapely.simplify(shapely.LineString(p),tol)
 return [[round(float(x)),round(float(z))] for x,z in q.coords]
def nearest(icao,m):
 return min((f for f in fields if f['icao']==icao),key=lambda f:abs(local(f,*m)[0]))
# Real terminals, hangars and service buildings beside the aprons.
aprons=shapely.STRtree([shapely.Polygon(v[1]) for v in ports['apron'] if v[2]=='Polygon' and len(v[1])>3])
W_=pq.read_table(raw/'works.parquet').to_pylist()
count=collections.Counter();done=collections.defaultdict(list)
owners={f['icao']:(f['x'],f['z']) for f in fields}
for r in W_:
 g=shapely.from_wkb(r['geometry'])
 if g.geom_type!='Polygon':continue
 pts=np.array(g.exterior.coords);p=np.c_[X(pts[:,0]),Z(pts[:,1])];poly=shapely.Polygon(p);m=p.mean(0);area=poly.area
 icao=min(owners,key=lambda k:(owners[k][0]-m[0])**2+(owners[k][1]-m[1])**2)
 if np.hypot(m[0]-owners[icao][0],m[1]-owners[icao][1])>3800:continue
 cls=r['class'];name=(r['names'] or {}).get('primary') or ''
 if cls in('greenhouse','apartments','school','mosque','university','residential','house','detached','barn','farm_auxiliary'):continue
 term='erminal' in name
 close=len(aprons.query(poly,predicate='dwithin',distance=170))>0
 if not(close or cls=='hangar' or term):continue
 # never on or beside a runway
 if any(shapely.distance(poly,shapely.LineString(ends_))<95 for ends_ in [(q_[0],q_[1]) for q_ in RUNS[icao]]):continue
 f=nearest(icao,m);u,v=local(f,*m)
 if abs(u)>2100 or abs(v)>f['length']/2+500:continue
 civil=f['kind']=='civil'
 kind='H' if cls=='hangar' else 'T' if term or (civil and area>5000 and cls in(None,'commercial','retail')) else 'P' if cls=='parking' else 'R' if cls=='roof' else ('H' if f['kind']=='base' and area>500 else 'B')
 if area<(500 if kind in'BH' else 300):continue
 h=r['height'] or (r['num_floors'] or 0)*3.6
 if not h:h=min(30,10+math.sqrt(area)*.045) if kind=='T' else min(20,6+math.sqrt(area)*.06) if kind=='H' else 7
 done[f['code']].append((area,kind,round(float(min(34,h)),1),ring(p,2.5 if area<20000 else 6),abs(u)))
# The stand the flight starts on, and the way from it to both runway ends, must
# be open ground: move the stand along the apron, or else drop what is in it.
moved=dropped=0
for f in fields:
 v=done.get(f['code'])
 if not v:continue
 v.sort(reverse=True)
 walls=[shapely.Polygon([local(f,*q) for q in item[3]]).buffer(0) for item in v[:90]]
 lane,stand,along=f['ramp'];half=f['length']/2;out_=1 if stand>0 else -1
 def clear(y,stand_,lane_):
  parts=[shapely.box(min(stand_-out_*60,stand_+out_*60),y-175,max(stand_-out_*60,stand_+out_*60),y+175),
   shapely.LineString([(stand_,y),(lane_,y)]).buffer(34),shapely.LineString([(lane_,-half),(lane_,half)]).buffer(30),
   shapely.LineString([(lane_,-half+30),(0,-half+30)]).buffer(30),shapely.LineString([(lane_,half-30),(0,half-30)]).buffer(30)]
  return shapely.unary_union(parts)
 options=[(y,s) for s in(stand,out_*(f['pair']+215),out_*(f['pair']+300),out_*(f['pair']+420)) for y in sorted(range(int(-half+260),int(half-259),40),key=lambda y:abs(y-along))]
 for y,s in [(along,stand)]+options:
  l=out_*max(f['pair']+110,abs(s)-110);zone=clear(y,s,l)
  if not any(zone.intersects(w) for w in walls):
   if (y,s)!=(along,stand):f['ramp']=[round(l),round(s),round(y)];moved+=1
   break
 else:
  zone=clear(along,stand,lane)
  bad={i for i,w in enumerate(walls) if zone.intersects(w)};dropped+=len(bad)
  done[f['code']]=[item for i,item in enumerate(v) if i not in bad]
print('park yeri tasinan',moved,'kaldirilan bina',dropped)
for code,v in done.items():
 f=next(f for f in fields if f['code']==code)
 v.sort(reverse=True)
 for area,kind,h,p,u in v[:90]:plans.append([kind,p,h,code]);count[kind]+=1
 big=[u for area,kind,h,p,u in v[:90] if area>2000]
 if big:f['flat']=round(min(1900,max(big)+220))
 f['mapped']=any(kind=='T' and area>2500 for area,kind,h,p,u in v)
# Aprons too far from a centreline for the ground paint are laid as slabs.
for v in ports['apron']:
 if v[2]!='Polygon' or len(v[1])<4:continue
 m=v[0]
 icao=min(owners,key=lambda k:(owners[k][0]-m[0])**2+(owners[k][1]-m[1])**2)
 if np.hypot(m[0]-owners[icao][0],m[1]-owners[icao][1])>3800:continue
 us=[abs(local(f,*m)[0]) for f in fields if f['icao']==icao]
 if 640<min(us)<2100:
  f=nearest(icao,m);plans.append(['A',ring(v[1],3),0,f['code']]);count['A']+=1
  f['flat']=max(f.get('flat',0),round(min(1900,min(us)+350)))
# The fenced ground of each field: no trees, houses or public roads inside it.
spread=collections.defaultdict(float)
for kind in('apron','taxiway'):
 for m,pts,t in ports[kind]:
  icao=min(owners,key=lambda k:(owners[k][0]-m[0])**2+(owners[k][1]-m[1])**2)
  if np.hypot(m[0]-owners[icao][0],m[1]-owners[icao][1])>3800:continue
  f=nearest(icao,m);u=max(abs(local(f,*q)[0]) for q in pts)
  if u<2100:spread[f['code']]=max(spread[f['code']],u)
for f in fields:
 b=max([abs(local(f,*q)[0]) for v in done.get(f['code'],[]) for q in v[3]],default=0)
 f['half']=round(min(2100,max(f['pair']+f['width']/2+420,spread[f['code']]+150,b+200)))
print('buildings',dict(count),'joint',[f['code'] for f in fields if f['joint']],'mapped terminals',sum(bool(f.get('mapped')) for f in fields))
json.dump(fields,open(src/'meydanlar.json','w'),ensure_ascii=False,separators=(',',':'))
(out/'tr-ports.bin').write_bytes(gzip.compress(json.dumps(plans,separators=(',',':')).encode(),9,mtime=0))
print(len(fields),'fields',len(plans),'plans',(out/'tr-ports.bin').stat().st_size)
print([(f['code'],f['name'],f['pair'],len(f['runways'])) for f in fields if f['icao'] in('LTFM','LTAC','LTAI','LTFJ','LTBJ','LTCG')])
# towns, Turkish side only
P=[]
for r in pq.read_table(raw/'towns.parquet').to_pylist():
 n=(r['names'] or {}).get('primary')
 if not n or r['country']!='TR':continue
 g=shapely.from_wkb(r['geometry']);P.append([round(X(g.x)),round(Z(g.y)),n,r['class'],r['population'] or 0])
P.sort(key=lambda p:(p[3]!='city',-p[4]))
json.dump([p[:4] for p in P],open(src/'iller.json','w'),ensure_ascii=False,separators=(',',':'))
print('towns',len(P),sum(p[3]=='city' for p in P))
# chart picture, 500 m a pixel
f=np.load(raw/'frac.npz')['f'].astype('f4')/255
cw,ch=3500,1520;Hh=H[:ch,:cw].astype('f4')
town,wood,wat,dry=[np.asarray(Image.fromarray(k).resize((cw,ch),Image.BOX)) for k in f]
gy,gx=np.gradient(Hh);shade=np.clip(1+(-gx-gy)*.0022,.6,1.28)[...,None]
c=np.zeros((ch,cw,3),'f4')+np.array([132,138,92],'f4')
for frac,col,k in ((dry,(172,152,110),1.3),(wood,(54,86,52),1.5),(town,(194,186,176),2.6)):
 m=np.clip(frac*k,0,1)[...,None];c=c*(1-m)+np.array(col,'f4')*m
hi=np.clip((Hh-1600)/1600,0,1)[...,None];c=c*(1-hi)+np.array([166,156,144],'f4')*hi;c*=shade
w=np.clip((wat-.35)*3,0,1)[...,None];c=c*(1-w)+np.array([33,88,110],'f4')*w
Image.fromarray(np.clip(c,0,255).astype('u1')).save(out/'turkiye.webp',quality=82,method=6)
print('webp',(out/'turkiye.webp').stat().st_size)
