import * as T from 'three'
import {nearestStrip,localPoint,worldPoint} from './airports.js'
import {V,rad,up,approach,clamp} from './geo.js'
export const names=['Takip','Kokpit','Spotter','Sinematik']
import {solo} from './aircraft.js'
export function cameras(cam,ground,settings={shake:1},profile=solo){
 const big=profile.size||1
 const head=cam.userData.head=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
 const [pan,down,upLimit]=profile.look.map((a,i)=>(i===0&&!profile.lightning?Math.max(150,a):a)*rad)
 let mode=0,track=0,az=0,tilt=0,zoom=1,last=-1,spot=V(),target=V(),rel=V(0,4,22),lag=new T.Quaternion()
 // Far from Adana the whole scene is shifted; lookAt works in world space.
 const world=V(),aim=()=>cam.lookAt(cam.parent?world.copy(target).add(cam.parent.position):target)
 function change(i=0){
  glance=0;mode=i;last=-1;az=tilt=0;zoom=1
 }
 // Frame the actual silhouette in camera space rather than driving zoom by airspeed.
 const outline=[V(0,1.55,-7.98),V(0,5.24,6.65),V(0,5.19,5.45),V(0,1.12,6.75),V(0,2.54,6.7),V(0,3.4,-3.76)]
 for(const s of [-1,1])outline.push(V(5.08*s,2,.72),V(5.08*s,2,3.46),V(2.95*s,1.74,6.56),V(1.32*s,0,1.23))
 if(profile.airliner&&!profile.triple){outline.length=0;outline.push(V(0,4,-33.3),V(0,17.1,33.3),V(0,17,30),V(0,6.8,32),V(0,8.5,-22));for(const s of [-1,1])outline.push(V(32.3*s,9.3,12.6),V(12.5*s,2.7,-11.3),V(9.4*s,7.7,33),V(6.2*s,0,0))}
 if(profile.triple){outline.length=0;outline.push(V(0,5,-37.1),V(0,18.6,34),V(0,18.5,31),V(0,6.6,36),V(0,8.7,-24));for(const s of [-1,1])outline.push(V(32.4*s,8.3,11.7),V(11.6*s,2.7,-11.6),V(10.7*s,7.6,35),V(6.4*s,0,0))}
 else if(profile.awacs){outline.length=0;outline.push(V(0,2.9,-16.6),V(0,12.6,16),V(0,12.6,12.5),V(0,4.6,17),V(0,8.3,2));for(const s of [-1,1])outline.push(V(17.8*s,4.2,5),V(13*s,1.4,-1),V(7.1*s,5.1,16.9),V(3.4*s,0,0))}
 else if(profile.tanker){outline.length=0;outline.push(V(0,2.6,-18.6),V(0,13.2,21),V(0,12.8,17.5),V(0,4.6,22.6),V(0,5.4,-13));for(const s of [-1,1])outline.push(V(19.9*s,4.8,8.8),V(14*s,1.6,-1.6),V(6*s,5,20.5),V(3.6*s,0,0))}
 if(profile.phantom)outline.push(V(0,2,-10),V(0,5.2,8.96),V(5.9,2.1,3.6),V(-5.9,2.1,3.6),V(0,1.4,8.7))
 if(profile.kaan)outline.push(V(0,2.4,-11.6),V(2.4,5.1,5.2),V(-2.4,5.1,5.2),V(4.7,2.3,8.6),V(-4.7,2.3,8.6),V(6.8,2.4,2),V(-6.8,2.4,2))
 if(profile.hornet)outline.push(V(0,1.7,-10.6),V(1.8,4.9,7.2),V(-1.8,4.9,7.2),V(6.8,2,3),V(-6.8,2,3),V(0,2,7.7))
 if(profile.typhoon)outline.push(V(0,2.3,-8.6),V(0,5.3,6.6),V(5.5,1.9,5.2),V(-5.5,1.9,5.2),V(0,2.1,7.4))
 const eye=V(),dir=new T.Quaternion(),gearTip=V(0,0,profile.triple?-31.22:profile.airliner?-28.66:profile.awacs?-12.6:profile.tanker?-13.9:-2.73)
 let aperture=0,glance=0
 const vibrationScale=matchMedia('(pointer:coarse)').matches?.32:.72
 const orbit=(dx,dy)=>{
  if(mode===1){
   glance=0;const sensitivity=.0043*Math.min(1,zoom)
   az=clamp(az-dx*sensitivity,-pan,pan)
   tilt=clamp(tilt-dy*sensitivity,-down,upLimit)
  }else if(mode===0||mode===3){az-=dx*.006;tilt=clamp(tilt+dy*.004,-.85,1.06)}}
 const closer=dy=>zoom=clamp(zoom*Math.exp(.001*dy),mode===1?.29:.55,mode===1?1.27:2.3)
 function update(f,dt,snap=false){
  snap=snap||last<0||last>f.time
  const portrait=cam.aspect<1, fit=Math.max(1,1.16/cam.aspect)
  let fov=35,rate=0,range=0,roll=0
  const center=V(0,profile.airliner?6.6:profile.heavy?4.4:2,profile.heavy?1.5:0).applyQuaternion(f.att).add(f.pos);center.y+=f.rise||0
  const vib=f.shake*.085+vibrationScale*((f.onGround?.0048*clamp(f.speed/60):.0014)+f.burner*.0028)
  const shake=V(Math.sin(f.time*31),Math.sin(f.time*43),Math.sin(f.time*37)).multiplyScalar(vib*settings.shake)
  cam.near=.36;cam.up.copy(up)
  if(mode===1){
   cam.position.copy(V(...profile.seat).applyQuaternion(f.att)).add(f.pos).addScaledVector(shake,.16);cam.position.y+=f.rise||0
   cam.quaternion.copy(f.att);if(!profile.lightning)cam.rotateX(profile.sight);cam.rotateZ(shake.x*.05)
   if(glance){
    const targetYaw=-glance*Math.min(pan,1.95)
    az+=(targetYaw-az)*(1-Math.exp(-dt*8))
    tilt+=(.14-tilt)*(1-Math.exp(-dt*8))
   }
   head.setFromEuler(angles.set(profile.lightning||profile.heavy?clamp(tilt+profile.sight,-89.5*rad,89.5*rad):tilt,az,0,'YXZ'))
   cam.quaternion.multiply(head)
   fov=2*Math.atan(Math.tan((portrait?42:37)*rad)*zoom)/rad;cam.near=.085
  }else if(mode===2){
   const strip=nearestStrip(f.pos)
   if(snap||track!==strip.id){
    track=strip.id
    const dir=f.vel.x*strip.dx+f.vel.z*strip.dz<0?-1:1
    const dz=Math.max(12,strip.length*.5-120)
    const at=worldPoint(strip,-(strip.side||1)*(big>1?118:62),clamp(localPoint(strip,f.pos).along+dir*388,-dz,dz))
    spot.set(at.x,strip.h+2.45,at.z)
   }
   cam.position.copy(spot)
   target.copy(center)
   if(f.cord>.01)target.addScaledVector(V(0,0,1).applyQuaternion(f.att),f.cord*5.6)
   range=target.distanceTo(spot)
   rate=spot.clone().sub(target).normalize().dot(f.vel)
   let fwd=V(0,0,1).applyQuaternion(f.att)
   let trans=Math.abs(fwd.dot(spot.clone().sub(target).normalize()))
   const frame=(big>1?56:29)+f.cord*12-trans*6
   fov=clamp(2/rad*Math.atan(frame*fit/(2*range*Math.max(1,cam.aspect)))*zoom,.23,57)
   aim()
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
   const dist=(rear?19.65:21.3)*big*(1+(f.formation||0)*(1.19+Math.max(0,1.7-cam.aspect)*.84))*(1+f.cord*.62)*fit
   cam.near=clamp((dist-10*big)*.28,.48,2.4)
   rel.set(Math.sin(theta)*Math.cos(phi),Math.sin(phi),Math.cos(theta)*Math.cos(phi)).multiplyScalar(dist).applyQuaternion(lag)
   target.copy(center).addScaledVector(axis,-.46+f.cord*6.1+f.burner*(rear?.55:1.1))
   target.y+=rear?.41:.26
   cam.position.copy(target).add(rel).add(shake)
   cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.12)
   if(rear)cam.up.lerp(follow,.16)
   aim()
   dir.copy(cam.quaternion).invert()
   let minSlope=Math.tan((rear?30.8:29)*rad/2)
   const frameY=cam.aspect>2?.665:.765,frameX=cam.aspect<1?.87:.82
   function fitPoint(v){
    eye.copy(v).applyQuaternion(f.att).add(f.pos).sub(cam.position).applyQuaternion(dir)
    const projected=Math.max(Math.abs(eye.y)/frameY,Math.abs(eye.x)/(frameX*cam.aspect))
    minSlope=Math.max(minSlope,projected/Math.max(4,-eye.z))
   }
   for(const v of outline)fitPoint(v)
   gearTip.y=1-f.gear
   fitPoint(gearTip)
   if(f.cord>.01){
    for(const side of [-1,1])fitPoint(V(side*f.chute*2.8,2.3,6.6+f.cord*15.2))
   }
   // Widen immediately before a tip crosses the safe area. Ease back in
   // after a roll. Zoom changes the lens only so it cannot clip the nozzle.
   aperture=snap?minSlope:Math.max(minSlope,approach(aperture,minSlope,3.8,dt))
   fov=clamp(2*Math.atan(aperture*zoom)/rad,14,88)
  }
  if(cam.fov!==fov||cam.projectionMatrix.elements[14]!==-2*cam.near){cam.fov=fov;cam.updateProjectionMatrix()}
  last=f.time
  return {rate,range}
 }
 return {update,change,orbit,closer,glance(side){if(mode===1){glance=side;if(!side)az=tilt=0}},get mode(){return mode}}
}
