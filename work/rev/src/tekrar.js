// The last minute of the flight: kept in memory while flying, watched again from
// other cameras afterwards and saved as a video if wanted.
import * as T from 'three'
import {V,clamp,blob} from './geo.js'
import {wingmen} from './wingmen.js'
const RATE=15,LONG=60,VIEWS=['Otomatik','Takip','Yandan','Karşıdan','Yerden','Kuyruktan','Kokpit']
export function replay({f,el,scene,studio,touch,cam,cams,canvas,others,missiles}){
 const frames=[],marks=[],keys=[];let due=0,clock=0,seen_=0
 {let p=f,seen=new Set();while(p&&p!==Object.prototype){for(const k of Object.getOwnPropertyNames(p)){if(seen.has(k)||k==='constructor')continue;seen.add(k);let v;try{v=f[k]}catch{continue};if(typeof v==='number'||typeof v==='boolean')keys.push(k)}p=Object.getPrototypeOf(p)}}
 const turning=new Set(['heading','bank','yaw','pitch','noseSpin','spin','wheelOmega'])
 function record(dt){
  if(f.time<seen_-.5)frames.length=marks.length=0;seen_=f.time
  clock+=dt;due-=dt;if(due>0)return;due+=1/RATE;if(due<0)due=0
  const s=new Float32Array(keys.length);for(let i=0;i<keys.length;i++)s[i]=+f[keys[i]]
  const near=others().filter(o=>!o.site&&!o.over&&o.kind!==undefined&&o.pos.distanceToSquared(f.pos)<256e6).slice(0,10).map(o=>[o.id,o.name,o.kind,o.pos.x,o.pos.y,o.pos.z,o.att.x,o.att.y,o.att.z,o.att.w,o.vel.x,o.vel.y,o.vel.z,o.gear||0,o.burner||0,o.lights?4:0])
  frames.push({t:clock,s,p:[f.pos.x,f.pos.y,f.pos.z],q:f.att.toArray(),v:[f.vel.x,f.vel.y,f.vel.z],near,m:missiles().map(m=>[m,m.pos.x,m.pos.y,m.pos.z])})
  while(frames.length&&clock-frames[0].t>LONG)frames.shift()
  while(marks.length&&clock-marks[0].t>LONG)marks.shift()
 }
 const mark=(play)=>{if(!on)marks.push({t:clock,play})}
 let on=false,time=0,speed=1,view=0,cut=0,last=-1,shot=1,paused=false,tape=null,cast=null,ghost=null,points=null,mode=0,done=null,spot=V(),keep=null
 const bar=el('film'),slider=el('filmTime'),set=(id,t)=>{const e=el(id);if(e.textContent!==t)e.textContent=t}
 const start0=()=>frames[0].t,end=()=>frames[frames.length-1].t
 const ready=()=>frames.length>RATE*3
 function open(back){
  if(!ready()||on)return false
  on=true;done=back;time=0;paused=false;speed=1;view=0;cut=0;last=-1;mode=cams.mode;keep={up:cam.up.clone(),near:cam.near}
  ghost=Object.create(f);for(const k of keys)Object.defineProperty(ghost,k,{value:0,writable:true,configurable:true});for(const [k,v] of [['pos',V()],['vel',V()],['att',new T.Quaternion()],['crash','']])Object.defineProperty(ghost,k,{value:v,writable:true,configurable:true})
  cast=wingmen(scene,studio,touch)
  if(!points){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(3600),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(4800),4));points=new T.Points(g,new T.PointsMaterial({map:blob('#ffffff'),size:7,transparent:true,depthWrite:false,vertexColors:true}));points.frustumCulled=false}
  scene.add(points);bar.hidden=false;document.body.classList.add('filming2');slider.max=String(end()-start0());labels();return true
 }
 function close(){if(!on)return;stopTape(true);on=false;cast.clear();cast=null;points.removeFromParent();bar.hidden=true;document.body.classList.remove('filming2');cam.up.copy(keep.up);cam.near=keep.near;cams.change(mode);done?.()}
 function labels(){set('filmView','Kamera: '+VIEWS[view]);set('filmPlay',paused?'Oynat':'Durdur');set('filmSpeed',speed===1?'Normal hız':'Ağır çekim');set('filmSave',tape?'Kaydediliyor…':'Videoyu kaydet');el('filmSave').hidden=!globalThis.MediaRecorder||!canvas.captureStream}
 function stopTape(cancel){if(!tape)return;tape.cancel=cancel;const t=tape;tape=null;if(t.state!=='inactive')t.stop();labels()}
 // Saving plays the minute from its beginning and writes down what is on the screen.
 function save(){
  if(tape)return stopTape(false)
  const type=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!type)return
  try{
   const chunks=[],r=new MediaRecorder(canvas.captureStream(30),{mimeType:type,videoBitsPerSecond:12e6})
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onstop=()=>{if(r.cancel||!chunks.length)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob(chunks,{type}));a.href=u;a.download='avgeek-son-1-dakika.'+(type.includes('mp4')?'mp4':'webm');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);if(on)set('filmSave','Kaydedildi')}
   r.start(1000);tape=r;time=0;last=-1;paused=false;cut=0;labels()
  }catch{tape=null;set('filmSave','Bu tarayıcı kaydedemiyor')}
 }
 el('filmPlay').onclick=()=>{if(time>=end()-start0())time=0,last=-1;paused=!paused;labels()}
 el('filmView').onclick=()=>{view=(view+1)%VIEWS.length;cut=0;labels()}
 el('filmSpeed').onclick=()=>{speed=speed===1?.4:1;labels()}
 el('filmSave').onclick=save;el('filmClose').onclick=close
 slider.oninput=()=>{time=+slider.value;last=-1;cut=0}
 const q=new T.Quaternion(),q2=new T.Quaternion(),fwd=V(),side=V(),look=V(),eye=V()
 function sample(){
  const at=start0()+time;let i=0,j=frames.length-1;while(j-i>1){const m=i+j>>1;frames[m].t<=at?i=m:j=m}
  const a=frames[i],b=frames[j],k=clamp((at-a.t)/Math.max(1e-6,b.t-a.t)),mix=(x,y)=>x+(y-x)*k,g=ghost
  for(let n=0;n<keys.length;n++){const key=keys[n];g[key]=turning.has(key)||typeof f[key]==='boolean'?(typeof f[key]==='boolean'?!!a.s[n]:a.s[n]):mix(a.s[n],b.s[n])}
  g.pos.set(mix(a.p[0],b.p[0]),mix(a.p[1],b.p[1]),mix(a.p[2],b.p[2]));g.vel.set(...a.v);g.att.fromArray(a.q).slerp(q.fromArray(b.q),k)
  const now=performance.now()
  for(const o of a.near){const n=b.near.find(p=>p[0]===o[0])||o;q.set(o[6],o[7],o[8],o[9]).slerp(q2.set(n[6],n[7],n[8],n[9]),k);cast.report({id:o[0],name:o[1],age:0,live:true,s:[now,mix(o[3],n[3]),mix(o[4],n[4]),mix(o[5],n[5]),q.x,q.y,q.z,q.w,o[10],o[11],o[12],o[13],0,o[14],o[15],o[2]]},now)}
  for(const id of [...cast.pilots.keys()])if(!a.near.some(o=>o[0]===id))cast.drop(id)
  // Missiles with the smoke they have left behind.
  const p=points.geometry.attributes.position,c=points.geometry.attributes.color;let n=0
  for(let m=j;m>=0&&at-frames[m].t<5&&n<1190;m--)for(const o of frames[m].m){if(n>=1190)break;const next=frames[m-1]?.m.find(x=>x[0]===o[0]);for(let s=0;s<(next?3:1)&&n<1200;s++){const w=s/3,age=Math.max(0,at-frames[m].t+w/RATE);if(frames[m].t-w/RATE>at)continue;p.setXYZ(n,next?o[1]+(next[1]-o[1])*w:o[1],next?o[2]+(next[2]-o[2])*w:o[2],next?o[3]+(next[3]-o[3])*w:o[3]);const hot=age<.09;c.setXYZW(n,1,hot?.8:.95,hot?.5:.95,hot?1:.5*(1-age/5));n++}}
  points.geometry.setDrawRange(0,n);p.needsUpdate=c.needsUpdate=true
  // What happened between the last picture and this one: flares and explosions.
  if(last>=0&&at>last)for(const m of marks)if(m.t>last&&m.t<=at)m.play()
  last=at
 }
 function film(dt,light){
  const g=ghost;cut-=dt;let fresh=false
  if(cut<=0){fresh=true;cut=view?1e9:6.5;if(view)shot=view;else shot=[2,1,4,3,5][(shot*2+1)%5];if(shot===1||shot===6)cams.change(shot===6?1:0)}
  if(shot===1||shot===6)return cams.update(g,dt,fresh)
  fwd.copy(g.vel);if(fwd.lengthSq()<4)fwd.set(0,0,-1).applyQuaternion(g.att);fwd.normalize();side.set(-fwd.z,0,fwd.x).normalize();look.copy(g.pos);look.y+=1.6
  const floor=(p,h)=>{p.y=Math.max(p.y,f.surface(p.x,p.z)+h)}
  if(shot===4){
   // A spotter ahead on the ground or close below, whom the aircraft flies past.
   if(fresh||spot.distanceTo(g.pos)>Math.max(420,g.vel.length()*4.2)){spot.copy(g.pos).addScaledVector(g.vel,2.6).addScaledVector(side,34);spot.y=Math.max(g.pos.y-26,f.surface(spot.x,spot.z)+2);}
   eye.copy(spot)
  }else if(shot===2)eye.copy(g.pos).addScaledVector(side,21).addScaledVector(fwd,3),eye.y+=2.4
  else if(shot===3)eye.copy(g.pos).addScaledVector(fwd,24).addScaledVector(side,9),eye.y+=3.5
  else{eye.set(0,6.4,11).applyQuaternion(g.att).add(g.pos);look.copy(g.pos).addScaledVector(fwd,30)}
  floor(eye,1.8);cam.position.copy(eye);cam.up.set(0,1,0);if(cam.parent)look.add(cam.parent.position);cam.lookAt(look)
  const d=eye.distanceTo(g.pos);cam.fov=shot===4?clamp(2*Math.atan(15/d)*180/Math.PI,5,62):shot===5?58:46;if(cam.aspect<1)cam.fov=Math.min(80,cam.fov*1.6);cam.near=.4;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  return {range:d,rate:0}
 }
 function step(dt){
  const long=end()-start0();if(!paused){time+=dt*speed;if(time>=long){time=long;paused=true;if(tape)stopTape(false);labels()}}
  sample();slider.value=String(time);set('filmLeft',Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')+' / '+Math.floor(long/60)+':'+String(Math.round(long%60)).padStart(2,'0'))
  const r=film(paused?0:dt*speed);cast.update(performance.now(),paused?0:dt*speed,cam);return {...r,own:shot===6}
 }
 return {record,mark,ready,open,close,step,save,clear(){frames.length=marks.length=0;clock=due=0},get on(){return on},get ghost(){return ghost},get dt(){return paused?0:speed},view(i){view=i;cut=0;labels()},seek(t){time=t;last=-1;cut=0}}
}
