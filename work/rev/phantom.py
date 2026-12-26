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
HINGES={}
AXES={}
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
 if area=='body' and k==96:
  # Closer rings around the cockpit.
  xs=np.unique(np.round(np.concatenate([rows[:,0],np.arange(-7,-1.9,.08),[-6.22,-6.2,-2.79,-2.76]]),4))
  rows=np.stack([xs]+[np.interp(xs,rows[:,0],rows[:,i]) for i in (1,2,3)],1)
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
loft(B,black,[(-8.74,1.585,.115,.1),(-8.66,1.57,.17,.13),(-8.41,1.52,.235,.165),(-7.54,1.46,.31,.212),(-6,1.52,.25,.119)])
tube(B,steel,(-9.6,0,1.98),(-9.98,0,1.98),.024,.006)
# Tandem glazing measured on the side photograph of 73-1052: x, sill, half width, top.
CAN=np.array([(-6.52,2.665,.05,2.69),(-6.2,2.69,.30,2.845),(-5.85,2.72,.41,3.0),(-5.38,2.77,.485,3.175),(-4.9,2.825,.52,3.305),(-4.24,2.895,.535,3.39),(-3.9,2.935,.535,3.405),(-3.3,3.005,.505,3.395),(-2.76,3.07,.455,3.355),(-2.3,3.09,.40,3.28)])
def rim_at(x):return [float(np.interp(x,CAN[:,0],CAN[:,i])) for i in (1,2,3)]
def shell(x,t,r=0):
 """Point on the canopy, t=0 at the starboard sill and pi at the port sill."""
 sill,w,top=rim_at(x);c,q=cos(t),max(0,sin(t))
 return x,m.copysign(abs(c)**.86,c)*(w+r),sill+q**.86*(top-sill+r)
# The fuselage sides rise to the sills, with an open tub between them.
hull=parts[B][0].data;hull.materials.append(ink);tub=set();R=96
for v in hull.vertices:
 x,y,z=v.co;i=v.index%R
 if not(-7.1<x<-2) or i>48:continue
 j=min(i,48-i);side=1 if i<=24 else -1;blend=min(1,(x+7.1)/.75,(-2-x)/.7);blend=blend*blend*(3-2*blend)
 row=hull.vertices[v.index-i];w=row.co.y;zc=row.co.z;sill,ws,top=rim_at(x)
 if j<=16:
  a=j/16*pi/3;Y=ws+(w-ws)*(cos(a)-.5)*2;Z=zc+(sill-zc)*sin(a)/.8661
 else:
  u=(j-16)/8
  if x>-2.765:_,Y,Z=shell(x,u*pi/2)
  elif x<-6.21:Y=ws*(1-u);Z=sill+.02*sin(u*pi)
  else:
   Y=[ws-.03,ws-.05,ws-.06,ws-.07,ws-.08,.3,.15,0][j-17];Z=[sill,sill-.03,sill-.25,sill-.45,sill-.62,2.18,2.18,2.18][j-17];tub.add(v.index)
 v.co=(x,y+(side*abs(Y)-y)*blend,z+(Z-z)*blend)
for f in hull.polygons:
 if sum(i in tub for i in f.vertices)>1:f.material_index=1;f.use_smooth=False
hull.update()
glass.use_backface_culling=True
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.27
glass.surface_render_method='BLENDED'
def sheet(xs,a,t0=0,t1=pi,r=0,n=32):
 v=[shell(x,t0+(t1-t0)*i/n,r) for x in xs for i in range(n+1)];w=n+1
 mesh(B,v,[(j*w+i,(j+1)*w+i,(j+1)*w+i+1,j*w+i+1)[::-1] for j in range(len(xs)-1) for i in range(n)],a,True)
sheet(np.linspace(-6.5,-5.38,12),glass);sheet(np.linspace(-5.38,-4.24,12),glass);sheet(np.linspace(-3.9,-2.77,12),glass)
def band(x,X,a,out=.016,inner=.02):
 """Closed hoop between two stations."""
 n=40;v=[shell(q,i*pi/n,r) for q,r in ((x,-inner),(x,out),(X,out),(X,-inner)) for i in range(n+1)];w=n+1
 mesh(B,v,[(j*w+i,j*w+i+1,(j+1)%4*w+i+1,(j+1)%4*w+i) for j in range(4) for i in range(n)],a,True)
seal=mat('Macun',(.46,.46,.42),0,.6);suit=mat('Tulum',(.052,.062,.030),0,.85);vest=mat('Yelek',(.030,.034,.022),0,.8)
band(-5.43,-5.35,black);band(-4.30,-4.22,black);band(-3.95,-3.86,black);band(-2.82,-2.72,scarlet)
# Fixed bay between the two hatches, with its small side windows.
sheet([-4.23,-4.08,-3.94],black,.62,pi-.62,.008,20);sheet([-4.23,-4.08,-3.94],glass,0,.62,0,6);sheet([-4.23,-4.08,-3.94],glass,pi-.62,pi,0,6)
for x in (-5.345,-4.305,-3.855,-2.825):
 for i in range(24):tube(B,seal,shell(x,i*pi/24,.012),shell(x,(i+1)*pi/24,.012),.0085,k=5)
for side in (0,pi):
 for x,X in ((-6.44,-5.43),(-5.35,-4.30),(-3.86,-2.82)):
  xs=np.linspace(x,X,9)
  for u,v in zip(xs,xs[1:]):
   tube(B,black,shell(u,side,.012),shell(v,side,.012),.03,k=8)
   e=.13 if side==0 else pi-.13;tube(B,seal,shell(u,e,.004),shell(v,e,.004),.0085,k=5)
 # Flat armoured pane of the windscreen.
 xs=np.linspace(-6.36,-5.42,10)
 for u,v in zip(xs,xs[1:]):
  g=lambda x:(lambda w:m.acos(min(.98,(.17+.085*(x+6.36))/w)))(rim_at(x)[1])
  A,D=(g(u),g(v)) if side==0 else (pi-g(u),pi-g(v));tube(B,black,shell(u,A,.004),shell(v,D,.004),.02,k=8);tube(B,seal,shell(u,A,.022),shell(v,D,.022),.006,k=5)
def ball(a,c,r,k=20,n=12):
 v=[(c[0]+r[0]*cos(p*pi/n),c[1]+r[1]*sin(p*pi/n)*cos(q*2*pi/k),c[2]+r[2]*sin(p*pi/n)*sin(q*2*pi/k)) for p in range(n+1) for q in range(k)]
 mesh(B,v,[(p*k+q,p*k+(q+1)%k,(p+1)*k+(q+1)%k,(p+1)*k+q) for p in range(n) for q in range(k)],a,True)
def box(a,x,X,y,Y,z,Z):
 mesh(B,[(i,j,l) for i in (x,X) for j in (y,Y) for l in (z,Z)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],a)
# Martin-Baker seats and the two crew members.
for x,z,helmet in ((-4.52,2.72,white),(-3.12,2.80,scarlet)):
 box(ink,x-.02,x+.10,-.20,.20,z-.5,z+.28);box(black,x-.03,x+.15,-.16,.16,z+.24,z+.52);box(vest,x-.07,x-.02,-.13,.13,z+.27,z+.47)
 for k in (-1,1):
  tube(B,steel,(x+.13,.17*k,z-.4),(x+.17,.17*k,z+.5),.022,k=8)
  tube(B,gold,(x-.05,.03*k,z+.50),(x-.06,.10*k,z+.485),.014,k=6)
  ball(suit,(x-.12,.185*k,z+.12),(.10,.085,.10))
  tube(B,suit,(x-.12,.215*k,z+.10),(x-.24,.25*k,z-.13),.062,.05,10);tube(B,suit,(x-.24,.25*k,z-.13),(x-.46,.15*k,z-.14),.05,.04,10)
  ball(ink,(x-.49,.14*k,z-.14),(.05,.04,.04),10,6)
  tube(B,gold,(x-.235,.075*k,z+.16),(x-.215,.085*k,z-.12),.013,k=5);tube(B,ink,(x-.6,.42*k,z-.1),(x+.3,.42*k,z-.06),.05)
 ball(suit,(x-.12,0,z-.06),(.125,.20,.27));ball(vest,(x-.15,0,z-.02),(.115,.15,.19))
 H=(x-.17,0,z+.365);ball(helmet,H,(.150,.122,.140),28,16);ball(ink,(H[0]-.045,0,H[2]+.012),(.122,.112,.072),24,12)
 ball(vest,(H[0]-.115,0,H[2]-.075),(.068,.055,.058),16,10);tube(B,ink,(H[0]-.15,0,H[2]-.11),(x-.235,.08,z+.02),.018,.018,8)
box(ink,-5.62,-5.18,-.36,.36,2.70,2.80);box(black,-5.60,-5.40,-.13,.13,2.80,2.93);box(ink,-4.12,-3.86,-.36,.36,2.76,2.96)
# Deflector on the centre frame, canopy mirrors and external aerials.
box(black,-3.99,-3.86,-.085,.085,3.40,3.475)
for k in (-1,0,1):box(black,-5.31,-5.27,.13*k-.045,.13*k+.045,3.115-.025*abs(k),3.165-.025*abs(k))
def blade(x,z,h,c,y=0,a=black):plate(B,a,[(x,y-.012,z),(x+c,y-.012,z),(x+c*.95,y-.012,z+h),(x+c*.42,y-.012,z+h)],(0,.024,0))
blade(1.38,3.0,.27,.25);blade(.62,3.05,.10,.10);blade(-7.62,1.30,-.10,.10);blade(-6.15,1.38,-.10,.10);blade(-5.72,1.38,-.19,.13)
tube(B,ink,(-8.75,0,1.585),(-8.70,0,1.585),.066,.062,20)
for k in (-1,1):tube(B,steel,(-7.35,.60*k,2.15),(-7.37,.72*k,2.15),.012,.006,8)
ball(lamp,(-.35,0,3.075),(.07,.045,.045),14,8)
for k in [-1,1]:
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
   short=min(x,4.7)+max(0,x-4.7)*.74
   for i in range(K):
    t=2*pi*i/K;q=r*(1-ridge*(abs(sin(t*12))<.16)*(5.02<x<5.6))
    pts.append((short,.83*k+q*cos(t),1.945-slope*(x-4.7)+q*sin(t)))
  faces=[(l*K+i,l*K+(i+1)%K,l*K+K+(i+1)%K,l*K+K+i) for l in range(len(profile)-1) for i in range(K)]
  mesh(B,pts,faces,a,True)
 turned(petal,[(4.45,.56),(4.60,.600),(4.68,.618),(4.70,.612)])
 turned(fin,[(4.70,.612),(4.715,.594),(4.80,.590),(4.815,.606)])
 turned(rim,[(4.815,.606),(4.93,.600),(4.945,.582)])
 turned(fin,[(4.945,.582),(4.99,.580),(5.0,.592)])
 turned(petal,[(5.0,.592),(5.04,.594),(5.12,.590),(5.24,.578),(5.36,.560),(5.48,.536),(5.6,.508),(5.62,.502)],ridge=.021)
 turned(rim,[(5.62,.502),(5.632,.493),(5.624,.482)])
 turned(fin,[(5.624,.482),(5.46,.497),(5.26,.503),(5.06,.492)],ridge=.03)
 def nozzle(x,r,t):return (4.7+(x-4.7)*.74,.83*k+r*cos(t),1.945-slope*(x-4.7)+r*sin(t))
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
 # Continuous UV coordinates, separate closed leading edges, flaps and ailerons.
 form=[(1,-3.36,3.94,1.59,.277),(1.65,-2.65,3.96,1.596,.209),(2.7,-1.52,4.01,1.61,.174),(3.78,-.33,4.1,1.653,.122),(3.86,-.24,4.11,1.66,.12),(4.06,-.15,4.08,1.7,.105),(5.56,1.58,3.926,2.05,.071),(5.68,1.72,3.91,2.08,.063),(5.77,1.84,3.874,2.103,.054),(5.83,1.98,3.795,2.119,.04),(5.86,2.14,3.64,2.127,.024),(5.875,2.42,3.33,2.13,.009)]
 def section(y):
  return (y,*[float(np.interp(y,[q[0] for q in form],[q[i] for q in form])) for i in range(1,5)])
 def surface(row,t,upper=1):
  y,x,X,z,h=row
  return (x+(X-x)*t,k*y,z+h*(.16*sin(pi*t)+upper*2*m.sqrt(max(0,t*(1-t)))*(1.12-.71*t)))
 def leaf(rows,start,end,n=B,axis=None):
  rows=[section(q) for q in rows]
  verts=[];faces=[];uvs=[]
  steps=18
  for j,row in enumerate(rows):
   a=start(row) if callable(start) else start
   b=end(row) if callable(end) else end
   for i in range(steps+1):
    t=a+(b-a)*(.5-.5*cos(pi*i/steps))
    for sign in (1,-1):verts.append(surface(row,t,sign))
  w=2*(steps+1)
  def face(idx,region='wing'):
   face=idx[::k]
   faces.append(face)
   uvs.append([place(region,verts[l][0],abs(verts[l][1])) for l in face])
  for j in range(len(rows)-1):
   for i in range(steps):
    h=j*w+2*i
    face([h,h+2,h+2+w,h+w])
    face([h+1,h+w+1,h+w+3,h+3],'under')
   h=j*w
   # Cut faces stay dark: the flag's red must not shine out of the hinge lines.
   face([h,h+w,h+w+1,h+1],'under')
   h+=2*steps
   face([h,h+1,h+w+1,h+w],'under')
  for i in range(steps):
   h=2*i
   face([h,h+1,h+3,h+2],'under')
   h+=(len(rows)-1)*w
   face([h,h+2,h+3,h+1],'under')
  ob=mesh(n,verts,faces,skin,True,uvs)
  for f in ob.data.polygons:
   if f.index>=len(faces)-steps*2 or f.index%w>=steps*2:f.use_smooth=False
  if axis is not None:
   def at(r):return surface(r,axis(r) if callable(axis) else axis,0)
   a,b=at(rows[0]),at(rows[-1])
   HINGES[n]=a;v=(Vector(b)-Vector(a)).normalized()
   AXES[n]=[-k*v.x,-k*v.z,k*v.y]
   for f in (.12,.84):
    left=tuple(p+(q-p)*(f-.033) for p,q in zip(a,b))
    right=tuple(p+(q-p)*(f+.033) for p,q in zip(a,b))
    tube(B,steel,left,right,.046,.043,14)
    for tip in [left,right]:tube(B,ink,tip,tuple(t+(q-p)*.004 for t,p,q in zip(tip,a,b)),.048,k=12)
 def rear(r):return (2.96+.086*(r[0]-1.63)-r[1])/(r[2]-r[1])
 # A black spar fills every hinge line, so no daylight shows through the wing.
 def spar(rows,axis):
  rows=[section(q) for q in rows]
  for a,b in zip(rows,rows[1:]):
   ends=[];size=[]
   for r in (a,b):
    t=axis(r) if callable(axis) else axis
    ends.append(surface(r,t,0));size.append(r[4]*1.72*m.sqrt(t*(1-t))*(1.12-.71*t))
   tube(B,ink,ends[0],ends[1],size[0],size[1],k=14)
 leaf([1,1.596],0,1)
 for key,span in [('Flap',[1.59,1.88,2.32,2.695]),('Aileron',[2.7,3.2,3.55,3.78,3.86])]:
  # The fixed panels run a little into each other.
  leaf([span[0]-.006,*span[1:-1],span[-1]+.006],.134,lambda r:rear(r)-.001)
  spar(span,rear);spar(span,.133)
  leaf(span,lambda r:rear(r)+.001,1,key+str(k),rear)
 leaf([1.59,1.88,2.32,2.7,3.2,3.78,3.86],0,.132,'Slat'+str(k),.133)
 leaf([3.854,4.06,4.58,5.16,5.56],.157,1)
 spar([3.86,4.06,4.58,5.16,5.56],.1555)
 leaf([3.86,4.06,4.58,5.16,5.56],0,.154,'TipSlat'+str(k),.1555)
 wing(form[6:])
 # Root on the side of the tail boom, 23 degrees of anhedral outboard.
 # 5.4 m span and a narrow tip, measured on the side photograph of 73-1052.
 low=lambda y:2.79-.4245*y
 wing([(y,x,X,low(y),h) for y,x,X,h in [(.12,5.77,8.21,.084),(1.35,6.86,8.44,.058),(2.5,7.88,8.655,.031),(2.58,7.955,8.665,.027),(2.64,8.035,8.655,.021),(2.68,8.13,8.63,.014),(2.7,8.24,8.58,.006)]],'Tail'+str(k),skin,'stab')
 tube(B,red if k<0 else white,(2.2,k*5.85,2.14),(2.55,k*5.85,2.14),.034)
 # Hinged speed brake aft of the wheel. Only the inner surface is red.
 br='Brake'+str(k)
 pts=[(1.86,k*1.96,1.418),(1.86,k*2.84,1.476),(2.66,k*2.81,1.491),(2.75,k*2.65,1.48),(2.72,k*2,1.435)]
 plate(br,black,pts,(0,0,-.024))
 mx=sum(q[0] for q in pts)/5;my=sum(q[1] for q in pts)/5 # the red face stays inside the black rim
 plate(br,red,[(mx+(x-mx)*.93,my+(y-my)*.93,z+.002) for x,y,z in pts],(0,0,.009))
 for t in [.18,.48,.79]:
  y=1.96+.88*t
  tube(br,red,(1.93,k*y,1.439+.058*t),(2.61,k*y,1.451+.058*t),.018,k=12)
 HINGES[br]=(1.86,k*1.96,1.418)
 # wing access doors and navigation strips
 for j in range(3):
  tube(B,steel,(-6.6+j*.21,k*.659,2.3),(-6.49+j*.21,k*.67,2.3),.009)
 tube(B,steel,(-3.913,k*1.505,2.52),(-3.913,k*1.505,1.65),.016)
 tube(B,gold,(-3.77,k*1.543,2.29),(-3.28,k*1.581,2.29),.014)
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
# Deep heat shield between and behind the engines, rising to the tail cone.
hot=mat('Isı',(.135,.122,.105),.72,.43);scorch=mat('Yanık',(.045,.04,.036),.55,.55)
KEEL=[(4.1,1.90,.24,.52),(4.7,1.87,.215,.55),(5.2,1.91,.235,.55),(5.7,2.02,.30,.50),(6.2,2.14,.31,.43),(6.7,2.26,.29,.345),(7.2,2.36,.25,.25),(7.7,2.43,.18,.15),(8.05,2.47,.08,.06)]
loft(B,hot,KEEL,s=.7,k=56,area='nacelle')
def under(x,t,r=.004):
 q=np.array(KEEL);z,w,h=[float(np.interp(x,dense(KEEL)[:,0],dense(KEEL)[:,i])) for i in (1,2,3)];c=lambda a:m.copysign(abs(a)**.7,a)
 return x,(w+r)*c(cos(t)),z+(h+r)*c(sin(t))
for x in (5.35,5.75,6.15,6.55,6.95,7.3):
 for i in range(20):
  a,d=pi+i*pi/20,pi+(i+1)*pi/20;tube(B,scorch,under(x,a),under(x,d),.0075,k=5)
  tube(B,rim,under(x+.035,(a+d)/2,.002),under(x+.043,(a+d)/2,.002),.006,k=5)
for t in (pi*1.12,pi*1.35,pi*1.5,pi*1.65,pi*1.88):
 xs=np.linspace(5.2,7.4,12)
 for u,v in zip(xs,xs[1:]):tube(B,scorch,under(u,t),under(v,t),.0065,k=5)
for k in (-1,1):
 # Skirt that carries the fuselage side aft over each nozzle.
 v=[];n=14;xs=(4.55,4.9,5.3,5.75,6.3)
 for j,x in enumerate(xs):
  g=j/4
  for i in range(n+1):
   a=pi*(.5+.42*i/n);r=.635-.06*g
   v.append((x,k*(.83*(1-g*.42)+r*(1-g*.45)*cos(a)),1.955+.05*g+r*(1-g*.22)*sin(a)))
 w=n+1;mesh(B,v,[(j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i) for j in range(4) for i in range(n)],hot,True)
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
# Landing gear. The wheels are drawn LIFT above the model's datum and the game
# lowers the whole aircraft by the same amount: it sits closer to the ground.
LIFT=.2
chrome=mat('Krom',(.72,.74,.76),.92,.16)
rubber=mat('Tread',(.016,.018,.021),.01,.78)
mag=mat('Cast hub',(.49,.50,.46),.44,.44)
def tyre(n,x,c,z,R,d):
 # Revolved, hollow-section tyre with three recessed drainage channels.
 def revolve(a,profile,N=56):
  v=[(x+R*r*cos(i*2*pi/N),c+y*d,z+R*r*sin(i*2*pi/N)) for y,r in profile for i in range(N)]
  faces=[(j*N+i,(j+1)*N+i,(j+1)*N+(i+1)%N,j*N+(i+1)%N) for j in range(len(profile)-1) for i in range(N)]
  mesh(n,v,faces,a,True)
 half=[(-.82,.59),(-.94,.64),(-1,.76),(-1.011,.802),(-1,.814),(-.979,.87),(-.89,.938),(-.74,.978),(-.47,.998),(-.43,.998),(-.41,.964),(-.345,.964),(-.327,.998),(-.04,1),(-.026,.965)]
 revolve(rubber,half+[(-a,r) for a,r in reversed(half)]+[half[0]])
 tube(n,ink,(x,c-.88*d,z),(x,c+.88*d,z),.61*R,k=48)
 for side in (-1,1):
  def hub(u,h=0,a=0):return (x+R*h*cos(a),c+d*side*u,z+R*h*sin(a))
  revolve(mag,[(side*u,r) for u,r in [(.75,.606),(.88,.632),(.93,.61),(.927,.568),(.81,.548),(.766,.476),(.82,.32),(.92,.22),(.93,0)]])
  tube(n,mag,hub(.82),hub(.967),R*.26,R*.22,32)
  tube(n,steel,hub(.952),hub(1.09),R*.17,R*.141,24)
  tube(n,rim,hub(1.065),hub(1.125),R*.083,k=8)
  for j in range(12):
   u=j*pi/6
   tube(n,steel,hub(.78,.405,u),hub(.905,.405,u),R*.09,R*.081,16)
   tube(n,ink,hub(.905,.405,u),hub(.913,.405,u),R*.067,k=14)
   tube(n,rim,hub(.903,.21,u),hub(1.018,.21,u),R*.026,k=6)
def part(a,b,f):return tuple(p+(q-p)*f for p,q in zip(a,b))
def moved(p,dx=0,dy=0,dz=0):return (p[0]+dx,p[1]+dy,p[2]+dz)
for i in [-1,0,1]:
 n='Gear'+str(i);x,y,zc=(1.04,2.31*i,.394+LIFT) if i else (-5.38,0,.286+LIFT)
 wheel='Wheel'+str(i)
 HINGES[wheel]=(x,y,zc)
 A=(x,y,zc);T=(x+.187,y*.92,1.65);fat=1 if i else .76
 tube(n,chrome,A,part(A,T,.46),.064*fat,k=24)
 tube(n,white,part(A,T,.38),T,.108*fat,.12*fat,k=24)
 for f in (.38,.44,.72):tube(n,steel,part(A,T,f),part(A,T,f+.035),.132*fat,k=24)
 # torque links ahead of the oleo, brace and actuator behind it
 low=moved(part(A,T,.1),-.07*fat);knee=moved(part(A,T,.27),-.26*fat);high=moved(part(A,T,.43),-.11*fat)
 for dy in (-.045,.045):
  tube(n,steel,moved(low,dy=dy),moved(knee,dy=dy*.4),.024*fat,k=10);tube(n,steel,moved(knee,dy=dy*.4),moved(high,dy=dy),.024*fat,k=10)
 tube(n,steel,moved(knee,dy=-.06),moved(knee,dy=.06),.024*fat,k=10)
 tube(n,steel,part(A,T,.45),(x+.72,y*.935,1.48),.05*fat,k=14)
 tube(n,chrome,part(A,T,.55),part(part(A,T,.45),(x+.72,y*.935,1.48),.55),.026*fat,k=10)
 for dx,dy in ((.09,.04),(.09,-.04),(-.085,0)):
  tube(n,ink,moved(part(A,T,.06),dx*fat,dy),moved(part(A,T,.55),dx*1.25*fat,dy),.011,k=8)
  tube(n,ink,moved(part(A,T,.55),dx*1.25*fat,dy),moved(T,dx*fat,dy*2),.011,k=8)
 if i:
  tube(n,steel,part(A,T,.62),(x+.09,i*1.62,1.55),.052,k=14)
  tube(n,steel,A,(x,y-i*.2,zc),.075,k=20)
  tube(n,steel,(x,y-i*.2,zc),(x,y-i*.135,zc),.235,k=32)
  tyre(wheel,x,y,zc,.394,.128)
  # the strut fairing rides with the leg
  outline=[(x-.19,1.6),(x+.33,1.6),(x+.33,.98),(x+.24,.86),(x-.1,.86),(x-.19,.98)]
  plate(n,ink,[(px,y+i*.19,pz) for px,pz in outline],(0,i*.028,0))
  plate(n,black,[(x+(px-x)*.86,y+i*.182,pz+(1.23-pz)*.1) for px,pz in outline],(0,i*.007,0))
  for side in (-1,1):
   tube(n,steel,(x+side*.11,y+i*.18,1.33),(x+side*.052,y-i*.1,1.38),.018,k=10)
   tube(n,steel,(x+side*.11,y+i*.18,1.025),(x+side*.047,y-i*.1,1.07),.014,k=10)
  for step in range(4):
   y0=y-i*(.14+.016*step)
   tube(n,steel if step%2 else ink,(x,y0,zc),(x,y0-i*.014,zc),.217,k=36)
 else:
  tube(n,steel,(x,-.22,zc),(x,.22,zc),.045,k=16)
  for dy in (-.135,.135):tyre(wheel,x,dy,zc,.286,.082)
  tube(n,steel,(-5.6,0,.98),(-5.44,0,.98),.085,.07,18);tube(n,lamp,(-5.615,0,.98),(-5.60,0,.98),.074,.078,18)
  tube(n,steel,moved(part(A,T,.5),-.06,-.12),moved(part(A,T,.5),-.06,.12),.035,k=10)
# Separate doors, hinged so the game can open and shut them around the legs.
def door(n,x0,x1,hy,hz,drop,inward):
 HINGES[n]=(x0,hy,hz)
 r=drop*.85
 arc=[(sin(k*pi/14),cos(k*pi/14)) for k in range(8)]
 outline=[(x0,hz),(x1,hz)]+[(x1-r+r*c,hz-drop+r-r*s_) for s_,c in arc]+[(x0+r-r*s_,hz-drop+r-r*c) for s_,c in arc]
 plate(n,black,[(px,hy,pz) for px,pz in outline],(0,.024,0))
 mid=(x0+x1)/2
 plate(n,black if x0>0 else white,[(mid+(px-mid)*.9,hy+inward*.026 if inward>0 else hy-.008,hz+(pz-hz)*.9-.012) for px,pz in outline],(0,.006,0))
 for f in (.08,.31,.69,.92):
  xx=x0+(x1-x0)*f
  tube(n,steel,(xx-.042,hy,hz),(xx+.042,hy,hz),.023,k=16)
  tube(n,black if x0>0 else rim,(xx,hy+inward*.029,hz-.025),(xx,hy+inward*.029,hz-drop*.72),.012,k=10)
 for f in (.22,.78):
  tube(n,steel,(x0+(x1-x0)*f,hy+inward*.05,hz-drop*.45),(x0+(x1-x0)*f,hy+inward*.2,hz+.03),.016,k=8)
for i in [-1,1]:door('Door'+str(i),.55,1.7,i*1.5,1.43,.4,-i)
door('Door2',-5.68,-4.78,.21,1.39,.25,-1)
door('Door3',-5.68,-4.78,-.234,1.39,.25,1)
for n,obs in parts.items():
 b.ops.object.select_all(action='DESELECT')
 for ob in obs:ob.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();o=b.context.object;o.name=n
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 if n!='Body':
  i=int(n[-2:] if '-' in n else n[-1])
  b.context.scene.cursor.location=HINGES[n] if n in HINGES else (1.3,2*i,1.48) if 'Brake' in n else (7.15,0,2.62) if 'Tail' in n else (1.23,2.16*i,1.57) if i else (-5.19,0,1.49)
  b.ops.object.origin_set(type='ORIGIN_CURSOR')
  if n in AXES:o['hinge']=AXES[n]
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('F4E.blend')),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'konya/phantom.glb'),export_format='GLB',export_extras=True,export_image_format='JPEG',export_jpeg_quality=98)
