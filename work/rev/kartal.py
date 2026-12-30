"""E-7T Barış Kartalı (Boeing 737-700 AEW&C). Blender 4.3 (bpy).
  python3 kartal.py            paints texture/e7t.jpg
  <python with bpy> kartal.py  builds konya/kartal.glb
Shares its tools with tanker.py. 33.6 m long, span 35.8 m, 12.6 m high.
d = metres aft of the nose, x = to the right, h = above the nose tip; origin at d=20."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'e7t.jpg'
SRC=(here/'tanker.py').read_text()
def part_of(a,b):i=SRC.index(a);return SRC[i:SRC.index(b,i)]
#   d     top   bottom half width  widest at
BODY=[(0,.02,-.02,.02,0),(.05,.13,-.14,.135,0),(.2,.28,-.3,.29,0),(.5,.47,-.53,.52,0),(1,.73,-.8,.81,.02),(1.5,.94,-.99,1.03,.05),(1.92,1.1,-1.11,1.18,.09),(2.2,1.35,-1.18,1.28,.13),(2.5,1.62,-1.25,1.37,.17),(2.8,1.83,-1.31,1.45,.21),
 (3.2,2.01,-1.375,1.54,.26),(3.7,2.16,-1.435,1.64,.31),(4.3,2.28,-1.485,1.73,.36),(5,2.37,-1.52,1.8,.41),(6,2.44,-1.545,1.86,.45),(7.2,2.46,-1.55,1.88,.46),(20.6,2.46,-1.55,1.88,.46),(21.8,2.46,-1.47,1.875,.48),(23,2.46,-1.26,1.85,.54),
 (24.5,2.46,-.9,1.76,.66),(26,2.46,-.48,1.58,.82),(27.5,2.45,-.03,1.32,1.02),(29,2.43,.46,1,1.26),(30.3,2.38,.88,.69,1.48),(31.3,2.29,1.21,.43,1.66),(31.9,2.15,1.45,.26,1.76),(32.18,1.95,1.68,.1,1.82)]
exec(part_of('_c={}','# Wing in plan'))
HALF=17.6
def wing(y):
 le=11.35+.52*(y-1.88)-.16*max(0,4.6-y);te=18.0 if y<5.6 else 18.0+(y-5.6)*.232
 return le,te
def lift(y):t=max(0,y-1.88);return -.98+.098*t+.0016*t*t
TAIL=7.17
def stab(y):return 27.75+.695*(y-.5),32.05+.235*(y-.5)
def fin(h):
 le=26.2+.7*(h-2.45);k=max(0,1-(h-2.2)/2.2);return le-2.3*k**2.2,31.15+(h-2.45)*.265
TOP=9.67
PANES=[[(1.98,.05),(2.17,.8),(2.66,.56),(2.56,.05)],[(2.24,.9),(2.72,1.04),(2.95,.66),(2.76,.6)],[(2.79,1.06),(3.32,1.1),(3.38,.76),(3.02,.67)]]
ATLAS=4096;WX=92;WY0=1536;WD=10.4;FX=100;FY0=3240;FD=23.1;SO=(1980,2720);SD=27.4;NX=3450
GREY=(146,152,156)
try:import bpy
except ImportError:bpy=None
if bpy is None:
 import numpy as np
 from PIL import Image,ImageDraw,ImageFont
 r=np.random.default_rng(737);im=Image.new('RGB',(ATLAS,ATLAS),GREY);g=ImageDraw.Draw(im);FH=1536;ux=ATLAS/40;vy=FH/(2*m.pi)
 P=lambda d,a:(d*ux,(a+m.pi)*vy);line=(116,121,125);faint=(131,136,140);dark=(40,42,46)
 font=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
 jit=lambda n=4:tuple(v+int(k) for v,k in zip(GREY,[r.integers(-n,n+1)]*3))
 lap=[0,.55,1.05,1.5,1.95,2.45,m.pi];rings=[1.3,3.5,5.2,7,8.9,10.8,12.7,14.6,16.5,18.4,20.3,22.2,24.1,25.9,27.6,29.3,30.8]
 for a0,d in enumerate(rings[:-1]):
  for s in(-1,1):
   for a,b in zip(lap,lap[1:]):p,q=P(d,s*a),P(rings[a0+1],s*b);g.rectangle([p[0],min(p[1],q[1]),q[0],max(p[1],q[1])],fill=jit())
 for d in rings:g.line([P(d,-m.pi),P(d,m.pi)],fill=line,width=2)
 for s in(-1,1):
  for a in lap[1:-1]:g.line([P(1.3,s*a),P(30.8,s*a)],fill=faint,width=2)
 for d in rings:
  for k in range(0,FH,7):
   for o in(-6,6):g.point((d*ux+o,k),fill=(126,131,135))
 def hatch(s,d0,d1,h0,h1,w=3):
  a=[angle((d0+d1)/2,h1)*s,angle((d0+d1)/2,h0)*s];p,q=P(d0,min(a)),P(d1,max(a));g.rounded_rectangle([*p,*q],14,outline=(92,97,101),width=w)
 hatch(-1,4.9,5.8,-.1,1.78,4);hatch(1,4.95,5.75,0,1.72,4);hatch(-1,25.6,26.4,.35,1.95,4);hatch(1,25.6,26.35,.4,1.9,4)
 for s in(-1,1):hatch(s,14.1,14.62,.5,1.45)
 hatch(1,8.4,9.65,-1.2,-.3);hatch(1,21.4,22.6,-1.0,-.2)
 def pane(s,d,h,w=.23,t=.33):a=[angle(d,h+t/2)*s,angle(d,h-t/2)*s];p,q=P(d-w/2,min(a)),P(d+w/2,max(a));g.rounded_rectangle([*p,*q],9,fill=(22,25,30),outline=(92,97,101),width=2)
 for s in(-1,1): # an AEW&C aircraft has next to no windows: doors and exits only
  pane(s,5.35,1.05,.18,.26);pane(s,14.36,1.02);pane(s,26,1.25,.18,.26)
 # Radome, anti-glare shade and window seals.
 g.polygon([P(0,-m.pi)]+[P(1.12-.1*m.cos(a),a) for a in[i*m.pi/40-m.pi for i in range(81)]]+[P(0,m.pi)],fill=(128,133,137));g.line([P(1.12-.1*m.cos(a),a) for a in[i*m.pi/40-m.pi for i in range(81)]],fill=(92,97,101),width=4)
 g.polygon([P(1.3,-.6),P(2.12,-.86),P(2.6,-.5),P(2.6,.5),P(2.12,.86),P(1.3,.6)],fill=(40,42,45))
 for s in(-1,1):
  for pn in PANES:g.line([P(d,s*a) for d,a in pn+pn[:2]],fill=(48,50,53),width=16,joint='curve')
 def word(t,d,h,size,side,c=dark):
  f=font(200);x0,y0,x1,y1=f.getbbox(t);w=Image.new('L',(x1-x0+8,y1-y0+8));ImageDraw.Draw(w).text((4-x0,4-y0),t,font=f,fill=255)
  k=size/(y1-y0);w=w.resize((round(w.width*k*ux),round(size*vy/1.9)),Image.LANCZOS);x,y=P(d,angle(d,h)*side)
  w=w.transpose(Image.FLIP_LEFT_RIGHT) if side>0 else w.transpose(Image.FLIP_TOP_BOTTOM);im.paste(c,(round(x),round(y-w.height/2)),w)
 for s in(-1,1):
  word('TÜRK HAVA KUVVETLERİ',6.35,1.5,.46,s);word('13-001',3.72,-.35,.2,s)
  x,y=P(23.7,s*angle(23.7,.75))
  for rr,c in((.6,(196,26,34)),(.42,(236,236,234)),(.21,(196,26,34))):g.ellipse([x-rr*ux,y-rr*vy/1.9,x+rr*ux,y+rr*vy/1.9],fill=c)
 for k,ox in enumerate((0,2048)):
  def at(y,c):a,b=wing(y);return (ox+y*WX,WY0+(a+(b-a)*c-WD)*WX)
  ys=[1.88,3.6,5.6,7.8,10,12.2,14.4,16.8]
  for a,b in zip(ys,ys[1:]):
   for c0,c1 in((0,.14),(.14,.4),(.4,.62),(.62,1)):g.polygon([at(a,c0),at(b,c0),at(b,c1),at(a,c1)],fill=jit())
  for c in(.14,.4,.62):g.line([at(1.88,c),at(17,c)],fill=line,width=2)
  for y in ys:g.line([at(y,.03),at(y,.62)],fill=faint,width=2)
  g.line([at(1.9,.02),at(17.2,.02)],fill=(182,185,187),width=7)
  for a,b,c in((2.1,5.4,.81),(5.7,11.8,.74),(12.3,16.6,.76)):g.line([at(a,1),at(a,c),at(b,c),at(b,1)],fill=(86,90,94),width=5)
  if k==0:
   for a,b in((3,5.3),(5.8,7.7),(7.8,9.7),(9.8,11.7)):g.line([at(a,.62),at(a,.735),at(b,.735),at(b,.62),at(a,.62)],fill=(102,106,110),width=3)
   g.line([at(2.1,.2),at(11,.2)],fill=(76,79,82),width=3)
  else:
   for y in(3.4,6.5,8.4,10.3,12.4,14.3):x,yy=at(y,.38);g.ellipse([x-26,yy-13,x+26,yy+13],outline=(102,106,110),width=3)
  x,y=at(13.6,.42)
  for rr,c in((.52,(196,26,34)),(.37,(236,236,234)),(.185,(196,26,34))):g.ellipse([x-rr*WX,y-rr*WX,x+rr*WX,y+rr*WX],fill=c)
 for k,ox in enumerate((0,990)):
  F=lambda d,h:(ox+(d-FD)*FX,FY0+(10.6-h)*FX)
  for h in(3.7,5.4,7.1,8.6):g.line([F(fin(h)[0],h),F(fin(h)[1],h)],fill=faint,width=2)
  R=lambda h,c:fin(h)[0]+(fin(h)[1]-fin(h)[0])*c;g.line([F(R(2.75,1),2.75),F(R(2.75,.7),2.75),F(R(9,.7),9),F(R(9,1),9)],fill=(78,82,86),width=5)
  p,q=F(29.62,6.95),F(31.0,6.03);g.rectangle([*p,*q],fill=(210,22,32))
  def dot(c,rr,col):x,y=(p[0]+c*FX,(p[1]+q[1])/2);g.ellipse([x-rr*FX,y-rr*FX,x+rr*FX,y+rr*FX],fill=col)
  dot(.47,.23,(244,244,242));dot(.5275,.184,(210,22,32));cx,cy=p[0]+(.5275-.184+.307+.115)*FX,(p[1]+q[1])/2
  g.polygon([(cx+(.115 if i%2==0 else .044)*FX*m.cos(m.pi+i*m.pi/5),cy+(.115 if i%2==0 else .044)*FX*m.sin(m.pi+i*m.pi/5)) for i in range(10)],fill=(244,244,242))
  t=Image.new('L',(260,64));ImageDraw.Draw(t).text((4,0),'13-001',font=font(46),fill=255)
  if k:t=t.transpose(Image.FLIP_LEFT_RIGHT);b=tuple(round(v) for v in(*p,*q));im.paste(im.crop(b).transpose(Image.FLIP_LEFT_RIGHT),b[:2])
  x,y=F(28.95 if not k else 28.95,5.3);im.paste(dark,(round(x),round(y)),t)
 for ox in SO:
  S=lambda y,c:(ox+y*FX,FY0+(stab(y)[0]+(stab(y)[1]-stab(y)[0])*c-SD)*FX);g.line([S(.9,.7),S(6.8,.7),S(6.8,1)],fill=(78,82,86),width=4)
  for c in(.15,.42):g.line([S(.7,c),S(7,c)],fill=faint,width=2)
  for y in(2.4,4.6):g.line([S(y,.02),S(y,.7)],fill=faint,width=2)
 for u in(.18,.5,.8):g.line([(NX+u*300,FY0),(NX+u*300,FY0+850)],fill=line,width=2)
 for v in(.02,.5,.98):g.line([(NX+40,FY0+v*850),(NX+270,FY0+v*850)],fill=line,width=2)
 # Side of the radar: array panels under a darker, smooth cover.
 mx,my=3760,FY0;g.rectangle([mx,my,4095,my+420],fill=(126,131,134))
 for i in range(1,7):g.line([(mx+i*48,my+40),(mx+i*48,my+380)],fill=(110,115,118),width=2)
 g.rectangle([mx+14,my+40,mx+322,my+380],outline=(104,109,112),width=3)
 A=np.asarray(im).astype(np.float32);n=r.normal(0,1,(256,64)).astype(np.float32);A*=1+np.asarray(Image.fromarray(n).resize((ATLAS,ATLAS),Image.BICUBIC))[...,None]*.01
 yy=np.abs(np.arange(FH)/FH*2-1);A[:FH,int(8*ux):int(30*ux)]*=(1-.08*np.clip((yy-.72)/.28,0,1))[:,None,None]
 for _ in range(110):
  x=int(r.integers(5*102,29*102));y=int((1 if r.random()<.5 else 0)*(FH-1)+(r.random()*210)*(1 if r.random()<.5 else -1))%FH;l=int(r.integers(60,360));w=int(r.integers(1,4));x1=min(ATLAS,x+l);A[y:y+w,x:x1]*=(1-(.05+.09*r.random())*np.linspace(1,0,x1-x))[None,:,None]
 Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(ART,quality=89);print(ART,ART.stat().st_size);sys.exit()
# ---------------------------------------------------------------- Blender
exec(part_of('import bmesh','# Fuselage; the seam'))
N=72;NB=(1.85,4.45);ds=sorted({*NB,*[.0,.02,.05,.1,.17,.27,.4,.55,.75,1,1.25],*[1.5+.17*i for i in range(26)],*[6+i*.9 for i in range(17)],*[20.6+i*.6 for i in range(18)],31.6,31.9,32.05,32.13,32.18})
bodyskin=outward(loft('Body',[[(d,*skin(d,-m.pi+2*m.pi*j/N)) for j in range(N+1)] for d in ds],SKIN,False,lambda i,j,p:(ds[i]*fx,j/N*1536),(0,1)))
exec(part_of('def cut(o,test)','def inbay'))
cut(bodyskin,lambda x,d,h:h<0 and NB[0]<d<NB[1] and around(x,d,h)>160)
exec('for s in(-1,1):\n for pane in PANES:\n'+part_of('  k=8;g=[]','def foil(c)'))
exec(part_of('def foil(c)','def surface('));exec(part_of('def face(o,want)','taper='));exec(part_of('def cap(y,end)','wy=sorted'))
taper=lambda y:.15 if y<2 else .15-.045*(y-2)/6 if y<8 else .105
wy=sorted({1.2,1.88,2.1,2.6,3,3.6,4.4,5.3,5.4,5.6,5.7,5.8,6.8,7.7,7.8,8.8,9.7,9.8,10.8,11.7,11.8,12.3,13.6,15,16.6,17,17.25,17.4,17.5,17.56,17.6})
exec(part_of('movers={}','Z=Vector'));Z=Vector((0,0,1))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,tipplan(wing,HALF),lambda y:taper(y)*max(.1,cap(y,HALF)),lambda d,y,z:(d,s*y,lift(y)+z+.016*(wing(y)[0]+wing(y)[1]-2*d)*max(0,1-y/HALF)),lambda t,y,d:((0 if t else 2048)+y*WX,WY0+(d-WD)*WX),
  [('Flap1'+k,2.1,5.4,.81,.1),('Flap2'+k,5.7,11.8,.74,.1),('Aileron1'+k,12.3,16.6,.76,.6)],[('Spoiler1'+k,3,5.3,.62,.735),('Spoiler2'+k,5.8,7.7,.62,.735),('Spoiler3'+k,7.8,9.7,.62,.735),('Spoiler4'+k,9.8,11.7,.62,.735)],(Z,-Z))
 cutsurface('Stab',[.25,.5,.9,1.8,3,4.2,5.4,6.4,6.8,6.95,7.05,7.12,7.15,7.17],tipplan(stab,TAIL),lambda y:.1*max(.02,cap(y,TAIL)),lambda d,y,z:(d,s*y,1.32+.123*y+z),lambda t,y,d:((SO[0] if t else SO[1])+y*FX,FY0+(d-SD)*FX),[('Elevator'+k,.9,6.8,.7,.5)],[],(Z,-Z))
fh=[2.2,2.35,2.5,2.75,3,3.3,3.7,4.2,5,6,7,8,9,9.15,9.35,9.47,9.56,9.62,9.65,TOP]
cutsurface('Fin',fh,tipplan(fin,TOP),lambda h:(.1-.045*max(0,1-(h-2.2)/2.2))*max(.02,cap(h,TOP)),lambda d,h,z:(d,z,h),lambda t,h,d:((990 if t else 0)+(d-FD)*FX,FY0+(10.6-h)*FX),[('Rudder',2.75,9,.7,.5)],[],(Vector((1,0,0)),Vector((-1,0,0))))
exec(part_of('def tube(name','# CFM56-2'))
# CFM56-7B: the cowl is flattened underneath, as on every later 737.
flat=lambda q:.9 if m.cos(q)<-.55 else 1-.1*max(0,min(1,(-m.cos(q)+.1)/.65))
def turn(name,mt,rows,c,n=48,uv=None,shape=True):
 g=[]
 for d,R in rows:
  r=[]
  for j in range(n+(1 if uv else 0)):q=2*m.pi*j/n;k=(flat(q) if shape else 1);r.append((d,c[0]+R*(1.03 if shape and R>.8 else 1)*m.sin(q),c[1]+R*m.cos(q)*k))
  g.append(r)
 return loft(name,g,mt,not uv,uv)
fans=[]
for y in(-4.83,4.83):
 le,te=wing(4.83);z=-1.42;i0=le-3.3;c=(y,z);nz=lambda rows:[(i0+a,b) for a,b in rows]
 outward(turn('Cowl',SKIN,nz([(.1,.9),(.17,.95),(.32,1.0),(.6,1.05),(1,1.08),(1.6,1.085),(2.2,1.06),(2.7,1.0),(3.05,.93)]),c,uv=lambda i,j,p:(NX+(p[0]-i0)/3.1*300,FY0+j/48*850)))
 face(turn('Lip',LIP,nz([(.14,.76),(.05,.785),(0,.825),(.02,.865),(.1,.9)]),c),Vector((0,1,0)))
 outward(turn('Duct',PLAIN,nz([(.14,.76),(.45,.77),(.95,.79)]),c),True);outward(turn('Back',DARK,nz([(3.05,.93),(3.05,.91),(2.3,.86),(2.3,.55)]),c),True)
 outward(turn('Core',STEEL,nz([(2.3,.66),(2.9,.65),(3.5,.56),(4.1,.43),(4.1,.41),(3.8,.4)]),c,36,shape=False));tube('Hot',DARK,nz([(3.82,.41),(3.82,.02)]),c,24,caps=(0,0));tube('Plug',STEEL,nz([(3.8,.29),(4.1,.27),(4.45,.15),(4.7,.03)]),c,24,caps=(0,1));tube('Hole',DARK,nz([(1.05,.8),(1.05,.02)]),c,24,caps=(0,0))
 g=[]
 for d,b,t,w in((1.5,1.0,1.06,.02),(1.9,.98,1.16,.1),(2.6,.92,1.2,.17),(3.3,.55,1.12,.19),(4.3,.38,.95,.2),(5.4,.3,.72,.17),(6.6,.42,.6,.03)):g.append([(i0+d,y-w,z+b),(i0+d,y+w,z+b),(i0+d,y+w,z+t-.05),(i0+d,y+w*.4,z+t),(i0+d,y-w*.4,z+t),(i0+d,y-w,z+t-.05)])
 outward(loft('Pylon',g,PLAIN,True,None,(1,1),smooth=False))
 for e in(-1,1): # strakes on the cowl
  a=e*.95;p=lambda d,o:(i0+d,y+(1.09+o)*m.sin(a),z+(1.06+o)*m.cos(a));loft('Strake',[[p(.75,0),p(1.7,0)],[p(1.25,.02),p(1.7,.2)]],DARK,False,smooth=False)
 if not fans:
  v,f=[],[]
  for b in range(24):
   q=2*m.pi*b/24;k=len(v)
   for i in range(6):
    R=.24+(.775-.24)*i/5;tw=.45+.75*i/5;w=.09+.05*m.sin(m.pi*i/5*.8)
    for e in(-1,1):o=e*w;v.append((20+o*m.cos(tw)*1.2,R*m.sin(q+o*m.sin(tw)/R),R*m.cos(q+o*m.sin(tw)/R)))
    if i:a=k+2*i;f.append((a-2,a-1,a+1,a))
  exec(part_of('  fan=add(',' else:fan=fans[0]').replace('\n  ','\n').strip())
 else:fan=fans[0].copy();bpy.context.collection.objects.link(fan);fans.append(fan)
 fan.name='Fan%d'%len(fans);fan.location=(y,-(i0+.9-20),z)
exec(part_of('def fang(x,d,h)','# Wing to body fairing'))
ez=lambda t:(lambda q:q*q*(3-2*q))(max(0,min(1,t)));K=68;g=[];F0,F1=9.6,21.4
sd=[F0+(F1-F0)*i/40 for i in range(41)];sa=[m.radians(95+2.5*j) for j in range(K+1)]
swell=lambda d,a:-.012+.2*ez((d-F0)/2.6)*ez((F1-d)/3.6)*ez((min(a,2*m.pi-a)-1.62)/.55)
for d in sd:g.append([(d,*skin(d,a,swell(d,a))) for a in sa])
o=loft('Fairing',g,SKIN,False,lambda i,j,p:(sd[i]*fx,1536*max(.004,min(.996,((sa[j]+m.pi)%(2*m.pi))/(2*m.pi)))));face(o,Vector((0,0,-1)))
# ---- landing gear: twin wheels that fold inwards and lie open in the belly, no doors
G=(here/'tanker_gear.py').read_text();exec(G[:G.index('# ---- main gear')])
MD=16.6;MX=2.86;MR=.565;ax=GROUND+MR;MH=-1.0;SHIFT=.68
for s,k in((-1,'L'),(1,'R')):
 hub=(MD,s*MX,MH);dn=lambda d,x,h:(MD+d,s*(MX+x),h)
 rod('g_s',STRUT,dn(-.4,0,MH),dn(.14,0,MH),.09,.09,18);rod('g_s',STRUT,dn(0,0,MH+.06),dn(0,0,-1.72),.13,.115,24);rod('g_s',STEEL,dn(0,0,-1.7),dn(0,0,-1.76),.13,.13,24);rod('g_s',CHROME,dn(0,0,-1.74),dn(0,0,ax),.08,.08,24)
 for q in(-1,1):rod('g_s',STRUT,dn(-.33 if q<0 else .12,0,MH-.02),dn(q*.06,0,-1.45),.045,.04,12)
 rod('g_s',STEEL,dn(.13,0,-1.62),dn(.36,0,-1.9),.03,.028,8);rod('g_s',STEEL,dn(.36,0,-1.9),dn(.08,0,ax+.06),.028,.03,8)
 for q in(-1,1):rod('g_s',HOSE,dn(-.1,q*.1,-1.05),dn(-.1,q*.14,ax+.05),.012,.012,6)
 rod('g_s',STRUT,dn(0,0,ax+.11),dn(0,0,ax-.09),.12,.11,18)
 for e in(-1,1):rod('g_s',DISC,dn(0,e*.12,ax),dn(0,e*.24,ax),.23,.23,24)
 g=[(MD+a,s*(MX+.2),h) for a,h in((-.3,-1.02),(.3,-1.02),(.26,-1.9),(-.24,-1.9))];g+=[(d,x+s*.03,h) for d,x,h in g];add('g_d',g,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],PLAIN,smooth=False);outward(parts['g_d'][-1])
 leg=pop('Main'+k,hub,holder);rod('g_r',STEEL,dn(0,-.6,ax),dn(0,.6,ax),.055,.055,14)
 for e in(-1,1):
  wheel((MD,s*MX+e*.43,ax),MR,.4,e)
 # the hub cover that lies flush with the belly when folded
 lathe('g_h',PLAIN,[(.2,.3),(.215,.27),(.225,.01)],(MD,s*(MX+.43),ax),28,s)
 pop('Axle%s1'%k,(MD,s*MX,ax),leg)
 rod('g_b',STRUT,(MD-.05,s*1.75,-1.18),(MD-.03,s*(MX-.1),-1.72),.045,.04,12);pop('Brace'+k,(MD,s*1.75,-1.18),holder)
 # round well in the belly, a hair proud of the skin
 cx=MX-(MH-ax)-SHIFT;n=40;ring=[]
 from mathutils.bvhtree import BVHTree
 trees=[BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for q in('Wing','Fairing') for o in parts.get(q,[])]
 def under(d,x,gap=.022):
  c=B(d,x,-4);hs=[t.ray_cast(c,Vector((0,0,1)))[0] for t in trees];return min([h.z for h in hs if h and h.z<1],default=-1.4)-gap
 v=[(MD,s*cx,under(MD,s*cx))]+[(MD+R*m.sin(q),s*cx+R*m.cos(q),under(MD+R*m.sin(q),s*cx+R*m.cos(q))) for R in(.3,.52,.63) for q in[2*m.pi*j/n for j in range(n)]]
 f=[(0,1+j,1+(j+1)%n) for j in range(n)]+[(1+i*n+j,1+i*n+n+j,1+i*n+n+(j+1)%n,1+i*n+(j+1)%n) for i in(0,1) for j in range(n)];face(add('WellHole',v,f,DARK,smooth=False),Vector((0,0,-1)))
 Y=[1.6+.19*i for i in range(9)];half=lambda y:.2+.05*(y-1.6)
 at_=lambda y,j:min(wing(max(y,1.88))[0]+.75*(wing(y)[1]-wing(max(y,1.88))[0]),MD+half(y)*(j/2-1)) # stays ahead of the flap
 grid=[[(at_(y,j),s*y,under(at_(y,j),s*y)) for j in range(5)] for y in Y]
 face(add('g_w',[p for r in grid for p in r],[(i*5+j,i*5+j+1,i*5+j+6,i*5+j+5) for i in range(8) for j in range(4)],DARK,smooth=False),Vector((0,0,-1)));pop('Slot'+k,(MD,s*MX,-1),holder)
T=G[G.index('# ---- nose gear'):].replace('ND=4.7;NR=.48;hub=(ND,0,-.72)','ND=4.0;NR=.345;hub=(ND,0,-.66)').replace('NB[0]+.01,3.0,3.5,4.0,4.5,NB[1]-.01','NB[0]+.01,2.4,2.9,3.4,3.9,NB[1]-.01').replace('min(-.42','min(-.42').replace(',NR,.27,e)',',NR,.2,e)').replace('e*.21','e*.18');exec(T)
# ---- MESA: the blade on the back with its flat top hat
def slab(name,mt,rows,n=30):
 """rows: h, front, back, half width. Rounded ends in plan."""
 g=[]
 for h,a,b,w in rows:
  r=[];L=(b-a)/2;c=(a+b)/2
  for j in range(n*2):q=2*m.pi*j/(n*2);co,si=m.cos(q),m.sin(q);r.append((c+L*m.copysign(abs(co)**.55,co),w*m.copysign(abs(si)**.8,si),h))
  g.append(r)
 return outward(loft(name,g,mt,True,None,(1,1)))
slab('Mesa',PLAIN,[(2.3,14.9,26.4,.62),(2.5,15.05,26.2,.5),(2.66,15.25,26.0,.33),(2.8,15.4,25.9,.24),(5.2,15.95,25.75,.2),(5.38,15.9,25.8,.3),(5.5,15.7,25.95,.56),(5.6,15.55,26.05,.74),(5.72,15.5,26.1,.8),(5.84,15.6,26.05,.74),(5.93,15.9,25.85,.52),(5.96,16.4,25.4,.25)])
for s in(-1,1): # the side arrays
 o=add('Panel',[(16.4,s*.262,2.98),(25.3,s*.262,2.98),(25.3,s*.225,5.12),(16.65,s*.225,5.12)],[(0,1,2,3)],SKIN,[(3764,FY0+416),(4092,FY0+416),(4092,FY0+4),(3772,FY0+4)],smooth=False);face(o,Vector((s,0,0)))
# Two ventral fins under the tail.
for s in(-1,1):
 c0=m.radians(24);b=(s*.95,-.42)
 g=[]
 for t,(a,e) in((0,(24.6,28.0)),(.15,(24.75,28.0)),(.95,(25.95,28.05)),(1,(26.15,27.95))):
  H=1.08*t;x=b[0]+s*H*m.sin(c0);h=b[1]-H*m.cos(c0)+.25*(1-t);w=.055*(1-.5*t) if t<1 else .008
  g.append([(a+(e-a)*q,x+k*w*m.cos(c0),h+s*k*w*m.sin(c0)) for q,k in((0,0),(.12,.8),(.4,1),(1,.1),(1,-.1),(.4,-1),(.12,-.8))])
 outward(loft('Ventral',g,PLAIN,True,None,(1,1),smooth=False))
 # ESM pods on the wing tips and under the nose, flap track fairings
 z=lift(HALF);le,te=wing(HALF);tube('Tip',PLAIN,[(le-.25+d,r) for d,r in((0,.03),(.1,.1),(.35,.15),(1.3,.16),(1.9,.12),(2.2,.03))],(s*(HALF+.06),z),20)
 for y in(6.4,8.6,10.9):
  a,e=wing(y);zz=lift(y)-.2;carry('Flap2'+'LR'[s>0],[(e-1.9+d,r) for d,r in((0,.03),(.3,.12),(1,.17),(1.8,.15),(2.5,.03))],(s*y,zz),a+(e-a)*.7125,PLAIN)
 tube('Cheek',PLAIN,[(1.45+d,r) for d,r in((0,.03),(.12,.1),(.4,.14),(.8,.12),(1.15,.03))],(s*.72,-.78),16)
exec(part_of('def blade(d','for d in(6.2'))
for d,H in((4.6,.18),(6.3,.36),(8.1,.22),(9.8,.36),(11.6,.36),(13.3,.22)):blade(d,0,2.42,H,.34)
for d,H in((5.4,.3),(6.9,.42),(8.6,.42),(21.9,.4)):blade(d,0,-1.52 if d<12 else -1.42,H,.36,-1)
for s in(-1,1):
 for d in(7.6,22.8):blade(d,s*.62,-1.42 if d<12 else -1.17,.32,.3,-1)
tube('Dome',PLAIN,[(6.95+d,r) for d,r in((0,.02),(.1,.1),(.4,.2),(.8,.2),(1.1,.1),(1.2,.02))],(0,2.44),18)
# Missile warning balls and the laser turret under the tail
rod('Ball',DARK,(29.6,0,.72),(29.68,0,.42),.17,.15,18)
for s in(-1,1):rod('Ball',DARK,(29.9,s*.72,1.35),(30.02,s*.82,1.35),.08,.07,14)
for s in(-1,1):rod('Probe',STEEL,(3.6,s*1.6,.0),(3.35,s*1.67,-.04),.018,.011);rod('Probe',STEEL,(3.6,s*1.6,-.25),(3.35,s*1.66,-.29),.018,.011)
tube('Apu',DARK,[(32.12,.16),(32.0,.14),(32.0,.01)],(0,1.82),18,caps=(0,0));tube('Apu',STEEL,[(31.95,.19),(32.3,.165),(32.3,.14),(32.05,.14)],(0,1.82),18,caps=(0,0))
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'kartal.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
