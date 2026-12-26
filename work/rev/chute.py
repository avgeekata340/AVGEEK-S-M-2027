"""Copy only the five original chute meshes and their image, without remeshing."""
from pathlib import Path
import json,struct
root=Path(__file__).resolve().parents[2]/'konya'
raw=(root/'jet.glb').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
src=json.loads(raw[20:20+size])
data=memoryview(raw)[28+size:]
out=dict(asset=src['asset'],scene=0,scenes=[{'nodes':[0]}],nodes=[{'name':'DRAG_CHUTE','children':[]}])
blob=bytearray()
def take(name,value):
 items=out.setdefault(name,[])
 items.append(value)
 return len(items)-1
def view(i):
 v=src['bufferViews'][i].copy()
 offset=v.get('byteOffset',0)
 v['byteOffset']=len(blob)
 blob.extend(data[offset:offset+v['byteLength']])
 blob.extend(bytes(-len(blob)%4))
 return take('bufferViews',v)
def acc(i):
 a=src['accessors'][i].copy()
 a['bufferView']=view(a['bufferView'])
 return take('accessors',a)
for idx in next(n for n in src['nodes'] if n['name']=='DRAG_CHUTE')['children']:
 node=src['nodes'][idx]
 obj=src['meshes'][node['mesh']]
 for part in obj['primitives']:
  part['attributes']={k:acc(i) for k,i in part['attributes'].items()}
  part['indices']=acc(part['indices'])
  m=src['materials'][part['material']]
  pbr=m['pbrMetallicRoughness']
  if 'baseColorTexture' in pbr:
   tex=pbr['baseColorTexture']
   t=src['textures'][tex['index']]
   im=src['images'][t['source']]
   im['bufferView']=view(im['bufferView'])
   t['source']=take('images',im)
   if 'sampler' in t:t['sampler']=take('samplers',src['samplers'][t['sampler']])
   tex['index']=take('textures',t)
  part['material']=take('materials',m)
 node['mesh']=take('meshes',obj)
 out['nodes'][0]['children'].append(take('nodes',node))
assert len(out['nodes'])==6 and out['images']
out['buffers']=[{'byteLength':len(blob)}]
hdr=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode()
hdr+=b' '*(-len(hdr)%4)
(root/'chute.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(hdr)+len(blob),len(hdr),b'JSON')+hdr+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
