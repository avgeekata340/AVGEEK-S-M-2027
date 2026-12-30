// Keys of the cockpit that can be pressed with the mouse or a finger. A cockpit names a
// surface and says which action lies under a point of it; fly.js asks on every tap.
import * as T from 'three'
const spots=[],ray=new T.Raycaster(),at=new T.Vector2()
/** `find(u,v)` gives the action under a point of the surface, or null. */
export const pressable=(mesh,find)=>{spots.push({mesh,find});return mesh}
/** An invisible key laid over a modelled one. */
export function key(parent,x,y,z,w,h,action,tilt=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true}));m.position.set(x,y,z);m.rotation.x=tilt;m.userData.noShadow=true;m.renderOrder=-1
 parent.add(m);return pressable(m,()=>action)
}
const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
export function pressed(cam,x,y){
 at.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(at,cam);ray.near=.05;ray.far=4
 let best=null
 for(const s of spots){if(!shown(s.mesh))continue;for(const h of ray.intersectObject(s.mesh,false)){const a=s.find(h.uv.x,h.uv.y,h);if(a&&(!best||h.distance<best.d))best={a,d:h.distance}}}
 return best?.a||null
}
