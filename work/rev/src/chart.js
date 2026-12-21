import {airports,byKey,worldPoint,routes,onFinal} from './airports.js'
import {noise} from './land.js'
import vectors from './cukurova.json'
const path=(f,swapped=false)=>Array.from({length:321},(_,i)=>{
 const n=i*400-64000
 return (i?'L':'M')+(swapped?f(n)+' '+n:n+' '+f(n))
}).join('')
const airportOf=r=>airports.find(a=>a.code===r.code)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function chart(el,f,clear){
 const dialog=el('mapDialog'),from=el('field'),to=el('destination'),view=el('chart'),layer=el('drawing')
 const names=[],plane=el('plane'),trace=el('tracePath')
 let choice,selected,live=false,back=false,zoom=1,points=[],time=-10,last=-1
 // Local metres, north up. Road, settlement and water outlines © OpenStreetMap contributors.
 const fill=(id,color)=>'<path d="'+vectors[id]+'" fill-rule="evenodd" fill="'+color+'"/>'
 const line=(id,color,w)=>'<path d="'+vectors[id]+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
 layer.innerHTML=fill('woods','#304238')+fill('urban','#405050')+fill('water','#295872')+
  line('river','#376c82',103)+line('streets','#677773',40)+line('main','#928e76',75)+line('motor','#323836',192)+line('motor','#cba76c',89)+
  airports.map(a=>[-520,520].map(k=>{const p=worldPoint(a,k,-a.length/2),q=worldPoint(a,k,a.length/2)
    return '<g data-strip="'+a.code+'" data-side="'+Math.sign(k)+'"><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#11191b" stroke-width="520"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#f2f6f4" stroke-width="240"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="transparent" stroke-width="10" vector-effect="non-scaling-stroke"/></g>'
  }).join('')).join('')
 for(const a of airports){
  const b=document.createElement('button')
  b.type='button';b.innerHTML='<strong>'+a.code+'</strong> '+a.name;b.dataset.port=a.code
  b.onclick=()=>choose(a)
  for(const strip of layer.querySelectorAll('[data-strip="'+a.code+'"]')){
   strip.style.cursor='pointer'
   strip.onclick=event=>{
    const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(layer.getScreenCTM().inverse())
    const p={x:local.x,z:local.y}
    const r=routes.filter(r=>r.code===a.code&&r.side===Number(strip.dataset.side)).sort((r,s)=>dist(p,r.threshold)-dist(p,s.threshold))[0]
    choose(a,r)
   }
  }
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
 function choose(a,preferred){
  choice=a
  el('pick').hidden=false
  el('portName').textContent=a.name
  el('portCode').textContent=a.code
  el('portSize').textContent=a.length.toLocaleString('tr-TR')+' × '+a.width+' m'
  const ends=routes.filter(r=>r.code===a.code)
  el('pick').classList.toggle('east',a.code==='LTDB')
  selected=preferred||ends.find(r=>r.key===to.value||r.key===from.value)||ends[2]
  const picker=el('ends')
  picker.replaceChildren()
  for(const r of ends){
   const btn=document.createElement('button')
   btn.textContent=r.number+(r.fictional?'*':'')
   btn.dataset.end=r.key
   btn.onclick=()=>{selected=r;mark()}
   picker.append(btn)
  }
  function mark(){
   for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.end===selected.key))
   el('heading').textContent=String(Math.round(selected.heading)).padStart(3,'0')+'°'
  }
  mark()
  el('mapNote').textContent=a.code==='LTDB'?'Paralel pistler · Yaklaşık yerleşim':'* Oyun için eklenen paralel pist'
  names.forEach(({a,b})=>b.setAttribute('aria-pressed',String(a===choice)))
 }
 function unpick(){
  choice=selected=null;el('pick').hidden=true
  for(const {b} of names)b.setAttribute('aria-pressed','false')
 }
 function apply(target,key){
  if(target===from&&live)return
  target.value=key
  if(live){f.target=key?byKey(key):f.origin;f.hasRoute=!!key}
  unpick();sync()
 }
 el('dep').onclick=()=>apply(from,selected.key)
 el('arr').onclick=()=>apply(to,selected.key)
 el('unsetFrom').onclick=()=>apply(from,'')
 el('unsetTo').onclick=()=>apply(to,'')
 el('dismiss').onclick=unpick
 el('mapClose').onclick=()=>dialog.close()
 el('mapZoom').onclick=()=>{zoom=zoom===1?2:1;sync()}
 dialog.oncancel=e=>{
  if(choice){e.preventDefault();unpick()}
  else if(!live&&!back)e.preventDefault()
 }
 function open(flying=false,canReturn=false){
  if(dialog.open)return
  clear();live=flying;back=canReturn;unpick()
  el('dep').hidden=live
  el('mapClose').hidden=!(live||back)
  el('mapClose').textContent=live?'Uçuşa dön':'Geri'
  el('planStart').hidden=live
  el('mapPrefs').hidden=live
  el('mapHome').hidden=live
  el('mapTitle').textContent=live?'Uçuş haritası':'Çukurova'
  trace.setAttribute('d',live&&points.length?'M'+points.join(' L'):'')
  dialog.showModal();el('mapTitle').focus({preventScroll:true});sync()
 }
 function sync(){
  const start=from.value?byKey(from.value):null,end=to.value?byKey(to.value):null
  const at=start?airportOf(start).arp:end?onFinal(end):{x:0,z:0}
  const a=live?f.pos:at,b=end?(live||!start?end.threshold:airportOf(end).arp):null
  const route=b?dist(a,b):0
  const km=(route/1000).toFixed(1).replace('.',',')+' km'
  const name=r=>r.code+' '+r.number
  el('routeText').textContent=[start,end].filter(Boolean).map(name).join(' → ')
  el('routeSummary').hidden=!start&&!end&&!live
  el('fromInfo').hidden=!live&&!start
  el('fromName').textContent=live?'✈  '+Math.round(f.speed*1.943844)+' kt':start?'↗ '+name(start):''
  el('toInfo').hidden=!end
  el('toName').textContent=end?'↘ '+name(end):''
  el('unsetFrom').hidden=live
  el('eta').textContent=end?km:''
  el('planStart').disabled=!(window.ready&&(start||end))
  for(const {a,b} of names){
   b.classList.toggle('planned',start?.code===a.code||end?.code===a.code)
  }
  if(!dialog.open)return
  const w=view.clientWidth,h=view.clientHeight,wide=zoom===2
  view.classList.toggle('wide',wide)
  const sx=wide?126000:Math.max(55500,Math.abs(a.x+3000)*2.35)
  const sz=wide?105000:Math.max(33000,Math.abs(a.z-2400)*2.65)
  const scale=Math.min(w/sx,h/sz),cx=wide?0:-3000,cz=wide?0:2400
  if(wide){
   el('boundary').setAttribute('opacity','.55')
  }else el('boundary').setAttribute('opacity','0')
  const px=x=>(x-cx)*scale+w*.5,py=z=>(z-cz)*scale+h*.5
  el('cartography').setAttribute('viewBox',[cx-.5*w/scale,cz-.5*h/scale,w/scale,h/scale].join(' '))
  const lineA=live||!start?a:start.threshold,lineB=end?end.threshold:null
  el('course').setAttribute('d',lineB?'M'+lineA.x+' '+lineA.z+' L'+lineB.x+' '+lineB.z:'')
  for(const [id,point] of [['depPoint',start&&!live?start.threshold:null],['arrPoint',lineB]]){
   const marker=el(id)
   marker.setAttribute('r',point?4.5/scale:0)
   if(point){marker.setAttribute('cx',point.x);marker.setAttribute('cy',point.z)}
  }
  el('mapZoom').textContent=wide?'Meydanlar +':'Tüm bölge −'
  for(const {a,b,leader} of names){
   const x=px(a.x),y=py(a.z),bw=b.offsetWidth
   let left=x-bw*.5,top=y-59
   if(a.code==='LTAF'){top=y+Math.min(38,h*.12);left=x-bw*.28}
   if(a.code==='LTDB'){left=x-bw-16;top=y-49}
   if(a.code==='LTAG'){left=x-9;top=y-78}
   left=Math.max(4,Math.min(w-bw-4,left))
   top=Math.max(4,Math.min(h-b.offsetHeight-5,top))
   b.style.left=left+'px';b.style.top=top+'px'
   const edgeX=Math.min(left+bw-6,Math.max(left+6,x)),edgeY=Math.min(top+b.offsetHeight-3,Math.max(top+2,y))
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
 }
 dialog.onclose=()=>{live=false;unpick();trace.setAttribute('d','');clear();sync()}
 addEventListener('resize',sync)
 return {open,sync,tick,reset(){points=[];time=last=-10;trace.setAttribute('d','')}}
}
