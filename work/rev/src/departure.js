import {twinOf} from './hasar.js'
import * as T from 'three'
import {advance,sample,startup,taxiRoute} from './taxi.js'
import {ways as routes} from './airports.js'
import {rad} from './geo.js'
const key='avgeek.cukurova.flight.1'
// Store scalar state and the dynamic transforms. Rebuild geometry and the
// route from their IDs, so the saved data is independent of the GPU.
export function checkpoint(f){
 try{
  if(f.crash)return
  const state={}
  for(const [name,v] of Object.entries(f)){
   if(['number','boolean'].includes(typeof v))state[name]=v
  }
  localStorage.setItem(key+named(f),JSON.stringify({
   state,load:f.load,plan:f.plan,mode:f.mode,origin:f.origin.key,departure:f.departure,target:f.hasRoute?f.target.key:null,
   pos:f.pos.toArray(),vel:f.vel.toArray(),frame:f.frame.toArray(),taxi:!!f.taxi,
   touchdown:f.touchdown?.key,point:f.touchPoint?.toArray()
  }))
 }catch{}
}
const named=f=>f.raptor?'.raptor':f.typhoon?'.typhoon':f.phantom?'.phantom':f.lightning?'.lightning':''
export function lastFlight(f={}){
 try{
  const v=JSON.parse(localStorage.getItem(key+named(f)))
  if(v&&routes.some(r=>r.key===v.origin)&&['apron','landing','runway'].includes(v.mode)&&
    [v.pos,v.vel,v.frame].every((a,i)=>a.length===(i===2?4:3)&&a.every(Number.isFinite)))return v
 }catch{}
}
export function restore(f,v){
 f.reset(v.mode,v.origin,v.target);f.departure=v.departure;f.plan=v.plan;f.load=v.load
 for(const [name,value] of Object.entries(v.state)){
  if((typeof value==='boolean'||Number.isFinite(value))&&(typeof value===typeof f[name]||f[name]===null))f[name]=value
 }
 if(!v.taxi)f.taxi=null;else if(f.taxi)f.taxi=taxiRoute(f.origin,f.slot)
 f.pos.fromArray(v.pos);f.vel.fromArray(v.vel);f.frame.fromArray(v.frame).normalize();f.orient()
 if(v.point)f.touchPoint=new T.Vector3().fromArray(v.point)
 f.touchdown=routes.find(r=>r.key===v.touchdown)
}
export function departure(scene,f,el,set,notify){
 const panel=el('taxiPanel'),button=el('sequence'),assist=el('assist')
 const shape=new T.Shape()
 shape.moveTo(0,1.5);shape.lineTo(1.8,-.55);shape.lineTo(1.8,-1.55);shape.lineTo(0,.35);shape.lineTo(-1.8,-1.55);shape.lineTo(-1.8,-.55);shape.closePath()
 const arrows=new T.InstancedMesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0x5fffe4,transparent:true,opacity:.89,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4}),22)
 const mark=new T.Object3D()
 scene.add(arrows);arrows.visible=false;arrows.frustumCulled=false
 button.onclick=()=>{advance(f);button.blur();update()}
 assist.onclick=()=>{
  if(!f.autoTaxi&&f.deviation>14){notify('Turkuaz okların 14 m yakınına dön');return}
  f.autoTaxi=!f.autoTaxi;f.power=0;assist.blur();update()
 }
 let lined=false
 function update(){
  if(f.linedUp&&!lined)notify('Piste hizalandın · Tam gaz ver · '+(f.tanker?155:140)+' kt’de burnu kaldır')
  lined=f.linedUp
  panel.hidden=!f.taxi;arrows.visible=!!f.taxi&&f.phase>=5&&!document.body.classList.contains('min')
  if(!f.taxi)return
  const p=f.phase,running=p===5
  set('rampCode',f.origin.code+'  /  '+f.origin.number)
  set('rampStep',running?'TAKSİ':'0'+(p+1)+' / 05')
  set('engineN',(f.tanker?'4 × ':twinOf(f)?'2 × ':'')+Math.round(f.rpm+f.spool*48)+'%')
  button.hidden=running;assist.hidden=!running
  el('engineBar').value=f.rpm+f.spool*48
  if(!running){
   const wait=p===3&&f.rpm<20||p===4&&f.rpm<59
   button.disabled=wait
   set('sequence',wait?'Devir yükseliyor…':startup[p]+'   →')
   set('rampTitle',['Elektrik','Yakıt sistemi',twinOf(f)?'Çift motor marşı':'Motor marşı','Ateşleme','Park freni'][p])
   set('rampNote',['Motor kapalı · Park freni çekili','Akü açık · Yakıt kapalı','Yakıt açık · Motor hazır','%20 devirde rölantiye al','Motor sabitlenince taksiye başla'][p])
   return
  }
  const route=f.taxi,s=f.progress
  const aim=sample(route,s+22)
  const delta=Math.atan2(aim.x-f.pos.x,f.pos.z-aim.z)-f.heading*rad
  const turn=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))/rad)
  set('rampTitle',(Math.abs(turn)<7?'↑ Düz':turn>0?'↗ Sağ':'↖ Sol')+'  ·  '+Math.round(route.length-s)+' m')
  set('rampNote',f.speed>11?'Yavaşla · Fren uygula':f.autoTaxi?'Otomatik taksi · Frenle devral':'Q / E yön · W / S gaz · 10–20 kt')
  set('assist',f.autoTaxi?'Manuele geç':'Otomatik taksi')
  assist.setAttribute('aria-pressed',String(f.autoTaxi))
  let count=0
  for(let d=s+8;d<=route.length;d+=9){
   const a=sample(route,d),b=sample(route,d+1)
   mark.position.set(a.x,route.a.h+.09,a.z)
   mark.rotation.y=-Math.atan2(b.x-a.x,a.z-b.z);mark.updateMatrix()
   arrows.setMatrixAt(count++,mark.matrix)
   if(count===22)break
  }
  arrows.count=count;arrows.instanceMatrix.needsUpdate=true
 }
 return update
}
