import * as T from 'three'
import {V,group,mat,flat,rod,bulb,box,clamp} from './geo.js'

// A visual camera rig. The focus is a point on the game terrain.
export function gimbal(root,f,el){
 const carrier=f.typhoon?group(root,0,.55,.2):f.hornet?group(root,-1.36,1.14,-.05):group(root,.87,1.13,-2.34),ball=group(carrier,0,-.32,-.48)
 const shell=mat(f.typhoon?0xa9b0b5:0x515e66),frame=mat(0x20282e),glass=mat(0x165973,.55,.12)
 box(carrier,shell,0,.19,0,.19,.52,.88)
 rod(carrier,shell,[0,0,-.52],[0,0,.89],.204,.16,24)
 rod(carrier,frame,[0,0,-.55],[0,0,-.45],.216,.216,24)
 bulb(ball,shell,0,0,0,.286)
 bulb(ball,frame,0,0,-.19,.228,.214,.124)
 for(const x of [-.075,.105]){
  const size=x<0?.106:.051
  rod(ball,frame,[x,0,-.24],[x,0,-.327],size,size,20)
  bulb(ball,glass,x,0,-.326,size*.87,size*.87,.026)
  bulb(ball,flat(0x76ddfe),x-.02,.025,-.35,.013)
 }
 carrier.visible=false;if(f.hornet)for(const o of carrier.children)o.traverse(m=>{if(m.isMesh)m.visible=false}) // its ATFLIR is part of the airframe
 const eyePoint=V(),anchor=V(),origin=V(),up=V(),axis=V(),basis=new T.Matrix4(),inverse=new T.Quaternion()
 const wings=el('bankWings')
 const button=el('bomb'),hud=el('irView'),tools=el('sensorTools')
 // Only the viewpoint rides the aircraft. Transport the image orientation
 // between successive sight lines to avoid a roll flip passing overhead.
 const attitude=new T.Quaternion(),turn=new T.Quaternion(),lastRay=V(),ray=V()
 const screenUp=V(),screenRight=V(),localZ=V(0,0,1)
 let lastTime=0,side=1
 function level(){
  const now=f.time??0,dt=clamp(now-lastTime,0,.1)
  lastTime=now
  // At nadir there is no unique horizon. Keep the transported orientation
  // until the ground point moves clear, then roll around the optical axis.
  const weight=clamp((Math.hypot(ray.x,ray.z)-.045)/.14)
  if(!weight||!dt)return
  screenUp.set(0,1,0).applyQuaternion(attitude)
  screenRight.set(1,0,0).applyQuaternion(attitude)
  let error=Math.atan2(-screenRight.y,screenUp.y)
  if(Math.abs(error)>Math.PI-.04)error=side*Math.abs(error)
  else if(Math.abs(error)>.01)side=Math.sign(error)
  const limit=3.8*dt*weight
  const angle=clamp(error*(1-Math.exp(-9*dt*weight)),-limit,limit)
  attitude.multiply(turn.setFromAxisAngle(localZ,angle)).normalize()
 }
 let enabled=false,thermal=true,zoom=1,hasFocus=false,previous
 const lock=el('focusLock')
 let locked=false,yaw=0,down=.74,heading=0
 function mode(value){
  locked=value
  lock.setAttribute('aria-pressed',String(value))
  lock.textContent=value?'Kilidi aç':'Kilitle'
 }
 function home(){
  mode(false);yaw=0;down=.74
  up.set(0,0,-1).applyQuaternion(f.att);up.y=0
  if(up.lengthSq()<.001)up.set(0,0,-1)
  up.normalize()
  anchor.copy(f.pos).addScaledVector(up,Math.max(1,f.agl)/Math.tan(down))
  anchor.y=f.surface(anchor.x,anchor.z)
  lastRay.set(0,0,0);lastTime=f.time??0;side=1
  zoom=1;hasFocus=true;previous=null
 }
 function paint(){
  button.setAttribute('aria-pressed',String(enabled))
  el('eye').setAttribute('aria-pressed',String(thermal))
  el('bankGauge').hidden=tools.hidden=hud.hidden=el('reticle').hidden=!enabled
  el('sim').style.filter=enabled&&thermal?'grayscale(1) invert(1) contrast(1.26)':''
 }
 function toggle(on){
  enabled=!!(on&&carrier.visible&&!f.onGround)
  if(enabled&&!hasFocus)home()
  paint()
 }
 function reset(){mode(false);hasFocus=false;thermal=true;previous=null;toggle(false)}
 function equip(on){carrier.visible=on;if(!on)toggle(false)}
 function closer(d){zoom=clamp(zoom*Math.exp(-d*.001),1,160)}
 // Recenter on a tapped pixel or pan using the last rendered view.
 function pan(x,y){
  if(!enabled||!previous)return
  axis.set(x,y,.5).unproject(previous).sub(eyePoint.setFromMatrixPosition(previous.matrixWorld)).normalize()
  if(axis.y>-.025)return
  let height=anchor.y
  for(let i=0;i<5;i++){
   const distance=(height-previous.position.y)/axis.y
   if(distance<0||distance>18000)return
   const a=previous.position.x+axis.x*distance,b=previous.position.z+axis.z*distance
   height=f.surface(a,b)
   if(!Number.isFinite(height))return
   if(i===4){
    anchor.set(a,height,b)
    if(!locked){
     yaw=Math.atan2(axis.x,-axis.z)-heading
     down=Math.asin(clamp(-axis.y,0,1))
    }
   }
  }
 }
 function update(cam){
  button.hidden=!carrier.visible||!!f.onGround
  if(enabled&&button.hidden)toggle(false)
  if(!carrier.visible)return false
  origin.copy(carrier.position).add(ball.position).applyQuaternion(f.att).add(f.pos)
  if(hasFocus){
   axis.set(0,0,-1).applyQuaternion(f.att)
   if(Math.hypot(axis.x,axis.z)>.02)heading=Math.atan2(axis.x,-axis.z)
   if(!locked){
    const angle=heading+yaw
    ray.set(Math.sin(angle)*Math.cos(down),-Math.sin(down),-Math.cos(angle)*Math.cos(down))
    anchor.copy(origin).addScaledVector(ray,Math.min(18000,Math.max(1,f.agl)/-ray.y))
    anchor.y=f.surface(anchor.x,anchor.z)
    attitude.setFromEuler(viewAngles.set(-down,-angle,0,'YXZ'))
    lastRay.copy(ray)
   }else{
    ray.subVectors(anchor,origin).normalize()
    if(ray.lengthSq()){
     if(lastRay.lengthSq())attitude.premultiply(turn.setFromUnitVectors(lastRay,ray)).normalize()
     else attitude.setFromRotationMatrix(basis.lookAt(origin,anchor,up))
     level()
     lastRay.copy(ray)
    }
   }
   ball.quaternion.copy(attitude).premultiply(inverse.copy(f.att).invert())
  }else ball.rotation.x=-.78
  if(!enabled)return false
  wings.setAttribute('transform','rotate('+((f.roll||0)*180/Math.PI).toFixed(2)+' 80 80)')
  root.visible=false
  cam.position.copy(origin);cam.quaternion.copy(attitude)
  cam.fov=48/zoom;cam.near=.25;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  previous??=new T.PerspectiveCamera()
  previous.copy(cam,false)
  hud.textContent=(thermal?'IR':'RENK')+'  /  '+zoom.toFixed(1)+'×  ·  '+(locked?'KİLİTLİ':'TAKİP')
  return true
 }
 const viewAngles=new T.Euler()
 lock.onclick=()=>{
  if(!locked){
   pan(0,0);mode(true);lastTime=f.time??0
  }else{
   mode(false);yaw=0;down=.74
  }
 }
 el('eye').onclick=()=>{thermal=!thermal;paint()}
 el('recenter').onclick=home
 el('plusZoom').onclick=()=>closer(-693.147)
 el('minusZoom').onclick=()=>closer(693.147)
 function focus(point){
  toggle(true);anchor.copy(point);mode(true);lastRay.set(0,0,0);lastTime=f.time
 }
 return {get locked(){return locked},get thermal(){return thermal},focus,toggle,equip,reset,update,closer,get enabled(){return enabled},anchor,
  tap:(x,y)=>pan(2*x/innerWidth-1,1-2*y/innerHeight),
  orbit:(x,y)=>pan(-2*x/innerWidth,2*y/innerHeight)}
}
