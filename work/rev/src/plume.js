import * as T from 'three'
import {solo} from './aircraft.js'
export function exhausts(parent,profile=solo){
 const units=profile.engines.map(({at,yaw,radius,length,pitch=0,tight=false,squash=1,violet=false})=>{
  const fx=makePlume(parent,new T.Vector3(...at),yaw,pitch,tight,violet)
  fx.obj.scale.set(length/5.39,radius/.405*squash,radius/.405/squash)
  return fx
 })
 return {units,update:(time,stage,speed,h)=>units.forEach((u,i)=>u.update(time,Array.isArray(stage)?stage[i]:stage,speed,h))}
}
// Merkez çizgisi +X. Püskürtme hacmi metre cinsinden, orijin egzoz ağzı.
export function makePlume(parent,anchor,angle=0,pitch=0,tight=false,violet=false){
 const joint=new T.Group()
 joint.position.copy(anchor)
 joint.rotation.set(0,angle,pitch)
 parent.add(joint)
 // Filtered volume samples replace repeated lattice hashes in the ray marcher.
 const mobile=matchMedia('(pointer:coarse)').matches
 let seed=8831
 const values=Uint8Array.from({length:32**3},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24))
 const volume=new T.Data3DTexture(values,32,32,32)
 volume.format=T.RedFormat;volume.minFilter=volume.magFilter=T.LinearFilter
 volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;volume.needsUpdate=true
 const backing=new T.FramebufferTexture(384,224)
 backing.magFilter=backing.minFilter=T.LinearFilter
 const corner=new T.Vector2(-2000,-2000)
 const localEye=new T.Vector3()
 const uniforms={uEye:{value:localEye},uBackground:{value:backing},uOrigin:{value:corner},uFlow:{value:1},uTime:{value:0},uStage:{value:0},uNoise:{value:volume}}
 const material=new T.ShaderMaterial({
  defines:{RAY_STEPS:mobile?18:28,...(tight?{TIGHT:1}:{}),...(violet?{VIOLET:1}:{})},
  depthTest:true,depthWrite:false,side:T.FrontSide,transparent:true,
  toneMapped:false,blending:T.NormalBlending,uniforms,
  vertexShader:`varying vec3 point;
  varying vec3 eye;varying float depthB;uniform vec3 uEye;
  void main(){
   point=position;
   eye=uEye;depthB=projectionMatrix[3][2];
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec3 point;
  varying vec3 eye;varying float depthB;
  uniform sampler2D uBackground;uniform vec2 uOrigin;
  uniform float uTime,uStage,uFlow;
  uniform highp sampler3D uNoise;
  float hash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise(vec3 p){
    return texture(uNoise,(p+.5)/32.).r;
  }
  void main(){
    vec3 ray=normalize(point-eye);
    // Start at the cylindrical exhaust, not the enclosing volume's front face.
    // This keeps the plume behind the nozzle and rear stabilators on oblique views.
    vec3 safeRay=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))*max(abs(ray),vec3(.000001));
    vec3 ends=(mix(vec3(-.07,-.91,-.91),vec3(6.75,.91,.91),step(vec3(0.),ray))-point)/safeRay;
    float A=max(.000001,dot(ray.yz,ray.yz)), B=dot(point.yz,ray.yz);
    #ifdef TIGHT
    // Twin engine: bound the ray by the luminous core, so a nearby stabilator is
    // never covered by the empty rim of the volume.
    const float bound=.50;
    #else
    const float bound=.69;
    #endif
    float disc=B*B-A*(dot(point.yz,point.yz)-bound*bound);
    if(disc<=0.)discard;
    float nearT=max(0.,(-B-sqrt(disc))/A);
    float farT=min(min(ends.x,min(ends.y,ends.z)),(-B+sqrt(disc))/A);
    if(ray.x>0.)nearT=max(nearT,(.014-point.x)/safeRay.x);
    else farT=min(farT,(.014-point.x)/safeRay.x);
    if(farT<=nearT)discard;
    float ds=(farT-nearT)/float(RAY_STEPS);
    float range=max(.01,length(point-eye));
    float firstT=nearT;
    #ifndef TIGHT
    gl_FragDepth=gl_FragCoord.z-.5*depthB*gl_FragCoord.w*nearT/(range+nearT);
    #endif
    float t=uTime;
    float stroke=(.52+4.87*pow(uStage,.89))*uFlow+.019*sin(t*23.);
    vec3 sum=vec3(0.);float optical=0.;vec2 shift=vec2(0.);
    float off=.46+.08*hash(vec3(gl_FragCoord.xy,0.));
    for(int i=0;i<RAY_STEPS;i++){
      vec3 p=point+(nearT+(float(i)+off)*ds)*ray;
      float x=max(0.,p.x);
      float d=x/stroke;
      if(length(p.yz)>.79)continue;
      // The centreline is almost stationary at the lip, then mixes
      // progressively with the surrounding air.
      vec2 yz=p.yz-.034*d*d*vec2(sin(x*4.1-t*13.6),sin(x*4.6-t*11.5));
      float eddy=noise(vec3(x*1.93-t*6.8,yz*8.7));
      float q=exp(-5.7*dot(yz,yz))*ds*(1.-smoothstep(.38,1.62,d));
      optical+=q;
      shift+=q*(vec2(eddy,noise(vec3(x*3.-t*9.7,yz*6.3)))-.5);
      if(d>=1.05)continue;
      float n=noise(vec3(x*3.6-t*14.7,yz*24.));
      float turb=(eddy-.5)*.94+(n-.5)*.52;
      float phase=x*(6.04+1.6*(1.-uStage))+1.13*d+.7+.14*turb;
      float cells=cos(phase);
      float radius=(1.+.136*smoothstep(.02,.98,uStage))*(.349+.025*sin(phase)*exp(-2.*d))*(1.-.28*smoothstep(.26,.96,d));
      float r=length(yz)/radius+turb*(.062+.51*d);
      #ifdef VIOLET
       // Flat nozzles: a squared-off jet that rounds out as it mixes.
       float ex=mix(2.9,2.,smoothstep(.0,.4,d));
       r=pow(pow(abs(yz.x),ex)+pow(abs(yz.y),ex),1./ex)/radius+turb*(.05+.46*d);
      #endif
      float fade=1.-smoothstep(.065,1.01,d+.31*turb*d);
      float rim=1.-smoothstep(.745-d*.51,1.065+.78*d,r);
      float shock=exp(-14.*pow(abs(r-.65*abs(sin(phase*.5))),2.))*exp(-1.93*d);
      float core=exp(-2.48*r*r)*(1.-smoothstep(.18,.88,d));
      float mist=exp(-1.49*r*r);
      float hot=exp(-4.75*d);
      vec3 gas=mix(vec3(.37,.32,.46),vec3(.96,.43,.25),hot);
      #ifdef VIOLET
       gas=mix(vec3(.42,.2,.7),vec3(1.,.42,.55),hot);
      #endif
      vec3 body=gas*rim*(.82+.09*cells+.4*turb);
      vec3 center=mix(vec3(.84,.64,.78),vec3(1.72,1.02,.52),hot)*core*(.94+.23*cells+.25*turb);
      #ifdef VIOLET
       center=mix(vec3(.82,.5,1.),vec3(1.7,.86,.62),hot)*core*(.9+.55*cells+.2*turb);
      #endif
      vec3 band=vec3(.49,.36,.31)*shock;
      #ifdef VIOLET
       // Shock diamonds: bright knots down the centreline.
       float knot=pow(max(0.,cos(phase*1.55+.4)),7.)*exp(-7.*r*r)*exp(-1.7*d);
       band=vec3(.55,.3,.7)*shock+vec3(2.6,1.7,1.5)*knot;
      #endif
      vec3 haze=vec3(.105,.085,.14)*mist;
      #ifdef VIOLET
       fade*=smoothstep(.0,.5,x+.3*turb-.08);
      #endif
      sum+=ds*(body+center+band+haze)*fade*(1.-.18*d);
      #ifdef TIGHT
      if(sum.r+sum.b<.09)firstT=nearT+(float(i)+off)*ds;
      #endif
    }
    #ifdef TIGHT
    gl_FragDepth=gl_FragCoord.z-.5*depthB*gl_FragCoord.w*firstT/(range+firstT);
    #endif
    vec3 radiance=1.-exp(-sum*(1.05+.93*uStage));
    float alpha=max(.00001,max(radiance.r,radiance.b));
    gl_FragColor=vec4(radiance/alpha,alpha*.74*smoothstep(.0,.16,uStage));
    #ifdef VIOLET
     gl_FragColor.a*=.72;
    #endif
    vec2 uv=(gl_FragCoord.xy-uOrigin)/vec2(384.,224.);
    vec2 trim=min(uv,1.-uv);
    float coverage=smoothstep(.008,.11,min(trim.x,trim.y))*min(.75,optical*1.9)*uStage;
    if(coverage>.002){
      vec3 scene=texture2D(uBackground,uv+clamp(shift*14.,vec2(-3.2),vec2(3.2))/vec2(384.,224.)).rgb;
      float a=gl_FragColor.a;
      float b=(1.-a)*coverage;
      gl_FragColor=vec4((gl_FragColor.rgb*a+scene*b)/(a+b),a+b);
    }
  }`})
 const proxy=new T.Mesh(new T.BoxGeometry(6.82,1.82,1.82).translate(3.34,0,0),material)
 proxy.renderOrder=4
 joint.add(proxy)
 const burner=new T.Mesh(new T.CircleGeometry(.435,64),new T.ShaderMaterial({
  defines:tight?{DEEP:1}:{},transparent:true,depthWrite:false,toneMapped:false,uniforms,
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float uTime,uStage;
   void main(){
    float r=length(v),a=atan(v.y,v.x);
    #ifdef DEEP
     // Looking up the pipe: a white-hot middle, dark flame-holder rings and
     // spokes in front of it, and flame licking around the wall.
     float lick=.5+.5*sin(a*7.+uTime*19.)*sin(a*11.-uTime*31.);
     float heatD=exp(-2.1*r*r)*(.93+.07*sin(uTime*53.))+.16*lick*smoothstep(.35,.9,r);
     float bars=0.;for(int i=1;i<4;i++)bars=max(bars,1.-smoothstep(.012,.034,abs(r-.25*float(i))));
     bars=max(bars,(1.-smoothstep(.010,.028,abs(sin(a*6.))*r/6.))*smoothstep(.2,.3,r)*step(r,.76));
     vec3 fire=mix(vec3(.36,.05,.015),vec3(1.,.36,.08),smoothstep(.05,.45,heatD));
     fire=mix(fire,vec3(1.,.86,.56),smoothstep(.45,.95,heatD));
     fire*=1.-.42*bars;
     gl_FragColor=vec4(fire,(1.-smoothstep(.93,1.,r))*smoothstep(0.,.37,uStage));
     return;
    #endif
    float ribs=pow(abs(cos(11.*a)),8.);
    float flick=.046*sin(uTime*46.+a*13.)+.03*cos(r*41.-uTime*32.);
    float ring=.09*cos(r*44.)+.21*ribs+.69*(1.-r*r)+flick;
    vec3 heat=mix(vec3(1.,.33,.075),vec3(1.,.93,.67),clamp(ring+.18*uStage,0.,1.));
    gl_FragColor=vec4(heat,(1.-smoothstep(.88,1.,r))*smoothstep(0.,.37,uStage)*.98);
   }`
 }))
 burner.position.x=-.134;if(tight)burner.scale.setScalar(1.1);burner.rotation.y=Math.PI/2;burner.renderOrder=3
 // The round flame holder belongs to round nozzles only.
 if(!violet)joint.add(burner)
 const p=new T.Vector3(),eyeAt=new T.Vector3()
 proxy.onBeforeRender=(renderer,scene,camera)=>{
  localEye.setFromMatrixPosition(camera.matrixWorld)
  proxy.worldToLocal(localEye)
  corner.set(-2000,-2000)
  const w=renderer.domElement.width,h=renderer.domElement.height
  if(mobile||w<384||h<224||renderer.getRenderTarget())return
  p.set(2.45,0,0).applyMatrix4(proxy.matrixWorld)
  if(p.distanceTo(eyeAt.setFromMatrixPosition(camera.matrixWorld))*camera.fov>6100)return
  p.project(camera)
  if(p.z>1||Math.abs(p.x)>1.3||Math.abs(p.y)>1.4)return
  corner.set(Math.floor(T.MathUtils.clamp((p.x+1)*w/2-192,0,w-384)),Math.floor(T.MathUtils.clamp((p.y+1)*h/2-112,0,h-224)))
  renderer.copyFramebufferToTexture(backing,corner)
 }
 const lamp=new T.PointLight(0xffae70,0,1.84,1.62)
 // Avoid recompiling all scene materials when the flame ignites.
 if(!mobile)parent.add(lamp)
 lamp.position.copy(anchor);lamp.position.x-=.037
 joint.visible=false
 function update(time,stage,airspeed=0,height=0){
  uniforms.uFlow.value=1.+.115*Math.min(1,airspeed/320)+.07*Math.min(1,height/11500)
  let k=T.MathUtils.clamp(stage,0,1)
  uniforms.uTime.value=time%256
  uniforms.uStage.value=k
  lamp.intensity=(.18+.025*Math.sin(time*47)+.46*k)*k
  joint.visible=k>.003
 }
 return {obj:joint,update}
}
