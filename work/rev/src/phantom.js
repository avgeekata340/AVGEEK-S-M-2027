import {aircraftFinish} from './finish.js'
import * as T from 'three'
import {group,clamp} from './geo.js'
import {exhausts} from './plume.js'
import {canisters} from './smoke.js'

import {brakingChute} from './braking-chute.js'
import {phantom as hollows} from './golgeler.js'
// The model's wheels are drawn this far above its datum (see phantom.py).
const LIFT=.2
export function phantomFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),materials=new Set()
 root.add(jet);jet.rotation.y=-Math.PI/2
 jet.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=true;o.receiveShadow=true
  const m=o.material
  if(m.name==="Tint"){m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;o.castShadow=false}
  materials.add(m);m.envMap=studio
  if(m.map)m.map.anisotropy=8
  // Joints, fasteners and slack sheet metal are stored beside the gloss.
  if(m.name==='Bayrak'&&m.roughnessMap){m.roughnessMap.anisotropy=8;m.bumpMap=m.roughnessMap;m.bumpScale=1.4;if(!m.aoMap){m.aoMap=new T.TextureLoader().load(hollows);m.aoMap.flipY=false}}
  // The same soft skylight the F-16 paint receives, so dark panels keep their shape.
  if(m.name==='Bayrak'&&!m.userData.sky){
   m.userData.sky=true
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 nw=inverseTransformDirection(normal,viewMatrix);
    float sky=.5+.5*nw.y;
    float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.285,.263,.245),vec3(.201,.241,.286),sky);
    reflectedLight.indirectSpecular+=vec3(.021,.026,.032)*rim*(.34+.66*sky);`)}
   m.customProgramCacheKey=()=>'phantom-enamel'
  }
 })
 aircraftFinish(materials)
 const legs=[-1,0,1].map(i=>jet.getObjectByName('Gear'+i))
 // Each door is hinged along the fuselage; closed, it lies flat over its well.
 const doors=[['Door-1',-1.5],['Door1',1.5],['Door2',-1.55],['Door3',1.55]].map(([name,shut])=>({obj:jet.getObjectByName(name),shut}))
 const wings=[-1,1].map(i=>({i,tail:jet.getObjectByName('Tail'+i),brake:jet.getObjectByName('Brake'+i)}))
 const wheels=legs.map((leg,i)=>{
  const w=jet.getObjectByName('Wheel'+(i-1))
  if(w){w.position.sub(leg.position);leg.add(w)}
  return w
 })
 const panels=[]
 for(const side of [-1,1])for(const name of ['Slat','TipSlat','Flap','Aileron']){
  const p=jet.getObjectByName(name+side)
  if(p)panels.push({p,side,name,axis:new T.Vector3(...p.userData.hinge).normalize()})
 }
 const chute=brakingChute(root,profile,canopy),fx=exhausts(jet,profile)
 canisters(jet,profile)
 return {root,reflections(amount){for(const m of materials)m.envMapIntensity=amount*.66},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.04*clamp(Math.sin(f.pitch))*clamp(1-f.agl/1.3)-f.touch*.055-LIFT
   // Doors open first, then the legs travel; on the way up the doors shut last.
   const g=T.MathUtils.smoothstep(f.gear,.2,.97),open=T.MathUtils.smoothstep(f.gear,.02,.24)
   legs.forEach((leg,i)=>{
    leg.visible=g>.003
    leg.position.y=(i===1?1.49:1.57)+f.touch*.055
    if(wheels[i])wheels[i].rotation.z=i===1?f.noseSpin:f.spin
    if(i===1){leg.rotation.z=1.52*(1-g);leg.rotation.y=clamp(f.yaw+.65*f.bank,-1,1)*g*.4*(1-T.MathUtils.smoothstep(f.ias,5,38))}
    // the mains fold inwards into the wing
    else leg.rotation.x=(i?-1.5:1.5)*(1-g)
   })
   for(const d of doors)if(d.obj)d.obj.rotation.x=d.shut*(1-open)
   const flap=f.flap||0,slat=clamp(Math.max(flap/20,((f.aoa||0)-.08)*5))
   for(const {p,side,name,axis} of panels){
    const angle=name==='Flap'?-flap:name==='Aileron'?clamp(-flap*.22-side*f.bank*17,-24,12):slat*(name==='TipSlat'?17:13)
    p.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
   }
   for(const {i,tail,brake} of wings){
    tail.rotation.z=(f.stick*18+f.aoa*16+i*f.bank*3)*Math.PI/180
    brake.rotation.z=-f.speedBrakeAngle*Math.PI/180
   }
   chute(f)
   if(!inside)fx.update(f.time,f.burner,f.ias,f.pos.y)
  }}
}
