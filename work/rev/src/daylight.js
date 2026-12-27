import * as T from 'three'
import {V,rad,tau,clamp,mix} from './geo.js'
// Sun and moon for Adana in June, local clock time.
export const presets=[[330,'Gün doğumu'],[480,'Sabah'],[780,'Öğle'],[1110,'Akşamüstü'],[1185,'Gün batımı'],[1380,'Gece']]
export const speeds=[[60,'1 sn = 1 dk'],[1,'Gerçek zaman'],[0,'Sabit saat']]
const lat=36.97*rad,tilt=23.2*rad,ramp=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export function sunAt(minutes,out=V()){
 // The clock runs 40 minutes ahead of the sun at this longitude.
 const h=(minutes-40-720)/1440*tau,up=Math.sin(lat)*Math.sin(tilt)+Math.cos(lat)*Math.cos(tilt)*Math.cos(h)
 const east=-Math.cos(tilt)*Math.sin(h),north=Math.sin(tilt)*Math.cos(lat)-Math.cos(tilt)*Math.cos(h)*Math.sin(lat)
 return out.set(east,up,-north)
}
export const day={minutes:1110,speed:60,sun:sunAt(1110),light:1,night:0,held:false,
 uniforms:{daylight:{value:1},night:{value:0},shadeDir:{value:new T.Vector2(1,1)}}}
try{const s=JSON.parse(localStorage.getItem('avgeek.saat'));if(s&&Number.isFinite(s.m)&&speeds.some(v=>v[0]===s.r)){day.minutes=clamp(s.m,0,1439);day.speed=s.r}}catch{}
export const clock=()=>{const m=Math.floor(day.minutes)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function phaseName(){
 const m=day.minutes
 return m<290||m>=1240?'Gece':m<350?'Gün doğumu':m<660?'Sabah':m<900?'Öğle':m<1020?'Öğleden sonra':m<1165?'Akşamüstü':'Gün batımı'
}
export function setTime(minutes,speed=day.speed){
 day.minutes=((minutes%1440)+1440)%1440;day.speed=speed
 try{localStorage.setItem('avgeek.saat',JSON.stringify({m:Math.round(day.minutes),r:speed}))}catch{}
}
let kept=-99
export function advance(dt){
 day.minutes=(day.minutes+dt*day.speed/60)%1440
 if(Math.abs(day.minutes-kept)>10){kept=day.minutes;setTime(day.minutes)}
}
const colour=(...stops)=>{
 const c=stops.map(([e,v])=>[e,new T.Color(v)])
 return (e,out)=>{let i=1;while(i<c.length-1&&e>c[i][0])i++;const [a,p]=c[i-1],[b,q]=c[i];return out.lerpColors(p,q,clamp((e-a)/(b-a)))}
}
const direct=colour([-.02,0xff6a2a],[.06,0xff9a52],[.17,0xffd9ae],[.27,0xffebd4],[.9,0xfff6ea])
const haze=colour([-.26,0x151c2e],[-.13,0x232c44],[-.03,0x83716f],[.05,0xd9ab8a],[.16,0xd9d2cd],[.27,0xd5e0e7],[1,0xcfdfec])
const skyward=colour([-.2,0x7e97cf],[-.02,0xa9a6c4],[.2,0xe7edf4],[1,0xe7edf4])
export function atmosphere(scene,r,tex,prefs){
 const coarse=globalThis.matchMedia?.('(pointer:coarse)').matches
 const u={dome:{value:tex.sky},tm:{value:0},sun:{value:day.sun.clone()},moon:{value:V(0,1,0)},turn:{value:0},angle:{value:0},night:day.uniforms.night,day:{value:1},dusk:{value:0},fogged:{value:new T.Color()},wide:{value:1}}
 const sky=new T.Mesh(new T.SphereGeometry(92000,56,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  uniform float tm,angle,night,day,dusk,turn,wide;uniform sampler2D dome;uniform vec3 sun,moon,fogged;
  float grain(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
  // One star per cell of a cube around the viewer, turning about the pole.
  float stars(vec3 d,float size,float rare){
   vec3 q=d*size,c=floor(q);float n=grain(c);if(n<rare)return 0.;
   vec3 s=c+.3+.4*vec3(grain(c+7.),grain(c+13.),grain(c+29.));
   float a=length(cross(normalize(s),d))*size;
   return pow(fract(n*917.),5.)*smoothstep(.085*wide,.0,a)*2.4+smoothstep(.06*wide,0.,a)*.3;
  }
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
   float cloud=smoothstep(.05,.5,dot(c,vec3(.3,.5,.2))-1.15*c.b+.62);
   c*=vec3(.78,.92,1.1)+vec3(.22,.084,-.094)*low;
   c+=low*vec3(.095,.058,.045);
   // Twilight: a warm band towards the sun, violet opposite, dim zenith.
   float toward=.5+.5*dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4));
   vec3 glow=mix(vec3(.42,.33,.44),vec3(1.5,.66,.24),toward*toward);
   c=mix(c,(dot(c,vec3(.33))*.62+.06)*mix(glow,vec3(.36,.42,.66),smoothstep(.04,.55,p)),dusk*.86);
   c+=dusk*vec3(1.1,.36,.08)*exp(-abs(p)*9.)*pow(toward,5.)*.62;
   c*=day;
   vec3 dark=vec3(.0042,.0068,.0155)+vec3(.010,.011,.015)*low;
   dark+=dot(textureGrad(dome,uv,gx,gy).rgb,vec3(.33))*vec3(.010,.012,.018);
   if(night>.01&&d.y>-.02){
    float ct=cos(turn),st=sin(turn);vec3 ax=vec3(0.,.601,-.799);
    vec3 v=d*ct+cross(ax,d)*st+ax*dot(ax,d)*(1.-ct);
    float clear=smoothstep(.02,.24,d.y)*(1.-.75*smoothstep(.42,.75,dot(textureGrad(dome,uv,gx,gy).rgb,vec3(.33))));
    float band=exp(-pow(dot(v,normalize(vec3(.62,.32,.71)))*4.2,2.));
    dark+=clear*(stars(v,64.,.935)*vec3(.95,1.,1.15)+stars(v.zxy,120.,.88-.12*band)*.4*vec3(1.05,1.,.92)+band*vec3(.0055,.006,.0088));
    float m=dot(d,moon);
    dark+=vec3(.78,.83,.92)*(smoothstep(.99994,.99996,m)*1.25*(.72+.28*grain(floor(d*900.)))+.035*pow(max(0.,m),90.)+.12*pow(max(0.,m),1800.))*smoothstep(-.03,.05,d.y);
   }
   c+=dark*night;
   c=mix(fogged,c,smoothstep(-.005,.05+.05*dusk,p));
   float up=smoothstep(-.05,.02,sun.y);
   c+=up*mix(vec3(1.,.54,.22),vec3(1.,.86,.66),smoothstep(.2,.6,sun.y))*(.16*pow(g,13.)*(1.-.6*smoothstep(.3,.8,sun.y))+.67*pow(g,105.)+1.1*pow(g,1400.)+13.*smoothstep(.999944,.999983,g));
   c=mix(c,fogged*.55,1.-smoothstep(-.23,-.03,d.y));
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
 const key=new T.DirectionalLight(0xffebd4,3.78),fill=new T.HemisphereLight(0xe7edf4,0xbda897,.67)
 key.castShadow=true;key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.4,far:140})
 key.shadow.bias=-.00019;key.shadow.normalBias=.017;key.shadow.radius=2;key.shadow.autoUpdate=false
 scene.add(key,key.target,fill)
 scene.fog=new T.FogExp2(0xd5e0e7,.000096)
 const lamp=V(),black=new T.Color(0)
 return (f,t,cam)=>{
  // The range keeps the afternoon it was designed for.
  const m=day.held?1110:day.minutes,s=sunAt(m,day.sun),e=s.y
  const light=day.light=ramp(-.13,.16,e),night=1-ramp(-.2,-.02,e)
  day.night=day.uniforms.night.value=night;day.uniforms.daylight.value=mix(.045,1,light)
  u.sun.value.copy(s);u.day.value=mix(.012,1,light)*mix(.8,1,ramp(.05,.3,e));u.dusk.value=ramp(-.2,-.01,e)*(1-ramp(.03,.24,e))
  u.angle.value=rad*(60+clamp((m-315)/880,-.36,1.27)*240)
  u.turn.value=m/1440*tau;u.wide.value=clamp(cam.fov/42,.35,1.3)
  // A nearly full moon follows opposite to the sun, a little higher.
  u.moon.value.set(-s.x,Math.max(.12,-s.y*.8+.34),-s.z).normalize()
  haze(e,scene.fog.color);u.fogged.value.copy(scene.fog.color)
  if(e>-.02){direct(e,key.color);key.intensity=mix(3.78,3.05,ramp(.4,.8,e))*ramp(-.02,.2,e);lamp.copy(s);lamp.y=Math.max(.035,lamp.y)}
  else{key.color.set(0xa3b9e6);key.intensity=1.02*ramp(-.03,-.16,e);lamp.copy(u.moon.value)}
  lamp.normalize()
  skyward(e,fill.color);fill.groundColor.set(0xbda897).lerp(black,.6*night);fill.intensity=mix(.5,.67,light)
  scene.environmentIntensity=mix(.055,.655,light)
  const c=day.uniforms.shadeDir.value.set(-lamp.x,-lamp.z).divideScalar(Math.max(.2,lamp.y)),n=c.length();if(n>1.9)c.multiplyScalar(1.9/n)
  // These two carry their own shadows aloft as well: fins on wings, intakes on flanks.
  const own=(f.raptor||f.phantom||f.typhoon)&&prefs.level>2,size=own&&prefs.level>3?(coarse?2048:3072):1024
  if(key.shadow.mapSize.x!==size){key.shadow.mapSize.setScalar(size);key.shadow.map?.dispose();key.shadow.map=null}
  // Aloft only the aircraft itself casts, so the map can close in on it.
  const reach=own&&f.agl>48?10.4:13,view=key.shadow.camera
  if(view.right!==reach){Object.assign(view,{left:-reach,right:reach,top:reach,bottom:-reach});view.updateProjectionMatrix()}
  // The Typhoon's long, plain curves show every step of a grazing shadow.
  key.shadow.normalBias=f.typhoon?.1:.017
  key.shadow.needsUpdate=r.shadowMap.enabled&&(f.agl<48||own&&prefs.seen!==false);sky.position.copy(cam.position)
  scene.fog.density=.000082/(prefs.range*(1+Math.max(0,cam.position.y)*.00019))*mix(.8,1,light);u.tm.value=t
  key.target.position.copy(f.pos);key.position.copy(f.pos).addScaledVector(lamp,74)
 }
}
