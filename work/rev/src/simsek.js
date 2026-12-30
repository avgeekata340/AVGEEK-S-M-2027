import * as T from 'three'
import {V,clamp,mix,rng,tau} from './geo.js'
import {airports} from './airports.js'
import {day} from './daylight.js'
// Thunderstorms standing over the country: a darker, thicker part of the cloud
// layer with rain below it, lit from inside and joined to the ground by
// lightning whose path is broken anew for every stroke.
const span=130000,lot=(a,b,c)=>{const q=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-Math.floor(q)}
const known=new Map()
function stormOf(i,j){
 const id=i+':'+j;if(known.has(id))return known.get(id)
 let s=null
 if(lot(i,j,1)<.6){
  const x=(i+.2+.6*lot(i,j,2))*span,z=(j+.2+.6*lot(i,j,3))*span
  // No storm stands over an airfield.
  if(!airports.some(a=>Math.hypot(a.x-x,a.z-z)<19000))s={x,z,r:9500+5500*lot(i,j,4)}
 }
 known.set(id,s);return s
}
export function storms(scene,u,coarse){
 const rand=rng(90210),storm=u.storm={value:new T.Vector4(0,0,1,0)},flash=u.flash={value:new T.Vector4(0,0,0,0)}
 const max=coarse?420:760,A=new Float32Array(max*12),B=new Float32Array(max*12),K=new Float32Array(max*12),idx=[]
 for(let k=0;k<max;k++)idx.push(k*4,k*4+1,k*4+2,k*4+2,k*4+1,k*4+3)
 const g=new T.BufferGeometry();for(const [n,a] of [['position',A],['other',B],['look',K]])g.setAttribute(n,new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage));g.setIndex(idx);g.setDrawRange(0,0)
 const glow={value:0},m=new T.ShaderMaterial({uniforms:{glow},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`attribute vec3 other,look;varying float side,part;
  void main(){
   vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.),b=projectionMatrix*modelViewMatrix*vec4(other,1.);
   vec2 d=b.xy/max(b.w,1.)-a.xy/max(a.w,1.);d=normalize(d+vec2(1e-6,0.))*look.y;
   // Half a pixel at least, however far away; the halo is ten times the core.
   float wide=max(3.2*projectionMatrix[1][1]/max(a.w,1.),.0008)*look.z*7.;
   side=look.x;part=look.z;a.xy+=vec2(-d.y*projectionMatrix[0][0]/projectionMatrix[1][1],d.x)*look.x*wide*a.w;gl_Position=a;}`,
  fragmentShader:`varying float side,part;uniform float glow;
  void main(){float r=abs(side),core=smoothstep(.2,.06,r),halo=pow(1.-r,3.)*.3;gl_FragColor=vec4((vec3(1.,.98,1.)*core*1.3+vec3(.55,.6,1.)*halo)*glow*min(1.,part*1.4),1.);}`})
 const bolt=new T.Mesh(g,m);bolt.frustumCulled=false;bolt.renderOrder=-900;bolt.visible=false;scene.add(bolt)
 // Rain below the cloud: a soft column, thickest through its middle.
 const wash={shade:{value:new T.Color()},time:{value:0},thick:{value:0}},rain=new T.Mesh(new T.CylinderGeometry(1,1.12,1,40,1,true).translate(0,.5,0),new T.ShaderMaterial({uniforms:wash,transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);n=normalize(vec3(position.x,0.,position.z));e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec2 q;varying vec3 n,e;uniform vec3 shade;uniform float time,thick;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){float face=clamp(dot(n,normalize(vec3(e.x,0.,e.z))),0.,1.),x=q.x*46.,y=q.y*2.4+time*.35;
   float streak=.5*s(vec2(x+q.y*3.,y))+.3*s(vec2(x*2.7+q.y*8.,y*1.7+4.))+.2*s(vec2(x*7.+q.y*20.,y*2.3+9.));
   float a=thick*face*face*(.35+.85*streak)*(.55+.45*q.y)*smoothstep(0.,.05,q.y);gl_FragColor=vec4(shade,clamp(a,0.,.86));}`}))
 rain.frustumCulled=false;rain.renderOrder=-1050;rain.visible=false;scene.add(rain)
 // Storms are rare: now and then one gathers for a few minutes, from the
 // afternoon until late at night and never in the morning.
 const state={on:Math.random()<.1,until:0},hours=m=>clamp((m-840)/60)+clamp((180-m)/60)
 let count=0,swell=0,then=0
 function piece(a,b,w){
  if(count>=max)return
  const o=count++*12
  for(let k=0;k<4;k++){const p=k<2?a:b,q=k<2?b:a;for(let c=0;c<3;c++){A[o+k*3+c]=p.getComponent(c);B[o+k*3+c]=q.getComponent(c)}K[o+k*3]=k%2?1:-1;K[o+k*3+1]=k<2?1:-1;K[o+k*3+2]=w}
 }
 // Each half of the path is broken again, sideways and by chance.
 function path(a,b,depth,w,fork){
  if(!depth){piece(a,b,w);return}
  const L=a.distanceTo(b),c=a.clone().lerp(b,.42+rand()*.16);c.x+=(rand()-.5)*L*.42;c.z+=(rand()-.5)*L*.42;c.y+=(rand()-.5)*L*.12
  path(a,c,depth-1,w,fork);path(c,b,depth-1,w,fork)
  if(fork&&depth>1&&rand()<.55){const d=c.clone().sub(a).multiplyScalar(.9+rand()*1.1),t=rand()*tau;d.x+=Math.cos(t)*L*.55;d.z+=Math.sin(t)*L*.55;d.y=-Math.abs(d.y)*(.5+rand()*.6);path(c,c.clone().add(d),Math.max(1,depth-1),w*.45,false)}
 }
 let next=0,start=-9,strokes=[],heard=null,power=1
 const nearest=p=>{const I=Math.floor(p.x/span),J=Math.floor(p.z/span);let best=null,near=1e9;for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){const s=stormOf(i,j);if(!s)continue;const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<near){near=d;best=s}}return [best,near]}
 return day.stormNow={storm,state,grow:()=>swell=1,flash,bolt,at:p=>nearest(p)[0],
  update(cam,time,base,ground,fogColor){
   const p=cam.position,[best,near]=nearest(p)
   if(time>state.until||time<then-5){if(state.until)state.on=!state.on&&Math.random()<.12;state.until=time+(state.on?260:300)}
   const gap=clamp(time-then,0,1);then=time;swell+=clamp((state.on?hours(day.minutes):0)-swell,-gap/40,gap/40)
   const enabled=day.weather?.mood==='yagmur'&&day.weather.cloud>0
   if(!enabled)heard=null
   const on=enabled&&best?clamp((74000-near)/14000)*swell:0
   storm.value.set(best?best.x-p.x:0,best?best.z-p.z:0,best?.r||1,on)
   // A rain front spreads its own ceiling over the aircraft.
   const front=day.weather?.cloud||0;if(front>on)storm.value.set(0,0,30000,front*.93)
   rain.visible=on>.02
   if(rain.visible){
    const y=(ground?.(best.x,best.z)||0);rain.position.set(best.x,y-60,best.z);rain.scale.set(best.r*.52,Math.max(200,base-y+260),best.r*.52)
    wash.shade.value.copy(fogColor).multiplyScalar(.62);wash.time.value=time;wash.thick.value=.95*on*clamp((near-best.r*.55)/3500)*clamp((64000-near)/26000)
   }
   if(on>.05&&(time>next||time<start-1)){
    next=time+1.6+rand()*5.2;start=time;power=.6+rand()*.6
    const a=rand()*tau,d=Math.sqrt(rand())*best.r*.62,x=best.x+Math.cos(a)*d,z=best.z+Math.sin(a)*d,y=ground?.(x,z)||0
    strokes=Array.from({length:2+Math.floor(rand()*3)},(_,k)=>k*(.07+rand()*.1));count=0
    if(rand()<.72){
     bolt.position.set(x,0,z);path(V(0,base+420,0),V((rand()-.5)*1500,y,(rand()-.5)*1500),coarse?5:6,1,true)
     for(const n of ['position','other','look']){const b=g.attributes[n];b.clearUpdateRanges();b.addUpdateRange(0,count*12);b.needsUpdate=true}
    }
    g.setDrawRange(0,count*6);strokes.x=x;strokes.y=base+500;strokes.z=z
    const far=Math.hypot(x-p.x,z-p.z);heard=far<26000?[time+far/340,far]:null
   }
   let v=0;for(const s of strokes)if(time>=start+s)v+=Math.exp(-(time-start-s)*17)
   v=Math.min(1.5,v)*power*on;if(time-start>1.2)v=0
   flash.value.set(strokes.x-p.x||0,strokes.y||0,strokes.z-p.z||0,v);glow.value=v*1.5;bolt.visible=count>0&&v>.02
   if(heard&&time>=heard[0]){day.onThunder?.(heard[1]);heard=null}
   // How much of the flash reaches the land around the aircraft.
   return v*clamp(1-Math.hypot((strokes.x||0)-p.x,(strokes.z||0)-p.z)/38000)
  }}
}
