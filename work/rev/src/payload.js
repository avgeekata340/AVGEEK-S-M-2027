import {display} from './ordnance-art.js'
import {arms,kindOf} from './typhoon.js'
import {RAILS,NAVY,fits,navyStore} from './hornet.js'
import {KAAN} from './kaan.js'
import {inDropZone,releaseIn,fallTime} from './drop-zone.js'
import {gimbal} from './gimbal.js'
import * as T from 'three'
import {V,group,rod,box,mesh,mat,flat,paint,batch,blob,clamp,rng} from './geo.js'
import {items,gun,slots,inspect,valid} from './stores.js'
import {radarGuided} from './tedbir.js'
import {airCombat} from './havahava.js'
import {cannon} from './top.js'
import {routes} from './airports.js'
import {taxiRoute} from './taxi.js'
import {range} from './saha.js'

function model(item,typhoon=false){
 if(item.type==='tank'&&typhoon)return arms('tank')
 if(item.name==='Brimstone'&&typhoon)return arms('brimstone')
 if(item.type!=='tank'&&item.type!=='ir')return display(item)
 const type=item.type
 const g=new T.Group(),dark=mat(0x29343b),painted=mat(type==='tank'?0x515b62:0xa3b0b3)
 const trim=mat(0xf7bc4a),tube=(m,a,b,r,R=r)=>rod(g,m,[0,0,a],[0,0,b],r,R,16)
 const r=type==='tank'?.31:.2
 const l=type==='tank'?1.99:.76
 tube(painted,-l*.65,l*.58,r)
 tube(painted,-l,-l*.65,r*.19,r)
 tube(dark,l*.58,l,r,r*.38)
 tube(trim,-l*.6,-l*.54,r+.004)
 if(type==='ir')tube(mat(0x1e87af,.8,.18),-l-.06,-l*.78,.083,.146)
 return batch(g,false)
}

// The Raptor's published fit: everything inside, tanks under the wings.
// What the Typhoon also carries besides its own weapons, and where: across, underside, aft.
const TYPHOON=['Drop tank','Kızılötesi kamera','AIM-120C AMRAAM'],HOOKS=[[0,.93,.78],[.86,.8,-.7],[2.82,1.06,1.62],[4.6,1.08,3.46]],GIRTH={meteor:.03,amraam:.03,asraam:.09,sidewinder:.08,paveway:.14,brimstone:.13,storm:.26,tank:.34}
const RAPTOR=['AIM-120B AMRAAM','AIM-120C AMRAAM','AIM-9M Sidewinder','AIM-9X Sidewinder','GBU-32 JDAM','GBU-39 SDB','CBU-103','CBU-105']
export function payload(scene,root,f,el,notify,clear,startRange,checkpoint,rivals,{audio,cam,fx,wreck,profile,solid}){
 // Weapons against other players work only while both sides have them switched on.
 const hot=()=>rivals.armed,mute=()=>rivals.active&&!rivals.armed
 let hotness='',load='',cool=-9
 let missileMenu=false
 const sensor=gimbal(root,f,el)
 const rack=group(root),mounts=slots.map(n=>{
  const a=Math.abs(n)
  if(f.lightning){const m=group(rack,Math.sign(n)*(a===3?4.47:a*.56),a===3?1.62:1.11,a===3?2.1:.3);if(a===3)box(m,mat(0x545963),0,.19,0,.071,.31,1.14);else group(m);return m}
  if(f.hornet)return group(rack,Math.sign(n)*RAILS[a][0],RAILS[a][1],RAILS[a][2]).add(new T.Group()) // its pylons are part of the airframe
  if(f.typhoon){const m=group(rack,Math.sign(n)*HOOKS[a][0],HOOKS[a][1],HOOKS[a][2]);m.add(group(m));return m} // its pylons belong to the airframe
  const y=f.raptor||f.kaan?(a===3?1.5:1.15):f.phantom?(a?.79+a*.116:.64):a?1.43+a*.041:.39
  const m=group(rack,n*(f.raptor||f.kaan?(a===3?.52:.34):f.phantom?1.4:1.29),y,f.raptor?(a===3?-1:.5):f.kaan?-2.4:a?.32+a*.39:.38)
  box(m,mat(0x38434a),0,a?.23:.24,0,.11,a?.42:.32,1.12)
  return m
 })
 const apron=routes.map(r=>taxiRoute(r).path[0])
 const dialog=el('loadout'),arm=el('arm'),panel=el('weapons')
 const empty=()=>Array(7).fill(-1)
 let plan=empty(),draft=[],slot=0,sel=0,locked=false,active=null
 const training=group(scene),fall=group(scene)
 training.visible=false
 const rand=rng(77)
 const haze=blob('#ffffff'),glow=blob('#ffffff',21)
 function makeEffect(){
  const explosion=group(scene)
  const clouds=Array.from({length:52},(_,i)=>{
   const obj=new T.Sprite(new T.SpriteMaterial({map:i<26?glow:haze,transparent:true,depthWrite:false,toneMapped:false}))
   obj.renderOrder=i<26?2:1
   explosion.add(obj)
   return {obj,v:V(rand()-.5,rand()*.76,rand()-.5),size:rand()*.55+.48}
  })
  const ripple=mesh(explosion,new T.RingGeometry(.91,1,60),flat(0xffc57a,{transparent:true,depthWrite:false,side:T.DoubleSide}))
  ripple.rotation.x=-Math.PI/2;explosion.visible=false
  return {explosion,clouds,ripple}
 }
 // A lingering cloud should not extend the existing input cooldown.
 const effects=[],still=V()
 function impact(shot){
  const big=isBomb(shot.id),air=items[shot.id].type==='air'
  wreck.fireball(shot.end,still,big?2.6*items[shot.id].scale:air?1:1.9,!air);if(!big)return
  let e=effects.find(e=>!e.explosion.visible)
  if(!e){e=makeEffect();effects.push(e)}
  e.explosion.position.copy(shot.end)
  e.explosion.visible=true
  e.start=shot.time+shot.duration
  e.long=true
  e.scale=items[shot.id].scale*4.9
 }
 function animateEffect({explosion,clouds,ripple,start,long,scale:s}){
  const age=f.time-start,a=age/(long?10:2)
  if(a>=1){explosion.visible=false;return}
  const spread=long?Math.sqrt(age/(age+1.4)):Math.sqrt(a)
  const smoke=long?.83*clamp(age*1.6)*clamp((10-age)/3.5):.77*Math.sin(Math.PI*a)**.7
  for(const [i,{obj,v,size}] of clouds.entries()){
   const flame=i<26
   const alpha=flame?clamp(1.35-a*2.8):smoke
   obj.visible=alpha>0
   if(!obj.visible)continue
   obj.position.copy(v).multiplyScalar(s*52*spread)
   obj.position.y+=a*(flame?9:38)*s
   if(long&&!flame)obj.position.x+=a*28
   obj.material.color.set(flame?(i%3?0xff7026:0xffe08b):0x524a47)
   obj.material.opacity=alpha
   const growth=long?.72+.5*spread+.55*a:.65+a
   obj.scale.setScalar(s*size*(flame?22:36)*growth)
  }
  ripple.visible=age<1
  ripple.scale.setScalar(63*s*Math.sqrt(age/2));ripple.material.opacity=clamp(1-age)
 }
 // Missile flame, and what the other players have in the air.
 const ember=new T.SpriteMaterial({map:glow,color:0xffb46a,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})
 const spark=visual=>{const s=new T.Sprite(ember);s.position.z=visual.userData.tail??1.9;s.scale.setScalar(1.7);return s}
 const ahead=V(0,0,-1),aim=V(),point=(o,a,b)=>o.quaternion.setFromUnitVectors(ahead,aim.subVectors(b,a).normalize())
 const foreign=new Set()
 let callout=()=>{}
 rivals.show((kind,id,at,vel,who,meta={})=>{
  if(kind==='cm'){if(meta.worked)air.lured(id,at,vel);return}
  if(kind==='down'){air.down(id);if(meta.body)wreck.down(meta.body,meta);else if(at&&!meta.land)wreck.fireball(at,still,1.4);return}
  if(kind==='hurt'){fx.hit(id===gun?.6:1.3);f.shake=Math.max(f.shake,id===gun?.4:1.4);return}
  if(id===gun){if(kind==='shot')gunner.remote(meta.from,at,who);else wreck.dust('spark',at,still);return}
  if(!items[id])return
  if(kind==='blast'){if(meta.from)air.blast(id,meta.from,at);impact({end:at,id,time:f.time,duration:0});return}
  if(who&&['air','dart'].includes(items[id].type)){air.incoming(id,at,vel,who,meta);return}
  const o=new T.Group(),type=items[id].type
  o.add(model(items[id]));if(!isBomb(id))o.add(spark(o.children[0]))
  const time=isBomb(id)?fallTime(at.y-f.surface(at.x,at.z)):2.15
  const end=who?who.pos.clone():at.clone().addScaledVector(vel,isBomb(id)?time:1.1);if(!who)end.y=f.surface(end.x,end.z)
  scene.add(o);foreign.add({o,id,start:at,end,who,time:f.time,duration:who?clamp(at.distanceTo(end)/850,1,15):time})
 })
 const gunner=cannon(scene,cam,f,el,profile,{rivals,fx,solid,dust:wreck.dust,notify}),air=airCombat({scene,cam,f,el,audio,notify,fx,say:k=>callout(k),rivals,impact,sensor,spark,weapon:()=>sel,
  choose:want=>{const id=Array.isArray(want)?(f.load||[]).find(i=>want.includes(items[i]?.type)):want;if(id>=0){sel=id;armList()}}})
 rivals.verdict=air.verdict
 // What the follow camera sees of a bomb or an unguided shot.
 const seen={pos:V(),vel:V(),id:0,done:undefined},last=V()
 air.extra=()=>active&&active.id!==gun&&!active.hit?seen:null
 const decoy=(kind,spark)=>air.decoy(kind,spark)
 // With weapons on and nothing chosen, nobody should meet an armed opponent empty-handed.
 const fighter=()=>(f.heavy?Array(7).fill(''):f.typhoon?['ASRAAM','Meteor','Meteor','Kızılötesi kamera','Meteor','Meteor','ASRAAM']:f.kaan?['AIM-9X Sidewinder','AIM-120C AMRAAM','GÖKDOĞAN','','GÖKDOĞAN','AIM-120C AMRAAM','AIM-9X Sidewinder']:f.raptor||f.lightning?['AIM-9X Sidewinder','AIM-120C AMRAAM','AIM-120C AMRAAM','','AIM-120C AMRAAM','AIM-120C AMRAAM','AIM-9X Sidewinder']:
  f.phantom?['AIM-9M Sidewinder','AIM-7 Sparrow','AIM-7 Sparrow','','AIM-7 Sparrow','AIM-7 Sparrow','AIM-9M Sidewinder']:
  ['AIM-9X Sidewinder','AIM-120C AMRAAM','AIM-120C AMRAAM','Kızılötesi kamera','AIM-120C AMRAAM','AIM-120C AMRAAM','AIM-9X Sidewinder']).map(n=>items.findIndex(o=>o.name===n))
 function setRack(){
  for(const [i,m] of mounts.entries()){
   m.visible=f.load[i]>-1&&f.load[i]!==1
   const hidden=f.raptor||f.kaan||f.lightning&&i!==0&&i!==6 // carried inside: the model is only needed at release
   if(m.children.length>1)m.remove(m.children[1])
   if(!m.visible)continue
   const type=f.typhoon&&f.load[i]!==1?kindOf(items[f.load[i]]):items[f.load[i]].type
   const hung=f.hornet?navyStore(items[f.load[i]].name):model(items[f.load[i]],f.typhoon);m.add(hung)
   if(f.typhoon)hung.position.y=i>1&&i<5&&/meteor|amraam/.test(type)?.03:-(GIRTH[type]||.1)
   if(hidden)m.visible=false
  }
  f.loadBalance=inspect(f.load.map(id=>id===0||id===1?-1:id)).balance||0
  sensor.equip(f.hornet||f.load.includes(1)) // the Super Hornet's pod sits on its cheek for good
  el('ordnance').hidden=f.onGround
  el('arm').hidden=f.onGround
  armList()
 }
 function reset(restore=false){
  sel=-1;missileMenu=false
  if(restore&&valid(f.plan,true))plan=f.plan.slice()
  f.plan=(rivals.plan||(rivals.armed&&plan.every(i=>i<0)?rivals.spare||fighter():plan)).slice()
  if(f.kaan)f.plan=f.plan.map((id,i)=>items[id]&&KAAN.includes(items[id].name)&&inside(items[id].name,i)?id:-1)
  if(f.hornet)f.plan=f.plan.map((id,i)=>items[id]&&NAVY.includes(items[id].name)&&fits(items[id].name,i)?id:-1)
  if(f.lightning)f.plan=f.plan.map((id,i)=>items[id]?.name===station(i)?id:-1)
  if(!restore||!Array.isArray(f.load)||!f.load.every((v,i)=>v===-1||v===f.plan[i])||f.load.length!==7){f.load=f.plan.slice();f.rounds=profile.gun.rounds}
  if(!(f.rounds>6))f.rounds=profile.gun.rounds
  gunner.reset();wreck.clear()
  sensor.reset();active=null;air.reset();cool=-9;fall.clear();for(const fx of effects)fx.explosion.visible=false
  panel.hidden=true;if(f.training&&!training.children.length)range(training,matchMedia('(pointer:coarse)').matches);training.visible=!!f.training

  el('mapLive').hidden=!!f.training
  el('fieldTag').hidden=!f.training
  setRack()
 }
 function atApron(){return f.onGround&&f.speed<.6&&apron.some(p=>Math.hypot(p.x-f.pos.x,p.z-f.pos.z)<130)}
 // In a match the scenario decides the load: landing anywhere on a runway brings it back.
 const service=()=>rivals.match?f.onGround&&f.speed<.6&&!f.crash&&f.load?.some((v,i)=>v!==f.plan[i]):atApron()
 function open(inFlight){
  locked=inFlight
  if(rivals.match){reset();notify('İkmal tamamlandı');return}
  if(locked&&!atApron()){notify('İkmal için apronda dur');return}
  clear();draft=plan.slice();slot=0
  el('practice').hidden=locked;el('equip').textContent=locked?'İkmal et':'Yükü kaydet'
  el('filterLoad').value='';el('categoryLoad').value='';draw();dialog.showModal()
 }
 // The KAAN: heat seekers in the cheek bays, everything else on the centre line; nothing hangs outside.
 const inside=(name,i)=>i!==3&&(i===0||i===6?/^(BOZDOĞAN|AIM-9)/.test(name):!/^(BOZDOĞAN|AIM-9)/.test(name)&&(/^(GÖK(DOĞAN|HAN|BORA)|AIM-120)/.test(name)||i===2||i===4))
 const euro=o=>o.category.startsWith('Typhoon')
 const station=i=>i===3?'':i===0||i===6?'AIM-9X Sidewinder':'AIM-120C AMRAAM'
 const visible=(o,i)=>f.heavy?false:f.kaan?i===gun||KAAN.includes(o.name):f.hornet?i===gun||NAVY.includes(o.name):f.lightning?['AIM-9X Sidewinder','AIM-120C AMRAAM'].includes(o.name):f.typhoon?i===gun||euro(o)||TYPHOON.includes(o.name):euro(o)?false:f.raptor?i===gun||i===0||RAPTOR.includes(o.name):f.phantom?(i===gun||i<4||[7,9,32].includes(i)||i>=13&&i<=29||o.category.startsWith('F-4')):!o.category.startsWith('F-4')
 const names=Array.from(new Set(items.filter(visible).map(a=>a.category)))
 for(const n of names)el('categoryLoad').add(new Option(n,n))
 function draw(){
  const {total,balance,kg,error}=inspect(draft)
  el('stations').innerHTML=draft.map((id,i)=>'<button data-slot="'+i+'" aria-pressed="'+(i===slot)+'"><small>'+(i===3?'MERKEZ':(i<3?'SOL ':'SAĞ ')+Math.abs(slots[i]))+'</small>'+(items[id]?items[id].name+'<small>'+items[id].kg+' kg</small>':'＋')+'</button>').join('')
  el('balance').textContent=kg+' kg · '+total+' / 14   ·   Denge '+(balance>0?'+':'')+balance+' / ±5'
  el('limit').textContent=error||'Dengeli'
  el('limit').style.color=error?'#ff9b7d':'#82e4c1'
  el('equip').disabled=el('practice').disabled=!!error
  const q=el('filterLoad').value.toLocaleUpperCase('tr'),cat=el('categoryLoad').value
  el('catalog').innerHTML=items.map((o,i)=>{
   if(f.kaan&&i!==gun&&!inside(o.name,slot)||f.lightning&&o.name!==station(slot)||f.hornet&&i!==gun&&!fits(o.name,slot)||!visible(o,i)||(cat&&o.category!==cat)||!(o.name+' '+o.category).toLocaleUpperCase('tr').includes(q))return ''
   if(i===gun)return '<button disabled>'+(profile.gun.name||o.name)+'<em>Sabit · '+profile.gun.rounds+' mermi</em></button>'
   const trial=draft.slice();trial[slot]=i
   const next=inspect(trial)
   const label=next.error==='Denge bozuldu'?'Denge bozulur':next.error||'Dengeli'
   const detail=o.type==='air'&&!rivals.armed?'Pasif':o.cost+' puan'
   return '<button data-store="'+i+'"><small>'+o.category+'</small>'+o.name+'<em>'+o.kg+' kg · '+detail+'</em><em class="'+(next.error?'warn':'ok')+'">'+label+' ('+(next.balance>0?'+':'')+next.balance+')</em></button>'
  }).join('')||'Eşleşme bulunamadı'
 }
 el('stations').onclick=e=>{const b=e.target.closest('button');if(b){slot=+b.dataset.slot;draw()}}
 el('catalog').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  draft[slot]=+b.dataset.store
  const next=[6,5,4,3,2,1,0].map(i=>slot>3?6-i:i).find(i=>draft[i]<0)
  if(next!==undefined)slot=next
  draw()
 }
 el('filterLoad').oninput=el('categoryLoad').onchange=draw
 el('unload').onclick=()=>{draft[slot]=-1;draw()}
 el('preset').onclick=()=>{draft=f.lightning||rivals.armed?fighter():f.kaan?['AIM-9X Sidewinder','AIM-120C AMRAAM','SOM-J','','SOM-J','AIM-120C AMRAAM','AIM-9X Sidewinder'].map(n=>items.findIndex(o=>o.name===n)):f.typhoon?['ASRAAM','Paveway IV','Meteor','Kızılötesi kamera','Meteor','Paveway IV','ASRAAM'].map(n=>items.findIndex(o=>o.name===n)):f.hornet?['AIM-9X Sidewinder','AIM-120C AMRAAM','GBU-12 Paveway','Drop tank','GBU-12 Paveway','AIM-120C AMRAAM','AIM-9X Sidewinder'].map(n=>items.findIndex(o=>o.name===n)):f.raptor?['AIM-9X Sidewinder','AIM-120C AMRAAM','GBU-32 JDAM','','GBU-32 JDAM','AIM-120C AMRAAM','AIM-9X Sidewinder'].map(n=>items.findIndex(o=>o.name===n)):f.phantom?[51,13,0,1,0,13,51]:[8,13,0,1,0,13,8];draw()}
 el('clearLoad').onclick=()=>{draft=empty();draw()}
 el('cancelLoad').onclick=()=>dialog.close()
 function apply(){
  plan=draft.slice();dialog.close()
  el('chooseLoad').textContent='Yük · '+plan.filter(i=>i>=0).length
  if(locked){reset();checkpoint(f);notify('İkmal tamamlandı')}
 }
 el('equip').onclick=apply
 el('practice').onclick=()=>{apply();startRange()}
 el('chooseLoad').onclick=()=>open(false)
 el('refill').onclick=()=>open(true)
 const bomb=el('bomb')
 const isBomb=id=>['drop','glide'].includes(items[id]?.type)
 bomb.onclick=()=>{
  sensor.toggle(!sensor.enabled)
  armList()
 }
 function armList(){
  const ids=[...new Set((f.load||[]).filter(i=>items[i]?.usable||hot()&&items[i]?.type==='air'))]
  if(!f.lightning&&!f.heavy)ids.push(gun)
  if(!ids.includes(sel)||sel===gun&&!f.rounds&&ids.length>1)sel=ids.length===1||rivals.match&&ids.length?ids[0]:-1
  const count=i=>i===gun?f.rounds:f.load.filter(id=>id===i).length
  const choices=ids.filter(i=>!missileMenu||['air','dart'].includes(items[i].type))
  el('ammoTitle').textContent=missileMenu?'FÜZELER':'YÜK SEÇİMİ'
  el('ammoList').innerHTML=choices.map(i=>'<button data-id="'+i+'" aria-pressed="'+(i===sel)+'">'+items[i].name+' × '+count(i)+'</button>').join('')||(missileMenu?'Füze kalmadı':'Kullanılabilir yük yok')
  el('missiles').hidden=mute()||f.onGround||!f.plan.some(id=>items[id]?.type==='dart'||hot()&&items[id]?.type==='air')
  arm.textContent=load=sel===-1?'Yük seç':(sel===gun?'Top':items[sel].name.split(' ')[0])+' · '+count(sel)
  arm.hidden=mute()
  el('ordnance').hidden=arm.hidden
  arm.disabled=!!active&&items[sel]?.type!=='air'||sel!==-1&&!count(sel)
  refreshLamp()
 }
 el('ammoList').onclick=e=>{const b=e.target.closest('button');if(b){sel=+b.dataset.id;armList();panel.hidden=true}}
 function menu(missiles){missileMenu=missiles;panel.hidden=false;armList()}
 el('ordnance').onclick=()=>!panel.hidden&&!missileMenu?panel.hidden=true:menu(false)
 el('missiles').onclick=()=>!panel.hidden&&missileMenu?panel.hidden=true:menu(true)
 const lamp=el('readyLamp')
 function inLimits(){return Math.abs(f.roll)<=1.2}
 function destination(){
  if(sensor.enabled)return sensor.anchor
  return air.ground||(sensor.locked?sensor.anchor:null)
 }
 function canDrop(){
  if(!isBomb(sel)||!f.load?.includes(sel)||active||f.onGround||dialog.open||!inLimits())return false
  const target=destination()
  if(!target)return Math.abs(f.roll)<=1
  return inDropZone(f,target,items[sel].type==='glide')
 }
 function refreshLamp(){
  const ready=isBomb(sel)&&canDrop()
  // Missiles between players, and air-to-ground ones on a chosen point: the button says what is missing.
  if(['air','dart'].includes(items[sel]?.type)&&f.load?.includes(sel)&&(items[sel].type==='air'||air.target)){
   const s=air.state(),go=!!s?.locked&&s.inRange;lamp.classList.toggle('ok',go);arm.disabled=false;arm.classList.toggle('hot',go)
   const text=load+(!s?' · Hedefe dokun':!s.locked?' · Kilitleniyor':go?' · ATEŞ':s.close?' · Çok yakın':' · Menzil dışı')
   if(arm.textContent!==text)arm.textContent=text
   return
  }
  if(sel===gun){arm.disabled=!f.rounds;const text='Top · '+(f.rounds||'bitti');if(arm.textContent!==text)arm.textContent=text;arm.classList.toggle('hot',gunner.firing);lamp.classList.toggle('ok',f.rounds>0);return}
  arm.classList.remove('hot');lamp.classList.toggle('ok',ready)
  if(!isBomb(sel)){if(arm.textContent!==load)arm.textContent=load;return}
  arm.disabled=!ready
  const target=destination(),wait=target&&!ready&&!active?releaseIn(f,target,items[sel].type==='glide'):null
  const left=active&&!active.hit?Math.max(0,active.time+active.duration-f.time):0
  const text=load+(left?' · Çarpma '+Math.ceil(left)+' sn':active?'':ready?' · Bırak':!target?'':wait===null?' · Hedefe dön':wait>0?' · '+Math.ceil(wait)+' sn':Math.abs(f.roll)>1?' · Düzleş':'')
  if(arm.textContent!==text)arm.textContent=text
 }
 // A locked missile flies on its own; others can follow it at once.
 function guided(){
  const s=air.state(),id=sel,i=f.load.indexOf(id)
  if(!s){air.lockNearest();return}
  if(!s.locked){notify('Kilit bekleniyor · Burnunu hedefe çevir');return}
  if(!s.inRange){notify(s.close?'Hedef çok yakın':'Menzil dışı · Hedef '+(s.range/1000).toFixed(1).replace('.',',')+' km, menzil '+(s.env.max/1000).toFixed(1).replace('.',',')+' km');return}
  if(i<0||f.time-cool<.6)return
  cool=f.time;const start=V().copy(mounts[i].position).applyQuaternion(f.att).add(f.pos)
  f.load[i]=-1;if(f.raptor||f.kaan||f.lightning)openBay(id)
  air.fire(id,start,f.vel);callout(items[id].name==='Meteor'?'typhoon.meteor':items[id].type==='air'?radarGuided(items[id].name)?'w.fox3':'w.fox2':'rifle')
  panel.hidden=true;setRack();checkpoint(f)
 }
 // Stores leave from inside: the bay that holds them opens first.
 function openBay(id){
  if(f.lightning){if(!/AIM-9/.test(items[id].name)){if(!(f.time<f.armsUntil))f.armsFrom=f.time-.1;f.armsUntil=f.time+2.4}return}
  if(/AIM-9|BOZDOĞAN/.test(items[id].name)){f.sideUntil=f.time+2.4;f.sideOpen=Math.max(f.sideOpen||0,.45)}else{f.bayUntil=f.time+2.4;f.bayOpen=Math.max(f.bayOpen||0,.45)}
 }
 function fire(){
  if(f.onGround||dialog.open)return
  if(active&&!['air','dart'].includes(items[sel]?.type))return
  if(mute()){notify('Silahlar kapalı · Çok oyunculu menüsünden açılır');return}
  if(sel===-1){menu(false);return}
  if(sel===gun)return // held, not pressed: see trigger()
  if(isBomb(sel)&&!canDrop())return
  if(items[sel].type==='air'||items[sel].type==='dart'&&air.target){guided();return}
  const victim=rivals.armed&&!isBomb(sel)?rivals.target(sel):null
  if(!victim&&!inLimits()){notify('Kanatları düzleştir');return}
  const id=sel,i=f.load.indexOf(id)
  const start=V(0,1.8,-4).applyQuaternion(f.att).add(f.pos)
  if(i<0||(!items[id].usable&&!(hot()&&items[id].type==='air')))return
  start.copy(mounts[i].position).applyQuaternion(f.att).add(f.pos)
  fall.add(mounts[i].children[1].clone());f.load[i]=-1;fx.release();if(!isBomb(id))fx.launch(0,true)
  if(f.raptor||f.kaan)openBay(id)
  const airtime=isBomb(id)?fallTime(start.y-f.surface(start.x,start.z)):0
  const end=start.clone().addScaledVector(f.vel,airtime||1.1);end.y=f.surface(end.x,end.z)+.6
  // Freeze the visual endpoint on release, even if the camera moves.
  if(isBomb(id)){
   const target=destination()
   if(target){end.copy(target);end.y+=.6}
  }
  if(victim)end.copy(victim.pos)
  active={start,end,victim,time:f.time,id,duration:victim?clamp(start.distanceTo(end)/850,1,15):items[id].type==='dart'?1.56:airtime||2.15,att:f.att.clone()}
  if(!isBomb(id))fall.add(spark(fall.children[0]))
  if(rivals.armed)rivals.report('shot',[id,start.x,start.y,start.z,f.vel.x,f.vel.y,f.vel.z,victim?victim.id:0])
  if(f.raptor||f.kaan)callout('raptor.bay')
  else callout(items[id].type==='air'?radarGuided(items[id].name)?'fox3':'fox2':items[id].type==='dart'?'rifle':'pickle')
  fall.position.copy(start);fall.visible=true;panel.hidden=true;setRack();checkpoint(f)
 }
 arm.onclick=fire
 // The gun fires for as long as the button or the key is held.
 let finger=false,said=false
 arm.addEventListener('pointerdown',e=>{if(sel===gun){finger=true;arm.setPointerCapture?.(e.pointerId)}})
 for(const k of ['pointerup','pointercancel','lostpointercapture'])arm.addEventListener(k,()=>finger=false)
 function trigger(key){
  const on=(finger||key)&&sel===gun&&!mute()&&!dialog.open&&!f.onGround;gunner.held=on
  if(on&&!said&&f.rounds>0){said=true;callout('guns')}else if(!on)said=false
 }
 function update(cam,dt=0){
  const ground=!!f.onGround
  el('missiles').hidden=mute()||ground||!f.plan?.some(id=>items[id]?.type==='dart'||hot()&&items[id]?.type==='air')
  el('ordnance').hidden=mute()||ground

  arm.hidden=el('ordnance').hidden||sel===-1
  if(ground)panel.hidden=true
  el('refill').hidden=!service()||f.training
  const shot=active
  if(shot){
   const {start,end,time,duration,att}=shot
   const t=f.time-time,u=clamp(t/duration)
   if(shot.victim&&!shot.hit)end.copy(shot.victim.pos)
   fall.position.lerpVectors(start,end,u);fall.position.y=start.y+(end.y-start.y)*u*u
   if(shot.victim)point(fall,start,end)
   else{fall.quaternion.copy(att);fall.rotateX(-u*1.23)}
   if(!shot.hit){if(seen.shot!==shot){seen.shot=shot;last.copy(start);seen.done=undefined}seen.id=shot.id;seen.pos.copy(fall.position);if(dt)seen.vel.subVectors(fall.position,last).divideScalar(dt);last.copy(fall.position);seen.target=isBomb(shot.id)?{pos:end}:null}
   if(t>=duration&&!shot.hit){
    seen.done=f.time;seen.pos.copy(end)
    shot.hit=true;fall.visible=false;impact(shot)
    if(rivals.armed)rivals.report('blast',[shot.id,end.x,end.y,end.z,shot.victim?shot.victim.id:0])
   }
   if(t>=duration+2){active=null;fall.clear();armList()}
  }
  const now=[rivals.active,rivals.armed].join()
  if(now!==hotness){
   hotness=now
   if(rivals.armed&&!rivals.match&&!f.training&&f.load?.every(i=>i<0)&&plan.every(i=>i<0)){f.plan=fighter();f.load=f.plan.slice();setRack();notify('Hava-hava füzeleri takıldı')}
   armList()
  }
  for(const s of [...foreign]){
   const u=(f.time-s.time)/s.duration
   if(u>=1||u<0){scene.remove(s.o);foreign.delete(s);continue}
   if(s.who)s.end.copy(s.who.pos)
   s.o.position.lerpVectors(s.start,s.end,u);if(!s.who)s.o.position.y=s.start.y+(s.end.y-s.start.y)*u*u
   point(s.o,s.start,s.end)
  }
  for(const fx of effects)if(fx.explosion.visible)animateEffect(fx)
  // In the infrared view the camera stays on the locked aircraft.
  const locked=air.target;if(sensor.enabled&&locked?.target.id){if(!sensor.locked)sensor.focus(locked.target.pos);sensor.anchor.copy(locked.target.pos)}
  let visible=sensor.update(cam);if(air.update(dt))visible=true
  gunner.aim(cam,sel===gun&&!ground&&!visible&&!f.crash)
  refreshLamp()
  return visible
 }
 return {decoy,rearm(){f.load=f.plan.slice();f.rounds=profile.gun.rounds;setRack()},set onCallout(fn){callout=fn},get thermal(){return sensor.thermal},focus:sensor.focus,track(point){if(sensor.enabled)sensor.anchor.copy(point)},menu,reset,update,training,fire,camera:sensor.toggle,atApron,get ir(){return sensor.enabled},
  get grip(){return sensor.enabled||air.filming},orbit:(x,y)=>(air.filming?air:sensor).orbit(x,y),closer:d=>(air.filming?air:sensor).closer(d),
  tap:(x,y,coarse)=>{if(!air.filming&&!air.tap(x,y,coarse)&&sensor.enabled)sensor.tap(x,y)},
  trigger,hush(){finger=false;gunner.held=false;fx.gun(false)},fly:air.fly,shoot:gunner.fly,chase:()=>air.chase(),lock:()=>air.lockNearest(),get threats(){return air.threats},air}
}
