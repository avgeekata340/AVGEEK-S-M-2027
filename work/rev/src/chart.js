import {airports,byKey,worldPoint,routes} from './airports.js'
import {coast,highway,river,noise} from './land.js'
const path=(f,swapped=false)=>Array.from({length:321},(_,i)=>{
 const n=i*400-64000
 return (i?'L':'M')+(swapped?f(n)+' '+n:n+' '+f(n))
}).join('')
const airportOf=r=>airports.find(a=>a.code===r.code)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function chart(el,f,change,clear){
 const dialog=el('mapDialog'),from=el('field'),to=el('destination'),view=el('chart'),layer=el('drawing')
 const names=[],plane=el('plane'),trace=el('tracePath')
 let choice,live=false,zoom=1,points=[],time=-10,last=-1,lastSync=-1
 layer.innerHTML='<path d="'+path(coast)+' V56000 H-64000 Z" fill="#153847"/>'+
  '<path d="'+path(river,true)+'" fill="none" stroke="#42829a" stroke-width="235"/>'+
  '<path d="M3800 -7300 Q790 -9600 -900 -10300 L1610 -11120 200 -15100 3650 -16600 3310 -13600 5720 -13450 3820 -11300 5040 -10200Z" fill="#296079"/>'+
  '<path d="'+path(highway)+'" fill="none" stroke="#988365" stroke-width="136"/>'+
  '<g fill="#81928c" opacity=".22"><path d="M-2000 -3300 L2500 -6400 7440 -4550 9000 -500 3200 2300 -960 1700Z"/><ellipse cx="-21800" cy="4500" rx="2200" ry="1780"/></g>'+
  airports.map(a=>[-520,520].map(k=>{const p=worldPoint(a,k,-a.length/2),q=worldPoint(a,k,a.length/2)
    return '<path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#e2e7e4" stroke-width="235" />'
  }).join('')).join('')
 for(const a of airports){
  const b=document.createElement('button')
  b.type='button';b.innerHTML='<strong>'+a.code+'</strong> '+a.name;b.dataset.port=a.code
  b.onclick=()=>choose(a)
  b.className='pin'
  const leader=document.createElementNS('http://www.w3.org/2000/svg','path')
  leader.setAttribute('fill','none');leader.setAttribute('stroke','#b8cdc5');leader.setAttribute('opacity','.6')
  leader.setAttribute('vector-effect','non-scaling-stroke')
  layer.append(leader);view.append(b);names.push({a,b,leader})
 }
 // Vector ridge contours and regional labels remain legible at both chart scales.
 for(let i=0;i<19;i++){
  const contour=document.createElementNS('http://www.w3.org/2000/svg','path')
  contour.setAttribute('d',path(x=>-8600-i*1970+3080*Math.sin(x*.00018)+3600*noise(x*.00018,i*.18)+860*noise(x*.0013,i*.142)))
  contour.setAttribute('fill','none');contour.setAttribute('stroke','#739886');contour.setAttribute('stroke-width','73')
  contour.setAttribute('opacity','.29');layer.prepend(contour)
 }
 function choose(a){
  choice=a
  el('portName').textContent=a.name
  const picker=el('end')
  picker.replaceChildren()
  for(const r of routes.filter(r=>r.code===a.code))picker.add(new Option(r.number+' · '+r.length.toLocaleString('tr-TR')+' m'+(r.fictional?' *':''),r.key))
  const current=[to.value,from.value].find(k=>k.startsWith(a.code))
  if(current)picker.value=current
  else picker.selectedIndex=2
  el('mapNote').textContent=a.code==='LTDB'?'Uluslararası · 2 paralel pist':'* Simülasyona eklenen ikinci pist'
  names.forEach(({a,b})=>b.setAttribute('aria-pressed',String(a===choice)))
 }
 function apply(target){
  const key=el('end').value
  if(target===from){
   if(key===to.value)to.value=from.value
   from.value=key
  }else{
   if(key===from.value&&!live)from.value=to.value
   to.value=key
   if(live)f.target=byKey(key)
  }
  change(target===from,live)
  sync()
 }
 el('dep').onclick=()=>apply(from)
 el('arr').onclick=()=>apply(to)
 el('mapClose').onclick=()=>dialog.close()
 el('mapZoom').onclick=()=>{zoom=zoom===1?2:1;sync()}
 function open(flying=false){
  if(dialog.open)return dialog.close()
  clear();live=flying
  el('dep').hidden=live
  if(live)to.value=f.target.key
  choose(airportOf(byKey(live?to.value:from.value)))
  dialog.showModal();sync()
 }
 function sync(){
  const start=byKey(from.value),end=byKey(to.value)
  const a=live?f.pos:airportOf(start).arp,b=live?end.threshold:airportOf(end).arp
  const km=dist(a,b)/1000
  const minutes=km*1000/Math.max(1,live?f.speed:182)/60
  el('routeText').textContent=start.number+'  →  '+end.number+'  ·  '+km.toFixed(1)+' km'
  el('routeSummary').textContent=start.name+' '+start.number+'  →  '+end.name+' '+end.number
  el('eta').textContent=km.toFixed(1)+' km  ·  '+(live&&f.speed<12?'Yerde':('≈ '+Math.floor(minutes)+' dk '+Math.floor(minutes*60%60)+' sn'))+(live?'':'  ·  354 kt')
  if(!dialog.open)return
  const w=view.clientWidth,h=view.clientHeight,wide=zoom===2
  view.classList.toggle('wide',wide)
  const sx=wide?126000:Math.max(55500,Math.abs(a.x+3000)*2.58)
  const sz=wide?105000:Math.max(33000,Math.abs(a.z-2400)*2.65)
  const scale=Math.min(w/sx,h/sz),cx=wide?0:-3000,cz=wide?0:2400
  if(wide){
   el('boundary').setAttribute('opacity','.55')
  }else el('boundary').setAttribute('opacity','0')
  const px=x=>(x-cx)*scale+w*.5,py=z=>(z-cz)*scale+h*.5
  el('cartography').setAttribute('viewBox',[cx-.5*w/scale,cz-.5*h/scale,w/scale,h/scale].join(' '))
  el('course').setAttribute('d','M'+a.x+' '+a.z+' L'+b.x+' '+b.z)
  el('mapZoom').textContent=wide?'Meydanlar +':'Tüm bölge −'
  for(const {a,b,leader} of names){
   const x=px(a.x),y=py(a.z),bw=b.offsetWidth
   let left=x-bw*.5,top=y-59
   if(a.code==='LTAF'){top=y+Math.min(38,h*.12);left=x+7}
   if(a.code==='LTDB'){left=x-bw-22;top=y-28}
   if(a.code==='LTAG')left=x-9
   left=Math.max(4,Math.min(w-bw-4,left))
   top=Math.max(4,Math.min(h-36,top))
   b.style.left=left+'px';b.style.top=top+'px'
   const edgeX=Math.min(left+bw-6,Math.max(left+6,x)),edgeY=Math.min(top+29,Math.max(top+2,y))
   leader.setAttribute('d','M'+a.x+' '+a.z+' l'+(edgeX-x)/scale+' '+(edgeY-y)/scale)
  }
  el('scaleBar').style.width=(wide?10000:5000)*scale+'px'
  el('scaleBar').textContent=wide?'10 km':'5 km'
  plane.hidden=!live
  if(live){plane.style.left=px(f.pos.x)+'px';plane.style.top=py(f.pos.z)+'px';plane.style.transform='translate(-50%,-50%) rotate('+f.heading+'deg)'}
 }
 function tick(){
  if(f.time<last){time=-10;points=[]}
  last=f.time
  if(f.time-time>.88){time=f.time;points.push(Math.round(f.pos.x)+' '+Math.round(f.pos.z));if(points.length>360)points.shift()}
  if(live&&dialog.open&&(f.time-lastSync>.18||lastSync>f.time)){lastSync=f.time;trace.setAttribute('d',points.length?'M'+points.join(' L'):'');sync()}
 }
 dialog.onclose=()=>{live=false;trace.setAttribute('d','');clear();sync()}
 addEventListener('resize',sync)
 return {open,sync,tick}
}
