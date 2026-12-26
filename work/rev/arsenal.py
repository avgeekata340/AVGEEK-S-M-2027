"""Blender 4.3. Hangar menüsü için mühimmat, pilon ve taşıma arabaları.

Eksenler uçak modelleriyle aynıdır: X kıça, Z yukarı, metre. Çıktı
konya/arsenal.glb: Load_jet, Load_phantom ve Carts kökleri.
"""
import bpy as b,math as m,sys
from mathutils import Vector,Matrix
from pathlib import Path
from math import pi,sin,cos
root=Path(__file__).resolve().parents[2]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,metal=.1,rough=.5):
 a=b.data.materials.new(n);a.use_nodes=True;p=a.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return a
haze=mat('Füze grisi',(.47,.49,.50),.08,.46);radome=mat('Radom beyazı',(.62,.61,.57),0,.42)
olive=mat('Zeytin',(.078,.088,.047),.02,.62);sand=mat('Güdüm grisi',(.24,.255,.25),.2,.5)
yellow=mat('Sarı kuşak',(.72,.45,.03),0,.5);brown=mat('Kahve kuşak',(.17,.075,.03),0,.5)
steel=mat('Çelik',(.36,.37,.38),.85,.34);dark=mat('Koyu',(.022,.024,.027),.25,.5);glass=mat('Arayıcı camı',(.02,.026,.034),.65,.06)
pylon=mat('Pilon',(.075,.082,.09),.12,.48);tank=mat('Tank',(.24,.255,.27),.12,.42);cart=mat('Araba',(.045,.047,.05),.3,.5);rubber=mat('Lastik',(.012,.012,.013),0,.85)
class Kit:
 """Collects faces per material, then becomes one mesh."""
 def __init__(s,name):s.n=name;s.v=[];s.f=[];s.m=[];s.sm=[];s.mats=[]
 def add(s,v,f,a,smooth=True):
  o=len(s.v);s.v+=[tuple(p) for p in v];s.f+=[tuple(i+o for i in q) for q in f]
  if a not in s.mats:s.mats.append(a)
  s.m+=[s.mats.index(a)]*len(f);s.sm+=[smooth and len(q)==4 for q in f]
 def lathe(s,a,prof,k=36,at=(0,0,0)):
  v=[(x+at[0],at[1]+r*cos(2*pi*i/k),at[2]+r*sin(2*pi*i/k)) for x,r in prof for i in range(k)]
  f=[(l*k+i,l*k+(i+1)%k,l*k+k+(i+1)%k,l*k+k+i) for l in range(len(prof)-1) for i in range(k)]
  f+=[tuple(reversed(range(k))),tuple(range(len(v)-k,len(v)))];s.add(v,f,a)
 def fin(s,a,outline,r,ang,t=.012,at=(0,0,0)):
  """outline: (x, height above skin). Bevelled edges, tapering to the tip."""
  n=len(outline);cx=sum(p[0] for p in outline)/n;cz=sum(p[1] for p in outline)/n;top=max(p[1] for p in outline)
  rows=[]
  for q,w in ((1,0),(.9,1),(.9,-1)):
   rows.append([(cx+(x-cx)*q,w*t*.5*(1-.55*z/top),r-.02+(z if z<=0 else cz+(z-cz)*(q if z>cz else 1))) for x,z in outline])
  c,d=cos(ang),sin(ang);v=[(x+at[0],at[1]+y*c-z*d,at[2]+y*d+z*c) for row in rows for x,y,z in row]
  f=[]
  for i in range(n):
   j=(i+1)%n;f+=[(i,j,n+j,n+i),(j,i,2*n+i,2*n+j)]
  f+=[tuple(range(n,2*n)),tuple(reversed(range(2*n,3*n)))]
  s.add(v,f,a,False)
 def box(s,a,p,q):
  v=[(x,y,z) for x in (p[0],q[0]) for y in (p[1],q[1]) for z in (p[2],q[2])]
  s.add(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],a,False)
 def rod(s,a,p,q,r,k=14):
  d=(Vector(q)-Vector(p)).normalized();u=d.orthogonal().normalized();w=d.cross(u)
  v=[Vector(c)+r*(cos(2*pi*i/k)*u+sin(2*pi*i/k)*w) for c in (p,q) for i in range(k)]
  s.add(v,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(reversed(range(k))),tuple(range(k,2*k))],a)
 def done(s):
  me=b.data.meshes.new(s.n);me.from_pydata(s.v,[],s.f)
  for a in s.mats:me.materials.append(a)
  for p,i,q in zip(me.polygons,s.m,s.sm):p.material_index=i;p.use_smooth=q
  import bmesh
  g=bmesh.new();g.from_mesh(me);bmesh.ops.recalc_face_normals(g,faces=g.faces);g.to_mesh(me);g.free();me.update();return me
def ogive(x0,L,r,n=12,tip=.0):
 return [(x0+L*(1-cos(pi/2*i/n)) if tip else x0+L*i/n,max(.001,(tip+(r-tip)*sin(pi/2*(i/n))**.86))) for i in range(n+1)]
X=[pi/4+i*pi/2 for i in range(4)]
def aim120():
 k=Kit('AIM-120');r=.089;x=-1.83
 k.lathe(radome,ogive(x,.52,r));k.lathe(haze,[(x+.52,r),(x+3.6,r),(x+3.66,r*.86)])
 k.lathe(dark,[(x+3.655,.062),(x+3.67,.058)]);
 for a,p in ((yellow,.98),(brown,2.12)):k.lathe(a,[(x+p,r+.0015),(x+p+.05,r+.0015)])
 for p in (.52,1.32,1.95,3.18):k.lathe(steel,[(x+p,r+.0008),(x+p+.008,r+.0008)])
 for t in X:
  k.fin(haze,[(x+1.66,0),(x+1.98,.18),(x+2.02,.18),(x+2.02,0)],r,t);k.fin(haze,[(x+3.22,0),(x+3.40,.23),(x+3.56,.23),(x+3.55,0)],r,t)
 return k.done()
def aim9():
 k=Kit('AIM-9');r=.0635;x=-1.5
 k.lathe(glass,[(x+.07*(1-cos(pi/2*i/8)),max(.001,.052*sin(pi/2*i/8))) for i in range(9)])
 k.lathe(steel,[(x+.07,.052),(x+.2,r)]);k.lathe(haze,[(x+.2,r),(x+2.98,r)]);k.lathe(dark,[(x+2.98,r*.9),(x+3.02,r*.8)])
 for a,p in ((yellow,1.02),(brown,1.35)):k.lathe(a,[(x+p,r+.0015),(x+p+.05,r+.0015)])
 for p in (.62,.95,1.3):k.lathe(steel,[(x+p,r+.0008),(x+p+.008,r+.0008)])
 for t in X:
  k.fin(sand,[(x+.31,0),(x+.5,.215),(x+.53,.215),(x+.56,.09),(x+.56,0)],r,t,.01)
  k.fin(haze,[(x+2.36,0),(x+2.66,.25),(x+2.98,.25),(x+2.98,0)],r,t,.012)
  k.fin(steel,[(x+2.88,.22),(x+2.88,.275),(x+3.0,.275),(x+3.0,.22)],r,t,.03)
 return k.done()
def aim7():
 k=Kit('AIM-7');r=.1015;x=-1.83
 k.lathe(radome,ogive(x,.62,r));k.lathe(haze,[(x+.62,r),(x+3.62,r)]);k.lathe(dark,[(x+3.62,r*.9),(x+3.66,r*.8)])
 for a,p in ((yellow,1.2),(brown,2.3)):k.lathe(a,[(x+p,r+.0015),(x+p+.05,r+.0015)])
 for p in (.62,1.45,2.05):k.lathe(steel,[(x+p,r+.0008),(x+p+.009,r+.0008)])
 for t in X:
  k.fin(haze,[(x+1.5,0),(x+1.86,.4),(x+1.94,.4),(x+1.98,0)],r,t,.016);k.fin(haze,[(x+3.18,0),(x+3.44,.3),(x+3.56,.3),(x+3.56,0)],r,t,.014)
 return k.done()
def agm65():
 k=Kit('AGM-65');r=.152;x=-1.24
 k.lathe(glass,[(x+.13*(1-cos(pi/2*i/10)),max(.001,.128*sin(pi/2*i/10))) for i in range(11)])
 k.lathe(steel,[(x+.13,.13),(x+.17,.134)]);k.lathe(olive,[(x+.17,.134),(x+.24,r),(x+2.36,r)]);k.lathe(dark,[(x+2.36,r*.92),(x+2.48,r*.9)])
 k.lathe(yellow,[(x+.72,r+.0015),(x+.78,r+.0015)]);k.lathe(brown,[(x+1.62,r+.0015),(x+1.68,r+.0015)])
 for p in (.62,1.2,1.95):k.lathe(dark,[(x+p,r+.001),(x+p+.009,r+.001)])
 for t in X:
  k.fin(olive,[(x+.95,0),(x+2.02,.21),(x+2.1,.21),(x+2.1,0)],r,t,.018);k.fin(olive,[(x+2.16,0),(x+2.22,.2),(x+2.42,.2),(x+2.42,0)],r,t,.016)
 return k.done()
def bombBody(k,x,L,r):
 k.lathe(olive,[(x+L*t,r*max(.16,(1-(1-t/.36)**2.1)**.62 if t<.36 else 1 if t<.62 else 1-.62*((t-.62)/.38)**1.55)) for t in [i/28 for i in range(29)]])
 for d in (-.18,.18):k.box(steel,(x+L*.47+d-.02,-.012,r-.01),(x+L*.47+d+.02,.012,r+.035))
def mk82():
 k=Kit('Mk-82');x=-1.05;r=.137
 bombBody(k,x+.06,1.62,r);k.lathe(steel,[(x,.02),(x+.02,.034),(x+.1,.045)]);k.lathe(yellow,[(x+.27,r*.915),(x+.33,r*.965)])
 k.lathe(olive,[(x+1.62,.066),(x+2.16,.044)])
 for t in X:k.fin(olive,[(x+1.62,0),(x+1.84,.135),(x+2.18,.135),(x+2.18,0)],.05,t,.014)
 return k.done()
def gbu12():
 k=Kit('GBU-12');x=-1.63;r=.137
 k.lathe(glass,[(x+.03*(1-cos(pi/2*i/6)),max(.001,.034*sin(pi/2*i/6))) for i in range(7)])
 k.lathe(sand,[(x+.03,.036),(x+.05,.044),(x+.16,.044),(x+.17,.02),(x+.21,.02)])
 k.lathe(sand,[(x+.14,.062),(x+.145,.068),(x+.22,.068),(x+.225,.062)]);k.lathe(sand,[(x+.21,.045),(x+.25,.072),(x+.62,.076),(x+.72,.1)])
 for t in X:
  k.fin(sand,[(x+.34,0),(x+.44,.155),(x+.56,.155),(x+.58,0)],.074,t,.012)
 bombBody(k,x+.68,1.62,r);k.lathe(yellow,[(x+.98,r*.965),(x+1.04,r*.985)])
 k.lathe(olive,[(x+2.22,.09),(x+2.4,.105),(x+3.2,.105),(x+3.22,.09)])
 for t in X:k.fin(olive,[(x+2.42,0),(x+2.92,.3),(x+3.2,.3),(x+3.2,0)],.1,t,.016)
 return k.done()
def fuel(name,L,r,fins):
 k=Kit(name);x=-L/2;P=[]
 for i in range(41):
  t=i/40;q=sin(pi/2*min(1,t/.3))**.78 if t<.3 else 1 if t<.62 else cos(pi/2*((t-.62)/.38))**.82
  P.append((x+L*t,max(.004,r*q)))
 k.lathe(tank,P,48)
 for p in (.3,.46,.62):k.lathe(dark,[(x+L*p,r+.0016),(x+L*p+.012,r+.0016)],48)
 for s in fins:k.fin(tank,[(x+L*.8,-.12),(x+L*.9,.34),(x+L*.985,.34),(x+L*.985,-.2)],r*.55,s,.02)
 return k.done()
meshes=dict(aim120=aim120(),aim9=aim9(),aim7=aim7(),agm65=agm65(),mk82=mk82(),gbu12=gbu12(),
 tank370=fuel('Tank 370',5.1,.33,[pi/2,-pi/2]),tank600=fuel('Tank 600',5.9,.4,[pi*.72,-pi*.72]))
def node(name,parent=None):
 o=b.data.objects.new(name,None);b.context.collection.objects.link(o);o.parent=parent;return o
def hang(kind,parent,p,roll=0):
 o=b.data.objects.new(kind,meshes[kind]);b.context.collection.objects.link(o);o.parent=parent;o.location=p;o.rotation_euler=(roll,0,0);return o
def fix(kit,parent):
 o=b.data.objects.new(kit.n,kit.done());b.context.collection.objects.link(o);o.parent=parent;return o
def strut(k,x0,x1,y,top0,top1,low,w=.05,lean=.16):
 """Pylon with a rounded nose and a tapered tail, from wing skin to rack."""
 n=18;rows=[]
 for z0,z1,a0,a1 in ((top0,top1,x0,x1),(low,low,x0+lean,x1-lean*.5)):
  row=[]
  for i in range(n):
   t=2*pi*i/n;u=(1-cos(t))/2;row.append((a0+(a1-a0)*u,y+w*(sin(t)*(1.25-.65*u)),z0+(z1-z0)*u))
  rows.append(row)
 v=rows[0]+rows[1];k.add(v,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))],pylon)
def rail(k,x0,x1,y,z,h=.05,w=.045):k.box(pylon,(x0,y-w,z-h),(x1,y+w,z+h));k.box(dark,(x0+.02,y-w*.55,z-h-.018),(x1-.02,y+w*.55,z-h))

# F-16C. Wing stations at 1.80, 3.05 and 3.99 m.
jet=node('Load_jet');k=Kit('Pylons F-16')
for s in (-1,1):
 strut(k,-.35,2.55,s*1.8,1.9,1.9,1.5,.062);hang('tank370',jet,(1.0,s*1.8,1.185))
 strut(k,.45,2.6,s*3.05,1.93,1.93,1.56,.05);k.box(dark,(.95,s*3.05-.045,1.5),(2.15,s*3.05+.045,1.565));hang('gbu12',jet,(1.55,s*3.05,1.345))
 strut(k,1.05,2.75,s*3.99,1.95,1.95,1.78,.04,.08);rail(k,.65,2.95,s*3.99,1.735);hang('aim120',jet,(1.62,s*3.99,1.578))
fix(k,jet)
# F-4E. Sparrows sit against the belly, Sidewinders on the inboard pylons.
ph=node('Load_phantom');k=Kit('Pylons F-4')
hang('tank600',ph,(.75,0,.735));strut(k,-.5,1.9,0,1.27,1.27,1.08,.07,.1)
for s in (-1,1):
 hang('aim7',ph,(-1.55,s*.56,1.17));hang('aim7',ph,(2.55,s*.56,1.13))
 y=s*1.74;strut(k,-1.55,1.35,y,1.52,1.5,1.14,.062,.2)
 rail(k,-1.35,1.0,y,1.105,.04);hang('agm65',ph,(-.32,y,.905))
 for q in (-1,1):
  yy=y+q*.235;k.box(pylon,(-1.0,min(y,yy),1.27),(-.55,max(y,yy),1.31));k.box(pylon,(-.1,min(y,yy),1.27),(.3,max(y,yy),1.31))
  rail(k,-1.75,.75,yy,1.29,.036,.034);hang('aim9',ph,(-.72,yy,1.168))
 y=s*3.42;strut(k,.35,2.7,y,1.6,1.6,1.27,.055,.16)
 k.rod(pylon,(.35,y,1.185),(2.55,y,1.185),.085,20);k.lathe(pylon,[(.13,.01),(.2,.05),(.35,.085)],20,(0,y,1.185))
 for a in (0,2*pi/3,-2*pi/3):
  dy,dz=sin(a)*.27,-cos(a)*.27;hang('mk82',ph,(1.42,y+dy,1.185+dz),a)
  for x in (1.05,1.75):k.rod(steel,(x,y+dy*.25,1.185+dz*.25),(x,y+dy*.55,1.185+dz*.55),.022,10)
fix(k,ph)
# Loading trolleys beside the aircraft.
carts=node('Carts')
def trolley(x,y,ang,kind,count,gap,z=.62):
 n=node('Cart',carts);n.location=(x,y,0);n.rotation_euler=(0,0,ang);k=Kit('Trolley');w=gap*(count-1)/2+.24
 for q in (-1,1):
  k.rod(cart,(-1.35,q*w,.34),(1.35,q*w,.34),.045,12);k.rod(cart,(q*.72,-w-.08,.44),(q*.72,w+.08,.44),.04,12)
  k.rod(steel,(q*1.05,-w-.16,.19),(q*1.05,w+.16,.19),.026,12)
  for u in (-1,1):
   k.rod(rubber,(q*1.05,u*(w+.12),.19),(q*1.05,u*(w+.26),.19),.19,28);k.rod(steel,(q*1.05,u*(w+.255),.19),(q*1.05,u*(w+.267),.19),.1,20)
   k.rod(cart,(q*1.05,u*w,.19),(q*1.05,u*w,.36),.03,10)
 k.rod(cart,(-1.35,0,.34),(-2.3,0,.2),.03,12);k.rod(steel,(-2.3,-.16,.2),(-2.3,.16,.2),.02,10)
 for i in range(count):
  yy=(i-(count-1)/2)*gap
  for q in (-1,1):k.box(rubber,(q*.72-.05,yy-.1,.46),(q*.72+.05,yy+.1,z-.09))
  hang(kind,n,(0 if kind!='gbu12' else -.1,yy,z))
 fix(k,n)
trolley(7.6,7.4,.18,'mk82',3,.44,.66);trolley(3.2,8.7,-.1,'aim120',2,.56,.64)
trolley(-3.4,-8.6,.12,'gbu12',2,.72,.68);trolley(8.2,-7.2,-.3,'agm65',2,.62,.68);trolley(-7.6,8.0,.3,'aim9',3,.56,.6)
b.ops.export_scene.gltf(filepath=str(root/'konya/arsenal.glb'),export_format='GLB')
