# Landing gear of the KC-135R, run by tanker.py: two four-wheel trucks that fold
# inwards into the belly, a twin nose wheel that folds forwards, wells and doors.
GROUND=-2.9;holder=bpy.data.objects.new('Gear',None);bpy.context.collection.objects.link(holder)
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
MD=18.6;MX=3.37;MR=.62;AX=.70
for s,k in((-1,'L'),(1,'R')):
 hub=(MD,s*MX,-.88);ax=GROUND+MR;dn=lambda d,x,h:(MD+d,s*(MX+x),h)
 rod('g_s',STRUT,dn(-.52,0,-.88),dn(.2,0,-.88),.105,.105,18)
 rod('g_s',STRUT,dn(0,0,-.80),dn(0,0,-1.62),.17,.15,24);rod('g_s',STEEL,dn(0,0,-1.6),dn(0,0,-1.66),.165,.165,24);rod('g_s',CHROME,dn(0,0,-1.64),dn(0,0,ax+.12),.105,.105,24)
 for q in(-1,1):rod('g_s',STRUT,dn(-.44 if q<0 else .17,0,-.9),dn(q*.08,0,-1.36),.06,.05,12)
 # scissor links behind the oleo, brake hoses, uplock roller
 rod('g_s',STEEL,dn(.17,-.07,-1.5),dn(.44,-.0,-1.78),.035,.03,8);rod('g_s',STEEL,dn(.17,.07,-1.5),dn(.44,.0,-1.78),.035,.03,8);rod('g_s',STEEL,dn(.44,0,-1.78),dn(.13,0,-2.12),.035,.035,8)
 for q in(-1,1):
  rod('g_s',HOSE,dn(.02,q*.17,-1.0),dn(.02,q*.19,-1.6),.013,.013,6);rod('g_s',HOSE,dn(.02,q*.19,-1.6),dn(q*.3,q*.2,ax+.16),.013,.013,6)
 # truck beam
 rod('g_s',STRUT,dn(-AX-.1,0,ax),dn(AX+.1,0,ax),.105,.105,18);rod('g_s',STRUT,dn(0,0,ax+.2),dn(0,0,ax-.06),.17,.14,20)
 for q in(-1,1):
  rod('g_s',STEEL,dn(q*AX,-.62,ax),dn(q*AX,.62,ax),.062,.062,14)
  for e in(-1,1):rod('g_s',DISC,dn(q*AX,e*.1,ax),dn(q*AX,e*.2,ax),.25,.25,24)
 rod('g_s',STEEL,dn(-.2,.1,-1.5),dn(-AX*.8,.05,ax+.1),.03,.03,8)
 # the fairing that closes the slot in the wing travels with the leg
 g=[(MD+a,s*(MX+.24),h) for a,h in((-.36,-1.02),(.36,-1.02),(.32,-2.0),(-.28,-2.0))];g+=[(d,x+s*.03,h) for d,x,h in g];add('g_d',g,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],PLAIN,smooth=False);outward(parts['g_d'][-1])
 leg=pop('Main'+k,hub,holder)
 for i,q in((1,-1),(2,1)):
  if s<0 and i==1:
   for e in(-1,1):wheel((MD+q*AX,s*MX+e*.42,ax),MR,.42,e)
   axle=pop('AxleL1',(MD+q*AX,s*MX,ax),leg)
  else: # all four axles are the same pair of wheels
   o=axle.copy();bpy.context.collection.objects.link(o);o.name='Axle%s%d'%(k,i);o.parent=leg;o.location=B(MD+q*AX,s*MX,ax)-B(*hub)
 # side brace from the wing root; it folds with the leg
 rod('g_b',STRUT,(MD-.1,s*2.0,-1.12),(MD-.05,s*(MX-.12),-1.72),.055,.05,12);rod('g_b',STEEL,(MD-.1,s*2.62,-1.38),(MD-.1,s*2.76,-1.46),.075,.075,12);pop('Brace'+k,(MD,s*2.0,-1.12),holder)
 # well
 a0,a1=m.radians(130),m.radians(175);cont=[];ribs=[MB[0]+.01,17.7,18.2,18.7,19.2,19.7,MB[1]-.01]
 for d in ribs:
  p=skin(d,a0,.0);q=skin(d,a1,.0);cont.append([(d,s*p[0],p[1]),(d,s*1.74,-.55),(d,s*1.7,-.12),(d,s*.18,-.12),(d,s*q[0],q[1])])
 loft('Well',cont,WELL,False,smooth=False);add('Well',cont[0]+cont[-1],[(0,1,2,3,4),(9,8,7,6,5)],WELL,smooth=False)
 for r in cont[1:-1]:
  for u,v in zip(r,r[1:]):rod('Well',STRUT,u,v,.022,.022,6)
 for h in(-.3,-.42):rod('Well',HOSE,(MB[0]+.05,s*.24,h),(MB[1]-.05,s*.24,h),.018,.018,6)
 # slot under the wing, seen while the leg is out
 from mathutils.bvhtree import BVHTree
 trees=[BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for n in('Wing','Fairing') for o in parts.get(n,[])]
 def w(y,d):
  c=B(d,s*y,-4);hs=[t.ray_cast(c,Vector((0,0,1)))[0] for t in trees];z=min([h.z for h in hs if h and h.z<1],default=-.9);return (d,s*y,z-.008)
 Y=[2.0+.215*i for i in range(9)];half=lambda y:.33 if y<2.8 else .33+.09*(y-2.8)/.92
 grid=[[w(y,min(wing(y)[0]+.68*(wing(y)[1]-wing(y)[0]),MD+half(y)*(j/3-1))) for j in range(7)] for y in Y]
 add('g_w',[p for r in grid for p in r],[(i*7+j,i*7+j+1,i*7+j+8,i*7+j+7) for i in range(8) for j in range(6)],DARK,smooth=False);pop('Slot'+k,(MD,s*MX,-.9),holder)
 # wheel door: the piece of belly skin, hinged beside the keel
 rows=[d for d in sd if MB[0]<=d<=MB[1]];an=[m.radians(130+2.5*j) for j in range(19)]
 lay=lambda o:[[(d,s*p[0],p[1]) for p in[skin(d,a,-.012+.17*ez((d-10)/3.2)*ez((25.4-d)/5.2)*ez((a-1.62)/.55)+o) for a in an]] for d in rows]
 u=lambda i,j,p:(rows[i]*fx,1536*((.5+s*an[j]/(2*m.pi))%1))
 o=loft('g_d',lay(0),SKIN,False,u);face(o,Vector((0,0,-1)));o=loft('g_d',lay(-.045),WELL,False);face(o,Vector((0,0,1)))
 e=lay(0);f=lay(-.045);rim=[e[0],f[0]],[e[-1],f[-1]],[[r[0] for r in e],[r[0] for r in f]],[[r[-1] for r in e],[r[-1] for r in f]]
 for g in rim:loft('g_d',list(g),DARK,False,smooth=False)
 p=e[len(e)//2][-1];pop('Door'+k,p)
# ---- nose gear
ND=4.7;NR=.48;hub=(ND,0,-.72);ax=GROUND+NR
rod('g_s',STRUT,(ND,-.34,-.72),(ND,.34,-.72),.08,.08,16);rod('g_s',STRUT,(ND,0,-.66),(ND,0,-1.62),.125,.11,20);rod('g_s',STEEL,(ND,0,-1.6),(ND,0,-1.67),.13,.13,20)
for q in(-1,1):
 rod('g_s',STRUT,(ND,q*.3,-.74),(ND,q*.05,-1.2),.045,.04,10)
 rod('g_s',STEEL,(ND+.12,q*.12,-1.42),(ND+.12,q*.24,-1.42),.05,.05,12) # steering cylinders
 rod('g_s',DARK,(ND-.16,q*.17,-1.36),(ND-.25,q*.17,-1.36),.085,.1,18);rod('g_s',BEAM,(ND-.25,q*.17,-1.36),(ND-.262,q*.17,-1.36),.092,.085,18)
rod('g_s',HOSE,(ND+.1,.1,-.9),(ND+.12,.12,-1.4),.012,.012,6)
leg=pop('Nose',hub,holder)
rod('g_s',CHROME,(ND,0,-1.6),(ND,0,ax+.05),.075,.075,20);rod('g_s',STRUT,(ND,0,ax+.16),(ND,0,ax-.08),.1,.1,16);rod('g_s',STEEL,(ND,-.32,ax),(ND,.32,ax),.05,.05,12)
rod('g_s',STEEL,(ND+.1,0,-1.55),(ND+.33,0,-1.8),.03,.03,8);rod('g_s',STEEL,(ND+.33,0,-1.8),(ND+.08,0,ax+.12),.03,.03,8)
fork=pop('Steer',(ND,0,ax),leg)
for e in(-1,1):wheel((ND,e*.21,ax),NR,.27,e)
pop('AxleN',(ND,0,ax),fork);fork.location=B(ND,0,ax)-B(*hub);bpy.data.objects['AxleN'].location=Vector()
rod('g_b',STRUT,(ND+.36,-.16,-.62),(ND+.02,-.09,-1.3),.035,.035,10);rod('g_b',STRUT,(ND+.36,.16,-.62),(ND+.02,.09,-1.3),.035,.035,10);pop('BraceN',(ND+.36,0,-.62),holder)
cont=[];ribs=[NB[0]+.01,3.0,3.5,4.0,4.5,NB[1]-.01]
for d in ribs:
 p=skin(d,m.radians(160));top=max(-.42,p[1]+.35) if d<2.9 else -.25;cont.append([(d,p[0],p[1]),(d,p[0]*.98,top),(d,-p[0]*.98,top),(d,-p[0],p[1])])
loft('Well',cont,WELL,False,smooth=False);add('Well',cont[0]+cont[-1],[(0,1,2,3),(7,6,5,4)],WELL,smooth=False)
for r in cont[1:-1]:
 for u,v in zip(r,r[1:]):rod('Well',STRUT,u,v,.016,.016,6)
for s,k in((-1,'L'),(1,'R')):
 rows=[d for d in ds if NB[0]<=d<=NB[1]];an=[m.radians(160+2.5*j) for j in range(9)]
 lay=lambda o:[[(d,s*p[0],p[1]) for p in[skin(d,a,o) for a in an]] for d in rows]
 u=lambda i,j,p:(rows[i]*fx,1536*max(.002,min(.998,.5+s*an[j]/(2*m.pi))))
 o=loft('g_d',lay(0),SKIN,False,u);face(o,Vector((0,0,-1)));o=loft('g_d',lay(-.035),WELL,False);face(o,Vector((0,0,1)))
 e=lay(0);f=lay(-.035)
 for g in((e[0],f[0]),(e[-1],f[-1]),([r[0] for r in e],[r[0] for r in f]),([r[-1] for r in e],[r[-1] for r in f])):loft('g_d',list(g),DARK,False,smooth=False)
 a,b=e[0][0],e[-1][0];o=pop('NoseDoor'+k,tuple((u+v)/2 for u,v in zip(a,b)));v=(B(*b)-B(*a)).normalized();o['axis']=[v.x,v.z,-v.y]
