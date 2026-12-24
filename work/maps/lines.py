from geo import *
from shapely.geometry import LineString
from shapely.ops import linemerge,unary_union
def linepaths(lines):
 return ''.join('M'+' '.join('%d,%d'%(round(x),round(y)) for x,y in LineString(l).simplify(48).coords) for l in lines)
data={}
for k in ['motorway','primary','trunk','secondary']:
 data[k]=linepaths([l for c,l,p,r in layers['transportation'] if c==k])
data['river']=linepaths([l for c,l,p,r in layers['waterway'] if c=='river'])
json.dump(data,open('work/rev/src/chartlines.json','w'))
lanes=[l for c,l,p,r in layers['transportation'] if c=='motorway' and len(l)>2]
routes=sorted(lanes,key=lambda l:-LineString(l).length)
json.dump([[(round(x),round(y)) for x,y in l] for l in routes[:18]],open('work/rev/src/traffic.json','w'))
