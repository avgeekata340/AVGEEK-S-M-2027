import * as T from 'three'
import {V,clamp,mix,rng} from './geo.js'
import {day} from './daylight.js'
import {device} from './kademe.js'
// Weather: now and then a rain front passes. The clock of the real world and
// the place decide, so friends in one session stand under the same sky.
const key='avgeek.hava',slot=720,cell=110000
export const moods=[['oto','Kendiliğinden'],['acik','Açık'],['yagmur','Yağmur']]
export const weather={mood:'oto',rain:0,cloud:0,wet:0}
try{const v=localStorage.getItem(key);if(moods.some(m=>m[0]===v))weather.mood=v}catch{}
export function setMood(v){weather.mood=v;try{localStorage.setItem(key,v)}catch{}}
const lot=(a,b,c)=>{const q=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-Math.floor(q)}
/** How hard it rains by itself at a place: mostly not at all. */
export function forecast(x,z,seconds=Date.now()/1000){
 const v=lot(Math.floor(x/cell),Math.floor(z/cell),Math.floor(seconds/slot)%9973);return v<.13?.55+v*3.4:0
}
export function rainfall(scene){
 const n=device.phone?700:device.good?3200:1800,box=26,rand=rng(5150),A=new Float32Array(n*12),K=new Float32Array(n*8),idx=[]
 for(let i=0;i<n;i++){
  const p=[rand(),rand(),rand()]
  for(let k=0;k<4;k++){A.set(p,(i*4+k)*3);K.set([k%2?1:-1,k<2?0:1],(i*4+k)*2)}
  idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(A,3));g.setAttribute('look',new T.BufferAttribute(K,2));g.setIndex(idx)
 const u={shift:{value:V()},trail:{value:V(0,-.3,0)},shade:{value:new T.Color()},thick:{value:0},near:{value:1}}
 // Every drop is a short streak along its way past the camera.
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec2 look;uniform vec3 shift,trail;uniform float near;varying float side,fade;
  void main(){
   vec3 p=mod(position*${box}.-shift,${box}.)-${box/2}.;float d=length(p);
   vec4 a=viewMatrix*vec4(cameraPosition+p,1.),b=viewMatrix*vec4(cameraPosition+p+trail,1.);
   vec4 v=mix(a,b,look.y);vec2 w=b.xy-a.xy;w=length(w)>1e-4?normalize(w):vec2(0.,1.);
   v.xy+=vec2(-w.y,w.x)*look.x*max(.0022,.00062*d);
   side=look.x;fade=smoothstep(near,near+1.4,d)*(1.-smoothstep(8.,12.5,d));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying float side,fade;uniform vec3 shade;uniform float thick;
  void main(){gl_FragColor=vec4(shade,thick*fade*(1.-abs(side)*.7));}`})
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
 const old=V(),flow=V(),fall=V(1.6,-8.5,.9);let then=0,fresh=true
 function update(f,time,cam,base,inside){
  const gap=clamp(time-then,0,.5);then=time
  const want=f.training||day.held?0:weather.mood==='yagmur'?.85:weather.mood==='acik'?0:forecast(f.pos.x,f.pos.z)
  // A front needs a while to arrive; a new flight begins in the right weather.
  const ease=fresh||time<.2?1:gap/18;fresh=false
  weather.cloud+=clamp(want-weather.cloud,-ease,ease);
  const below=clamp((base+260-cam.position.y)/300)
  weather.rain=clamp(weather.cloud*1.6-.45,0,1)*below
  weather.wet+=clamp(Math.min(1,weather.rain*1.3)-weather.wet,-gap/70,ease>=1?1:gap/12)
  const on=weather.rain>.02;drops.visible=on;glass.visible=inside&&on
  if(!on){old.copy(cam.position);return}
  flow.copy(fall).addScaledVector(f.vel,f.onGround&&f.speed<1?0:-1)
  const c=cam.position;for(const k of ['x','y','z'])u.shift.value[k]=(((c[k]-fall[k]*time)%box)+box)%box
  // A frame's worth of movement, as the eye of a camera draws it.
  u.trail.value.copy(flow).multiplyScalar(-1/34).clampLength(.16,2.6);u.near.value=inside?2.6:1.1
  u.shade.value.copy(scene.fog.color).lerp(new T.Color(1,1,1),.35*day.light);u.thick.value=weather.rain*mix(.3,.42,day.light)
  if(inside){glass.position.copy(c);glass.quaternion.copy(f.att);s.time.value=time%900;s.wet.value=weather.rain;s.pace.value=clamp((f.ias||0)/90,0,1.6)}
 }
 return {update}
}
