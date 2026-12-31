import {opened,gl1} from './gl1.js'
import {dressCarts} from './ordnance-art.js'
import {hangarAO,hangarGrade} from './preferences.js'
import {ambientOcclusion} from './occlusion.js'
import {surfaces} from './finish.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {airframe} from './airframe.js'
import {phantomFrame} from './phantom.js'
import {Flight} from './flight.js'
import {model,link,release} from './models.js'
import {tankerApron} from './tankerapron.js'
import {istanbulApron} from './istanbul.js'

const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
// Baked files use the airframe axes: X aft, Z up. The group turns them like the jets.
const align=o=>{o.rotation.y=-Math.PI/2;return o}
const HOME=new T.Vector3(0,1.55,-.2),RAMP=new T.Vector3(0,4.2,1.5),WIDE=new T.Vector3(0,6.4,1)
const floorShader={
 uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},light:{value:null},gloss:{value:1}},
 vertexShader:`uniform mat4 textureMatrix;varying vec4 mirror;varying vec3 world;
  void main(){mirror=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D tDiffuse,light;uniform float gloss;varying vec4 mirror;varying vec3 world;
  float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float band(float d,float w){float a=fwidth(d);return clamp((w-abs(d))/max(a,1e-4)+.5,0.,1.)*min(1.,2.*w/max(a,1e-4)+.12);}
  void main(){
   vec2 p=vec2(world.z,world.x);
   vec3 lit=texture2D(light,vec2(p.x/60.+.5,p.y/46.+.5)).rgb*1.9;
   float cloud=noise(p*.42)*.55+noise(p*1.7)*.3+noise(p*7.)*.15;
   float tone=.205*(.86+.28*cloud);
   vec2 cell=p/4.;vec2 seam=abs(fract(cell-.5)-.5)*4.;
   tone*=.965+.07*hash(floor(cell)+7.);
   tone*=1.-.62*max(band(seam.x,.011),band(seam.y,.011));
   float r=length(p*vec2(1.,1.36)+vec2(.3,0.));
   float ring=band((r-11.1)*.86,.055);
   float side=band(abs(p.y)-15.6,.05);
   float dash=band(abs(p.y)-16.35,.21)*step(.5,fract(p.x*.42));
   float paint=max(ring,max(side,dash*.72))*(.82+.18*noise(p*9.));
   tone=mix(tone,.62,paint);
   vec3 view=normalize(cameraPosition-world);
   float fresnel=.035+.62*pow(1.-max(view.y,0.),3.4);
   vec2 q=mirror.xy/mirror.w;float spread=.0028+.0042*cloud;
   vec3 glare=vec3(0.);float sum=0.;
   for(int i=0;i<26;i++){
    float k=(float(i)+.5)/26.,a=float(i)*2.39996,w=1.-.55*k;
    glare+=w*min(texture2D(tDiffuse,q+spread*sqrt(k)*vec2(cos(a),1.9*sin(a))).rgb,vec3(3.4));sum+=w;
   }
   vec3 c=tone*lit+gloss*fresnel*(1.12-.42*cloud)*glare/sum;
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}
/** Live hangar behind the aircraft menu. Renders only when something moves. */
export function bay(canvas,report){
 const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches
 const r=new T.WebGLRenderer(opened({canvas,antialias:true,powerPreference:'high-performance'}))
 const ao=ambientOcclusion(r,touch,true),intensity=hangarAO(touch),grade=hangarGrade()
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.06
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.12,120);scene.background=new T.Color(0x0c0c0c)
 const key=new T.DirectionalLight(0xfff6ea,2.1);key.position.set(13,17,-9);key.castShadow=true
 key.shadow.mapSize.setScalar(touch?1024:2048);Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:46});key.shadow.normalBias=.02;key.shadow.bias=-.0003;key.shadow.radius=3
 const fill=new T.DirectionalLight(0xdfe9f5,.75);fill.position.set(-14,8,10)
 scene.add(key,fill,new T.HemisphereLight(0xeaf0f6,0x9a9a98,.62))
 const loader=new GLTFLoader(),read=async name=>(await loader.parseAsync(await model(name),'')).scene
 const f=new Flight();f.surface=()=>0
 const craft=new Map(),maps=new Map();let shown=''
 let room=null,stores=null,floor=null,env=null,current=null,wanted=null,closed=false,frame=0,last=0,dirty=true,drawn=false
 const start=innerWidth<innerHeight?.5:.91
 const eye={yaw:start,lift:.32,far:27},goal={yaw:start,lift:.32,far:27},aim=HOME.clone(),look=HOME.clone()
 let ramp=null,outside=false;const ramps={}
 const wake=()=>{dirty=true;if(!frame&&!closed)frame=requestAnimationFrame(step)}
 const ready=(async()=>{
  const [hall,arms]=await Promise.all([read('hangar'),read('arsenal')])
  if(closed)return
  const skin=new T.MeshBasicMaterial({vertexColors:true})
  skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vColor.rgb*vColor.rgb*4.;')}
  hall.traverse(o=>{if(o.isMesh)o.material=skin});room=align(hall)
  // Reflections on the aircraft come from this very room.
  const box=new T.Scene(),copy=room.clone(),slab=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshBasicMaterial({color:0x6b6b6b}))
  slab.rotation.x=-Math.PI/2;copy.position.y=slab.position.y=-2.4;box.add(copy,slab)
  const bake=new T.PMREMGenerator(r);env=bake.fromScene(box,.012,.1,90).texture;bake.dispose()
  // Keep the baked lighting for the reflection capture. In the live room,
  // the glTF carries no normals, so recover face normals from the mesh.
  const hallFinish=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,metalness:.23,roughness:.62})
  hallFinish.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   vec3 bakedHall=vColor.rgb*vColor.rgb*4.;
   diffuseColor.rgb=bakedHall*.68;
   totalEmissiveRadiance+=bakedHall*.32+max(bakedHall-vec3(.65),vec3(0.))*.5;`)}
  surfaces({alloy:[hallFinish]})
  room.traverse(o=>{if(o.isMesh){if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();o.material=hallFinish;o.receiveShadow=true}})
  skin.dispose()
  scene.environment=env;scene.environmentIntensity=.8;scene.add(room)
  dressCarts(arms);stores=align(arms);stores.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=o.name!=='Logo'})
  scene.add(stores)
 })()
 async function light(name){
  if(!maps.has(name)){
   const t=await new T.TextureLoader().loadAsync(link('floor-'+name,'.jpg'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;maps.set(name,t)
  }
  return maps.get(name)
 }
 function ground(t){
  if(!floor){
   const size=touch?640:1280
   floor=new Reflector(new T.PlaneGeometry(60,46),{shader:floorShader,textureWidth:size,textureHeight:size,multisample:touch||gl1.on?0:4})
   floor.rotation.set(-Math.PI/2,0,-Math.PI/2);scene.add(floor)
  }
  floor.material.uniforms.light.value=t
 }
 async function show(p){
  wanted=p.file;report(craft.has(p.file)?1:0)
  const shade=light(p.floor||p.file);shade.catch(()=>{})
  const data=craft.has(p.file)||p.build?null:await model(p.file,x=>{if(wanted===p.file)report(Math.min(.97,x))})
  await ready
  const t=await shade
  if(closed||wanted!==p.file)return
  if(!craft.has(p.file)){
   const jet=p.build?p.build():(await loader.parseAsync(data,'')).scene
   if(closed)return
   // Quick swaps can load one aircraft twice; only the first copy enters the hangar.
   if(!craft.has(p.file)){
   f.phantom=!!p.phantom;f.reset();f.pos.set(0,0,0);Object.assign(f,{agl:0,burner:0,stick:0,gear:1,gearDown:true,aoa:0,ias:0,touch:0,spool:0,time:1.3});f.att.identity()
   if(p.heavy&&!ramps[p.file]){const ramp=ramps[p.file]=p.airliner?istanbulApron(touch,()=>{wake()},p.triple?-31.2:-28.7):tankerApron(jet,touch,()=>{wake()},p);const box=new T.Scene(),bake=new T.PMREMGenerator(r);box.add(ramp.dome.clone());ramp.env=bake.fromScene(box,0,.1,1000).texture;bake.dispose();scene.add(ramp.root)}
   const holder=new T.Group();scene.add(holder)
   const plane=(p.frame||(p.phantom?phantomFrame:airframe))(holder,jet,p.heavy?ramps[p.file].env:env,p);plane.reflections(1.25)
   if(p.display){f.phase=0;Object.assign(f,{bayOpen:1,sideOpen:1,flap:0,speedBrakeAngle:0,yaw:0,bank:0,pitch:0});p.display(jet)?.then?.(()=>{r.shadowMap.needsUpdate=true;wake()})}
   craft.set(p.file,{holder,plane,phantom:!!p.phantom})
   }
  }
  if(wanted!==p.file){craft.get(p.file).holder.visible=false;return}
  ramp=ramps[p.file]||ramp;leave(!!p.heavy)
  for(const [name,c] of craft)c.holder.visible=name===p.file
  if(touch)for(const k in ramps)if(k!==p.file){drop(ramps[k].root);delete ramps[k]}
  if(touch)for(const [name,c] of craft)if(name!==p.file){drop(c.holder);craft.delete(name);release(name)}
  stores.traverse(o=>{if(o.name.startsWith('Load_'))o.visible=o.name==='Load_'+p.file})
  current=craft.get(p.file);ground(t);floor.visible=!outside;r.shadowMap.needsUpdate=true
  if(shown!==p.file){shown=p.file;goal.far=p.far||27;goal.lift=p.heavy?.2:.32} // a shorter aircraft fills the picture as well
  if(!drawn&&!calm){eye.yaw=goal.yaw+.5;eye.far=goal.far*1.12}
  drawn=true;wake();report(2)
 }
 // The tanker is shown on its own ramp in the open; everybody else in the hangar.
 function leave(out){
  outside=out;for(const k in ramps)ramps[k].root.visible=out&&ramps[k]===ramp;room.visible=stores.visible=!out;if(floor)floor.visible=!out
  scene.fog=out?ramp.fog:null;scene.environment=out?ramp.env:env;scene.environmentIntensity=out?.5:.8;r.toneMappingExposure=out?.82:1.06
  key.color.setHex(out?0xfff0d8:0xfff6ea);key.intensity=out?3.4:2.1;key.position.set(...(out?[-46,58,-52]:[13,17,-9]));fill.intensity=out?.15:.75
  const k=out?(touch?60:88):15;Object.assign(key.shadow.camera,{left:-k,right:k,top:k*(out?.7:1),bottom:-k*(out?.7:1),near:1,far:out?260:46});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=out?.06:.02;const n=touch?1024:out?4096:2048;if(key.shadow.mapSize.x!==n){key.shadow.mapSize.setScalar(n);key.shadow.map?.dispose();key.shadow.map=null}
  cam.near=out?.5:.12;cam.far=out?1000:120;cam.updateProjectionMatrix();aim.copy(home())
 }
 const home=()=>outside?wide()?WIDE:RAMP:HOME,wide=()=>[shown,wanted].some(k=>k==='a350'||k==='b777')
 function drop(o){
  o.traverse(m=>{
   m.geometry?.dispose()
   for(const a of [].concat(m.material||[])){for(const v of Object.values(a))if(v?.isTexture&&v!==env)v.dispose();a.dispose()}
  });o.removeFromParent()
 }
 // Keep the camera inside the walls and outside the airframe.
 const dir=new T.Vector3()
 function reach(at,yaw,lift){
  dir.set(Math.sin(yaw)*Math.cos(lift),Math.sin(lift),-Math.cos(yaw)*Math.cos(lift))
  let far=outside?wide()?175:120:60
  for(const [k,lo,hi] of outside?wide()?[['x',-170,170],['y',-20,80],['z',-150,170]]:[['x',-110,110],['y',-20,46],['z',-70,72]]:[['x',-21.3,21.3],['y',-9,9.7],['z',-27.6,27.6]])if(Math.abs(dir[k])>1e-4)far=Math.min(far,((dir[k]>0?hi:lo)-at[k])/dir[k])
  const s=outside?wide()?[27,10,36]:[17,6.2,22]:[6.6,2.9,10.8],o=[at.x/s[0],(at.y-2)/s[1],at.z/s[2]],d=[dir.x/s[0],dir.y/s[1],dir.z/s[2]]
  const a=d[0]**2+d[1]**2+d[2]**2,b=o[0]*d[0]+o[1]*d[1]+o[2]*d[2],c=o[0]**2+o[1]**2+o[2]**2-1
  const near=Math.max(1.5,(Math.sqrt(Math.max(0,b*b-a*c))-b)/a+.35)
  return [near,Math.max(near,far)]
 }
 function place(){
  const [near,far]=reach(look,eye.yaw,eye.lift),d=clamp(eye.far,near,far)
  cam.position.copy(look).addScaledVector(dir,d)
  const q=(cam.position.z/13.4)**2+(cam.position.x/10.4)**2
  if(outside)cam.position.y=Math.max(cam.position.y,1.1);else cam.position.y=Math.max(cam.position.y,mix(.42,1.45,smooth(q,.42,.68)))
  cam.lookAt(look);cam.updateMatrixWorld()
 }
 function step(now){
  frame=0
  if(closed)return
  const dt=Math.min(.05,(now-last)/1000||.016);last=now
  const k=1-Math.exp(-dt*9),old=[eye.yaw,eye.lift,eye.far,look.x,look.y,look.z]
  eye.yaw+=(goal.yaw-eye.yaw)*(drawn&&!moved?1-Math.exp(-dt*2.6):k);eye.lift+=(goal.lift-eye.lift)*k;eye.far+=(goal.far-eye.far)*k;look.lerp(aim,k)
  const moving=[eye.yaw,eye.lift,eye.far,look.x,look.y,look.z].some((v,i)=>Math.abs(v-old[i])>2e-4)
  if(moving||dirty){dirty=false;draw()}
  if(moving)frame=requestAnimationFrame(step)
  else last=0
 }
 function draw(){
  if(!drawn)return
  place()
  current.plane.update(f,0,false,cam,canvas.height)
  if(outside)r.render(scene,cam);else ao.render(scene,cam,intensity,grade)
 }
 function size(){
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight,aspect=w/h
  r.setPixelRatio(Math.min(devicePixelRatio*(touch?1:1.25),touch?1.8:2,Math.sqrt((touch?1.5e6:5e6)/(w*h))));r.setSize(w,h,false)
  cam.aspect=aspect;cam.fov=clamp(2*Math.atan(Math.tan(.475)/Math.max(aspect,.1))*180/Math.PI,29,72)
  // On upright phones the aircraft sits a little above the caption.
  if(aspect<1)cam.setViewOffset(w,h,0,h*.06,w,h);else cam.clearViewOffset()
  cam.updateProjectionMatrix();wake()
 }
 let moved=false
 const fingers=new Map(),ray=new T.Raycaster(),flat=new T.Plane(),hit=new T.Vector3(),view=new T.Vector3()
 function zoom(factor,x,y){
  moved=true
  const [near,far]=reach(aim,goal.yaw,goal.lift),from=clamp(goal.far,near,far)
  let to=clamp(from*factor,1.5,outside?96:27)
  if(to<from){
   const box=canvas.getBoundingClientRect()
   ray.setFromCamera({x:(x-box.left)/box.width*2-1,y:1-(y-box.top)/box.height*2},cam)
   cam.getWorldDirection(view);flat.setFromNormalAndCoplanarPoint(view,look)
   if(ray.ray.intersectPlane(flat,hit)){
    aim.lerp(hit,1-to/from);outside?aim.set(clamp(aim.x,-19,19),clamp(aim.y,.8,12),clamp(aim.z,-19,22)):aim.set(clamp(aim.x,-5.4,5.4),clamp(aim.y,.7,4.7),clamp(aim.z,-9.2,8.6))
   }
  }else aim.lerp(home(),clamp((to-from)/Math.max(.01,(outside?74:24)-from),0,1))
  goal.far=to;wake()
 }
 const mid=()=>{const [a,b]=[...fingers.values()];return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.classList.add('held')
 }
 canvas.onpointermove=e=>{
  const p=fingers.get(e.pointerId)
  if(!p)return
  if(fingers.size===2){
   const [,,a]=mid();p.x=e.clientX;p.y=e.clientY
   const [x,y,b]=mid();if(a>8&&b>8)zoom(a/b,x,y)
   return
  }
  if(fingers.size>2)return
  const speed=.0052*clamp(goal.far/15,.32,1)
  goal.yaw-=(e.clientX-p.x)*speed;goal.lift=clamp(goal.lift+(e.clientY-p.y)*speed*.8,-.12,1.0)
  p.x=e.clientX;p.y=e.clientY;moved=true;wake();report(3)
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{fingers.delete(e.pointerId);if(!fingers.size)canvas.classList.remove('held')}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-160,160)*.0016),e.clientX,e.clientY);report(3)}
 canvas.ondblclick=()=>{Object.assign(goal,{yaw:goal.yaw+Math.atan2(Math.sin(start-goal.yaw),Math.cos(start-goal.yaw)),lift:outside?.2:.32,far:outside?74:27});aim.copy(home());wake()}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!closed)report(-1)})
 const watch=new ResizeObserver(size);watch.observe(canvas);size()
 return {show,
  zoom(k){zoom(k,innerWidth/2,innerHeight/2)},
  picture(){if(!drawn)return '';draw();return canvas.toDataURL('image/jpeg',.86)},
  close(){
   closed=true;cancelAnimationFrame(frame);watch.disconnect()
   ao.dispose();drop(scene);env?.dispose();ramp?.env.dispose();for(const t of maps.values())t.dispose();floor?.dispose();r.dispose();r.forceContextLoss()
  }}
}
