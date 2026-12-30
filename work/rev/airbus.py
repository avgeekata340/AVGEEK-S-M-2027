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
BODY=[(0,-1.42,-1.50,.03,-1.46),(.05,-1.2,-1.72,.26,-1.46),(.15,-.99,-1.91,.45,-1.45),(.3,-.8,-2.04,.65,-1.43),(.6,-.5,-2.23,.93,-1.39),(1,-.17,-2.39,1.2,-1.32),(1.5,.22,-2.54,1.48,-1.2),(2,.64,-2.66,1.7,-1.05),(2.5,1.12,-2.76,1.89,-.88),(3,1.54,-2.84,2.04,-.7),(3.5,1.85,-2.89,2.17,-.54),
 (4,2.07,-2.93,2.29,-.4),(5,2.41,-2.98,2.48,-.21),(6,2.65,-3.015,2.62,-.1),(7,2.83,-3.035,2.73,-.05),(8,2.95,-3.045,2.82,-.02),(9.5,3.03,-3.045,2.92,0),(11,3.045,-3.045,2.98,0),(47,3.045,-3.045,2.98,0),(48.5,3.03,-2.86,2.98,.06),(50,3.0,-2.6,2.95,.15),(52,2.91,-2.2,2.81,.32),
 (54,2.79,-1.76,2.52,.5),(56,2.63,-1.3,2.12,.68),(58,2.45,-.82,1.62,.85),(60,2.27,-.34,1.24,1.0),(62,2.08,.14,1.0,1.14),(63.5,1.92,.52,.8,1.24),(64.5,1.76,.78,.52,1.28),(65,1.6,.94,.34,1.28),(65.26,1.44,1.12,.16,1.28)]
exec(part_of('_c={}','# Wing in plan'))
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
def wing(y):return WLE(y),WTE(y)
def lift(y):t=max(0,y-3);k=max(0,(y-28.9)/3.475);return -1.72+.108*t+.0004*t*t+2.12*k**1.9
TAIL=9.395
SLE=table([(.3,57.45),(8.3,63.22),(8.8,63.68),(9.1,64.15),(9.3,64.7),(TAIL,65.3)])
def stab(y):return SLE(y),63.38+.366*(y-.3)
def fin(h):
 le=54.35+.985*(h-2.1);k=max(0,1-(h-2.1)/1.6);le-=1.1*k**2.2
 if h>10.6:le+=.75*((h-10.6)/1.0)**2.6
 return le,62.4+.457*(h-2.1)
TOP=11.6
# windscreen panes: corners as (d, height), first two ahead
PANES=[[(2.03,None),(2.16,.36),(2.78,.98),(2.66,None)],[(2.22,.34),(2.75,.3),(3.28,.98),(2.86,.98)],[(2.84,.3),(3.62,.42),(3.92,.9),(3.36,.98)]]
def corner(q):d,h=q;return d,(.045 if h is None else angle(d,h))
TITLE=(8.6,25.0,angle(12,2.82),angle(12,1.3));REG=(54.3,56.2,angle(55,.62),angle(55,.1))
ATLAS=4096;UX=60;FH=1152;WX=60;WY0=1180;WD=21.5;FX=72;FY0=2720;FD=53.3;SO=(2030,2740);SD=57;NX=3480;TY=3470
WHITE=(243,244,245);LOW=(196,200,204);RED=(200,16,46);NAVY=(28,38,66)
try:import bpy
except ImportError:bpy=None
if bpy is None:
 import numpy as np
 from PIL import Image,ImageDraw,ImageFont,ImageFilter
 r=np.random.default_rng(350);K=2;im=Image.new('RGB',(ATLAS*K,ATLAS*K),WHITE);g=ImageDraw.Draw(im);vy=FH/(2*m.pi);P=lambda d,a:(d*UX*K,(a+m.pi)*vy*K)
 line=(214,217,220);faint=(228,230,232);edge=(120,126,132)
 font=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',s)
 # grey belly, with the soft sweep up at the tail
 seam=lambda d:-1.55 if d<44 else -1.55+(d-44)*.115
 for s in(-1,1):
  t=[P(d,s*angle(d,min(body(d,1)-.02,seam(d)))) for d in[i*.25 for i in range(262)]];g.polygon(t+[P(65.3,s*m.pi),P(0,s*m.pi)],fill=LOW)
 # the grey tulip that opens towards the tail
 def bez(p,n=60):
  o=[]
  for i in range(n+1):
   t=i/n;q=list(p)
   while len(q)>1:q=[tuple(a+(b-a)*t for a,b in zip(u,v)) for u,v in zip(q,q[1:])]
   o.append(q[0])
  return o
 tul=(213,217,221)
 for s in(-1,1):
  at=lambda q:P(q[0],s*angle(q[0],max(body(q[0],2)+.02,min(body(q[0],1)-.02,q[1]))))
  def leaf(a,b):g.polygon([at(q) for q in bez(a)+bez(b)[::-1]],fill=tul)
  leaf([(33,-1.5),(42,-1.0),(48,1.6),(57.5,2.5)],[(33,-1.5),(43,-1.35),(50,.4),(57.5,2.5)])
  leaf([(35,-1.52),(44,-1.4),(51,-.1),(62.5,1.75)],[(35,-1.52),(45,-1.6),(54,-1.2),(62.5,1.75)])
  leaf([(39.5,-.55),(43,.9),(46.5,2.6),(52.5,2.85)],[(39.5,-.55),(43.5,.4),(48,1.9),(52.5,2.85)])
  leaf([(37,-1.54),(46,-1.75),(52,-1.9),(58.5,-.35)],[(37,-1.54),(46,-1.9),(52,-2.15),(58.5,-.35)])
 rings=[1.3,5.7,9.6,14.2,18,21.6,28,35.8,40.5,44.5,49.5,54,58.3,62]
 for d in rings:g.line([P(d,-m.pi),P(d,m.pi)],fill=line,width=2)
 for s in(-1,1):
  for a in(.75,1.62,2.45):g.line([P(5.7,s*a),P(58.3,s*a)],fill=faint,width=2)
 def door(s,d0,d1,h0,h1,w=5,c=edge):
  a=[angle((d0+d1)/2,h1)*s,angle((d0+d1)/2,h0)*s];p,q=P(d0,min(a)),P(d1,max(a));g.rounded_rectangle([*p,*q],22,outline=c,width=w);return p,q
 for s in(-1,1):
  for d0 in(6.3,18.3,37.3,51.9):
   door(s,d0,d0+1.12,-.5,1.62);mid=P(d0+.56,s*angle(d0,.62));g.rounded_rectangle([mid[0]-12,mid[1]-16,mid[0]+12,mid[1]+16],9,fill=(26,30,36))
 door(1,10.2,13.0,-2.3,-.5,4);door(1,45.6,48.3,-2.2,-.45,4);door(-1,49.5,50.4,-1.9,-.95,4)
 # the black mask round the windscreen, swept up at the rear
 mask=[(1.93,None),(2.08,.27),(2.7,.16),(3.6,.27),(4.02,.5),(4.12,.98),(3.86,1.13),(3.3,1.12),(2.8,1.12),(2.74,None)];mk=(20,21,24)
 pts=[(corner(q)[0],corner(q)[1] if q[1] is not None else 0) for q in mask];g.polygon([P(d,a) for d,a in pts]+[P(d,-a) for d,a in pts[::-1]],fill=mk);g.line([P(d,a) for d,a in pts]+[P(d,-a) for d,a in pts[::-1]],fill=mk,width=18,joint='curve')
 # wing: grey box, light edges, control surface gaps
 for k,ox in enumerate((0,1980)):
  at=lambda y,c:((ox+y*WX)*K,(WY0+(wing(y)[0]+(wing(y)[1]-wing(y)[0])*c-WD)*WX)*K)
  ys=[2.5,3.3,4.7,7.2,10.4,13.2,16.6,20.4,24.4,28.9]
  strip=lambda c0,c1,col,Y=ys:g.polygon([at(y,c0) for y in Y]+[at(y,c1) for y in Y[::-1]],fill=col)
  g.rectangle([ox*K,WY0*K,(ox+1970)*K,(WY0+1530)*K],fill=(202,205,208));strip(.16,.72,(186,190,194) if not k else (204,207,210))
  for c in(.16,.42,.72):g.line([at(y,c) for y in ys],fill=(172,176,180),width=3)
  for y in(6,8.6,11.5,14,16.6,19,21.6,24.4,26.8):g.line([at(y,.16),at(y,.72)],fill=(180,184,188),width=2)
  fine=[29+.1*i for i in range(34)]+[32.375] # red tips
  g.polygon([at(y,-.05) for y in fine]+[at(y,1.05) for y in fine[::-1]],fill=RED)
  for y0,y1 in((4.8,9.7),(11.6,15.4),(15.5,19.2),(19.3,22.9),(23,26),(26.1,28.8)):
   if not k:Y=[y0+(y1-y0)*i/6 for i in range(7)];g.line([at(y0,0)]+[at(y,.1 if y>6 else .08) for y in Y]+[at(y1,0)],fill=(150,155,160),width=4)
  if k:
   for y in(5,7.2,9,12,14,16,18,20.5,23,25.5):x,yy=at(y,.4);g.ellipse([x-34,yy-17,x+34,yy+17],outline=(176,180,184),width=3)
 for ox in(0,1010):
  F=lambda d,h:((ox+(d-FD)*FX)*K,(FY0+(TOP+.1-h)*FX)*K);g.rectangle([ox*K,FY0*K,(ox+1000)*K,(FY0+735)*K],fill=RED)
  R=lambda h,c:fin(h)[0]+(fin(h)[1]-fin(h)[0])*c;dk=(168,12,36)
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
 body_=im.copy();out_=[]
 for i,s_ in enumerate((-1,1)):out_.append((decal('TURKISH AIRLINES',186,*TITLE,s_,2300,280),(0,TY+i*290)));out_.append((decal('TC-LGA',60,*REG,s_,330,90),(3340,TY+i*100)))
 for o,p in out_:im.paste(o,p)
 def emblem(n,ground,disc,ring,bird):
  q=4*n;o=Image.new('RGB',(q,q),ground);e=ImageDraw.Draw(o);u=lambda x,y:((x*.5+.5)*q,(.5-y*.5)*q)
  e.ellipse([*u(-.95,.95),*u(.95,-.95)],fill=ring);e.ellipse([*u(-.88,.88),*u(.88,-.88)],fill=disc)
  # the wild goose: a long body rising to the right, one wing swept up and back
  a=bez([(-.9,-.12),(-.35,-.3),(.12,-.32),(.38,.1),(.88,.2)]);b=bez([(-.88,-.2),(-.3,-.46),(.24,-.52),(.44,-.02),(.88,.2)]);e.polygon([u(*p) for p in a+b[::-1]],fill=bird)
  a=bez([(-.1,-.29),(-.02,.12),(-.18,.5),(-.52,.74)]);b=bez([(.2,-.24),(.2,.2),(-.06,.58),(-.52,.74)]);e.polygon([u(*p) for p in a+b[::-1]],fill=bird)
  a=bez([(.12,-.27),(.3,.05),(.32,.4),(.14,.88)]);b=bez([(.3,-.2),(.46,.12),(.44,.5),(.14,.88)]);e.polygon([u(*p) for p in a+b[::-1]],fill=bird)
  return o.resize((n,n),Image.LANCZOS)
 im.paste(emblem(600,RED,RED,(250,250,250),(250,250,250)),(2320,TY));im.paste(emblem(380,WHITE,RED,RED,(250,250,250)),(2940,TY))
 A=np.asarray(im).astype(np.float32);n=r.normal(0,1,(256,256)).astype(np.float32);A[:TY-10]*=(1+np.asarray(Image.fromarray(n).resize((ATLAS,ATLAS),Image.BICUBIC))[...,None]*.004)[:TY-10]
 Image.fromarray(np.clip(A,0,255).astype(np.uint8)).save(ART,quality=88,subsampling=0);print(ART,ART.stat().st_size);sys.exit()
# ---------------------------------------------------------------- Blender
GREY=(206,209,212);exec(part_of('import bmesh','# Fuselage; the seam'))
GLOSS=lambda a,k:setattr(a.node_tree.nodes['Principled BSDF'].inputs['Roughness'],'default_value',k)
GLOSS(SKIN,.3);GLOSS(PLAIN,.32);SEE=mat('Window',(18,22,28),.2,.12,emit=(0,0,0));TITAN=mat('Titan',(150,142,132),.85,.34);WHITEP=mat('White',WHITE,.05,.3);REDP=mat('RedP',(200,16,46),.05,.3)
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
for s in(-1,1):
 for pane in PANES:patch('Glass',GLASS,s,[corner(q) for q in pane],o_=.008)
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
 for n_,(d0,d1,a0,a1),q in(('Title',TITLE,(0,TY+(290 if s>0 else 0),2300,280)),('Reg',REG,(3340,TY+(100 if s>0 else 0),330,90))):patch(n_,SKIN,s,[(d0,a0),(d1,a0),(d1,a1),(d0,a1)],U(*q),.007,20 if d0<20 else 8,8)
exec(part_of('def foil(c)','def surface('));exec(part_of('def face(o,want)','taper='));exec(part_of('def cap(y,end)','wy=sorted'))
taper=lambda y:.135 if y<3 else .135-.03*(y-3)/8 if y<11 else .105-.012*min(1,(y-11)/18)
wy=sorted({1.2,2.4,2.98,3.3,3.35,3.8,3.9,4.7,6,7.2,7.3,8.4,9.6,10.4,10.6,10.9,11,11.7,13.2,15.4,15.5,17.5,20,20.3,20.6,22.5,24.4,24.5,26.5,28.4,28.8,29.3,*[29.6+.2*i for i in range(13)],32.1,32.2,32.27,32.32,32.35,HALF})
exec(part_of('movers={}','Z=Vector'));Z=Vector((0,0,1));tipk=lambda y:1 if y<31.9 else m.sqrt(max(.004,1-((y-31.9)/.476)**2))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,wing,lambda y:taper(y)*tipk(y),lambda d,y,z:(d,s*y,lift(y)+z+.016*(wing(y)[0]+wing(y)[1]-2*d)*max(0,1-y/HALF)),lambda t,y,d:((0 if t else 1980)+y*WX,WY0+(d-WD)*WX),
  [('Flap1'+k,3.35,10.6,.87,.1),('Flap2'+k,11,20.3,.82,.1),('Aileron1'+k,20.6,24.4,.75,.6),('Aileron2'+k,24.5,28.8,.75,.6)],[('Spoiler1'+k,3.9,7.2,.755,.865),('Spoiler2'+k,7.3,10.4,.755,.865),('Spoiler3'+k,11,15.4,.7,.815),('Spoiler4'+k,15.5,20,.7,.815)],(Z,-Z))
 cutsurface('Stab',[.3,.7,1.3,2.2,3.6,5,6.4,7.6,8.3,8.7,8.8,8.95,9.1,9.2,9.3,9.35,TAIL],stab,lambda y:.1*(1 if y<9 else m.sqrt(max(.004,1-((y-9)/.396)**2))),lambda d,y,z:(d,s*y,1.25+.095*y+z),lambda t,y,d:((SO[0] if t else SO[1])+y*FX,FY0+(d-SD)*FX),[('Elevator'+k,1.3,8.7,.7,.5)],[],(Z,-Z))
fh=[1.6,2.1,2.3,2.6,2.9,3.3,3.7,4.4,5.4,6.6,7.8,9,10.2,10.6,10.9,11.2,11.4,11.5,11.56,TOP]
cutsurface('Fin',fh,fin,lambda h:(.1-.04*max(0,1-(h-2.1)/1.8))*(1 if h<11.3 else m.sqrt(max(.004,1-((h-11.3)/.301)**2))),lambda d,h,z:(d,z,h),lambda t,h,d:((1010 if t else 0)+(d-FD)*FX,FY0+(TOP+.1-h)*FX),[('Rudder',2.6,11.2,.67,.5)],[],(Vector((1,0,0)),Vector((-1,0,0))))
# the emblem on the fin, just proud of its skin and clear of the rudder
half_=lambda d,h:(lambda a,b:foil(max(0,min(1,(d-a)/(b-a)))))(*fin(h))
def finside(d,h,s):a,b=fin(h);u=foil((d-a)/(b-a));T=(.1-.04*max(0,1-(h-2.1)/1.8))*(b-a);return (d,(u[0] if s>0 else u[1])*T+s*.012,h)
for s in(-1,1):
 cx,cy,rr=61.75,6.75,1.95
 for c0,c1,own in((.03,.668,0),(.69,.985,1)): # one piece on the fin, one that turns with the rudder
  v,uv=[],[];n,l=26,24 if own<1 else 12
  for i in range(n+1):
   h=cy-rr+2*rr*i/n;a,b=fin(h)
   for j in range(l+1):d=a+(b-a)*(c0+(c1-c0)*j/l);v.append(finside(d,h,s));q=max(-.99,min(.99,(d-cx)/rr));e=max(-.99,min(.99,(h-cy)/rr));uv.append((2320+600*((q+1)/2 if s<0 else 1-(q+1)/2),TY+600*(1-e)/2))
  f=[q for i in range(n) for j in range(l) for q in[(i*(l+1)+j,i*(l+1)+j+1,(i+1)*(l+1)+j+1,(i+1)*(l+1)+j)]]
  o=add('Mark',v,f,SKIN,uv);face(o,Vector((s,0,0)))
  if own:
   parts['Mark'].remove(o);r_=movers['Rudder'][0];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);r_.select_set(True);bpy.context.view_layer.objects.active=r_;bpy.ops.object.join()
exec(part_of('def tube(name','# CFM56-2'))
# Rolls-Royce Trent XWB: 3 m fan, long cowl, hot nozzle and plug behind it.
def spun(name,mt,rows,c,n=64,uv=None,inside=False):
 g=[[(d,c[0]+R*m.sin(2*m.pi*j/n),c[1]+R*m.cos(2*m.pi*j/n)-(.05*R if m.cos(2*m.pi*j/n)<0 else 0)*0) for j in range(n+(1 if uv else 0))] for d,R in rows];return outward(loft(name,g,mt,not uv,uv),inside)
fans=[]
for y in(-10.5,10.5):
 z=-2.76;i0=21.97;c=(y,z);nz=lambda rows:[(i0+a,b) for a,b in rows]
 spun('Cowl',SKIN,nz([(.27,1.775),(.4,1.82),(.7,1.895),(1.1,1.95),(1.7,1.99),(2.4,2.0),(3.2,1.98),(4,1.91),(4.8,1.79),(5.4,1.675),(5.98,1.55)]),c,uv=lambda i,j,p:(NX+(p[0]-i0)/5.98*560,FY0+j/64*735))
 spun('Lip',LIP,nz([(.34,1.5),(.16,1.53),(.05,1.585),(0,1.645),(.02,1.7),(.1,1.74),(.27,1.775)]),c);face(parts['Lip'][-1],Vector((0,1,0)))
 spun('Duct',PLAIN,nz([(.34,1.5),(.8,1.49),(1.5,1.52)]),c,inside=True);spun('Back',DARK,nz([(5.98,1.55),(5.97,1.52),(4.6,1.6),(4.6,1.0)]),c,inside=True)
 spun('Core',TITAN,nz([(4.6,1.12),(5.4,1.17),(6.0,1.12),(6.7,.98),(7.4,.8),(7.42,.77),(6.9,.76)]),c,48);tube('Hot',DARK,nz([(6.95,.78),(6.95,.02)]),c,28,caps=(0,0));tube('Plug',TITAN,nz([(6.9,.56),(7.3,.52),(7.8,.33),(8.25,.08),(8.3,.02)]),c,28,caps=(0,1));tube('Hole',DARK,nz([(1.75,1.52),(1.75,.02)]),c,32,caps=(0,0))
 g=[]
 for d,b,t,w in((1.5,1.94,1.96,.03),(1.9,1.92,2.05,.16),(2.8,1.88,2.17,.26),(4.2,1.75,2.2,.31),(5.6,1.5,2.12,.33),(6.6,1.02,2.05,.33),(7.6,.82,1.85,.31),(9,1.02,1.75,.26),(10.6,1.5,1.72,.16),(11.6,1.6,1.68,.03)):g.append([(i0+d,y-w,z+b),(i0+d,y+w,z+b),(i0+d,y+w,z+t-.07),(i0+d,y+w*.5,z+t),(i0+d,y-w*.5,z+t),(i0+d,y-w,z+t-.07)])
 outward(loft('Pylon',g,PLAIN,True,None,(1,1),smooth=False))
 # emblem on both sides of the cowl
 for e in(-1,1):
  n=10;v,uv=[],[];Rr=lambda d:next(p[1]+(q[1]-p[1])*(d-p[0])/(q[0]-p[0]) for p,q in zip([(1.1,1.95),(1.7,1.99),(2.4,2.0),(3.2,1.98),(4,1.91)],[(1.7,1.99),(2.4,2.0),(3.2,1.98),(4,1.91)]) if p[0]<=d<=q[0])
  for i in range(n+1):
   for j in range(n+1):
    a,b=i/n*2-1,j/n*2-1;d=2.35+.78*a;q=m.pi/2*e*1.0-e*.78*b/2.0-e*.12;R=Rr(d)+.008;v.append((i0+d,y+R*m.sin(q),z+R*m.cos(q)));uv.append((2940+380*((a+1)/2 if e<0 else 1-(a+1)/2),TY+380*(1-b)/2))
  f=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(n) for j in range(n) if m.hypot((i+.5)/n*2-1,(j+.5)/n*2-1)<1.08];o=add('Badge',v,f,SKIN,uv);face(o,Vector((e,0,0)))
 for e in(-1,1): # strakes
  a=e*.8;p=lambda d,o:(i0+d,y+(1.97+o)*m.sin(a),z+(1.97+o)*m.cos(a));loft('Strake',[[p(1.3,0),p(2.7,0)],[p(2.0,.02),p(2.7,.3)]],PLAIN,False,smooth=False)
 if not fans:
  v,f=[],[]
  for b in range(22): # wide, swept blades
   q0=2*m.pi*b/22;k=len(v)
   for i in range(9):
    t=i/8;R=.36+1.12*t;tw=.38+.72*t;w=.2+.1*m.sin(m.pi*t*.75);sw=.1*m.sin(m.pi*t)-.16*t*t
    for e in(-1,-.33,.33,1):o_=e*w;v.append((20+sw*.6+o_*m.cos(tw)*1.05,R*m.sin(q0+sw*.35+o_*m.sin(tw)/R),R*m.cos(q0+sw*.35+o_*m.sin(tw)/R)))
    if i:
     for e in range(3):a=k+4*i+e;f.append((a-4,a-3,a+1,a))
  fan=add('Fan0',v,f,FAN);s0=tube('Spin',DARK,[(20-.62,.015),(20-.52,.09),(20-.3,.21),(20-.08,.31),(20.1,.375)],(0,0),32,caps=(1,0))
  sw=[(20-.5+.42*i/14,(.115+.2*i/14)*m.sin(2.4*i/14+e),(.115+.2*i/14)*m.cos(2.4*i/14+e)) for i in range(15) for e in(0,.3)];s1=add('Spin',sw,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(14)],mat('Swirl',(236,238,238),0,.5));s1.data.materials[0].use_backface_culling=False
  bpy.ops.object.select_all(action='DESELECT')
  for q in(fan,s0,s1):q.select_set(True)
  bpy.context.view_layer.objects.active=fan;bpy.ops.object.join();parts.pop('Spin');parts.pop('Fan0')
 else:fan=fans[0].copy();bpy.context.collection.objects.link(fan)
 fans.append(fan);fan.name='Fan%d'%len(fans);fan.location=(y,-(i0+1.3-20),z)
# belly fairing: the skin itself, swelling round the wing box and the wheel bay
ez=lambda t:(lambda q:q*q*(3-2*q))(max(0,min(1,t)));F0,F1=19.5,42.8;K=68
sd=sorted({*MB,*[F0+(F1-F0)*i/46 for i in range(47) if min(abs(F0+(F1-F0)*i/46-k) for k in MB)>.12]});sa=[m.radians(95+2.5*j) for j in range(K+1)]
swell=lambda d,a:-.012+.55*ez((d-F0)/6)*ez((F1-d)/8.5)*ez((min(a,2*m.pi-a)-1.62)/.6)
fr=[[(d,*skin(d,a,swell(d,a))) for a in sa] for d in sd]
o=loft('Fairing',fr,SKIN,False,lambda i,j,p:(sd[i]*fx,FH*max(.004,min(.996,((sa[j]+m.pi)%(2*m.pi))/(2*m.pi)))));face(o,Vector((0,0,-1)))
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
 for q in(0,.32):p=skin(3.35,s*m.radians(104)+s*q*.45,.0);e=skin(3.35,s*m.radians(104)+s*q*.45,.16);rod('Probe',STEEL,(3.35,*p),(3.3,*e),.02,.016);rod('Probe',STEEL,(3.3,*e),(3.02,*e),.018,.01)
tube('Apu',DARK,[(65.22,.13),(64.95,.12),(64.95,.01)],(0,1.28),20,caps=(0,0));tube('Apu',STEEL,[(65.1,.2),(65.34,.165),(65.34,.14),(65.1,.13)],(0,1.28),20,caps=(0,0))
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'a350.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
