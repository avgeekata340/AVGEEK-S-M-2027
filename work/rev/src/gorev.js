// Missions flown alone, without an account: a short lesson and three tasks.
// The other aircraft are the computer pilots of botlar.js; nothing goes online.
import * as T from 'three'
import {V,box,rod,group,mat} from './geo.js'
import {items} from './stores.js'
import {keepOut} from './orman.js'
import {bots} from './botlar.js'
import {rack} from './savas.js'
const tilt=V(),at=(lat,lon)=>[(lon-35.2)*89040,(36.97-lat)*110970],named=n=>items.findIndex(o=>o.name===n)
const AIR=[['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['AIM-9M Sidewinder',2,'AIM-7 Sparrow',4],['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['ASRAAM',2,'Meteor',4]]
const GROUND=[['AIM-9X Sidewinder','AGM-65 Maverick','GBU-12 Paveway','Kızılötesi kamera','GBU-12 Paveway','AGM-65 Maverick','AIM-9X Sidewinder'],['AIM-9M Sidewinder','AGM-65A Maverick','GBU-12 Paveway','GBU-12 Paveway','GBU-12 Paveway','AGM-65A Maverick','AIM-9M Sidewinder'],
 ['AIM-9X Sidewinder','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','AIM-9X Sidewinder'],['ASRAAM','Brimstone','Paveway IV','Paveway IV','Paveway IV','Brimstone','ASRAAM']]
const airKit=k=>rack(k,[named(AIR[k][0]),AIR[k][1],named(AIR[k][2]),AIR[k][3]])
export const MISSIONS=[
 {id:'egitim',title:'Kısa eğitim',text:'Kalkış, dönüş, flare ve iniş hazırlığı. Adım adım, yaklaşık üç dakika.'},
 {id:'yer',title:'Yer hedefi',text:'Radarı, yakıt tankerini ve iki tankı vur. Tanklar sana füze atar, flare hazır olsun.'},
 {id:'onleme',title:'Önleme',text:'Ankara’ya yaklaşan uçağı şehre varmadan durdur. Yanında bir koruması var.'},
 {id:'eskort',title:'Eskort',text:'Silahsız F-4’ü Aksaray’a ulaştır. Yolda iki uçak saldıracak.'}
]
export function missions({scene,f,el,multi,notify,launch,finish,cams,key,pad,touch}){
 const dialog=el('gorevler'),hud=el('gorevHud'),line=el('gorevText'),mark=el('gorevMark'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 let task=null,air=null,w=null,targets=[],friend=null,bomber=null,step=0,memo={},closing=0,verdict='',camp=null,clock=0,burnt=[]
 const crew=bots({surface:(x,z)=>f.surface(x,z),emit:(b,kind,data)=>multi.speak(b,kind,data),now:()=>performance.now(),threats:id=>air.to(id),
  flying:(target,side)=>air.to(target).filter(m=>m.bot&&(m.from===-1)===!side).length,
  foes:side=>{const l=multi.pilots.filter(o=>o.side!==side&&!o.site);if(side===1&&!f.crash)l.push({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround,stopped:false});return l}})
 const done=()=>{try{return JSON.parse(localStorage.getItem('avgeek.gorev'))||{}}catch{return {}}}
 // --- the lesson ------------------------------------------------------------------
 const hint=(id,screen,stick)=>pad()?stick:touch?screen:key(id)
 const LESSON=[
  {say:()=>'Tam gaz ver · '+hint('more','sağdaki gaz kolunu yukarı it','R2’yi basılı tut'),ok:()=>f.power>.93},
  {say:()=>'Hız 150 olunca burnu hafifçe kaldır · '+hint('up','çubuğu geriye çek','sol çubuğu geri çek'),ok:()=>!f.onGround&&f.agl>18},
  {say:()=>'İniş takımını topla · '+hint('gear','Takım düğmesi','yön tuşu yukarı'),ok:()=>!f.gearDown},
  {say:()=>'2.500 feet’e tırman',ok:()=>f.agl>760},
  {say:()=>'Sağa yat ve çeyrek tur dön · '+hint('right','çubuğu sağa, sonra geriye çek','sol çubuk sağa, sonra geri'),begin:()=>{memo.h=f.heading},ok:()=>Math.abs((f.heading-memo.h+540)%360-180)>75},
  {say:()=>'Güzel. Kanatları düzelt',ok:()=>Math.abs(tilt.set(1,0,0).applyQuaternion(f.att).y)<.16},
  {say:()=>'Flare bırak, füzeleri şaşırtır · '+hint('flare','Flare düğmesi','□ / X'),begin:()=>{memo.f=f.flares},ok:()=>f.flares<memo.f},
  {say:()=>'Kokpite geç · '+hint('view1','üstten Kokpit','yön tuşu sol'),ok:()=>cams.mode===1},
  {say:()=>'Gazı yarıya indir ve hava frenini aç · '+hint('speed','Hava freni düğmesi','L2, sonra yön tuşu aşağı'),ok:()=>f.power<.56&&f.speedbrake},
  {say:()=>'250 knotun altında iniş takımını indir · '+hint('gear','Takım düğmesi','yön tuşu yukarı'),ok:()=>f.gearDown&&f.gear>.9}
 ]
 // --- targets on the ground ---------------------------------------------------------
 function site(x,z,kind,name){
  const y=f.surface(x,z),o={id:-101-targets.length,site:true,name,pos:V(x,y+1.6,z),vel:V(),att:new T.Quaternion(),ground:true,armed:true,foe:true,friend:false,side:1,kind:0,rank:-1,range:1e5}
  const g=group(camp,x,y,z);g.rotation.y=(x*7+z)%6;o.body=g
  const olive=mat(0x4d5138,0,.86),dark=mat(0x24261f,0,.9),sand=mat(0x6d6a4b,0,.9)
  if(kind===2){tank(g,o,olive,dark,sand)}
  else{box(g,dark,0,.75,0,2.5,.5,8.2);for(const a of [-1,1])for(const b of [-3,-1.3,2.1,3.3])rod(g,dark,[a*.9,.55,b],[a*1.32,.55,b],.55,.55,14)
  box(g,olive,0,1.95,-3.2,2.5,1.9,1.9);box(g,dark,0,2.3,-4.17,2.1,.7,.06)}
  if(kind===1){box(g,sand,0,1.9,1.2,2.5,1.8,5.2);rod(g,olive,[0,2.7,1.2],[0,4.6,1.2],.2,.2,10);const d=group(g,0,5.4,1.2);d.rotation.x=-.35;box(d,sand,0,0,0,4.4,2.5,.24);box(d,dark,0,0,.2,3.9,2.1,.06);o.dish=d}
  else if(!kind){rod(g,olive,[0,2.05,-1.7],[0,2.05,4.1],1.22,1.22,18);box(g,dark,0,3.3,1.2,.7,.14,4.8)}
  g.traverse(q=>{if(q.isMesh)q.castShadow=true})
  // Open ground: no tree grows around a target.
  const bare=new T.Mesh(open,dark);bare.rotation.x=-Math.PI/2;bare.position.set(x,y+3,z);bare.layers.set(keepOut);camp.add(bare)
  targets.push(o)
 }
 // A main battle tank with four missile tubes on its turret.
 function tank(g,o,olive,dark,sand){
  box(g,olive,0,1.05,.1,2.5,.75,6.9);const nose=box(g,olive,0,1.12,-3.5,3.3,.5,1.1);nose.rotation.x=.42;box(g,olive,0,1.42,.5,3.5,.22,6.3);box(g,dark,0,1.56,2.7,2.3,.1,1.7)
  for(const a of [-1,1]){
   box(g,dark,a*1.5,.62,.1,.62,.98,6.1);for(const e of [-3.05,3.2])rod(g,dark,[a*1.19,.72,e],[a*1.81,.72,e],.42,.42,14)
   for(let i=0;i<7;i++)rod(g,sand,[a*1.5,.42,-2.4+i*.82],[a*1.86,.42,-2.4+i*.82],.35,.35,14)
   box(g,olive,a*1.84,1.12,.1,.07,.5,6.2)
  }
  const t=o.turret=group(g,0,1.55,-.1);box(t,olive,0,.42,.35,2.5,.8,2.9);const face=box(t,olive,0,.4,-1.35,2.3,.66,1);face.rotation.x=.3
  for(const a of [-1,1]){const side=box(t,olive,a*1.3,.4,-.2,.5,.62,2.6);side.rotation.y=a*-.16}
  box(t,sand,0,.45,2.1,2.3,.55,.7);rod(t,olive,[0,.5,-1.6],[0,.54,-6.1],.1,.085,14);rod(t,dark,[0,.53,-5.6],[0,.54,-6.2],.13,.13,14);rod(t,olive,[0,.52,-3.3],[0,.53,-4],.15,.15,14)
  rod(t,dark,[.55,.82,.2],[.55,1.02,.2],.34,.34,16);rod(t,dark,[-.95,.8,1.7],[-1.05,2.9,1.9],.018,.012,6)
  const l=o.tubes=group(t,-.45,1.15,.7);for(const [a,b] of [[-.42,0],[-.14,0],[.14,0],[.42,0]])rod(l,sand,[a,b,.95],[a,b,-.95],.125,.125,14),rod(l,dark,[a,b,-.94],[a,b,-.97],.1,.1,14)
  o.reload=9+Math.random()*7
 }
 const to=V(),heat=named('AIM-9M Sidewinder')
 function turrets(dt){
  for(const o of targets){
   if(!o.turret)continue
   to.subVectors(f.pos,o.pos);const d=to.length(),want=Math.atan2(-to.x,-to.z)-o.body.rotation.y,turn=((want-o.turret.rotation.y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
   o.turret.rotation.y+=Math.max(-.7*dt,Math.min(.7*dt,turn));o.tubes.rotation.x=Math.min(1.1,Math.max(.12,Math.atan2(to.y,Math.hypot(to.x,to.z))))
   if((o.reload-=dt)>0||d>7500||d<500||f.agl<45||f.crash||Math.abs(turn)>.12||air.to(multi.id).length)continue
   // One missile at a time in the air, then a pause to answer it.
   o.reload=17+Math.random()*9;to.normalize();multi.speak(o,'shot',[heat,o.pos.x+to.x*3,o.pos.y+2.4+to.y*3,o.pos.z+to.z*3,to.x*180,to.y*180+20,to.z*180,multi.id])
  }
 }
 function clean(){
  crew.clear();targets=[];burnt=[]
  if(camp){scene.remove(camp);camp=null}
 }
 function hurt(o){
  if(o.over)return;o.over=true;o.armed=false;o.burning=true;targets=targets.filter(t=>t!==o);w.targets=targets;burnt.push(o);if(o.dish)o.dish.visible=false;o.body.scale.y=.55;o.body.rotation.z=.12
  o.body.traverse(q=>{if(q.isMesh)q.material=char});notify(o.name+' vuruldu'+(targets.length?' · '+targets.length+' hedef kaldı':''))
 }
 const open=new T.CircleGeometry(230,28)
 const char=mat(0x151413,0,1)
 const yaw=new T.Quaternion(),axis=V(0,1,0)
 function pilot(seat,name,kind,rank,pos,to,height,speed,gun=true){
  const dx=to[0]-pos[0],dz=to[1]-pos[1],d=Math.hypot(dx,dz)||1,y=f.surface(pos[0],pos[1])+height;yaw.setFromAxisAngle(axis,Math.atan2(-dx,-dz))
  const k=AIR[kind];return crew.add(seat,{name,d:[kind,rank,gun?named(k[0]):-1,2,gun?named(k[2]):-1,gun?2:0]},{state:[0,pos[0],y,pos[1],yaw.x,yaw.y,yaw.z,yaw.w,dx/d*speed,0,dz/d*speed,0,0,0,4,kind]})
 }
 function fly(from,to,height,speed=235){
  const dx=to[0]-from[0],dz=to[1]-from[1],d=Math.hypot(dx,dz)||1
  f.reset('runway','LTAN-01');f.pos.set(from[0],f.surface(...from)+height,from[1]);f.vel.set(dx/d*speed,0,dz/d*speed);f.onGround=false;f.hasFlown=true;f.gear=0;f.gearDown=false;f.power=f.spool=.8;f.speed=speed;f.ias=200;f.aoa=.03;f.agl=height;f.frame?.identity?.();f.orient()
 }
 // The whole scene of a mission; called again when it is started over.
 function place(){
  clean();closing=0;verdict='';step=0;memo={};friend=bomber=null;clock=0;hud.classList.remove('won','lost')
  if(task.id==='egitim'){multi.fight(null);w=null;f.reset('runway','LTAN-01');LESSON[0].begin?.();return}
  const kind=f.lightning?2:f.kind;w={id:-1,side:0,alone:true,able:()=>true,bots:crew,targets,plan:task.id==='yer'?GROUND[kind].map(named):airKit(kind),local:{fell},blast};multi.fight(w)
  if(task.id==='yer'){
   const c=at(37.87,33.78);camp=new T.Group();scene.add(camp);fly([c[0]-3000,c[1]-15000],c,1500,220)
   site(c[0],c[1],1,'Radar');site(c[0]+190,c[1]+60,2,'Tank 1');site(c[0]+130,c[1]-210,0,'Yakıt tankeri');site(c[0]-240,c[1]+110,2,'Tank 2');w.targets=targets
  }else if(task.id==='onleme'){
   const goal=at(39.95,32.85),far=at(40.5,32.95);memo.goal=goal;fly(at(40.07,32.87),far,3000)
   bomber=pilot(4,'Kimliksiz uçak',1,1,far,goal,3400,225,false);bomber.route={x:goal[0],z:goal[1],h:3400,v:225}
   pilot(5,'Koruma',0,1,[far[0]+1500,far[1]-900],goal,3700,235)
  }else{
   const from=at(38.62,34.71),goal=at(38.37,34.03);memo.goal=goal;fly([from[0]+500,from[1]+260],goal,2700,225)
   friend=pilot(1,'Kartal 2',1,2,from,goal,2650,215,false);friend.route={x:goal[0],z:goal[1],h:2650,v:215}
   const foe=[goal[0]-9000,goal[1]-14000];for(const [i,k,r] of [[0,1,1],[1,0,0]]){const b=pilot(4+i,'Saldırgan '+(i+1),k,r,[foe[0]+i*1800,foe[1]+i*2600],from,3300,235);b.prey=friend.id}
  }
 }
 // A bomb or missile of the player came down somewhere.
 function blast([id,x,y,z,victim]){
  const t=items[id]?.type;if(!['glide','drop','dart'].includes(t))return
  for(const o of targets.slice())if(o.id===victim||Math.hypot(o.pos.x-x,o.pos.z-z)<(t==='dart'?24:70*items[id].scale))hurt(o)
 }
 function fell(id,by){
  if(closing||!task)return
  if(friend&&id===friend.id)end(false,'Kartal 2 düştü')
  else if(bomber&&id===bomber.id)end(true,'Uçak şehre varmadan durduruldu')
  else if(id<0&&by===multi.id)memo.kills=(memo.kills||0)+1
 }
 function end(won,why){
  closing=5.5;verdict=(won?'Görev tamam':'Görev başarısız')+' · '+why;notify(verdict)
  hud.classList.add(won?'won':'lost');if(won)try{localStorage.setItem('avgeek.gorev',JSON.stringify({...done(),[task.id]:1}))}catch{}
 }
 const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function update(dt){
  if(!task||f.crash)return
  clock+=dt
  if(closing){closing-=dt;if(closing<=0){const v=verdict;if(task.id==='egitim'){leave();return}finish(v)}if(w)crew.update(dt);return}
  if(!w){
   const s=LESSON[step];if(s.ok()){step++;memo.at=clock;LESSON[step]?.begin?.();if(step>=LESSON.length)end(true,'Haritadan meydan seç, inişi dene')}
   return
  }
  crew.update(dt);for(const o of targets)o.range=o.pos.distanceTo(f.pos)
  if(task.id==='yer'){turrets(dt);if(!targets.length)end(true,'Dört hedef de vuruldu')}
  else if(bomber){if(Math.hypot(bomber.pos.x-memo.goal[0],bomber.pos.z-memo.goal[1])<6000)end(false,'Uçak Ankara’ya ulaştı')}
  else if(friend){if(Math.hypot(friend.pos.x-memo.goal[0],friend.pos.z-memo.goal[1])<4000)end(true,'Kartal 2 Aksaray’a ulaştı');else if(![...crew.crew.values()].some(b=>b.side===1))end(true,'İki saldırgan da düştü')}
 }
 // The line at the top of the screen: what to do, and which way.
 function tick(){
  if(!task){return}
  let text='',goal=null
  if(closing)text=verdict
  else if(!w)text=(step+1)+'/'+LESSON.length+'   '+LESSON[step].say()
  else if(task.id==='yer'){text=targets.length+' hedef · '+(touch&&!pad()?'Dokunup kilitle, ateşle':hint('lock','','○ / B')+' kilitle, '+hint('fire','','✕ / A')+' ateşle');for(const o of targets)if(!goal||o.range<goal.pos.distanceTo(f.pos))goal=o}
  else if(bomber){text='Kimliksiz uçağı durdur · Ankara’ya '+Math.round(Math.hypot(bomber.pos.x-memo.goal[0],bomber.pos.z-memo.goal[1])/1000)+' km';goal=bomber}
  else{text='Kartal 2’yi koru · Aksaray’a '+Math.round(Math.hypot(friend.pos.x-memo.goal[0],friend.pos.z-memo.goal[1])/1000)+' km';for(const b of crew.crew.values())if(b.side===1&&(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos)))goal=b}
  set(line,text);mark.hidden=!goal;if(!goal)return
  const d=goal.pos.distanceTo(f.pos),turn=Math.atan2(goal.pos.x-f.pos.x,f.pos.z-goal.pos.z)*180/Math.PI-f.heading
  mark.firstElementChild.style.transform='rotate('+Math.round(turn)+'deg)';set(mark.lastElementChild,(d/1000).toFixed(d<10000?1:0).replace('.',',')+' km')
 }
 function begin(id){
  task=MISSIONS.find(m=>m.id===id);dialog.close();hud.hidden=false;document.body.classList.add('gorev');launch()
  notify(task.title)
 }
 function leave(){if(!task)return;clean();if(w)multi.fight(null);task=w=friend=bomber=null;closing=0;hud.hidden=true;document.body.classList.remove('gorev')}
 function draw(){
  const list=el('gorevList'),ok=done();list.replaceChildren(...MISSIONS.filter(m=>!f.lightning||m.id!=="yer").map(m=>{
   const b=document.createElement('button'),n=document.createElement('b'),t=document.createElement('span'),s=document.createElement('small');b.type='button'
   s.textContent=ok[m.id]?'✓ Tamamlandı':m.id==='egitim'?'Buradan başla':'Görev';n.textContent=m.title;t.textContent=m.text;b.append(s,n,t);b.onclick=()=>begin(m.id);return b}))
 }
 el('openGorev').onclick=()=>{draw();dialog.showModal()};el('gorevClose').onclick=()=>dialog.close()
 return {place,update,tick,leave,begin,arm(a){air=a},get active(){return !!task},get verdict(){return verdict},get title(){return task?.title},get step(){return step},get crew(){return crew},get targets(){return targets},get burnt(){return burnt}}
}
