import {pressed} from './dugme.js'
import {logbook,runwayAt} from './defter.js'
import './eski.js'
import {opened} from './gl1.js'
import {cockpitSkin} from './cockpit-skin.js'
import {ambientOcclusion} from './occlusion.js'
import {effects} from './efekt.js'
import {stands} from './yer.js'
import {wrecks} from './enkaz.js'
import {forces} from './kara.js'
import {progress,summary} from './hasar.js'
import {multiplayer} from './multiplayer.js'
import {countermeasures} from './tedbir.js'
import {items} from './stores.js'
import {strips,deckAt} from './airports.js'
import {anadolu} from './gemi.js'
import {windFor,windKnots} from './traffic-control.js'
import {escort} from './escort.js'
import {cockpit as warnings,landing} from './uyari.js'
import {groundCrew} from './ekip.js'
import {tanker,orders} from './ikmal.js'
import {savas} from './savas.js'
import {missions} from './gorev.js'
import {datalink} from './veri.js'
import {airshow} from './gosteri.js'
import {payload} from './payload.js'
import {displaySmoke} from './smoke.js'
import {radio,CALLSIGNS} from './radio.js'
import {checkpoint,lastFlight,restore,departure} from './departure.js'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import {hangar} from './fleet.js'
import {ejection} from './koltuk.js'
import {warner,wingman} from './emir.js'
import {replay} from './tekrar.js'
import {tornWing} from './kanat.js'
import {model} from './models.js'
import {phantomFrame} from './phantom.js'
import {vapor,tyreSmoke} from './vapor.js'
import {water} from './deniz.js'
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
import {device,recognise,pace,profiles as levels} from './kademe.js'
import {refine,prepare,detail} from './incelt.js'
import {controls} from './keys.js'
import {gamepad} from './kol.js'
import {day,advance,clock} from './daylight.js'
const hush={} // lets go of the trigger; filled in once the weapons exist
const el=id=>document.getElementById(id)
const set=(id,v)=>{const e=el(id);if(e.textContent!==String(v))e.textContent=v}
const press=(e,b)=>{if(e.getAttribute('aria-pressed')!==String(b))e.setAttribute('aria-pressed',b)}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const kol=navigator.getGamepads?gamepad({}):{stick:{x:0,y:0,yaw:0,gas:0,brake:0},held:new Set(),fly(){}}
async function init(profile){
 const canvas=el('sim'),hud=el('hud')
 const r=new T.WebGLRenderer(opened({canvas,antialias:true,powerPreference:'high-performance'}))
 recognise(r,touch)
 const prefs=preferences(el,touch)
 r.shadowMap.enabled=prefs.shadow;r.shadowMap.type=T.PCFSoftShadowMap
 const ao=ambientOcclusion(r,touch)
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,innerWidth/innerHeight,.4,98000)
 const f=new Flight(),keys=new Set(),field=el('field'),dest=el('destination')
 let mode='runway',running=false,paused=false,hidden=false,hold=false,x=0,y=0
 f.phantom=!!profile.phantom;f.raptor=!!profile.raptor;f.typhoon=!!profile.typhoon;f.kind=profile.kind;f.lightning=!!profile.lightning;f.tanker=!!profile.tanker;f.awacs=!!profile.awacs;f.heavy=!!profile.heavy;f.hornet=!!profile.hornet;f.kaan=!!profile.kaan;f.airliner=!!profile.airliner;f.triple=!!profile.triple
 if(f.lightning)el("chute").textContent="VTOL"
 if(f.hornet)el("chute").style.display="none" // it has a hook, no braking parachute
 if(f.heavy){for(const id of ["speed","smoke","chooseLoad","ordnance","bomb","refill"])if(!f.airliner||id!=="speed"&&id!=="smoke")el(id).style.display="none"}
 // The airliner carries no countermeasures: its buttons are those of the flight deck.
 if(f.airliner){for(const id of ["uavCall","tankerCall"])el(id).style.display="none";el("speed").textContent="Spoiler";el("smoke").textContent="Ters itki";el("flare").textContent="Trim ▲";el("chaff").textContent="Trim ▼";el("gearBar").prepend(el("flare"),el("chaff"));document.body.classList.add("yolcu")}
 const fingers=new Map()
 const {action,key:keyName}=controls(el,clear,f.lightning,f.heavy,f.airliner)
 const navigation=chart(el,f,clear)
 el('mapPrefs').onclick=()=>el('preferences').click();el('mapPrefs').disabled=true
 el('prefKeys').onclick=()=>{el('prefDialog').close();el('settings').click()}
 navigation.open()
 const [t,studio,{scene:jet},mobileData,canopy]=await Promise.all([textures(r),
  new EXRLoader().loadAsync(globalThis.packedFlight?.['studio.exr']||'studio.exr'),
  profile.build?{scene:profile.build()}:model(profile.file,x=>{el('bar').value=x*85}).then(data=>new GLTFLoader().parseAsync(data,'')),
  touch&&!f.phantom&&!f.heavy&&!f.hornet&&!f.kaan&&!profile.build?fetch(asset('mobile.bin')).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null,
  f.kind&&!f.lightning&&!f.heavy&&!f.hornet?model('chute').then(data=>new GLTFLoader().parseAsync(data,'')).then(g=>g.scene):null])
 set('msg','Pist ve uçuş sistemleri hazırlanıyor…');el('bar').value=90
 await new Promise(ok=>setTimeout(ok,30))
 scene.add(cam)
 // The ground, or the flight deck of the ship.
 const floor=(x,z)=>{spot_.x=x;spot_.z=z;const d=deckAt(spot_);return d===null?t.ground(x,z):d},spot_={x:0,z:0};floor.msl=0
 f.surface=floor;f.reset()
 studio.mapping=T.EquirectangularReflectionMapping
 const panel3D=cockpit(cam,profile)
 const env=world(scene,r,t,prefs),ac=(profile.frame||(f.phantom?phantomFrame:airframe))(scene,jet,studio,profile,mobileData,canopy),cams=cameras(cam,(x,z)=>f.training?0:floor(x,z),prefs,profile)
 const skin=cockpitSkin(ac.root,profile,cam)
 // The F-16 is the heaviest model; its light twin comes in after the start.
 if(ac.far&&!mobileData)fetch(asset('mobile.bin')).then(r=>r.ok?r.arrayBuffer():null).then(d=>d&&ac.far(d)).catch(()=>{}).finally(()=>refine(ac.root,profile.file||'f'+profile.kind))
 else refine(ac.root,profile.file||'f'+profile.kind)
 const mist=vapor(scene,ac.root,profile.wing,prefs),rubber=tyreSmoke(scene,ac.root,profile.wheels)
 const audio=engineSound(prefs,!!f.kind,f.heavy);day.onThunder=d=>{if(running&&!paused)audio.thunder(d)}
 const comms=radio(profile,audio,asset('telsiz.bin'),el,prefs),trail=displaySmoke(scene,profile,touch)
 // The landing light: a real beam on computers, so tarmac, markings, trees and
 // walls ahead come out of the dark. It is always there and only dims.
 const beam=touch?null:new T.SpotLight(0xfff1d8,0,900,.2,.85,1);if(beam){beam.castShadow=false;scene.add(beam,beam.target)}
 function lamps(){if(!beam)return;beam.visible=prefs.level>2
  const on=beam.visible&&f.phase!==0&&f.gearDown&&!f.crash&&ac.root.visible?f.gear*Math.max(0,1-f.agl/320)*day.night:0;beam.intensity=on<.01?0:1500*on
  beam.position.set(...(profile.lamp||[0,1.1,-4.2])).applyQuaternion(f.att).add(f.pos);beam.target.position.set(0,-3.2,-104).applyQuaternion(f.att).add(f.pos)}
 const fx=effects(audio),wreck=wrecks({scene,surface:(x,z)=>f.surface(x,z),solid:t.solids.hit,fx,touch,ear:()=>cam.position})
 let last=0,acc=0,notice='',until=0,dirty=true
 const updateRamp=departure(scene,f,el,set,msg=>notify(msg))
 f.paved=t.paved
 let savedAt=-10
 const resume=el('resumeLast')
 resume.onclick=()=>{
  const save=lastFlight(f)
  if(!save)return
  gorev.leave()
  restore(f,save);f.surface=f.training?()=>0:floor;if(f.training)gorev.range();else env.prime(f.pos);shield.resume();stores.reset(true);mode=f.mode;trail.reset();comms.reset(f,true)
  field.value=f.departure||'';dest.value=f.hasRoute?f.target.key:''
  el('launchMode').querySelector('[data-start="'+(mode==='apron'?'apron':'runway')+'"]').click()
  el('mapDialog').close();navigation.reset();view(0);acc=0;until=0;start(false)
 }
 addEventListener('pagehide',()=>{if(running)saveFree(f)})
 const panel=el('tray'),stick=el('stick'),buttons=[...el('cams').children]
 el('showMap').onclick=()=>{if(war.active)war.quit();else{gorev.leave();navigation.open(false,true)}}
 function liveMap(){if(f.training||war.out)return;comms.pause();audio.quiet();navigation.open(true)}
 el('mapLive').onclick=liveMap
 el('mapDialog').addEventListener('close',()=>{
  if(!running&&!panel.hidden){
   el('launchMode').querySelector('[data-start="'+(f.mode==='apron'?'apron':'runway')+'"]').click()
   field.value=f.departure;dest.value=f.hasRoute?f.target.key:'';navigation.sync()}
  if(running)comms.resume()
  last=0
 })
 const notify=s=>{notice=s;until=f.time+2.25}
 function saveFree(f){if(!war.active&&!gorev.active)checkpoint(f)}
 const multi=multiplayer(scene,cam,f,el,{studio,touch,notify,clear,flying:()=>(running||paused)&&!f.crash&&!f.training,frozen:()=>!running||document.hidden||el('mapDialog').open||el('loadout').open})
 const army=forces({scene,cam,f,wreck,speak:(...a)=>multi.speak(...a),touch})
 const war=savas({cam,f,el,multi,army,ground:(x,z)=>t.ground(x,z),notify,clear,flying:()=>running&&!document.hidden&&!el('mapDialog').open,
  launch:()=>{if(running)saveFree(f);start(true,false)},
  leave:()=>{running=true;stop(true);stores.camera(false);panel.hidden=true;paused=false;ac.root.visible=true;navigation.open();resume.hidden=!lastFlight(f)}})
 const gorev=missions({speak:text=>orders(text,audio,prefs),f,el,multi,army,notify,cams,touch,key:keyName,pad:()=>document.body.classList.contains('pad'),launch:()=>{el('mapDialog').close('launch');start(true,false)},train:()=>{gorev.leave();el('mapDialog').close('launch');start(true,true)},finish:()=>stop(true)})
 navigation.follow(()=>multi.pilots,()=>stores?.threats||[])
 let stores=null
 const shield=countermeasures(scene,ac.root,f,profile,{notify,say:k=>comms.call(k),fx,touch,glow:wreck.glow,share:(k,p,v,ok)=>{const at=p.clone(),go=v.clone();film.mark(()=>shield.remote(k,at.clone(),go.clone()));multi.countermeasure(k,p,v,ok)},dropped:(k,spark)=>stores?.decoy(k,spark)})
 multi.guard(shield)
 stores=payload(scene,ac.root,f,el,notify,clear,()=>{
  el('mapDialog').close('launch');start(true,true)
 },saveFree,multi,{audio,cam,fx,wreck,profile,solid:t.solids.hit})
 hush.run=()=>stores.hush()
 stores.onCallout=k=>comms.call(k)
 const support=escort({scene,f,profile,refueller:()=>asena,el,multi,air:stores.air,notify,cams,audio,prefs});multi.support=support
 const alerts=warnings({f,el,comms,notify})
 const asena=tanker({cam,studio,scene,f,el,ac,notify,audio,prefs,touch,cams,multi});multi.tanker=asena;if(f.tanker)asena.crew=()=>comms.call('asena.contact')
 const veri=datalink({f,el,scene,studio,touch,cam,multi,notify,comms,audio,prefs,linked:()=>!!stores&&(gorev.active&&gorev.armed||war.active)})
 const gala=airshow({scene,f,el,audio,touch,notify,speak:text=>orders(text,audio,prefs)});gala.flares=()=>{f.flares=Math.max(f.flares,4);shield.drop('flare')}
 // Ground crew, truck and marshaller around the parked aircraft.
 // Slow on the ground nobody wrecks an aircraft on a wall: it stops, and stands
 // a few metres back with room to turn. The taxi line itself is always clear.
 const steps=[]
 function bumped(){
  const slow=f.onGround&&f.speed<18,h=f.heading*Math.PI/180
  // On the ship nobody rolls over the side by mistake: the net along the deck holds.
  const brink=slow&&f.sea&&!f.boost&&f.speed<14&&(!f.autoTaxi||!f.taxi)&&[-1,1].some(k=>deckAt({x:f.pos.x+Math.sin(h)*3.4*k,z:f.pos.z-Math.cos(h)*3.4*k})===null)
  const met=t.solids.update(f,profile.wing.tip[0]+(slow?-.6:.2))||brink
  if(!slow){steps.length=0;if(met)f.crash='Binaya çarptın';return}
  if(!met||f.autoTaxi&&f.taxi){const e=steps.at(-1);if(!met&&(!e||e.pos.distanceToSquared(f.pos)>1)){if(e&&e.pos.distanceTo(f.pos)>60)steps.length=0;steps.push({pos:f.pos.clone(),frame:f.frame.clone()});if(steps.length>14)steps.shift()}return}
  const e=steps[Math.max(0,steps.length-9)];if(e){f.pos.copy(e.pos);f.frame.copy(e.frame);steps.length=Math.max(1,steps.length-8)}
  f.vel.set(0,0,0);f.speed=0;f.power=0;f.orient();t.solids.reset(f);notify(brink?'Güvertenin kenarı · Yana dönüp devam et':'Önün kapalı · Yana dönüp devam et')
 }
 const crewmen=groundCrew({scene,f,touch,notify})
 const seats=stands({f,multi,notify,moved:()=>{crewmen.clear();cams.reset?.()}}),ship=anadolu({scene,f,t,ac,touch,floor,shine:wreck.deck}),surf=water({scene,r,t,cam,mobile:touch})
 // Explosions are noted so that the replay shows them again.
 const film=replay({f,el,scene,studio,touch,cam,cams,canvas,others:()=>multi.pilots,missiles:()=>stores?.air.all||[]}),{fireball,down}=wreck
 wreck.fireball=(p,v,...more)=>{const at=p.clone(),go=v.clone();film.mark(()=>fireball(at,go,...more));return fireball(p,v,...more)}
 wreck.down=(o,k)=>{const at=k.pos.clone(),go=k.vel.clone();film.mark(()=>fireball(at,go,1.6));return down(o,k)}
 el('replay').onclick=()=>{if(!film.open(()=>{panel.hidden=false;ac.root.visible=!f.crash;dirty=true}))return;panel.hidden=true}
 const rwr=warner({f,el,multi,crew:()=>multi.bots,threats:()=>stores.threats||[],audio}),wing=wingman({f,el,multi,crew:()=>multi.bots,notify,audio,prefs})
war.arm(stores.air);gorev.arm(stores.air,()=>stores.rearm(),asena,veri,gala);el('openGorev').disabled=false;el('openCareer').disabled=false
 el('chooseLoad').disabled=false
 const quality=el('quality')
 const profiles=levels[device.kind];quality.value=device.start;el('deviceKind').textContent=device.label+' ayarı'
 try{
  const cached=localStorage.getItem('bozkir-display')
  if(Object.hasOwn(profiles,cached))quality.value=cached
 }catch{}
 let lit=1
 const speed=pace()
 let count=0,elapsed=0,average=0
 quality.onchange=()=>{
  try{localStorage.setItem('bozkir-display',quality.value)}catch{}
  count=elapsed=average=0;speed.reset();size()
 }
 function size(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const [limit,budget,density,reach]=profiles[quality.value]
  const target=devicePixelRatio*density
  detail.px=[1.2,1.1,1,.8,.65,.5][Object.keys(profiles).indexOf(quality.value)]??.8
  prefs.level=Object.keys(profiles).indexOf(quality.value);prefs.fast=prefs.level<3;prefs.reach=reach
  const shade=prefs.shadow&&prefs.level>1
  const native=Math.min(target,limit,Math.sqrt(budget/(innerWidth*innerHeight)))
  // Preserve up to one render pixel per CSS pixel within the chosen PC budget.
  const ratio=prefs.sharpness*(touch?native*speed.scale:Math.max(native*speed.scale,Math.min(native,1)))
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
 function clear(){release();fingers.clear();hold=false;keys.clear();hush.run?.()}
 function start(fresh,range=f.training){
  if(fresh){
   if(!war.active&&!gorev.active&&!range&&!field.value&&!dest.value)return
   if(!range)gorev.endRange(war.active||gorev.active)
   mode=field.value?el('launchMode').value:'landing'
   f.surface=range?()=>0:floor
   if(war.active){mode='runway';war.place()}else if(gorev.active){mode='runway';f.surface=floor;gorev.place()}else if(range){
    mode='landing';f.reset(mode,'LTAG-05')
    f.training=true;f.hasRoute=false;f.pos.set(0,490,0);f.vel.set(0,0,-146)
    gorev.range();f.frame.identity();f.aoa=.055;f.orient();f.agl=490;f.gearDown=false;f.gear=0;f.power=f.spool=.43
   }else f.reset(mode,field.value||dest.value,dest.value||null)
   if(!f.training)env.prime(f.pos)
   // Full dispensers for every new flight, whatever the last one used up.
   support.reset();asena.reset();veri.reset();rwr.reset();alerts.reset();shield.reset();stores.reset();provision()
   f.departure=war.active||gorev.active?'':field.value
   trail.reset();comms.reset(f)
   navigation.reset();view(0);until=0;acc=0;multi.begin();defter.begin()
  }
  savedAt=f.time-5;updateRamp();clear();seat.load();running=true;paused=false;last=0;dirty=true;count=elapsed=average=0
  panel.hidden=true;el('flightui').hidden=false;document.activeElement?.blur()
  try{audio.start()}catch{set('audio','Ses yok')}
  comms.resume()
 }
 function stop(end=false){
  if(!running)return
  if(el('mapDialog').open)el('mapDialog').close()
  if(!end)saveFree(f)
  running=false;paused=!end;ending=null;seat.clear();clear();comms.pause();audio.quiet();ui(false)
  panel.hidden=false;el('flightui').hidden=true
  set('title',end?f.crash||gorev.active&&gorev.verdict||'İniş tamamlandı':'Uçuş duraklatıldı')
  set('intro',Math.floor(f.time/60)+' dk '+Math.floor(f.time%60)+' sn   ·   '+(f.travel/1000).toFixed(2)+' km   ·   '+Math.round(f.peakSpeed)+' kt azami hız')
  const data=el('data');data.hidden=false;data.replaceChildren()
  const rows=[['En yüksek irtifa (AGL)',Math.round(f.maxAgl*feet)+' ft'],['G aralığı',f.minG.toFixed(1)+' / '+f.peak.toFixed(1)]]
  if(f.burns)rows.push(['Yakıt','%'+Math.ceil(100*f.fuel/f.fuelMax)+' · '+Math.round(f.fuel)+' kg'],['Rüzgâr',f.windX||f.windZ?String(wind()).padStart(3,'0')+'° · '+Math.round(Math.hypot(f.windX,f.windZ)*.6*kts)+' kt':'Sakin'])
  if(f.crash&&f.safe)rows.unshift(['Pilot','Paraşütle sağ indi'])
  if(f.touchdown)rows.push(['İniş pisti',f.touchdown.label])
  {const g=!f.crash&&landing(f);if(g)rows.unshift(['İniş notu',g.mark+' · '+g.name],['Nasıldı',g.why])}
  if(f.contactId)rows.push(['Temas',Math.round(f.touchSpeed)+' kt · '+f.impact.toFixed(1)+' m/s'],['Yerde alınan yol',Math.round(f.runout)+' m'])
  for(const [key,val] of rows){const d=document.createElement('div'),b=document.createElement('b');b.textContent=val;d.append(key,b);data.append(d)}
  if(average)set('fps',Math.round(average)+' FPS')
  else set('fps',canvas.width+' × '+canvas.height)
  set('showMapText',war.active?'Savaştan çık':'Harita');set('location',f.training?'Eğitim sahası':f.origin.label)
  el('start').hidden=end;el('replay').hidden=!film.ready()
  el('reset').hidden=war.active
  el('scroll').scrollTop=0
 }
 // Going down: the aircraft burns, breaks up and hits the ground while the
 // camera stays with it. Small mistakes on the ground end the flight at once.
 let ending=null
 const seat=ejection({scene,surface:(x,z)=>f.surface(x,z),touch,fx,light:()=>day.light}),glasses=[]
 // Out by the seat: hit in the air, with enough height for the canopy to open.
 function leave(){
  if(!/^(Vuruldun|Uçak yanarak)/.test(f.crash)||f.onGround||f.agl<35||!seat.start({body:ac.root,vel:f.vel,cockpit:profile.seat,wind:{x:f.windX,z:f.windZ}}))return false
  // The glass of the cockpit has flown off.
  const at=new T.Vector3(...profile.seat).applyQuaternion(ac.root.quaternion).add(ac.root.position),box=new T.Box3(),mid=new T.Vector3()
  ac.root.traverseVisible(o=>{if(o.isMesh&&!Array.isArray(o.material)&&o.material.transparent&&o.material.blending===T.NormalBlending&&box.setFromObject(o).getCenter(mid).distanceTo(at)<1.6)glasses.push(o)});for(const o of glasses)o.visible=false
  return true
 }
 const eye=new T.Vector3(),seen=new T.Vector3(),swing=new T.Vector3()
 function collapse(){
  const ground=f.onGround||f.agl<4;audio.quiet();fx.gun(false);stores.camera(false);ui(false);ac.root.visible=true;if(ground&&f.vel.y>-2)f.vel.y=2
  ending={t:0,skip:false,turn:Math.atan2(-f.vel.x,-f.vel.z)+.5,w:wreck.down(ac.root,{pos:ac.root.position,vel:f.vel,att:ac.root.quaternion,own:true,keep:true,ground,intact:leave()||Math.random()<.6})}
  seen.copy(ending.w.pos);f.burner=0;f.smoke=f.deployed=false;document.body.classList.add('falling')
 }
 function finale(dt){
  if(seat.on){seat.update(dt);seat.view(cam,dt);f.pos.copy(ending.w.pos);f.time+=dt;ending.t+=dt;f.agl=Math.max(5,cam.position.y-f.surface(cam.position.x,cam.position.z));f.safe=true;if(seat.done||ending.skip&&ending.t>.8)over();return}
  const {w}=ending;ending.t+=dt;ending.turn+=dt*.16;if(w.down)ending.over=(ending.over||0)+dt
  f.pos.copy(w.pos);f.time+=dt;f.agl=f.pos.y-f.surface(f.pos.x,f.pos.z)
  seen.lerp(w.pos,1-Math.exp(-dt*(w.down?3:12)));const far=w.down?74:w.pieces?58:36
  eye.set(Math.sin(ending.turn)*far,far*.3,Math.cos(ending.turn)*far).add(seen);eye.y=Math.max(eye.y,f.surface(eye.x,eye.z)+5)
  cam.position.lerp(eye,ending.t<dt*2?1:1-Math.exp(-dt*7));cam.position.y=Math.max(cam.position.y,f.surface(cam.position.x,cam.position.z)+3);cam.up.set(0,1,0);swing.copy(seen);if(cam.parent)swing.add(cam.parent.position);cam.lookAt(swing);cam.fov=46;cam.near=.6;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(ending.over>4.2||ending.t>17||ending.skip&&ending.t>.8)over()
 }
 function over(){
  ending=null;seat.clear();for(const o of glasses)o.visible=true;glasses.length=0;document.body.classList.remove('falling');ac.root.visible=false;multi.lost();if(war.active)war.bail();else stop(true)
 }
 // Wind and fuel belong to free flights: matches, missions and the training
 // field stay as they are. The runway in use always faces roughly into the wind.
 let warned_=0,filling=false
 const wind=()=>Math.round(((Math.atan2(-f.windX,f.windZ)*180/Math.PI+360)%360)/10)*10||360
 function provision(){
  warned_=0;filling=false;f.burns=gorev.fuel||!(war.active||gorev.active||f.training)
  if(!f.burns)return
  // Every drop tank brings about 1,100 kg.
  f.fuelMax+=1130*(f.load||[]).filter(i=>items[i]?.type==='tank').length;f.fuel=f.fuelMax
  if(gorev.active)return
  // Friends flying close together all meet the same still air.
  if(multi.active)return
  // The same wind that the airport reports on the radio.
  const report=windFor(f.origin),from=report*Math.PI/180,v=windKnots[report]/kts/.6
  f.windX=-Math.sin(from)*v;f.windZ=Math.cos(from)*v
  notify('Rüzgâr '+String(wind()).padStart(3,'0')+'° · '+Math.round(v*.6*kts)+' kt')
 }
 function tanks(dt){
  if(!f.burns)return
  const left=f.fuel/f.fuelMax
  if(f.onGround&&f.speed<.6&&f.power<.1&&(filling||left<.9)){
   if(!filling){filling=true;notify('Yakıt ikmali başladı')}
   f.fuel=Math.min(f.fuelMax,f.fuel+dt*f.fuelMax/20)
   if(f.fuel>=f.fuelMax){filling=false;warned_=0;notify('Yakıt tamam')}
   return
  }
  filling=false
  const say=left<=0?3:left<.1?2:left<.25?1:0
  if(say<=warned_||f.onGround)return
  warned_=say
  const near=()=>{let best=null,least=1e12;for(const r of strips){const d=(r.x-f.pos.x)**2+(r.z-f.pos.z)**2;if(d<least){least=d;best=r}}return best?' · En yakın meydan '+best.name+', '+Math.round(Math.sqrt(least)/1000)+' km':''}
  notify(['','Yakıt %25'+near(),'Yakıt çok az'+near(),'Yakıt bitti, motor durdu · Süzülerek in'][say])
 }
 const told={},LIFT={lift:1,hover:1,forward:1,land:1}
 let shown='',cruise=false,strain=false,hello=false
 function extras(){
  const counts=f.flares+'/'+f.chaff
  if(counts!==shown&&!f.airliner){shown=counts;el('flare').textContent='Flare '+f.flares;el('chaff').textContent='Chaff '+f.chaff}
  // Each aircraft reports for itself, by its own name.
  const voice=CALLSIGNS[f.kind][0],raptor=f.raptor||f.kaan?'raptor.':'typhoon.'
  if(f.phase!==0&&!hello&&!f.training){hello=true;comms.call(voice+'.ready')}
  const now={brake:!f.heavy&&(f.speedBrakeAngle||0)>6,chute:f.cord>.5,gear:f.gear>.99&&f.gearDown,lift:!!f.vtol,hover:!!f.vtol&&f.liftMode===1&&f.agl>4,forward:!!f.exiting&&!f.onGround,land:!!f.vtol&&f.liftMode===1&&f.onGround}
  for(const k in now){if(now[k]&&told[k]===false&&!f.training)comms.call((k in LIFT?'lightning.':'typhoon.')+k);told[k]=now[k]}
  // Only the Raptor and the Typhoon hold it without reheat; the others announce the crossing itself.
  const fast=f.mach>1.02&&(![2,3,8].includes(f.kind)||f.burner<.05)&&!f.onGround
  if(fast&&!cruise)comms.call(raptor+'cruise')
  cruise=fast||cruise&&f.mach>.98
  if(Math.abs(f.nz)>7.6&&!strain){strain=true;comms.call(raptor+'g')}else if(Math.abs(f.nz)<5)strain=false
  if(ac.hang){
   const next={amraam:0,sidewinder:0,bomb:0,sdb:0},items_=[]
   // AMRAAMs move to the centre line when bombs take the outer stations
   const mixed=(f.load||[]).some(id=>/SDB|JDAM|CBU/.test(items[id]?.name||''))
   for(const id of f.load||[]){
    const name=items[id]?.name||'',kind=/AIM-9|BOZDOĞAN/.test(name)?'sidewinder':/AIM-120|GÖK(DOĞAN|HAN|BORA)/.test(name)?'amraam':/SDB/.test(name)?'sdb':/JDAM|CBU|SOM|HGK|KGK|LGK|TEBER|GÖ[KZ][ÇD]E|ÇAKIR|KUZGUN|AKBABA|LAÇİN|TOLUN|NEB|SARB/.test(name)?'bomb':null
    if(!kind)continue
    const spot=ac.stations?.[{sidewinder:'side',amraam:mixed?'mixed':'amraam',bomb:'jdam',sdb:'sdb'}[kind]]?.[next[kind]++]
    if(spot||f.kaan)items_.push([kind,spot,name])
   }
   ac.hang(items_)
  }
 }
 // Smoke, warnings and repairs of a damaged aircraft, and the smoke of the others.
 const harm=el('harm'),clock_={},torn=tornWing({scene,root:ac.root,wing:profile.wing,renderer:r,surface:(x,z)=>f.surface(x,z),dust:p=>{for(let i=0;i<9;i++)wreck.dirt(p,3)}})
 function damage(dt){
  const word=progress(f,dt)
  if(word==='yandi'){f.crash='Uçak yanarak düştü'}else if(word)notify(word)
  const s=summary(f),text=s?'HASAR %'+(100-s.percent)+(s.list.length?' · '+s.list.join(' · '):''):'';harm.hidden=!s;if(harm.textContent!==text)harm.textContent=text;harm.classList.toggle('fire',!!s?.fire)
  if(s&&!f.crash){if(s.percent<92||s.fire)wreck.smoulder(clock_,f.pos,f.att,f.vel,s.fire,dt,f.harm.side);}
  for(const o of multi.pilots)if((o.hurt||o.burning)&&o.range<9000)wreck.smoulder(o.haze??={},o.pos,o.att,o.vel,o.burning,dt)
 }
 const violent=()=>!/^(Taksi hızı|Pist dışına çıktın|İrtifa|Bağlantı)/.test(f.crash)
 const actions={
  gear:()=>notify(f.toggleGear()),speed:()=>{if(f.airliner)notify(f.toggleSpoiler());else if(!f.heavy)f.speedbrake=!f.speedbrake},
  smoke:()=>{if(f.airliner)notify(f.toggleReverse());if(f.heavy)return;f.smoke=!f.smoke;press(el("smoke"),f.smoke);notify(f.smoke?(f.phase<4?"Duman motor çalışınca başlayacak":"Kanat dumanı açık"):"Kanat dumanı kapalı")},
  chute:()=>notify(f.lightning?f.toggleLift():f.toggleChute()),fire:()=>f.airliner?el('parking').onclick():stores.fire(),lock:()=>stores.lock(),chase:()=>stores.chase(),flare:()=>f.airliner?notify(f.trimBy(1)):shield.drop('flare'),probe:()=>f.awacs?veri.toggle():asena.probe(),wing:()=>wing.press(),chaff:()=>f.airliner?notify(f.trimBy(-1)):shield.drop('chaff'),idle:()=>{f.autoTaxi=false;f.power=0},full:()=>{f.autoTaxi=false;f.power=1},
  hide:()=>ui(!hidden),audio:()=>set('audio',audio.toggle()?'Ses kapalı':'Ses açık'),
  map:liveMap,target:liveMap,restart:()=>{if(!war.active)start(true)},pause:()=>stop()
 }
 buttons.forEach((b,i)=>{b.onclick=actions['view'+i]=()=>view(i)})
 for(const id of ['gear','speed','chute','smoke','flare','chaff','pause','hide','audio'])el(id).onclick=actions[id]
 el('chatOpen').onclick=()=>multi.chat.toggle()
 el('unhide').onclick=actions.hide
 el('trial').disabled=false
 el('trial').onclick=()=>{
  field.value='';dest.value='LTAG-05'
  gorev.leave();el('mapDialog').close('launch');start(true,false)
  notify('F-4E · İncirlik 05 · Yaklaşma testi')
 }
 el('parking').onclick=()=>{
  if(f.onGround&&f.speed<1.2&&f.phase===5){
   f.parking=!f.parking
   notify(f.parking?'Park freni çekildi':'Park freni bırakıldı')
  }else if(f.airliner)notify('Park freni yalnız uçak yerde dururken çekilir')
 }
 el('planStart').onclick=()=>{
  if(!field.value&&!dest.value)return
  gorev.leave();el('mapDialog').close('launch');start(true,false)
 }
 el('start').onclick=()=>start(false)
 const defter=logbook({f,el,notify,fly(o){field.value=runwayAt(o.from);dest.value=runwayAt(o.to);navigation.sync();el('planStart').onclick()}})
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
  if(el('multi').open||el('loadout').open||el('savas').open)return
  if(el('keyDialog').open||el('prefDialog').open)return
  if(el('mapDialog').open){if(running&&['map','target'].includes(action(e.code))&&!e.repeat)el('mapDialog').close();return}
  if(!running){if(e.code==='Escape'&&paused&&!e.repeat)start(false);return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(ending){if(['Space','Enter','Escape'].includes(e.code)&&!e.repeat)ending.skip=true;return}
  if(war.out){if(['ArrowRight','ArrowLeft','Space'].includes(e.code)&&!e.repeat)war.tap();return}
  const id=action(e.code)
  if(!id){if(e.code==='Enter'&&!e.repeat){e.preventDefault();multi.chat.open()}return}
  e.preventDefault();keys.add(e.code);if(!e.repeat)actions[id]?.()
 })
 kol.notify=notify
 kol.fly({flying:()=>running&&!document.querySelector('dialog[open]'),slow:()=>f.onGround&&f.power<.03,resume:()=>{if(paused)start(false)},
  skip:go=>{if(ending){if(go)ending.skip=true;return true}if(war.out){if(go)war.tap();return true}return false},
  orbit:(dx,dy)=>(stores.grip?stores:cams).orbit(dx,dy),
  act:id=>{if(id==='view')view((cams.mode+1)%buttons.length);else if(id==='map'&&el('mapDialog').open){if(running)el('mapDialog').close()}else actions[id]?.()}})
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
 // A key of the cockpit under the finger does its work; anything else is a tap at the world outside.
 function cabinKey(e){
  if(cams.mode!==1||war.out||stores.grip)return false
  const a=pressed(cam,e.clientX,e.clientY);if(!a)return false
  audio.click?.();const go=typeof a==='function'?a:actions[a]||el(a)?.onclick;go?.({currentTarget:el(typeof a==='string'?a:'')});return true
 }
 // Track only touches that began on the view. Stick/throttle touches
 // never participate in a pinch, even when dragged over the image.
 const distance=(a,b)=>Math.max(12,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
 let tap=null,pinching=false
 canvas.onpointerdown=e=>{
  if(!running||fingers.size>=2)return
  if(ending){ending.skip=true;return}
  pinching=(war.out||stores.grip)&&fingers.size>0
  tap=fingers.size?null:e
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointermove=e=>{
  const prev=fingers.get(e.pointerId)
  if(!prev){if(e.pointerType==='mouse')canvas.style.cursor=running&&cams.mode===1&&pressed(cam,e.clientX,e.clientY)?'pointer':'';return}
  if(tap&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<=(e.pointerType==='touch'?9:4))return
  tap=null
  if(pinching&&fingers.size===1)return
  if(fingers.size===2){
   const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId)
   ;(war.out?war:stores.grip?stores:cams).closer(1000*Math.log(distance(prev,other)/distance(e,other)))
  }else (war.out?war:stores.grip?stores:cams).orbit(e.clientX-prev.clientX,e.clientY-prev.clientY)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.type==='pointerup'&&tap?.pointerId===e.pointerId&&fingers.has(e.pointerId)&&!war.out&&!cabinKey(e))stores.tap(e.clientX,e.clientY,e.pointerType==='touch')
  tap=null;fingers.delete(e.pointerId)
 }
 canvas.onwheel=e=>{if(running)(war.out?war:stores.grip?stores:cams).closer(e.deltaY)}
 function readings(){
  set('ias',Math.round(f.ias*kts));set('alt',Math.round(f.agl*feet));set('nz',f.nz.toFixed(1))
  const fuel=f.burns?'Yakıt %'+Math.ceil(100*f.fuel/f.fuelMax):''
  set('clock',[day.held?'':clock(),fuel].filter(Boolean).join(' · '));el('clock').hidden=day.held&&!fuel;el('clock').classList.toggle('low',!!fuel&&f.fuel<f.fuelMax*.1);document.body.classList.toggle('yakit',!!fuel)
  set('hdg',String(Math.round(f.heading)%360||360).padStart(3,'0')+'°')
  const pct=Math.round(f.power*100);set('powerN',pct+'%');el('throttle').value=pct
  el('power').classList.toggle('hot',f.burner>.05);set('ab',f.burner>.05?'A/B':'GAZ')
  el('parking').hidden=!f.airliner&&(!f.phantom||!f.onGround||f.phase!==5||f.speed>=1.2)
  press(el('parking'),f.parking)
  press(el('smoke'),f.airliner?f.reverse:f.smoke);press(el('gear'),f.gearDown);press(el('speed'),f.speedbrake);press(el('chute'),f.lightning?f.vtol:f.deployed);press(el('brake'),hold||key('brake'))
  if(f.lightning)set('chute',f.exiting?'Geçiş':f.liftMode>0&&f.liftMode<1?'VTOL…':f.vtol?(f.power<.47?'İniş ↓':f.power>.53?'Tırman ↑':'Askıda'):'VTOL')
  if(f.heavy){set('chute','Flap '+f.flapName());press(el('chute'),f.lever>0)}
  set('gear',f.gear>.01&&f.gear<.99?'Takım…':'Takım')
  const story=f.time<until?notice:'';set('story',story);el('story').hidden=!story
 }
 const key=id=>{for(const code of keys)if(action(code)===id)return 1;return kol.held.has(id)?1:0}
 const step=1/120,flyingNow=()=>running&&!el('mapDialog').open&&!el('loadout').open
 function tick(now){
  const dt=last?Math.min(.20,Math.max(0,(now-last)/1000)):0
  if(running&&last&&now>last){
   elapsed+=now-last;count++
   if(elapsed>=1000){
    average=count*1000/elapsed;elapsed=count=0
    if(!document.hidden&&!el('mapDialog').open&&speed.step(average,prefs.level))size()
   }
  }
  last=now
  // The clock also runs while the live map is open; only a pause stops it.
  day.held=f.training
  if(running&&!day.held){advance(dt);if(el('mapDialog').open)navigation.hours()}
  const flying=flyingNow()
  fx.inside=cams.mode===1&&!ending
  if(flying){war.update(dt);gorev.update(dt)}
  multi.update(dt)
  if(film.on){
   const w=film.dt*dt,g=film.ghost,view=film.step(dt);if(film.on){
   for(const o of multi.pilots)if(!o.site&&o.root){o.root.visible=false;if(o.frame)o.frame.root.visible=false}
   ac.root.visible=true;ac.update(g,w,skin(view.own),cam,canvas.height);mist.update(g,w,view.own,day.light,cam);rubber.update(g,w,day.light);trail.update(g);shield.update(w,day.light);wreck.update(w,day.light);fx.inside=view.own;panel3D(g,view.own);env(g,g.time,cam);surf.update(g,w,day.light);surf.mirror(g,[ac.root],!view.own)
   ao.render(scene,cam,prefs.occlusion,prefs.grading,prefs.level>0?day.beams:null,prefs.nd,{time:g.time,light:day.light,sweep:false,own:view.own?6:view.range+14})}
   requestAnimationFrame(tick);return
  }
  if(war.active?flying:running)stores.fly(dt,day.light);if(el('mapDialog').open)navigation.pilots()
  if(flying){
   const p=clamp(y+kol.stick.y+key('up')-key('down'),-1,1)
   const u={gas:clamp(kol.stick.gas+key('more')-key('less'),-1,1),brake:hold||key('brake')||kol.stick.brake,
    roll:clamp(x+kol.stick.x+key('right')-key('left'),-1,1)*(f.onGround||f.gear>.45?.48:.72)*prefs.sensitivity,
    pitch:p*(f.onGround?.83:(f.gearDown?.53:.7)*prefs.sensitivity),yaw:clamp(kol.stick.yaw+key('rudderR')-key('rudderL'),-1,1),pull:p}
   acc+=dt
   while(acc>=step){f.step(step,u);acc-=step}
   film.record(dt)
   stores.trigger(key('fire'));wing.update(dt,true,()=>stores.air.target?.target.id);damage(dt);alerts.update(dt)
   if(!f.training&&!f.crash)bumped()
   updateRamp();readings();if(!f.training){navigation.tick();if(!war.active&&!gorev.active){comms.tick(f);defter.tick()}}trail.update(f)
   if(!f.crash&&f.time-savedAt>=5){saveFree(f);savedAt=f.time}
  }
  rwr.update(dt,flying&&!war.out);asena.update(flying?dt:0,flying&&!war.out);veri.update(flying?dt:0,flying&&!war.out,!war.active&&!gorev.active&&!f.training);support.update(flying?dt:0,flying&&!war.out);if(flying)seats.update(dt);crewmen.update(flying?dt:0,cam);ship.update(flying?dt:0,cam)
  if(flying||(dirty&&!el('mapDialog').open)){
   const {range,rate}=ending?{range:80,rate:0}:cams.update(f,dt,dirty);if(!ending)asena.camera(cam,dt);const fan=!ending&&gala.camera(cam,dt);if(!ending)ac.update(f,dt,skin(cams.mode===1&&!fan),cam,canvas.height);torn.update(flying?dt:0,f.harm,f.vel);torn.place();if(war.out)ac.root.visible=false;mist.update(f,dt,cams.mode===1&&!fan,day.light,cam);rubber.update(f,dt,day.light);shield.update(dt,day.light);extras();if(!ending)tanks(dt)
   if(!running&&!paused&&!f.time&&cam.aspect>1.2){
    cam.fov=Math.max(touch?35:33,Math.min(50,59/cam.aspect))
    cam.setViewOffset(innerWidth,innerHeight,-Math.min(232,innerWidth*.171),0,innerWidth,innerHeight)
   }
   else if(cam.view?.enabled)cam.clearViewOffset()
   if(running){if(!ending)stores.shoot(flying?dt:0);wreck.update(flying?dt:0,day.light)}
   if(ending)finale(dt)
   else if(running&&f.crash&&!war.out&&violent()){collapse();finale(0)}
   const special=ending?1:stores.update(cam,flying?dt:0)|war.camera(dt);if(special)skin(false);multi.names();f.others=multi.pilots;panel3D(f,cams.mode===1&&!special&&!fan);prefs.seen=ac.root.visible;lamps();day.inside=cams.mode===1&&!special&&!fan;env(f,f.time,cam);f.rain=day.weather.rain;f.wet=day.weather.wet;f.track=profile.wheels[0];surf.update(f,flying?dt:0,day.light);surf.mirror(f,[ac.root],ac.root.visible&&cams.mode!==1)
   const glare=.05+.95*day.light;if(Math.abs(glare-lit)>.012){lit=glare;ac.reflections(prefs.reflection*lit);multi.reflections(prefs.reflection*lit)}
   ao.render(scene,cam,prefs.occlusion,prefs.grading,prefs.level>0?day.beams:null,prefs.nd,{time:f.time,light:day.light,sweep:prefs.level>1&&running,own:cams.mode===1?6:cam.position.distanceTo(f.pos)+(profile.airliner?42:profile.heavy?27:14)})
   dirty=false
   if(!running||f.crash||flying&&f.phase<3)audio.quiet()
   else if(flying)audio.update(f,cams.mode,range,rate)
   if(running&&(gorev.active||gorev.drill))gorev.tick()
   if(running&&war.active)war.tick()
   else if(running&&!ending&&(f.crash||(f.onGround&&f.contactId&&f.speed<.55)))stop(true)
  }
  prepare(flying?2:6)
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
 el('load').hidden=true;window.ready=true;el('mapPrefs').disabled=false;resume.hidden=!lastFlight(f);set('planStart','Uçuşa başla  →');navigation.sync();war.ready()
}
hangar(el,profile=>init(profile).catch(e=>{
 el('mapDialog').close();console.error(e);set('msg',/WebGL/.test(e?.message)?'Bu tarayıcı 3B görüntüyü açamıyor. Donanım hızlandırmayı aç ya da başka bir tarayıcı dene.':'Sahne yüklenemedi. Sayfayı yenileyip tekrar dene.')
 el('bar').hidden=true;el('home').hidden=false
}))
