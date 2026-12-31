// Story Mode: build a scenario, gather friends, fight until one side is gone.
// The account, the group and the live positions are those of multiplayer.js;
// the pilots without an owner are flown by botlar.js.
import {access,reminder} from './giris.js'
import * as T from 'three'
import {V,clamp} from './geo.js'
import {items} from './stores.js'
import {radarGuided} from './tedbir.js'
import {routes,byKey} from './airports.js'
import {request} from './account.js'
import {RANKS,STEPS,PLANES,rankOf} from './ranks.js'
import {bots,spot} from './botlar.js'
import {sideOf} from './yerel.js'
import {deploy,NAMES} from './kara.js'
const FILES=['jet','phantom','f22','typhoon','f35b',,,'hornet','kaan'],FLAG='avgeek.savas',rad=Math.PI/180
const id=name=>items.findIndex(o=>o.name===name)
const SHORT=[['AIM-9X Sidewinder','AIM-9M Sidewinder','AIM-9L Sidewinder','BOZDOĞAN'],['AIM-9M Sidewinder','AIM-9L Sidewinder','AIM-4 Falcon'],['AIM-9X Sidewinder','AIM-9M Sidewinder'],['ASRAAM'],['AIM-9X Sidewinder'],[],[],['AIM-9X Sidewinder','AIM-9M Sidewinder'],['BOZDOĞAN','AIM-9X Sidewinder']].map(l=>l.map(id))
const LONG=[['AIM-120C AMRAAM','AIM-120B AMRAAM','AIM-7 Sparrow','GÖKDOĞAN'],['AIM-7 Sparrow'],['AIM-120C AMRAAM','AIM-120B AMRAAM'],['Meteor','AIM-120C AMRAAM'],['AIM-120C AMRAAM'],[],[],['AIM-120C AMRAAM','AIM-120B AMRAAM','AIM-7 Sparrow'],['GÖKDOĞAN','AIM-120C AMRAAM']].map(l=>l.map(id))
// What each of them drops on the ground; the F-35 of this game carries only its missiles.
const GROUND=[['AGM-65 Maverick','AGM-88 HARM','GBU-12 Paveway','GBU-38 JDAM','GBU-39 SDB','SOM-J','TEBER','CBU-105'],['AGM-65D Maverick','AGM-78 Standard','GBU-12 Paveway','Mk-82'],['GBU-39 SDB','GBU-32 JDAM'],['Brimstone','Storm Shadow','Paveway IV'],[],[],[],['AGM-65 Maverick','AGM-88 HARM','AGM-154 JSOW','AGM-84 SLAM-ER','GBU-12 Paveway','GBU-31 JDAM','Mk-83'],['SOM-J','HGK','TEBER','KGK','LGK']].map(l=>l.map(id))
// [heat seeker, how many, radar missile, how many, ground weapon, how many]
const kit=(plane,land=false)=>land&&plane===8?[SHORT[8][0],2,LONG[8][0],2,GROUND[8][0],2]:land&&plane===7?[SHORT[7][0],2,LONG[7][0],1,GROUND[7][0],3]:land&&GROUND[plane].length?[SHORT[plane][0],1,LONG[plane][0],1,GROUND[plane][0],4]:[SHORT[plane][0],2,LONG[plane][0],4,-1,0]
const seat=(who,plane,rank=0,load=kit(plane))=>({who,plane,rank,load:load.slice()})
// The ready-made scenarios. Every one can be changed; the change is kept on this device.
const PRESETS=[
 {title:'Bire bir',text:'F-16 ile bir üsteğmenin F-4’üne karşı',make:()=>({air:0,home:'LTAG',away:'LTDB',us:[seat('me',0)],them:[seat('bot',1,0)]})},
 {title:'Kol uçuşu',text:'İkiye iki · Bir binbaşı ve bir yüzbaşı',make:()=>({air:0,home:'LTAC',away:'LTAE',us:[seat('me',0),seat('bot',0,2)],them:[seat('bot',0,2),seat('bot',1,1)]})},
 {title:'Raptor baskını',text:'İki F-22, bir albay ve iki üsteğmene karşı',make:()=>({air:1,home:'LTBF',away:'LTBG',us:[seat('me',2),seat('bot',2,3)],them:[seat('bot',0,4),seat('bot',1,0),seat('bot',1,0)]})},
 {title:'Arkadaşına karşı',text:'Bire bir · Aşağıya nickini yaz, kendi uçağıyla gelsin',make:()=>({air:1,home:'LTAG',away:'LTDB',us:[seat('me',MINE)],them:[seat('bot',0,2)]})},
 {title:'Kara savaşı',text:'Dörde dört tank, birer hava savunma ve bir düşman uçağı',make:()=>({air:1,home:'LTAV',away:'LTBI',land:[{tank:4,sam:1},{tank:4,sam:1}],us:[seat('me',0,0,kit(0,true))],them:[seat('bot',1,1)]})},
 {title:'Hava savunmayı sustur',text:'İki rampa, radar ve iki tank · Uçakları yok',make:()=>({air:1,home:'LTAY',away:'LTBO',land:[{tank:0,sam:0},{tank:2,sam:2}],us:[seat('me',0,0,[SHORT[0][0],1,LONG[0][0],1,id('AGM-88 HARM'),4]),seat('bot',0,2)],them:[]})},
 {title:'Hattı koru',text:'Üç tankımız altı tanka karşı tutunuyor',make:()=>({air:1,home:'LTBJ',away:'LTBT',land:[{tank:3,sam:1},{tank:6,sam:0}],us:[seat('me',3,0,kit(3,true)),seat('bot',0,2)],them:[seat('bot',1,1),seat('bot',1,1)]})},
 {title:'Büyük cephe',text:'Dörde dört uçak, beşer tank, birer hava savunma',make:()=>({air:1,home:'LTBG',away:'LTBF',land:[{tank:5,sam:1},{tank:5,sam:1}],us:[seat('me',2,0,kit(2,true)),seat('bot',0,2),seat('bot',3,2),seat('bot',4,2)],them:[seat('bot',0,2),seat('bot',2,1),seat('bot',1,2),seat('bot',3,1)]})},
 {title:'Phantom gecesi',text:'İki F-4 ile üç üsteğmene karşı',make:()=>({air:0,home:'LTBI',away:'LTBJ',us:[seat('me',1),seat('bot',1,2)],them:[seat('bot',0,0),seat('bot',1,0),seat('bot',1,1)]})},
 {title:'Tayfun nöbeti',text:'Havada başla · Üç Typhoon, dört saldırgan',make:()=>({air:1,home:'LTBG',away:'LTBT',us:[seat('me',3),seat('bot',3,2),seat('bot',3,1)],them:[seat('bot',0,2),seat('bot',0,1),seat('bot',1,1),seat('bot',1,0)]})},
 {title:'Şimşek ve Raptor',text:'F-35B ile F-22 omuz omuza, üç usta pilota karşı',make:()=>({air:1,home:'LTBJ',away:'LTBF',us:[seat('me',4),seat('bot',2,3)],them:[seat('bot',0,4),seat('bot',3,4),seat('bot',1,3)]})},
 {title:'Zırh avı',text:'Maverick yüklü F-4 · Altı tank, bir hava savunma',make:()=>({air:1,home:'LTAY',away:'LTBO',land:[{tank:3,sam:0},{tank:6,sam:1}],us:[seat('me',1,0,kit(1,true)),seat('bot',0,2)],them:[seat('bot',1,1)]})},
 {title:'Demir halka',text:'Üç rampa iki uçakla korunuyor · HARM yüklü F-16',make:()=>({air:1,home:'LTAV',away:'LTAC',land:[{tank:2,sam:0},{tank:2,sam:3}],us:[seat('me',0,0,[SHORT[0][0],1,LONG[0][0],1,id('AGM-88 HARM'),4]),seat('bot',0,3),seat('bot',2,3)],them:[seat('bot',1,2),seat('bot',0,2)]})},
 {title:'Tek başına',text:'F-22 ile dört uçağa karşı, yardım yok',make:()=>({air:1,home:'LTDB',away:'LTAG',us:[seat('me',2)],them:[seat('bot',0,2),seat('bot',0,2),seat('bot',1,1),seat('bot',1,1)]})},
]
let MINE=0 // the aircraft for a match; a tanker pilot takes the F-16
const NOLAND=()=>[{tank:0,sam:0},{tank:0,sam:0}],troops=n=>n.tank+n.sam+(n.sam?1:0)
// Airfields long enough for every aircraft.
const fields=[...new Map(routes.filter(r=>r.length>=1700).map(r=>[r.name,r]).reverse()).values()].map(r=>({code:r.code,name:r.name,x:r.arp.x,z:r.arp.z,h:r.h})).sort((a,b)=>a.name.localeCompare(b.name,'tr'))
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// The runway end that points most nearly at the other field.
function runway(code,other){
 const to=fields.find(a=>a.code===other)
 return routes.filter(r=>r.code===code&&r.length>=1700).map(r=>({r,s:((to.x-r.x)*r.dx+(to.z-r.z)*r.dz)/(far(to,r)||1)+r.length/9000})).sort((a,b)=>b.s-a.s)[0].r.key
}
// Seven stations: heat seekers outside, bombs and radar missiles inside.
export function rack(plane,[a,n,b,k,g=-1,m=0]){
 const plan=Array(7).fill(-1);if(plane===0||plane===7)plan[3]=1
 for(const i of [0,6,1,5,2,4])if(n>0&&a>=0&&plan[i]<0){plan[i]=a;n--}
 for(const i of [2,4,1,5,3,0,6])if(m>0&&g>=0&&plan[i]<0){plan[i]=g;m--}
 for(const i of [2,4,1,5,0,6])if(k>0&&b>=0&&plan[i]<0){plan[i]=b;k--}
 return plan
}
export function savas({cam,f,el,multi,army,ground,notify,clear,launch,leave,flying,paused}){
 MINE=FILES[f.kind]?f.kind:0;const mine=f.kind,dialog=el('savas'),set=(e,t)=>{e=typeof e==='string'?el(e):e;if(e.textContent!==t)e.textContent=t}
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 let air=null,match=null,w=null,view='build',pick=0,drafts=[],flag=0,busy=false,ended=0,before=0,quitting=0,joined=0
 const gone=new Map()
 const crew=bots({surface:(x,z)=>f.surface(x,z),emit:(b,kind,data)=>multi.speak(b,kind,data),now:()=>performance.now(),
  threats:id=>air.to(id),flying:(target,side)=>air.to(target).filter(m=>{const s=m.bot&&seatOf(m.from);return s&&s.seat<8&&sideOf(s.seat)===side}).length,
  foes:side=>{
   const list=multi.pilots.filter(o=>o.side!==side&&!o.site)
   if(w&&w.side!==side&&!f.crash)list.push(...multi.contacts({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround,stopped:false}))
   return list
  }})
 const seatOf=id=>match?.seats.find(s=>s.id===id),mySeat=()=>match?.seats.find(s=>s.uid===multi.id)
 // --- the scenario on the table -------------------------------------------------
 try{const s=JSON.parse(localStorage.getItem('avgeek.senaryo'));if(s){pick=s.pick|0;drafts=s.list}}catch{}
 const sound=d=>d&&[d.us,d.them].every((l,i)=>Array.isArray(l)&&l.length>=(i&&d.land?.[1]&&troops(d.land[1])?0:1)&&l.length<5&&l.every(s=>s&&FILES[s.plane]&&RANKS[s.rank]&&Array.isArray(s.load)))&&[d.home,d.away].every(c=>fields.some(a=>a.code===c))
drafts=PRESETS.map((p,i)=>sound(drafts?.[i])?drafts[i]:p.make());if(!PRESETS[pick])pick=0
 for(const d of drafts){d.land??=NOLAND();for(const s of [...d.us,...d.them])if(s.load.length<6)s.load=[...s.load.slice(0,4),-1,0]}
 // Friends met before stay in the list, whether or not they are in the group.
 let known=[];try{known=JSON.parse(localStorage.getItem('avgeek.arkadas'))||[]}catch{}
 const met=p=>{known=[{id:p.id,name:p.name,on:p.on},...known.filter(q=>q.id!==p.id)].slice(0,8);try{localStorage.setItem('avgeek.arkadas',JSON.stringify(known.map(({id,name})=>({id,name}))))}catch{}}
 async function look(){for(const p of known.slice(0,5))try{p.on=(await request('find',{name:p.name})).on}catch{p.on=false}if(dialog.open&&view==='build'&&!dialog.querySelector('select:focus'))draw()}
 const keep=()=>{try{localStorage.setItem('avgeek.senaryo',JSON.stringify({pick,list:drafts}))}catch{}}
 const draft=()=>drafts[pick]
 const error=t=>set('savasError',t||'')
 function select(options,value,change,label){
  const s=make('select');s.setAttribute('aria-label',label)
  for(const [v,t] of options)s.add(new Option(t,v,false,String(v)===String(value)))
  s.onchange=()=>{change(s.value);keep();draw()};return s
 }
 const friends=()=>[...multi.group.filter(p=>p.id!==multi.id),...known.filter(p=>p.id!==multi.id&&!multi.group.some(q=>q.id===p.id))]
 const hasLand=(d=draft())=>d.land.some(n=>troops(n)>0)
 function card(s,side,i){
  const box=make('li','seat'),top=make('div','seatTop'),guns=make('div','seatGuns')
  const mates=friends().filter(p=>p.id===s.who||![...draft().us,...draft().them].some(o=>o.who===p.id))
  if(side==='us'&&i===0)top.append(make('b','',multi.me.name+' (sen)'))
  else{
   if(typeof s.who==='number'&&!mates.some(p=>p.id===s.who))s.who='bot'
   top.append(select([['bot','Bot'],...mates.map(p=>[p.id,p.name+(p.on?'':' (çevrimdışı)')])],s.who,v=>{s.who=v==='bot'?v:Number(v);s.own=v!=='bot'},'Pilot'))
  }
  if(s.who==='bot')top.append(select(RANKS.map((r,n)=>[n,r]),s.rank,v=>{s.rank=Number(v)},'Rütbe, yani zorluk'))
  const pal=typeof s.who==='number'
  top.append(select([...(pal?[[-1,'Kendi uçağı']]:[]),...Object.keys(FILES).map(n=>[+n,PLANES[n]])],pal&&s.own?-1:s.plane,v=>{s.own=v==='-1';if(!s.own){s.plane=Number(v);s.load=kit(s.plane,hasLand())}},'Uçak'))
  if(i>0||side==='them'&&troops(draft().land[1])){const x=make('button','drop','✕');x.type='button';x.setAttribute('aria-label','Pilotu çıkar');x.onclick=()=>{draft()[side].splice(i,1);keep();draw()};top.append(x)}
  // Friends with their own aircraft choose its load themselves; bots leave the ground to the pilots.
  if(pal&&s.own){box.append(top);return box}
  const land=GROUND[s.plane].length&&s.who!=='bot'
  if(!land){s.load[4]=-1;s.load[5]=0}
  for(const [at,list,word] of [[0,SHORT[s.plane],'Isı güdümlü füze'],[2,LONG[s.plane],'Radar güdümlü füze'],...(land?[[4,GROUND[s.plane],'Yer hedefi silahı']]:[])]){
   if(!list.includes(s.load[at]))s.load[at]=list[0]
   const other=s.load[1]+s.load[3]+s.load[5]-s.load[at+1]
   guns.append(select(list.map(n=>[n,items[n].name.replace(/ (Sidewinder|AMRAAM|Sparrow|Falcon|Maverick|Paveway$|JDAM|Standard)/,'')]),s.load[at],v=>{s.load[at]=Number(v)},word),
    select([0,1,2,3,4,5,6].filter(n=>n+other<7||n===s.load[at+1]).map(n=>[n,'× '+n]),s.load[at+1],v=>{s.load[at+1]=Number(v)},word+' sayısı'))
  }
  box.append(top,guns);return box
 }
 function build(){
  const d=draft(),list=el('presets');list.replaceChildren()
  for(const [i,p] of PRESETS.entries()){
   const b=make('button');b.type='button';b.setAttribute('aria-pressed',String(i===pick));b.append(make('small','','Hazır '+(i+1)),make('b','',p.title),make('span','',p.text));b.onclick=()=>{pick=i;keep();draw()};list.append(b)
  }
  for(const [side,ul,port,key,add] of [['us','usList','usPort','home','usAdd'],['them','themList','themPort','away','themAdd']]){
   const box=el(ul),scroll=box.scrollTop;box.replaceChildren(...d[side].map((s,i)=>card(s,side,i)));box.scrollTop=scroll
   el(port).replaceChildren(select(fields.map(a=>[a.code,a.name]),d[key],v=>{d[key]=v},'Havalimanı'))
   el(add).disabled=d[side].length>3
   const force=d.land[side==='us'?0:1],box2=el(side+'Land'),num=(key,most,word)=>select(Array.from({length:most+1},(_,n)=>[n,n]),force[key],v=>{force[key]=Number(v)},word)
   const room=8-force.sam-(force.sam?1:0),tank=make('label','','Tank'),sam=make('label','','Hava savunma');force.tank=Math.min(force.tank,room,6);tank.append(num('tank',Math.min(6,room),'Tank sayısı'));sam.append(num('sam',2,'Hava savunma sayısı'));box2.replaceChildren(tank,sam)
   if(side==='them'&&!d.them.length&&!troops(force)){d.them.push(seat('bot',0,0));el(ul).replaceChildren(card(d.them[0],side,0))}
   el(add).onclick=()=>{
    const last=d[side].at(-1)||seat('bot',0,1);d[side].push(seat('bot',last.plane,last.who==='bot'?last.rank:1,kit(last.plane)));keep();draw()
   }
  }
  set('usCount',d.us.length+' pilot');set('themCount',d.them.length+' pilot')
  for(const [n,on] of [['fromRunway',!d.air],['fromAir',!!d.air]])el(n).setAttribute('aria-pressed',String(on))
  const km=far(fields.find(a=>a.code===d.home),fields.find(a=>a.code===d.away))/1000
  set('apart',d.home===d.away?'İki takım farklı havalimanı seçmeli.':'Havalimanları arası '+Math.round(km)+' km'+(km>150?' · Karşılaşma yaklaşık '+Math.round(km/30)+' dakika sürer':'')+(hasLand(d)?' · Bir takımın bütün uçakları ya da bütün kara birliği bitince savaş biter.':''))
  el('savasStart').disabled=busy||d.home===d.away
  const names=friends();set('mates',names.length?'Arkadaşların: '+names.map(p=>p.name+(p.on?' (oyunda)':' (çevrimdışı)')).join(', '):'Nickini yaz: aynı takımda ya da sana karşı, kendi uçağıyla katılır. Oyunu açık ve girişi yapılmış olsun.')
 }
 function lobby(){
  const list=el('lobbyList');list.replaceChildren()
  if(!match)return
  for(const s of match.seats){
   if(s.seat>7)continue
   const li=make('li'),state=!s.uid?RANKS[s.r]:s.ready?'hazır':s.uid===multi.id?'uçağın hazırlanıyor':'bekleniyor'
   li.append(make('b','',s.name),make('span','',(s.uid&&s.d[1]===1&&!s.ready?'Kendi uçağı':PLANES[s.d[0]])+' · '+(sideOf(s.seat)===sideOf(mySeat()?.seat??0)?'Bizim takım':'Rakip')),make('em','',state));list.append(li)
  }
  for(const side of [0,1]){const l=match.seats.filter(s=>s.seat>7&&sideOf(s.seat)===side),n=k=>l.filter(s=>s.d[0]===k).length;if(l.length){const li=make('li');li.append(make('b','','Kara birliği'),make('span','',[n(0)&&n(0)+' tank',n(1)&&n(1)+' hava savunma',n(2)&&'radar'].filter(Boolean).join(', ')),make('em','',side===sideOf(mySeat()?.seat??0)?'Bizim':'Rakip'));list.append(li)}}
  const waiting=match.seats.some(s=>s.uid&&s.uid!==multi.id&&!s.ready)
  set('lobbyText',waiting?'Arkadaşlarının ekranına çağrı gitti. Herkes katılınca savaş başlar.':'Savaş başlıyor…')
  el('lobbyGo').hidden=!waiting||match.owner!==multi.id
 }
 const label=()=>set('openCareer','Story Mode')
 function draw(){
  label();if(!dialog.open)return
  const me=multi.me;el('guestStory').hidden=!!me||multi.asking;el('savasAccess').hidden=!!me;el('savasAccess').classList.toggle('wait',!!multi.asking);el('savasDesk').hidden=!me||view!=='build';el('lobby').hidden=!me||view!=='lobby';el('result').hidden=!me||view!=='result'
  dialog.classList.toggle('slim',!me||view!=='build')
  if(!me)return
  nudge()
  const c=me.career||{points:0,wins:0,losses:0,kills:0,downs:0},r=rankOf(c.points),next=STEPS[r+1]
  set('pilotRank',RANKS[r]);set('pilotNick',me.name);set('pilotPoints',c.points+' puan'+(next?' · '+RANKS[r+1]+' için '+(next-c.points):''))
  set('pilotRecord',c.wins+' galibiyet · '+c.losses+' yenilgi · '+c.kills+' düşürülen uçak')
  el('pilotBar').style.width=(next?(c.points-STEPS[r])/(next-STEPS[r])*100:100)+'%'
  if(view==='build')build();if(view==='lobby')lobby()
 }
 async function ask(op,data={}){
  if(busy)return false
  busy=true;error('');draw()
  try{const r=await request(op,data);busy=false;return r||{}}catch(e){busy=false;error(e.message);if(!dialog.open)notify(e.message);draw();return false}
 }
 async function start(){
  if(!multi.me)return
  if(!multi.me.career){error('Sunucudaki api klasörü eski. api klasörünü yeniden yükle.');return}
  const d=draft(),pal=s=>typeof s.who==='number',row=s=>[s.who==='me'?multi.id:s.who==='bot'?0:s.who,s.plane,pal(s)?(s.own?1:0):s.rank,...s.load],field=code=>fields.find(a=>a.code===code)
  for(const s of [...d.us,...d.them])if(pal(s)){const p=friends().find(p=>p.id===s.who);if(p)met(p)}
  const r=await ask('match',{home:runway(d.home,d.away),away:runway(d.away,d.home),air:d.air,us:d.us.map(row),them:d.them.map(row),...(hasLand(d)&&{yer:deploy(field(d.home),field(d.away),d.land,ground)})});if(!r)return
  view='lobby';enter(r.id,d.us[0].plane)
 }
 // The chosen aircraft has to be the one on screen; otherwise the game opens again with it.
 async function enter(id,plane,own){
  // Called with "your own aircraft": the one on screen, no need to open the game again.
  const d=own?[MINE,1,...kit(MINE,!!match?.seats.some(s=>s.seat>7))]:undefined;if(own)plane=MINE
  if(plane!==mine){
   try{localStorage.setItem('avgeek.aircraft',FILES[plane]);sessionStorage.setItem(FLAG,String(id))}catch{}
   notify('Uçağın değişiyor: '+PLANES[plane]);location.reload();return
  }
  missingSince=0;joined=id;view='lobby';show();if(await ask('ready',{id,...(d&&{d})}))multi.sync();else{view='build';draw()}
 }
 function show(){if(!dialog.open){clear();dialog.showModal()}draw()}
 // --- what the server says ------------------------------------------------------
 let missingSince=0
 function got(m){
  if(m&&m.id===quitting)m=null
  if(w&&(!m||m.id!==w.id||!m.seats?.some(s=>s.uid===multi.id)))return
  if(flag&&!m&&performance.now()<resumeUntil)return
  if(!w&&joined&&view==='lobby'&&(!m||m.id!==joined||!m.seats?.some(s=>s.uid===multi.id))){
   missingSince||=performance.now()
   if(performance.now()-missingSince<45000){
    set('lobbyText','Maç bilgisi bekleniyor…')
    return
   }
   joined=0;match=null;view='build';draw();error('Maç bilgisi alınamadı. Yeniden katılabilirsin.')
   return
  }
  missingSince=0
  const old=match;match=m
  if(!m){
   if(view==='lobby'&&old&&!w){view='build';notify('Savaş iptal edildi');draw()}
   if(flag){flag=0;if(dialog.open){view='build';draw()}error('Savaş bu sırada iptal edilmiş.')}
   return
  }
  // Ground units are counted by kind: Tank 1, Tank 2, Radar.
  for(const x of m.seats)if(x.seat>7){const like=m.seats.filter(y=>y.seat>7&&sideOf(y.seat)===sideOf(x.seat)&&y.d[0]===x.d[0]);x.name=NAMES[x.d[0]]+(like.length>1?' '+(like.indexOf(x)+1):'')}
  const s=mySeat();if(!s)return
  if(flag===m.id&&m.status<2){flag=0;enter(m.id,s.d[0]);return}
  if(m.status===1&&s.ready===1&&!s.gone&&!w&&joined===m.id){if(s.d[0]!==mine)enter(m.id,s.d[0]);else begin();return}
  if(w&&w.id===m.id){
   for(const x of m.seats)if(x.gone&&!gone.has(x.id)){gone.set(x.id,x.killer);if(x.id<0){crew.remove(x.id);army.kill(x.id)}}
   if(m.host!==w.host)hosting(m.host)
   if(s.gone&&!f.crash&&m.status===1){f.crash='Bağlantı koptu';fell(multi.id,0)}
   if(m.status===2&&!ended)ended=performance.now()+(gone.size?2600:300)
   score()
  }else if(m.status===2&&s.ready===1&&!w){quit(m.id)}
  if(dialog.open&&view==='lobby')draw()
 }
 // The invitation a friend sees, in the same corner as a group request.
 function call(m){
  const s=mySeat();if(!m||flag)return null
  // The page was closed in the middle of a fight that is still on.
  if(m.status===1&&s?.ready===1&&!s.gone&&!w&&joined!==m.id)return {id:'d'+m.id,text:'Savaşın sürüyor · '+PLANES[s.d[0]],reply:yes=>{if(yes)enter(m.id,s.d[0]);else quit(m.id)}}
  if(m.status!==0||!s||s.ready||m.owner===multi.id||joined===m.id)return null
  const boss=m.seats.find(x=>x.uid===m.owner),host=boss?.name||'',own=s.d[1]===1,rival=boss&&sideOf(boss.seat)!==sideOf(s.seat);if(boss)met({id:boss.uid,name:boss.name,on:true})
  return {id:'s'+m.id,name:host,text:host+(rival?' sana meydan okuyor · ':' seni takımına çağırıyor · ')+(own?'Kendi uçağınla ('+PLANES[MINE]+')':PLANES[s.d[0]]),reply:yes=>{if(yes)enter(m.id,s.d[0],own);else quit(m.id)}}
 }
 async function quit(id){quitting=id;if(joined===id)joined=0;try{await request('quit',{id})}catch{}}
 function hosting(on){
  w.host=on
  if(!on){crew.clear();return}
  for(const s of match.seats)if(s.seat<8&&!s.uid&&!s.gone&&!gone.has(s.id)){
   const o=multi.fleet.pilots.get(s.id),start={key:s.seat<4?match.home:match.away,air:match.air}
   if(o?.last){start.state=o.last.slice();[o.pos.x,o.pos.y,o.pos.z].forEach((v,i)=>start.state[i+1]=v);start.left=o.left}
   crew.add(s.seat,s,start)
  }
 }
 // --- the fight -----------------------------------------------------------------
 function begin(){
  const s=mySeat();ended=0;before=multi.me.career?.points||0;gone.clear();watch=null;crew.clear()
  w={id:match.id,seat:s.seat,side:s.seat<4?0:1,host:false,bots:crew,get targets(){return army.alive},blast:army.strike,plan:rack(s.d[0],s.d.slice(2)),able:()=>flying(),alone:match.seats.filter(x=>x.uid).length===1}
  view='build';for(const d of document.querySelectorAll('dialog[open]'))d.close('launch')
  document.body.classList.add('savas');el('savasHud').hidden=false;multi.fight(w);launch();hosting(match.host)
  army.set(match.seats.filter(x=>x.seat>7).map(x=>({id:x.id,side:sideOf(x.seat),kind:x.d[0],x:x.d[1],z:x.d[2],to:x.d[3],name:x.name})),{ours:w.side,host:()=>!!w?.host,air:hostile,busy:id=>air.to(id).filter(m=>m.from<-8).length,sideOf:id=>{const x=seatOf(id);return x?sideOf(x.seat):-1}})
  for(const x of match.seats)if(x.gone){gone.set(x.id,x.killer);army.kill(x.id)}
  score()
  notify(match.air?'Savaş başladı · '+match.seats.filter(x=>x.seat<8&&sideOf(x.seat)!==w.side).length+' rakip uçak':'Kalk ve rakibi bul · Shift veya gaz kolu ile tam gaz')
 }
 // The aircraft air defence of one side may fire at.
 const hostile=side=>{const l=multi.pilots.filter(o=>!o.site&&o.side!==side);if(w&&w.side!==side&&!f.crash&&!out)l.push(...multi.contacts({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround}));return l}
 // The aircraft at its place on the runway, or already flying.
 function place(){
  const at=spot(w.side?match.away:match.home,w.seat%4);f.reset('runway',at.r.key);f.pos.set(at.x,f.surface(at.x,at.z),at.z)
  if(match.air){
   f.pos.y+=2600;f.vel.set(at.r.dx*230,0,at.r.dz*230);f.onGround=false;f.hasFlown=true;f.gear=0;f.gearDown=false;f.power=f.spool=.8;f.speed=230;f.ias=195;f.aoa=.03;f.agl=2600;f.orient()
  }
 }
 function fell(id,by){
  gone.set(id,by);army.kill(id);score()
  if(id!==multi.id||!w)return
  // Flying a damaged aircraft into the ground still counts for whoever hit it.
  const crash=!by&&f.crash,b=crash&&multi.blame;if(crash)multi.report('down',[b?b.from:0,b?b.id:8,f.pos.x,f.pos.y,f.pos.z]);if(b){gone.set(id,b.from);score()}
  dying=true;air.reset();clear();multi.sync()
 }
 // The wreck has been seen on its way down: from now on this pilot watches the others.
 function bail(){
  if(!w||out)return
  dying=false;out=true;f.vel.set(0,0,0);f.nz=1;f.burner=0;f.smoke=f.deployed=false
  document.body.classList.add('izle');el('izle').hidden=false;set('izleText',f.crash||'Vuruldun')
 }
 function score(){
  if(!match||!w)return
  for(const [id,first] of [['hudUs',w.side?4:0],['hudThem',w.side?0:4]]){
   const list=match.seats.filter(s=>s.seat>>2===first>>2),key=list.map(s=>gone.has(s.id)?'x':'o').join('');const e=el(id)
   if(e.dataset.key===key)continue
   e.dataset.key=key;e.replaceChildren(...list.map(s=>make('i',gone.has(s.id)?'x':'')))
  }
  const left=first=>match.seats.filter(s=>s.seat>>2===first&&!gone.has(s.id)).length;set('hudCount',left(w.side)+' – '+left(1-w.side))
  const land=side=>match.seats.filter(s=>s.seat>7&&sideOf(s.seat)===side&&!gone.has(s.id)).length,any=match.seats.some(s=>s.seat>7);el('hudLand').hidden=!any;if(any)set('hudLand','kara '+land(w.side)+' – '+land(1-w.side))
 }
 function over(){
  const m=match,won=m&&m.won===(w.side?0:1)&&m.status===2,c=m?.career
  document.body.classList.remove('savas','izle');el('savasHud').hidden=el('izle').hidden=true;out=dying=false;watch=null
  const id=w.id;crew.clear();multi.fight(null);army.clear();w=null;ended=0;leave()
  if(m?.status===2){
   if(c)multi.me.career=c
   const s=m.seats.find(x=>x.uid===multi.id),now=c?c.points:before,r=rankOf(now),up=r>rankOf(before)
   set('resultTitle',won?'Kazandınız':'Kaybettiniz');set('resultGain','+'+(s?.score||0)+' puan')
   set('resultRank',up?'Terfi ettin! Yeni rütben: '+RANKS[r]:RANKS[r]+(STEPS[r+1]?' · '+RANKS[r+1]+' için '+(STEPS[r+1]-now)+' puan':''));el('resultRank').classList.toggle('up',up)
   const force=side=>{const l=m.seats.filter(x=>x.seat>7&&sideOf(x.seat)===side);if(!l.length)return [];const li=make('li',side===sideOf(s?.seat??0)?'':'foe');li.append(make('b','','Kara birliği'),make('span','',l.length+' birlik'),make('em','',l.filter(x=>!x.gone).length+' kaldı'));return [li]}
   el('resultList').replaceChildren(...m.seats.filter(x=>x.seat<8).map(x=>{
    const li=make('li',sideOf(x.seat)===sideOf(s?.seat??0)?'':'foe');li.append(make('b','',x.name),make('span','',PLANES[x.d[0]]+' · '+RANKS[x.r]),make('em','',(x.kills?x.kills+' vurdu · ':'')+(x.gone?'düştü':'hayatta')));return li}),...force(0),...force(1))
   view='result';show()
  }
  quit(id)
 }
 // --- after being shot down: watch the others -------------------------------------
 let out=false,dying=false,watch=null,az=0,tilt=.24,zoom=1
 const eye=V(),aim=V(),ahead=V(),level=new T.Matrix4(),up=V(0,1,0),smooth=V()
 // Through everybody, or only through one side: true for our own, false for the opponents.
 function next(ours){
  const all=multi.pilots.slice().sort((a,b)=>(a.site?1:0)-(b.site?1:0)||(b.friend?1:0)-(a.friend?1:0)||a.id-b.id),list=typeof ours==='boolean'?all.filter(o=>!!o.friend===ours):all
  if(!list.length){if(!all.length)watch=null;return}
  watch={id:list[(list.findIndex(o=>o.id===watch?.id)+1)%list.length].id};az=0;tilt=.24
 }
 function camera(dt){
  if(!w||!out)return false
  let o=multi.pilots.find(p=>p.id===watch?.id);if(!o){next();o=multi.pilots.find(p=>p.id===watch?.id)}
  if(o){
   set('izleName',(o.friend?'Takımından ':'Rakip ')+o.name+' · '+(o.site?o.type:PLANES[o.kind]+(RANKS[o.rank]?' · '+RANKS[o.rank]:'')));el('izleUs').setAttribute('aria-pressed',String(!!o.friend));el('izleThem').setAttribute('aria-pressed',String(!o.friend))
   el('izleUs').disabled=!multi.pilots.some(p=>p.friend);el('izleThem').disabled=!multi.pilots.some(p=>p.foe)
   ahead.copy(o.vel);if(ahead.lengthSq()<9)ahead.set(0,0,-1).applyQuaternion(o.att)
   smooth.lerp(ahead.normalize(),1-Math.exp(-dt*3)).normalize();const yaw=Math.atan2(smooth.x,-smooth.z)+az,d=34*zoom
   aim.copy(o.pos);aim.y+=1.6;eye.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(d).add(aim)
  }else{aim.copy(f.pos);eye.copy(f.pos).add(V(0,60,140))}
  eye.y=Math.max(eye.y,f.surface(eye.x,eye.z)+3);cam.position.copy(eye);cam.quaternion.setFromRotationMatrix(level.lookAt(eye,aim,up));cam.fov=48;cam.near=1;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  return true
 }
 // Every frame of flight, before the others are drawn.
 function update(dt){
  if(!w)return
  if(w.host)crew.update(dt)
  army.update(dt)
  if(out)f.time+=dt
 }
 function tick(){
  if(!w)return
  if(f.crash&&!out&&!dying)fell(multi.id,0)
  if(ended&&performance.now()>ended){over();return}
  // Which way to the nearest opponent, seen from the cockpit.
  // With a bomb or a ground missile chosen it points at the ground forces.
  let o=null,least=1e12;const foes=out?[]:multi.pilots.filter(x=>x.foe),land=['glide','drop','dart'].includes(air.weapon),part=foes.filter(x=>!!x.site===land);for(const x of part.length?part:foes){const d=x.pos.distanceTo(f.pos);if(d<least){least=d;o=x}}
  el('hudNear').hidden=!o;if(!o)return
  const turn=Math.atan2(o.pos.x-f.pos.x,f.pos.z-o.pos.z)*180/Math.PI-f.heading;el('hudArrow').style.transform='rotate('+Math.round(turn)+'deg)';set('hudRange',(least/1000).toFixed(least<10000?1:0).replace('.',',')+' km')
 }
 // --- buttons -------------------------------------------------------------------
 el('openCareer').onclick=()=>{error('');if(view==='result')view='build';show();if(multi.me&&!multi.me.local)look()}
 el('savasClose').onclick=()=>{if(view==='lobby'&&match&&match.status===0)cancel();else dialog.close();if(view==='result')view='build'}
 dialog.addEventListener('cancel',e=>{if(view==='lobby'){e.preventDefault();cancel()}else if(view==='result')view='build'})
 el('guestStory').onclick=async()=>{const bad=await multi.account('guest',{});error(bad);draw()}
 access(el('savasAccess'),async(op,data)=>{const bad=await multi.account(op,data);error(bad);if(!bad)el('savasAccess').elements.pass.value='';draw();return bad},error)
 const nudge=reminder(el('savasDesk').querySelector('.guardForm'),()=>multi.me,m=>error(m))
 el('ranking').ontoggle=async()=>{
  if(!el('ranking').open)return
  try{
   const r=await request('top'),list=el('rankList');list.replaceChildren()
   el('rankMine').textContent=r.list.length?'Senin sıran: '+r.me:'Henüz puan alan yok. İlk savaşı kazan, listenin başına geç.'
   for(const [i,p] of r.list.entries()){const li=document.createElement('li'),n=document.createElement('b'),name=document.createElement('div'),d=document.createElement('span');n.textContent=i+1;name.textContent=p.name;d.textContent=RANKS[rankOf(p.points)]+' · '+p.points+' p · '+p.kills+' düşürme';li.className=p.id===multi.me?.id?'me':'';li.append(n,name,d);list.append(li)}
  }catch(e){el('rankMine').textContent=e.message}
 }
 el('savasStart').onclick=start
 el('savasReset').onclick=()=>{drafts[pick]=PRESETS[pick].make();draft().land??=NOLAND();keep();draw()}
 el('fromRunway').onclick=()=>{draft().air=0;keep();draw()};el('fromAir').onclick=()=>{draft().air=1;keep();draw()}
 // A friend by nick: into our team or against us, with the aircraft already on their screen.
 el('mateForm').onsubmit=async e=>{
  e.preventDefault();error('');const side=e.submitter?.value==='them'?'them':'us',d=draft()
  try{
   const p=await request('find',{name:el('mateNick').value.trim()});met(p);el('mateNick').value=''
   for(const l of [d.us,d.them]){const i=l.findIndex(s=>s.who===p.id);if(i>=0)l.splice(i,1)}
   const s={...seat(p.id,0,1),own:true},free=d[side].findIndex(x=>x.who==='bot');if(free>=0)d[side][free]=s;else if(d[side].length<4)d[side].push(s);else throw Error('Bu takım dolu. Önce birini çıkar.')
   keep();draw();set('mates',p.name+(side==='us'?' takımında':' sana karşı')+(p.on?' · Savaşı başlatınca ekranına çağrı gider.':' · Şu an çevrimdışı; oyunu açıp giriş yapsın.'))
  }catch(x){error(x.message)}
 }
 function cancel(){flag=0;const id=joined||match?.id;missingSince=0;view='build';if(id)quit(id);match=null;draw()}
 el('lobbyLeave').onclick=cancel
 el('lobbyGo').onclick=async()=>{if(await ask('go',{id:match.id}))multi.sync()}
 el('resultAgain').onclick=()=>{view='build';start()};el('resultEdit').onclick=()=>{view='build';draw()};el('resultClose').onclick=()=>{view='build';dialog.close()}
 el('izleUs').onclick=()=>next(true);el('izleThem').onclick=()=>next(false);el('izleQuit').onclick=()=>desert()
 function desert(){if(!w)return;match=null;over();multi.sync()}
 let seen=''
 setInterval(()=>{ // friends come and go while the table is open
  if(!dialog.open||view!=='build'||busy)return
  const now=[multi.me?.id,multi.me?.career?.points,...multi.group.map(p=>p.id+':'+p.on)].join();if(now!==seen){seen=now;if(!dialog.querySelector('select:focus'))draw()}
 },1000)
 const resumeUntil=performance.now()+45000
 try{flag=Number(sessionStorage.getItem(FLAG))||0;sessionStorage.removeItem(FLAG)}catch{}
 const api={got,call,fell,left(){view='build';match=null;draw()},nameOf:id=>seatOf(id)?.name,back(){draw()},get waiting(){return !!flag||view==='lobby'&&dialog.open}}
 multi.story(api)
 return {place,update,tick,camera,score,bail,arm(a){air=a},quit:desert,crew,
  orbit(dx,dy){az-=dx*.006;tilt=clamp(tilt+dy*.005,-.3,1.4)},closer(d){zoom=clamp(zoom*Math.exp(d*.001),.4,8)},tap:()=>next(),
  ready(){if(flag){view='lobby';show();multi.sync();setTimeout(()=>{if(flag){error('Bağlantı bekleniyor. Hazır olduğunda savaş açılacak.');multi.sync()}},15000)}},
  get active(){return !!w},get out(){return out},get match(){return match}}
}
export const recalled=()=>{try{return !!sessionStorage.getItem(FLAG)}catch{return false}}
