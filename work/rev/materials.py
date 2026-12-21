"""Convert the Blender flight export to glTF 2.0 PBR. Keep original photo PNGs untouched.
Run after blender -b --python-exit-code 1 -P flight-draft/export.py. Requires Pillow, numpy.
"""
from io import BytesIO
from pathlib import Path
import json, struct, sys
import numpy as np
from PIL import Image, ImageFilter
here=Path(__file__).resolve().parent
src=(here/'flight-draft/plane.glb').read_bytes()
end=20+struct.unpack_from('<I',src,12)[0]
doc=json.loads(src[20:end])
original=src[end+8:]
views=doc['bufferViews']
data=bytearray()
def append(view,pixels):
    data.extend(bytes(-len(data)%4))
    view.update(byteOffset=len(data),byteLength=len(pixels))
    data.extend(pixels)
def png(img):
    f=BytesIO()
    img.save(f,format='PNG',compress_level=5)
    return f.getvalue()
def material_map(img):
    view=len(views)
    views.append(dict(buffer=0))
    append(views[-1],png(img))
    doc['images'].append(dict(bufferView=view,mimeType='image/png'))
    doc['textures'].append(dict(source=len(doc['images'])-1))
    return dict(index=len(doc['textures'])-1)
def float_rgb(img):
    return np.array(img,dtype=np.float32)/255
def rgb(a):
    return Image.fromarray(np.uint8(np.clip(a*255+.5,0,255)))
replace={}
for mat in doc['materials']:
    if not mat['name'].startswith('88-0021'): continue
    pbr=mat['pbrMetallicRoughness']
    img=doc['images'][doc['textures'][pbr['baseColorTexture']['index']]['source']]
    key=img['bufferView']
    v=views[key]
    buf=original[v['byteOffset']:v['byteOffset']+v['byteLength']]
    photo=Image.open(BytesIO(buf)).convert('RGB')
    c=float_rgb(photo)
    # Estimate diffuse reflectance separately within dark paint, silver and warm metallic ink.
    # Masked low-frequency illumination avoids halos around the eagle and lettering.
    l=c@np.array([.24,.68,.08],np.float32)
    def ramp(a,b,x):
        t=np.clip((x-a)/(b-a),0,1)
        return t*t*(3-2*t)
    def blur(x):
        sm=Image.fromarray(np.uint8(x*255)).resize((photo.width//6,photo.height//6),Image.Resampling.BOX)
        return float_rgb(sm.filter(ImageFilter.GaussianBlur(4)).resize(photo.size,Image.Resampling.BILINEAR))
    bright=ramp(.30,.59,l)
    red=ramp(.14,.44,c[:,:,0]-c[:,:,1])
    gold=ramp(.045,.205,c[:,:,0]-c[:,:,2])*bright*(1-red)
    silver=bright-gold
    base=l.copy()
    for mask,target in [(1-bright,.109),(silver,.80),(gold,.746)]:
        weight=blur(mask)
        base+=mask*(1-red)*ramp(.09,.49,weight)*np.clip(target-blur(mask*l)/np.maximum(.01,weight),-.21,.16)*.66
    detail=l-float_rgb(photo.convert('L').filter(ImageFilter.GaussianBlur(.84)))
    base=np.maximum(.02,base+.23*np.clip(detail,-.085,.085))
    dye=c*np.clip(base/np.maximum(l,.009),.63,1.35)[:,:,None]
    dye+=((base-np.mean(dye,axis=2))*.13)[:,:,None]
    dye=np.where((l<.3)[:,:,None],dye*.85+base[:,:,None]*.15,dye)
    replace[key]=png(rgb(dye))
    # Normal relief is confined to local fine surface detail. Paint colour boundaries stay flat.
    size=(max(64,photo.width//2),max(64,photo.height//2))
    def down(v):return float_rgb(Image.fromarray(np.uint8(np.clip(v,0,1)*255)).resize(size,Image.Resampling.LANCZOS))
    rough=.692-.062*silver-.135*gold+.038*red+.035*np.tanh(detail*16)
    metal=.065+.151*silver+.28*gold-.08*red
    packed=rgb(np.stack((np.ones_like(down(l)),down(rough),down(metal)),axis=2)).quantize(96)
    pbr.update(roughnessFactor=1.,metallicFactor=1.,metallicRoughnessTexture=material_map(packed))
    h=down(.5+np.clip(detail*2,-.22,.22)*(1-ramp(.04,.13,np.abs(detail))))
    dy,dx=np.gradient(h)
    mat['normalTexture']=dict(**material_map(rgb(np.stack((.5-dx,.5+dy,np.ones_like(h)),axis=2)).quantize(64)),scale=.29)
assert len(replace)>=10
for i,v in enumerate(views[:len(views)-2*len(replace)]):
    start=v.get('byteOffset',0)
    append(v,replace.get(i,original[start:start+v['byteLength']]))
data.extend(bytes(-len(data)%4))
doc['buffers'][0]['byteLength']=len(data)
chunk=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
chunk+=b' '*((-len(chunk))%4)
out=Path(sys.argv[1]) if len(sys.argv)>1 else here/'flight-draft/pbr.glb'
out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(chunk)+len(data),len(chunk),b'JSON')+chunk+struct.pack('<I4s',len(data),b'BIN\0')+data)
print(len(replace),'PBR',out.stat().st_size)
