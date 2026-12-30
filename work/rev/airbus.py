"""Turkish Airlines Airbus A350-900. Blender 4.3 (bpy).
  python3 airbus.py            paints texture/a350.jpg
  <python with bpy> airbus.py  builds konya/a350.glb
Shares its tools with tanker.py. Measured on the official Airbus drawing: 66.8 m long,
span 64.75 m, 17.1 m high. d = metres aft of the nose, x = to the right, h = above the
middle of the fuselage (5.5 m above the ground); origin at d=20."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'a350.jpg'
SRC=(here/'tanker.py').read_text()
def part_of(a,b):i=SRC.index(a);return SRC[i:SRC.index(b,i)]
#   d     top   bottom half width  widest at
BODY=[(0,-1.451,-1.462,0.02,-1.46),(0.05,-1.241,-1.67,0.165,-1.46),(0.15,-1.077,-1.828,0.32,-1.45),(0.3,-0.959,-1.928,0.5,-1.43),(0.6,-0.699,-2.128,0.745,-1.39),(1,-0.322,-2.321,0.95,-1.32),(1.5,0.124,-2.479,1.19,-1.2),
 (2,0.526,-2.625,1.385,-1.05),(2.5,0.944,-2.736,1.565,-0.88),(3,1.45,-2.811,1.73,-0.7),(3.5,1.807,-2.869,1.88,-0.54),(4,2.047,-2.964,2.01,-0.4),(5,2.4,-2.994,2.25,-0.21),(6,2.635,-3.016,2.47,-0.1),
 (7,2.784,-3.035,2.65,-0.05),(8,2.888,-3.045,2.78,-0.02),(9.5,3.007,-3.045,2.905,0),(11,3.045,-3.045,2.975,0),(47,3.045,-3.045,2.98,0),(48.5,3.03,-2.86,2.98,0.06),(50,3,-2.6,2.95,0.15),
 (52,2.91,-2.2,2.81,0.32),(54,2.79,-1.76,2.52,0.5),(56,2.63,-1.3,2.12,0.68),(58,2.45,-0.82,1.62,0.85),(60,2.27,-0.34,1.24,1),(62,2.08,0.14,1,1.14),(63.5,1.92,0.52,0.8,1.24),
 (64.5,1.76,0.78,0.52,1.28),(65,1.6,0.94,0.34,1.28),(65.26,1.44,1.12,0.16,1.28)]
exec(part_of('_c={}','# Wing in plan'))
# The nose above its widest line is narrower than an ellipse, as measured on the outlines of
# TC-LHH and TC-LGH; it blends into the round cabin behind the first door.
def pinch(d):
 for (a,p),(b,q) in zip(PINCH,PINCH[1:]):
  if d<=b:t=(d-a)/(b-a);t=t*t*(3-2*t);return p+(q-p)*t
 return 0
PINCH=[(0,.12),(1.5,.125),(2.5,.155),(3.6,.125),(5,.11),(9.5,0)]
_skin=skin
def skin(d,a,o=0):
 x,z=_skin(d,a,o);c=m.cos(a);return (x*(1-pinch(d)*c*c) if c>0 else x),z
def table(T):
 def f(y):
  if y<=T[0][0]:return T[0][1]+(y-T[0][0])*(T[1][1]-T[0][1])/(T[1][0]-T[0][0])
  for (a,p),(b,q) in zip(T,T[1:]):
   if y<=b:return p+(q-p)*(y-a)/(b-a)
  return T[-1][1]
 return f
HALF=32.375
WLE=table([(2.4,21.35),(2.98,21.9),(3.3,22.25),(3.8,22.75),(4.7,23.5),(11.7,28.6),(29.0,41.27),(29.8,41.92),(30.5,42.52),(31.1,43.15),(31.6,43.82),(31.95,44.45),(32.2,45.05),(32.32,45.5),(HALF,45.95)])
WTE=table([(2.4,35.85),(8.4,36.0),(9.6,36.08),(10.9,36.35),(20.4,39.9),(28.4,43.3),(29.4,43.75),(30.2,44.15),(30.9,44.62),(31.5,45.15),(31.95,45.7),(32.2,46.12),(32.32,46.4),(HALF,46.6)])
# The upright tip narrows with its height, not with the span.
def rise(y):k=min(1,max(0,(y-28.9)/3.475))*.985;return 2.55*(1-m.sqrt(1-k**2.4))/(1-m.sqrt(1-.985**2.4))
# Height of the wing, measured on TC-LGH in the climb and set half way to its shape on the
# ground: almost straight to 28.9 m, then one round curve that ends upright.
def lift(y):t=max(0,y-3);return -1.72+.108*t+.0004*t*t+.5*(t/25.8)**1.3+rise(y)
def lean(y):a=m.atan((lift(min(HALF,y+.02))-lift(y-.02))/(min(HALF,y+.02)-y+.02));return a*min(1,max(0,(y-28.9)/1.2))
# The way along the curve from 28.9 m on: both edges, the paint and the sections of the tip follow it, so the
# upright part is one smooth sweep that narrows towards its end.
_way=[0]
for _i in range(1,3476):_a=28.9+_i/1000;_way.append(_way[-1]+m.hypot(.001,lift(_a)-lift(_a-.001)))
WAY=_way[-1]
def way(y):
 q=(min(HALF,y)-28.9)*1000
 if q<=0:return 0
 i=min(3474,int(q));return _way[i]+(_way[i+1]-_way[i])*(q-i)
def upto(s):
 import bisect
 i=min(3474,max(0,bisect.bisect_left(_way,s)-1));return 28.9+(i+(s-_way[i])/(_way[i+1]-_way[i]))/1000
def wing(y):
 if y<=28.9:return WLE(y),WTE(y)
 s=way(y);b=s-.6*(1-m.exp(-s/.6));r=max(0,(s-WAY+.55)/.55)
 return WLE(28.9)+.733*s+.305*b+.25*(1-m.sqrt(max(0,1-r*r))),WTE(28.9)+.43*s+.235*b
RED0,RED1=1.4,1.85 # where the red begins at the leading and the trailing edge
def flat(y):return y if y<28.9 else 28.9+.77*way(y) # across the paint
TAIL=9.395
SLE=table([(.3,57.45),(8.3,63.22),(8.8,63.68),(9.1,64.15),(9.3,64.7),(TAIL,65.3)])
def stab(y):return SLE(y),63.38+.366*(y-.3)
def fin(h):
 le=54.35+.985*(h-2.1);k=max(0,1-(h-2.1)/1.6);le-=1.1*k**2.2
 if h>10.6:le+=.75*((h-10.6)/1.0)**2.6
 return le,62.4+.457*(h-2.1)
TOP=11.6
# Windscreen, measured on TC-LHH from the left and TC-LGH from the right through the fitted
# cameras of both photographs. Upper and lower edge as (d, degrees from the top), middle to back.
# Outline of the flight deck windows in the manufacturer's three view drawing: near the middle by (x, height),
# at the sides by (station, height). Low in the middle, high beside the first post, then slanting down and out.
def onskin(p,by):
 f=lambda d,z:min((abs(skin(d,m.radians(q/4))[1]-z),q/4) for q in range(0,721))[1]
 if by=='d':return p[0],f(*p)
 a,b=1.,4.
 for _ in range(30):
  c=(a+b)/2;q=skin(c,0)[1]
  if q<p[1] or (p[0]>0 and skin(c,m.radians(f(c,p[1])))[0]<p[0]):a=c
  else:b=c
 return b,f(b,p[1]) if p[0] else 0
UPPER=[onskin(p,'x') for p in((0,1.0),(.3,1.02),(.6,1.05),(.85,1.08))]+[onskin(p,'d') for p in((3.03,1.1),(3.28,1.09),(3.5,1.03),(3.66,.92),(3.75,.78),(3.77,.66))]
LOWER=[onskin(p,'x') for p in((0,.42),(.35,.45),(.7,.51),(.98,.54))]+[onskin(p,'d') for p in((2.72,.45),(2.98,.37),(3.24,.33),(3.48,.34),(3.65,.42),(3.75,.54),(3.77,.66))]
def along(c,t):
 """A point of a smooth curve through c, t from 0 to 1."""
 q=max(0,min(.99999,t))*(len(c)-1);i=int(q);q-=i;g=lambda n:c[n] if 0<=n<len(c) else tuple(2*c[0][e]-c[1][e] if n<0 else 2*c[-1][e]-c[-2][e] for e in(0,1))
 a,b,e,f=g(i-1),g(i),g(i+1),g(i+2);return tuple(.5*(2*b[n]+(e[n]-a[n])*q+(2*a[n]-5*b[n]+4*e[n]-f[n])*q*q+(3*b[n]-a[n]-3*e[n]+f[n])*q**3) for n in(0,1))
# panes: from and to, along the upper and the lower edge
PANES=[((.02,.315),(.02,.28)),((.35,.485),(.32,.555)),((.515,.985),(.595,.985))]
def pane(q,u,v,rim=.075):
 U,V=2*u-1,2*v-1;f=max(abs(U),abs(V))/max(1e-6,(abs(U)**6+abs(V)**6)**(1/6));u,v=(1+U*f)/2,(1+V*f)/2 # round corners
 (a,b),(c,e)=q;x,y=along(UPPER,a+(b-a)*u),along(LOWER,c+(e-c)*u);v=rim+(1-2*rim)*v;return x[0]+(y[0]-x[0])*v,m.radians(x[1]+(y[1]-x[1])*v)
# Lettering measured on photographs of TC-LGH and TC-LHH: the title from behind the first
# door to d=25.7, its feet just above the windows, the flag after it.
_b=angle(12,.96);TITLE=(8.8,26.2,_b-1.47/3.02,_b+.13/3.02);REG=(54.0,55.9,angle(55,1.55),angle(55,1.0));STAR=(4.5,5.62,angle(5,1.2),angle(5,.08));KIND=(48.75,51.2,angle(50,-.2),angle(50,-.55))
WREG=(13.9,19.1,.41,1.0);BADGE=(61.0,5.42,2.72)
ATLAS=4096;UX=60;FH=1152;WX=60;WY0=1180;WD=21.5;FX=72;FY0=2720;FD=53.3;SO=(2030,2740);SD=57;NX=3480;TY=3470
WHITE=(243,244,245);LOW=(176,182,187);RED=(201,0,25);NAVY=(33,56,134)
try:import bpy
except ImportError:bpy=None
if bpy is None:
 import numpy as np
 from PIL import Image,ImageDraw,ImageFont,ImageFilter
 r=np.random.default_rng(350);K=2;im=Image.new('RGB',(ATLAS*K,ATLAS*K),WHITE);g=ImageDraw.Draw(im);vy=FH/(2*m.pi);P=lambda d,a:(d*UX*K,(a+m.pi)*vy*K)
 line=(214,217,220);faint=(228,230,232);edge=(120,126,132)
 font=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',s)
 # grey belly: a low straight edge that rounds off ahead of the tail
 seam=lambda d:-2.36-.45*max(0,(2.7-d)/1.5)**2 if d<2.7 else -2.36+.2*min(1,max(0,(d-3)/6))**1 if d<9 else -2.16 if d<20 else -2.16+.06*min(1,(d-20)/10) if d<43 else -2.1-.96*min(1,(d-43)/5.5)**2
 for s in(-1,1):
  D=[1.2+i*.05 for i in range(24)]+[2.4+i*.25 for i in range(185)];t=[P(d,s*angle(d,min(body(d,1)-.02,max(body(d,2)+.0,seam(d))))) for d in D];g.polygon(t+[P(D[-1],s*m.pi),P(D[0],s*m.pi)],fill=LOW)
 def bez(p,n=60):
  o=[]
  for i in range(n+1):
   t=i/n;q=list(p)
   while len(q)>1:q=[tuple(a+(b-a)*t for a,b in zip(u,v)) for u,v in zip(q,q[1:])]
   o.append(q[0])
  return o
 # the grey tulip on the rear fuselage, traced from a side photograph (79 px to the metre)
 tul=(184,190,193)
 def spot(q,s):
  x,y=q[0]-60,q[1]-175;u=.99*x-.144*y;v=-.144*x-.99*y;d=47.4-u/79*1.08;return P(d,s*max(0,angle(d,1.3)-(v/79*1.14+.12)/3.0))
 def curve(p,k=10):
  o=[];n=len(p)
  for i in range(n-1):
   a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(n-1,i+2)]
   for j in range(k):t=j/k;o.append(tuple(.5*(2*b[z]+(c[z]-a[z])*t+(2*a[z]-5*b[z]+4*c[z]-d[z])*t*t+(3*b[z]-a[z]-3*c[z]+d[z])*t**3) for z in(0,1)))
  return o+[p[-1]]
 def stroke(p,w0,w1,col,s,k=10):
  q=curve(p,k);N=len(q)
  for i,c in enumerate(q):
   t=i/(N-1);R=(w0+(w1-w0)*t)/2/79*UX*K*1.1;x,y=spot(c,s);g.ellipse([x-R,y-R,x+R,y+R],fill=col)
 for s in(-1,1):
  g.polygon([spot(q,s) for q in curve([(75,137),(110,162),(150,205),(200,253),(260,290),(350,315),(450,320),(560,307),(660,287),(720,250),(738,210),(715,172),(670,146),(600,130),(480,107),(380,95),(290,73),(230,45)])+curve([(230,45),(252,78),(285,103),(330,122)])+curve([(262,116),(205,98),(168,78),(145,52)])+curve([(145,52),(150,74),(140,88),(110,91),(60,90)])+curve([(60,90),(110,99),(150,116),(200,150),(250,185)])+curve([(210,180),(150,154),(110,139),(75,137)])],fill=tul)
  stroke([(172,158),(260,200),(350,235),(450,260),(565,270)],7,14,WHITE,s,24);stroke([(236,104),(330,135),(430,155),(540,180),(640,220)],7,18,WHITE,s,24)
  stroke([(690,272),(760,284),(850,281),(950,268),(1050,238),(1140,195),(1200,140),(1228,75),(1205,5),(1150,-60)],4,19,tul,s,40)
 rings=[1.3,5.7,9.6,14.2,18,21.6,28,35.8,40.5,44.5,49.5,54,58.3,62]
 for d in rings:g.line([P(d,-m.pi),P(d,m.pi)],fill=line,width=2)
 for s in(-1,1):
  for a in(.75,1.62,2.45):g.line([P(5.7,s*a),P(58.3,s*a)],fill=faint,width=2)
 def door(s,d0,d1,h0,h1,w=5,c=edge):
  e=[(d0,h0),(d1,h0),(d1,h1),(d0,h1)];t=[]
  for i,(u,v) in enumerate(e): # level sides, rounded corners
   n,b=e[(i+1)%4],e[i-1];z=lambda o,l:(u+(o[0]-u)*l/max(.01,m.hypot(o[0]-u,o[1]-v)),v+(o[1]-v)*l/max(.01,m.hypot(o[0]-u,o[1]-v)));t+=[z(b,.17),z(b,.05),z(n,.05),z(n,.17)]+[tuple(z(n,.17)[k]+(z((n[0],n[1]),m.hypot(n[0]-u,n[1]-v)-.17)[k]-z(n,.17)[k])*q/6 for k in(0,1)) for q in range(1,6)]
  t=[P(d,s*angle(d,h)) for d,h in t];g.line(t+t[:2],fill=c,width=w,joint='curve');p,q=t[0],t[1];return p,q
 for s in(-1,1):
  for d0 in(6.3,18.3,37.3,51.9):
   door(s,d0,d0+1.12,-.5,1.62);mid=P(d0+.56,s*angle(d0,.62));g.rounded_rectangle([mid[0]-12,mid[1]-16,mid[0]+12,mid[1]+16],9,fill=(26,30,36))
 door(1,10.2,13.0,-2.3,-.5,4);door(1,45.6,48.3,-2.2,-.45,4);door(-1,49.5,50.4,-1.9,-.95,4)
 for d in(14.3,15.0,15.7):x_,y_=P(d,-angle(d,-2.05));g.ellipse([x_-11,y_-11,x_+11,y_+11],fill=(92,96,100))
 for s in(-1,1):
  for d in(6.62,18.62):x_,y_=P(d,s*angle(d,-.95));g.rectangle([x_,y_-6,x_+44,y_+6],outline=(206,96,96),width=2)
 # the black mask round the windscreen, swept up at the rear
 mk=(20,21,24);mix=lambda t,q:tuple(x+(y-x)*q for x,y in zip(along(UPPER,t),along(LOWER,t)));pts=[(d,m.radians(a)) for d,a in [mix(.01+.95*t/60,.86) for t in range(61)]+[mix(.96-.95*t/60,.14) for t in range(61)]];g.polygon([P(d,a) for d,a in pts]+[P(d,-a) for d,a in pts[::-1]],fill=mk)
 # wing: grey box, light edges, control surface gaps
 for k,ox in enumerate((0,1980)):
  at=lambda y,c:((ox+flat(y)*WX)*K,(WY0+(wing(y)[0]+(wing(y)[1]-wing(y)[0])*c-WD)*WX)*K)
  ys=[2.5,3.3,4.7,7.2,10.4,13.2,16.6,20.4,24.4,28.9]
  strip=lambda c0,c1,col,Y=ys:g.polygon([at(y,c0) for y in Y]+[at(y,c1) for y in Y[::-1]],fill=col)
  g.rectangle([ox*K,WY0*K,(ox+1970)*K,(WY0+1530)*K],fill=(202,205,208));strip(.16,.72,(186,190,194) if not k else (204,207,210))
  for c in(.16,.42,.72):g.line([at(y,c) for y in ys],fill=(172,176,180),width=3)
  for y in(6,8.6,11.5,14,16.6,19,21.6,24.4,26.8):g.line([at(y,.16),at(y,.72)],fill=(180,184,188),width=2)
  tip=[i/20 for i in range(21)] # red tips
  g.polygon([at(upto(RED0+(WAY-RED0)*q),.05) for q in tip]+[at(upto(RED1+(WAY-RED1)*q),1.4) for q in tip[::-1]]+[at(upto(RED1),1),at(upto(RED0),.05)],fill=RED)
  for y0,y1 in((4.8,9.7),(11.6,15.4),(15.5,19.2),(19.3,22.9),(23,26),(26.1,28.8)):
   if not k:Y=[y0+(y1-y0)*i/6 for i in range(7)];g.line([at(y0,0)]+[at(y,.1 if y>6 else .08) for y in Y]+[at(y1,0)],fill=(150,155,160),width=4)
  if k:
   for y in(5,7.2,9,12,14,16,18,20.5,23,25.5):x,yy=at(y,.4);g.ellipse([x-34,yy-17,x+34,yy+17],outline=(176,180,184),width=3)
 for ox in(0,1010):
  F=lambda d,h:((ox+(d-FD)*FX)*K,(FY0+(TOP+.1-h)*FX)*K);g.rectangle([ox*K,FY0*K,(ox+1000)*K,(FY0+735)*K],fill=RED)
  R=lambda h,c:fin(h)[0]+(fin(h)[1]-fin(h)[0])*c;dk=(168,12,36)
  e=Image.open(ART.parent/'thy'/'kus.png').transpose(Image.FLIP_LEFT_RIGHT);n_=round(2*BADGE[2]*FX*K);x_,y_=F(BADGE[0],BADGE[1]);im.paste((250,250,250),(round(x_-n_/2),round(y_-n_/2)),e.resize((n_,n_),Image.LANCZOS))
  g.line([F(R(2.6,1),2.6),F(R(2.6,.68),2.6),F(R(11.2,.66),11.2),F(R(11.2,1),11.2)],fill=dk,width=5)
 for ox in SO:
  S=lambda y,c:((ox+y*FX)*K,(FY0+(stab(y)[0]+(stab(y)[1]-stab(y)[0])*c-SD)*FX)*K);g.rectangle([ox*K,FY0*K,(ox+700)*K,(FY0+735)*K],fill=(222,225,228))
  g.line([S(1.3,1),S(1.3,.7),S(8.7,.7),S(8.7,1)],fill=(150,155,160),width=5)
  for c in(.14,.42):g.line([S(.8,c),S(9,c)],fill=(200,204,208),width=2)
 g.rectangle([NX*K,FY0*K,(NX+600)*K,(FY0+735)*K],fill=WHITE)
 for u in(.33,.62):g.line([((NX+u*560)*K,FY0*K),((NX+u*560)*K,(FY0+735)*K)],fill=(196,200,204),width=4)
 for v in(.0,.5,1):g.line([(NX*K,(FY0+v*735)*K),((NX+345)*K,(FY0+v*735)*K)],fill=(206,210,214),width=3)
 im=im.resize((ATLAS,ATLAS),Image.LANCZOS)
 # sharp decals: the title and the emblem
 def text(t,size,col,bg,w,h):
  f=font(400);x0,y0,x1,y1=f.getbbox(t);L=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(L).text((-x0,-y0),t,font=f,fill=255);k=size/(y1-y0);L=L.resize((round(L.width*k),size),Image.LANCZOS);o=Image.new('RGB',(w,h),(bg,)*3 if isinstance(bg,int) else bg);print(t,L.size);col=(col,)*3 if isinstance(col,int) else col;o.paste(col,((w-L.width)//2,(h-L.height)//2),L);return o
 def decal(t,size,d0,d1,a0,a1,s_,w,h): # letters over a sharp copy of the paint beneath them
  y0,y1=sorted(((s_*a0+m.pi)*vy,(s_*a1+m.pi)*vy));o=im.crop((round(d0*UX),round(y0),round(d1*UX),round(y1))).resize((w,h),Image.LANCZOS)
  if s_<0:o=o.transpose(Image.FLIP_TOP_BOTTOM)
  else:o=o.transpose(Image.FLIP_LEFT_RIGHT)
  o.paste(NAVY,(0,0),text(t,size,255,0,w,h).convert('L'));return o
 art=ART.parent/'thy';yazi=text('TURKISH AIRLINES',300,255,0,3600,420).convert('L');yazi=yazi.crop(yazi.getbbox());bird=Image.open(art/'kus.png');disc=Image.open(art/'amblem.png')
 def bare(d0,d1,a0,a1,s_,w,h): # sharp copy of the paint beneath, as it is read
  y0,y1=sorted(((s_*a0+m.pi)*vy,(s_*a1+m.pi)*vy));o=im.crop((round(d0*UX),round(y0),round(d1*UX),round(y1))).resize((w,h),Image.LANCZOS);return o.transpose(Image.FLIP_TOP_BOTTOM if s_<0 else Image.FLIP_LEFT_RIGHT)
 def flag(w):
  q=4;h=round(w*2/3);o=Image.new('RGB',(w*q,h*q),(227,10,23));e=ImageDraw.Draw(o);H=h*q;c=lambda x,y,R,f:e.ellipse([x-R,y-R,x+R,y+R],fill=f);c(H*.5,H/2,H*.25,'white');c(H*.5625,H/2,H*.2,(227,10,23))
  e.polygon([(H*(.7083+.125)-H*.125*(1-0)+H*.125*(m.cos(m.pi+k*m.pi/5)*(1 if k%2==0 else .382)),H/2+H*.125*(m.sin(m.pi+k*m.pi/5)*(1 if k%2==0 else .382))) for k in range(10)],fill='white');return o.resize((w,h),Image.LANCZOS)
 out_=[]
 for i,s_ in enumerate((-1,1)):
  o=bare(*TITLE,s_,2300,280);kx=2300/(TITLE[1]-TITLE[0]);ky=280/1.6;at_=lambda d:round((d-TITLE[0])*kx) if s_<0 else round((TITLE[1]-d)*kx)
  w,h=round(15.4*kx),round(1.15*ky);o.paste(NAVY,(min(at_(9.0),at_(24.4)),round(280-.13*ky-h)),yazi.resize((w,h),Image.LANCZOS))
  # the flag stands behind the last letter on the left, ahead of the first on the right
  f=flag(round(.85*kx));f=f.resize((f.width,round(.567*ky)),Image.LANCZOS);o.paste(f,(min(at_(24.95),at_(25.8)),round(280-.13*ky-f.height)));out_.append((o,(0,TY+i*290)))
  for txt,box,sz,W_,H_,pos in(('TC-LGA',REG,64,330,96,(3340,TY+i*100)),('AIRBUS A350-900',KIND,31,380,56,(3340,TY+210+i*60))):
   o=bare(*box,s_,W_,H_);o.paste(NAVY,(0,0),text(txt,sz,255,0,W_,H_).convert('L'));out_.append((o,pos))
  o=bare(*STAR,s_,300,300);st=Image.open(art/'star.png').resize((205,205),Image.LANCZOS);k_=Image.eval(st.convert('L'),lambda v:255 if v<246 else 0);o.paste(st,(48,18),k_);o.paste((120,124,128),(0,115),text('STAR ALLIANCE',23,255,0,300,300).convert('L'));out_.append((o,(2940+i*0,TY+i*305)))
 o=Image.new('RGB',(400,110),(204,207,210));o=Image.new('RGB',(400,110),(186,190,194));o.paste(NAVY,(0,0),text('TC-LGA',78,255,0,400,110).convert('L'));out_.append((o,(3690,TY)))
 for o,p in out_:im.paste(o,p)
 for s_ in(-1,1):
  o=Image.new('RGB',(480,330),(196,200,204));t_=text('LGA',190,255,0,480,180).convert('L').crop((0,0,480,180));o.paste((38,52,92),(0,0),t_);o.paste(RED,(20 if s_<0 else 300,185,180 if s_<0 else 460,325));b_=bird.resize((120,120),Image.LANCZOS);o.paste((250,250,250),(40 if s_<0 else 320,195),b_)
  o=o.transpose(Image.FLIP_TOP_BOTTOM if s_<0 else Image.FLIP_LEFT_RIGHT);y0,y1=sorted(((s_*m.radians(152)+m.pi)*vy,(s_*m.radians(173)+m.pi)*vy));w_=round(1.42*UX);im.paste(o.resize((w_,round(y1-y0)),Image.LANCZOS),(round(3.85*UX),round(y0)))
 e=Image.new('RGB',(600,600),RED);b_=bird.resize((570,570),Image.LANCZOS);e.paste((250,250,250),(15,15),b_);im.paste(e,(2320,TY))
 # under the belly: the red emblem ahead of the wheel wells, the title behind it across their doors
 A=np.asarray(im).astype(np.float32).copy();Y=np.arange(FH);a_=(Y+.5)/vy-m.pi;lat=(m.pi-np.abs(a_))*np.sign(a_)*3.02;row=np.where(np.abs(lat)<1.6)[0]
 q4=8;emb=np.asarray(disc.resize((round(2.7*UX*q4/4),)*2,Image.LANCZOS)).astype(np.float32);wd=np.asarray(yazi.resize((round(11.8*UX*2),round(.95*UX*2)),Image.LANCZOS)).astype(np.float32)/255
 for y in row:
  for x in range(round(25.8*UX),round(41.8*UX)):
   acc=np.zeros(3);n_=0
   for dy in(-.25,.25):
    for dx in(-.25,.25):
     d=(x+.5+dx)/UX;l_=lat[y]+dy/UX*(1 if lat[y]<0 else -1);c=A[y,x]
     u,v=(28.65-d)/2.7,(1.35-l_)/2.7
     if (u-.5)**2+(v-.5)**2<.25:c=emb[min(emb.shape[0]-1,int(v*emb.shape[0])),min(emb.shape[1]-1,int(u*emb.shape[1]))]
     u,v=(41.55-d)/11.8,(.475-l_)/.95
     if 0<=u<1 and 0<=v<1:w=wd[int(v*wd.shape[0]),int(u*wd.shape[1])];c=c*(1-w)+np.array((38,48,84))*w
     acc+=c;n_+=1
   A[y,x]=acc/n_
 im=Image.fromarray(np.clip(A,0,255).astype(np.uint8))
 A=np.asarray(im).astype(np.float32);n=r.normal(0,1,(256,256)).astype(np.float32);A[:TY-10]*=(1+np.asarray(Image.fromarray(n).resize((ATLAS,ATLAS),Image.BICUBIC))[...,None]*.004)[:TY-10]
 Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(ART,quality=88,subsampling=0);print(ART,ART.stat().st_size);sys.exit()
# ---------------------------------------------------------------- Blender
GREY=(206,209,212);exec(part_of('import bmesh','# Fuselage; the seam'))
GLOSS=lambda a,k:setattr(a.node_tree.nodes['Principled BSDF'].inputs['Roughness'],'default_value',k)
GLOSS(SKIN,.3);GLOSS(PLAIN,.32);SEE=mat('Window',(34,41,50),.2,.12,emit=(0,0,0));TITAN=mat('Titan',(150,142,132),.85,.34);WHITEP=mat('White',WHITE,.05,.3);REDP=mat('RedP',(200,16,46),.05,.3)
fx,fy=UX,FH/(2*m.pi)
N=72;NB=(1.5,5.4);MB=(31.4,35.2);ds=sorted({*NB,*MB,*[.0,.02,.05,.1,.17,.27,.4,.55,.75,1,1.25],*[1.75+.25*i for i in range(15)],*[5.8+.6*i for i in range(9)],*[11.5+i*1.5 for i in range(24)],*[46.8+i*.75 for i in range(24)],64.7,64.9,65.08,65.18,65.26})
bodyskin=outward(loft('Body',[[(d,*skin(d,-m.pi+2*m.pi*j/N)) for j in range(N+1)] for d in ds],SKIN,False,lambda i,j,p:(ds[i]*fx,j/N*FH),(0,1)))
exec(part_of('def cut(o,test)','def inbay'))
MA=(m.radians(120),m.radians(175))
cut(bodyskin,lambda x,d,h:h<0 and (NB[0]<d<NB[1] and around(x,d,h)>150 or MB[0]<d<MB[1] and 120<around(x,d,h)<175))
def patch(name,mt,s,q,uv=None,o_=.006,k=8,l=None):
 """A sheet on the skin between four (d, angle) corners."""
 l=l or k;g=[]
 for i in range(k+1):
  r=[]
  for j in range(l+1):
   u,v=i/k,j/l;A,Bb,C,D=q;d=(A[0]*(1-u)+Bb[0]*u)*(1-v)+(D[0]*(1-u)+C[0]*u)*v;a=(A[1]*(1-u)+Bb[1]*u)*(1-v)+(D[1]*(1-u)+C[1]*u)*v;r.append((d,*skin(d,s*a,o_)))
  g.append(r)
 o=loft(name,g,mt,False,(lambda i,j,p:uv(i/k,j/l)) if uv else None);b=o.data
 if sum(p.normal.dot(Vector((p.center.x,0,p.center.z+.3)))*p.area for p in b.polygons)<0:b.flip_normals()
 return o
SEAL=mat('Seal',(92,97,102),.1,.5)
for s in(-1,1):
 # the black surround as a sheet of its own, so that its edge stays clean, and a pale seal round each pane
 sheets=[(DARK,.016,[[(d,m.radians(a)) for d,a in [tuple(x*(1-j/8)+y*j/8 for x,y in zip(along(UPPER,i/60),along(LOWER,i/60))) for j in range(9)]] for i in range(60)])]
 for (a,b),(c,e) in PANES:
  def edge(q,w):
   f=lambda i,j:pane(q,i/18,j/8,w+.3*max(0,a-.6)*(i/18)**4)
   return [f(i,0) for i in range(18)]+[f(18,j) for j in range(8)]+[f(i,8) for i in range(18,0,-1)]+[f(0,j) for j in range(8,-1,-1)]
  sheets.append((SEAL,.022,[edge(((a-.006,b+.006),(c-.006,e+.006)),.052),edge(((a,b),(c,e)),.075)]))
 for mt,o_,rows in sheets:
  o=loft('Body',[[(d,*skin(d,s*a,o_)) for d,a in r] for r in rows],mt,False);b=o.data
  if sum(p.normal.dot(Vector((p.center.x,0,p.center.z+.3)))*p.area for p in b.polygons)<0:b.flip_normals()
 for q in PANES:
  g=[[(d,*skin(d,s*a,.022)) for d,a in [pane(q,i/18,j/8,.075+.3*max(0,q[0][0]-.6)*(i/18)**4) for j in range(9)]] for i in range(19)]
  o=loft('Glass',g,GLASS,False);b=o.data
  if sum(p.normal.dot(Vector((p.center.x,0,p.center.z+.3)))*p.area for p in b.polygons)<0:b.flip_normals()
 # cabin windows: a pale frame with the dark pane inside, one every 0.635 m
 d=8.3
 while d<51.3:
  if not any(a-.3<d<b+.3 for a,b in((6.3,7.42),(18.3,19.42),(37.3,38.42),(51.9,53))):
   for mt,w,t,o_ in((PLAIN,.17,.245,.004),(SEE,.125,.19,.008)):
    a0,a1=angle(d,.62+t),angle(d,.62-t);am,ah=(a0+a1)/2,(a1-a0)/2;v=[(d,*skin(d,s*am,o_))]+[(d+w*m.copysign(abs(m.cos(q))**.6,m.cos(q)),*skin(d,s*(am+ah*m.copysign(abs(m.sin(q))**.6,m.sin(q))),o_)) for q in[2*m.pi*(j+.5)/12 for j in range(12)]]
    o=add('Win' if mt is SEE else 'Frame',v,[(0,1+j,1+(j+1)%12) for j in range(12)],mt);face_=sum(p.normal.x*s for p in o.data.polygons)
    if face_<0:o.data.flip_normals()
  d+=.635
 # title and registration, read from left to right on both sides
 U=lambda x,y,w,h:(lambda u,v:(x+((u if s<0 else 1-u))*w,y+v*h))
 for n_,(d0,d1,a0,a1),q in(('Title',TITLE,(0,TY+(290 if s>0 else 0),2300,280)),('Reg',REG,(3340,TY+(100 if s>0 else 0),330,96)),('Star',STAR,(2940,TY+(305 if s>0 else 0),300,300)),('Kind',KIND,(3340,TY+210+(60 if s>0 else 0),380,56))):dm=(d0+d1)/2;lv=lambda d,a:angle(d,skin(dm,a)[1]);patch(n_,SKIN,s,[(d0,a0),(d1,a0),(d1,a1),(d0,a1)] if n_=='Title' else [(d0,lv(d0,a0)),(d1,lv(d1,a0)),(d1,lv(d1,a1)),(d0,lv(d0,a1))],U(*q),.007,20 if n_=='Title' else 8,8)
exec(part_of('def foil(c)','def surface('));exec(part_of('def face(o,want)','taper='));exec(part_of('def cap(y,end)','wy=sorted'))
taper=lambda y:.135 if y<3 else .135-.03*(y-3)/8 if y<11 else .105-.012*min(1,(y-11)/18)
wy=sorted({1.2,2.4,2.98,3.3,3.35,3.8,3.9,4.7,6,7.2,7.3,8.4,9.6,10.4,10.6,10.9,11,11.7,13.2,15.4,15.5,17.5,20,20.3,20.6,22.5,24.4,24.5,26.5,28.4,28.8,28.9,*[upto(.17*i) for i in range(1,int((WAY-.6)/.17))],*[upto(WAY-q) for q in(.6,.45,.33,.23,.15,.09,.05,.02,.005)],HALF})
exec(part_of('movers={}','Z=Vector'));Z=Vector((0,0,1));tipk=lambda y:m.sqrt(max(.004,1-max(0,(way(y)-WAY+.3)/.3)**2))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,wing,lambda y:taper(y)*tipk(y),lambda d,y,z:(d,s*(y-z*m.sin(lean(y))),lift(y)+z*m.cos(lean(y))+.016*(wing(y)[0]+wing(y)[1]-2*d)*max(0,1-y/HALF)),lambda t,y,d:((0 if t else 1980)+flat(y)*WX,WY0+(d-WD)*WX),
  [('Flap1'+k,3.35,10.6,.87,.1),('Flap2'+k,11,20.3,.82,.1),('Aileron1'+k,20.6,24.4,.75,.6),('Aileron2'+k,24.5,28.8,.75,.6)],[('Spoiler1'+k,3.9,7.2,.755,.865),('Spoiler2'+k,7.3,10.4,.755,.865),('Spoiler3'+k,11,15.4,.7,.815),('Spoiler4'+k,15.5,20,.7,.815)],(Z,-Z))
 cutsurface('Stab',[.3,.7,1.3,2.2,3.6,5,6.4,7.6,8.3,8.7,8.8,8.95,9.1,9.2,9.3,9.35,TAIL],stab,lambda y:.1*(1 if y<9 else m.sqrt(max(.004,1-((y-9)/.396)**2))),lambda d,y,z:(d,s*y,1.25+.095*y+z),lambda t,y,d:((SO[0] if t else SO[1])+y*FX,FY0+(d-SD)*FX),[('Elevator'+k,1.3,8.7,.7,.5)],[],(Z,-Z))
# registration on top of the right wing, read from behind
v,uv=[],[]
mid=lambda y:wing(y)[0]+(wing(y)[1]-wing(y)[0])*WREG[2]
_e=(m.atan2(mid(WREG[1])-mid(WREG[0]),WREG[1]-WREG[0]))
for i in range(9):
 for j in range(25):
  a_=(j/24-.5)*(WREG[1]-WREG[0]);b_=(i/8-.5)*WREG[3]*1.45;yc=(WREG[0]+WREG[1])/2;y=yc+a_*m.cos(_e)-b_*m.sin(_e);d=mid(yc)+a_*m.sin(_e)+b_*m.cos(_e);a,b=wing(y);c=(d-a)/(b-a);v.append((d,y,lift(y)+foil(c)[0]*taper(y)*(b-a)+.016*(a+b-2*d)*(1-y/HALF)+.012));uv.append((3690+400*j/24,TY+110*i/8))
o=add('WReg',v,[(i*25+j,i*25+j+1,(i+1)*25+j+1,(i+1)*25+j) for i in range(8) for j in range(24)],SKIN,uv);face(o,Vector((0,0,1)))
fh=[1.6,2.1,2.3,2.6,2.9,3.3,3.7,4.4,5.4,6.6,7.8,9,10.2,10.6,10.9,11.2,11.4,11.5,11.56,TOP]
cutsurface('Fin',fh,fin,lambda h:(.1-.04*max(0,1-(h-2.1)/1.8))*(1 if h<11.3 else m.sqrt(max(.004,1-((h-11.3)/.301)**2))),lambda d,h,z:(d,z,h),lambda t,h,d:((1010 if t else 0)+(d-FD)*FX,FY0+(TOP+.1-h)*FX),[('Rudder',2.6,11.2,.67,.5)],[],(Vector((1,0,0)),Vector((-1,0,0))))
# the emblem on both faces of both upright tips: up is towards the tip, forward is to the leading edge
TIPR=.37;TIPS=3.2
def tipmarks():
 for s in(-1,1):
  for top in(1,0):
   v,uv,f=[],[],[];n,l=9,36
   for i in range(n+1):
    for j in range(l):
     r_=1.035*i/n;q,e=r_*m.cos(j/l*2*m.pi),r_*m.sin(j/l*2*m.pi);y=upto(TIPS+e*TIPR);yc=upto(TIPS);a,b=wing(yc);A,B=wing(y)
     d=a+(b-a)*.565+q*TIPR;z=foil(max(0,min(1,(d-A)/(B-A))))[0 if top else 1]*taper(y)*tipk(y)*(B-A)+(.01 if top else -.01)
     v.append((d,s*(y-z*m.sin(lean(y))),lift(y)+z*m.cos(lean(y))+.016*(A+B-2*d)*max(0,1-y/HALF)));uv.append((2320+600*(.5-q*.475),TY+600*(.5-e*.475)))
     if i:f.append(((i-1)*l+j,(i-1)*l+(j+1)%l,i*l+(j+1)%l,i*l+j))
   o=add('WReg',v,f,SKIN,uv);w_=lean(upto(TIPS));face(o,Vector((0,-s*m.sin(w_),m.cos(w_)))*(1 if top else -1))
tipmarks()
# the emblem on the fin, just proud of its skin and clear of the rudder
half_=lambda d,h:(lambda a,b:foil(max(0,min(1,(d-a)/(b-a)))))(*fin(h))
def finside(d,h,s):a,b=fin(h);u=foil((d-a)/(b-a));T=(.1-.04*max(0,1-(h-2.1)/1.8))*(b-a);return (d,(u[0] if s>0 else u[1])*T+s*.012,h)
for s in(-1,1):
 cx,cy,rr=BADGE
 for c0,c1,own in((.03,.668,0),(.69,.985,1)): # one piece on the fin, one that turns with the rudder
  v,uv=[],[];n,l=26,24 if own<1 else 12
  for i in range(n+1):
   h=cy-rr+2*rr*i/n;a,b=fin(h)
   for j in range(l+1):d=a+(b-a)*(c0+(c1-c0)*j/l);v.append(finside(d,h,s));q=(d-cx)/rr;e=(h-cy)/rr;uv.append((2320+600*(.5-q*.475),TY+600*(.5-e*.475)))
  f=[q for i in range(n) for j in range(l) for q in[(i*(l+1)+j,i*(l+1)+j+1,(i+1)*(l+1)+j+1,(i+1)*(l+1)+j)] if all(abs(uv[z][0]-2620)<=300 for z in q)]
  o=add('Mark',v,f,SKIN,uv);face(o,Vector((s,0,0)))
  if own:
   parts['Mark'].remove(o);r_=movers['Rudder'][0];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);r_.select_set(True);bpy.context.view_layer.objects.active=r_;bpy.ops.object.join()
exec(part_of('def tube(name','# CFM56-2'))
# Rolls-Royce Trent XWB: 3 m fan, long cowl, hot nozzle and plug behind it.
def spun(name,mt,rows,c,n=64,uv=None,inside=False):
 g=[[(d,c[0]+R*m.sin(2*m.pi*j/n),c[1]+R*m.cos(2*m.pi*j/n)-(.05*R if m.cos(2*m.pi*j/n)<0 else 0)*0) for j in range(n+(1 if uv else 0))] for d,R in rows];return outward(loft(name,g,mt,not uv,uv),inside)
fans=[];LINER=mat('Liner',(74,79,84),.2,.6)
for y in(-10.5,10.5):
 z=-2.76;i0=21.97;c=(y,z);nz=lambda rows:[(i0+a,b) for a,b in rows]
 cu=lambda i,j,p:(NX+(p[0]-i0)/5.98*560,FY0+j/64*735)
 spun('Cowl',SKIN,nz([(.27,1.775),(.4,1.82),(.7,1.895),(1.1,1.95),(1.7,1.99),(2.4,2.0),(3.0,1.985)]),c,uv=cu)
 # reverser: the rear cowl slides back and bares the cascade
 k_='L' if y<0 else 'R';spun('Slv',SKIN,nz([(3.0,1.985),(3.2,1.98),(4,1.91),(4.8,1.79),(5.4,1.675),(5.98,1.55)]),c,uv=cu);spun('Slv',DARK,nz([(5.98,1.55),(5.97,1.52),(4.6,1.6),(3.4,1.68)]),c,inside=True);spun('Slv',DARK,nz([(3.4,1.68),(3.0,1.97)]),c)
 bpy.ops.object.select_all(action='DESELECT')
 for q in parts['Slv']:q.select_set(True)
 bpy.context.view_layer.objects.active=parts['Slv'][0];bpy.ops.object.join();o=parts.pop('Slv')[0];o.name=o.data.name='Sleeve'+k_
 spun('Casc',mat('Cascade',(58,62,66),.5,.5),nz([(2.98,1.955),(3.0,1.9),(3.75,1.85)]),c)
 for q in range(8):
  a=2*m.pi*(q+.5)/8;loft('Casc',[[(i0+d,y+R*m.sin(a+e),z+R*m.cos(a+e)) for e in(-.035,.035)] for d,R in((3.0,1.935),(3.75,1.88))],PLAIN,False,smooth=False)
 for q in range(5):spun('Casc',TITAN,nz([(3.05+q*.14,1.9),(3.08+q*.14,1.935),(3.1+q*.14,1.9)]),c)
 spun('Lip',LIP,nz([(.34,1.5),(.16,1.53),(.05,1.585),(0,1.645),(.02,1.7),(.1,1.74),(.27,1.775)]),c);face(parts['Lip'][-1],Vector((0,1,0)))
 spun('Duct',LINER,nz([(.34,1.5),(.8,1.49),(1.5,1.52)]),c,inside=True);spun('Back',DARK,nz([(4.7,1.6),(4.6,1.6),(4.6,1.0)]),c,inside=True)
 spun('Core',TITAN,nz([(4.6,1.12),(5.4,1.17),(6.0,1.12),(6.7,.98),(7.4,.8),(7.42,.77),(6.9,.76)]),c,48);tube('Hot',DARK,nz([(6.95,.78),(6.95,.02)]),c,28,caps=(0,0));tube('Plug',TITAN,nz([(6.9,.56),(7.3,.52),(7.8,.33),(8.25,.08),(8.3,.02)]),c,28,caps=(0,1));tube('Hole',DARK,nz([(1.75,1.52),(1.75,.02)]),c,32,caps=(0,0));face(parts['Hole'][-1],Vector((0,1,0)))
 g=[]
 for d,b,t,w in((1.5,1.94,1.96,.03),(1.9,1.92,2.05,.16),(2.8,1.88,2.17,.26),(4.2,1.75,2.2,.31),(5.6,1.5,2.12,.33),(6.6,1.02,2.05,.33),(7.6,.82,1.85,.31),(9,1.02,1.75,.26),(10.6,1.5,1.72,.16),(11.6,1.6,1.68,.03)):g.append([(i0+d,y-w,z+b),(i0+d,y+w,z+b),(i0+d,y+w,z+t-.07),(i0+d,y+w*.5,z+t),(i0+d,y-w*.5,z+t),(i0+d,y-w,z+t-.07)])
 outward(loft('Pylon',g,PLAIN,True,None,(1,1),smooth=False))
 for e in(-1,1): # strakes
  a=e*.8;p=lambda d,o:(i0+d,y+(1.97+o)*m.sin(a),z+(1.97+o)*m.cos(a));loft('Strake',[[p(1.3,0),p(2.7,0)],[p(2.0,.02),p(2.7,.3)]],PLAIN,False,smooth=False)
 if not fans:
  v,f=[],[]
  for b in range(22): # wide, swept blades
   q0=2*m.pi*b/22;k=len(v)
   for i in range(9):
    t=i/8;R=.36+1.12*t;tw=.38+.72*t;w=.2+.17*t;sw=.1*m.sin(m.pi*t)-.16*t*t
    for e in(-1,-.33,.33,1):o_=e*w;v.append((20+sw*.6+.03*(1-e*e)+o_*m.cos(tw)*1.05,R*m.sin(q0+sw*.35+o_*m.sin(tw)/R),R*m.cos(q0+sw*.35+o_*m.sin(tw)/R)))
    if i:
     for e in range(3):a=k+4*i+e;f.append((a-4,a-3,a+1,a))
  fan=add('Fan0',v,f,FAN);s0=tube('Spin',DARK,[(20-.62,.015),(20-.52,.09),(20-.3,.21),(20-.08,.31),(20.1,.375)],(0,0),32,caps=(1,0))
  sw=[(20-.5+.42*i/14,(.115+.2*i/14)*m.sin(2.4*i/14+e),(.115+.2*i/14)*m.cos(2.4*i/14+e)) for i in range(15) for e in(0,.3)];s1=add('Spin',sw,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(14)],mat('Swirl',(236,238,238),0,.5));s1.data.materials[0].use_backface_culling=False;face(s1,Vector((0,1,0)));fan.data.materials[0].use_backface_culling=False
  for p in fan.data.polygons:p.use_smooth=True
  bpy.ops.object.select_all(action='DESELECT')
  for q in(fan,s0,s1):q.select_set(True)
  bpy.context.view_layer.objects.active=fan;bpy.ops.object.join();parts.pop('Spin');parts.pop('Fan0')
 else:fan=fans[0].copy();bpy.context.collection.objects.link(fan)
 fans.append(fan);fan.name='Fan%d'%len(fans);fan.location=(y,-(i0+1.3-20),z)
# belly fairing: the skin itself, swelling round the wing box and the wheel bay
ez=lambda t:(lambda q:q*q*(3-2*q))(max(0,min(1,t)));F0,F1=19.5,42.8;K=68
sd=sorted({*MB,*[F0+(F1-F0)*i/46 for i in range(47) if min(abs(F0+(F1-F0)*i/46-k) for k in MB)>.12]});sa=[m.radians(95+2.5*j) for j in range(K+1)]
swell=lambda d,a:-.012+.55*ez((d-F0)/6)*ez((F1-d)/8.5)*ez((min(a,2*m.pi-a)-1.62)/.6)
# Two halves that meet on the keel: the paint has its own edge there.
for h_ in(0,1):
 A=[a for a in sa if (a<=m.pi+1e-6 if h_==0 else a>=m.pi-1e-6)]
 o=loft('Fairing',[[(d,*skin(d,a,swell(d,a))) for a in A] for d in sd],SKIN,False,lambda i,j,p:(sd[i]*fx,FH*(min(.9994,(A[j]+m.pi)/(2*m.pi)) if h_==0 else max(.0006,(A[j]-m.pi)/(2*m.pi)))));face(o,Vector((0,0,-1)))
 cut(o,lambda x,d,h:MB[0]<d<MB[1] and (lambda q:MA[0]<q<MA[1])(m.atan2(abs(x)/body(d,3),(h-body(d,4))/(body(d,4)-body(d,2)))))
exec((here/'airbus_gear.py').read_text())
for s in(-1,1):
 for y,L,R,w0 in((7.86,4.9,.36,.87),(12.75,4.3,.31,.82),(17.02,3.6,.26,.82)): # flap track fairings
  a,e=wing(y);zz=lift(y)-.42-.02*(e-a)*.5;b0=e-L+.95;part='Flap%d%s'%(1 if y<10.8 else 2,'LR'[s>0]);carry(part,[(b0+L*q,R*r_) for q,r_ in((0,.06),(.08,.45),(.25,.85),(.45,1),(.65,.9),(.85,.5),(1,.06))],(s*y,zz),a+(e-a)*w0-.35,PLAIN)
exec(part_of('def blade(d','for d in(6.2'))
for d,H in((8.8,.42),(15.5,.42),(27,.42),(40.5,.42)):blade(d,0,3.03,H,.5)
for d,H in((9.6,.4),(16.4,.4),(45,.4)):blade(d,0,body(d,2)+.02,H,.5,-1)
tube('Dome',WHITEP,[(44+d,r) for d,r in((0,.03),(.25,.2),(.8,.36),(1.7,.42),(2.6,.36),(3.3,.18),(3.6,.03))],(0,2.95),24)
rod('Ball',REDP,(24.5,0,3.02),(24.5,0,3.16),.1,.07,14);rod('Ball',REDP,(25,0,-3.5),(25,0,-3.68),.1,.07,14)
for s in(-1,1):
 for q in(82,93,111,122):a_=s*m.radians(q);p=skin(1.92,a_,-.01);e=skin(1.88,a_,.1);rod('Probe',STEEL,(1.92,*p),(1.92,*skin(1.92,a_,.012)),.06,.055);rod('Probe',STEEL,(1.92,*p),(1.88,*e),.022,.016);rod('Probe',STEEL,(1.88,*e),(1.7,*e),.016,.01)
tube('Apu',DARK,[(65.22,.13),(64.95,.12),(64.95,.01)],(0,1.28),20,caps=(0,0));tube('Apu',STEEL,[(65.1,.2),(65.34,.165),(65.34,.14),(65.1,.13)],(0,1.28),20,caps=(0,0))
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'a350.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
