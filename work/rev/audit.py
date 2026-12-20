import bpy,json,struct
from pathlib import Path
s=bpy.context.scene
print('OBJE',len(s.objects))
imgs=[x for x in bpy.data.images if x.source=='FILE']
print('PAKET',[(i.name,i.size[:],bool(i.packed_file)) for i in imgs])
assert len(imgs)==13 and all(i.packed_file and i.size[0] for i in imgs)
assert sum(1 for o in s.objects if o.type=='MESH' and len(o.data.uv_layers)>0)>15
print('Paketleme başarılı.')
f=Path(bpy.data.filepath).with_name('88-0021.glb')
with f.open('rb') as b:
 h=b.read(12)
 assert struct.unpack('<4sII',h)==(b'glTF',2,f.stat().st_size)
 d=json.loads(b.read(struct.unpack('<II',b.read(8))[0]))
 print('glTF',len(d['meshes']),'meshes', sum(d['accessors'][m['primitives'][0]['indices']]['count'] for m in d['meshes'])//3,'triangles',len(d['images']),'textures')
 assert all(i.get('bufferView')!=None for i in d['images'])
 assert len(d["images"])==12
 print([m['name'] for m in d['materials'] if '88-0021' in m['name']])
expected={p+'_'+q for p in ['LEF','FLAP','STAB','BRAKE_U','BRAKE_D'] for q in ['L','R']}|{'RUDDER'}
assert {obj['control'] for obj in s.objects if 'control' in obj}==expected
assert len([o for o in s.objects if o.name.startswith('Paraşüt bölmesi')])==2
assert bpy.data.objects['DRAG_CHUTE'].children
assert len(d['animations'])==1
targets=[(d['nodes'][c['target']['node']]['name'],c['target']['path']) for c in d['animations'][0]['channels']]
assert set(targets)=={(n,'rotation') for n in expected}|{('DRAG_CHUTE','scale')}
for i in [1,75,97,157,213,288]:
 s.frame_set(i)
 angles={k:round(bpy.data.objects[k].rotation_axis_angle[0]*57.2957795,2) for k in expected}
 deployed=bpy.data.objects['DRAG_CHUTE'].scale.y
 if i in [1,288]:assert max(map(abs,angles.values()))<.01 and deployed<.001
 if i==75:assert angles['BRAKE_U_L']==-angles['BRAKE_D_R']==-48 and angles['FLAP_R']==angles['FLAP_L']==20
 if i in [157,213]:assert angles['FLAP_L']==-angles['FLAP_R'] and abs(angles['RUDDER'])==19
 if i==97:assert abs(1-deployed)<.0001
print('PASS • 11 menteşe, paraşüt, 6 konum, gövde yuvası ve PNG dosyaları')

