import * as T from 'three'
import {nearestStrip,localPoint,worldPoint} from './airports.js'
import {V,rad,up,approach,clamp} from './geo.js'
export const names=['Takip','Kokpit','Spotter','Sinematik']
export function cameras(cam,ground,settings={shake:1}){
 let mode=0,track=0,az=0,tilt=0,zoom=1,last=-1,spot=V(),target=V(),rel=V(0,4,22),lag=new T.Quaternion()
 function change(i=0){
  mode=i;last=-1;az=tilt=0;zoom=1
 }
 const vibrationScale=matchMedia('(pointer:coarse)').matches?.32:.72
 const orbit=(dx,dy)=>{if(mode===0||mode===3){az-=dx*.006;tilt=clamp(tilt+dy*.004,-.85,1.06)}}
 const closer=dy=>zoom=clamp(zoom*Math.exp(.001*dy),.55,2.3)
 function update(f,dt,snap=false){
  snap=snap||last<0||last>f.time
  const portrait=cam.aspect<1, fit=Math.max(1,1.2/cam.aspect)
  let fov=35,rate=0,range=0,roll=0
  const center=V(0,2,0).applyQuaternion(f.att).add(f.pos)
  const vib=f.shake*.085+vibrationScale*((f.onGround?.0048*clamp(f.speed/60):.0014)+f.burner*.0028)
  const shake=V(Math.sin(f.time*31),Math.sin(f.time*43),Math.sin(f.time*37)).multiplyScalar(vib*settings.shake)
  cam.near=.36;cam.up.copy(up)
  if(mode===1){
   cam.position.copy(V(0,2.81,-3.63).applyQuaternion(f.att)).add(f.pos).addScaledVector(shake,.16)
   cam.quaternion.copy(f.att);cam.rotateX(-.107);cam.rotateZ(shake.x*.05)
   fov=portrait?84:74;cam.near=.22
  }else if(mode===2){
   const strip=nearestStrip(f.pos)
   if(snap||track!==strip.id){
    track=strip.id
    const dir=f.vel.x*strip.dx+f.vel.z*strip.dz<0?-1:1
    const dz=strip.length*.5-120
    const at=worldPoint(strip,-strip.side*62,clamp(localPoint(strip,f.pos).along+dir*388,-dz,dz))
    spot.set(at.x,strip.h+2.45,at.z)
   }
   cam.position.copy(spot)
   target.copy(center)
   if(f.cord>.01)target.addScaledVector(V(0,0,1).applyQuaternion(f.att),f.cord*5.6)
   range=target.distanceTo(spot)
   rate=spot.clone().sub(target).normalize().dot(f.vel)
   let fwd=V(0,0,1).applyQuaternion(f.att)
   let trans=Math.abs(fwd.dot(spot.clone().sub(target).normalize()))
   const frame=29+f.cord*12-trans*6
   fov=clamp(2/rad*Math.atan(frame*fit/(2*range*Math.max(1,cam.aspect)))*zoom,.23,57)
   cam.lookAt(target)
   cam.near=Math.max(.4,range*.008)
  }else{
   let rear=mode===0
   const axis=V(0,0,1).applyQuaternion(f.att)
   const follow=V(0,1,0).applyQuaternion(f.att)
   let yaw=Math.atan2(axis.x,axis.z)
   const pitch=Math.asin(clamp(-axis.y,-1,1))
   const pos=new T.Quaternion().setFromEuler(new T.Euler(pitch*.97,yaw,0,'YXZ'))
   if(Math.abs(f.pitch)>1.33)pos.copy(f.frame)
   if(snap)lag.copy(pos);else lag.slerp(pos,1-Math.exp(-dt*(rear?6.4:3.8)))
   const theta=az+(rear?0:-.73+.22*Math.sin(.27*f.time))-.52*f.cord
   const phi=clamp((rear?.203:.31)+tilt+.057*Math.sin(f.time*.19)*(rear?0:1),-.97,1.31)
   // Maintain clearance for the tail, plume and wing tips during high-rate rolls.
   const dist=(rear?22.6:23.2)*(1+f.cord*.62)*zoom*fit
   cam.near=clamp((dist-10)*.28,.48,2.4)
   rel.set(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi)).multiplyScalar(dist).applyQuaternion(lag)
   target.copy(center).addScaledVector(axis,-.74+f.cord*6.1+f.burner*(rear?1.12:2.2))
   target.y+=rear?.71:.32
   cam.position.copy(target).add(rel).add(shake)
   cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.12)
   if(rear)cam.up.lerp(follow,.16)
   cam.lookAt(target)
   fov=(rear?37:30)+3*clamp((f.ias-70)/260)+1.5*f.burner
   // The horizontal stabiliser, tail and flame must fit in the usable viewport.
   // Preserve deliberate manual zoom.
   if(zoom>=1){
    const back=axis.applyQuaternion(cam.quaternion.clone().invert())
    const projected=Math.max(Math.abs(back.y)/.74,Math.abs(back.x)/(.81*cam.aspect))
    const aft=11.95-1.2*f.burner
    const margin=(aft*projected+1.05)/Math.max(5,dist-back.z*aft)
    fov=Math.max(fov,Math.min(58,2*Math.atan(margin)/rad))
   }
  }
  if(cam.fov!==fov||cam.projectionMatrix.elements[14]!==-2*cam.near){cam.fov=fov;cam.updateProjectionMatrix()}
  last=f.time
  return {rate,range}
 }
 return {update,change,orbit,closer,get mode(){return mode}}
}
