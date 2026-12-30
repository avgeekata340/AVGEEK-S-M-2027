import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {model,release} from './models.js'
import {V,group,glow,blob,clamp,mat,rod,mesh,approach,flashes} from './geo.js'
import {kts} from './flight.js'
import {giver} from './verici.js'
import {wingmen} from './wingmen.js'
// The KC-135R of the Asena squadron. The F-16, F-4 and F-22 drink from the boom,
// the Typhoon and the F-35B put their probe into the basket of a wing hose.
const HINGE=V(0,-.52,10.75),REACH=8.5+.46,POD=V(-16.9,.52,7.05),HOSE=21
const deg=Math.PI/180,name='ASENA 01'
// Where each aircraft takes fuel, in its own axes: spine receptacle or probe.
export const SLIP={0:-.55,1:-1.2,2:-.2,6:-12.4,8:-2.25}
export const PROBE={3:{root:[.5,2.17,-5.65],tip:[.86,2.98,-7.15]},4:{root:[.72,2.02,-4.2],tip:[1.12,2.72,-6.15]},7:{root:[.42,2.42,-7.2],tip:[.82,3.05,-8.5]}}
export function basket(p){
 const g=group(p),steel=mat(0xb9bcc0,.7,.35),dark=mat(0x1b1c1e,.2,.6),cloth=mat(0xd8d6cc,0,.85,{side:T.DoubleSide})
 rod(g,steel,[0,0,-.42],[0,0,-.05],.075,.1,14);rod(g,dark,[0,0,-.06],[0,0,.02],.1,.12,14)
 for(let i=0;i<20;i++){const k=i/20*Math.PI*2;rod(g,steel,[.1*Math.cos(k),.1*Math.sin(k),-.02],[.33*Math.cos(k),.33*Math.sin(k),.5],.008,.008,5)}
 const ring=new T.CylinderGeometry(.41,.32,.2,32,1,true);ring.rotateX(Math.PI/2);mesh(g,ring,cloth,0,0,.55)
 return g
}
export function hose(p){
 const N=28,K=8,g=new T.BufferGeometry(),at=new Float32Array((N+1)*K*3),nor=new Float32Array((N+1)*K*3),idx=[]
 for(let i=0;i<N;i++)for(let j=0;j<K;j++){const m=i*K+j,n=i*K+(j+1)%K;idx.push(m,m+K,n,n,m+K,n+K)}
 g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
 const o=mesh(p,g,mat(0x17181a,.05,.72));o.frustumCulled=false
 return {o,lay(from,to,sag){
  for(let i=0;i<=N;i++){const t=i/N,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*(t*.35+.65*t**1.7)+sag*Math.sin(Math.PI*t),z=from.z+(to.z-from.z)*t
   for(let j=0;j<K;j++){const w=j/K*Math.PI*2,k=(i*K+j)*3;nor[k]=Math.cos(w);nor[k+1]=Math.sin(w);nor[k+2]=0;at[k]=x+.036*nor[k];at[k+1]=y+.036*nor[k+1];at[k+2]=z}}
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
 }}
}
export function pipeline(on,r,t){
 const g=group(on),steel=mat(0x8b9094,.55,.42),skin=mat(0x71777d,.2,.55),end=mat(0xc9ccce,.8,.25)
 const p=group(g,...r),d=V(...t).sub(V(...r));g.userData.arm=p
 const bend=[d.x*.75,d.y*.8,d.z*.42]
 rod(p,skin,[0,0,.25],bend,.075,.062,14);rod(p,skin,bend,[d.x,d.y,d.z*.8],.06,.045,14);rod(p,steel,[d.x,d.y,d.z*.79],[d.x,d.y,d.z*.95],.034,.034,12);rod(p,end,[d.x,d.y,d.z*.94],d.toArray(),.05,.028,12)
 return g
}
// Spoken with the Turkish voice of the device, where there is one.
export function orders(text,audio,prefs){
 const s=globalThis.speechSynthesis;if(!s||!audio||audio.muted||!prefs.radio)return
 const voice=s.getVoices().find(v=>v.localService&&/^tr/i.test(v.lang));if(!voice)return
 const u=new SpeechSynthesisUtterance(text.replace('GİZLİ · ','').replace('ACİL · ',''));u.voice=voice;u.lang='tr-TR';u.volume=Math.min(1,prefs.radio)*.72;u.rate=1.05;s.speak(u)
}
export function tanker({cam,studio,scene,f,el,ac,notify,audio,prefs,touch,cams,multi=null}){
 if(f.tanker)return giver({cam,studio,scene,f,el,ac,notify,audio,prefs,touch,cams,multi})
 const call=el('tankerCall'),auto=el('tankerAuto'),lens=el('tankerCam'),pipe=el('probe'),hud=el('tankHud'),line=el('tankText'),bar=el('tankBar')
 const root=group(scene);root.visible=false
 const pos=V(),vel=V(),att=new T.Quaternion(),inv=new T.Quaternion(),a=V(),b=V(),c=V(),rel=V(),q=new T.Quaternion(),q2=new T.Quaternion(),mouth=V(),aim=V(),way=V(),way2=V()
 let open=false,hook=0,watching=0,fresh=true
 let state='off',loaded=null,parts=null,heading=0,ext=0,arm=0,hold=0,flying=false,joined=false,time=0,hard=0,told='',height=0,dish=0,slip=null,probe=null,out=0,shown=''
 const q3=V(),q4=V(),end=V(),bias=V()
 const side=V(0,Math.sin(11*deg),Math.cos(11*deg)),look=side.clone()
 const radio=text=>orders(text,audio,prefs)
 const say=(k,text)=>{if(told!==k){told=k;notify(name+' · '+text);radio(text)}}
 const load=()=>loaded??=model('tanker').then(d=>{release('tanker');return new GLTFLoader().parseAsync(d,'')}).then(({scene:g})=>{
  const spark=blob('#ffffff'),lamps={},fans=[]
  g.traverse(o=>{if(!o.isMesh)return
   o.receiveShadow=!touch;const m=o.material;if(m.map)m.map.anisotropy=touch?4:12
   const k=/^L([VH])(\d)$/.exec(m.name);if(k){lamps[k[1]+k[2]]=m;m.toneMapped=false}
  })
  for(let i=1;i<5;i++)fans.push(g.getObjectByName('Fan'+i))
  // It is in flight: legs and wells away, the doors are shut.
  for(const n of ['MainL','MainR','BraceL','BraceR','SlotL','SlotR','Nose','BraceN']){const o=g.getObjectByName(n);if(o)o.visible=false}
  const boom=g.getObjectByName('Boom'),nozzle=g.getObjectByName('Nozzle');root.add(g)
  const nav=[glow(root,-19.9,1.95,7.4,0xff2e1a,1.1,spark),glow(root,19.9,1.95,7.4,0x00ffa3,1.1,spark),glow(root,0,1.7,19.6,0xffffff,.9,spark)]
  const strobe=[glow(root,0,2.75,-1.5,0xff2710,1.5,spark),glow(root,0,-2.05,-2.5,0xff2710,1.5,spark)]
  parts={g,boom,nozzle,lamps,fans,nav,strobe,basket:basket(root),hose:hose(root)}
 }).catch(()=>{loaded=null;state='off';notify('Tanker modeli yüklenemedi')})
 // Basket: a coupling, thin ribs and the fabric ring that keeps it steady.
 // Highest ground on the way, so the tanker never flies into a mountain.
 const clear=(x,z,far)=>{let h=0;for(let d=0;d<=far;d+=1500)h=Math.max(h,f.surface(x+Math.sin(heading)*d,z-Math.cos(heading)*d));return h}
 const airspeed=()=>150/Math.sqrt(Math.pow(Math.max(.12,1-Math.max(0,pos.y+f.fieldAlt)*.00002256),4.256))
 const kind=()=>PROBE[f.kind]?'probe':'boom'
 // Friends who drink from the wing hoses while the player is busy with the boom or
 // the other hose. They are placed in the tanker's own axes, so nothing ever slides.
 let mates=[],crowd=null
 const lines=new Map(),spare=V(),old=V()
 function escort(n,kind){
  dismiss();for(let i=0;i<n;i++)mates.push({id:-900-i,name:'Asena kol '+(i+2),kind,fuel:.35+.12*i,at:V(),pod:0,stage:'wait',time:0,out:0,pipe:null})
 }
 function dismiss(){for(const m of mates)if(m.pipe)root.remove(m.pipe);mates=[];crowd?.clear();for(const l of lines.values())l.hose.o.visible=l.basket.visible=false}
 const line_=s=>{let l=lines.get(s);if(!l)lines.set(s,l={hose:hose(root),basket:basket(root),dish:0});return l}
 // Places of rest: stepped back and out from the right wing.
 const queue=(i,v)=>v.set(33+15*i,-1.5-1.2*i,16+13*i)
 function company(dt){
  if(!mates.length)return
  crowd??=wingmen(scene,studio,touch)
  const pods=kind()==='probe'?[1]:[1,-1]
  for(const s of pods){const l=line_(s);l.dish=approachBy(l.dish,mates.some(m=>m.stage!=='full')?1:0,dt/8);l.end=l.end||V();l.end.set(-s*POD.x+.13*Math.sin(time*.8+s),POD.y-4.4*l.dish**1.3+.12*Math.sin(time*1.07+s),POD.z-.1+HOSE*l.dish)}
  for(const [i,m] of mates.entries()){
   const tip=PROBE[m.kind].tip;m.time+=dt
   if(m.stage==='wait'){const s=pods.find(p=>!mates.some(o=>o.pod===p));if(s&&time>3+4*i&&lines.get(s).dish>=1){m.pod=s;m.stage='come';m.time=0}}
   const l=m.pod&&lines.get(m.pod)
   if(l)spare.copy(l.end).sub(way2.set(...tip));else queue(i,spare)
   if(m.stage==='come'){ // out to the side, in behind the basket, then slowly forward
    const behind=clamp((m.time-16)/11);const lane=clamp((m.time-2)/13),e=lane*lane*(3-2*lane);old.copy(spare).add(way2.set(0,-.35*(1-behind),13*(1-behind)));queue(i,way2);old.lerp(way2,1-e);old.z+=14*Math.sin(Math.PI*e);old.y-=7*Math.sin(Math.PI*e);spare.copy(old)
    m.out=clamp((m.time-8)/3);if(behind>=1){m.stage='drink';m.time=0}
   }else if(m.stage==='drink'){m.fuel=Math.min(1,m.fuel+dt/24);if(m.fuel>=1){m.stage='leave';m.time=0;m.from=m.pod}}
   else if(m.stage==='leave'){const e=clamp(m.time/15),k=e*e*(3-2*e);if(m.time>3&&m.pod&&e>.35)m.pod=0;const base=way2.set(-m.from*POD.x-tip[0],POD.y-4.4-tip[1],POD.z+HOSE-tip[2]);old.copy(base);old.z+=16*clamp(m.time/4)*(1-k);old.y-=6*Math.sin(Math.PI*k);queue(i,spare);old.lerp(spare,k);spare.copy(old);m.out=clamp(1-(m.time-3)/3);if(e>=1){m.stage='full'}}
   if(!m.seen){m.at.copy(spare);m.seen=true}else m.at.lerp(spare,1-Math.exp(-dt*(m.stage==='drink'?14:2.2)))
   if(m.stage==='wait'||m.stage==='full')m.at.y+=.02*Math.sin(time*.9+i)
   m.pipe??=pipeline(root,PROBE[m.kind].root,PROBE[m.kind].tip);m.pipe.position.copy(m.at);m.pipe.visible=m.out>.01
   const p=m.pipe.userData.arm;p.scale.set(.4+.6*m.out,Math.max(.02,m.out),Math.max(.02,m.out));p.position.z=PROBE[m.kind].root[2]+(1-m.out)*.3
   spare.copy(m.at).applyQuaternion(root.quaternion).add(root.position)
   if(spare.distanceTo(f.pos)<8.5&&!f.crash)f.crash='Kol arkadaşına çarptın'
   crowd.report({id:m.id,name:m.name,armed:0,r:-1,age:0,live:true,s:[time+i*1e-4,spare.x,spare.y,spare.z,root.quaternion.x,root.quaternion.y,root.quaternion.z,root.quaternion.w,vel.x,vel.y,vel.z,0,0,0,4,m.kind]},performance.now())
  }
  for(const s of pods){
   const l=lines.get(s),m=mates.find(o=>o.pod===s);let end=l.end
   if(m&&m.stage==='drink'){end=old.set(...PROBE[m.kind].tip).add(m.at)}
   l.hose.o.visible=l.dish>.01;l.basket.visible=true;l.basket.position.copy(end);l.basket.rotation.set(-.12*l.dish,.03*Math.sin(time*1.6+s),0)
   if(l.dish>.01)l.hose.lay(spare.set(-s*POD.x,POD.y,POD.z),q4.copy(end).setZ(end.z-.4),-.25*l.dish)
  }
  crowd.update(performance.now(),dt,cam)
 }
 const mateText=()=>{const l=mates.filter(m=>m.stage==='drink');return !mates.length?'':l.length?l.map(m=>m.name+' %'+Math.floor(m.fuel*100)).join(', '):mates.every(m=>m.stage==='full')?'Kol arkadaşların doldu':'Kol arkadaşın sepete yanaşıyor'}
 // The place on the receiver: found on its own skin, so nothing floats above it.
 function fit(){
  if(slip||probe)return
  const e=f.kind,skins=[];ac.root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)skins.push(o)})
  if(PROBE[e]){
   const {root:r,tip:t}=PROBE[e]
   // It comes out of the skin itself, on the right side of the nose.
   const flank=new T.Raycaster(V(9,r[1],r[2]).applyMatrix4(ac.root.matrixWorld),V(-1,0,0).transformDirection(ac.root.matrixWorld),0,9),at=flank.intersectObjects(skins,false)[0]
   if(at)r[0]=ac.root.worldToLocal(at.point.clone()).x-.07
   probe=pipeline(ac.root,r,t)
   mouth.set(...t);return
  }
  const ray=new T.Raycaster(V(0,40,SLIP[e]).applyMatrix4(ac.root.matrixWorld),V(0,-1,0).transformDirection(ac.root.matrixWorld),0,60)
  const hit=ray.intersectObjects(skins,false)[0],y=hit?ac.root.worldToLocal(hit.point.clone()).y:3
  mouth.set(0,y,SLIP[e]);slip=group(ac.root,0,y,SLIP[e]);const dark=mat(0x0d0e10,.2,.8),metal=mat(0xb4b7ba,.75,.3),skin=mat(e===1?0x4c5054:0x6d7378,.2,.55)
  const n=hit?hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(ac.root.matrixWorld.clone().invert()):V(0,1,0);slip.rotation.x=clamp(Math.atan2(n.z,n.y),-.3,.3)
  const plate=(m,w,d,x,h,z)=>{const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);return mesh(slip,g,m,x,h,z)}
  plate(dark,.26,.62,0,.012,-.08);const cup=new T.RingGeometry(.045,.085,24);cup.rotateX(-Math.PI/2);mesh(slip,cup,metal,0,.02,.12)
  for(const s of [-1,1]){const door=group(slip,s*.135,.012,-.08);const g=new T.BoxGeometry(.13,.012,.6);g.translate(s*.065,0,0);mesh(door,g,skin);door.rotation.z=s*1.25}
 }
 function appear(){
  heading=f.heading*deg
  const d=3800;pos.copy(f.pos);pos.x+=Math.sin(heading)*d;pos.z-=Math.cos(heading)*d
  height=Math.min(9000,Math.max(clear(pos.x,pos.z,24000)+1500,f.pos.y+40));pos.y=height
  att.setFromAxisAngle(V(0,1,0),-heading);look.copy(side);ext=arm=hold=time=dish=0;joined=false;told='';state='join';root.visible=true;bias.set(0,0,0)
  fit();say('call','Asena sıfır bir, seni görüyorum. Arkama gel.')
 }
 function reset(){
  dismiss();for(const o of multi?.pilots||[])o.hidden=false
  if(host)refused=performance.now()+(state==='done'||f.crash||f.onGround?20000:90000)
  host=0;report=null;lane=1;for(const o of multi?.pilots||[])if(o.pipe){root.remove(o.pipe);o.pipe=null}
  state='off';open=false;joined=flying=false;watching=0;root.visible=false;hud.hidden=auto.hidden=lens.hidden=true;call.textContent='Tanker çağır';call.disabled=false; if(slip)slip.visible=false
 }
 // The refuelling probe works like the landing gear: out and in on command, hidden otherwise.
 function probeNow(){
  if(kind()!=='probe'||f.onGround||f.crash)return
  if(joined)return notify('Yakıt akarken boru kapanmaz')
  fit();open=!open;notify(open?'Yakıt borusu açılıyor':'Yakıt borusu kapanıyor')
 }
 function probeMove(dt){
  pipe.hidden=kind()!=='probe'||f.onGround||!!f.crash;if(f.onGround||f.crash)open=false
  if(open)fit()
  if(!probe)return
  out=clamp(out+dt*(open?.6:-.6));probe.visible=out>.01
  const p=probe.userData.arm,s=out*out*(3-2*out);p.scale.set(.4+.6*s,Math.max(.02,s),Math.max(.02,s));p.position.z=PROBE[f.kind].root[2]+(1-s)*.3
  pipe.textContent=out>.01&&out<1?'Boru…':open?'Boruyu kapat':'Yakıt borusu';pipe.setAttribute('aria-pressed',String(open))
 }
 pipe.onclick=probeNow
 call.onclick=()=>{
  if(state!=='off'){say('bye','Anlaşıldı, ayrılıyorum. İyi uçuşlar.');return reset()}
  if(f.onGround||f.crash||!f.burns)return
  call.disabled=true;state='wait';load().then(()=>{call.disabled=false;if(state!=='wait'||!parts)return;if(f.onGround||f.crash)return reset();appear();call.textContent='Tankeri gönder'})
 }
 auto.onclick=()=>{flying=!flying;hard=0;if(flying)say('auto','Otomatik yanaşma açık. Kola dokunursan uçak yine sende.');else told=''}
 // Fuel camera: first from the tip of the boom (or hose), then from the operator's window.
 lens.onclick=()=>{watching=(watching+1)%3;fresh=true;notify(['Takip kamerası','Yakıt kamerası · Kolun ucu','Yakıt kamerası · İkmal operatörü'][watching])}
 queueMicrotask(reset)
 const point=new T.Vector3()
 // The receiver's mouth in the tanker's axes.
 const local=v=>v.applyQuaternion(f.att).add(f.pos).sub(pos).applyQuaternion(inv)
 const SPOTS=[[0,1.6,-7.4],[0,4.7,6.3],[4.7,2,3],[-4.7,2,3],[0,2.4,0]]
 function touchHull(){
  for(const s of SPOTS){
   const p=local(point.set(...s)),x=Math.abs(p.x),d=p.z+20
   if(d>1&&d<39){const w=d>27?1.83-(d-27)*.13:d<6?1.83*Math.sqrt(d/6):1.83,h=d>27?.75+(d-27)*.1:.38;if((p.x/w)**2+((p.y-h)/(d>27?2.1-(d-27)*.15:2.08))**2<1)return true}
   if(x<19.9){const lead=11.9+.806*(x-1.83),t=clamp((x-1.83)/18.1),y=-.72+1.8*t+.75*t*t;if(d>lead&&d<lead+9.6-7.2*t&&Math.abs(p.y-y)<.55)return true}
   if(x<6&&d>34.4+.8*x&&d<38.6+.42*x&&Math.abs(p.y-1.42-.135*x)<.4)return true
   if(x<.3&&p.y>2.4&&p.y<10.3&&d>32.8+.646*(p.y-2.45)&&d<38.6+.19*(p.y-2.4))return true
  }
  return false
 }
 function lampsAt(e,row,gap,on){
  // Middle green: right place. One lamp off amber, the outer ones red.
  const n=clamp(Math.round(2+e/gap),0,4)
  for(let i=0;i<5;i++){const m=parts.lamps[row+i];if(!m)continue
   const lit=on&&(i===n||state==='flow'&&i===2);m.emissive.setHex(!lit?0:i===2?0x18ff58:i%4===0?0xff2414:0xffb114);m.emissiveIntensity=lit?1:0}
 }
 function hudText(text){if(text!==shown){shown=text;line.textContent=text}}
 function update(dt,show){
  probeMove(dt)
  const free=f.burns&&!f.onGround&&!f.crash;call.hidden=!free&&state==='off'
  if(state==='off'||state==='wait')return
  if(f.crash||f.onGround||!f.burns)return reset()
  hud.hidden=!show
  if(!dt||!parts)return
  time+=dt
  // ---- the tanker itself: straight and level, climbing gently over high ground
  if(Math.floor(time/3)!==Math.floor((time-dt)/3))height=Math.min(9000,Math.max(clear(pos.x,pos.z,26000)+1200,height))
  const far=pos.distanceTo(f.pos),v=airspeed()
  // It waits a little while the receiver is still far behind.
  if(host&&report&&performance.now()-report.heard>14000){host=0;report=null;drift.set(0,0,0)} // its caller has gone: it stays with us
  if(host)settle(dt)
  const slow=!host&&state==='join'?clamp((far-900)/2500)*.16:0
  vel.set(Math.sin(heading)*v*(1-slow),clamp((height-pos.y)*.05,-3,6),-Math.cos(heading)*v*(1-slow))
  if(host&&report){vel.set(Math.sin(heading)*report.speed,0,-Math.cos(heading)*report.speed).add(drift)}
  else if(multi?.online&&(telling-=dt)<=0){telling=mates_().length?1.6:2.6;multi.tell(pos,heading,v*(1-slow))}
  const sway=.004*Math.sin(time*.43),bob=.05*Math.sin(time*.61)
  // It flies in the same moving air as the receiver.
  const breeze=clamp(.6+f.agl/950,.6,2.6)*dt;pos.addScaledVector(vel,dt);pos.x+=f.windX*breeze;pos.z+=f.windZ*breeze;root.position.copy(pos);root.position.y+=bob
  att.setFromAxisAngle(a.set(0,1,0),-heading).multiply(q.setFromAxisAngle(b.set(0,0,1),sway)).multiply(q.setFromAxisAngle(b.set(1,0,0),.022));root.quaternion.copy(att);inv.copy(att).invert()
  // ---- where the receiver should be
  const drogue=kind()==='probe'
  const nominal=drogue?way.set(lane*POD.x,POD.y-4.4,POD.z+HOSE):way.set(0,HINGE.y-Math.sin(30*deg)*(REACH+3),HINGE.z+Math.cos(30*deg)*(REACH+3))
  // The receiver sits a little nose up; its mouth is what counts.
  rel.copy(local(aim.copy(mouth))).sub(nominal) // + right, + up, + behind
  const near=rel.length(),close=near<260
  // ---- automatic approach, or a light hand that helps to hold the place
  if(Math.abs(f.stick)>.45||Math.abs(f.bank)>.45)hard+=dt;else hard=Math.max(0,hard-dt*2)
  if(flying&&hard>.35){flying=false;say('own','Uçak sende.')}
  const dv=a.copy(f.vel).sub(vel),speed=dv.length()
  if(flying){
   // First behind and below, then forward along the line of the boom.
   const goal=b.copy(nominal);const behind=drogue?0:3
   const lined=Math.abs(rel.x)<1.2&&Math.abs(rel.y+(rel.z>4?behind:0))<1.6
   if(rel.z>60||!lined&&rel.z>8||rel.z<-30){goal.z+=rel.z>60?40:14;goal.y-=behind}
   const to=goal.sub(aim),dist=to.length(),want=Math.min(75,Math.sqrt(2*1.15*dist),dist*.32+.05)
   // What steadily pushes it off the place is learned and taken out.
   if(dist<6&&speed<4)bias.addScaledVector(to,dt*.3).clampLength(0,7);else bias.multiplyScalar(Math.exp(-dt))
   to.normalize().multiplyScalar(want).add(bias).applyQuaternion(att).add(vel)
   f.vel.add(to.sub(f.vel).multiplyScalar(1-Math.exp(-dt*(dist<60?6:2))))
   f.power=approach(f.power,.56+.2*clamp(want/75),1.5,dt);f.speedbrake=false
   steady(dt,dist<60?4:1.8)
  }else if(near<20&&speed<26&&hard<.3){
   const k=clamp((20-near)/12)*(joined?1.5:.8)
   f.vel.addScaledVector(dv,-(1-Math.exp(-dt*1.1*k)))
   if(joined)bias.addScaledVector(rel,-dt*.5).clampLength(0,7);else bias.multiplyScalar(Math.exp(-dt))
   b.copy(rel);if(state==='done'){b.y+=4;b.z-=15;b.clampLength(0,4)} // full: slide back and down, clear of the hose
   f.vel.addScaledVector(b.applyQuaternion(att),-dt*(joined?1.3:.5)*k);f.vel.addScaledVector(b.copy(bias).applyQuaternion(att),dt*k)
   steady(dt,.8*k)
  }
  for(const o of multi?.pilots||[])o.hidden=!!host&&o.id===host&&o.kind===5
  friends(dt)
  // ---- boom or basket
  const ready=close&&state!=='done'
  if(!drogue)fly(dt,ready);else trail(dt,ready)
  // ---- fuel
  if(joined){
   if(state!=='flow'){state='flow';say('contact',drogue?'Sepette. Yakıt akıyor.':'Temas. Yakıt akıyor.')}
   f.fuel=Math.min(f.fuelMax,f.fuel+dt*f.fuelMax/24)
   if(f.fuel>=f.fuelMax){joined=false;state='done';flying=false;arm=0;hold=6;say('full','Depolar dolu. Yavaşça aşağı ve geri ayrıl.')}
  }else if(state==='flow'){state='join';told='';say('lost','Bağlantı koptu. Tekrar yanaş.')}
  if(state==='done'){hold-=dt;if(hold<3&&hold+dt>=3)open=false;if(hold<0&&(near>60||f.fuel<f.fuelMax*.8)){state='join';told='full'}}
  if(state==='join'&&near<90&&told==='call')say('pre','Hazırım. Yavaşça gel.')
  // ---- lights, fans, texts
  const phase=flashes(time);for(const [i,n] of parts.strobe.entries())n.visible=i?phase:flashes(time+.6)
  const grow=Math.max(1,far*.0011);for(const n of [...parts.nav,...parts.strobe])n.scale.setScalar(grow*(n===parts.nav[2]?.7:1))
  for(const o of parts.fans)if(o)o.rotation.z+=dt*31
  lampsAt(clamp(-rel.y,-9,9),'V',2.2,close);lampsAt(clamp(-rel.z,-30,30),'H',near<14?2.2:8,close)
  if(slip)slip.visible=far<1600;if(flying&&far<900&&state!=='done')open=true
  auto.hidden=far>9000||state==='flow'||state==='done';auto.textContent=flying?'Kendim uçayım':'Otomatik yanaş';auto.setAttribute('aria-pressed',String(flying))
  lens.hidden=far>700||cams.mode!==0;if(far>900&&watching)watching=0;lens.textContent=['Yakıt kamerası','Kolun ucu · Operatör','Operatör · Takip'][watching];lens.setAttribute('aria-pressed',String(watching>0))
  bar.style.width=100*f.fuel/f.fuelMax+'%'
  const pct='Yakıt %'+Math.floor(100*f.fuel/f.fuelMax+1e-6)
  if(state==='flow')hudText('BAĞLANDI · '+pct)
  else if(boomTaken&&!drogue&&far<420)hudText(boomTaken.name+' dolduruyor · Yanında sıranı bekle')
  else if(state==='done')hudText('DEPO DOLU · Aşağı ve geri ayrıl')
  else if(far>420){
   const w=b.copy(pos).sub(f.pos),turn=((Math.atan2(w.x,-w.z)/deg-f.heading+540)%360)-180,dy=w.y
   hudText(name+' · '+(far/1000).toFixed(1).replace('.',',')+' km · '+(Math.abs(turn)<8?'tam önünde':Math.abs(turn)>150?'arkanda':(turn<0?'solunda ':'sağında ')+Math.round(Math.abs(turn))+'°')+(Math.abs(dy)>60?' · '+Math.round(Math.abs(dy)*3.28/100)*100+' ft '+(dy>0?'yukarıda':'aşağıda'):''))
  }else{
   const t=[];const m=(x,p,n,g)=>{if(Math.abs(x)>g)t.push((x>0?p:n)+' '+(Math.abs(x)<10?Math.abs(x).toFixed(1).replace('.',','):Math.round(Math.abs(x)))+' m')}
   m(rel.z,'İleri','Geri',1.2);m(rel.x,'Sola','Sağa',.8);m(rel.y,'Alçal','Yüksel',.8)
   const rate=dv.dot(c.set(Math.sin(heading),0,-Math.cos(heading)))*kts
   hudText((drogue&&!open&&far<200?'Yakıt borusunu çıkar · ':'')+(t.join(' · ')||'Yerini koru')+' · Hız farkı '+(rate>0?'+':'')+Math.round(rate)+' kt')
  }
  company(dt)
  if(far>30000){notify(name+' · Çok uzaklaştın, tanker ayrıldı');return reset()}
  if(far<60&&touchHull()){f.crash='Tankere çarptın';reset()}
 }
 // Wings level and pointing along the flight path, without a jerk.
 function steady(dt,k){
  c.copy(f.vel).normalize();q2.setFromAxisAngle(b.set(0,1,0),Math.atan2(-c.x,-c.z)).multiply(q.setFromAxisAngle(b.set(1,0,0),Math.asin(clamp(c.y,-1,1))))
  f.frame.slerp(q2,1-Math.exp(-dt*k));f.rollRate*=Math.exp(-dt*k)
  f.speed=f.vel.length();f.orient()
 }
 function fly(dt,ready){
  const hinge=b.copy(HINGE),to=c.copy(aim).sub(hinge),reach=to.length(),dir=to.normalize()
  const down=Math.asin(-dir.y)/deg,sideways=Math.atan2(dir.x,dir.z)/deg,ok=ready&&down>17&&down<43&&Math.abs(sideways)<13&&dir.z>0
  const inside=ok&&reach>REACH+.3&&reach<REACH+6
  const other=boomTaken&&!joined&&q4.copy(boomTaken.at).sub(HINGE),reach2=other?other.length():0
  if(other){look.lerp(other.normalize(),1-Math.exp(-dt*6)).normalize();ext=approachBy(ext,clamp(reach2-REACH,0,6),1.9*dt);parts.boom.quaternion.setFromUnitVectors(q4.set(0,0,1),look);parts.nozzle.position.z=8.5+ext;parts.hose.o.visible=parts.basket.visible=false;arm=0;return}
  const goal=ok&&rel.length()<14?dir:ready?q3.set(0,-Math.sin(28*deg),Math.cos(28*deg)):side
  look.lerp(goal,1-Math.exp(-dt*(joined?30:1.5))).normalize()
  const on=look.angleTo(dir)/deg
  if(joined){if(!inside&&!(ok&&reach<REACH+6.6&&reach>REACH)||hard>.45){joined=false;arm=0}else ext=reach-REACH}
  else if(inside&&on<1.6&&f.fuel<f.fuelMax*.995){ext=approachBy(ext,reach-REACH,1.9*dt);if(Math.abs(ext-(reach-REACH))<.04){arm+=dt;if(arm>.35)joined=true}else arm=0}
  else{ext=approachBy(ext,ready?.6:0,2.4*dt);arm=0}
  parts.boom.quaternion.setFromUnitVectors(q4.set(0,0,1),look);parts.nozzle.position.z=8.5+ext
  parts.hose.o.visible=parts.basket.visible=false
 }
 function trail(dt,ready){
  // Hose out as the receiver comes near; the basket dances a little in the wake.
  dish=approachBy(dish,ready||pos.distanceTo(f.pos)<1500?1:0,dt/9)
  if(boomTaken){q4.copy(boomTaken.at).sub(HINGE);ext=approachBy(ext,clamp(q4.length()-REACH,0,6),1.9*dt);look.lerp(q4.normalize(),1-Math.exp(-dt*6)).normalize()}else{ext=approachBy(ext,0,dt*2);look.lerp(side,1-Math.exp(-dt)).normalize()}
  parts.boom.quaternion.setFromUnitVectors(q4.set(0,0,1),look);parts.nozzle.position.z=8.5+ext
  end.set(lane*POD.x+.16*Math.sin(time*.9)+.06*Math.sin(time*2.3),POD.y-4.4*dish**1.3+.14*Math.sin(time*1.13+1),POD.z-.1+HOSE*dish)
  const gap=aim.distanceTo(end)
  if(joined){if(gap>3.2||hard>.45){joined=false;arm=0}}
  else if(dish>=1&&gap<.75&&out>=1&&f.fuel<f.fuelMax*.995){arm+=dt;if(arm>.4)joined=true}else arm=0
  hook=approachBy(hook,joined?1:gap<2.2&&dish>=1&&out>=1?.75*(1-gap/2.2):0,dt*1.4);end.lerp(aim,hook)
  parts.hose.o.visible=dish>.01;parts.basket.visible=true;parts.basket.position.copy(end);parts.basket.rotation.set(-.12*dish,.03*Math.sin(time*1.7),0);parts.basket.position.z-=joined?.05:0
  if(dish>.01)parts.hose.lay(spare.set(lane*POD.x,POD.y,POD.z),q4.copy(end).setZ(end.z-.4),-.25*dish)
 }
 const eye=V(),aimAt=V(),seen=V(),stood=V(),upward=V()
 function camera(cam,dt){
  if(!watching||state==='off'||!parts)return false
  // Any other view chosen by the player ends it.
  if(cams.mode!==0){watching=0;return false}
  const drogue=kind()==='probe'
  if(watching===1){
   if(drogue){eye.copy(parts.basket.position).add(upward.set(-1.1,3.1,-5.2));aimAt.copy(parts.basket.position).add(upward.set(-.75,-1.1,3.6))}
   else{upward.set(0,-look.z,look.y).multiplyScalar(-1);if(upward.y<0)upward.negate();eye.copy(HINGE).addScaledVector(look,3.9).addScaledVector(upward,3.3);aimAt.copy(HINGE).addScaledVector(look,REACH+ext-.6)}
  }else{eye.set(drogue?-2.2:0,drogue?-1.1:-1.18,10.75);aimAt.copy(local(seen.set(0,2,0))).lerp(aim,.4);if(aimAt.z<16||aimAt.length()>400)aimAt.set(eye.x,-12,45)}
  if(fresh){stood.copy(aimAt);fresh=false}else stood.lerp(aimAt,1-Math.exp(-dt*5))
  cam.position.copy(eye).applyQuaternion(att).add(root.position);seen.copy(stood).applyQuaternion(att).add(root.position);if(cam.parent)seen.add(cam.parent.position)
  cam.up.set(0,1,0);cam.lookAt(seen);cam.near=.12;cam.fov=watching===1?(drogue?78:84):clamp(3200/Math.max(30,aimAt.distanceTo(eye)*3),24,62);if(cam.aspect<1)cam.fov=Math.min(88,cam.fov*1.25);cam.updateProjectionMatrix()
  return true
 }
 // ---- One tanker for everybody who flies together. The pilot who called it
 // tells the others where it is; they fly behind the very same aircraft.
 let stamp=0,host=0,hostName='',report=null,refused=0,telling=0,lane=1
 const drift=V(),far_=V(),tipOf=V()
 function shared(id,who,at,h,speed,when){
  if(f.onGround||f.crash||!f.burns||performance.now()<refused)return
  if(state==='wait'||host&&host!==id)return
  if(state!=='off'&&!host&&(joined||multi.id<id))return
  if(state==='off'&&at.distanceTo(f.pos)>45000)return
  const first=!host;host=id;hostName=who;report={at:at.clone(),h,speed,when,heard:performance.now()}
  if(state==='off'){state='wait';load().then(()=>{if(state!=='wait'||!parts)return;if(f.onGround||f.crash||!report)return reset();appear();told='call';settle(0,true);call.textContent='Tankerden ayrıl';notify(hostName+' · Tanker havada, sen de doldurabilirsin')})}
  else if(first)settle(0,true)
 }
 // Where the shared tanker is now; small differences fade slowly, so that a
 // connected aircraft is never pulled out of the basket.
 function settle(dt,snap){
  if(!report)return
  // After a hitch the whole formation has moved on: this aircraft goes with it.
  const nowT=performance.now(),missed=clamp((nowT-stamp)/1000-dt,0,6);stamp=nowT
  if(!snap&&missed>.02&&pos.distanceTo(f.pos)<120){far_.set(Math.sin(report.h),0,-Math.cos(report.h)).multiplyScalar(report.speed*missed);f.pos.add(far_);pos.add(far_)}
  far_.set(Math.sin(report.h),0,-Math.cos(report.h)).multiplyScalar(report.speed*Math.min(9,(performance.now()-report.when)/1000)).add(report.at).sub(pos)
  if(snap||far_.length()>420){pos.add(far_);heading=report.h;height=pos.y;drift.set(0,0,0);return}
  heading=report.h;height=report.at.y;const close=pos.distanceTo(f.pos)<90
  far_.multiplyScalar(close?.25:.8).clampLength(0,close?1.3:60);drift.lerp(far_,1-Math.exp(-dt*3))
 }
 const mates_=()=>multi?.online?multi.pilots.filter(o=>!o.over&&!o.ground&&o.pos.distanceTo(pos)<130):[]
 // The real friends at the same tanker: which hose they hold, and the boom.
 let boomTaken=null
 function friends(dt){
  boomTaken=null;const l=mates_(),drogue=kind()==='probe';let left=false,right=false
  for(const o of l){
   const p=PROBE[o.kind];tipOf.set(...(p?p.tip:[0,2.6,SLIP[o.kind]??1])).applyQuaternion(o.att).add(o.pos).sub(root.position).applyQuaternion(inv)
   if(p){
    const s=tipOf.x<0?1:-1,line=Math.abs(tipOf.x-s*POD.x);if(line<9&&tipOf.z>0&&tipOf.z<75){if(s<0)left=true;else right=true}
    // Its probe comes out as soon as it is behind a hose.
    if(line<4&&tipOf.z>8&&tipOf.z<45){o.pipe??=pipeline(root,p.root,p.tip);o.pipe.visible=true;o.pipe.quaternion.copy(o.att).premultiply(inv);o.pipe.position.copy(far_.copy(o.pos).sub(root.position).applyQuaternion(inv));o.pipeAt=time}
    if(drogue&&s===lane)continue
    if(mates.length)continue
    const h=line_(-s);h.dish=approachBy(h.dish,1,dt/8);h.end??=V();h.end.set(s*POD.x+.13*Math.sin(time*.8+s),POD.y-4.4*h.dish**1.3+.12*Math.sin(time*1.07+s),POD.z-.1+HOSE*h.dish);if(h.dish>=1&&h.end.distanceTo(tipOf)<3.4)h.end.lerp(tipOf,.96)
    h.used=time;h.hose.o.visible=h.basket.visible=true;h.basket.position.copy(h.end);h.basket.rotation.set(-.12*h.dish,0,0);if(h.dish>.01)h.hose.lay(spare.set(s*POD.x,POD.y,POD.z),q4.copy(h.end).setZ(h.end.z-.4),-.25*h.dish)
   }else if(far_.copy(tipOf).sub(HINGE).length()<REACH+9&&Math.abs(tipOf.x)<4&&tipOf.z>HINGE.z+6&&(!joined||drogue))boomTaken={name:o.name,at:tipOf.clone()}
  }
  for(const o of multi?.pilots||[])if(o.pipe&&o.pipeAt!==time){root.remove(o.pipe);o.pipe=null}
  if(!mates.length)for(const h of lines.values())if(h.used!==time){h.dish=approachBy(h.dish,0,dt/8);if(h.dish<=.01)h.hose.o.visible=h.basket.visible=false}
  // Take the free hose.
  if(drogue&&!joined&&rel.length()>14){const want=lane>0?right&&!left?-1:1:left&&!right?1:right?-1:1;if(want!==lane){lane=want;dish=0;notify(want>0?'Sol hortum senin':'Sağ hortum senin')}}
 }
 const approachBy=(x,to,step)=>x<to?Math.min(to,x+step):Math.max(to,x-step)
 return {update,reset,camera,shared,get host(){return host},get lane(){return lane},probe:probeNow,escort,get mates(){return mates},get mateText(){return mateText()},get watching(){return watching},get state(){return state},get rel(){return rel},pos,vel,get flying(){return flying},call,auto,root,mouth}
}
