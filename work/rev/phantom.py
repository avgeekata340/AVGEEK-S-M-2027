"""Blender 4.3. Build the original arcade mesh in X aft, Z up coordinates."""
import bpy as b, math as m, numpy as np, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
from phantom_paint import HULL,NACELLE,dense,place
root=Path(__file__).resolve().parents[2]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,metal=.25,rough=.38):
 a=b.data.materials.new(n);a.use_nodes=True
 bs=a.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 a.use_backface_culling=False
 return a
black=mat('Antrasit',(.0125,.0125,.0145));ink=mat('Carbon',(.003,.004,.006),0,.7);red=mat('Al',(.55,.007,.016))
white=mat('Ay',(.84,.86,.84));steel=mat('Titanium',(.24,.26,.28),.82);rim=mat('Rim',(.48,.49,.49),.7);glass=mat('Tint',(.112,.185,.217),.32,.105);gold=mat('Amber',(.60,.59,.44),0,.5)
# Paint comes from phantom_paint.py. Rebuild the atlas there before this script.
im=b.data.images.load(str(Path(__file__).resolve().with_name('texture')/'f4_atlas.png'));im.name='1974-2024';im.pack()
skin=mat('Bayrak',(.5,.5,.5),.23,.415);nodes=skin.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');tex.image=im;skin.node_tree.links.new(tex.outputs[0],nodes['Principled BSDF'].inputs[0])
gl=b.data.images.load(str(Path(__file__).resolve().with_name('texture')/'f4_finish.png'));gl.name='Finish';gl.colorspace_settings.name='Non-Color';gl.pack()
fx=nodes.new('ShaderNodeTexImage');fx.image=gl;sep=nodes.new('ShaderNodeSeparateColor');links=skin.node_tree.links;links.new(fx.outputs[0],sep.inputs[0])
links.new(sep.outputs['Green'],nodes['Principled BSDF'].inputs['Roughness']);links.new(sep.outputs['Blue'],nodes['Principled BSDF'].inputs['Metallic'])
petal=mat('Petal',(.225,.212,.165),.72,.4);lamp=mat('Lamba',(.78,.8,.78),.1,.12);scarlet=mat('Kırmızı',(.60,.006,.012),.2,.415)
parts={}
def mesh(n,v,f,a,smooth=False,uvs=None,area='nacelle'):
 me=b.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
 ob=b.data.objects.new(n,me);b.context.collection.objects.link(ob);me.materials.append(a)
 if a==skin:
  uv=me.uv_layers.new()
  if uvs:
   for l,q in zip(me.loops,(q for face in uvs for q in face)):uv.data[l.index].uv=q
  else:
   for l in me.loops:
    p=me.vertices[l.vertex_index].co
    uv.data[l.index].uv=place(area,p.x,p.z if area[:3]=='fin' else abs(p.y))
 for p in me.polygons:p.use_smooth=smooth and len(p.vertices)==4
 parts.setdefault(n,[]).append(ob)
 return ob
def tube(n,a,p,q,r,R=None,k=12):
 d=(Vector(q)-Vector(p)).normalized();u=d.orthogonal().normalized();v=d.cross(u)
 vs=[Vector(c)+rad*(cos(i*2*pi/k)*u+sin(i*2*pi/k)*v) for c,rad in [(p,r),(q,r if R==None else R)] for i in range(k)]
 mesh(n,vs,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[list(reversed(range(k))),list(range(k,k*2))],a,True)
def loft(n,a,rows,offset=0,s=1,k=48,area='body'):
 rows=dense(rows);v=[]
 for x,z,w,h in rows:
  for i in range(k):
   def bend(a):return m.copysign(abs(a)**s,a)
   t=2*pi*i/k;v.append((x,offset+w*bend(cos(t)),z+h*bend(sin(t))))
 j=len(v)-k
 # Side k of the port nacelle mirrors the starboard unwrap.
 def turn(i):return i/k if offset>=0 else (.5-i/k if i<=k/2 else 1.5-i/k)
 def corner(l,i):
  x=rows[l//k][0];return place(area,x,turn(i))
 faces=[(l+i,l+(i+1)%k,l+(i+1)%k+k,l+i+k) for l in range(0,j,k) for i in range(k)]
 uvs=[]
 for l in range(0,j,k):
  for i in range(k):
   u,w=turn(i),turn(i+1)
   if offset<0 and i==k//2:u,w=1,turn(i+1)
   x0,x1=rows[l//k][0],rows[l//k+1][0]
   if offset>0 and area=='nacelle' and x1<-1.9:
    p,q=(u-1,w-1) if u>.5 else (u,w)
    if p>=-.055 and q<=.17:uvs.append([place('sign',x0,p),place('sign',x0,q),place('sign',x1,q),place('sign',x1,p)]);continue
   uvs.append([place(area,x0,u),place(area,x0,w),place(area,x1,w),place(area,x1,u)])
 uvs+=[[place(area,rows[0][0],.02)]*k,[place(area,rows[-1][0],.02)]*k]
 mesh(n,v,faces+[list(reversed(range(k))),list(range(j,j+k))],a,True,uvs)
def plate(n,a,v,d):
 k=len(v);mesh(n,v+[Vector(p)+Vector(d) for p in v],[list(range(k)),list(reversed(range(k,k*2)))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)],a)
paint=mat('Kömür',(.0128,.0126,.0146),.23,.415)
fin=mat('Kuyruk',(.0222,.0212,.0255),.17,.47)
B='Body'
loft(B,skin,HULL,s=.94,k=96)
loft(B,black,[(-8.63,1.57,.08,.08),(-8.41,1.52,.23,.16),(-7.54,1.46,.31,.212),(-6,1.52,.25,.119)])
tube(B,steel,(-9.6,0,1.98),(-9.98,0,1.98),.024,.006)
# Framed tandem glazing
can=[(-6.42,2.585,.22,.05),(-6.1,2.61,.38,.20),(-5.75,2.63,.47,.36),(-5.33,2.66,.53,.48),(-4.9,2.70,.555,.57),(-4.12,2.752,.565,.672),(-3.74,2.78,.55,.66),(-3.2,2.82,.52,.57),(-2.62,2.86,.46,.42),(-2.25,2.9,.4,.27)]
# Recess the painted fuselage under the two seats. The glass is a single
# outward-facing surface so transparency isn't compounded at its back wall.
hull=parts[B][0].data
for v in hull.vertices:
 x,y,z=v.co
 if -6.5<x<-2.3 and z>2.45:
  fade=min(1,(x+6.5)/.3,(-2.3-x)/.42)
  v.co.z-=max(0,z-(2.49+.078*(x+6.5)))*fade
hull.update()
glass.use_backface_culling=True
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.39
glass.surface_render_method='BLENDED'
loft(B,glass,can)
def arch(row,t,r=0):
 x,z,w,h=row
 return x,(w+r)*cos(t),z+(h+r)*sin(t)
for j in [3,5,6,8]:
 x,z,w,h=can[j]
 # Thin arched hoops instead of solid elliptical bulkheads.
 rows=[(x-.034,z,w+.012,h+.014),(x+.034,z,w+.012,h+.014),(x+.034,z,w-.014,h-.018),(x-.034,z,w-.014,h-.018)]
 pts=[arch(row,i*pi/32) for row in rows for i in range(33)]
 mesh(B,pts,[(j*33+i,j*33+i+1,(j+1)%4*33+i+1,(j+1)%4*33+i) for j in range(4) for i in range(32)],scarlet if j>7 else black,True)
# Exterior-only cockpit inserts. Reuse the opaque materials to keep draw calls low.
for x,z in [(-4.72,2.65),(-3.28,2.755)]:
 def pad(offset,span,rise,width,height,material):
  u=x+offset
  loft(B,material,[(u-span,z+rise,width,height*.93),(u,z+rise,width,height),(u+span,z+rise,width*.97,height*.91)],s=.39,k=16)
 pad(.008,.106,.129,.246,.225,ink)
 pad(.049,.121,.388,.171,.112,black)
 pad(-.047,.044,.376,.142,.088,fin)
 pad(-.61,.143,.073,.336,.114,ink)
 for k in [-1,1]:
  tube(B,fin,(x+.02,.24*k,z-.05),(x+.105,.202*k,z+.397),.025)
  tube(B,steel,(x-.077,.14*k,z+.286),(x-.129,.197*k,z+.05),.018)
  tube(B,gold,(x-.079,.043*k,z+.492),(x-.062,.117*k,z+.49),.014)
  tube(B,ink,(x-.7,.395*k,z-.02),(x+.29,.395*k,z+.013),.058)
for k in [-1,1]:
 
 for p,q in zip(can[1:],can[2:9]):tube(B,black,(p[0],k*(p[2]+.012),p[1]-.012),(q[0],k*(q[2]+.012),q[1]-.012),.034)
 # squared splitters, inlet ducts and engine nacelles
 # Intake lip, dark converging duct and recessed back wall.
 loft(B,skin,NACELLE,k*1.09,.72,k=80,area='nacelle')
 def lip(x,w,h,slope):
  def bend(v):return m.copysign(abs(v)**.49,v)
  return [(x-slope*bend(sin(i*pi/24)),k*1.09+w*bend(cos(i*pi/24)),2.06+h*bend(sin(i*pi/24))) for i in range(48)]
 hood=[lip(-3.55,.442,.657,0),lip(-3.98,.437,.64,.184),lip(-3.996,.403,.609,.184),lip(-3.91,.389,.584,.168),lip(-3.566,.321,.492,0)]
 for j,a in enumerate([paint,black,steel,ink]):
  mesh(B,hood[j]+hood[j+1],[(i,i+48,(i+1)%48+48,(i+1)%48) for i in range(48)],a,True)
 mesh(B,hood[-1],[list(range(47,-1,-1))],ink)
 plate(B,paint,[(-4.74,k*.905,2.72),(-3.5,k*.913,2.76),(-3.46,k*.92,1.35),(-4.62,k*.915,1.47)],(0,k*.055,0))
 for j in range(5):tube(B,black,(-4.2+j*.066,k*.985,2.44),(-3.98+j*.066,k*.985,1.71),.012)
 # J79 nozzle. The thrust line runs below the tail boom, 5.25 degrees nose up,
 # so the jet leaves underneath the stabilators.
 slope=m.tan(m.radians(5.25))
 def turned(a,profile,K=96,ridge=0):
  pts=[]
  for x,r in profile:
   for i in range(K):
    t=2*pi*i/K;q=r*(1-ridge*(abs(sin(t*12))<.16)*(5.02<x<5.6))
    pts.append((x,.83*k+q*cos(t),1.945-slope*(x-4.7)+q*sin(t)))
  faces=[(l*K+i,l*K+(i+1)%K,l*K+K+(i+1)%K,l*K+K+i) for l in range(len(profile)-1) for i in range(K)]
  mesh(B,pts,faces,a,True)
 turned(petal,[(4.45,.56),(4.60,.600),(4.68,.618),(4.70,.612)])
 turned(fin,[(4.70,.612),(4.715,.594),(4.80,.590),(4.815,.606)])
 turned(rim,[(4.815,.606),(4.93,.600),(4.945,.582)])
 turned(fin,[(4.945,.582),(4.99,.580),(5.0,.592)])
 turned(petal,[(5.0,.592),(5.04,.594),(5.12,.590),(5.24,.578),(5.36,.560),(5.48,.536),(5.6,.508),(5.62,.502)],ridge=.021)
 turned(rim,[(5.62,.502),(5.632,.493),(5.624,.482)])
 turned(fin,[(5.624,.482),(5.46,.497),(5.26,.503),(5.06,.492)],ridge=.03)
 def nozzle(x,r,t):return (x,.83*k+r*cos(t),1.945-slope*(x-4.7)+r*sin(t))
 mesh(B,[nozzle(5.06,.495,i*pi/24) for i in range(48)],[list(range(48))],ink)
 for a in [.41,.29,.15]:
  for j in range(32):tube(B,steel,nozzle(5.09,a,j*pi/16),nozzle(5.09,a,(j+1)*pi/16),.012,k=5)
 for j in range(12):tube(B,steel,nozzle(5.09,.06,j*pi/6),nozzle(5.09,.485,j*pi/6),.007,k=5)
 def wing(rows,n=B,a=skin,area='wing'):
  # Shared spanwise vertices and a rounded leading edge, with a sharp trailing seam.
  verts=[];faces=[];uvs=[];N=56
  for j,(u,x,X,z,h) in enumerate(rows):
   for i in range(N):
    angle=i*2*pi/N
    t=(1-cos(angle))/2
    camber=.16*sin(pi*t)
    verts.append((x+(X-x)*t,k*u,z+h*(camber+sin(angle)*(1.12-.71*t))))
   if j:
    for i in range(N):
     p=(j-1)*N+i;q=(j-1)*N+(i+1)%N
     faces.append([p,q,q+N,p+N][::k])
     # sin(angle)<0 is the lower surface
     spot='under' if area=='wing' and i>=N//2 else area
     uvs.append([place(spot,verts[n][0],abs(verts[n][1])) for n in faces[-1]])
  uvs+=[[place(area,rows[0][1]+1,abs(rows[0][0]))]*N,[place(area,rows[-1][1]+.2,abs(rows[-1][0]))]*N]
  faces.extend([list(range(N))[::-k],list(range(len(verts)-N,len(verts)))[::k]])
  ob=mesh(n,verts,faces,a,True,uvs,area)
  for e in ob.data.edges:
   if all(i%N==N//2 for i in e.vertices):e.use_edge_sharp=True
 wing([(1,-3.36,3.94,1.59,.277),(1.65,-2.65,3.96,1.596,.209),(2.7,-1.52,4.01,1.61,.174),(3.78,-.33,4.1,1.653,.122),(3.86,-.24,4.11,1.66,.12),(4.06,-.15,4.08,1.7,.105),(5.56,1.58,3.926,2.05,.071),(5.68,1.72,3.91,2.08,.063),(5.77,1.84,3.874,2.103,.054),(5.83,1.98,3.795,2.119,.04),(5.86,2.14,3.64,2.127,.024),(5.875,2.42,3.33,2.13,.009)])
 # Root on the side of the tail boom, 23 degrees of anhedral outboard.
 # 5.4 m span and a narrow tip, measured on the side photograph of 73-1052.
 low=lambda y:2.79-.4245*y
 wing([(y,x,X,low(y),h) for y,x,X,h in [(.12,5.77,8.21,.084),(1.35,6.86,8.44,.058),(2.5,7.88,8.655,.031),(2.58,7.955,8.665,.027),(2.64,8.035,8.655,.021),(2.68,8.13,8.63,.014),(2.7,8.24,8.58,.006)]],'Tail'+str(k),skin,'stab')
 tube(B,red if k<0 else white,(2.2,k*5.85,2.14),(2.55,k*5.85,2.14),.034)
 plate('Brake'+str(k),red,[(1.3,k*1.96,1.45),(1.3,k*2.84,1.51),(2.15,k*2.81,1.53),(2.1,k*2,1.46)],(0,0,-.043))
 # canopy sills, wing access doors and navigation strips
 for p,q in (((-6.36,.17,2.615),(-6.1,.222,2.775)),((-6.1,.222,2.775),(-5.75,.285,2.92)),((-5.75,.285,2.92),(-5.34,.345,3.032))):
  tube(B,black,(p[0],k*p[1],p[2]),(q[0],k*q[1],q[2]),.021)
 for j in range(3):
  tube(B,steel,(-6.6+j*.21,k*.659,2.3),(-6.49+j*.21,k*.67,2.3),.009)
 tube(B,steel,(-3.913,k*1.505,2.52),(-3.913,k*1.505,1.65),.016)
 tube(B,gold,(-3.77,k*1.543,2.29),(-3.28,k*1.581,2.29),.014)
 for x in [-6.48,-4.98]:tube(B,gold,(x,k*.672,2.36),(x+.23,k*.702,2.38),.015)
# Vertical tail: symmetric aerofoil sections, rounded leading edge and tip,
# sharp rudder trailing edge. Each face samples its own drawing.
def edge(z,data=np.array([(2.5,2.2),(2.62,2.42),(2.74,2.67),(2.86,2.93),(2.99,3.2),(3.3,3.8),(4,5.15),(4.6,6.31),(4.82,6.735),(4.92,6.935),(4.99,7.09),(5.04,7.22),(5.075,7.35),(5.1,7.5),(5.116,7.68),(5.12,7.86)])):
 return float(np.interp(z,data[:,0],data[:,1]))
# The outline and artwork share the drawing frame; this maps it onto the airframe.
def seat(x,z):return 8.575+(x-8.575)*.8,2.75+(z-2.75)*.75
levels=[2.5,2.62,2.74,2.86,2.99,3.15,3.3,3.55,3.8,4,4.2,4.4,4.6,4.72,4.82,4.92,4.99,5.04,5.075,5.1,5.116,5.12]
N=64;verts=[];faces=[];uvs=[];flat=[]
def foil(t):return 5*(.2969*m.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4)
def wide(z):
 body=float(np.interp(z,[2.5,2.99,4.92],[.105,.099,.058]))
 return body*m.sqrt(max(.004,1-((z-4.92)/.201)**2)) if z>4.92 else body
for j,z in enumerate(levels):
 x0,x1=edge(z),8.575-.1*max(0,(z-5.04)/.075)**2
 for i in range(N):
  a=2*pi*i/N;t=(1-cos(a))/2
  X,Z=seat(x0+(x1-x0)*t,z);flat.append((x0+(x1-x0)*t,z));verts.append((X,m.copysign(foil(t)*1.7*wide(z),sin(a)) if i%(N//2) else 0,Z))
 if j:
  for i in range(N):
   p=(j-1)*N+i;q=(j-1)*N+(i+1)%N;f=[p,p+N,q+N,q];faces.append(f)
   side='finR' if i<N//2 else 'finL';uvs.append([place(side,*flat[n]) for n in f])
top=list(range(len(verts)-N,len(verts)));faces.append(top);uvs.append([place('finL',*flat[n]) for n in top])
o=mesh(B,verts,faces,skin,True,uvs)
for e in o.data.edges:
 if all(i%N==N//2 for i in e.vertices):e.use_edge_sharp=True
# Fin tip: slim cap fairing, the fatter antenna bullet below it, and the
# fuel vent mast under the rudder.
loft(B,fin,[(7.555,4.494,0.0032,0.0032),(7.651,4.496,0.0272,0.0240),(7.875,4.490,0.0400,0.0360),(8.435,4.464,0.0416,0.0400),(8.643,4.449,0.0368,0.0368),(8.691,4.445,0.0240,0.0240),(8.703,4.444,0.0032,0.0032)],k=32)
loft(B,fin,[(8.075,4.321,0.0048,0.0048),(8.131,4.321,0.0496,0.0560),(8.235,4.320,0.0800,0.0896),(8.379,4.317,0.0944,0.1024),(8.515,4.315,0.0864,0.0928),(8.611,4.311,0.0592,0.0640),(8.659,4.310,0.0368,0.0400),(8.675,4.310,0.0288,0.0304),(8.691,4.310,0.0352,0.0368),(8.715,4.310,0.0352,0.0368),(8.743,4.310,0.0208,0.0224),(8.751,4.310,0.0032,0.0032)],k=36)
loft(B,fin,[(8.02,2.70,.03,.03),(8.35,2.735,.043,.05),(8.72,2.775,.045,.05),(8.86,2.79,.05,.054),(8.99,2.803,.075,.085),(9.03,2.807,.08,.092)],k=32)
tube(B,ink,(9.031,0,2.807),(9.036,0,2.8075),.068,k=28)
loft(B,fin,[(3.98,2.935,.04,.045),(4.02,2.935,.047,.054),(4.45,2.94,.05,.066),(4.85,2.95,.028,.036)],k=24);tube(B,ink,(3.976,0,2.935),(3.984,0,2.935),.032,k=20)
for k in (-1,1):loft(B,lamp,[(7.411,4.167,0.0032,0.0032),(7.427,4.167,0.0240,0.0240),(7.507,4.167,0.0272,0.0256),(7.555,4.167,0.0032,0.0032)],offset=k*.062,k=16)
tube(B,steel,(5.25,0,3.56),(5.56,0,3.56),.007,.011,16);tube(B,fin,(5.55,0,3.56),(5.80,0,3.56),.014,.027,20)
loft(B,black,[(8.52,2.525,.249,.187),(8.60,2.525,.244,.182),(8.74,2.52,.19,.145),(8.84,2.515,.11,.088),(8.89,2.513,.02,.02)],k=48)
for i in [-1,0,1]:
 n='Gear'+str(i);x,y,z=(1.04,2.31*i,.394) if i else (-5.38,0,.286)
 tube(n,rim,(x,y,z),(x+.187,y*.92,1.65),.073,.103)
 tube(n,steel,(x,y,z+.28),(x+.72,y*.935,1.48),.039)
 tube(n,white,(x,y,z+.36),(x+.117,y*.95,1.21),.079)
 for dy in ([0] if i else [-.113,.113]):
  c=y+dy;d=.128 if i else .093
  for j,rad in [(1,1),(1.03,.64),(1.07,.31),(1.09,.19)]:
   tube(n,ink if j==1 else white if j==1.03 else steel,(x,c-d*j,z),(x,c+d*j,z),z*rad,k=32)
  for side in (-1,1):
   for j in range(10):
    u=j*pi/5;xx=x+z*.456*cos(u);zz=z+z*.456*sin(u)
    tube(n,fin,(xx,c+side*d*1.027,zz),(xx,c+side*d*1.05,zz),z*.079,k=8)
 if i:plate(n,black,[(x-.21,y+i*.175,.53),(x+.27,y+i*.175,.53),(x+.35,y+i*.175,1.58),(x-.23,y+i*.175,1.58)],(0,i*.03,0))
for n,obs in parts.items():
 b.ops.object.select_all(action='DESELECT')
 for ob in obs:ob.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();o=b.context.object;o.name=n
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 if n!='Body':
  i=int(n[-2:] if '-' in n else n[-1])
  b.context.scene.cursor.location=(1.3,2*i,1.48) if 'Brake' in n else (7.15,0,2.62) if 'Tail' in n else (1.23,2.16*i,1.57) if i else (-5.19,0,1.49)
  b.ops.object.origin_set(type='ORIGIN_CURSOR')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('F4E.blend')),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'konya/phantom.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=98)
