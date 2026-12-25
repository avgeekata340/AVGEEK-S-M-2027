import {solo,phantom} from './aircraft.js'
import {asset} from './world.js'
export function hangar(el,launch){
 const fleet=[solo,phantom],screen=el('garage'),storage='avgeek.aircraft'
 let index=0
 try{index=Number(localStorage.getItem(storage)==='phantom')}catch{}
 function render(){
  const p=fleet[index]
  el('bayImage').src=asset('bay-'+p.file+'.jpg')+(p.phantom&&!globalThis.packedFlight?'?v=15':'')
  el('modelName').textContent=p.name
  el('variant').textContent=p.variant
  el('serial').textContent=p.registration
  el('bayIndex').textContent='0'+(index+1)
  el('bayLine').style.transform='translateX('+index*100+'%)'
  try{localStorage.setItem(storage,p.file)}catch{}
 }
 function swap(){index=1-index;render()}
 el('bayPrev').onclick=el('bayNext').onclick=swap
 let x=0
 screen.onpointerdown=e=>{x=e.clientX}
 screen.onpointerup=e=>{if(Math.abs(e.clientX-x)>65&&e.target.tagName==='IMG')swap()}
 screen.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){swap();e.preventDefault()}}
 el('bayFly').onclick=()=>{
  if(screen.hidden)return
  const p=fleet[index]
  screen.hidden=true
  el('load').hidden=false
  el('load').style.backgroundImage='linear-gradient(#0006,#000d),url("'+el('bayImage').src+'")'
  document.querySelector('#load strong').textContent=p.name
  document.querySelector('#fleet b').textContent=p.name
  document.querySelector('#fleet img').src=el('bayImage').src
  document.querySelector('#fleet small').textContent=p.registration
  document.querySelector('.loadTop small').textContent=p.registration+'　 /　 '+p.name
  el('sim').setAttribute('aria-label',p.name+' uçuş simülasyonu')
  launch(p)
 }
 for(const id of ['mapHome','home','exit'])el(id).onclick=e=>{e.preventDefault();location.reload()}
 render();el('bayFly').focus({preventScroll:true,focusVisible:false})
}
