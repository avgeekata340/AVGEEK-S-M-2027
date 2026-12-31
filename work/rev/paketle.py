"""Uçak modellerini kayıpsız küçült: konya/X.glb -> konya/X.bin
Geometri baytları sıraya dizilip farkları alınır ve sıkıştırılır; PNG dokular
kayıpsız WebP olur. Oyun (models.js) aynı üçgenleri ve pikselleri geri kurar.
Kullanım: python3 paketle.py   (GLB kaynakları yerinde kalır)"""
import json,struct,gzip,io,sys
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[2]/'konya'
NAMES=['jet','phantom','chute','teker','hangar','arsenal','filo-jet','filo-phantom','tanker','tankerpit','kartal','kartalpit','hornet','kaan','a350','a350pit','b777','b777pit','donanma','yerli','koltuk','gemi','tersane','cami']
SIZE={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};COUNT={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def lossless(raw):
 im=Image.open(io.BytesIO(raw))
 if im.format!='PNG' or im.mode not in('RGB','RGBA','L','LA','P'):return None
 rgb=im.convert('RGBA' if 'A' in im.mode or 'transparency' in im.info else 'RGB');f=io.BytesIO();rgb.save(f,'WEBP',lossless=True,quality=100,method=6,exact=True)
 back=Image.open(io.BytesIO(f.getvalue())).convert(rgb.mode)
 assert np.array_equal(np.asarray(back),np.asarray(rgb)),'WebP farklı'
 return f.getvalue() if len(f.getvalue())<len(raw) else None
def pack(name):
 raw=(root/(name+'.glb')).read_bytes();n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);blob=raw[28+n:]
 assert len(g['buffers'])==1
 views=g['bufferViews'];images={i['bufferView']:i for i in g.get('images',[]) if 'bufferView' in i};stride={}
 for a in g['accessors']:
  if 'bufferView' in a:v=views[a['bufferView']];stride[a['bufferView']]=v.get('byteStride') or SIZE[a['componentType']]*COUNT[a['type']]
 plan=[];geo=[];pics=[];at=0
 for k,v in enumerate(views):
  d=blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
  if k in images:continue
  s=stride.get(k,1);a=np.frombuffer(d,np.uint8);m=len(a)//s*s;t=a[:m].reshape(-1,s).T
  e=np.concatenate([np.diff(t,axis=1,prepend=np.uint8(0)).ravel(),a[m:]]) if m else a
  plan.append([len(d),s]);geo.append(e.tobytes());v['byteOffset']=at;at+=len(d)
  pad=-at%4;at+=pad
 for k,i in images.items():
  v=views[k];d=blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];w=lossless(d)
  if w:d=w;i['mimeType']='image/webp'
  v['byteOffset']=at;v['byteLength']=len(d);d+=b'\0'*(-len(d)%4);pics.append(d);at+=len(d)
 g['buffers'][0]['byteLength']=at
 head=json.dumps(dict(plan=plan,gltf=g),separators=(',',':'),ensure_ascii=False).encode();head+=b' '*(-len(head)%4)
 z=gzip.compress(b''.join(geo),9,mtime=0);z+=b''
 out=struct.pack('<4s3I',b'AVPK',len(head),len(z),at)+head+z+b'\0'*(-len(z)%4)+b''.join(pics)
 (root/(name+'.bin')).write_bytes(out);return f'{name}: {len(raw)/1e6:.2f} -> {len(out)/1e6:.2f} MB'
if __name__=='__main__':
 with ProcessPoolExecutor(4) as p:
  for r in p.map(pack,sys.argv[1:] or NAMES):print(r)
