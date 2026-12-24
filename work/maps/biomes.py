"""Run from game with the same scratch/*.pbf as geo.py. No aerial imagery."""
from geo import *
from pathlib import Path
assert len(layers['water'])>0
out=Path(__file__).resolve().parents[2]/'konya'
size=(4032,3392)
wet,urban,wood=[Image.new('L',size) for _ in range(3)]
water,town,forest=map(ImageDraw.Draw,[wet,urban,wood])
def p(x,y):return round(size[0]/2+x/30),round(size[1]/2+y/30)
def path(l):return [p(x,y) for x,y in l]
for c,l,poly,_ in layers['landcover']:
 if c in ('wood','forest','scrub') and poly:forest.polygon(path(l),255 if c!='scrub' else 126)
for c,l,poly,_ in layers['landuse']:
 if c in ('residential','commercial','industrial','university','school','quarry','retail'):
  town.polygon(path(l),255 if c in ('industrial','quarry') else 195)
 if c in ('park','cemetery','orchard'):forest.polygon(path(l),190)
for u,v,n,c in places.values():
 x,y=p(u,v);r={'suburb':16,'town':31,'city':57,'hamlet':4}.get(c,rng.randint(5,12))
 town.ellipse((x-r,y-r*.72,x+r,y+r*.72),167)
for k in ['water','waterway']:
 for c,l,poly,_ in layers[k]:
  if poly:water.polygon(path(l),255)
  elif c in ('river','canal','stream'):water.line(path(l),255 if c=='river' else 172,2 if c=='river' else 1)
Image.merge('RGB',[urban,wood,wet]).save(out/'land.png',optimize=True)
print('Mask generated',len(places))
# Grove coordinates in metres. Keep the same distribution on all devices.
patch=np.array(wood)>100
ys,xs=np.where(patch & (np.array(urban)<40) & (np.array(wet)<15))
if len(xs):
 ids=np.random.choice(len(xs),min(1400,len(xs)),replace=False)
 points=[(int(x*30-60480),int(y*30-50880)) for x,y in zip(xs[ids],ys[ids])]
else:points=[]
for u,v,n,c in places.values():
 if c in ('village','hamlet'):
  for i in range(3):
   x=u+rng.randint(-310,310);z=v+rng.randint(-310,310)
   if wet.getpixel(p(x,z))==0:points.append((x,z))
json.dump(points,open(out.parent/'work/rev/src/groves.json','w'))
print('Groves',len(points))
