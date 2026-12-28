// Missions flown alone, without an account: a short lesson and the tasks.
// The other aircraft are the computer pilots of botlar.js; nothing goes online.
import * as T from 'three'
import {V} from './geo.js'
import {items} from './stores.js'
import {plain} from './kara.js'
import {CAST,CIRCLES} from './saha.js'
import {bots} from './botlar.js'
import {rack} from './savas.js'
const tilt=V(),at=(lat,lon)=>[(lon-35.2)*89040,(36.97-lat)*110970],named=n=>items.findIndex(o=>o.name===n)
const AIR=[['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['AIM-9M Sidewinder',2,'AIM-7 Sparrow',4],['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['ASRAAM',2,'Meteor',4]]
// Stations from left to right, for F-16, F-4, F-22 and Typhoon. A Raptor has only its bays.
const KITS={
 ground:[['AIM-9X Sidewinder','AGM-65 Maverick','GBU-12 Paveway','Kızılötesi kamera','GBU-12 Paveway','AGM-65 Maverick','AIM-9X Sidewinder'],['AIM-9M Sidewinder','AGM-65A Maverick','GBU-12 Paveway','GBU-12 Paveway','GBU-12 Paveway','AGM-65A Maverick','AIM-9M Sidewinder'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','AIM-9X Sidewinder'],['ASRAAM','Brimstone','Paveway IV','Paveway IV','Paveway IV','Brimstone','ASRAAM']],
 armour:[['AGM-65 Maverick','AGM-65 Maverick','AGM-65 Maverick','Kızılötesi kamera','AGM-65 Maverick','AGM-65 Maverick','AGM-65 Maverick'],['AGM-65D Maverick','AGM-65D Maverick','AGM-65D Maverick','GBU-12 Paveway','AGM-65D Maverick','AGM-65D Maverick','AGM-65D Maverick'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','AIM-9X Sidewinder'],['Brimstone','Brimstone','Brimstone','Paveway IV','Brimstone','Brimstone','Brimstone']],
 sead:[['AIM-9X Sidewinder','AGM-88 HARM','AGM-88 HARM','Kızılötesi kamera','AGM-88 HARM','AGM-88 HARM','AIM-9X Sidewinder'],['AIM-9M Sidewinder','AGM-45 Shrike','AGM-78 Standard','GBU-12 Paveway','AGM-78 Standard','AGM-45 Shrike','AIM-9M Sidewinder'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','GBU-39 SDB','AIM-9X Sidewinder'],['ASRAAM','Storm Shadow','Brimstone','Paveway IV','Brimstone','Storm Shadow','ASRAAM']]
}
export const groundKit=(plane,kind='ground')=>KITS[kind][plane].map(named)
const airKit=k=>rack(k,[named(AIR[k][0]),AIR[k][1],named(AIR[k][2]),AIR[k][3]])
export const MISSIONS=[
 {id:'egitim',title:'Kısa eğitim',text:'Kalkış, dönüş, flare ve iniş hazırlığı. Adım adım, yaklaşık üç dakika.'},
 {id:'saha',title:'Eğitim sahası',text:'Bomba daireleri, konteyner köyü, sahte havaalanı, çarpışan tanklar ve hava savunma. Vurulsan da hasar yok.'},
 {id:'yer',kit:'ground',title:'Yer hedefi',text:'Radarı, yakıt tankerini ve iki tankı vur. Başlarında hava savunma var: füze gelirse chaff at.'},
 {id:'tank',kit:'armour',title:'Tank savaşı',text:'Dört Leopard, altı T-72 ile çarpışıyor. Bizimkiler bitmeden havadan yetiş.'},
 {id:'hss',kit:'sead',title:'Hava savunmayı sustur',text:'İki S-300 rampası büyük füzeler atıyor. Önce radarı vurursan uzağı göremezler.'},
 {id:'konvoy',kit:'armour',title:'Konvoyu durdur',text:'Üç yakıt tankeri iki tankla cepheye gidiyor. Tankerler varmadan durdur.'},
 {id:'onleme',title:'Önleme',text:'Ankara’ya yaklaşan uçağı şehre varmadan durdur. Yanında bir koruması var.'},
 {id:'eskort',title:'Eskort',text:'Silahsız F-4’ü Aksaray’a ulaştır. Yolda iki uçak saldıracak.'}
]
export function missions({f,el,multi,army,notify,launch,train,finish,cams,key,pad,touch}){
 const dialog=el('gorevler'),hud=el('gorevHud'),line=el('gorevText'),mark=el('gorevMark'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 let task=null,air=null,w=null,friend=null,bomber=null,step=0,memo={},closing=0,verdict='',clock=0
 const crew=bots({surface:(x,z)=>f.surface(x,z),emit:(b,kind,data)=>multi.speak(b,kind,data),now:()=>performance.now(),threats:id=>air.to(id),
  flying:(target,side)=>air.to(target).filter(m=>m.bot&&m.from>-100&&(m.from===-1)===!side).length,
  foes:side=>{const l=multi.pilots.filter(o=>o.side!==side&&!o.site);if(side===1&&!f.crash)l.push(...multi.contacts({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround,stopped:false}));return l}})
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
 // --- the forces on the ground (kara.js) ----------------------------------------------
 const TYPES=['Tank','Hava savunma','Radar','Yakıt tankeri','Konteyner']
 // rows: [side, kind, x, z, heading, metres to go, speed, and back]
 function camp(rows,options={}){
  const n={};army.set(rows.map(([side,kind,x,z,to,go,v,loop],i)=>{const name=side||kind?TYPES[kind]:'Leopard',k=n[side+name]=(n[side+name]||0)+1;return {id:-101-i,side,kind,x,z,to,go,v,loop,name:name+(rows.filter(r=>r[1]===kind&&r[0]===side).length>1?' '+k:'')}}),
   {ours:0,host:()=>true,air:hostile,busy:id=>air.to(id).filter(m=>m.from<-100).length,sideOf:id=>id===multi.id?0:-1,...options})
 }
 const hostile=side=>{const l=multi.pilots.filter(o=>!o.site&&o.side!==side);if(side===1&&!f.crash)l.push(...multi.contacts({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround}));return l}
 const foes=()=>army.alive.filter(o=>o.foe),ours=()=>army.alive.filter(o=>o.friend)
 function clean(){crew.clear();army.clear()}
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
  const kind=f.lightning?2:f.kind;w={id:-1,side:0,alone:true,able:()=>true,bots:crew,get targets(){return army.alive},plan:task.kit?groundKit(kind,task.kit):airKit(kind),local:{fell},blast:army.strike};multi.fight(w)
  // The Konya plain: open ground for everything that happens on it.
  const [ax,az]=at(37.62,33.05),[bx,bz]=at(37.98,33.72),c=task.kit&&(memo.c=plain({x:ax,z:az},{x:bx,z:bz},f.surface));if(c)memo.goal=[c.x,c.z]
  if(task.id==='yer'){
   fly([c.x-3000,c.z-17000],memo.goal,1500,220)
   camp([[1,2,c.x,c.z,150],[1,3,c.x+130,c.z-210,60],[1,0,c.x+210,c.z+70,200],[1,0,c.x-240,c.z+110,160],[1,1,c.x-90,c.z+420,190]],{drive:false})
  }else if(task.id==='tank'){
   fly([c.x-15000,c.z+2500],memo.goal,1500,220)
   camp([...[-1.5,-.5,.5,1.5].map((k,i)=>[0,0,c.x-1250-60*(i%2),c.z+k*110,90]),...[-2.5,-1.5,-.5,.5,1.5,2.5].map((k,i)=>[1,0,c.x+1250+70*(i%2),c.z+k*95,270])],{odds:.09})
  }else if(task.id==='hss'){
   fly([c.x-4000,c.z-34000],memo.goal,2200,240)
   camp([[1,2,c.x,c.z,0],[1,1,c.x-420,c.z+160,10],[1,1,c.x+430,c.z+120,350],[1,0,c.x-150,c.z-330,0],[1,0,c.x+190,c.z-350,0]],{drive:false,pause:20})
  }else if(task.id==='konvoy'){
   const way=[c.x-3200,c.z-900],to=[c.x+3200,c.z+900],deg=Math.atan2(to[0]-way[0],way[1]-to[1])*180/Math.PI,ux=(to[0]-way[0])/6648,uz=(to[1]-way[1])/6648;memo.goal=to;fly([c.x-6000,c.z+15000],[c.x,c.z],1500,220)
   camp([0,3,3,3,0].map((k,i)=>[1,k,way[0]-ux*i*48,way[1]-uz*i*48,(deg+360)%360,6648-i*48,11]))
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
 function fell(id,by){
  const o=army.kill(id);if(closing||!task)return
  if(o){
   if(o.friend){if(!ours().length)end(false,'Bütün tanklarımız vuruldu')}
   else if(task.id==='konvoy'){if(!foes().some(t=>t.at===3))end(true,'Tankerlerin hiçbiri cepheye varamadı')}
   else if(!foes().length)end(true,task.id==='tank'?'Bütün T-72’ler vuruldu':'Bütün hedefler vuruldu')
  }else if(friend&&id===friend.id)end(false,'Kartal 2 düştü')
  else if(bomber&&id===bomber.id)end(true,'Uçak şehre varmadan durduruldu')
  else if(id<0&&by===multi.id)memo.kills=(memo.kills||0)+1
 }
 function end(won,why){
  closing=5.5;verdict=(won?'Görev tamam':'Görev başarısız')+' · '+why;notify(verdict)
  hud.classList.add(won?'won':'lost');if(won)try{localStorage.setItem('avgeek.gorev',JSON.stringify({...done(),[task.id]:1}))}catch{}
 }
 const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function update(dt){
  if(drill&&!f.crash){
   army.update(dt);crew.update(dt)
   // The range never runs out of practice stores.
   if((f.load||[]).some(i=>['drop','glide','dart'].includes(items[i]?.type))||!f.plan?.some(i=>['drop','glide','dart'].includes(items[i]?.type)))drill.empty=0;else if((drill.empty+=dt)>7){drill.empty=0;refit();notify('Yeni yük takıldı')}
   return
  }
  if(!task||f.crash)return
  clock+=dt;army.update(dt)
  if(closing){closing-=dt;if(closing<=0){const v=verdict;if(task.id==='egitim'){leave();return}finish(v)}if(w)crew.update(dt);return}
  if(!w){
   const s=LESSON[step];if(s.ok()){step++;memo.at=clock;LESSON[step]?.begin?.();if(step>=LESSON.length)end(true,'Haritadan meydan seç, inişi dene')}
   return
  }
  crew.update(dt)
  if(task.kit){if(task.id==='konvoy'&&foes().some(o=>o.at===3&&!o.reach))end(false,'Tankerler cepheye ulaştı')}
  else if(bomber){if(Math.hypot(bomber.pos.x-memo.goal[0],bomber.pos.z-memo.goal[1])<6000)end(false,'Uçak Ankara’ya ulaştı')}
  else if(friend){if(Math.hypot(friend.pos.x-memo.goal[0],friend.pos.z-memo.goal[1])<4000)end(true,'Kartal 2 Aksaray’a ulaştı');else if(![...crew.crew.values()].some(b=>b.side===1))end(true,'İki saldırgan da düştü')}
 }
 // The line at the top of the screen: what to do, and which way.
 function tick(){
  if(drill){
   const l=foes();let o=null;for(const x of l)if(!o||x.range<o.range)o=x;set(line,'Eğitim sahası · '+l.length+' hedef · '+drill.hits+' isabet');mark.hidden=!o;if(o)point(o);return
  }
  if(!task){return}
  let text='',goal=null
  if(closing)text=verdict
  else if(!w)text=(step+1)+'/'+LESSON.length+'   '+LESSON[step].say()
  else if(task.kit){
   const l=foes(),how=touch&&!pad()?'Dokunup kilitle, ateşle':hint('lock','','○ / B')+' kilitle, '+hint('fire','','✕ / A')+' ateşle'
   if(task.id==='konvoy'){const t=l.filter(o=>o.at===3);text=t.length+' tanker · Cepheye '+(Math.min(...t.map(o=>o.reach))/1000).toFixed(1).replace('.',',')+' km'}
   else text=(task.id==='tank'?ours().length+' Leopard – '+l.length+' T-72':l.length+' hedef')+' · '+how
   for(const o of l)if(!goal||o.range<goal.range)goal=o
  }
  else if(bomber){text='Kimliksiz uçağı durdur · Ankara’ya '+Math.round(Math.hypot(bomber.pos.x-memo.goal[0],bomber.pos.z-memo.goal[1])/1000)+' km';goal=bomber}
  else{text='Kartal 2’yi koru · Aksaray’a '+Math.round(Math.hypot(friend.pos.x-memo.goal[0],friend.pos.z-memo.goal[1])/1000)+' km';for(const b of crew.crew.values())if(b.side===1&&(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos)))goal=b}
  set(line,text);mark.hidden=!goal;if(goal)point(goal)
 }
 function point(goal){
  const d=goal.pos.distanceTo(f.pos),turn=Math.atan2(goal.pos.x-f.pos.x,f.pos.z-goal.pos.z)*180/Math.PI-f.heading
  mark.firstElementChild.style.transform='rotate('+Math.round(turn)+'deg)';set(mark.lastElementChild,(d/1000).toFixed(d<10000?1:0).replace('.',',')+' km')
 }
 // --- the training range (saha.js): everything on it can be hit, nothing on it can hurt ----
 let drill=null,refit=()=>{}
 function openRange(){
  if(task)leave();clean();drill={hits:0,score:0,empty:0};const plane=f.lightning?-1:f.kind
  w={id:-1,side:0,alone:true,able:()=>true,bots:crew,get targets(){return army.alive},spare:plane<0?undefined:groundKit(plane),local:{fell:(id,by)=>{const o=army.kill(id);if(o&&by===multi.id&&o.foe){drill.hits++;notify(o.name+' vuruldu · '+drill.hits+'. isabet')}}},
   mock:from=>notify('Hava savunma seni vurdu · Eğitimde hasar yok, sıradakinde chaff at ve dön'),
   // As on a real range, every bomb gets its miss distance.
   blast(d,by){army.strike(d,by);const t=items[d[0]]?.type;if(by!==multi.id||!['drop','glide','dart'].includes(t))return
    let best=1e9;for(const [x,z] of [...CIRCLES,...army.units.filter(o=>o.foe).map(o=>[o.pos.x,o.pos.z])])best=Math.min(best,Math.hypot(x-d[1],z-d[3]));if(best<400&&!d[4])notify('Sapma '+Math.round(best)+' m'+(best<15?' · Tam isabet':best<45?' · İyi atış':''))}}
  multi.fight(w);camp(CAST,{drive:false,quick:true,odds:.1,again:40,see:15000,pause:38});hud.hidden=false;hud.classList.remove('won','lost');document.body.classList.add('gorev')
 }
 function endRange(taken){if(!drill)return;drill=null;army.clear();if(!taken)multi.fight(null),w=null;hud.hidden=true;document.body.classList.remove('gorev')}
 function begin(id){
  task=MISSIONS.find(m=>m.id===id);dialog.close();hud.hidden=false;document.body.classList.add('gorev');launch()
  notify(task.title)
 }
 function leave(){if(drill){endRange();return}if(!task)return;clean();if(w)multi.fight(null);task=w=friend=bomber=null;closing=0;hud.hidden=true;document.body.classList.remove('gorev')}
 function draw(){
  const list=el('gorevList'),ok=done();list.replaceChildren(...MISSIONS.filter(m=>!f.lightning||!m.kit).map(m=>{
   const b=document.createElement('button'),n=document.createElement('b'),t=document.createElement('span'),s=document.createElement('small');b.type='button'
   s.textContent=ok[m.id]?'✓ Tamamlandı':m.id==='egitim'?'Buradan başla':m.id==='saha'?'Serbest atış':'Görev';n.textContent=m.title;t.textContent=m.text;b.append(s,n,t);b.onclick=()=>{if(m.id==='saha'){dialog.close();train()}else begin(m.id)};return b}))
 }
 el('openGorev').onclick=()=>{draw();dialog.showModal()};el('gorevClose').onclick=()=>dialog.close()
 return {place,update,tick,leave,begin,range:openRange,endRange,arm(a,again){air=a;refit=again},get drill(){return !!drill},get active(){return !!task},get verdict(){return verdict},get title(){return task?.title},get step(){return step},get crew(){return crew},get army(){return army}}
}
