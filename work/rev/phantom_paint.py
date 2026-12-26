"""F-4E 77-0303 boya atlası. Çıktı: texture/f4_atlas.png (4096 x 4096).

`python3 phantom_paint.py` (numpy + Pillow) dokuyu üretir. phantom.py aynı
dosyadaki kesit tablolarını ve dikdörtgenleri UV için kullanır. Her piksel
gövde üzerindeki metre cinsinden konumdan boyanır, bu yüzden yan yüzeylerde
esneme olmaz.
"""
import numpy as np
from pathlib import Path
from math import pi

SIZE=4096
# name: pixel rectangle, horizontal range, vertical range (top row first)
RECTS={
 'body':((0,0,4096,1024),(-9.72,8.78),(1,0)),
 'nacelle':((0,1024,2304,1024),(-4.05,4.74),(1,0)),
 'stab':((2304,1024,1792,1024),(5.75,8.72),(3.1,.02)),
 'wing':((0,2048,2048,1400),(-3.5,4.22),(6,.9)),
 'finR':((2048,2048,2048,1016),(8.70,2.20),(5.2,2.5)),
 'finL':((2048,3072,2048,1016),(2.20,8.70),(5.2,2.5)),
}
GUTTER=10
HULL=[(-9.66,1.98,.014,.014),(-9.35,2,.235,.21),(-8.8,2.04,.422,.372),(-8,2.1,.57,.508),(-7,2.14,.636,.61),(-5.8,2.16,.694,.73),(-4,2.17,.812,.847),(-2.57,2.19,.91,1.01),(-1.9,2.18,1.01,.995),(0,2.14,1.28,.914),(2.5,2.1,1.18,.88),(3.9,2.2,1.0,.72),(4.6,2.37,.82,.52),(5.2,2.52,.62,.36),(6,2.555,.475,.312),(7,2.56,.39,.28),(8,2.545,.31,.236),(8.5,2.53,.245,.182),(8.68,2.525,.17,.125),(8.74,2.52,.03,.05)]
NACELLE=[(-3.55,2.06,.442,.657),(-3.21,2.08,.475,.699),(-2.41,2.09,.56,.795),(-.65,1.987,.75,.87),(1.55,1.97,.748,.87),(3.3,1.99,.69,.77),(4.1,1.965,.638,.69),(4.7,1.945,.592,.604)]

def dense(rows):
 """Shape-preserving cubic interpolant for curvature-continuous highlights."""
 data=np.array(rows,float)
 if len(rows)<3:return data
 dx=np.diff(data[:,0]);slopes=np.diff(data,axis=0)/dx[:,None];d=np.zeros_like(data)
 d[0]=slopes[0];d[-1]=slopes[-1]
 for i,(prev,c) in enumerate(zip(slopes,slopes[1:]),1):
  d[i]=np.divide(2*prev*c,prev+c,out=np.zeros_like(prev),where=prev*c>0)
 out=[]
 for i,t in enumerate(dx):
  for u in np.arange(6)/6:
   out.append(data[i]*(1-3*u*u+2*u**3)+data[i+1]*(3*u*u-2*u**3)+t*u*(1-u)*((1-u)*d[i]-u*d[i+1]))
 out.append(data[-1])
 return np.array(out)
def place(name,a,c):
 """Surface coordinate to UV (origin bottom left)."""
 (x,y,w,h),(a0,a1),(c0,c1)=RECTS[name]
 g=GUTTER
 px=x+g+(w-2*g)*(a-a0)/(a1-a0);py=y+g+(h-2*g)*(c-c0)/(c1-c0)
 return px/SIZE,1-py/SIZE

DARK=(.102,.132,.165);RED=(.795,.046,.114);IVORY=(.966,.969,.967);FIN=(.166,.196,.236)
def livery(x,y):
 """National colours across the curved spine and both wings."""
 r=np.hypot(x-3,y);t=np.arctan2(y,x-3)
 flag=(x>-4.55+np.clip(abs(y)-1,0,6)*.84)&(x<5.2)&(abs(y)<3.58+.21*np.sin(5*x)+.1*np.sin(17*x)+.29*np.sin(2*x))
 moon=(np.hypot(x+.65,y)<2.77)&(np.hypot(x-.09,y)>2.22)
 q=(t+pi/5)%(2*pi/5)-pi/5
 star=r<.406/np.cos(q+np.sign(q)*pi/5)
 out=np.empty(x.shape+(3,),np.float32);out[:]=DARK
 out[flag]=RED;out[moon|star]=IVORY
 dist=np.hypot(x-2.81,abs(y)-5.11)
 out[dist<.162]=(.9,.06,.07);out[dist<.121]=1;out[dist<.071]=(.9,.06,.07)
 return out

def build(out):
 from PIL import Image,ImageDraw,ImageFilter
 import phantom_art
 rand=np.random.default_rng(77)
 atlas=Image.new('RGB',(SIZE,SIZE),tuple(round(v*255) for v in DARK))
 S=2
 def grids(name):
  (x,y,w,h),(a0,a1),(c0,c1)=RECTS[name];g=GUTTER
  u=(np.arange(w*S)+.5)/S;v=(np.arange(h*S)+.5)/S
  a=a0+(u-g)/(w-2*g)*(a1-a0);c=c0+(v-g)/(h-2*g)*(c1-c0)
  return np.meshgrid(a.astype('f'),c.astype('f'))
 class Lines:
  """Panel seams and fasteners, in surface units."""
  def __init__(s,name,metres):
   (x,y,w,h),(s.a0,s.a1),(s.c0,s.c1)=RECTS[name]
   s.w,s.h=w*S,h*S;s.g=GUTTER*S;s.m=metres
   s.seam=Image.new('L',(s.w,s.h));s.rivet=Image.new('L',(s.w,s.h))
   s.d=ImageDraw.Draw(s.seam);s.e=ImageDraw.Draw(s.rivet)
  def at(s,a,c):
   return s.g+(s.w-2*s.g)*(a-s.a0)/(s.a1-s.a0),s.g+(s.h-2*s.g)*(c-s.c0)/(s.c1-s.c0)
  def line(s,*pts,width=3,rivets=True,shade=235):
   q=[s.at(*p) for p in pts];s.d.line(q,fill=shade,width=width,joint='curve')
   if not rivets:return
   for (x0,y0),(x1,y1) in zip(q,q[1:]):
    L=float(np.hypot(x1-x0,y1-y0));n=int(L/17)
    if not n:continue
    nx,ny=-(y1-y0)/L*6.5,(x1-x0)/L*6.5
    for i in range(n):
     t=(i+.5)/n
     for k in (-1,1):
      X=x0+(x1-x0)*t+k*nx;Y=y0+(y1-y0)*t+k*ny;s.e.ellipse((X-1.25,Y-1.25,X+1.25,Y+1.25),fill=150)
  def hatch(s,a,c,A,C,r=12):
   x0,y0=s.at(a,c);x1,y1=s.at(A,C)
   s.d.rounded_rectangle((min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)),r,outline=225,width=3)
   for i in range(int(abs(x1-x0)//22)):
    for y in (min(y0,y1)+7,max(y0,y1)-7):
     x=min(x0,x1)+13+i*22;s.e.ellipse((x-1.3,y-1.3,x+1.3,y+1.3),fill=170)
  def port(s,a,c,ra,rc):
   x,y=s.at(a,c);X=abs(s.at(a+ra,c)[0]-x);Y=abs(s.at(a,c+rc)[1]-y)
   s.d.ellipse((x-X,y-Y,x+X,y+Y),outline=225,width=3)
   for i in range(10):
    t=i*pi/5;px=x+(X-6)*np.cos(t);py=y+(Y-6)*np.sin(t);s.e.ellipse((px-1.3,py-1.3,px+1.3,py+1.3),fill=170)
 def cloud(shape,cell,stretch=1):
  h,w=shape;n=rand.normal(0,1,(max(2,h//cell),max(2,w//(cell*stretch)))).astype('f')
  return np.asarray(Image.fromarray(n).resize((w,h),Image.BICUBIC))
 def finish(name,colour,lines=None):
  shape=colour.shape[:2]
  tone=1+.012*cloud(shape,180)+.008*cloud(shape,46)+.012*cloud(shape,9,34)+.006*rand.normal(0,1,shape).astype('f')
  if lines:
   seam=np.asarray(lines.seam,'f')/255;grime=np.asarray(lines.seam.filter(ImageFilter.GaussianBlur(11)),'f')/255
   light=np.roll(seam,(-3,0),(0,1))*(1-seam)
   tone=tone*(1-.52*seam)*(1-.34*grime)*(1-.21*np.asarray(lines.rivet,'f')/255)
   colour=colour*tone[...,None]+.035*light[...,None]
  else:colour=colour*tone[...,None]
  (x,y,w,h)=RECTS[name][0]
  im=Image.fromarray((np.clip(colour,0,1)*255+.5).astype('uint8')).resize((w,h),Image.LANCZOS)
  atlas.paste(im,(x,y))
 def lathe(name,rows,offset=0,s=1.):
  a,c=grids(name);r=dense(rows)
  w=np.interp(a[0],r[:,0],r[:,2]).astype('f')
  cs=np.cos(2*pi*c);y=offset+w[None]*np.sign(cs)*np.abs(cs)**s
  return livery(a,y)
 # Fuselage
 L=Lines('body',5)
 ring=lambda x,a=0,b=1,**k:L.line(*[(x,a+(b-a)*i/8) for i in range(9)],**k)
 for x in (-8.08,-6.98,-2.42,-1.18,.14,1.42,2.7,3.94,5.2,6.2,7.12,8.02):ring(x)
 for x in (-6.1,-5.15,-4.2,-3.3):ring(x,.5,1);
 for c in (.035,.465):L.line((-8.08,c),(5.2,c))
 for c in (.135,.365):L.line((-2.42,c),(7.12,c))
 for c in (.2,.3):L.line((-1.18,c),(3.94,c))
 for c in (.62,.75,.88):L.line((-8.08,c),(3.94,c))
 for c in (.56,.94):L.line((3.94,c),(8.02,c))
 for x in (-7.75,-5.95,-4.05):
  for c in (.085,.415):L.hatch(x,c-.018,x+.62,c+.018)
  for c in (.68,.82):L.hatch(x,c-.03,x+.8,c+.03)
 for x in (-.9,.4,1.7,3.0):
  for c in (.165,.335):L.hatch(x,c-.012,x+.72,c+.012)
  L.port(x+.36,.25,.13,.022)
 for x in (5.45,6.45,7.35):
  for c in (.07,.43):L.hatch(x,c-.03,x+.45,c+.03)
 finish('body',lathe('body',HULL,s=.94),L)
 # Engine nacelles (both sides share one symmetric unwrap)
 L=Lines('nacelle',5)
 for x in (-3.0,-2.05,-1.1,-.1,.95,1.95,2.9,3.7,4.4):L.line(*[(x,i/8) for i in range(9)])
 for c in (.06,.16,.44,.56,.9):L.line((-3.0,c),(4.4,c))
 for x in (-1.85,.1,2.1):
  L.hatch(x,.085,x+.7,.135);L.hatch(x+.05,.365,x+.6,.415);L.hatch(x,.63,x+.75,.72);L.port(x+.4,.81,.17,.03)
 for x in (-2.75,1.2,3.1):L.hatch(x,.955,x+.46,.99)
 finish('nacelle',lathe('nacelle',NACELLE,1.09,.72),L)
 # Wing planform
 a,c=grids('wing');L=Lines('wing',4)
 fwd=lambda s:1.11*s-3.89
 hinge=lambda s:2.39+.19*s
 L.line((fwd(1.6),1.6),(fwd(5.62),5.62));L.line((hinge(1.2),1.2),(hinge(5.8),5.8),width=5)
 L.line((-.25,3.86),(4.2,3.86),width=6);L.line((-1.45,2.67),(4.2,2.67))
 for q in (.36,.68):L.line(*[(fwd(s)+(hinge(s)-fwd(s))*q,s) for s in (1.2,3.86,5.62)])
 for s in (1.75,2.2,3.25,4.35,4.85,5.35):L.line((fwd(s),s),(hinge(s),s))
 for s in (1.9,4.6):L.line((hinge(s),s),(4.2,s))
 for x,y in ((.87,3.45),(1.86,4.73),(2.0,3.4),(1.0,2.4),(-.5,2.4),(1.9,2.95)):L.port(x,y,.13,.13)
 for x,s in ((.35,2.82),(1.45,1.86),(-.8,1.86),(1.3,4.45)):L.hatch(x,s,x+.55,s+.24)
 finish('wing',livery(a,c),L)
 # Stabilator
 a,c=grids('stab');L=Lines('stab',4)
 lead=lambda s:5.86+(s-.12)*.662
 L.line((lead(.1)+.3,.1),(lead(2.9)+.2,2.9));L.line((7.35,.1),(8.1,2.9))
 L.line((8.12,.1),(8.36,2.9))
 for s in (.55,1.05,1.55,2.05,2.5):L.line((lead(s)+.26,s),(8.62,s))
 for x,s in ((6.75,.68),(7.4,1.2),(7.75,1.7)):L.hatch(x,s,x+.36,s+.18)
 base=np.empty(a.shape+(3,),np.float32);base[:]=(.118,.148,.18)
 finish('stab',base,L)
 # Vertical tail, one drawing per side
 for name in ('finR','finL'):
  a,c=grids(name);base=np.empty(a.shape+(3,),np.float32);base[:]=FIN
  L=Lines(name,3)
  le=lambda z:3.2+(z-2.99)*1.929
  L.line((7.72,2.62),(7.86,5.02),width=6)
  for z in (3.15,3.72,4.26,4.72):L.line((le(z)+.3,z),(7.72+.058*(z-2.62),z),shade=150)
  for z in (3.0,3.5,4.0,4.5):L.line((7.75+.058*(z-2.62),z),(8.6,z),shade=150)
  L.line((le(2.99)+.35,2.99),(le(4.9)+.24,4.9),shade=170)
  L.line((6.9,4.95),(8.6,4.95))
  im=Image.fromarray((base*255).astype('uint8'))
  art=phantom_art.draw(name=='finR',im.size,L.at)
  col=np.asarray(im,'f')/255;al=np.asarray(art.getchannel('A'),'f')[...,None]/255
  finish(name,col*(1-al)+np.asarray(art.convert('RGB'),'f')/255*al,L)
 atlas.save(out,optimize=True)
 return atlas
if __name__=='__main__':
 here=Path(__file__).resolve().parent
 print(build(here/'texture'/'f4_atlas.png').size)
