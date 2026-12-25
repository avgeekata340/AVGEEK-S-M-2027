"""Blender 4.3. Build the original arcade mesh in X aft, Z up coordinates."""
import bpy as b, math as m, numpy as np
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
root=Path(__file__).resolve().parents[2]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,metal=.25,rough=.38):
 a=b.data.materials.new(n);a.use_nodes=True
 bs=a.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 a.use_backface_culling=False
 return a
black=mat('Antrasit',(.012,.018,.027));ink=mat('Carbon',(.003,.004,.006),0,.7);red=mat('Al',(.55,.007,.016))
white=mat('Ay',(.84,.86,.84));steel=mat('Titanium',(.24,.26,.28),.82);rim=mat('Rim',(.48,.49,.49),.7);glass=mat('Tint',(.065,.123,.158),.65,.12);gold=mat('Amber',(.95,.45,.045))
# Project the national colours across the curved spine and both wings.
w,h=2048,1280
x,y=np.meshgrid(np.linspace(-10,10,w,dtype='f'),np.linspace(-6.25,6.25,h,dtype='f'))
r=np.hypot(x-3,y);t=np.arctan2(y,x-3)
flag=(x> -4.55+np.clip(abs(y)-1,0,6)*.84)&(x<5.2)&(abs(y)<3.58+.21*np.sin(5*x)+.1*np.sin(17*x)+.29*np.sin(2*x))
moon=(np.hypot(x+.65,y)<2.77)&(np.hypot(x-.09,y)>2.22)
star=r<.406/np.cos((t+pi/5)%(2*pi/5)-pi/5+np.sign((t+pi/5)%(2*pi/5)-pi/5)*pi/5)
pixels=np.ones((h,w,4),np.float32)
pixels[:,:,:3]=[.102,.132,.165];pixels[flag,:3]=[.795,.046,.114];pixels[moon|star,:3]=[.966,.969,.967]
grain=np.random.default_rng(4).normal(1,.016,(h,w)).astype('f')
grain[(x%1.01<.016)|(abs(y)%1.18<.014)]=.74
grain[(x%1.01<.035)&(abs(y)%.12<.021)]=1.23
pixels[:,:,:3]*=grain[:,:,None]
im=b.data.images.new('1974-2024',width=w,height=h,alpha=False);im.pixels.foreach_set(pixels.ravel());im.pack()
skin=mat('Bayrak',(.5,.5,.5),.16,.31);nodes=skin.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');tex.image=im;skin.node_tree.links.new(tex.outputs[0],nodes['Principled BSDF'].inputs[0])
parts={}
def mesh(n,v,f,a,smooth=False):
 me=b.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
 ob=b.data.objects.new(n,me);b.context.collection.objects.link(ob);me.materials.append(a)
 if a==skin:
  uv=me.uv_layers.new()
  for l in me.loops:
   p=me.vertices[l.vertex_index].co;uv.data[l.index].uv=(.5+p.x/20,.5+p.y/12.5)
 for p in me.polygons:p.use_smooth=smooth
 parts.setdefault(n,[]).append(ob)
 return ob
def tube(n,a,p,q,r,R=None,k=12):
 d=(Vector(q)-Vector(p)).normalized();u=d.orthogonal().normalized();v=d.cross(u)
 vs=[Vector(c)+rad*(cos(i*2*pi/k)*u+sin(i*2*pi/k)*v) for c,rad in [(p,r),(q,r if R==None else R)] for i in range(k)]
 mesh(n,vs,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[list(reversed(range(k))),list(range(k,k*2))],a,True)
def loft(n,a,rows,offset=0,s=1,k=48):
 v=[]
 for x,z,w,h in rows:
  for i in range(k):
   def bend(a):return m.copysign(abs(a)**s,a)
   t=2*pi*i/k;v.append((x,offset+w*bend(cos(t)),z+h*bend(sin(t))))
 j=len(v)-k
 mesh(n,v,[(l+i,l+(i+1)%k,l+(i+1)%k+k,l+i+k) for l in range(0,j,k) for i in range(k)]+[list(reversed(range(k))),list(range(j,j+k))],a,True)
def plate(n,a,v,d):
 k=len(v);mesh(n,v+[Vector(p)+Vector(d) for p in v],[list(range(k)),list(reversed(range(k,k*2)))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)],a)
def label(text,p,size,a,side):
 b.ops.object.text_add(location=p,rotation=(pi/2,0,pi if side==1 else 0))
 ob=b.context.object;ob.data.body=text;ob.data.align_x='CENTER';ob.data.size=size;ob.data.materials.append(a);b.ops.object.convert(target='MESH');parts.setdefault('Body',[]).append(ob)
B='Body'
loft(B,skin,[(-9.66,1.98,.014,.014),(-9.35,2,.235,.21),(-8.8,2.04,.422,.372),(-8,2.1,.57,.508),(-7,2.14,.636,.61),(-5.8,2.16,.694,.73),(-4,2.17,.812,.847),(-2.57,2.19,.91,1.01),(-1.9,2.18,1.01,.995),(0,2.14,1.28,.914),(2.5,2.07,1.21,.91),(4.5,2.17,1,.72),(6,2.39,.72,.46),(8,2.49,.38,.28),(8.59,2.48,.25,.18),(8.73,2.49,.025,.08)],s=.82)
loft(B,black,[(-8.63,1.57,.08,.08),(-8.41,1.52,.23,.16),(-7.54,1.46,.31,.212),(-6,1.52,.25,.119)])
tube(B,steel,(-9.6,0,1.98),(-9.98,0,1.98),.024,.006)
# Framed tandem glazing
can=[(-7.4,2.55,.3,.07),(-6.95,2.63,.43,.34),(-6.32,2.7,.527,.637),(-5.9,2.71,.55,.7),(-5.22,2.77,.573,.682),(-4.91,2.82,.564,.59),(-4.33,2.86,.57,.621),(-3.75,2.91,.54,.536),(-2.85,2.94,.43,.304),(-2.44,3,.35,.16)]
loft(B,glass,can)
for j in [2,4,5,7,8]:
 x,z,w,h=can[j];loft(B,black,[(x+i,z,w+.023,h+.02) for i in [-.059,.057]])
for k in [-1,1]:
 tube(B,black,(-7.22,k*.424,2.53),(-3,k*.58,2.96),.067)
 # squared splitters, inlet ducts and engine nacelles
 loft(B,ink,[(-3.97,2.045,.405,.598),(-3.22,2.03,.41,.62)],1.194*k,.44)
 loft(B,skin,[(-3.92,2.06,.429,.646),(-3.36,2.1,.489,.712),(-2.41,2.09,.56,.795),(-.65,1.987,.75,.87),(1.55,1.97,.748,.87),(3.96,2.049,.654,.712),(4.68,2.135,.577,.585)],k*.98,.57)
 plate(B,red,[(-4.56,k*.918,2.78),(-3.73,k*.913,2.78),(-3.46,k*.92,1.35),(-4.086,k*.925,1.35)],(0,k*.055,0))
 for j in range(5):tube(B,black,(-4.2+j*.066,k*.985,2.44),(-3.98+j*.066,k*.985,1.71),.012)
 tube(B,steel,(4.05,k*.83,2.04),(5.64,k*.83,2.13),.718,.61,40)
 for j in range(9):tube(B,ink if j%2 else steel,(5+j*.086,k*.83,2.13),(5.085+j*.086,k*.83,2.13),.638-j*.006,k=48)
 for i in range(24):
  t=i*pi/12;u,v=cos(t),sin(t)
  tube(B,steel,(5.37,.83*k+.627*u,2.13+.627*v),(5.97,.83*k+.545*u,2.13+.545*v),.052,.041,6)
 tube(B,ink,(5.6,.83*k,2.13),(5.88,.83*k,2.13),.56,.532,48)
 for a in [.47,.345,.185]:
  pts=[(5.89,.83*k+a*cos(i*pi/16),2.13+a*sin(i*pi/16)) for i in range(33)]
  for p,q in zip(pts,pts[1:]):tube(B,steel,p,q,.013,k=5)
 def wing(rows,n=B,a=skin):
  for (u,x,X,z,h),(v,y,Y,Z,H) in zip(rows,rows[1:]):
   def sec(u,x,X,z,h):
    return [(x+(X-x)*l,k*u,z+d*h) for l,d in [(0,0),(.046,.63),(.25,1),(.69,.65),(1,.08),(1,-.075),(.33,-.61),(.04,-.38)]]
   vs=sec(u,x,X,z,h)+sec(v,y,Y,Z,H)
   faces=[(i,(i+1)%8,8+(i+1)%8,8+i) for i in range(8)]+[list(range(7,-1,-1)),list(range(8,16))]
   mesh(n,vs,[f[::k] for f in faces],a)
 wing([(1,-3.36,3.94,1.59,.277),(2.7,-1.52,4.01,1.61,.174),(3.86,-.24,4.11,1.66,.12),(4.06,-.15,4.08,1.7,.105),(5.68,1.72,3.91,2.08,.063),(5.85,2.08,3.64,2.125,.035)])
 wing([(.2,4.85,8.55,2.58,.105),(3.15,7.23,8.71,1.39,.044)],'Tail'+str(k),black)
 tube(B,steel,(-.245,3.86*k,1.677),(4.1,3.86*k,1.678),.027)
 tube(B,black,(2.75,1.66*k,1.735),(3.045,3.86*k,1.749),.017)
 tube(B,red if k<0 else white,(2.2,k*5.85,2.14),(2.55,k*5.85,2.14),.034)
 plate('Brake'+str(k),red,[(1.3,k*1.96,1.45),(1.3,k*2.84,1.51),(2.15,k*2.81,1.53),(2.1,k*2,1.46)],(0,0,-.043))
 label('77-0303',(7.54,k*.096,3.52),.327,white,k)
 # canopy sills, wing access doors and navigation strips
 for j in range(8):
  x,z,w,h=can[j];X,Z,W,H=can[j+1]
  tube(B,steel,(x,k*w,z+.027),(X,k*W,Z+.027),.024)
 tube(B,black,(-7.13,k*.29,2.79),(-6.31,k*.37,3.199),.036)
 for j in range(3):
  tube(B,steel,(-6.6+j*.21,k*.659,2.3),(-6.49+j*.21,k*.67,2.3),.009)
 tube(B,steel,(-3.913,k*1.428,2.52),(-3.913,k*1.43,1.65),.016)
 tube(B,gold,(-3.77,k*1.437,2.29),(-3.28,k*1.492,2.29),.014)
 tube(B,steel,(1.76,k*5.685,2.09),(3.87,k*5.69,2.086),.018)
 for xx,yy,zz in [(.87,3.45,1.783),(1.86,4.73,1.964),(2.47,3.41,1.753)]:
  for j in range(12):
   def bolt(t):return (xx+.127*cos(t),k*(yy+.125*sin(t)),zz+(.028 if yy>4 else .003)*sin(t))
   tube(B,black,bolt(j*pi/6),bolt((j+1)*pi/6),.01,k=5)
 tube(B,steel,(4.43,k*.59,2.761),(5.79,k*.44,2.76),.023)
 for x in [4.54,4.74,5.05]:
  tube(B,black,(x,k*.83,2.107),(x+.029,k*.83,2.107),.682,.681,36)
 # commemorative fin flash
 plate(B,red,[(6.69,k*.094,4.43),(7.14,k*.094,4.84),(8.69,k*.094,4.84),(8.64,k*.094,4.43)],(0,k*.004,0))
 label('TÜRK HAVA KUVVETLERİ',(7.82,k*.103,4.556),.119,white,k)
 label('50',(7.66,k*.097,3.965),.624,gold,k);label('1974   /   2024',(7.68,k*.096,3.82),.143,white,k)
 for x in [-6.5,-4.77]:tube(B,gold,(x,k*.68,2.41),(x+.28,k*.728,2.444),.028)
plate(B,black,[(3.17,-.09,2.69),(5.55,-.09,3.49),(7.39,-.09,5.11),(8.75,-.09,5.06),(8.37,-.09,2.57)],(0,.18,0))
tube(B,black,(7.19,0,5.104),(8.98,0,5.075),.094,.063)
tube(B,red,(6.99,0,4.92),(8.71,0,4.88),.068)
for i in [-1,0,1]:
 n='Gear'+str(i);x,y,z=(1.04,2.31*i,.394) if i else (-5.38,0,.286)
 tube(n,rim,(x,y,z),(x+.187,y*.92,1.65),.073,.103)
 tube(n,steel,(x,y,z+.28),(x+.72,y*.935,1.48),.039)
 tube(n,white,(x,y,z+.36),(x+.117,y*.95,1.21),.079)
 for dy in ([0] if i else [-.113,.113]):
  c=y+dy;d=.128 if i else .093
  for j,rad in [(1,1),(1.03,.64),(1.07,.31),(1.09,.19)]:
   tube(n,ink if j==1 else white if j==1.03 else steel,(x,c-d*j,z),(x,c+d*j,z),z*rad,k=32)
 if i:plate(n,black,[(x-.21,y+i*.175,.53),(x+.27,y+i*.175,.53),(x+.35,y+i*.175,1.58),(x-.23,y+i*.175,1.58)],(0,i*.03,0))
for n,obs in parts.items():
 b.ops.object.select_all(action='DESELECT')
 for ob in obs:ob.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();o=b.context.object;o.name=n
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 if n!='Body':
  i=int(n[-2:] if '-' in n else n[-1])
  b.context.scene.cursor.location=(1.3,2*i,1.48) if 'Brake' in n else (6.62,0,2.32) if 'Tail' in n else (1.23,2.16*i,1.57) if i else (-5.19,0,1.49)
  b.ops.object.origin_set(type='ORIGIN_CURSOR')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('F4E.blend')),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'konya/phantom.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=94)
