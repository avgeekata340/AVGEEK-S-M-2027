import {localPoint,stripAt,routes} from './airports.js'

// Events are derived from simulation state. A new plan, a go-around or a
// touchdown invalidates queued calls from the previous flight segment.
export function controller(transmit){
 let state='',arrival='',lastContact=0,departed=false,low=Infinity,prior=null
 function reset(f,restored=false){
  state='';arrival='';prior=null;low=Infinity;lastContact=f.contactId
  departed=f.mode==='landing'||(restored&&f.hasFlown)
  if(restored&&f.onGround&&f.hasFlown)state='landed'
 }
 function update(f){
  const send=(stage,r,lines,clear=false)=>{
   if(stage===state)return
   state=stage;prior=r
   transmit(stage,r,lines,clear)
  }
  if(f.crash)return
  const origin=f.origin
  if(f.onGround){
   if(f.contactId!==lastContact){
    lastContact=f.contactId
    if(f.touchdown)send('landed',f.touchdown,['p id touch','k id touch','p vacate id'],true)
    return
   }
   if(f.hasFlown){
    if(state==='landed'&&f.touchdown&&!stripAt(f.pos,3))send('clear',f.touchdown,['p tower id clear','k id clear'],true)
    return
   }
   if(f.taxi){
    const left=f.taxi.length-f.progress
    if(f.phase<4)send('start',origin,['p tower id start','k id start','p startok id'])
    else if(left>110)send('taxi',origin,['p id taxi','k id runway taxi','p runway taxiok id'])
    else send('line',origin,['k id runway line','p ack id'],true)
   }else send('takeoff',origin,['p tower id ready','k id runway go','p runway go id'])
   return
  }
  if(!departed){
   if(f.agl<6)return
   departed=true
   send('airborne',origin,['p id air','k id air'],true)
  }
  // Prefer the selected threshold. For a local flight infer the runway
  // only when actually approaching from the correct side.
  let r=f.hasRoute?f.target:null
  if(!r){
   if(state==='final'||state==='inbound')r=prior
   else if(f.gearDown&&f.agl<800)r=routes.find(a=>{
    const p=localPoint(a,f.pos),d=-p.along-a.length*.5
    return d>300&&d<8000&&Math.abs(p.cross)<Math.max(90,.14*d)&&f.vel.x*a.dx+f.vel.z*a.dz>f.speed*.94
   })
  }
  if(!r)return
  const p=localPoint(r,f.pos),d=-p.along-r.length*.5,cross=Math.abs(p.cross)
  const towards=f.vel.x*r.dx+f.vel.z*r.dz
  if(arrival!==r.key){
   if(arrival&&(state==='final'||state==='inbound')){state='';transmit('change',r,[],true)}
   arrival=r.key;low=Infinity
  }
  if(state==='final'){
   low=Math.min(low,f.agl)
   if((f.agl>low+32&&f.vel.y>3)||d< -r.length||towards<0){
    send('around',r,['p id around','k id around'],true)
    low=Infinity
   }
   return
  }
  if(!Number.isFinite(d)||d<0||f.agl>1100||towards<25)return
  if(state==='around'&&(d<1200||f.vel.y>1))return
  if(d<5000&&cross<Math.max(70,.12*d)&&towards>f.speed*.89&&f.agl<550&&f.vel.y<3){
   low=f.agl
   send('final',r,['p tower id final','k id runway land','p runway land id'],true)
  }else if(d<10700&&d>5200&&cross<3500&&towards>f.speed*.55){
   send('inbound',r,['p tower id inbound','k id runway inbound','p report id'])
  }
 }
 return {reset,update,get stage(){return state}}
}
