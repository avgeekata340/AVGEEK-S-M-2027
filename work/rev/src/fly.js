import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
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
import {instruments} from './hud.js'
import {clamp} from './geo.js'
import {controls} from './keys.js'
const el=id=>document.getElementById(id)
const set=(id,v)=>{const e=el(id);if(e.textContent!==String(v))e.textContent=v}
const press=(e,b)=>{if(e.getAttribute('aria-pressed')!==String(b))e.setAttribute('aria-pressed',b)}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
async function init(){
 const canvas=el('sim'),hud=el('hud')
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const prefs=preferences(el,touch)
 r.shadowMap.enabled=prefs.shadow;r.shadowMap.type=T.PCFSoftShadowMap
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,innerWidth/innerHeight,.4,70000)
 const f=new Flight(),keys=new Set(),field=el('field'),dest=el('destination')
 let mode='runway',running=false,paused=false,hidden=false,hold=false,x=0,y=0
 const fingers=new Map()
 const {action}=controls(el,clear)
 const navigation=chart(el,f,clear)
 el('mapPrefs').onclick=()=>el('preferences').click();el('mapPrefs').disabled=true
 el('prefKeys').onclick=()=>{el('prefDialog').close();el('settings').click()}
 navigation.open()
 const [t,studio,{scene:jet}]=await Promise.all([textures(r),
  new EXRLoader().loadAsync(globalThis.packedFlight?.['studio.exr']||'studio.exr'),
  new GLTFLoader().loadAsync(asset('jet.glb')+(globalThis.packedFlight?'':'?v=blender-e147039a'),e=>{
  if(e.total)el('bar').value=e.loaded/e.total*85
 })])
 set('msg','Pist ve uçuş sistemleri hazırlanıyor…');el('bar').value=90
 await new Promise(ok=>setTimeout(ok,30))
 scene.add(cam)
 f.surface=t.ground;f.reset()
 studio.mapping=T.EquirectangularReflectionMapping
 const panel3D=cockpit(cam)
 const env=world(scene,r,t,prefs),ac=airframe(scene,jet,studio),cams=cameras(cam,t.ground,prefs)
 const audio=engineSound(prefs),draw=instruments(hud)
 let last=0,acc=0,notice='',until=0,dirty=true
 const panel=el('tray'),stick=el('stick'),buttons=[...el('cams').children]
 el('showMap').onclick=()=>navigation.open(false,true)
 function liveMap(){audio.quiet();navigation.open(true)}
 el('mapLive').onclick=liveMap
 el('mapDialog').addEventListener('close',()=>{
  if(!running&&!panel.hidden){field.value=f.departure;dest.value=f.hasRoute?f.target.key:'';navigation.sync()}
  last=0
 })
 const notify=s=>{notice=s;until=f.time+2.25}
 // Fixed sample grid during flight. Changing speed or orbit must never drop resolution.
 const quality=el('quality')
 const profiles=touch?{fast:[1.36,620000],balanced:[2.28,1580000],sharp:[3.25,2960000]}:
  {fast:[1,1450000],balanced:[1.8,3140000],sharp:[2.6,5800000]}
 try{
  const cached=localStorage.getItem('bozkir-display')
  if(Object.hasOwn(profiles,cached))quality.value=cached
 }catch{}
 let count=0,elapsed=0,average=0
 quality.onchange=()=>{
  try{localStorage.setItem('bozkir-display',quality.value)}catch{}
  count=elapsed=average=0;size()
 }
 function size(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const [limit,budget]=profiles[quality.value]
  // Downsample once at presentation. No temporal accumulation or speed-based scaling.
  const density=quality.value==='fast'?1:quality.value==='sharp'?(touch?1.85:1.75):(touch?1.34:1.26)
  const target=devicePixelRatio*density
  const ratio=Math.min(target*prefs.sharpness,limit*prefs.sharpness,Math.sqrt(budget*prefs.sharpness**2/(innerWidth*innerHeight)))
  if(r.shadowMap.enabled!==prefs.shadow){r.shadowMap.enabled=prefs.shadow;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}
  ac.reflections(prefs.reflection)
  r.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  set('fps',canvas.width+' × '+canvas.height)
  const d=Math.min(devicePixelRatio,2)
  hud.width=innerWidth*d;hud.height=innerHeight*d;dirty=true
 }
 function view(i){
  cams.change(i);buttons.forEach((b,n)=>press(b,n===i))
  document.body.classList.toggle('interior',i===1)
  dirty=true
 }
 function ui(v){hidden=v;document.body.classList.toggle('min',v);el('fade').hidden=v}
 function release(){x=y=0;el('nub').style.transform=''}
 function clear(){release();fingers.clear();hold=false;keys.clear()}
 function start(fresh){
  if(fresh){
   if(!field.value&&!dest.value)return
   mode=field.value?'runway':'landing'
   f.reset(mode,field.value||dest.value,dest.value||null)
   f.departure=field.value
   navigation.reset();view(0);until=0;acc=0
  }
  clear();running=true;paused=false;last=0;dirty=true;count=elapsed=average=0
  panel.hidden=true;el('flightui').hidden=false;document.activeElement?.blur()
  try{audio.start()}catch{set('audio','Ses yok')}
 }
 function stop(end=false){
  if(!running)return
  if(el('mapDialog').open)el('mapDialog').close()
  running=false;paused=!end;clear();audio.quiet();ui(false)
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
  set('location',f.origin.label)
  el('start').hidden=end
  el('reset').hidden=false
  el('scroll').scrollTop=0
 }
 const actions={
  gear:()=>notify(f.toggleGear()),speed:()=>{f.speedbrake=!f.speedbrake},
  chute:()=>notify(f.toggleChute()),idle:()=>f.power=0,full:()=>f.power=1,
  hide:()=>ui(!hidden),audio:()=>set('audio',audio.toggle()?'Ses kapalı':'Ses açık'),
  map:liveMap,target:liveMap,restart:()=>start(true),pause:()=>stop()
 }
 buttons.forEach((b,i)=>{b.onclick=actions['view'+i]=()=>view(i)})
 for(const id of ['gear','speed','chute','pause','hide','audio'])el(id).onclick=actions[id]
 el('unhide').onclick=actions.hide
 el('planStart').onclick=()=>{
  if(!field.value&&!dest.value)return
  el('mapDialog').close('launch');start(true)
 }
 el('start').onclick=()=>start(false)
 el('reset').onclick=()=>{field.value=f.departure;dest.value=f.hasRoute?f.target.key:'';start(true)}
 el('full').hidden=!document.fullscreenEnabled
 el('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Tam ekran kullanılamıyor'))}
 el('throttle').oninput=e=>f.power=Number(e.target.value)/100
 addEventListener('keydown',e=>{
  if(el('keyDialog').open||el('prefDialog').open)return
  if(el('mapDialog').open){if(running&&['map','target'].includes(action(e.code))&&!e.repeat)el('mapDialog').close();return}
  if(!running){if(e.code==='Escape'&&paused&&!e.repeat)start(false);return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  const id=action(e.code)
  if(!id)return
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
 canvas.onpointerdown=e=>{
  if(!running||fingers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointermove=e=>{
  const prev=fingers.get(e.pointerId)
  if(!prev)return
  if(fingers.size===2){
   const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId)
   cams.closer(1000*Math.log(distance(prev,other)/distance(e,other)))
  }else cams.orbit(e.clientX-prev.clientX,e.clientY-prev.clientY)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 canvas.onwheel=e=>{if(running)cams.closer(e.deltaY)}
 function readings(){
  set('ias',Math.round(f.ias*kts));set('alt',Math.round(f.agl*feet));set('nz',f.nz.toFixed(1))
  set('hdg',String(Math.round(f.heading)%360||360).padStart(3,'0')+'°')
  const pct=Math.round(f.power*100);set('powerN',pct+'%');el('throttle').value=pct
  el('power').classList.toggle('hot',f.burner>.05);set('ab',f.burner>.05?'A/B':'GAZ')
  press(el('gear'),f.gearDown);press(el('speed'),f.speedbrake);press(el('chute'),f.deployed);press(el('brake'),hold||key('brake'))
  set('gear',f.gear>.01&&f.gear<.99?'Takım…':'Takım')
  const story=f.time<until?notice:'';set('story',story);el('story').hidden=!story
 }
 const key=id=>{for(const code of keys)if(action(code)===id)return 1;return 0}
 const step=1/120
 function tick(now){
  const dt=last?Math.min(.20,Math.max(0,(now-last)/1000)):0
  if(running&&last&&now>last){
   elapsed+=now-last;count++
   if(elapsed>=1000){average=count*1000/elapsed;elapsed=count=0}
  }
  last=now
  const flying=running&&!el('mapDialog').open
  if(flying){
   const p=clamp(y+key('up')-key('down'),-1,1)
   const u={gas:key('more')-key('less'),brake:hold||key('brake'),
    roll:clamp(x+key('right')-key('left'),-1,1)*.48*prefs.sensitivity,
    pitch:p*(f.onGround?.83:(f.gearDown?.53:.44)*prefs.sensitivity),yaw:key('rudderR')-key('rudderL')}
   acc+=dt
   while(acc>=step){f.step(step,u);acc-=step}
   readings();navigation.tick()
  }
  if(flying||dirty){
   const {range,rate}=cams.update(f,dt,dirty);ac.update(f,dt,cams.mode===1,cam,canvas.height)
   if(!running&&!paused&&!f.time&&cam.aspect>1.2){
    cam.fov=Math.max(touch?35:33,Math.min(50,59/cam.aspect))
    cam.setViewOffset(innerWidth,innerHeight,-Math.min(232,innerWidth*.171),0,innerWidth,innerHeight)
   }
   else if(cam.view?.enabled)cam.clearViewOffset()
   panel3D(f,cams.mode===1);env(f,f.time,cam);r.render(scene,cam);draw(f,cams.mode===1,hidden||!running,cam.fov)
   dirty=false
   if(flying)audio.update(f,cams.mode,range,rate)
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
   f.power=clamp((box.bottom-e.clientY-7)/(box.height-14))
   e.currentTarget.value=Math.round(f.power*100)
   e.preventDefault()
  }
 }
 size();addEventListener('resize',size);view(3);tick(0)
 el('load').hidden=true;window.ready=true;el('mapPrefs').disabled=false;set('planStart','Uçuşa başla  →');navigation.sync()
}
init().catch(e=>{
 el('mapDialog').close();console.error(e);set('msg','Sahne yüklenemedi. WebGL 2 destekli güncel bir tarayıcıda tekrar dene.')
 el('bar').hidden=true;el('home').hidden=false
})
