import * as T from 'three'
import {V,pi,tau,rad,clamp,mix,group,grid,mesh,mat,flat,box,rod,bulb,ring,place,paint,blob,glow,rng,poly,batch} from './geo.js'
import {landscape} from './province.js'
import {base} from './base.js'
import {facilities,indicators} from './golova.js'
import {airports} from './airports.js'
import {terrain} from './terrain.js'
import {packCore} from './coverage.js'
import {heights,cells,unpack} from './region.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {elevations} from './land.js'
const suns=-.91,sun=V(Math.sin(suns),.272,-Math.cos(suns)).normalize()
const rand=rng(99554)
export const asset=n=>globalThis.packedFlight?.[n]||'konya/'+n
function lowDetailRequested(){try{return localStorage.getItem('bozkir-display')==='fast'}catch{return false}}
export async function textures(r){
 const t={},loader=new T.TextureLoader()
 const tasks=['sky','aerial_asphalt_01','asphalt_02','grass_ground','cracked_concrete_02'].map(async k=>{
  let m=t[k]=await loader.loadAsync(asset(k+'.webp'))
  m.wrapS=T.RepeatWrapping
  if(k!=='sky'){m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=(k==='aerial_asphalt_01'||k==='asphalt_02')?4:1}
 })
 const small=lowDetailRequested()||matchMedia('(pointer:coarse)').matches||r.capabilities.maxTextureSize<8192
 const data=async name=>{
  const response=await fetch(asset(name))
  if(!response.ok)throw Error(name)
  return response.arrayBuffer()
 }
 const open=name=>fetch(asset(name)).then(unpack)
 tasks.push(loader.loadAsync(asset('land.png')).then(m=>{t.near=packCore(m.image);m.dispose()}),
 Promise.all([data('ground.bin'),open('relief.bin')]).then(([buf,far])=>t.ground=elevations(new Uint16Array(buf),heights(far))),
 data('town.bin').then(buf=>t.town=new Int32Array(buf)),
 open('cover.bin').then(buf=>t.cover=new Uint8Array(buf)),
 ...['homes','ways','mosques'].map(name=>open(name+'.bin').then(buf=>t[name]=cells(buf))))
 const [hdr]=await Promise.all([new HDRLoader().loadAsync(asset('sky.hdr')),...tasks])
 t.env=hdr
 return t
}
function atmosphere(scene,r,tex,prefs){
 const sky=new T.Mesh(new T.SphereGeometry(92000,56,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{dome:{value:tex.sky},tm:{value:0},sun:{value:sun},h:{value:0},angle:{value:suns}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  uniform float tm,h,angle;uniform sampler2D dome; uniform vec3 sun;
  void main(){
   vec3 d=normalize(dir);float a=atan(d.x,-d.z)-angle;
   float p=asin(clamp(d.y,-1.,1.));
   float e=max(.002,p*1.28-.28*p*smoothstep(.28,1.52,p));
   vec2 uv=vec2(.6118+a/6.283185,.055+e*.594);
   float sh=min(1.,max(.0,p*4.));
   uv+=sh*vec2(tm*.00008+.002*sin(tm*.065+13.*e),.0025*sin(5.*a+tm*.052));
   // Unwrap the longitude gradient before mip selection at the seam.
   vec2 gx=dFdx(uv),gy=dFdy(uv);
   gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);
   vec3 c=pow(textureGrad(dome,uv,gx,gy).rgb,vec3(2.0833))*5.35;
   float l=dot(d,sun);float g=max(0.,l);
   float low=exp(-abs(p)*4.);
   c*=vec3(.78,.92,1.1)+vec3(.22,.084,-.094)*low;
   c+=low*vec3(.095,.058,.045);
   vec3 haze=vec3(.74,.803,.88);
   c=mix(haze,c,smoothstep(-.005,.05,p));
   c+=vec3(1.,.54,.22)*(.16*pow(g,13.)+.67*pow(g,105.)+1.1*pow(g,1400.)+13.*smoothstep(.999944,.999983,g));
   c=mix(c,vec3(.20,.185,.16),1.-smoothstep(-.23,-.03,d.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 // Draw the sky last among opaque geometry, after depth has rejected hidden pixels.
 sky.renderOrder=100
 
 tex.env.mapping=T.EquirectangularReflectionMapping
 scene.environment=tex.env;scene.environmentIntensity=.655
 scene.add(sky)
 const key=new T.DirectionalLight(0xffebd4,3.78)
 key.castShadow=true;key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.4,far:140})
 key.shadow.bias=-.00019;key.shadow.normalBias=.017;key.shadow.radius=2;key.shadow.autoUpdate=false
 scene.add(key,key.target,new T.HemisphereLight(0xe7edf4,0xbda897,.67))
 scene.fog=new T.FogExp2(0xd5e0e7,.000096)
 return (f,t,cam)=>{
  key.shadow.needsUpdate=r.shadowMap.enabled&&f.agl<48;sky.position.copy(cam.position);
  scene.fog.density=.000082/(prefs.range*(1+Math.max(0,cam.position.y)*.00019));sky.material.uniforms.tm.value=t;sky.material.uniforms.h.value=cam.position.y
  key.target.position.copy(f.pos);key.position.copy(f.pos).addScaledVector(sun,74)
 }
}

export function world(scene,r,t,prefs={range:1}){
 const sky=atmosphere(scene,r,t,prefs)
 const outdoor=new T.Group()
 scene.add(outdoor)
 const before=new Set(scene.children)
 const papi=indicators(scene)
 t.atlas=[]
 const sites=airports.map((a,i)=>{
  const root=group(scene,a.x,a.h,a.z)
  root.rotation.y=-a.heading*rad
  let buildings,spin=()=>{}
  const shaded=[]
  if(a.code==='LTAG'||a.code==='LTAN'){
   const apron=group(root,-a.pair,0,1524)
   spin=base(apron,t);buildings=t.built;shaded.push(t.built)
  }
  if(a.code!=='LTAG'){buildings=group(root,...{LTDB:[-699,0,-635],LTAF:[515,0,-965],LTFG:[330,0,-450],LTAN:[620,0,-300]}[a.code]);shaded.push(buildings)}
  const animate=facilities(root,a,buildings)
  t.atlas.push(groundShadows(r,shaded,root,a))
  return (time,cam)=>{
   animate(time,cam)
   if(root.visible)spin(time)
  }
 })
 const turf=terrain(scene,r,t,prefs),outside=landscape(scene,t,prefs)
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
  turf.update(cam,t)
  papi(cam);for(const animate of sites)animate(t,cam)
  outside(t,f,cam)
  root.visible=f.agl<4
  root.position.copy(f.pos);root.position.y-=f.agl;root.rotation.y=-f.heading*rad
  root.children[0].material.opacity=.59*clamp(1-f.agl*.27)
  for(let w of wheels)w.material.opacity=.96*clamp(1-f.agl*2)
 }
 step.prime=turf.prime
 return step
}

// Orthographic shadow atlas in runway coordinates. The base is static.
function groundShadows(r,built,root,a){
 const n=matchMedia('(pointer:coarse)').matches?512:1024
 const atlas=new T.WebGLRenderTarget(n,n*3,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const stamp=new T.ShaderMaterial({uniforms:{offset:{value:V(768,0,-2048)},sunUV:{value:new T.Vector2(2.902, -2.257).rotateAround(new T.Vector2(),a.heading*rad)}},depthWrite:false,depthTest:false,side:T.DoubleSide,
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
 r.setRenderTarget(atlas);r.render(scene,new T.OrthographicCamera());r.setRenderTarget(null)
 stamp.dispose()
 return atlas.texture
}
