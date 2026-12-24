import * as T from 'three'
import {V,group,mat,flat,rod,bulb,box,clamp} from './geo.js'

// A visual camera rig. The focus is a point on the game terrain.
export function gimbal(root,f,el){
 const carrier=group(root,.87,1.13,-2.34),ball=group(carrier,0,-.32,-.48)
 const shell=mat(0x515e66),frame=mat(0x20282e),glass=mat(0x165973,.55,.12)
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
 carrier.visible=false
 const anchor=V(),origin=V(),up=V(),axis=V(),basis=new T.Matrix4(),inverse=new T.Quaternion()
 const button=el('bomb'),hud=el('irView'),tools=el('sensorTools')
 // Only the viewpoint rides the aircraft. Transport the image orientation
 // between successive sight lines to avoid a roll flip passing overhead.
 const attitude=new T.Quaternion(),turn=new T.Quaternion(),lastRay=V(),ray=V()
 let enabled=false,thermal=true,zoom=1,hasFocus=false,previous
 function home(){
  up.set(0,0,-1).applyQuaternion(f.att);up.y=0
  if(up.lengthSq()<.001)up.set(0,0,-1)
  up.normalize()
  anchor.copy(f.pos).addScaledVector(up,Math.max(120,f.agl*.76))
  anchor.y=f.surface(anchor.x,anchor.z)
  lastRay.set(0,0,0)
  zoom=1;hasFocus=true;previous=null
 }
 function paint(){
  button.setAttribute('aria-pressed',String(enabled))
  el('eye').setAttribute('aria-pressed',String(thermal))
  tools.hidden=hud.hidden=el('reticle').hidden=!enabled
  el('sim').style.filter=enabled&&thermal?'grayscale(1) invert(1) contrast(1.26)':''
 }
 function toggle(on){
  enabled=!!(on&&carrier.visible&&!f.onGround)
  if(enabled&&!hasFocus)home()
  paint()
 }
 function reset(){hasFocus=false;thermal=true;previous=null;toggle(false)}
 function equip(on){carrier.visible=on;if(!on)toggle(false)}
 function closer(d){zoom=clamp(zoom*Math.exp(-d*.001),1,160)}
 // Recenter on a tapped pixel or pan using the last rendered view.
 function pan(x,y){
  if(!enabled||!previous)return
  axis.set(x,y,.5).unproject(previous).sub(previous.position).normalize()
  if(axis.y>-.025)return
  let height=anchor.y
  for(let i=0;i<5;i++){
   const distance=(height-previous.position.y)/axis.y
   if(distance<0||distance>18000)return
   const a=previous.position.x+axis.x*distance,b=previous.position.z+axis.z*distance
   height=f.surface(a,b)
   if(!Number.isFinite(height))return
   if(i===4)anchor.set(a,height,b)
  }
 }
 function update(cam){
  button.hidden=!carrier.visible||!!f.onGround
  if(enabled&&button.hidden)toggle(false)
  if(!carrier.visible)return false
  origin.copy(carrier.position).add(ball.position).applyQuaternion(f.att).add(f.pos)
  if(hasFocus){
   ray.subVectors(anchor,origin).normalize()
   if(ray.lengthSq()){
    if(lastRay.lengthSq())attitude.premultiply(turn.setFromUnitVectors(lastRay,ray)).normalize()
    else attitude.setFromRotationMatrix(basis.lookAt(origin,anchor,up))
    lastRay.copy(ray)
   }
   ball.quaternion.copy(attitude).premultiply(inverse.copy(f.att).invert())
  }else ball.rotation.x=-.78
  if(!enabled)return false
  root.visible=false
  cam.position.copy(origin);cam.quaternion.copy(attitude)
  cam.fov=48/zoom;cam.near=.25;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  previous??=new T.PerspectiveCamera()
  previous.copy(cam,false)
  hud.textContent=(thermal?'IR':'RENK')+'  /  '+zoom.toFixed(1)+'×  ·  ODAK SABİT'
  return true
 }
 el('eye').onclick=()=>{thermal=!thermal;paint()}
 el('recenter').onclick=home
 el('plusZoom').onclick=()=>closer(-693.147)
 el('minusZoom').onclick=()=>closer(693.147)
 return {toggle,equip,reset,update,closer,get enabled(){return enabled},anchor,
  tap:(x,y)=>pan(2*x/innerWidth-1,1-2*y/innerHeight),
  orbit:(x,y)=>pan(-2*x/innerWidth,2*y/innerHeight)}
}
