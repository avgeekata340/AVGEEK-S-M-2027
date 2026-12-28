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
 const billowing=canopy(chute)
 return f=>{
  chute.visible=f.cord>.001
  if(!chute.visible)return
  billowing(f,chute)
 }
}
// Cloth, not a bell: it fills with a jerk, overshoots, breathes in the wake of
// the aircraft and its panels ripple between the lines.
export function canopy(chute){
 if(!chute)return ()=>{}
 const u={clock:{value:0},loose:{value:0}},made=new Map()
 chute.traverse(o=>{if(!o.isMesh)return
  o.castShadow=o.userData.folded=true
  if(!made.has(o.material)){
   const m=o.material.clone(),before=m.onBeforeCompile;made.set(o.material,m)
   m.onBeforeCompile=(s,r)=>{before?.call(m,s,r);Object.assign(s.uniforms,u)
    s.vertexShader='uniform float clock,loose;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {float R=length(position.yz),w=atan(position.z,position.y),k=smoothstep(.5,2.2,R);
     float ripple=sin(w*9.+clock*13.)*.5+sin(w*17.-clock*21.+position.x*2.)*.3+sin(w*4.+clock*7.)*.45;
     transformed.yz+=normalize(position.yz+1e-5)*ripple*k*(.035+.16*loose);transformed.x+=k*ripple*(.03+.12*loose);}`)}
   m.customProgramCacheKey=()=>'chute-cloth';m.userData.shared=true
  }
  o.material=made.get(o.material)
 })
 let opened=-9,full=false
 return (f,o)=>{
  const t=u.clock.value=f.time
  if(f.chute>.55&&!full){full=true;opened=t}else if(f.chute<.2)full=false
  const age=Math.max(0,t-opened),jerk=full?Math.exp(-age*2.4)*Math.cos(age*8.5):0,wake=.025*Math.sin(t*6.3)+.014*Math.sin(t*10.7+1)
  u.loose.value=Math.min(1,Math.max(0,1-f.chute)+Math.max(0,.55-(f.speed||0)/60))
  const wide=Math.max(.018,f.chute)*(1+.13*jerk+wake)
  o.scale.set(Math.max(.001,f.cord)*(1-.05*jerk-.35*wake),wide*(1+.02*Math.sin(t*4.7)),wide*(1-.02*Math.sin(t*4.7)))
  o.rotation.set(.05*Math.sin(t*1.9),.026*Math.sin(t*2.21)+.012*Math.sin(t*5.3)+f.yaw*.095,Math.min(.22,Math.max(-.14,f.pitch))+.018*Math.sin(t*2.9)-.03*Math.max(0,1-(f.speed||0)/28))
 }
}
