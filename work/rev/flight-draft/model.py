"""AVGEEK 88-0021. Coordinates on the side elevation are measured in source
plate units. Positive span is to starboard. Blender stores the model in metres."""
import bpy, os, sys, math, time, random, bmesh
from math import pi, sin, cos, sqrt, atan2, exp
from mathutils import Vector,Matrix
from pathlib import Path
ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent.parent/'output'
os.chdir(ROOT)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
D=104.5
T=2*pi
cfg=os.getenv('SHOT','profil')
clay=os.getenv('CLAY','0')=='1'
def vec(p):return Vector(((p[0]-830)/D,p[1]/D,(578-p[2])/D))
def lerp(a,b,t):return a+(b-a)*t
def mix(a,b,t):return [lerp(x,y,t) for x,y in zip(a,b)]
def norm(c):return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def collection(n):
 global C
 C=bpy.data.collections.new(n);sc.collection.children.link(C)
collection('01   Gövde ve burun')
def mat(n,c,metal=0,rough=.42,coat=0,alpha=1,png=None):
 m=bpy.data.materials.new(n);m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 m.diffuse_color=norm(c)
 for k,val in {'Base Color':norm(c),'Metallic':metal,'Roughness':rough,'Coat Weight':coat,'Coat Roughness':.19,'Alpha':alpha}.items():shader.inputs[k].default_value=val
 if png and not clay:
  tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(ROOT.parent/'texture'/(png+'.png')),check_existing=True)
  tex.location=(-360,260);tex.extension='EXTEND'
  m.node_tree.links.new(tex.outputs[0],shader.inputs[0])
 if alpha<1:
  shader.inputs['Transmission Weight'].default_value=.18
  m.surface_render_method='DITHERED'
 return m
def coat(name):return mat('88-0021 • '+name,'979fa6',.105,.645,.023,png=name)
lac=mat('Gece siyahı','979fa6' if clay else '141823',.105,.655,.028)
rim=mat('Conta','101217',.19,.53);line=mat('Panel kanalı','252830',.34,.51);groove=mat('Panel kenarı','696a70',.66,.33)
dark=mat('Grafit','2c3038',.48,.38);inox=mat('Inox','b6c0c1',.77,.28);alloy=mat('Döküm','90918e',.63,.46)
chrome=mat('Krom piston','dde1de',.91,.115);brass=mat('Pirinç','d4ab6a',.76,.27)
radome=mat('Radom','848c94',.19,.52);white=mat('Astar','e4e3d9',.34,.39)
black=mat('İç yüzey','070911',0,.78);rub=mat('Kauçuk','17191c',.02,.81)
ruby=mat('Kırmızı','e01412',.29,.18,.55);green=mat('Yeşil','00be8b',.24,.13,.53)
L=coat('iskele');R=coat('sancak');finL=coat('kuyruk_L');finR=coat('kuyruk_R')
top=coat('ust_kanat');bot=coat('alt_kanat');botR=coat('alt_sancak');belly=coat('karin');stabtop=coat('stabilize')
blade=coat('omurga');duct=coat('alici');
rig=None
def bind(o):
 if rig is not None:
  o.parent=rig
  o.location=-rig.location
def obj(n,v,f,m,uv=None,smooth=True,closed=False):
 me=bpy.data.meshes.new(n);me.from_pydata([vec(p) for p in v],[],f);me.update()
 if closed:
  bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
 if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
 o=bpy.data.objects.new(n,me);C.objects.link(o);bind(o);me.materials.append(m)
 if uv:
  uvs=me.uv_layers.new(name='Foto UV')
  vals=[uv(*p) for p in v]
  uvs.data.foreach_set('uv',[d for l in me.loops for d in vals[l.vertex_index]])
 return o
def grid(n,m,nx,ny,fn,uv=None,reverse=False):
 v=[fn(i/nx,j/ny) for i in range(nx+1) for j in range(ny+1)]
 f=[]
 for i in range(nx):
  for j in range(ny):
   k=i*(ny+1)+j;a=k+ny+1
   side=(k,a,a+1,k+1)
   f.append(side[::-1] if reverse else side)
 return obj(n,v,f,m,uv)
def curve(n,m,v,r=.18,res=2,cyclic=False):
 d=bpy.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=r/D;d.bevel_resolution=res;d.use_fill_caps=True
 s=d.splines.new('POLY');s.points.add(len(v)-1)
 s.points.foreach_set('co',[a for p in v for a in (*vec(p),1)])
 s.use_cyclic_u=cyclic
 o=bpy.data.objects.new(n,d);C.objects.link(o);bind(o);d.materials.append(m);return o
def axis(a,b):
 a,b=Vector(a),Vector(b);d=(b-a).normalized()
 h=(Vector((0,0,1)) if abs(d.z)<.86 else Vector((0,1,0))).cross(d).normalized()
 return a,b,h,h.cross(d)
def turn(n,m,a,b,profile,N=36,cap=False):
 a,b,h,j=axis(a,b)
 v=[a+(b-a)*u+r*(cos(i*T/N)*h+sin(i*T/N)*j) for u,r in profile for i in range(N)]
 fs=[]
 for i in range(len(profile)-1):
  for k in range(N):
   l=i*N+k;q=i*N+(k+1)%N
   fs.append((l,l+N,q+N,q))
 if cap:fs.extend([tuple(range(N)),tuple(range(len(v)-1,len(v)-N-1,-1))])
 o=obj(n,v,fs,m,closed=cap)
 if cap:
  for f in o.data.polygons[-2:]:f.use_smooth=False
 return o
def rod(m,a,b,r,r1=None,N=14,n='Bağlantı'):
 return turn(n,m,a,b,[(0,r),(1,r1 if r1!=None else r)],N,True)
def ell(m,p,r,n='Kaporta',N=24):
 a,b,c=r;x,y,z=p
 return grid(n,m,N,N//2,lambda u,v:(x+a*cos(u*T)*sin(pi*v),y+b*sin(u*T)*sin(pi*v),z+c*cos(pi*v)))
def plate(n,m,pts,offset,bevel=0):
 v=pts+[tuple(Vector(x)+Vector(offset)) for x in pts]
 k=len(pts);f=[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]
 o=obj(n,v,f,m,smooth=False,closed=True)
 if bevel:
  mod=o.modifiers.new('Pah','BEVEL');mod.width=bevel/D;mod.segments=3;mod.harden_normals=True
 return o
def pad(m,p,r,b=.7,n='Konsol'):
 x,y,z=p;l,w,h=[i/2 for i in r]
 return plate(n,m,[(x+a*l,y+s*w,z-h) for a,s in [(-1,-1),(-1,1),(1,1),(1,-1)]],(0,0,h*2),b)
def interp(rows,x):
 i=0
 while i<len(rows)-2 and x>rows[i+1][0]:i+=1
 a,b=rows[i:i+2];return mix(a[1:],b[1:],min(1,max(0,(x-a[0])/(b[0]-a[0]))))
def spline(data,steps=5):
 rows=[]
 for i in range(len(data)-1):
  a,b,c,d=data[max(i-1,0)],data[i],data[i+1],data[min(i+2,len(data)-1)]
  for j in range(steps):
   u=j/steps
   rows.append([lerp(b[0],c[0],u)]+[lerp(b[k],c[k],u*u*(3-2*u))+u*(1-u)*(c[0]-b[0])*((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0])) for k in range(1,len(b))])
 return rows+[data[-1]]
def prof(x,y,z):
 return (min(.972,(x-210)/1220),(490-z)/230)
def finuv(x,y,z):return ((x-990)/590,(320-z)/300)
def under(x,y,z):
 # Rectify the oblique underside photograph in one island across the centreline.
 # Coordinates in the 2320 x 660 original belly PNG, including the dark margins.
 if x<550 or x>970:return ((x-210)/1210,.5-y/330)
 px,mid,scale=interp([(550,652,330,1.9),(620,685,298,2.6),(674,744,264,3.19),
   (710,833,256,3.45),(738,919,255,3.54),(770,1014,259,3.49),
   (812,1138,268,3.35),(852,1206,316,1.0),(970,1457,330,1.0)],x)
 return px/2320,1-max(69,min(520,mid+y*scale))/660
# Body stations x, half beam, upper contour, waterline, lower contour
fuse=spline([[213,35,350,386,426],[285,41,334,382,423],[342,46,326,380,421],[434,50,311,378,421],[536,54,298,376,418],[640,61,289,374,419],[720,66,297,373,439],[806,75,305,372,475],[936,82,310,372,498],[1035,83,309,372,491],[1158,83,310,375,475],[1222,81,311,376,466],[1331,76,312,379,454],[1412,65,319,381,444],[1434,62,323,382,441]],7)
# The intake terminates at station 806. Carry its depth into the fuselage
# instead of letting two nearly identical lower skins cross under the wings.
for row in fuse:
 if 720<row[0]<1035:row[4]=interp([[720,439],[806,503],[880,501],[936,498],[1035,491]],row[0])[0]
nose=spline([[43,1.24,410,412,414],[81,9,397,410,421],[133,21.5,377,401,425],[184,31,360,392,427],[213,35,350,386,426]])
def section(rows,x,s,a,bump=0):
 w,t,m,b=interp(rows,x);c=cos(a)
 return (x,s*(w+bump)*sin(a),m-c*((m-t if c>=0 else b-m)+bump))
for s in [-1,1]:
 for name,rows,m,a1,a2,uv in [('Radom',nose,radome,0,pi,None),('Ana gövde',fuse,L if s<0 else R,0,pi*.65,prof),('Alt gövde',fuse,belly,pi*.65,pi,under)]:
  if name=='Alt gövde':
   rows=[r for r in rows if r[0]<=720 or r[0]>=806]
   # The section ahead of 806 stays inside the intake. Drop its internal
   # overlap after the join, and match the 48 segments of the lip there.
  grid(name,m,len(rows)-1,48,lambda u,v:section(rows,rows[round(u*(len(rows)-1))][0],s,lerp(a1,a2,v)),uv,s<0)
 for x in [213,218,284,377,469,557,632,687,761,828,917,1010,1087,1161,1220,1297,1359,1409]:
  curve('Gövde birleşimi',line,[section(fuse,x,s,t*pi/80,.055) for t in range(81)],.149 if x!=213 else .24)
 for a in [.72,1.12,1.52,2.27,2.7]:
  curve('Boyuna ek',line,[section(fuse,r[0],s,a,.04) for r in fuse],.079,1)
 for a in [.44,1.22,1.92,2.66]:
  curve('Yıldırım şeridi',alloy,[section(nose,r[0],s,a,.14) for r in nose[8:]],.266)
 for x in [242,268]:
  rod(alloy,(x,33*s,376),(x-8,s*46,373),2,1.7)
 rod(radome,(268,s*41,373),(235,s*41,373),4,.68,28,'Hücum açısı probu')
 for x,z in [(318,366),(783,337),(865,343),(995,343),(1082,322),(1194,321),(1288,361),(1380,346)]:
  t=math.acos(max(-1,min(1,(interp(fuse,x)[2]-z)/(interp(fuse,x)[2]-interp(fuse,x)[1]))))
  for a,r,m in [(0,1.5,rim),(.024,1.18,groove)]:
   curve('Servis kapağı',m,[section(fuse,x+9*r*cos(T*j/40),s,t+sin(T*j/40)*.113*r,.14+a) for j in range(40)],.118,1,True)
turn('Pitot tüpü',inox,(0,0,414),(47,0,412),[(0,.35),(.28,.63),(.31,.84),(.76,1.02),(1,1.93)],24,True)
# D-shaped intake with rolled lip and curved internal channel
stations=spline([[457,58,422,433,479],[466,62,420,434,483],[501,65,420,435,488],[555,66,412,434,494],[669,69,403,432,502],[797,73,392,422,503],[907,79,374,409,497],[1007,77,366,401,491],[1138,66,373,406,469]])
def mouth(x,s,t,inset=0):
 a=t*pi;w,top1,m,b=interp(stations,x);c=cos(a)
 return (x+max(0,1-(x-457)/80)*9*max(0,-c),s*(w-inset)*sin(a),m-((m-top1-inset)*c**.57 if c>0 else (b-m-inset)*c))
for s in [-1,1]:
 def inlet(x,v):
  if x<=678:return mouth(x,s,v)
  t=min(1,(x-678)/128)
  return mix(mouth(x,s,v),section(fuse,x,s,pi*(.65+.35*v)),t*t*(3-2*t))
 # Shared rows for both sides. Preserve original side-wall UVs forward
 # of the underbody island. The final ring is identical to the fuselage.
 grid('Hava alığı',duct,32,48,lambda u,v:inlet(457+103*u,v),lambda x,y,z:((x-450)/700,.5-y/166),s<0)
 grid('Yıldız ve alık birleşimi',belly,64,48,lambda u,v:inlet(560+246*u,v),under,s<0)
 for n1,m,r1,r2,d1,d2 in [('Dudak',lac,0,2,0,-1),('Kenar',alloy,2,4,-1,0),('Kanal',dark,4,8,0,32),('Kompresör yolu',black,8,14,32,185)]:
  def tube(u,v):
   x,y,z=mouth(457,s,v,lerp(r1,r2,u))
   # Lift the lower internal ramp over the nose-gear bay.
   x+=lerp(d1,d2,u)
   return (x,y,z-max(0,z-431)*min(1,max(0,(x-492)/56))*.93)
  grid(n1,m,6,36,tube,reverse=s>0)
 for x in [484,531,613,712,782]:
  curve('Alık ek yeri',line,[inlet(x,j/48) for j in range(43 if x==613 else 49)],.143)
ell(black,(642,0,422),(11,52,16))
rod(inox,(483,0,427),(477,0,472),1.2,1.4,12,'Ayırıcı')
ell(lac,(515,0,418),(74,57,4))
# Blended leading edge extensions and aft flanks
roots=spline([[286,36,41,388,1.4],[325,38,51,387,3.7],[397,40,64,385,7.5],[508,40,73,381,14],[598,39,85,378,22],[662,40,102,374,30],[736,41,132,372,38],[800,42,151,370,42],[898,44,155,369,43],[1007,45,144,369,41],[1071,46,121.5,370,39],[1142,46,119,370,38],[1172,46,117,370,33],[1280,45,116,370,31],[1355,51,113,370,23],[1398,59,113,370,17.4]],5)
def fillet(x,s,t,k):
 start,end,z,h=interp(roots,x)
 y=lerp(start,end,t)
 old=z+k*(h*(1-t)**1.65+min(9,h*.5)*max(0,sin(pi*t))**.42)
 # Tangent-matched fairing on the shoulder. At its inboard station it
 # uses the same surface and calibrated photo coordinates as the fuselage.
 def ease(d):
  d=min(1,max(0,d))
  return d*d*(3-2*d)
 fade=ease((x-535)/205)*ease((1432-x)/103)
 if k==-1 and fade>0:
  w,zt,m,base=interp(fuse,x)
  a=.438*w
  y=lerp(y,lerp(a,end,t),fade)
  height=m-zt
  d=math.sqrt(1-(a/w)**2)
  zz=m-height*d
  tangent=height*a/(w*w*d)*(end-a)
  edge=z
  zz=zz+(edge-zz)*ease(t)+tangent*t*(1-t)**2-.105*(end-a)*(1-t)*t*t
  old=lerp(old,zz,fade)
 return x,s*y,old
for s in [-1,1]:
 for k in [-1,1]:
  def shoulderuv(x,y,z):
   return prof(x,y,z)
  grid('Kanat kökü',L if s<0 else R,len(roots)-1,48,lambda a,b:fillet(roots[round(a*(len(roots)-1))][0],s,b,k),shoulderuv,s*k>0)
  for x in [365,426,533,624,721,777,887,931,1040,1178,1305,1383]:
   curve('Kaplama eki',line,[fillet(x,s,j/34,k) for j in range(35)],.139)
  for t in [.34,.74]:
   curve('Kaplama eki',line,[fillet(r[0],s,t,k) for r in roots[18:]],.12)
 # Ventral fins
 def vf(a,b):return (1081+43*b+a*(157-29*b),s*(82+b*26),436+b*(88-a*19))
 def ventUV(x,y,z):
  b=(abs(y)-82)/26
  a=(x-1081-43*b)/(157-29*b)
  return (.08+a)/1.16,1-((0 if s<0 else 1)+(b+.08)/1.16)/3
 grid('Alt stabilize',blade,14,10,vf,ventUV,s>0).modifiers.new('Sac','SOLIDIFY').thickness=.017
 ell(lac,(650,75*s,364),(34,9,8))
 ell(ruby if s<0 else green,(647,82*s,363),(12,2.7,3.41))

collection('02   Kanat ve kontrol yüzeyleri')
# Each articulated assembly has one physical pivot, shared by its skins,
# edges, static discharge wicks and fittings. Plate axes use z down.
from contextlib import contextmanager
hinges={}
@contextmanager
def hinge(name,pt,ax,desc):
 global rig
 old=rig
 d=Vector((ax[0],ax[1],-ax[2])).normalized()
 ob=bpy.data.objects.new(name,None);C.objects.link(ob)
 ob.empty_display_type='ARROWS';ob.empty_display_size=.145
 ob.location=vec(pt);ob.rotation_mode='AXIS_ANGLE';ob.rotation_axis_angle=(0,*d)
 ob['control']=name;ob['axis']=[d.x,d.z,-d.y];ob['description']=desc
 hinges[name]=ob;rig=ob
 yield
 rig=old
def label(s):return 'L' if s<0 else 'R'
def wing(y):return (766+.739*(y-144),1147,370+.005*y,25-.053*(y-123))
def stabilizer(y):return (1236+.874*(y-90),1511-max(0,y-283)*.42,377+.121*(y-96),17-.034*(y-90))
def air(f,s,k,y,u):
 a,b,z,h=f(y);u=min(1,max(0,u))
 th=5*h*(.2969*sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)
 return lerp(a,b,u),s*y,z+k*(th+.27*u)
def wuv(x,y,z):return ((x-700)/460,(abs(y)-90)/430)
def suv(x,y,z):return ((x-1220)/310,(abs(y)-84)/234)
def leading(y):return wing(y)[0]+84-.147*(y-160)
def trailing(y):return 1071+.15*(y-123)
def wfront(y):return wing(y)[0]
def wback(y):return wing(y)[1]
def frac(y,x):
 a,b,_,_=wing(y);return (x-a)/(b-a)
def atwing(s,y,x,k):return air(wing,s,k,y,frac(y,x))
def segment(n,s,y0,y1,x0,x1,cols=18,rows=14,edges=(False,False,False,False)):
 # Rectangular in parametric coordinates, with chordwise cosine spacing.
 def point(u,v,k):
  y=lerp(y0,y1,v)
  return atwing(s,y,lerp(x0(y),x1(y),.5-.5*cos(pi*u)),k)
 for k in [-1,1]:
  m=top if k<0 else (botR if s>0 else bot)
  grid(n,m,cols,rows,lambda a,b:point(a,b,k),wuv,s*k>0)
  for y in [162,236,307,389,460,495]:
   if y0<y<y1:
    curve('Nervür',line,[point(j/cols,(y-y0)/(y1-y0),k) for j in range(cols+1)],.135,1)
  for a in ([.30,.81] if n=='Ana kanat' else [.82] if n=='Flaperon' else []):
   curve('Boyuna panel',line,[point(a,j/rows,k) for j in range(rows+1)],.124,1)
  if n=='Ana kanat':
   for yc in [193,270,337,423,474]:
    if y0+11<yc<y1-11:
     def cover(phi):return point(.56+.035*cos(phi),(yc+9*sin(phi)-y0)/(y1-y0),k)
     curve('Bakım paneli',line,[cover(T*j/38) for j in range(38)],.16,1,True)
     for j in range(6):
      x,yy,z=cover(T*j/6)
      rod(groove,(x,yy,z),(x,yy,z+k*.205),.32,N=7,n='Gömme başlı vida')
 for e,closed in enumerate(edges):
  if closed:
   grid('Kanat kesit kapağı',dark,rows if e<2 else cols,1,
    lambda t,u:point(e,t,2*u-1) if e<2 else point(t,e-2,2*u-1),reverse=(s>0)==(e in [1,2]))
def bearing(y,s,fn,radius):
 # Interleaving hinge knuckles follow the swept hinge line.
 def axis_at(g):return (fn(g),s*g,wing(g)[2])
 rod(dark,axis_at(y-4.6),axis_at(y+4.6),radius,N=14,n='Menteşe yatağı')
 for off in [-4.2,1.8]:
  rod(alloy,axis_at(y+off),axis_at(y+off+2.4),radius*1.04,N=14,n='Menteşe burcu')
 rod(groove,axis_at(y-5.3),axis_at(y+5.3),radius*.61,N=12,n='Mil')
for s in (-1,1):
 side=label(s)
 # A trapezoidal fixed outer panel separates the flaperon from the rail.
 segment('Kanat iç kökü',s,99,122.6,wfront,wback,62,6,(0,1,1,1))
 segment('Kanat dibi',s,122.6,155.6,wfront,lambda y:trailing(y)-.58,57,8,(0,1,1,1))
 segment('Ana kanat',s,155.6,395.5,lambda y:leading(y)+.58,lambda y:trailing(y)-.58,36,28,(1,1,0,1))
 segment('Ana kanat',s,395.5,500,lambda y:leading(y)+.58,wback,34,18,(1,1,1,1))
 segment('Ray bağlantısı',s,500,506,wfront,wback,46,2,(0,1,1,1))
 for fn,limit,pitch in [(leading,499,39),(trailing,394,32)]:
  for k in [-1,1]:
   curve('Elastik fitil',rim,[atwing(s,y,fn(y)+(.58 if fn==leading else -.58),k) for y in range(156 if fn==leading else 123,limit+1,2)],.31)
  for y in range(165 if fn==leading else 132,limit-5,pitch):
   bearing(y,s,fn,1.54 if fn==leading else 1.26)
 with hinge('LEF_'+side,(leading(156),156*s,wing(156)[2]),(.592*s,1,.005*s),'Hücum kenarı flabı'):
  segment('Hücum kenarı flabı',s,156.2,499.4,wfront,lambda y:leading(y)-.58,21,44,(0,1,1,1))
  for y in (186,258,330,402,474):
   x,yy,z=atwing(s,y,leading(y)-6,1)
   ell(dark,(x-2,yy,z-.32),(6.7,1.94,1.8),'Tahrik kapağı')
 with hinge('FLAP_'+side,(trailing(123),s*123,wing(123)[2]),(.150*s,1,.005*s),'Flaperon'):
  segment('Flaperon',s,123.2,394.85,lambda y:trailing(y)+.58,wback,21,32,(1,1,1,1))
  for y in [145,254,361]:
   x,yy,z=atwing(s,y,trailing(y)+4,1)
   ell(dark,(x+5,yy,z-.5),(9.6,2.35,2.38),'Flaperon tahrik kaportası')
 for y in [415,437,462]:
  rod(dark,(1146,s*y,wing(y)[2]),(1165,s*y,wing(y)[2]),.46,.21,8,'Statik deşarj fitili')
 # All-moving tailplanes. A real spindle joins each root to the aft fuselage.
 rod(dark,(1346,77*s,379),(1346,123*s,379),6.25,N=22,n='Stabilatör mili')
 rod(groove,(1346,113*s,379),(1346,120*s,379),7.6,N=24,n='Döner yatak')
 with hinge('STAB_'+side,(1346,s*117,379),(0,1,0),'Tam hareketli yatay kuyruk'):
  for k in [-1,1]:
   grid('Stabilatör',stabtop if k<0 else lac,62,35,lambda a,b:air(stabilizer,s,k,lerp(116,306,b),.5-.5*cos(a*pi)),suv,s*k>0)
   for y in [120,185,232,286]:
    curve('Nervür',line,[air(stabilizer,s,k,y,.5-.5*cos(pi*i/70)) for i in range(71)],.153,1)
   for u in [.12,.30,.85]:
    curve('Kiriş',line,[air(stabilizer,s,k,y,u) for y in range(116,307,5)],.132,1)
  for y in [116,306]:
   grid('Stabilatör uç kapama',dark,62,1,lambda t,k:air(stabilizer,s,2*k-1,y,.5-.5*cos(pi*t)),reverse=(s>0)==(y==116))
  grid('Stabilatör firar kenarı',dark,32,1,lambda t,k:air(stabilizer,s,2*k-1,116+190*t,1),reverse=s<0)
  for y in [142,183,227,269]:rod(rim,(1509,s*y,stabilizer(y)[2]),(1524,s*y,stabilizer(y)[2]),.47,.24,n='Statik deşarj fitili')

 # LAU rail
 y=510*s
 turn('Uç ray gövdesi',lac,(879,y,372),(1178,y,372),[(0,.46),(.013,5.3),(.045,8.2),(.115,9),(.71,9),(.91,7.8),(.98,6),(1,3.46)],32,True)
 pad(dark,(1038,y,378),(250,16,6),1.72)
 for i in [-1,1]:pad(groove,(1033,y+6*i,381),(213,2,2),.4)
 for x in [935,1080,1131]:
  rod(line,(x-1,y,372),(x+1,y,372),9.22,9.22,28)
 for z1 in [-1,1]:
  plate('Ray paleti',lac,[(1090,y,372),(1116,y,372+18*z1),(1145,y,372+18*z1),(1142,y,372)],(0,s*2,0),.77)
 ell(inox,(1163,y,372),(11,6,5.7))
collection('03   Dikey kuyruk • 88-0021')
def fin(h,b,s):
 z=264-h*231;start=1194+248*h;end=1460+105*h
 return lerp(start,end,b),s*(.61+(14-10*h)*sin(pi*b)**.6*(1.42-b)),z
def rx(h):return 1369+148*h
def seam(h,offset=0):return (rx(h)+offset-1194-248*h)/(266-143*h)
def finPart(name,h1,h2,fn,gn,cols,rows):
 def sidepoint(h,b,s):return fin(h,lerp(fn(h),gn(h),b),s)
 for s,m in [(-1,finL),(1,finR)]:
  grid(name,m,rows,cols,lambda h,b:sidepoint(lerp(h1,h2,h),b,s),finuv,s<0)
  for h in [.11,.41,.61,.85,.929]:
   if h1<h<h2:
    curve('Dikey panel',dark,[sidepoint(h,i/cols,s) for i in range(cols+1)],.142)
 for h in [h1,h2]:
  grid('Dikey uç plakası',dark,cols,1,lambda b,v:sidepoint(h,b,2*v-1),reverse=h==h1)
 for b in [0,1]:
  grid('Dümen kesiti',dark,rows,1,lambda u,t:sidepoint(lerp(h1,h2,u),b,2*t-1),reverse=b==1)
 for b in [0,1]:
  curve('Kenar fitili',rim,[sidepoint(lerp(h1,h2,j/rows),b,0) for j in range(rows+1)],.636)
finPart('Dikey stabilize altı',0,.059,lambda h:0,lambda h:1,42,4)
finPart('Dikey stabilize',.059,.935,lambda h:0,lambda h:seam(h,-.56),32,56)
finPart('Dikey stabilize ucu',.935,1,lambda h:0,lambda h:1,32,6)
for h in [.091,.316,.542,.723,.879]:
 a,b=[(rx(t),0,264-231*t) for t in [h-.022,h+.022]]
 rod(alloy,a,b,1.24,N=15,n='Dümen mafsalı')
 rod(rim,mix(a,b,.28),mix(a,b,.72),1.59,N=15,n='Dümen burcu')
with hinge('RUDDER',(rx(.5),0,148.5),(148,0,-231),'Yön dümeni'):
 finPart('Yön dümeni',.063,.931,lambda h:seam(h,.56),lambda h:1,19,56)
 for z in [55,90,130]:
  x=1460+105*(264-z)/231
  rod(rim,(x-.3,0,z),(x+13,0,z),.51,.32,n='Statik deşarj fitili')
for s,m in [(-1,finL),(1,finR)]:
 pass
 fair=spline([[978,1,310,311,312],[1045,12,293,308,319],[1180,19,264,300,316],[1220,23,254,289,316],[1336,24,256,287,315],[1458,22,257,284,311],[1519,19,259,280,307],[1535,15,260,277,302]])
 grid('Paraşüt bölmesi',m,len(fair)-1,32,lambda u,v:section(fair,fair[round(u*(len(fair)-1))][0],s,pi*v),finuv,s<0)
 ell(lac,(1483,s*18,277),(46,8.6,8.3))
 turn('Kuyruk anteni',alloy,(1501,s*22,277),(1532,s*21,277),[(0,6.2),(.54,6.1),(.86,4.7),(1,2.1)],26,True)
 curve('Anten contası',rim,[(1501,s*(22+6.28*cos(a*T/36)),277+6.28*sin(a*T/36)) for a in range(36)],.44,2,True)
rod(lac,(1419,0,41),(1569,0,41),6.7,8.6,28)

ell(ruby,(1566,0,37),(4,3,3))
plate('UHF',alloy,[(1006,-1.6,310),(1035,-1.6,271),(1044,-1.6,271),(1035,-1.6,310)],(0,3.2,0),.65)
collection('04   Kanopi & ACES II')
glass=mat('Altın kaplamalı polikarbonat','826947',.56,.099,.6,.39)
can=spline([[295,1,330,331,332],[326,22,308,328,331],[379,35,279,321,331],[421,42,266,317,331],[463,45,262,314,327],[507,45,264,309,321],[538,43,268,305,319],[610,26,282,298,306],[650,1,290,291,292]])
for s in (-1,1):
 grid('Kanopi',glass,len(can)-1,38,lambda u,v:section(can,can[round(u*(len(can)-1))][0],s,pi*v*.512),reverse=s<0)
 for a,r,m in [(1.571,2.65,lac),(1.49,.67,alloy)]:
  curve('Kanopi fitili',m,[section(can,row[0],s,a) for row in can],r)
 for l,r,m in [(0,4.4,lac),(-5,.58,inox),(6,.7,alloy)]:
  curve('Kanopi kemeri',m,[section(can,530-28*sin(i*pi/100)+l,s,i*pi/200,.42) for i in range(101)],r)
 for x in [388,406,424]:
  ell(dark,(x,30*s,314),(5.81,3.1,1.8))
pad(rim,(496,0,302),(33,47,47),4.8,'ACES II')
pad(dark,(498,0,280),(28,33,17),3)
ell(dark,(381,0,315),(38,31,13))
visor=mat('Vizör','141c1f',.71,.085,.59)
ell(white,(448,0,289),(14,16,16),'HGU-55',40);ell(visor,(439,0,289),(10.2,15.5,9),'Vizör')
ell(dark,(432,0,299),(8,8,7))
ell(mat('Tulum','4e5044'),(458,0,317),(20,22.5,16))
for sign in [-1,1]:
 ell(rim,(449,sign*14,294),(7,3,9))
 curve('Omuz kemeri',alloy,[(475,sign*11,306),(461,sign*15,303),(449,sign*13,310),(443,sign*10,319)],2.23)
curve('Oksijen hortumu',dark,[(428,0,302),(426,0,307),(427,-6,311),(433,-11,320)],2.6)
plate('HUD reflektörü',mat('Optik','799c8d',.35,.1,.36,.56),[(392,-11,314),(384,-11,292),(384,11,292),(392,11,314)],(1,0,0),.26)

# Wheels • vented cast rims, rotor stack and pressure-grooved tyre sections
collection('05   İniş takımları')
brakes=mat('Fren diski','5d5953',.71,.48)
rubcore=mat('Lastik sırtı','101316',.017,.87)
def wheel(x,y,z,r,w,s,main):
 def at(t,h=0,a=0):return (x+h*r*cos(a),y+s*t*w,z+h*r*sin(a))
 def profile(n,m,v):return turn(n,m,at(0),at(1),[(a,r*b) for a,b in v],72)
 def disc(m,a,b,h,N=40):return rod(m,at(a),at(b),h*r,N=N,n='Göbek')
 sec=[(-.79,.585),(-.91,.628),(-.99,.728),(-1,.8),(-.964,.86),(-.84,.93),(-.67,.968),(-.49,.991)]
 sec+=[(-.38,.997),(-.36,.968),(-.295,.967),(-.274,.996),(-.03,1),(-.02,.967)]
 sec=sec+[(-a,b) for a,b in sec[::-1]]+[sec[0]]
 profile('30×11.5 lastik' if main else 'Burun lastiği',rub,sec)
 for d in [-1,1]:
  for h in [.647,.687,.852]:
   profile('Yanak katmanı',rubcore,[(d*(.94 if h<.675 else .965),h-.009),(d*(.98 if h<.675 else 1.005),h),(d*.96,h+.008)])
 disc(dark,-.8,.735,.592)
 profile('Magnezyum jant',white,[(.45,.578),(.85,.581),(.897,.601),(.91,.627),(.862,.643),(.78,.619),(.72,.609),(.69,.579),(.68,.507),(.77,.425),(.822,.365),(.841,.196)])
 disc(white,.6,.826,.53)
 disc(alloy,.823,.88,.243)
 disc(dark,.875,.946,.199)
 disc(inox,.94,1.008,.117)
 disc(white,.996,1.032,.082)
 for j in range(18 if main else 12):
  a=T*j/(18 if main else 12)
  for h,sz,m1 in [(.46,.069,dark),(.31,.033,alloy)]:
   rod(m1,at(.819,h,a),at(.842,h,a),r*sz,N=12 if h>.4 else 6,n='Havalandırma')
   if h>.4:rod(rim,at(.843,h,a),at(.845,h,a),r*.054,N=12,n='Havalandırma içi')
  if j%2==0:rod(inox,at(.85,.21,a),at(.9,.21,a),r*.024,N=6,n='Bijon')
 if main:
  for i in range(5):disc(alloy if i%2==0 else brakes,-.87-i*.057,-.918-i*.057,.523-i*.018)
  for a in [.2,2.45,4.5]:
   c=at(-1.13,.38,a);pad(brakes,c,(13,6,9),1.62,'Kaliper')
def hose(pts,w=.84,m=rim):
 curve('Hidrolik boru',m,pts,w,2)
 for a,b in zip(pts[1:-1:2],pts[2::2]):rod(alloy,a,mix(a,b,.14),w*1.33,N=8)
def oleo(a,b,r):
 for m,s0,s1,t in [(white,0,.045,1.22),(white,.04,.46,1),(alloy,.46,.54,.92),(white,.54,.575,1.14),(rim,.57,.588,.921),(chrome,.588,.788,.753),(alloy,.788,.827,1.06),(white,.824,.97,1.01),(white,.949,1,1.17)]:
  rod(m,mix(a,b,s0),mix(a,b,s1),r*t,N=26,n='Oleo')
def joint(x,y,z,w,r):
 rod(white,(x,y-w,z),(x,y+w,z),r,N=20,n='Mafsallı yatak')
 rod(inox,(x,y-w-.65,z),(x,y+w+.65,z),r*.54,N=8,n='Perno')
for s in (-1,1):
 collection('05_WHEEL_'+label(s))
 wheel(957,132*s,543,35.35,13.7,s,True)
 collection('05_STRUT_'+label(s))
 rod(white,(957,s*101,543),(957,s*136,543),6.3,N=20,n='Aks')
 oleo((981,64*s,430),(957,111*s,543),7.35)
 joint(957,s*110,543,8,7.63)
 a,b,c=(847,s*35,457),(901,s*75,494),(952,s*105,540)
 for a0,b0,r in [(a,b,5.22),(b,c,4.41),((870,35*s,468),(957,104*s,529),3.5),((996,18*s,444),(951,101*s,530),4.2),((936,38*s,443),(901,74*s,495),3.55),((901,76*s,493),(960,s*97,508),3.1)]:
  rod(white,a0,b0,r,r*.91,12,'Katlama kolu')
  for t in [.08,.77]:rod(alloy,mix(a0,b0,t),mix(a0,b0,t+.055),r*1.09)
 joint(*b,7,6.1)
 for yy in [-4,4]:
  q=(939,s*(102+yy),515)
  rod(white,(969,s*(93+yy),491),q,2.21)
  rod(white,q,(959,s*(107+yy),534),2.22)
 joint(939,s*102,515,7,3.43)
 for dx in [0,3]:
  hose([(981+dx,73*s,458),(977+dx,83*s,478),(966+dx,87*s,482),(961+dx,92*s,497),(951+dx,98*s,505),(938+dx,105*s,509),(936+dx,108*s,519),(942+dx,112*s,531),(960+dx,113*s,535)],.88)
 for j in range(6):
  t=.16+j*.119;x,y,z=mix(a,b,t)
  rod(dark,(x,y+3*s,z),(x-1,y+5*s,z),1.43,N=12,n='Kilit')
 lamp=(957,95*s,473)
 rod(dark,lamp,(942,95*s,473),5,7.3,28,'İniş farı')
 ell(inox,(941,95*s,473),(2.82,6.83,6.83),'Mercek çerçevesi')
 ell(white,(939,95*s,473),(1.15,4.35,4.35),'Mercek')
 collection('05_DOOR_'+label(s))
 # main bay doors, stiffener, latching arms
 pts=[(769,24*s,488),(921,24*s,485),(923,39*s,526),(903,41*s,537),(798,41*s,536),(769,37*s,521)]
 plate('Ana kapak',lac,pts,(0,1.45*s,0),.56)
 pts2=[(x,y+1.49*s,z) for x,y,z in pts]
 plate('Kapak içi',white,pts2,(0,.36*s,0))
 for x in [791,830,889,914]:
  rod(white,(x,27*s,491),(x,43*s,528),1.31)
 rod(inox,(854,56*s,477),(819,38*s,518),1.46)
 for i in range(2):
  curve('Kapak kaburga',alloy,[(x,(30+i*9)*s,496+i*23) for x in [783,799,877,910]],.75)
collection('05_WHEEL_N')
wheel(545,0,554.6,23.64,8.34,1,False)
# Recessed alloy rim, annular dish, axle cap and lock bolts on the fork side.
turn('Burun jantı',white,(545,0,554.6),(545,-1,554.6),
 [(6.32,2.4),(7.86,4.8),(7.87,6.05),(7.08,7.1),(7.17,12.32),(8.13,13.31),(8.14,14.48),(7.64,14.88),(6.42,13.19)],64)
rod(alloy,(545,-6.5,554.6),(545,-8.13,554.6),5.63,N=28,n="Aks flanşı")
for i in range(12):
 a=i*T/12
 rod(alloy,(545+10*cos(a),-7.05,554.6+10*sin(a)),(545+10*cos(a),-7.51,554.6+10*sin(a)),1.84,1.56,16,'Jant havşa')
 rod(rim,(545+10*cos(a),-7.47,554.6+10*sin(a)),(545+10*cos(a),-7.62,554.6+10*sin(a)),1.37,N=16,n="Jant açıklığı")
 rod(inox,(545+6*cos(a),-7.32,554.6+6*sin(a)),(545+6*cos(a),-8.31,554.6+6*sin(a)),.56,N=6,n='Bijon')
collection('05_STRUT_N')
oleo((571,-12,460),(546,-12,553),5.2)
joint(546,-12,554,5.66,5.6)
rod(white,(546,-13,554),(546,2,554),4)
# Runtime drag link has a fixed airframe end. Only the clevis moves with the fork.
joint(559,-12,506,6.4,3.44)
joint(571,-12,460,8,6.15)
for z in (478,488,497,502):
 x=571-(z-460)*25/93
 rod(alloy,(x+.16,-12,z-.63),(x-.16,-12,z+.63),5.41,N=24,n="Kelepçe")
for y in (-16,-9):
 rod(inox,(545,y,547),(549,y,535),1.15,1.43,12,'Alt çatal')
hose([(560,-17,479),(558,-18,488),(556,-18,501),(553,-18,509),(555,-18,514),(562,-18,518),(567,-18,521),(574,-18,524)],.53)
for y in [-16,-9]:
 rod(white,(559,y,509),(577,y,524),1.74)
 rod(white,(577,y,524),(552,y,538),1.73)
joint(577,-12,524,6,3.61)
hose([(553,-18,491),(549,-18,505),(543,-17,517),(542,-16,529),(547,-16,538),(547,-16,553)],.65)
collection('05_DOOR_N')
# Door skin follows the sloped starboard intake lip. x=535..692, hinge line at y=22.
# Build the rounded corners and rolled return as continuous ruled surfaces.
def leaf(u,v,d=0):
 x=535+157*u+(1-u)*8*max(0,(v-.71)/.29)**2-u*12*max(0,(v-.62)/.38)**2
 z=488+(x-535)*10/157+45.4*v
 return (x,22+5.2*v+2.65*sin(pi*v)+d,z)
def skinUV(x,y,z):
 u=(x-535)/157;v=(z-488-u*10)/45.4
 return (.105+.765*u,1-(2.123+.737*v)/3)
grid('Dış yüzey',blade,12,24,lambda u,v:leaf(u,v,1.38),skinUV)
primer=mat('Kapak astarı','abb0ab',.25,.59)
grid('İç yüzey',primer,12,24,leaf,reverse=True)
for edge in [0,1]:
 grid('Kıvrım',white,24,2,lambda u,v:leaf(edge,u,1.38*v),reverse=not edge)
 grid('Kıvrım',white,20,2,lambda u,v:leaf(u,edge,1.38*v),reverse=bool(edge))
rimpath=[(.04,.15),(.072,.101),(.87,.101),(.93,.171),(.96,.30),(.96,.72),(.936,.838),(.89,.90),(.14,.90),(.07,.81),(.04,.71)]
def rib(path,r=.89,cyclic=False):
 pts=[]
 for a,b in zip(path,path[1:]+(path[:1] if cyclic else [])):
  for j in range(6):pts.append(leaf(*mix(a,b,j/6),-.48))
 if not cyclic:pts.append(leaf(*path[-1],-.48))
 curve('Pres omurga',white,pts,r,2,cyclic)
rib(rimpath,1.34,True)
rib([(.06,.32),(.22,.32),(.26,.36),(.74,.36),(.79,.43),(.85,.72),(.888,.76),(.94,.72)],1.12)
rib([(.1,.65),(.24,.65),(.31,.54),(.704,.54),(.751,.61),(.81,.864)],1.06)
for u in (.11,.45,.84):
 a=leaf(u-.043,0);b=leaf(u+.043,0)
 rod(alloy,a,b,1.91,N=18,n='Menteşe gövdesi')
 rod(inox,leaf(u-.059,0),leaf(u+.059,0),.84,N=14,n='Mil')
 for delta in (-.03,.03):
  rod(white,leaf(u+delta,0),leaf(u+delta,.22,-.32),1.48,.84,12,'Kulak')
for u in (.18,.39,.56,.74,.91):
 for v in (.105,.886):
  rod(alloy,leaf(u,v,-.52),leaf(u,v,-1.48),.61,N=8,n='Kapak perçini')
for u,v in [(.324,.774),(.897,.268)]:
 pt=leaf(u,v,-.64)
 pad(dark,pt,(5.2,1.14,3.25),.36,'Kilit yuvası')
 pad(alloy,(pt[0],pt[1]-.74,pt[2]),(3.5,.58,1),.21,'Kilit dili')

collection('06   F110 • değişken geometrili egzoz')
cer=mat('Isı kalkanı','62594d',.55,.62)
heat=mat('Isıl renk değişimi','554e4f',.88,.43)
nickel=mat('Nikel alaşım','817971',.86,.35)
ti=[mat('Titanyum '+str(i),c,.87,.27+.033*i) for i,c in enumerate(['8b857d','aaa297','958a7f','999593','897e77'])]
def circ(x,r,a):return (x,r*cos(a),382+r*sin(a))
def tube(n,m,steps):
 return turn(n,m,(0,0,382),(1,0,382),steps,112)
tube('Nozul flanşı',heat,[(1407,63.9),(1413,64.15),(1415,63.3),(1420,63.8),(1433,61.6),(1439,60.4),(1442,59)])
for i,(x,r,m) in enumerate([(1407,64.38,rim),(1415,64.4,alloy),(1428,63,nickel),(1432,62.4,rim),(1435,61.8,inox)]):
 tube('Sıkma bileziği',m,[(x-1,r-.9),(x-.34,r),(x+.87,r),(x+1.34,r-.88)])
# Inner flame holder, conical plug and radial vanes
rod(black,(1434,0,382),(1436,0,382),55,N=84,n='Alev tutucu')
tube('Türbin konisi',brakes,[(1435,13),(1439,10),(1442,6),(1444,.5)])
for radius in [14,24,34,44,49]:
 tube('Halka',heat,[(1436,radius-1.12),(1439,radius-.5),(1440,radius+.76),(1436,radius+1.28)])
for i in range(40):
 a=i*T/40
 rod(brakes,circ(1436,8,a),circ(1437,51,a+.064),.79,.9,7,'Alev tutucu kanat')
for i in range(20):
 a=i*T/20
 def vane(u,v,inside=False,j=0):
  theta=a+(v-.5)*(.301 if j==0 else .329)
  lip=1514-2.6*abs(2*v-1)**1.8
  x=lerp(1431 if not inside else 1437,lip-(1.1 if inside else 0),u)
  r=lerp(61.2,43.5,u)+1.41*sin(pi*u)
  if inside:r=lerp(51.8,40.6,u)+2*sin(pi*u)
  if j==0:r+=.53*sin(pi*v)**.39
  else:r-=1.7
  return circ(x,r,theta)
 grid('Dış yaprak %02d'%(i+1),ti[(7*i+2)%5],16,10,vane,reverse=True)
 grid('Ara conta',heat,10,8,lambda u,v:vane(u,v,False,1),reverse=True)
 grid('Seramik iç yüzey',cer,19,8,lambda u,v:vane(u,v,True))
 grid('Çıkış dudak',brakes,1,12,lambda u,v:mix(vane(1,v),vane(1,v,True),u),reverse=True)
 for b in [.045,.955]:
  curve('Kenar rayı',heat,[vane(j/20,b) for j in range(21)],.55)
  curve('İç perdeler',brakes,[vane(j/20,b,True) for j in range(21)],.67)
 for j in range(9):
  u=.11+j*.078
  curve('Soğutma yarığı',brakes,[vane(u,v/9,True) for v in range(1,9)],.42,1)
 curve('Pres kıvrımı',ti[i%5],[vane(j/18,.5) for j in range(3,16)],.235,1)
 for u,v in [(.11,.18),(.11,.82),(.76,.22),(.76,.78),(.94,.48)]:
  rod(heat,vane(u,v),Vector(vane(u,v))+Vector((.3,.42*cos(a),.42*sin(a))),.56,N=7,n='Perçin')
 for b in [-.10,.10]:
  rod(inox,circ(1426,63.2,a+b),circ(1426,64,a+b),.74,N=6,n='Somun')

# Aft beavertails: four independent outward opening split brake leaves.
collection('07   Hava frenleri')
cavity=mat('Fren iç astarı','65695f',.27,.68)
flange=mat('Fren takviyesi','818579',.4,.59)
for s in (-1,1):
 grid('Hava freni arka bölmesi',dark,40,1,lambda u,v:mix(fillet(1398,s,u,-1),fillet(1398,s,u,1),v),reverse=s>0)
 grid('Çatal iç duvar',dark,24,1,lambda u,v:mix(fillet(1331+67*u,s,0,-1),fillet(1331+67*u,s,0,1),v),reverse=s<0)
 for k in (-1,1):
  # Transition from the curved fuselage into the split hinge.
  def cap(u,v):
   x=1398+u*10
   st=fillet(1398,s,v,k)
   return x,s*lerp(abs(st[1]),lerp(66,112,v),u),lerp(st[2],370+k*(9.4-6*v**1.75),u)
  grid('Fren omzu',L if s<0 else R,5,32,cap,prof,reverse=s*k>0)
  for v in [0,1]:
   grid('Fren omuz çerçevesi',dark,6,1,lambda u,t:mix(cap(u,v),(*cap(u,v)[:2],370),t))
  grid('Fren duvarı',dark,22,1,lambda u,v:mix(cap(1,u),(*cap(1,u)[:2],370),v))
  zaxis=370+k*4.9
  rod(rim,(1408,s*66,zaxis),(1408,s*112,zaxis),2.96,N=20,n='Fren ana mili')
  for g in [69.8,87.5,107.8]:
   rod(groove,(1408,s*(g-3),zaxis),(1408,s*(g+3),zaxis),3.34,N=18,n='Dişli yatak')
  with hinge(('BRAKE_U_' if k<0 else 'BRAKE_D_')+label(s),(1408,s*89,zaxis),(0,1,0),'Üst hava freni' if k<0 else 'Alt hava freni'):
   def skin(u,v,inner=False):
    x=1409+u*(80-5.8*v-5.3*max(0,1-v*6)**2-4.8*max(0,6*v-5)**2)
    y=lerp(66+6.6*u,112-1.9*u-.65*u*u,v)
    thick=lerp(9.4-6*v**1.75,1.64,u)+.5*sin(pi*u)
    return x,s*y,370+k*(max(.68,thick-1.32) if inner else thick)
   grid('Fren dış kaplama',L if s<0 else R,26,22,lambda u,v:skin(u,v),prof,s*k>0)
   grid('Fren iç kaplama',cavity,26,22,lambda u,v:skin(u,v,True),reverse=s*k<0)
   for b in [0,1]:
    grid('Fren yan kapama',lac,26,1,lambda u,t:mix(skin(u,b),skin(u,b,True),t))
    grid('Fren ön ve arka kapama',dark,22,1,lambda v,t:mix(skin(b,v),skin(b,v,True),t))
   # Formed channel ribs and pierced bearing plates.
   def inside(u,v,d):
    x,y,z=skin(u,v,True);return x,y,z-k*d
   for r1 in [.06,.49,.94]:
    curve('Nervür içi',flange,[inside(.03+i*.083,r1,.06) for i in range(12)],.4)
    for i in range(6):
     u=.095+.145*i
     rod(inox,inside(u,r1,.55),inside(u,r1,.91),.42,N=7,n='Fren perçini')
   for u in [.064,.318,.562,.795,.935]:
    curve('Enine takviye',flange,[inside(u,.064+i*.087,.2) for i in range(11)],.39)
   for u in [.187,.427,.675]:
    for v in [.28,.71]:
     # Stamped reinforcement wells taper towards the outer edge.
     a=5.68-u*.91;b=4.3-u*.67
     def well(t,f,h):
      return inside(u+cos(t)*a*f/80,v+sin(t)*b*f/41,h)
     grid('Pres kıvrımı',flange,24,3,lambda t,r:well(T*t,1-.18*r,.08+.22*sin(pi*r)))
     grid('İç yuva',dark,24,2,lambda t,r:well(T*t,.82-.818*r,.062))
   for edge in [.058,.94]:
    curve('Kenetli sac kenarı',flange,[inside(.05+i*.044,edge,.21) for i in range(21)],.32)
   for v in [.25,.73]:
    rod(rim,inside(.045,v-.07,.8),inside(.045,v+.07,.8),1.35,N=16,n='Fren pimi')
    rod(inox,inside(.045,v-.08,.8),inside(.045,v+.08,.8),.78,N=12,n='Mil başlığı')
   for v in [.225,.753]:
    q=skin(.052,v,True)
    y=q[1]
    rod(alloy,(1408,y-3.8,zaxis),(1408,y+3.8,zaxis),3.23,N=18,n='Fren yatağı')
    rod(flange,(1408,y,zaxis),inside(.154,v,.04),2.65,1.73,N=12,n='Menteşe kolu')
   for edge in [.025,.97]:
    curve('Fren contası',line,[skin(i/25,edge) for i in range(26)],.215)
   curve('Fren arka fitil',line,[skin(.966,i/18) for i in range(19)],.17)
   for v in [.056,.942]:
    for i in range(7):
     u=.062+.14*i
     x,y,z=skin(u,v)
     rod(groove,(x,y,z),(x,y,z+.18*k),.39,N=7,n='Panel vidası')


# Brake parachute housing, rim and release attachment. The dorsal extension
# and the rear panel stay on the aircraft when the parachute is displayed.
collection('08   Fren paraşütü yuvası')
def endring(a,x,scale):
 return (x,scale*15.2*cos(T*a),281+scale*(21 if sin(T*a)<0 else 21.3)*sin(T*a))
for i,(x0,r0,x1,r1,m) in enumerate([(1534,1.01,1536,1,lac),(1536,1,1537,.921,rim),(1537,.921,1537.4,.89,dark),(1537.4,.89,1538,.71,lac),(1538,.71,1538.26,0,lac)]):
 grid('Arka kapak kenarı',m,64,2,lambda a,t:endring(a,lerp(x0,x1,t),lerp(r0,r1,t)),reverse=True)
for i in range(12):
 pt=endring(i/12,1537,.821)
 rod(groove,pt,(1537.8,*pt[1:]),.44,N=7,n='Gömme baş')
# Narrow dark slot below the main end cap, with a captive bridle eye.
ell(rim,(1538.24,0,297),(1.61,6.7,3.18),'Kilit yuvası')
for y in [-2.8,2.8]:
 rod(dark,(1537,y,296.8),(1541.6,y,296.8),1.29,N=14,n='Kilit çenesi')
rod(inox,(1541,-3.87,296.8),(1541,3.87,296.8),.82,N=16,n='Bağlama pimi')
# Pose study in Blender. Authored rotations are local to their hinge and
# do not influence the rest pose. The GLB exports each joint separately.
def pose_values(flap=0,lef=0,pitch=0,roll=0,yaw=0,brake=0):
 angles={'RUDDER':yaw}
 for name,sign in [('L',1),('R',-1)]:
  angles['STAB_'+name]=-pitch+sign*roll*.44
  angles['FLAP_'+name]=min(24,max(-21,flap+sign*roll))
  angles['LEF_'+name]=-lef
  angles['BRAKE_U_'+name]=-brake
  angles['BRAKE_D_'+name]=brake
 return angles
sc.render.fps=24;sc.frame_start=1;sc.frame_end=288
seq=[(1,pose_values()),(35,pose_values(20,17,10)),(62,pose_values(20,17,10,0,0,48)),
 (92,pose_values(20,17,10,0,0,48)),(126,pose_values()),(157,pose_values(0,3,0,18,19)),
 (181,pose_values()),(213,pose_values(0,3,0,-18,-19)),(245,pose_values(0,6,-14)),(273,pose_values()),(288,pose_values())]
for frame,vals in seq:
 for key,val in vals.items():
  ob=hinges[key];ob.rotation_axis_angle[0]=math.radians(val)
  ob.keyframe_insert(data_path='rotation_axis_angle',index=0,frame=frame,group='Kumanda yüzeyleri')
for n,t in [('Nötr',1),('İniş konumu',35),('Hava freni',62),('Sağ yatış',157),('Sol yatış',213),('Yatay kuyruk',245)]:
 sc.timeline_markers.new(n,frame=t)
sc.frame_set(int(os.getenv('POSE','1')))
bpy.context.view_layer.update()


# A separately rigged ribbon parachute scaled from a side photograph
# of 91-0011. In the inspection scene P plays or resets the deployment.
collection('09   Fren paraşütü • şerit kubbe')
fabric=mat('Paraşüt kumaşı','939794',.01,.84,0,png='parasut')
rope=mat('Askı ipi','dad5c8',.035,.69)
strap=mat('Taşıyıcı kolon','ada99c',.055,.63)
webbing=mat('Örgü dikiş','4f4d49',.03,.75)
p0=(1541,0,296.8);p1=(2220,0,307.7)
ch=bpy.data.objects.new('DRAG_CHUTE',None);C.objects.link(ch);ch.location=vec(p0)
ch['description']='Fren paraşütü · temsili açılma'
ch.empty_display_type='CIRCLE';ch.empty_display_size=.05
rig=ch
for k in [-1,1]:
 curve('Çift bağlantı kolonu',strap,[(lerp(p0[0],p1[0],u/64),k*(.58+.55*cos(u*.79)),lerp(p0[2],p1[2],u/64)+1.65*sin(pi*u/64)+k*.58*sin(.79*u)) for u in range(65)],1.086,2)
rod(dark,(2211,0,307.4),(2226,0,307.8),2.04,3.1,N=20,n='Kolon bağlantısı')
for i in range(5):
 x=2213+2.3*i
 rod(rope,(x,0,307.64),(x+1.35,0,307.66),2.36+.20*i,N=16,n='Sargı')
# Stations along the vented canopy. The photo supplies every textile band.
steps=[[0,183],[42,211],[96,228],[154,235],[206,231],[252,212],[291,178],[320,132],[337,82],[343,33]]
count=32
def silk(t,j):
 i=min(8,int(t));v=t-i
 x,r=mix(steps[i],steps[i+1],v)
 a=T*j/count
 swell=sin(pi*(j%1))**.84
 # Inflated gores bulge along the local outward normal.
 dx,dr=[b-a for a,b in zip(steps[i],steps[i+1])]
 length=math.hypot(dx,dr)
 bulge=(7.4*swell+1.47*sin(pi*v))*min(r/150,1)
 x+=-dr/length*bulge
 r+=dx/length*bulge
 r*=1+.005*sin(a*7)+.004*sin(a*5+t*.2)
 return (2731+x,r*cos(a),310+r*sin(a))
for i in range(9):
 points=[];faces=[];texcoords=[]
 nu=5;nv=5
 for j in range(count):
  for a in range(nu+1):
   for b in range(nv+1):
    u,v=a/nu,b/nv;n=len(points)
    points.append(silk(i+.093+u*.813,j+v))
    texcoords.append((.11+.79*u,1-(i+.16+.68*v)/len(steps[:-1])))
    if a<nu and b<nv:faces.append((n,n+1,n+nv+2,n+nv+1))
 ob=obj('Havalandırmalı kumaş şeridi %d'%(i+1),points,faces,fabric)
 layer=ob.data.uv_layers.new(name='Kumaş foto UV')
 layer.data.foreach_set('uv',[q for loop in ob.data.loops for q in texcoords[loop.vertex_index]])
 for t in [.093,.906]:
  curve('Çevresel bant',webbing,[silk(i+t,j/5) for j in range(5*count)],.57,1,True)
for j in range(count):
 a=T*j/count
 p=silk(.1,j)
 curve('Askı ipi',rope,[mix(p1,p,i/4) for i in range(5)],.526,1)
 curve('Taşıyıcı dikiş',strap,[silk(i/8,j) for i in range(73)],.654,1)
 curve('Kenar bağlantısı',rope,[silk(i/8,j+.5) for i in range(73)],.28,0)
 if j%2==0:curve('Tepe bağı',strap,[silk(9,j),(3083,0,310)],.42,1)
ell(rope,(3087,0,310),(9,7.4,7.4),'Tepe düğümü')
rig=None
for tick,x,r in [(1,.0001,.0001),(65,.0001,.0001),(74,.69,.038),(80,1.024,.18),(90,.996,1.034),(97,1,1),(109,1,1),(118,.8,.13),(125,.0001,.0001),(288,.0001,.0001)]:
 ch.scale=(x,r,r);ch.keyframe_insert('scale',frame=tick,group='Fren paraşütü')
sc.timeline_markers.new('Paraşüt açılışı',frame=65)
sc.timeline_markers.new('Kubbe dolu',frame=97)
sc.frame_set(int(os.getenv('POSE','1')))
bpy.context.view_layer.update()
