# Real city landmarks -> konya/tr-city.bin (gzip JSON).
# usage: sehir.py raw-dir data-dir src-dir
# raw-dir holds Overture parquet: big (buildings), stad (land_use), levent
# (business-district buildings) and bridge (infrastructure).
import sys,json,gzip,math,pathlib
import numpy as np,shapely,pyarrow.parquet as pq
raw,data,src=map(pathlib.Path,sys.argv[1:4])
X=lambda lon:(np.asarray(lon)-35.2)*89040
Z=lambda lat:(36.97-np.asarray(lat))*110970
def load(n):return pq.read_table(raw/(n+'.parquet')).to_pylist()
def local(g):return shapely.transform(g,lambda p:np.c_[X(p[:,0]),Z(p[:,1])])
def polys(r):
 g=local(shapely.from_wkb(r['geometry']))
 return [g] if g.geom_type=='Polygon' else list(g.geoms) if g.geom_type=='MultiPolygon' else []
def name(r):return (r['names'] or {}).get('primary') or ''
def ring(p,tol=1.5):return [[round(float(x)),round(float(z))] for x,z in p.exterior.simplify(tol).coords]
def rect(p):
 q=np.array(p.minimum_rotated_rectangle.exterior.coords);a,b=q[1]-q[0],q[2]-q[1]
 if np.linalg.norm(b)>np.linalg.norm(a):a,b=b,a
 return float(np.linalg.norm(a)),float(np.linalg.norm(b)),float(math.atan2(a[1],a[0]))
fields=json.load(open(src/'meydanlar.json'))
def airside(x,z):
 for f in fields:
  a=math.radians(f['heading']);dx,dz=math.sin(a),-math.cos(a);u,v=x-f['x'],z-f['z']
  if abs(-dz*u+dx*v)<f['half']+60 and abs(dx*u+dz*v)<f['length']/2+300:return True
 return False
out={k:[] for k in 'kscmug'};used=[]
def free(x,z,r):
 if any(math.hypot(x-a,z-b)<r for a,b in used):return False
 used.append((x,z));return True
# Heights the map does not carry, from the buildings' published figures.
known={'Yapıkredi Plaza A Blok':82,'Yapıkredi Plaza B Blok':82,'Yapıkredi Plaza C Blok':82,'Yapıkredi Plaza D Blok':38,
 'İstanbul Sapphire':238,'Sapphire':238}
tv=('Televizyon','TV Kulesi','Galata Kulesi','Atakule')
big=load('big');levent=load('levent')
# Towers, with their mapped outline.
for rows,low,floors_low in((levent,32,9),(big,60,18)):
 for r in rows:
  n=name(r);h=known.get(n) or r['height'] or (r['num_floors'] or 0)*3.4
  office=rows is levent and ('İş Kule' in n or 'Sabancı Center' in n)
  if not(h>=low or (r['num_floors'] or 0)>=floors_low or n in known or office):continue
  if r['class'] in('stadium','mosque') or any(t in n for t in tv) or h>330:continue
  if not h:h=(r['num_floors'] or 10)*3.4
  for p in polys(r):
   c=p.centroid
   if p.area<90 or p.area>12000 or airside(c.x,c.y) or not free(c.x,c.y,9):continue
   style=0 if r['class'] in('apartments','residential','house') else 1
   out['k'].append([ring(p),round(float(h),1),style])
# Stadiums: oriented box of the mapped ground.
grounds=[]
for r in load('stad')+[r for r in big if r['class']=='stadium' or 'Stad' in name(r)]:
 if r.get('class') in('apartments','residential','mosque','school'):continue
 for p in polys(r):
  L,W,a=rect(p)
  if L>=105 and W>=70 and L<420:grounds.append((L,W,a,p.centroid,name(r)))
# Two arenas whose outlines carry neither the class nor a name.
for lon,lat,L,W,n in[(39.5961,41.0003,225,190,'Papara Park'),(36.4569,41.2262,235,195,'Samsun 19 Mayıs Stadyumu')]:
 grounds.append((L,W,0,shapely.Point(float(X(lon)),float(Z(lat))),n))
seen=[]
for L,W,a,c,n in sorted(grounds,key=lambda g:(-bool(g[4]),-g[0])):
 if any(math.hypot(c.x-x,c.y-z)<230 for x,z in seen) or airside(c.x,c.y):continue
 seen.append((c.x,c.y))
 out['s'].append([round(c.x),round(c.y),round(a,3),round(min(L,270)),round(min(W,230)),n])
# Great mosques and shopping centres.
for r in big:
 n=name(r)
 for p in polys(r):
  c=p.centroid;L,W,a=rect(p)
  if r['class']=='mosque':
   if p.area>1500 and not airside(c.x,c.y) and free(c.x,c.y,70):out['c'].append([round(c.x),round(c.y),round(a,3),round(min(70,max(34,math.sqrt(p.area)*.8)))])
  elif ('AVM' in n or 'Alışveriş Merkezi' in n) and p.area>3000 and p.area<120000 and (r['height'] or 0)<60 and not airside(c.x,c.y) and free(c.x,c.y,60):
   out['m'].append([ring(p,4),round(float(min(34,max(12,r['height'] or (r['num_floors'] or 0)*4.5 or 18))),1),n[:28]])
# Suspension bridges: mapped line, published main span, tower height and deck.
spans={'15 Temmuz Şehitler Köprüsü':(1074,165,64),'Fatih Sultan Mehmet Köprüsü':(1090,165,64),'Yavuz Sultan Selim Köprüsü':(1408,322,66),
 'Osmangazi Köprüsü':(1550,252,66),'1915 Çanakkale Köprüsü':(2023,318,70)}
lines={}
for r in load('bridge'):
 n=name(r)
 if n not in spans:continue
 g=local(shapely.from_wkb(r['geometry']))
 if g.geom_type=='LineString' and (n not in lines or g.length>lines[n].length):lines[n]=g
for n,g in lines.items():
 a,b=g.coords[0],g.coords[-1];out['u'].append([round(a[0]),round(a[1]),round(b[0]),round(b[1]),*spans[n],n])
# Hand-shaped landmarks.
for kind,lon,lat in[('galata',28.97417,41.02564),('camlica',29.0655,41.0164),('atakule',32.8555,39.8862),('anitkabir',32.8369,39.9251)]:
 out['g'].append([kind,round(float(X(lon))),round(float(Z(lat)))])
blob=gzip.compress(json.dumps(out,separators=(',',':'),ensure_ascii=False).encode(),9,mtime=0)
(data/'tr-city.bin').write_bytes(blob)
print({k:len(v) for k,v in out.items()},len(blob))
for n in('RAMS Park','Tüpraş Stadyumu','Chobani Stadyumu','Atatürk Olimpiyat Stadyumu','Başakşehir Fatih Terim Stadyumu'):print(n,any(s[5]==n for s in out['s']))
