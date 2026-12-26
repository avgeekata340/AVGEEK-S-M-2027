"""Blender 4.3. Hangar menüsü için uçağın çevresine dizilen mühimmat ve arabalar.

Eksenler uçak modelleriyle aynıdır: X kıça, Z yukarı, metre. Çıktı
konya/arsenal.glb: Load_jet ve Load_phantom. Her uçağın çevresinde kendi yükleri
durur. Phantom'un altında yalnızca siyah 50. YIL depoları asılıdır.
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
pylon=mat('Pilon',(.0135,.0132,.0155),.12,.46);gloss=mat('Siyah depo',(.012,.012,.0135),.1,.36);tank=mat('Tank',(.24,.255,.27),.12,.42);cart=mat('Araba',(.095,.105,.085),.25,.5);rubber=mat('Lastik',(.012,.012,.013),0,.85)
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
def agm88():
 k=Kit('AGM-88');r=.127;x=-2.08
 k.lathe(radome,ogive(x,.62,r));k.lathe(haze,[(x+.62,r),(x+4.08,r),(x+4.16,r*.9)]);k.lathe(dark,[(x+4.155,r*.82),(x+4.17,r*.74)])
 for a,p in ((yellow,1.28),(brown,2.62)):k.lathe(a,[(x+p,r+.0015),(x+p+.055,r+.0015)])
 for p in (.62,1.05,1.62,2.35,3.3):k.lathe(steel,[(x+p,r+.0008),(x+p+.009,r+.0008)])
 for t in X:
  k.fin(haze,[(x+1.62,0),(x+1.98,.27),(x+2.1,.43),(x+2.2,.43),(x+2.24,.2),(x+2.42,0)],r,t,.02);k.fin(haze,[(x+3.56,0),(x+3.78,.22),(x+4.08,.22),(x+4.08,0)],r,t,.016)
 return k.done()
def gbu38():
 k=Kit('GBU-38');x=-1.18;r=.137
 bombBody(k,x+.05,1.62,r);k.lathe(steel,[(x,.02),(x+.02,.034),(x+.1,.045)]);k.lathe(yellow,[(x+.27,r*.915),(x+.33,r*.965)])
 k.lathe(haze,[(x+1.44,.118),(x+1.5,.124),(x+2.1,.105),(x+2.3,.09),(x+2.32,.07)]);k.lathe(steel,[(x+1.62,.1225),(x+1.628,.1225)])
 for t in X:
  k.fin(haze,[(x+1.86,0),(x+2.04,.16),(x+2.27,.16),(x+2.27,0)],.1,t,.016);k.fin(haze,[(x+.62,0),(x+.72,.055),(x+1.3,.055),(x+1.4,0)],r,t,.02)
 k.lathe(haze,[(x+.66,r+.002),(x+.7,r+.006),(x+1.3,r+.006),(x+1.34,r+.002)])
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
def fuel(name,L,r,fins,tank=tank):
 k=Kit(name);x=-L/2;P=[]
 for i in range(41):
  t=i/40;q=sin(pi/2*min(1,t/.3))**.78 if t<.3 else 1 if t<.62 else cos(pi/2*((t-.62)/.38))**.82
  P.append((x+L*t,max(.004,r*q)))
 k.lathe(tank,P,48)
 for p in (.3,.46,.62):k.lathe(dark,[(x+L*p,r+.0016),(x+L*p+.012,r+.0016)],48)
 for s in fins:k.fin(tank,[(x+L*.8,-.12),(x+L*.9,.34),(x+L*.985,.34),(x+L*.985,-.2)],r*.55,s,.02)
 return k.done()
meshes=dict(aim120=aim120(),aim9=aim9(),aim7=aim7(),agm65=agm65(),mk82=mk82(),gbu12=gbu12(),agm88=agm88(),gbu38=gbu38(),
 tank370=fuel('Tank 370',5.1,.33,[pi/2,-pi/2]),black370=fuel('Siyah 370',5.1,.33,[pi/2,-pi/2],gloss),black600=fuel('Siyah 600',5.9,.4,[pi*.72,-pi*.72],gloss))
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

# The F-4E carries only its three black tanks, as in the photographs.
ph=node('Load_phantom');k=Kit('Pylons F-4')
hang('black600',ph,(.75,0,.735));strut(k,-.5,1.9,0,1.27,1.27,1.08,.07,.1)
im=b.data.images.load(str(Path(__file__).resolve().with_name('texture')/'f4_50yil.png'));im.name='50yil';im.pack()
logo=mat('50 YIL',(1,1,1),.1,.36);nt=logo.node_tree;tx=nt.nodes.new('ShaderNodeTexImage');tx.image=im;p=nt.nodes['Principled BSDF']
nt.links.new(tx.outputs[0],p.inputs['Base Color']);nt.links.new(tx.outputs[1],p.inputs['Alpha']);logo.surface_render_method='BLENDED'
def decal(o,L,r,side):
 """Logo wrapped on the outboard flank, 3 mm above the skin."""
 def rad(x):
  t=(x+L/2)/L;return r*(sin(pi/2*min(1,t/.3))**.78 if t<.3 else 1 if t<.62 else cos(pi/2*((t-.62)/.38))**.82)+.003
 n,q=24,14;v=[];uv=[];x0,x1=.0,1.36
 for i in range(n+1):
  for j in range(q+1):
   x=x0+(x1-x0)*i/n;a=-1.02+2.08*j/q+.12;v.append((x,side*rad(x)*cos(a),rad(x)*sin(a)));uv.append((1-i/n if side>0 else i/n,j/q))
 f=[(i*(q+1)+j,(i+1)*(q+1)+j,(i+1)*(q+1)+j+1,i*(q+1)+j+1) for i in range(n) for j in range(q)]
 if side>0:f=[t[::-1] for t in f]
 me=b.data.meshes.new('Logo');me.from_pydata(v,[],f);me.materials.append(logo);l=me.uv_layers.new()
 for z,c in zip(me.loops,l.data):c.uv=uv[z.vertex_index]
 for p in me.polygons:p.use_smooth=True
 d=b.data.objects.new('Logo',me);b.context.collection.objects.link(d);d.parent=o
for s in (-1,1):
 y=s*3.42;strut(k,-.1,2.7,y,1.62,1.62,1.36,.058,.3);decal(hang('black370',ph,(1.2,y,1.06)),5.1,.33,s)
 y=s*1.74;strut(k,-1.55,1.35,y,1.52,1.5,1.14,.062,.2)
 for q in (-1,1):
  yy=y+q*.235;k.box(pylon,(-1.0,min(y,yy),1.27),(-.55,max(y,yy),1.31));k.box(pylon,(-.1,min(y,yy),1.27),(.3,max(y,yy),1.31));rail(k,-1.75,.75,yy,1.29,.036,.034)
fix(k,ph)
# Weapons stand all around the aircraft, noses outwards, on their own dollies.
jet=node('Load_jet')
def dolly(name,L,gap,count,z,r):
 """Low four-wheel dolly with V cradles and a tow bar."""
 k=Kit(name);w=.27+gap*(count-1)/2;l=L*.5
 for q in (-1,1):
  k.rod(cart,(-l,q*w*.8,.30),(l,q*w*.8,.30),.036,12)
  k.rod(steel,(q*l*.78,-w-.1,.15),(q*l*.78,w+.1,.15),.02,10);k.rod(cart,(q*l*.62,-w*.86,.33),(q*l*.62,w*.86,.33),.034,12)
  for u in (-1,1):
   k.lathe(rubber,[(0,.1),(.012,.142),(.03,.15),(.07,.15),(.088,.142),(.1,.1)],24);turn(k,24*6+0,q*l*.78,u*(w+.12))
   k.rod(steel,(q*l*.78,u*(w+.118),.15),(q*l*.78,u*(w+.175),.15),.07,18);k.rod(cart,(q*l*.78,u*w*.8,.15),(q*l*.78,u*w*.8,.30),.026,10)
  for i in range(count):
   y=(i-(count-1)/2)*gap
   k.rod(cart,(q*l*.62,y,.32),(q*l*.62,y,z-r-.05),.028,10)
   for u in (-1,1):k.rod(cart,(q*l*.62,y,z-r-.05),(q*l*.62,y+u*r*1.0,z-r*.42),.024,10);k.box(rubber,(q*l*.62-.05,y+u*r*.72-.03,z-r*.98),(q*l*.62+.05,y+u*r*.72+.03,z-r*.74))
 k.rod(cart,(-l,0,.30),(-l-.55,0,.42),.022,10);k.rod(steel,(-l-.55,-.13,.42),(-l-.55,.13,.42),.017,10)
 return k.done()
def turn(k,n,x,y):
 """Lay the last lathe on its axle."""
 for i in range(len(k.v)-n,len(k.v)):
  a,c,d=k.v[i];k.v[i]=(x+c,y+a-.05,.15+d)
SIZE={'aim120':(1.9,.42,.64,.089),'aim9':(1.7,.36,.62,.0635),'aim7':(1.9,.6,.66,.1015),'agm65':(1.5,.55,.66,.152),'agm88':(2.1,.6,.68,.127),'gbu38':(1.25,.42,.6,.137),'mk82':(1.25,.42,.6,.137),'gbu12':(1.7,.62,.64,.137),'tank370':(2.5,.8,.74,.33)}
frames={}
def display(carts,kind,angle,count=1,a=13.4,c=10.4,turnby=0):
 """Angle from the nose, positive to starboard."""
 t=m.radians(angle);x,y=-a*cos(t)-.3,c*sin(t);L,gap,z,r=SIZE[kind]
 nx,ny=x+.3,y*1.0;dirn=m.atan2(ny/c**1.5,nx/a**1.5)+turnby
 n=node('Cart',carts);n.location=(x,y,0);n.rotation_euler=(0,0,dirn+pi)
 key=(kind,count)
 if key not in frames:frames[key]=dolly('Dolly '+kind+str(count),L,gap,count,z,r)
 o=b.data.objects.new('Dolly',frames[key]);b.context.collection.objects.link(o);o.parent=n
 for i in range(count):hang(kind,n,(-.12 if kind=='gbu12' else 0,(i-(count-1)/2)*gap,z))
AT=(7,19,31,42,53,64,75,86,97,108,119,131,145)
SETS={jet:['aim120']*3+['aim9']*2+['agm88']*2+['agm65']*2+['gbu12','gbu38','mk82','tank370'],
 ph:['aim7']*3+['aim9']*2+['agm65']*3+['gbu12']*2+['mk82']*2+['tank370']}
for home,kinds in SETS.items():
 for s in (-1,1):
  for kind,angle in zip(kinds,AT):display(home,kind,s*angle,2 if kind in ('mk82','gbu38') else 1)
b.context.view_layer.update()
b.ops.export_scene.gltf(filepath=str(root/'konya/arsenal.glb'),export_format='GLB',export_image_format='AUTO')
