"""What the F/A-18E really carries, to scale. Blender 4.3 (bpy).
  <python with bpy> donanma.py   builds konya/donanma.glb
One object a store, nose forwards, origin at the lug it hangs from. Shares tools with tanker.py."""
import sys,math as m
from pathlib import Path
here=Path(__file__).resolve().parent;root=here.parents[1];ART=here/'texture'/'e7t.jpg';ATLAS=4096
SRC=(here/'tanker.py').read_text()
def part_of(a,b):i=SRC.index(a);return SRC[i:SRC.index(b,i)]
GREY=(150,158,162);D0=0
import bpy
exec(part_of('import bmesh','# Fuselage; the seam').replace('(d-20)','(d-D0)'));exec(part_of('def tube(name','# CFM56-2'))
G=mat('Gri',(150,158,162),.15,.5);W=mat('Beyaz',(214,216,212),.1,.45);O=mat('Zeytin',(92,96,70),.05,.7);NG=mat('Kum',(150,146,126),.1,.6);D=mat('Koyu',(48,52,56),.3,.55);S=mat('Metal',(150,150,146),.8,.35)
SARI=mat('Sari',(222,170,40),0,.55);KAHVE=mat('Kahve',(118,72,44),0,.6);CAM=mat('Cam',(20,34,40),.6,.08);INK=mat('Yazi',(52,58,64),0,.7);TANKG=mat('TankGri',(146,154,158),.12,.55);PLAIN=G
def pipe_(mt,L,r,nose='ogive',a=.14,tail=None,n=28,x=0,h=0,sq=None):
 """A turned body; rows from the nose. tail: list of (d from the end, radius)."""
 rows=[]
 if nose=='ogive':rows=[(a*L*t,r*m.sin(m.pi/2*t)**.72+.001) for t in(0,.04,.1,.2,.35,.5,.7,.85,1)]
 elif nose=='dome':rows=[(r*(1-m.cos(m.pi/2*t))*a,r*m.sin(m.pi/2*t)+.001) for t in(0,.15,.35,.55,.75,.9,1)]
 rows+=[(L-t[0],t[1]) for t in(tail or [(0,r)])];return tube('p',mt,rows,(x,h),n)
def ring(mt,d,w,r,x=0,h=0,n=28):tube('p',mt,[(d-w/2,r),(d-w/2,r+.0025),(d+w/2,r+.0025),(d+w/2,r)],(x,h),n,caps=(0,0))
def fins(mt,d0,d1,t0,t1,r,span,count=4,turn=m.pi/4,th=.009,h=0,x=0,flat=None):
 """Root d0..d1, tip t0..t1, span from the skin."""
 for i in range(count):
  q=turn+2*m.pi*i/count if flat is None else flat[i];u=(m.cos(q),m.sin(q));v=(-u[1],u[0]);g=[]
  for (a,b),R,k in(((d0,d1),r*.92,1),((t0,t1),r+span,.55)):
   g.append([(d,x+u[0]*R+v[0]*w*th*k,h+u[1]*R+v[1]*w*th*k) for d,w in((a,0),(a+(b-a)*.18,1),(b-(b-a)*.15,1),(b,.15),(b,-.15),(b-(b-a)*.15,-1),(a+(b-a)*.18,-1))])
  outward(loft('p',g,mt,True,None,(1,1),smooth=False))
def lugs(d,r,gap=.36,h=0):
 for e in(-gap,gap):rod('p',D,(d+e,0,h+r-.01),(d+e,0,h+r+.03),.018,n=8)
def words(t,size,d,r,h=0,mt=None):
 """Stencil on both flanks, bent round the body."""
 for s in(-1,1):
  c=bpy.data.curves.new('t','FONT');c.body=t;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.resolution_u=2;o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o)
  dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
  if not me.uv_layers:me.uv_layers.new(name='UVMap')
  me.uv_layers[0].name='UVMap'
  for v in me.vertices: # reading direction: from outside, starboard text runs aft to nose... left to right
   a=v.co.y/r;v.co=B(d+(-v.co.x if s>0 else v.co.x),s*(r+.0026)*m.cos(a),h+(r+.0026)*m.sin(a))
  me.materials.clear();me.materials.append(mt or INK);o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o);parts.setdefault('p',[]).append(o)
  me.calc_loop_triangles();face(o,Vector((s,0,0)))
exec(part_of('def face(o,want)','taper='))
done=[]
def finish(name,L,top,lug=None):
 """Joins the store; its middle (or lug) comes to z = 0 and its top to y = 0."""
 os=parts.pop('p');bpy.ops.object.select_all(action='DESELECT')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0];bpy.ops.object.join();o=os[0];o.name=o.data.name=name;o.data.transform(Matrix.Translation(-B(lug or L/2,0,top)));o['boy']=L;done.append(o)
# ---- air to air
r=.0635;L=3.02;tube('p',CAM,[(0,.002),(.012,.026),(.03,.04),(.055,.05)],(0,0),24);tube('p',S,[(.055,.05),(.06,.055),(.09,.058)],(0,0),24,caps=(0,0));tube('p',D,[(.09,.058),(.2,r),(.36,r)],(0,0),24,caps=(0,0));tube('p',G,[(.36,r),(2.93,r),(2.96,.058)],(0,0),24,caps=(0,1))
fins(D,.42,.62,.56,.62,r,.105,th=.006);fins(G,2.62,2.88,2.78,2.9,r,.16,th=.007);ring(SARI,1.0,.05,r);ring(KAHVE,1.75,.05,r);ring(D,.75,.012,r);ring(D,2.55,.012,r);tube('p',D,[(2.96,.056),(3.02,.05),(3.02,.036),(2.94,.03)],(0,0),20,caps=(0,1))
for q in(-1,1):rod('p',D,(2.93,q*.04,0),(3.03,q*.04,0),.012,n=6)
for d in(.95,1.55,2.4):rod('p',D,(d-.05,0,r),(d+.05,0,r),.016,n=6)
words('AIM-9X',.055,1.36,r);finish('AIM-9X',L,r,1.55)
r=.089;L=3.66;pipe_(W,.62,r,'ogive',.98,[(0,r)]);tube('p',G,[(.6,r),(3.58,r),(3.62,.08)],(0,0),28,caps=(0,1));fins(G,1.62,2.0,1.95,2.0,r,.135);fins(G,3.2,3.5,3.36,3.5,r,.135);ring(D,.61,.014,r);ring(SARI,1.18,.05,r);ring(KAHVE,2.5,.05,r);ring(D,1.5,.01,r);ring(D,3.1,.01,r);tube('p',D,[(3.62,.075),(3.66,.07),(3.66,.05),(3.55,.03)],(0,0),24,caps=(0,1));lugs(1.85,r,.38);words('AIM-120C',.07,2.82,r);finish('AIM-120',L,r)
r=.1015;L=3.66;pipe_(W,.62,r,'ogive',.98,[(0,r)]);tube('p',W,[(.6,r),(3.62,r),(3.65,.09)],(0,0),28,caps=(0,1));fins(W,1.35,1.75,1.7,1.75,r,.41,th=.012);fins(W,3.22,3.62,3.55,3.62,r,.21,th=.01);ring(D,.61,.014,r);ring(SARI,1.05,.05,r);ring(KAHVE,2.4,.05,r);tube('p',D,[(3.65,.08),(3.66,.07),(3.5,.04)],(0,0),24,caps=(0,1));lugs(1.9,r);words('AIM-7M',.08,2.05,r);finish('AIM-7',L,r)
# ---- air to surface
r=.127;L=4.17;pipe_(W,.78,r,'ogive',.98,[(0,r)]);tube('p',W,[(.76,r),(4.1,r),(4.15,.11)],(0,0),30,caps=(0,1));fins(W,1.62,2.15,2.02,2.15,r,.43,th=.014);fins(W,3.78,4.1,3.96,4.1,r,.18,th=.011);ring(D,.77,.016,r);ring(D,1.45,.012,r);ring(SARI,1.3,.06,r);ring(KAHVE,2.75,.06,r);ring(D,3.6,.012,r);tube('p',D,[(4.15,.1),(4.17,.09),(4.0,.05)],(0,0),24,caps=(0,1));lugs(2.05,r);words('AGM-88',.1,2.45,r);finish('AGM-88',L,r)
r=.1715;L=3.84;pipe_(W,L,r,'dome',1.15,[(.35,r),(.12,.155),(0,.13)],n=32);fins(W,1.55,2.05,1.85,2.05,r,.285,th=.014);fins(W,3.45,3.75,3.6,3.75,r,.22,th=.012);ring(D,.42,.014,r);ring(SARI,.75,.06,r);ring(KAHVE,2.95,.06,r);ring(D,1.4,.012,r);ring(D,2.72,.012,r)
outward(loft('p',[[(d,w*x,-r*.86-k*z) for x,z in((-1,0),(1,0),(.85,1),(-.85,1))] for d,w,k in((2.05,.075,.075),(2.3,.075,.08),(2.75,.06,.02))],D,True,None,(1,1),smooth=False));tube('p',D,[(3.835,.11),(3.845,.1),(3.7,.06)],(0,0),24,caps=(0,1));lugs(1.9,r);words('AGM-84D',.12,2.2,r);finish('AGM-84',L,r)
r=.1715;L=4.37 # SLAM-ER: a wedge nose with its window and wings that fold flat
g=[]
for d,w,t,b in((0,.05,-.03,-.09),(.06,.09,.02,-.12),(.35,.14,.1,-.155),(.75,r,.16,-r),(1.0,r,r,-r)):g.append([(d,w*m.copysign(abs(m.sin(q))**.8,m.sin(q)),(t+b)/2+(t-b)/2*m.copysign(abs(m.cos(q))**.8,m.cos(q))) for q in[2*m.pi*j/28 for j in range(28)]])
outward(loft('p',g,G,True,None,(1,0)));tube('p',G,[(1.0,r),(4.05,r),(4.28,.15),(4.37,.13)],(0,0),30,caps=(0,1));face(add('p',[(-.004,-.035,-.085),(-.004,.035,-.085),(.055,.06,.022),(.055,-.06,.022)],[(0,1,2,3)],CAM,smooth=False),Vector((0,1,.3)))
fins(G,1.75,2.15,2.55,2.75,r,.42,2,th=.012,flat=(-.14,m.pi+.14),h=-.06);fins(G,3.95,4.25,4.1,4.25,r,.21,th=.012);ring(D,1.02,.012,r);ring(SARI,1.25,.05,r);ring(KAHVE,3.4,.05,r);outward(loft('p',[[(d,w*x,-r*.86-k*z) for x,z in((-1,0),(1,0),(.85,1),(-.85,1))] for d,w,k in((2.5,.075,.07),(2.7,.075,.075),(3.2,.06,.02))],D,True,None,(1,1),smooth=False));lugs(2.0,r);words('SLAM-ER',.12,1.75,r);finish('SLAM-ER',L,r)
L=4.1 # JSOW: a smooth box with folded wings on its back
def box_(d,w,t,b,k=.42):
 """A rounded five-sided section, flat underneath."""
 return [(d,w*m.copysign(abs(m.sin(q))**k,m.sin(q))*(1 if m.cos(q)>0 else .82),(t+b)/2+(t-b)/2*m.copysign(abs(m.cos(q))**k,m.cos(q))) for q in[2*m.pi*(j+.5)/32 for j in range(32)]]
outward(loft('p',[box_(*q) for q in((0,.012,-.07,-.09,1),(.1,.07,-.0,-.14,.95),(.32,.12,.09,-.185,.8),(.7,.158,.165,-.21,.55),(1.1,.168,.19,-.215,.45),(3.1,.168,.19,-.215,.45),(3.6,.14,.16,-.18,.55),(4.02,.1,.1,-.12,.7),(4.1,.08,.07,-.1,.8))],G,True,None,(1,1)))
for s in(-1,1):outward(loft('p',[[(d,s*(.03+x*w),.192+z) for x,z in((0,0),(1,0),(1,.018),(0,.022))] for d,w in((1.35,.03),(1.5,.1),(2.95,.11),(3.05,.03))],D,True,None,(1,1),smooth=False))
fins(G,3.62,3.95,3.82,3.98,.1,.27,6,turn=m.pi/6,th=.011,h=-.01);ring(SARI,1.0,.0,.0) if 0 else None;lugs(2.05,.2);words('AGM-154C',.11,2.1,.169);finish('AGM-154',L,.2)
r=.1525;L=2.49;tube('p',CAM,[(0,.003),(.02,.05),(.05,.083),(.09,.105)],(0,0),26);tube('p',S,[(.09,.105),(.1,.12)],(0,0),26,caps=(0,0));tube('p',G,[(.1,.12),(.3,.148),(.42,r),(2.42,r),(2.47,.14)],(0,0),30,caps=(0,1));fins(G,.95,2.05,1.98,2.05,r,.205,th=.011);fins(G,2.12,2.4,2.18,2.4,r,.205,th=.011);ring(SARI,.6,.05,r);ring(KAHVE,1.7,.05,r);tube('p',D,[(2.47,.12),(2.48,.1),(2.35,.06)],(0,0),24,caps=(0,1));lugs(1.35,r);words('AGM-65E',.1,1.15,r);finish('AGM-65',L,r)
# ---- bombs. The Navy paints its bodies grey over a rough thermal coat; yellow bands tell the filling.
def body(L,r,d0=0):
 tube('p',G,[(d0+L*a,r*k) for a,k in((0,.13),(.03,.26),(.08,.44),(.15,.64),(.23,.82),(.32,.95),(.4,1),(.62,1),(.74,.94),(.86,.78),(1,.56))],(0,0),30);[ring(SARI,d0+L*a,.045,r*k) for a,k in((.27,.89),(.33,.965))]
def mk(name,L,r,label):
 b=L*.72;body(b,r);tube('p',D,[(0,.012),(-.03+.02,.02),(.04,r*.3)],(0,0),16);tube('p',G,[(b,r*.56),(b+.05,r*.6),(L-.06,r*.3),(L,r*.28)],(0,0),24);fins(G,b+.04,L-.02,b+L*.13,L,r*.45,r*.95,th=.008);lugs(L*.4,r*.98,.178 if r<.2 else .38);words(label,r*.62,L*.39,r);finish(name,L,r,L*.4)
mk('MK82',2.22,.1365,'MK 82');mk('MK83',3.0,.178,'MK 83');mk('MK84',3.28,.2285,'MK 84')
def jdam(name,L,r,label):
 b=L*.66;body(b,r);tube('p',D,[(-.01,.014),(.03,r*.28)],(0,0),16);tube('p',NG,[(b-.12,r*.76),(b-.05,r*.92),(b+.1,r*.93),(L-.1,r*.62),(L,r*.6)],(0,0),26)
 fins(NG,L-.42*(r/.1365)**.5,L-.04,L-.26*(r/.1365)**.5,L-.02,r*.62,r*1.1,th=.01)
 for q in(.62,m.pi-.62,-.62,m.pi+.62):fins(NG,b*.36,b*.8,b*.44,b*.76,r*.985,.05+r*.12,1,th=.009,flat=(q,))
 tube('p',NG,[(b*.355,r*.985),(b*.36,r*1.02),(b*.8,r*1.0),(b*.805,r*.95)],(0,0),30,caps=(0,0)) if 0 else None
 ring(NG,b*.4,.05,r*1.004);ring(NG,b*.72,.05,r*.99);lugs(L*.4,r,.178 if r<.2 else .38);words(label,r*.6,L*.37,r*1.0);finish(name,L,r,L*.4)
jdam('GBU-38',2.35,.1365,'GBU-38');jdam('GBU-32',3.04,.178,'GBU-32');jdam('GBU-31',3.88,.2285,'GBU-31')
def pave(name,L,r,label,big=0):
 n=.86*(r/.1365)**.5;q=r*.55;tube('p',CAM,[(0,.004),(.015,.04),(.05,.052)],(0,0),18);tube('p',D,[(.05,.052),(.09,.07),(.2,.07),(.22,.04),(.3,.04)],(0,0),18,caps=(0,0))
 tube('p',D,[(.12,.075),(.12,.105),(.24,.11),(.24,.075)],(0,0),18,caps=(0,0));tube('p',O,[(.29,.05),(.31,q),(n,q*1.08),(n+.06,r*.72)],(0,0),24,caps=(1,0));fins(O,.42,.72,.62,.74,q,r*1.1+.04,th=.009)
 b=L*.5;tube('p',G,[(n,r*.6),(n+b*.12,r*.84),(n+b*.28,r),(n+b*.75,r),(n+b,r*.8)],(0,0),30);[ring(SARI,n+b*.3+k,.045,r) for k in(0,.1)]
 e=n+b;tube('p',O,[(e-.06,r*.86),(e,r*.92),(L-.05,r*.7),(L,r*.66)],(0,0),26);k=r*(2.1 if big else 1.55);fins(O,e+.03,L-.03,e+(L-e)*.45,L,r*.75,k,th=.01);lugs(L*.47,r,.178 if r<.2 else .38);words(label,r*.6,n+b*.55,r);finish(name,L,r,L*.47)
pave('GBU-12',3.27,.1365,'GBU-12');pave('GBU-10',4.32,.2285,'GBU-10');pave('GBU-24',4.32,.2285,'GBU-24',1)
# ---- the 480 US gallon FPU-11/A tank
r=.38;L=5.1;tube('p',TANKG,[(0,.006),(.04,.06),(.14,.125),(.35,.205),(.7,.29),(1.1,.347),(1.5,.374),(1.9,r),(3.2,r),(3.7,.366),(4.2,.315),(4.6,.24),(4.9,.15),(5.06,.07),(5.1,.02)],(0,0),36)
for d in(1.62,3.5):ring(D,d,.007,.378 if d<2 else .3725)
ring(D,.46,.006,.2355)
for a in(-.5,.5):rod('p',D,(2.2,r*m.sin(a),r*m.cos(a)-.004),(2.2,r*m.sin(a),r*m.cos(a)+.004),.045,n=14)
rod('p',S,(3.0,0,-r),(3.0,0,-r-.03),.02,n=8);lugs(2.35,r,.38);words('FPU-11/A  480 GAL',.085,2.5,r);words('NO STEP',.05,3.9,.354);finish('FPU-11',L,r,2.35)
bpy.ops.object.select_all(action='DESELECT')
out=root/'konya'/'donanma.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
