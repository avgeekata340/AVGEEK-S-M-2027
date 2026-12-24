import mapbox_vector_tile as m,glob,collections,math,json,random
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
rng=random.Random(72)
rnd=rng.uniform
np.random.seed(42)
W,H=8064,6784
L=35.20
B=36.97
def project(x,y):
 return (x*360/4096-180-L)*89040,(B-math.degrees(math.atan(math.sinh(math.pi*(1-2*y/4096)))))*110970
layers=collections.defaultdict(list)
places={}
for a in sorted(glob.glob('scratch/*pbf')):
 x,y=map(int,a.split('/')[1].split('.')[0].split('_'))
 d=m.decode(open(a,'rb').read(),default_options={'y_coord_down':True})
 for k in ['place','water','waterway','landcover','landuse','transportation','aeroway']:
  for f in d.get(k,{}).get('features',[]):
   s=f['properties'];c=s.get('class');g=f['geometry'];t=g['type'];co=g['coordinates']
   def xy(v):return project(x+v[0]/4096,y+v[1]/4096)
   if k=='place':
    u,v=xy(co)
    if abs(u)<60000 and abs(v)<50000 and c in ['town','city','village','suburb','hamlet']:places[f['id']]=[round(u),round(v),s.get('name',''),c]
    continue
   for line in (co if 'Multi' in t else [co]):
    if 'Polygon' in t:line=line[0]
    if 'Point' in t:continue
    pts=[xy(v) for v in line]
    layers[k].append((c,pts,'Polygon' in t,s.get('ref','')))
if __name__=='__main__':
 print(len(places),[p for p in places.values() if p[3] in ['city','town']])
 for k,l in layers.items():print(k,collections.Counter(c for c,*_ in l).most_common(20))
 for c,l,poly,ref in layers['aeroway']:
  if c=='runway':print(c,ref,l[0],l[-1])
