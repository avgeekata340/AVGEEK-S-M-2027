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
skin=mat('Antrasit','525c67');rim=mat('Kenar','72808b');dark=mat('Derz','272f3b');hot=mat('Egzoz','79695f',.8,.31);black=mat('Kanal','111621');white=mat('Baskı','d4dae0');red=mat('Al','bd1b29')
def obj(name,v,f,a,smooth=False):
 g=b.data.meshes.new(name);g.from_pydata(v,[],f);g.update();g.materials.append(a)
 for p in g.polygons:p.use_smooth=smooth
 o=b.data.objects.new(name,g);b.context.collection.objects.link(o);return o
def plate(v,a=skin):return obj('Panel',v,[tuple(range(len(v)))],a)
def tube(p,q,r,a,t=None,n=8):
 d=Vector(q)-Vector(p)
 b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if t==None else t,depth=d.length,location=Vector(p)+d/2)
 o=b.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(a)
def loft(rows,a,smooth=True):
 n=len(rows[0]);return obj('Kabuk',sum(rows,[]),[(j+i*n,(j+1)%n+i*n,(j+1)%n+(i+1)*n,j+(i+1)*n) for i in range(len(rows)-1) for j in range(n)],a,smooth)
stations=[(-6.68,.02,.04,.03),(-6.1,.34,.19,.18),(-5.2,.64,.38,.3),(-4,.86,.55,.43),(-3.15,.91,.64,.52),(-2.75,1.19,.68,.55),(-1.3,1.32,.77,.62),(1.5,1.39,.81,.65),(4.8,1.34,.71,.55),(5.9,1.14,.59,.49),(6.6,.54,.5,.48)]
def ring(y,w,h,l):
 half=[(0,h),(.24,.96*h),(.48,.81*h),(.74,.43*h),(.98,.075*h),(1,0),(.84,-.8*l),(.68,-l),(0,-l)]
 return [(w*x,y,z) for x,z in half+[(-x,z) for x,z in half[-2:0:-1]]]
loft([ring(*s) for s in stations],skin)
tube((0,-7.25,0),(0,-6.66,0),.003,rim,.026)
def foil(sections):
 rows=[]
 for x,y,z,c,t in sections:
  rows.append([(x,y+c*k,z+t*h) for k,h in [(0,0),(.12,.68),(.38,1),(.77,.54),(1,0),(.77,-.47),(.38,-.8),(.12,-.68)]])
 loft(rows,skin);plate(rows[-1],rim)
 for i in [0,3,4]:
  for r,q in zip(rows,rows[1:]):tube(r[i],q[i],.014,rim if i==0 else dark)
for s in [-1,1]:
 foil([(s*.83,-1.99,-.03,7,.32),(s*1.59,-1.05,.012,5.42,.19),(s*4.98,3.1,.08,.88,.048)])
 foil([(s*.7,-3.94,.12,1.04,.065),(s*2.13,-2.49,.19,.36,.027)])
 for i in range(1,5):
  u=i/5;x=s*(1.59+3.39*u);y=-1.05+4.15*u;c=5.42-4.54*u
  tube((x,y+.77*c,.115-.01*u),(x,y+c,.012+.068*u),.012,dark)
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
 loft(rows,skin);plate(rows[-1],rim)
 for i in [0,2,4]:tube(rows[1][i],rows[2][i],.012,dark if i else rim)
 for z in [1.05,1.32,1.59]:
  plate([tail(4.22+z*.91,z,-.094),tail(7.14,z,-.094),tail(7.14,z+.14,-.094),tail(4.35+z*.91,z+.14,-.094)],rim)
 plate([tail(y,z,.068) for y,z in [(5.72,1.67),(6.49,1.67),(6.49,2.12),(5.72,2.12)]],red)
 def disk(y,z,r,d,a):
  plate([tail(y+r*m.cos(i*m.pi/14),z+r*m.sin(i*m.pi/14),d) for i in range(28)],a)
 disk(6.01,1.9,.154,.072,white);disk(6.068,1.9,.122,.075,red)
 plate([tail(6.24+(.084 if i%2==0 else .036)*m.cos(i*m.pi/5),1.9+(.084 if i%2==0 else .036)*m.sin(i*m.pi/5),.078) for i in range(10)],white)
 for text,y,z,size in [('BAYRAKTAR',4.92,.85,.158),('KIZILELMA',5.02,.67,.147),('TC',6,1.42,.17)]:
  b.ops.object.text_add(location=tail(y if s>0 else y+len(text)*size*.69,z,.114),rotation=(m.pi/2+s*0+.455,0,s*m.pi/2))
  o=b.context.object;o.data.body=text;o.data.size=size;o.data.materials.append(white);b.ops.object.convert(target='MESH')
 for j in range(5):tube((s*(.32+.05*j),3.75,.675-.036*j),(s*(.32+.05*j),4.43,.65-.036*j),.016,dark)
for i in range(24):
 def petal(j,y,r):return (m.sin(j*m.pi/12)*r,y,m.cos(j*m.pi/12)*r)
 plate([petal(i,6.22,.56),petal(i+1,6.22,.56),petal(i+1,7.25,.423),petal(i,7.25,.423)],hot if i%2 else dark)
 tube(petal(i,6.68,.51),petal(i,7.25,.423),.009,rim)
tube((0,6.53,0),(0,7.23,0),.49,black,.42,48)
b.ops.object.select_all(action='SELECT');b.context.view_layer.objects.active=b.context.selected_objects[0];b.ops.object.join()
o=b.context.object;o.name='Bayraktar KIZILELMA';b.context.scene.cursor.location=(0,0,0);b.ops.object.origin_set(type='ORIGIN_CURSOR');b.ops.object.transform_apply(location=True,rotation=True,scale=True)
p=Path.cwd();b.ops.wm.save_as_mainfile(filepath=str(p/'kizilelma.blend'))
b.ops.export_scene.gltf(filepath=str(p/'kizilelma.glb'),export_format='GLB')
