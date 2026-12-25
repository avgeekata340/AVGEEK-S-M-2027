import bpy as b, math as m, sys,random
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2];kind=sys.argv[-1];solo=kind=='jet'
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=14;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.cycles.use_adaptive_sampling=True
s.render.resolution_x=1680;s.render.resolution_y=945;s.render.resolution_percentage=100
s.world=b.data.worlds.new('Daylight');s.world.color=(.17,.19,.22)
b.ops.import_scene.gltf(filepath=str(root/'konya'/(kind+'.glb')))
for o in list(s.objects):
 if o.parent==None and solo:o.scale*=1.19;o.location*=1.19
 if "CHUTE" in o.name.upper():
  for node in [o,*o.children_recursive]:node.hide_render=True
print([(o.name,tuple(round(i,1) for i in o.dimensions)) for o in s.objects if o.parent==None][:12],flush=True)
def mat(c,r=.4,l=0):
 a=b.data.materials.new('finish');a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(c,c,c,1);p.inputs['Roughness'].default_value=r
 if l:p.inputs['Emission Color'].default_value=(.88,.93,1,1);p.inputs['Emission Strength'].default_value=l
 return a
floor=mat(.175,.26);d=mat(.019);beam=mat(.059);w=mat(.57);glass=mat(.63,.21,4);strip=mat(1,.15,18);rubber=mat(.007);steel=mat(.27,.28)
nodes=floor.node_tree.nodes;link=floor.node_tree.links.new
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=11;noise.inputs['Detail'].default_value=7
link(nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs[0]);bs=nodes.get('Principled BSDF')
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.025;link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
def obj(o,a):
 b.context.collection.objects.link(o);o.data.materials.append(a);return o
cache={}
def box(a,p,size,angle=0):
 if a not in cache:
  b.ops.mesh.primitive_cube_add(size=1);o=b.context.object;o.data.materials.append(a);cache[a]=o.data
 else:o=b.data.objects.new('girder',cache[a]);b.context.collection.objects.link(o)
 o.location=p;o.scale=size;o.rotation_euler.z=angle;return o
def bar(a,p,q,r):
 v=Vector(q)-Vector(p);o=box(a,Vector(p)+v*.5,(r,r,v.length));o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def light(p,t,power,r):
 b.ops.object.light_add(type='AREA',location=p);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=r;o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
box(floor,(0,0,-.15),(100,100,.29))
for i in range(-9,10):
 box(beam,(i*4,0,-.005),( .017,50,.003));box(beam,(0,i*4,-.005),(54,.017,.003))
for i in range(128):
 t=i*m.pi/64
 box(w,(10.7*m.cos(t),10.7*m.sin(t),-.002),(.097,.532,.002),t)
for k in [-1,1]:
 box(w,(0,11.8*k,-.002),(42,.09,.002))
 for i in range(-24,24):box(d if i%2 else steel,(i,12.2*k,-.003),(.75,.48,.002),-.25*k)
 if k==1:continue
 box(d,(0,15*k,7),(54,.25,14));box(beam,(0,k*14.8,3.3),(54,.2,6.6));box(glass,(0,k*14.68,8.55),(54,.04,2.68))
 for i in range(-26,27):box(d,(i,k*14.6,8.5),(.068,.1,3))
 for i in range(-3,4):box(beam,(0,k*14.57,8.5+i*.46),(54,.12,.047))
 for j in range(6):box(beam,(0,k*(14.54-j*.12),6.68),(50,.08,.18))
 for i in range(-6,7):
  x=i*4;box(beam,(x,14*k,6),(.34,.74,12));box(d,(x,13.56*k,6),(.45,.1,12))
  box(beam,(x+1.92,14.5*k,1.23),(1.5,.34,2.46));box(strip,(x+1.94,14.3*k,2.57),(1.12,.18,.056))
  for j in range(6):box(w,(x,13.46*k,.26+j*.26),(.38,.08,.128)).rotation_euler.y=.35
box(d,(0,0,12.8),(54,31,.3))
for i in range(-6,7):
 x=i*4
 for z in [10.1,12.42]:box(beam,(x,0,z),(.25,30,.23))
 for j in range(-7,8):bar(beam,(x,2*j,10.1),(x,2*j+(-1)**j*2,12.4),.135)
 for y in [-10,-5,0,5,10]:
  box(d,(x,y,9.68),(2.8,.52,.23));box(strip,(x,y,9.55),(2.7,.43,.06))
for k in [-1,1]:
 box(glass,(k*25,0,6),(.4,32,14))
 for i in range(-7,8):box(beam,(k*24,i*2,6),(.25,.17,14))
 for i in range(14):box(beam,(k*24,0,i),(.25,32,.084))
# service carts and display models
def trolley(x,y,z,tank=False):
 box(beam,(x,y,z),(2.64,.64,.13))
 for k in [-1,1]:
  for j in [-1,1]:
   b.ops.mesh.primitive_cylinder_add(vertices=16,radius=.17,depth=.126,rotation=(m.pi/2,0,0),location=(x+k,y+j*.38,.17));b.context.object.data.materials.append(rubber)
   box(steel,(x+k,y+j*.19,.485),(.084,.08,.33))
 if tank:
  b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=(x,y,.84));o=b.context.object;o.scale=(2.17,.335,.335);o.data.materials.append(steel)
 else:
  b.ops.mesh.primitive_cylinder_add(vertices=24,radius=.146,depth=2.76,rotation=(0,m.pi/2,0),location=(x,y,.72));b.context.object.data.materials.append(w)
  b.ops.mesh.primitive_cone_add(vertices=24,radius1=.146,radius2=.01,depth=.7,rotation=(0,-m.pi/2,0),location=(x-1.73,y,.72));b.context.object.data.materials.append(d)
  for t in [0,m.pi/2]:box(steel,(x+1,y,.72),(.49,.042,.9)).rotation_euler.x=t
for x,y in [(6,7.3),(7.5,5.6),(-5,-6.4),(-4,-7.9),(11,-8),(11,-9.5)]:trolley(x,y,.36,y in [5.6,-6.9])
for i in range(4):
 x=5+i*1.6;box(beam,(x,-11,.83),(1.5,.89,1.66))
 for j in range(7):box(steel,(x,-10.53,.28+j*.19),(1.3,.05,.022))
for i in range(2):
 p=(10+i*5,-9,6);light(p,(p[0],-13,0),530,2)
light((3,2,10),(0,0,0),3800,8);light((-8,7,7),(-4,0,2),2400,5);light((5,-11,7),(0,0,2),6100,7);light((17,1,9),(3,0,0),3400,5)
b.ops.object.light_add(type='SUN');o=b.context.object;o.data.energy=3.5;o.data.angle=.045;o.rotation_euler=Vector((-.65,1,-.58)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(-16.6,21.2,8.65));c=s.camera=b.context.object;c.rotation_euler=(Vector((0,0,1.81))-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=38
s.view_settings.exposure=-.75
s.cycles.sample_clamp_indirect=1.5
s.cycles.sample_clamp_direct=5.5
s.cycles.max_bounces=2
s.cycles.samples=10 if solo else 12
s.use_nodes=True
s.view_layers[0].use_pass_diffuse_color=True
nt=s.node_tree;src=nt.nodes.get("Render Layers")
flt=nt.nodes.new("CompositorNodeBilateralblur");flt.iterations=1;flt.sigma_color=.098;flt.sigma_space=3.15 if solo else 2.25
nt.links.new(src.outputs['Image'],flt.inputs[0]);nt.links.new(src.outputs['DiffCol'],flt.inputs[1]);nt.links.new(flt.outputs[0],nt.nodes.get("Composite").inputs[0])
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=95;s.render.filepath=str(root/'konya'/('bay-'+kind+'.jpg'));b.ops.render.render(write_still=True)
