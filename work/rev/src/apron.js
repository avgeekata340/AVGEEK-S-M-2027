import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

// Distances in metres. The background plate and the light probe are
// two resolutions of the same photographic panorama.
export async function makeApron(renderer,scene,aircraft){
 const load=new T.TextureLoader()
 const src=n=>typeof packedApron==='undefined'?'apron/'+n:packedApron[n]
 const [sky,env,slabs,aggregate,normals,roughness]=await Promise.all([
  load.loadAsync(src('horizon.webp')),new HDRLoader().loadAsync(src('sky.hdr')),
  ...['ciment.webp','tarmac.webp','nor_gl.jpg','rough.jpg'].map(name=>load.loadAsync(src(name)))
 ])
 sky.colorSpace=slabs.colorSpace=aggregate.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.RepeatWrapping
 env.mapping=T.EquirectangularReflectionMapping
 const group=new T.Group();scene.add(group);group.visible=false
 const dome=new T.Mesh(new T.SphereGeometry(112,96,48),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,toneMapped:false,
  uniforms:{skyMap:{value:sky}},
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform sampler2D skyMap;
  void main(){
    vec3 n=normalize(d);
    float a=atan(n.x,-n.z)-.555;
    float u=.622+(a+.55*sin(a))/6.2831853;
    float v=.478+asin(clamp(n.y,-1.,1.))*.482;
    vec3 color=texture2D(skyMap,vec2(u,v)).rgb;
    gl_FragColor=vec4(mix(color*vec3(.91,.96,1.02),vec3(.48,.54,.6),.10),1.);
    #include <colorspace_fragment>
  }`
 }))
 dome.position.set(0,1.7,0);dome.renderOrder=-2;group.add(dome)
 for(let t of [slabs,aggregate,normals,roughness]){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 }
 const paving=new T.MeshStandardMaterial({map:slabs,roughnessMap:roughness,normalMap:normals,metalness:.018,roughness:.98})
 paving.normalScale.set(.39,.39)
 paving.onBeforeCompile=s=>{
  s.uniforms.aggregate={value:aggregate};s.uniforms.horizon={value:sky}
  s.fragmentShader=`uniform sampler2D aggregate,horizon;
  float hashSlab(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  float stripe(float d,float w){
   float aa=clamp(fwidth(d)*.61,.001,.52);
   // Integrate pixel coverage where joints are narrower than a pixel.
   return clamp((w+aa-abs(d))/(2.*aa),0.,min(w/aa,1.));
  }
  `+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 pos=vec2(vMapUv.x,-vMapUv.y)*3.5;
    float x=pos.x,z=pos.y;
    vec3 grain=texture2D(map,vMapUv).rgb;
    vec3 tarmac=texture2D(aggregate,pos*.039).rgb;
    float fine=texture2D(aggregate,pos*.18).r;
    float pores=texture2D(map,pos*2.1).r;
    vec2 slabUV=(pos+vec2(2.,2.58))/vec2(5.4,5.2);
    vec2 ds=abs(fract(slabUV+.5)-.5)*vec2(5.4,5.2);
    float joint=min(ds.x,ds.y)+(pores-.11)*.048;
    float rangeZ=length(vViewPosition);
    float nearDetail=1.-smoothstep(19.,42.,rangeZ);
    float tar=stripe(joint,.013)*nearDetail;
    float lip=stripe(joint,.036)*nearDetail;
    float slab=hashSlab(floor(slabUV));
    vec3 slabTint=mix(vec3(.925,.959,.982),vec3(1.09,1.034,.98),slab);
    vec3 cement=grain*slabTint*(1.23+1.49*tarmac.g+.96*fine);
    cement*=1.-.175*lip;
    cement=mix(cement,vec3(.022,.021,.018),tar*.89);
    float lane=smoothstep(44.89,45.04,abs(z));
    vec3 base=mix(cement,tarmac*vec3(.465,.509,.558),lane);
    float marks=texture2D(aggregate,vec2(z*1.5,x*.031)).r;
    float rubber=1.-smoothstep(.08,.62,abs(abs(z)-1.25));
    base*=1.-rubber*clamp(.42-1.16*marks,0.,.39)*smoothstep(-1.,.4,x);
    // Lead-in route, transverse stop bar at the nose gear, apron boundary
    // and dashed service lane. Paint wears with the asphalt and across joints.
    float park=mod(z+13.,26.)-13.;
    float route=max(max(-2.73-x,x-28.),abs(park));
    float arc=max(max(28.-x,-park),abs(length(vec2(x-28.,park-12.))-12.));
    float stop=max(abs(x+2.73),abs(park)-.83);
    float yellow=min(min(route,arc),min(stop,abs(x-40.)));
    float keep=max(abs(abs(park)-9.65),max(-11.7-x,x-17.));
    float edge=max(abs(x+11.7),abs(park)-9.65);
    float red=min(keep,edge);
    float white=min(abs(abs(z)-45.6),max(abs(x+15.8),abs(mod(z+2.,4.)-2.)-1.1));
    float wear=clamp(.94+grain.r*1.6-fine*1.36+pores*.36-.44*tar,.16,.99);
    wear*=1.-smoothstep(36.,76.,rangeZ);
    base=mix(base,vec3(.016,.019,.021),stripe(yellow,.117)*wear*.84);
    base=mix(base,vec3(.81,.47,.047),stripe(yellow,.073)*wear);
    base=mix(base,vec3(.63,.075,.042),stripe(red,.076)*wear);
    base=mix(base,vec3(.75,.756,.702),max(stripe(white,.086),stripe(red-.144,.032))*wear);
    diffuseColor.rgb*=base;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor*.75+.31,.825,.96);
  `).replace('#include <colorspace_fragment>',`
   #include <colorspace_fragment>
   // Blend into the corresponding part of the horizon plate. Match the
   // photographic height, keeping the apron continuous in every azimuth.
   float radial=length(pos);
   float beyond=smoothstep(36.,108.,radial);
   float yaw=atan(pos.x,-pos.y)-.555;
   vec2 hd=vec2(.622+(yaw+.55*sin(yaw))/6.2831853,.478-.482*atan(1.704,max(1.,radial)));
   vec3 back=texture2D(horizon,hd).rgb;
   back=mix(back*vec3(.91,.96,1.02),vec3(.48,.54,.60),.10);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(back,1.)).rgb,beyond);
  `).replace('#include <lights_physical_fragment>',`
   #include <lights_physical_fragment>
   material.specularColor*=.40;
   material.specularF90*=.32;
  `)
 }
 const geom=new T.PlaneGeometry(300,300);geom.rotateX(-Math.PI*.5)
 const uv=geom.getAttribute('uv'),p=geom.getAttribute('position')
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/3.5,-p.getZ(i)/3.5)
 const floor=new T.Mesh(geom,paving);floor.position.y=-.004;floor.receiveShadow=true;group.add(floor)
 const sun=new T.DirectionalLight(0xffeed1,2.42)
 sun.position.set(20,22,-45);sun.target.position.set(3,0,0);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-19,right:22,top:15,bottom:-15,near:1,far:105})
 sun.shadow.normalBias=.008;sun.shadow.bias=-.00013;sun.shadow.radius=2.8
 sun.shadow.camera.updateProjectionMatrix()
 group.add(sun,sun.target,new T.HemisphereLight(0xe4edff,0xcab899,.53))
 const fill=new T.DirectionalLight(0xfff8ef,1.17)
 fill.position.set(-8,10,7);group.add(fill)
 aircraft.traverse(o=>{
  if(!o.isMesh)return
  const glass=o.material.name.includes('polikarbonat')||o.material.name==='Optik'
  o.castShadow=!glass;o.receiveShadow=!glass
 })
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const studioEnv=scene.environment,studioLights=scene.children.filter(o=>o.isLight)
 let shown=false
 return (enabled,cam,changed)=>{
  if(enabled!==shown){
   shown=enabled;group.visible=shown
   studioLights.forEach(d=>d.visible=!shown)
   scene.environment=shown?env:studioEnv
   scene.environmentRotation.y=shown?-2.24:0
   scene.environmentIntensity=shown?.57:.61
   renderer.toneMappingExposure=shown?1.08:1.025
   changed=true
  }
  if(shown){
   let scale=Math.max(1,cam.position.length()/82)
   dome.scale.setScalar(scale)
   if(changed)renderer.shadowMap.needsUpdate=true
  }
 }
}
