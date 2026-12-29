// The player flies the KC-135R: boom and wing hoses come out on command, aircraft
// arrive, wait on the right wing, drink and leave. A friend online finds a tanker
// at exactly this place in the own game (ikmal.js does the drinking there).
import * as T from 'three'
import {V,clamp} from './geo.js'
import {wingmen} from './wingmen.js'
import {basket,hose,PROBE,pipeline,orders} from './ikmal.js'
import {kts} from './flight.js'
const deg=Math.PI/180,HANG=V(0,2.9,1.4),HINGE=V(0,-.52,10.75),REACH=8.96,POD=[16.9,.52,7.05],HOSE=21
const UNITS=[[0,'Solotürk 21',0],[3,'Tayfun 47',-1],[4,'Şimşek 242',1]] // aircraft, name, line: boom, left, right
const DRINK=4200
export function giver({cam:view,studio,scene,f,el,ac,notify,audio,prefs,touch,cams,multi}){
 const call=el('tankerCall'),auto=el('tankerAuto'),lens=el('tankerCam'),pipe=el('probe'),hud=el('tankHud'),line=el('tankText'),bar=el('tankBar')
 const boom=ac.root.getObjectByName('Boom'),nozzle=ac.root.getObjectByName('Nozzle'),body=boom.parent
 const crowd=wingmen(scene,studio,touch),guests=[],pos=V(),vel=V(),a=V(),b=V(),c=V(),inv=new T.Quaternion(),level=new T.Quaternion(),q=new T.Quaternion(),mouth0=V(0,2.75,-.55)
 const lines=[-1,1].map(s=>({s,hose:hose(body),basket:basket(body),end:V()}))
 let open=false,out=0,ext=0,look=V(0,Math.sin(6.5*deg),Math.cos(6.5*deg)),time=0,watching=0,fresh=true,telling=0,serial=0,fitted=false,due=[],shift=0,filled=0,dry=0
 const stow=look.clone(),ready=V(0,-Math.sin(30*deg),Math.cos(30*deg)),stood=V()
 const say=(who,text)=>{notify(who+' · '+text);orders(text,audio,prefs)}
 const step=(x,to,d)=>x<to?Math.min(to,x+d):Math.max(to,x-d),ease=t=>t*t*(3-2*t)
 const slotOf=(k,v)=>k?v.set(k*POD[0],POD[1]-4.4,POD[2]+HOSE):v.copy(HINGE).addScaledVector(ready,REACH+2.6)
 const mouthOf=(g,v)=>PROBE[g.kind]?v.set(...PROBE[g.kind].tip):v.copy(mouth0)
 const queue=(i,v)=>v.set(34+15*i,-1.5-1.2*i,17+13*i)
 function toggle(){
  if(f.crash)return
  if(f.onGround||f.agl<150)return notify('Yakıt kolu yerde ve alçakta açılmaz')
  if(!open&&f.ias*kts>345)return notify('Kol için yavaşla · en fazla 345 kt')
  open=!open;say('ASENA 01',open?'Kol iniyor, hortumlar açılıyor.':'Kol ve hortumlar toplanıyor.')
 }
 pipe.onclick=toggle
 // A mission sends its own aircraft: {kind,name,line,fuel,at,drain}, `at` in seconds.
 function serve(units){due=units.map(u=>({...u}));shift=filled=dry=0}
 call.onclick=()=>{
  if(guests.length){for(const g of guests)if(g.stage!=='go'){g.stage='go';g.time=0;g.from=g.at.clone()}say('ASENA 01','Teşekkürler, iyi uçuşlar.');return}
  if(f.onGround||f.crash)return
  for(const [kind,name,k] of UNITS)guests.push({id:-950-serial++%40,kind,name,line:k,at:V(60+12*guests.length,-25,420+60*guests.length),stage:'join',time:0,fuel:.22+.1*guests.length,out:0,pipe:null,from:null})
  say('Solotürk 21','Asena, üç uçak yakıt için arkana geliyoruz.')
 }
 const busy=(g,l=g.line)=>guests.some(o=>o!==g&&o.line===l&&(o.stage==='come'||o.stage==='drink'||o.stage==='back'))
 lens.onclick=()=>{watching=(watching+1)%3;fresh=true;if(cams.mode!==0&&watching)notify('Önce Takip kamerasına geç');else notify(['Takip kamerası','İkmal operatörünün penceresi','Kolun ucu'][watching])}
 function reset(){
  for(const g of guests)if(g.pipe)body.remove(g.pipe);guests.length=0;due=[];shift=filled=dry=0;crowd.clear();open=false;out=ext=0;watching=0;f.given=0;f.boomNote='';look.copy(stow);pose();hud.hidden=auto.hidden=lens.hidden=pipe.hidden=call.hidden=true
  for(const l of lines)l.hose.o.visible=l.basket.visible=false
 }
 function pose(){boom.quaternion.setFromUnitVectors(a.set(0,0,1),look);nozzle.position.z=8.5+ext}
 function update(dt,show){
  const air=!f.onGround&&!f.crash;pipe.hidden=call.hidden=!air;lens.hidden=!air||out<.05||cams.mode!==0
  if(f.crash||f.onGround){if(guests.length||out)reset();return}
  if(!dt)return
  shift+=dt;while(due.length&&due[0].at<=shift&&guests.length<4){const u=due.shift();guests.push({id:-950-serial++%40,kind:u.kind,name:u.name,line:u.line,at:V(60+12*guests.length,-25,420+60*guests.length),stage:'join',time:0,fuel:u.fuel,drain:u.drain||0,out:0,pipe:null,from:null});say(u.name,u.drain?'Asena, yakıtım kritik, hemen yanaşmam lazım.':'Asena, yakıt için arkana geliyorum.')}
  time+=dt;if(open&&f.ias*kts>365){open=false;say('ASENA 01','Çok hızlıyız, kol toplanıyor.')}
  out=clamp(out+dt*(open?1:-1)/8)
  const o=ease(out)
  pipe.textContent=out>0&&out<1?(open?'Kol iniyor…':'Kol kalkıyor…'):open?'Kolu topla':'Kolu indir';pipe.setAttribute('aria-pressed',String(open))
  call.textContent=guests.length?'Uçakları gönder':'Uçak çağır';call.disabled=false;auto.hidden=true
  lens.textContent=['Yakıt kamerası','Operatör · Kolun ucu','Kolun ucu · Takip'][watching];lens.setAttribute('aria-pressed',String(watching>0))
  // The guests follow the flight path with a little delay, never the banking itself.
  inv.copy(f.att).invert()
  a.copy(f.vel).normalize();q.setFromEuler(new T.Euler(Math.asin(clamp(a.y,-1,1)),Math.atan2(-a.x,-a.z),0,'YXZ'))
  const {roll}=f;level.copy(q).multiply(new T.Quaternion().setFromAxisAngle(b.set(0,0,1),clamp(f.lagRoll=(f.lagRoll||0)+((roll||0)-(f.lagRoll||0))*(1-Math.exp(-dt*3)),-.8,.8)))
  pos.copy(HANG).applyQuaternion(f.att).add(f.pos);vel.copy(f.vel)
  let boomTo=null,flowing=0,sum=0
  for(const l of lines){
   l.end.set(l.s*POD[0]+.13*Math.sin(time*.8+l.s),POD[1]-4.4*o**1.3+.12*Math.sin(time*1.07+l.s)*o,POD[2]-.1+HOSE*o)
  }
  for(const [i,g] of guests.entries()){
   if(g.drain&&g.stage!=='drink'&&g.stage!=='go'&&(g.fuel-=g.drain*dt)<=0){g.fuel=0;dry++;g.drain=0;g.stage='go';g.time=0;g.from=g.at.clone();say(g.name,'Motor sustu! Atlıyorum.')}
   g.time+=dt;const tip=mouthOf(g,V()),slot=slotOf(g.line,V()).sub(tip),wait=queue(i,V());let to=wait
   if(g.stage==='join'){const e=ease(clamp(g.time/(20+4*i)));g.from??=g.at.clone();to=g.from.clone().lerp(wait,e);g.at.copy(to);if(e>=1){g.stage='wait';g.time=0}}
   else if(g.stage==='wait'){if(out>=1&&g.time>(g.drain?.5:2+3*i)&&!busy(g)){g.stage='come';g.time=0;g.from=g.at.clone();say(g.name,g.line?'Hortum arkasına geçiyorum.':'Kolun altına geçiyorum.')}else if(out<1)g.time=Math.min(g.time,1)}
   else if(g.stage==='come'){ // down, across behind the tail, then slowly forward and up
    const e=ease(clamp(g.time/13)),k=ease(clamp((g.time-13)/10)),back=slot.clone().add(V(0,-3.2*(1-k),14*(1-k)));to=g.from.clone().lerp(back,e);to.y-=9*Math.sin(Math.PI*e);to.z+=12*Math.sin(Math.PI*e)
    g.out=clamp((g.time-9)/3);if(!open){g.stage='back';g.time=0;g.from=g.at.clone()}else if(g.time>23.5&&g.at.distanceTo(slot)<.55){g.stage='drink';g.time=0;if(!g.line)crewSay();say(g.name,'Temas. Yakıt akıyor.')}
   }else if(g.stage==='drink'){
    to=slot;const s=Math.min(dt/24,1-g.fuel);g.fuel+=s;const kg=s*DRINK;f.given=(f.given||0)+kg;if(f.burns)f.fuel=Math.max(0,f.fuel-kg);flowing++
    if(g.fuel>=1){filled++;g.stage='go';g.time=0;g.from=g.at.clone();say(g.name,'Depolar dolu. Teşekkürler Asena.')}
    else if(!open||g.off>2.6){say(g.name,open?'Çok sert döndün, bağlantı koptu.':'Bağlantıyı kestim.');g.stage='back';g.time=0;g.from=g.at.clone()}
   }else if(g.stage==='back'){const e=ease(clamp(g.time/12));to=g.from.clone().lerp(wait,e);to.y-=9*Math.sin(Math.PI*e);to.z+=14*Math.sin(Math.PI*e);g.out=clamp(1-g.time/3);if(e>=1){g.stage='wait';g.time=0}}
   else if(g.stage==='go'){const e=ease(clamp(g.time/7)),s=g.line||1,k=Math.max(0,g.time-6);to=g.from.clone().add(V(s*16*e,-9*e,20*e));to.x+=s*k*k*.9;to.y-=k*k*.12;to.z+=k*3;g.out=clamp(1-(g.time-1)/3)}
   // In contact it holds its place; the turns of the tanker reach it a moment later.
   if(g.stage!=='join')g.at.lerp(to,1-Math.exp(-dt*(g.stage==='drink'?14:3)))
   const w=a.copy(g.at).add(HANG).applyQuaternion(level).add(f.pos),place=g.world=(g.world||V()).copy(w)
   // where its mouth really is, in the axes of the tanker
   b.copy(tip).applyQuaternion(level).add(place);const m=g.mouth=(g.mouth||V()).copy(b).sub(f.pos).applyQuaternion(inv).sub(HANG);g.off=m.distanceTo(c.copy(slotOf(g.line,c)))
   if(g.line){
    g.pipe??=pipeline(body,PROBE[g.kind].root,PROBE[g.kind].tip);const p=g.pipe.userData.arm,s=ease(g.out);g.pipe.visible=g.out>.01;p.scale.set(.4+.6*s,Math.max(.02,s),Math.max(.02,s));p.position.z=PROBE[g.kind].root[2]+(1-s)*.3
    g.pipe.position.copy(place).sub(f.pos).applyQuaternion(inv).sub(HANG);g.pipe.quaternion.copy(inv).multiply(level)
    const l=lines[g.line<0?0:1],d=l.end.distanceTo(m);if(g.stage==='drink')l.end.copy(m);else if(g.stage==='come'&&d<2.4)l.end.lerp(m,.7*(1-d/2.4))
   }else if(g.stage==='drink'||g.stage==='come'&&g.time>15)boomTo={m,on:g.stage==='drink'}
   if(place.distanceTo(f.pos)<7&&g.stage!=='join')f.crash='Uçağa çarptın'
   crowd.report({id:g.id,name:g.name,armed:0,r:-1,age:0,live:true,s:[time+i*1e-4,place.x,place.y,place.z,level.x,level.y,level.z,level.w,f.vel.x,f.vel.y,f.vel.z,0,0,0,4,g.kind]},performance.now())
   sum+=g.fuel
  }
  for(let i=guests.length-1;i>=0;i--)if(guests[i].stage==='go'&&guests[i].time>26){if(guests[i].pipe)body.remove(guests[i].pipe);crowd.drop(guests[i].id);guests.splice(i,1)}
  crowd.update(performance.now(),dt,view)
  // The mouth of the F-16 is found on its own back.
  const first=guests.find(g=>!g.line),jet=first&&crowd.pilots.get(first.id);if(!fitted&&jet?.shape!==undefined&&jet?.root.visible){jet.root.updateMatrixWorld(true);const r=new T.Raycaster(jet.root.localToWorld(V(0,20,-.55)),V(0,-1,0).transformDirection(jet.root.matrixWorld),0,40),h=r.intersectObjects(jet.root.getObjectsByProperty('isMesh',true),false).find(x=>!x.object.material.transparent);if(h){mouth0.y=jet.root.worldToLocal(h.point).y;fitted=true}}
  // ---- boom and hoses
  const goal=b.copy(stow).lerp(ready,o).normalize();let reach=0
  if(boomTo&&out>=1){c.copy(boomTo.m).sub(HINGE);reach=c.length();c.normalize();const down=Math.asin(-c.y)/deg;if(down>15&&down<45&&Math.abs(c.x)<.24)goal.copy(c);else reach=0}
  look.lerp(goal,1-Math.exp(-dt*(boomTo?.on?30:2.5))).normalize();ext=step(ext,reach?clamp(reach-REACH-(boomTo.on?0:.5),0,6):.5*o,dt*(boomTo?.on?9:1.6));pose()
  for(const l of lines){const s=out>.01;l.hose.o.visible=l.basket.visible=s;if(!s)continue;l.basket.position.copy(l.end);l.basket.rotation.set(-.12*o,.03*Math.sin(time*1.7+l.s),0);l.hose.lay(a.set(l.s*POD[0],POD[1],POD[2]),b.copy(l.end).setZ(l.end.z-.4),-.25*o)}
  // ---- texts, and the word to the friends online
  hud.hidden=!show||!guests.length&&out<.01
  const t=guests.filter(g=>g.stage!=='go').map(g=>g.name+(g.stage==='drink'?' %'+Math.floor(g.fuel*100):g.drain?' yakıtı %'+Math.ceil(g.fuel*100):g.stage==='join'?' geliyor':g.stage==='come'?' yanaşıyor':' bekliyor'))
  const text=(t.join(' · ')||(open?'Kol hazır · Uçak çağır':'Kol toplanıyor'))+(guests.some(g=>g.stage==='wait')&&!open?' · Kolu indir':'')+(f.given?' · Verilen '+(f.given/1000).toFixed(1).replace('.',',')+' t':'')
  if(line.textContent!==text)line.textContent=text
  bar.style.width=(guests.length?100*sum/guests.length:0)+'%';f.boomNote=flowing?'YAKIT AKIYOR':open?'KOL AÇIK':out>0?'KOL TOPLANIYOR':''
  if(multi?.online&&open&&(telling-=dt)<=0){telling=.5;multi.tell(pos,Math.atan2(f.vel.x,-f.vel.z),Math.hypot(f.vel.x,f.vel.z))}
 }
 let crew=()=>{};const crewSay=()=>crew()
 const eye=V(),aim=V()
 function camera(cam,dt){
  if(!watching||cams.mode!==0||out<.05||f.crash||f.onGround){if(cams.mode!==0||f.onGround)watching=0;return false}
  const g=guests.find(x=>x.stage==='drink'||x.stage==='come')
  if(watching===1){eye.set(0,-1.95,9.9);aim.copy(g?.mouth||a.copy(HINGE).addScaledVector(look,REACH+3)).setX(clamp(g?.mouth?.x||0,-18,18))}
  else{a.set(0,-look.z,look.y);if(a.y<0)a.negate();eye.copy(HINGE).addScaledVector(look,3.9).addScaledVector(a,3.3);aim.copy(HINGE).addScaledVector(look,REACH+ext-.6)}
  if(fresh){stood.copy(aim);fresh=false}else stood.lerp(aim,1-Math.exp(-dt*4))
  cam.position.copy(eye).add(HANG).applyQuaternion(f.att).add(f.pos);a.copy(stood).add(HANG).applyQuaternion(f.att).add(f.pos);if(cam.parent)a.add(cam.parent.position)
  cam.up.set(0,1,0).applyQuaternion(f.att);cam.lookAt(a);cam.near=.12;cam.fov=watching===1?66:84;if(cam.aspect<1)cam.fov=Math.min(88,cam.fov*1.25);cam.updateProjectionMatrix();return true
 }
 hud.style.marginTop='98px';queueMicrotask(reset)
 return {serve,get filled(){return filled},get dry(){return dry},get due(){return due.length},update,reset,camera,shared(){},probe:toggle,escort(){},mates:[],mateText:'',host:0,lane:1,guests,get open(){return open},get out(){return out},get watching(){return watching},state:'off',pos,vel,flying:false,call,auto,root:body,set crew(fn){crew=fn}}
}
