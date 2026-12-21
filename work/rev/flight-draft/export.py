from pathlib import Path
import os,bpy,collections
here=Path(__file__).resolve().parent
exec(compile((here/'model.py').read_text(),'model.py','exec'))
sc.frame_set(1)
# Keep control-surface transforms isolated while combining meshes.
for o in sc.objects:
 if o.type=='CURVE' and o.data.bevel_depth<.004:
  o.data.bevel_resolution=0
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
src=[o for o in sc.objects if o.type in {'CURVE','MESH'}]
bpy.context.view_layer.objects.active=src[0]
for o in src:o.select_set(True)
bpy.ops.object.convert(target='MESH')
bpy.ops.object.select_all(action='DESELECT')
ids=collections.defaultdict(list)
for o in list(sc.objects):
 if o.type=='MESH':
  ids[(o.users_collection[0].name,o.data.materials[0].name,o.parent)].append(o)
for (key,mat,parent),objs in ids.items():
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 if len(objs)>1:bpy.ops.object.join()
 objs[0].name=(parent.name if parent else (key if key.startswith('05_') else key[:2]))+' | '+mat
 objs[0].select_set(False)
print('MESHES',len(ids),sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH'))
assert len(hinges)==11 and all(len(o.children) for o in hinges.values())
# Bake short-range contact occlusion into the flight mesh. Use two sets of
# occluders, so the deployed wheels cannot leave a permanent stain on the skin.
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from math import sin,cos,sqrt
def bake_contacts():
 parts=[o for o in sc.objects if o.type=='MESH' and not o.name.startswith('DRAG_CHUTE')
        and not any(token in o.name for token in ('Panel ','polikarbonat','Optik','Kırmızı','Yeşil'))]
 def build(parts):
  verts=[];faces=[]
  for o in parts:
   start=len(verts)
   verts.extend(v.co.copy() for v in o.data.vertices)
   faces.extend(tuple(i+start for i in p.vertices) for p in o.data.polygons)
  return BVHTree.FromPolygons(verts,faces)
 hull=build([o for o in parts if not o.name.startswith('05_')])
 assembly=build(parts)
 # A low-discrepancy sphere shared by adjacent vertices keeps large smooth
 # panels stable. Ignore grazing directions and attenuate distant occluders.
 rays=[]
 for i in range(36):
  z=(i+.5)/18-1;r=sqrt(1-z*z)
  rays.append(Vector((r*cos(i*2.39996323),r*sin(i*2.39996323),z)))
 for o in parts:
  gear=o.name.startswith('05_')
  tree=assembly if gear else hull
  reach=.34 if gear else .51
  if not gear and not any(k in o.name for k in ('88-0021','Gece siyahı','Radom','Titanyum','Isı kalkanı','Grafit')):continue
  me=o.data
  ac=me.color_attributes.new(name='Contact',type='BYTE_COLOR',domain='POINT')
  shades=[]
  for v in me.vertices:
   n=v.normal
   origin=v.co+n*(.0024 if gear else .005)
   base=total=0.
   for d in rays:
    w=n.dot(d)
    if w<=.09:continue
    base+=w
    dist=tree.ray_cast(origin,d,reach)[3]
    if dist is not None:total+=w*(1-dist/reach)**2
   val=1-(.78 if gear else .54)*total/max(.01,base)
   shades.append(val)
  # Smooth over the mesh graph without bleeding through separate skins.
  sums=shades.copy();amount=[1]*len(shades)
  for edge in me.edges:
   a,b=edge.vertices
   sums[a]+=shades[b];sums[b]+=shades[a];amount[a]+=1;amount[b]+=1
  cols=[]
  for i,s in enumerate(shades):
   c=s*.52+.48*sums[i]/amount[i]
   cols.extend((c,c,c,1.))
  ac.data.foreach_set('color',cols)
  me.color_attributes.active_color=ac
bake_contacts()
bpy.ops.export_scene.gltf(export_vertex_color='ACTIVE',filepath=str(here/'plane.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='SCENE',export_frame_step=3,export_extras=True,export_cameras=False,export_lights=False,export_image_format='AUTO',export_texcoords=True,export_normals=True)
# A single synchronized demonstration clip for generic GLB players, including
# those that play only their first take.
import struct,json
def join_clips(p):
 buf=p.read_bytes()
 length=struct.unpack_from('<I',buf,12)[0]
 doc=json.loads(buf[20:20+length]);tail=buf[20+length:]
 take={'name':'Kumanda yüzeyleri','channels':[],'samplers':[]}
 for clip in doc['animations']:
  # Blender may generate extra child translations from precision loss
  # when the packed parachute scale is near zero. Its rig is rigid.
  if all(c['target']['path']=='translation' and doc['nodes'][c['target']['node']]['name'].startswith('DRAG_CHUTE |') for c in clip['channels']):continue
  for channel in clip['channels']:
   channel['sampler']+=len(take['samplers'])
   take['channels'].append(channel)
  take['samplers'].extend(clip['samplers'])
 assert len(take['channels'])==12
 doc['animations']=[take]
 root=next(n for n in doc['nodes'] if n.get('name')=='DRAG_CHUTE')
 for i in root['children']:doc['nodes'][i]['translation']=[-x for x in root['translation']]
 chunk=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
 chunk+=b' '*((-len(chunk))%4)
 p.write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(chunk)+len(tail),len(chunk),b'JSON')+chunk+tail)
join_clips(here/'plane.glb')
