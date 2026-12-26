// Arcade release rule in game world units, the same for every bomb skin.
// Any altitude will do: the higher and faster the aircraft, the farther it reaches.
export const fallTime=h=>Math.min(12,Math.max(2.15,.75*Math.sqrt(Math.max(0,h)/4.9)))
export function reach(f,point,glide=false){
 const drop=f.pos.y-point.y,speed=Math.hypot(f.vel.x,f.vel.z)
 return Math.min(25000,400+speed*Math.sqrt(Math.max(0,drop)/4.9)*(glide?2.2:1.15))
}
function aim(f,point){
 const x=point.x-f.pos.x,z=point.z-f.pos.z,d=Math.hypot(x,z),speed=Math.hypot(f.vel.x,f.vel.z)
 return {d,closing:d?(x*f.vel.x+z*f.vel.z)/d:speed,ahead:d<150||speed>1&&(x*f.vel.x+z*f.vel.z)/d/speed>.5}
}
const usable=(f,point)=>point&&Number.isFinite(point.y)&&point.y<f.pos.y
export function inDropZone(f,point,glide=false){
 if(!usable(f,point)||Math.abs(f.roll)>1)return false
 const {d,ahead}=aim(f,point)
 return Number.isFinite(d)&&ahead&&d<=reach(f,point,glide)
}
// Seconds until release from where the aircraft is now, never from when the target was locked.
export function releaseIn(f,point,glide=false){
 if(!usable(f,point))return null
 const {d,closing,ahead}=aim(f,point)
 return !ahead||closing<10?null:Math.max(0,(d-reach(f,point,glide))/closing)
}
