"""77-0303 kuyruk çizimleri. Yumuşak eğriler ve ton geçişleriyle boyanır."""
import numpy as np
from math import cos,sin,pi,hypot,acos,degrees
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageChops
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'

def curve(p,corner=62,steps=10):
 """Closed Catmull-Rom outline. Sharp turns stay sharp."""
 n=len(p);out=[]
 def sharp(i):
  a,b,c=p[i-1],p[i],p[(i+1)%n]
  u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-b[0],c[1]-b[1])
  d=(u[0]*v[0]+u[1]*v[1])/max(1e-6,hypot(*u)*hypot(*v))
  return degrees(acos(max(-1,min(1,d))))>corner
 flag=[sharp(i) for i in range(n)]
 def tangent(i):
  a,c=p[i-1],p[(i+1)%n];return ((c[0]-a[0])/2,(c[1]-a[1])/2)
 for i in range(n):
  j=(i+1)%n;a,b=p[i],p[j];L=hypot(b[0]-a[0],b[1]-a[1])
  def lim(t):
   m=hypot(*t);k=min(1,L/max(m,1e-6));return (t[0]*k,t[1]*k)
  s=(b[0]-a[0],b[1]-a[1]) if flag[i] else lim(tangent(i))
  e=(b[0]-a[0],b[1]-a[1]) if flag[j] else lim(tangent(j))
  for q in range(steps):
   t=q/steps;h1=2*t**3-3*t*t+1;h2=t**3-2*t*t+t;h3=-2*t**3+3*t*t;h4=t**3-t*t
   out.append(tuple(h1*a[k]+h2*s[k]+h3*b[k]+h4*e[k] for k in (0,1)))
 return out

def draw(right,size,at):
 art=Image.new('RGBA',size,(0,0,0,0))
 def px(u,v):
  if right:return at(8.54-(u-42)*.01135,2.81+(199-v)*.013)
  return at(8.54-(428-u)*.01135,2.81+(197-v)*.013)
 unit=abs(px(1,0)[0]-px(0,0)[0]);up=abs(px(0,1)[1]-px(0,0)[1])
 def lay(mask,c,alpha=1.):
  nonlocal art
  if alpha<1:mask=mask.point(lambda q:int(q*alpha))
  top=Image.new('RGBA',size,tuple(c)+(255,));top.putalpha(mask);art=Image.alpha_composite(art,top)
 def shape(c,*p,soft=0,alpha=1.,corner=62,clip=None):
  pts=[px(*q) for q in curve(list(zip(p[::2],p[1::2])),corner)]
  m=Image.new('L',size);ImageDraw.Draw(m).polygon(pts,fill=255)
  if soft:m=m.filter(ImageFilter.GaussianBlur(soft*unit))
  if clip is not None:m=ImageChops.multiply(m,clip)
  lay(m,c,alpha);return m
 def oval(c,u,v,a,b,soft=0,alpha=1.,clip=None):
  x,y=px(u,v);m=Image.new('L',size);ImageDraw.Draw(m).ellipse((x-a*unit,y-b*up,x+a*unit,y+b*up),fill=255)
  if soft:m=m.filter(ImageFilter.GaussianBlur(soft*unit))
  if clip is not None:m=ImageChops.multiply(m,clip)
  lay(m,c,alpha);return m
 def hair(c,p,q,width,bend=0,alpha=1.,clip=None):
  """Tapered stroke."""
  m=Image.new('L',size);d=ImageDraw.Draw(m);n=24
  dx,dy=q[0]-p[0],q[1]-p[1];L=max(1e-6,hypot(dx,dy))
  left=[];rgt=[]
  for i in range(n+1):
   t=i/n;b=bend*4*t*(1-t);w=width*(1-t)**.7*.5
   x=p[0]+dx*t-dy/L*b;y=p[1]+dy*t+dx/L*b
   left.append(px(x-dy/L*w,y+dx/L*w));rgt.append(px(x+dy/L*w,y-dx/L*w))
  d.polygon(left+rgt[::-1],fill=255)
  if clip is not None:m=ImageChops.multiply(m,clip)
  lay(m,c,alpha)
 def word(text,u,v,w,h,c,slant=.14,edge=None):
  f=ImageFont.truetype(FONT,300);b=f.getbbox(text)
  im=Image.new('L',(b[2]-b[0]+80,b[3]-b[1]+80));ImageDraw.Draw(im).text((40-b[0],40-b[1]),text,font=f,fill=255)
  k=slant;W,H=im.size
  im=im.transform((W+int(k*H),H),Image.AFFINE,(1,k,-k*H,0,1,0),Image.BICUBIC);im=im.crop(im.getbbox())
  im=im.resize((max(1,round(w*unit)),max(1,round(h*up))),Image.LANCZOS)
  x,y=px(u,v);m=Image.new('L',size);m.paste(im,(round(x-im.width/2),round(y-im.height/2)))
  if edge:
   g=m.filter(ImageFilter.GaussianBlur(1.1*unit)).point(lambda q:min(255,q*4));lay(g,edge,.92)
  lay(m,c)
 rnd=np.random.default_rng(1974)
 if right:
  # The portrait is composited from a photograph, never drawn (see phantom_portrait).
  # Scattered birds towards the leading edge
  for u,v in [(124,51),(141,55),(163,60),(181,69),(187,87),(155,96)]:
   shape((104,121,143),u-8,v+2,u-3,v-3,u+1,v,u+5,v-4,u+11,v-1,u+6,v-.5,u+2,v+4,u-2,v,soft=.3,corner=50)
  word('İSTİKBAL GÖKLERDEDİR',250,181,186,17,(214,18,24),edge=(238,240,242))
 else:
  grey=(122,136,156);pale=(196,205,216);dark=(12,17,28);blue=(52,136,206)
  # Panther. Broad fur masses first, then strokes that follow the form.
  body=shape((58,69,86),427,44,392,42,356,50,332,66,317,88,310,113,312,134,322,152,336,163,345,166,339,182,342,199,362,206,392,203,424,203,428,150,428,90,soft=2.4,alpha=.96)
  inner=body.point(lambda q:max(0,min(255,int((q-90)*2.2))))
  shape(dark,352,66,384,56,427,54,427,200,404,196,416,170,412,140,398,120,376,112,352,110,338,96,soft=5,alpha=.88,clip=inner)
  shape(grey,322,92,334,72,358,56,392,47,426,46,400,55,372,64,350,78,336,98,330,116,320,124,314,112,soft=3,alpha=.9,clip=inner)
  shape(pale,326,84,342,67,366,55,396,48,372,58,352,70,338,86,soft=2,alpha=.75,clip=inner)
  for i in range(170):
   t=rnd.random();a=2.75+1.75*t;r=rnd.uniform(.72,1.0)
   u=392+80*r*cos(a);v=118+74*r*sin(a);d=a+.9
   hair(pale if i%3 else dark,(u,v),(u+9*cos(d),v+9*sin(d)),.9,.6,.5,inner)
  # Ear
  shape((40,49,64),384,57,392,41,409,37,418,50,410,62,396,64,soft=.8,clip=None)
  shape(dark,391,57,397,46,407,44,412,52,406,59,soft=1.2)
  # Muzzle
  shape(grey,318,108,336,101,356,106,372,103,384,111,378,122,360,128,344,132,326,130,314,121,soft=2,alpha=.95)
  shape(pale,322,111,338,106,352,111,350,121,336,127,322,122,soft=2.4,alpha=.85)
  shape(pale,358,111,372,107,380,113,372,120,360,123,soft=2.4,alpha=.65)
  shape(dark,328,103,340,99,352,103,346,109,339,111,332,108,soft=.6)
  shape(dark,338,110,341,110,342,124,338,126,soft=.6)
  # Open mouth
  shape((20,30,62),326,127,344,131,364,127,388,121,408,130,418,152,412,176,398,194,374,201,356,198,346,182,344,158,334,142,soft=.8)
  mouth=shape((9,8,14),331,130,348,134,368,130,390,127,404,136,410,154,404,176,388,191,368,194,354,184,350,160,341,143,soft=.6)
  shape((120,18,30),354,170,368,158,390,156,402,164,398,182,382,191,364,191,355,182,soft=1.6,clip=mouth)
  shape((206,28,40),359,174,369,163,380,166,391,161,397,168,393,182,378,188,364,186,soft=1,clip=mouth)
  shape((242,96,104),366,171,378,170,390,168,384,176,370,178,soft=2,alpha=.6,clip=mouth)
  hair((120,10,22),(380,166),(377,186),1.6,1,.9,mouth)
  for u,v,w,h in ((333,131,8,22),(364,130,9,24),(383,127,6,11),(393,128,6,9)):
   shape((238,236,226),u,v,u+w,v-1,u+w*.72,v+h*.55,u+w*.3,v+h,u+w*.12,v+h*.5,soft=.35,corner=58)
   shape((160,160,158),u+w*.62,v,u+w,v-1,u+w*.72,v+h*.55,u+w*.34,v+h*.94,soft=.6,alpha=.6,corner=58)
  for u,v,w,h in ((354,193,7,18),(385,192,8,19),(368,195,5,8),(377,195,5,8)):
   shape((238,236,226),u,v,u+w,v+1,u+w*.7,v-h*.55,u+w*.4,v-h,u+w*.15,v-h*.5,soft=.35,corner=58)
  # Eyes
  for x,y,s in ((338,86,1),(391,88,1)):
   shape(dark,x-20,y+3,x-9,y-9,x+5,y-12,x+19,y-8,x+15,y+3,x+4,y+9,x-9,y+8,soft=1.4,alpha=.92)
   e=shape((176,214,236),x-14,y+1,x-6,y-5,x+4,y-6.6,x+14,y-3.4,x+10,y+2.6,x+2,y+5.6,x-7,y+4.6,soft=.4,corner=66)
   oval((28,84,150),x,y-.8,6.6,6.4,soft=.5,clip=e);oval(blue,x,y,5.6,5.2,soft=.6,clip=e)
   oval((150,214,244),x-.4,y+2.2,3.6,2.2,soft=1,alpha=.9,clip=e)
   oval((5,7,12),x,y-.8,2.3,4.6,soft=.3,clip=e);oval((255,255,255),x+2.2,y-3,1.1,1,soft=.2)
   shape(pale,x-19,y-5,x-8,y-14,x+7,y-15.6,x+20,y-11,x+7,y-12.6,x-7,y-10.6,soft=.8,alpha=.8)
  # Whiskers
  for j in range(4):
   v=112+4.6*j
   hair((232,236,240),(327,v),(281-3*j,101+11*j),1.5,-2.5,.95)
   hair((232,236,240),(368,v-3),(414+2*j,92+9*j),1.4,2,.85)
  # Fur fringe over the lower jaw
  for i in range(60):
   t=rnd.random();u=340+82*t;v=198+4*rnd.random()-6*sin(pi*t)
   hair(grey if i%2 else pale,(u,v),(u+7*(t-.35),v+7+3*rnd.random()),1.2,.5,.7)
  word('PHANTOM PHOREVER',162,168,234,23,(240,240,236),.2)
  word('1974',163,113,35,10,(240,240,236));word('2024',250,74,37,10,(240,240,236))
  shape((206,20,28),166,100.6,186,100.2,186,104.2,165,104.6,corner=20);shape((206,20,28),226,82,243,81.6,242,85.6,225,86,corner=20)
  word('50',206,92,43,30,(214,18,24))
  shape((160,174,192),155,146,289,77.6,292,82,157,150.4,corner=20)
 return art
