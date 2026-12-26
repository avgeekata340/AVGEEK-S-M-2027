import {multiplayer} from './multiplayer.js'
import {countermeasures} from './tedbir.js'
import {items} from './stores.js'
import {campaign} from './campaign.js'
import {payload} from './payload.js'
import {displaySmoke} from './smoke.js'
import {radio} from './radio.js'
import {checkpoint,lastFlight,restore,departure} from './departure.js'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import {hangar} from './fleet.js'
import {model} from './models.js'
import {phantomFrame} from './phantom.js'
import {vapor,tyreSmoke} from './vapor.js'
import {cockpit} from './cockpit.js'
import {preferences} from './preferences.js'
import {chart} from './chart.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {textures,world,asset} from './world.js'
import {airframe} from './airframe.js'
import {cameras} from './cameras.js'
import {engineSound} from './sound.js'
import {Flight,kts,feet} from './flight.js'
import {clamp} from './geo.js'
import {controls} from './keys.js'
import {day,advance,clock} from './daylight.js'
const el=id=>document.getElementById(id)
const set=(id,v)=>{const e=el(id);if(e.textContent!==String(v))e.textContent=v}
const press=(e,b)=>{if(e.getAttribute('aria-pressed')!==String(b))e.setAttribute('aria-pressed',b)}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
async function init(profile){
 const canvas=el('sim'),hud=el('hud')
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const prefs=preferences(el,touch)
 r.shadowMap.enabled=prefs.shadow;r.shadowMap.type=T.PCFSoftShadowMap
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,innerWidth/innerHeight,.4,98000)
 const f=new Flight(),keys=new Set(),field=el('field'),dest=el('destination')
 let mode='runway',running=false,paused=false,hidden=false,hold=false,x=0,y=0
 f.phantom=!!profile.phantom;f.raptor=!!profile.raptor
 const fingers=new Map()
 const {action}=controls(el,clear)
 const navigation=chart(el,f,clear)
 el('mapPrefs').onclick=()=>el('preferences').click();el('mapPrefs').disabled=true
 el('prefKeys').onclick=()=>{el('prefDialog').close();el('settings').click()}
 navigation.open()
 const [t,studio,{scene:jet},mobileData,canopy]=await Promise.all([textures(r),
  new EXRLoader().loadAsync(globalThis.packedFlight?.['studio.exr']||'studio.exr'),
  profile.build?{scene:profile.build()}:model(profile.file,x=>{el('bar').value=x*85}).then(data=>new GLTFLoader().parseAsync(data,'')),
  touch&&!f.phantom&&!profile.build?fetch(asset('mobile.bin')).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null,
  (f.phantom||f.raptor)?model('chute').then(data=>new GLTFLoader().parseAsync(data,'')).then(g=>g.scene):null])
 set('msg','Pist ve uçuş sistemleri hazırlanıyor…');el('bar').value=90
 await new Promise(ok=>setTimeout(ok,30))
 scene.add(cam)
 f.surface=t.ground;f.reset()
 studio.mapping=T.EquirectangularReflectionMapping
 const panel3D=cockpit(cam,profile)
 const env=world(scene,r,t,prefs),ac=(profile.frame||(f.phantom?phantomFrame:airframe))(scene,jet,studio,profile,mobileData,canopy),cams=cameras(cam,(x,z)=>f.training?0:t.ground(x,z),prefs,profile)
 const mist=vapor(scene,ac.root,profile.wing,prefs),rubber=tyreSmoke(scene,ac.root,profile.wheels)
 const audio=engineSound(prefs,f.phantom||f.raptor)
 const comms=radio(profile,audio,asset('telsiz.bin'),el,prefs),trail=displaySmoke(scene,profile,touch)
 let last=0,acc=0,notice='',until=0,dirty=true
 const updateRamp=departure(scene,f,el,set,msg=>notify(msg))
 f.paved=t.paved
 let savedAt=-10
 const resume=el('resumeLast')
 resume.onclick=()=>{
  const save=lastFlight(f.raptor?'raptor':f.phantom)
  if(!save)return
  restore(f,save);f.surface=f.training?()=>0:t.ground;if(!f.training)env.prime(f.pos);shield.resume();stores.reset(true);mode=f.mode;trail.reset();comms.reset(f,true)
  field.value=f.departure||'';dest.value=f.hasRoute?f.target.key:''
  el('launchMode').querySelector('[data-start="'+(mode==='apron'?'apron':'runway')+'"]').click()
  el('mapDialog').close();navigation.reset();view(0);acc=0;until=0;start(false)
 }
 addEventListener('pagehide',()=>{if(running)saveFree(f)})
 const panel=el('tray'),stick=el('stick'),buttons=[...el('cams').children]
 el('showMap').onclick=()=>storyMode.active?el('leave').click():navigation.open(false,true)
 function liveMap(){if(f.training||storyMode.active)return;comms.pause();audio.quiet();navigation.open(true)}
 el('mapLive').onclick=liveMap
 el('mapDialog').addEventListener('close',()=>{
  if(!running&&!panel.hidden){
   el('launchMode').querySelector('[data-start="'+(f.mode==='apron'?'apron':'runway')+'"]').click()
   field.value=f.departure;dest.value=f.hasRoute?f.target.key:'';navigation.sync()}
  if(running&&!storyMode.active)comms.resume()
  last=0
 })
 const notify=s=>{notice=s;until=f.time+2.25}
 // Only the mobile fast preset adapts resolution after sustained frame pressure.
 const storyMode=campaign(scene,f,el,audio,prefs,notify,(m,cb)=>stores.prepare(m,cb),()=>{
  el('mapDialog').close('launch');start(true,false)
 },()=>{stop(true);panel.hidden=true},()=>{
  storyMode.clear();stores.camera(false);el('flightui').hidden=true;panel.hidden=true;paused=false
  navigation.open();resume.hidden=!lastFlight(f.raptor?'raptor':f.phantom)
 })
 function saveFree(f){if(!storyMode.active)checkpoint(f)}
 const multi=multiplayer(scene,cam,f,el,{studio,touch,notify,clear,flying:()=>(running||paused)&&!f.crash&&!f.training&&!storyMode.active,frozen:()=>!running||document.hidden||el('mapDialog').open||el('loadout').open,allowed:()=>!storyMode.active})
 navigation.follow(()=>multi.pilots,()=>stores?.threats||[])
 let stores=null
 const shield=countermeasures(scene,ac.root,f,profile,{notify,say:k=>comms.call(k),share:(k,p,v,ok)=>multi.countermeasure(k,p,v,ok),dropped:(k,spark)=>stores?.decoy(k,spark)})
 multi.guard(shield)
 stores=payload(scene,ac.root,f,el,notify,clear,()=>{
  el('mapDialog').close('launch');start(true,true)
 },saveFree,storyMode,multi,{audio,cam})
 stores.onCallout=k=>comms.call(k)
 storyMode.connect(stores);el("openCareer").disabled=f.raptor
 if(f.raptor)el("openCareer").title="F-22 için Story Mode henüz yok"
 el('chooseLoad').disabled=false
 const quality=el('quality')
 if(touch)quality.value='fast'
 // Six levels: [largest pixel ratio, pixel budget, density, scenery reach].
 const profiles=touch?{min:[1,250000,.5,.55],low:[1.2,420000,.72,.72],fast:[1.45,640000,1,.9],balanced:[2.28,1580000,1.34,1],sharp:[3.25,2960000,1.85,1],ultra:[3.6,4300000,2.4,1.2]}:
  {min:[.62,560000,.62,.55],low:[.8,950000,.8,.75],fast:[1,1450000,1,.9],balanced:[1.8,3140000,1.26,1],sharp:[2.6,5800000,1.75,1],ultra:[3.4,9400000,2.3,1.25]}
 try{
  const cached=localStorage.getItem('bozkir-display')
  if(Object.hasOwn(profiles,cached))quality.value=cached
 }catch{}
 let scale=1,slow=0,quick=0,lit=1
 let count=0,elapsed=0,average=0
 quality.onchange=()=>{
  try{localStorage.setItem('bozkir-display',quality.value)}catch{}
  count=elapsed=average=slow=quick=0;scale=1;size()
 }
 function size(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const [limit,budget,density,reach]=profiles[quality.value]
  // Downsample once at presentation. No temporal accumulation or speed-based scaling.
  const target=devicePixelRatio*density
  prefs.level=Object.keys(profiles).indexOf(quality.value);prefs.fast=prefs.level<3;prefs.reach=reach
  const shade=prefs.shadow&&prefs.level>1
  const ratio=scale*Math.min(target*prefs.sharpness,limit*prefs.sharpness,Math.sqrt(budget*prefs.sharpness**2/(innerWidth*innerHeight)))
  if(r.shadowMap.enabled!==shade){r.shadowMap.enabled=shade;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
  ac.reflections(prefs.reflection*lit);multi.reflections(prefs.reflection*lit)
  r.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  set('fps',canvas.width+' × '+canvas.height)
  hud.hidden=true;dirty=true
 }
 function view(i){
  if(i===1&&running)notify("Sürükle · İki parmakla veya tekerlekle yakınlaştır")
  stores.camera(false);cams.change(i);buttons.forEach((b,n)=>press(b,n===i))
  document.body.classList.toggle('interior',i===1)
  dirty=true
 }
 function ui(v){hidden=v;document.body.classList.toggle('min',v);el('fade').hidden=v}
 function release(){x=y=0;el('nub').style.transform=''}
 function clear(){release();fingers.clear();hold=false;keys.clear()}
 function start(fresh,range=f.training){
  if(fresh){
   if(!storyMode.active&&!range&&!field.value&&!dest.value)return
   mode=field.value?el('launchMode').value:'landing'
   f.surface=range?()=>0:t.ground
   if(storyMode.active){mode='landing';f.reset(mode,'LTAG-05')}else if(range){
    mode='landing';f.reset(mode,'LTAG-05')
    f.training=true;f.hasRoute=false;f.pos.set(0,490,0);f.vel.set(0,0,-146)
    f.frame.identity();f.aoa=.055;f.orient();f.agl=490;f.gearDown=false;f.gear=0;f.power=f.spool=.43
   }else f.reset(mode,field.value||dest.value,dest.value||null)
   if(!f.training)env.prime(f.pos)
   // Full dispensers for every new flight, whatever the last one used up.
   shield.reset();stores.reset()
   f.departure=field.value
   trail.reset();comms.reset(f)
   if(storyMode.active)storyMode.begin()
   navigation.reset();view(0);until=0;acc=0;multi.begin()
  }
  savedAt=f.time-5;updateRamp();clear();running=true;paused=false;last=0;dirty=true;count=elapsed=average=0
  panel.hidden=true;el('flightui').hidden=false;document.activeElement?.blur()
  try{audio.start()}catch{set('audio','Ses yok')}
  if(!storyMode.active)comms.resume()
 }
 function stop(end=false){
  if(!running)return
  if(el('mapDialog').open)el('mapDialog').close()
  if(!end)saveFree(f)
  if(storyMode.active)storyMode.silence()
  running=false;paused=!end;clear();comms.pause();audio.quiet();ui(false)
  panel.hidden=false;el('flightui').hidden=true
  set('title',end?f.crash||'İniş tamamlandı':'Uçuş duraklatıldı')
  set('intro',Math.floor(f.time/60)+' dk '+Math.floor(f.time%60)+' sn   ·   '+(f.travel/1000).toFixed(2)+' km   ·   '+Math.round(f.peakSpeed)+' kt azami hız')
  const data=el('data');data.hidden=false;data.replaceChildren()
  const rows=[['En yüksek irtifa (AGL)',Math.round(f.maxAgl*feet)+' ft'],['G aralığı',f.minG.toFixed(1)+' / '+f.peak.toFixed(1)]]
  if(f.touchdown)rows.push(['İniş pisti',f.touchdown.label])
  if(f.contactId)rows.push(['Temas',Math.round(f.touchSpeed)+' kt · '+f.impact.toFixed(1)+' m/s'],['Yerde alınan yol',Math.round(f.runout)+' m'])
  for(const [key,val] of rows){const d=document.createElement('div'),b=document.createElement('b');b.textContent=val;d.append(key,b);data.append(d)}
  if(average)set('fps',Math.round(average)+' FPS')
  else set('fps',canvas.width+' × '+canvas.height)
  if(!storyMode.active)set('location',f.training?'Eğitim sahası':f.origin.label)
  el('start').hidden=end
  el('reset').hidden=false
  el('scroll').scrollTop=0
 }
 let shown='',cruise=false,strain=false,hello=false
 function extras(){
  const counts=f.flares+'/'+f.chaff
  if(counts!==shown){shown=counts;el('flare').textContent='Flare '+f.flares;el('chaff').textContent='Chaff '+f.chaff}
  if(!f.raptor)return
  if(f.phase!==0&&!hello&&!f.training){hello=true;comms.call('raptor.ready')}
  const fast=f.mach>1.02&&f.burner<.05&&!f.onGround
  if(fast&&!cruise)comms.call('raptor.cruise')
  cruise=fast||cruise&&f.mach>.98
  if(Math.abs(f.nz)>7.6&&!strain){strain=true;comms.call('raptor.g')}else if(Math.abs(f.nz)<5)strain=false
  if(ac.hang){
   const next={amraam:0,sidewinder:0,bomb:0,sdb:0},items_=[]
   // AMRAAMs move to the centre line when bombs take the outer stations
   const mixed=(f.load||[]).some(id=>/SDB|JDAM|CBU/.test(items[id]?.name||''))
   for(const id of f.load||[]){
    const name=items[id]?.name||'',kind=/AIM-9/.test(name)?'sidewinder':/AIM-120/.test(name)?'amraam':/SDB/.test(name)?'sdb':/JDAM|CBU/.test(name)?'bomb':null
    if(!kind)continue
    const spot=ac.stations?.[{sidewinder:'side',amraam:mixed?'mixed':'amraam',bomb:'jdam',sdb:'sdb'}[kind]]?.[next[kind]++]
    if(spot)items_.push([kind,spot])
   }
   ac.hang(items_)
  }
 }
 const actions={
  gear:()=>notify(f.toggleGear()),speed:()=>{f.speedbrake=!f.speedbrake},
  smoke:()=>{f.smoke=!f.smoke;press(el("smoke"),f.smoke);notify(f.smoke?(f.phase<4?"Duman motor çalışınca başlayacak":"Kanat dumanı açık"):"Kanat dumanı kapalı")},
  chute:()=>notify(f.toggleChute()),fire:()=>stores.fire(),lock:()=>stores.lock(),chase:()=>stores.chase(),flare:()=>shield.drop('flare'),chaff:()=>shield.drop('chaff'),idle:()=>{f.autoTaxi=false;f.power=0},full:()=>{f.autoTaxi=false;f.power=1},
  hide:()=>ui(!hidden),audio:()=>set('audio',audio.toggle()?'Ses kapalı':'Ses açık'),
  map:liveMap,target:liveMap,restart:()=>start(true),pause:()=>stop()
 }
 buttons.forEach((b,i)=>{b.onclick=actions['view'+i]=()=>view(i)})
 for(const id of ['gear','speed','chute','smoke','flare','chaff','pause','hide','audio'])el(id).onclick=actions[id]
 el('chatOpen').onclick=()=>multi.chat.toggle()
 el('unhide').onclick=actions.hide
 el('trial').disabled=false
 el('trial').onclick=()=>{
  field.value='';dest.value='LTAG-05'
  el('mapDialog').close('launch');start(true,false)
  notify('F-4E · İncirlik 05 · Yaklaşma testi')
 }
 el('parking').onclick=()=>{
  if(f.onGround&&f.speed<1.2&&f.phase===5){
   f.parking=!f.parking
   notify(f.parking?'Park freni çekildi':'Park freni bırakıldı')
  }
 }
 el('planStart').onclick=()=>{
  if(!field.value&&!dest.value)return
  el('mapDialog').close('launch');start(true,false)
 }
 el('start').onclick=()=>start(false)
 el('reset').onclick=()=>{field.value=f.departure;dest.value=f.hasRoute?f.target.key:'';start(true)}
 // iPhones give no page a full screen of its own; there the game runs full
 // screen from the home screen, and the button explains how.
 const ios=/iPhone|iPod/.test(navigator.userAgent),page=document.documentElement
 const expand=page.requestFullscreen||page.webkitRequestFullscreen,installed=navigator.standalone||matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches
 document.body.classList.toggle('ios',ios)
 el('full').hidden=el('prefFull').hidden=installed||!expand&&!ios
 el('full').onclick=el('prefFull').onclick=()=>{
  el('prefDialog').close()
  if(!expand){clear();el('fullDialog').showModal();return}
  const on=document.fullscreenElement||document.webkitFullscreenElement
  Promise.resolve(on?(document.exitFullscreen||document.webkitExitFullscreen).call(document):expand.call(page)).catch(()=>notify('Tam ekran kullanılamıyor'))
 }
 el('fullClose').onclick=()=>el('fullDialog').close()
 el('throttle').oninput=e=>{f.autoTaxi=false;f.power=Number(e.target.value)/100}
 addEventListener('keydown',e=>{
  if(e.target.id==='chatText')return
  if(el('multi').open||el('loadout').open||el('career').open||el('debrief').open)return
  if(el('keyDialog').open||el('prefDialog').open)return
  if(el('mapDialog').open){if(running&&['map','target'].includes(action(e.code))&&!e.repeat)el('mapDialog').close();return}
  if(!running){if(e.code==='Escape'&&paused&&!e.repeat)start(false);return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  const id=action(e.code)
  if(!id){if(e.code==='Enter'&&!e.repeat){e.preventDefault();multi.chat.open()}return}
  e.preventDefault();keys.add(e.code);if(!e.repeat)actions[id]?.()
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 function pointer(node,down,move,up){
  let id=null
  node.onpointerdown=e=>{if(id!==null)return;node.setPointerCapture(id=e.pointerId);down(e)}
  node.onpointermove=e=>{if(e.pointerId===id)move(e)}
  node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{if(e.pointerId===id){id=null;up()}}
 }
 function move(e){
  let a=stick.getBoundingClientRect(),dx=e.clientX-a.left-a.width/2,dy=e.clientY-a.top-a.height/2
  const len=Math.max(a.width*.35,Math.hypot(dx,dy))
  x=dx/len;y=dy/len
  el('nub').style.transform='translate('+x*a.width*.35+'px,'+y*a.height*.35+'px)'
 }
 pointer(stick,move,move,release)
 pointer(el('brake'),()=>hold=true,()=>{},()=>hold=false)
 // Track only touches that began on the view. Stick/throttle touches
 // never participate in a pinch, even when dragged over the image.
 const distance=(a,b)=>Math.max(12,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
 let tap=null,pinching=false
 canvas.onpointerdown=e=>{
  if(!running||fingers.size>=2)return
  pinching=stores.grip&&fingers.size>0
  tap=fingers.size?null:e
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointermove=e=>{
  const prev=fingers.get(e.pointerId)
  if(!prev)return
  if(tap&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<=(e.pointerType==='touch'?9:4))return
  tap=null
  if(pinching&&fingers.size===1)return
  if(fingers.size===2){
   const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId)
   ;(stores.grip?stores:cams).closer(1000*Math.log(distance(prev,other)/distance(e,other)))
  }else (stores.grip?stores:cams).orbit(e.clientX-prev.clientX,e.clientY-prev.clientY)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.type==='pointerup'&&tap?.pointerId===e.pointerId&&fingers.has(e.pointerId))stores.tap(e.clientX,e.clientY,e.pointerType==='touch')
  tap=null;fingers.delete(e.pointerId)
 }
 canvas.onwheel=e=>{if(running)(stores.grip?stores:cams).closer(e.deltaY)}
 function readings(){
  set('ias',Math.round(f.ias*kts));set('alt',Math.round(f.agl*feet));set('nz',f.nz.toFixed(1))
  set('clock',clock());el('clock').hidden=day.held
  set('hdg',String(Math.round(f.heading)%360||360).padStart(3,'0')+'°')
  const pct=Math.round(f.power*100);set('powerN',pct+'%');el('throttle').value=pct
  el('power').classList.toggle('hot',f.burner>.05);set('ab',f.burner>.05?'A/B':'GAZ')
  el('parking').hidden=!f.phantom||!f.onGround||f.phase!==5||f.speed>=1.2
  press(el('parking'),f.parking)
  press(el('smoke'),f.smoke);press(el('gear'),f.gearDown);press(el('speed'),f.speedbrake);press(el('chute'),f.deployed);press(el('brake'),hold||key('brake'))
  set('gear',f.gear>.01&&f.gear<.99?'Takım…':'Takım')
  const story=f.time<until?notice:'';set('story',story);el('story').hidden=!story
 }
 const key=id=>{for(const code of keys)if(action(code)===id)return 1;return 0}
 const step=1/120
 function tick(now){
  const dt=last?Math.min(.20,Math.max(0,(now-last)/1000)):0
  if(running&&last&&now>last){
   elapsed+=now-last;count++
   if(elapsed>=1000){
    average=count*1000/elapsed;elapsed=count=0
    if((touch?prefs.level<4:prefs.level<3)&&!document.hidden&&!el('mapDialog').open){
     slow=average<32?slow+1:0;quick=average>54?quick+1:0
     const next=clamp(scale+(slow>=2?-.12:quick>=5?.05:0),.55,1)
     if(scale!==next){scale=next;slow=quick=0;size()}
    }
   }
  }
  last=now
  // The clock also runs while the live map is open; only a pause stops it.
  day.held=f.training||storyMode.active
  if(running&&!day.held){advance(dt);if(el('mapDialog').open)navigation.hours()}
  multi.update(dt);if(running)stores.fly(dt,day.light);if(el('mapDialog').open)navigation.pilots()
  const flying=running&&!el('mapDialog').open&&!el('loadout').open
  if(flying){
   const p=clamp(y+key('up')-key('down'),-1,1)
   const u={gas:key('more')-key('less'),brake:hold||key('brake'),
    roll:clamp(x+key('right')-key('left'),-1,1)*(f.onGround||f.gear>.45?.48:.72)*prefs.sensitivity,
    pitch:p*(f.onGround?.83:(f.gearDown?.53:.7)*prefs.sensitivity),yaw:key('rudderR')-key('rudderL'),pull:p}
   // Story assist trims unattended flight while reading the mission display.
   if(storyMode.active){
    if(!u.roll)u.roll=clamp(-f.roll*.85-f.rollRate*.1-f.loadBalance*.003,-.42,.42)
    if(!u.pitch)u.pitch=clamp(-f.vel.y*.006+(1050-f.pos.y)*.00025,-.15,.15)
   }
   acc+=dt
   while(acc>=step){f.step(step,u);acc-=step}
   updateRamp();readings();if(storyMode.active)storyMode.tick();else if(!f.training){navigation.tick();comms.tick(f)}trail.update(f)
   if(!f.crash&&f.time-savedAt>=5){saveFree(f);savedAt=f.time}
  }
  if(flying||(dirty&&!el('mapDialog').open)){
   const {range,rate}=cams.update(f,dt,dirty);ac.update(f,dt,cams.mode===1,cam,canvas.height);mist.update(f,dt,cams.mode===1,day.light,cam);rubber.update(f,dt,day.light);shield.update(dt,day.light);extras()
   if(!running&&!paused&&!f.time&&cam.aspect>1.2){
    cam.fov=Math.max(touch?35:33,Math.min(50,59/cam.aspect))
    cam.setViewOffset(innerWidth,innerHeight,-Math.min(232,innerWidth*.171),0,innerWidth,innerHeight)
   }
   else if(cam.view?.enabled)cam.clearViewOffset()
   const special=stores.update(cam,flying?dt:0);multi.names();if(storyMode.active)storyMode.draw(cam);panel3D(f,cams.mode===1&&!special);env(f,f.time,cam)
   const glare=.05+.95*day.light;if(Math.abs(glare-lit)>.012){lit=glare;ac.reflections(prefs.reflection*lit);multi.reflections(prefs.reflection*lit)}
   r.render(scene,cam)
   dirty=false
   if(!running||flying&&f.phase<3)audio.quiet()
   else if(flying)audio.update(f,cams.mode,range,rate)
   if(running&&(f.crash||(f.onGround&&f.contactId&&f.speed<.55)))stop(true)
  }
  requestAnimationFrame(tick)
 }
 if(touch){
  stick.style.display='block'
  el('throttle').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);adjust(e)}
  el('throttle').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))adjust(e)}
  function adjust(e){
   const box=e.currentTarget.getBoundingClientRect()
   if(f.autoTaxi)f.autoTaxi=false
   f.power=clamp((box.bottom-e.clientY-7)/(box.height-14))
   e.currentTarget.value=Math.round(f.power*100)
   e.preventDefault()
  }
 }
 size();addEventListener('resize',size);view(3);tick(0)
 el('load').hidden=true;window.ready=true;el('mapPrefs').disabled=false;resume.hidden=!lastFlight(f.raptor?'raptor':f.phantom);set('planStart','Uçuşa başla  →');navigation.sync()
}
hangar(el,profile=>init(profile).catch(e=>{
 el('mapDialog').close();console.error(e);set('msg','Sahne yüklenemedi. WebGL 2 destekli güncel bir tarayıcıda tekrar dene.')
 el('bar').hidden=true;el('home').hidden=false
}))
