import * as T from 'three'
import {group,mat,rod,ring,clamp,batch} from './geo.js'

// Both additional aircraft use the original SOLOTÜRK fabric, webbing and lines.
// 'root' is in flight coordinates (aft +Z), whereas the mesh extends along +X.
// The Raptor installation is an optional simulator adaptation.
export function brakingChute(root,profile,model){
 if(!model)return ()=>{} // hangar
 const anchor=group(root,...(profile.chute||(profile.raptor?[0,2.16,6.98]:[0,2.49,8.58])))
 const ferrule=group(anchor)
 const outer=mat(0x45484a,.68,.53),steel=mat(0x97968e,.68,.35),seal=mat(0x14161a,.18,.8)
 rod(ferrule,outer,[0,0,-.63],[0,0,-.045],.135,.097,24)
 rod(ferrule,seal,[0,0,-.052],[0,0,.006],.102,.09,24)
 ring(ferrule,steel,0,0,0,.098,.008,'z',32)
 for(const s of [-1,1])rod(ferrule,steel,[s*.056,0,-.026],[s*.031,0,.034],.011,.009,10)
 batch(ferrule)
 const chute=model.getObjectByName('DRAG_CHUTE')
 if(!chute)throw new Error('Paraşüt modeli eksik')
 anchor.rotation.y=-Math.PI/2
 // Keep the housing on the aircraft centre line.
 ferrule.rotation.y=Math.PI/2
 anchor.add(chute)
 chute.visible=false
 chute.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
 return f=>{
  chute.visible=f.cord>.001
  if(!chute.visible)return
  const inflation=Math.max(.018,f.chute)*(1+.012*Math.sin(f.time*8))
  chute.scale.set(Math.max(.001,f.cord),inflation,inflation)
  chute.rotation.set(.029*Math.sin(f.time*2.9),.018*Math.sin(f.time*2.21)+f.yaw*.095,clamp(f.pitch,-.14,.22)+.009*Math.sin(f.time*4.2))
 }
}
