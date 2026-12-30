import * as T from 'three'
import {V,clamp,mix,rng} from './geo.js'
import {day} from './daylight.js'
import {device} from './kademe.js'
// No saved or location-driven precipitation. A new session always starts dry.
export const moods=[['acik','Açık'],['yagmur','Yağmur'],['kar','Kar']]
export const weather={mood:'acik',rain:0,snow:0,cloud:0,wet:0}
export function setMood(v){
 weather.mood=moods.some(([k])=>k===v)?v:'acik'
 weather.rain=weather.snow=weather.wet=0
 weather.cloud=weather.mood==='yagmur'?.85:weather.mood==='kar'?.64:0
}
export function rainfall(scene){
 const n=device.phone?700:device.good?3200:1800,box=26,rand=rng(5150),A=new Float32Array(n*12),K=new Float32Array(n*8),idx=[]
 for(let i=0;i<n;i++){
  const p=[rand(),rand(),rand()]
  for(let k=0;k<4;k++){A.set(p,(i*4+k)*3);K.set([k%2?1:-1,k<2?0:1],(i*4+k)*2)}
  idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(A,3));g.setAttribute('look',new T.BufferAttribute(K,2));g.setIndex(idx)
 const u={flakes:{value:0},clock:{value:0},shift:{value:V()},trail:{value:V(0,-.3,0)},shade:{value:new T.Color()},thick:{value:0},near:{value:1}}
 // Every drop is a short streak along its way past the camera.
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec2 look;uniform vec3 shift,trail;uniform float near,flakes,clock;varying vec2 flakeUV;varying float side,fade;
  void main(){
   vec3 p=mod(position*${box}.-shift,${box}.)-${box/2}.;if(flakes>.5)p.xz+=.22*vec2(sin(clock*1.34+position.z*63.),cos(clock*.89+position.x*47.));
   float d=length(p);
   vec4 a=viewMatrix*vec4(cameraPosition+p,1.),b=viewMatrix*vec4(cameraPosition+p+trail,1.);
   vec4 v=mix(a,b,look.y);vec2 w=b.xy-a.xy;w=length(w)>1e-4?normalize(w):vec2(0.,1.);
   v.xy+=vec2(-w.y,w.x)*look.x*max(.0022,.00062*d);
   flakeUV=vec2(look.x,look.y*2.-1.);
   if(flakes>.5){
    v=a;
    v.xy+=flakeUV*max(.012,.0024*d)*(.72+.64*position.y);
    v.xyz+=mat3(viewMatrix)*trail*look.y;
   }
   side=look.x;fade=smoothstep(near,near+1.4,d)*(1.-smoothstep(8.,12.5,d));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying float side,fade;uniform vec3 shade;uniform float thick,flakes;varying vec2 flakeUV;
  void main(){gl_FragColor=vec4(shade,thick*fade*mix(1.-abs(side)*.7,1.-smoothstep(.3,1.,length(flakeUV)),flakes));}`})
 const drops=new T.Mesh(g,m);drops.frustumCulled=false;drops.renderOrder=40;drops.visible=false;drops.userData.noShadow=true;scene.add(drops)
 // Water on the windshield: beads that sit, and runs the airflow draws back.
 const s={time:{value:0},wet:{value:0},pace:{value:0},shade:u.shade}
 const glass=new T.Mesh(new T.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI*.62),new T.ShaderMaterial({uniforms:s,transparent:true,depthWrite:false,side:T.BackSide,
  vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 q;uniform float time,wet,pace;uniform vec3 shade;
  vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(41.3,289.1)),dot(p,vec2(113.5,71.9))))*43758.5453);}
  // x: light of the bead, y: how much of it is there
  vec2 bead(vec2 p,float n,float run,float at){
   p*=n;p.y+=run*at;vec2 i=floor(p);vec2 r=h(i),f=fract(p)-.5-(r-.5)*.55;f.y*=mix(1.,.34,clamp(run*.5,0.,1.));
   float size=(.07+.17*r.x*r.x)*step(r.y,wet*.75),d=length(f);if(size<.001)return vec2(0.);
   float in1=1.-smoothstep(size*.72,size,d);return vec2(clamp(-f.y/size*.75+.35,0.,1.),in1);
  }
  void main(){
   vec3 d=normalize(q);if(d.y<-.3)discard;
   // Lines meet at the nose, so runs flow back over the canopy.
   float a=atan(d.x,d.y+.35),b=acos(clamp(-d.z,-1.,1.));vec2 p=vec2(a*max(.35,sin(b)),b);
   vec2 one=bead(p,26.,0.,0.),two=bead(p+3.7,15.,.35+pace*1.6,-time),three=bead(p+9.1,52.,0.,0.);
   vec2 v=two.y>.01?two:one.y>.01?one:three*vec2(1.,.6);
   float alpha=v.y*(.16+.42*v.x)*smoothstep(-.3,-.05,d.y);if(alpha<.004)discard;
   gl_FragColor=vec4(shade*mix(.45,1.5,v.x),alpha*min(1.,wet*2.));}`}))
 glass.frustumCulled=false;glass.renderOrder=39;glass.visible=false;glass.scale.setScalar(3);glass.userData.noShadow=true;scene.add(glass)
 const flow=V(),fall=V()
 function update(f,time,cam,base,inside){
  const allowed=!f.training&&!day.held
  const snow=allowed&&weather.mood==='kar',rain=allowed&&weather.mood==='yagmur'
  const below=clamp((base+260-cam.position.y)/300)
  weather.cloud=rain?.85:snow?.64:0
  weather.rain=rain?below:0
  weather.snow=snow?1:0
  weather.wet=rain?1:0
  const on=(snow||rain)&&below>.02
  drops.visible=on;glass.visible=inside&&rain&&on
  if(!on)return
  u.flakes.value=snow?1:0
  u.clock.value=time%300
  if(snow)fall.set(.62,-1.52,.35)
  else fall.set(1.6,-8.5,.9)
  flow.copy(fall).addScaledVector(f.vel,f.onGround&&f.speed<1?0:-1)
  const c=cam.position;for(const k of ['x','y','z'])u.shift.value[k]=(((c[k]-fall[k]*time)%box)+box)%box
  // A frame's worth of movement, as the eye of a camera draws it.
  u.trail.value.copy(flow).multiplyScalar(snow?-.001:-1/34).clampLength(snow?0:.16,snow?.055:2.6);u.near.value=inside?2.6:1.1
  u.shade.value.copy(scene.fog.color).lerp(new T.Color(1,1,1),.35*day.light);u.thick.value=weather.rain*mix(.3,.42,day.light)
  if(snow){u.thick.value=.82*below;u.shade.value.setScalar(.48+.5*day.light)}
  if(glass.visible){glass.position.copy(c);glass.quaternion.copy(f.att);s.time.value=time%900;s.wet.value=weather.rain;s.pace.value=clamp((f.ias||0)/90,0,1.6)}
 }
 return {update}
}
