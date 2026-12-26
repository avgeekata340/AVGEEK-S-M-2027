import * as T from 'three'
import {group,rod,mat,batch,clamp} from './geo.js'
import {exhausts} from './plume.js'
import {canisters} from './smoke.js'

function dragChute(jet){
 const canopy=group(jet,8.58,2.49,0)
 const fabric=[0xbf4d1e,0xe7ddcd].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:1}))
 const line=mat(0x494647)
 for(let i=0;i<16;i++){
  const t=i*Math.PI/8
  const panel=new T.Mesh(new T.SphereGeometry(2,5,10,t,Math.PI/8,.11,1.44),fabric[i%2])
  panel.rotation.z=-Math.PI/2;panel.position.x=7.4;canopy.add(panel)
  rod(canopy,line,[0,0,0],[7.44,2*Math.cos(t),2*Math.sin(t)],.013,.009,5)
 }
 batch(canopy,false)
 return canopy
}
// The model's wheels are drawn this far above its datum (see phantom.py).
const LIFT=.2
export function phantomFrame(scene,jet,studio,profile){
 const root=group(scene),materials=new Set()
 root.add(jet);jet.rotation.y=-Math.PI/2
 jet.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=true;o.receiveShadow=true
  const m=o.material
  if(m.name==="Tint"){m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;o.castShadow=false}
  materials.add(m);m.envMap=studio
  if(m.map)m.map.anisotropy=8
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
 const legs=[-1,0,1].map(i=>jet.getObjectByName('Gear'+i))
 // Each door is hinged along the fuselage; closed, it lies flat over its well.
 const doors=[['Door-1',-1.5],['Door1',1.5],['Door2',-1.55],['Door3',1.55]].map(([name,shut])=>({obj:jet.getObjectByName(name),shut}))
 const wings=[-1,1].map(i=>({i,tail:jet.getObjectByName('Tail'+i),brake:jet.getObjectByName('Brake'+i)}))
 const chute=dragChute(jet),fx=exhausts(jet,profile)
 canisters(jet,profile)
 return {root,reflections(amount){for(const m of materials)m.envMapIntensity=amount*.66},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.04*clamp(Math.sin(f.pitch))*clamp(1-f.agl/1.3)-f.touch*.055-LIFT
   // Doors open first, then the legs travel; on the way up the doors shut last.
   const g=T.MathUtils.smoothstep(f.gear,.2,.97),open=T.MathUtils.smoothstep(f.gear,.02,.24)
   legs.forEach((leg,i)=>{
    leg.visible=g>.012
    if(i===1){leg.rotation.z=1.52*(1-g);leg.rotation.y=clamp(f.yaw+.65*f.bank,-1,1)*g*.4}
    // the mains fold inwards into the wing
    else leg.rotation.x=(i?-1.5:1.5)*(1-g)
   })
   for(const d of doors)if(d.obj)d.obj.rotation.x=d.shut*(1-open)
   for(const {i,tail,brake} of wings){
    tail.rotation.z=(f.stick*18+f.aoa*16+i*f.bank*3)*Math.PI/180
    brake.rotation.z=-f.speedBrakeAngle*Math.PI/180
   }
   chute.visible=f.cord>.001
   if(chute.visible){
    const a=Math.max(.017,.94*f.chute)*(1+.02*Math.sin(f.time*6))
    chute.scale.set(f.cord,a,a);chute.rotation.z=clamp(f.pitch,-.15,.25)+.017*Math.sin(f.time*5)
   }
   if(!inside)fx.update(f.time,f.burner,f.ias,f.pos.y)
  }}
}
