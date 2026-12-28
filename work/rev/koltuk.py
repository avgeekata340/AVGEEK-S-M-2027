"""Ejection seat and pilot (Blender): konya/koltuk.glb. Nodes: Seat, Seated, Hanging, Lid.
x right, y forward, z up, metres; the origin is the pilot's hip point.
Run: python koltuk.py, then paketle.py koltuk"""
import bpy,bmesh,math as m
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parents[2];bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,met=0,rough=.8,alpha=1):
 k=bpy.data.materials.new(n);k.use_nodes=True;b=k.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[(x/255)**2.2 for x in c],1);b.inputs['Metallic'].default_value=met;b.inputs['Roughness'].default_value=rough
 if alpha<1:b.inputs['Alpha'].default_value=alpha;k.blend_method='BLEND'
 return k
SUIT=mat('Suit',(122,130,102));GSUIT=mat('GSuit',(98,105,82));VEST=mat('Vest',(80,86,68));BOOT=mat('Boot',(24,23,22),0,.55);GLOVE=mat('Glove',(104,110,88));HELMET=mat('Helmet',(150,154,156),0,.42);VISOR=mat('Visor',(12,13,16),.3,.08);MASK=mat('Mask',(38,41,40),0,.6);WEB=mat('Web',(124,126,112));STEEL=mat('Steel',(150,152,154),.8,.35)
FRAME=mat('Frame',(58,61,64),.4,.5);PAD=mat('Pad',(74,78,62),0,.95);YELLOW=mat('Yellow',(226,180,24),0,.6);BLACK=mat('Black',(20,20,21),0,.7);GLASS=mat('Lid',(150,120,60),.2,.08,.45)
sc=bpy.context.scene;col=sc.collection
def new(name,verts,faces,mt,edges=()):
 d=bpy.data.meshes.new(name);d.from_pydata(verts,edges,faces);d.update();o=bpy.data.objects.new(name,d);col.objects.link(o);
 if mt:d.materials.append(mt)
 return o
def bake(o):
 dg=bpy.context.evaluated_depsgraph_get();d=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=d;return o
def smooth(o,ang=50):
 for p in o.data.polygons:p.use_smooth=True
 return o
def skin(name,chains,mats,sub=2):
 "chains: list of [(point,radius x,radius y)]; equal points are shared"
 pts=[];ed=[];rad=[]
 def at(p,r):
  for i,q in enumerate(pts):
   if (V(q)-V(p)).length<1e-5:return i
  pts.append(p);rad.append(r);return len(pts)-1
 for c in chains:
  ids=[at(p,r) for p,r in c];ed+=list(zip(ids,ids[1:]))
 o=new(name,pts,[],None,ed);bpy.context.view_layer.objects.active=o;o.select_set(True);o.modifiers.new('S','SKIN');s=o.data.skin_vertices[0].data
 for i,r in enumerate(rad):s[i].radius=r if isinstance(r,tuple) else (r,r)
 s[0].use_root=True;q=o.modifiers.new('U','SUBSURF');q.levels=q.render_levels=sub;bake(o);smooth(o);o.data.materials.clear()
 for k in mats:o.data.materials.append(k[0])
 for p in o.data.polygons:
  best=0
  for i,(k,test) in enumerate(mats):
   if test(p.center):best=i
  p.material_index=best
 return o
def box(name,mt,c,s,rot=(0,0,0),b=.012):
 x,y,z=[k/2 for k in s];o=new(name,[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],mt);o.location=c;o.rotation_euler=rot
 q=o.modifiers.new('B','BEVEL');q.width=min(b,min(s)*.45);q.segments=3;bake(o);smooth(o);w=o.modifiers.new('W','WEIGHTED_NORMAL');bake(o);return o
def tube(name,mt,pts,r,n=10,closed=False):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;c.resolution_u=4;s=c.splines.new('NURBS' if len(pts)>2 else 'POLY');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.use_cyclic_u=closed
 for q,p in zip(s.points,pts):q.co=(*p,1)
 if len(pts)>2:s.order_u=3
 c.use_fill_caps=True;o=bpy.data.objects.new(name,c);col.objects.link(o);d=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);o=bpy.data.objects.new(name,d);col.objects.link(o);d.materials.clear();d.materials.append(mt);return smooth(o)
def ball(name,mt,c,s,seg=28,keep=None,rot=(0,0,0)):
 bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg*2//3,radius=1)
 if keep:bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f.calc_center_median())],context='FACES')
 d=bpy.data.meshes.new(name);bm.to_mesh(d);bm.free();d.materials.append(mt);o=bpy.data.objects.new(name,d);col.objects.link(o);o.location=c;o.scale=s;o.rotation_euler=rot;return smooth(o)
def join(name,os):
 bpy.ops.object.select_all(action='DESELECT')
 for o in os:o.select_set(True)
 bpy.context.view_layer.objects.active=os[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();o=os[0];o.name=o.data.name=name;return o
# --- the head: helmet, dark visor, mask with its hose
def head(c,tilt,chest):
 x,y,z=c;R=lambda p:tuple(V(c)+V((p[0],p[1]*m.cos(tilt)-p[2]*m.sin(tilt),p[1]*m.sin(tilt)+p[2]*m.cos(tilt))))
 o=[ball('H',HELMET,R((0,0,.02)),(.128,.152,.146),32,lambda p:not(p.y>.42 and p.z<-.1) and p.z>-.86,(tilt,0,0)),
  ball('H',MASK,R((0,.01,-.02)),(.112,.13,.135),24,None,(tilt,0,0)),
  ball('H',VISOR,R((0,.018,.028)),(.128,.146,.12),32,lambda p:p.y>.32 and -.32<p.z<.62,(tilt,0,0)),
  ball('H',MASK,R((0,.125,-.075)),(.052,.062,.06),20,None,(tilt,0,0))]
 for s in(-1,1):o+=[ball('H',HELMET,R((s*.118,-.005,-.045)),(.028,.055,.066),16,None,(tilt,0,0))]
 o+=[tube('H',MASK,[R((.0,.165,-.1)),R((.03,.19,-.19)),(chest[0]+.05,chest[1]+.07,chest[2]+.05),chest],.019)]
 return o
def harness(front,up):
 o=[]
 for s in(-1,1):o+=[tube('W',WEB,[tuple(V(p)*1) for p in front(s)],.013)]
 return o
near=lambda p,q:(p-V(q)).length
# --- sitting: back against the seat, hands on the handle between the legs
S=[((0,.0,.02),(.15,.115)),((0,-.015,.2),(.15,.115)),((0,-.02,.38),(.185,.125)),((0,-.01,.5),(.14,.1)),((0,.0,.585),(.062,.066))]
chains=[S]
for s in(-1,1):
 chains+=[[S[0],((s*.1,.12,.0),.092),((s*.115,.32,.045),.084),((s*.12,.48,.06),.068),((s*.12,.54,-.08),.064),((s*.118,.53,-.27),.055),((s*.118,.51,-.42),.048),((s*.12,.55,-.475),.045),((s*.125,.68,-.485),.036)],
  [S[2],((s*.2,-.01,.45),.072),((s*.235,.06,.31),.056),((s*.235,.15,.2),.047),((s*.14,.25,.15),.039),((s*.05,.3,.13),.042),((s*.02,.3,.1),.034)]]
seated=skin('Seated',chains,[(SUIT,lambda p:True),(GSUIT,lambda p:p.y>.16 and p.z<.17 and p.z>-.3 and abs(p.x)>.05 and not(p.y<.36 and p.z>.09 and abs(p.x)<.17)),(VEST,lambda p:p.z>.12 and p.z<.5 and abs(p.x)<.19 and p.y<.16),(BOOT,lambda p:p.z<-.33),(GLOVE,lambda p:p.z>.05 and p.y>.2 and p.z<.24 and abs(p.x)<.17 and p.z>.095)])
web=lambda s:[(s*.075,-.09,.545),(s*.09,.06,.52),(s*.085,.125,.4),(s*.06,.12,.25),(s*.13,.09,.1)]
join('Seated',[seated,*head((0,.03,.72),0,(.07,.1,.36)),*harness(web,0),box('W',WEB,(0,.122,.36),(.17,.02,.035))])
# --- hanging under the canopy: arms on the risers, legs loose
H=[((0,0,.02),(.145,.11)),((0,.01,.2),(.142,.11)),((0,.015,.38),(.18,.12)),((0,.01,.5),(.135,.1)),((0,.015,.585),(.06,.064))]
chains=[H]
for s in(-1,1):
 chains+=[[H[0],((s*.105,.02,-.07),.09),((s*.13,.09+.04*s,-.28),.082),((s*.14,.13+.05*s,-.44),.066),((s*.145,.05+.05*s,-.6),.062),((s*.15,-.02+.04*s,-.76),.052),((s*.152,-.05+.04*s,-.88),.046),((s*.16,-.02+.04*s,-.935),.043),((s*.175,.08+.04*s,-.985),.035)],
  [H[2],((s*.195,.02,.46),.07),((s*.29,.07,.55),.055),((s*.3,.09,.68),.047),((s*.225,.05,.82),.04),((s*.2,.04,.89),.043),((s*.19,.04,.93),.034)]]
hang=skin('Hanging',chains,[(SUIT,lambda p:True),(GSUIT,lambda p:p.z<-.1 and p.z>-.66),(VEST,lambda p:p.z>.1 and p.z<.5 and abs(p.x)<.19),(BOOT,lambda p:p.z<-.78),(GLOVE,lambda p:p.z>.81 and abs(p.x)>.14)])
web=lambda s:[(s*.2,.03,1.55),(s*.19,.035,.95),(s*.14,.04,.6),(s*.1,.11,.47),(s*.07,.135,.33),(s*.12,.1,.1),(s*.1,-.02,-.08)]
join('Hanging',[hang,*head((0,.045,.72),-.12,(.07,.12,.36)),*harness(web,0),box('W',WEB,(0,.137,.36),(.16,.02,.035)),box('W',PAD,(0,-.03,-.13),(.3,.26,.1),(.2,0,0),.03)])
# --- the seat: side beams, back, cushions, headrest with the parachute box, pitot arms, yellow and black handle
P=[]
for s in(-1,1):
 P+=[box('S',FRAME,(s*.235,-.19,.36),(.045,.12,1.22)),box('S',FRAME,(s*.235,.1,-.08),(.045,.5,.2)),box('S',FRAME,(s*.235,.12,.05),(.05,.36,.05)),box('S',STEEL,(s*.262,-.2,.36),(.012,.05,1.24),b=.004),
  tube('S',STEEL,[(s*.2,-.16,1.0),(s*.27,-.14,1.09),(s*.3,-.05,1.12),(s*.3,.06,1.12)],.011),tube('S',FRAME,[(s*.15,-.24,-.22),(s*.15,-.24,.9)],.034),box('S',YELLOW,(s*.262,.3,.06),(.012,.09,.05),b=.004)]
P+=[box('S',FRAME,(0,-.2,.3),(.44,.05,1.0)),box('S',PAD,(0,-.145,.27),(.36,.075,.6),b=.035),box('S',PAD,(0,.12,-.1),(.4,.46,.1),b=.04),box('S',FRAME,(0,.1,-.2),(.42,.5,.1)),
 box('S',FRAME,(0,-.2,.83),(.4,.2,.34),(.06,0,0),.04),box('S',PAD,(0,-.115,.76),(.27,.09,.22),(.1,0,0),.035),box('S',BLACK,(0,-.2,1.02),(.36,.15,.05),b=.02),
 tube('S',YELLOW,[(-.075,.29,-.05),(-.07,.3,.1),(0,.305,.125),(.07,.3,.1),(.075,.29,-.05)],.014)]
for i in range(4):P.append(tube('S',BLACK,[(-.0725+.006*0,.293,-.03+.04*i),(-.0725,.2935,-.012+.04*i)],.0148))
P+=[tube('S',STEEL,[(s*.07,-.27,-.26),(s*.07,-.27,-.1)],.045) for s in(-1,1)]
join('Seat',P)
# --- the canopy glass that is thrown off, with its frame
U,Vn=28,16;w,l,h=.46,1.25,.62;f=lambda u,v:(w*m.cos(u)*(1-.75*abs(v)**2.6)**.5*1.0,l*v,h*max(0,m.sin(u))**.85*(1-abs(v)**2.4)**.55)
vs=[f(m.pi*i/U,-1+2*j/Vn) for j in range(Vn+1) for i in range(U+1)];fs=[(j*(U+1)+i,j*(U+1)+i+1,(j+1)*(U+1)+i+1,(j+1)*(U+1)+i) for j in range(Vn) for i in range(U)]
lid=smooth(new('Lid',vs,fs,GLASS));rim=[f(0,-1+2*j/20) for j in range(21)]+[f(m.pi,1-2*j/20) for j in range(21)]
join('Lid',[lid,tube('L',FRAME,rim,.028,closed=True)])
if '--foto' in __import__('sys').argv:
 pass
out=root/'konya'/'koltuk.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_apply=True,export_normals=True,export_animations=False)
print('TRI',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects},out.stat().st_size)
