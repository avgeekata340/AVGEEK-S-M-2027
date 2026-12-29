# Paints texture/hornet.jpg; run by hornet.py. The US Navy tactical scheme of three
# blue-greys with every marking in a darker grey, as worn by VFA-143 "Pukin' Dogs".
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
r=np.random.default_rng(143);A=ATLAS
UP,SIDE,LOW=(120,131,140),(143,152,157),(150,158,162);INK=(74,83,91);LINE=(98,108,115);FAINT=(112,122,129)
im=Image.new('RGB',(A,A),UP);g=ImageDraw.Draw(im)
g.rectangle([0,2047,2799,A],fill=LOW);g.rectangle([2800,0,A,A],fill=SIDE)
T=lambda d,x:plan_uv(d,x,True);Lw=lambda d,x:plan_uv(d,x,False);S=lambda s:lambda d,h:side_uv(d,h,s)
F=lambda s,o:lambda d,t:fin_uv(d,t,s,o)
# upper grey comes down the flanks in a soft wave
over=Image.new('L',(A,A),0);q=ImageDraw.Draw(over)
for s in(-1,1):
 edge=[(0,2.3),(1.5,2.36),(3,2.52),(4.2,2.42),(6,2.3),(8.4,2.2),(10,2.3),(12,2.34),(13.5,2.3),(15,2.32),(18.4,2.3)]
 q.polygon([S(s)(d,h) for d,h in edge]+[S(s)(18.4,3.7),S(s)(0,3.7)],fill=255)
im.paste(UP,(0,0),over.filter(ImageFilter.GaussianBlur(26)))
# fins: the upper grey outside, lighter towards the tip
for s in(-1,1):
 for o in(0,1):
  a,b=F(s,o)(12.4,2.7),F(s,o)(16.6,-.3);g.rectangle([a[0]-10,a[1],b[0]+20,b[1]],fill=(127,138,146))
def tone(poly,c,k=.6,soft=2):
 M=Image.new('L',(A,A),0);ImageDraw.Draw(M).polygon(poly,fill=int(255*k));im.paste(c,(0,0),M.filter(ImageFilter.GaussianBlur(soft)))
jit=lambda c,n:tuple(v+k for v,k in zip(c,[int(r.integers(-n,n+1))]*3))
line=lambda P,pts,c=LINE,w=2:g.line([P(*p) for p in pts],fill=c,width=w,joint='curve')
def bolts(P,a,b,step=.065,off=0):
 n=max(2,int(m.hypot(b[0]-a[0],b[1]-a[1])/step))
 for i in range(n+1):
  x,y=P(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);g.point((x,y+off),fill=(88,97,104))
def door(P,d0,d1,a,b,c=LINE,w=2,fill=None):
 x0,y0=P(d0,a);x1,y1=P(d1,b);box=[min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)];g.rounded_rectangle(box,5,outline=c,width=w,fill=fill)
 for e in(.03,-.03):bolts(P,(d0,a+(.028 if a<b else -.028)),(d1,a+(.028 if a<b else -.028)));bolts(P,(d0,b-(.028 if a<b else -.028)),(d1,b-(.028 if a<b else -.028)))
# single panels a shade apart: these aircraft are never one grey
def patch(P,base,cells,n=5):
 for d0,d1,a,b in cells:
  x0,y0=P(d0,a);x1,y1=P(d1,b);x,y=int((x0+x1)/2),int((y0+y1)/2);c=im.getpixel((max(0,min(A-1,x)),max(0,min(A-1,y))));M=Image.new('L',(int(abs(x1-x0))+1,int(abs(y1-y0))+1),120);im.paste(jit(c,n),(int(min(x0,x1)),int(min(y0,y1))),M)
frames=[1.62,2.35,3.2,4.2,5.0,5.9,6.9,7.8,8.7,9.6,10.5,11.4,12.3,13.2,14.1,15.0,15.8,16.45]
for P in(T,Lw):
 for s in(-1,1):
  for a,b in zip(frames[2:],frames[3:]):
   for x0,x1 in((0,.32),(.32,.7),(.7,1.2)):patch(P,UP,[(a,b,s*x0,s*x1)])
for s in(-1,1):
 for a,b in zip(frames,frames[1:]):
  for h0,h1 in((1.0,1.5),(1.5,1.95),(1.95,2.4)):patch(S(s),SIDE,[(a,b,h0,h1)],4)
# ---- plan views
for P,top in((T,1),(Lw,0)):
 for d in frames[1:]:line(P,[(d,-1.25 if d>4 else -.55),(d,1.25 if d>4 else .55)],LINE if d>3 else FAINT)
 for s in(-1,1):
  line(P,[(6.9,s*.32),(16.3,s*.3)]);line(P,[(9.4,s*.74),(16.4,s*.78)]);line(P,[(9.4,s*1.26),(13.5,s*1.24)])
  line(P,[(4.5,s*.62),(5.2,s*.9),(6.4,s*1.34),(7.6,s*1.66),(9.1,s*1.8)]) # the LEX edge strip
  for a,b in((5.4,.7),(6.4,.7),(7.5,.7)):line(P,[(a,s*.62),(a+.05,s*(1.0 if a<6 else 1.38 if a<7 else 1.62))])
  # wing: spars, ribs, fold, leading and trailing flaps
  C=lambda y,c:(wing(y)[0]+(wing(y)[1]-wing(y)[0])*c,s*y)
  for c in(.185,.33,.48,.62,.745):line(P,[C(1.4,c),C(4.45,c)],LINE if c in(.185,.745) else FAINT,3 if c in(.185,.745) else 2);line(P,[C(4.52,c+.02),C(6.25,c+.02)],LINE if c in(.185,.745) else FAINT,2)
  for y in(1.93,2.5,3.1,3.7,4.25,4.7,5.3,5.8,6.12):line(P,[C(y,.03),C(y,.99)],FAINT if y not in(4.7,1.93,4.25) else LINE,2 if y!=4.7 else 4);bolts(P,C(y+.03,.2),C(y+.03,.72))
  for a,b in((1.93,2.5),(2.5,3.1),(3.1,3.7),(3.7,4.25),(4.7,5.3),(5.3,5.8)):
   for c0,c1 in((.19,.33),(.33,.48),(.48,.62),(.62,.74)):
    c=im.getpixel(tuple(int(v) for v in P(*C((a+b)/2,(c0+c1)/2))));M=Image.new('L',(A,A),0) if 0 else None
    g.polygon([P(*C(a+.01,c0+.005)),P(*C(b-.01,c0+.005)),P(*C(b-.01,c1-.005)),P(*C(a+.01,c1-.005))],fill=jit(c,4))
  g.line([P(*C(y,.006)) for y in(1.95,3,4.4)],fill=(160,167,171),width=6);g.line([P(*C(y,.008)) for y in(4.5,5.4,6.2)],fill=(160,167,171),width=6)
  # tailplane
  Q=lambda y,c:(stab(y)[0]+(stab(y)[1]-stab(y)[0])*c,s*y)
  for c in(.12,.38,.66,.9):line(P,[Q(1.0,c),Q(3.3 if c<.8 else 2.95,c)],FAINT if c!=.12 else LINE)
  for y in(1.5,2.1,2.7):line(P,[Q(y,.02),Q(y,.98)],FAINT)
  g.line([P(*Q(y,.01)) for y in(1.05,2.4,3.45)],fill=(158,165,169),width=5)
 if top:
  for s in(-1,1):
   door(P,8.75,9.8,s*.72,s*1.3,(84,93,100),3) # spoiler on the LEX
   tone([P(4.22,s*.45),P(4.32,s*.62),P(4.6,s*.745),P(5.06,s*.945),P(6.0,s*1.28),P(6.3,s*1.2),P(5.6,s*.62)],(84,82,80),.62,5) # worn walkway at the LEX apex
   for i in range(7):door(P,12.72+0,13.02,s*(.3+.085*i),s*(.345+.085*i),(60,66,71),2,(34,37,40)) # louvres ahead of the fins
   door(P,9.95,10.1,s*.66,s*.98,(62,69,75),2,(38,42,46));door(P,11.35,11.46,s*.5,s*.72,(62,69,75),2,(38,42,46))
   door(P,10.4,11.1,s*.5,s*.95);door(P,14.2,15.1,s*.25,s*.7);door(P,15.2,16.1,s*.25,s*.7)
  g.polygon([P(2.55,-.16),P(3.28,-.3),P(3.28,.3),P(2.55,.16)],fill=(60,64,68)) # anti-glare shade
  door(P,2.0,2.5,-.12,.12);door(P,1.55,1.95,-.1,.1,(70,76,82),3,(52,56,60)) # gun port
  door(P,7.15,7.95,-.16,.16);door(P,12.3,12.5,-.07,.07,(60,66,71),2,(40,44,48))
 else:
  door(P,3.9,5.7,-.24,.24,(82,90,96),4);line(P,[(3.9,0),(5.7,0)],(82,90,96),3)
  for s in(-1,1):door(P,10.6,12.4,s*.62,s*1.08,(82,90,96),4);door(P,12.6,14.2,s*.25,s*.8);door(P,14.3,15.8,s*.25,s*.8);door(P,7.0,8.1,s*.12,s*.5);door(P,8.2,9.4,s*.12,s*.5)
  door(P,2.1,2.5,-.14,.14);door(P,2.7,3.3,-.2,.2);tone([P(12.2,-1),P(12.2,1),P(16.3,.9),P(16.3,-.9)],(118,120,118),.35,30)
# ---- flanks
for s in(-1,1):
 P=S(s)
 for d in frames:
  line(P,[(d,1.05),(d,3.2)],LINE if d<8 or d>9.6 else FAINT)
  bolts(P,(d+.04,1.1),(d+.04,3.1))
 line(P,[(1.62,1.78),(3.2,1.84),(8.0,1.86)]);line(P,[(1.62,2.2),(3.2,2.28),(4.2,2.3)]);line(P,[(10,1.6),(16.4,1.75)]);line(P,[(10,2.1),(16.4,2.15)])
 for a in((1.72,2.28,1.86,2.14),(2.42,3.1,1.9,2.24),(3.28,4.1,1.9,2.25),(4.3,4.92,1.55,1.8),(5.1,5.8,1.9,2.2),(5.95,6.8,1.9,2.2),(3.3,4.1,1.52,1.78),(10.7,11.3,1.65,2.05),(11.5,12.2,1.65,2.05),(12.4,13.1,1.65,2.05),(15.1,15.7,1.8,2.1)):door(P,*a)
 for a in((2.02,2.12,1.55,1.62),(3.0,3.09,1.6,1.68),(4.5,4.62,2.32,2.4),(6.3,6.42,1.62,1.72)):door(P,*a,(80,88,95),2)
 g.rectangle([*P(1.55,2.23),*P(1.55,2.23)],fill=INK)
 for d0,d1,h in((1.66,2.3,2.4),(15.3,16.2,2.32)):a,b=P(d0,h-.028),P(d1,h+.028);g.rounded_rectangle([a[0],a[1],b[0],b[1]],3,fill=(158,164,142)) # formation lights
 # engine grime and the bleed-air stain
 tone([P(14.6,1.3),P(16.7,1.55),P(16.7,2.5),P(14.9,2.4)],(112,112,108),.4,34)
 tone([P(9.6,1.05),P(12.6,1.1),P(12.6,1.3),P(9.6,1.25)],(116,118,117),.4,16)
# radome: one smooth shade up to its joint, with the lightning strips
for P,a,b in((T,-.7,.7),(Lw,-.7,.7),(S(1),1.3,2.7),(S(-1),1.3,2.7)):
 x0,y0=P(-.1,a);x1,y1=P(1.6,b);g.rectangle([min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)],fill=(141,149,153))
 line(P,[(1.6,a),(1.6,b)],(82,90,96),4);bolts(P,(1.67,a),(1.67,b),.05)
 line(P,[(.07,a),(.07,b)],(96,104,110),3)
for s in(-1,1):line(S(s),[(.12,1.9),(1.55,2.3)],(120,128,133),2);line(S(s),[(.12,1.58),(1.55,1.62)],(120,128,133),2)
# ---- fins
for s in(-1,1):
 for o in(0,1):
  P=F(s,o);R=lambda t,c:(fin(t)[0]+(fin(t)[1]-fin(t)[0])*c,t)
  for c in(.1,.32,.52,.7):line(P,[R(.0,c),R(2.5,c)],LINE if c in(.1,.7) else FAINT,3 if c==.7 else 2)
  for t in(.32,.9,1.3,1.8,2.1):line(P,[R(t,.02),R(t,.98)],LINE if t in(.32,1.8) else FAINT)
  g.line([P(*R(t,.012)) for t in(0,1.2,2.5)],fill=(156,163,167),width=6)
  a=R(1.32,.36);a,b=P(a[0],1.45),P(a[0]+.09,.75);g.rounded_rectangle([a[0],a[1],b[0],b[1]],4,fill=(158,164,142)) if not o else None
# ---- markings. The block lettering of the fleet: straight strokes with cut corners.
O=[(0,1),(0,5),(1,6),(3,6),(4,5),(4,1),(3,0),(1,0),(0,1)]
GL={'0':[O],'1':[[(1,5),(2,6),(2,0)]],'5':[[(4,6),(0,6),(0,3.6),(3,3.6),(4,2.7),(4,1),(3,0),(1,0),(0,1)]],'2':[[(0,5),(1,6),(3,6),(4,5),(4,3.9),(0,0),(4,0)]],'3':[[(0,5),(1,6),(3,6),(4,5),(4,4),(3,3.1),(4,2.2),(4,1),(3,0),(1,0),(0,1)],[(1.6,3.1),(3,3.1)]],'4':[[(3,0),(3,6),(0,1.7),(4.2,1.7)]],'6':[[(4,5),(3,6),(1,6),(0,5),(0,1),(1,0),(3,0),(4,1),(4,2.5),(3,3.4),(0,3.4)]],'8':[O,[(0,3.1),(4,3.1)]],
 'A':[[(0,0),(0,4.6),(1.4,6),(2.6,6),(4,4.6),(4,0)],[(0,2.4),(4,2.4)]],'G':[[(4,4.8),(4,5),(3,6),(1,6),(0,5),(0,1),(1,0),(3,0),(4,1),(4,2.8),(2.3,2.8)]],'V':[[(0,6),(0,3.4),(2,0),(4,3.4),(4,6)]],'F':[[(4,6),(0,6),(0,0)],[(0,3.2),(3,3.2)]],'N':[[(0,0),(0,6),(4,0),(4,6)]],'Y':[[(0,6),(0,4.2),(2,2.7),(4,4.2),(4,6)],[(2,2.7),(2,0)]],'-':[[(.6,3),(3.4,3)]],'E':[[(4,6),(0,6),(0,0),(4,0)],[(0,3.1),(3,3.1)]],'U':[[(0,6),(0,1),(1,0),(3,0),(4,1),(4,6)]],'S':[[(4,5),(3,6),(1,6),(0,5),(0,4),(1,3.2),(3,3.2),(4,2.3),(4,1),(3,0),(1,0),(0,1)]],'T':[[(0,6),(4,6)],[(2,6),(2,0)]],'R':[[(0,0),(0,6),(3,6),(4,5),(4,4),(3,3.1),(0,3.1)],[(2.2,3.1),(4,0)]],'D':[[(0,0),(0,6),(2.8,6),(4,4.8),(4,1.2),(2.8,0),(0,0)]],'O':[O],'C':[[(4,5),(3,6),(1,6),(0,5),(0,1),(1,0),(3,0),(4,1)]],'L':[[(0,6),(0,0),(4,0)]],'I':[[(2,6),(2,0)]],'H':[[(0,0),(0,6)],[(4,0),(4,6)],[(0,3),(4,3)]],'P':[[(0,0),(0,6),(3,6),(4,5),(4,3.8),(3,2.9),(0,2.9)]],'W':[[(0,6),(0,0),(2,2.2),(4,0),(4,6)]],' ':[]}
def word(P,t,at,size,along,rise,c=INK,bold=1.0,gap=1.75):
 """at: middle of the text; along and rise: directions of reading and of the letters' height."""
 u=size/6;W=len(t)*(4+gap)-gap;w=max(1,round(bold*u*(S2 if P not in(T,Lw) else S1)))
 for i,ch in enumerate(t):
  for st in GL.get(ch,[]):
   pts=[]
   for x,y in st:
    a=(i*(4+gap)+x-W/2)*u;b=(y-3)*u;pts.append(P(at[0]+along[0]*a+rise[0]*b,at[1]+along[1]*a+rise[1]*b))
   g.line(pts,fill=c,width=w)
   for x,y in pts:g.ellipse([x-w/2+.5,y-w/2+.5,x+w/2-.5,y+w/2-.5],fill=c) if w>3 else None
def star(P,at,R,along,rise,c=INK,paper=None):
 """Low-visibility national insignia: outline disc, star and bars."""
 def p(a,b):return P(at[0]+along[0]*a*R+rise[0]*b*R,at[1]+along[1]*a*R+rise[1]*b*R)
 bg=paper
 for q in(-1,1):
  g.polygon([p(q*.9,.5),p(q*2.0,.5),p(q*2.0,0),p(q*.9,0)],fill=c);g.polygon([p(q*.9,.37),p(q*1.87,.37),p(q*1.87,.1),p(q*.9,.1)],fill=bg)
  g.polygon([p(q*.9,-.12),p(q*2.0,-.12),p(q*2.0,0),p(q*.9,0)],fill=c)
 g.polygon([p(m.sin(i*m.pi/18),m.cos(i*m.pi/18)) for i in range(36)],fill=c)
 g.polygon([p((.93 if i%2==0 else .36)*m.sin(i*m.pi/5),(.93 if i%2==0 else .36)*m.cos(i*m.pi/5)) for i in range(10)],fill=bg)
MODEX='105'
for s in(-1,1):
 P=S(s);al=(-1,0) if s>0 else (1,0) # read from outside: the nose is on the right of the starboard flank
 word(P,MODEX,(2.2,2.2),.33,al,(0,1),bold=1.15);star(P,(4.62,2.08),.2,al,(0,1),paper=SIDE)
 word(P,'VFA-143',(7.95,2.775),.21,al,(0,1),bold=1.05);word(P,'NAVY',(13.65,1.86),.34,al,(0,1),bold=1.05,gap=2.1)
 word(P,'LT AVGEEK',(3.72,2.33),.075,al,(0,1),bold=.9)
 word(P,'F-18E',(15.35,1.62),.05,al,(0,1),bold=.8);word(P,'166608',(15.35,1.54),.07,al,(0,1),bold=.9)
 for d,h,t in((2.75,1.72,'NO STEP'),(5.4,1.72,'RESCUE'),(11.0,1.42,'NO STEP'),(12.9,1.42,'GROUND HERE'),(6.4,2.1,'OXYGEN')):word(P,t,(d,h),.032,al,(0,1),(96,106,113),.8)
 # intake warning triangle, ejection seat triangle
 a=[P(3.98+x*(1 if s<0 else -1),2.5+y) for x,y in((-.07,.06),(.07,.06),(0,-.07))];g.polygon(a,outline=INK,width=3)
 for t,(y,c) in(('105',(3.6,.87)),):
  w=(wing(y)[0]+(wing(y)[1]-wing(y)[0])*c,s*y);word(T,t,w,.36,(0,1),(-1,0),bold=1.05)
star(T,(11.95,-5.32),.36,(0,1),(-1,0),paper=im.getpixel(tuple(int(v) for v in T(11.9,-4.95))))
star(Lw,(11.95,5.32),.36,(0,-1),(-1,0),paper=im.getpixel(tuple(int(v) for v in Lw(11.9,4.95))))
for s in(-1,1):
 P=F(s,1);al=(-1,0) if s>0 else (1,0);f=-al[0]
 word(P,MODEX,(15.25,2.26),.2,al,(0,1),bold=1.1)
 word(P,'A',(14.52 if s>0 else 14.42,1.72),.4,al,(0,1),bold=1.15);word(P,'G',(14.42,1.17),.4,al,(0,1),bold=1.15)
 # the squadron's winged lion, standing towards the nose
 E=lambda x,y:P(14.98+(.62-x)*.62 if 0 else 14.88+x*.78,.36+y*.74)
 w_=[(.18,1.15),(.24,1.98),(.38,1.86),(.46,1.94),(.58,1.7),(.66,1.74),(.76,1.46),(.86,1.44),(.92,1.14),(.8,1.0),(.5,.98)]
 g.polygon([E(*p) for p in w_],fill=INK)
 for a,b in(((.3,1.2),(.33,1.76)),((.42,1.2),(.5,1.66)),((.55,1.16),(.65,1.5)),((.67,1.12),(.8,1.32))):g.line([E(*a),E(*b)],fill=(127,138,146),width=4)
 g.polygon([E(*p) for p in((-.02,.9),(.03,1.1),(.12,1.14),(.22,1.06),(.36,1.0),(.62,.98),(.86,.94),(.98,.78),(1.0,.5),(.94,.3),(1.02,.2),(.86,.2),(.86,.42),(.76,.56),(.5,.5),(.36,.5),(.36,.3),(.42,.2),(.24,.2),(.24,.46),(.16,.56),(.1,.4),(.02,.36),(.04,.6),(.1,.72),(.03,.78),(-.1,.72),(-.08,.82))],fill=INK)
 g.line([E(.96,.8),E(1.12,.92),E(1.16,1.1),E(1.08,1.2)],fill=INK,width=7)
 # small subdued flag inside the fin tip
 a,b=P(15.35,.18),P(15.65,.0)
# ---- wear: rubbed edges, touched-up primer spots, streaks that follow the wind
X=np.asarray(im).astype(np.float32)
def cloud(n,sx,sy,amp):
 z=r.normal(0,1,(n*sy,n*sx)).astype(np.float32);return np.asarray(Image.fromarray(z).resize((A,A),Image.BICUBIC))[...,None]*amp
X*=1+cloud(64,1,1,.016)+cloud(16,1,1,.02)+cloud(400,1,1,.008)
along=np.zeros((A,A),np.float32)
for _ in range(620): # plan views and fins flow left to right
 x=int(r.integers(560,2500));y=int(r.integers(0,A));l=int(r.integers(40,240));w=int(r.integers(1,4));k=(.05+.1*r.random())*(1 if r.random()<.72 else -.7);a=X[y:y+w,x:x+l];a*=(1-k*np.linspace(1,0,a.shape[1]))[None,:,None]
for _ in range(330): # flanks flow downwards
 x=int(r.integers(2815,A));y=int(r.integers(380,3650));l=int(r.integers(50,300));w=int(r.integers(1,4));k=(.05+.1*r.random())*(1 if r.random()<.75 else -.7);a=X[y:y+l,x:x+w];a*=(1-k*np.linspace(1,0,a.shape[0]))[:,None,None]
W_=Image.new('L',(A,A),0);q=ImageDraw.Draw(W_)
for _ in range(260):
 x,y=r.integers(0,A,2);w,h=r.integers(8,46,2);q.rounded_rectangle([int(x),int(y),int(x+w),int(y+h)],6,fill=int(r.integers(20,72)))
W_=np.asarray(W_.filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32)[...,None]/255;X=X*(1-W_)+np.array([134,146,156],np.float32)*W_
Image.fromarray(np.clip(X,0,255).astype(np.uint8)).save(ART,quality=88);print(ART,ART.stat().st_size)
