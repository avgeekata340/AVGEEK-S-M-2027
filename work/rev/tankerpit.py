"""KC-135R kokpiti: Blender'da kurulur, gökyüzü ışığı ve gölgesi dokuya pişirilir.
Eksenler oyunun kamera eksenleridir (x sağ, y yukarı, z geri), başlangıç noktası göz
hizasında uçağın orta çizgisidir; sol pilotun gözü x=-.53. Çıktı: konya/tankerpit.glb
Kullanım: <blender python> tankerpit.py [örnek sayısı] [kartal]; python3 paketle.py tankerpit
'kartal' E-7T'nin (737-700) kokpitini kurar: altı büyük ekran, iki gaz kolu, otopilot paneli.
'airbus' A350'nin kokpitini kurar: altı geniş ekran, yan kol, çekmeli masa, lövye yok (a350pit)."""
import bpy,bmesh,math as m,sys
import numpy as np
from mathutils import Vector as V,Matrix as M,Euler
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
K737='kartal' in sys.argv;AB='airbus' in sys.argv;OUT='a350pit' if AB else 'kartalpit' if K737 else 'tankerpit'
root=Path(__file__).resolve().parents[2];pi=m.pi;SEAT=.53
def clean(a,r,sig):
 "bilateral blur: the grain of the light samples goes, edges, screws and lettering stay"
 g=a.astype('float32');q=(g[:-2]+g[1:-1]+g[2:])/3;q=(q[:,:-2]+q[:,1:-1]+q[:,2:])/3;q=np.pad(q,((1,1),(1,1),(0,0)),'edge');out=np.zeros_like(g);tot=np.zeros(g.shape[:2]+(1,),'float32')
 for y in range(-r,r+1):
  for x in range(-r,r+1):
   k=np.roll(q,(y,x),(0,1))-q;w=np.exp(-(k*k).sum(2,keepdims=True)/(2*sig*sig)-(x*x+y*y)/(r*r));out+=w*np.roll(g,(y,x),(0,1));tot+=w
 return (out/tot+.5).clip(0,255).astype('uint8')
tmp=Path(__import__('tempfile').mkdtemp())
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES'
SPP=int(sys.argv[1]) if len(sys.argv)>1 else 64
B=lambda p:V((p[0],-p[2],p[1]))
lin=lambda h:[((c/255+.055)/1.055)**2.4 if c>10 else c/3294 for c in(h>>16&255,h>>8&255,h&255)]
# --- materials used while baking --------------------------------------------------
def mat(name,col,rough=.7,wear=0,bump=0,scale=60,quilt=0,img=None,emit=0):
 q=bpy.data.materials.new(name);q.use_nodes=True;n=q.node_tree.nodes;l=q.node_tree.links;p=n['Principled BSDF']
 p.inputs['Base Color'].default_value=(*lin(col),1);p.inputs['Roughness'].default_value=rough
 out=None;tc=n.new('ShaderNodeTexCoord')
 if img:
  t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(img));u=n.new('ShaderNodeUVMap');u.uv_map='img';l.new(u.outputs[0],t.inputs[0]);out=t.outputs[0]
 # grime: slow, faint change of tone; and light rubbed edges
 no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=7;no.inputs['Detail'].default_value=8;l.new(tc.outputs['Object'],no.inputs['Vector'])
 mr=n.new('ShaderNodeMapRange');mr.inputs[1].default_value=.3;mr.inputs[2].default_value=.7;mr.inputs[3].default_value=.86;mr.inputs[4].default_value=1.1;l.new(no.outputs[0],mr.inputs[0])
 mx=n.new('ShaderNodeVectorMath');mx.operation='SCALE'
 if out:l.new(out,mx.inputs[0])
 else:mx.inputs[0].default_value=lin(col)
 l.new(mr.outputs[0],mx.inputs['Scale']);out=mx.outputs[0]
 if wear:
  be=n.new('ShaderNodeBevel');be.samples=4;be.inputs[0].default_value=.004;g=n.new('ShaderNodeNewGeometry');dt=n.new('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';l.new(be.outputs[0],dt.inputs[0]);l.new(g.outputs['Normal'],dt.inputs[1])
  r2=n.new('ShaderNodeMapRange');r2.inputs[1].default_value=.97;r2.inputs[2].default_value=.8;r2.inputs[3].default_value=0;r2.inputs[4].default_value=wear;l.new(dt.outputs['Value'],r2.inputs[0])
  mi=n.new('ShaderNodeMix');mi.data_type='RGBA';l.new(r2.outputs[0],mi.inputs[0]);l.new(out,mi.inputs[6]);mi.inputs[7].default_value=(*lin(0xb9bcba),1);out=mi.outputs[2]
 l.new(out,p.inputs['Base Color'])
 if bump or quilt:
  bu=n.new('ShaderNodeBump');bu.inputs['Distance'].default_value=.004 if quilt else .0012;bu.inputs['Strength'].default_value=quilt or bump
  if quilt: # stitched insulation blankets
   br=n.new('ShaderNodeTexBrick');br.offset=0;br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.11;br.inputs['Row Height'].default_value=.11;br.inputs['Mortar Size'].default_value=.02;br.inputs['Mortar Smooth'].default_value=1;br.inputs['Color1'].default_value=br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(0,0,0,1)
   mp=n.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(pi/2,0,pi/2);l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],br.inputs['Vector']);l.new(br.outputs[0],bu.inputs['Height'])
  else:
   n2=n.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=scale*8;l.new(tc.outputs['Object'],n2.inputs['Vector']);l.new(n2.outputs[0],bu.inputs['Height'])
  l.new(bu.outputs[0],p.inputs['Normal'])
 return q
LINING=mat('Lining',0x8d959b if AB else 0x8b8d8c if K737 else 0x80857d,.85);QUILT=mat('Quilt',0x566069 if AB else 0x74787a if K737 else 0x62685f,.95,quilt=0 if K737 or AB else .55);FRAME=mat('Frame',0x3f474e if AB else 0x565d5e,.7 if AB else .6,wear=0 if AB else .3)
PANEL=mat('Panel',0x47525c if AB else 0x6e7274 if K737 else 0x5c6467,.6,wear=.08 if AB else .3 if K737 else .4);SHIELD=mat('Shield',0x0d0e0f,.95);BLACK=mat('Black',0x141516,.55,wear=.28);RUBBER=mat('Rubber',0x0e0f10,.8);EDGE=mat('Edge',0x33383b,.6,wear=.3)
CLOTH=mat('Cloth',0x2b3440 if AB else 0x39434f if K737 else 0x46523f,1);LEATHER=mat('Leather',0x1c1d1e,.6);CREAM=mat('Cream',0xd8d5c4,.6);RED=mat('Red',0xb4241a,.5);YELLOW=mat('Yellow',0xd7a51f,.6);FLOOR=mat('Floor',0x3a3d3b,.95);BELT=mat('Belt',0x8b8a72,.9)
STEEL=bpy.data.materials.new('Steel');STEEL.use_nodes=True;_p=STEEL.node_tree.nodes['Principled BSDF'];_p.inputs['Base Color'].default_value=(.52,.53,.53,1);_p.inputs['Metallic'].default_value=.85;_p.inputs['Roughness'].default_value=.36
# --- geometry --------------------------------------------------------------------
parts={} # (node, weight) -> objects
NODE='Shell';ATLAS='A';W=1.;TF=M.Identity(4);pivots={'Shell':V((0,0,0)),'Desk':V((0,0,0))};atlas={}
def frame(node=None,at=None,weight=None,tf=None):
 global NODE,W,TF,ATLAS
 if node:
  NODE=node;ATLAS='A' if node=='Shell' else 'B'
  if at is not None:pivots[node]=V(at)
 if weight is not None:W=weight
 TF=tf or M.Identity(4)
def emitmesh(bm,mt,smooth=30,uv=None):
 me=bpy.data.meshes.new('p');bm.transform(TF);bm.normal_update();bm.to_mesh(me);bm.free();me.materials.append(mt)
 me.uv_layers.new(name='UV');me.uv_layers.new(name='img')
 if uv:
  for i,c in enumerate(uv):me.uv_layers['img'].data[i].uv=c
 me.transform(M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))))
 o=bpy.data.objects.new('p',me);sc.collection.objects.link(o)
 for p in me.polygons:p.use_smooth=True
 me.set_sharp_from_angle(angle=m.radians(smooth))
 parts.setdefault((NODE,round(W,3) if mt!=STEEL else 0),[]).append(o);atlas[NODE]=ATLAS;return o
def box(mt,x,y,z,w,h,d,r=.004,seg=2,rot=None):
 bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bm.transform(M.Diagonal((w,h,d,1)));r=min(r,min(w,h,d)*.45)
 if r>.0006:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.6,affect='EDGES')
 if rot:bm.transform(Euler(rot).to_matrix().to_4x4())
 bm.transform(M.Translation((x,y,z)));return emitmesh(bm,mt)
def rod(mt,a,b,r,R=None,n=14,ch=.15):
 a,b=V(a),V(b);R=r if R is None else R;d=b-a;L=d.length;q=d.to_track_quat('Z','Y').to_matrix().to_4x4();bm=bmesh.new();c=min(r,R)*ch
 rows=[(r-c,0),(r,c),(R,L-c),(R-c,L)];rings=[[bm.verts.new((s*m.cos(2*pi*i/n),s*m.sin(2*pi*i/n),h)) for i in range(n)] for s,h in rows]
 for p,k in zip(rings,rings[1:]):
  for i in range(n):bm.faces.new((p[i],p[(i+1)%n],k[(i+1)%n],k[i]))
 bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1]);bm.transform(M.Translation(a)@q);return emitmesh(bm,mt,35)
def curve(pts,k=8):
 p=[V(q) for q in pts];out=[]
 for i in range(len(p)-1):
  a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
  for j in range(k):
   t=j/k;out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
 return out+[p[-1]]
def tube(mt,pts,r,n=12,k=8,flat=1,closed=False):
 p=curve(pts,k) if k else [V(q) for q in pts];bm=bmesh.new();rings=[];N=None;L=len(p)
 for i,q in enumerate(p):
  t=((p[(i+1)%L]-p[i-1]) if closed else p[min(L-1,i+1)]-p[max(0,i-1)]).normalized()
  if N is None:N=t.orthogonal().normalized()
  N=(N-t*N.dot(t)).normalized();S=t.cross(N);R=r(i/(L-1)) if callable(r) else r
  rings.append([bm.verts.new(q+N*m.cos(2*pi*j/n)*R+S*m.sin(2*pi*j/n)*R*flat) for j in range(n)])
 for i in range(L if closed else L-1):
  for j in range(n):a,b=rings[i],rings[(i+1)%L];bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
 if not closed:bm.faces.new(rings[0][::-1]);bm.faces.new(rings[-1])
 return emitmesh(bm,mt,50)
def sheet(mt,rows,smooth=40):
 bm=bmesh.new();v=[[bm.verts.new(p) for p in r] for r in rows]
 for a,b in zip(v,v[1:]):
  for i in range(len(a)-1):bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
 return emitmesh(bm,mt,smooth)
def rect(w,h,r,k=5):
 return [(sx*(w/2-r)+r*m.cos(a),sy*(h/2-r)+r*m.sin(a)) for sx,sy,o in((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for a in[o+pi/2*i/k for i in range(k+1)]]
def bridge(mt,loops,cap=False,smooth=35):
 bm=bmesh.new();v=[[bm.verts.new(p) for p in l] for l in loops];n=len(v[0])
 for a,b in zip(v,v[1:]):
  for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
 if cap:bm.faces.new(v[-1])
 return emitmesh(bm,mt,smooth)
def bezel(mt,x,y,w,h,b,d,r=.012,sink=.008):
 "raised frame around an opening w x h, front at z=d"
 L=lambda e,z,q:[(x+u,y+v,z) for u,v in rect(w+2*e,h+2*e,q)]
 bridge(mt,[L(b,-.002,r+.004),L(b,d-.002,r+.004),L(b-.002,d,r+.003),L(.0025,d,r*.7),L(0,d-.0025,r*.6),L(0,-sink,r*.6)])
def cup(mt,x,y,r,d,b=.0055,n=30):
 "round instrument case with its screw ears"
 C=lambda R,z:[(x+R*m.cos(2*pi*i/n),y+R*m.sin(2*pi*i/n),z) for i in range(n)]
 bridge(mt,[C(r+b,-.002),C(r+b,d-.0015),C(r+b-.0015,d),C(r+.0015,d),C(r,d-.0015),C(r,-.004)])
 for a in(45,135,225,315):
  u,v=x+(r+b+.001)*m.cos(m.radians(a)),y+(r+b+.001)*m.sin(m.radians(a));rod(mt,(u,v,-.002),(u,v,.002),.0068,n=10);rod(STEEL,(u,v,.002),(u,v,.0032),.0034,.0028,8)
def screw(p,nrm,r=.0045,mt=STEEL):
 nrm=V(nrm);rod(mt,V(p),V(p)+nrm*.0016,r,r*.8,8)
def decal(img,x,y,w,h,z):
 bm=bmesh.new();q=[bm.verts.new((x+u*w/2,y+v*h/2,z)) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))];bm.faces.new(q);return emitmesh(bm,mat('img%d'%len(bpy.data.materials),0xffffff,.7,img=img),uv=[(0,0),(1,0),(1,1),(0,1)])
font=lambda s,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)

# --- 1. the shell: flat window panes as on the aircraft, thick wall, rounded openings
S0,S1,S2,S3=(0,-.19,-1.42),(.73,-.19,-1.18),(1.03,-.2,-.56),(1.1,-.21,.12);H0,H1,H2,H3=[0,.33,-1.1],[.61,.33,0],[.89,.33,0],[.965,.32,.12]
def onplane(a,b,c,q):
 n=(V(b)-V(a)).cross(V(c)-V(a));q[2]=a[2]-(n.x*(q[0]-a[0])+n.y*(q[1]-a[1]))/n.z
if AB: # the A350: wide panes, slim posts, the side windows reach back beside the pilots
 # The sills rise and the tops fall a little towards the sides, so that from the seat all panes stand in one line.
 S0,S1,S2,S3=(0,-.205,-1.56),(.95,-.19,-1.34),(1.27,-.125,-.72),(1.33,-.125,.2);H0,H1,H2,H3=[0,.4,-1.16],[.79,.39,0],[1.1,.335,0],[0,.335,.2]
onplane(S0,S1,H0,H1);onplane(S1,S2,H1,H2)
if AB:
 n_=(V(S3)-V(S2)).cross(V(H2)-V(S2));H3[0]=S2[0]-(n_.y*(H3[1]-S2[1])+n_.z*(H3[2]-S2[2]))/n_.x;print('H3',H3)
R0,R1,R2,R3=((0,.55,-.8),(.44,.56,-.68),(.66,.57,-.32),(.7,.57,.2)) if AB else ((0,.55,-.74),(.4,.56,-.62),(.6,.57,-.3),(.63,.57,.12));BACK=1.3
bm=bmesh.new();vv={}
def vert(p):
 k=tuple(round(c,4) for c in p)
 if k not in vv:vv[k]=bm.verts.new(p)
 return vv[k]
def F(*p):
 for s in(1,-1):
  q=[vert((s*c[0],c[1],c[2])) for c in p];q=[a for i,a in enumerate(q) if a not in q[:i]]
  if len(q)>2 and not bm.faces.get(q):bm.faces.new(q if s>0 else q[::-1])
low=lambda p:(p[0]*1.02,-1.25,p[2])
F(S0,S1,H1,H0);F(S1,S2,H2,H1);F(S2,S3,H3,H2);F(H0,H1,R1,R0);F(H1,H2,R2,R1);F(H2,H3,R3,R2)
for a,b in((S0,S1),(S1,S2),(S2,S3)):F(low(a),low(b),b,a)
b_=lambda p:(p[0],p[1],BACK)
F(low(S3),(low(S3)[0],-1.25,BACK),b_(S3),S3);F(S3,b_(S3),b_(H3),H3);F(H3,b_(H3),b_(R3),R3);F((0,.56,.12),R3,b_(R3),(0,.56,BACK));F(R0,R1,(0,.56,-.3));F(R1,R2,(0,.56,-.3));F(R2,R3,(0,.56,.12),(0,.56,-.3))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
frame('Shell',weight=1);shell=emitmesh(bm,LINING,24);shell.data.materials.append(QUILT)
for p in shell.data.polygons:
 c=p.center
 if AB:p.material_index=1 if c.y<.41 and c.z<.21 else 0
 elif c.y<.3 and c.z<-.4 or c.y<-.2 and c.z>-.4:p.material_index=1
mod=shell.modifiers.new('s','SOLIDIFY');mod.thickness=.05 if AB else .075;mod.offset=1;mod.use_even_offset=True
dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(shell.evaluated_get(dg))
if max(v.co.x for v in me.vertices)<(1.33 if AB else 1.15):mod.offset=-1
mod=shell.modifiers.new('b','BEVEL');mod.width=.022;mod.segments=3;mod.limit_method='ANGLE';mod.angle_limit=m.radians(12)
def inset(q,e,r,k=6):
 "quad (2D, ccw) moved in by e per edge, with round corners"
 L=[];n=len(q)
 for i in range(n):
  a,b=np.array(q[i]),np.array(q[(i+1)%n]);d=(b-a)/np.linalg.norm(b-a);L.append((a+np.array([-d[1],d[0]])*(e[i] if hasattr(e,'__len__') else e),d))
 c=[]
 for i in range(n):
  (p,d),(s,f)=L[i-1],L[i];t=np.linalg.solve(np.array([d,-f]).T,s-p);c.append(p+d*t[0])
 out=[]
 for i in range(n):
  a,b,g=c[i-1],c[i],c[(i+1)%n];u=(a-b)/np.linalg.norm(a-b);v=(g-b)/np.linalg.norm(g-b);h=m.acos(np.clip(u@v,-1,1))/2;t=r/m.tan(h);o=b+(u+v)/np.linalg.norm(u+v)*r/m.sin(h);s=b+u*t-o;f=b+v*t-o;w=pi-2*h
  for j in range(k+1):
   z=j/k;out.append(o+(s*m.sin((1-z)*w)+f*m.sin(z*w))/m.sin(w))
 return out
cut=bmesh.new()
for s in(-1,1):
 for i,(a,b,c,d) in enumerate(((S0,S1,H1,H0),(S1,S2,H2,H1),(S2,S3,H3,H2))):
  a,b,c,d=[V((s*p[0],p[1],p[2])) for p in(a,b,c,d)];X=(b-a).normalized();N=X.cross(d-a).normalized();
  if N.dot(-(a+c)/2)<0:N=-N
  Y=N.cross(X);
  if Y.y<0:X,Y=-X,-Y;
  X=Y.cross(N);q=[((p-a).dot(X),(p-a).dot(Y)) for p in(a,b,c,d)]
  if sum(q[j][0]*q[(j+1)%4][1]-q[(j+1)%4][0]*q[j][1] for j in range(4))<0:q=q[::-1]
  mid=np.mean(q,axis=0)
  E=[]
  for j in range(4):
   e=np.array(q[(j+1)%4])-np.array(q[j]);E.append((.03 if AB else .05) if abs(e[1])<abs(e[0]) else (.034 if i else .03) if AB else (.052 if i else .046))
  dr=(.03 if i<2 else .08) if AB else 0;fw=.6 if AB else 1
  loop=lambda more,r,z:[a+X*float(p[0])+Y*float(p[1])+N*z for p in inset(q,[k+(more*fw if more<-.01 else more) for k in E],r+dr)]
  lo,hi=[[cut.verts.new(p) for p in loop(0,.05,z)] for z in(-.2,.12)];n=len(lo);cut.faces.new(lo);cut.faces.new(hi[::-1])
  for j in range(n):cut.faces.new((lo[j],hi[j],hi[(j+1)%n],lo[(j+1)%n]))
  # retaining frame with its screws, then the rubber that holds the glass
  bridge(FRAME,[loop(-.03,.07,-.001),loop(-.03,.07,.0045),loop(-.028,.069,.006),loop(-.001,.05,.006),loop(.001,.049,.004),loop(.001,.049,-.02)])
  bridge(RUBBER,[loop(-.001,.05,-.03),loop(.009,.045,-.032),loop(.012,.043,-.038),loop(.012,.043,-.048),loop(-.001,.05,-.05)])
  ring=[p for p in loop(-.0155,.06,.006)];per=[0]
  for j in range(n):per.append(per[-1]+(ring[(j+1)%n]-ring[j]).length)
  k=0 if AB else round(per[-1]/.075)
  for t in range(k):
   u=per[-1]*t/k;j=max(z for z in range(n) if per[z]<=u);p=ring[j].lerp(ring[(j+1)%n],(u-per[j])/max(1e-6,per[j+1]-per[j]));screw(p,N,.0042)
bmesh.ops.recalc_face_normals(cut,faces=cut.faces[:]);_=(NODE,W);NODE='cut';knife=emitmesh(cut,FRAME);NODE='Shell';parts.pop(('cut',1.0))
mod=shell.modifiers.new('c','BOOLEAN');mod.operation='DIFFERENCE';mod.object=knife;mod.solver='EXACT'
dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(shell.evaluated_get(dg));shell.modifiers.clear();shell.data=me
bpy.data.objects.remove(knife)
for p in me.polygons:p.use_smooth=True
me.set_sharp_from_angle(angle=m.radians(40))
sheet(FLOOR,[[(-1.4,-1.2,-1.4),(1.4,-1.2,-1.4)],[(-1.4,-1.2,BACK),(1.4,-1.2,BACK)]])
box(LINING,0,-.35,BACK,2.8 if AB else 2.3,1.9,.03);box(FRAME,0,-.36,BACK-.02,.7,1.72,.025,.01);box(PANEL,0,-.38,BACK-.04,.6,1.6,.025,.012);rod(STEEL,(.23,-.42,BACK-.05),(.23,-.42,BACK-.09),.016,.022)
for s in(-1,1):
 box(PANEL,s*.74,-.12,BACK-.09,.58,.92,.14,.01)
 for i in range(5):
  for j in(0,1):
   x,y,z=s*(.6+.28*j),.24-.17*i,BACK-.17;box(BLACK,x,y,z,.262,.156,.02,.004);rod(EDGE,(x-.085,y,z-.01),(x-.085,y,z-.03),.017,.014);rod(EDGE,(x+.085,y,z-.01),(x+.085,y,z-.03),.013,.011);box(CREAM,x,y+.035,z-.011,.09,.02,.003,.001)
   for u in(-1,1):
    for v in(-1,1):screw((x+u*.12,y+v*.066,z-.01),(0,0,-1))
 # ledge below the side windows: oxygen regulator, map pocket, ash-tray, lamp
 box(PANEL,s*1.0,-.5,-.2,.19,.07,.98,.014,3);box(PANEL,s*1.05,-.8,-.2,.1,.56,.94,.02,3)
 if AB:box(PANEL,s*1.2,-.5,-.2,.26,.07,.98,.014,3);box(PANEL,s*1.08,-.5,-.84,.26,.07,.34,.014,3)
 if AB: # side stick on its console, steering tiller ahead of it, tray for the charts
  C=V((s*.945,-.452,-.3));rod(BLACK,(C.x,-.468,C.z),(C.x,-.448,C.z),.052,.046,28);rod(RUBBER,(C.x,-.45,C.z),(C.x,-.43,C.z),.034,.02,24)
  rod(EDGE,(s*.955,-.466,-.56),(s*.955,-.448,-.56),.047,.045,28);box(BLACK,s*.955,-.437,-.56,.03,.022,.082,.009,4);rod(CREAM,(s*.955,-.4275,-.53),(s*.955,-.425,-.53),.004,n=10)
  frame('Stick'+('L' if s<0 else 'R'),C,weight=1.5,tf=M.Translation(C))
  tube(BLACK,[(0,-.01,0),(0,.02,0),(0,.045,.002),(0,.078,.004),(0,.108,-.002),(0,.128,-.012)],lambda t:.013+.0085*m.sin(min(1,t*1.15)*pi)**.8+.006*t,18,8,flat=.86);box(BLACK,0,.126,-.012,.034,.026,.042,.011,4,rot=(-.35,0,0));rod(RED,(-s*.006,.139,-.012),(-s*.006,.1455,-.0135),.0066,.0055,14);box(EDGE,0,.098,-.024,.012,.02,.01,.004,3)
  frame('Shell',weight=1)
 for z,l in(((-.02,.24),) if AB else ((-.5,.2),(-.27,.2),(-.02,.24))):
  box(BLACK,s*.975,-.463,z,.13,.012,l,.004)
  for u in(-1,1):
   for v in(-1,1):screw((s*.975+u*.056,-.457,z+v*(l/2-.012)),(0,1,0))
  for i in range(6):
   x=s*.975+(i%3-1)*.037;zz=z+(-.04 if i<3 else .04)
   if (i+int(z*50))%3==0:rod(EDGE,(x,-.457,zz),(x,-.44,zz),.0125,.0105);box(CREAM,x,-.4395,zz-.004,.0022,.001,.009,0)
   else:rod(BLACK,(x,-.457,zz),(x,-.454,zz),.0075);rod(STEEL,(x,-.455,zz),(x+s*.004,-.434,zz),.0028,.0038,8)
 box(QUILT,s*1.0,-.72,-.02,.03,.2,.34,.012,3);box(CREAM,s*.985,-.62,-.02,.012,.14,.26,.002)
 tube(BLACK,[(s*.95,-.46,-.62),(s*.93,-.36,-.68),(s*.88,-.3,-.74),(s*.83,-.3,-.79)],.0055,10);rod(BLACK,(s*.845,-.297,-.775),(s*.81,-.315,-.81),.013,.022,18)
 # sun visor on its rail, assist handle beside the roof, speaker and dome lamp
 tube(BLACK,[(s*.82,.44,.1),(s*.76,.42,.1),(s*.75,.42,.14),(s*.75,.42,.34),(s*.76,.42,.38),(s*.82,.44,.38)],.011,12)
 rod(EDGE,(s*.42,.57,.16),(s*.42,.54,.16),.085,.08,28)
 for a in range(4):
  for b in range(4):
   x,z=s*.42+(a-1.5)*.03,.16+(b-1.5)*.03;rod(RUBBER,(x,.541,z),(x,.5385,z),.008,n=8)
 # seats: cushion, back, head rest, arm rests, belts, rails
 z=.36 if s<0 else .24;x=s*SEAT
 box(CLOTH,x,-.74,z-.2,.47,.12,.5,.045,5);box(CLOTH,x,-.33,z+.13,.46,.74,.12,.045,5,rot=(-.12,0,0));box(CLOTH,x,.13,z+.17,.3,.18,.1,.04,5);box(FRAME,x,-.4,z+.2,.5,.96,.035,.02,3,rot=(-.12,0,0));box(FRAME,x,-.99,z-.13,.4,.36,.42,.02,3)
 for u in(-1,1):
  box(LEATHER,x+u*.285,-.5,z-.12,.055,.05,.34,.02,4);box(FRAME,x+u*.285,-.6,z+.02,.02,.2,.05,.005);box(STEEL,x+u*.17,-1.17,z-.1,.03,.03,.8)
  box(BELT,x+u*.1,-.28,z+.045,.045,.66,.006,.002,rot=(-.12,0,0));box(BELT,x+u*.13,-.675,z-.18,.17,.006,.045,.002,rot=(0,u*.5,0))
 rod(STEEL,(x,-.67,z-.22),(x,-.655,z-.22),.028,.024,20)

# --- 2. glare shield: soft black vinyl, reaching right under the windshield
frame('Desk',(0,0,0),weight=.45)
near=lambda x:-.735-.055*(1-abs(x/1.0)**2.6);reach=lambda x:-1.62+.27*abs(x) if AB else -1.45+.33*abs(x)
rows=[]
for a in np.linspace(0,1,14):
 rows.append([(x,-.222+.02*m.sin(a*2.2)+.018*a,near(x)*(1-a)+reach(x)*a) for x in np.linspace(-1.0,1.0,49)])
sheet(SHIELD,rows)
rows=[]
for a in np.linspace(-.35,1,12): # rolled front edge
 q=a*pi;rows.append([(x,-.238+.0165*m.cos(q),near(x)+.004+.02*m.sin(max(0,q))-(.03 if a<-.3 else 0)) for x in np.linspace(-1.0,1.0,65)])
sheet(LEATHER,rows,70)
sheet(SHIELD,[[(x,-.254,near(x)) for x in np.linspace(-1,1,49)],[(x,-.262,near(x)-.12) for x in np.linspace(-1,1,49)]])
for s in(-1,1):sheet(SHIELD,[[(s*1.0,-.25,z),(s*(1.34 if AB else 1.12),-.33,z)] for z in(-.74,-1.3 if AB else -1.1)])
for x in(-.86,-.3,.3,.86): # little floodlights under the lip
 rod(EDGE,(x,-.262,near(x)-.05),(x,-.275,near(x)-.055),.014,.012)

# --- 3. main panel: separate sub-panels, each with its fasteners
PT=M.Translation((0,-.268,-.865))@M.Rotation(-.15,4,'X');frame('Desk',weight=1.25,tf=PT)
box(EDGE,0,-.235,-.03,2.04,.56,.02)
if AB:
 DU=[(-.74,-.112),(-.385,-.112),(0,-.112),(.385,-.112),(.74,-.112),(0,-.352)]
 for x,w in((-.7,.56),(0,.8),(.7,.56)):
  box(PANEL,x,-.217,-.012,w-.006,.495,.018,.006,3)
 for x,y in DU: # six identical wide displays in thin black frames
  bezel(BLACK,x,y,.318,.205,.011,.012,.008)
 for s in(-1,1):
  # below the outer displays: air outlet, clip and socket; standby display left, gear lever right
  for i in range(7):box(BLACK,s*.62,-.262-.0125*i,.0,.2,.006,.008,.002)
  bezel(EDGE,s*.62,-.3,.212,.098,.006,.006,.006);cup(BLACK,s*.79,-.3,.036,.008);rod(RUBBER,(s*.79,-.3,-.004),(s*.79,-.3,.002),.0365,n=24)
  for i in range(3):x=s*(.47-.0*i);rod(BLACK,(x,-.255-.04*i,-.003),(x,-.255-.04*i,.013),.0115,.0095);box(CREAM,x,-.25-.04*i,.0135,.0022,.009,.001,0)
  # the table folds out of the panel in front of each pilot
  box(BLACK,s*SEAT,-.462,.075,.44,.016,.2,.007,4,rot=(.22,0,0));box(EDGE,s*SEAT,-.45,.172,.4,.012,.012,.004,3,rot=(.22,0,0))
  for u in(-1,1):box(EDGE,s*SEAT+u*.2,-.468,.03,.018,.02,.16,.005,3)
 bezel(BLACK,-.262,-.30,.078,.078,.009,.012,.006)
 for i in range(4):box(EDGE,-.262+(i-1.5)*.02,-.356,.002,.016,.012,.01,.002)
 box(BLACK,.262,-.3,-.002,.036,.14,.008,.003);box(RUBBER,.262,-.3,.0025,.008,.112,.002,0)
 for i in range(3):cup(EDGE,.246+.016*i,-.222,.0066,.004,.0016,14)
 for i in range(3):box(EDGE,.205,-.27-.032*i,.002,.03,.022,.01,.002)
 # flight control unit in the glare shield, a display control panel on either side
 GT=M.Translation((0,-.224,-.752));frame('Desk',weight=1.8,tf=GT)
 im=Image.new('RGB',(1500,140),(71,82,92));d=ImageDraw.Draw(im);k=2000;at=lambda x:750+x*k
 for i,(x,t) in enumerate(((-.27,'SPD  MACH'),(-.13,'HDG  TRK'),(.13,'ALT'),(.27,'V/S  FPA'))):d.text((at(x),16),t,(224,229,232),font(17),'mm')
 for x,y,t in((-.05,1,'AP1'),(0,1,'AP2'),(.05,1,'A/THR'),(-.05,0,'LOC'),(0,0,'ALT'),(.05,0,'APPR')):d.text((at(x),70 if y else 131),t,(224,229,232),font(16),'mm')
 im.save(tmp/'fcu.png')
 box(PANEL,0,0,-.035,.76,.072,.07,.005,3);decal(tmp/'fcu.png',0,0,.75,.07,.0003)
 for x in(-.27,-.13,.13,.27):
  bezel(BLACK,x,.0135,.07,.019,.004,.004,.002);rod(BLACK,(x,-.0165,0),(x,-.0165,.02),.0125,.0108,24);rod(EDGE,(x,-.0165,.02),(x,-.0165,.022),.0085,.0075,20);box(CREAM,x,-.0095,.0205,.002,.008,.001,0)
 for i in range(6):box(EDGE,-.05+.05*(i%3),.0135 if i<3 else -.0175,.003,.034,.017,.008,.003,3)
 for s in(-1,1):
  box(PANEL,s*.485,0,-.035,.2,.066,.07,.004,3);box(PANEL,s*.81,0,-.04,.44,.066,.075,.006,3);box(SHIELD,s*.8,-.036,-.03,.5,.012,.1,.003)
  for i in range(3):rod(BLACK,(s*.485+(i-1)*.058,.006,0),(s*.485+(i-1)*.058,.006,.018),.014,.0118,22);box(CREAM,s*.485+(i-1)*.058,.0125,.0185,.002,.009,.001,0)
  for i in range(6):box(EDGE,s*.485+(i-2.5)*.031,-.0225,.003,.025,.012,.008,.002)
  for i in range(2):box(EDGE,s*(.635+.05*i),.004,.001,.04,.03,.008,.003,3)
  for i in range(8):box(BLACK,s*(.75+.03*i),0,-.001,.02,.044,.006,.002)
 frame('Desk',weight=1.25,tf=PT)
elif K737:
 DU=[(s*x,-.142) for s in(-1,1) for x in(.735,.507)]+[(0,-.142),(0,-.372)]
 for x,w in((-.62,.47),(0,.76),(.62,.47)):
  box(PANEL,x,-.217,-.012,w-.006,.495,.018,.004,3)
  for u in(-1,1):
   for v in(-1,-.33,.33,1):screw((x+u*(w/2-.012),-.217+v*.235,-.003),(0,0,1),.0046)
 for s in(-1,1):box(PANEL,s*.94,-.217,-.012,.16,.495,.018,.004,3)
 for x,y in DU: # six identical flat displays, each with its brightness knob
  bezel(BLACK,x,y,.196,.196,.013,.013,.008);rod(EDGE,(x+.102,y-.108,.0),(x+.102,y-.108,.02),.0066,.0056)
  for u in(-1,1):
   for v in(-1,1):screw((x+u*.1045,y+v*.1045,.013),(0,0,1),.0028)
 for s in(-1,1):
  for y,q in((-.29,.07),(-.38,.06)): # clock and lower panel lights
   cup(BLACK,s*.80,y,.03,.006);rod(RUBBER,(s*.80,y,-.004),(s*.80,y,.002),.0305,n=24)
  for i in range(4):x=s*(.45+.05*i);rod(BLACK,(x,-.30,-.003),(x,-.30,.014),.0115,.0095);box(CREAM,x,-.295,.0145,.0022,.009,.001,0);box(CREAM,x,-.279,-.0025,.024,.005,.001,0)
  for i in range(5):x=s*(.44+.052*i);rod(BLACK,(x,-.38,-.003),(x,-.38,.002),.0085);rod(STEEL,(x,-.38,0),(x,-.386+.012*(i%2),.021),.003,.0042,8);box(CREAM,x,-.362,-.0025,.024,.005,.001,0)
 # left of the engine display: standby horizon and autobrake; right of it the gear lever and flap gauge
 bezel(BLACK,-.225,-.09,.09,.09,.009,.012,.006)
 for i in range(2):cup(BLACK,-.262+.072*i,-.205,.029,.006);
 rod(BLACK,(-.226,-.29,-.003),(-.226,-.29,.018),.017,.014,20);box(CREAM,-.226,-.283,.0185,.003,.014,.001,0)
 for i in range(5):a_=2.6-1.3*i/2;box(CREAM,-.226+.03*m.cos(a_),-.29+.03*m.sin(a_),-.0025,.012,.005,.001,0)
 cup(BLACK,.292,-.205,.033,.006)
 box(BLACK,.232,-.17,-.002,.034,.13,.008,.003);box(RUBBER,.232,-.17,.0025,.008,.105,.002,0)
 for i in range(3):cup(EDGE,.216+.016*i,-.085,.0066,.004,.0016,14)
 for s in(-1,1):
  for i in range(3):box(EDGE,s*(.19+.045*i),-.40,.002,.034,.022,.01,.002)
 # autopilot panel across the front of the glare shield, display controls beside it
 GT=M.Translation((0,-.224,-.752));frame('Desk',weight=1.7,tf=GT)
 box(PANEL,0,0,-.035,.7,.066,.07,.004,3)
 for i in range(5):bezel(BLACK,(i-2)*.128,.012,.062,.019,.004,.004,.002);rod(EDGE,((i-2)*.128,-.015,0),((i-2)*.128,-.015,.016),.0095,.0085,18);box(CREAM,(i-2)*.128,-.0105,.0165,.002,.008,.001,0)
 for i in range(6):box(EDGE,-.32+.128*i,-.013,.003,.024,.015,.008,.002)
 for u in(-1,1):
  for v in(-1,1):screw((u*.343,v*.027,0),(0,0,1),.0034)
 for s in(-1,1):
  box(PANEL,s*.46,0,-.035,.17,.066,.07,.004,3);box(PANEL,s*.795,0,-.04,.49,.066,.075,.006,3);box(SHIELD,s*.8,-.036,-.03,.5,.012,.1,.003) # closed right to the wall
  for u in(-1,1):
   for v in(-1,1):screw((s*.795+u*.232,v*.026,-.003),(0,0,1),.0034)
  for i in range(3):rod(BLACK,(s*.46+(i-1)*.05,.006,0),(s*.46+(i-1)*.05,.006,.016),.0125,.0105,20);box(CREAM,s*.46+(i-1)*.05,.011,.0165,.002,.009,.001,0);box(EDGE,s*.46+(i-1)*.05,-.021,.003,.026,.011,.007,.002)
 frame('Desk',weight=1.25,tf=PT)
else:
 for x,w in((-SEAT,.5),(0,.51),(SEAT,.5)):
  box(PANEL,x,-.217,-.012,w,.495,.018,.004,3)
  for u in(-1,1):
   for v in(-1,-.33,.33,1):screw((x+u*(w/2-.011),-.217+v*.235,-.003),(0,0,1),.0052)
 for s in(-1,1):
  box(PANEL,s*.9,-.217,-.012,.225,.495,.018,.004,3)
  for v in(-1,1):
   for u in(-1,1):screw((s*.9+u*.1,-.217+v*.235,-.003),(0,0,1),.0052)
  cup(BLACK,s*.872,-.085,.036,.008);rod(RUBBER,(s*.872,-.085,-.004),(s*.872,-.085,.002),.0365,n=24)
  for i in range(8):
   x,y=s*(.85+.05*(i%2)),-.2-.045*(i//2);rod(BLACK,(x,y,-.003),(x,y,.002),.0085);rod(STEEL,(x,y,0),(x,y+(.006 if i%3 else -.006),.021),.003,.0042,8);box(CREAM,x,y+.018,-.0025,.022,.005,.001,0)
  x=s*SEAT
  for y in(-.093,-.297):
   bezel(BLACK,x,y,.165,.165,.017,.012,.012)
   for i in range(5):box(EDGE,x+(i-2)*.029,y-.0905,.0125,.017,.008,.005,.0015)
   for u in(-1,1):rod(EDGE,(x+u*.083,y-.0895,.011),(x+u*.083,y-.0895,.023),.0068,.0058)
  for u,v,r in((-.163,-.063,.052),(.163,-.063,.052),(-.163,-.187,.047),(.163,-.187,.047),(-.163,-.3,.041),(.163,-.3,.041)):
   cup(BLACK,x+u,v,r,.007);rod(EDGE,(x+u-r*.82,v-r*.82,0),(x+u-r*.82,v-r*.82,.014),.0065,.0055)
  for i in range(5):rod(BLACK,(x-.2+.036*i,-.425,-.003),(x-.2+.036*i,-.425,.014),.0115,.0095);box(CREAM,x-.2+.036*i,-.42,.0145,.0022,.009,.001,0)
  for i in range(6):box(EDGE,x+.02+.031*i,-.425,.002,.025,.018,.01,.002)
  for i in range(3):box(BLACK,x-.03+.03*i,.012,.001,.026,.014,.01,.002)
 for r in range(4):
  for i in range(4):cup(BLACK,(i-1.5)*.09,-.072-.083*r,.0365,.006,.0035)
 bezel(BLACK,0,-.421,.36,.082,.009,.01,.008)
 box(BLACK,.232,-.17,-.002,.034,.13,.008,.003);box(RUBBER,.232,-.17,.0025,.008,.105,.002,0)
 for i in range(3):cup(EDGE,.216+.016*i,-.085,.0066,.004,.0016,14)
 for i in range(4):bezel(YELLOW,(i-1.5)*.09,-.008,.06,.019,.0035,.004,.003)
 for i in range(6):rod(BLACK,(-.232,-.08-.055*i,-.003),(-.232,-.08-.055*i,.002),.0085);rod(STEEL,(-.232,-.08-.055*i,0),(-.232,-.074-.055*i,.021),.003,.0042,8)

# --- 4. centre stand
frame('Desk',weight=1.1)
box(PANEL,0,-.985,-.27,.4,.5,1.0,.02,3)
CT=M.Translation((0,-.775,-.7))@M.Rotation(-.9,4,'X');frame('Desk',weight=1.5,tf=CT);box(PANEL,0,0,-.03,.4,.26,.05,.008,3)
if AB: # two keyboards with their trackballs, a knob and a palm rest each
 for s in(-1,1):
  x=s*.098;box(BLACK,x,0,.002,.18,.236,.014,.006,3)
  for j in range(5):
   for i in range(8):
    if j==4 and 1<i<6:continue
    box(CREAM if j==0 and i in(0,7) else EDGE,x+(i-3.5)*.0205,.098-.0205*j,.0115,.0172,.0165,.007,.0025)
   if j==4:box(EDGE,x,.098-.0205*j,.0115,.077,.0165,.007,.0025)
  rod(EDGE,(x,-.055,.006),(x,-.055,.014),.034,.032,30);bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=16,radius=.0255);bm.transform(M.Translation((x,-.055,.011)));emitmesh(bm,RUBBER,60)
  rod(BLACK,(x+s*.058,-.05,.008),(x+s*.058,-.05,.024),.0135,.0115,22)
  for u in(-1,1):box(EDGE,x+u*.0215,-.098,.0115,.034,.018,.008,.003)
for s in() if AB else (-1,1):
 x=s*.092;box(BLACK,x,0,.002,.158,.226,.016,.005,3);bezel(BLACK,x,.056,.105,.078,.007,.014,.005,.002)
 for i in range(30):box(CREAM if i%6==5 else EDGE,x-.0585+.0234*(i%6),-.014-.0198*(i//6),.0125,.0175,.0138,.007,.002)
 for i in range(4):
  for u in(-1,1):box(CREAM,x+u*.067,.084-.018*i,.0125,.01,.008,.006,.0015)
 for u in(-1,1):
  for v in(-1,1):screw((x+u*.072,v*.106,.01),(0,0,1),.0035)
frame('Desk',weight=1.3)
box(BLACK,0,-.742,-.41,.365,.02,.33,.006,3)
def quadrant(x,w): # curved slot cover the levers rise from
 rows=[[(x+u,-.79+.075*m.cos(a),-.41+.13*m.sin(a)) for u in(-w/2,w/2)] for a in np.linspace(-1.45,1.45,18)];sheet(EDGE,rows)
 for u in(-w/2,w/2):sheet(EDGE,[[(x+u,-.79,-.41),(x+u,-.79+.075*m.cos(a),-.41+.13*m.sin(a))] for a in np.linspace(-1.45,1.45,18)])
TH=[-.034,.034] if K737 or AB else [(i-1.5)*.043 for i in range(4)]
quadrant(0,.19)
for x in TH:box(RUBBER,x,-.7145,-.41,.008,.003,.12,0)
for s in(-1,1):quadrant(s*.128,.044);box(RUBBER,s*.128,-.7145,-.41,.008,.003,.12,0)
if AB: # engine master levers and start selector behind the thrust levers
 box(PANEL,0,-.742,-.2,.36,.024,.075,.004,2)
 for s in(-1,1):box(BLACK,s*.06,-.728,-.2,.03,.012,.05,.004,3);box(EDGE,s*.06,-.712,-.205,.02,.03,.018,.006,3);box(CREAM,s*.06,-.6965,-.205,.012,.002,.012,.0005)
 rod(BLACK,(0,-.73,-.2),(0,-.71,-.2),.015,.0125,22);box(CREAM,0,-.7095,-.206,.0022,.001,.009,0)
for i in range(2 if AB else 0,8): # radio stack: one box after another
 z=-.2+.077*(i//2);x=.093 if i%2 else -.093;box(BLACK,x,-.742,z,.178,.022,.071,.004,2)
 for u in(-1,1):
  rod(EDGE,(x+u*.06,-.732,z+.004),(x+u*.06,-.719,z+.004),.0165,.0145,20);rod(CREAM,(x+u*.06,-.719,z+.004),(x+u*.06,-.707,z+.004),.0095,.0075,16)
  for v in(-1,1):screw((x+u*.083,-.731,z+v*.029),(0,1,0),.0032)
 bezel_=box(RUBBER,x,-.7305,z-.012,.066,.003,.026,.001)
 for k in range(4):box(EDGE,x-.024+.016*k,-.7295,z+.02,.012,.006,.01,.002)
for s in(-1,1): # rudder pedals and the leg well
 for u in(-1,1):box(EDGE,s*SEAT+u*.11,-1.0,-1.06,.1,.15,.025,.012,3,rot=(-.35,0,0));rod(STEEL,(s*SEAT+u*.11,-1.06,-1.08),(s*SEAT+u*.11,-1.2,-1.2),.014)

# --- 5. overhead panel
im=Image.new('RGB',(1160,1120),(74,81,84));d=ImageDraw.Draw(im)
blocks=['ELEKTRİK','YAKIT POMPASI','HİDROLİK','BUZ ÖNLEME','IŞIKLAR','MOTOR MARŞ','BASINÇ','OKSİJEN','YANGIN TESTİ']
for i,t in enumerate(blocks):
 x,y=14+(i%3)*380,14+(i//3)*366;d.rounded_rectangle((x,y,x+370,y+356),10,(62,68,71),(140,148,148),3);d.text((x+185,y+26),t,(226,230,224),font(27),'mm')
 for k in range(8):
  u,v=x+50+(k%4)*90,y+(118 if k<4 else 262);d.text((u,v+58),['1','2','3','4','SOL','ORTA','SAĞ','YEDEK'][k],(214,218,210),font(17),'mm');d.text((u,v-52),'AÇIK',(170,178,172),font(13),'mm')
  if k<4:d.line((u-30,v+72,u+30,v+72),(140,148,148),2)
im.save(tmp/'over.png')
OT=M.Translation((0,.478,-.44))@M.Rotation(pi/2-.4,4,'X');frame('Desk',weight=1.45,tf=OT);box(PANEL,0,0,-.03,.63,.61,.055,.008,3);decal(tmp/'over.png',0,0,.58,.56,-.0021)
frame('Desk',weight=1.1,tf=OT)
for b in range(9):
 for k in range(8):
  x=((14+(b%3)*380+50+(k%4)*90)/1160-.5)*.58;y=(.5-(14+(b//3)*366+(118 if k<4 else 262))/1120)*.56;q=(b*5+k*3)%7
  if q==0:rod(BLACK,(x,y,-.002),(x,y,.017),.0125,.0105,18);box(CREAM,x,y+.005,.0172,.0022,.009,.001,0)
  elif q==1:box(RED,x,y,.006,.017,.026,.014,.004,3)
  else:rod(EDGE,(x,y,-.002),(x,y,.0025),.0078,n=12);t=.008 if q<5 else -.008;rod(STEEL,(x,y,0),(x,y+t,.022),.0028,.0044,8)
for u in(-1,1):
 for v in(-1,0,1):screw((u*.302,v*.29,-.002),(0,0,1),.0055)
frame('Desk',weight=1)
for s in(-1,1):box(PANEL,s*.42,.525,-.32,.13,.04,.26,.012,3);rod(CREAM,(s*.42,.506,-.36),(s*.42,.496,-.36),.026,.03,20);rod(BLACK,(s*.42,.506,-.26),(s*.42,.49,-.26),.015,.012)
box(BLACK,0,.27,-1.07,.07,.052,.055,.01,4);rod(BLACK,(0,.29,-1.08),(0,.345,-1.09),.006);box(CREAM,0,.27,-1.0415,.05,.02,.002,.0005)

# --- 6. what moves: yokes, four throttles, flap and brake levers, trim wheels, gear lever
for s,n in() if AB else ((-1,'L'),(1,'R')):
 C=V((s*SEAT,-1.18,-.76));frame('Yoke'+n,C,weight=1.2,tf=M.Translation(C))
 rod(EDGE,(0,-.02,0),(0,.035,.0),.07,.05,24);tube(BLACK,[(0,0,0),(0,.3,.005),(0,.54,.02),(0,.62,.045),(0,.645,.1)],lambda t:.031-.004*t,20,8);rod(EDGE,(0,.58,.032),(0,.6,.037),.034,.034,20)
 WC=C+V((0,.655,.125));frame('Wheel'+n,WC,weight=1.5,tf=M.Translation(WC))
 rod(BLACK,(0,-.006,-.05),(0,-.006,.008),.028,.036,24);box(BLACK,0,-.004,.008,.12,.066,.03,.014,4);box(EDGE,0,.0,.0245,.09,.048,.004,.003);box(CREAM,0,0,.0275,.074,.036,.0015,.0005)
 for i in range(3):box(EDGE,0,.01-.01*i,.0288,.06,.003,.001,0)
 for u in(-1,1):
  tube(BLACK,[(u*.045,-.006,.004),(u*.09,-.02,.004),(u*.135,-.026,.008),(u*.165,-.004,.012),(u*.176,.045,.014),(u*.17,.095,.012),(u*.152,.135,.006)],lambda t:.0155+.0025*m.sin(t*pi),16,8,flat=.86)
  tube(LEATHER,[(u*.1705,.012,.0128),(u*.176,.045,.014),(u*.1722,.085,.0125),(u*.163,.115,.0095)],lambda t:.0185+.0012*m.cos(t*30),16,8,flat=.88)
  box(BLACK,u*.15,.136,.008,.04,.034,.036,.012,4);rod(RED if u<0 else CREAM,(u*.156,.138,.022),(u*.156,.138,.033),.0062,.005,12);box(EDGE,u*.14,.146,.028,.008,.014,.012,.002)
for i,x in enumerate(TH):
 C=V((x,-.79,-.41));frame('Thr%d'%(i+1),C,weight=1.4,tf=M.Translation(C));box(STEEL,0,.12,0,.006,.13,.018,.002);tube(BLACK,[(-.0185,.198,0),(.0185,.198,0)],.0175,20,1);rod(CREAM,(-.0195,.198,0),(-.0165,.198,0),.0135,n=18);rod(CREAM,(.0165,.198,0),(.0195,.198,0),.0135,n=18);box(EDGE,0,.168,.012,.012,.03,.012,.004)
C=V((.128,-.79,-.41));frame('FlapLever',C,tf=M.Translation(C));box(STEEL,0,.11,0,.006,.12,.016,.002);box(CREAM,0,.178,0,.034,.02,.044,.007,4)
C=V((-.128,-.79,-.41));frame('BrakeLever',C,tf=M.Translation(C));box(STEEL,0,.11,0,.006,.12,.016,.002);rod(BLACK,(0,.165,0),(0,.19,0),.013,.015,18)
for s,n in() if AB else ((-1,'L'),(1,'R')):
 C=V((s*.212,-.8,-.4));frame('Trim'+n,C,weight=1.2,tf=M.Translation(C));rod(BLACK,(-.011,0,0),(.011,0,0),.112,.112,48,.05)
 for i in range(24):
  a=2*pi*i/24;box(EDGE,0,.112*m.cos(a),.112*m.sin(a),.02,.004,.008,.001,rot=(a,0,0))
 for i in range(8):
  a=2*pi*i/8;box(CREAM,s*.0112,.09*m.cos(a),.09*m.sin(a),.0015,.02,.006 if i else .02,0,rot=(a,0,0))
GX=.262 if AB else .232
C=PT@V((GX,0,.004));frame('GearLever',C,weight=1.4,tf=PT@M.Translation((GX,0,.004)));rod(STEEL,(0,0,-.004),(0,0,.045),.0058);rod(CREAM,(-.0085,0,.052),(.0085,0,.052),.0195,n=26,ch=.3);rod(EDGE,(-.0095,0,.052),(.0095,0,.052),.0085,n=16)

# --- join, unwrap with a density per part, pack two pictures ----------------------
def only(obs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 bpy.context.view_layer.objects.active=obs[0]
# Only the pilot in the left seat looks at this: faces turned away from that head are dropped.
EYES=[B((x,y,z)) for x in(-.68,-.38) for y in(-.1,.1) for z in(-.12,.12)]
for (node,w),obs in parts.items():
 if atlas[node]=='B' and node!='Desk':continue
 for o in obs:
  bm=bmesh.new();bm.from_mesh(o.data);gone=[f for f in bm.faces if all(f.normal.dot(e-f.calc_center_median())<0 for e in EYES)]
  bmesh.ops.delete(bm,geom=gone,context='FACES');bm.to_mesh(o.data);bm.free()
nodes={}
for (node,w),obs in parts.items():
 only(obs)
 if len(obs)>1:bpy.ops.object.join()
 o=bpy.context.view_layer.objects.active;o.data.uv_layers.active=o.data.uv_layers['UV']
 if w:
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=m.radians(66),island_margin=0,correct_aspect=False);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
  me=o.data;uv=np.empty(len(me.loops)*2);L=me.uv_layers['UV'].data;L.foreach_get('uv',uv);uv=uv.reshape(-1,2);A=U=0
  for p in me.polygons:
   A+=p.area;q=uv[p.loop_start:p.loop_start+p.loop_total];U+=abs(np.dot(q[:,0],np.roll(q[:,1],-1))-np.dot(q[:,1],np.roll(q[:,0],-1)))/2
  uv*=w*m.sqrt(A/U);L.foreach_set('uv',uv.ravel())
 nodes.setdefault(node,[]).append(o)
sets={'A':[],'B':[]}
for node,obs in nodes.items():
 only(obs)
 if len(obs)>1:bpy.ops.object.join()
 o=bpy.context.view_layer.objects.active;o.name=o.data.name=node;p=B(pivots[node]);o.data.transform(M.Translation(-p));o.location=p;nodes[node]=o;sets[atlas[node]].append(o)
SIZE={'A':1024,'B':2048};pics={}
for k,obs in sets.items():
 only(obs)
 for o in obs: # bare steel has no picture
  st=[i for i,x in enumerate(o.data.materials) if x==STEEL];L=o.data.uv_layers['UV'].data
  for x in o.data.vertices:x.select=False
  for x in o.data.edges:x.select=False
  for p in o.data.polygons:
   p.select=p.material_index not in st
   if not p.select:
    for i in p.loop_indices:L[i].uv=(0,0)
 sc.tool_settings.mesh_select_mode=(False,False,True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0012 if k=='B' else .003,shape_method='AABB');bpy.ops.object.mode_set(mode='OBJECT')
 im=pics[k]=bpy.data.images.new('pit'+k,SIZE[k],SIZE[k])
 for o in obs:
  for mt in o.data.materials:
   n=mt.node_tree.nodes;t=n.get('bake') or n.new('ShaderNodeTexImage');t.name='bake';t.image=im;n.active=t
 # --- light: sky through the windows, a little bounce from the roof lamps
 if k=='A':
  wd=sc.world=bpy.data.worlds.new('w');wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.86,.93,1,1);wd.node_tree.nodes['Background'].inputs[1].default_value=3.2
  for loc,rot,size,e in(((0,-.3,.5),(0,0,0),.9,5),((0,.72,-.44),(1.25,0,0),1.5,2.6)):
   L=bpy.data.lights.new('l','AREA');L.size=size;L.energy=e;L.color=(1,.95,.86);o=bpy.data.objects.new('l',L);o.location=loc;o.rotation_euler=rot;sc.collection.objects.link(o)
 sc.cycles.samples=SPP;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=5;sc.render.bake.margin=5
 only(obs)
 bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'},uv_layer='UV')
 a=np.empty(SIZE[k]**2*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(SIZE[k],SIZE[k],4)[::-1,:,:3];print(k,'mean',a.mean(),np.percentile(a,99))
 g=1-np.exp(-a*1.25);g=np.where(g>.0031308,1.055*np.maximum(g,1e-6)**(1/2.4)-.055,g*12.92);Image.fromarray(clean(np.clip(g,0,1)*255,4 if k=='A' else 2,16 if k=='A' else 11)).save(root/'konya'/(OUT+k+'.webp'),quality=88,method=6)
for k,obs in sets.items():
 q=bpy.data.materials.new('Pit'+k);q.use_nodes=True
 for o in obs:
  st=[i for i,x in enumerate(o.data.materials) if x==STEEL];idx=[1 if p.material_index in st else 0 for p in o.data.polygons];o.data.materials.clear();o.data.materials.append(q);o.data.materials.append(STEEL)
  for p,i in zip(o.data.polygons,idx):p.material_index=i
  o.data.uv_layers.remove(o.data.uv_layers['img'])
for n in '' if AB else 'LR':
 c,p=nodes['Wheel'+n],nodes['Yoke'+n];loc=c.location-p.location;c.parent=p;c.location=loc
for o in list(bpy.data.objects):
 if o.type!='MESH':bpy.data.objects.remove(o)
print('TRI',sum(len(p.vertices)-2 for o in nodes.values() for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(root/'konya'/(OUT+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_materials='EXPORT')
