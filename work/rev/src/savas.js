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
const FILES=['jet','phantom','f22','typhoon','f35b'],FLAG='avgeek.savas',rad=Math.PI/180
const id=name=>items.findIndex(o=>o.name===name)
const SHORT=[['AIM-9X Sidewinder','AIM-9M Sidewinder','AIM-9L Sidewinder','BOZDOĞAN'],['AIM-9M Sidewinder','AIM-9L Sidewinder','AIM-4 Falcon'],['AIM-9X Sidewinder','AIM-9M Sidewinder'],['ASRAAM'],['AIM-9X Sidewinder']].map(l=>l.map(id))
const LONG=[['AIM-120C AMRAAM','AIM-120B AMRAAM','AIM-7 Sparrow','GÖKDOĞAN'],['AIM-7 Sparrow'],['AIM-120C AMRAAM','AIM-120B AMRAAM'],['Meteor','AIM-120C AMRAAM'],['AIM-120C AMRAAM']].map(l=>l.map(id))
const kit=plane=>[SHORT[plane][0],2,LONG[plane][0],4]
const seat=(who,plane,rank=0,load=kit(plane))=>({who,plane,rank,load:load.slice()})
// The ready-made scenarios. Every one can be changed; the change is kept on this device.
const PRESETS=[
 {title:'Bire bir',text:'F-16 ile bir üsteğmenin F-4’üne karşı',make:()=>({air:0,home:'LTAG',away:'LTDB',us:[seat('me',0)],them:[seat('bot',1,0)]})},
 {title:'Kol uçuşu',text:'İkiye iki · Bir binbaşı ve bir yüzbaşı',make:()=>({air:0,home:'LTAC',away:'LTAE',us:[seat('me',0),seat('bot',0,2)],them:[seat('bot',0,2),seat('bot',1,1)]})},
 {title:'Raptor baskını',text:'İki F-22, bir albay ve iki üsteğmene karşı',make:()=>({air:1,home:'LTBF',away:'LTBG',us:[seat('me',2),seat('bot',2,3)],them:[seat('bot',0,4),seat('bot',1,0),seat('bot',1,0)]})}
]
// Airfields long enough for every aircraft.
const fields=[...new Map(routes.filter(r=>r.length>=1700).map(r=>[r.name,r]).reverse()).values()].map(r=>({code:r.code,name:r.name,x:r.arp.x,z:r.arp.z,h:r.h})).sort((a,b)=>a.name.localeCompare(b.name,'tr'))
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// The runway end that points most nearly at the other field.
function runway(code,other){
 const to=fields.find(a=>a.code===other)
 return routes.filter(r=>r.code===code&&r.length>=1700).map(r=>({r,s:((to.x-r.x)*r.dx+(to.z-r.z)*r.dz)/(far(to,r)||1)+r.length/9000})).sort((a,b)=>b.s-a.s)[0].r.key
}
// Seven stations: heat seekers outside, radar missiles inside.
export function rack(plane,[a,n,b,k]){
 const plan=Array(7).fill(-1);if(plane===0)plan[3]=1
 for(const i of [0,6,1,5,2,4])if(n>0&&a>=0&&plan[i]<0){plan[i]=a;n--}
 for(const i of [2,4,1,5,0,6])if(k>0&&b>=0&&plan[i]<0){plan[i]=b;k--}
 return plan
}
export function savas({scene,cam,f,el,multi,notify,clear,launch,leave,flying,paused}){
 const mine=f.kind,dialog=el('savas'),set=(e,t)=>{e=typeof e==='string'?el(e):e;if(e.textContent!==t)e.textContent=t}
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 let air=null,match=null,w=null,view='build',pick=0,drafts=[],flag=0,busy=false,ended=0,before=0,quitting=0,joined=0
 const gone=new Map()
 const crew=bots({surface:(x,z)=>f.surface(x,z),emit:(b,kind,data)=>multi.speak(b,kind,data),now:()=>performance.now(),
  threats:id=>air.to(id),flying:(target,side)=>air.to(target).filter(m=>m.bot&&seatOf(m.from)?.seat>3===!!side).length,
  foes:side=>{
   const list=multi.pilots.filter(o=>o.side!==side)
   if(w&&w.side!==side&&!f.crash)list.push({id:multi.id,pos:f.pos,vel:f.vel,ground:f.onGround,stopped:false})
   return list
  }})
 const seatOf=id=>match?.seats.find(s=>s.id===id),mySeat=()=>match?.seats.find(s=>s.uid===multi.id)
 // --- the scenario on the table -------------------------------------------------
 try{const s=JSON.parse(localStorage.getItem('avgeek.senaryo'));if(s){pick=s.pick|0;drafts=s.list}}catch{}
 const sound=d=>d&&[d.us,d.them].every(l=>Array.isArray(l)&&l.length>0&&l.length<5&&l.every(s=>s&&PLANES[s.plane]&&RANKS[s.rank]&&Array.isArray(s.load)))&&[d.home,d.away].every(c=>fields.some(a=>a.code===c))
 drafts=PRESETS.map((p,i)=>sound(drafts?.[i])?drafts[i]:p.make());if(!PRESETS[pick])pick=0
 const keep=()=>{try{localStorage.setItem('avgeek.senaryo',JSON.stringify({pick,list:drafts}))}catch{}}
 const draft=()=>drafts[pick]
 const error=t=>set('savasError',t||'')
 function select(options,value,change,label){
  const s=make('select');s.setAttribute('aria-label',label)
  for(const [v,t] of options)s.add(new Option(t,v,false,String(v)===String(value)))
  s.onchange=()=>{change(s.value);keep();draw()};return s
 }
 const friends=()=>multi.group.filter(p=>p.id!==multi.id)
 function card(s,side,i){
  const box=make('li','seat'),top=make('div','seatTop'),guns=make('div','seatGuns')
  const mates=friends().filter(p=>p.id===s.who||!draft().us.some(o=>o.who===p.id))
  if(side==='us'&&i===0)top.append(make('b','',multi.me.name+' (sen)'))
  else if(side==='us'){
   if(typeof s.who==='number'&&!mates.some(p=>p.id===s.who))s.who='bot'
   top.append(select([['bot','Bot'],...mates.map(p=>[p.id,p.name+(p.on?'':' (çevrimdışı)')])],s.who,v=>{s.who=v==='bot'?v:Number(v)},'Pilot'))
  }
  if(s.who==='bot')top.append(select(RANKS.map((r,n)=>[n,r]),s.rank,v=>{s.rank=Number(v)},'Rütbe, yani zorluk'))
  top.append(select(FILES.map((_,n)=>[n,PLANES[n]]),s.plane,v=>{s.plane=Number(v);s.load=kit(s.plane)},'Uçak'))
  if(i>0){const x=make('button','drop','✕');x.type='button';x.setAttribute('aria-label','Pilotu çıkar');x.onclick=()=>{draft()[side].splice(i,1);keep();draw()};top.append(x)}
  for(const [at,list,word] of [[0,SHORT[s.plane],'Isı güdümlü füze'],[2,LONG[s.plane],'Radar güdümlü füze']]){
   if(!list.includes(s.load[at]))s.load[at]=list[0]
   const other=s.load[at?1:3]
   guns.append(select(list.map(n=>[n,items[n].name.replace(/ (Sidewinder|AMRAAM|Sparrow|Falcon)/,'')]),s.load[at],v=>{s.load[at]=Number(v)},word),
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
   el(add).onclick=()=>{
    const mate=side==='us'&&friends().find(p=>p.on&&!d.us.some(s=>s.who===p.id)),last=d[side].at(-1)
    d[side].push(seat(mate?mate.id:'bot',last.plane,last.rank,last.load));keep();draw()
   }
  }
  set('usCount',d.us.length+' pilot');set('themCount',d.them.length+' pilot')
  for(const [n,on] of [['fromRunway',!d.air],['fromAir',!!d.air]])el(n).setAttribute('aria-pressed',String(on))
  const km=far(fields.find(a=>a.code===d.home),fields.find(a=>a.code===d.away))/1000
  set('apart',d.home===d.away?'İki takım farklı havalimanı seçmeli.':'Havalimanları arası '+Math.round(km)+' km'+(km>150?' · Karşılaşma yaklaşık '+Math.round(km/30)+' dakika sürer':''))
  el('savasStart').disabled=busy||d.home===d.away
  const names=friends();set('mates',names.length?'Grubun: '+names.map(p=>p.name+(p.on?'':' (çevrimdışı)')).join(', '):'Arkadaşın kabul edince takımına ekleyebilirsin.')
 }
 function lobby(){
  const list=el('lobbyList');list.replaceChildren()
  if(!match)return
  for(const s of match.seats){
   const li=make('li'),state=!s.uid?RANKS[s.r]:s.ready?'hazır':s.uid===multi.id?'uçağın hazırlanıyor':'bekleniyor'
   li.append(make('b','',s.name),make('span','',PLANES[s.d[0]]+' · '+(s.seat<4?'Bizim takım':'Rakip')),make('em','',state));list.append(li)
  }
  const waiting=match.seats.some(s=>s.uid&&s.uid!==multi.id&&!s.ready)
  set('lobbyText',waiting?'Arkadaşlarının ekranına çağrı gitti. Herkes katılınca savaş başlar.':'Savaş başlıyor…')
  el('lobbyGo').hidden=!waiting||match.owner!==multi.id
 }
 const label=()=>set('openCareer','Story Mode')
 function draw(){
  label();if(!dialog.open)return
  const me=multi.me;el('savasAccess').hidden=!!me;el('savasAccess').classList.toggle('wait',!!multi.asking);el('savasDesk').hidden=!me||view!=='build';el('lobby').hidden=!me||view!=='lobby';el('result').hidden=!me||view!=='result'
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
  if(!multi.me.career){error('Sunucudaki api klasörü eski. api klasörünü yeniden yükle.');return}
  const d=draft(),row=s=>[s.who==='me'?multi.id:s.who==='bot'?0:s.who,s.plane,s.rank,s.load[0],s.load[1],s.load[2],s.load[3]]
  const r=await ask('match',{home:runway(d.home,d.away),away:runway(d.away,d.home),air:d.air,us:d.us.map(row),them:d.them.map(row)});if(!r)return
  view='lobby';enter(r.id,d.us[0].plane)
 }
 // The chosen aircraft has to be the one on screen; otherwise the game opens again with it.
 async function enter(id,plane){
  if(plane!==mine){
   try{localStorage.setItem('avgeek.aircraft',FILES[plane]);sessionStorage.setItem(FLAG,String(id))}catch{}
   notify('Uçağın değişiyor: '+PLANES[plane]);location.reload();return
  }
  joined=id;view='lobby';show();if(await ask('ready',{id}))multi.sync();else{view='build';draw()}
 }
 function show(){if(!dialog.open){clear();dialog.showModal()}draw()}
 // --- what the server says ------------------------------------------------------
 function got(m){
  if(m&&m.id===quitting)m=null
  const old=match;match=m
  if(!m){
   if(w&&!ended){over()}
   if(view==='lobby'&&old&&!w){view='build';notify('Savaş iptal edildi');draw()}
   if(flag){flag=0;if(dialog.open){view='build';draw()}error('Savaş bu sırada iptal edilmiş.')}
   return
  }
  if(w&&m.id!==w.id){match=old;over();match=m} // begun elsewhere with the same account
  const s=mySeat();if(!s)return
  if(flag===m.id&&m.status<2){flag=0;enter(m.id,s.d[0]);return}
  if(m.status===1&&s.ready===1&&!s.gone&&!w&&joined===m.id){if(s.d[0]!==mine)enter(m.id,s.d[0]);else begin();return}
  if(w&&w.id===m.id){
   for(const x of m.seats)if(x.gone&&!gone.has(x.id)){gone.set(x.id,x.killer);if(x.id<0)crew.remove(x.id)}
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
  const host=m.seats.find(x=>x.uid===m.owner)?.name||''
  return {id:'s'+m.id,name:host,text:host+' seni savaşa çağırıyor · '+PLANES[s.d[0]],reply:yes=>{if(yes)enter(m.id,s.d[0]);else quit(m.id)}}
 }
 async function quit(id){quitting=id;if(joined===id)joined=0;try{await request('quit',{id})}catch{}}
 function hosting(on){
  w.host=on
  if(!on){crew.clear();return}
  for(const s of match.seats)if(!s.uid&&!s.gone&&!gone.has(s.id)){
   const o=multi.fleet.pilots.get(s.id),start={key:s.seat<4?match.home:match.away,air:match.air}
   if(o?.last){start.state=o.last.slice();[o.pos.x,o.pos.y,o.pos.z].forEach((v,i)=>start.state[i+1]=v);start.left=o.left}
   crew.add(s.seat,s,start)
  }
 }
 // --- the fight -----------------------------------------------------------------
 function begin(){
  const s=mySeat();ended=0;before=multi.me.career?.points||0;gone.clear();watch=null;crew.clear()
  w={id:match.id,seat:s.seat,side:s.seat<4?0:1,host:false,bots:crew,plan:rack(s.d[0],s.d.slice(2)),able:()=>flying(),alone:match.seats.filter(x=>x.uid).length===1}
  view='build';for(const d of document.querySelectorAll('dialog[open]'))d.close('launch')
  document.body.classList.add('savas');el('savasHud').hidden=false;multi.fight(w);launch();hosting(match.host);score()
  notify(match.air?'Savaş başladı · '+match.seats.filter(x=>x.seat>3).length+' rakip':'Kalk ve rakibi bul · Shift veya gaz kolu ile tam gaz')
 }
 // The aircraft at its place on the runway, or already flying.
 function place(){
  const at=spot(w.side?match.away:match.home,w.seat%4);f.reset('runway',at.r.key);f.pos.set(at.x,f.surface(at.x,at.z),at.z)
  if(match.air){
   f.pos.y+=2600;f.vel.set(at.r.dx*230,0,at.r.dz*230);f.onGround=false;f.hasFlown=true;f.gear=0;f.gearDown=false;f.power=f.spool=.8;f.speed=230;f.ias=195;f.aoa=.03;f.agl=2600;f.orient()
  }
 }
 function fell(id,by){
  gone.set(id,by);score()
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
 }
 function over(){
  const m=match,won=m&&m.won===(w.side?0:1)&&m.status===2,c=m?.career
  document.body.classList.remove('savas','izle');el('savasHud').hidden=el('izle').hidden=true;out=dying=false;watch=null
  const id=w.id;crew.clear();multi.fight(null);w=null;ended=0;leave()
  if(m?.status===2){
   if(c)multi.me.career=c
   const s=m.seats.find(x=>x.uid===multi.id),now=c?c.points:before,r=rankOf(now),up=r>rankOf(before)
   set('resultTitle',won?'Kazandınız':'Kaybettiniz');set('resultGain','+'+(s?.score||0)+' puan')
   set('resultRank',up?'Terfi ettin! Yeni rütben: '+RANKS[r]:RANKS[r]+(STEPS[r+1]?' · '+RANKS[r+1]+' için '+(STEPS[r+1]-now)+' puan':''));el('resultRank').classList.toggle('up',up)
   el('resultList').replaceChildren(...m.seats.map(x=>{
    const li=make('li',x.seat<4?'':'foe');li.append(make('b','',x.name),make('span','',PLANES[x.d[0]]+' · '+RANKS[x.r]),make('em','',(x.kills?x.kills+' düşürdü · ':'')+(x.gone?'düştü':'hayatta')));return li}))
   view='result';show()
  }
  quit(id)
 }
 // --- after being shot down: watch the others -------------------------------------
 let out=false,dying=false,watch=null,az=0,tilt=.24,zoom=1
 const eye=V(),aim=V(),ahead=V(),level=new T.Matrix4(),up=V(0,1,0),smooth=V()
 // Through everybody, or only through one side: true for our own, false for the opponents.
 function next(ours){
  const all=multi.pilots.slice().sort((a,b)=>(b.friend?1:0)-(a.friend?1:0)||a.id-b.id),list=typeof ours==='boolean'?all.filter(o=>!!o.friend===ours):all
  if(!list.length){if(!all.length)watch=null;return}
  watch={id:list[(list.findIndex(o=>o.id===watch?.id)+1)%list.length].id};az=0;tilt=.24
 }
 function camera(dt){
  if(!w||!out)return false
  let o=multi.pilots.find(p=>p.id===watch?.id);if(!o){next();o=multi.pilots.find(p=>p.id===watch?.id)}
  if(o){
   set('izleName',(o.friend?'Takımından ':'Rakip ')+o.name+' · '+PLANES[o.kind]+(RANKS[o.rank]?' · '+RANKS[o.rank]:''));el('izleUs').setAttribute('aria-pressed',String(!!o.friend));el('izleThem').setAttribute('aria-pressed',String(!o.friend))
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
  if(out)f.time+=dt
 }
 function tick(){
  if(!w)return
  if(f.crash&&!out&&!dying)fell(multi.id,0)
  if(ended&&performance.now()>ended){over();return}
  // Which way to the nearest opponent, seen from the cockpit.
  let o=null,least=1e12;if(!out)for(const x of multi.pilots)if(x.foe){const d=x.pos.distanceTo(f.pos);if(d<least){least=d;o=x}}
  el('hudNear').hidden=!o;if(!o)return
  const turn=Math.atan2(o.pos.x-f.pos.x,f.pos.z-o.pos.z)*180/Math.PI-f.heading;el('hudArrow').style.transform='rotate('+Math.round(turn)+'deg)';set('hudRange',(least/1000).toFixed(least<10000?1:0).replace('.',',')+' km')
 }
 // --- buttons -------------------------------------------------------------------
 el('openCareer').onclick=()=>{error('');if(view==='result')view='build';show()}
 el('savasClose').onclick=()=>{if(view==='lobby'&&match&&match.status===0)cancel();else dialog.close();if(view==='result')view='build'}
 dialog.addEventListener('cancel',e=>{if(view==='lobby'){e.preventDefault();cancel()}else if(view==='result')view='build'})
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
 el('savasReset').onclick=()=>{drafts[pick]=PRESETS[pick].make();keep();draw()}
 el('fromRunway').onclick=()=>{draft().air=0;keep();draw()};el('fromAir').onclick=()=>{draft().air=1;keep();draw()}
 el('mateForm').onsubmit=async e=>{e.preventDefault();error('');try{set('mates',await multi.call(el('mateNick').value));el('mateNick').value=''}catch(x){error(x.message)}}
 function cancel(){const id=match?.id;view='build';if(id)quit(id);match=null;draw()}
 el('lobbyLeave').onclick=cancel
 el('lobbyGo').onclick=async()=>{if(await ask('go',{id:match.id}))multi.sync()}
 el('resultAgain').onclick=()=>{view='build';start()};el('resultEdit').onclick=()=>{view='build';draw()};el('resultClose').onclick=()=>{view='build';dialog.close()}
 el('izleUs').onclick=()=>next(true);el('izleThem').onclick=()=>next(false);el('izleQuit').onclick=()=>desert()
 function desert(){if(!w)return;const id=w.id;match=null;quit(id);over();multi.sync()}
 let seen=''
 setInterval(()=>{ // friends come and go while the table is open
  if(!dialog.open||view!=='build'||busy)return
  const now=[multi.me?.id,multi.me?.career?.points,...multi.group.map(p=>p.id+':'+p.on)].join();if(now!==seen){seen=now;if(!dialog.querySelector('select:focus'))draw()}
 },1000)
 try{flag=Number(sessionStorage.getItem(FLAG))||0;sessionStorage.removeItem(FLAG)}catch{}
 const api={got,call,fell,left(){view='build';match=null;draw()},nameOf:id=>seatOf(id)?.name,back(){draw()},get waiting(){return !!flag||view==='lobby'&&dialog.open}}
 multi.story(api)
 return {place,update,tick,camera,score,bail,arm(a){air=a},quit:desert,crew,
  orbit(dx,dy){az-=dx*.006;tilt=clamp(tilt+dy*.005,-.3,1.4)},closer(d){zoom=clamp(zoom*Math.exp(d*.001),.4,8)},tap:()=>next(),
  ready(){if(flag){view='lobby';show();multi.sync();setTimeout(()=>{if(flag){flag=0;view='build';draw()}},15000)}},
  get active(){return !!w},get out(){return out},get match(){return match}}
}
export const recalled=()=>{try{return !!sessionStorage.getItem(FLAG)}catch{return false}}
