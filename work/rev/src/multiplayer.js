import * as T from 'three'
import {V,clamp} from './geo.js'
import {request,known} from './account.js'
import {wingmen} from './wingmen.js'
import {items,gun} from './stores.js'
import {radarGuided} from './tedbir.js'
import {chat} from './sohbet.js'
export function multiplayer(scene,cam,f,el,{studio,touch,notify,clear,flying,frozen,allowed}){
 const dialog=el('multi'),form=el('multiAccess'),desk=el('multiDesk'),set=(id,t)=>{if(el(id).textContent!==t)el(id).textContent=t}
 const fleet=wingmen(scene,studio,touch),tags=el('tags'),labels=new Map()
 let me=null,mode='off',armed=false,out=[],after=-1,group=[],online=0,heard=0,crowd=new Map(),timer=0,busy=false,failed=0,started=performance.now(),invite=null,safe=0,lost=false,pace=0

 try{const s=JSON.parse(localStorage.getItem('avgeek.coklu'));if(s){mode=['all','group'].includes(s.mode)?s.mode:'off';armed=!!s.armed}}catch{}
 const active=()=>!!me&&mode!=='off'&&!f.training&&allowed()
 const keep=()=>{try{localStorage.setItem('avgeek.coklu',JSON.stringify({mode,armed}))}catch{}}
 const error=t=>{set('multiError',t||'')}
 function draw(){
  form.hidden=!!me;desk.hidden=el('multiOut').hidden=!me
  if(me)set('multiName',me.name)
  for(const [id,on] of [['skyAll',mode==='all'],['skyGroup',mode==='group'],['armOff',!armed],['armOn',armed]])el(id).setAttribute('aria-pressed',String(on))
  el('groupBox').hidden=mode!=='group'
  el('skyLeave').hidden=mode==='off'
  set('skyCount',online>0?'Şu an '+online+' pilot açık gökyüzünde.':'')
  set('armNote',armed?'Füze havadaki uçağı, bomba yerdeki uçağı vurur. Yalnız silahı açık olanlar birbirini vurabilir.':'Kimsenin bombası ve füzesi sana işlemez. Sen de atamazsın.')
  const list=el('groupList');list.replaceChildren()
  for(const p of group){
   const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span')
   b.textContent=p.name;s.textContent=p.id===me?.id?'sen':!p.on?'çevrimdışı':p.fly?'uçuyor':'hazır';li.append(b,s);list.append(li)
  }
  el('groupLeave').hidden=!group.length
  set('groupEmpty',group.length>1?'':'Arkadaşının nickini yaz. Oyundaysa ekranına istek gider.')
  label()
 }
 function label(){
  const n=mode==='group'?group.filter(p=>p.on).length:online
  const text=!me||mode==='off'?'Çok oyunculu':(mode==='group'?'Grup':'Herkes')+(n?' · '+n:'')
  set('openMulti',text)
  el('openMulti').classList.toggle('on',active())
 }
 function pick(next){mode=next;keep();crowd.clear();if(next==='off')fleet.clear();draw();soon()}
 function pack(){
  if(!flying())return null
  const r=(v,n=2)=>+v.toFixed(n),p=f.pos,a=f.att,v=f.vel
  return [Math.round(performance.now()-started),r(p.x),r(p.y),r(p.z),r(a.x,5),r(a.y,5),r(a.z,5),r(a.w,5),r(v.x),r(v.y),r(v.z),r(f.gear),r(f.speedbrake?1:0),r(f.burner),(f.smoke&&f.phase>=4?1:0)|(f.cord>.01?2:0)|(f.phase!==0?4:0)|(f.onGround?8:0)|(frozen()?16:0),f.raptor?2:f.phantom?1:0]
 }
 async function sync(){
  if(!me||busy)return
  busy=true;clearTimeout(timer);const sent=out.splice(0,8),before=performance.now()
  try{
   const r=await request('sync',{mode,armed,s:mode==='off'||f.training?null:pack(),e:sent,after}),now=performance.now(),arrival=now-(now-before)/2
   if(lost)notify('Çok oyunculu bağlantı geri geldi')
   lost=false;heard=now;pace=now-before;failed=0;online=r.online;if(r.id)me.id=r.id
   const seen=new Set(r.players.map(p=>p.id))
   for(const p of r.players)fleet.report(p,arrival)
   for(const id of [...fleet.pilots.keys()])if(!seen.has(id))fleet.drop(id)
   news(r.players)
   if(after>=0)for(const e of r.events)receive(e)
   after=r.last
   const names=new Set(group.map(p=>p.id)),grown=group.length&&r.group.filter(p=>!names.has(p.id)&&p.id!==me.id)
   group=r.group;if(grown?.length)notify(grown.map(p=>p.name).join(', ')+' gruba katıldı')
   ask(r.invites[0]);if(dialog.open)draw();else label()
  }catch(e){
   out.unshift(...sent)
   if(e.code===401){me=null;fleet.clear();crowd.clear();draw();if(mode!=='off')notify('Oturum kapandı · Çok oyunculu menüsünden giriş yap')}
   // A few lost answers must not empty the sky.
   else if(++failed>3&&performance.now()-heard>12000&&!lost){lost=true;if(mode!=='off')notify('Çok oyunculu bağlantı zayıf, yeniden deneniyor')}
  }
  busy=false;soon()
 }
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
  clearTimeout(timer);if(!me)return
  let near=1e9;for(const o of fleet.pilots.values())near=Math.min(near,o.range??1e9)
  const wait=failed?Math.min(8000,700*failed):document.hidden?5000:out.length?120:!active()||!flying()?(dialog.open?1200:3000):near<6000?350:near<40000?800:fleet.pilots.size?1200:1800
  // A slow host gets time to breathe.
  timer=setTimeout(sync,Math.max(wait,Math.min(2500,pace)))
 }
 async function enter(op){
  error('');const data={name:el('multiNick').value,pass:el('multiPass').value}
  const buttons=[...form.querySelectorAll('button')];for(const b of buttons)b.disabled=true
  try{me=await request(op,data);if(!me.key)notify('Sunucudaki api/oyun.php eski · api klasörünü yeniden yükle');form.reset();after=-1;draw();soon();sync()}catch(e){error(e.message)}
  for(const b of buttons)b.disabled=false
 }
 form.onsubmit=e=>{e.preventDefault();enter(e.submitter?.value||'login')}
 el('multiOut').onclick=async()=>{try{await request('logout')}catch(e){error(e.message);return}me=null;mode='off';keep();group=[];fleet.clear();draw()}
 el('skyAll').onclick=()=>pick('all');el('skyGroup').onclick=()=>pick('group');el('skyLeave').onclick=()=>pick('off')
 el('armOn').onclick=()=>{armed=true;safe=performance.now()+8000;keep();draw();soon()};el('armOff').onclick=()=>{armed=false;out=[];keep();draw();soon()}
 el('groupForm').onsubmit=async e=>{
  e.preventDefault();error('');const input=el('groupNick')
  try{if(!group.length)await settle();const r=await request('invite',{name:input.value});input.value='';set('groupState',r.name+' istek aldı. Kabul edince burada görünür.');sync()}catch(x){set('groupState','');error(x.message)}
 }
 const settle=async()=>{while(busy)await new Promise(ok=>setTimeout(ok,60));await sync()}
 el('groupLeave').onclick=async()=>{try{await request('leave');group=[];draw();sync()}catch(e){error(e.message)}}
 async function open(){
  clear();error('');set('groupState','');draw();if(!dialog.open)dialog.showModal()
  if(!me)try{me=await request('me');if(me){draw();sync()}}catch(e){error(e.message)}
 }
 el('openMulti').onclick=open
 el('multiClose').onclick=el('multiDone').onclick=()=>dialog.close()
 // A request from a friend, shown inside whatever dialog is on top.
 const box=el('invite')
 function ask(i){
  if(!i){if(invite){invite=null;box.hidden=true}return}
  if(invite?.id===i.id)return
  invite=i;set('inviteText',i.name+' grubuna çağırıyor')
  const top=[...document.querySelectorAll('dialog[open]')].pop()||document.body
  top.append(box);box.hidden=false
 }
 async function answer(yes){
  const i=invite;invite=null;box.hidden=true;document.body.append(box);if(!i)return
  try{await request('answer',{id:i.id,yes});if(yes){notify(i.name+' ile aynı gruptasın');pick('group');sync()}}catch(e){notify(e.message);error(e.message)}
 }
 el('inviteYes').onclick=()=>answer(true);el('inviteNo').onclick=()=>answer(false)
 // Weapons between players. The shooter reports, the pilot who is hit decides.
 const tmp=V(),nose=V(),can=()=>active()&&armed
 function target(id){
  if(!can())return null
  const reach=id===gun?1500:items[id].type==='air'?14000:9000,cone=Math.cos(id===gun?.05:.5)
  nose.set(0,0,-1).applyQuaternion(f.att);let best=null,score=0
  for(const o of fleet.pilots.values()){
   if(!o.armed||o.stopped)continue
   // Air-to-air missiles need a flying target, air-to-ground ones a parked aircraft.
   if(id!==gun&&(items[id].type==='air')===!!o.ground)continue
   const d=tmp.subVectors(o.pos,f.pos).length(),c=tmp.divideScalar(d||1).dot(nose)
   if(d>reach||c<cone)continue
   const s=(c-cone)/(1-cone)+1.4*(1-d/reach);if(s>score){score=s;best=o}
  }
  return best
 }
 const report=(kind,data)=>{if(can()){out.push([kind,data.map(v=>+v.toFixed(2))]);soon()}}
 let visual=()=>{},shield=null,voice=()=>{}
 const talk=chat(el,{clear,notify,ready:active,send:text=>{out.push(['chat',[text]]);soon()}})
 function receive({from,name,kind,d}){
  if(kind==='chat'){if(typeof d[0]==='string')talk.add(name,d[0]);return}
  const mine=me.id,at=V(d[1],d[2],d[3])
  if(kind==='cm'){
   if(shield&&flying())visual('cm',d[0]?'chaff':'flare',shield.remote(d[0]?'chaff':'flare',at,V(d[4],d[5],d[6])),from)
  }else if(kind==='shot'){
   visual('shot',d[0],at,V(d[4],d[5],d[6]),d[7]===mine?f:fleet.pilots.get(d[7]))
   if(d[7]===mine&&can()&&flying()){
    voice('missile')
    notify('FÜZE! '+name+' sana ateş etti'+(items[d[0]]?.type==='air'?radarGuided(items[d[0]].name)?' · Chaff at (C)':' · Flare at (F)':''))
   }
  }else if(kind==='blast'){
   visual('blast',d[0],at)
   if(!can()||!flying()||frozen()||f.crash||performance.now()<safe||!items[d[0]])return
   const gap=at.distanceTo(f.pos),bomb=['drop','glide'].includes(items[d[0]].type)
   if(d[4]===mine&&items[d[0]].type==='air'){
    const radar=radarGuided(items[d[0]].name)
    if(shield?.fooled(radar)){notify('Füze '+(radar?'chaff’a':'flare’e')+' gitti, kurtuldun');return}
   }
   if(d[4]===mine?gap<700:bomb&&f.onGround&&gap<110*items[d[0]].scale)shotDown(from,name,d[0])
  }else if(kind==='down'){
   at.set(d[2],d[3],d[4]);visual('blast',8,at)
   if(d[0]===mine)notify(name+' düşürüldü')
   else notify(name+' vuruldu')
  }
 }
 function shotDown(from,name,id){
  report('down',[from,id,f.pos.x,f.pos.y,f.pos.z]);sync()
  f.crash='Vuruldun · '+name+' ('+items[id].name+')'
 }
 // Name and distance beside every aircraft in view.
 const p=new T.Vector3()
 function name(o,w,h){
  let e=labels.get(o.id)
  if(!e){e=document.createElement('div');e.append(document.createElement('b'),document.createElement('span'));tags.append(e);labels.set(o.id,e)}
  p.copy(o.pos);p.y+=o.range<400?5.6:3;if(cam.parent)p.add(cam.parent.position);p.project(cam)
  const show=p.z<1&&Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02&&o.range<60000&&!document.body.classList.contains('min')
  e.hidden=!show;if(!show)return
  e.style.transform='translate('+((p.x+1)*w/2).toFixed(1)+'px,'+((1-p.y)*h/2-10).toFixed(1)+'px) translate(-50%,-100%)'
  const range=(o.stopped?'bekliyor · ':'')+(o.range<1000?Math.round(o.range/10)*10+' m':(o.range/1000).toFixed(1).replace('.',',')+' km')
  if(e.firstChild.textContent!==o.name)e.firstChild.textContent=o.name
  if(e.lastChild.textContent!==range)e.lastChild.textContent=range
  e.classList.toggle('armed',o.armed&&armed)
 }
 function update(dt){
  const now=performance.now();fleet.update(now,dt,cam)
  for(const [id,e] of labels)if(!fleet.pilots.has(id)){e.remove();labels.delete(id)}
 }
 // After the camera has moved, so a name never trails its aircraft.
 function names(){
  if(!fleet.pilots.size)return
  cam.updateMatrixWorld();for(const o of fleet.pilots.values())name(o,innerWidth,innerHeight)
 }
 document.addEventListener('visibilitychange',()=>{sync()})
 addEventListener('pagehide',()=>{if(me)request('sync',{mode,armed:false,s:null},true).catch(()=>{})})
 if(known())request('me').then(p=>{me=p;draw();sync()}).catch(()=>{});draw()
 // Seen by everybody in the sky, armed or not.
 function countermeasure(kind,pos,vel){
  if(active()){out.push(['cm',[kind==='chaff'?1:0,pos.x,pos.y,pos.z,vel.x,vel.y,vel.z].map(v=>+v.toFixed(2))]);soon()}
 }
 function guard(s,say){shield=s;voice=say}
 return {update,names,target,report,countermeasure,guard,chat:talk,reflections:fleet.reflections,open,get active(){return active()},get armed(){return can()},get id(){return me?.id||0},
  get pilots(){return active()?[...fleet.pilots.values()]:[]},begin(){safe=performance.now()+8000;sync()},show(fn){visual=fn}}
}
