import {taxiRoute} from './taxi.js'
import surfaces from './air.json'
import {airports,strips,byKey,worldPoint,routes,onFinal} from './airports.js'
import towns from './towns.json'
import lines from './chartlines.json'
const airportOf=r=>airports.find(a=>a.code===r.code)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function chart(el,f,clear){
 const dialog=el('mapDialog'),from=el('field'),to=el('destination'),view=el('chart'),layer=el('drawing')
 const names=[],plane=el('plane'),trace=el('tracePath')
 let choice,selected,live=false,back=false,zoom=1,points=[],time=-10,last=-1
 // Local metres, north up. Road, settlement and water outlines © OpenStreetMap contributors.
 const img=globalThis.packedFlight?.['atlas.jpg']||'konya/atlas.jpg'
 const line=(id,color,w)=>'<path d="'+lines[id]+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
 layer.innerHTML='<image href="'+img+'" x="-60480" y="-50880" width="120960" height="101760" opacity=".79"/>'+
  '<rect x="-60000" y="-50000" width="120000" height="100000" fill="#051c22" opacity=".31"/>'+
  line('river','#5abebf99',88)+line('secondary','#e9e5d044',38)+line('primary','#ece4c091',60)+line('trunk','#ece4c09e',64)+line('motorway','#17201ecc',165)+line('motorway','#eabd73',76)+
  strips.map(a=>{const p=worldPoint(a,0,-a.length/2),q=worldPoint(a,0,a.length/2)
    return '<g data-strip="'+a.code+'" data-side="'+a.side+'"><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#11191b" stroke-width="195"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#fff" stroke-width="92"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="transparent" stroke-width="10" vector-effect="non-scaling-stroke"/></g>'
  }).join('')
 const taxiMap=document.createElementNS('http://www.w3.org/2000/svg','g')
 taxiMap.setAttribute('pointer-events','none')
 const segments=surfaces.map(([type,pts])=>'<path d="M'+pts.map(p=>p.join(' ')).join('L')+(type==='apron'?'Z':'')+'" fill="'+(type==='apron'?'#788488':'none')+'" stroke="#7d898b" stroke-width="25"/>')
 taxiMap.innerHTML=segments.join('')
 layer.insertBefore(taxiMap,layer.querySelector('[data-strip]'))
 const routeLine=document.createElementNS('http://www.w3.org/2000/svg','path')
 for(const [k,v] of Object.entries({fill:'none',stroke:'#65ffdc','stroke-width':'3','stroke-linejoin':'round','vector-effect':'non-scaling-stroke','pointer-events':'none'}))routeLine.setAttribute(k,v)
 layer.append(routeLine)
 const places=document.createElement('div');places.id='places';view.prepend(places)
 const hierarchy={city:0,town:1,village:2,suburb:3,hamlet:4}
 const labels=towns.slice().sort((a,b)=>hierarchy[a[3]]-hierarchy[b[3]])
 const mode=el('launchMode')
 for(const b of mode.children)b.onclick=()=>{
  mode.value=b.dataset.start
  for(const c of mode.children)c.setAttribute('aria-pressed',String(c===b))
  if(detail&&mode.value!=='apron'){detail=false;zoom=1;focus=null}
  sync()
 }
 mode.value='runway'
 let focus=null,pan=null,units=1,detail=false
 el('taxiZoom').onclick=()=>{
  const a=airportOf(live?f.origin:byKey(from.value))
  detail=!detail
  focus=detail?[a.x,a.z]:null
  zoom=detail?Math.min(22,Math.min(view.clientWidth/4100,view.clientHeight/4150)/Math.min(view.clientWidth/56000,view.clientHeight/32000)):1
  sync()
 }
 function change(factor){
  detail=false;zoom=Math.min(24,Math.max(.45,zoom*factor));sync()
 }
 el('closer').onclick=()=>change(1.6)
 el('farther').onclick=()=>change(1/1.6)
 view.onwheel=e=>{if(e.target.closest('#pick'))return;e.preventDefault();change(e.deltaY<0?1.26:1/1.26)}
 view.onpointerdown=e=>{
  if(e.target.closest('button,a,#pick,[data-strip]'))return
  view.setPointerCapture(e.pointerId)
  pan=[e.clientX,e.clientY,...focus]
 }
 view.onpointermove=e=>{
  if(!pan)return
  focus=[Math.max(-60000,Math.min(60000,pan[2]-(e.clientX-pan[0])/units)),Math.max(-50000,Math.min(50000,pan[3]-(e.clientY-pan[1])/units))]
  sync()
 }
 view.onpointerup=view.onpointercancel=()=>pan=null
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
 function choose(a,preferred){
  choice=a;el('mapTip').hidden=true
  el('pick').hidden=false
  el('portName').textContent=a.name
  el('portCode').textContent=a.code
  el('portSize').textContent=a.length.toLocaleString('tr-TR')+' × '+a.width+' m'
  const ends=routes.filter(r=>r.code===a.code)
  el('pick').classList.toggle('east',a.code==='LTDB')
  selected=preferred||ends.find(r=>r.key===to.value||r.key===from.value)||ends[2]||ends[0]
  const picker=el('ends')
  picker.replaceChildren();picker.style.gridTemplateColumns='repeat('+ends.length+',1fr)'
  for(const r of ends){
   const btn=document.createElement('button')
   btn.textContent=r.number
   btn.dataset.end=r.key
   btn.onclick=()=>{selected=r;mark()}
   picker.append(btn)
  }
  function mark(){
   for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.end===selected.key))
   el('portSize').textContent=selected.length.toLocaleString('tr-TR')+' × '+selected.width+' m'
   el('heading').textContent=String(Math.round(selected.heading)).padStart(3,'0')+'°'
  }
  mark()
  el('mapNote').textContent=a.code==='LTDB'?'İki paralel pist · 210 m eksen aralığı':'Tek pist · İki yön'
  names.forEach(({a,b})=>b.setAttribute('aria-pressed',String(a===choice)))
 }
 function unpick(){
  choice=selected=null;el('mapTip').hidden=live||!!from.value||!!to.value;el('pick').hidden=true
  for(const {b} of names)b.setAttribute('aria-pressed','false')
 }
 function apply(target,key){
  if(target===from&&live)return
  if(target===from&&detail){detail=false;zoom=1;focus=null}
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
 el('mapZoom').onclick=()=>{
  detail=false;zoom=el('mapZoom').textContent==='Tüm bölge' ? .45 : 1;focus=null;sync()
 }
 dialog.oncancel=e=>{
  if(choice){e.preventDefault();unpick()}
  else if(!live&&!back)e.preventDefault()
 }
 function open(flying=false,canReturn=false){
  if(dialog.open)return
  clear();zoom=1;detail=false;focus=null;live=flying;back=canReturn;unpick()
  el('dep').hidden=live
  el('mapClose').hidden=!(live||back)
  el('mapClose').textContent=live?'Uçuşa dön':'Geri'
  el('planStart').hidden=live;el('trial').hidden=live||!f.phantom
  el('resumeLast').hidden=true
  el('openCareer').hidden=live;el('chooseLoad').hidden=live
  el('mapPrefs').hidden=live
  el('mapHome').hidden=live
  el('mapTitle').textContent=live?'Uçuş haritası':'Serbest Uçuş'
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
  mode.hidden=live||!start
  el('mapTip').hidden=live||!!start||!!end||!!choice
  el('planStart').disabled=!(window.ready&&(start||end))
  for(const {a,b} of names){
   b.classList.toggle('planned',start?.code===a.code||end?.code===a.code)
  }
  if(!dialog.open)return
  const taxi=live?f.taxi:start&&mode.value==='apron'?taxiRoute(start):null
  el('taxiZoom').hidden=!taxi
  el('taxiZoom').textContent=detail?'Bölgeye dön':'Taksi rotası'
  routeLine.setAttribute('d',taxi?'M'+taxi.path.map(p=>p.x+','+p.z).join('L'):'')
  const w=view.clientWidth,h=view.clientHeight,wide=zoom<.6
  view.classList.toggle('wide',wide)
  const center=live?[Math.sign(a.x)*Math.max(0,Math.abs(a.x)-23500),2300+Math.sign(a.z-2300)*Math.max(0,Math.abs(a.z-2300)-13000)]:[0,2300]
  if(!focus)focus=wide?[0,0]:center
  const [cx,cz]=focus,scale=units=wide?Math.min(w/126000,h/105000):Math.min(w/56000,h/32000)*zoom
  for(const [i,g] of Array.from(layer.querySelectorAll('[data-strip]')).entries()){
   const close=detail||scale>.066
   g.children[0].setAttribute('stroke-width',close?strips[i].width+14:195)
   g.children[1].setAttribute('stroke-width',close?strips[i].width:92)
   g.children[1].setAttribute('stroke',close?'#cdd4d2':'#fff')
  }
  taxiMap.style.display=detail||scale>.066?'':'none'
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
  el('mapZoom').textContent=zoom===1&&cx===center[0]&&cz===center[1]?'Tüm bölge':'Merkezle'
  for(const {a,b,leader} of names){
   const x=px(a.x),y=py(a.z)
   b.hidden=x<0||x>w||y<0||y>h;leader.style.display=b.hidden?'none':''
   const bw=b.offsetWidth
   let left=x-bw*.5,top=y-59
   if(a.code==='LTAF'){top=y+Math.min(38,h*.12);left=x-bw*.28}
   if(a.code==='LTDB'){left=x-bw-16;top=y-49}
   if(a.code==='LTAG'){left=x-9;top=y-78}
   if(detail){left=8;top=h-b.offsetHeight-37}
   left=Math.max(4,Math.min(w-bw-4,left))
   top=Math.max(4,Math.min(h-b.offsetHeight-5,top))
   b.style.left=left+'px';b.style.top=top+'px'
   const edgeX=Math.min(left+bw-6,Math.max(left+6,x)),edgeY=Math.min(top+b.offsetHeight-3,Math.max(top+2,y))
   leader.setAttribute('d','M'+a.x+' '+a.z+' l'+(edgeX-x)/scale+' '+(edgeY-y)/scale)
  }
  const bar=scale>.15?500:scale>.07?1000:wide?10000:5000
  el('scaleBar').style.width=bar*scale+'px'
  el('scaleBar').textContent=bar<1000?'500 m':bar/1000+' km'
  const boxes=names.filter(n=>!n.b.hidden).map(({b})=>[b.offsetLeft-6,b.offsetTop-5,b.offsetLeft+b.offsetWidth+6,b.offsetTop+b.offsetHeight+5])
  const frag=document.createDocumentFragment()
  for(const [x,z,name,type] of labels){
   const X=px(x),Y=py(z),main=type==='city'||name==='Tarsus',margin=(main?6:4)*name.length+16
   if(detail||X<margin||X>w-margin||Y<24||Y>h-42||(!main&&scale<.012)||(!main&&type!=='town'&&scale<.017))continue
   if(boxes.some(([l,t,r,b])=>X+margin>l&&X-margin<r&&Y+16>t&&Y-16<b))continue
   const label=document.createElement('span')
   label.textContent=name;label.className=main?'city':type==='town'?'town':'village'
   label.style.left=X+'px';label.style.top=Y+'px';frag.append(label)
   boxes.push([X-margin,Y-13,X+margin,Y+13])
  }
  if(detail&&taxi){
   function marker(text,x,y,active){
    const span=document.createElement('span')
    span.className=active?'endLabel selectedEnd':'endLabel'
    span.textContent=text;span.style.left=x+'px';span.style.top=y+'px';frag.append(span)
   }
   const runway=live?f.origin:start
   for(const r of routes.filter(r=>r.code===runway.code)){
    const t=r.threshold,out=(r.side||1)*r.sign
    marker(r.number,px(t.x)-out*r.dz*32,py(t.z)+out*r.dx*32,r.key===runway.key)
   }
   const origin=taxi.path[0]
   marker('APRON',px(origin.x)+(runway.code==='LTDB'?-45:45),py(origin.z),true)
  }
  places.replaceChildren(frag)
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
