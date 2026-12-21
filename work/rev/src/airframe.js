import * as T from 'three'
import {V,up,rad,clamp,mix,approach,blob,glow,group,rod,mat} from './geo.js'
import {nozzle} from './nozzle.js'
import {makePlume} from './plume.js'
import {targets} from './surfaces.js'
const smooth=T.MathUtils.smoothstep
const point=(x,y,z)=>V((x-830)/104.5,(578-z)/104.5,-y/104.5)
export function airframe(scene,jet){
 const root=group(scene),mount=group(root),lights=group(root),joints=[]
 mount.add(jet);jet.rotation.y=-Math.PI/2
 const chute=jet.getObjectByName('DRAG_CHUTE')
 const open=nozzle(jet)
 const glowMat=blob('#ffffff')
 const gear=[]
 function pivot(prefix,pt){
  const nodes=jet.children.filter(o=>o.name.startsWith(prefix+'_'))
  if(!nodes.length)throw Error(prefix+' eksik')
  const hub=group(jet,...pt.toArray())
  for(const node of nodes){
   hub.add(node);node.position.sub(pt)
  }
  return hub
 }
 for(let [side,k] of [['L',-1],['R',1],['N',0]]){
  let nose=k===0
  const axle=nose?point(545,0,554.6):point(957,k*132,543)
  const hinge=nose?point(571,-12,460):point(981,64*k,430)
  const wheel=pivot('05_WHEEL_'+side,axle)
  const strut=pivot('05_STRUT_'+side,hinge)
  const door=pivot('05_DOOR_'+side,nose?point(534,22,485):point(769,k*24,488))
  strut.add(wheel);wheel.position.sub(hinge)
  gear.push({strut,wheel,door,k,nose,hinge})
 }
 const mats=new Set(),hairlines=[],painted=[]
 jet.traverse(o=>{
  const {control,axis}=o.userData
  if(control)joints.push({o,axis:V(...axis).normalize(),control,ang:0})
  if(!o.isMesh)return
  const m=o.material
  o.castShadow=true;o.receiveShadow=false
  if(m.name.startsWith('Panel ')){
   hairlines.push(o);o.castShadow=false
  }
  if(m.name.includes('88-0021'))painted.push(o)
  if(mats.has(m))return
  mats.add(m)
  if(m.map)m.map.anisotropy=8
  // A transmissive HUD lens triggered a second full scene pass in the external cameras.
  if(m.name==='Optik'){
   m.transmission=0;m.depthWrite=false;m.opacity=.36;m.side=T.FrontSide
  }
  if(m.name.startsWith('Panel ')){
   m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;m.forceSinglePass=true
   m.roughness=.72;m.metalness=.12
  }
  if(m.name.includes('polikarbonat')){
   m.transparent=true;m.opacity=.414;m.transmission=0;m.depthWrite=false;m.side=T.FrontSide;m.envMapIntensity=1.08
   // Fresnel falloff keeps the pilot visible but separates the bubble from bright terrain.
   m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.8);
     diffuseColor.a=min(.93,diffuseColor.a+.23*grazing);
     outgoingLight+=vec3(.105,.118,.132)*grazing;
     #include <opaque_fragment>`)
   }
  }
  // Keep the baked Blender material values and photo UVs, limit harsh coat glints.
  if(m.name.includes('88-0021')||m.name.includes('Gece siyahı')){
   m.envMapIntensity=.81
   if('clearcoat' in m)m.clearcoatRoughness=Math.max(.6,m.clearcoatRoughness)
  }
 })
 if(joints.length!==11||!chute)throw Error('Uçak parçaları eksik')
 const flame=makePlume(jet,point(1512,0,382))
 const rods=joints.filter(j=>j.control.startsWith('BRAKE')).map(({o,control})=>{
  const side=control.endsWith('L')?-1:1,upper=control.includes('_U_')?1:-1
  const base=point(1396,side*88,370-upper*2.1),tip=point(1430,side*88,370-upper*3.2).sub(o.position)
  const set=group(jet),bearing=rod(set,mat(0x65655b,.47,.48),[0,0,0],[0,.2,0],.018,.014)
  rod(set,mat(0xb4b9b4,.8,.22),[0,.19,0],[0,.34,0],.008)
  set.position.copy(base)
  return ()=>{const d=tip.clone().applyQuaternion(o.quaternion).add(o.position).sub(base)
   set.visible=Math.abs(o.quaternion.z)>.046
   set.quaternion.setFromUnitVectors(up,d.clone().normalize())
   set.scale.y=d.length()/.34
  }
 })
 const nav=[-1,1].map(k=>glow(lights,k*.828,2.06,-1.73,k<0?0xff2e1a:0x00ffa3,.35,glowMat,.9))
 const strobe=glow(lights,0,5.18,7.04,0xff2710,.37,glowMat)
 const spots=[-1,1].map(k=>glow(lights,k*.91,1,1,0xffe4b7,.55,glowMat))
 let previous=-10
 function update(f,dt,inside=false,cam=null,pixelHeight=0){
  const snap=f.time<previous||f.time===0||previous<0
  previous=f.time
  root.visible=!inside
  for(const skin of painted)skin.receiveShadow=f.agl<40
  if(cam&&!inside){
   const px=pixelHeight/(2*Math.tan(cam.fov*rad*.5)*Math.max(1,cam.position.distanceTo(f.pos)))
   const coverage=smooth(px,21,112)
   for(const part of hairlines){
    part.visible=coverage>.01
    part.material.opacity=coverage*.91
   }
  }
  const g=smooth(f.gear,.13,.98),door=smooth(f.gear,0,.28)
  // Pitch around the main tyres while rotating and set the oleos on impact.
  root.position.copy(f.pos)
  root.position.y+=1.215*clamp(Math.sin(f.pitch),0,1)*clamp(1-f.agl/1.3)-f.touch*.068
  root.quaternion.copy(f.att)
  for(const leg of gear){
   const {strut,wheel,nose,hinge,k}=leg
   const retract=1-g
   strut.visible=g>.004
   strut.position.copy(hinge)
   strut.position.y+=f.touch*.07
   strut.rotation.order='ZXY'
   strut.rotation.x=-k*retract*.52
   strut.rotation.z=(nose?1:-1)*retract*(nose?1.96:1.74)
   strut.rotation.y=nose?clamp(f.yaw+.68*f.bank,-1,1)*.44*(1-smooth(f.ias,5,37))*g:0
   wheel.rotation.z=f.spin*(nose?35.35/23.64:1)
   wheel.rotation.x=k*retract*1.08
   leg.door.visible=door>.002
   leg.door.rotation.x=-(nose?1:k)*(1-door)*1.66
  }
  const desired=targets([f.speedBrakeAngle,f.flap,clamp(f.aoa/rad*1.36+1.5,-2,25),f.stick*18+f.aoa*16,f.bank*19,-f.yaw*23])
  for(let j of joints){
   let rate=(j.control.startsWith('BRAKE')?50:j.control.startsWith('LEF')?28:88)*dt
   j.ang=snap?desired[j.control]:j.ang+clamp(desired[j.control]-j.ang,-rate,rate)
   j.o.quaternion.setFromAxisAngle(j.axis,j.ang*rad)
  }
  for(const drive of rods)drive()
  chute.visible=f.cord>.001
  if(chute.visible){
   const inflate=Math.max(.018,f.chute)*(1+.012*Math.sin(f.time*8))
   chute.scale.set(Math.max(.001,f.cord),inflate,inflate)
   chute.rotation.set(.029*Math.sin(f.time*2.9),.018*Math.sin(f.time*2.21)+f.yaw*.095,clamp(f.pitch,-.14,.22)+.009*Math.sin(f.time*4.2))
  }
  for(const lamp of spots)lamp.visible=g>.98
  strobe.material.opacity=f.time%1.56<.124?.76:.065
  open(clamp(f.burner+.31*(1-smooth(f.spool,.02,.47))));flame.update(f.time,f.burner,f.ias,f.pos.y)
 }
 return {root,update,joints,gear,reflections(amount){for(const m of mats)if(m.envMapIntensity!==undefined){
   m.userData.sky??=m.envMapIntensity
   m.envMapIntensity=m.userData.sky*amount
  }}}
}
