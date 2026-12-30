"""KC-135R tanker for in-flight refuelling. Blender 4.3 (bpy).
  python3 tanker.py            paints texture/kc135.jpg (PIL, numpy)
  <python with bpy> tanker.py  builds konya/tanker.glb
Measured on the official USAF side and front drawings (41.17 m to the tail, span 39.88 m).
d = metres aft of the nose, x = metres to the right, h = metres above the nose tip.
In the game: x right, y up, nose towards -z, origin at d=20."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'kc135.jpg'
def lerp(rows,d,k):
 if d<=rows[0][0]:return rows[0][k]
 for a,b in zip(rows,rows[1:]):
  if d<=b[0]:
   t=(d-a[0])/(b[0]-a[0]);return a[k]+(b[k]-a[k])*t
 return rows[-1][k]
#   d     top   bottom half width  widest at
BODY=[(0,.02,-.02,.02,0),(.05,.17,-.17,.165,0),(.15,.29,-.3,.285,.0),(.43,.5,-.52,.5,.01),(.84,.73,-.73,.73,.04),(1.24,.92,-.89,.91,.09),(1.64,1.12,-1.02,1.06,.15),(2.04,1.42,-1.13,1.2,.22),(2.44,1.69,-1.24,1.32,.28),
 (2.84,1.86,-1.35,1.42,.34),(3.24,1.98,-1.43,1.5,.39),(3.64,2.09,-1.5,1.57,.43),(4.04,2.18,-1.56,1.63,.47),(4.44,2.25,-1.6,1.68,.51),(5.25,2.36,-1.65,1.76,.56),(6.58,2.44,-1.69,1.82,.61),(8,2.46,-1.7,1.83,.63),(22,2.46,-1.68,1.83,.63),
 (23.4,2.46,-1.62,1.83,.64),(25.3,2.46,-1.45,1.815,.7),(26.63,2.46,-1.24,1.78,.77),(27.97,2.46,-.97,1.72,.86),(29.31,2.46,-.68,1.63,.97),(30.64,2.46,-.4,1.52,1.08),(31.98,2.46,-.14,1.38,1.2),(33.32,2.46,.12,1.23,1.32),
 (34.65,2.45,.37,1.06,1.44),(36,2.44,.63,.87,1.56),(37.33,2.42,.88,.66,1.68),(38.4,2.38,1.1,.47,1.77),(39,2.3,1.27,.34,1.81),(39.3,2.18,1.43,.23,1.82),(39.42,1.98,1.65,.09,1.82)]
_c={}
def body(d,k):
 """Monotone cubic through the measured stations, so no flat facets along the skin."""
 if k not in _c:
  X=[r[0] for r in BODY];Y=[r[k] for r in BODY];n=len(X);s=[(Y[i+1]-Y[i])/(X[i+1]-X[i]) for i in range(n-1)]
  t=[s[0]]+[0 if s[i-1]*s[i]<=0 else 2*s[i-1]*s[i]/(s[i-1]+s[i]) for i in range(1,n-1)]+[s[-1]];_c[k]=(X,Y,t)
 X,Y,t=_c[k]
 if d<=X[0]:return Y[0]
 if d>=X[-1]:return Y[-1]
 i=max(j for j in range(len(X)-1) if X[j]<=d);w=X[i+1]-X[i];u=(d-X[i])/w
 return (2*u**3-3*u*u+1)*Y[i]+(u**3-2*u*u+u)*w*t[i]+(3*u*u-2*u**3)*Y[i+1]+(u**3-u*u)*w*t[i+1]
def skin(d,a,o=0):
 """Point on the fuselage; a = 0 on the spine, +pi/2 on the right."""
 T,B,W,z=(body(d,k) for k in(1,2,3,4));c,s=m.cos(a),m.sin(a);e=(T-z) if c>0 else (z-B)
 n=m.hypot(s/max(W,.01),c/max(e,.01));return ((W*s)+o*(s/max(W,.01))/n,z+e*c+o*(c/max(e,.01))/n)
def angle(d,h):
 T,B,z=(body(d,k) for k in(1,2,4));q=(h-z)/((T-z) if h>z else (z-B));return m.acos(max(-1,min(1,q)))
# Wing in plan: 35 degrees at the quarter chord, kinked trailing edge, 226 m2.
HALF=19.94
def wing(y):
 le=11.9+.806*(y-1.83);te=21.05+.13*y if y<6.9 else 21.95+(y-6.9)*.545
 return le,te
def lift(y):t=max(0,(y-1.83)/(HALF-1.83));return -.72+1.8*t+.75*t*t # dihedral and the bend it has in flight
TAIL=6.05
def stab(y):return 34.4+.80*y,38.6+.42*y
ATLAS=4096
WX=92;WY0=1536;FX=100;FY0=3240
GREY=(126,132,136)
if __name__=='__main__' and 'bpy' not in sys.modules:
 try:import bpy
 except ImportError:bpy=None
if bpy is None:
 import numpy as np
 from PIL import Image,ImageDraw,ImageFont,ImageFilter
 r=np.random.default_rng(135);im=Image.new('RGB',(ATLAS,ATLAS),GREY);g=ImageDraw.Draw(im)
 FH=1536;ux=ATLAS/40;vy=FH/(2*m.pi)
 P=lambda d,a:(d*ux,(a+m.pi)*vy)
 line=(96,101,105);faint=(112,117,121);dark=(38,40,43)
 def font(s):
  for f in('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
   if Path(f).exists():return ImageFont.truetype(f,s)
  return ImageFont.load_default(s)
 def curve(pts,c=line,w=2):g.line([P(*p) for p in pts],fill=c,width=w,joint='curve')
 # Large plates, each a hair lighter or darker than the next.
 lap=[0,.5,1.02,1.5,1.95,2.45,m.pi];rings=[1.75,3.1,4.9,6.7,8.4,10.9,13.4,15.9,18.4,20.9,23.4,25.9,28.4,30.9,33.2,35.4,37.4]
 for i,d in enumerate(rings[:-1]):
  for s in(-1,1):
   for a,b in zip(lap,lap[1:]):
    k=int(r.integers(-4,5));p,q=P(d,s*a),P(rings[i+1],s*b);g.rectangle([p[0],min(p[1],q[1]),q[0],max(p[1],q[1])],fill=tuple(v+k for v in GREY))
 for d in rings:curve([(d,-m.pi),(d,m.pi)])
 for s in(-1,1):
  for a in lap[1:-1]:curve([(1.75,s*a),(37.4,s*a)],faint)
 # Rows of rivets along the joints.
 for d in rings:
  for k in range(0,FH,7):
   for o in(-6,6):g.point((d*ux+o,k),fill=(108,113,117))
 def hatch(s,d0,d1,h0,h1,w=3):
  a=[angle((d0+d1)/2,h1)*s,angle((d0+d1)/2,h0)*s];p,q=P(d0,min(a)),P(d1,max(a));g.rounded_rectangle([*p,*q],12,outline=(78,83,87),width=w)
 hatch(-1,7.45,10.35,.13,2.06);hatch(-1,3.3,4.5,-1.2,-.5);hatch(-1,15.2,15.75,.55,1.6);hatch(1,15.2,15.75,.55,1.6);hatch(1,24.6,25.3,.2,1.5);hatch(-1,24.6,25.3,.2,1.5)
 for s in(-1,1): # wheel wells and packs below
  for d0,d1,a0,a1 in((2.5,5.1,2.79,3.12),(17.2,20.0,2.27,3.05),(12.6,14.2,2.6,3.0)):
   p,q=P(d0,s*a0),P(d1,s*a1);g.rectangle([p[0],min(p[1],q[1]),q[0],max(p[1],q[1])],outline=(80,85,89),width=3)
 # Radome and the dark shade before the windscreen.
 edge=[(1.62-.12*m.cos(a),a) for a in[i*m.pi/40-m.pi for i in range(81)]]
 g.polygon([P(0,-m.pi)]+[P(*p) for p in edge]+[P(0,m.pi)],fill=(33,34,36))
 g.polygon([P(1.4,-.95),P(1.98,-1.02),P(2.3,-.6),P(2.28,0),P(2.3,.6),P(1.98,1.02),P(1.4,.95)],fill=(33,34,36))
 # Dark seal around each side pane.
 PANES=[[(1.66,.05),(1.9,.86),(2.27,.57),(2.2,.05)],[(1.97,.93),(2.46,1.06),(2.64,.64),(2.36,.585)],[(2.53,1.075),(3.1,1.1),(3.2,.74),(2.72,.655)]]
 for s in(-1,1):
  for pane in PANES:g.line([P(d,s*a) for d,a in pane+pane[:2]],fill=(44,46,49),width=15,joint='curve')
 def word(t,d,h,size,side,c=dark,sp=0):
  f=font(200);x0,y0,x1,y1=f.getbbox(t);w=Image.new('L',(x1-x0+8,y1-y0+8));ImageDraw.Draw(w).text((4-x0,4-y0),t,font=f,fill=255)
  k=size/(y1-y0);w=w.resize((round(w.width*k*ux),round(size*vy/1.83)),Image.LANCZOS);a=angle(d,h)*side;x,y=P(d,a)
  w=w.transpose(Image.FLIP_LEFT_RIGHT) if side>0 else w.transpose(Image.FLIP_TOP_BOTTOM);im.paste(c,(round(x),round(y-w.height/2)),w);return w.width/ux
 for s in(-1,1):
  word('TÜRK HAVA KUVVETLERİ',11.2,1.42,.56,s);word('00325',4.0,.45,.2,s);word('NO STEP',16.4,.0,.07,s,(60,62,65))
  # Roundel on the rear body.
  x,y=P(27.2,s*1.32)
  for rr,c in((.62,(196,26,34)),(.44,(236,236,234)),(.22,(196,26,34))):g.ellipse([x-rr*ux,y-rr*vy/1.8,x+rr*ux,y+rr*vy/1.8],fill=c)
 # Yellow line on the belly that a receiver lines up with, and the two light panels beside it.
 for a in(-m.pi,m.pi):p,q=P(4.2,a),P(12.2,a);g.rectangle([p[0],p[1]-9,q[0],q[1]+9],fill=(208,172,40))
 for s in(-1,1):
  p,q=P(6.4,s*(m.pi-.36)),P(11.6,s*(m.pi-.56));g.rounded_rectangle([p[0],min(p[1],q[1]),q[0],max(p[1],q[1])],8,fill=(30,31,33))
 # Wings, top left, underside right.
 for k,ox in enumerate((0,2048)):
  W=lambda y,d:(ox+y*WX,WY0+(d-11)*WX)
  def at(y,c):a,b=wing(y);return W(y,a+(b-a)*c)
  g.rectangle([ox,WY0,ox+1990,WY0+1695],fill=GREY);ys=[1.83,4.2,6.9,9.6,12.2,14.8,17.4,19.4]
  for a,b in zip(ys,ys[1:]):
   for c0,c1 in((0,.14),(.14,.4),(.4,.66),(.66,1)):q=int(r.integers(-4,5));g.polygon([at(a,c0),at(b,c0),at(b,c1),at(a,c1)],fill=tuple(v+q for v in GREY))
  for c in(.14,.4,.66):g.line([at(1.83,c),at(19.5,c)],fill=line,width=2)
  for y in ys:g.line([at(y,.03),at(y,.66)],fill=faint,width=2)
  g.line([at(1.9,.02),at(19.6,.02)],fill=(158,162,164),width=6) # bare leading edge
  for a,b in((2.0,6.7),(8.9,13.2)):g.line([at(a,1),at(a,.74),at(b,.74),at(b,1)],fill=(66,70,74),width=5) # flaps
  for a,b in((6.9,8.7),(13.5,18.9)):g.line([at(a,1),at(a,.76),at(b,.76),at(b,1)],fill=(70,74,78),width=4) # ailerons
  if k==0:
   for a,b in((3.2,4.9),(5,6.6),(9.1,11),(11.1,13)):g.line([at(a,.62),at(a,.735),at(b,.735),at(b,.62),at(a,.62)],fill=(84,88,92),width=3) # spoilers
   g.line([at(2.0,.18),at(13,.18)],fill=(70,73,76),width=3);g.line([at(2.0,.6),at(13,.6)],fill=(70,73,76),width=3)
  else:
   for y in(5,7.4,9.6,11.7,13,15.5):x,yy=at(y,.38);g.ellipse([x-26,yy-13,x+26,yy+13],outline=(84,88,92),width=3)
  x,y=at(16.3,.42)
  for rr,c in((.62,(196,26,34)),(.44,(236,236,234)),(.22,(196,26,34))):g.ellipse([x-rr*WX,y-rr*WX,x+rr*WX,y+rr*WX],fill=c)
 # Fin, seen from the left at x 0 and from the right at 990.
 for k,ox in enumerate((0,990)):
  F=lambda d,h:(ox+(d-30.5)*FX,FY0+(10.6-h)*FX)
  g.rectangle([ox,FY0,ox+985,FY0+850],fill=GREY)
  for a,b in(((33.4,3.9),(38.8,3.9)),((34.8,5.8),(39.1,5.8)),((36,7.6),(39.4,7.6)),((35.2,2.5),(38.2,8.4))):g.line([F(*a),F(*b)],fill=faint,width=2)
  rud=lambda h,c:32.76+.646*(h-2.45)-(2.0*max(0,1-(h-2.2)/2.6)**2.4)*(1-c)+(38.55+.186*(h-2.45)-32.76-.646*(h-2.45))*c
  g.line([F(rud(2.7,1),2.7),F(rud(2.7,.68),2.7),F(rud(8.4,.68),8.4),F(rud(8.4,1),8.4)],fill=(64,68,72),width=5)
  # Turkish flag: crescent and star by the official proportions.
  fx,fh,G=36.15,7.35,1.0;p,q=F(fx,fh),F(fx+1.5*G,fh-G);g.rectangle([*p,*q],fill=(210,22,32));K=2
  def dot(c,rr,col):x,y=(p[0]+c*FX,(p[1]+q[1])/2);g.ellipse([x-rr*FX,y-rr*FX,x+rr*FX,y+rr*FX],fill=col)
  dot(.5,.25,(244,244,242));dot(.5625,.2,(210,22,32));cx,cy=p[0]+(.5625-.2+1/3+.125)*FX,(p[1]+q[1])/2
  g.polygon([(cx+(.125 if i%2==0 else .0477)*FX*m.cos(m.pi+i*m.pi/5),cy+(.125 if i%2==0 else .0477)*FX*m.sin(m.pi+i*m.pi/5)) for i in range(10)],fill=(244,244,242))
  f=font(50);t=Image.new('L',(260,64));ImageDraw.Draw(t).text((4,0),'60-0325',font=f,fill=255)
  if k:t=t.transpose(Image.FLIP_LEFT_RIGHT);fl=im.crop((round(p[0]),round(p[1]),round(q[0]),round(q[1]))).transpose(Image.FLIP_LEFT_RIGHT);im.paste(fl,(round(p[0]),round(p[1])))
  x,y=F(35.15,5.5);im.paste(dark,(round(x),round(y)),t)
 for ox in(1980,2620): # stabiliser, top and underside
  S=lambda y,c:(ox+y*FX,FY0+(stab(y)[0]+(stab(y)[1]-stab(y)[0])*c-34.2)*FX)
  g.rectangle([ox,FY0,ox+630,FY0+850],fill=GREY);g.line([S(.9,.7),S(5.75,.7),S(5.75,1)],fill=(64,68,72),width=4)
  for c in(.15,.42):g.line([S(.7,c),S(5.9,c)],fill=faint,width=2)
  for y in(2.2,4):g.line([S(y,.02),S(y,.7)],fill=faint,width=2)
 # Nacelle: 3260..3760 along, 0..850 around.
 for u in(.16,.42,.74):g.line([(3260+u*500,FY0),(3260+u*500,FY0+850)],fill=line,width=2)
 for v in(.02,.5,.98):g.line([(3340,FY0+v*850),(3700,FY0+v*850)],fill=line,width=2)
 for v in(.3,.7):g.rounded_rectangle([3480,FY0+v*850-40,3590,FY0+v*850+40],8,outline=(88,92,96),width=2)
 # The black control vanes of the boom carry the squadron name.
 g.rectangle([3780,FY0,4095,FY0+420],fill=(24,25,27))
 for k in(0,1):
  t=Image.new('L',(300,110));f=font(74);ImageDraw.Draw(t).text((150,52),'ASENA',font=f,fill=255,anchor='mm');im.paste((226,228,228),(3788,FY0+50+k*210),t)
 # Soft weather: streaks along the airflow, stronger under the belly, and a little mottling.
 A=np.asarray(im).astype(np.float32);n=r.normal(0,1,(ATLAS//16,ATLAS//64)).astype(np.float32);n=np.asarray(Image.fromarray(n).resize((ATLAS,ATLAS),Image.BICUBIC))
 A*=1+n[...,None]*.012;yy=np.abs(np.arange(FH)/FH*2-1);A[:FH,int(12*ux):int(36*ux)]*=(1-.1*np.clip((yy-.72)/.28,0,1))[:,None,None]
 # Oil and soot run aft from the joints underneath.
 for _ in range(150):
  x=int(r.integers(6*102,35*102));y=int((1 if r.random()<.5 else 0)*(FH-1)+(r.random()*230)*(1 if r.random()<.5 else -1))%FH;l=int(r.integers(60,420));w=int(r.integers(1,4));k=.06+.12*r.random();x1=min(ATLAS,x+l)
  A[y:y+w,x:x1]*=(1-k*np.linspace(1,0,x1-x))[None,:,None]
 Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(ART,quality=90,subsampling=0);print(ART,ART.stat().st_size)
 sys.exit()
# ---------------------------------------------------------------- Blender
import bmesh
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
lin=lambda c:tuple(((v/255)/12.92 if v/255<.04045 else ((v/255+.055)/1.055)**2.4) for v in c)
def mat(n,c,metal,rough,alpha=1,emit=None):
 a=bpy.data.materials.new(n);a.use_nodes=True;s=a.node_tree.nodes['Principled BSDF'];s.inputs['Base Color'].default_value=(*lin(c),1);s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough
 if emit:s.inputs['Emission Color'].default_value=(*lin(emit),1);s.inputs['Emission Strength'].default_value=1
 a.use_backface_culling=True;return a
SKIN=mat('Skin',(255,255,255),.12,.55);t=SKIN.node_tree;tx=t.nodes.new('ShaderNodeTexImage');tx.image=bpy.data.images.load(str(ART));t.links.new(tx.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
PLAIN=mat('Plain',GREY,.12,.55);DARK=mat('Dark',(26,27,29),.1,.7);COVE=mat('Cove',(92,96,99),.08,.75);GLASS=mat('Glass',(14,18,22),.3,.08);STEEL=mat('Steel',(120,116,108),.85,.36);LIP=mat('Lip',(176,178,180),.85,.24);FAN=mat('Fan',(70,73,78),.75,.36);TUBE=mat('Tube',(196,198,198),.75,.28)
YELLOW=mat('Yellow',(214,176,36),0,.6);GREEN=mat('Green',(38,140,70),0,.6);RED=mat('Red',(178,28,30),0,.6)
RUBBER=mat('Rubber',(24,24,25),0,.9);RIM=mat('Rim',(188,190,190),.7,.36);STRUT=mat('Strut',(214,216,214),.15,.4);CHROME=mat('Chrome',(222,224,226),.95,.14);WELL=mat('Well',(148,156,138),.05,.7);DISC=mat('Disc',(60,56,52),.7,.5);HOSE=mat('Hose',(18,18,19),0,.7)
BEAM=mat('Beam',(240,240,236),.1,.2,emit=(0,0,0))
for a in(DARK,COVE,FAN,WELL):a.use_backface_culling=False
parts={}
def B(d,x,h):return Vector((x,-(d-20),h)) # game axes after the exporter turns Z up into Y up
def add(name,verts,faces,mt,uv=None,smooth=True,keep=False):
 me=bpy.data.meshes.new(name);me.from_pydata([B(*v) for v in verts],[],faces);me.materials.append(mt)
 L=me.uv_layers.new(name='UVMap')
 if uv:
  for p in me.polygons:
   for li,vi in zip(p.loop_indices,p.vertices):u=uv[vi] if not callable(uv) else uv(p.index,vi);L.data[li].uv=(u[0]/ATLAS,1-u[1]/ATLAS)
 for p in me.polygons:p.use_smooth=smooth
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);parts.setdefault(name,[]).append(o);return o
def loft(name,rings,mt,close=True,uv=None,caps=(0,0),flip=False,smooth=True):
 n=len(rings[0]);v=[p for r in rings for p in r];f=[]
 for i in range(len(rings)-1):
  for j in range(n if close else n-1):
   a,b=i*n+j,i*n+(j+1)%n;q=(a,b,b+n,a+n);f.append(q[::-1] if flip else q)
 if caps[0]:f.append(tuple(range(n))[::1 if flip else -1])
 if caps[1]:k=(len(rings)-1)*n;f.append(tuple(range(k,k+n))[::-1 if flip else 1])
 return add(name,v,f,mt,uv and [uv(i,j,p) for i,r in enumerate(rings) for j,p in enumerate(r)],smooth)
def outward(o,inside=False):
 b=bmesh.new();b.from_mesh(o.data);bmesh.ops.recalc_face_normals(b,faces=b.faces)
 if inside:bmesh.ops.reverse_faces(b,faces=b.faces)
 b.to_mesh(o.data);b.free();return o
fx,fy=ATLAS/40,1536/(2*m.pi)
# Fuselage; the seam lies on the belly.
N=72;NB=(2.5,5.1);MB=(17.2,20.0);ds=sorted({2.5,5.1,17.2,20.0,*[.0,.02,.05,.1,.17,.27,.4,.55,.75,1,1.25],*[1.5+.17*i for i in range(26)],*[6+i*.9 for i in range(20)],*[24+i*.6 for i in range(25)],38.7,39,39.15,39.3,39.42})
bodyskin=outward(loft('Body',[[(d,*skin(d,-m.pi+2*m.pi*j/N)) for j in range(N+1)] for d in ds],SKIN,False,lambda i,j,p:(ds[i]*fx,j/N*1536),(0,1)))
def cut(o,test):
 b=bmesh.new();b.from_mesh(o.data)
 bmesh.ops.delete(b,geom=[f for f in b.faces if (lambda c:test(c.x,20-c.y,c.z))(f.calc_center_median())],context='FACES');b.to_mesh(o.data);b.free()
def around(x,d,h):
 z=body(d,4);W=body(d,3);T,Bt=body(d,1),body(d,2);e=(T-z) if h>z else (z-Bt);return m.degrees(m.atan2(abs(x)/max(W,.01),(h-z)/max(e,.01)))
def inbay(x,d,h):
 a=around(x,d,h);return NB[0]<d<NB[1] and a>160 or MB[0]<d<MB[1] and 130<a<175
cut(bodyskin,lambda x,d,h:h<0 and inbay(x,d,h))
# Windscreen panes, laid 8 mm proud of the skin.
for s in(-1,1):
 for pane in([(1.66,.05),(1.9,.86),(2.27,.57),(2.2,.05)],[(1.97,.93),(2.46,1.06),(2.64,.64),(2.36,.585)],[(2.53,1.075),(3.1,1.1),(3.2,.74),(2.72,.655)]):
  k=8;g=[]
  for i in range(k+1):
   r=[]
   for j in range(k+1):
    u,v=i/k,j/k;A,Bb,C,D=pane;d=(A[0]*(1-u)+Bb[0]*u)*(1-v)+(D[0]*(1-u)+C[0]*u)*v;a=(A[1]*(1-u)+Bb[1]*u)*(1-v)+(D[1]*(1-u)+C[1]*u)*v;r.append((d,*skin(d,s*a,.008)))
   g.append(r)
  o=loft('Glass',g,GLASS,False);b=o.data
  # Face them outward by hand; an open sheet has no inside.
  c=sum((p.normal.dot(Vector((p.center.x,0,p.center.z-.4))) for p in b.polygons))
  if c<0:b.flip_normals()
def foil(c):
 """Upper and lower height of a cambered transport section, c = 0..1."""
 y=5*(.2969*m.sqrt(c)-.126*c-.3516*c*c+.2843*c**3-.1036*c**4);z=.018*m.sin(m.pi*c)-.012*m.sin(2*m.pi*c);return z+y,z-y
CH=[(1-m.cos(m.pi*i/22))/2 for i in range(23)]
def surface(name,ys,plan,thick,place,uv,mt=SKIN):
 """Upper and lower skins share edges; place maps (d, y, height above chord) into space."""
 for top in(1,0):
  g=[]
  for y in ys:
   le,te=plan(y);c=te-le;g.append([place(le+c*q,y,foil(q)[0 if top else 1]*c*thick(y)) for q in CH])
  o=loft(name,g,mt,False,lambda i,j,p:uv(top,ys[i],plan(ys[i])[0]+(plan(ys[i])[1]-plan(ys[i])[0])*CH[j]))
  yield o,top
def face(o,want):
 s=sum(p.normal.dot(want)*p.area for p in o.data.polygons)
 if s<0:o.data.flip_normals()
taper=lambda y:.145 if y<2 else .145-.04*(y-2)/6 if y<8 else .105
def cap(y,end):k=max(0,(y-(end-.35))/.35);return m.sqrt(max(.0,1-k*k)) # the tip closes in a round
def tipplan(plan,end):
 def f(y):
  a,b=plan(y);k=1-cap(y,end);c=b-a;return a+.3*c*k,b-.12*c*k
 return f
wy=sorted({1.2,1.83,2.6,3.6,4.8,5.8,7.3,8.2,9.4,10.4,12.2,14.6,16.4,17.6,19.2,19.59,19.7,19.8,19.88,19.92,19.94, 2.0,6.7,6.9,8.7,8.9,13.2,13.5,18.9, 3.2,4.9,5.0,6.6,9.1,11.0,11.1,13.0})
movers={};NOSE=.055 # chord share of a flap that lies under the lip of the wing
def solid(o):
 """Faces outward for a closed part whose edges only touch: the sign of its volume decides."""
 outward(o);me=o.data
 if sum(p.center.dot(p.normal)*p.area for p in me.polygons)<0:me.flip_normals()
 return o
def carry(part,rows,at,split,mt,n=14):
 """A flap track fairing: the front stays on the wing, the rear travels with the flap."""
 rr=lambda d:next(a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]) for a,b in zip(rows,rows[1:]) if a[0]<=d<=b[0]);r=rr(split)
 tube('Track',mt,[q for q in rows if q[0]<split-.12]+[(split-.1,r*.97),(split-.03,r*.85),(split,r*.6)],at,n)
 o=tube('Track_',mt,[(split+.01,r*.6),(split+.05,r*.95)]+[q for q in rows if q[0]>split+.12],at,n);parts.pop('Track_');m_=movers[part][0]
 # one material for the whole part: the fairing takes its grey from the middle of the flap's underside
 me=m_.data;f=max((p for p in me.polygons if p.normal.z<-.3),key=lambda p:p.area);uv=sum((me.uv_layers[0].data[i].uv for i in f.loop_indices),Vector((0,0)))/len(f.loop_indices)
 o.data.materials.clear();o.data.materials.append(SKIN)
 for l in o.data.uv_layers[0].data:l.uv=uv
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);m_.select_set(True);bpy.context.view_layer.objects.active=m_;bpy.ops.object.join()
def cutsurface(name,ys,plan,thick,place,uv,regions,plates,sides):
 """A wing-like surface with its control surfaces cut out as parts of their own.
 regions: (part, y0, y1, chord cut, hinge height share[, 1 for a leading edge]). A hinge share under .3 marks
 a flap: it gets a round nose that hides under the lip of the wing. plates: (part, y0, y1, c0, c1) lift off the top."""
 nose=lambda r:NOSE if r[4]<.3 and len(r)<6 else 0
 keys=[*[k for r in regions for k in((r[3],r[3]-nose(r)) if nose(r) else (r[3],))],*[k for r in plates for k in r[3:5]]]
 C=sorted({*[round(c,6) for c in CH if all(abs(c-k)>.012 for k in keys)],*keys})
 def pt(y,c,top,lift_=0):
  le,te=plan(y);w=te-le;u=foil(c);t=thick(y);return place(le+w*c,y,(u[0] if top else u[1])*w*t+lift_)
 U=lambda t,y,c:uv(t,y,plan(y)[0]+(plan(y)[1]-plan(y)[0])*c)
 inside=lambda y,c,top:any(r[1]<y<r[2] and (c<r[3] if len(r)>5 else c>r[3]-(0 if top else nose(r))) for r in regions)
 plate=lambda y,c:any(r[1]<y<r[2] and r[3]<c<r[4] for r in plates)
 for top in(1,0):
  V_=[pt(y,c,top) for y in ys for c in C];UV_=[U(top,y,c) for y in ys for c in C];F_=[];n=len(C)
  for i in range(len(ys)-1):
   for j in range(n-1):
    y,c=(ys[i]+ys[i+1])/2,(C[j]+C[j+1])/2
    if inside(y,c,top) or top and plate(y,c):continue
    F_.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j))
  o=add(name,V_,F_,SKIN,UV_);face(o,sides[0] if top else sides[1])
 q=lambda y,c,k:tuple(a+(b-a)*k for a,b in zip(pt(y,c,0),pt(y,c,1)))
 for r_ in regions:
  part,y0,y1,c0,sh=r_[:5];front=len(r_)>5;n=nose(r_);Y=[y for y in ys if y0<=y<=y1]
  tau=lambda y:(foil(c0)[0]-foil(c0)[1])*thick(y)
  back=[c for c in C if (c<=c0 if front else c>=c0)]
  if not front:back=back[::-1]
  # back runs from the free edge to the cut; the points behind it close the part inside the wing
  if front:mid=lambda y:[(c0+tau(y)*m.sin(a),.985*m.cos(a)) for a in(.14,.28,.42,.56,.68)]+[(c0+.003,.03)]
  elif n:mid=lambda y:[(c0-n*a,k) for a,k in((.2,.86),(.5,.76),(.78,.65),(.95,.55),(1,.42),(.95,.27),(.85,.14),(.68,.04),(.5,0))]
  else:mid=lambda y:[(c0-.012,.8),(c0-.02,.5),(c0-.012,.2)]
  # the cove the part leaves behind, and the ribs that close it
  if front:cv=lambda y:[(c0,.985),(c0+tau(y)*.8,.97),(c0+tau(y)*.8,0)]
  elif n:cv=lambda y:[(c0,.985),(c0-n*.3,.91),(c0-n-.008,.88),(c0-n-.008,0)]
  else:cv=lambda y:[(c0-.004,1),(c0-.03,0)]
  CV=COVE
  g=[[q(y,*p) for p in cv(y)] for y in Y];w=len(g[0]);add(name,[p for r in g for p in r],[(w*i+j,w*i+j+1,w*i+w+j+1,w*i+w+j) for i in range(len(Y)-1) for j in range(w-1)],CV,smooth=False)
  for y in(y0,y1):
   lo=back[::-1]+([c0-n] if n else []);r=[pt(y,c,1) for c in back]+[pt(y,c,0) for c in lo[::-1]];add(name,r,[tuple(range(len(r)))],CV,smooth=False)
  ring=lambda y:[pt(y,c,1) for c in back]+[q(y,*p) for p in mid(y)]+[pt(y,c,0) for c in back[::-1]]
  ruv=lambda y:[U(1,y,c) for c in back]+[U(1 if k>.45 else 0,y,c0 if front else max(c,c0-n)) for c,k in mid(y)]+[U(0,y,c) for c in back[::-1]]
  e=.012;YY=[Y[0]+e,*Y[1:-1],Y[-1]-e];rr=[ring(y) for y in YY];uu=[ruv(y) for y in YY]
  o=solid(loft(part,rr,SKIN,False,lambda i,j,p:uu[i][j],(1,1)));parts.pop(part)
  h=(c0,.0) if front else (c0-n*.5,.45) if n else (c0+.02,sh)
  if n:w=sum(plan(y)[1]-plan(y)[0] for y in(y0,y1))/2;o['run']=w*n*.62;o['drop']=w*tau((y0+y1)/2)*.22
  movers[part]=(o,q(Y[0],*h),q(Y[-1],*h))
 for part,y0,y1,c0,c1 in plates:
  Y=[y for y in ys if y0<=y<=y1];cc=[c for c in C if c0<=c<=c1];e=.008
  add(name,[pt(y,c,1,-.012) for y in Y for c in cc],[(i*len(cc)+j,i*len(cc)+j+1,(i+1)*len(cc)+j+1,(i+1)*len(cc)+j) for i in range(len(Y)-1) for j in range(len(cc)-1)],DARK)
  YY=[Y[0]+e,*Y[1:-1],Y[-1]-e];g=[[pt(y,c,1,.002) for c in cc]+[pt(y,c,1,-.01) for c in cc[::-1]] for y in YY];uu=[[U(1,y,c) for c in cc+cc[::-1]] for y in YY]
  o=outward(loft(part,g,SKIN,True,lambda i,j,p:uu[i][j],(1,1),smooth=False));parts.pop(part);movers[part]=(o,pt(Y[0],c0,1),pt(Y[-1],c0,1))
Z=Vector((0,0,1))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,tipplan(wing,HALF),lambda y:taper(y)*max(.02,cap(y,HALF)),lambda d,y,z:(d,s*y,lift(y)+z+.018*(wing(y)[0]+wing(y)[1]-2*d)*max(0,1-y/HALF)),lambda t,y,d:((0 if t else 2048)+y*WX,WY0+(d-11)*WX),
  [('Flap1'+k,2.0,6.7,.74,.1),('Aileron1'+k,6.9,8.7,.76,.6),('Flap2'+k,8.9,13.2,.74,.1),('Aileron2'+k,13.5,18.9,.76,.6)],[('Spoiler1'+k,3.2,4.9,.62,.735),('Spoiler2'+k,5.0,6.6,.62,.735),('Spoiler3'+k,9.1,11.0,.62,.735),('Spoiler4'+k,11.1,13.0,.62,.735)],(Z,-Z))
 cutsurface('Stab',[.3,.8,.9,1.6,2.6,3.6,4.6,5.4,5.75,5.8,5.9,5.98,6.03,6.05],tipplan(stab,TAIL),lambda y:.1*max(.02,cap(y,TAIL)),lambda d,y,z:(d,s*y,1.42+.135*y+z),lambda t,y,d:((1980 if t else 2620)+y*FX,FY0+(d-34.2)*FX),[('Elevator'+k,.9,5.75,.7,.5)],[],(Z,-Z))
# Fin with its curved dorsal fillet; y stands for height here.
def fin(h):
 le=32.76+.646*(h-2.45);k=max(0,1-(h-2.2)/2.6);le-=2.0*k**2.4;return le,38.55+(h-2.45)*.186
fh=[2.2,2.35,2.5,2.7,2.95,3.25,3.6,4,4.5,5.2,6,7,8,8.4,9,9.7,9.95,10.08,10.18,10.25,10.29,10.3]
cutsurface('Fin',fh,tipplan(fin,10.3),lambda h:(.1-.045*max(0,1-(h-2.2)/2.2))*max(.02,cap(h,10.3)),lambda d,h,z:(d,z,h),lambda t,h,d:((990 if t else 0)+(d-30.5)*FX,FY0+(10.6-h)*FX),[('Rudder',2.7,8.4,.68,.5)],[],(Vector((1,0,0)),Vector((-1,0,0))))
def tube(name,mt,rows,at=(0,0),n=20,inside=False,caps=(1,1),sq=0,uv=None):
 """rows: d, radius, [height shift], [x radius factor]. A turned body along the airflow."""
 g=[]
 for r in rows:
  d,R=r[0],r[1];up=r[2] if len(r)>2 else 0;wx=r[3] if len(r)>3 else 1
  g.append([(d,at[0]+R*wx*m.sin(q),at[1]+up+R*m.cos(q)) for q in[2*m.pi*j/n for j in range(n+(1 if uv else 0))]])
 return outward(loft(name,g,mt,not uv,uv,caps),inside)
def rod(name,mt,a,b,r,R=None,n=10):
 a,b=Vector(a),Vector(b);v=(b-a).normalized();u=v.cross(Vector((0,0,1)) if abs(v.z)<.9 else Vector((0,1,0))).normalized();w=v.cross(u)
 return outward(loft(name,[[tuple(p+(u*m.cos(q)+w*m.sin(q))*k) for q in[2*m.pi*j/n for j in range(n)]] for p,k in((a,r),(b,R or r))],mt,True,None,(1,1)))
# CFM56-2: short fan cowl, core cowl and plug behind it.
fans=[]
for y in(-14.02,-8.28,8.28,14.02):
 le,te=wing(abs(y));z=lift(abs(y))-1.12;i0=le-4.35;c=(y,z)
 nz=lambda rows:[(i0+r[0],*r[1:]) for r in rows]
 tube('Cowl',SKIN,nz([(.1,.905),(.16,.945),(.3,.985),(.55,1.02),(.9,1.04),(1.4,1.045),(1.9,1.03),(2.3,.995),(2.65,.945),(2.9,.9)]),c,48,uv=lambda i,j,p:(3260+(p[0]-i0)/2.95*480,FY0+j/48*850),caps=(0,0))
 tube('Lip',LIP,nz([(.12,.76),(.05,.785),(.0,.825),(.02,.865),(.1,.905)]),c,48,caps=(0,0))
 for p in parts['Lip'][-1].data.polygons:pass
 L=parts['Lip'][-1];face(L,Vector((0,1,0)))
 tube('Duct',PLAIN,nz([(.12,.76),(.4,.765),(.85,.79)]),c,48,True,(0,0))
 tube('Back',DARK,nz([(2.9,.9),(2.9,.885),(2.2,.86),(2.2,.55)]),c,40,True,(0,0))
 tube('Core',STEEL,nz([(2.2,.62),(2.6,.625),(3.1,.585),(3.6,.5),(4.05,.41),(4.05,.385),(3.7,.38)]),c,36,caps=(0,0))
 tube('Hot',DARK,nz([(3.72,.385),(3.72,.02)]),c,24,caps=(0,0))
 tube('Plug',STEEL,nz([(3.7,.27),(4.0,.255),(4.3,.16),(4.52,.03)]),c,24,caps=(0,1))
 tube('Hole',DARK,nz([(1.02,.8),(1.02,.02)]),c,24,caps=(0,0))
 # Pylon: from the cowl crown up and back under the wing.
 g=[]
 for d,b,t,w in((1.35,1.0,1.03,.02),(1.6,.98,1.14,.09),(2.2,.95,1.26,.15),(3.0,.6,1.33,.175),(3.9,.45,1.36,.18),(4.6,.62,1.33,.18),(5.6,.82,1.16,.165),(6.6,.94,1.08,.11),(7.3,1.0,1.04,.02)):
  g.append([(i0+d,y-w,z+b),(i0+d,y+w,z+b),(i0+d,y+w,z+t-.05),(i0+d,y+w*.4,z+t),(i0+d,y-w*.4,z+t),(i0+d,y-w,z+t-.05)])
 outward(loft('Pylon',g,PLAIN,True,None,(1,1),smooth=False))
 # One fan mesh, four spinning objects.
 if not fans:
  v,f=[],[]
  for b in range(38):
   q=2*m.pi*b/38;k=len(v)
   for i in range(5):
    R=.24+(.775-.24)*i/4;tw=.45+.75*i/4;w=.055+.028*i/4
    for e in(-1,1):o=e*w;v.append((20+o*m.cos(tw)*1.2,R*m.sin(q+o*m.sin(tw)/R),R*m.cos(q+o*m.sin(tw)/R)))
    if i:a=k+2*i;f.append((a-2,a-1,a+1,a))
  fan=add('Fan0',v,f,FAN);sp=[(20-.42,.015),(20-.36,.07),(20-.2,.16),(20-.05,.225),(20.06,.25)];s0=tube('Spin',DARK,sp,(0,0),24,caps=(1,0));a=.0
  sw=[(20-.33+.27*i/14,(.1+.13*i/14)*m.sin(2.6*i/14+e),(.1+.13*i/14)*m.cos(2.6*i/14+e)) for i in range(15) for e in(0,.32)]
  s1=add('Spin',sw,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(14)],mat('Swirl',(226,228,228),0,.5));s1.data.materials[0].use_backface_culling=False
  for q in(fan,s0,s1):q.select_set(True)
  bpy.context.view_layer.objects.active=fan;bpy.ops.object.join();parts.pop('Spin');parts.pop('Fan0');fans=[fan]
 else:fan=fans[0].copy();bpy.context.collection.objects.link(fan);fans.append(fan)
 fan.name='Fan%d'%len(fans);fan.location=(y,-(i0+.86-20),z)
GEAR=(here/'tanker_gear.py').read_text()
def fang(x,d,h):
 z=body(d,4);return m.atan2(abs(x)/body(d,3),(h-z)/(z-body(d,2)))
# Wing to body fairing and wheel bulge: the skin itself, swelling and dying away smoothly.
ez=lambda t:(lambda q:q*q*(3-2*q))(max(0,min(1,t)));K=68;g=[]
sd=sorted({*[10+15.4*i/44 for i in range(45) if min(abs(10+15.4*i/44-k) for k in MB)>.1],*MB});sa=[m.radians(95+2.5*j) for j in range(K+1)]
for d in sd:
 k=ez((d-10)/3.2)*ez((25.4-d)/5.2);g.append([(d,*skin(d,a,-.012+.17*k*ez((min(a,2*m.pi-a)-1.62)/.55))) for a in sa])
o=loft('Fairing',g,SKIN,False,lambda i,j,p:(sd[i]*fx,1536*max(.004,min(.996,((sa[j]+m.pi)%(2*m.pi))/(2*m.pi)))));face(o,Vector((0,0,-1)))
cut(o,lambda x,d,h:MB[0]<d<MB[1] and any(m.radians(130)<q<m.radians(175) for q in[fang(x,d,h)]))
exec(GEAR)
# Boom operator's pod with its windows looking aft.
g=[]
for d,w,b,t in((25.6,.3,-1.45,-1.0),(26.4,.62,-1.5,-.7),(27.4,.8,-1.47,-.5),(28.6,.84,-1.34,-.3),(29.5,.82,-1.16,-.1),(30.1,.78,-.98,0)):
 z=(b+t)/2;g.append([(d,w*m.copysign(abs(m.sin(q))**.75,m.sin(q)),z+(t-b)/2*m.copysign(abs(m.cos(q))**.75,m.cos(q))) for q in[2*m.pi*j/36 for j in range(36)]])
outward(loft('Pod',g,PLAIN,True,None,(1,0)))
last=g[-1];add('PodBack',last+[(30.62,p[1]*.72,max(p[2]*.55-.12,-.62)) for p in last],[(j,(j+1)%36,36+(j+1)%36,36+j) for j in range(36)]+[tuple(range(36,72))],DARK);outward(parts['PodBack'][0])
for a,b in((-.52,-.2),(-.16,.16),(.2,.52)):
 o=add('Glass',[(30.2,a*1.25,-.86),(30.2,b*1.25,-.86),(30.6,b*.98,-.5),(30.6,a*.98,-.5)],[(0,1,2,3)],GLASS,smooth=False)
 for v in o.data.vertices:v.co.y-=.03;v.co.z-=.02
 face(o,Vector((0,-1,-1)))
# Small fittings: blade aerials, the HF probe on the fin cap, tail cone light, drain masts.
def blade(d,x,h,H,c,up=1):
 g=[[(d+c*(q*(1-.5*k)+.55*k),x+w*(1-.5*k),h+up*H*k) for q,w in((0,0),(.3,.016),(1,0),(.3,-.016))] for k in(0,1)];outward(loft('Blade',g,PLAIN,True,None,(0,1),smooth=False))
for d in(6.2,9.4,13.2,17.5,22.4):blade(d,0,2.44,.2 if d!=13.2 else .32,.26)
for d in(7.4,9.9,15.0):blade(d,0,-1.68 if d<12 else -1.74,.2,.24,-1)
rod('Probe',PLAIN,(37.7,0,10.18),(36.3,0,10.2),.1,.06);rod('Probe',DARK,(36.3,0,10.2),(34.75,0,10.2),.05,.018)
for s in(-1,1):rod('Probe',STEEL,(2.95,s*1.44,.0),(2.72,s*1.5,-.04),.02,.012);rod('Probe',STEEL,(3.0,s*1.45,-.22),(2.76,s*1.5,-.26),.02,.012)
# Hose pods near the tips, for aircraft that drink through a probe.
for s in(-1,1):
 y=16.9;le,te=wing(y);z=lift(y)-.78;c=(s*y,z)
 tube('HosePod',PLAIN,[(le-1.5+r[0],r[1]) for r in((0,.05),(.08,.13),(.3,.2),(.7,.27),(1.3,.31),(2.6,.315),(3.6,.3),(4.2,.26),(4.5,.215))],c,24,caps=(1,0))
 tube('HoseHole',DARK,[(le+3.0,.215),(le+2.7,.2),(le+2.7,.01)],c,24,True,caps=(0,0))
 g=[[(le+d,s*y-w,z+.2),(le+d,s*y+w,z+.2),(le+d,s*y+w,z+t),(le+d,s*y-w,z+t)] for d,w,t in((-.5,.01,.34),(-.1,.05,.62),(.8,.07,.86),(1.8,.05,.86),(2.3,.01,.84))];outward(loft('PodArm',g,PLAIN,True,None,(1,1),smooth=False))
 for q in range(4):a=q*m.pi/2+.4;rod('Vane',DARK,(le-1.45,s*y+.06*m.sin(a),z+.06*m.cos(a)),(le-1.43,s*y+.33*m.sin(a),z+.33*m.cos(a)),.035,.02,6)
def join(name,names,keep=None):
 bpy.ops.object.select_all(action='DESELECT');os=[o for n in names for o in parts.pop(n,[])]
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0];bpy.ops.object.join();os[0].name=name;os[0].data.name=name;return os[0]
airframe=join('Airframe',list(parts))
# The boom turns at its root. It is modelled straight back along the airflow, root at the origin.
HINGE=(30.75,0,-.52)
def boomrow(d,w,h):return [(20+d,w*m.copysign(abs(m.sin(q))**.85,m.sin(q)),h*m.copysign(abs(m.cos(q))**.85,m.cos(q))) for q in[2*m.pi*j/28 for j in range(28)]]
outward(loft('BoomSkin',[boomrow(*r) for r in((-.1,.4,.2),(.3,.5,.3),(.9,.46,.32),(1.7,.36,.3),(2.7,.265,.255),(4,.205,.215),(5.4,.185,.2),(6.3,.19,.21),(6.9,.235,.255),(7.4,.29,.3),(7.9,.3,.305),(8.25,.25,.25),(8.45,.15,.15),(8.5,.09,.09))],PLAIN,True,None,(1,1)))
for s in(-1,1): # the V vanes that fly it
 di=m.radians(42);vane=lambda y:(6.95+.55*y,7.78+.42*y);ys=[.15,.6,1.1,1.6,1.95,2.05,2.1]
 for o,top in surface('Ruddevator',ys,vane,lambda y:.11*max(.05,cap(y,2.1)),lambda d,y,z:(20+d,s*(y*m.cos(di)-z*m.sin(di)),y*m.sin(di)+z*m.cos(di)),lambda t,y,d:(3788+((2.1-y) if s>0 or t else (y-.15))/1.95*300,FY0+(10 if s<0 else 220)+(190-(d-6.95-.55*y)/.85*190 if s>0 and t else (d-6.95-.55*y)/.85*190))):face(o,Vector((-s*m.sin(di)*(1 if top else -1),0,m.cos(di)*(1 if top else -1))))
boom=join('Boom',list(parts));boom.location=B(*HINGE)
NOZ=1
tube('T',TUBE,[(14.2,.062),(20-.12,.062),(20,.062)],(0,0),16,caps=(1,0));tube('T',STEEL,[(20,.075),(20.05,.1),(20.18,.1),(20.24,.075),(20.42,.07),(20.46,.045)],(0,0),18,caps=(1,1))
for d,mt in((15.2,RED),(15.9,YELLOW),(16.6,GREEN),(17.3,GREEN),(18,YELLOW),(18.7,RED)):tube('T',mt,[(d,.0635),(d+.35,.0635)],(0,0),16,caps=(0,0))
nozzle=join('Nozzle',list(parts));nozzle.parent=boom;nozzle.location=(0,-8.5,0)
# Pilot director lights: captain's side tells up and down, the other fore and aft.
for s,n in((-1,'V'),(1,'H')):
 for i in range(5):
  d0=6.7+i*.96;a0,a1=(m.pi-.52),(m.pi-.40);v=[(d,*skin(d,s*a,.012)) for d,a in((d0,a0),(d0+.72,a0),(d0+.72,a1),(d0,a1))]
  o=add('Lamp',v,[(0,1,2,3)],mat('L%s%d'%(n,i),(18,18,18),0,.4,emit=(0,0,0)),smooth=False);face(o,Vector((0,0,-1)));parts.pop('Lamp');o.name='L%s%d'%(n,i)
# Control surfaces turn about their own hinge line; the axis travels with the part.
for name,(o,a,b) in movers.items():
 p,q=B(*a),B(*b);c=(p+q)/2;o.name=o.data.name=name;o.data.transform(Matrix.Translation(-c));o.location=c;v=(q-p).normalized();o['axis']=[v.x,v.z,-v.y]
out=root/'konya'/'tanker.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_apply=True,export_image_format='AUTO',export_normals=True,export_extras=True,export_animations=False)
print('TRI',sum(len(p.vertices)-2 for o in bpy.data.objects if o.type=='MESH' for p in o.data.polygons),out.stat().st_size)
if len(sys.argv)>1 and sys.argv[-1].endswith('.blend'):bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
