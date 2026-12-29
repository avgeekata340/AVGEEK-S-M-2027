import {mosques} from './cami.js'
import * as T from 'three'
import {V,pi,tau,rad,clamp,mix,group,grid,mesh,mat,flat,box,rod,bulb,ring,place,paint,blob,glow,rng,poly,batch} from './geo.js'
import {landscape} from './province.js'
import {city,footprints,bodies,levelled} from './city.js'
import {base} from './base.js'
import {facilities,indicators} from './golova.js'
import {airports,fieldsNear,inYard,airside} from './airports.js'
import {countryHeights,countryCover} from './turkey.js'
import {surveyed,west,north} from './region.js'
import {terrain} from './terrain.js'
import {atmosphere,day} from './daylight.js'
import {packCore} from './coverage.js'
import {heights,cells,unpack} from './region.js'
import {elevations} from './land.js'
import {obstacles,relief} from './engel.js'
import {device} from './kademe.js'
const rand=rng(99554)
export const asset=n=>globalThis.packedFlight?.[n]||'konya/'+n
function lowDetailRequested(){try{return ['min','low','fast'].includes(localStorage.getItem('bozkir-display')||device.start)}catch{return false}}
export async function textures(r){
 const t={},loader=new T.TextureLoader()
 const tasks=['aerial_asphalt_01','asphalt_02','grass_ground','cracked_concrete_02'].map(async k=>{
  let m=t[k]=await loader.loadAsync(asset(k+'.webp'))
  m.wrapS=T.RepeatWrapping
  m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=(k==='aerial_asphalt_01'||k==='asphalt_02')?(device.good?16:device.phone?2:4):device.good?8:1
 })
 const small=lowDetailRequested()||matchMedia('(pointer:coarse)').matches||r.capabilities.maxTextureSize<8192
 const data=async name=>{
  const response=await fetch(asset(name))
  if(!response.ok)throw Error(name)
  return response.arrayBuffer()
 }
 const open=name=>fetch(asset(name)).then(unpack)
 tasks.push(loader.loadAsync(asset('land.png')).then(m=>{t.near=packCore(m.image);m.dispose()}),
 Promise.all([data('ground.bin'),open('relief.bin'),open('tr-relief.bin')]).then(([buf,far,country])=>t.ground=elevations(new Uint16Array(buf),heights(far),countryHeights(country))),
 open('tr-cover.bin').then(buf=>t.country=countryCover(buf)),
 open('tr-ports.bin').then(buf=>t.ports=JSON.parse(new TextDecoder().decode(buf))),
 open('tr-city.bin').then(buf=>{t.city=JSON.parse(new TextDecoder().decode(buf));const taken=footprints(t.city);t.landmark=bodies(t.city);t.occupied=(x,z)=>inYard(x,z,18)||taken(x,z)}),
 data('town.bin').then(buf=>t.town=new Int32Array(buf)),
 open('cover.bin').then(buf=>t.cover=new Uint8Array(buf)),
 ...['homes','ways','mosques'].map(name=>open(name+'.bin').then(buf=>t[name]=cells(buf))))
 tasks.push(mosques().then(k=>t.shrines=k))
 await Promise.all(tasks)
 t.ground=levelled(t.ground,t.city,(x,z)=>airside(x,z,500))
 // Cover codes of a point: town, wood, water and dry ground, two bits each.
 t.coverAt=(x,z)=>{
  if(surveyed(x,z))return t.cover[Math.floor((z-north)/60)*6500+Math.floor((x-west)/60)]
  const c=t.country(x,z)
  return Math.round(c[0]/85)|Math.round(c[1]/85)<<2|Math.round(c[2]/85)<<4|Math.round(c[3]/85)<<6
 }
 return t
}
export function world(scene,r,t,prefs={range:1}){
 const sky=atmosphere(scene,r,t,prefs)
 const outdoor=new T.Group()
 scene.add(outdoor)
 const before=new Set(scene.children)
 const papi=indicators(scene)
 t.solids=obstacles(t)
 // Fields are built when they come near: there are far too many to build at once.
 t.atlas=new Map()
 const sites=new Map(),grounds=group(outdoor)
 function site(a){
  const root=group(grounds,a.x,a.h,a.z)
  root.rotation.y=-a.heading*rad
  let buildings,spin=()=>{}
  const shaded=[]
  if(a.code==='LTAG'||a.code==='LTAN'){
   const apron=group(root,-a.pair,0,1524)
   spin=base(apron,t);buildings=t.built;shaded.push(t.built)
  }
  if(a.code!=='LTAG'){buildings=group(root,...a.generic?[0,0,0]:{LTDB:[-699,0,-635],LTAF:[515,0,-965],LTFG:[330,0,-450],LTAN:[620,0,-300]}[a.code]);shaded.push(buildings)}
  const animate=facilities(root,a,buildings,t.ports)
  const cast=groundShadows(r,shaded,root,a);t.atlas.set(a.code,cast.texture)
  t.solids.add(relief(()=>shaded,{x:a.x,z:a.z,r:Math.max(1500,a.length/2+500),surface:t.ground}))
  sites.set(a.code,(time,cam)=>{
   animate(time,cam)
   if(root.visible)cast.refresh()
   if(root.visible)spin(time)
  })
 }
 function build(p,all){
  for(const a of fieldsNear(p.x,p.z))if(!sites.has(a.code)&&Math.hypot(a.x-p.x,a.z-p.z)<(matchMedia('(pointer:coarse)').matches?8500:14000)){site(a);if(!all)return}
 }
 const turf=terrain(scene,r,t,prefs),outside=landscape(scene,t,prefs),town=city(scene,t,prefs)
 const root=group(scene),tex=blob('#ffffff')
 function shade(x,z,w,d,opacity){
  let o=mesh(root,new T.PlaneGeometry(w,d),flat(0x07090f,{map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),x,.009,z)
  o.rotation.x=-pi/2;return o
 }
 shade(0,0,8,18,.6)
 const wheels=[[-1.26,1.215],[1.26,1.215],[0,-2.727]].map(([x,z])=>shade(x,z,1.33,1.44,.9))
 for(const o of [...scene.children])if(!before.has(o))outdoor.add(o)
 const step=(f,t,cam)=>{
  sky(f,t,cam);outdoor.visible=!f.training
  if(f.training){scene.position.set(0,0,0);return}
  turf.update(cam,t,f)
  build(cam.position);town(cam.position);papi(cam);for(const animate of sites.values())animate(t,cam)
  outside(t,f,cam)
  root.visible=f.agl<4
  root.position.copy(f.pos);root.position.y-=f.agl;root.rotation.y=-f.heading*rad
  root.children[0].material.opacity=.59*clamp(1-f.agl*.27)
  for(let w of wheels)w.material.opacity=.96*clamp(1-f.agl*2)
 }
 step.prime=p=>{build(p,true);town(p,true);turf.prime(p);t.solids.reset({pos:p})}
 return step
}

// Orthographic shadow atlas in runway coordinates. The base is static.
function groundShadows(r,built,root,a){
 const n=matchMedia('(pointer:coarse)').matches?512:1024
 const atlas=new T.WebGLRenderTarget(n,n*3,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const stamp=new T.ShaderMaterial({uniforms:{offset:{value:V(768,0,-2048)},sunUV:{value:new T.Vector2()}},depthWrite:false,depthTest:false,side:T.DoubleSide,
 vertexShader:`uniform vec2 sunUV;uniform vec3 offset;void main(){
    vec3 wp=(modelMatrix*vec4(position,1.)).xyz+offset;
    vec2 st=(vec2(wp.x,-wp.z)+wp.y*sunUV)/vec2(1536.,4096.);
    gl_Position=vec4(st*2.-1.,0.,1.);
 }`,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'})
 const scene=new T.Scene();scene.background=new T.Color(0xffffff)
 root.updateWorldMatrix(true,true)
 for(const part of built)part.traverse(m=>{
  if(!m.isMesh)return
  const p=new T.Mesh(m.geometry,stamp)
  p.frustumCulled=false;p.matrixAutoUpdate=false;p.matrix.copy(root.matrixWorld).invert().multiply(m.matrixWorld);scene.add(p)
 })
 const view=new T.OrthographicCamera(),drawn=new T.Vector2(99,99),now=day.uniforms.shadeDir.value
 // Redrawn after the sun has moved a few degrees, and only at a nearby field.
 function refresh(){
  if(drawn.distanceTo(now)<.09)return
  drawn.copy(now);stamp.uniforms.sunUV.value.set(now.x,-now.y).multiplyScalar(1.5).rotateAround(new T.Vector2(),a.heading*rad)
  r.setRenderTarget(atlas);r.render(scene,view);r.setRenderTarget(null)
 }
 refresh()
 return {texture:atlas.texture,refresh}
}
