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
import {routes,byKey,direction,nextTarget} from './airports.js'
const el=id=>document.getElementById(id)
const set=(id,v)=>{const e=el(id);if(e.textContent!==String(v))e.textContent=v}
const press=(e,b)=>{if(e.getAttribute('aria-pressed')!==String(b))e.setAttribute('aria-pressed',b)}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const modes={
 runway:touch?'Gazı en üste sürükle. 140 kt hızda soldaki kolu aşağı çek.':'Shift ile tam gaz ver. 140 kt hızda ↓ tuşunu basılı tut. Kalkınca bırak ve G ile takımı topla.',
 air:touch?'Uçuşa havada başla. Soldaki kolla dön, alçalt veya yükselt. Sağda gaz kolu var.':'Yön tuşlarıyla uç. Fareyle kamerayı sürükle, tekerlekle yaklaş. H arayüzü gizler.',
 landing:touch?'Pist hizasındasın. Temastan sonra gazı sıfırla, paraşütü aç ve frene basılı tut.':'Pist hizasındasın. Temastan sonra X ile gazı kes, P ile paraşütü aç ve Boşluk tuşunu basılı tut.'
}
async function init(){
 const canvas=el('sim'),hud=el('hud')
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const prefs=preferences(el,touch)
 r.shadowMap.enabled=prefs.shadow;r.shadowMap.type=T.PCFSoftShadowMap
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,innerWidth/innerHeight,.4,70000)
 const [t,{scene:jet}]=await Promise.all([textures(r),new GLTFLoader().loadAsync(asset('jet.glb')+(globalThis.packedFlight?'':'?v=pbr2'),e=>{
  if(e.total)el('bar').value=e.loaded/e.total*85
 })])
 set('msg','Pist ve uçuş sistemleri hazırlanıyor…');el('bar').value=90
 await new Promise(ok=>setTimeout(ok,30))
 scene.add(cam)
 const panel3D=cockpit(cam)
 const env=world(scene,r,t,prefs),ac=airframe(scene,jet),f=new Flight(t.ground),cams=cameras(cam,t.ground,prefs)
 const audio=engineSound(prefs),draw=instruments(hud),keys=new Set()
 let mode=touch?'air':'runway',running=false,paused=false,hidden=false
 let last=0,acc=0,pan=null,hold=false,x=0,y=0,notice='',until=0,dirty=true
 const panel=el('tray'),stick=el('stick'),buttons=[...el('cams').children]
 const {key:binding,action}=controls(el,clear)
 const field=el('field'),dest=el('destination')
 for(const r of routes)for(const list of [field,dest]){
  const opt=new Option(r.label,r.key)
  opt.title=r.length+' m'+(r.fictional?' · Ek pist':'')
  list.add(opt)
 }
 const requested=new URLSearchParams(location.search)
 field.value=byKey(requested.get('pist')).key
 if(['runway','air','landing'].includes(requested.get('mod')))mode=requested.get('mod')
 dest.value=requested.has('varis')?byKey(requested.get('varis')).key:
  mode==='landing'||mode==='air'&&requested.has('pist')?field.value:field.value.startsWith('LTDB')?'LTAG-05R':'LTDB-21R'
 const navigation=chart(el,f,(departure,live)=>{
  if(!live)routeChanged(departure)
 },clear)
 const origin=()=>mode==='landing'?dest.value:field.value
 function routeChanged(departure){
  if(!paused){f.reset('runway',origin());view(3)}
  if(paused&&field.value===f.departure&&mode!=='landing')f.target=byKey(dest.value)
  select(mode)
 }
 field.onchange=()=>routeChanged(true)
 dest.onchange=()=>routeChanged(false)
 el('swap').onclick=()=>{const p=field.value;field.value=dest.value;dest.value=p;routeChanged(true)}
 el('showMap').onclick=()=>navigation.open(false)
 el('mapLive').onclick=()=>navigation.open(true)
 el('prefKeys').onclick=()=>{el('prefDialog').close();el('settings').click()}
 el('keyDialog').addEventListener('close',()=>select(mode))
 const notify=s=>{notice=s;until=f.time+2.25}
 // Fixed sample grid during flight. Changing speed or orbit must never drop resolution.
 const quality=el('quality')
 const profiles=touch?{fast:[1.36,620000],balanced:[2,1320000],sharp:[2.65,2200000]}:
  {fast:[1,1450000],balanced:[1.6,2620000],sharp:[2.25,5200000]}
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
  const target=quality.value==='sharp'?Math.max(1.35,devicePixelRatio*1.22):devicePixelRatio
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
 function select(m){
  mode=m
  const resume=paused&&m===f.mode&&origin()===f.origin.key
  navigation.sync()
  const r=byKey(origin())
  set('location',r.name.toLocaleUpperCase('tr-TR')+' / '+r.number)
  const tip=touch?modes[m]:m==='runway'?binding('full')+' ile tam gaz ver. 140 kt hızda '+binding('up')+' tuşuna bas. Kalkınca bırak ve '+binding('gear')+' ile takımı topla.':m==='landing'?'Pist hizasındasın. Temasta '+binding('idle')+' ile gazı kes, '+binding('chute')+' ile paraşütü aç, '+binding('brake')+' ile frenle.':'Kamerayı fareyle döndür. '+binding('target')+' ile hedef pisti değiştir, '+binding('hide')+' ile arayüzü gizle.'
  set('modeInfo',tip)
  el('navTarget').title='Hedef pisti değiştir · '+binding('target')
  for(let b of el('select').children)press(b,b.dataset.mode===m)
  set('start',resume?'Devam et →':paused?'Yeni uçuş →':'Uçuşa başla →')
  el('reset').hidden=!resume
 }
 for(const b of el('select').children)b.onclick=()=>{mode=b.dataset.mode;routeChanged(false)}
 function release(){x=y=0;el('nub').style.transform=''}
 function clear(){release();pan=null;hold=false;keys.clear()}
 function start(fresh){
  if(fresh||!paused||mode!==f.mode||origin()!==f.origin.key){
   f.reset(mode,origin(),dest.value);f.departure=field.value;view(0);until=0;acc=0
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
  select(f.mode);el('scroll').scrollTop=0
 }
 const actions={
  gear:()=>notify(f.toggleGear()),speed:()=>{f.speedbrake=!f.speedbrake},
  chute:()=>notify(f.toggleChute()),idle:()=>f.power=0,full:()=>f.power=1,
  hide:()=>ui(!hidden),audio:()=>set('audio',audio.toggle()?'Ses kapalı':'Ses açık'),
  map:()=>navigation.open(true),target:()=>{dest.value=nextTarget(f).key;notify('Hedef · '+f.target.label)},restart:()=>start(true),pause:()=>stop()
 }
 buttons.forEach((b,i)=>{b.onclick=actions['view'+i]=()=>view(i)})
 for(const id of ['gear','speed','chute','pause','hide','audio'])el(id).onclick=actions[id]
 el('unhide').onclick=actions.hide;el('navTarget').onclick=actions.target
 el('start').onclick=()=>start(false);el('reset').onclick=()=>start(true)
 el('full').hidden=!document.fullscreenEnabled
 el('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Tam ekran kullanılamıyor'))}
 el('throttle').oninput=e=>f.power=Number(e.target.value)/100
 addEventListener('keydown',e=>{
  if(el('keyDialog').open||el('prefDialog').open)return
  if(el('mapDialog').open){if(action(e.code)==='map'&&!e.repeat)el('mapDialog').close();return}
  if(!running){if(e.code==='Escape'&&paused&&!e.repeat){field.value=f.departure;dest.value=f.target.key;select(f.mode);start(false)}return}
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
 pointer(canvas,e=>pan=e,e=>{if(pan)cams.orbit(e.clientX-pan.clientX,e.clientY-pan.clientY);pan=e},()=>pan=null)
 canvas.onwheel=e=>cams.closer(e.deltaY)
 function hint(){
  if(f.time<until)return notice
  if(f.contactId&&f.onGround)return f.power>.05?(touch?'Gazı sıfırla':binding('idle')+'  ·  Gazı kes'):f.deployed||f.speed<10||f.released?(touch?'Frene basılı tut':binding('brake')+'  ·  Fren'):(touch?'Paraşütü aç':binding('chute')+'  ·  Paraşütü aç')
  if(f.onGround)return f.ias*kts>139?(touch?'Kolu aşağı çek':binding('up')+'  ·  Burnu kaldır'):f.power<.89?(touch?'Sağdaki gazı yükselt':binding('full')+'  ·  Tam gaz'):'140 kt hıza ulaş'
  if(f.gearDown&&f.vel.y>1&&f.mode==='runway')return touch?'Takımı topla':binding('gear')+'  ·  Takımı topla'
  if(f.agl<120&&f.vel.y<-1&&!f.gearDown)return 'İniş takımı kapalı'
  if(f.mode==='landing'&&!f.contactId&&f.agl<12)return touch?'Temasta gazı kes':'Temasta '+binding('idle')+' ile gazı kes'
  if(f.time<4&&f.mode==='air')return touch?'Sol kol  ·  Yön ve yükseliş':[binding('left'),binding('right'),binding('up'),binding('down')].join(' ')+'  ·  Uçuş kontrolü'
  return ''
 }
 function readings(){
  el('navTarget').hidden=f.onGround&&!f.contactId
  if(!el('navTarget').hidden){
   const d=direction(f)
   el('arrow').style.transform='rotate('+d.delta+'rad)'
   set('targetName',f.target.label+'  ·  '+(d.remaining===null?(d.distance/1000).toFixed(1)+' km':Math.round(d.remaining)+' m kaldı'))
  }
  set('ias',Math.round(f.ias*kts));set('alt',Math.round(f.agl*feet));set('nz',f.nz.toFixed(1))
  set('hdg',String(Math.round(f.heading)%360||360).padStart(3,'0')+'°')
  const pct=Math.round(f.power*100);set('powerN',pct+'%');el('throttle').value=pct
  el('power').classList.toggle('hot',f.burner>.05);set('ab',f.burner>.05?'A/B':'GAZ')
  press(el('gear'),f.gearDown);press(el('speed'),f.speedbrake);press(el('chute'),f.deployed);press(el('brake'),hold||key('brake'))
  set('gear',f.gear>.01&&f.gear<.99?'Takım…':'Takım')
  const story=hint();set('story',story);el('story').hidden=!story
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
  if(running){
   const p=clamp(y+key('up')-key('down'),-1,1)
   const u={gas:key('more')-key('less'),brake:hold||key('brake'),
    roll:clamp(x+key('right')-key('left'),-1,1)*.48*prefs.sensitivity,
    pitch:p*(f.onGround?.83:(f.gearDown?.53:.44)*prefs.sensitivity),yaw:key('rudderR')-key('rudderL')}
   acc+=dt
   while(acc>=step){f.step(step,u);acc-=step}
   readings();navigation.tick()
  }
  if(running||dirty){
   const {range,rate}=cams.update(f,dt,dirty);ac.update(f,dt,cams.mode===1,cam,canvas.height)
   if(!running&&!paused&&!f.time&&cam.aspect>1.2){
    cam.fov=Math.max(touch?35:33,Math.min(50,59/cam.aspect))
    cam.setViewOffset(innerWidth,innerHeight,-Math.min(232,innerWidth*.171),0,innerWidth,innerHeight)
   }
   else if(cam.view?.enabled)cam.clearViewOffset()
   panel3D(f,cams.mode===1);env(f,f.time,cam);r.render(scene,cam);draw(f,cams.mode===1,hidden||!running)
   dirty=false
   if(running)audio.update(f,cams.mode,range,rate)
   if(running&&(f.crash||(f.onGround&&f.contactId&&f.speed<.55)))stop(true)
  }
  requestAnimationFrame(tick)
 }
 if(touch){
  el('guide').hidden=true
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
 f.reset('runway',origin());size();addEventListener('resize',size);select(mode);view(3);tick(0)
 el('load').hidden=true;panel.hidden=false;window.ready=true
}
init().catch(e=>{
 console.error(e);set('msg','Sahne yüklenemedi. WebGL 2 destekli güncel bir tarayıcıda tekrar dene.')
 el('bar').hidden=true;el('home').hidden=false
})
