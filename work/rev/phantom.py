"""Blender 4.3. Build the original arcade mesh in X aft, Z up coordinates."""
import bpy as b, math as m, numpy as np
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
root=Path(__file__).resolve().parents[2]
b.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,metal=.25,rough=.38):
 a=b.data.materials.new(n);a.use_nodes=True
 bs=a.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 a.use_backface_culling=False
 return a
black=mat('Antrasit',(.012,.018,.027));ink=mat('Carbon',(.003,.004,.006),0,.7);red=mat('Al',(.55,.007,.016))
white=mat('Ay',(.84,.86,.84));steel=mat('Titanium',(.24,.26,.28),.82);rim=mat('Rim',(.48,.49,.49),.7);glass=mat('Tint',(.112,.185,.217),.32,.105);gold=mat('Amber',(.95,.45,.045))
# Project the national colours across the curved spine and both wings.
w,h=2048,1280
x,y=np.meshgrid(np.linspace(-10,10,w,dtype='f'),np.linspace(-6.25,6.25,h,dtype='f'))
r=np.hypot(x-3,y);t=np.arctan2(y,x-3)
flag=(x> -4.55+np.clip(abs(y)-1,0,6)*.84)&(x<5.2)&(abs(y)<3.58+.21*np.sin(5*x)+.1*np.sin(17*x)+.29*np.sin(2*x))
moon=(np.hypot(x+.65,y)<2.77)&(np.hypot(x-.09,y)>2.22)
star=r<.406/np.cos((t+pi/5)%(2*pi/5)-pi/5+np.sign((t+pi/5)%(2*pi/5)-pi/5)*pi/5)
pixels=np.ones((h,w,4),np.float32)
pixels[:,:,:3]=[.102,.132,.165];pixels[flag,:3]=[.795,.046,.114];pixels[moon|star,:3]=[.966,.969,.967]
for center in [-5.11,5.11]:
 dist=np.hypot(x-2.81,y-center)
 pixels[dist<.162,:3]=[.9,.06,.07];pixels[dist<.121,:3]=[1,1,1];pixels[dist<.071,:3]=[.9,.06,.07]
grain=np.random.default_rng(4).normal(1,.006,(h,w)).astype('f')
# Panel seams follow the planform rather than a square grid.
span=np.abs(y)
for seam,region in [(x+7.54,span<.62),(x+4.58,span<.85),(x-3.89,span<1.69),(x-1.11*span+3.89,(span>1.6)&(span<5.62)),(x-2.39-.19*span,span>1.65),(span-3.86,x>-.28),(span-2.67,x>-.71),(span-.48,(x>-.94)&(x<4.3))]:
 grain[region&(np.abs(seam)<.011)]*=.63
 grain[region&(np.abs(seam-.017)<.006)]*=1.13
 grain[region&(np.abs(seam+.037)<.008)&((span+x)%.092<.016)]*=.62
pixels[:,:,:3]*=grain[:,:,None]
im=b.data.images.new('1974-2024',width=w,height=h,alpha=False);im.pixels.foreach_set(pixels.ravel());im.pack()
skin=mat('Bayrak',(.5,.5,.5),.23,.415);nodes=skin.node_tree.nodes;tex=nodes.new('ShaderNodeTexImage');tex.image=im;skin.node_tree.links.new(tex.outputs[0],nodes['Principled BSDF'].inputs[0])
parts={}
def mesh(n,v,f,a,smooth=False):
 me=b.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
 ob=b.data.objects.new(n,me);b.context.collection.objects.link(ob);me.materials.append(a)
 if a==skin:
  uv=me.uv_layers.new()
  for l in me.loops:
   p=me.vertices[l.vertex_index].co;uv.data[l.index].uv=(.5+p.x/20,.5+p.y/12.5)
 for p in me.polygons:p.use_smooth=smooth and len(p.vertices)==4
 parts.setdefault(n,[]).append(ob)
 return ob
def tube(n,a,p,q,r,R=None,k=12):
 d=(Vector(q)-Vector(p)).normalized();u=d.orthogonal().normalized();v=d.cross(u)
 vs=[Vector(c)+rad*(cos(i*2*pi/k)*u+sin(i*2*pi/k)*v) for c,rad in [(p,r),(q,r if R==None else R)] for i in range(k)]
 mesh(n,vs,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[list(reversed(range(k))),list(range(k,k*2))],a,True)
def loft(n,a,rows,offset=0,s=1,k=48):
 # Shape-preserving cubic interpolant for curvature-continuous highlights.
 if len(rows)>2:
  data=np.array(rows,float);dx=np.diff(data[:,0])
  slopes=np.diff(data,axis=0)/dx[:,None];d=np.zeros_like(data)
  d[0]=slopes[0];d[-1]=slopes[-1]
  for i,(prev,c) in enumerate(zip(slopes,slopes[1:]),1):
   d[i]=np.divide(2*prev*c,prev+c,out=np.zeros_like(prev),where=prev*c>0)
  rows=[]
  for i,t in enumerate(dx):
   for u in np.arange(5)/5:
    rows.append(data[i]*(1-3*u*u+2*u**3)+data[i+1]*(3*u*u-2*u**3)+t*u*(1-u)*((1-u)*d[i]-u*d[i+1]))
  rows.append(data[-1])
 v=[]
 for x,z,w,h in rows:
  for i in range(k):
   def bend(a):return m.copysign(abs(a)**s,a)
   t=2*pi*i/k;v.append((x,offset+w*bend(cos(t)),z+h*bend(sin(t))))
 j=len(v)-k
 mesh(n,v,[(l+i,l+(i+1)%k,l+(i+1)%k+k,l+i+k) for l in range(0,j,k) for i in range(k)]+[list(reversed(range(k))),list(range(j,j+k))],a,True)
def plate(n,a,v,d):
 k=len(v);mesh(n,v+[Vector(p)+Vector(d) for p in v],[list(range(k)),list(reversed(range(k,k*2)))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)],a)
# Anniversary artwork is static vector geometry. Both outward faces have
# independent coordinates, so text remains readable from either side.
font=b.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf')
def lettering(text,p,width,height,material,side,slant=.16,angle=0):
 b.ops.object.text_add(location=p,rotation=(pi/2,0,pi if side==1 else 0))
 o=b.context.object;d=o.data;d.font=font;d.body=text;d.align_x='CENTER';d.align_y='CENTER';d.shear=slant;d.resolution_u=5
 d.materials.append(material);b.ops.object.convert(target='MESH')
 o=b.context.object;pts=o.data.vertices
 xmin,xmax=min(v.co.x for v in pts),max(v.co.x for v in pts)
 ymin,ymax=min(v.co.y for v in pts),max(v.co.y for v in pts)
 for v in pts:
  u=width*((v.co.x-xmin)/(xmax-xmin)-.5);z=height*((v.co.y-ymin)/(ymax-ymin)-.5)
  v.co=(u*cos(angle)-z*sin(angle),u*sin(angle)+z*cos(angle),0)
 parts.setdefault('Body',[]).append(o)
slate=mat('Duman',(.137,.177,.22),.06,.58)
silver=mat('Gri',(.426,.48,.546),.09,.55)
blue=mat('Mavi',(.046,.237,.52),.02,.46)
navy=mat('Lacivert',(.012,.032,.084),.1,.48)
scarlet=mat('Kırmızı',(.73,.014,.017),.02,.43)
fin=mat('Kuyruk',(.027,.035,.049),.17,.47)
def finArt(k):
 # Local paint positions in the fin plane. Offset successive paint layers
 # enough to avoid depth fighting on mobile devices.
 def loc(u,v,l=1):
  return (8.54-(u-42 if k==1 else 428-u)*.01135,k*(.09+.0019*l),2.81+((199 if k==1 else 197)-v)*.013)
 def paint(a,l,*coords):
  points=[loc(u,v,l) for u,v in zip(coords[::2],coords[1::2])]
  ob=mesh(B,points,[list(range(len(points)))],a)
  if ob.data.polygons[0].normal.y*k<0:ob.data.flip_normals()
 def oval(a,l,x,z,w,h):
  paint(a,l,*[v for i in range(32) for v in (x+w*cos(i*pi/16),z+h*sin(i*pi/16))])
 def word(text,x,z,w,h,a,sl=.14):
  lettering(text,loc(x,z,10),w*.01135,h*.013,a,k,sl)
 if k==1:
  # Monochrome portrait, framed by the leading edge and rudder.
  paint(slate,1,110,135,146,149,176,146,152,140,142,123,163,114,183,117,197,128,213,148,230,146,224,118,198,107,150,102,139,96,160,94,179,97,197,87,216,84,243,95,269,107,306,119,327,136,343,127,360,136,369,153,363,192,357,198,146,199,125,179)
  paint(silver,2,112,137,134,150,155,151,181,146,196,139,186,137,203,135,212,144,195,172,186,196,151,198,126,177)
  paint(silver,2,256,194,254,169,269,148,300,149,321,134,328,143,337,141,346,154,332,178,345,194,316,197)
  paint(silver,2,176,103,195,92,214,88,226,92,245,95,258,105,280,110,263,116,253,115,244,127,237,113,235,119,206,108,194,110)
  paint(black,3,138,114,158,108,177,106,183,111,203,113,222,128,224,160,211,137,201,129,183,124,157,120)
  paint(black,3,251,128,274,113,291,114,306,120,324,125,307,130,281,125,258,137,251,145)
  for x in (166,298):
   paint(black,4,x-24,126,x-13,119,x+13,118,x+23,128,x+7,139,x-10,137)
   paint(silver,5,x-18,128,x-9,123,x+7,122,x+18,129,x+2,134,x-12,132)
   oval(blue,6,x,127,9.3,7.5);oval(ink,7,x,125,5.3,5.7);oval(white,8,x+4,124,1.5,1.4)
   paint(black,9,x-20,126,x-7,119,x+14,119,x+20,128,x+8,123,x-6,123)
   paint(fin,6,x-18,140,x+1,142,x+20,136,x+7,143,x-6,144)
  paint(fin,4,227,127,234,147,226,171,225,196,199,197,210,175)
  paint(silver,3,353,142,361,136,364,152,356,159,350,187,341,190)
  for u,v in [(124,51),(141,55),(163,60),(181,69),(187,87),(155,96)]:
   paint(slate,3,u-7,v+1,u-2,v-4,u+8,v,u+4,v+2,u+9,v+6,u+1,v+4)
  word('İSTİKBAL GÖKLERDEDİR',256,178,172,21,scarlet)
 else:
  # Panther graphic and offset anniversary logotype.
  paint(slate,1,425,43,391,43,350,53,331,67,317,87,310,113,312,133,324,153,335,162,344,160,338,180,341,206,365,207,388,198,424,200,426,170,412,189,373,190,355,179,357,136,327,124,323,105,337,77,367,60)
  paint(navy,2,330,123,351,130,392,128,411,137,415,162,395,193,361,195,350,180,353,147,331,139)
  paint(ink,3,329,130,366,134,398,130,407,148,394,178,382,194,357,182,350,152)
  paint(scarlet,4,358,175,358,160,365,155,372,164,381,155,391,158,387,178,373,185,363,183)
  for x,y in [(337,86),(390,88)]:
   paint(slate,4,x-19,y,x-8,y-9,x+6,y-11,x+19,y-6,x+9,y-6,x+1,y-4)
   paint(blue,5,x-12,y,x+10,y-5,x+15,y,x+4,y+6,x-5,y+5)
   oval(ink,6,x,y-2,4,5)
  for u,v in [(326,134),(361,135),(351,187),(381,193)]:
   f=1 if v<160 else -1
   paint(white,6,u,v,u+11,v-f,u+10,v+19*f,u+4,v+11*f)
  paint(silver,5,321,112,339,107,354,115,371,110,356,119,351,130,330,124)
  for j in range(3):
   for u,h in [(322,-1),(376,1)]:
    v=101+9*j;paint(silver,6,u,v,u+h*46,v+(j-1)*6,u+h*14,v+2,u,v+2)
  word('PHANTOM PHOREVER',162,167,234,24,white,.2)
  word('1974',163,113,35,10,white);word('2024',250,74,37,10,white)
  word('50',206,92,43,30,scarlet)
  paint(scarlet,2,167,100,203,100,202,104,166,104)
  paint(scarlet,2,210,82,242,82,241,86,209,86)
  paint(silver,3,155,145,289,77,292,82,157,150)
 for j in range(4):
  v=67+j*29;u=71+11*j if k==1 else 399-11*j
  paint(ink,11,u,v,u+5,v,u+16*k+5,v+29,u+16*k+4,v+29,u+4,v+1,u,v+1)

B='Body'
loft(B,skin,[(-9.66,1.98,.014,.014),(-9.35,2,.235,.21),(-8.8,2.04,.422,.372),(-8,2.1,.57,.508),(-7,2.14,.636,.61),(-5.8,2.16,.694,.73),(-4,2.17,.812,.847),(-2.57,2.19,.91,1.01),(-1.9,2.18,1.01,.995),(0,2.14,1.28,.914),(2.5,2.07,1.21,.91),(4.5,2.17,1,.72),(6,2.39,.72,.46),(8,2.49,.38,.28),(8.59,2.48,.25,.18),(8.73,2.49,.025,.08)],s=.94,k=72)
loft(B,black,[(-8.63,1.57,.08,.08),(-8.41,1.52,.23,.16),(-7.54,1.46,.31,.212),(-6,1.52,.25,.119)])
tube(B,steel,(-9.6,0,1.98),(-9.98,0,1.98),.024,.006)
# Framed tandem glazing
can=[(-7.4,2.55,.3,.07),(-6.95,2.63,.43,.34),(-6.32,2.7,.527,.637),(-5.9,2.71,.55,.7),(-5.22,2.77,.573,.682),(-4.91,2.82,.564,.59),(-4.33,2.86,.57,.621),(-3.75,2.91,.54,.536),(-2.85,2.94,.43,.304),(-2.44,3,.35,.16)]
# Recess the painted fuselage under the two seats. The glass is a single
# outward-facing surface so transparency isn't compounded at its back wall.
hull=parts[B][0].data
for v in hull.vertices:
 x,y,z=v.co
 if -7.38<x<-2.56 and z>2.45:
  fade=min(1,(x+7.38)/.59,(-2.56-x)/.7)
  v.co.z-=max(0,z-(2.515+.073*(x+7.38)))*fade
hull.update()
glass.use_backface_culling=True
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.39
glass.surface_render_method='BLENDED'
loft(B,glass,can)
def arch(row,t,r=0):
 x,z,w,h=row
 return x,(w+r)*cos(t),z+(h+r)*sin(t)
for j in [2,4,5,7,8]:
 x,z,w,h=can[j]
 # Thin arched hoops instead of solid elliptical bulkheads.
 rows=[(x-.047,z,w+.022,h+.024),(x+.047,z,w+.022,h+.024),(x+.047,z,w-.012,h-.018),(x-.047,z,w-.012,h-.018)]
 pts=[arch(row,i*pi/32) for row in rows for i in range(33)]
 mesh(B,pts,[(j*33+i,j*33+i+1,(j+1)%4*33+i+1,(j+1)%4*33+i) for j in range(4) for i in range(32)],black,True)
# Exterior-only cockpit inserts. Reuse the opaque materials to keep draw calls low.
for x,z in [(-5.53,2.71),(-3.95,2.84)]:
 def pad(offset,span,rise,width,height,material):
  u=x+offset
  loft(B,material,[(u-span,z+rise,width,height*.93),(u,z+rise,width,height),(u+span,z+rise,width*.97,height*.91)],s=.39,k=16)
 pad(.008,.106,.129,.246,.225,ink)
 pad(.049,.121,.388,.171,.112,black)
 pad(-.047,.044,.376,.142,.088,fin)
 pad(-.61,.143,.073,.336,.114,ink)
 for k in [-1,1]:
  tube(B,fin,(x+.02,.24*k,z-.05),(x+.105,.202*k,z+.397),.025)
  tube(B,steel,(x-.077,.14*k,z+.286),(x-.129,.197*k,z+.05),.018)
  tube(B,gold,(x-.079,.043*k,z+.492),(x-.062,.117*k,z+.49),.014)
  tube(B,ink,(x-.7,.395*k,z-.02),(x+.29,.395*k,z+.013),.058)
for k in [-1,1]:
 tube(B,black,(-7.22,k*.424,2.53),(-3,k*.58,2.96),.067)
 # squared splitters, inlet ducts and engine nacelles
 # Intake lip, dark converging duct and recessed back wall.
 loft(B,skin,[(-3.55,2.06,.442,.657),(-3.21,2.08,.475,.699),(-2.41,2.09,.56,.795),(-.65,1.987,.75,.87),(1.55,1.97,.748,.87),(3.96,2.049,.654,.712),(4.68,2.135,.577,.585)],k*1.09,.72,k=64)
 def lip(x,w,h,slope):
  def bend(v):return m.copysign(abs(v)**.49,v)
  return [(x-slope*bend(sin(i*pi/24)),k*1.09+w*bend(cos(i*pi/24)),2.06+h*bend(sin(i*pi/24))) for i in range(48)]
 hood=[lip(-3.55,.442,.657,0),lip(-3.98,.437,.64,.184),lip(-3.996,.403,.609,.184),lip(-3.91,.389,.584,.168),lip(-3.566,.321,.492,0)]
 for j,a in enumerate([skin,black,steel,ink]):
  mesh(B,hood[j]+hood[j+1],[(i,i+48,(i+1)%48+48,(i+1)%48) for i in range(48)],a,True)
 mesh(B,hood[-1],[list(range(47,-1,-1))],ink)
 plate(B,red,[(-4.56,k*.918,2.78),(-3.73,k*.913,2.78),(-3.46,k*.92,1.35),(-4.086,k*.925,1.35)],(0,k*.055,0))
 for j in range(5):tube(B,black,(-4.2+j*.066,k*.985,2.44),(-3.98+j*.066,k*.985,1.71),.012)
 tube(B,steel,(4.05,k*.83,2.04),(5.64,k*.83,2.13),.718,.61,40)
 # Segmented titanium nozzle and concentric inner cooling rings.
 for j in range(4):
  xx=4.81+j*.132
  tube(B,steel if j%2 else fin,(xx,.83*k,2.13),(xx+.13,.83*k,2.13),.676-j*.012,.664-j*.012,48)
 def nozzle(x,r,t):return (x,.83*k+r*cos(t),2.13+r*sin(t))
 for j in range(24):
  u=j*pi/12;v=u+.252
  for a,x1,r1,x2,r2 in [(steel,5.31,.646,5.93,.557),(rim,5.93,.557,5.94,.526),(fin,5.94,.526,5.34,.486)]:
   mesh(B,[nozzle(x1,r1,u),nozzle(x1,r1,v),nozzle(x2,r2,v),nozzle(x2,r2,u)],[(0,1,2,3)],a)
  tube(B,fin,nozzle(5.32,.65,u),nozzle(5.92,.559,u),.008,.006,5)
 tube(B,ink,(5.3,.83*k,2.13),(5.43,.83*k,2.13),.527,k=48)
 for a in [.458,.357,.183]:
  for j in range(32):tube(B,steel,nozzle(5.45,a,j*pi/16),nozzle(5.45,a,(j+1)*pi/16),.012,k=5)
 def wing(rows,n=B,a=skin):
  # Shared spanwise vertices and a rounded leading edge, with a sharp trailing seam.
  verts=[];faces=[];N=40
  for j,(u,x,X,z,h) in enumerate(rows):
   for i in range(N):
    angle=i*2*pi/N
    t=(1-cos(angle))/2
    camber=.16*sin(pi*t)
    verts.append((x+(X-x)*t,k*u,z+h*(camber+sin(angle)*(1.12-.71*t))))
   if j:
    for i in range(N):
     p=(j-1)*N+i;q=(j-1)*N+(i+1)%N
     faces.append([p,q,q+N,p+N][::k])
  faces.extend([list(range(N))[::-k],list(range(len(verts)-N,len(verts)))[::k]])
  ob=mesh(n,verts,faces,a,True)
  for e in ob.data.edges:
   if all(i%N==N//2 for i in e.vertices):e.use_edge_sharp=True
 wing([(1,-3.36,3.94,1.59,.277),(1.65,-2.65,3.96,1.596,.209),(2.7,-1.52,4.01,1.61,.174),(3.78,-.33,4.1,1.653,.122),(3.86,-.24,4.11,1.66,.12),(4.06,-.15,4.08,1.7,.105),(5.56,1.58,3.926,2.05,.071),(5.68,1.72,3.91,2.08,.063),(5.77,1.84,3.874,2.103,.054),(5.83,1.98,3.795,2.119,.04),(5.86,2.14,3.64,2.127,.024),(5.875,2.42,3.33,2.13,.009)])
 wing([(.2,4.85,8.55,2.58,.105),(2.98,7.09,8.7,1.46,.047),(3.1,7.2,8.705,1.41,.041),(3.15,7.29,8.67,1.39,.026),(3.17,7.39,8.57,1.38,.009)],'Tail'+str(k),black)
 tube(B,steel,(-.245,3.86*k,1.677),(4.1,3.86*k,1.678),.027)
 tube(B,black,(2.75,1.66*k,1.735),(3.045,3.86*k,1.749),.017)
 tube(B,red if k<0 else white,(2.2,k*5.85,2.14),(2.55,k*5.85,2.14),.034)
 plate('Brake'+str(k),red,[(1.3,k*1.96,1.45),(1.3,k*2.84,1.51),(2.15,k*2.81,1.53),(2.1,k*2,1.46)],(0,0,-.043))
 finArt(k)
 # canopy sills, wing access doors and navigation strips
 for j in range(8):
  x,z,w,h=can[j];X,Z,W,H=can[j+1]
  tube(B,steel,(x,k*w,z+.027),(X,k*W,Z+.027),.024)
 tube(B,black,(-7.13,k*.29,2.79),(-6.31,k*.37,3.199),.036)
 for j in range(3):
  tube(B,steel,(-6.6+j*.21,k*.659,2.3),(-6.49+j*.21,k*.67,2.3),.009)
 tube(B,steel,(-3.913,k*1.505,2.52),(-3.913,k*1.505,1.65),.016)
 tube(B,gold,(-3.77,k*1.543,2.29),(-3.28,k*1.581,2.29),.014)
 tube(B,steel,(1.76,k*5.685,2.09),(3.87,k*5.69,2.086),.018)
 for xx,yy,zz in [(.87,3.45,1.783),(1.86,4.73,1.964),(2.47,3.41,1.753)]:
  for j in range(12):
   def bolt(t):return (xx+.127*cos(t),k*(yy+.125*sin(t)),zz+(.028 if yy>4 else .003)*sin(t))
   tube(B,black,bolt(j*pi/6),bolt((j+1)*pi/6),.01,k=5)
 tube(B,steel,(4.43,k*.59,2.761),(5.79,k*.44,2.76),.023)
 for x in [4.54,4.74,5.05]:
  tube(B,black,(x,k*.83,2.107),(x+.029,k*.83,2.107),.682,.681,36)
 for x in [-6.48,-4.98]:tube(B,gold,(x,k*.672,2.36),(x+.23,k*.702,2.38),.015)
 for j in range(5):
  tube(B,steel,(6.3+j*.32,k*.40,2.55),(6.31+j*.32,k*.40,2.68),.012)
plate(B,fin,[(2.52,-.09,2.68),(3.18,-.09,2.99),(6.94,-.09,4.93),(7.22,-.09,5.063),(7.52,-.09,5.116),(8.57,-.09,5.116),(8.57,-.09,2.62)],(0,.18,0))
tube(B,black,(7.33,0,5.056),(8.612,0,5.056),.038,.062)
tube(B,steel,(8.53,0,4.96),(8.65,0,4.96),.056,.031)
tube(B,black,(4.88,0,3.91),(5.25,0,3.91),.018,.033)
tube(B,rim,(8.52,0,2.50),(8.84,0,2.50),.195,.121,32)
tube(B,ink,(8.84,0,2.50),(8.85,0,2.50),.098,k=24)
for i in [-1,0,1]:
 n='Gear'+str(i);x,y,z=(1.04,2.31*i,.394) if i else (-5.38,0,.286)
 tube(n,rim,(x,y,z),(x+.187,y*.92,1.65),.073,.103)
 tube(n,steel,(x,y,z+.28),(x+.72,y*.935,1.48),.039)
 tube(n,white,(x,y,z+.36),(x+.117,y*.95,1.21),.079)
 for dy in ([0] if i else [-.113,.113]):
  c=y+dy;d=.128 if i else .093
  for j,rad in [(1,1),(1.03,.64),(1.07,.31),(1.09,.19)]:
   tube(n,ink if j==1 else white if j==1.03 else steel,(x,c-d*j,z),(x,c+d*j,z),z*rad,k=32)
  for side in (-1,1):
   for j in range(10):
    u=j*pi/5;xx=x+z*.456*cos(u);zz=z+z*.456*sin(u)
    tube(n,fin,(xx,c+side*d*1.027,zz),(xx,c+side*d*1.05,zz),z*.079,k=8)
 if i:plate(n,black,[(x-.21,y+i*.175,.53),(x+.27,y+i*.175,.53),(x+.35,y+i*.175,1.58),(x-.23,y+i*.175,1.58)],(0,i*.03,0))
for n,obs in parts.items():
 b.ops.object.select_all(action='DESELECT')
 for ob in obs:ob.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();o=b.context.object;o.name=n
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 if n!='Body':
  i=int(n[-2:] if '-' in n else n[-1])
  b.context.scene.cursor.location=(1.3,2*i,1.48) if 'Brake' in n else (6.62,0,2.32) if 'Tail' in n else (1.23,2.16*i,1.57) if i else (-5.19,0,1.49)
  b.ops.object.origin_set(type='ORIGIN_CURSOR')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('F4E.blend')),compress=True)
b.ops.export_scene.gltf(filepath=str(root/'konya/phantom.glb'),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=98)
