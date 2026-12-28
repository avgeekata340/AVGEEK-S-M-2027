"""blender -b -t 2 -P kizil.py (outputs in current directory)"""
import bpy as b, math as m
from mathutils import Vector
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
def mat(name,c,metal=.22,r=.54):
 a=b.data.materials.new(name);a.use_nodes=True
 node=a.node_tree.nodes.get('Principled BSDF')
 node.inputs['Base Color'].default_value=(*[(v/255)**2.2 for v in bytes.fromhex(c)],1)
 node.inputs['Metallic'].default_value=metal;node.inputs['Roughness'].default_value=r
 return a
skin=mat('Antrasit','393f47');rim=mat('Kenar','59636e');dark=mat('Derz','272f3b');hot=mat('Egzoz','79695f',.8,.31);black=mat('Kanal','111621');white=mat('Mat baskı','a3aab0',.04,.82);flag=mat('Düşük görünürlük','232931',.05,.8)
def obj(name,v,f,a,smooth=False):
 g=b.data.meshes.new(name);g.from_pydata(v,[],f);g.update();g.materials.append(a)
 for p in g.polygons:p.use_smooth=smooth
 o=b.data.objects.new(name,g);b.context.collection.objects.link(o);return o
def plate(v,a=skin):return obj('Panel',v,[tuple(range(len(v)))],a)
# Collect repeated rivets and trim by finish before joining the aircraft.
trim={}
def tube(p,q,r,a,t=None,n=8):
 axis=(Vector(q)-Vector(p)).normalized()
 u=axis.orthogonal().normalized();v=axis.cross(u)
 verts,faces=trim.setdefault(a,([],[]));base=len(verts)
 for center,radius in [(p,r),(q,r if t is None else t)]:
  for j in range(n):
   k=2*m.pi*j/n
   verts.append(tuple(Vector(center)+radius*(m.cos(k)*u+m.sin(k)*v)))
 for j in range(n):
  i=base+j;k=base+(j+1)%n
  faces.append((i,k,k+n,i+n))
 faces.extend([tuple(range(base+n-1,base-1,-1)),tuple(range(base+n,base+2*n))])
def loft(rows,a,smooth=True):
 n=len(rows[0]);return obj('Kabuk',sum(rows,[]),[(j+i*n,(j+1)%n+i*n,(j+1)%n+(i+1)*n,j+(i+1)*n) for i in range(len(rows)-1) for j in range(n)],a,smooth)
stations=[(-6.68,.02,.04,.03),(-6.1,.34,.19,.18),(-5.2,.64,.38,.3),(-4,.86,.55,.43),(-3.15,.91,.64,.52),(-2.75,1.19,.68,.55),(-1.3,1.32,.77,.62),(1.5,1.39,.81,.65),(4.8,1.34,.71,.55),(5.9,1.14,.59,.49),(6.6,.54,.5,.48)]
def ring(y,w,h,l):
 half=[(0,h),(.24,.96*h),(.48,.81*h),(.74,.43*h),(.98,.075*h),(1,0),(.84,-.8*l),(.68,-l),(0,-l)]
 return [(w*x,y,z) for x,z in half+[(-x,z) for x,z in half[-2:0:-1]]]
loft([ring(*s) for s in stations],skin)
tube((0,-7.25,0),(0,-6.66,0),.003,rim,.026)
# Stencil coordinates are projected onto the actual skin triangles.
from mathutils.bvhtree import BVHTree
def project(o):
 g=o.data;g.calc_loop_triangles()
 return BVHTree.FromPolygons([v.co for v in g.vertices],[t.vertices[:] for t in g.loop_triangles],all_triangles=True)
def insignia(pos,r,ring=True):
 if ring:
  for j in range(48):
   plate([pos(k*r*m.cos(i*m.pi/24),k*r*m.sin(i*m.pi/24)) for i,k in [(j,1),(j+1,1),(j+1,.8),(j,.8)]],white)
 # Crescent as a single cutout silhouette; no overlaid disc.
 a,b,d=.55*r,.433*r,.164*r
 x=(a*a-b*b+d*d)/(2*d)
 alpha,beta=m.acos(x/a),m.acos((x-d)/b)
 def arc(radius,off,theta,i):
  t=theta+(2*m.pi-2*theta)*i/36
  return pos(off-.205*r+radius*m.cos(t),radius*m.sin(t))
 plate([arc(a,0,alpha,i) for i in range(37)]+[arc(b,d,beta,i) for i in range(35,0,-1)],white)
 plate([pos(r*(.464+(.26 if i%2==0 else .1)*m.cos(i*m.pi/5)),r*(.26 if i%2==0 else .1)*m.sin(i*m.pi/5)) for i in range(10)],white)
def foil(sections):
 rows=[]
 for x,y,z,c,t in sections:
  rows.append([(x,y+c*k,z+t*h) for k,h in [(0,0),(.12,.68),(.38,1),(.77,.54),(1,0),(.77,-.47),(.38,-.8),(.12,-.68)]])
 shell=loft(rows,skin);plate(rows[-1],rim)
 for i in [0,3,4]:
  for r,q in zip(rows,rows[1:]):tube(r[i],q[i],.014,rim if i==0 else dark)
 return shell
for s in [-1,1]:
 # Planform traced against the overhead Baykar photograph, scaled to ten metres.
 wing=foil([(s*.83,-.54,-.03,5.54,.29),(s*1.59,.47,.012,4.33,.19),(s*4.986,3.46,.08,.72,.048)])
 foil([(s*.73,-3.27,.12,2.38,.084),(s*2.67,-1.4,.19,.58,.031)])
 for i in range(1,5):
  u=i/5;x=s*(1.59+3.396*u);y=.47+2.99*u;c=4.33-3.61*u
  z=.012+.068*u;t=.19-.142*u
  for h in [.54,-.47]:
   tube((x,y+.77*c,z+h*t),(x,y+c,z),.009,dark)
  tube((x,y+.785*c,z-.47*t-.008),(x,y+.9*c,z-.2*t-.015),.028,rim,.009)
 # Wing underside rack and contoured rail
 for x in [s*2.05]:
  outline=[(1.18,-.073),(1.88,-.13),(2.57,-.127),(2.95,-.21),(2.78,-.372),(1.48,-.372)]
  cross=[[(x+dx,y,z) for y,z in outline] for dx in [-.063,.063]]
  for face in cross:plate(face,skin)
  loft([face+[face[0]] for face in cross],skin,False)
  for off in [-.052,.052]:
   tube((x+off,1.22,-.386),(x+off,2.98,-.386),.033,rim)
   for j in range(4):
    tube((x+off,1.58+.33*j,-.27),(x+off*1.35,1.58+.33*j,-.27),.019,hot)
 # lateral inlet lip and recessed duct
 a=[(s*.78,-3.13,.28),(s*1.26,-2.96,.23),(s*1.12,-2.86,-.31),(s*.76,-3.04,-.39)]
 loft([a,[(x*1.09,-1.35,z*1.26) for x,y,z in a]],skin,False);plate(a,black)
 for p,q in zip(a,a[1:]+a[:1]):tube(p,q,.025,rim)
 for x in [.74,.845]:
  tube((s*x,-3.06,.28),(s*x,-2.91,-.34),.021,dark)
 # canted tails
 def tail(y,z,d=0):return (s*(1.05+.49*z+d),y,z)
 rows=[]
 for z,y,c,t in [(-.08,2.95,4.25,.11),(.36,3.56,3.62,.091),(2.49,6.01,1.21,.029)]:
  rows.append([tail(y+c*u,z,t*v) for u,v in [(0,0),(.19,1),(.76,.6),(1,0),(.76,-.6),(.19,-1)]])
 shell=loft(rows,skin);plate(rows[-1],rim)
 fin=project(shell)
 for i in [0,2,4]:tube(rows[1][i],rows[2][i],.012,dark if i else rim)
 for z in [1.05,1.32,1.59]:
  plate([tail(4.22+z*.91,z,-.094),tail(7.14,z,-.094),tail(7.14,z+.14,-.094),tail(4.35+z*.91,z+.14,-.094)],rim)
 def ink(y,z,lift=.004):
  hit=fin.ray_cast((s*4,y,z),(-s,0,0))[0]
  return (hit.x+s*lift,y,z)
 # Monochrome game livery; the photographed prototype carries a red flag.
 plate([ink(y,z,.003) for y,z in [(5.84,1.65),(6.38,1.65),(6.38,1.973),(5.84,1.973)]],flag)
 insignia(lambda u,v:ink(6.11+u,1.812+v/1.11,.009),.171,False)
 for text,y,z,size,squeeze in [('BAYRAKTAR',5.72,.894,.084,.9),('KIZILELMA',5.72,.756,.137,.91),('TC-ÖZB',6.11,1.484,.121,.76)]:
  b.ops.object.text_add()
  o=b.context.object;o.data.body=text;o.data.align_x='CENTER';o.data.size=size;o.data.resolution_u=5;o.data.space_character=1.08;o.data.materials.append(white)
  b.ops.object.convert(target='MESH')
  for v in o.data.vertices:
   u,h,_=v.co
   v.co=ink(y+s*u*squeeze,z+h/1.11)
  o.data.update()
 for j in range(5):tube((s*(.32+.05*j),3.75,.675-.036*j),(s*(.32+.05*j),4.43,.65-.036*j),.016,dark)
 # Faint dorsal panel edges with flush captive screws
 for a,d in zip(stations[5:9],stations[6:10]):
  def crown(u,h):
   y,w,r,_=[v+(w-v)*u for v,w in zip(a,d)]
   return (s*h*w,y,r*(1-h/6))
  for h in [.19,.235]:
   tube(crown(0,h),crown(1,h),.005,dark,n=5)
  for j in range(5):
   x,y,z=crown((j+.5)/5,.214)
   tube((x,y,z-.004),(x,y,z+.005),.014,rim,n=6)
  tube(crown(0,0),crown(0,.235),.006,dark,n=5)
 # Baykar overhead reference: a pale annular crescent and star at the tip.
 surface=project(wing)
 def roundel(u,v):
  x,y=s*(4.32-v),3.55+u
  hit=surface.ray_cast((x,y,s),(0,0,-s))[0]
  return (x,y,hit.z+s*.006)
 insignia(roundel,.202)
 # Flush access hatches follow the aircraft keel rather than floating below it.
 def deck(y):
  for a,d in zip(stations,stations[1:]):
   if a[0]<=y<=d[0]:
    return -(a[3]+(d[3]-a[3])*(y-a[0])/(d[0]-a[0]))
 def bolt(x,y,z,up=-1):
  tube((x,y,z),(x,y,z+up*.005),.017,dark,n=8)
  tube((x,y,z+up*.005),(x,y,z+up*.008),.010,rim,n=6)
 for a,d,w in [(-4.36,-3.2,.33),(-3.1,-1.4,.54),(-1.29,1.42,.78),(1.54,3.72,.82),(3.84,5.63,.72)]:
  outline=[(.05,a+.13),(.18,a),(w-.1,a),(w,a+.11),(w,d-.13),(w-.13,d),(.15,d),(.05,d-.12),(.05,a+.13)]
  for (x,y),(xx,yy) in zip(outline,outline[1:]):
   cut=[y]+[row[0] for row in stations if min(y,yy)<row[0]<max(y,yy)]+[yy]
   for l,h in zip(cut,cut[1:]):
    def pt(q):return (s*(x+(xx-x)*(q-y)/(yy-y) if yy!=y else x),q,deck(q)-.002)
    tube(pt(l),pt(h) if y!=yy else (s*xx,h,deck(h)-.002),.008,dark,n=5)
  for j in range(1,7):
   y=a+.09+(d-a-.18)*j/7
   bolt(s*(w-.056),y,deck(y))
  for y in [a+.12,d-.12]:bolt(.15*s,y,deck(y))
 for y in [-2.46,2.05,4.65]:
  x=s*.38
  tube((x,y,deck(y)+.009),(x,y,deck(y)-.012),.109,dark,n=20)
  tube((x,y,deck(y)-.013),(x,y,deck(y)-.016),.094,skin,n=20)
  for j in range(4):bolt(x+.068*m.cos(j*m.pi/2),y+.068*m.sin(j*m.pi/2),deck(y)-.016)
 # Stacked chevrons above the maker inscription
 for i in range(3):
  z=1.012+i*.048
  for sign in [-1,1]:
   width=.196+.065*i
   plate([ink(5.72+sign*u,z+h) for u,h in [(.035,0),(width,0),(width+.052,.029),(.035,.029)]],rim)
 # Rudder hinge and restrained exposed fasteners.
 tube(tail(.48+3.1,.42,.098),tail(6.12,2.35,.048),.009,dark)
 for j in range(10):
  z=.33+.211*j;y=5.98+.39*z
  tube(tail(y,z,.107-.029*z),tail(y,z,.116-.029*z),.015,rim,n=7)
for i in range(24):

 def petal(j,y,r):return (m.sin(j*m.pi/12)*r,y,m.cos(j*m.pi/12)*r)
 plate([petal(i,6.22,.56),petal(i+1,6.22,.56),petal(i+1,7.25,.423),petal(i,7.25,.423)],hot if i%2 else dark)
 tube(petal(i,6.68,.51),petal(i,7.25,.423),.009,rim)
tube((0,6.53,0),(0,7.23,0),.49,black,.42,48)
for a,(verts,faces) in trim.items():obj('Donanım',verts,faces,a)
b.ops.object.select_all(action='SELECT');b.context.view_layer.objects.active=b.context.selected_objects[0];b.ops.object.join()
o=b.context.object;o.name='Bayraktar KIZILELMA';b.context.scene.cursor.location=(0,0,0);b.ops.object.origin_set(type='ORIGIN_CURSOR');b.ops.object.transform_apply(location=True,rotation=True,scale=True)
p=Path.cwd();b.ops.wm.save_as_mainfile(filepath=str(p/'kizilelma.blend'))
b.ops.export_scene.gltf(filepath=str(p/'kizilelma.glb'),export_format='GLB')
