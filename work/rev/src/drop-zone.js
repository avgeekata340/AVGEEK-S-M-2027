// Arcade overlap test, in game world units. Uses the same area for every
// bomb skin, independently of zoom, item mass and camera direction.
export function inDropZone(f,point){
 if(!point||!Number.isFinite(point.y)||point.y>=f.pos.y)return false
 const x=point.x-f.pos.x,z=point.z-f.pos.z
 const d=Math.hypot(x,z)
 if(!Number.isFinite(d)||d>410||Math.abs(f.roll)>.42)return false
 if(d<24)return true
 const speed=Math.hypot(f.vel.x,f.vel.z)
 if(speed<1)return false
 const forward=(x*f.vel.x+z*f.vel.z)/speed
 const side=Math.abs(x*f.vel.z-z*f.vel.x)/speed
 return forward>0&&side<Math.min(95,24+forward*.24)
}
