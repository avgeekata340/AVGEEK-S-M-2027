import * as T from 'three'
import {V,rad,tau,clamp,mix,dusk} from './geo.js'
import {heavens,film} from './gok.js'
import {device} from './kademe.js'
import {storms} from './simsek.js'
import {rainfall,weather} from './hava.js'
import {cloudscape,noises,shadeAt,sheet} from './bulut.js'
import {detail} from './incelt.js'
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
export const day={minutes:1110,speed:60,sun:sunAt(1110),light:1,night:0,held:false,beams:{dir:V(0,1,0),color:V(1,1,1),power:0},
 uniforms:{daylight:{value:1},night:{value:0},snowCover:{value:0},soak:{value:new T.Vector4()},tread:{value:new T.Vector4(0,0,0,1)},treadBy:{value:new T.Vector2()},shadeDir:{value:new T.Vector2(1,1)},cloudMap:{value:null},sunDir:{value:new T.Vector3(0,1,0)},sunLight:{value:new T.Vector3()},skyLight:{value:new T.Vector3()},landLight:{value:new T.Vector3()},cloudShift:{value:new T.Vector4()},cloudLean:{value:new T.Vector2()}}}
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
// The moon stands 162° east of the sun: up all night, nearly full.
const apart=162*rad,moonDec=-22.2*rad,hourOf=minutes=>(minutes-40-720)/1440*tau
export function moonAt(minutes,out=V()){
 const h=hourOf(minutes)-apart,up=Math.sin(lat)*Math.sin(moonDec)+Math.cos(lat)*Math.cos(moonDec)*Math.cos(h)
 return out.set(-Math.cos(moonDec)*Math.sin(h),up,-(Math.sin(moonDec)*Math.cos(lat)-Math.cos(moonDec)*Math.cos(h)*Math.sin(lat)))
}
// Haze thickens smoothly with distance, blue light first, and glows towards the sun.
T.ShaderChunk.fog_fragment=`
#ifdef USE_FOG
 #ifdef FOG_EXP2
  float hazeX=fogDensity*vFogDepth;
  vec3 hazeF=1.-exp(-hazeX*vec3(.46,.55,.7)-.45*hazeX*hazeX*hazeX);
  vec3 hazeC=fogColor;
  #ifdef RE_Direct
   #if NUM_DIR_LIGHTS > 0
    float hazeM=max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction));
    vec3 hazeS=directionalLights[0].color;hazeC=mix(hazeC,clamp(hazeC*1.12+.3*hazeS/(1.+max(hazeS.r,max(hazeS.g,hazeS.b))),0.,1.),hazeM*hazeM*hazeM*hazeM*.62);
   #endif
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeC,hazeF);
 #else
  float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
 #endif
#endif
`
export function atmosphere(scene,r,tex,prefs){
 const coarse=globalThis.matchMedia?.('(pointer:coarse)').matches
 const noise=noises(coarse),sky=heavens(scene,r,noise.map,coarse),clouds=cloudscape(scene,r,sky,noise,prefs,coarse),u=sky.u,moon=V(),town=[0,0],storm=storms(scene,clouds.uniforms,coarse),rain=rainfall(scene);day.weather=weather
 day.uniforms.cloudMap.value=noise.map
 const key=new T.DirectionalLight(0xffebd4,3.78),fill=new T.HemisphereLight(0xe7edf4,0xbda897,.67)
 key.castShadow=true;key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.4,far:140})
 key.shadow.bias=-.00019;key.shadow.normalBias=.017;key.shadow.radius=2;key.shadow.autoUpdate=false
 scene.add(key,key.target,fill)
 scene.fog=new T.FogExp2(0xd5e0e7,.000096)
 const lamp=V(),lampCol=V(),mixed=[0,0,0],was=V(1e9,0,0);let ground=0
 const pole=V(0,Math.sin(lat),-Math.cos(lat))
 return (f,t,cam)=>{
  // The range keeps the afternoon it was designed for.
  const m=day.held?1110:day.minutes,s=sunAt(m,day.sun),e=s.y,snap=was.distanceTo(cam.position)>2500;was.copy(cam.position)
  const light=day.light=ramp(-.13,.16,e),night=1-ramp(-.2,-.02,e),L=hourOf(m)+90*rad,a=Math.cos(L),b=Math.sin(L),p=Math.sin(lat),q=Math.cos(lat)
  day.night=day.uniforms.night.value=dusk.value=night;day.uniforms.daylight.value=mix(.03,1,light)
  moonAt(m,moon);u.moon.value.copy(moon);u.moonUp.value.copy(pole);u.spin.value.set(-b,a,0,q*a,q*b,p,p*a,p*b,-q)
  const moonlit=ramp(-.03,.25,moon.y)*night;u.moonlight.value=moonlit
  // Street lights below colour the lower sky of a town at night.
  if(t-town[1]>1||snap){town[1]=t;let n=0;if(tex.coverAt)for(let i=0;i<9;i++)n+=tex.coverAt(cam.position.x+(i%3-1)*5000,cam.position.z+(Math.floor(i/3)-1)*5000)&3;const g=n/27;town[0]=snap?g:mix(town[0],g,.2);ground=snap?tex.ground?.(cam.position.x,cam.position.z)||0:mix(ground,tex.ground?.(cam.position.x,cam.position.z)||0,.05)}
  u.glowUp.value.set(.052,.031,.014).multiplyScalar(night*town[0]);u.floor.value.set(.0026,.0042,.0088).multiplyScalar(night*(1+1.3*moonlit))
  sky.update(cam,s,night)
  const g=sky.state,S=g.sunlight
  if(e>-.02){lampCol.set(...S);lamp.copy(s);lamp.y=Math.max(.03,lamp.y)}
  else{lampCol.set(.44,.52,.72).multiplyScalar(.36*ramp(-.03,-.16,e)*ramp(-.02,.22,moon.y));lamp.copy(moon);lamp.y=Math.max(.05,lamp.y)}
  lamp.normalize()
  // Under a rain front the sun is only a paler part of the ceiling.
  rain.update(f,t,cam,clouds.uniforms.floorTop.value.x,day.inside)
  day.uniforms.snowCover.value=weather.snow
  const front=day.weather.cloud*clamp((clouds.uniforms.floorTop.value.x+500-f.pos.y)/400);lampCol.multiplyScalar(1-.86*front)
  // Shade of a cloud between the aircraft and the sun.
  const base=clouds.uniforms.floorTop.value.x,climb=Math.max(0,base+500-f.pos.y)/Math.max(.12,lamp.y),under=f.training||f.pos.y>base+700?0:shadeAt(noise,f.pos.x+lamp.x*climb+clouds.drift.x,f.pos.z+lamp.z*climb+clouds.drift.y)
  const top=Math.max(lampCol.x,lampCol.y,lampCol.z,1e-6);key.color.setRGB(lampCol.x/top,lampCol.y/top,lampCol.z/top);key.intensity=top*(1-.62*under)
  const F=u.floor.value.toArray(),G=u.glowUp.value.toArray()
  for(let k=0;k<3;k++)mixed[k]=g.fog[k]+F[k]*1.5+G[k]*.5
  if(front>0){const grey=(mixed[0]*.3+mixed[1]*.5+mixed[2]*.2)*(1-.42*front);for(let k=0;k<3;k++)mixed[k]=mix(mixed[k],grey*[.95,1,1.07][k],front*.9)}
  film(mixed,scene.fog.color,r.toneMappingExposure)
  // After sunset the burning horizon still lights the ground for half an hour.
  const after=ramp(.09,-.03,e)*ramp(-.27,-.1,e)
  const amb=[.27,.2,.22].map((v,k)=>g.zenith[k]*.9+g.fog[k]*.42+F[k]*3+G[k]*.4+v*after),lum=amb[0]*.25+amb[1]*.6+amb[2]*.15,peak=Math.max(...amb)
  fill.color.setRGB(...amb.map(v=>mix(v/peak,1,.3)));fill.intensity=Math.min(.95,lum*2.3)*mix(.42,1,Math.max(light,.7*after))*(1-.18*front)
  const strike=storm.update(cam,t,clouds.uniforms.floorTop.value.x,tex.ground,scene.fog.color);fill.intensity+=strike*mix(.9,.5,light)
  fill.groundColor.setRGB(.5*mix(.3,1,light),.43*mix(.3,1,light),.36*mix(.3,1,light))
  const U=day.uniforms,dim=mix(.42,1,light);U.sunDir.value.copy(lamp);U.sunLight.value.copy(lampCol);U.skyLight.value.set(amb[0],amb[1],amb[2]).multiplyScalar(2.9*dim).addScalar(strike*.8);U.landLight.value.set(amb[0]*.95+lampCol.x*.09*lamp.y,amb[1]*.85+lampCol.y*.08*lamp.y,amb[2]*.6+lampCol.z*.05*lamp.y).multiplyScalar(dim)
  scene.environmentIntensity=.82*mix(.5,1,light)
  // What the last pass needs for the beams between clouds.
  day.beams.dir.copy(lamp);day.beams.color.copy(lampCol).divideScalar(top);day.beams.power=e>-.02?ramp(-.02,.07,e)*mix(.95,.42,ramp(.1,.6,e))*(1-.95*front):.25*moonlit*(1-front)
  const c=day.uniforms.shadeDir.value.set(-lamp.x,-lamp.z).divideScalar(Math.max(.2,lamp.y)),n=c.length();if(n>1.9)c.multiplyScalar(1.9/n)
  const slope=Math.max(.14,lamp.y),wrap=v=>((v%sheet)+sheet)%sheet;day.uniforms.cloudShift.value.set(wrap(clouds.drift.x+lamp.x/slope*(base+400)),wrap(clouds.drift.y+lamp.z/slope*(base+400)),1/slope,.6*Math.max(light*ramp(-.02,.1,e),.5*moonlit)*(1-front))
  day.uniforms.cloudLean.value.set(lamp.x,lamp.z)
  // These two carry their own shadows aloft as well: fins on wings, intakes on flanks.
  const own=(f.raptor||f.kaan||f.phantom||f.typhoon||f.heavy)&&prefs.level>2,size=own&&prefs.level>3?(coarse?2048:device.good?4096:3072):1024
  if(key.shadow.mapSize.x!==size){key.shadow.mapSize.setScalar(size);key.shadow.map?.dispose();key.shadow.map=null}
  detail.shadow=35/size
  // Aloft only the aircraft itself casts, so the map can close in on it.
  const reach=f.cord>.3?30:own&&f.agl>48?10.4:13,wide=f.triple?42:f.airliner?38:f.heavy?(f.agl>60?22.5:26):0,view=key.shadow.camera
  const span=wide||reach;if(view.right!==span){Object.assign(view,{left:-span,right:span,top:span,bottom:-span});view.updateProjectionMatrix()}
  // The Typhoon's long, plain curves show every step of a grazing shadow.
  key.shadow.normalBias=f.typhoon?.1:f.heavy?.05:.017
  key.shadow.needsUpdate=r.shadowMap.enabled&&(f.agl<48||own&&prefs.seen!==false)
  scene.fog.density=.000082/(prefs.range*(1+Math.max(0,cam.position.y)*.00019))*mix(.8,1,light)*(1+2.4*front)
  key.target.position.copy(f.pos)
  // With the brake parachute out, the map covers the aircraft and the canopy behind it.
  if(f.cord>.3){const h=f.heading*rad;key.target.position.x-=Math.sin(h)*13;key.target.position.z+=Math.cos(h)*13}
  key.position.copy(key.target.position).addScaledVector(lamp,74)
  // Clouds still see the sun for a while after it has set on the ground.
  if(e>-.07&&u.sunCol.value.x>lampCol.x){lampCol.copy(u.sunCol.value);lamp.copy(s);lamp.y=Math.max(.02,lamp.y);lamp.normalize()}
  day.uniforms.soak.value.set(weather.wet,weather.rain,t%600,front)
  {const h=f.heading*rad,o=scene.position;day.uniforms.tread.value.set(f.pos.x+o.x,-(f.pos.z+o.z),Math.sin(h),Math.cos(h));day.uniforms.treadBy.value.set(f.track||1.2,f.onGround?clamp((f.speed-4)/12)*weather.wet:0)}

  clouds.update(cam,t,ground,lamp,lampCol,night,snap)
 }
}
