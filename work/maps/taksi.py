"""Every field's own taxi route to each runway end, along the mapped Overture
taxiways. usage: taksi.py raw-dir data-dir src-dir   (after meydan.py)"""
import sys,json,gzip,math,heapq,collections,numpy as np,pyarrow.parquet as pq,shapely
from pathlib import Path
raw=Path(sys.argv[1]);out=Path(sys.argv[2]);src=Path(sys.argv[3])
sys.argv=['x',str(raw),str(out)]
sys.path.insert(0,str(Path(__file__).parent))
import turkiye as T
fields=json.load(open(src/'meydanlar.json'))
plans=json.loads(gzip.decompress((out/'tr-ports.bin').read_bytes()))
lines=[]
for r in pq.read_table(raw/'ports.parquet').to_pylist():
 if r['class']!='taxiway':continue
 g=shapely.from_wkb(r['geometry'])
 for q in getattr(g,'geoms',[g]):
  pts=np.array(q.exterior.coords if q.geom_type=='Polygon' else q.coords)
  if len(pts)>1:lines.append(np.c_[T.X(pts[:,0]),T.Z(pts[:,1])])

def local(f,p):
 a=math.radians(f['heading']);dx,dz=math.sin(a),-math.cos(a);x=p[...,0]-f['x'];z=p[...,1]-f['z']
 return np.stack([-dz*x+dx*z,dx*x+dz*z],-1)

def routes(f):
 near=[local(f,p) for p in lines if np.hypot(*(p.mean(0)-(f['x'],f['z'])))<3600]
 half=f['length']/2;limit=f['half']-30
 ground=shapely.box(-limit,-half-140,limit,half+140)
 walls=[shapely.Polygon(local(f,np.array(item[1],float))).buffer(17) for item in plans if len(item)>3 and item[3]==f['code'] and item[0]!='A' and len(item[1])>3]
 tree=shapely.STRtree(walls)
 mapped=[]
 for p in near:
  g=shapely.LineString(p).intersection(ground)
  mapped+=[q for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString' and q.length>4]
 lane,stand,along=f['ramp']
 # The game's own straight lane is the fallback wherever nothing is mapped.
 own=[shapely.LineString([(lane,-half+20),(lane,half-20)])]
 goals={}
 for i,r in enumerate(f['runways']):
  q=local(f,np.array([r['x'],r['z']],float))
  for k,number in enumerate(r['ends']):
   sign=-1 if k else 1;entry=float(q[1])-sign*(r['length']/2-32);axis=float(q[0])
   goals[number]=(axis,entry,sign,axis,r['length'])
   own.append(shapely.LineString([(lane,entry),(axis,entry)]))
 # Join loose ends to whatever passes within reach of them.
 allm=mapped+own;index=shapely.STRtree(allm);joins=[]
 for i,l in enumerate(allm):
  for end in(shapely.Point(l.coords[0]),shapely.Point(l.coords[-1])):
   for j in index.query(end,predicate='dwithin',distance=28):
    if j==i:continue
    on=allm[j].interpolate(allm[j].project(end))
    if .5<end.distance(on):joins.append(shapely.LineString([end,on]))
 joins.append(shapely.LineString([(stand,along),(lane,along)]))
 noded=shapely.unary_union(shapely.set_precision(np.array(allm+joins,object),.5))
 ids={};points=[];edges=collections.defaultdict(dict)
 def node(p):
  k=(round(p[0]/2),round(p[1]/2))
  if k not in ids:ids[k]=len(points);points.append((float(p[0]),float(p[1])))
  return ids[k]
 for l in getattr(noded,'geoms',[noded]):
  c=l.coords
  for a,b in zip(c,c[1:]):
   i,j=node(a),node(b)
   if i==j:continue
   seg=shapely.LineString([points[i],points[j]])
   if len(tree.query(seg,predicate='intersects')):continue
   # mapped pavement is preferred to the straight fallback lane
   mid=seg.interpolate(.5,normalized=True)
   cost=seg.length*(1.55 if any(o.distance(mid)<1.5 for o in own) and not any(m.distance(mid)<1.5 for m in mapped) else 1.)
   edges[i][j]=edges[j][i]=cost
 def closest(p):return min(edges,key=lambda i:math.dist(points[i],p))
 start=closest((lane,along))
 if math.dist(points[start],(lane,along))>6:return {}
 def heading(a,b):return math.atan2(b[0]-a[0],b[1]-a[1])
 def turn(a,b):return abs((b-a+math.pi)%(2*math.pi)-math.pi)
 found={}
 for number,(axis,entry,sign,offset,length) in goals.items():
  end=closest((axis,entry))
  if math.dist(points[end],(axis,entry))>6:continue
  final=heading((0,0),(0,sign))
  # Dijkstra over directed steps, so that no corner is sharper than the aircraft can take.
  first=heading((stand,along),(lane,along))
  queue=[(0.,start,-1,first)];best={(start,-1):0.};back={};last=None
  while queue:
   d,u,pu,h=heapq.heappop(queue)
   if d>best.get((u,pu),1e18):continue
   if u==end and turn(h,final)<=math.radians(102):last=(u,pu);break
   for v,w in edges[u].items():
    if v==pu:continue
    hv=heading(points[u],points[v]);bend=turn(h,hv)
    if bend>math.radians(100 if math.dist(points[u],points[v])>18 else 70):continue
    nd=d+w+bend*55
    if nd<best.get((v,u),1e18):best[(v,u)]=nd;back[(v,u)]=(u,pu);heapq.heappush(queue,(nd,v,u,hv))
  if not last:continue
  path=[]
  while True:
   path.append(points[last[0]])
   if last not in back:break
   last=back[last]
  path=path[::-1]
  knots=[(stand,along)]+path
  knots+= [(axis,entry),(axis,entry+sign*85)] if math.dist(knots[-1],(axis,entry))>4 else [(axis,entry+sign*85)]
  # Drop jitter, keep the shape; then no leg shorter than a nose-wheel turn needs.
  simple=list(shapely.simplify(shapely.LineString(knots),4.5,preserve_topology=False).coords)
  clean=[simple[0]]
  for i,p in enumerate(simple[1:-1],1):
   if math.dist(clean[-1],p)>14 and math.dist(p,simple[-1])>14:clean.append(p)
  clean.append(simple[-1])
  straight=abs(stand-lane)+abs(entry-along)+abs(lane-axis)+85
  long_=shapely.LineString(clean).length
  if long_>straight*2.1+700:continue
  found[number]=[[round(float(x),1),round(float(y),1)] for x,y in clean]
 return found

total=0
for f in fields:
 f.pop('taxi',None)
 found=routes(f)
 if found:f['taxi']=found;total+=len(found)
json.dump(fields,open(src/'meydanlar.json','w'),ensure_ascii=False,separators=(',',':'))
print('taksi yolu',total,'/',sum(2*len(f['runways']) for f in fields))
