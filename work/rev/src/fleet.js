import {solo,phantom,raptor,typhoon,f35,asena,kartal,hornet,kaan,a350,b777} from './aircraft.js'
import {bay} from './bay.js'
import {release} from './models.js'
import {recalled} from './savas.js'
export function hangar(el,launch){
 const straight=recalled() // Story Mode has just changed the aircraft: go on without stopping here
 const fleet=[solo,phantom,raptor,typhoon,f35,asena,kartal,hornet,kaan,a350,b777],screen=el('garage'),state=el('bayState'),storage='avgeek.aircraft'
 let index=0,view=null
 try{index=Math.max(0,fleet.findIndex(p=>p.file===localStorage.getItem(storage)))}catch{}
 const hint=(matchMedia('(pointer:coarse)').matches?'SÜRÜKLE: DÖNDÜR　·　İKİ PARMAK: YAKINLAŞ':'SÜRÜKLE: DÖNDÜR　·　TEKERLEK: YAKINLAŞ')
 // 0…1 loading, 2 on screen, 3 the player has turned the aircraft, −1 failure
 let used=false
 function report(x){
  if(x===3){if(!used){used=true;state.classList.add('off')}return}
  screen.classList.toggle('live',x===2)
  if(x<0)state.textContent='3B GÖRÜNÜM AÇILAMADI'
  else if(x<2)state.textContent='UÇAK HAZIRLANIYOR　%'+Math.round(x*100)
  else{state.textContent=hint;screen.dataset.ready=fleet[index].file}
  state.classList.toggle('off',x===2&&used)
 }
 const fail=e=>{console.error(e);report(-1)}
 if(!straight)try{view=bay(el('bayView'),report)}catch(e){fail(e)}
 function render(){
  const p=fleet[index]
  delete screen.dataset.ready
  el('modelName').textContent=p.name
  el('variant').textContent=p.variant
  el('serial').textContent=p.registration
  el('bayIndex').textContent=String(index+1).padStart(2,'0')
  for(const [id,n] of [['flagTr',undefined],['flagUs','ABD']])el(id).toggleAttribute('hidden',(p.airliner?undefined:p.nation)!==n)
  el('nation').textContent=p.airliner?'TÜRK HAVA YOLLARI':p.hornet?'UNITED STATES NAVY':p.lightning?'UNITED STATES MARINE CORPS':({ABD:'UNITED STATES AIR FORCE',NATO:'EUROFIGHTER'})[p.nation]||'TÜRK HAVA KUVVETLERİ'
  el('bayPlace').textContent=p.airliner?'İSTANBUL HAVALİMANI':p.heavy?'İNCİRLİK':'HANGAR'
  el('bayLine').style.transform='translateX('+index*100+'%)'
  try{localStorage.setItem(storage,p.file)}catch{}
  view?.show(p).catch(fail)
 }
 function swap(step){index=(index+step+fleet.length)%fleet.length;render()}
 el('bayPrev').onclick=()=>swap(-1);el('bayNext').onclick=()=>swap(1)
 screen.onkeydown=e=>{
  const zoom={ArrowUp:.82,'+':.82,'=':.82,ArrowDown:1.22,'-':1.22}[e.key]
  if(['ArrowLeft','ArrowRight'].includes(e.key)){swap(e.key==='ArrowLeft'?-1:1);e.preventDefault()}
  else if(zoom&&view){view.zoom(zoom);e.preventDefault()}
 }
 el('bayFly').onclick=()=>{
  if(screen.hidden)return
  const p=fleet[index],photo=view?.picture()
  view?.close();view=null;for(const other of fleet)if(other!==p)release(other.file);release('hangar');release('arsenal')
  screen.hidden=true
  el('load').hidden=false
  if(photo){
   el('load').style.backgroundImage='linear-gradient(#0006,#000d),url("'+photo+'")'
   document.querySelector('#fleet img').src=photo
  }
  document.querySelector('#load strong').textContent=p.name
  document.querySelector('#fleet b').textContent=p.name
  document.querySelector('#fleet small').textContent=p.registration
  document.querySelector('.loadTop small').textContent=p.registration+'　 /　 '+p.name
  el('sim').setAttribute('aria-label',p.name+' uçuş simülasyonu')
  launch(p)
 }
 for(const id of ['mapHome','home','exit'])el(id).onclick=e=>{e.preventDefault();location.reload()}
 render();if(straight)el('bayFly').onclick();else el('bayFly').focus({preventScroll:true,focusVisible:false})
}
