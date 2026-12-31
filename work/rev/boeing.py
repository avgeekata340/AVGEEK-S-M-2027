"""Turkish Airlines Boeing 777-300ER (TC-JJR). Blender 4.3 (bpy).
  python3 boeing.py            paints texture/b777.jpg
  <python with bpy> boeing.py  builds konya/b777.glb
Shares its tools with tanker.py and airbus.py. Measured on the vector drawing in Boeing's
airport planning document D6-58329-2: 73.86 m long, span 64.8 m, 18.5 m high; paint from
photographs of TC-JJR. d = metres aft of the nose, x = to the right, h = above the middle
of the fuselage (5.55 m above the ground); origin at d=20."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'b777.jpg'
SRC=(here/'tanker.py').read_text()
def part_of(a,b):i=SRC.index(a);return SRC[i:SRC.index(b,i)]
#   d     top   bottom half width  widest at
BODY=[(0,-.575,-.605,.02,-.59),(.012,-.51,-.67,.09,-.59),(.05,-.46,-.72,.16,-.59),(.1,-.36,-.81,.26,-.58),(.2,-.21,-.98,.39,-.58),(.35,-.05,-1.14,.53,-.57),(.6,.13,-1.33,.71,-.55),(1,.38,-1.56,.93,-.52),(1.35,.58,-1.71,1.12,-.48),(1.7,.87,-1.86,1.29,-.42),
 (2.02,1.19,-1.98,1.42,-.36),(2.5,1.48,-2.14,1.63,-.3),(3,1.71,-2.3,1.83,-.25),(3.5,1.93,-2.42,2.01,-.21),(4,2.11,-2.53,2.18,-.18),(5,2.38,-2.76,2.45,-.13),(6,2.6,-2.92,2.69,-.09),(7,2.77,-3.02,2.88,-.06),(8,2.92,-3.07,3.03,-.03),(9.2,3.05,-3.1,3.09,0),(10.5,3.1,-3.1,3.1,0),
 (54,3.1,-3.1,3.1,0),(56,3.09,-3.04,3.1,.02),(57,3.08,-2.91,3.07,.07),(58,3.06,-2.74,2.99,.14),(60,3,-2.33,2.76,.3),(62,2.92,-1.88,2.46,.48),(64,2.78,-1.42,2.1,.66),(66,2.59,-.99,1.7,.82),(68,2.39,-.55,1.26,.96),(70,2.21,-.1,.82,1.1),(71,2.13,.13,.57,1.17),(72,2.07,.36,.32,1.24),(72.6,2.03,.48,.18,1.27),(73,1.98,.58,.08,1.29),(73.08,1.9,.68,.03,1.29)]
exec(part_of('_c={}','# Wing in plan'))
def pinch(d):
 for (a,p),(b,q) in zip(PINCH,PINCH[1:]):
  if d<=b:t=(d-a)/(b-a);t=t*t*(3-2*t);return p+(q-p)*t
 return 0
PINCH=[(0,0),(1,.08),(1.8,.2),(2.4,.14),(3.1,.05),(5,0)]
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
HALF=32.4
WLE=table([(2.4,26.42),(4,27.54),(10,31.7),(20,38.6),(29,44.68),(30.7,45.86),(31.15,46.2),(31.5,46.62),(31.9,47.3),(32.15,47.8),(32.3,48.15),(HALF,48.5)])
WTE=table([(2.4,40.2),(8.2,40.22),(9,40.27),(10,40.42),(11,40.62),(12,40.94),(20,43.66),(24,45.02),(28,46.5),(30,47.5),(31,48.1),(31.6,48.5),(32.1,48.86),(HALF,49.05)])
def wing(y):return WLE(y),WTE(y)
# Height of the wing: the front view of the drawing, with a third of the bend it takes in flight.
_lift=[(2.4,-1.74),(3.14,-1.6),(5.42,-1.2),(8.5,-.72),(11.65,-.29),(18,.44),(25,1.24),(HALF,2.1)]
def lift(y):
 t=max(0,(y-3)/29.4);k=0
 while k<len(_lift)-2 and y>_lift[k+1][0]:k+=1
 (a,p),(b,q)=_lift[k:k+2];g=lambda n:(lambda u,v:(v[1]-u[1])/(v[0]-u[0]))(_lift[max(0,n-1)],_lift[min(len(_lift)-1,n+1)]);h=b-a;u=max(-.5,(y-a)/h)
 return (2*u**3-3*u*u+1)*p+(u**3-2*u*u+u)*h*g(k)+(3*u*u-2*u**3)*q+(u**3-u*u)*h*g(k+1)+.55*t**2.2
def lean(y):return 0
def flat(y):return y
TAIL=10.77
SLE=table([(.3,63.03),(10,70.93),(10.35,71.27),(10.55,71.55),(10.69,71.85),(TAIL,72.3)])
def stab(y):return SLE(y),71.42+.38*(y-4)
def fin(h):
 le=62.43+.985*(h-4.2)
 if h<4.4:le-=2.55*((4.4-max(h,2.6))/1.4)**3.4
 if h>12.2:le+=1.1*((h-12.2)/.65)**2.6
 return le,69.9+.393*(h-4.2)
TOP=12.85
# Flight deck windows from the side and front view of the drawing: four corners each as (station, height),
# clockwise from the upper front one; the front pane begins beside the centre post at x=.1.
def turnto(d,z):return min((abs(skin(d,m.radians(q/8))[1]-z),q/8) for q in range(0,1200))[1]
def atx(x,z):
 a,b=1.,4.
 for _ in range(30):
  c=(a+b)/2;q=skin(c,0)[1]
  if q<z or skin(c,m.radians(turnto(c,z)))[0]<x:a=c
  else:b=c
 return b,turnto(b,z)
_q=lambda d,z:(d,turnto(d,z))
PANES=[(atx(.09,.93),_q(2.04,.97),_q(1.78,.49),atx(.09,.5)),(_q(2.15,.97),_q(2.53,.96),_q(2.37,.34),_q(1.89,.47)),(_q(2.64,.955),_q(3.03,.9),_q(2.98,.4),_q(2.49,.35))]
def pane(q,u,v,rim=0):
 U,V=(2*u-1)*(1-rim),(2*v-1)*(1-rim*1.3);f=max(abs(U),abs(V))/max(1e-6,(abs(U)**7+abs(V)**7)**(1/7));u,v=(1+U*f)/2,(1+V*f)/2 # round corners
 A,Bb,C,D=q;return tuple(((A[e]*(1-u)+Bb[e]*u)*(1-v)+(D[e]*(1-u)+C[e]*u)*v)*(m.pi/180 if e else 1) for e in(0,1))
# Lettering measured on photographs of TC-JJR: title from behind the first door to d=25.7, the flag after it.
_b=angle(12,.8);TITLE=(8.6,27.6,_b-1.52/3.1,_b+.13/3.1);REG=(61.0,62.9,angle(62,1.75),angle(62,1.2));STAR=(4.55,5.67,angle(5,1.3),angle(5,.18));KIND=(55.4,58.4,angle(57,-.1),angle(57,-.5));NAME=(4.2,5.7,angle(5,-.42),angle(5,-.7))
WREG=(17.6,22.8,.41,1.0);BADGE=(66.62,5.08,3.24)
ATLAS=4096;UX=55;FH=1152;WX=60;WY0=1180;WD=26.3;FX=62;FY0=2720;FD=58.0;SO=(2030,2740);SD=62.9;NX=3480;TY=3470
WHITE=(243,244,245);LOW=(172,178,182);RED=(201,0,25);NAVY=(33,56,134)
try:import bpy
except ImportError:bpy=None
if bpy is None:
 import numpy as np
 from PIL import Image,ImageDraw,ImageFont,ImageFilter
 r=np.random.default_rng(777);K=2;im=Image.new('RGB',(ATLAS*K,ATLAS*K),WHITE);g=ImageDraw.Draw(im);vy=FH/(2*m.pi);P=lambda d,a:(d*UX*K,(a+m.pi)*vy*K)
 line=(214,217,220);faint=(228,230,232);edge=(120,126,132)
 font=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',s)
 # grey belly: a low straight edge that rounds off ahead of the tail
 seam=lambda d:-1.8-.7*max(0,(4.2-d)/2)**2 if d<4.2 else -1.8 if d<54 else -1.8-.36*((d-54)/7)**3
 for s in(-1,1):
  D=[2.2+i*.05 for i in range(24)]+[3.4+i*.25 for i in range(234)];t=[P(d,s*angle(d,min(body(d,1)-.02,max(body(d,2),seam(d))))) for d in D];g.polygon(t+[P(D[-1],s*m.pi),P(D[0],s*m.pi)],fill=LOW)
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
  x,y=q[0]-60,q[1]-175;u=.99*x-.144*y;v=-.144*x-.99*y;d=52.6-u/79*1.12;return P(d,s*max(0,angle(d,1.3)-(v/79*1.16+.12)/3.1))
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
 rings=[1.1,5.7,9.7,15.2,20.8,26.2,31.4,40.6,45,49.6,54.6,59.0,62.2,65.4,69.5]
 for d in rings:g.line([P(d,-m.pi),P(d,m.pi)],fill=line,width=2)
 for s in(-1,1):
  for a in(.75,1.62,2.45):g.line([P(5.7,s*a),P(62.2,s*a)],fill=faint,width=2)
 def door(s,d0,d1,h0,h1,w=5,c=edge):
  e=[(d0,h0),(d1,h0),(d1,h1),(d0,h1)];t=[]
  for i,(u,v) in enumerate(e): # level sides, rounded corners
   n,b=e[(i+1)%4],e[i-1];z=lambda o,l:(u+(o[0]-u)*l/max(.01,m.hypot(o[0]-u,o[1]-v)),v+(o[1]-v)*l/max(.01,m.hypot(o[0]-u,o[1]-v)));t+=[z(b,.17),z(b,.05),z(n,.05),z(n,.17)]+[tuple(z(n,.17)[k]+(z((n[0],n[1]),m.hypot(n[0]-u,n[1]-v)-.17)[k]-z(n,.17)[k])*q/6 for k in(0,1)) for q in range(1,6)]
  t=[P(d,s*angle(d,h)) for d,h in t];g.line(t+t[:2],fill=c,width=w,joint='curve');p,q=t[0],t[1];return p,q
 for s in(-1,1):
  for d0 in(6.2,16.53,32.38,45.92,59.13):
   door(s,d0,d0+1.07,-.6,1.28);mid=P(d0+.54,s*angle(d0,.5));g.rounded_rectangle([mid[0]-12,mid[1]-16,mid[0]+12,mid[1]+16],9,fill=(26,30,36))
 door(1,10.4,13.1,-2.45,-.75,4);door(1,50.4,52.3,-2.4,-.7,4);door(1,56.0,56.9,-2.1,-1.0,4)
 for d in(14.6,15.3,16.0):x_,y_=P(d,-angle(d,-2.05));g.ellipse([x_-11,y_-11,x_+11,y_+11],fill=(92,96,100))
 for s in(-1,1):
  for d in(6.5,16.8):x_,y_=P(d,s*angle(d,-.95));g.rectangle([x_,y_-6,x_+44,y_+6],outline=(206,96,96),width=2)
 # wing: grey box, light edges, control surface gaps
 for k,ox in enumerate((0,1980)):
  at=lambda y,c:((ox+flat(y)*WX)*K,(WY0+(wing(y)[0]+(wing(y)[1]-wing(y)[0])*c-WD)*WX)*K)
  ys=[2.5,3.3,4.7,7.2,10.4,13.2,16.6,20.4,24.4,28.9,31]
  strip=lambda c0,c1,col,Y=ys:g.polygon([at(y,c0) for y in Y]+[at(y,c1) for y in Y[::-1]],fill=col)
  g.rectangle([ox*K,WY0*K,(ox+1970)*K,(WY0+1530)*K],fill=(202,205,208));strip(.16,.72,(186,190,194) if not k else (204,207,210))
  for c in(.16,.42,.72):g.line([at(y,c) for y in ys],fill=(172,176,180),width=3)
  for y in(6,8.6,11.5,14,16.6,19,21.6,24.4,27,29.4):g.line([at(y,.16),at(y,.72)],fill=(180,184,188),width=2)
  for y0,y1 in((4.2,8.4),(10.9,14),(14.1,17.4),(17.5,20.9),(21,24.4),(24.5,27.9),(28,30.6)):
   if not k:Y=[y0+(y1-y0)*i/6 for i in range(7)];g.line([at(y0,0)]+[at(y,.1 if y>6 else .08) for y in Y]+[at(y1,0)],fill=(150,155,160),width=4)
  if k:
   for y in(5,7.2,9,12,14,16,18,20.5,23,25.5):x,yy=at(y,.4);g.ellipse([x-34,yy-17,x+34,yy+17],outline=(176,180,184),width=3)
 for ox in(0,1010):
  F=lambda d,h:((ox+(d-FD)*FX)*K,(FY0+(TOP+.1-h)*FX)*K);g.rectangle([ox*K,FY0*K,(ox+1005)*K,(FY0+735)*K],fill=RED)
  R=lambda h,c:fin(h)[0]+(fin(h)[1]-fin(h)[0])*c;dk=(168,12,36)
  e=Image.open(ART.parent/'thy'/'kus.png').transpose(Image.FLIP_LEFT_RIGHT);n_=round(2*BADGE[2]*FX*K);x_,y_=F(BADGE[0],BADGE[1]);im.paste((250,250,250),(round(x_-n_/2),round(y_-n_/2)),e.resize((n_,n_),Image.LANCZOS))
  g.line([F(R(3.4,1),3.4),F(R(3.4,.69),3.4),F(R(12.3,.68),12.3),F(R(12.3,1),12.3)],fill=dk,width=5)
 for ox in SO:
  S=lambda y,c:((ox+y*FX)*K,(FY0+(stab(y)[0]+(stab(y)[1]-stab(y)[0])*c-SD)*FX)*K);g.rectangle([ox*K,FY0*K,(ox+700)*K,(FY0+735)*K],fill=(222,225,228))
  g.line([S(1.7,1),S(1.7,.7),S(10.1,.7),S(10.1,1)],fill=(150,155,160),width=5)
  for c in(.14,.42):g.line([S(.8,c),S(10.2,c)],fill=(200,204,208),width=2)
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
  o=bare(*TITLE,s_,2300,280);kx=2300/(TITLE[1]-TITLE[0]);ky=280/1.65;at_=lambda d:round((d-TITLE[0])*kx) if s_<0 else round((TITLE[1]-d)*kx)
  w,h=round(16.7*kx),round(1.24*ky);o.paste(NAVY,(min(at_(8.95),at_(25.65)),round(280-.13*ky-h)),yazi.resize((w,h),Image.LANCZOS))
  # the flag stands behind the last letter on the left, ahead of the first on the right
  f=flag(round(.85*kx));f=f.resize((f.width,round(.567*ky)),Image.LANCZOS);o.paste(f,(min(at_(26.3),at_(27.15)),round(280-.13*ky-f.height)));out_.append((o,(0,TY+i*290)))
  for txt,box,sz,W_,H_,pos in(('TC-JJR',REG,64,330,96,(3340,TY+i*100)),('BOEING 777-300ER',KIND,30,380,56,(3340,TY+210+i*60)),('ERCİYES',NAME,30,240,44,(3740,TY+130+i*50))):
   o=bare(*box,s_,W_,H_);o.paste(NAVY,(0,0),text(txt,sz,255,0,W_,H_).convert('L'));out_.append((o,pos))
  o=bare(*STAR,s_,300,300);st=Image.open(art/'star.png').resize((205,205),Image.LANCZOS);k_=Image.eval(st.convert('L'),lambda v:255 if v<246 else 0);o.paste(st,(48,18),k_);o.paste((120,124,128),(0,115),text('STAR ALLIANCE',23,255,0,300,300).convert('L'));out_.append((o,(2940+i*0,TY+i*305)))
 wx=lambda x0:tuple(int(np.median(np.asarray(im.crop((round(x0+22*WX),round(WY0+(42-WD)*WX),round(x0+24*WX),round(WY0+(43-WD)*WX))))[...,k])) for k in range(3));o=Image.new('RGB',(400,110),tuple(round(c*.962) for c in wx(1980)));o.paste(NAVY,(0,0),text('TC-JJR',78,255,0,400,110).convert('L'));out_.append((o,(3690,TY)))
 for o,p in out_:im.paste(o,p)
 for s_ in(-1,1):
  o=Image.new('RGB',(480,330),im.getpixel((round(5.8*UX),8)));t_=text('JJR',190,255,0,480,180).convert('L').crop((0,0,480,180));o.paste((38,52,92),(0,0),t_);o.paste(RED,(20 if s_<0 else 300,185,180 if s_<0 else 460,325));b_=bird.resize((120,120),Image.LANCZOS);o.paste((250,250,250),(40 if s_<0 else 320,195),b_)
  o=o.transpose(Image.FLIP_TOP_BOTTOM if s_<0 else Image.FLIP_LEFT_RIGHT);y0,y1=sorted(((s_*m.radians(152)+m.pi)*vy,(s_*m.radians(173)+m.pi)*vy));w_=round(1.42*UX);im.paste(o.resize((w_,round(y1-y0)),Image.LANCZOS),(round(5.12*UX),round(y0)))
 e=Image.new('RGB',(600,600),RED);b_=bird.resize((570,570),Image.LANCZOS);e.paste((250,250,250),(15,15),b_);im.paste(e,(2320,TY))
 # under the belly: the red emblem ahead of the wheel wells, the title behind it across their doors
 A=np.asarray(im).astype(np.float32).copy();Y=np.arange(FH);a_=(Y+.5)/vy-m.pi;lat=(m.pi-np.abs(a_))*np.sign(a_)*3.1;row=np.where(np.abs(lat)<1.95)[0]
 q4=8;emb=np.asarray(disc.resize((round(3.8*UX*q4/4),)*2,Image.LANCZOS)).astype(np.float32);wd=np.asarray(yazi.resize((round(14.4*UX*2),round(1.4*UX*2)),Image.LANCZOS)).astype(np.float32)/255
 for y in row:
  for x in range(round(28.0*UX),round(47.2*UX)):
   acc=np.zeros(3);n_=0
   for dy in(-.25,.25):
    for dx in(-.25,.25):
     d=(x+.5+dx)/UX;l_=lat[y]+dy/UX*(1 if lat[y]<0 else -1);c=A[y,x]
     u,v=(31.9-d)/3.8,(1.9-l_)/3.8
     if (u-.5)**2+(v-.5)**2<.25:c=emb[min(emb.shape[0]-1,int(v*emb.shape[0])),min(emb.shape[1]-1,int(u*emb.shape[1]))]
     u,v=(46.9-d)/14.4,(.7-l_)/1.4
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
N=72;NB=(2.76,6.66);MB=(34.9,39.35);ds=sorted({*NB,*MB,*[.0,.012,.03,.06,.1,.17,.27,.4,.55,.75,1],*[1.1+.075*i for i in range(28)],*[3.35+.25*i for i in range(9)],*[5.8+.6*i for i in range(9)],*[11.5+i*1.5 for i in range(29)],*[54.5+i*.75 for i in range(24)],72.3,72.6,72.85,73,73.08})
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
 # a dark seal round each pane, a grey frame outside it
 for q in PANES:
  cx_=[sum(p[e] for p in q)/4 for e in(0,1)];big=lambda k:tuple(tuple(c+(p[e]-c)*k for e,c in enumerate(cx_)) for p in q)
  for mt,o_,p_ in((SEAL,.014,big(1.13)),(DARK,.019,big(1.04)),(GLASS,.024,big(.94))):
   o=loft('Glass' if mt is GLASS else 'Body',[[(d,*skin(d,s*a,o_)) for d,a in [pane(p_,i/20,j/12) for j in range(13)]] for i in range(21)],mt,False);b=o.data
   if sum(p.normal.dot(Vector((p.center.x,0,p.center.z+.3)))*p.area for p in b.polygons)<0:b.flip_normals()
 # cabin windows: a pale frame with the dark pane inside, one every 0.533 m
 d=8.0
 while d<58.4:
  if not any(a-.3<d<b+.3 for a,b in((6.2,7.27),(16.53,17.6),(32.38,33.45),(45.92,46.99),(59.13,60.2))):
   for mt,w,t,o_ in((PLAIN,.17,.24,.004),(SEE,.125,.185,.008)):
    a0,a1=angle(d,.43+t),angle(d,.43-t);am,ah=(a0+a1)/2,(a1-a0)/2;v=[(d,*skin(d,s*am,o_))]+[(d+w*m.copysign(abs(m.cos(q))**.6,m.cos(q)),*skin(d,s*(am+ah*m.copysign(abs(m.sin(q))**.6,m.sin(q))),o_)) for q in[2*m.pi*(j+.5)/12 for j in range(12)]]
    o=add('Win' if mt is SEE else 'Frame',v,[(0,1+j,1+(j+1)%12) for j in range(12)],mt);face_=sum(p.normal.x*s for p in o.data.polygons)
    if face_<0:o.data.flip_normals()
  d+=.533
 # title and registration, read from left to right on both sides
 U=lambda x,y,w,h:(lambda u,v:(x+((u if s<0 else 1-u))*w,y+v*h))
 for n_,(d0,d1,a0,a1),q in(('Title',TITLE,(0,TY+(290 if s>0 else 0),2300,280)),('Reg',REG,(3340,TY+(100 if s>0 else 0),330,96)),('Star',STAR,(2940,TY+(305 if s>0 else 0),300,300)),('Kind',KIND,(3340,TY+210+(60 if s>0 else 0),380,56)),('Name',NAME,(3740,TY+130+(50 if s>0 else 0),240,44))):dm=(d0+d1)/2;lv=lambda d,a:angle(d,skin(dm,a)[1]);patch(n_,SKIN,s,[(d0,a0),(d1,a0),(d1,a1),(d0,a1)] if n_=='Title' else [(d0,lv(d0,a0)),(d1,lv(d1,a0)),(d1,lv(d1,a1)),(d0,lv(d0,a1))],U(*q),.007,20 if n_=='Title' else 8,8)
exec(part_of('def foil(c)','def surface('));exec(part_of('def face(o,want)','taper='));exec(part_of('def cap(y,end)','wy=sorted'))
taper=lambda y:.14 if y<3 else .14-.03*(y-3)/8 if y<11 else .11-.018*min(1,(y-11)/18)
wy=sorted({1.2,2.4,3.1,3.35,3.9,4.7,5.5,6.1,6.2,7.2,8.2,8.3,8.5,9.3,10.2,10.4,11,12,13.2,15.6,15.7,17.5,19,20.5,22.6,22.9,24.4,26.5,28.4,29.3,30,30.7,31.15,31.5,31.9,32.1,32.2,32.28,32.34,32.38,HALF})
exec(part_of('movers={}','Z=Vector'));Z=Vector((0,0,1));tipk=lambda y:m.sqrt(max(.004,1-max(0,(y-31.9)/.501)**2))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,wing,lambda y:taper(y)*tipk(y),lambda d,y,z:(d,s*(y-z*m.sin(lean(y))),lift(y)+z*m.cos(lean(y))+.016*(wing(y)[0]+wing(y)[1]-2*d)*max(0,1-y/HALF)),lambda t,y,d:((0 if t else 1980)+flat(y)*WX,WY0+(d-WD)*WX),
  [('Flap1'+k,3.35,8.3,.8,.1),('Aileron1'+k,8.5,10.2,.78,.6),('Flap2'+k,10.4,22.6,.78,.1),('Aileron2'+k,22.9,29.3,.76,.6)],[('Spoiler1'+k,3.9,6.1,.7,.79),('Spoiler2'+k,6.2,8.2,.7,.79),('Spoiler3'+k,11,15.6,.67,.77),('Spoiler4'+k,15.7,20.5,.67,.77)],(Z,-Z))
 cutsurface('Stab',[.3,.9,1.7,2.6,3.8,5.2,6.8,8.3,9.4,10,10.1,10.35,10.55,10.62,10.69,10.73,TAIL],stab,lambda y:.1*(1 if y<10.4 else m.sqrt(max(.004,1-((y-10.4)/.371)**2))),lambda d,y,z:(d,s*y,1.0+.105*y+z),lambda t,y,d:((SO[0] if t else SO[1])+y*FX,FY0+(d-SD)*FX),[('Elevator'+k,1.7,10.1,.7,.5)],[],(Z,-Z))
# registration on top of the right wing and under the left one, both read with the nose up
mid=lambda y:wing(y)[0]+(wing(y)[1]-wing(y)[0])*WREG[2]
for s,(y0,y1) in((1,WREG[:2]),(-1,(21.6,26.4))):
 v,uv=[],[];_e=m.atan2(mid(y1)-mid(y0),y1-y0);yc=(y0+y1)/2
 for i in range(9):
  for j in range(25):
   a_=(j/24-.5)*(y1-y0);b_=(i/8-.5)*WREG[3]*1.4;y=yc+a_*m.cos(_e)-b_*m.sin(_e);d=mid(yc)+a_*m.sin(_e)+b_*m.cos(_e);a,b=wing(y);c=(d-a)/(b-a)
   v.append((d,s*y,lift(y)+foil(c)[0 if s>0 else 1]*taper(y)*(b-a)+.016*(a+b-2*d)*(1-y/HALF)+s*.012));uv.append((3690+400*j/24,TY+110*i/8))
 o=add('WReg',v,[(i*25+j,i*25+j+1,(i+1)*25+j+1,(i+1)*25+j) for i in range(8) for j in range(24)],SKIN,uv);face(o,Vector((0,0,s)))
thick=lambda h:.1-.045*max(0,1-(h-2.9)/2)
fh=[2.15,2.4,2.62,2.9,3.1,3.4,3.7,4.0,4.4,5.4,6.6,7.8,9,10.2,11.2,11.9,12.2,12.3,12.5,12.65,12.75,12.81,TOP]
cutsurface('Fin',fh,fin,lambda h:thick(h)*(1 if h<12.5 else m.sqrt(max(.004,1-((h-12.5)/.351)**2))),lambda d,h,z:(d,z,h),lambda t,h,d:((1010 if t else 0)+(d-FD)*FX,FY0+(TOP+.1-h)*FX),[('Rudder',3.4,12.3,.685,.5)],[],(Vector((1,0,0)),Vector((-1,0,0))))
# the emblem on the fin, just proud of its skin and clear of the rudder
half_=lambda d,h:(lambda a,b:foil(max(0,min(1,(d-a)/(b-a)))))(*fin(h))
def finside(d,h,s):a,b=fin(h);u=foil((d-a)/(b-a));T=thick(h)*(b-a);return (d,(u[0] if s>0 else u[1])*T+s*.012,h)
for s in(-1,1):
 cx,cy,rr=BADGE
 for c0,c1,own,h0,h1 in((.03,.683,0,2.2,20),(.683,.985,0,2.2,3.36),(.705,.985,1,3.44,20)): # on the fin, behind it under the rudder, and one that turns with the rudder
  v,uv=[],[];n,l=26,24 if own<1 else 12
  for i in range(n+1):
   lo=max(h0,cy-rr);h=lo+(min(h1,cy+rr)-lo)*i/n;a,b=fin(h)
   for j in range(l+1):d=a+(b-a)*(c0+(c1-c0)*j/l);v.append(finside(d,h,s));q=(d-cx)/rr;e=(h-cy)/rr;uv.append((2320+600*(.5-q*.475),TY+600*(.5-e*.475)))
  f=[q for i in range(n) for j in range(l) for q in[(i*(l+1)+j,i*(l+1)+j+1,(i+1)*(l+1)+j+1,(i+1)*(l+1)+j)] if all(abs(uv[z][0]-2620)<=300 for z in q)]
  o=add('Mark',v,f,SKIN,uv);face(o,Vector((s,0,0)))
  if own:
   parts['Mark'].remove(o);r_=movers['Rudder'][0];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);r_.select_set(True);bpy.context.view_layer.objects.active=r_;bpy.ops.object.join()
exec(part_of('def tube(name','# CFM56-2'))
# GE90-115B: 3.25 m fan with 22 dark, curved blades, the largest cowl of any airliner, titanium nozzle and plug.
def spun(name,mt,rows,c,n=64,uv=None,inside=False):
 g=[[(d,c[0]+R*m.sin(2*m.pi*j/n),c[1]+R*m.cos(2*m.pi*j/n)-(.05*R if m.cos(2*m.pi*j/n)<0 else 0)*0) for j in range(n+(1 if uv else 0))] for d,R in rows];return outward(loft(name,g,mt,not uv,uv),inside)
fans=[];LINER=mat('Liner',(74,79,84),.2,.6)
for y in(-9.61,9.61):
 z=-2.72;i0=25.76;c=(y,z);nz=lambda rows:[(i0+a*.87,b) for a,b in rows]
 cu=lambda i,j,p:(NX+(p[0]-i0)/5.21*560,FY0+j/64*735)
 spun('Cowl',SKIN,nz([(.27,1.865),(.4,1.885),(.7,1.93),(1.1,1.96),(1.7,1.98),(2.4,1.98),(3.0,1.965)]),c,uv=cu)
 # reverser: the rear cowl slides back and bares the cascade
 k_='L' if y<0 else 'R';spun('Slv',SKIN,nz([(3.0,1.965),(3.2,1.96),(4,1.91),(4.8,1.83),(5.4,1.75),(5.98,1.66)]),c,uv=cu);spun('Slv',DARK,nz([(5.98,1.66),(5.97,1.63),(4.6,1.68),(3.4,1.7)]),c,inside=True);spun('Slv',DARK,nz([(3.4,1.7),(3.0,1.95)]),c)
 bpy.ops.object.select_all(action='DESELECT')
 for q in parts['Slv']:q.select_set(True)
 bpy.context.view_layer.objects.active=parts['Slv'][0];bpy.ops.object.join();o=parts.pop('Slv')[0];o.name=o.data.name='Sleeve'+k_
 spun('Casc',mat('Cascade',(58,62,66),.5,.5),nz([(2.98,1.94),(3.0,1.88),(3.75,1.84)]),c)
 for q in range(8):
  a=2*m.pi*(q+.5)/8;loft('Casc',[[(i0+d,y+R*m.sin(a+e),z+R*m.cos(a+e)) for e in(-.035,.035)] for d,R in((3.0,1.935),(3.75,1.88))],PLAIN,False,smooth=False)
 for q in range(5):spun('Casc',TITAN,nz([(3.05+q*.14,1.9),(3.08+q*.14,1.935),(3.1+q*.14,1.9)]),c)
 spun('Lip',LIP,nz([(.38,1.62),(.18,1.65),(.05,1.7),(0,1.75),(.02,1.8),(.1,1.835),(.27,1.865)]),c);face(parts['Lip'][-1],Vector((0,1,0)))
 spun('Duct',LINER,nz([(.38,1.62),(.8,1.61),(1.5,1.64)]),c,inside=True);spun('Back',DARK,nz([(4.7,1.6),(4.6,1.6),(4.6,1.0)]),c,inside=True)
 spun('Core',TITAN,nz([(4.6,1.12),(5.4,1.17),(6.0,1.12),(6.7,.98),(7.4,.8),(7.42,.77),(6.9,.76)]),c,48);tube('Hot',DARK,nz([(6.95,.78),(6.95,.02)]),c,28,caps=(0,0));tube('Plug',TITAN,nz([(6.9,.56),(7.3,.52),(7.8,.33),(8.25,.08),(8.3,.02)]),c,28,caps=(0,1));tube('Hole',DARK,nz([(1.95,1.64),(1.95,.02)]),c,32,caps=(0,0));face(parts['Hole'][-1],Vector((0,1,0)))
 g=[]
 for d,b,t,w in((1.5,1.94,1.96,.03),(1.9,1.92,2.05,.16),(2.8,1.88,2.17,.26),(4.2,1.75,2.2,.31),(5.6,1.5,2.12,.33),(6.6,1.02,2.05,.33),(7.6,.82,1.85,.31),(9,1.02,1.75,.26),(10.6,1.5,1.72,.16),(11.6,1.6,1.68,.03)):g.append([(i0+d,y-w,z+b),(i0+d,y+w,z+b),(i0+d,y+w,z+t-.07),(i0+d,y+w*.5,z+t),(i0+d,y-w*.5,z+t),(i0+d,y-w,z+t-.07)])
 outward(loft('Pylon',g,PLAIN,True,None,(1,1),smooth=False))
 for e in(-1,1): # strakes
  a=e*.8;p=lambda d,o:(i0+d,y+(1.95+o)*m.sin(a),z+(1.95+o)*m.cos(a));loft('Strake',[[p(1.3,0),p(2.7,0)],[p(2.0,.02),p(2.7,.3)]],PLAIN,False,smooth=False)
 if not fans:
  v,f=[],[]
  for b in range(22): # wide, swept blades
   q0=2*m.pi*b/22;k=len(v)
   for i in range(9):
    t=i/8;R=.38+1.24*t;tw=.36+.74*t;w=.23+.2*t;sw=.16*m.sin(m.pi*t)-.24*t*t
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
ez=lambda t:(lambda q:q*q*(3-2*q))(max(0,min(1,t)));F0,F1=24.3,46.0;K=68
sd=sorted({*MB,*[F0+(F1-F0)*i/46 for i in range(47) if min(abs(F0+(F1-F0)*i/46-k) for k in MB)>.12]});sa=[m.radians(95+2.5*j) for j in range(K+1)]
swell=lambda d,a:-.012+.36*ez((d-F0)/5)*ez((F1-d)/7)*ez((min(a,2*m.pi-a)-1.62)/.6)
# Two halves that meet on the keel: the paint has its own edge there.
for h_ in(0,1):
 A=[a for a in sa if (a<=m.pi+1e-6 if h_==0 else a>=m.pi-1e-6)]
 o=loft('Fairing',[[(d,*skin(d,a,swell(d,a))) for a in A] for d in sd],SKIN,False,lambda i,j,p:(sd[i]*fx,FH*(min(.9994,(A[j]+m.pi)/(2*m.pi)) if h_==0 else max(.0006,(A[j]-m.pi)/(2*m.pi)))));face(o,Vector((0,0,-1)))
 cut(o,lambda x,d,h:MB[0]<d<MB[1] and (lambda q:MA[0]<q<MA[1])(m.atan2(abs(x)/body(d,3),(h-body(d,4))/(body(d,4)-body(d,2)))))
exec((here/'boeing_gear.py').read_text())
for s in(-1,1):
 for y,L,R,w0 in((7.9,5.4,.36,.8),(13.9,4.7,.31,.78),(19.3,3.9,.26,.78)): # flap track fairings
  a,e=wing(y);zz=lift(y)-.42-.02*(e-a)*.5;b0=e-L+.95;part='Flap%d%s'%(1 if y<10.8 else 2,'LR'[s>0]);carry(part,[(b0+L*q,R*r_) for q,r_ in((0,.06),(.08,.45),(.25,.85),(.45,1),(.65,.9),(.85,.5),(1,.06))],(s*y,zz),a+(e-a)*w0-.35,PLAIN)
exec(part_of('def blade(d','for d in(6.2'))
for d,H in((8.8,.42),(16.5,.42),(29,.42),(41,.42)):blade(d,0,3.08,H,.5)
for d,H in((10.6,.4),(17.4,.4),(48,.4)):blade(d,0,body(d,2)+.02,H,.5,-1)
tube('Dome',WHITEP,[(42.4+d,r) for d,r in((0,.03),(.25,.2),(.8,.36),(1.7,.42),(2.6,.36),(3.3,.18),(3.6,.03))],(0,3.02),24)
rod('Ball',REDP,(25.5,0,3.08),(25.5,0,3.22),.1,.07,14);rod('Ball',REDP,(30.5,0,-3.42),(30.5,0,-3.6),.1,.07,14)
for s in(-1,1):
 for q in(84,97,112):a_=s*m.radians(q);p=skin(2.1,a_,-.01);e=skin(2.06,a_,.1);rod('Probe',STEEL,(2.1,*p),(2.1,*skin(2.1,a_,.012)),.06,.055);rod('Probe',STEEL,(2.1,*p),(2.06,*e),.022,.016);rod('Probe',STEEL,(2.06,*e),(1.88,*e),.016,.01)
 # wiper of the front window, parked along its foot
 p=lambda d,z,o:(d,*skin(d,s*m.radians(turnto(d,z)),o));rod('Probe',DARK,p(1.72,.4,.03),p(1.38,.5,.05),.014,.01,6)
# the exhaust of the auxiliary power unit, on the left of the flat tail
rod('Apu',STEEL,(72.5,-.12,1.45),(72.62,-.3,1.45),.24,.23,20);rod('Apu',DARK,(72.52,-.15,1.45),(72.625,-.306,1.45),.2,.2,20)
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'b777.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
