"""Turkish air-launched weapons, to scale. Blender 4.3 (bpy).
  <python with bpy> yerli.py   builds konya/yerli.glb
One object a store, nose forwards, origin on its axis halfway along. Tools from tanker.py;
lengths and diameters follow the published figures (Bozdogan 3.3 m x 160 mm, Cakir 3.3 m x 275 mm)."""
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
K=mat('Kirmizi',(196,28,34),0,.55);SG=mat('SomGri',(120,130,138),.1,.55)
def out_(name,L,label=None,size=.05,d=None,r=None):
 if label:words(label,size,d,r)
 finish(name,L,0,L/2)
def aam(name,L,r,col,seeker,fwd,aft,label,mid=None):
 """An air-to-air missile: glass dome or radome, fins, coloured bands, motor nozzle."""
 if seeker=='cam':tube('p',CAM,[(r*(1-m.cos(m.pi/2*t))*.95,r*.72*m.sin(m.pi/2*t)+.001) for t in(0,.2,.4,.6,.8,1)],(0,0),26);e=r*.95;tube('p',D,[(e,r*.72),(e+.01,r*.76),(e+.03,r*.78)],(0,0),26,caps=(0,0));tube('p',col,[(e+.03,r*.78),(e+.2,r),(L-.05,r),(L-.02,r*.93)],(0,0),30,caps=(0,0));ring(D,e+.24,.012,r)
 else:pipe_(W,.62,r,'ogive',.98,[(0,r)],n=30);tube('p',col,[(.6,r),(L-.05,r),(L-.02,r*.93)],(0,0),30,caps=(0,0));ring(D,.61,.014,r)
 tube('p',S,[(L-.02,r*.93),(L,r*.8),(L,r*.6),(L-.08,r*.4)],(0,0),26,caps=(0,1))
 for f in filter(None,(fwd,mid,aft)):fins(*f)
 ring(SARI,L*.31,.045,r);ring(KAHVE,L*.62,.045,r);ring(D,L*.43,.01,r);ring(D,L*.78,.01,r)
 for d in(L*.4,L*.56,L*.8):rod('p',D,(d-.05,0,r),(d+.05,0,r),.016,n=6)
 out_(name,L,label,r*.95,L*.49,r)
r=.08;aam('BOZDOGAN',3.3,r,G,'cam',(D,.42,.62,.55,.62,r,.1),(G,2.86,3.2,3.05,3.22,r,.17),'BOZDOĞAN')
r=.089;aam('GOKDOGAN',3.75,r,W,'rad',None,(W,3.32,3.62,3.5,3.63,r,.16),'GÖKDOĞAN',(W,1.55,2.1,2.04,2.1,r,.13))
def ramjet(name,L,r,label,q,sq):
 """Two intakes along the belly, with sharp open mouths."""
 pipe_(W,.7,r,'ogive',.98,[(0,r)],n=30);tube('p',G,[(.68,r),(L-.05,r),(L-.02,r*.93)],(0,0),30,caps=(0,0));tube('p',S,[(L-.02,r*.93),(L,r*.8),(L,r*.62),(L-.1,r*.42)],(0,0),26,caps=(0,1));ring(D,.69,.014,r)
 for s in(-1,1):
  c=lambda a,b,hw,hh,d:[(d,s*(m.sin(q)*(r+b)+m.cos(q)*u*hw),-(m.cos(q)*(r+b)-m.sin(q)*u*hw)-v*hh*0-m.cos(q)*v*hh) if 0 else (d,s*(m.sin(q)*(r+b+v*hh)+m.cos(q)*u*hw),-m.cos(q)*(r+b+v*hh)+m.sin(q)*u*hw) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]
  a=L*.45;outward(loft('p',[c(0,sq*.55,sq*.8,sq*.6,a+.12),c(0,sq*.5,sq*.85,sq*.7,a+.3),c(0,sq*.5,sq*.85,sq*.7,L-.5),c(0,sq*.2,sq*.6,sq*.3,L-.12)],G,True,None,(0,1),smooth=False))
  outward(loft('p',[c(0,sq*.5,sq*.72,sq*.52,a+.3),c(0,sq*.55,sq*.72,sq*.52,a+.125)],D,True,None,(1,0),smooth=False),True)
 fins(G,L-.42,L-.12,L-.25,L-.12,r,.17,2,flat=(m.pi*.25,m.pi*.75));fins(G,L-.42,L-.12,L-.25,L-.12,r+sq*.7,.13,2,flat=(-m.pi*.25,m.pi*1.25))
 ring(SARI,L*.27,.045,r);ring(KAHVE,L*.36,.045,r)
 for d in(L*.4,L*.7):rod('p',D,(d-.05,0,r),(d+.05,0,r),.016,n=6)
 out_(name,L,label,r*.95,L*.42-.25,r)
ramjet('GOKHAN',3.9,.0915,'GÖKHAN',m.radians(52),.06);ramjet('GOKBORA',3.8,.09,'GÖKBORA',m.radians(38),.055)
def box_(d,w,t,b,k=.42):return [(d,w*m.copysign(abs(m.sin(q))**k,m.sin(q))*(1 if m.cos(q)>0 else .8),(t+b)/2+(t-b)/2*m.copysign(abs(m.cos(q))**k,m.cos(q))) for q in[2*m.pi*(j+.5)/36 for j in range(36)]]
def som(name,L,w,label,fold):
 """The cruise missile: a flat-sided body with a chined nose, folding wings and an intake below."""
 outward(loft('p',[box_(*q) for q in((0,.012,.0,-.03,1),(.08,.07,.055,-.075,.95),(.25,w*.62,.115,-.125,.85),(.55,w*.92,.165,-.165,.7),(.95,w,.19,-.19,.55),(L-1.0,w,.19,-.19,.55),(L-.45,w*.82,.17,-.15,.65),(L-.05,w*.5,.125,-.075,.8),(L,w*.42,.11,-.06,.9))],SG,True,None,(1,1)))
 face(add('p',[(.075,-.04,-.062),(.075,.04,-.062),(.2,.075,-.108),(.2,-.075,-.108)],[(0,1,2,3)],CAM,smooth=False),Vector((0,-1,0)))
 tube('p',D,[(L-.02,.07),(L+.03,.066),(L+.03,.05),(L-.12,.03)],(0,.024),22,caps=(0,1))
 outward(loft('p',[[(d,x*wd,-.185-k*z) for x,z in((-1,0),(1,0),(.8,1),(-.8,1))] for d,wd,k in((L*.52,.09,.075),(L*.6,.09,.085),(L*.78,.06,.01))],D,True,None,(1,1),smooth=False))
 for s in(-1,1): # wings folded along the back, or spread
  pts=((L*.3,.02,.0),(L*.3+.1,.13,.0),(L*.72,.15,0),(L*.75,.05,0)) if fold else ((L*.42,.15,0),(L*.5,1.15,0),(L*.56,1.15,0),(L*.52,.15,0))
  outward(loft('p',[[(d,s*x,.192+z+.012*s) for d,x,_ in pts] for z in(0,.016)],G,True,None,(1,1),smooth=False))
 fins(SG,L-.62,L-.2,L-.36,L-.14,w*.72,.2,4,th=.01,h=.01);lugs(L*.45,.2,.38);[rod('p',SARI,(1.0,s*(w-.004),.02),(1.0,s*(w+.002),.02),.035,n=12) for s in(-1,1)]
 words(label,.13,L*.36,w);words('TÜRKİYE',.05,L*.36,w,-.1);finish(name,L,0,L/2)
som('SOM',4.0,.2,'SOM',False);som('SOM-J',3.9,.2,'SOM-J',True)
# Cakir: a slim cruise missile with an electro-optical nose and wings under the body
def cruise(name,L,r,label,span,seek=1):
 tube('p',CAM if seek else W,[(r*.75*(1-m.cos(m.pi/2*t)),r*.6*m.sin(m.pi/2*t)+.001) for t in(0,.25,.5,.75,1)],(0,0),26);tube('p',G,[(r*.75,r*.62),(r*1.1,r*.72),(r*3.2,r),(L-r*2.6,r),(L-.03,r*.72),(L,r*.66)],(0,0),32,caps=(0,1));tube('p',D,[(L-.01,r*.5),(L+.03,r*.46),(L+.03,r*.36),(L-.08,r*.2)],(0,0),20,caps=(0,1));ring(D,r*1.15,.014,r*.74)
 outward(loft('p',[[(d,x*wd,-r*.88-k*z) for x,z in((-1,0),(1,0),(.8,1),(-.8,1))] for d,wd,k in((L*.55,r*.5,r*.42),(L*.63,r*.5,r*.46),(L*.82,r*.36,.01))],D,True,None,(1,1),smooth=False))
 if span:fins(G,L*.42,L*.42+.2,L*.47,L*.47+.12,r,span,2,th=.012,flat=(0,m.pi),h=r*.25)
 fins(G,L-r*2.4,L-.06,L-r*1.3,L-.04,r*.85,r*1.15,4,th=.01);ring(SARI,L*.24,.05,r);ring(KAHVE,L*.7,.04,r);lugs(L*.45,r,.18);out_(name,L,label,r*.75,L*.38,r)
cruise('CAKIR',3.3,.1375,'ÇAKIR',.75);cruise('KUZGUN',1.95,.09,'KUZGUN',.4)
r=.1;L=3.9;pipe_(W,.7,r,'ogive',.98,[(0,r)],n=30);tube('p',W,[(.68,r),(L-.05,r),(L-.02,.09)],(0,0),30,caps=(0,0));tube('p',S,[(L-.02,.09),(L,.075),(L,.055),(L-.1,.04)],(0,0),24,caps=(0,1));fins(W,1.5,2.0,1.88,2.0,r,.3,th=.012);fins(W,L-.4,L-.08,L-.22,L-.08,r,.17,th=.01);ring(D,.69,.016,r);ring(SARI,1.1,.05,r);ring(KAHVE,2.5,.05,r);lugs(1.95,r,.3);out_('AKBABA',L,'AKBABA',.09,2.6,r)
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
def pave(name,L,r,label,big=0):
 n=.86*(r/.1365)**.5;q=r*.55;tube('p',CAM,[(0,.004),(.015,.04),(.05,.052)],(0,0),18);tube('p',D,[(.05,.052),(.09,.07),(.2,.07),(.22,.04),(.3,.04)],(0,0),18,caps=(0,0))
 tube('p',D,[(.12,.075),(.12,.105),(.24,.11),(.24,.075)],(0,0),18,caps=(0,0));tube('p',O,[(.29,.05),(.31,q),(n,q*1.08),(n+.06,r*.72)],(0,0),24,caps=(1,0));fins(O,.42,.72,.62,.74,q,r*1.1+.04,th=.009)
 b=L*.5;tube('p',G,[(n,r*.6),(n+b*.12,r*.84),(n+b*.28,r),(n+b*.75,r),(n+b,r*.8)],(0,0),30);[ring(SARI,n+b*.3+k,.045,r) for k in(0,.1)]
 e=n+b;tube('p',O,[(e-.06,r*.86),(e,r*.92),(L-.05,r*.7),(L,r*.66)],(0,0),26);k=r*(2.1 if big else 1.55);fins(O,e+.03,L-.03,e+(L-e)*.45,L,r*.75,k,th=.01);lugs(L*.47,r,.178 if r<.2 else .38);words(label,r*.6,n+b*.55,r);finish(name,L,r,L*.47)

# The names of the kits stand on Mk bodies.
def kit(fn,name,*a):
 fn(name,*a);o=done[-1];L=o['boy'];o.data.transform(Matrix.Translation(-B(L/2-L*.4 if fn is not pave else L/2-L*.47,-0,-a[1] if 0 else 0)));o.data.transform(Matrix.Translation(B(D0,0,a[1])-B(D0,0,0)))
kit(jdam,'HGK',3.95,.2285,'HGK-84');kit(jdam,'GOKCE',3.05,.178,'GÖKÇE');kit(pave,'LGK',4.3,.2285,'LGK-84',1);kit(pave,'GOZDE',3.3,.1365,'GÖZDE')
def seeker(name,L,r,label,nose,wing=None):
 """A Mk body with its own seeker head and tail section."""
 b=.62;tube('p',CAM,[(r*.42*(1-m.cos(m.pi/2*t)),r*.42*m.sin(m.pi/2*t)+.001) for t in(0,.3,.6,.85,1)],(0,0),24);tube('p',NG,[(r*.42,r*.44),(r*.6,r*.52),(nose,r*.6),(nose+.03,r*.6)],(0,0),26,caps=(0,0));n=L*b
 tube('p',G,[(nose,r*.55),(nose+n*.12,r*.8),(nose+n*.26,r*.97),(nose+n*.36,r),(nose+n*.68,r),(nose+n*.9,r*.86),(nose+n,r*.74)],(0,0),32,caps=(0,0));[ring(SARI,nose+n*k,.045,r*q) for k,q in((.3,.985),(.38,1))]
 e=nose+n;tube('p',NG,[(e-.05,r*.84),(e+.03,r*.9),(L-.05,r*.68),(L,r*.62)],(0,0),28);fins(NG,L-.36,L-.05,L-.2,L-.02,r*.7,r*1.05,th=.01);lugs(nose+n*.55,r,.18 if r<.2 else .38)
 if wing=='kgk':
  outward(loft('p',[[(d,x*wd,r*.9+k*z) for x,z in((-1,0),(1,0),(.85,1),(-.85,1))] for d,wd,k in((nose+n*.2,.05,.02),(nose+n*.34,.1,.1),(e-.1,.1,.1),(e+.2,.04,.02))],NG,True,None,(1,1),smooth=False));fins(NG,nose+n*.42,nose+n*.42+.24,nose+n*.62,nose+n*.62+.14,.08,.95,2,th=.012,flat=(0,m.pi),h=r*1.15)
 if wing=='st':fins(NG,nose+n*.3,nose+n*.78,nose+n*.4,nose+n*.74,r*.98,.05,4,th=.01)
 words(label,r*.6,nose+n*.55,r);finish(name,L,0,L/2)
seeker('TEBER',2.75,.1365,'TEBER-82',.32,'st');seeker('LACIN',2.9,.1365,'LAÇİN-82',.42,'st');seeker('KGK',3.1,.178,'KGK-83',.16,'kgk')
# Penetrators: a hard, pointed case
def hard(name,L,r,label,fin):
 tube('p',G,[(0,.012),(.05,r*.22),(.25,r*.55),(.6,r*.86),(1.0,r),(L*.72,r),(L*.82,r*.86)],(0,0),32);tube('p',NG,[(L*.8,r*.9),(L-.05,r*.66),(L,r*.6)],(0,0),28);fins(NG,L*.84,L-.04,L*.9,L-.02,r*.7,fin,th=.012);ring(SARI,1.05,.05,r);ring(SARI,1.18,.05,r);ring(D,L*.72,.014,r);lugs(L*.45,r,.38);words(label,r*.55,L*.5,r);finish(name,L,0,L/2)
hard('NEB',3.6,.2285,'NEB-84',.2);hard('SARB',3.1,.178,'SARB-83',.17)
# Tolun: a small glide bomb with a folded diamond wing
r=.09;L=1.8;tube('p',G,[(0,.01),(.05,.035),(.18,.065),(.36,r),(L-.25,r),(L-.03,.07),(L,.06)],(0,0),28);outward(loft('p',[[(d,x*w,r*.9+k*z) for x,z in((-1,0),(1,0),(.85,1),(-.85,1))] for d,w,k in((.42,.04,.015),(.52,.07,.06),(1.4,.07,.06),(1.5,.04,.015))],NG,True,None,(1,1),smooth=False));fins(G,L-.26,L-.05,L-.16,L-.03,.07,.12,th=.008)
for s in(-1,1):outward(loft('p',[[(d,s*x,r+.055+z) for d,x in((.55,.02),(.56,.075),(1.38,.09),(1.4,.03))] for z in(0,.014)],D,True,None,(1,1),smooth=False))
ring(SARI,.5,.03,r);lugs(.95,r+.06,.18);out_('TOLUN',L,'TOLUN',.06,.95,r)
bpy.ops.object.select_all(action='DESELECT')
out=root/'konya'/'yerli.glb';exec(SRC[SRC.index('bpy.ops.export_scene'):])
