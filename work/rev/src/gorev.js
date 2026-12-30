// Missions flown alone, without an account: a short lesson and the tasks.
// The other aircraft are the computer pilots of botlar.js; nothing goes online.
import * as T from 'three'
import {V} from './geo.js'
import {items} from './stores.js'
import {plain} from './kara.js'
import {CAST,CIRCLES} from './saha.js'
import {bots} from './botlar.js'
import {rack} from './savas.js'
import {DRILLS,HOURS,LEVELS,drillOf,ORDERS,PLACES,CAREER,UPTO,rankAt} from './seferler.js'
import {SERIES,seriesOf} from './diziler.js'
import {builder,area} from './senaryo.js'
import {routes} from './airports.js'
import {landing} from './uyari.js'
import {day,setTime} from './daylight.js'
import {kts} from './flight.js'
const tilt=V(),at=(lat,lon)=>[(lon-35.2)*89040,(36.97-lat)*110970],named=n=>items.findIndex(o=>o.name===n)
const AIR=[['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['AIM-9M Sidewinder',2,'AIM-7 Sparrow',4],['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['ASRAAM',2,'Meteor',4],,,,['AIM-9X Sidewinder',2,'AIM-120C AMRAAM',4],['BOZDOĞAN',2,'GÖKDOĞAN',4]]
// Stations from left to right, for F-16, F-4, F-22 and Typhoon. A Raptor has only its bays.
const KITS={
 ground:[['AIM-9X Sidewinder','AGM-65 Maverick','GBU-12 Paveway','Kızılötesi kamera','GBU-12 Paveway','AGM-65 Maverick','AIM-9X Sidewinder'],['AIM-9M Sidewinder','AGM-65A Maverick','GBU-12 Paveway','GBU-12 Paveway','GBU-12 Paveway','AGM-65A Maverick','AIM-9M Sidewinder'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','AIM-9X Sidewinder'],['ASRAAM','Brimstone','Paveway IV','Paveway IV','Paveway IV','Brimstone','ASRAAM']],
 armour:[['AGM-65 Maverick','AGM-65 Maverick','AGM-65 Maverick','Kızılötesi kamera','AGM-65 Maverick','AGM-65 Maverick','AGM-65 Maverick'],['AGM-65D Maverick','AGM-65D Maverick','AGM-65D Maverick','GBU-12 Paveway','AGM-65D Maverick','AGM-65D Maverick','AGM-65D Maverick'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','GBU-39 SDB','AIM-9X Sidewinder'],['Brimstone','Brimstone','Brimstone','Paveway IV','Brimstone','Brimstone','Brimstone']],
 sead:[['AIM-9X Sidewinder','AGM-88 HARM','AGM-88 HARM','Kızılötesi kamera','AGM-88 HARM','AGM-88 HARM','AIM-9X Sidewinder'],['AIM-9M Sidewinder','AGM-45 Shrike','AGM-78 Standard','GBU-12 Paveway','AGM-78 Standard','AGM-45 Shrike','AIM-9M Sidewinder'],
  ['AIM-9X Sidewinder','GBU-39 SDB','GBU-39 SDB','GBU-32 JDAM','GBU-39 SDB','GBU-39 SDB','AIM-9X Sidewinder'],['ASRAAM','Storm Shadow','Brimstone','Paveway IV','Brimstone','Storm Shadow','ASRAAM']]
}
const own_navy={ground:['AIM-9X Sidewinder','AGM-65 Maverick','GBU-12 Paveway','Kızılötesi kamera','GBU-12 Paveway','AGM-65 Maverick','AIM-9X Sidewinder'],armour:['AIM-9X Sidewinder','AGM-65 Maverick','AGM-65 Maverick','Kızılötesi kamera','AGM-65 Maverick','AGM-65 Maverick','AIM-9X Sidewinder'],
 sead:['AIM-9X Sidewinder','AGM-88 HARM','AGM-88 HARM','Kızılötesi kamera','AGM-88 HARM','AGM-88 HARM','AIM-9X Sidewinder']}
for(const k in KITS){KITS[k][7]=own_navy[k];const g={ground:'HGK',armour:'TEBER',sead:'SOM-J'}[k];KITS[k][8]=['BOZDOĞAN','GÖKDOĞAN',g,'',g,'GÖKDOĞAN','BOZDOĞAN']}
export const groundKit=(plane,kind='ground')=>KITS[kind][plane].map(named)
const airKit=k=>rack(k,[named(AIR[k][0]),AIR[k][1],named(AIR[k][2]),AIR[k][3]])
export const MISSIONS=[
 {id:'egitim',title:'Kısa eğitim',text:'Kalkış, dönüş, flare ve iniş hazırlığı. Adım adım, yaklaşık üç dakika.'},
 {id:'gosteri',kind:'gosteri',solo:true,hour:11,title:'SOLOTÜRK gösterisi · Uç',text:'Konya’da seyircilerin önünde yedi figür uç. Üç kişilik jüri her figüre puan verir.'},
 {id:'izle',kind:'izle',solo:true,hour:11,title:'SOLOTÜRK gösterisi · İzle',text:'Seyircilerin arasında dur, bütün programı baştan sona izle.'},
 {id:'saha',title:'Eğitim sahası',text:'Bomba daireleri, konteyner köyü, sahte havaalanı, çarpışan tanklar ve hava savunma. Vurulsan da hasar yok.'},
]
export function missions({f,el,multi,army,notify,speak,launch,train,finish,cams,key,pad,touch}){
 const dialog=el('gorevler'),hud=el('gorevHud'),line=el('gorevText'),mark=el('gorevMark'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 let task=null,air=null,asena=null,veri=null,show=null,was=null,w=null,friend=null,bombers=[],step=0,memo={},closing=0,verdict='',clock=0
 const crew=bots({surface:(x,z)=>f.surface(x,z),emit:(b,kind,data)=>multi.speak(b,kind,data),now:()=>performance.now(),threats:id=>air.to(id),
  flying:(target,side)=>air.to(target).filter(m=>m.bot&&m.from>-100&&(m.from===-1||m.from<-59)===!side).length,
  foes:side=>{const l=multi.pilots.filter(o=>o.side!==side&&!o.site);if(side===1&&!f.crash)l.push(...multi.contacts({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround,stopped:false}));return l}})
 const done=()=>{try{return JSON.parse(localStorage.getItem('avgeek.gorev'))||{}}catch{return {}}}
 // How many orders have been flown; the next one is open.
 const flown=()=>Math.max(0,Math.min(ORDERS.length,done().sefer|0))
 const note=o=>{try{localStorage.setItem('avgeek.gorev',JSON.stringify({...done(),...o}))}catch{}}
 const choice={hour:0,level:0};{const c=done().secim;if(HOURS[c?.hour]&&LEVELS[c?.level])Object.assign(choice,{hour:c.hour,level:c.level})}
 let drills=false,mine=false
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
 function pilot(seat,name,kind,rank,pos,to,height,speed,gun=true,side){
  const dx=to[0]-pos[0],dz=to[1]-pos[1],d=Math.hypot(dx,dz)||1,y=f.surface(pos[0],pos[1])+height;yaw.setFromAxisAngle(axis,Math.atan2(-dx,-dz))
  const k=AIR[kind];return crew.add(seat,{name,side,d:[kind,rank,gun?named(k[0]):-1,2,gun?named(k[2]):-1,gun?2:0]},{state:[0,pos[0],y,pos[1],yaw.x,yaw.y,yaw.z,yaw.w,dx/d*speed,0,dz/d*speed,0,0,0,4,kind]})
 }
 function fly(from,to,height,speed=235){
  const dx=to[0]-from[0],dz=to[1]-from[1],d=Math.hypot(dx,dz)||1
  f.reset('runway','LTAN-01L');f.pos.set(from[0],f.surface(...from)+height,from[1]);f.vel.set(dx/d*speed,0,dz/d*speed);f.onGround=false;f.hasFlown=true;f.gear=0;f.gearDown=false;f.lever=f.flap=0;f.power=f.spool=.8;f.speed=speed;f.ias=200;f.aoa=.03;f.agl=height;f.frame?.identity?.();f.orient()
 }

 // Open ground of an order: found once, the same every time.
 const grounds={}
 function open(name){
  const [a,b]=PLACES[name],[ax,az]=at(...a),[bx,bz]=at(...b);return grounds[name]??=plain({x:ax,z:az},{x:bx,z:bz},f.surface)
 }
 const foesUp=()=>[...crew.crew.values()].filter(b=>b.side===1)
 // Fighters of the other side near a place, coming for the player or for `prey`.
 function raiders(x,z,seat=4,prey){
  const [n=0,rank=0]=task.foes||[];for(let i=0;i<n;i++){const b=pilot(seat+i,'Düşman '+(i+1),(i+(task.n||0))%2,rank,[x+(i-(n-1)/2)*1900,z+i*1300],[f.pos.x,f.pos.z],3200+i*250,235);if(prey)b.prey=prey}
 }
 // The whole scene of a mission; called again when it is started over.
 function place(){scene();pair()}
 function scene(){
  show?.end();clean();closing=0;verdict='';step=0;memo={};friend=null;bombers=[];clock=0;hud.classList.remove('won','lost')
  if(task.id==='egitim'){multi.fight(null);w=null;f.reset('runway','LTAN-01L');LESSON[0].begin?.();return}
  if(task.hour!==undefined){was??=[day.minutes,day.speed];setTime(task.hour*60,0)}else home()
  const kind=f.lightning?2:f.kind,t=task
  const arm=()=>{w={id:-1,side:0,alone:true,able:()=>true,bots:crew,get targets(){return army.alive},plan:f.heavy?Array(7).fill(-1):t.kit?groundKit(kind,t.kit==='sead'&&t.kind==='yer'&&!t.step?'ground':t.kit):airKit(kind),local:{fell},blast:army.strike};multi.fight(w)}
  if(t.kind==='gosteri'||t.kind==='izle'){multi.fight(null);w=null;fly([0,0],[1,1],300,205);const v=show.start();f.frame.setFromUnitVectors(axis_,tilt.copy(f.vel).normalize());f.speed=v;f.orient();show.begin(t.kind);return}
  if(['ver','gozcu','koru'].includes(t.kind)){
   const c=open(t.where);memo.goal=[c.x,c.z];if(t.foes)arm();else{multi.fight(null);w=null}
   fly([c.x-13000,c.z+6000],[c.x+40000,c.z+6000],f.tanker?5200:7600,f.tanker?165:190)
   if(t.foes){raiders(c.x+16000,c.z-16000,4,multi.id);for(let i=0;i<(t.guard||0);i++){const b=pilot(60+i,'Kartal '+(i+1),i%2?0:1,4,[f.pos.x-300,f.pos.z+(i%2?-1:1)*320],[f.pos.x+90000,f.pos.z],f.pos.y-f.surface(f.pos.x,f.pos.z)+60,f.speed+15,true,0);b.lead=f;b.order='cover';b.slot=i}}
   return
  }
  if(t.kind==='asili'){multi.fight(null);w=null;const c=open('konya');fly([c.x-6000,c.z],[c.x,c.z],320,95);return}
  if(['rota','inis','hiz','ikmal','sefer'].includes(t.kind)){
   multi.fight(null);w=null;memo.calm=100
   if(t.kind==='inis'){f.reset('landing',t.where);if(t.fuel)f.fuel=f.fuelMax*t.fuel;return}
   if(t.kind==='sefer'){f.reset('runway',t.where[0],t.where[1]);memo.to=routes.find(r=>r.key===t.where[1]);return}
   if(t.kind==='rota'){memo.way=t.where.map(p=>at(...p));const [a,b]=memo.way,d=Math.hypot(b[0]-a[0],b[1]-a[1]);fly([a[0]-(b[0]-a[0])/d*9000,a[1]-(b[1]-a[1])/d*9000],a,t.low?700:1500,210);return}
   const c=open(t.where);fly([c.x-9000,c.z],[c.x+30000,c.z],t.kind==='hiz'?5200:2600,t.kind==='hiz'?270:200);return
  }
  if(t.kind==='ozel'){own(t.plan,kind);return}
  arm()
  if(t.kind==='hava'){const c=open(t.where);memo.goal=[c.x,c.z];fly([c.x-13000,c.z+9000],memo.goal,3000);raiders(c.x+12000,c.z-9000)}
  else if(t.kind==='onleme'){
   const goal=at(39.95,32.85),far=at(40.5,32.95);memo.goal=goal;if(t.scramble)f.reset('runway',routes.find(r=>r.key.startsWith(t.scramble))?.key);else fly(at(40.07,32.87),far,3000)
   for(let i=0;i<t.bombers;i++){const b=pilot(4+i,t.bombers>1?'Hedef '+(i+1):'Kimliksiz uçak',1,1,[far[0]+i*2600,far[1]-i*1500],goal,3400+i*200,225,false);b.route={x:goal[0],z:goal[1],h:3400+i*200,v:225};bombers.push(b)}
   raiders(far[0]+1500,far[1]-900,4+t.bombers)
  }else if(t.kind==='eskort'){
   const from=at(38.62,34.71),goal=at(38.37,34.03);memo.goal=goal;fly([from[0]+500,from[1]+260],goal,2700,225)
   friend=pilot(1,'Kartal 2',1,2,from,goal,2650,215,false);friend.route={x:goal[0],z:goal[1],h:2650,v:215};raiders(goal[0]-9000,goal[1]-14000,4,friend.id)
  }else{
   const c=memo.c=open(t.where),n={tank:0,sam:0,radar:0,fuel:0,store:0,ours:0,...t};memo.goal=[c.x,c.z]
   if(t.kind==='tank'){
    fly([c.x-15000,c.z+2500],memo.goal,1500,220);const line=(k,side,x,step,to)=>Array.from({length:k},(_,i)=>[side,0,c.x+x+Math.sign(x)*65*(i%2),c.z+(i-(k-1)/2)*step,to])
    camp([...line(n.ours,0,-1250,110,90),...line(n.tank,1,1250,95,270)],{odds:.09})
   }else if(t.kind==='konvoy'){
    const way=[c.x-3200,c.z-900],to=[c.x+3200,c.z+900],deg=Math.atan2(to[0]-way[0],way[1]-to[1])*180/Math.PI,ux=(to[0]-way[0])/6648,uz=(to[1]-way[1])/6648;fly([c.x-6000,c.z+15000],[c.x,c.z],1500,220)
    camp([...[0,3,3,3,0].map((k,i)=>[1,k,way[0]-ux*i*48,way[1]-uz*i*48,(deg+360)%360,6648-i*48,t.speed||11]),...Array.from({length:n.sam},(_,i)=>[1,1,c.x+500+i*300,c.z-700,0])])
   }else{
    const deep=n.sam>1&&t.kind!=='kac';fly(deep?[c.x-4000,c.z-34000]:[c.x-3000,c.z-17000],memo.goal,deep?2200:1500,deep?240:220)
    const all=[],put=(k,kind,where)=>{for(let i=0;i<k;i++){const [x,z,to]=where(i);all.push([1,kind,c.x+x,c.z+z,to])}}
    put(n.radar,2,i=>[i*700,-i*420,150]);put(n.fuel,3,i=>[130+i*70,-210+i*55,60]);put(n.store,4,i=>[-190+i*85,-150-i*30,20*i])
    put(n.tank,0,i=>{const a=1.1+i*1.7;return [Math.cos(a)*(230+30*i),Math.sin(a)*(230+30*i),(160+i*47)%360]});put(n.sam,1,i=>{const a=.6+i*2*Math.PI/n.sam;return [Math.cos(a)*470,Math.sin(a)*470,190+i*20]})
    camp(all,{drive:false,...(deep?{pause:20}:{})});raiders(c.x+3000,c.z+5000)
   }
  }
 }
 // The scene put together by the player.
 function own(s,kind){
  // The ship is for the naval aircraft; the others begin in the air instead.
  const naval=f.phantom||f.lightning||f.hornet,ship=s.air>1&&naval,up=s.air===1||s.air>1&&!naval;if(s.air>1&&!naval)notify('Gemiye yalnız F-4, F-35B ve F/A-18E iner · Havada başlıyorsun')
  const c=open(ship?'izmir':area(s)),land=s.tank+s.sam+s.radar+s.truck+s.store,kit=!land?airKit(kind):groundKit(kind,s.sam+s.radar&&!s.tank?'ground':s.tank>s.truck+s.store?'armour':'ground')
  w={id:-1,side:0,alone:true,able:()=>true,bots:crew,get targets(){return army.alive},plan:f.lightning?airKit(2):kit,local:{fell},blast:army.strike}
  if(!s.harm)w.mock=()=>{if(clock-(memo.told??-9)>4){memo.told=clock;notify('Vuruldun · Hasar kapalı')}}
  multi.fight(w);memo.goal=[c.x,c.z]
  if(ship){f.reset(s.air===2?'apron':'landing','TCGA-28');f.hasRoute=true}
  else if(up)fly([c.x-15000,c.z+4000],memo.goal,s.height,220)
  else{let best=null,d=1e12;for(const p of routes){const e=Math.hypot(p.x-c.x,p.z-c.z);if(p.length>2300&&e<d){d=e;best=p}}f.reset('runway',best.key)}
  const sq=(k,i)=>[i%k,Math.floor(i/k)]
  for(let i=0;i<s.foes;i++){const [a,b]=sq(4,i);pilot(4+i,'Düşman '+(i+1),i%4,s.skill,[c.x+12000+b*1500,c.z-8000+a*1700],memo.goal,3000+a*250,235)}
  for(let i=0;i<s.ours;i++){const [a,b]=sq(4,i),x=up||ship?f.pos.x-b*900:c.x-14000,z=up||ship?f.pos.z+(a%2?-1:1)*(500+500*(a>>1)):c.z+4000+a*900;pilot(60+i,'Kol '+(i+2),i%4,Math.max(3,s.skill),[x,z],memo.goal,Math.max(1200,s.height)+a*60,225,true,0)}
  const all=[],put=(k,side,kind,cols,x,z,dx,dz,to)=>{for(let i=0;i<k;i++){const [a,b]=sq(cols,i);all.push([side,kind,c.x+x+b*dx,c.z+z+(a-(Math.min(k,cols)-1)/2)*dz,to])}}
  put(s.leopard,0,0,10,-1250,0,-130,95,90);put(s.tank,1,0,10,1250,0,130,95,270);put(s.sam,1,1,6,2300,300,420,520,250);put(s.radar,1,2,4,2700,-500,300,420,150);put(s.truck,1,3,5,2000,-1100,70,60,60);put(s.store,1,4,5,2150,1300,60,55,20)
  if(all.length)camp(all,{odds:.09})
  memo.enemies=s.foes+land
 }
 // Fuel, wind and the tanker follow once the flight has begun.
 function follow(s,dt){
  if(!memo.set){memo.set=true;f.fuel=f.fuelMax*s.fuel/100;const v=s.wind/kts/.6,a=(f.heading+55)*Math.PI/180;f.windX=-Math.sin(a)*v;f.windZ=Math.cos(a)*v}
  if(s.tanker&&!memo.called&&(s.air===1?clock>1.2:!f.onGround&&f.agl>500)){memo.called=true;asena.escort(s.mates,3+s.mate);if(asena.state==='off')asena.call.onclick()}
  if(s.limit&&clock>s.limit*60)return end(!memo.enemies||!foes().length&&!foesUp().length,'Süre doldu')
  if(memo.enemies&&!memo.clear&&clock>2&&!foes().length&&!foesUp().length){memo.clear=true;notify('Düşman kalmadı · İstediğin kadar uçabilirsin')}
 }
 // From captain on nobody flies alone: a wingman who covers until told otherwise.
 function pair(){
  if(!task.n||task.rank<1||!w||task.kind==='eskort')return
  const h=Math.atan2(f.vel.x,-f.vel.z),x=f.pos.x+Math.cos(h)*110-Math.sin(h)*90,z=f.pos.z+Math.sin(h)*110+Math.cos(h)*90
  const b=pilot(60,'Kol 2',f.lightning?2:f.kind,task.rank+1,[x,z],[x+f.vel.x*99,z+f.vel.z*99],f.pos.y-f.surface(x,z),f.speed,true,0);b.lead=f;b.order='cover';b.slot=0
 }
 const home=()=>{if(was){setTime(...was);was=null}}
 function fell(id,by){
  const o=army.kill(id);if(closing||!task)return
  if(task.kind==='ozel')return
  if(o){if(o.friend&&!ours().length)end(false,'Bütün tanklarımız vuruldu')}
  else if(friend&&id===friend.id)end(false,'Kartal 2 düştü')
  else if(id<0&&by===multi.id)memo.kills=(memo.kills||0)+1
 }
 function end(won,why){
  if(won&&task.back&&!memo.back){memo.back=1;notify(why+' · Şimdi eve dön ve in');speak('Aferin. Şimdi eve dön ve in.');return}
  closing=5.5;verdict=(won?'Görev tamam':'Görev başarısız')+' · '+why
  if(won&&task.n===flown()+1){
   const up=rankAt(task.n)>rankAt(task.n-1);note({sefer:task.n});if(up){verdict='Terfi ettin! Yeni rütben: '+CAREER[rankAt(task.n)];speak('Tebrikler. Yeni rütben '+CAREER[rankAt(task.n)]+'.')}
  }else if(won&&task.step){const k='dizi'+task.plane;if((done()[k]|0)<task.step)note({[k]:task.step})}else if(won)note({[task.id]:1})
  memo.won=won;notify(verdict);hud.classList.add(won?'won':'lost')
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
  if(closing){closing-=dt;if(closing<=0){const v=verdict,go=task.kind&&memo.won;if(task.id==='egitim'){leave();return}finish(v);if(go)setTimeout(()=>{if(!dialog.open){draw();dialog.showModal()}},900)}if(w)crew.update(dt);return}
  if(clock-dt<=.8&&clock>.8&&task.kind)speak(task.text)
  if(task.kind==='ozel'){crew.update(dt);follow(task.plan,dt);reload(dt);return}
  if(memo.back){if(w)crew.update(dt);homeward();return}
  if(!w&&task.kind){solo(dt);return}
  if(!w){
   const s=LESSON[step];if(s.ok()){step++;memo.at=clock;LESSON[step]?.begin?.();if(step>=LESSON.length)end(true,'Haritadan meydan seç, inişi dene')}
   return
  }
  crew.update(dt)
  if(task.limit&&clock>task.limit)return end(false,'Süre doldu')
  if(clock<1.5)return
  if(DUTY.includes(task.kind)){duty();return}
  if(task.kind==='konvoy'){const l=foes().filter(o=>o.at===3);if(!l.length)end(true,'Tankerlerin hiçbiri cepheye varamadı');else if(l.some(o=>!o.reach))end(false,'Tankerler cepheye ulaştı')}
  else if(task.kind==='onleme'){
   const l=bombers.filter(b=>crew.crew.has(b.id));if(!l.length)end(true,'Şehre hiçbir uçak ulaşamadı');else if(l.some(b=>Math.hypot(b.pos.x-memo.goal[0],b.pos.z-memo.goal[1])<6000))end(false,'Uçak Ankara’ya ulaştı')
  }else if(task.kind==='eskort'){if(Math.hypot(friend.pos.x-memo.goal[0],friend.pos.z-memo.goal[1])<4000)end(true,'Kartal 2 Aksaray’a ulaştı');else if(!foesUp().length)end(true,'Saldırganların hepsi düştü')}
  else if(task.kind==='hava'){if(!foesUp().length)end(true,'Gökyüzü bizim')}
  else if(task.kind==='kac'){
   if(!foes().length)end(true,'Hava savunma kalmadı');else if(Math.hypot(f.pos.x-memo.goal[0],f.pos.z-memo.goal[1])<16000){memo.safe=(memo.safe||0)+dt;if(memo.safe>=120)end(true,'İki dakika boyunca vurulmadın')}
  }else if(task.kind==='foto'){
   const d=Math.hypot(f.pos.x-memo.goal[0],f.pos.z-memo.goal[1])
   if(!memo.shot){if(d<800&&f.agl<(task.ceiling||1200)){memo.shot=true;notify('Fotoğraf çekildi · Şimdi uzaklaş')}else if(d<800)high()}else if(d>7000)end(true,'Fotoğraflar elimizde')
  }else if(!foes().length&&!foesUp().length)end(true,'Bütün hedefler vuruldu')
  reload(dt)
 }
 // Empty racks and targets left: the armourers send a fresh load.
 function reload(dt){
  if((task.kit||task.kind==='ozel')&&!closing&&w){const has=l=>(l||[]).some(i=>['drop','glide','dart'].includes(items[i]?.type));if(has(f.load)||!has(f.plan))memo.empty=0;else if((memo.empty=(memo.empty||0)+dt)>18){memo.empty=0;refit();notify('Yeni yük takıldı')}}
 }
 const high=()=>{if(clock-(memo.high??-9)>7){memo.high=clock;notify('Çok yüksekten geçtin · Alçal ve tekrar geç')}}
 // After the work: any field will do, but the landing counts.
 function homeward(){const g=f.onGround&&f.speed<28&&landing(f);if(g){if(g.mark>=task.back)end(true,'Eve döndün, iniş notun '+g.mark);else end(false,'İniş notun '+g.mark+', en az '+task.back+' gerekiyordu')}}
 const nearest=()=>{let b=null,d=1e12;for(const r of routes){if(r.length<1700&&!(r.sea&&(f.phantom||f.lightning||f.hornet)))continue;const e=Math.hypot(r.x-f.pos.x,r.z-f.pos.z);if(e<d){d=e;b=r}}return b}
 // The work of the two big aircraft: giving fuel, watching the sky, staying alive.
 const DUTY=['ver','gozcu','koru']
 function duty(){
  const t=task
  if(t.kind==='ver'){
   if(!memo.called){memo.called=true;asena.serve(t.units)}
   if(asena.dry)return end(false,'Bir uçak yakıtsız kaldı');if(asena.filled>=t.units.length)end(true,t.units.length+' uçak yakıtını aldı')
  }else if(t.kind==='koru'){if(!foesUp().length)end(true,'Saldıranların hepsi düştü');else if(clock>240)end(true,'Dört dakika dayandın, saldıranlar çekildi')}
  else{
   if(!memo.called){memo.called=true;veri.begin(t.sky);for(let i=0;i<(t.lost||0);i++){const a=1.1+i*2.4;veri.lost('Kartal '+(7+i),f.pos.x+Math.sin(a)*(52000+9000*i),f.pos.z-Math.cos(a)*(52000+9000*i))}}
   const s=veri.stats;if(s.lost)return end(false,'Kayıp pilot eve dönemedi');if(s.civilHit>=1)return end(false,'Yolcu uçağına saldırıldı')
   if(t.leaks&&s.leaks>=t.leaks)return end(false,'Düşman uçakları hedefe ulaştı');if(Object.entries(t.goal).every(([k,n])=>s[k]>=n))end(true,'Gökyüzü kontrol altında')
  }
 }
 const dutyText=()=>{
  if(task.kind==='ver')return asena.filled+' / '+task.units.length+' uçak doldu'+(asena.open?'':' · Kolu indir'+(f.ias*kts>345?' (önce yavaşla)':''))
  if(task.kind==='koru')return foesUp().length+' düşman uçağı peşinde · Flare ve chaff at · Dayan '+Math.max(0,Math.ceil(240-clock))+' sn'
  const s=veri.stats,name={kills:'önleme',named:'kimlik',saved:'kurtarılan pilot'};return Object.entries(task.goal).map(([k,n])=>Math.min(n,s[k])+'/'+n+' '+name[k]).join(' · ')+(task.leaks?' · Kaçan '+s.leaks+'/'+task.leaks:'')+(veri.big?'':' · Radar konsolunu aç')
 }
 // Orders without an enemy.
 function solo(dt){
  const t=task
  if(show.on){const r=show.update(dt);if(r){if(r.score!==undefined&&r.score>(done().gosteri_puan||0))note({gosteri_puan:r.score});end(r.score===undefined||r.score>=(t.mark||0),r.why)}return}
  if(DUTY.includes(t.kind)){duty();return}
  if(t.limit&&clock>t.limit)return end(false,'Süre doldu')
  if(t.fuel&&f.fuel<=0&&!f.onGround)return end(false,'Yakıt bitti')
  // Comfort: steep banks, hard pulls and steep descents spill the tea.
  if(t.calm&&!f.onGround){const hard=Math.max(0,Math.abs(f.roll||0)-.52)*22+Math.max(0,Math.abs(f.nz-1)-.32)*26+Math.max(0,-f.vertical-17)*.5;memo.calm=Math.max(0,memo.calm-Math.min(14,hard)*dt);if(memo.calm<t.calm)return end(false,'Yolcular çok sarsıldı · Konfor %'+Math.floor(memo.calm))}
  if(t.kind==='sefer'){const g=f.hasFlown&&f.onGround&&f.speed<28&&landing(f);if(g){const there=Math.hypot(f.pos.x-memo.to.x,f.pos.z-memo.to.z)<4500;end(there&&g.mark>=t.mark,there?'İniş notun '+g.mark+' · Konfor %'+Math.round(memo.calm)+(g.mark<t.mark?' · En az '+t.mark+' gerekiyordu':''):'Başka bir meydana indin')}return}
  if(t.kind==='asili'){memo.still=!f.onGround&&f.speed<13&&f.agl>12?(memo.still||0)+dt:0;if(memo.still>=20)end(true,'Havada kıpırdamadan durdun');return}
  if(t.kind==='rota'){
   const p=memo.way[step],d=Math.hypot(p[0]-f.pos.x,p[1]-f.pos.z)
   if(d<(t.low?1000:1500)){if(t.low&&f.agl>t.low)high();else if(++step>=memo.way.length)end(true,'Bütün noktalar geçildi');else notify(step+'. nokta tamam')}
  }else if(t.kind==='hiz'){memo.fast=Math.max(0,(memo.fast||0)+(f.mach>1.2?dt:-dt));if(memo.fast>=20)end(true,'Ses duvarı aşıldı')}
  else if(t.kind==='inis'){const g=f.onGround&&f.speed<28&&landing(f);if(g)end(g.mark>=t.mark,'İniş notun '+g.mark+(g.mark>=t.mark?' · '+g.name:', en az '+t.mark+' gerekiyordu'))}
  else if(t.kind==='ikmal'){
   if(!memo.called){memo.called=true;f.fuel=f.fuelMax*(t.left||.3);asena.call.onclick()}
   else if(asena.state==='done')end(true,'Depolar dolu');else if(f.fuel<=0)end(false,'Yakıt bitti');else if(asena.state==='off'&&clock>12)memo.called=false
  }
 }
 // The line at the top of the screen: what to do, and which way.
 function tick(){
  if(drill){
   const l=foes();let o=null;for(const x of l)if(!o||x.range<o.range)o=x;set(line,'Eğitim sahası · '+l.length+' hedef · '+drill.hits+' isabet');mark.hidden=!o;if(o)point(o);return
  }
  if(!task){return}
  let text='',goal=null
  if(show?.on&&!closing){set(line,clock<7&&task.kind==='gosteri'&&task.n?task.text:show.text());goal=show.goal;mark.hidden=!goal;if(goal)point(goal);return}
  if(closing)text=verdict
  else if(memo.back){const r=nearest();text=f.onGround?'Yavaşla':'Eve dön ve in · '+(r?.name||'')+' · En az '+task.back+' puan';if(r&&!f.onGround)goal={pos:tilt.set(r.x,f.pos.y,r.z)}}
  else if(task.kind&&clock<9)text=task.text
  else if(DUTY.includes(task.kind)){text=dutyText();if(task.foes)for(const b of foesUp())if(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos))goal=b}
  else if(task.kind==='ozel'){
   const l=foes(),u=foesUp(),s=task.plan,t=[]
   if(l.length)t.push(l.length+' yer hedefi');if(u.length)t.push(u.length+' düşman uçağı');if(ours().length)t.push(ours().length+' Leopard');if(s.tanker&&asena.state!=='off')t.push(asena.mateText||'Tanker havada')
   for(const b of [...u,...l])if(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos))goal=b
   if(!goal&&s.tanker&&asena.state!=='off')goal={pos:asena.pos}
   if(s.limit){const k=Math.max(0,Math.ceil(s.limit*60-clock));t.push('Kalan '+Math.floor(k/60)+':'+String(k%60).padStart(2,'0'))}
   text=t.join(' · ')||'Serbest uçuş'
  }else if(!w&&task.kind){
   if(task.kind==='rota'){const p=memo.way[step];text=(step+1)+'/'+memo.way.length+'. nokta'+(task.low?' · '+task.low+' m altında geç · Şimdi '+Math.round(f.agl)+' m':'')+(task.calm?' · Konfor %'+Math.round(memo.calm):'');goal={pos:tilt.set(p[0],f.pos.y,p[1])}}
   else if(task.kind==='asili')text=(f.speed<13?'Asılı kal':'Dikey moda geç ve dur · '+Math.round(f.speed*kts)+' kt')+' · '+Math.floor(memo.still||0)+'/20 saniye'
   else if(task.kind==='hiz')text='Mach '+f.mach.toFixed(2).replace('.',',')+' · '+Math.floor(memo.fast||0)+'/20 saniye'
   else if(task.kind==='sefer'){text=f.onGround?(f.hasFlown?'Yavaşla':'Tam gaz, 150 knotta burnu kaldır'):memo.to.label+' · İniş en az '+task.mark+' puan · Konfor %'+Math.round(memo.calm);if(!f.onGround)goal={pos:tilt.set(memo.to.x,f.pos.y,memo.to.z)}}
   else if(task.kind==='inis')text=f.onGround?'Yavaşla':'Takım açık, yumuşak ve ortaya · En az '+task.mark+' puan'
   else{text='Asena 01’e yanaş ve yakıt al';if(asena.state!=='off')goal={pos:asena.pos}}
  }
  else if(!w)text=(step+1)+'/'+LESSON.length+'   '+LESSON[step].say()
  else if(task.kit){
   const l=foes(),how=touch&&!pad()?'Dokunup kilitle, ateşle':hint('lock','','○ / B')+' kilitle, '+hint('fire','','✕ / A')+' ateşle'
   if(task.kind==='konvoy'){const t=l.filter(o=>o.at===3);text=t.length+' tanker · Cepheye '+(Math.min(...t.map(o=>o.reach))/1000).toFixed(1).replace('.',',')+' km'}
   else text=(task.kind==='tank'?ours().length+' Leopard – '+l.length+' T-72':l.length+' hedef'+(foesUp().length?' ve '+foesUp().length+' uçak':''))+' · '+how
   if(!l.length)for(const b of foesUp())if(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos))goal=b
   for(const o of l)if(!goal||o.range<goal.range)goal=o
  }
  else{
   const near=l=>{for(const b of l)if(!goal||range(b.pos,f.pos)<range(goal.pos,f.pos))goal=b},left=o=>Math.round(Math.hypot(o.pos.x-memo.goal[0],o.pos.z-memo.goal[1])/1000)
   if(task.kind==='onleme'){const l=bombers.filter(b=>crew.crew.has(b.id));near(l);text=l.length?(l.length>1?l.length+' uçağı':'Kimliksiz uçağı')+' durdur · Ankara’ya '+Math.min(...l.map(left))+' km':''}
   else if(task.kind==='hava'){const l=foesUp();near(l);text=l.length+' düşman uçağı'}
   else if(task.kind==='kac'){const inside=Math.hypot(f.pos.x-memo.goal[0],f.pos.z-memo.goal[1])<16000;text=(inside?'Vurulma':'Hava savunmaya yaklaş')+' · '+Math.floor(memo.safe||0)+'/120 saniye';goal={pos:tilt.set(memo.goal[0],f.pos.y,memo.goal[1])}}
   else if(task.kind==='foto'){text=memo.shot?'Fotoğraf tamam · Uzaklaş':'Üstünden '+(task.ceiling||1200)+' m altında geç · Şimdi '+Math.round(f.agl)+' m';if(!memo.shot)goal={pos:tilt.set(memo.goal[0],f.pos.y,memo.goal[1])}}
   else{near(foesUp());text='Kartal 2’yi koru · Aksaray’a '+left(friend)+' km'}
  }
  if(task.limit&&!closing&&clock>=9){const s=Math.max(0,Math.ceil(task.limit-clock));text+=' · Kalan '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  set(line,text);mark.hidden=!goal;if(goal)point(goal)
 }
 function point(goal){
  const d=goal.pos.distanceTo(f.pos),turn=Math.atan2(goal.pos.x-f.pos.x,f.pos.z-goal.pos.z)*180/Math.PI-f.heading
  mark.firstElementChild.style.transform='rotate('+Math.round(turn)+'deg)';set(mark.lastElementChild,(d/1000).toFixed(d<10000?1:0).replace('.',',')+' km')
 }
 // --- the training range (saha.js): everything on it can be hit, nothing on it can hurt ----
 let drill=null,refit=()=>{}
 function openRange(){
  if(task)leave();clean();drill={hits:0,score:0,empty:0};const plane=f.lightning||f.heavy?-1:f.kind
  w={id:-1,side:0,alone:true,able:()=>true,bots:crew,get targets(){return army.alive},spare:plane<0?undefined:groundKit(plane),local:{fell:(id,by)=>{const o=army.kill(id);if(o&&by===multi.id&&o.foe){drill.hits++;notify(o.name+' vuruldu · '+drill.hits+'. isabet')}}},
   mock:from=>notify('Hava savunma seni vurdu · Eğitimde hasar yok, sıradakinde chaff at ve dön'),
   // As on a real range, every bomb gets its miss distance.
   blast(d,by){army.strike(d,by);const t=items[d[0]]?.type;if(by!==multi.id||!['drop','glide','dart'].includes(t))return
    let best=1e9;for(const [x,z] of [...CIRCLES,...army.units.filter(o=>o.foe).map(o=>[o.pos.x,o.pos.z])])best=Math.min(best,Math.hypot(x-d[1],z-d[3]));if(best<400&&!d[4])notify('Sapma '+Math.round(best)+' m'+(best<15?' · Tam isabet':best<45?' · İyi atış':''))}}
  multi.fight(w);camp(CAST,{drive:false,quick:true,odds:.1,again:40,see:15000,pause:38});hud.hidden=false;hud.classList.remove('won','lost');document.body.classList.add('gorev')
 }
 function endRange(taken){if(!drill)return;drill=null;army.clear();if(!taken)multi.fight(null),w=null;hud.hidden=true;document.body.classList.remove('gorev')}
 function begin(id,plan){
  // The tanker carries no weapons and takes no fuel: it keeps to routes and landings.
  const want=MISSIONS.find(m=>m.id===id)||ORDERS.find(m=>m.id===id)||DRILLS.find(m=>m.id===id)||seriesOf(id)
  if(f.heavy&&want?.plane!==f.kind&&(plan||!['rota','inis'].includes(want?.kind))){dialog.close();return notify('Bu görev savaş uçağı ister · Kendi uçağının görevleri listenin üstünde')}
  task=plan?{id:'ozel',kind:'ozel',title:'Kendi senaryon',text:'Senaryon hazır. İyi uçuşlar.',plan,hour:plan.hour}:MISSIONS.find(m=>m.id===id)||ORDERS.find(m=>m.id===id)||seriesOf(id)||drillOf(id,choice.hour,choice.level);drills=DRILLS.some(d=>d.id===id);mine=!!plan;dialog.close();hud.hidden=false;document.body.classList.add('gorev');launch()
  notify(task.title)
 }
 const axis_=V(0,0,-1)
 function leave(){show?.end();if(drill){endRange();return}if(!task)return;clean();if(w)multi.fight(null);task=w=friend=null;bombers=[];closing=0;home();hud.hidden=true;document.body.classList.remove('gorev')}
 function draw(){
  const list=el('gorevList'),n=flown(),rank=rankAt(n),card=(small,title,text,go,off)=>{
   const b=document.createElement('button'),h=document.createElement('b'),t=document.createElement('span'),s=document.createElement('small');b.type='button';b.disabled=!!off
   s.textContent=small;h.textContent=title;t.textContent=text;b.append(s,h,t);b.onclick=go;return b}
  const lesson=document.createElement('div');lesson.className='grid';lesson.append(...MISSIONS.map(m=>card(m.id==='saha'?'Serbest atış':m.id==='izle'?'Seyirci':m.id==='gosteri'?(done().gosteri_puan?'En iyi puanın '+done().gosteri_puan:'Jürili gösteri'):done().egitim?'✓ Tamamlandı':'Buradan başla',m.title,m.solo&&f.kind!==0?m.text+' (F-16 SOLOTÜRK ile.)':m.text,()=>{if(m.id==='saha'){dialog.close();train()}else begin(m.id)},m.solo&&f.kind!==0)))
  set(el('gorevRank'),CAREER[rank]);set(el('gorevCount'),n+' / '+ORDERS.length+(rank<UPTO.length?' · '+CAREER[rank+1]+' için '+(UPTO[rank]-n)+' görev':' · Bütün görevler tamam'));el('gorevBar').style.width=100*n/ORDERS.length+'%'
  // Training scenarios: one row of choices for all of them.
  const free=document.createElement('details'),head=document.createElement('summary'),picks=document.createElement('div'),cards=document.createElement('div')
  head.textContent='Eğitim senaryoları · '+DRILLS.length+' seçenek, hepsi açık';picks.className='picks';cards.className='grid';free.open=drills||!n&&!mine
  const row=(title,names,k)=>{const d=document.createElement('div'),s=document.createElement('span');s.textContent=title;d.append(s,...names.map((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(choice[k]===i));b.onclick=()=>{choice[k]=i;note({secim:choice});for(const o of d.querySelectorAll('button'))o.setAttribute('aria-pressed',String(o===b))};return b}));return d}
  picks.append(row('Saat',HOURS.map(h=>h[0]),'hour'),row('Zorluk',LEVELS,'level'))
  cards.append(...DRILLS.map(d=>{const bare=f.lightning&&d.kit;return card('Eğitim',d.title,bare?d.text+' (F-35B’de yer silahı yok, başka uçakla uç.)':d.text,()=>begin(d.id),bare)}));free.append(head,picks,cards)
  const self=document.createElement('details'),top=document.createElement('summary');top.textContent='Kendi senaryon · Her şeyi sen belirle';self.open=mine;self.append(top,builder(plan=>begin('ozel',plan)))
  // What only this aircraft does.
  const own_=SERIES[f.kind],k=done()['dizi'+f.kind]|0,mineOnly=document.createElement('details'),cap=document.createElement('summary'),deck=document.createElement('div');deck.className='grid';mineOnly.open=!drills&&!mine
  cap.textContent=own_.title+' · '+Math.min(k,own_.list.length)+' / '+own_.list.length;deck.append(...own_.list.map(o=>{const locked=o.step>k+1;return card(locked?o.step+' · Kilitli':o.step<=k?o.step+' · ✓ Tamamlandı':o.step+' · Sıradaki görev',o.title,locked?'Önce '+(o.step-1)+'. görevi bitir.':o.text,()=>begin(o.id),locked)}));mineOnly.append(cap,deck)
  list.replaceChildren(lesson,mineOnly,self,free,...UPTO.map((to,i)=>{
   const d=document.createElement('details'),h=document.createElement('summary'),g=document.createElement('div'),from=i?UPTO[i-1]:0;g.className='grid';d.open=!!n&&!drills&&!mine&&i===Math.min(rank,UPTO.length-1)
   h.textContent=CAREER[i]+' görevleri · '+Math.max(0,Math.min(n,to)-from)+' / '+(to-from)+(n<from?' · Kilitli':'')
   g.append(...ORDERS.slice(from,to).map(o=>{
    const locked=o.n>n+1,bare=f.lightning&&o.kit
    return card(locked?o.n+' · Kilitli':o.n<=n?o.n+' · ✓ Tamamlandı':o.n+' · Sıradaki görev',o.title,locked?'Önce '+(o.n-1)+'. görevi bitir.':bare?o.text+' (F-35B’de yer silahı yok, başka uçakla uç.)':o.text,()=>begin(o.id),locked||bare)}))
   d.append(h,g);return d}))
 }
 el('openGorev').onclick=()=>{draw();dialog.showModal()};el('gorevClose').onclick=()=>dialog.close()
 return {place,update,tick,leave,begin,range:openRange,endRange,arm(a,again,tanker,link,gala){show=gala;air=a;refit=again;asena=tanker;veri=link},get armed(){return !!w},get fuel(){return task?.kind==='ikmal'||task?.kind==='ozel'},get drill(){return !!drill},get active(){return !!task},get verdict(){return verdict},get title(){return task?.title},get step(){return step},get crew(){return crew},get army(){return army}}
}
