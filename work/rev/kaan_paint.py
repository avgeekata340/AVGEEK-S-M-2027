# Paints texture/kaan.jpg; run by kaan.py. The two greys and the broken stripes of the
# second prototype, the saw-tooth edge of the radome, dark strips along every edge.
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
PS=(here/'hornet_paint.py').read_text()
r=np.random.default_rng(1923);A=ATLAS
UP,SIDE,LOW=(121,133,144),(112,123,133),(116,127,137);INK=(62,70,78);LINE=(97,108,118);FAINT=(110,121,131);EDGE=(96,106,115);NOSEC=(133,145,155);DASH=(143,155,164);DASHD=(96,107,117)
im=Image.new('RGB',(A,A),UP);g=ImageDraw.Draw(im)
g.rectangle([0,2047,2799,A],fill=LOW);g.rectangle([2800,0,A,A],fill=SIDE)
T=lambda d,x:plan_uv(d,x,True);Lw=lambda d,x:plan_uv(d,x,False);S=lambda s:lambda d,h:side_uv(d,h,s);F=lambda s,o:lambda d,t:fin_uv(d,t,s,o)
for s in(-1,1):a,b=S(s)(0,2.5),S(s)(20.3,4.2);g.rectangle([a[0],0,b[0],A-1],fill=UP) # above the chine
exec(PS[PS.index('def tone('):PS.index('frames=')])
frames=[1.9,2.7,3.4,4.3,5.1,6,6.9,7.8,8.7,9.6,10.5,11.4,12.3,13.2,14.1,15,15.9,16.7]
for P in(T,Lw):
 for s in(-1,1):
  for a,b in zip(frames[1:],frames[2:]):
   for x0,x1 in((0,.5),(.5,1.1),(1.1,1.8)):patch(P,UP,[(a,b,s*x0,s*x1)],3)
def saw(P,rows,c):
 pts=[]
 for (d,x),(e,y) in zip(rows,rows[1:]):
  n=max(1,int(abs(y-x)/.055))
  for i in range(n):
   q=i/n;pts+=[(d+(e-d)*q+(.0 if i%2 else .055),x+(y-x)*q),(d+(e-d)*q+(.0 if i%2 else .055),x+(y-x)*(i+1)/n)]
 g.polygon([P(-.1,rows[0][1]),*[P(*p) for p in pts],P(-.1,rows[-1][1])],fill=c);g.line([P(*p) for p in pts],fill=LINE,width=2)
saw(T,[(1.95,-1.1),(1.75,0),(1.95,1.1)],NOSEC);saw(Lw,[(1.95,-1.1),(1.55,0),(1.95,1.1)],NOSEC)
for s in(-1,1):saw(S(s),[(1.45,1.3),(1.9,2.45),(1.95,2.52),(1.8,3.3)],NOSEC)
# ---- plan views
for P,top in((T,1),(Lw,0)):
 for d in frames[1:]:line(P,[(d,-.95 if d<4 else -1.7),(d,.95 if d<4 else 1.7)],FAINT)
 for s in(-1,1):
  line(P,[(5.2,s*.6),(16.8,s*.55)],FAINT);line(P,[(5.6,s*1.2),(16.4,s*1.25)],FAINT)
  C=lambda y,c:((8.4+SW*(y-2.55))+((wing(min(y,6.6))[1])-(8.4+SW*(y-2.55)))*c,s*y)
  band=lambda pts,w:g.line([P(*p) for p in pts],fill=EDGE,width=int(w*S1))
  band([(4.75,s*1.75),(8.4,s*2.55)],.16);band([C(2.55,.0),C(6.6,.0)],.3);band([(12.6,s*6.66),(14.0,s*6.68)],.14);band([C(2.45,1),C(6.6,1)],.12)
  Qs=[(15.6,2.08),(18.12,4.52),(19.94,4.65),(20.3,3.0),(19.42,2.08)];band([(d,s*y) for d,y in Qs],.22)
  for y in(2.65,5.1,6.48):line(P,[C(y,.13 if y<6 else .1),C(y,.99)],LINE,2)
  line(P,[C(2.7,.13),C(6.45,.13)],LINE,3);line(P,[C(2.6,.76),C(5.05,.76)],LINE,3);line(P,[C(5.16,.7),C(6.45,.7)],LINE,3)
  for c in(.3,.45,.6):line(P,[C(2.6,c),C(6.3,c)],FAINT)
  for y in(3.3,4.2,5.6):line(P,[C(y,.14),C(y,.75 if y<5 else .69)],FAINT);bolts(P,C(y+.04,.2),C(y+.04,.7))
  line(P,[(17.0,s*2.4),(18.7,s*4.45)],FAINT);line(P,[(18.6,s*2.3),(19.5,s*4.5)],FAINT)
 if top:
  for s in(-1,1):
   g.polygon([P(6.9,s*1.2),P(7.12,s*1.2),P(7.34,s*1.42),P(7.12,s*1.42)],fill=(44,49,54),outline=(86,96,105),width=3);door(P,10.6,11.9,s*.7,s*1.25);door(P,12.4,13.3,s*.7,s*1.2);door(P,14.2,15.4,s*.2,s*.6)
  g.polygon([P(1.75,-.12),P(2.3,-.2),P(2.3,.2),P(1.75,.12)],fill=(104,115,125))
  door(P,6.2,7.0,-.2,.2);door(P,9.0,9.9,-.12,.12) # refuelling socket
  for a,b in(((9.05,-.1),(9.45,-.03)),((9.05,.1),(9.45,.03))):line(P,[a,b],(168,176,182),3)
 else:
  # two long bays between the ducts and one in each cheek
  for s in(-1,1):door(P,6.95,11.03,s*.02,s*.615,(74,83,91),3);door(P,11.2,13.3,s*.6,s*1.5,(74,83,91),4);door(P,7.4,10.6,s*.86,s*1.44,(78,87,95),3);door(P,13.7,15.2,s*.2,s*.9)
  door(P,4.25,5.8,-.31,.31,(74,83,91),4);line(P,[(4.25,0),(5.8,0)],(74,83,91),3)
# ---- flanks
for s in(-1,1):
 P=S(s)
 for d in frames[1:]:line(P,[(d,1.35),(d,3.9)],FAINT);bolts(P,(d+.04,1.45),(d+.04,2.45))
 line(P,[(2,2.5),(20,2.49)],LINE,2);line(P,[(5,1.95),(16,2.0)],FAINT)
 for a in((3.0,3.6,1.75,2.1),(5.6,6.3,1.7,2.1),(12.2,12.9,1.75,2.15),(13.6,14.3,1.7,2.1)):door(P,*a)
 for d,h in((7.05,1.85),(13.0,2.1),(14.0,2.12)):
  p=[(d-.1,h+.12),(d+.06,h+.14),(d+.12,h+.02),(d+.14,h-.13),(d-.02,h-.14),(d-.04,h-.02)];g.polygon([P(*q) for q in p],fill=(40,44,48),outline=DASH,width=3)
 a,b=P(2.95,2.18),P(3.2,2.26);g.rectangle([a[0],a[1],b[0],b[1]],fill=(176,184,176))
 # the broken stripes, dark below the chine and light above it
 for h0,h1,c in((1.5,2.42,DASHD),(2.56,3.2,DASH)):
  h=h0
  while h<h1:
   d=8.0+.5*r.random()+.25*(h-h0)
   while d<12.4:
    l=.18+1.0*r.random()**1.5;k=(d-8)/4.4
    if r.random()<1.05-abs(k-.35)*1.25:g.polygon([P(d+.05,h),P(d+l+.05,h),P(d+l,h+.055),P(d,h+.055)],fill=c)
    d+=l+.1+.25*r.random()
   h+=.105
for s in(-1,1):
 for x in[.62+.1*i for i in range(16)]:
  d=8.2+.5*r.random()+.2*x
  while d<12.0:
   l=.18+.9*r.random()**1.5
   if r.random()<.85-abs((d-8)/4-.35)*1.1:g.polygon([T(d+.05,s*x),T(d+l+.05,s*x),T(d+l,s*(x+.05)),T(d,s*(x+.05))],fill=DASH)
   d+=l+.12+.3*r.random()
# ---- fins
for s in(-1,1):
 for o in(0,1):
  P=F(s,o);R=lambda t,c:(fin(t)[0]+(fin(t)[1]-fin(t)[0])*c,t)
  a,b=P(13.2,2.62),P(17.6,-.2);g.rectangle([a[0]-10,a[1],b[0],b[1]],fill=UP if o else SIDE)
  g.line([P(*R(t,.0)) for t in(0,2.36)],fill=EDGE,width=34);g.line([P(*R(2.36,c)) for c in(0,1)],fill=EDGE,width=26);g.line([P(*R(t,1)) for t in(.28,2.36)],fill=EDGE,width=12)
  line(P,[R(.28,.8),R(2.36,.8)],(66,74,82),4);line(P,[R(.28,.0),R(.28,1)],LINE,2)
  for t in(.8,1.4,2.0):line(P,[R(t,.05),R(t,.78)],FAINT)
  if o:
   # the flag, and the maker's name under it
   al=-1 if s>0 else 1;c=R(1.82,.42);W,Hh=.33,.22
   p=lambda a,b:P(c[0]+a*W*al,c[1]+b*Hh)
   q=[p(-1,-1),p(1,1)];g.rectangle([min(q[0][0],q[1][0]),min(q[0][1],q[1][1]),max(q[0][0],q[1][0]),max(q[0][1],q[1][1])],fill=(196,24,34))
   def disc(a,b,R_,col):x,y=p(a,b);R_*=Hh*S2;g.ellipse([x-R_,y-R_,x+R_,y+R_],fill=col)
   disc(-.3,0,.5,(244,244,244));disc(-.215,0,.4,(196,24,34));x,y=p(.12,0);z=.25*Hh*S2;g.polygon([(x+al*z*(1 if i%2==0 else .382)*m.cos(m.pi+i*m.pi/5),y+z*(1 if i%2==0 else .382)*m.sin(m.pi+i*m.pi/5)) for i in range(10)],fill=(244,244,244))
exec(PS[PS.index('# ---- markings.')+0:PS.index('def star(')])
GL.setdefault('K',[[(0,0),(0,6)],[(4,6),(0,2.6)],[(1.4,3.7),(4,0)]]);GL.setdefault('T',[[(0,6),(4,6)],[(2,6),(2,0)]]);GL.setdefault('U',[[(0,6),(0,1),(1,0),(3,0),(4,1),(4,6)]]);GL.setdefault('S',GL['5']);GL.setdefault('-',[[(.6,3),(3.4,3)]])
for s in(-1,1):
 P=S(s);al=(-1,0) if s>0 else (1,0)
 word(P,'TUSAS',(3.55,2.28),.07,al,(0,1),(66,75,83),.9)
 word(F(s,1),'KAAN',(15.95,1.2),.17,al,(0,1),(66,75,83),1.0)
 for d,h,t in((5.5,1.7,'RESCUE'),(11.0,1.75,'NO STEP'),(4.9,2.35,'DANGER')):word(P,t,(d,h),.035,al,(0,1),(88,98,107),.8) if all(c in GL or c==' ' for c in t) else None
def roundel(P,c,R_):
 x,y=P(*c);k=S1*R_
 for q,col in((1,(226,229,231)),(.86,UP)):g.ellipse([x-k*q,y-k*q,x+k*q,y+k*q],fill=col)
 for dx,q,col in((-.04,.56,(226,229,231)),(-.17,.46,UP)):g.ellipse([x+k*(dx-q),y-k*q,x+k*(dx+q),y+k*q],fill=col)
 g.polygon([(x-k*.42+k*.24*(1 if i%2==0 else .4)*m.cos(m.pi+i*m.pi/5),y+k*.24*(1 if i%2==0 else .4)*m.sin(m.pi+i*m.pi/5)) for i in range(10)],fill=(226,229,231))
for s in(-1,1):roundel(T,(12.35,s*5.0),.42);roundel(Lw,(12.35,s*5.0),.42)
# ---- light wear
X=np.asarray(im).astype(np.float32)
def cloud(n,amp):z=r.normal(0,1,(n,n)).astype(np.float32);return np.asarray(Image.fromarray(z).resize((A,A),Image.BICUBIC))[...,None]*amp
X*=1+cloud(64,.012)+cloud(16,.016)+cloud(400,.007)
Image.fromarray(np.clip(X,0,255).astype(np.uint8)).save(ART,quality=88);print(ART,ART.stat().st_size)
