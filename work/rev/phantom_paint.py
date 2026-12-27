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
 'stab':((2304,1024,1792,1024),(5.35,8.9),(3.3,.02)),
 'wing':((0,2048,2048,1400),(-3.5,4.22),(6,.9)),
 'finR':((2048,2048,2048,1016),(8.70,2.20),(5.2,2.5)),
 'under':((0,3450,1040,646),(-3.5,4.22),(6,.9)),
 'sign':((1040,3450,1008,646),(-3.56,-1.9),(-.055,.17)),
 'finL':((2048,3072,2048,1016),(2.20,8.70),(5.2,2.5)),
}
GUTTER=10
HULL=[(-9.66,1.98,.014,.014),(-9.35,2,.235,.21),(-8.8,2.02,.418,.362),(-8,2.06,.56,.49),(-7,2.05,.63,.58),(-5.8,2.09,.694,.715),(-4,2.14,.812,.835),(-2.57,2.21,.91,1.07),(-1.9,2.2,1.01,1.045),(0,2.14,1.28,.934),(2.5,2.1,1.18,.88),(3.9,2.2,1.0,.72),(4.6,2.37,.82,.52),(5.2,2.52,.62,.36),(6,2.555,.475,.312),(7,2.56,.39,.28),(8,2.545,.31,.236),(8.5,2.53,.245,.182),(8.68,2.525,.17,.125),(8.74,2.52,.03,.05)]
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

# sRGB paint tones, matched to photographs of the aircraft.
DARK=(.118,.117,.126);RED=(.80,.066,.112);IVORY=(.93,.93,.915);FIN=(.161,.157,.173);METAL=(.50,.475,.435);GREY=(.55,.56,.55);CREAM=(.80,.78,.66)
def torn(x,z,amp=.035,seed=5):
 """Brushed, ragged paint edge: fractal shift of the sample position."""
 r=np.random.default_rng(seed);dx=np.zeros_like(x);dz=np.zeros_like(x)
 for f,a in ((3.1,1),(7.3,.6),(17,.36),(41,.17)):
  for _ in range(3):
   t=r.uniform(0,2*pi);p,q=r.uniform(0,6,2);w=f*(x*np.cos(t)+z*np.sin(t))
   dx+=a*np.sin(w+p+1.4*np.sin(w*.53+q));dz+=a*np.sin(w*1.13+q+1.7*np.cos(w*.61+p))
 return x+amp*dx,z+amp*dz
def region(outline,x,z,scale=220,pad=8):
 """Smooth coverage of a polygon given in metres."""
 from PIL import Image,ImageDraw
 o=np.array(outline,float);lo=o.min(0)-pad/scale;size=np.ceil((o.max(0)-lo)*scale+2*pad).astype(int)
 im=Image.new('L',tuple(size));ImageDraw.Draw(im).polygon([tuple(p) for p in (o-lo)*scale],fill=255);m=np.asarray(im)>127
 i=np.clip(((x-lo[0])*scale).astype(int),0,size[0]-1);j=np.clip(((z-lo[1])*scale).astype(int),0,size[1]-1)
 inside=(x>lo[0])&(z>lo[1])&(x<lo[0]+(size[0]-1)/scale)&(z<lo[1]+(size[1]-1)/scale)
 return m[j,i]&inside
# Red area in side view. The rear edge has five claws, the front one is ragged.
SIDE=[(-3.42,3.6),(-3.40,2.80),(-3.26,2.72),(-3.12,2.71),(-2.82,2.56),(-2.84,2.42),(-2.62,2.34),(-2.60,2.18),(-2.42,2.13),(-2.36,1.98),(-2.42,1.90),(-2.24,1.72),(-2.26,1.2),
 (3.94,1.2),(3.94,1.69),(4.16,1.84),(4.36,1.96),(4.60,2.13),(4.72,2.33),(4.95,2.52),(5.18,2.70),(5.42,2.74),(5.60,2.86),(5.64,3.6)]
# Black claws reaching forward: tip, foot, width.
CLAWS=[((3.42,2.50),(4.74,2.14),.23),((4.18,2.52),(4.86,2.27),.21),((4.56,2.67),(5.12,2.49),.17),((3.88,2.06),(4.62,1.93),.20),((3.70,1.86),(4.30,1.74),.22),((4.98,2.77),(5.36,2.64),.10)]
def claws(x,z):
 hit=np.zeros(x.shape,bool)
 for (a,b),(c,d),w in CLAWS:
  L=float(np.hypot(c-a,d-b));u,v=(c-a)/L,(d-b)/L
  t=((x-a)*u+(z-b)*v)/L;off=(z-b)*u-(x-a)*v+.05*np.sin(pi*np.clip(t,0,1))
  hit|=(t>0)&(t<1.05)&(np.abs(off)<w*.5*np.clip(t,0,1)**.75)
 return hit
# Red area in plan view, one wing.
WING=[(-3.7,0),(-3.7,2.7),(-1.9,2.62),(-1.42,2.72),(-1.02,3.16),(-1.06,2.80),(-.72,2.92),(-.38,3.06),(-.02,3.58),(-.10,3.0),(.24,3.02),(.62,3.40),(.56,2.92),(.98,2.96),(1.36,3.12),(1.78,3.64),(1.62,3.02),(2.0,3.06),(2.44,3.36),(2.36,2.90),(2.78,2.92),(3.16,3.10),(3.58,3.44),(3.46,2.94),(3.9,2.96),(4.5,3.12),(4.5,0)]
def ensign(x,y):
 """White crescent and star of the flag, seen from above."""
 moon=(np.hypot(x-.55,y)<2.55)&(np.hypot(x-1.39,y)>2.19)&(x<1.99)
 r=np.hypot(x-3.18,y);t=np.arctan2(y,3.18-x);q=(t+pi/5)%(2*pi/5)-pi/5
 # Straight edges between the points and the inner corners.
 R,n=1.08,1.08*.382;a=abs(q);star=r*(n*np.sin(pi/5)*np.cos(a)+(R-n*np.cos(pi/5))*np.sin(a))<R*n*np.sin(pi/5)
 return moon|star
def livery(x,y,z,low=1.56):
 """Fuselage and nacelles. Returns colour and bare metal mask."""
 X,Z=torn(x,z);out=np.empty(x.shape+(3,),np.float32);out[:]=DARK
 red=region(SIDE,X,Z)&~claws(X,Z)&(z>np.where(x>3.7,low,1.56));out[red]=RED;out[red&ensign(x,y)]=IVORY
 t=np.clip((x-2.4)/2.8,0,1)[...,None];out=np.where(red[...,None],out,np.float32(DARK)*(1-t)+np.float32(FIN)*t).astype(np.float32)
 # Radome, formation light strips, rescue arrow and canopy warning triangles.
 out[x<-8.2]*=.82
 for x0,x1,q in ((-6.12,-5.23,1.76),(-1.66,-.75,1.93)):out[(x>x0)&(x<x1)&(abs(z-q)<.032)&(abs(y)>.5)]=CREAM
 side=abs(y)>.2
 arrow=[(-5.62,1.95),(-5.46,2.05),(-5.46,2.005),(-4.98,2.005),(-4.98,1.895),(-5.46,1.895),(-5.46,1.85)]
 small=[(-5.585,1.95),(-5.477,2.017),(-5.477,1.988),(-4.997,1.988),(-4.997,1.912),(-5.477,1.912),(-5.477,1.883)]
 mark=region(arrow,x,z)&~region(small,x,z)|(abs(z-1.95)<.012)&(x>-5.42)&(x<-5.05)&(np.sin(x*150)>-.35)
 for q,h in ((-5.62,2.46),(-3.62,2.62)):mark|=region([(q-.09,h+.075),(q+.09,h+.075),(q,h-.085)],x,z)&~region([(q-.035,h+.045),(q+.035,h+.045),(q,h-.02)],x,z)
 for q in (-5.86,-5.2):mark|=(abs(x-q)<.006)&(abs(z-2.27)<.1)&(np.sin(z*190)>0)
 for q in (2.17,2.37):mark|=(abs(z-q)<.006)&(abs(x+5.53)<.33)&(np.sin(x*190)>0)
 out[mark&side]=(.43,.43,.42)
 metal=(x>6.86)|((x>4.72)&(z<2.215+(x-4.75)*.115))
 return out,metal
def roundel(out,x,y,cx,cy):
 d=np.hypot(x-cx,y-cy)
 for r,c in ((.285,RED),(.19,IVORY),(.095,RED)):out[d<r]=c
def planform(x,y):
 X,Y=torn(x,y,.03,9);out=np.empty(x.shape+(3,),np.float32);out[:]=DARK
 red=region(WING,X,Y);out[red]=RED;out[red&ensign(x,y)]=IVORY;roundel(out,x,y,2.5,4.72);return out
def belly(x,y):
 """Lower surface: black to the tip, with the original roundel."""
 X,Y=torn(x,y,.012,3);out=np.empty(x.shape+(3,),np.float32);out[:]=DARK;roundel(out,x,y,2.5,4.72);return out

def build(out):
 from PIL import Image,ImageDraw,ImageFilter
 here=Path(__file__).resolve().parent/'texture';rand=np.random.default_rng(77)
 atlas=Image.new('RGB',(SIZE,SIZE),tuple(round(v*255) for v in DARK))
 # Relief (joints, fasteners, slack sheet metal), roughness, metalness.
 finishmap=Image.new('RGB',(SIZE,SIZE),(128,106,59))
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
   s.stain=Image.new('L',(s.w,s.h));s.d=ImageDraw.Draw(s.seam);s.e=ImageDraw.Draw(s.rivet);s.f=ImageDraw.Draw(s.stain)
  def at(s,a,c):
   return s.g+(s.w-2*s.g)*(a-s.a0)/(s.a1-s.a0),s.g+(s.h-2*s.g)*(c-s.c0)/(s.c1-s.c0)
  def line(s,*pts,width=3,rivets=True,shade=235):
   q=[s.at(*p) for p in pts];s.d.line(q,fill=shade,width=width,joint='curve')
   if not rivets:return
   for (x0,y0),(x1,y1) in zip(q,q[1:]):
    L=float(np.hypot(x1-x0,y1-y0));n=int(L/21)
    if not n:continue
    nx,ny=-(y1-y0)/L*9,(x1-x0)/L*9
    for i in range(n):
     t=(i+.5)/n
     for k in (-1,1):
      X=x0+(x1-x0)*t+k*nx;Y=y0+(y1-y0)*t+k*ny;s.e.ellipse((X-2,Y-2,X+2,Y+2),fill=215)
  def rib(s,*pts):
   """A frame or stringer under the skin: one row of fasteners, no joint."""
   q=[s.at(*p) for p in pts]
   for (x0,y0),(x1,y1) in zip(q,q[1:]):
    n=int(np.hypot(x1-x0,y1-y0)/24)
    for i in range(n):
     t=(i+.5)/n;X=x0+(x1-x0)*t;Y=y0+(y1-y0)*t;s.e.ellipse((X-1.8,Y-1.8,X+1.8,Y+1.8),fill=165)
  def hatch(s,a,c,A,C,r=12):
   x0,y0=s.at(a,c);x1,y1=s.at(A,C)
   s.d.rounded_rectangle((min(x0,x1),min(y0,y1),max(x0,x1),max(y0,y1)),r,outline=225,width=3)
   for i in range(int(abs(x1-x0)//22)):
    for y in (min(y0,y1)+7,max(y0,y1)-7):
     x=min(x0,x1)+13+i*22;s.e.ellipse((x-2.2,y-2.2,x+2.2,y+2.2),fill=235)
  def streaks(s,a,c,A,C,n=5,reach=1.):
   """Oil and dirt drawn aft from the rear edge of a panel."""
   x0,y0=s.at(a,c);x1,y1=s.at(A,C)
   for _ in range(n):
    y=rand.uniform(min(y0,y1),max(y0,y1));L=rand.uniform(.25,1)*reach*(s.w/(s.a1-s.a0));w=rand.uniform(2,8);top=int(rand.uniform(60,170))
    for i in range(24):
     t=i/24;s.f.rectangle((max(x0,x1)+L*t,y-w*(1-t)/2,max(x0,x1)+L*(t+1/24),y+w*(1-t)/2),fill=int(top*(1-t)**1.6))
  def port(s,a,c,ra,rc):
   x,y=s.at(a,c);X=abs(s.at(a+ra,c)[0]-x);Y=abs(s.at(a,c+rc)[1]-y)
   s.d.ellipse((x-X,y-Y,x+X,y+Y),outline=225,width=3)
   for i in range(10):
    t=i*pi/5;px=x+(X-6)*np.cos(t);py=y+(Y-6)*np.sin(t);s.e.ellipse((px-2.2,py-2.2,px+2.2,py+2.2),fill=235)
 def cloud(shape,cell,stretch=1):
  h,w=shape;n=rand.normal(0,1,(max(2,h//cell),max(2,w//(int(cell*stretch))))).astype('f')
  return np.asarray(Image.fromarray(n).resize((w,h),Image.BICUBIC))
 def finish(name,colour,lines=None,metal=None,plates=None):
  shape=colour.shape[:2]
  painted=1 if metal is None else 1-metal.astype('f')
  # Every sheet between two joints has weathered in its own way.
  sheets=np.zeros(shape,'f');sheen=np.zeros(shape,'f')
  if lines:
   from scipy import ndimage
   small=np.asarray(lines.seam.resize((lines.w//4,lines.h//4),Image.BOX))>28
   tag,count=ndimage.label(~small);pick=rand.normal(0,1,(2,count+1)).clip(-1.7,1.7).astype('f');pick[:,0]=0
   for slot,k in ((sheets,0),(sheen,1)):
    slot[:]=np.asarray(Image.fromarray(ndimage.gaussian_filter(pick[k][tag],.8)).resize((shape[1],shape[0]),Image.BILINEAR))
  if metal is not None:
   # Heat-stained bare alloy: broad blotches, soot streaks, individual sheets.
   heat=1+.035*cloud(shape,260)+.01*cloud(shape,70,.5)+.014*cloud(shape,8,9)
   if plates is not None:heat=heat*plates
   tint=np.asarray((.60,.59,.565) if name=='stab' else METAL,np.float32)*np.clip(heat,.45,1.4)[...,None]
   colour=np.where(metal[...,None],tint,colour)
  tone=1+painted*(.020*sheets+.012*cloud(shape,520,2))+.006*cloud(shape,180)+.005*cloud(shape,46)+.012*cloud(shape,9,34)+.006*rand.normal(0,1,shape).astype('f')
  if lines:
   seam=np.asarray(lines.seam,'f')/255;grime=np.asarray(lines.seam.filter(ImageFilter.GaussianBlur(11)),'f')/255
   light=np.roll(seam,(-3,0),(0,1))*(1-seam)
   stain=np.asarray(lines.stain.filter(ImageFilter.GaussianBlur(4)),'f')/255
   tone=tone*(1-.52*seam)*(1-.34*grime)*(1-.30*np.asarray(lines.rivet,'f')/255)*(1-.55*stain)
   colour=colour*tone[...,None]+.05*light[...,None]+.03*np.asarray(lines.rivet,'f')[...,None]/255
  else:colour=colour*tone[...,None]
  (x,y,w,h)=RECTS[name][0]
  im=Image.fromarray((np.clip(colour,0,1)*255+.5).astype('uint8')).resize((w,h),Image.LANCZOS)
  atlas.paste(im,(x,y))
  m=np.zeros(shape,'f') if metal is None else metal.astype('f')
  rough=.42+(1-m)*(.022*sheen+.010*cloud(shape,420,2)+.007*cloud(shape,60,3))+m*(.02*cloud(shape,90)+.015*cloud(shape,10,7))
  height=.5+.007*cloud(shape,210)+.0025*cloud(shape,60)
  if lines:
   soft=np.asarray(lines.seam.filter(ImageFilter.GaussianBlur(1.2)),'f')/255
   height=height-.34*soft-.05*grime+.16*np.asarray(lines.rivet.filter(ImageFilter.GaussianBlur(.7)),'f')/255
   rough=rough+.16*grime+.12*seam+.10*stain
  q=np.stack([np.clip(height,0,1),np.clip(rough,.25,.8),.23+.55*m],2)
  finishmap.paste(Image.fromarray((q*255+.5).astype('uint8')).resize((w,h),Image.LANCZOS),(x,y))
 def lathe(name,rows,offset=0,s=1.,low=1.56):
  a,c=grids(name);r=dense(rows)
  Z,w,h=(np.interp(a[0],r[:,0],r[:,i]).astype('f')[None] for i in (1,2,3))
  bend=lambda q:np.sign(q)*np.abs(q)**s
  colour,metal=livery(a,offset+w*bend(np.cos(2*pi*c)),Z+h*bend(np.sin(2*pi*c)),low)
  # Neighbouring sheets age differently
  rnd=np.random.default_rng(4);tone=rnd.uniform(.955,1.04,(80,16)).astype('f');i=np.clip(((a-4.6)/.29).astype(int),0,79);j=((c%1)*16).astype(int)
  return colour,metal,tone[i,j]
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
 for x in (-7.5,-6.55,-5.6,-4.7,-3.75,-1.8,-.52,.78,2.06,3.32,4.57,5.7,6.66,7.57):L.rib(*[(x,i/8) for i in range(9)])
 for c in (.09,.25,.41,.69,.81):L.rib((-8.0,c) if c>.5 else (-2.42,c),(3.94,c))
 L.line((-4.95,.62),(-4.95,.75));L.line((-6.6,.75),(-6.6,.88));L.line((-.52,.365),(-.52,.465));L.line((2.06,.035),(2.06,.135));L.line((3.32,.365),(3.32,.465))
 for x,c in ((-6.55,.055),(-6.55,.425),(-4.75,.13),(-4.75,.35),(-2.2,.06),(-2.2,.42),(4.3,.06),(4.3,.42)):L.hatch(x,c,x+.3,c+.024)
 for x in (-7.75,-5.95,-4.05):
  for c in (.085,.415):L.hatch(x,c-.018,x+.62,c+.018)
  for c in (.68,.82):L.hatch(x,c-.03,x+.8,c+.03)
 for x in (-.9,.4,1.7,3.0):
  for c in (.165,.335):L.hatch(x,c-.012,x+.72,c+.012)
  L.port(x+.36,.25,.13,.022)
 for x in (5.45,6.45,7.35):
  for c in (.07,.43):L.hatch(x,c-.03,x+.45,c+.03)
 for i in range(13):
  x=4.89+.29*i
  if x<8.6:ring(x,.5,1)
 for c in (.5625,.6875,.8125,.9375):L.line((4.9,c),(8.6,c))
 for x,c,C in ((-3.43,.067,.103),(-3.43,.397,.433),(-.18,.153,.177),(-.18,.323,.347),(2.42,.153,.177),(2.42,.323,.347),(5.9,.04,.1),(5.9,.4,.46),(-5.15,.65,.71),(-3.25,.79,.85)):L.streaks(x-.1,c,x,C,6,1.3)
 colour,metal,plates=lathe('body',HULL,s=.94,low=2.3);finish('body',colour,L,metal,plates)
 # Engine nacelles (both sides share one symmetric unwrap)
 L=Lines('nacelle',5)
 for x in (-3.0,-2.05,-1.1,-.1,.95,1.95,2.9,3.7,4.4):L.line(*[(x,i/8) for i in range(9)])
 for c in (.06,.16,.44,.56,.9):L.line((-3.0,c),(4.4,c))
 for x in (-2.52,-1.58,-.6,.42,1.45,2.42,3.3,4.05):L.rib(*[(x,i/8) for i in range(9)])
 for c in (.11,.27,.35,.5,.62,.8):L.rib((-3.0,c),(4.4,c))
 for x in (-1.85,.1,2.1):
  L.hatch(x,.085,x+.7,.135);L.hatch(x+.05,.365,x+.6,.415);L.hatch(x,.63,x+.75,.72);L.port(x+.4,.81,.17,.03)
 for x in (-2.75,1.2,3.1):L.hatch(x,.955,x+.46,.99)
 for x,c,C in ((-1.15,.085,.135),(.8,.085,.135),(2.8,.085,.135),(-1.1,.63,.72),(.85,.63,.72),(2.85,.63,.72),(.8,.365,.415)):L.streaks(x-.1,c,x,C,6,1.1)
 colour,metal,plates=lathe('nacelle',NACELLE,1.09,.72);finish('nacelle',colour,L,metal,plates)
 # Starboard forward nacelle has its own area for the signature.
 L=Lines('sign',4)
 for x in (-3.0,-2.05):L.line(*[(x,-.055+.225*i/8) for i in range(9)])
 for c in (-.04,.06,.16):L.line((-3.5,c),(-1.9,c))
 colour,metal,plates=lathe('sign',NACELLE,1.09,.72)
 mark=Image.open(here/'f4_sign.png').transpose(Image.FLIP_LEFT_RIGHT);u0,v0=L.at(-3.52,.115);u1,v1=L.at(-2.33,-.026)
 mark=mark.transpose(Image.FLIP_LEFT_RIGHT) if False else mark
 sheet=Image.new('L',(L.w,L.h));mark=mark.resize((int(abs(u1-u0)),int(abs(v1-v0))),Image.LANCZOS)
 sheet.paste(mark.transpose(Image.FLIP_TOP_BOTTOM) if v0>v1 else mark,(int(min(u0,u1)),int(min(v0,v1))))
 t=np.asarray(sheet,'f')[...,None]/255;finish('sign',colour*(1-t)+np.float32(IVORY)*t,L)
 # Wing planform
 a,c=grids('wing');L=Lines('wing',4)
 fwd=lambda s:1.11*s-3.89
 hinge=lambda s:2.39+.19*s
 L.line((fwd(1.6),1.6),(fwd(5.62),5.62));L.line((hinge(1.2),1.2),(hinge(5.8),5.8),width=5)
 L.line((-.25,3.86),(4.2,3.86),width=6);L.line((-1.45,2.67),(4.2,2.67))
 for q in (.36,.68):L.line(*[(fwd(s)+(hinge(s)-fwd(s))*q,s) for s in (1.2,3.86,5.62)])
 for s in (1.75,2.2,3.25,4.35,4.85,5.35):L.line((fwd(s),s),(hinge(s),s))
 for s in (1.9,4.6):L.line((hinge(s),s),(4.2,s))
 for s in (1.45,1.98,2.45,2.95,3.55,4.1,4.6,5.1):L.rib((fwd(s),s),(hinge(s),s))
 for q in (.18,.52,.84):L.rib(*[(fwd(s)+(hinge(s)-fwd(s))*q,s) for s in (1.2,3.86,5.62)])
 for x,y in ((.87,3.45),(1.86,4.73),(2.0,3.4),(1.0,2.4),(-.5,2.4),(1.9,2.95)):L.port(x,y,.13,.13)
 for x,s in ((.35,2.82),(1.45,1.86),(-.8,1.86),(1.3,4.45)):L.hatch(x,s,x+.55,s+.24)
 for s in (1.3,1.7,2.3,2.9,3.4,4.2,4.8,5.3):L.streaks(hinge(s)-.1,s-.12,hinge(s),s+.12,4,.8)
 finish('wing',planform(a,c),L)
 a,c=grids('under');L=Lines('under',4)
 L.line((-.25,3.86),(4.2,3.86),width=6);L.line((hinge(1.2),1.2),(hinge(5.8),5.8),width=5);L.line((fwd(1.6),1.6),(fwd(5.62),5.62))
 for s in (2.2,2.67,3.25,4.35,4.85,5.35):L.line((fwd(s),s),(hinge(s),s))
 for q in (.36,.68):L.line(*[(fwd(s)+(hinge(s)-fwd(s))*q,s) for s in (1.2,3.86,5.62)])
 for s in (1.3,1.9,2.6,3.3,4.2,4.9):L.streaks(hinge(s)-.1,s-.12,hinge(s),s+.12,4,.8)
 finish('under',belly(a,c),L)
 # Stabilator
 a,c=grids('stab');L=Lines('stab',4)
 lead=lambda s:5.77+(s-.12)*.887
 L.line((lead(.1)+.34,.1),(lead(3.1)+.2,3.1));L.line((7.2,.1),(8.2,3.1))
 L.line((8.16,.1),(8.46,3.1))
 for s in (.55,1.05,1.55,2.05,2.55):L.line((lead(s)+.3,s),(8.7,s))
 for x,s in ((6.6,.68),(7.3,1.2),(7.75,1.7)):L.hatch(x,s,x+.36,s+.18)
 base=np.empty(a.shape+(3,),np.float32);base[:]=(.155,.153,.162)
 edge=a<lead(c)+.075;bare=edge
 base[edge]=(.62,.61,.58)
 finish('stab',base,L,bare)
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
  # Artwork was extracted from photographs of the real fin, side by side.
  art='f4_tail_right.png' if name=='finR' else 'f4_tail_left.png'
  base=np.asarray(Image.open(here/art).convert('RGB').resize((base.shape[1],base.shape[0]),Image.LANCZOS),'f')/255
  finish(name,base,L)
 atlas.save(out);finishmap.save(Path(out).with_name('f4_finish.png'))
 return atlas
if __name__=='__main__':
 here=Path(__file__).resolve().parent
 print(build(here/'texture'/'f4_atlas.png').size)
