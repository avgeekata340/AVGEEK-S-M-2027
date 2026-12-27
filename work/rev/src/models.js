import {FileLoader} from 'three'
import {asset} from './world.js'
// Aircraft files are shared by the hangar and the flight scene, one download each.
const version={jet:'?v=blender-e147039a',phantom:'?v=gear-20-1',chute:'?v=solo-1',teker:'?v=2',arsenal:'?v=17-4',hangar:'?v=17-4'}
const store=new Map()
export const link=(name,type)=>asset(name+type)+(globalThis.packedFlight?'':version[name]||'?v=17-4')
export function model(name,progress){
 let e=store.get(name)
 if(!e){
  e={heard:new Set(),part:0};store.set(name,e)
  const loader=new FileLoader();loader.setResponseType('arraybuffer')
  e.data=loader.loadAsync(link(name,'.glb'),p=>{
   if(p.total){e.part=p.loaded/p.total;for(const f of e.heard)f(e.part)}
  }).then(data=>{e.part=1;for(const f of e.heard)f(1);e.heard.clear();return data},error=>{store.delete(name);throw error})
 }
 if(progress){e.heard.add(progress);progress(e.part)}
 return e.data
}
export const release=name=>store.delete(name)
