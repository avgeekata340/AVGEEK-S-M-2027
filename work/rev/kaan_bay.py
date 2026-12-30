# Weapon bays of the KAAN; run by kaan.py after the gear. The belly is  open and a
# separate door, a little larger than the hole, lies over it.
PLAINISH=mat('Kenar',(96,106,116),.1,.6)
BAYS=[('Bay',6.95,11.05,.015,.6),('Side',7.4,10.6,.88,1.42)]
# The doors follow the belly itself, measured before it is opened.
from mathutils.bvhtree import BVHTree
trees=[BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for n in('Duct','Keel') for o in parts[n]]
def under(d,x):
 hs=[]
 for t in trees:
  h=t.ray_cast(B(d,x,-3),Vector((0,0,1)))[0]
  if h and h.z<1.62:hs.append(h.z)
 return min(hs) if hs else 1.383+.012*max(0,abs(x)-1.2)
for s,k in((-1,'L'),(1,'R')):
 for name,a,b,x0,x1 in BAYS:
  for n in('Duct','Keel'):
   for o in parts[n]:drop(o,lambda d,x,h:a<d<b and h<1.62 and x0-.02<x*s<x1-.03)
  p,q=sorted((s*x0,s*x1));t=parts.pop('Well',[]);box(a-.01,b+.01,p-(.0 if name=='Bay' and s>0 else .04),q+(.0 if name=='Bay' and s<0 else .04),1.385,1.98 if name=='Bay' else 1.8)
  for i in range(8 if name=='Bay' else 6):
   d=a+.3+i*(b-a-.6)/(7 if name=='Bay' else 5);rod('Well',WHITE,(d,p+.01,1.95 if name=='Bay' else 1.77),(d,q-.01,1.95 if name=='Bay' else 1.77),.02,n=6)
  for j in(.06,.12):rod('Well',HOSE,(a+.1,s*(x1-j),1.9 if name=='Bay' else 1.74),(b-.1,s*(x1-j),1.9 if name=='Bay' else 1.74),.012,n=6)
  rod('Well',STEEL,(a+.6,s*(x0+x1)/2,1.93 if name=='Bay' else 1.76),(b-.6,s*(x0+x1)/2,1.93 if name=='Bay' else 1.76),.045,n=8)
  for o in parts.pop('Well'):parts.setdefault('g_w',[]).append(o)
  parts['Well']=t;pop('Hold'+name+k,(0,0,0) if 0 else (9,s*(x0+x1)/2,1.6))
  # the door: saw-toothed ends, painted from below, white inside
  lo,hi=(x0-.008,x1+.03) if name=='Bay' else (x0-.03,x1+.03);nx=6;nd=14;rows=[]
  for i in range(nd+1):
   d=a-.02+(b-a+.04)*i/nd
   rows.append([(d+(.09*(1-abs(2*(j/nx)-1)) if i==nd else -.09*(1-abs(2*(j/nx)-1)) if i==0 else 0),s*(lo+(hi-lo)*j/nx),under(d,s*(lo+(hi-lo)*j/nx))-.003) for j in range(nx+1)])
  o=loft('g_d',rows,SKIN,False,lambda i,j,p_:plan_uv(p_[0],p_[1],False));face(o,-Z)
  o=loft('g_d',[[(d,x,h+.03) for d,x,h in r] for r in rows],WHITE,False);face(o,Z)
  edge=[r[0] for r in rows]+rows[-1][1:]+[r[-1] for r in rows[::-1]][1:]+rows[0][::-1][1:-1];o=loft('g_d',[edge,[(d,x,h+.03) for d,x,h in edge]],PLAINISH,True);outward(o)
  hx=s*(x1+.03);pop('Door'+name+k,(9,hx,1.4),axis=(0,0,1))
