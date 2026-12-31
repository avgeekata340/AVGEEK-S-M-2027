# Landing gear of the 777-300ER, run by boeing.py: two six-wheel trucks that fold
# inwards into the belly, a twin nose wheel that folds forwards, wells and doors.
GROUND=-5.55;STRUT=mat('StrutGrey',(150,155,158),.3,.45);holder=bpy.data.objects.new('Gear',None);bpy.context.collection.objects.link(holder)
def pop(name,at,parent=None,axis=None):
 """Joins what has been built since under one name with its origin at `at`."""
 os=[o for n in list(parts) if n.startswith('g_') for o in parts.pop(n)]
 bpy.ops.object.select_all(action='DESELECT')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0]
 if len(os)>1:bpy.ops.object.join()
 o=os[0];o.name=o.data.name=name;c=B(*at);o.data.transform(Matrix.Translation(-c));o.location=c
 if parent:o.parent=parent;o.location=c-(parent.location if parent is not holder else Vector())
 if axis:o['axis']=list(axis)
 return o
def lathe(name,mt,rows,c,n=32,side=1):
 """Turned about the axle, which runs across: rows of (offset outwards, radius)."""
 d,x,h=c;return outward(loft(name,[[(d+r*m.sin(q),x+side*u,h+r*m.cos(q)) for q in[2*m.pi*j/n for j in range(n)]] for u,r in rows],mt,True))
def wheel(c,R,w,side):
 k=w/2;f=R*.56
 lathe('g_t',RUBBER,[(-k*.62,f),(-k*.86,f*1.08),(-k,R*.76),(-k*.97,R*.87),(-k*.8,R*.955),(-k*.6,R*.988),(-k*.46,R*.995),(-k*.44,R*.975),(-k*.36,R*.975),(-k*.34,R),(-k*.06,R),(-k*.04,R*.98),(k*.04,R*.98),(k*.06,R),(k*.34,R),(k*.36,R*.975),(k*.44,R*.975),(k*.46,R*.995),(k*.6,R*.988),(k*.8,R*.955),(k*.97,R*.87),(k,R*.76),(k*.86,f*1.08),(k*.62,f)],c,36,side)
 lathe('g_r',RIM,[(k*.62,f),(k*.72,f*1.02),(k*.74,f*.95),(k*.5,f*.88),(k*.2,f*.8),(k*.12,f*.56),(k*.3,f*.42),(k*.66,f*.3),(k*.78,f*.25),(k*.8,.01)],c,28,side)
 lathe('g_r',DISC,[(-k*.62,f),(-k*.5,f*.9),(-k*.3,f*.86),(-k*.3,.02)],c,20,side)
 for i in range(10):
  q=2*m.pi*i/10;d,x,h=c;r1=f*.68
  rod('g_r',DARK,(d+r1*m.sin(q),x+side*k*.10,h+r1*m.cos(q)),(d+r1*m.sin(q),x+side*k*.185,h+r1*m.cos(q)),f*.085,f*.085,10)
  q+=m.pi/10;r1=f*.36;rod('g_r',STEEL,(d+r1*m.sin(q),x+side*k*.4,h+r1*m.cos(q)),(d+r1*m.sin(q),x+side*k*.56,h+r1*m.cos(q)),.014,.012,6)
# ---- main gear
MD=37.11;MX=5.485;MR=.665;AX=1.465;HB=-1.75;ax=GROUND+MR
for s,k in((-1,'L'),(1,'R')):
 hub=(MD,s*MX,HB);dn=lambda d,x,h:(MD+d,s*(MX+x),h)
 rod('g_s',STRUT,dn(-.95,0,HB),dn(.55,0,HB),.17,.17,20)
 rod('g_s',STRUT,dn(0,0,HB+.1),dn(0,0,-3.45),.27,.235,28);rod('g_s',STEEL,dn(0,0,-3.42),dn(0,0,-3.52),.255,.255,28);rod('g_s',CHROME,dn(0,0,-3.5),dn(0,0,ax+.2),.17,.17,28)
 for q in(-1,1):rod('g_s',STRUT,dn(-.85 if q<0 else .5,0,HB-.02),dn(q*.12,0,-2.75),.095,.08,14)
 for q in(-.11,.11):rod('g_s',STEEL,dn(.26,q,-3.3),dn(.72,q*.4,-3.8),.05,.045,10)
 rod('g_s',STEEL,dn(.72,0,-3.8),dn(.2,0,-4.45),.055,.055,10)
 for q in(-1,1):rod('g_s',HOSE,dn(.03,q*.27,-2.1),dn(.03,q*.29,-3.4),.02,.02,6);rod('g_s',HOSE,dn(.03,q*.29,-3.4),dn(q*.45,q*.3,ax+.24),.02,.02,6)
 rod('g_s',STRUT,dn(-AX-.17,0,ax),dn(AX+.17,0,ax),.16,.16,20);rod('g_s',STRUT,dn(0,0,ax+.36),dn(0,0,ax-.1),.26,.22,24)
 rod('g_s',STEEL,dn(-.3,.16,-3.3),dn(-AX*.8,.08,ax+.16),.05,.045,10)
 for q in(-1,0,1):
  rod('g_s',STEEL,dn(q*AX,-.84,ax),dn(q*AX,.84,ax),.095,.095,16)
  for e in(-1,1):rod('g_s',DISC,dn(q*AX,e*.22,ax),dn(q*AX,e*.42,ax),.31,.31,28)
 # the leg door hangs outside the leg and closes the slot in the wing when it folds
 g=[(MD+a,s*(MX+.42),h) for a,h in((-.95,-1.98),(.82,-1.98),(.92,-3.35),(-.42,-4.0))];g+=[(d,x+s*.05,h) for d,x,h in g];add('g_d',g,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],PLAIN,smooth=False);outward(parts['g_d'][-1])
 for h in(-2.4,-3.2):rod('g_s',STEEL,dn(0,.2,h),dn(0,.43,h),.035,.035,8)
 leg=pop('Main'+k,hub,holder)
 for i,q in((1,-1),(2,0),(3,1)):
  if s<0 and i==1:
   for e in(-1,1):wheel((MD+q*AX,s*MX+e*.7,ax),MR,.52,e)
   axle=pop('AxleL1',(MD+q*AX,s*MX,ax),leg)
  else:o=axle.copy();bpy.context.collection.objects.link(o);o.name='Axle%s%d'%(k,i);o.parent=leg;o.location=B(MD+q*AX,s*MX,ax)-B(*hub)
 # two side stays from the wing root, as on the real leg; both fold with it
 for q in(-1,1):rod('g_b',STRUT,(MD+q*.62,s*3.05,-2.35),(MD+q*.14,s*(MX-.2),-3.2),.085,.075,14);rod('g_b',STEEL,(MD+q*.40,s*3.98,-2.69),(MD+q*.35,s*4.18,-2.76),.115,.115,14)
 pop('Brace'+k,(MD,s*3.05,-2.35),holder)
 # well
 a0,a1=MA;cont=[];ribs=[MB[0]+.01,35.6,36.35,37.1,37.85,38.6,MB[1]-.01]
 sk=lambda d,a:skin(d,a,swell(d,a))
 for d in ribs:p=sk(d,a0);q=sk(d,a1);cont.append([(d,s*p[0],p[1]),(d,s*2.62,-1.0),(d,s*2.55,-.15),(d,s*.3,-.15),(d,s*q[0],q[1])])
 loft('Well',cont,WELL,False,smooth=False);add('Well',cont[0]+cont[-1],[(0,1,2,3,4),(9,8,7,6,5)],WELL,smooth=False)
 for r in cont[1:-1]:
  for u,v in zip(r,r[1:]):rod('Well',STRUT,u,v,.045,.045,6)
 for h in(-.45,-.62,-.8):rod('Well',HOSE,(MB[0]+.05,s*.36,h),(MB[1]-.05,s*.36,h),.028,.028,6)
 # slot under the wing, seen while the leg is out
 from mathutils.bvhtree import BVHTree
 trees=[BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for n in('Wing','Fairing') for o in parts.get(n,[])]
 def w(y,d):
  c=B(d,s*y,-6);hs=[t.ray_cast(c,Vector((0,0,1)))[0] for t in trees];z=min([h.z for h in hs if h and h.z<1],default=-1.6);return (d,s*y,z-.012)
 Y=[2.75+.36*i for i in range(9)];half=lambda y:.6
 grid=[[w(y,MD-.05+half(y)*(j/3-1)) for j in range(7)] for y in Y]
 o=add('g_w',[p for r in grid for p in r],[(i*7+j,i*7+j+1,i*7+j+8,i*7+j+7) for i in range(8) for j in range(6)],DARK,smooth=False);face(o,Vector((0,0,-1)));pop('Slot'+k,(MD,s*MX,HB),holder)
 # wheel door: the piece of belly skin, hinged beside the keel, ribbed inside
 rows=[d for d in sd if MB[0]<=d<=MB[1]];an=[m.radians(120+2.5*j) for j in range(23)]
 lay=lambda o:[[(d,s*p[0],p[1]) for p in[skin(d,a,swell(d,a)+o) for a in an]] for d in rows]
 u=lambda i,j,p:(rows[i]*fx,FH*((.5+s*an[j]/(2*m.pi))%1))
 o=loft('g_d',lay(0),SKIN,False,u);face(o,Vector((0,0,-1)));o=loft('g_d',lay(-.07),WELL,False);face(o,Vector((0,0,1)))
 e=lay(0);f=lay(-.07);rim=[e[0],f[0]],[e[-1],f[-1]],[[r[0] for r in e],[r[0] for r in f]],[[r[-1] for r in e],[r[-1] for r in f]]
 for g in rim:loft('g_d',list(g),DARK,False,smooth=False)
 for i in(1,len(rows)//2,len(rows)-2):
  r=lay(-.1)[i]
  for a,b in zip(r[1:-1:3],r[4::3]):rod('g_d',STRUT,a,b,.04,.04,6)
 p=e[len(e)//2][-1];pop('Door'+k,p)
# ---- nose gear: the leg rakes forward a little and folds ahead
ND=5.89;HN=6.26;NR=.546;hub=(HN,0,-2.0);ax=GROUND+NR;at=lambda h:HN+(ND-HN)*(-2.0-h)/(-2.0-ax)
rod('g_s',STRUT,(HN,-.5,-2.0),(HN,.5,-2.0),.12,.12,16);rod('g_s',STRUT,(HN,0,-1.92),(at(-3.7),0,-3.7),.19,.165,24);rod('g_s',STEEL,(at(-3.66),0,-3.66),(at(-3.78),0,-3.78),.19,.19,24)
for q in(-1,1):
 rod('g_s',STRUT,(HN,q*.44,-2.04),(at(-3.0),q*.08,-3.0),.07,.06,10)
 rod('g_s',STEEL,(at(-3.4)+.2,q*.16,-3.4),(at(-3.4)+.2,q*.34,-3.4),.075,.075,12)
 rod('g_s',DARK,(at(-3.2)-.2,q*.27,-3.2),(at(-3.2)-.34,q*.27,-3.2),.125,.145,18);rod('g_s',BEAM,(at(-3.2)-.34,q*.27,-3.2),(at(-3.2)-.355,q*.27,-3.2),.133,.125,18)
rod('g_s',HOSE,(HN+.1,.18,-2.3),(at(-3.4)+.16,.18,-3.4),.018,.018,6)
leg=pop('Nose',hub,holder)
rod('g_s',CHROME,(at(-3.7),0,-3.7),(ND,0,ax+.08),.115,.115,24);rod('g_s',STRUT,(ND,0,ax+.26),(ND,0,ax-.12),.155,.155,18);rod('g_s',STEEL,(ND,-.5,ax),(ND,.5,ax),.075,.075,14)
rod('g_s',STEEL,(at(-3.7)+.14,0,-3.62),(ND+.55,0,-4.1),.045,.045,8);rod('g_s',STEEL,(ND+.55,0,-4.1),(ND+.12,0,ax+.2),.045,.045,8)
fork=pop('Steer',(ND,0,ax),leg)
for e in(-1,1):wheel((ND,e*.39,ax),NR,.4,e)
pop('AxleN',(ND,0,ax),fork);fork.location=B(ND,0,ax)-B(*hub);bpy.data.objects['AxleN'].location=Vector()
for q in(-1,1):rod('g_b',STRUT,(HN-1.5,q*.34,-2.1),(at(-3.05)-.12,q*.13,-3.05),.055,.055,10)
pop('BraceN',(HN-1.5,0,-2.1),holder)
cont=[];ribs=[NB[0]+.01,3.5,4.2,4.9,5.6,NB[1]-.01]
for d in ribs:
 p=skin(d,m.radians(150));top=min(-.85,body(d,1)-.45);cont.append([(d,p[0],p[1]),(d,p[0]*.98,top),(d,-p[0]*.98,top),(d,-p[0],p[1])])
loft('Well',cont,WELL,False,smooth=False);add('Well',cont[0]+cont[-1],[(0,1,2,3),(7,6,5,4)],WELL,smooth=False)
for r in cont[1:-1]:
 for u,v in zip(r,r[1:]):rod('Well',STRUT,u,v,.03,.03,6)
# The long front pair shuts again when the leg is down; the short pair beside it stays open.
cut=min((d for d in ds if NB[0]<d<NB[1]),key=lambda d:abs(d-4.98))
for s,k,n in((q,j,i) for q,j in((-1,'L'),(1,'R')) for i in(1,2)):
 rows=[d for d in ds if (NB[0]<=d<=cut if n==1 else cut<=d<=NB[1])];an=[m.radians(150+3.75*j) for j in range(9)]
 lay=lambda o:[[(d,s*p[0],p[1]) for p in[skin(d,a,o) for a in an]] for d in rows]
 u=lambda i,j,p:(rows[i]*fx,FH*max(.002,min(.998,.5+s*an[j]/(2*m.pi))))
 o=loft('g_d',lay(0),SKIN,False,u);face(o,Vector((0,0,-1)));o=loft('g_d',lay(-.05),WELL,False);face(o,Vector((0,0,1)))
 e=lay(0);f=lay(-.05)
 for g in((e[0],f[0]),(e[-1],f[-1]),([r[0] for r in e],[r[0] for r in f]),([r[-1] for r in e],[r[-1] for r in f])):loft('g_d',list(g),DARK,False,smooth=False)
 a,b=e[0][0],e[-1][0];o=pop('NoseDoor'+k+str(n),tuple((u+v)/2 for u,v in zip(a,b)));v=(B(*b)-B(*a)).normalized();o['axis']=[v.x,v.z,-v.y]
