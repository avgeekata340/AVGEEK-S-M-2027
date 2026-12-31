import {FileLoader} from 'three'
import {asset} from './world.js'
import {gunzip} from './eski.js'
// Aircraft files are shared by the hangar and the flight scene, one download each.
const version={b777:'?v=1',b777pit:'?v=1',a350:'?v=5',a350pit:'?v=5',kaan:'?v=1',hornet:'?v=flap-1',tanker:'?v=flap-1',kartal:'?v=flap-2',jet:'?v=blender-e147039a',phantom:'?v=gear-20-1',chute:'?v=solo-1',teker:'?v=2',arsenal:'?v=17-4',hangar:'?v=17-4'}
const store=new Map()
export const link=(name,type)=>asset(name+type)+(globalThis.packedFlight?'':(version[name]||'?v=17-4')+'-p1')
// paketle.py stores a model without any loss: bytes of equal weight side by
// side, as differences, compressed. This puts the original file together again.
export async function unfold(data){
 const v=new DataView(data);if(v.getUint32(0,true)!==0x4b505641)return data
 const h=v.getUint32(4,true),z=v.getUint32(8,true),size=v.getUint32(12,true)
 const {plan,gltf}=JSON.parse(new TextDecoder().decode(new Uint8Array(data,16,h)))
 const flat=new Uint8Array(await gunzip(new Uint8Array(data,16+h,z)))
 let text=new TextEncoder().encode(JSON.stringify(gltf));const j=(text.length+3)&~3,out=new ArrayBuffer(28+j+size),o=new DataView(out),b=new Uint8Array(out)
 for(const [at,n] of [[0,0x46546c67],[4,2],[8,out.byteLength],[12,j],[16,0x4e4f534a],[20+j,size],[24+j,0x4e4942]])o.setUint32(at,n,true)
 b.fill(32,20,20+j);b.set(text,20)
 let to=28+j,from=0
 for(const [n,s] of plan){
  const m=Math.floor(n/s)
  for(let k=0;k<s;k++)for(let i=0,c=0,q=to+k;i<m;i++,q+=s)b[q]=c=(c+flat[from++])&255
  for(let i=m*s;i<n;i++)b[to+i]=flat[from++]
  to+=n;to+=(4-(to-28-j)%4)%4
 }
 b.set(new Uint8Array(data,(16+h+z+3)&~3),to)
 return out
}
export function model(name,progress){
 let e=store.get(name)
 if(!e){
  e={heard:new Set(),part:0};store.set(name,e)
  const loader=new FileLoader();loader.setResponseType('arraybuffer')
  e.data=loader.loadAsync(link(name,'.bin'),p=>{
   if(p.total){e.part=p.loaded/p.total;for(const f of e.heard)f(e.part)}
  }).then(unfold).then(data=>{e.part=1;for(const f of e.heard)f(1);e.heard.clear();return data},error=>{store.delete(name);throw error})
 }
 if(progress){e.heard.add(progress);progress(e.part)}
 return e.data
}
export const release=name=>store.delete(name)
