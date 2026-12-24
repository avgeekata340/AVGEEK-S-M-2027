import {solo} from './aircraft.js'
import {canisters} from './smoke.js'
import {makeApron} from './apron.js'
import {nozzle} from './nozzle.js'
import {surfaces} from './surfaces.js'
import {finishHull} from './airframe.js'
import {exhausts} from './plume.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
const id=x=>document.getElementById(x)
const vec=(...xyz)=>new T.Vector3(...xyz)
const deck=id('deck'),load=id('loading'),host=id('studio')
let scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.035,500),r,oc,jet,openNozzle,fx,active=0,tween,dirty=true,ab=false
let field,exterior=true,shadowDirty=true
function setting(on){
 exterior=on
 id('field').setAttribute('aria-pressed',on)
 id('field').classList.toggle('on',on)
 id('setting').textContent=on?'Apron':'Stüdyo'
 id('field').title=on?'Stüdyoya geç · G':'Aprona geç · G'
 if(on&&cam.position.y<.17)select(0,true)
 dirty=shadowDirty=true
}
id('field').onclick=()=>setting(!exterior)
const states=[
 ['Genel',[-.62,.056,1],[-.51,2.29,0],18.85],
 ['Profil',[0,.011,1],[-.42,2.48,0],20.25],
 ['Üst',[0,1,.001],[-.42,1.8,0],26.65],
 ['Alt',[0,-1,.001],[-.42,1.8,0],27.6],
 ['İniş takımı',[-.44,.01,1],[-.64,.915,.61],7.58],
 ['Egzoz',[1,.28,.61],[5.97,1.95,0],5.63]
]
const buttons=states.map(([name],i)=>{
 const b=document.createElement('button');b.textContent=name;b.title=name+' · '+(i+1);b.onclick=()=>select(i);deck.appendChild(b);return b
})
function mark(n){active=n;buttons.forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',i===n)})}
mark(0)
function rotation(on){
 if(!oc)return
 oc.autoRotate=on;id('orbit').classList.toggle('on',on);id('orbit').setAttribute('aria-pressed',on)
 if(on){detailMode='';mark(-1);tween=null}
 dirty=true
}
let detailMode='',aspect=1
const details={
 chute:[[.29,.14,1],[7.68,2.28,0],37.7],
 canopy:[[.81,.32,1],[19.68,2.5,0],13.9],
 rear:[[.85,.51,1],[.2,2.27,0],19.4],
 brake:[[1,.29,.65],[5.53,2.04,.43],5.47],
 wing:[[.49,.85,1],[1.74,1.9,2.68],7.26],
 fire:[[.446,.205,1],[3,1.99,0],23.96]
}
function detail(mode,snap=false){
 if(!oc)return
 detailMode=mode;mark(-1);rotation(false)
 let [a,t,z]=details[mode]
 let fit=mode==='brake'?1.44:mode==='wing'?1.68:1.82
 const target=vec(...t),d=vec(...a).normalize(),to=z*Math.max(1,fit/aspect)
 motion(target,d,to,snap)
}
const controls=surfaces({resize,detail})
function select(i,snap=false){
 detailMode=''
 mark(i)
 if(!oc)return
 rotation(false)
 let [,a,t,z]=states[i],d=vec(...a).normalize(),target=vec(...t)
 let factor=Math.max(1,1.84/aspect)
 let to=z*factor
 if(i===0&&cam.aspect>2)to*=1.05
 if(i===5)to=z*Math.max(1,1.42/aspect)
 motion(target,d,to,snap)
}
function motion(target,d,to,snap){
 if(snap){tween=null;cam.position.copy(target).addScaledVector(d,to);oc.target.copy(target);oc.update();dirty=true;return}
 const f=cam.position.clone().sub(oc.target)
 tween={t:performance.now(),start:oc.target.clone(),target,dist:f.length(),from:f.normalize(),to,spin:new T.Quaternion().setFromUnitVectors(f,d)}
 id('hint').style.opacity=0
}
function resize(){
 if(!r)return
 const w=innerWidth,h=innerHeight,p=id('panel')
 let x=0,y=0
 if(!p.hidden){
  if(matchMedia('(max-width:800px) and (orientation:portrait)').matches){
   y=Math.max(0,(h-p.getBoundingClientRect().top-78)/2)
  }else x=(p.offsetWidth+Math.min(54,w*.04))*.5
 }
 aspect=(w-2*x)/h
 cam.setViewOffset(w,h,x,y,w,h)
 r.setSize(innerWidth,innerHeight)
 if(active>=0)select(active,true)
 else if(detailMode)detail(detailMode,true)
 dirty=true
}
let drag,shadow,unfoldAt=null
function chute(on){
 if(!drag)return
 if(on&&ab){burner();strength=0;openNozzle(0);fx.update(0,0)}
 id('chute').classList.toggle('on',on);id('chute').setAttribute('aria-pressed',on)
 id('detailChute').hidden=!on;id('parachuteLabel').textContent=on?'Sıfırla':'Paraşüt'
 drag.visible=on;shadow.visible=on;shadowDirty=true
 if(on){
  unfoldAt=performance.now()
  detail('chute')
 }else{
  unfoldAt=null
  if(detailMode==='chute'||detailMode==='canopy')detail('rear')
 }
 dirty=true
}
function canopy(now){
 if(unfoldAt===null)return
 let t=Math.max(0,(now-unfoldAt)*.001),f=T.MathUtils.smoothstep
 let line=f(t,.19,.97),fill=f(t,.76,1.72)
 let surge=Math.sin(Math.max(0,t-1.5)*7.5)*Math.exp(-4.3*Math.max(0,t-1.5))
 let scale=.0001+.036*line+fill*(.964+.049*surge+.005*Math.sin(6*t))
 drag.scale.set(.0001+line*(1.024-.024*fill),scale,scale)
 drag.rotation.y=fill*(.008*Math.sin(t*2.21)+.003*Math.sin(t*5.06))
 drag.rotation.z=fill*(.003*Math.sin(t*2.84)+.002*Math.sin(t*4.2))
 drag.rotation.x=.038*Math.sin(t*1.71)
 shadow.position.x=drag.position.x+13.1*line
 shadow.scale.set(line,scale,1)
 shadow.material.uniforms.op.value=.46*scale
 dirty=true
}
id('chute').onclick=()=>chute(unfoldAt===null)
id('detailChute').onclick=()=>detail(detailMode==='canopy'?'chute':'canopy')
let strength=0
const throttle=id('stage')
function stageValue(){
 id('intensity').textContent='%'+throttle.value
 dirty=true
}
throttle.oninput=stageValue
function burner(){
 ab=!ab;id('ab').classList.toggle('on',ab);id('ab').setAttribute('aria-pressed',ab)
 if(ab){
  if(unfoldAt!==null)chute(false)
  detail('fire',true)
 }
 id('stagebox').hidden=!ab;id('hint').style.opacity=0;dirty=true
}
let last=0
function loop(now){
 let dt=Math.max(0,Math.min(.22,(now-last)*.001));last=now
 requestAnimationFrame(loop)
 if(document.hidden)return
 if(tween){
  let a=T.MathUtils.clamp((now-tween.t)/635,0,1);a=a*a*(3-2*a)
  let q=new T.Quaternion().slerp(tween.spin,a)
  oc.target.lerpVectors(tween.start,tween.target,a)
  cam.position.copy(oc.target).addScaledVector(tween.from.clone().applyQuaternion(q),T.MathUtils.lerp(tween.dist,tween.to,a))
  dirty=true
  if(a===1)tween=null
 }
 canopy(now)
 if(controls.update(now,dt))dirty=shadowDirty=true
 if(oc.update(dt))dirty=true
 if(ab||strength>0){
  strength=T.MathUtils.damp(strength,ab?Number(throttle.value)*.01:0,ab?5.5:9,Math.max(.016,dt))
  if(!ab&&strength<.004)strength=0
  openNozzle(strength);fx.update(now*.001,strength)
  shadowDirty=true
  dirty=true
 }
 if(!dirty)return
 dirty=false
 let h=cam.position.y
 contact.visible=h>.03
 field?.(exterior&&h>.075,cam,shadowDirty||unfoldAt!==null)
 shadowDirty=false
 r.render(scene,cam)
}
let contact
async function init(){
 r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.025
 host.appendChild(r.domElement)
 oc=new OrbitControls(cam,r.domElement);oc.minDistance=.36;oc.maxDistance=146;oc.autoRotateSpeed=.69;oc.zoomSpeed=1.12
 oc.addEventListener('start',()=>{detailMode='';tween=null;rotation(false);mark(-1);id('hint').style.opacity=0})
 oc.addEventListener('change',()=>dirty=true)
 resize()
 let [{scene:model},env]=await Promise.all([
  new GLTFLoader().loadAsync('88-0021.glb',e=>{if(e.total)load.textContent='Model yükleniyor  %'+Math.min(99,Math.floor(100*e.loaded/e.total))}),
  new EXRLoader().loadAsync('studio.exr')
 ])
 jet=model;finishHull(jet,{value:1});canisters(jet,solo);openNozzle=nozzle(jet);controls.bind(jet)
 drag=jet.getObjectByName('DRAG_CHUTE')
 if(drag){drag.visible=false;id('chute').disabled=false}
 scene.add(jet);env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.61
 jet.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(m.map)m.map.anisotropy=Math.min(r.capabilities.getMaxAnisotropy(),4)
  if(m.name.includes('polikarbonat')){m.transparent=true;m.opacity=.44;m.transmission=0;m.depthWrite=false;m.side=T.FrontSide;m.envMapIntensity=1.08}
  if(m.name.includes('88-0021')||m.name.includes('Gece siyahı')){
   m.roughness=m.roughnessMap?1:.655
   m.metalness=m.metalnessMap?1:.105
   if('clearcoat' in m){m.clearcoat=.023;m.clearcoatRoughness=.6}
   m.envMapIntensity=.81
  }
 })
 function sun(col,int,...v){let d=new T.DirectionalLight(col,int);d.position.set(...v);scene.add(d)}
 scene.add(new T.HemisphereLight(0xfffafe,0xd4e1f2,.61))
 sun(0xffead1,2.45,-7,8,5);sun(0xeff6ff,1.45,3,5,-6);sun(0xffeddb,1.03,5,-3,3)
 contact=new T.Group();scene.add(contact)
 function sh(x,z,w,d,alpha,y=.002){
  let m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{op:{value:alpha}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float op;void main(){float t=length((v-.5)*2.);gl_FragColor=vec4(.013,.019,.029,op*pow(1.-smoothstep(.0,1.,t),1.8));}`})
  let o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.position.set(x,y,z);o.rotation.x=-Math.PI/2;contact.add(o);return o
 }
 shadow=sh(20,0,8.4,6.5,.48);shadow.visible=false
 sh(.5,0,22,7,.74);sh(1.6,0,10.6,13.9,.41)
 for(let [x,z] of [[1.216,-1.263],[1.216,1.263],[-2.727,0]]){sh(x,z,1.91,1.14,.65);sh(x,z,.82,.49,.99)}
 fx=exhausts(scene)
 try{
  field=await makeApron(r,scene,jet)
  id('field').disabled=false
  setting(exterior)
 }catch(error){console.error(error);setting(false);id('field').hidden=true}
 window.addEventListener('resize',resize);resize()
 if(active>=0)select(active,true)
 r.domElement.ondblclick=()=>select(0)
 loop(performance.now());load.hidden=true;id('poster').style.opacity='0'
 window.ready=true
}
id('orbit').onclick=()=>rotation(!oc?.autoRotate)
id('ab').onclick=()=>{if(jet)burner()}
const dialog=document.querySelector('dialog')
id('help').onclick=()=>dialog.showModal();id('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&(e.offsetX<0||e.offsetY<0||e.offsetX>dialog.offsetWidth||e.offsetY>dialog.offsetHeight))dialog.close()}
id('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)id('fullscreen').hidden=true
addEventListener('keydown',e=>{
 if(dialog.open||e.repeat||e.ctrlKey||e.metaKey)return
 if(e.code==='KeyG'&&field)setting(!exterior)
 if(e.code==='KeyP'&&jet)chute(unfoldAt===null)
 if(jet)controls.keys(e)
 if(e.key.length===1&&'123456'.includes(e.key))select(+e.key-1)
 if(e.code==='KeyA'&&jet)burner()
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();rotation(!oc?.autoRotate)}
})
init().catch(e=>{load.textContent='3B görünüm yüklenemedi. GLB dosyasını indirebilirsin.';console.error(e)})
