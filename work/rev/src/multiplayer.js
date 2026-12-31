import * as T from 'three'
import {V,clamp} from './geo.js'
import {request} from './account.js'
import {wingmen} from './wingmen.js'
import {items,gun} from './stores.js'
import {chat} from './sohbet.js'
import {RANKS,PLANES,rankOf} from './ranks.js'
import {fresh,strike,flags,twinOf} from './hasar.js'
import {access,reminder} from './giris.js'
export function multiplayer(scene,cam,f,el,{studio,touch,notify,clear,flying,frozen}){
 const dialog=el('multi'),form=el('multiAccess'),desk=el('multiDesk'),set=(id,t)=>{if(el(id).textContent!==t)el(id).textContent=t}
 const fleet=wingmen(scene,studio,touch),tags=el('tags'),labels=new Map()
 let me=null,mode='off',armed=false,out=[],after=-1,group=[],online=0,heard=0,crowd=new Map(),timer=0,due=Infinity,busy=false,failed=0,started=performance.now(),invite=null,safe=0,lost=false,pace=0
 // Story Mode while a match is being flown: {id,side,able(),bots,got(match),call(match)}. See savas.js.
 let war=null,story=null,denials=0,deniedAt=0
 const fallen=new Set(),absent=new Map()

 try{const s=JSON.parse(localStorage.getItem('avgeek.coklu'));if(s){mode=['all','group'].includes(s.mode)?s.mode:'off';armed=!!s.armed}}catch{}
 const active=()=>!!war?.local||!!me&&(!!war||!me.local&&mode!=='off'&&!f.training)
 // A mission flown alone (gorev.js) uses the same weapons without account or server.
 const own=()=>me?.id||1,tale=()=>war?.local||story
 const keep=()=>{try{localStorage.setItem('avgeek.coklu',JSON.stringify({mode,armed}))}catch{}}
 const error=t=>{set('multiError',t||'')}
 let nudge=()=>{}
 function draw(){
  nudge()
  for(const id of ['skyAll','skyGroup'])el(id).disabled=!!me?.guest
  el('multiLocal').hidden=!me?.local;form.hidden=!!me;desk.hidden=el('multiOut').hidden=!me
  if(me)set('multiName',me.name+' · '+RANKS[rankOf(me.career?.points||0)])
  for(const [id,on] of [['skyAll',mode==='all'],['skyGroup',mode==='group'],['armOff',!armed],['armOn',armed]])el(id).setAttribute('aria-pressed',String(on))
  el('groupBox').hidden=mode!=='group'
  el('skyLeave').hidden=mode==='off'
  set('skyCount',online>0?'Şu an '+online+' pilot açık gökyüzünde.':'')
  set('armNote',armed?'Füze havadaki uçağı, bomba yerdeki uçağı vurur. Yalnız silahı açık olanlar birbirini vurabilir.':'Kimsenin bombası ve füzesi sana işlemez. Sen de atamazsın.')
  const list=el('groupList');list.replaceChildren()
  for(const p of group){
   const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span')
   b.textContent=p.name+' · '+(RANKS[p.r]||RANKS[0]);s.textContent=p.id===me?.id?'sen':!p.on?'çevrimdışı':p.fly?'uçuyor':'hazır';li.append(b,s);list.append(li)
  }
  el('groupLeave').hidden=!group.length
  set('groupEmpty',group.length>1?'':'Arkadaşının nickini yaz. Oyundaysa ekranına istek gider.')
  label()
 }
 function label(){
  const n=mode==='group'?group.filter(p=>p.on).length:online
  const text=!me||mode==='off'||war?'Çok oyunculu':(mode==='group'?'Grup':'Herkes')+(n?' · '+n:'')
  set('openMulti',text)
  el('openMulti').classList.toggle('on',active())
 }
 function pick(next){if(mode!==next){fleet.clear();crowd.clear()}mode=next;keep();draw();sync()}
 function pack(){
  if(!flying())return null
  const r=(v,n=2)=>+v.toFixed(n),p=f.pos,a=f.att,v=f.vel
  return [Math.round(performance.now()-started),r(p.x),r(p.y),r(p.z),r(a.x,5),r(a.y,5),r(a.z,5),r(a.w,5),r(v.x),r(v.y),r(v.z),r(f.gear),r(f.speedbrake?1:0),r(f.burner),(f.smoke&&f.phase>=4?1:0)|(f.cord>.01?2:0)|(f.phase!==0?4:0)|(f.onGround?8:0)|(frozen()?16:0)|flags(f.harm),f.kind]
 }
 async function sync(){
  if(war?.local){out.length=0;return}
  if(!me||busy)return
  busy=true;clearTimeout(timer);due=Infinity;let user=me;const channel=mode,at=war,sent=out.splice(0,at?20:8),before=performance.now()
  try{
   if(me.local&&!me.guest&&!war&&!story?.waiting&&mode!=='off'){
    const account=await request('reconnect')
    if(user!==me)return
    if(!account)throw Error("Çevrimiçi giriş gerekli.")
    me=user=account;draw();error('')
   }
   const r=await request('sync',{mode:at?'match':mode,armed,s:!at&&mode==='off'||f.training?null:pack(),e:sent,after,...(at&&{m:at.id,h:at.able()?1:0,b:at.bots.pack()})}),now=performance.now(),arrival=now-(now-before)/2
   if(user!==me||at!==war||channel!==mode)return
   if(!Array.isArray(r?.players)||!Array.isArray(r.events)||!Array.isArray(r.group)||!Array.isArray(r.invites))throw Error('Eksik sunucu yanıtı')
   if(at&&(!r.match||r.match.id!==at.id||!r.match.seats?.some(s=>s.uid===user.id))){sent.length=0;throw Error('Maç bilgisi bekleniyor')}
   if(r.id!=null&&r.id!==user.id){sent.length=0;throw Error('Oturum kimliği değişti')}
   if(lost)notify('Çok oyunculu bağlantı geri geldi')
   denials=0;lost=false;heard=now;pace=now-before;failed=0;online=r.online

   // A missing snapshot is not a departure. Hold the last pose, never
   // extrapolate indefinitely, and expire it on the same clock as wingmen.
   const seen=new Set(r.players.filter(p=>p.s).map(p=>p.id))
   const visible=r.players.filter(p=>p.s).slice()
   for(const p of r.players)if(p.s&&!fallen.has(p.id)&&!((absent.get(p.id)||0)>now)&&!war?.bots.has(p.id))side(p.id,p.side,fleet.report(p,arrival))
   for(const [id,o] of fleet.pilots){
    if(seen.has(id)||war?.bots.has(id))continue
    if(id<0||fallen.has(id)||now-o.heard>=45000||r.match?.seats?.some(s=>s.uid===id&&s.gone))fleet.drop(id)
    else visible.push({id,name:o.name,s:o.last})
   }
   if(!war)news(visible)
   if(after>=0)for(const e of r.events)receive(e)
   after=r.last
   const names=new Set(group.map(p=>p.id)),grown=group.length&&r.group.filter(p=>!names.has(p.id)&&p.id!==me.id)
   group=r.group;if(grown?.length)notify(grown.map(p=>p.name).join(', ')+' gruba katıldı')
   story?.got(r.match);ask(r.invites[0]||story?.call(r.match));if(dialog.open)draw();else label()
  }catch(e){
   if(user!==me||at!==war||channel!==mode)return
   if(me.local&&dialog.open)error(e.message)
   if(e.code===401&&failed<2)out.unshift(...sent)
   if(e.code===401){
    if(++denials===1)deniedAt=performance.now()
   }else denials=0
   if(denials>=3&&performance.now()-deniedAt>=45000&&!war){denials=0;out=[];me=null;story?.left();fleet.clear();crowd.clear();draw();if(mode!=='off')notify('Oturum kapandı · Çok oyunculu menüsünden giriş yap')}
   // A few lost answers must not empty the sky.
   else if(++failed>3&&performance.now()-heard>12000&&!lost){lost=true;if(mode!=='off')notify('Çok oyunculu bağlantı zayıf, yeniden deneniyor')}
  }finally{busy=false;soon()}
 }
 // In a match everybody is a friend or an opponent.
 function side(id,s){const o=fleet.pilots.get(id);if(o){o.side=s;o.friend=!!war&&s===war.side;o.foe=!!war&&s!==war.side}}
 // Says why somebody appears or disappears.
 function news(players){
  const sky=new Map(players.filter(p=>p.s).map(p=>[p.id,p.name])),here=new Set(players.map(p=>p.id))
  if(active()&&flying()&&sky.size<7){
   for(const [id,n] of sky)if(!crowd.has(id))notify(n+' gökyüzünde')
   for(const [id,n] of crowd)if(!sky.has(id))notify(n+(here.has(id)?' uçuşu bitirdi':' oyundan çıktı'))
  }
  crowd=sky
 }
 // Closer company needs fresher positions. Alone or in a menu, a slow pulse is enough.
 function soon(){
  if(!me||war?.local||me.guest&&!story?.waiting&&!war){clearTimeout(timer);due=Infinity;out.length=0;return}
  if(busy)return
  let near=1e9;for(const o of fleet.pilots.values())near=Math.min(near,o.range??1e9)
  const wait=denials?Math.min(5000,750*denials):failed?Math.min(8000,700*failed):document.hidden?5000:out.length?120:story?.waiting?900:war?.alone?1500:!active()||!flying()?(dialog.open?1200:3000):near<6000?350:near<40000?800:fleet.pilots.size?1200:1800
  // A slow host gets time to breathe.
  // Frequent control events must never postpone an existing heartbeat.
  const delay=Math.max(wait,Math.min(2500,pace)),next=performance.now()+delay
  if(due<=next)return
  clearTimeout(timer);due=next;timer=setTimeout(()=>{due=Infinity;sync()},delay)
 }
 let authBusy=false
 async function enter(op,data={name:el('multiNick').value,pass:el('multiPass').value}){
  if(authBusy)return 'Giriş işlemi sürüyor.'
  authBusy=true;let trouble=''
  const buttons=[...form.querySelectorAll('button')];for(const b of buttons)b.disabled=true
  try{me=await request(op,data,false,dialog.open);denials=0;error('');if(me.guest){mode='off';group=[];fleet.clear()}if(!me.key&&!me.local)notify('Sunucudaki api/oyun.php eski · api klasörünü yeniden yükle');form.elements.pass.value='';after=-1;notify(me.guest?'Misafir uçuşu · Bu sekmede':me.local?'Cihaz hesabı · Çevrimdışı':'Hoş geldin '+me.name);draw();soon();sync()}catch(e){error(trouble=e.message)}
  authBusy=false;for(const b of buttons)b.disabled=false
  return trouble
 }
 access(form,enter,error);nudge=reminder(el('multiDesk').querySelector('.guardForm'),()=>me,notify)
 el('multiOut').onclick=async()=>{try{await request('logout')}catch(e){error(e.message);return}me=null;mode='off';keep();group=[];fleet.clear();draw();story?.left()}
 el('skyAll').onclick=()=>pick('all');el('skyGroup').onclick=()=>pick('group');el('skyLeave').onclick=()=>pick('off')
 el('armOn').onclick=()=>{armed=true;safe=performance.now()+8000;keep();draw();soon()};el('armOff').onclick=()=>{armed=false;out=[];keep();draw();soon()}
 async function call(nick){if(!group.length)await settle();const r=await request('invite',{name:nick});sync();return r.name+' istek aldı. Kabul edince burada görünür.'}
 el('groupForm').onsubmit=async e=>{
  e.preventDefault();error('');const input=el('groupNick')
  try{set('groupState',await call(input.value));input.value=''}catch(x){set('groupState','');error(x.message)}
 }
 const settle=async()=>{while(busy)await new Promise(ok=>setTimeout(ok,60));await sync()}
 el('groupLeave').onclick=async()=>{try{await request('leave');group=[];draw();sync()}catch(e){error(e.message)}}
 async function open(){
  clear();error('');set('groupState','');draw();if(!dialog.open)dialog.showModal()
  if(!me&&!asking&&!authBusy)try{const p=await request('me');if(p&&!me&&!authBusy){me=p;if(p.guest)mode='off';draw();sync()}}catch(e){error(e.message)}
 }
 el('openMulti').onclick=open
 el('multiClose').onclick=el('multiDone').onclick=()=>dialog.close()
 // A request from a friend, shown inside whatever dialog is on top.
 const box=el('invite')
 function ask(i){
  if(!i){if(invite){invite=null;box.hidden=true}return}
  if(invite?.id===i.id)return
  invite=i;set('inviteText',i.text||i.name+' grubuna çağırıyor');set('inviteYes',i.text?'Katıl':'Gir')
  const top=[...document.querySelectorAll('dialog[open]')].pop()||document.body
  top.append(box);box.hidden=false
 }
 async function answer(yes){
  const i=invite;invite=null;box.hidden=true;document.body.append(box);if(!i)return
  if(i.reply){i.reply(yes);return}
  try{await request('answer',{id:i.id,yes});if(yes){notify(i.name+' ile aynı gruptasın');pick('group');sync()}}catch(e){notify(e.message);error(e.message)}
 }
 el('inviteYes').onclick=()=>answer(true);el('inviteNo').onclick=()=>answer(false)
 // Weapons between players. The shooter reports, the pilot who is hit decides.
 const tmp=V(),nose=V(),can=()=>active()&&(armed||!!war)
 function target(id){
  if(!can())return null
  const reach=id===gun?1500:items[id].type==='air'?14000:9000,cone=Math.cos(id===gun?.05:.5)
  nose.set(0,0,-1).applyQuaternion(f.att);let best=null,score=0
  for(const o of fleet.pilots.values()){
   if(!o.armed||o.stopped||o.friend)continue
   // Air-to-air missiles need a flying target, air-to-ground ones a parked aircraft.
   if(id!==gun&&(items[id].type==='air')===!!o.ground)continue
   const d=tmp.subVectors(o.pos,f.pos).length(),c=tmp.divideScalar(d||1).dot(nose)
   if(d>reach||c<cone)continue
   const s=(c-cone)/(1-cone)+1.4*(1-d/reach);if(s>score){score=s;best=o}
  }
  return best
 }
 const report=(kind,data)=>{if(can()){
  out.push([kind,data.map(v=>+v.toFixed(2))]);soon()
  if(kind==='blast'&&war?.bots.has(data[4]))war.bots.hit(data[4],own(),data[0])
  if(kind==='blast')war?.blast?.(data,own())
 }}
 // What a computer pilot does is told to the others and happens here in the same way.
 let support
 const localSupport=()=>!!(war?.local||war?.alone&&war.able())
 function speak({id,name},kind,data){
  if(localSupport()&&(support?.find(id)||support?.find(kind==='shot'?data[7]:data[4]))){
   receive({from:id,name,kind,d:data});return
  }
  data=data.map(v=>+v.toFixed(2));out.push([kind,data,id]);soon();receive({from:id,name,kind,d:data})
 }
 const nameOf=id=>id===own()?me?.name||'Sen':story?.nameOf(id)||fleet.pilots.get(id)?.name||''
 let hose=null
 let visual=()=>{},shield=null,verdict=()=>null
 const talk=chat(el,{clear,notify,ready:active,send:text=>{out.push(['chat',[text]]);soon()}})
 function receive({from,name,kind,d}){
  if(from<0)name=war?.targets?.find(o=>o.id===from)?.name||name
  if(kind==='chat'){if(typeof d[0]==='string')talk.add(name,d[0]);return}
  const mine=own(),at=V(d[1],d[2],d[3])
  if(kind==='cm'){
   // 8: not a decoy, but the tanker this pilot has called.
   if(d[0]===8){const o=fleet.pilots.get(from);if(o&&!war&&flying()&&!frozen())hose?.shared(from,name,at,d[4],d[5],o.at+(d[6]-o.last[0]));return}
   if(shield&&(war||flying())){const k=d[0]&1?'chaff':'flare';visual('cm',k,shield.remote(k,at,V(d[4],d[5],d[6])),from,null,{worked:d[0]>1})}
  }else if(kind==='shot'){
   // Nothing is said here: the warning comes when this aircraft notices the missile.
   visual('shot',d[0],at,V(d[4],d[5],d[6]),d[7]===mine?f:(localSupport()&&(support?.find(d[7])||war.targets?.find(t=>t.id===d[7])))||fleet.pilots.get(d[7]),{from,name,kind:fleet.pilots.get(from)?.kind||0,land:war?.targets?.find(o=>o.id===from)?.type,bot:!!war&&from<0&&war.able()&&(!!support?.find(from)||war.bots.has(from)||war.host!==false&&!!war.targets?.some(o=>o.id===from)),aim:d[7]})
  }else if(kind==='blast'){
   visual('blast',d[0],at,null,null,{from})
   if(localSupport()&&support?.hit(d[4]))return
   if(localSupport()&&support?.find(from))from=mine
   war?.blast?.(d,from)
   if(war?.bots.has(d[4])){war.bots.hit(d[4],from,d[0]);return}
   if(war?.mock&&d[4]===mine){war.mock(from,d[0]);return}
   if(!can()||!flying()||!war&&frozen()||f.crash||fleet.pilots.get(from)?.friend||performance.now()<safe||!items[d[0]]||d[0]===gun&&d[4]!==mine)return
   const gap=at.distanceTo(f.pos),bomb=['drop','glide'].includes(items[d[0]].type)
   if(d[4]===mine&&items[d[0]].type==='air'){
    const why=verdict(from,d[0]);if(why){notify(why);return}
   }
   if(d[4]===mine?gap<4000:bomb&&f.onGround&&gap<110*items[d[0]].scale)hurt(from,name,d[0],at)
  }else if(kind==='down'){
   const land=from<0&&war?.targets?.some(o=>o.id===from)
   at.set(d[2],d[3],d[4]);visual('down',from,at,null,null,land?{land}:fleet.release(from)||{});absent.set(from,performance.now()+5000)
   if(war){fallen.add(from);tale().fell(from,d[0])}
   const by=d[0]!==mine&&d[0]!==from&&nameOf(d[0])
   if(land)notify(d[0]===mine?name+' imha edildi':(by?by+' → ':'')+name+' · İmha')
   else if(d[0]===mine)notify(name+' düşürüldü')
   else notify(by?by+' → '+name+' · Vuruldu':name+(d[0]===0?' düştü':' vuruldu'))
  }
 }
 // A hit takes something away; only the last one ends the flight.
 let blame=null
 const place=new T.Vector3(),turn=new T.Quaternion()
 function hurt(from,name,id,at){
  f.harm??=fresh();const said=strike(f.harm,id,twinOf(f),Math.random,at&&id!==gun?place.copy(at).sub(f.pos).applyQuaternion(turn.copy(f.att).invert()).toArray():null);visual('hurt',id);blame={from,name,id}
  if(f.harm.hp<=0)shotDown(from,name,id);else if(said.length||id!==gun)notify(said.join(' · ')||'İsabet aldın');soon()
 }
 function shotDown(from,name,id){
  blame=null
  report('down',[from,id,f.pos.x,f.pos.y,f.pos.z]);sync()
  f.crash='Vuruldun · '+name+' ('+items[id].name+')';tale()?.fell(own(),from)
 }
 // Name and distance beside every aircraft in view.
 const p=new T.Vector3(),placed=[]
 function name(o,w,h){
  let e=labels.get(o.id)
  if(!e){e=document.createElement('div');e.append(document.createElement('b'),document.createElement('i'),document.createElement('span'));tags.append(e);labels.set(o.id,e)}
  p.copy(o.pos);p.y+=o.range<400?5.6:3;if(cam.parent)p.add(cam.parent.position);p.project(cam)
  const show=p.z<1&&Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02&&o.range<(o.site?o.at===0?12000:30000:60000)&&!document.body.classList.contains('min')
  e.hidden=!show;if(!show)return
  // Names that would lie on each other are stacked.
  // The nearest come first; ground units that would end high above their place stay unnamed.
  let x=(p.x+1)*w/2,y=(1-p.y)*h/2-10,up=0;for(const [a,b] of placed)if(Math.abs(a-x)<(o.site?112:84)&&Math.abs(b-y)<40)y=b-41,up++
  if(y<100&&!up)y=100 // below the buttons at the top
  if(y<100||(o.site?up>1:up>3)){e.hidden=true;return}
  placed.push([x,y]);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)'
  const range=(o.stopped?'bekliyor · ':'')+(o.range<1000?Math.round(o.range/10)*10+' m':(o.range/1000).toFixed(1).replace('.',',')+' km')
  if(e.firstChild.textContent!==o.name)e.firstChild.textContent=o.name
  const kind=o.site?o.name.startsWith(o.type)?'':o.type:PLANES[o.kind]+(o.rank<0?'':' · '+RANKS[o.rank]);if(e.children[1].textContent!==kind)e.children[1].textContent=kind
  if(e.lastChild.textContent!==range)e.lastChild.textContent=range
  e.classList.toggle('armed',o.foe||!o.friend&&o.armed&&can());e.classList.toggle('friend',!!o.friend)
 }
 function update(dt){
  const now=performance.now()
  if(war)for(const b of war.bots.crew.values()){fleet.report({id:b.id,name:b.name,armed:1,r:b.rank,age:0,s:war.bots.state(b),live:true},now);side(b.id,b.side)}
  fleet.update(now,dt,cam)
  for(const [id,e] of labels)if(!fleet.pilots.has(id)&&!war?.targets?.some(o=>o.id===id)){e.remove();labels.delete(id)}
 }
 // After the camera has moved, so a name never trails its aircraft.
 function names(){
  if(!fleet.pilots.size&&!war?.targets?.length)return
  placed.length=0;cam.updateMatrixWorld();for(const o of [...fleet.pilots.values(),...war?.targets||[]].sort((a,b)=>a.range-b.range))name(o,innerWidth,innerHeight)
 }
 document.addEventListener('visibilitychange',()=>{sync()})
 addEventListener('online',()=>{failed=0;sync()})
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 addEventListener('pagehide',()=>{if(me&&!me.local)request('sync',{mode,armed:false,s:pack()},true).catch(()=>{})})
 let asking=true;request('me').then(p=>{if(p&&!me&&!authBusy){me=p;if(p.guest)mode='off';sync()}}).catch(()=>{}).finally(()=>{asking=false;form.classList.remove('wait');draw();story?.back?.()});form.classList.add('wait');draw()
 // Seen by everybody in the sky, armed or not.
 function countermeasure(kind,pos,vel,worked){
  if(active()){out.push(['cm',[(kind==='chaff'?1:0)+(worked?2:0),pos.x,pos.y,pos.z,vel.x,vel.y,vel.z].map(v=>+v.toFixed(2))]);soon()}
 }
 function guard(s){shield=s}
 return {set support(v){support=v},get localSupport(){return localSupport()},contacts:p=>support?.contacts(p)||[p],speak,call,sync,account:enter,story(s){story=s},
  // Enter a match, or leave it with null.
  fight(w){war=w;fallen.clear();out=[];crowd.clear();fleet.clear();safe=performance.now()+8000;label();if(me)sync()},
  get me(){return me},get asking(){return asking},get group(){return group},get fleet(){return fleet},get plan(){return war?.plan},get spare(){return war?.spare},get match(){return !!war},get bots(){return war?.bots?.crew},get side(){return war?.side??0},
  // Who gets the credit when a damaged aircraft is lost later on.
  get blame(){return f.harm?blame:null},lost(){const b=f.harm&&blame;if(b&&!war){report('down',[b.from,b.id,f.pos.x,f.pos.y,f.pos.z]);sync()}blame=null},update,names,target,report,countermeasure,guard,chat:talk,reflections:fleet.reflections,open,get active(){return active()},get armed(){return can()},get id(){return war?.local?own():me?.id||0},
  get pilots(){return active()?[...fleet.pilots.values(),...war?.targets||[]]:[]},begin(){safe=performance.now()+8000;sync()},show(fn){visual=fn},set verdict(fn){verdict=fn},
  // The tanker of this player, told to everybody nearby in the clock of `pack`.
  set tanker(o){hose=o},get online(){return active()&&!war},tell(p,heading,speed){if(active()&&!war){out.push(['cm',[8,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+heading.toFixed(5),+speed.toFixed(2),Math.round(performance.now()-started)]]);soon()}}}
}
