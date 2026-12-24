"""Export village lanes from the same OpenFreeMap extract as geo.py."""
from geo import *
from pathlib import Path
from shapely.geometry import LineString
out=Path(__file__).resolve().parents[2]/'work/rev/src/lanes.json'
zones=collections.defaultdict(list)
for x,z,n,k in places.values():
 if k not in ('village','hamlet'):continue
 for i in range(-1,2):
  for j in range(-1,2):zones[(x//1000+i,z//1000+j)].append((x,z))
def village(l):
 return any((x-u)**2+(z-v)**2<670**2 for x,z in l for u,v in zones[x//1000,z//1000])
def build(types,urban=False):
 return ''.join('M'+' '.join('%d,%d'%(round(x),round(y)) for x,y in LineString(l).simplify(9).coords) for c,l,p,r in layers['transportation'] if c in types and len(l)>1 and (village(l) if not urban else any((x-11156)**2+(z+1815)**2<7200**2 or (x+50768)**2+(z-19104)**2<6800**2 or (x+27144)**2+(z-5939)**2<3700**2 for x,z in l)))
json.dump({'avenue':build(['minor','tertiary'],True),'lane':build(['minor','service','track']),'rural':build(['tertiary'])},open(out,'w'))
print(out.stat().st_size)
