import * as T from 'three'
import {V,up,rad,clamp,mix,approach,blob,glow,group,rod,mat,grid,mesh,pipe,batch} from './geo.js'
import {nozzle} from './nozzle.js'
import {makePlume} from './plume.js'
import {targets} from './surfaces.js'
const smooth=T.MathUtils.smoothstep
const point=(x,y,z)=>V((x-830)/104.5,(578-z)/104.5,-y/104.5)
// Flight GLB is in the Blender export frame: X aft, Y up, Z port.
function finishHull(jet,opening){
 const fittings=group(jet)
 const intakePhoto=jet.children.find(p=>p.isMesh&&p.material.name.endsWith('alici')).material.map
 const joint=mat(0x242529,.20,.65),seal=mat(0x101216,.08,.81)
 for(const part of jet.children){
  if(!part.isMesh||!part.name.startsWith('01'))continue
  const m=part.material,geo=part.geometry,{position:p,normal:n,uv}=geo.attributes
  if(m.name.endsWith('omurga')){
   // Seat the two ventral fins in the aft shoulder. The printed faces
   // and the nose door use three separate regions of one photograph atlas.
   for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.sign(z)
    const span=clamp((Math.abs(z)*104.5-82)/26)
    const chord=clamp((x*104.5+830-1081-43*span)/(157-29*span))
    const edge=Math.min(chord,1-chord)
    const relief=.016*Math.sin(Math.PI*chord)*(1-span*.72)
    x+=-.24*(1-chord)*(1-span)+.074*span*span*(1-chord)
    y+=.32*(1-span)**3+.10*span**3*clamp(1-edge*13)
    z+=k*(-.105*(1-span)**2+relief*Math.sign(k*n.getZ(i)))
    p.setXYZ(i,x,y,z)
    if(n.getZ(i)*k<-.6)uv.setXY(i,.13+chord*.08,.08+span*.10)
    else uv.setXY(i,.102+.796*chord,((k>0?0:1)+.106+.78*span)/3)
   }
   geo.computeVertexNormals();geo.computeBoundingSphere()
   for(const k of [-1,1]){
    // Tapered fairing follows the root and covers the exposed joint.
    const at=(u,v)=>[2.14+1.96*u,1.53-.26*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)**.38,k*(.59+.31*v)]
    mesh(fittings,grid(24,10,at,k<0),joint)
    pipe(fittings,seal,Array.from({length:19},(_,i)=>at(i/18,.67)),.009,20,5)
   }
  }
  if(!/(karin|alici)$/.test(m.name))continue
  if(m.name.endsWith('karin')){
   // Keep the photo's bright sky and adjacent pylons outside the belly UV island.
   for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),mask=smooth(u,.515,.57)*(1-smooth(u,.765,.84))
    uv.setY(i,mix(v,.52+.41*(v-.5),mask))
   }
  }
  m.onBeforeCompile=shader=>{
   shader.uniforms.bayOpen=opening
   shader.uniforms.intakePhoto={value:intakePhoto}
   // The photographed upper point is occluded by a pylon. Reproject the
   // opposite tip of this same PNG island. Match the surrounding carbon
   // paint from the unlit area of the sheet instead of baking in the glare.
   const photo=m.name.endsWith('karin')?`
    // Continue the original intake UVs over the gear bay. The unrelated
    // wing pylon on the belly photograph used to look like a white sticker.
    if(hullPoint.x< -1.53 && hullPoint.y<1.66){
     vec2 intakeUV=vec2((380.+104.5*hullPoint.x)/700.,clamp(.5-.62952*hullPoint.z,.164,.836));
     float blend=(1.-smoothstep(-1.94,-1.53,hullPoint.x))*(1.-smoothstep(1.47,1.66,hullPoint.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(intakePhoto,intakeUV).rgb,blend);
    }
    if(hullPoint.x> -2.20 && hullPoint.x<1.27){
     vec2 film=vec2(2320.,660.);
     vec2 p=vMapUv*film-vec2(710.,20.);
     float region=smoothstep(-2.20,-1.59,hullPoint.x)*(1.-smoothstep(.58,1.27,hullPoint.x));
     vec3 clean=texture2D(map,vec2(.535+vMapUv.x*.12,.68+vMapUv.y*.055)).rgb;
     vec3 art=diffuseColor.rgb;
     float top=smoothstep(175.,196.,p.x)*(1.-smoothstep(270.,289.,p.x))*(1.-smoothstep(116.,158.,p.y));
     vec2 alt=(vec2(478.,496.)-p+vec2(710.,20.))/film;
     vec3 recovered=texture2D(map,alt).rgb;
     // Keep the lit part of the original at the edge of the occlusion.
     float missing=1.-smoothstep(.12,.33,(art.r-art.b)/max(.01,art.r))*smoothstep(.11,.4,art.r);
     art=mix(art,recovered,top*missing);
     float pigment=(art.r-art.b)/max(.012,art.r);
     float gold=smoothstep(.064,.26,pigment)*smoothstep(.025,.112,art.r);
     // Reject the isolated reflected highlight beyond the photo landmark.
     gold*=1.-smoothstep(405.,415.,p.x);
     vec3 neutral=mix(clean,art,.16*(1.-smoothstep(.028,.105,art.r)));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(neutral,art,gold),region);
    }`:''

   shader.vertexShader='varying vec3 hullPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hullPoint=position;')
   shader.fragmentShader='varying vec3 hullPoint; uniform float bayOpen; uniform sampler2D intakePhoto;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    ${photo}
    if(bayOpen>.001 && hullPoint.y<1.18){
     float nose= max(abs(hullPoint.x+2.082)-.738,abs(hullPoint.z)-.214*bayOpen);
     float main= max(abs(hullPoint.x-.316)-.684,abs(abs(hullPoint.z)-.399)-.295*bayOpen);
     float edge=min(nose,main);
     if(edge<0.)discard;
     diffuseColor.rgb*=1.-.4*bayOpen*(1.-smoothstep(.0,.046,edge));
    }`)
  }
 }
 // Recessed wheel wells with curved liners, frame ribs and a narrow sill.
 const wells=group(jet)
 const liner=mat(0x393e3e,.17,.75),rib=mat(0x858681,.21,.65)
 liner.side=T.DoubleSide
 for(const k of [-1,0,1]){
  const x=k?.316:-2.082,z=.399*k,w=k?.3:.216,l=k?.697:.742
  const at=(u,v)=>{
   const lateral=z+w*(1-2*v)
   const base=k?.73+.069*u+1.04*lateral*lateral:.734+.096*(1-u)**1.46+.78*lateral*lateral
   const rise=k?Math.sin(Math.PI*v):Math.min(1,Math.sin(Math.PI*v)*1.5)**.49
   return [x+l*(2*u-1),base+(1.38-base)*rise,lateral]
  }
  mesh(wells,grid(8,20,at),liner)
  for(const end of [0,1])mesh(wells,grid(1,20,(u,v)=>{
   const p=at(end,v)
   p[1]=mix(mix(at(end,0)[1],at(end,1)[1],v),p[1],u)
   return p
  }),liner)
  for(const u of [.08,.31,.65,.92])pipe(wells,rib,Array.from({length:13},(_,i)=>at(u,i/12)),.012,12,5)
 }
 // The hinge pin runs down the sloped intake. Attach each fixed bearing
 // to the side wall, with a gap for the rotating knuckle.
 for(const u of [.11,.45,.84]){
  const p=(t,h=0)=>point(535+t*157,22,488+t*10-h).toArray()
  for(const d of [-1,1]){
   rod(wells,rib,p(u+d*.044),p(u+d*.073),.018,.018,14)
   rod(wells,liner,p(u+d*.06),p(u+d*.06,7),.016,.028)
  }
 }
 for(const z of [.163,-.158]){
  pipe(wells,rib,[[-2.78,1.23,z],[-2.47,1.29,z],[-2.04,1.29,z],[-1.43,1.24,z]],.016,18,7)
  pipe(wells,seal,[[-2.78,1.18,z],[-2.47,1.22,z],[-2.04,1.22,z],[-1.43,1.19,z]],.009,14,6)
 }
 batch(wells,false)
 batch(fittings,false)
 return wells
}
// A pair of sliding drag braces in the Blender frame. A single rigid
// parent would rotate the rearmost anchor into the air during retraction.
function noseLinks(jet,leg){
 const base=group(jet),primer=mat(0xaaaead,.26,.52),polished=mat(0x969d9c,.82,.28)
 const local=point(559,-12,506).sub(leg.hinge)
 const anchor=point(637,-12,454)
 rod(base,primer,point(637,-19,454).toArray(),point(637,-5,454).toArray(),.04,.04,20)
 const sleeve=group(base,...anchor.toArray())
 rod(sleeve,primer,[0,0,0],[0,.53,0],.034,.029,18)
 rod(sleeve,polished,[0,.50,0],[0,.54,0],.035,.035,18)
 const ram=rod(base,polished,[0,0,0],[0,1,0],.018,.018,16)
 const delta=V()
 return ()=>{
  base.visible=leg.strut.visible
  if(!base.visible)return
  delta.copy(local).applyQuaternion(leg.strut.quaternion).add(leg.strut.position).sub(anchor)
  const length=delta.length()
  ram.position.copy(anchor).addScaledVector(delta,.5)
  ram.scale.y=length
  sleeve.scale.y=Math.min(1,length/.54)
  sleeve.quaternion.setFromUnitVectors(up,delta.normalize())
  ram.quaternion.copy(sleeve.quaternion)
 }
}
export function airframe(scene,jet,studio=null){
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
  const door=pivot('05_DOOR_'+side,nose?point(535,22,488):point(769,k*24,488))
  strut.add(wheel);wheel.position.sub(hinge)
  gear.push({strut,wheel,door,k,nose,hinge})
 }
 const driveNose=noseLinks(jet,gear.find(l=>l.nose))
 const noseAxis=point(692,22,498).sub(point(535,22,488)).normalize()
 const opening={value:0}
 const wells=finishHull(jet,opening)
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
  if(studio&&m.isMeshStandardMaterial){
   m.envMap=studio
   m.envMapIntensity=.55
  }
  for(const map of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap])if(map)map.anisotropy=8
  if(m.name.startsWith('Titanyum')){m.roughness=.49;m.metalness=.79}
  if(m.name==='Astar'){m.color.multiplyScalar(.59);m.roughness=.53}
  if(m.name==='Kapak astarı'){m.color.multiplyScalar(.74);m.roughness=.64}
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
   // Retain the exported Principled BSDF factors and original PNG albedo.
   m.envMapIntensity=studio?.58:.92
   // Soft reflected skylight for dark paint, independent of the terrain pass.
   const surface=m.onBeforeCompile
   m.onBeforeCompile=function(shader,renderer){
    surface.call(this,shader,renderer)
    // Preserve directional filtering at shallow wing angles. Bias only
    // minified paint, leaving metallic highlights and the HUD untouched.
    if(m.map)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 dxUV=dFdx(vMapUv),dyUV=dFdy(vMapUv);
     vec2 texels=vec2(textureSize(map,0));
     float scaleUV=mix(1.,.79,smoothstep(.92,3.,max(length(dxUV*texels),length(dyUV*texels))));
     diffuseColor*=textureGrad(map,vMapUv,dxUV*scaleUV,dyUV*scaleUV);`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
     #ifdef TONE_MAPPING
       gl_FragColor.rgb=AgXToneMapping(gl_FragColor.rgb);
     #endif`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     vec3 nw=inverseTransformDirection(normal,viewMatrix);
     float sky=.5+.5*nw.y;
     float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.285,.263,.245),vec3(.201,.241,.286),sky);
     reflectedLight.indirectSpecular+=vec3(.021,.026,.032)*rim*(.34+.66*sky);`)
   }
   m.customProgramCacheKey=()=>/(karin|alici)$/.test(m.name)?m.name:'enamel'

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
 const spots=gear.filter(leg=>!leg.nose).map(({strut,k,hinge})=>{
  const lens=point(937.5,k*95,473).sub(hinge)
  return glow(strut,...lens.toArray(),0xffe4b7,.26,glowMat,.46)
 })
 let previous=-10
 function update(f,dt,inside=false,cam=null,pixelHeight=0){
  const snap=f.time<previous||f.time===0||previous<0
  previous=f.time
  root.visible=!inside
  for(const skin of painted)skin.receiveShadow=f.agl<40
  if(cam&&!inside){
   const px=pixelHeight/(2*Math.tan(cam.fov*rad*.5)*Math.max(1,cam.position.distanceTo(f.pos)))
   const coverage=smooth(px,23,102)
   for(const part of hairlines){
    part.visible=coverage>.01
    part.material.opacity=coverage*.81
   }
  }
  const g=smooth(f.gear,.22,.985),door=smooth(f.gear,.01,.24)
  opening.value=smooth(door,.01,.42);wells.visible=opening.value>.001
  // Pitch around the main tyres while rotating and set the oleos on impact.
  root.position.copy(f.pos)
  root.position.y+=1.215*clamp(Math.sin(f.pitch),0,1)*clamp(1-f.agl/1.3)-f.touch*.068
  root.quaternion.copy(f.att)
  for(const leg of gear){
   const {strut,wheel,nose,hinge,k}=leg
   const retract=1-g
   strut.visible=g>.001
   strut.position.copy(hinge)
   strut.position.y+=f.touch*.07
   strut.rotation.order='ZXY'
   strut.rotation.x=-k*retract*.71
   strut.rotation.z=(nose?1.78:-1.36)*retract
   // Draw the wheel inboard before folding it forward, keeping the tyre
   // centre inside the well and the upper folding links under the wing.
   if(!nose){
    strut.position.z+=k*.08*retract
    strut.position.y-=.10*retract
   }
   strut.rotation.y=nose?clamp(f.yaw+.68*f.bank,-1,1)*.44*(1-smooth(f.ias,5,37))*g:0
   wheel.rotation.z=nose?f.noseSpin:f.spin
   wheel.rotation.order='XZY'
   wheel.rotation.x=k*retract*.71
   leg.door.visible=door>.002
   if(nose)leg.door.quaternion.setFromAxisAngle(noseAxis,-1.687*(1-door))
   else leg.door.rotation.x=k*1.22*(1-door)
  }
  driveNose()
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
  for(const lamp of spots)lamp.visible=g>.985&&f.gearDown
  strobe.material.opacity=f.time%1.56<.124?.76:.065
  open(clamp(f.burner+.31*(1-smooth(f.spool,.02,.47))));flame.update(f.time,f.burner,f.ias,f.pos.y)
 }
 return {root,update,joints,gear,reflections(amount){for(const m of mats)if(m.envMapIntensity!==undefined){
   m.userData.sky??=m.envMapIntensity
   m.envMapIntensity=m.userData.sky*amount
  }}}
}
