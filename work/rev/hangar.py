"""Blender 4.3. Menüdeki 3B hangar: konya/hangar.glb ve zemin ışık haritaları.

`blender -b -P hangar.py` duvarları köşe rengine, zemini her uçak için ayrı
ışık haritasına pişirir. Biçim ve gri tonlar eski sabit hangar görselindendir.
"""
import bpy as b,math as m,sys,json
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
QUICK='quick' in sys.argv
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.max_bounces=5;s.cycles.use_denoising=True
s.world=b.data.worlds.new('Daylight');s.world.color=(.17,.19,.22)
W,D,H=30,23,13.2   # half width, half depth, height
def mat(n,c,l=0,r=.7):
 a=b.data.materials.new(n);a.use_nodes=True;p=a.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(c,c,c,1);p.inputs['Roughness'].default_value=r;p.inputs['Specular IOR Level'].default_value=.2
 if l:p.inputs['Emission Color'].default_value=(.93,.96,1,1);p.inputs['Emission Strength'].default_value=l
 return a
wall=mat('wall',.10);beam=mat('beam',.062);deep=mat('deep',.022);pale=mat('pale',.5);metal=mat('metal',.24)
glass=mat('glass',.7,3.6);strip=mat('strip',1,14);floor=mat('floor',.30)
cells={}
def box(a,p,size,rz=0,ry=0,step=None):
 """Subdivided box so that baked light has enough vertices."""
 step=step or 1.1
 key=(a.name,tuple(round(q,3) for q in size))
 if key not in cells:
  v=[];f=[]
  n=[max(1,min(26,round(q/step))) if q>.5 else 1 for q in size]
  for ax in range(3):
   u,w=(ax+1)%3,(ax+2)%3
   for sg in (-1,1):
    o=len(v)
    for i in range(n[u]+1):
     for j in range(n[w]+1):
      q=[0,0,0];q[ax]=sg*size[ax]/2;q[u]=size[u]*(i/n[u]-.5);q[w]=size[w]*(j/n[w]-.5);v.append(q)
    for i in range(n[u]):
     for j in range(n[w]):
      k=o+i*(n[w]+1)+j;g=(k,k+n[w]+1,k+n[w]+2,k+1);f.append(g if sg>0 else g[::-1])
  me=b.data.meshes.new('box');me.from_pydata(v,[],f);me.materials.append(a);cells[key]=me
 o=b.data.objects.new('part',cells[key]);b.context.collection.objects.link(o);o.location=p;o.rotation_euler=(0,ry,rz);return o
def bar(a,p,q,r):
 v=Vector(q)-Vector(p);o=box(a,Vector(p)+v*.5,(r,r,round(v.length,2)),step=1.3);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
# Long side walls: dark cladding, columns, workshop doors and clerestory glazing.
for k in (-1,1):
 y=k*D
 box(wall,(0,y+k*.15,3.3),(2*W,.3,6.6));box(deep,(0,y+k*.4,H/2),(2*W,.2,H))
 box(glass,(0,y+k*.12,9.4),(2*W,.06,4.6),step=2)
 for i in range(int(2*W/1.25)+1):box(deep,(-W+i*1.25,y-k*.02,9.4),(.07,.1,4.7))
 for j in range(6):box(deep,(0,y-k*.03,7.35+j*.86),(2*W,.1,.05))
 for j in range(5):box(beam,(0,y-k*(.12+j*.05),6.86-j*.11),(2*W,.1,.07))
 for i in range(-7,8):
  x=i*4;box(beam,(x,y-k*.55,H/2-.3),(.36,.9,H-.6),step=.8);box(deep,(x,y-k*1.02,H/2-.3),(.5,.1,H-.6),step=.8)
  if i==7:continue
  box(beam,(x+2,y-k*.12,1.3),(1.55,.24,2.6),step=.5);box(strip,(x+2,y-k*.3,2.86),(1.15,.13,.06))
  for j in range(5):box(pale,(x+.32 if i%2 else x-.32,y-k*1.09,.32+j*.3),(.3,.03,.15),ry=.42)
# End walls: full height glazed doors.
for k in (-1,1):
 x=k*W;box(glass,(x+k*.2,0,6.4),(.06,2*D,12.8),step=2)
 for i in range(int(2*D/1.45)+1):box(beam,(x,-D+i*1.45,6.4),(.2,.12,12.8),step=1.2)
 for i in range(11):box(beam,(x,0,.1+i*1.28),(.2,2*D,.09))
 for i in range(-2,3):box(deep,(x-k*.1,i*9,6.4),(.35,.42,12.8))
# Roof, trusses and light rows
box(deep,(0,0,H+.2),(2*W+1,2*D+1,.3),step=2.4)
for i in range(-7,8):
 x=i*4
 for z in (10.7,H-.2):box(beam,(x,0,z),(.24,2*D,.22),step=1.3)
 for j in range(-7,8):bar(beam,(x,3*j,10.7),(x,3*j+(-1)**j*3 if abs(j)<7 else 3*j,H-.2),.13)
for y in (-18,-12,-6,0,6,12,18):
 box(beam,(0,y,H-.3),(2*W,.16,.18),step=1.3)
 for i in range(-7,7):
  box(deep,(i*4+2,y,10.24),(2.7,.5,.2));box(strip,(i*4+2,y,10.12),(2.5,.36,.05))
# Tool cabinets behind the aircraft
for i in range(5):
 x=5+i*1.65;box(beam,(x,-20.6,.86),(1.55,.9,1.72),step=.5)
 for j in range(7):box(metal,(x,-20.13,.28+j*.2),(1.34,.05,.03))
 x=-14+i*1.65;box(beam,(x,20.6,.86),(1.55,.9,1.72),step=.5)
 for j in range(7):box(metal,(x,20.13,.28+j*.2),(1.34,.05,.03))
def light(p,t,power,r):
 l=b.data.lights.new('fill','AREA');l.energy=power;l.shape='DISK';l.size=r;o=b.data.objects.new('fill',l);b.context.collection.objects.link(o)
 o.location=p;o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
light((2,0,10),(0,0,0),2600,11);light((-15,9,9),(-3,0,0),1500,7);light((15,-9,9),(3,0,0),1500,7)
room=[o for o in s.objects if o.type=='MESH']
b.ops.mesh.primitive_plane_add(size=1,location=(0,0,0));ground=b.context.object;ground.scale=(2*W,2*D,1);ground.data.materials.append(floor)
# Join the room and bake into vertex colours.
b.ops.object.select_all(action='DESELECT')
for o in room:o.select_set(True)
b.context.view_layer.objects.active=room[0];b.ops.object.make_single_user(object=True,obdata=True);b.ops.object.join();hall=b.context.object;hall.name='Hall'
hall.data.color_attributes.new('Light','FLOAT_COLOR','POINT');hall.data.color_attributes.active_color_index=0;hall.data.color_attributes.render_color_index=0
s.cycles.samples=24 if QUICK else 300
s.render.bake.target='VERTEX_COLORS';b.ops.object.bake(type='COMBINED',target='VERTEX_COLORS')
data=[tuple(c.color) for c in hall.data.color_attributes['Light'].data]
top=max(max(c[:3]) for c in data);print('verts',len(data),'max',top,flush=True)
# Emitters exceed 1. Store with a square-root curve and one scale factor.
SCALE=4.
hall.data.color_attributes.remove(hall.data.color_attributes['Light'])
at=hall.data.color_attributes.new('Color','FLOAT_COLOR','POINT')
for c,q in zip(data,at.data):q.color=tuple(min(1,m.sqrt(max(0,v)/SCALE)) for v in c[:3])+(1,)
plain=b.data.materials.new('Hall');hall.data.materials.clear();hall.data.materials.append(plain)
for p in hall.data.polygons:p.material_index=0
b.ops.object.select_all(action='DESELECT');hall.select_set(True)
b.ops.export_scene.gltf(filepath=str(root/'konya/hangar.glb'),export_format='GLB',use_selection=True,export_normals=False,export_materials='PLACEHOLDER',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
# Restore the lit room for the floor pass: emission from vertex colour.
plain.use_nodes=True;nt=plain.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color'
g=nt.nodes.new('ShaderNodeVectorMath');g.operation='MULTIPLY';nt.links.new(a.outputs[0],g.inputs[0]);nt.links.new(a.outputs[0],g.inputs[1]);nt.links.new(g.outputs[0],e.inputs[0]);e.inputs[1].default_value=SCALE
nt.links.new(e.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
hall.visible_camera=False
c=b.data.cameras.new('top');c.type='ORTHO';c.ortho_scale=2*W;cam=b.data.objects.new('top',c);b.context.collection.objects.link(cam);cam.location=(0,0,10);s.camera=cam
s.render.resolution_x=1600;s.render.resolution_y=round(1600*D/W);s.view_settings.view_transform='Standard'
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=93;s.cycles.samples=16 if QUICK else 36
p=floor.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(.8,.8,.8,1);p.inputs['Specular IOR Level'].default_value=0;p.inputs['Roughness'].default_value=1
s.view_settings.exposure=-.6
for kind in ('jet','phantom'):
 known=set(s.objects)
 b.ops.import_scene.gltf(filepath=str(root/'konya'/(kind+'.glb')))
 b.ops.import_scene.gltf(filepath=str(root/'konya/arsenal.glb'))
 fresh=[o for o in s.objects if o not in known]
 def tree(o):return [o,*o.children_recursive]
 for o in fresh:
  o.visible_camera=False
  if 'CHUTE' in o.name.upper() or o.name.startswith('Load_') and o.name.split('.')[0]!='Load_'+kind:
   for q in tree(o):q.hide_render=True
 s.render.filepath=str(root/'konya'/('floor-'+kind+'.jpg'));b.ops.render.render(write_still=True)
 for o in fresh:b.data.objects.remove(o)
