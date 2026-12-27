"""The F-16's own main and nose wheel for the Typhoon, unchanged in shape: centred on
the axle, turned to the axes of the coded aircraft, unit tyre radius, 16-bit positions."""
from pathlib import Path
import json,struct
import numpy as np
root=Path(__file__).resolve().parents[2]/'konya'
raw=(root/'jet.glb').read_bytes();size=struct.unpack_from('<I',raw,12)[0]
src=json.loads(raw[20:20+size]);data=raw[28+size:]
KIND={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}
def read(i):
 a=src['accessors'][i];v=src['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];t=np.dtype(KIND[a['componentType']])
 o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*n
 return np.stack([np.frombuffer(data,t,a['count'],o+k*t.itemsize) if s==t.itemsize*n and n==1 else np.ndarray((a['count'],),t,data,o+k*t.itemsize,(s,)) for k in range(n)],1)
out=dict(asset=src['asset'],extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
blob=bytearray()
def put(a,kind,comp,norm=False,target=34962,stride=None,**k):
 out['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':a.nbytes,'target':target,**({'byteStride':stride} if stride else {})});blob.extend(a.tobytes());blob.extend(bytes(-len(blob)%4))
 out['accessors'].append({'bufferView':len(out['bufferViews'])-1,'componentType':comp,'count':len(a),'type':kind,**({'normalized':True} if norm else {}),**k});return len(out['accessors'])-1
for code,name in (('L','MAIN'),('N','NOSE')):
 parts=[]
 for n in src['nodes']:
  if n.get('name','').startswith('05_WHEEL_'+code) and 'mesh' in n:
   assert not any(k in n for k in('translation','rotation','scale','matrix'))
   for p in src['meshes'][n['mesh']]['primitives']:parts.append((read(p['attributes']['POSITION']).astype(float),read(p['attributes']['NORMAL']).astype(float),read(p['indices']).ravel(),src['materials'][p['material']]))
 tyre=np.concatenate([q[0] for q in parts if q[3]['name'] in('Kauçuk','Lastik sırtı')]);mid=(tyre.min(0)+tyre.max(0))/2;r=(tyre[:,0].max()-tyre[:,0].min())/2
 print(name,'axle',mid.round(3),'radius',r.round(3),'width',np.ptp(tyre[:,2]).round(3),'tris',sum(len(q[2])//3 for q in parts))
 turn=lambda a:np.stack([-a[:,2],a[:,1],a[:,0]],1);prims=[]
 for pos,nor,idx,m in parts:
  v=turn(pos-mid)/r;assert abs(v).max()<1.99;q=np.zeros((len(v),4),np.int16);q[:,:3]=np.round(v/2*32767);w=np.zeros((len(v),4),np.int8);w[:,:3]=np.round(turn(nor)*127)
  mats=[x['name'] for x in out['materials']]
  if m['name'] not in mats:out['materials'].append({k:m[k] for k in('name','pbrMetallicRoughness')}|{'doubleSided':True})
  prims.append({'attributes':{'POSITION':put(q,'VEC3',5122,True,stride=8,min=q[:,:3].min(0).tolist(),max=q[:,:3].max(0).tolist()),'NORMAL':put(w,'VEC3',5120,True,stride=4)},'indices':put(idx.astype(np.uint16),'SCALAR',5123,target=34963),'material':[x['name'] for x in out['materials']].index(m['name'])})
 out['meshes'].append({'primitives':prims});out['nodes'].append({'name':'WHEEL_'+name,'mesh':len(out['meshes'])-1,'scale':[2,2,2]});out['scenes'][0]['nodes'].append(len(out['nodes'])-1)
out['buffers']=[{'byteLength':len(blob)}]
hdr=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode();hdr+=b' '*(-len(hdr)%4)
(root/'teker.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(hdr)+len(blob),len(hdr),b'JSON')+hdr+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
