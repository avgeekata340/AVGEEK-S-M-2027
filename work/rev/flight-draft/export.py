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
bpy.ops.export_scene.gltf(filepath=str(here/'plane.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='SCENE',export_frame_step=3,export_extras=True,export_cameras=False,export_lights=False,export_image_format='AUTO',export_texcoords=True,export_normals=True)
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
