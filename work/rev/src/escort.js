import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import data from './kizilelma.glb'
import {display} from './ordnance-art.js'
import {items} from './stores.js'

const gok=items.findIndex(i=>i.name==='GÖKDOĞAN')
const groundStore=items.findIndex(i=>i.name==='AGM-65 Maverick')
export function mountPatrol(body){
 const model=new T.Group()
 body.rotation.y=Math.PI;model.add(body)
 const rails=[-1,1].map(side=>{
  const store=display(items[gok])
  store.position.set(side*2.05,-.506,1.88)
  model.add(store);return store
 })
 return {model,rails}
}
const duration=96, V=()=>new T.Vector3(), ease=T.MathUtils.smoothstep
export function escort({scene,f,profile,refueller,el,multi,air,notify,cams,audio,prefs}){
 const call=el('uavCall'),box=el('uav'),radar=el('uavRadar'),order=el('uavOrder'),track=el('uavTrack')
 const pair=[-1,1].map((side,i)=>({id:-9101-i,sideSign:side,name:'KIZILELMA '+(i+1),pos:V(),vel:V(),att:new T.Quaternion(),ground:false,stopped:false}))
 let loaded,active=false,delay=0,time=0,relay=false,progress=-1,selected=0
 // Use only an installed Turkish voice. No flight data leaves the device.
 const radio=text=>{
  const speech=globalThis.speechSynthesis
  if(!speech||!audio||audio.muted||!prefs.radio||speech.speaking)return
  const voice=speech.getVoices().find(v=>v.localService&&/^tr/i.test(v.lang))
  if(!voice)return
  const line=new SpeechSynthesisUtterance(text)
  line.voice=voice;line.lang='tr-TR';line.volume=Math.min(1,prefs.radio)*.72;line.rate=1.07
  speech.speak(line)
 }
 const watch=el('uavLook')
 let glance=0
 watch.onclick=()=>{
  glance=glance===0?-1:glance<0?1:0
  cams.glance(glance)
  watch.textContent=glance<0?'Sağa bak':glance>0?'Öne dön':'Sola bak'
 }
 const alive=()=>pair.filter(o=>o.ready&&!o.lost)
 function reset(){
  wide=0;watch.hidden=true;glance=0;watch.textContent="Sola bak";cams?.glance(0);active=relay=false;delay=time=f.formation=selected=0;progress=-1
  for(const o of pair){o.ready=o.lost=o.started=false;o.rounds=2;o.groundRounds=2;for(const store of o.rails||[])store.visible=true;if(o.model)o.model.visible=false}
  delete call.dataset.count;call.disabled=false;call.textContent='Destek UAV çağır';call.style.removeProperty('--done')
  radar.hidden=order.hidden=track.hidden=box.hidden=true;radar.setAttribute('aria-pressed','false')
 }
 reset()
 function load(){
  return loaded??=new GLTFLoader().parseAsync(data.buffer,'').then(({scene:base})=>{
   base.traverse(o=>{if(o.isMesh){o.material.side=T.DoubleSide;o.material.envMap=scene.environment}})
   for(const o of pair){Object.assign(o,mountPatrol(base.clone()));o.model.visible=false;scene.add(o.model)}
  })
 }
 call.onclick=()=>{
  if(active||f.onGround||f.crash)return
  call.disabled=active=true
  radio('Lider, iki Kızılelma yolda.')
  load().catch(()=>{loaded=null;reset();notify('KIZILELMA modeli yüklenemedi')})
  notify('İki KIZILELMA yolda · 1 dk 36 sn')
 }
 function readout(t){
  const dx=t.pos.x-f.pos.x,dz=t.pos.z-f.pos.z
  const bearing=Math.round(Math.atan2(dx,-dz)*180/Math.PI+360)%360
  return t.name+' · '+String(bearing).padStart(3,'0')+'° · '+(f.pos.distanceTo(t.pos)/1000).toFixed(1)+' km'
 }
 const contacts=()=>multi.pilots.filter(t=>t.foe&&!t.over&&!t.burning&&(t.site||!t.ground))
 function pick(){
  const list=contacts()
  return list.find(t=>t.id===air.target?.target.id)||list.find(t=>t.id===selected)||list.sort((a,b)=>a.pos.distanceToSquared(f.pos)-b.pos.distanceToSquared(f.pos))[0]
 }
 track.onclick=()=>{
  const list=contacts()
  if(air.target)return notify('Hedef değiştirmek için mevcut kilidi bırak')
  selected=list[(list.findIndex(t=>t.id===(selected||pick()?.id))+1)%list.length]?.id||0
 }
 radar.onclick=()=>{
  if(!alive().length||!multi.localSupport)return
  relay=!relay;radar.setAttribute('aria-pressed',String(relay))
  radio(relay?'Radar bizde.':'Radar sende.')
  notify(relay?'Radar devredildi · Yeni temaslar KIZILELMA üzerinden':'Uçak radarı açık')
 }
 order.onclick=()=>{
  const t=pick(),slot=t?.site?"groundRounds":"rounds",o=alive().sort((a,b)=>b[slot]-a[slot])[0]
  if(!multi.localSupport||!o||!t||delay>0||!o[slot])return
  // Use the existing game projectile and mission hit callbacks, with separate inventory.
  const id=t.site?groundStore:gok
  if(id<0)return
  const p=o.pos.clone()
  const rail=t.site?null:o.rails[2-o.rounds]
  if(rail)p.add(rail.position.clone().applyQuaternion(o.att))
  else p.y-=1
  multi.speak(o,'shot',[id,...p.toArray(),...o.vel.toArray(),t.id])
  radio("Görev alındı.");o[slot]--;if(rail)rail.visible=false;delay=6;el('weapons').hidden=true;notify(o.name+' → '+t.name)
 }
 // Allow for the UAV half-span, stores and a gap outside the leader's wing.
 const halfSpan=profile?.wing.tip[0]??(f.tanker?19.6:5.3)
 const station=Math.max(12.8,halfSpan+9.5),right=V()
 let wide=0
 const offset=V(),correction=V(),q=new T.Quaternion(),rot=new T.Euler()
 function update(dt,show){
  box.hidden=!show||f.onGround||!!f.crash
  if(f.crash&&active)reset()
  if(!active||!dt)return
  const tanker=refueller?.()
  const nearby=!f.tanker&&tanker&&tanker.state!=='off'&&tanker.state!=='wait'
  const widen=nearby?1-ease(tanker.pos.distanceTo(f.pos),160,650):0
  wide+=(widen-wide)*(1-Math.exp(-dt*(widen>wide?1.3:.42)))
  right.set(1,0,0).applyQuaternion(f.att)
  time+=dt;delay=Math.max(0,delay-dt)
  const percent=Math.min(100,Math.floor((time+1e-7)/duration*100))
  if(progress!==percent){
   progress=percent;call.style.setProperty('--done',percent+'%')
   call.textContent='UAV · %'+percent+' · '+Math.ceil(duration-time-1e-7)+' sn'
  }
  for(const o of pair){
   if(!o.model||o.lost)continue
   const s=o.sideSign,eta=s<0?90:duration,k=Math.min((time+1e-7)/eta,1),far=(1-k)**2
   // Carry the distant rendezvous in the horizontal frame, then ease into bank.
   const roll=ease(k,.68,1),a=f.att,forward=offset.set(0,0,1).applyQuaternion(a)
   q.setFromAxisAngle(correction.set(0,1,0),Math.atan2(forward.x,forward.z)).slerp(a,roll)
   if(!o.started)o.frame=q.clone()
   o.frame.slerp(q,1-Math.exp(-dt*(2.6+roll*3)))
   const drift=Math.sin(time*.67+s)
   const ripple=.017*Math.sin(time*11+s)+.009*Math.sin(time*17+2*s)
   const lag=1-Math.abs(o.frame.dot(a))
   const trail=4*ease(lag,.0003,.012)
   offset.set(s*(station+wide*17+far*830+.31*drift),(f.tanker?10:3.32)+wide*10+far*245+.3*Math.sin(time*.91+s*2)+ripple,(f.tanker?4:1.4)+wide*18+trail+far*4250+.72*Math.cos(time*.39+s)).applyQuaternion(o.frame)
   offset.y=Math.max(offset.y,f.surface(f.pos.x+offset.x,f.pos.z+offset.z)+13-f.pos.y)
   if(!o.started){o.rel=offset.clone();o.started=true}
   correction.subVectors(offset,o.rel).multiplyScalar(1-Math.exp(-dt*4))
   // On a reversal the far aircraft should not swing across the whole sky.
   if(k<.8)correction.clampLength(0,dt*(140+ease(k,.5,.8)*350))
   // Lag may pull a wingman inward during a roll. Check the actual, smoothed
   // position in the leader's frame, including the approach to the station.
   const next=offset.copy(o.rel).add(correction)
   if(next.lengthSq()<100*100){
    const gap=halfSpan+8+wide*12-s*next.dot(right)
    if(gap>0)correction.addScaledVector(right,s*gap)
   }
   o.rel.add(correction);o.pos.copy(f.pos).add(o.rel)
   o.pos.y=Math.max(o.pos.y,f.surface(o.pos.x,o.pos.z)+13)
   o.vel.copy(f.vel).addScaledVector(correction,1/dt)
   o.att.copy(o.frame).multiply(q.setFromEuler(rot.set(-far*.045+.009*drift,s*(.17*(1-k)+.009*drift),s*.08*(1-k)+.028*drift+ripple*.18)))
   if(k<.9&&o.vel.lengthSq()>1){
    const pursuit=q.setFromUnitVectors(offset.set(0,0,-1),correction.copy(o.vel).normalize())
    o.att.slerp(pursuit,1-ease(k,.6,.9))
   }
   o.model.position.copy(o.pos);o.model.quaternion.copy(o.att);o.model.visible=true
   if(!o.ready&&k>=1){o.ready=true;radio(s<0?"Lider, sol kol yerinde.":"Sağ kol yerinde.");notify(o.name+(s<0?' sol':' sağ')+' kolda')}
  }
  const live=alive(),local=multi.localSupport,rounds=live.reduce((n,o)=>n+o.rounds,0)
  watch.hidden=cams?.mode!==1||!live.length
  if(watch.hidden&&glance){cams.glance(0);glance=0;watch.textContent='Sola bak'}
  if(!live.length||!local){
   relay=false;radar.setAttribute('aria-pressed','false')
  }
  f.formation=ease(time,82,96)*(1+wide*1.5)*(live.length||time<duration?1:0)
  if(progress===100&&call.dataset.count!==String(live.length)){call.dataset.count=String(live.length);call.textContent=live.length?'KIZILELMA · '+live.length+'/2':'UAV · Bağlantı kesildi'}
  radar.hidden=order.hidden=track.hidden=!live.length||!local
  if(!radar.hidden){
   const t=pick()
   radar.textContent=relay?'Radar · UAV':'Radar · Uçak'
   track.textContent=t?readout(t):'Temas yok'
   const left=t?.site?live.reduce((n,o)=>n+o.groundRounds,0):rounds
   order.textContent='KIZILELMA · '+(t?.site?'Yer desteği':'GÖKDOĞAN')+' × '+left+(delay?' · '+Math.ceil(delay)+' sn':'')
   order.disabled=!t||!left||delay>0
  }
 }
 return {update,reset,find:id=>pair.find(o=>o.id===id&&o.ready&&!o.lost),
  contacts:player=>relay&&multi.localSupport&&alive().length?alive():[player],
  hit(id){const o=pair.find(o=>o.id===id);if(!o)return false
   if(!o.lost){o.lost=true;o.model.visible=false;notify(o.name+' kaybedildi'+(!alive().length?' · Uçak radarı açık':''))}
   return true}}
}
