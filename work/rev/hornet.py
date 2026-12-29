"""F/A-18E Super Hornet of the US Navy, VFA-143. Blender 4.3 (bpy).
  python3 hornet.py            paints texture/hornet.jpg (hornet_paint.py)
  <python with bpy> hornet.py  builds konya/hornet.glb
Shares its tools with tanker.py. Measured off the maker's three-view: 18.38 m long,
13.62 m over the wing-tip missiles, 4.88 m high.
d = metres aft of the nose, x = to the right, h = above the ground."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'hornet.jpg'
SRC=(here/'tanker.py').read_text()
def part_of(a,b):i=SRC.index(a);return SRC[i:SRC.index(b,i)]
D0=10.6 # the station that becomes z = 0 in the game
# ---- lines. d, top, bottom, half width, height of the greatest width
BODY=[(0,1.725,1.715,.005,1.72),(.04,1.79,1.655,.07,1.72),(.15,1.87,1.6,.135,1.725),(.4,2.01,1.55,.235,1.75),(.8,2.17,1.515,.34,1.8),(1.3,2.34,1.49,.43,1.86),(1.9,2.5,1.475,.505,1.93),(2.6,2.655,1.465,.55,2.0),(3.3,2.785,1.46,.575,2.06),(4.2,2.8,1.455,.59,2.1),(5.4,2.82,1.455,.6,2.12),(6.4,2.99,1.455,.6,2.15),(6.9,3.1,1.46,.59,2.2),
 (7.6,3.12,1.6,.56,2.25),(8.6,3.115,1.8,.5,2.3),(9.8,3.09,1.95,.43,2.35),(11.2,3.01,2.0,.35,2.35),(12.6,2.9,2.0,.27,2.35),(14,2.79,2.0,.2,2.35),(15.4,2.67,2.0,.13,2.3),(16.4,2.5,2.0,.07,2.22),(16.9,2.36,1.95,.035,2.15),(17.25,2.2,2.05,.02,2.12)]
exec(part_of('_c={}','def angle'))
def curve(rows,d):
 """The same smooth curve through (x, y) pairs."""
 key=id(rows)
 if key not in _tab:_tab[key]=rows
 global BODY,_c
 a,b=BODY,_c;BODY,_c=rows,_store.setdefault(key,{});v=body(d,1);BODY,_c=a,b;return v
_tab,_store={},{}
LEX=[(4.18,.5),(4.32,.62),(4.6,.745),(5.06,.945),(5.5,1.1),(6.0,1.28),(6.5,1.47),(7.07,1.655),(7.6,1.775),(8.14,1.855),(8.7,1.905),(9.2,1.93),(9.5,1.9),(9.9,1.45),(10.4,1.34),(13.3,1.29),(14.4,1.17),(15.6,1.04),(16.6,.95)]
EDGE=[(4.18,2.47),(6,2.41),(8,2.33),(9.3,2.3),(10,2.36),(11.5,2.42),(13.4,2.42),(15,2.32),(16.6,2.12)] # height of that edge
DECK=[(4.18,2.49),(5.5,2.5),(7,2.6),(8.5,2.72),(10,2.78),(11.5,2.77),(13,2.7),(14.5,2.58),(16,2.38),(16.6,2.2)] # height beside the spine
KEEL=[(6.7,1.46),(8,1.45),(9,1.38),(10,1.2),(11,1.13),(12.4,1.15),(13.6,1.24),(14.8,1.42),(15.8,1.65),(16.7,1.95)]
#       d   outer top     inner top    outer low    inner low   squareness
DUCT=[(8.32,(1.41,2.17),(.73,2.15),(1.0,1.12),(.55,1.1),5.5),(8.9,(1.42,2.19),(.7,2.2),(1.03,1.09),(.5,1.09),5),(9.8,(1.41,2.32),(.5,2.4),(1.09,1.075),(.4,1.075),4.4),(11,(1.38,2.52),(.2,2.6),(1.14,1.09),(.24,1.09),3.9),(12.4,(1.32,2.64),(.1,2.7),(1.13,1.13),(.12,1.13),3.5),
 (13.6,(1.24,2.66),(.05,2.68),(1.1,1.2),(.06,1.2),3.1),(14.6,(1.13,2.63),(.01,2.63),(1.06,1.32),(.02,1.32),2.7),(15.5,(1.03,2.58),(-.01,2.58),(1.02,1.45),(-.01,1.45),2.35),(16.2,(.975,2.53),(.005,2.53),(.975,1.56),(.005,1.56),2.1),(16.72,(.945,2.5),(.035,2.5),(.945,1.6),(.035,1.6),2)]
RAKE=lambda h:1.42*max(0,2.17-h)/1.07
def wing(y):
 le=9.2+.5*(y-1.93)-(.15 if y>4.48 else 0);te=13.56-.026*(y-1.3);return le,te
HALF=6.38
def lift(y):return 2.4-.078*(y-1.3)
def stab(y):return 14.4+1.02*(y-1.0),17.17+.573*(y-.87) if y<=2.98 else 18.38-.61*(y-2.98)
TAIL=3.52
def fin(t):return 12.66+.845*t,15.64+.206*t
CANT=m.radians(20.5);FINX,FINH,FT=1.0,2.5,2.54
ATLAS=4096;S1=150;S2=220
TOPV,LOWV=1022,3072 # centre lines of the plan views
SIDEU={1:2815,-1:3440} # right side, left side: height runs across, d runs down
FINAT={(1,1):(30,60),(-1,1):(30,1400),(1,0):(30,2110),(-1,0):(30,3450)} # (side, outer face)
def plan_uv(d,x,top):return 20+d*S1,(TOPV if top else LOWV)+x*S1
def side_uv(d,h,s):return SIDEU[s]+(h-.92)*S2,30+d*S2
def fin_uv(d,t,s,outer):u,v=FINAT[(s,outer)];return u+(d-12.6)*S2,v+(2.62-t)*S2
GREY=(136,147,155)
try:import bpy
except ImportError:bpy=None
if bpy is None:exec((here/'hornet_paint.py').read_text());sys.exit()
# ---------------------------------------------------------------- Blender
exec(part_of('import bmesh','# Fuselage; the seam').replace('(d-20)','(d-D0)'))
exec(part_of('def tube(name','# CFM56-2'))
SHELL=mat('Shell',(132,136,138),.1,.6);SEAL=mat('Seal',(58,62,66),.1,.7);WHITE=mat('White',(226,227,224),.1,.42);TITAN=mat('Titan',(112,104,96),.82,.42);PETAL=mat('Petal',(104,97,90),.75,.46);HOT=mat('Hot',(34,31,30),.4,.7);HOT.use_backface_culling=False
CANOPY=mat('Canopy',(120,112,86),.0,.05);SUIT=mat('Suit',(84,92,74),0,.85);HELMET=mat('Helmet',(206,208,206),.1,.4);VISOR=mat('Visor',(18,20,24),.4,.1)
LIGHTG=mat('LightG',(158,166,170),.12,.58)
def project(o,edge=.62):
 """Faces take their paint from the view they face."""
 me=o.data;L=me.uv_layers[0].data
 for p in me.polygons:
  n=p.normal;v='z' if abs(n.z)>(.86 if edge>.7 and p.center.z>1.9 else .62) else 'x';s=1 if (p.center.x>0) else -1
  if v=='x' and abs(n.x)>.05:s=1 if n.x>0 else -1
  for li,vi in zip(p.loop_indices,p.vertices):
   c=me.vertices[vi].co;d,x,h=D0-c.y,c.x,c.z;u=plan_uv(d,x,n.z>0) if v=='z' else side_uv(d,h,s);L[li].uv=(u[0]/ATLAS,1-u[1]/ATLAS)
 return o
def drop(o,test):
 b=bmesh.new();b.from_mesh(o.data)
 bmesh.ops.delete(b,geom=[f for f in b.faces if (lambda c:test(D0-c.y,c.x,c.z))(f.calc_center_median())],context='FACES');b.to_mesh(o.data);b.free();return o
CAN=[(3.3,2.785,.10),(3.42,2.87,.23),(3.6,2.985,.31),(3.85,3.115,.375),(4.15,3.245,.43),(4.47,3.345,.47),(4.85,3.41,.49),(5.3,3.435,.495),(5.75,3.41,.485),(6.15,3.335,.45),(6.5,3.235,.395),(6.8,3.14,.33),(6.98,3.09,.25)]
CT=[(r[0],r[1]) for r in CAN];CW=[(r[0],r[2]) for r in CAN]
# Forward fuselage and spine in one skin.
N=72;CK=(3.5,6.5);WN=(3.95,5.75)
ds=sorted({0,.012,.04,.09,.15,.25,.4,.6,.8,1.05,1.3,1.6,1.9,2.25,2.6,2.95,3.3,3.42,CK[0],*[3.5+.25*i for i in range(13)],6.7,6.9,7.2,7.6,8,8.6,9.2,9.8,10.5,11.2,11.9,12.6,13.3,14,14.7,15.4,16,16.4,16.9,17.25,*WN})
def core(d,a):
 x,h=skin(d,a)
 return d,x,h
bodyskin=outward(loft('Body',[[core(d,-m.pi+2*m.pi*j/N) for j in range(N)] for d in ds],SKIN,True,None,(1,1)))
drop(bodyskin,lambda d,x,h:CK[0]<d<CK[1] and h>2.45 and abs(x)<curve(CW,d)-.02 and h>body(d,4)+.5*(body(d,1)-body(d,4)));project(bodyskin,.86)
# Lower fuselage between the ducts.
def keel(d,a):
 b=curve(KEEL,d);w=.6 if d<8 else .6;z=2.15;t=2.35;c,s=m.cos(a),m.sin(a);p=2/(2+2.2*max(0,min(1,(d-6.7)/2)))
 return d,w*m.copysign(abs(s)**p,s),z+(t-z if c>0 else z-b)*m.copysign(abs(c)**p,c)
project(outward(loft('Keel',[[keel(d,2*m.pi*j/48) for j in range(48)] for d in [6.7+.4*i for i in range(23)]],SKIN,True,None,(1,1))))
# The deck: leading-edge extensions, shoulders and the blend into the spine.
def decktop(d,x):
 e,hE,hI=curve(LEX,d),curve(EDGE,d),curve(DECK,d);q=max(0,min(1,(abs(x)-.45)/max(.05,e-.45)));k=1-q
 rise=k*k*(3-2*k)*.45+(1-(1-k)**2)*.55
 return hE+(hI-hE)*rise
dd=sorted({4.18,4.24,4.32,4.45,4.6,4.8,5.06,5.3,5.5,5.75,6,6.25,6.5,6.8,7.07,7.35,7.6,7.9,8.14,8.4,8.7,9,9.2,9.4,9.55,9.7,9.9,10.15,10.4,10.9,11.5,12.1,12.7,13.3,13.8,14.4,14.8,15.2,15.5})
QT=[0,.18,.34,.48,.6,.7,.79,.87,.93,.97,1]
def deckring(d):
 e=curve(LEX,d);thin=.018 if d<9.3 else .12
 up=[(x,decktop(d,x)) for x in[e*q for q in QT]];lo=[(x,curve(EDGE,d)-thin-(.13 if d<9.3 else .3)*(1-(x/e))**1.3) for x,_ in up]
 half=up+lo[::-1]
 return [(d,x,h) for x,h in half]+[(d,-x,h) for x,h in half[::-1]][1:-1]
deck=project(outward(loft('Deck',[deckring(d) for d in dd],SKIN,True,None,(1,1))));deck.data.polygons.foreach_set('use_smooth',[True]*len(deck.data.polygons))
# Air ducts and engine bays, from the raked caret mouths to the nozzles.
def quad(row,a,o=0):
 d,A,Bb,C,D,n=row;p=2/n;c,s=m.cos(a),m.sin(a);u=(1+m.copysign(abs(s)**p,s))/2;v=(1+m.copysign(abs(c)**p,c))/2
 x=(D[0]*(1-u)+C[0]*u)*(1-v)+(Bb[0]*(1-u)+A[0]*u)*v;h=(D[1]*(1-u)+C[1]*u)*(1-v)+(Bb[1]*(1-u)+A[1]*u)*v
 mx=(A[0]+Bb[0]+C[0]+D[0])/4;mh=(A[1]+Bb[1]+C[1]+D[1])/4;return x+(mx-x)*o,h+(mh-h)*o
rowsD=[(r[0],r[1][0],r[1][1],r[2][0],r[2][1],r[3][0],r[3][1],r[4][0],r[4][1],r[5]) for r in DUCT]
col=[[(r[0],r[k]) for r in rowsD] for k in range(1,10)]
def ductrow(d):v=[curve(c,d) for c in col];return (d,(v[0],v[1]),(v[2],v[3]),(v[4],v[5]),(v[6],v[7]),v[8])
KQ=56
for s in(-1,1):
 def ring(d,o=0,push=0):
  r=ductrow(d);out=[]
  for j in range(KQ):
   x,h=quad(r,2*m.pi*j/KQ,o);k=max(0,1-(d-8.32)/3.2);out.append((d+RAKE(h)*k+push,s*x,h))
  return out
 st=[8.32,8.5,8.75,9.1,9.5,9.9,10.3,10.75,11.3,11.9,12.45,12.8,13.4,14,14.5,15,15.5,15.9,16.3,16.6,16.72]
 project(outward(loft('Duct',[ring(d) for d in st],SKIN,True)))
 # rounded lip, painted duct and the dark depth of the S-bend
 o=loft('Lip',[ring(8.32),ring(8.32,.012,-.018),ring(8.32,.035,-.012),ring(8.4,.05)],LIGHTG,True);outward(o)
 b=[ring(8.4,.05),ring(9.0,.07),ring(9.8,.1)];outward(loft('DuctIn',b,LIGHTG,True),True)
 g=[ring(9.8,.1)]
 for i in range(1,7):
  q=i/6;g.append([(p[0]+1.5*q,p[1]*(1-q*.45)+s*.5*q*.45,p[2]*(1-q*.55)+2.0*q*.55) for p in ring(9.8,.1+.12*q)])
 outward(loft('DuctIn',g,HOT,True,None,(0,1)),True)
 # splitter between duct and fuselage, just off the skin
 loft('Split',[[(8.2,s*.6,2.2),(9.5,s*.56,1.15)],[(9.6,s*.75,2.2),(9.9,s*.6,1.15)]],LIGHTG,False,smooth=False)
# F414 nozzles: a titanium collar, twelve petals and the hot section inside.
NZ=16.72
for s,k in((-1,'L'),(1,'R')):
 c=(s*.49,2.05);n=72
 tube('Collar',TITAN,[(NZ-.06,.452),(NZ,.462),(NZ+.05,.458),(NZ+.16,.45)],c,n,caps=(0,0))
 g=[]
 for d,R,ri in((0,.45,.006),(.1,.452,.012),(.28,.438,.016),(.44,.405,.016),(.58,.375,.013),(.65,.362,.01)):
  g.append([(NZ+.14+d,c[0]+(R-ri*(abs(((j/n*24)%1)-.5)*2)**3)*m.sin(2*m.pi*j/n),c[1]+(R-ri*(abs(((j/n*24)%1)-.5)*2)**3)*m.cos(2*m.pi*j/n)) for j in range(n)])
 o=outward(loft('Pet',g,PETAL,True))
 g=[[(NZ+.79,*p[1:]) for p in g[-1]]]+[[(d,c[0]+R*m.sin(2*m.pi*j/n),c[1]+R*m.cos(2*m.pi*j/n)) for j in range(n)] for d,R in((NZ+.775,.342),(NZ+.6,.335),(NZ+.3,.36))]
 outward(loft('Pet',g,HOT,True),True)
 bpy.ops.object.select_all(action='DESELECT');os=parts.pop('Pet')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0];bpy.ops.object.join();o=os[0];o.name=o.data.name='Nozzle'+k;o.data.transform(Matrix.Translation(-B(NZ+.14,*c)));o.location=B(NZ+.14,*c)
 tube('Hot',HOT,[(NZ+.44,.355),(NZ-.3,.4),(NZ-1.1,.4)],c,40,True,(0,0));tube('Hot',HOT,[(NZ-1.1,.4),(NZ-1.1,.01)],c,40,caps=(0,0))
 for R in(.33,.24,.15):tube('Hot',TITAN,[(NZ-.8,R),(NZ-.86,R-.012),(NZ-.8,R-.024)],c,32,caps=(0,0))
 for j in range(16):q=2*m.pi*j/16;rod('Hot',TITAN,(NZ-.83,c[0]+.12*m.sin(q),c[1]+.12*m.cos(q)),(NZ-.83,c[0]+.38*m.sin(q),c[1]+.38*m.cos(q)),.008,n=5)
 tube('Hot',TITAN,[(NZ-1.05,.17),(NZ-.75,.14),(NZ-.5,.07),(NZ-.4,.01)],c,24,caps=(0,0))
# ---- flying surfaces
exec(part_of('def foil(c)','def surface('));CH=[(1-m.cos(m.pi*i/18))/2 for i in range(19)]
exec(part_of('def surface(','taper='))
exec(part_of('def cap(y,end)','wy=sorted'));movers={};Z=Vector((0,0,1))
# cutsurface learns to cut leading-edge flaps too: a sixth value marks them.
cs=part_of('def cutsurface(','Z=Vector')
cs=cs.replace("any(r[1]<y<r[2] and c>r[3] for r in regions)","any(r[1]<y<r[2] and (c<r[3] if len(r)>5 else c>r[3]) for r in regions)")
cs=cs.replace("for part,y0,y1,c0,sh in regions:","for part,y0,y1,c0,sh,*fr in regions:\n  sg=-1 if fr else 1")
cs=cs.replace("back=[c for c in C if c>=c0]","back=[c for c in C if c>=c0] if not fr else [c for c in C if c<=c0][::-1]")
cs=cs.replace("c0-.004","c0-.004*sg").replace("c0-.03","c0-.03*sg").replace("c0-.012","c0-.012*sg").replace("c0-.02,","c0-.02*sg,").replace("c0+.02","c0+.02*sg")
exec(cs)
def snagplan(y):
 le,te=wing(y);k=1-cap(y,HALF);return le+.12*k,te-.05*k
wy=sorted({.95,1.3,1.52,1.6,1.93,1.97,2.4,2.9,3.4,3.9,4.2,4.25,4.32,4.47,4.483,4.52,4.9,5.4,5.9,6.05,6.12,6.2,6.27,6.33,6.36,HALF})
thickw=lambda y:(.058-.014*(y-1)/5.4)*max(.12,cap(y,HALF))
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,snagplan,thickw,lambda d,y,z:(d,s*y,lift(y)+z),lambda t,y,d:plan_uv(d,s*y,t),
  [('Flap'+k,1.52,4.25,.745,.12),('Aileron'+k,4.32,6.12,.745,.5),('Lef1'+k,1.97,4.47,.185,.5,1),('Lef2'+k,4.52,6.12,.21,.5,1)],[],(Z,-Z))
 o=[a for a,_ in surface('Stab'+k,[.86,1.0,1.4,1.9,2.4,2.75,2.95,2.98,3.1,3.25,3.38,3.45,3.49,TAIL],stab,lambda y:.05*max(.1,cap(y,TAIL)),lambda d,y,z:(d,s*y,2.03-.035*(y-.9)+z),lambda t,y,d:plan_uv(d,s*y,t))]
 for a,t in zip(o,(1,0)):face(a,Z if t else -Z)
 bpy.ops.object.select_all(action='DESELECT')
 for a in o:a.select_set(True)
 bpy.context.view_layer.objects.active=o[0];bpy.ops.object.join();parts.pop('Stab'+k);movers['Stab'+k]=(o[0],(16.25,s*.9,2.03),(16.25,s*1.9,2.0))
 cs_,sn=m.cos(CANT),m.sin(CANT);out=Vector((s*cs_,0,-sn))
 # local +z of the section points outboard
 cutsurface('Fin',[-.25,0,.2,.32,.6,.95,1.3,1.6,1.8,1.86,2.1,2.35,2.44,2.49,2.52,FT],lambda t:(lambda a,b,k:(a+.16*k,b-.03*k))(*fin(t),1-cap(t,FT)),lambda t:(.052-.012*t/2.5)*max(.12,cap(t,FT)),
  lambda d,t,z:(d,s*(FINX+t*sn+z*cs_),FINH+t*cs_-z*sn),lambda t,y,d:fin_uv(d,y,s,1 if t else 0),[('Rudder'+k,.32,1.8,.7,.5)],[],(out,-out))
 # formation-light strip, tip fairings on the trailing edge and the root fillet
 P=lambda d,t,z=0:(d,s*(FINX+t*sn+z*cs_),FINH+t*cs_-z*sn)
 for t,a,b,r in((2.42,15.4,16.3,.034),(2.22,15.35,16.26,.038),(2.02,15.55,16.18,.028)):
  g=[]
  for q,w in((0,.05),(.12,.7),(.35,1),(.85,.95),(1,.5)):
   c=P(a+(b-a)*q,t);g.append([(c[0],c[1]+w*r*m.sin(2*m.pi*j/10),c[2]+w*r*1.15*m.cos(2*m.pi*j/10)) for j in range(10)])
  outward(loft('Tip',g,SHELL,True,None,(1,1)))
 # wing-tip launch rail
 z=lift(HALF);x=s*(HALF+.04);sq=lambda d,w,h:[(d,x+a*w,z+b*h) for a,b in((-1,-.6),(-.6,-1),(.6,-1),(1,-.6),(1,.6),(.6,1),(-.6,1),(-1,.6))]
 outward(loft('Rail',[sq(d,w,h) for d,w,h in((10.75,.01,.012),(10.95,.035,.04),(11.3,.05,.065),(13.4,.05,.065),(13.75,.04,.05),(13.85,.02,.03))],SHELL,True,None,(1,1)))
 # wing fold fairing on both faces, flap hinge fairings underneath
 for y,L in((4.7,1.7),):
  a=wing(y)[0]+.7
  for e in(1,-1):
   g=[]
   for q,w in((0,.05),(.15,.7),(.5,1),(.85,.7),(1,.05)):
    d=a+L*q;c=(d-wing(y)[0])/(wing(y)[1]-wing(y)[0]);hh=lift(y)+foil(c)[0 if e>0 else 1]*thickw(y)*(wing(y)[1]-wing(y)[0]);g.append([(d,s*(y+w*.055*m.cos(m.pi*j/6)),hh+e*(w*.035*m.sin(m.pi*j/6)-.004)) for j in range(7)])
   project(face(loft('Fold',g,SKIN,False),Z*e) or parts['Fold'][-1])
 for y in(2.6,3.75,5.1):
  e=wing(y)[1];tube('Track',LIGHTG,[(e-1.0+d,r) for d,r in((0,.02),(.15,.05),(.5,.075),(.9,.065),(1.15,.02))],(s*y,lift(y)-.09),12)
# ---- canopy: windscreen and hood on one line, the bow between them
def sill(d,x=None):
 x=curve(CW,d) if x is None else x;T,W,z=body(d,1),body(d,3),body(d,4);return z+(T-z)*m.sqrt(max(0,1-(x/W)**2))
def hood(d,a,o=0):
 t,w,b=curve(CT,d)+o,curve(CW,d)+o,sill(d)-.015;c,s=m.cos(a),m.sin(a)
 return d,w*m.copysign(abs(s)**.9,s),b+(t-b)*max(0,c)**.92
A=[m.pi/2*(j/16-1) for j in range(33)]
for name,rng in(('Screen',[3.3,3.36,3.42,3.5,3.6,3.72,3.85,4,4.15,4.3,4.44]),('Hood',[4.5,4.7,4.95,5.2,5.5,5.8,6.05,6.3,6.5,6.65])):
 face(loft(name,[[hood(d,a) for a in A] for d in rng],CANOPY,False),Z)
face(loft('Bow',[[hood(4.43,a,.0) for a in A],[hood(4.435,a,.012) for a in A],[hood(4.505,a,.012) for a in A],[hood(4.51,a,.0) for a in A]],SHELL,False),Z)
face(loft('Bow',[[hood(4.43,a,-.03) for a in A],[hood(4.51,a,-.03) for a in A]],DARK,False),-Z)
project(face(loft('Aft',[[hood(d,a,.004) for a in A] for d in(6.64,6.7,6.8,6.9,6.98)],SKIN,False),Z) or parts['Aft'][-1])
for s in(-1,1): # sealing strip where the glass meets the skin
 q=[d for d in ds if 3.3<=d<=6.9]
 face(loft('Sill',[[(d,s*(curve(CW,d)-.012),sill(d)+.035),(d,s*(curve(CW,d)+.012),sill(d)+.03),(d,s*(curve(CW,d)+.034),sill(d,curve(CW,d)+.034)+.004),(d,s*(curve(CW,d)+.05),sill(d,curve(CW,d)+.05)-.012)] for d in q],SHELL,False),Vector((s,0,.4)))
# cockpit tub, instrument hood, NACES seat and pilot
TW=lambda d:min(.44,curve(CW,d)-.045)
g=[[(d,-TW(d),sill(d)-.03),(d,-TW(d)*.92,1.95),(d,TW(d)*.92,1.95),(d,TW(d),sill(d)-.03)] for d in(3.52,3.8,4.2,4.8,5.6,6.2,6.55)];o=loft('Tub',g,DARK,False,smooth=False);face(o,Z)
for r in(g[0],g[-1]):add('Tub',r,[(0,1,2,3)],DARK,smooth=False)
outward(loft('Panel',[[(d,w*m.sin(q),b+(t-b)*m.cos(q)) for q in[-m.pi/2+m.pi*j/12 for j in range(13)]] for d,w,b,t in((3.56,.15,2.7,2.84),(3.8,.28,2.62,2.95),(4.15,.35,2.6,2.98),(4.2,.33,2.6,2.94))],RUBBER,True,None,(1,1)))
rod('Panel',DARK,(4.1,-.09,2.95),(4.18,-.09,3.12),.008,n=6);rod('Panel',DARK,(4.1,.09,2.95),(4.18,.09,3.12),.008,n=6)
bx=lambda name,mt,d0,d1,x0,x1,h0,h1:outward(add(name,[(d,x,h) for d in(d0,d1) for x in(x0,x1) for h in(h0,h1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mt,smooth=False))
bx('Seat',DARK,5.52,5.72,-.24,.24,2.05,3.05);bx('Seat',SHELL,5.46,5.74,-.2,.2,2.98,3.2);bx('Seat',DARK,5.0,5.6,-.25,.25,2.05,2.25)
def ball(name,mt,c,r,sq=(1,1,1),n=20):
 g=[[(c[0]+r*sq[0]*m.cos(p),c[1]+r*sq[1]*m.sin(p)*m.sin(2*m.pi*j/n),c[2]+r*sq[2]*m.sin(p)*m.cos(2*m.pi*j/n)) for j in range(n)] for p in[m.pi*(i+.02)/12.04 for i in range(13)]];return outward(loft(name,g[::-1],mt,True,None,(1,1)))
ball('Pilot',HELMET,(5.33,0,3.13),.135,(1.05,.92,1));ball('Pilot',VISOR,(5.285,0,3.13),.13,(1,.86,.72));ball('Pilot',DARK,(5.2,0,3.05),.06,(1,1,1.1),12)
outward(loft('Pilot',[[(5.36+.1*m.cos(q)*k,w*m.sin(q),h) for q in[2*m.pi*j/16 for j in range(16)]] for h,w,k in((2.2,.18,1.2),(2.5,.2,1.4),(2.78,.235,1.4),(2.92,.19,1.1),(3.02,.07,.7))],SUIT,True,None,(1,1)))
for s in(-1,1):rod('Pilot',SUIT,(5.34,s*.22,2.84),(5.05,s*.27,2.5),.06,.05);rod('Pilot',SUIT,(5.05,s*.27,2.5),(4.75,s*.2,2.45),.05,.04)
# ---- small parts: blade aerials, probes, vents
exec(part_of('def blade(d','for d in(6.2'))
if len(sys.argv)<2 or sys.argv[-1]!='shape':exec((here/'hornet_gear.py').read_text())
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'hornet.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
