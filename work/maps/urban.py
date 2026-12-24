from geo import *
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
W,H=12000,10000
def px(p):return (round(p[0]/10+6000),round(p[1]/10+5000))
mask=Image.new("L",(W,H))
d=ImageDraw.Draw(mask)
for c,l,p,r in layers['landuse']:
 if c in ['industrial','residential','commercial']: d.polygon(list(map(px,l)),2 if c=='industrial' else 1)
for u,v,n,c in places.values():
 if c in ('suburb','town','city'):continue
 x,y=px((u,v));r=rng.randint(9,26)
 d.ellipse((x-r,y-r*.7,x+r,y+r*.7),1)
for k in ['water','waterway','transportation','aeroway']:
 for c,l,p,r in layers[k]:
  pts=list(map(px,l))
  if p:d.polygon(pts,0)
  else:d.line(pts,0,{'river':8,'canal':6,'motorway':6,'primary':5,'trunk':5}.get(c,3))
cloud=np.array(mask)
ys,xs=np.where(cloud>0)
samples=[];used=set()
for idx in np.random.choice(len(xs),min(470000,len(xs)),replace=False):
 x,y=int(xs[idx]),int(ys[idx]);u,v=(x-6000)*10,(y-5000)*10
 metro=min(math.hypot(u-11156,v+1815),math.hypot(u+50768,v-19104),math.hypot(u+27144,v-5939)*2)
 if metro>7000 and rng.random()<.73:continue
 k=32 if metro<5000 else 44
 key=(u//k,v//k,k)
 if key in used:continue
 used.add(key);samples.append((u,v,int(cloud[y,x])))
np.array(samples,dtype='<i4').tofile("konya/town.bin")
print(len(samples))
water=unary_union([Polygon(l).buffer(0) for c,l,p,r in layers['water'] if p and c=='river' and len(l)>=4])
bridges=[]
for c,l,p,r in layers['transportation']:
 if c not in ['primary','motorway','trunk','rail','secondary','tertiary','minor'] or p:continue
 line=LineString(l).intersection(water)
 if line.is_empty:continue
 for bit in getattr(line,'geoms',[line]):
  if bit.length<42 or bit.length>700:continue
  a,b=bit.coords[0],bit.coords[-1]
  x,z=round((a[0]+b[0])/2),round((a[1]+b[1])/2)
  if any(math.hypot(x-u,z-v)<26 for u,v,*_ in bridges):continue
  bridges.append((x,z,round(b[0]-a[0]),round(b[1]-a[1]),12 if c=='minor' else 25))
print('bridges',len(bridges))
json.dump(bridges,open('work/rev/src/bridges.json','w'))
