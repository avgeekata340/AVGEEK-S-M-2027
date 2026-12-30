# Undercarriage, hook, pylons, infrared pod and aerials of the F/A-18E; run by hornet.py.
G=(here/'tanker_gear.py').read_text();exec(G[:G.index('# ---- main gear')].replace('GROUND=-2.9','GROUND=0'))
RIM=mat('RimW',(222,223,220),.1,.45);STRUT=WHITE;WELL=mat('Bay',(196,199,194),.05,.6);WELL.use_backface_culling=False;BLACK=mat('Black',(30,31,33),.1,.6)
# The bays are painted white, as on every aircraft of the Navy.
def carve(names,test,new,shade):
 """Moves the faces that pass the test into a part of their own, with a white inner face."""
 out=[]
 for n in names:
  for o in parts[n]:
   c=o.copy();c.data=o.data.copy();bpy.context.collection.objects.link(c);drop(c,lambda d,x,h:not test(d,x,h));drop(o,test)
   if len(c.data.polygons):out.append(c)
   else:bpy.data.objects.remove(c)
 for o in list(out):
  c=o.copy();c.data=o.data.copy();bpy.context.collection.objects.link(c);c.data.materials.clear();c.data.materials.append(shade);c.data.flip_normals()
  for v in c.data.vertices:v.co-=v.normal*-.022 if 0 else Vector((0,0,-.022)) # below becomes inside after the flip
  for v in c.data.vertices:v.co.z+=.044
  out.append(c)
 parts.setdefault('g_d',[]).extend(out)
def hinge(name,a,b):
 o=pop(name,tuple((u+v)/2 for u,v in zip(a,b)));v=(B(*b)-B(*a)).normalized();o['axis']=[v.x,v.z,-v.y];return o
# ---- nose: twin wheels, launch bar, drag brace and the approach lights
ND,NR=5.5,.28;NH=1.66;ax=NR
for s,k in((-1,'L'),(1,'R')):
 carve(['Body'],lambda d,x,h:WN[0]<d<WN[1] and h<1.6 and abs(x)<.262 and x*s>0,'NoseDoor'+k,WELL);hinge('NoseDoor'+k,(WN[0],s*.255,1.49),(WN[1],s*.255,1.49))
for x in(-.25,.25):face(add('Well',[(WN[0],x,1.45),(WN[1],x,1.45),(WN[1],x,1.98),(WN[0],x,1.98)],[(0,1,2,3)],WELL,smooth=False),Vector((-x,0,0)))
face(add('Well',[(WN[0],-.25,1.98),(WN[1],-.25,1.98),(WN[1],.25,1.98),(WN[0],.25,1.98)],[(0,1,2,3)],WELL,smooth=False),Vector((0,0,-1)))
for d in WN:face(add('Well',[(d,-.25,1.45),(d,.25,1.45),(d,.25,1.98),(d,-.25,1.98)],[(0,1,2,3)],WELL,smooth=False),Vector((0,1 if d>5 else -1,0)))
for i in range(6):rod('Well',WHITE,(WN[0]+.15+.3*i,-.24,1.95),(WN[0]+.15+.3*i,.24,1.95),.018,n=6)
for x in(-.2,-.15,.17):rod('Well',HOSE,(WN[0]+.05,x,1.92),(WN[1]-.05,x,1.92),.011,n=6)
rod('g_s',WHITE,(ND,-.2,NH),(ND,.2,NH),.05,n=14);rod('g_s',WHITE,(ND,0,NH+.03),(ND,0,.86),.085,.078,n=20);rod('g_s',STEEL,(ND,0,.87),(ND,0,.82),.092,n=20)
for q in(-1,1):
 rod('g_s',WHITE,(ND,q*.18,NH),(ND,q*.03,1.22),.03,.026);rod('g_s',WHITE,(ND+.09,q*.07,1.06),(ND+.09,q*.16,1.06),.035,n=10)
 for z,mt in((1.32,RED),(1.22,YELLOW),(1.12,GREEN)):
  if q<0:rod('g_s',BLACK,(ND-.06,-.09,z),(ND-.13,-.09,z),.043,n=12);rod('g_s',mt,(ND-.13,-.09,z),(ND-.134,-.09,z),.036,n=12)
rod('g_s',BLACK,(ND-.05,.12,1.1),(ND-.15,.12,1.1),.062,.075,18);rod('g_s',BEAM,(ND-.15,.12,1.1),(ND-.158,.12,1.1),.068,.062,18)
rod('g_s',HOSE,(ND+.07,.06,1.5),(ND+.09,.07,.95),.01,n=6)
leg=pop('Nose',(ND,0,NH),holder)
rod('g_s',CHROME,(ND,0,.86),(ND,0,ax+.1),.052,n=18);rod('g_s',WHITE,(ND,0,ax+.2),(ND,0,ax-.08),.075,.07,16);rod('g_s',STEEL,(ND,-.25,ax),(ND,.25,ax),.034,n=12)
for q in(-1,1):rod('g_s',WHITE,(ND+.07,q*.04,.84),(ND+.25,q*.02,.63),.02,n=8);rod('g_s',WHITE,(ND+.25,q*.02,.63),(ND+.06,q*.04,ax+.16),.02,n=8)
# launch bar, carried up in front of the wheels
for q in(-1,1):rod('g_s',WHITE,(ND-.02,q*.06,ax+.13),(ND-.42,q*.035,ax+.36),.022,.02,10)
rod('g_s',WHITE,(ND-.4,0,ax+.35),(ND-.62,0,ax+.47),.032,.028,10);rod('g_s',STEEL,(ND-.6,-.085,ax+.46),(ND-.6,.085,ax+.46),.028,n=10)
fork=pop('Steer',(ND,0,ax),leg)
for e in(-1,1):wheel((ND,e*.155,ax),NR,.165,e)
pop('AxleN',(ND,0,ax),fork);fork.location=B(ND,0,ax)-B(ND,0,NH);bpy.data.objects['AxleN'].location=Vector()
for q in(-1,1):rod('g_b',WHITE,(ND+.86,q*.16,1.62),(ND+.03,q*.05,.98),.03,.028,10)
rod('g_b',WHITE,(ND+.45,-.1,1.3),(ND+.45,.1,1.3),.02,n=8);pop('BraceN',(ND+.86,0,1.62),holder)
# ---- main: a leg that spreads outwards, a trailing arm behind it and one wide tyre
MD,MX,MR=11.6,1.6,.38;MH=(11.2,.93,1.42);KN=(11.22,1.27,.56)
MB=(10.75,12.45)
for s,k in((-1,'L'),(1,'R')):
 t=lambda d,x,h:(d,s*x,h)
 # test in station and height: the skin rows lean with the raked mouth
 carve(['Duct','Keel'],lambda d,x,h:MB[0]<d<MB[1] and h<1.32 and .5<x*s<1.24,'MainDoor'+k,WELL);hinge('MainDoor'+k,(MB[0],s*.5,1.08),(MB[1],s*.5,1.1))
 for a,b in(((.48,1.12),(.48,1.75)),((.48,1.75),(1.1,1.75)),((1.1,1.75),(1.1,1.12))):
  o=add('Well',[t(MB[0],*a),t(MB[1],*a),t(MB[1],*b),t(MB[0],*b)],[(0,1,2,3)],WELL,smooth=False);c=B(11.6,s*.86,1.4);face(o,c-sum((v.co for v in o.data.vertices),Vector())/4)
 for d in MB:face(add('Well',[t(d,.48,1.12),t(d,1.1,1.12),t(d,1.1,1.75),t(d,.48,1.75)],[(0,1,2,3)],WELL,smooth=False),Vector((0,1 if d>11.5 else -1,0)))
 for i in range(5):rod('Well',WHITE,t(MB[0]+.2+.33*i,.5,1.72),t(MB[0]+.2+.33*i,1.08,1.72),.02,n=6)
 for x in(.58,.66,1.02):rod('Well',HOSE,t(MB[0]+.05,x,1.7),t(MB[1]-.05,x,1.7),.012,n=6)
 rod('g_s',WHITE,t(MH[0]-.2,MH[1],MH[2]),t(MH[0]+.2,MH[1],MH[2]),.07,n=16);rod('g_s',WHITE,t(*MH),t(*KN),.095,.075,20)
 rod('g_s',WHITE,t(KN[0]-.02,KN[1]-.1,KN[2]),t(KN[0]-.02,KN[1]+.1,KN[2]),.08,n=16)
 rod('g_s',WHITE,t(*KN),t(MD,1.36,MR),.07,.062,16) # trailing arm
 rod('g_s',WHITE,t(11.36,1.02,1.2),t(11.5,1.2,.82),.058,n=16);rod('g_s',CHROME,t(11.5,1.2,.82),t(11.56,1.3,.5),.036,n=14) # shock strut
 rod('g_s',WHITE,t(MH[0]-.15,MH[1]-.02,MH[2]-.02),t(KN[0]-.03,KN[1]-.02,KN[2]+.28),.03,n=8)
 rod('g_s',HOSE,t(11.13,1.02,1.25),t(11.15,1.3,.6),.011,n=6);rod('g_s',HOSE,t(11.15,1.3,.6),t(11.5,1.44,MR+.12),.011,n=6)
 rod('g_s',STEEL,t(MD,1.33,MR),t(MD,1.5,MR),.055,n=14);rod('g_s',DISC,t(MD,1.42,MR),t(MD,1.52,MR),.18,n=24)
 leg=pop('Main'+k,t(*MH),holder);wheel(t(MD,MX,MR),MR,.28,s);pop('Axle'+k,t(MD,MX,MR),leg)
# ---- arresting hook under the engines, striped as in the fleet
HP=(14.15,0,1.36);HL=2.35
rod('g_h',STEEL,(HP[0],-.13,HP[2]),(HP[0],.13,HP[2]),.045,n=12);rod('g_h',WHITE,HP,(HP[0]+.35,0,HP[2]+.015),.05,.042,12)
for i in range(6):a=.3+i*.3;rod('g_h',BLACK if i%2 else WHITE,(HP[0]+a,0,HP[2]+.015),(HP[0]+a+.302,0,HP[2]+.015),.038,n=12)
rod('g_h',STEEL,(HP[0]+2.08,0,HP[2]+.015),(HP[0]+HL-.05,0,HP[2]+.0),.04,.05,12)
outward(loft('g_h',[[(HP[0]+d,x*w,HP[2]+z) for x,z in((-1,a),(1,a),(1,b),(-1,b))] for d,w,a,b in((2.2,.045,.05,-.02),(2.32,.075,.05,-.09),(2.42,.08,.0,-.15),(2.47,.075,-.06,-.14))],STEEL,True,None,(1,1),smooth=False))
pop('Hook',HP)
# ---- pylons, toed out four degrees; the camera pod on the port cheek
def pylon(x,d0,d1,top,low,w=.075,toe=0,name='Pylon'):
 """top(d) gives the skin above it, low the bottom edge."""
 g=[]
 for q,k,u in((0,.03,.35),(.05,.35,.12),(.16,.8,0),(.4,1,0),(.7,1,0),(.9,.6,0),(1,.05,.1)):
  d=d0+(d1-d0)*q;c=x+toe*(d-(d0+d1)/2)*(1 if x>0 else -1)*-1;h=low+u*(top(d)-low);g.append([(d,c-w*k,top(d)+.03),(d,c+w*k,top(d)+.03),(d,c+w*k,h+.03),(d,c+w*k*.7,h),(d,c-w*k*.7,h),(d,c-w*k,h+.03)])
 return outward(loft(name,g,LIGHTG,True,None,(1,1),smooth=False))
STN=[2.36,3.52,4.52]
for s in(-1,1):
 for y,L in zip(STN,(2.9,2.6,2.2)):
  a,e=wing(y);L=min(L,.695*(e-a)-.35);a+=.35 # ends ahead of the flap, which needs the room
  pylon(s*y,a,a+L,lambda d,y=y:lift(y)-.06,lift(y)-.42,.07,m.tan(m.radians(3.8)))
 # cheek stations: a flush ejector fairing low on the duct
 g=[[(d,s*(1.17+w*.05*m.cos(q)),1.32+w*.055*m.sin(q)) for q in[2*m.pi*j/10 for j in range(10)]] for d,w in((9.95,.1),(10.1,1),(12.6,1),(12.8,.1))];outward(loft('Cheek',g,LIGHTG,True,None,(1,1)))
pylon(0,8.6,11.2,lambda d:1.42 if d<9.4 else 1.16,.97,.085)
PD=-.55
# AN/ASQ-228 ATFLIR: ball at the front, long grey body, cooling scoops
c=(-1.36,1.14)
tube('Pod',LIGHTG,[(10.62+PD,.135),(10.66+PD,.16),(10.9+PD,.165),(12.1+PD,.165),(12.5+PD,.15),(12.75+PD,.1),(12.82+PD,.03)],c,22,caps=(0,1));tube('Pod',SEAL,[(10.6+PD,.13),(10.64+PD,.15),(10.66+PD,.16)],c,22,caps=(1,0))
ball('Pod',PLAIN,(10.55+PD,c[0],c[1]),.142,n=20)
for q in(-.5,.35):d=10.55+PD-.14*m.cos(q)*.96;rod('Pod',GLASS,(10.55+PD-.1*m.cos(q),c[0]+.1*m.sin(q),c[1]-.02),(10.55+PD-.145*m.cos(q),c[0]+.145*m.sin(q),c[1]-.03),.05,.047,16)
bx('Pod',LIGHTG,11.2+PD,12.3+PD,c[0]+.08,c[0]+.26,c[1]+.02,c[1]+.12);bx('Pod',SEAL,11.0+PD,11.08+PD,c[0]-.05,c[0]+.05,c[1]-.19,c[1]-.15)
for d in(11.05+PD,11.9+PD):rod('Pod',SEAL,(d,c[0],c[1]),(d+.012,c[0],c[1]),.1665,n=24)
# aerials, probes and strakes
PLAIN=LIGHTG
blade(9.35,0,3.08,.16,.24);blade(7.75,0,3.1,.07,.16)
blade(12.9,0,2.88,.09,.14)
rod('Blade',BLACK,(2.72,0,1.48),(2.9,0,1.26),.045,.02,8)
for d,H in((3.3,.12),(6.35,.16),(7.4,.16)):blade(d,0,1.47,H,.2,-1)
for s in(-1,1):
 rod('Probe',STEEL,(2.45,s*.36,1.68),(2.18,s*.43,1.62),.02,.012,8);rod('Probe',STEEL,(1.98,s*.47,2.08),(1.9,s*.54,2.08),.014,.03,8)
 for d,h in((13.0,1.35),(15.9,1.78)):rod('Probe',BLACK,(d,s*(1.12 if d<14 else .97),h),(d+.02,s*(1.17 if d<14 else 1.02),h),.05,.045,12)
# identification aerials in front of the windscreen: five small blades, the "bird slicers"
for i in range(5):blade(2.62+0.02*abs(i-2),(i-2)*.055,2.648-.004*(i-2)**2,.055,.12)
