"""TUSAŞ KAAN (Milli Muharip Uçak). Blender 4.3 (bpy).
  python3 kaan.py            paints texture/kaan.jpg (kaan_paint.py)
  <python with bpy> kaan.py  builds konya/kaan.glb
Shares its tools with tanker.py and hornet.py. The maker's figures: 20.3 m long, 13.4 m
span, 71.6 m2, 5 m high. The lines between them were measured off the maker's photographs
of the second prototype (front and side) and its plan view, with the cameras solved for.
d = metres aft of the nose, x = to the right, h = above the ground."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'kaan.jpg'
SRC=(here/'tanker.py').read_text();HRN=(here/'hornet.py').read_text()
def part_of(a,b,S=None):S=S or SRC;i=S.index(a);return S[i:S.index(b,i)]
D0=11.5 # the station that becomes z = 0 in the game
#      d   top   half w. h there  control x  h      the upper skin: canopy line, then out to the chine
TOP=[(0,2.452,.003,2.451,.004,2.45),(.05,2.478,.018,2.464,.03,2.458),(.15,2.515,.052,2.485,.08,2.47),(.5,2.61,.14,2.55,.21,2.5),(1,2.72,.26,2.63,.38,2.55),(1.8,2.84,.4,2.73,.57,2.62),(2.4,2.92,.47,2.8,.68,2.65),(2.75,3.06,.485,2.85,.72,2.67),(3.1,3.27,.505,2.93,.75,2.69),(3.55,3.5,.545,2.99,.79,2.7),(4.05,3.69,.57,3.03,.84,2.7),(4.6,3.8,.58,3.05,.93,2.72),(5.2,3.8,.58,3.05,1.02,2.76),(6.2,3.66,.57,3.02,1.12,2.8),(7.4,3.45,.555,2.97,1.22,2.82),(8.8,3.22,.55,2.94,1.3,2.84),(10.4,3.08,.52,2.94,1.36,2.86),(12.4,3.02,.5,2.94,1.4,2.87),(14.4,2.99,.5,2.93,1.4,2.86),(15.6,2.93,.5,2.885,1.35,2.83),(16.4,2.85,.5,2.82,1.25,2.78),(17.0,2.74,.5,2.725,1.15,2.7),(17.35,2.62,.5,2.615,1.1,2.6)]
CHX=[(0,.004),(.05,.05),(.15,.11),(.5,.27),(1,.465),(1.8,.685),(2.4,.8),(3.1,.885),(4.1,.95),(4.75,1.75),(6.5,2.13),(8.4,2.55),(14.9,2.42),(15.4,2.2),(16.4,2.06),(17.35,2.0)]
CHH=[(0,2.45),(1,2.475),(4.1,2.52),(4.75,2.5),(17.35,2.47)]
BOT=[(0,2.449),(.05,2.41),(.15,2.35),(.5,2.18),(1,1.995),(1.6,1.82),(2,1.735),(3,1.61),(3.9,1.545),(5,1.5),(6,1.46),(7.4,1.42)]
def lin1(r,d):
 if d<=r[0][0]:return r[0][1]
 for a,b in zip(r,r[1:]):
  if d<=b[0]:return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0])
 return r[-1][1]
_c,_pch={},{}
def pch(rows,k,d):
 """Shape-preserving cubic through column k of the rows."""
 if d<=rows[0][0]:return rows[0][k]
 if d>=rows[-1][0]:return rows[-1][k]
 i=max(j for j in range(len(rows)-1) if rows[j][0]<=d)
 def slope(j):
  if j==0 or j==len(rows)-1:
   a,b=(0,1) if j==0 else (len(rows)-2,len(rows)-1);return (rows[b][k]-rows[a][k])/(rows[b][0]-rows[a][0])
  h0,h1=rows[j][0]-rows[j-1][0],rows[j+1][0]-rows[j][0];s0,s1=(rows[j][k]-rows[j-1][k])/h0,(rows[j+1][k]-rows[j][k])/h1
  if s0*s1<=0:return 0
  w0,w1=2*h1+h0,h1+2*h0;return (w0+w1)/(w0/s0+w1/s1)
 h=rows[i+1][0]-rows[i][0];t=(d-rows[i][0])/h;a,b=slope(i)*h,slope(i+1)*h
 return (2*t**3-3*t*t+1)*rows[i][k]+(t**3-2*t*t+t)*a+(3*t*t-2*t**3)*rows[i+1][k]+(t**3-t*t)*b
PHI=m.radians(66)
def crown(d,p,o=0):
 """Right half of the upper skin, p = 0 on the centre line, 1 on the shoulder of the hood."""
 T,a,ha=pch(TOP,1,d)+o,pch(TOP,2,d)+o,pch(TOP,3,d);f=PHI*p;return a*m.sin(f)/m.sin(PHI),ha+(T-ha)*(m.cos(f)-m.cos(PHI))/(1-m.cos(PHI))
def flank(d,p):
 """From the shoulder out to the chine."""
 a,ha,cx,ch=(pch(TOP,k,d) for k in(2,3,4,5));w,hc=lin1(CHX,d),lin1(CHH,d);cx=min(cx,a+(w-a)*.72)
 return a*(1-p)**2+2*cx*p*(1-p)+w*p*p,ha*(1-p)**2+2*ch*p*(1-p)+hc*p*p
#      d   outer top     inner top   outer low    inner low   squareness
DUCT=[(4.1,(1.75,2.5),(1.03,2.585),(1.47,1.52),(.62,1.5),26),(5,(1.86,2.5),(1.0,2.6),(1.5,1.49),(.55,1.48),18),(6,(2.03,2.5),(.9,2.6),(1.56,1.45),(.3,1.45),9),(7.4,(2.33,2.5),(.6,2.6),(1.63,1.41),(.03,1.41),8),(9,(2.54,2.49),(.3,2.6),(1.67,1.385),(0,1.385),7),(11,(2.5,2.47),(.2,2.6),(1.66,1.36),(0,1.36),6.5),(13,(2.44,2.46),(.15,2.6),(1.6,1.36),(0,1.36),6),
 (14.4,(2.2,2.48),(.1,2.6),(1.52,1.42),(.01,1.42),5),(15.5,(1.78,2.62),(.08,2.7),(1.38,1.51),(.05,1.51),3.6),(16.4,(1.34,2.75),(.07,2.75),(1.27,1.61),(.07,1.61),2.6),(17.0,(1.235,2.77),(.085,2.77),(1.235,1.65),(.085,1.65),2)]
RK=((1.75,2.5,.65),(1.03,2.585,0),(1.47,1.52,.95),(.62,1.5,.3)) # how far each corner of the mouth lies back
SW=1.035
def wing(y):
 le=8.4+SW*(y-2.55);te=14.9-.212*(y-2.42)
 if y>6.6:le+=(y-6.6)*13
 return le,te
HALF=6.7
def lift(y):return 2.5-.012*(y-2.5)
def stab(y):
 le=15.72+SW*(y-2.2) if y<=4.52 else 18.12+(y-4.52)*13.2
 return le,(19.1+.97*(y-1.75) if y<=3 else 20.3-.212*(y-3))
TAIL=4.655
def fin(t):return 13.9+.86*t,16.72+.24*t
CANT=m.radians(26);FINX,FINH,FT=1.42,2.86,2.36
ATLAS=4096;S1=136;S2=195
TOPV,LOWV=1022,3072
SIDEU={1:2815,-1:3440}
FINAT={(1,1):(30,60),(-1,1):(30,1420),(1,0):(30,2110),(-1,0):(30,3470)}
def plan_uv(d,x,top):return 20+d*S1,(TOPV if top else LOWV)+x*S1
def side_uv(d,h,s):return SIDEU[s]+(h-.92)*S2,30+d*S2
def fin_uv(d,t,s,outer):u,v=FINAT[(s,outer)];return u+(d-13.2)*S2,v+(2.62-t)*S2
GREY=(122,133,143)
try:import bpy
except ImportError:bpy=None
if bpy is None:exec((here/'kaan_paint.py').read_text());sys.exit()
# ---------------------------------------------------------------- Blender
exec(part_of('import bmesh','# Fuselage; the seam').replace('(d-20)','(d-D0)'))
exec(part_of('def tube(name','# CFM56-2'))
SHELL=mat('Shell',(122,130,137),.1,.6);SEAL=mat('Seal',(52,56,60),.1,.7);WHITE=mat('White',(222,223,220),.1,.42);PETAL=mat('Petal',(98,94,90),.75,.44);TITAN=mat('Titan',(112,104,96),.82,.42);HOT=mat('Hot',(34,31,30),.4,.7);HOT.use_backface_culling=False
CANOPY=mat('Canopy',(120,112,86),.0,.05);SUIT=mat('Suit',(84,92,74),0,.85);HELMET=mat('Helmet',(58,60,62),.1,.4);VISOR=mat('Visor',(18,20,24),.4,.1);AMBER=mat('Amber',(196,146,62),.55,.16)
LIGHTG=mat('LightG',(150,158,163),.12,.58)
exec(part_of('def face(o','taper='))
exec(part_of('def project(o','CAN=[',HRN))
NC,NF=14,16
def topring(d,o=0):
 r=[crown(d,p/NC,o) for p in range(NC)]+[flank(d,p/NF) for p in range(NF+1)]
 return [(d,-x,h) for x,h in r[::-1]]+[(d,x,h) for x,h in r[1:]]
ds=sorted({0,.02,.05,.1,.15,.25,.4,.6,.8,1.05,1.3,1.6,1.9,2.2,2.4,2.6,2.8,2.95,3.1,3.25,3.4,3.6,3.8,4.0,4.1,4.25,4.4,4.6,4.75,4.95,5.1,5.4,5.8,6.2,6.6,7,7.4,7.9,8.4,8.8,9.2,9.8,10.4,11.2,12,12.8,13.6,14.4,14.9,15.15,15.4,15.7,16,16.4,16.7,17,17.2,17.35})
# The hood is a piece of the same skin: sill(d) is its edge, counted in shares of the crown.
SILL=[(2.8,0),(2.9,.34),(3.05,.56),(3.3,.8),(3.6,.97),(3.9,1),(5.1,1)]
def crownring(d,p0,p1,s,n=16,o=0):return [(d,s*x,h) for x,h in[crown(d,p0+(p1-p0)*j/n,o) for j in range(n+1)]]
Z=Vector((0,0,1))
i0,i1=ds.index(2.8),ds.index(5.1)
rows=[topring(d) for d in ds];n=len(rows[0]);mid=(n-1)//2
for rr in(ds[:i0+1],ds[i1:]):face(loft('Body',[topring(d) for d in rr],SKIN,False),Z)
mdl=[d for d in ds if 2.8<=d<=5.1]
for s in(-1,1):
 face(loft('Body',[[(d,s*x,h) for x,h in[crown(d,lin1(SILL,d)+(1-lin1(SILL,d))*j/8) for j in range(8)]+[flank(d,p/NF) for p in range(NF+1)]] for d in mdl],SKIN,False),Z)
 # frame around the glass: broad along the bottom, narrowing to the front corner
 def rim(d,q,o):
  k=lin1(SILL,d);w=.25*min(1,(d-2.8)/.7)+.02;u=k-.03+q*w
  if u<=1:return crown(d,u,o)
  f=flank(d,(u-1)*.62);return f[0]+o*.8,f[1]+o*.6
 g=[[(d,s*x,h) for x,h in[rim(d,0,-.004),rim(d,.05,.012),rim(d,.35,.012),rim(d,.65,.012),rim(d,.95,.012),rim(d,1,-.004)]] for d in[2.8]+[2.9+.1*i for i in range(22)]+[5.1,5.16]]
 face(loft('Sill',g,LIGHTG,False),Vector((s,0,.6)))
face(loft('Sill',[[(d,s*x,h) for s,seq in((-1,range(14,0,-1)),(1,range(0,15))) for x,h in[crown(d,j/14,o)]for j in seq] if 0 else [(d,s*crown(d,j/14,o)[0],crown(d,j/14,o)[1]) for s,seq in((-1,range(14,0,-1)),(1,range(0,15))) for j in seq] for d,o in((4.98,-.004),(4.99,.012),(5.15,.012),(5.17,-.004))],LIGHTG,False),Z)
face(loft('Screen',[[(d,s*x,h) for s,seq in((-1,range(16,0,-1)),(1,range(0,17))) for x,h in[crown(d,lin1(SILL,d)*j/16) for j in seq]] for d in mdl if d<=3.8],CANOPY,False),Z)
face(loft('Hood',[[(d,s*x,h) for s,seq in((-1,range(16,0,-1)),(1,range(0,17))) for x,h in[crown(d,lin1(SILL,d)*j/16) for j in seq]] for d in mdl if d>=3.8],CANOPY,False),Z)
for o_ in(-.02,-.05):face(loft('Bow',[[(d,s*x,h) for s,seq in((-1,range(16,0,-1)),(1,range(0,17))) for x,h in[crown(d,j/16,o_) for j in seq]] for d in(3.82,3.92)],SEAL,False),Z*(1 if o_>-.03 else -1))
for o in parts['Body']:project(o,.86)
# lower forebody: half an ellipse under the chine
def low(d,q):
 """Flat cheeks that lean in to a narrow keel; pure ellipse only at the very tip."""
 w,hc,b=lin1(CHX,min(d,4.1)),lin1(CHH,d),pch(BOT,1,d);w*=1-.62*max(0,(d-4.6)/2.8);t=abs(1-2*q/m.pi) # 1 at the chine, 0 on the keel
 c=1 if q<m.pi/2 else -1;k=min(1,d/1.2);f=m.sin(m.pi/2*t)*(1-k)
 P0,P1,P2,P3=(0,b),(w*.5,b),(w*.62,b+(hc-b)*.12),(w,hc)
 if t<.38:u=t/.38;x=2*u*(1-u)*P1[0]*.9+u*u*(P2[0]+.06*w*0);h=b*(1-u)**2+2*u*(1-u)*b+u*u*P2[1]
 else:u=(t-.38)/.62;x=P2[0]+(P3[0]-P2[0])*u+.05*w*m.sin(m.pi*u);h=P2[1]+(P3[1]-P2[1])*u
 e=(1-t)*m.pi/2;ex,eh=w*m.cos(e),hc-(hc-b)*m.sin(e);return d,c*(x*k+ex*(1-k)),h*k+eh*(1-k)
project(face(loft('Under',[[low(d,m.pi*j/40) for j in range(41)] for d in ds if d<=7.4],SKIN,False),-Z) or parts['Under'][-1])
# Ducts and engine bays.
exec(part_of('def quad(row','def ductrow',HRN))
def ductrow(d):v=[pch([(0,0)],0,0) if 0 else pch([(r[0],r[k]) for r in rowsD],1,d) for k in range(1,10)];return (d,(v[0],v[1]),(v[2],v[3]),(v[4],v[5]),(v[6],v[7]),v[8])
KQ=64
def back(a):
 """Distance the lip lies behind the foremost corner, at one angle round the mouth."""
 r=(0,)+tuple((c[2],c[2]) for c in RK)+(11,);return quad(r,a)[0]
rowsD=[(r[0],r[1][0],r[1][1],r[2][0],r[2][1],r[3][0],r[3][1],r[4][0],r[4][1],r[5]) for r in DUCT]
for s in(-1,1):
 def ring(d,o=0,push=0):
  r=ductrow(d);k=max(0,1-(d-4.1)/3.3);return [(d+back(2*m.pi*j/KQ)*k+push,s*x,h) for j in range(KQ) for x,h in[quad(r,2*m.pi*j/KQ,o)]]
 st=[4.1,4.25,4.5,4.8,5.2,5.6,6,6.5,7,7.4,8,8.6,9.2,10,10.8,11,11.6,12.2,12.8,13.4,14,14.6,15.1,15.5,16,16.4,16.75,17]
 st=sorted({*st,6.95,10.6,11.05,11.2,13.3}-{7,10.8,11})
 project(outward(loft('Duct',[ring(d) for d in st],SKIN,True)))
 outward(loft('Lip',[ring(4.1),ring(4.1,.02,-.012),ring(4.1,.05,-.004),ring(4.2,.065)],LIGHTG,True))
 outward(loft('DuctIn',[ring(4.2,.065),ring(4.8,.08),ring(5.6,.1)],LIGHTG,True),True)
 g=[ring(5.6,.1)]
 for i in range(1,7):
  q=i/6;g.append([(p[0]+.95*q,p[1]*(1-q*.4)+s*.45*q*.4,p[2]*(1-q*.5)+2.05*q*.5) for p in ring(5.6,.1+.12*q)])
 outward(loft('DuctIn',g[:4],LIGHTG,True),True);outward(loft('DuctIn',g[3:],HOT,True,None,(0,1)),True)
 # F110 nozzle: collar, overlapping petals and the hot section
 c=(s*.66,2.21);NZ=17.0;n=72
 tube('Collar',TITAN,[(NZ-.08,.55),(NZ,.565),(NZ+.08,.56),(NZ+.2,.548)],c,n,caps=(0,0))
 pet=lambda d,R,ri:[(NZ+.18+d,c[0]+(R-ri*(abs(((j/n*24)%1)-.5)*2)**3)*m.sin(2*m.pi*j/n),c[1]+(R-ri*(abs(((j/n*24)%1)-.5)*2)**3)*m.cos(2*m.pi*j/n)) for j in range(n)]
 g=[pet(*q) for q in((0,.548,.006),(.12,.552,.014),(.35,.535,.02),(.62,.49,.02),(.86,.445,.016),(1.0,.425,.012))];outward(loft('Pet',g,PETAL,True))
 g=[[(NZ+1.19,*p[1:]) for p in g[-1]]]+[[(d,c[0]+R*m.sin(2*m.pi*j/n),c[1]+R*m.cos(2*m.pi*j/n)) for j in range(n)] for d,R in((NZ+1.17,.402),(NZ+.8,.41),(NZ+.4,.44))]
 outward(loft('Pet',g,HOT,True),True)
 bpy.ops.object.select_all(action='DESELECT');os=parts.pop('Pet')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0];bpy.ops.object.join();o=os[0];o.name=o.data.name='Nozzle'+('L' if s<0 else 'R');o.data.transform(Matrix.Translation(-B(NZ+.18,*c)));o.location=B(NZ+.18,*c)
 tube('Hot',HOT,[(NZ+.6,.43),(NZ-.3,.48),(NZ-1.2,.48)],c,40,True,(0,0));tube('Hot',HOT,[(NZ-1.2,.48),(NZ-1.2,.01)],c,40,caps=(0,0))
 for R in(.4,.29,.18):tube('Hot',TITAN,[(NZ-.8,R),(NZ-.86,R-.013),(NZ-.8,R-.026)],c,32,caps=(0,0))
 for j in range(16):q=2*m.pi*j/16;rod('Hot',TITAN,(NZ-.83,c[0]+.13*m.sin(q),c[1]+.13*m.cos(q)),(NZ-.83,c[0]+.46*m.sin(q),c[1]+.46*m.cos(q)),.009,n=5)
 tube('Hot',TITAN,[(NZ-1.05,.2),(NZ-.75,.16),(NZ-.5,.08),(NZ-.4,.01)],c,24,caps=(0,0))
 # boom beside the engine that carries the tailplane; it starts as a bulge under the wing
 def boom(d,w0,w1,t,b,p=.55):return [(d,s*((w0+w1)/2+(w1-w0)/2*m.copysign(abs(m.sin(q))**p,m.sin(q))),(t+b)/2+(t-b)/2*m.copysign(abs(m.cos(q))**p,m.cos(q))) for q in[2*m.pi*j/32 for j in range(32)]]
 project(outward(loft('Boom',[boom(*r) for r in((12.6,2.25,2.35,2.47,2.44),(12.9,2.08,2.5,2.48,2.31),(13.4,1.95,2.62,2.49,2.19),(14.2,1.75,2.6,2.5,2.13),(15,1.5,2.42,2.52,2.12),(15.8,1.28,2.18,2.56,2.13),(16.6,1.27,2.06,2.56,2.16),(17.4,1.3,2.0,2.52,2.2),(18.2,1.36,1.93,2.47,2.24),(18.8,1.44,1.85,2.42,2.28),(19.12,1.58,1.74,2.37,2.33))],SKIN,True,None,(1,1))),.86)
# the sting between the nozzles, with the parachute behind its cap
tube('Sting',SHELL,[(15.6,.05),(16.2,.13),(17.2,.17),(18.4,.165),(19.1,.15)],(0,2.36),24,caps=(1,0),);tube('Sting',SEAL,[(19.1,.15),(19.16,.135),(19.2,.1)],(0,2.36),24,caps=(0,1))
# the keel between the two ducts, rising to the sting
keel=lambda d:lin1([(6.0,1.45),(6.6,1.43),(9,1.383),(13,1.358),(14.4,1.42),(15.5,1.6),(16.4,1.95),(17.0,2.2)],d);kw=lambda d:lin1([(6,.3),(8,.5),(14.4,.5),(17,.42)],d)
face(loft('Keel',[[(d,kw(d)*j/6,keel(d)+(.12*(abs(j)/6)**3)) for j in range(-6,7)] for d in(6.0,6.6,6.95,7.4,8.2,9,10,11.05,12,13,13.7,14.4,15,15.5,16,16.4,17)],SKIN,False,lambda i,j,p:plan_uv(p[0],p[1],False)),-Z)
# ---- flying surfaces
CH=[(1-m.cos(m.pi*i/18))/2 for i in range(19)]
def foil(c):y=5*(.2969*m.sqrt(c)*.8-.126*c-.3516*c*c+.2843*c**3-.1036*c**4)+.5*.2969*c*(1-c)*.6;return max(0,y),-max(0,y)
exec(part_of('def surface(','taper='));exec(part_of('def cap(y,end)','wy=sorted'));movers={}
NOSE=.04;exec(part_of('def solid(','Z=Vector'))
wy=sorted({2.0,2.42,2.55,2.6,2.7,3.1,3.6,4.1,4.6,5.05,5.1,5.16,5.6,6.1,6.45,6.55,6.6,6.64,6.68,HALF})
thickw=lambda y:.042-.006*(y-2.5)/4.2
for s in(-1,1):
 k='L' if s<0 else 'R'
 cutsurface('Wing',wy,wing,thickw,lambda d,y,z:(d,s*y,lift(y)+z),lambda t,y,d:plan_uv(d,s*y,t),
  [('Flap'+k,2.6,5.05,.76,.12),('Aileron'+k,5.16,6.45,.70,.5),('Lef'+k,2.7,6.45,.13,.5,1)],[],(Z,-Z))
 ys=[2.0,2.08,2.4,2.7,3.0,3.3,3.7,4.1,4.4,4.52,4.57,4.61,4.64,TAIL]
 o=[a for a,_ in surface('Stab'+k,ys,stab,lambda y:.038,lambda d,y,z:(d,s*y,2.35-.012*(y-2)+z),lambda t,y,d:plan_uv(d,s*y,t))]
 for a,t in zip(o,(1,0)):face(a,Z if t else -Z)
 bpy.ops.object.select_all(action='DESELECT')
 for a in o:a.select_set(True)
 bpy.context.view_layer.objects.active=o[0];bpy.ops.object.join();parts.pop('Stab'+k);movers['Stab'+k]=(o[0],(17.75,s*2.0,2.35),(17.75,s*3.0,2.34))
 cs_,sn=m.cos(CANT),m.sin(CANT);out=Vector((s*cs_,0,-sn));P=lambda d,t,z=0:(d,s*(FINX+t*sn+z*cs_),FINH+t*cs_-z*sn)
 cutsurface('Fin',[-.12,0,.12,.2,.28,.6,1.0,1.4,1.8,2.1,2.25,2.3,2.34,FT],lambda t:(fin(t)[0]-(.25*max(0,.2-t)/.2),fin(t)[1]),lambda t:.052-.014*max(0,t)/2.4,P,lambda t,y,d:fin_uv(d,y,s,1 if t else 0),[('Rudder'+k,.28,2.34,.8,.5)],[],(out,-out))
 # root pedestal
 g=[]
 for q,w in((0,.02),(.12,.07),(.4,.1),(.75,.09),(1,.05)):
  d=13.55+(17.0-13.55)*q;g.append([P(d,-.16,-w*1.5),P(d,.09,-w*.75),P(d,.17,-w*.2),P(d,.17,w*.2),P(d,.09,w*.75),P(d,-.16,w*1.5)])
 outward(loft('Root',g,SHELL,True,None,(1,1)))
 for y,part in((3.2,'Flap'),(4.6,'Flap'),(5.9,'Aileron')):
  a,e=wing(y);d=a+(e-a)*(.74 if part=='Flap' else .7);carry(part+k,[(d-.45,.015),(d-.25,.045),(d,.062),(d+(e-d)*.5,.05),(e-.03,.015)],(s*y,lift(y)-.055),d,LIGHTG,12)
# ---- cockpit: tub, instrument hood, seat and pilot
def sillat(d):return crown(d,max(.3,lin1(SILL,d)))
face(loft('Tub',[[(d,-w,h),(d,-w*.9,2.3),(d,w*.9,2.3),(d,w,h)] for d in(3.05,3.3,3.7,4.2,4.8,5.1) for w,h in[(sillat(d)[0]-.03,sillat(d)[1]-.02)]],DARK,False,smooth=False),Z)
bx=lambda name,mt,d0,d1,x0,x1,h0,h1:outward(add(name,[(d,x,h) for d in(d0,d1) for x in(x0,x1) for h in(h0,h1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mt,smooth=False))
add('Tub',[(5.07,s*x*.96,h-.02) for s,x,h in[(1,*crown(5.07,j/10)) for j in range(10,-1,-1)]+[(-1,*crown(5.07,j/10)) for j in range(1,11)]]+[(5.07,-.5,2.3),(5.07,.5,2.3)],[tuple(range(23))[::-1]],DARK,smooth=False)
outward(loft('Panel',[[(d,w*m.sin(q),b+(t-b)*m.cos(q)) for q in[-m.pi/2+m.pi*j/12 for j in range(13)]] for d,w,b,t in((3.0,.14,2.85,2.98),(3.25,.3,2.85,3.16),(3.6,.4,2.82,3.24),(3.65,.38,2.82,3.2))],RUBBER,True,None,(1,1)))
seen={o for v in parts.values() for o in v}
exec(part_of("bx('Seat'",'# ---- small parts',HRN))
for v in parts.values():
 for o in v:
  if o not in seen:o.data.transform(Matrix.Translation(Vector((0,.76,.4))))
# ---- small parts: infrared eye before the hood, the one under the chin, aerials, air-data ports
def gem(name,rows,mt):return outward(loft(name,rows,mt,True,None,(1,1),smooth=False))
for q in(-1,1):
 face(add('Eye',[(2.34,0,2.89),(2.44,q*.17,2.88),(2.56,q*.105,3.035),(2.5,0,3.04)],[(0,1,2,3)],AMBER,smooth=False),Vector((0,1,.3)))
 face(add('Eye',[(2.44,q*.17,2.88),(2.75,q*.2,2.9),(2.75,q*.12,3.07),(2.56,q*.105,3.035)],[(0,1,2,3)],SHELL,smooth=False),Vector((q,0,.2)))
 face(add('Eye',[(2.5,0,3.04),(2.56,q*.105,3.035),(2.75,q*.12,3.07),(2.75,0,3.07)],[(0,1,2,3)],SHELL,smooth=False),Z)
gem('Eye',[[(2.75,-.1,1.68),(2.75,.1,1.68),(2.75,.05,1.64),(2.75,-.05,1.64)],[(3.1,-.26,1.63),(3.1,.26,1.63),(3.1,.17,1.51),(3.1,-.17,1.51)],[(3.45,-.24,1.6),(3.45,.24,1.6),(3.45,.17,1.5),(3.45,-.17,1.5)],[(3.7,-.1,1.58),(3.7,.1,1.58),(3.7,.06,1.54),(3.7,-.06,1.54)]],AMBER)
PLAIN=LIGHTG;exec(part_of('def blade(d','for d in(6.2'))
blade(8.3,0,pch(TOP,1,8.3)-.01,.09,.14);blade(13.2,0,2.99,.1,.16);blade(8.8,0,1.4,.12,.2,-1)
exec((here/'kaan_gear.py').read_text())
exec((here/'kaan_bay.py').read_text())
exec(part_of('def join(name','airframe=join'));airframe=join('Airframe',list(parts))
exec(part_of('for name,(o,a,b) in movers','out=root'))
out=root/'konya'/'kaan.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
