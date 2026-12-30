import {moods,setMood,weather} from './hava.js'
import {taxiRoute} from './taxi.js'
import surfaces from './air.json'
import {airports,places as ports,lanes as strips,byKey,worldPoint,ways as routes,onFinal} from './airports.js'
import towns from './towns.json'
import lines from './chartlines.json'
import country from './anayollar.json'
import places2 from './yerler.json'
import {towers,radars,home,published,tuned} from './traffic-control.js'
import {day,clock,phaseName,setTime,presets,speeds} from './daylight.js'
import {west,east,north,south,surveyed} from './region.js'
import {TW,TE,TN,TS} from './turkey.js'
import provinces from './iller.json'
const airportOf=r=>ports.find(a=>a.code===r.code)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function chart(el,f,clear){
 const dialog=el('mapDialog'),from=el('field'),to=el('destination'),view=el('chart'),layer=el('drawing')
 const names=[],plane=el('plane'),trace=el('tracePath')
 let choice,selected,live=false,back=false,zoom=1,points=[],time=-10,last=-1
 // Local metres, north up. Road, settlement and water outlines © OpenStreetMap contributors.
 const file=name=>globalThis.packedFlight?.[name]||'konya/'+name,img=file('atlas.jpg')
 const line=(id,color,w)=>'<path d="'+lines[id]+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
 const span=east-west,tall=south-north
 // The whole country, with the finer survey over it once zoomed in.
 layer.innerHTML='<rect x="-2000000" y="-1500000" width="4000000" height="3000000" fill="#21586e"/>'+
  '<image href="'+file('turkiye.webp')+'" x="'+TW+'" y="'+TN+'" width="'+(TE-TW)+'" height="'+(TS-TN)+'" preserveAspectRatio="none"/>'+
  '<g id="survey"><image href="'+file('bolge.webp')+'" x="'+west+'" y="'+north+'" width="'+span+'" height="'+tall+'" preserveAspectRatio="none"/>'+
  '<image href="'+img+'" x="-60480" y="-50880" width="120960" height="101760"/></g>'+
  '<rect x="-2000000" y="-1500000" width="4000000" height="3000000" fill="#051c22" opacity=".2"/>'+
  '<g id="wideRoads" fill="none" stroke-linejoin="round" stroke-linecap="round"><g vector-effect="non-scaling-stroke"><path vector-effect="non-scaling-stroke" stroke-width=".9" stroke="#ece4c0a6" d="'+country.primary+'"/><path vector-effect="non-scaling-stroke" stroke-width="1.2" stroke="#efe2b4c0" d="'+country.trunk+'"/><path vector-effect="non-scaling-stroke" stroke-width="3.6" stroke="#17201ecc" d="'+country.motorway+'"/><path vector-effect="non-scaling-stroke" stroke-width="2" stroke="#eabd73" d="'+country.motorway+'"/></g></g>'+
  line('river','#5abebf99',88)+line('secondary','#e9e5d044',38)+line('primary','#ece4c091',60)+line('trunk','#ece4c09e',64)+line('motorway','#17201ecc',165)+line('motorway','#eabd73',76)+
  strips.map(a=>{const p=worldPoint(a,0,-a.length/2),q=worldPoint(a,0,a.length/2)
    return '<g data-strip="'+a.icao+'" data-side="'+a.side+'"><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#11191b" stroke-width="195"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="#fff" stroke-width="92"/><path d="M'+p.x+' '+p.z+' L'+q.x+' '+q.z+'" stroke="transparent" stroke-width="10" vector-effect="non-scaling-stroke"/></g>'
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
 // Places a pilot looks for on the whole-region view.
 const known=new Set(['Alanya','Anamur','Silifke','Mut','Ereğli','Beyşehir','Seydişehir','Kozan','Pozantı','Ermenek','Karapınar','Erdemli'])
 const major=new Set(['İstanbul','Ankara','İzmir','Antalya','Adana','Konya','Bursa','Gaziantep','Kayseri','Samsun','Trabzon','Erzurum','Diyarbakır','Van','Eskişehir','Sivas','Malatya','Muğla','Edirne','Mersin'])
 const night=document.createElement('div');night.id='nightMap';el('cartography').after(night)
 const labels=provinces.filter(p=>!surveyed(p[0],p[1])).concat(towns,places2).sort((a,b)=>hierarchy[a[3]]-hierarchy[b[3]])
 const mode=el('launchMode')
 for(const b of mode.children)b.onclick=()=>{
  mode.value=b.dataset.start
  for(const c of mode.children)c.setAttribute('aria-pressed',String(c===b))
  if(detail&&mode.value!=='apron'){detail=false;frame()}
  sync()
 }
 mode.value='runway'
 let focus=null,pan=null,units=1,detail=false
 const middle=[0,-228000]
 const base=()=>Math.min(view.clientWidth/56000,view.clientHeight/32000)
 // All of Turkey on one sheet.
 const whole=()=>Math.min(view.clientWidth/1700000,view.clientHeight/800000)/base()
 const hold=()=>{focus=[Math.max(-840000,Math.min(840000,focus[0])),Math.max(-580000,Math.min(130000,focus[1]))]}
 function fit(points){
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...zs)-Math.min(...zs)
  focus=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2]
  zoom=Math.max(whole(),Math.min(1,Math.min(view.clientWidth/(w*1.35+16000),view.clientHeight/(h*1.5+14000))/base()))
 }
 el('taxiZoom').onclick=()=>{
  const a=airportOf(live?f.origin:byKey(from.value))
  detail=!detail
  focus=detail?[a.x,a.z]:null
  zoom=detail?Math.min(22,Math.min(view.clientWidth/4100,view.clientHeight/4150)/base()):1
  if(!detail)focus=[a.x,a.z]
  sync()
 }
 function change(factor){
  detail=false;zoom=Math.min(24,Math.max(whole()*.8,zoom*factor));sync()
 }
 el('closer').onclick=()=>change(1.6)
 el('farther').onclick=()=>change(1/1.6)
 view.onwheel=e=>{if(e.target.closest('#pick'))return;e.preventDefault();change(e.deltaY<0?1.26:1/1.26)}
 view.onpointerdown=e=>{
  if(e.target.closest('button,a,select,#pick,#dayBar,[data-strip]'))return
  view.setPointerCapture(e.pointerId)
  pan=[e.clientX,e.clientY,...focus]
 }
 view.onpointermove=e=>{
  if(!pan)return
  focus=[pan[2]-(e.clientX-pan[0])/units,pan[3]-(e.clientY-pan[1])/units];hold()
  sync()
 }
 view.onpointerup=view.onpointercancel=()=>pan=null
 const pins=ports.filter(a=>a.code===a.icao).flatMap(a=>a.sides?a.sides.map((name,i)=>({...a,name,side:i?1:-1})):[a])
 for(const a of pins){
  const b=document.createElement('button')
  b.type='button';b.innerHTML='<strong>'+a.code+'</strong> '+a.name;b.dataset.port=a.code;if(a.side)b.dataset.side=a.side
  b.onclick=()=>choose(a)
  for(const strip of layer.querySelectorAll('[data-strip="'+a.code+'"]'+(a.side?'[data-side="'+a.side+'"]':''))){
   strip.style.cursor='pointer'
   strip.onclick=event=>{
    const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(layer.getScreenCTM().inverse())
    const p={x:local.x,z:local.y}
    const r=routes.filter(r=>r.icao===a.icao&&r.side===Number(strip.dataset.side)).sort((r,s)=>dist(p,r.threshold)-dist(p,s.threshold))[0]
    choose(a,r)
   }
  }
  b.className='pin'
  const leader=document.createElementNS('http://www.w3.org/2000/svg','path')
  leader.setAttribute('fill','none');leader.setAttribute('stroke','#b8cdc5');leader.setAttribute('opacity','.6')
  leader.setAttribute('vector-effect','non-scaling-stroke')
  layer.append(leader);view.append(b);names.push({a,b,leader})
 }
 const list=document.createElement('select');list.id='portList';list.setAttribute('aria-label','Havalimanı ara');view.append(list)
 list.add(new Option('Havalimanı seç…',''))
 for(const a of ports.filter(a=>a.code===a.icao).slice().sort((a,b)=>a.name.localeCompare(b.name,'tr')))list.add(new Option(a.name+' · '+a.icao,a.code))
 list.onchange=()=>{
  const a=pins.find(a=>a.code===list.value);if(!a)return
  choose(a);detail=false;focus=[a.x,a.z];zoom=Math.min(view.clientWidth/70000,view.clientHeight/55000)/base();list.value='';sync()
 }
 // Time of day: a preset or any minute, and how fast the clock runs.
 const hour=el('dayHour'),panel=el('dayPanel')
 function hours(){
  const text=clock(),name=phaseName()
  if(el('dayClock').textContent!==text)el('dayClock').textContent=text
  if(el('dayName').textContent!==name)el('dayName').textContent=name
  night.style.opacity=(.5*(1-day.light)).toFixed(2)
  if(document.activeElement!==hour||!hour.matches(':active'))hour.value=Math.round(day.minutes)
  for(const b of el('dayPresets').children)b.setAttribute('aria-pressed',String(Math.abs(b.value-day.minutes)<4))
  for(const b of el('dayFlow').children)b.setAttribute('aria-pressed',String(+b.value===day.speed))
  for(const b of el('dayMood').children)b.setAttribute('aria-pressed',String(b.value===weather.mood))
 }
 const option=(box,value,text,run)=>{const b=document.createElement('button');b.type='button';b.value=value;b.textContent=text;b.onclick=()=>{run();hours()};box.append(b)}
 for(const [m,name] of presets)option(el('dayPresets'),m,name,()=>setTime(m))
 for(const [v,name] of speeds)option(el('dayFlow'),v,name,()=>setTime(day.minutes,v))
 for(const [v,name] of moods)option(el('dayMood'),v,name,()=>setMood(v))
 hour.oninput=()=>{setTime(+hour.value);hours()}
 el('dayOpen').onclick=()=>{panel.hidden=!panel.hidden;el('dayOpen').setAttribute('aria-expanded',String(!panel.hidden))}
 hours()
 function choose(a,preferred){
  choice=a;el('mapTip').hidden=true
  el('pick').hidden=false
  el('portName').textContent=a.name
  el('portCode').textContent=a.icao
  el('portSize').textContent=a.length.toLocaleString('tr-TR')+' × '+a.width+' m'
  const ends=routes.filter(r=>r.icao===a.icao&&(!a.side||r.side===a.side))
  el('pick').classList.toggle('east',false)
  selected=preferred||ends.find(r=>r.key===to.value||r.key===from.value)||ends[2]||ends[0]
  const picker=el('ends')
  picker.replaceChildren();picker.style.gridTemplateColumns='repeat('+Math.min(4,ends.length)+',1fr)'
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
  const bands=published(a),mhz=f=>(+f).toFixed(3)
  el('portRadio').textContent=[
   'Kule '+mhz(towers[ends[0].code])+(bands.twr?'':'*'),
   bands.gnd&&'Yer '+mhz(tuned(bands.gnd)),
   bands.atis&&'ATIS '+mhz(tuned(bands.atis)),
   radars[home[ends[0].code]]&&radars[home[ends[0].code]].name+' '+mhz(radars[home[ends[0].code]].f)
  ].filter(Boolean).join(' · ')+(bands.twr?'':' · * yayınlanmış kule frekansı yok')
  el('mapNote').textContent=a.code==='LTDB'?'İki paralel pist · 210 m eksen aralığı':a.side?(a.side<0?'Askerî taraf':'Sivil taraf')+' · rakım 1.031 m':a.code==='LTFG'?'Tek pist · deniz ve Toroslar arasında':a.generic?a.role+' · rakım '+Math.round(a.h)+' m':'Tek pist · İki yön'
  // Only the aircraft with a naval version may use the ship.
  const barred=a.sea&&!f.phantom&&!f.lightning&&!f.hornet
  if(a.sea)el('mapNote').textContent=barred?'Gemiye yalnız F-4, F-35B ve F/A-18E inip kalkabilir. Uçağını değiştir.':'İzmir Körfezi · güverte 202 × 32 m · 4 halat · '+(f.lightning?'kanca ya da dikey iniş':'kanca yaklaşınca kendisi iner')
  el('dep').disabled=el('arr').disabled=barred
  names.forEach(({a,b})=>b.setAttribute('aria-pressed',String(a===choice)))
 }
 // Other pilots, exactly where they are.
 const flock=new Map(),plan2=document.createElement('div');plan2.id='flock';view.append(plan2)
 let mates=()=>[],threats=()=>[],place=null
 function pilots(){
  if(!dialog.open||!place)return
  const seen=new Set()
  // Aircraft first, then the missiles this aircraft has noticed, in red.
  for(const o of [...mates(),...threats()]){
   let e=flock.get(o.id)
   if(!e){
    e=document.createElement('div');e.className=o.by?'mate missile':o.foe?'mate foe':'mate'
    e.innerHTML='<svg width="24" height="24" viewBox="0 0 30 30"><path d="M15 1L17 8L18 12L28 20L17 18L17 23L20 27L10 27L13 23L13 18L2 20L12 12L13 8Z"/></svg><b></b>'
    plan2.append(e);flock.set(o.id,e)
   }
   seen.add(o.id);const [x,y,w,h]=place(o.pos.x,o.pos.z)
   e.hidden=x<0||y<0||x>w||y>h;e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
   e.firstChild.style.transform='rotate('+Math.round(Math.atan2(o.vel.x,-o.vel.z)*180/Math.PI)+'deg)'
   const text=o.by?o.name+' · '+o.plane+' · '+o.by:o.name;if(e.lastChild.textContent!==text)e.lastChild.textContent=text
  }
  for(const [id,e] of flock)if(!seen.has(id)){e.remove();flock.delete(id)}
 }
 function unpick(){
  choice=selected=null;el('mapTip').hidden=live||!!from.value||!!to.value;el('pick').hidden=true
  for(const {b} of names)b.setAttribute('aria-pressed','false')
 }
 function apply(target,key){
  if(target===from&&live)return
  if(target===from&&detail)detail=false
  target.value=key
  if(live){f.target=key?byKey(key):f.origin;f.hasRoute=!!key}
  unpick();frame();sync()
 }
 el('dep').onclick=()=>apply(from,selected.key)
 el('arr').onclick=()=>apply(to,selected.key)
 el('unsetFrom').onclick=()=>apply(from,'')
 el('unsetTo').onclick=()=>apply(to,'')
 el('dismiss').onclick=unpick
 el('mapClose').onclick=()=>dialog.close()
 // Route, aircraft or the whole country, whichever is being planned.
 function frame(all=false){
  detail=false
  const start=from.value&&byKey(from.value),end=to.value&&byKey(to.value)
  if(!all&&live){focus=[f.pos.x,f.pos.z];zoom=1;return}
  if(!all&&start&&end)return fit([start.threshold,end.threshold])
  focus=middle.slice();zoom=whole()
 }
 el('mapZoom').onclick=()=>{
  if(el('mapZoom').textContent==='Tüm bölge')frame(true)
  else if(live||from.value&&to.value)frame()
  else{const r=from.value||to.value;fit(r?[byKey(r).threshold]:airports.slice(0,3));}
  sync()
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
  dialog.showModal();el('mapTitle').focus({preventScroll:true});frame();sync()
 }
 function sync(){
  const start=from.value?byKey(from.value):null,end=to.value?byKey(to.value):null
  const at=start?airportOf(start).arp:end?onFinal(end):{x:0,z:0}
  const a=live?f.pos:at,b=end?(live||!start?end.threshold:airportOf(end).arp):null
  const route=b?dist(a,b):0
  const km=(route/1000).toFixed(1).replace('.',',')+' km'
  const name=r=>(r.sides?r.sides[r.side>0?1:0]:r.name)+' '+r.number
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
   b.classList.toggle('planned',[start,end].some(r=>r?.icao===a.icao&&(!a.side||r.side===a.side)))
  }
  if(!dialog.open)return
  hours()
  const taxi=live?f.taxi:start&&mode.value==='apron'?taxiRoute(start):null
  el('taxiZoom').hidden=!taxi
  el('taxiZoom').textContent=detail?'Bölgeye dön':'Taksi rotası'
  routeLine.setAttribute('d',taxi?'M'+taxi.path.map(p=>p.x+','+p.z).join('L'):'')
  const w=view.clientWidth,h=view.clientHeight,wide=zoom<.5
  view.classList.toggle('wide',wide)
  if(!focus)frame()
  const [cx,cz]=focus,scale=units=base()*zoom
  for(const [i,g] of Array.from(layer.querySelectorAll('[data-strip]')).entries()){
   const close=detail||scale>.066
   g.children[0].setAttribute('stroke-width',close?strips[i].width+14:Math.max(195,4.4/scale))
   g.children[1].setAttribute('stroke-width',close?strips[i].width:Math.max(92,2/scale))
   g.children[1].setAttribute('stroke',close?'#cdd4d2':'#fff')
  }
  taxiMap.style.display=detail||scale>.066?'':'none'
  el('boundary').setAttribute('opacity','0')
  layer.querySelector('#wideRoads').setAttribute('opacity',wide?.75:1)
  const px=x=>(x-cx)*scale+w*.5,py=z=>(z-cz)*scale+h*.5
  place=(x,z)=>[px(x),py(z),w,h];pilots()
  el('cartography').setAttribute('viewBox',[cx-.5*w/scale,cz-.5*h/scale,w/scale,h/scale].join(' '))
  const lineA=live||!start?a:start.threshold,lineB=end?end.threshold:null
  el('course').setAttribute('d',lineB?'M'+lineA.x+' '+lineA.z+' L'+lineB.x+' '+lineB.z:'')
  for(const [id,point] of [['depPoint',start&&!live?start.threshold:null],['arrPoint',lineB]]){
   const marker=el(id)
   marker.setAttribute('r',point?4.5/scale:0)
   if(point){marker.setAttribute('cx',point.x);marker.setAttribute('cy',point.z)}
  }
  el('mapZoom').textContent=zoom>whole()*1.02?'Tüm bölge':live?'Uçağa dön':from.value&&to.value?'Rotaya dön':'Yakınlaş'
  // Each label takes the first free place around its field.
  const top=el('dayBar'),taken=[[w-150,0,w,96],[0,0,62,74],[top.offsetLeft-(w>640?80:4),0,top.offsetLeft+(w>640?80:190),58]]
  // Far out, a field is a dot; its name appears on the way in.
  const dots=!detail&&scale<.0026
  el('survey')?.setAttribute('opacity',scale>.004?1:0)
  for(const {a,b,leader} of names){
   b.classList.toggle('dot',dots);b.classList.toggle('minor',dots&&a.kind!==undefined&&a.kind!=='civil')
   const offset=a.side?worldPoint(a,a.side*a.pair,0):a,x=px(offset.x),y=py(offset.z)
   b.hidden=x<0||x>w||y<0||y>h;leader.style.display=b.hidden||dots?'none':''
   if(b.hidden)continue
   if(dots){b.title=a.name;b.style.left=(x-b.offsetWidth/2)+'px';b.style.top=(y-b.offsetHeight/2)+'px';continue}
   const bw=b.offsetWidth,bh=b.offsetHeight
   const first={LTAF:[-.72,.9],LTDB:[-1.15,.35],LTAG:[.1,-1.35],LTFG:[-.15,-1.4],LTAN:a.side<0?[-1.12,-.75]:[.12,.35]}[a.code]
   const spots=[first||[.12,-1.35],[.12,-1.35],[-1.12,-1.35],[.12,.5],[-1.12,.5],[-.5,-1.7],[-.5,.9],[.3,-2.6],[-1.3,-2.6],[.3,1.7],[-1.3,1.7],[-.5,-3.4],[-.5,2.8],[.3,-4.3],[.3,3.4]]
   let best=null,cost=1e9
   for(const [i,[u,v]] of spots.entries()){
    const l=Math.max(4,Math.min(w-bw-4,x+u*bw)),t=Math.max(4,Math.min(h-bh-5,y+v*bh)),box=[l-4,t-4,l+bw+4,t+bh+4]
    let hit=i*20
    for(const q of taken)hit+=Math.max(0,Math.min(q[2],box[2])-Math.max(q[0],box[0]))*Math.max(0,Math.min(q[3],box[3])-Math.max(q[1],box[1]))
    if(x>l-6&&x<l+bw+6&&y>t-6&&y<t+bh+6)hit+=2500
    if(hit<cost){cost=hit;best=box}
   }
   let left=best[0]+4,top=best[1]+4
   if(detail){left=8+(a.side>0?bw+6:0);top=h-bh-37}
   taken.push([left-4,top-4,left+bw+4,top+bh+4])
   b.style.left=left+'px';b.style.top=top+'px'
   const edgeX=Math.min(left+bw-6,Math.max(left+6,x)),edgeY=Math.min(top+bh-3,Math.max(top+2,y))
   leader.setAttribute('d','M'+offset.x+' '+offset.z+' l'+(edgeX-x)/scale+' '+(edgeY-y)/scale)
  }
  const bar=scale>.15?500:scale>.07?1000:scale>.012?5000:scale>.006?10000:50000
  el('scaleBar').style.width=bar*scale+'px'
  el('scaleBar').textContent=bar<1000?'500 m':bar/1000+' km'
  const boxes=names.filter(n=>!n.b.hidden&&!dots).map(({b})=>[b.offsetLeft-6,b.offsetTop-5,b.offsetLeft+b.offsetWidth+6,b.offsetTop+b.offsetHeight+5])
  const frag=document.createDocumentFragment()
  if(!detail&&wide){
   for(const [name,x,z] of [['AKDENİZ',-260000,150000],['KARADENİZ',0,-590000],['EGE',-830000,-150000]]){
    const sea=document.createElement('span');sea.className='sea';sea.textContent=name
    sea.style.left=px(x)+'px';sea.style.top=py(z)+'px';frag.append(sea)
   }
  }
  boxes.push([top.offsetLeft-6,0,top.offsetLeft+top.offsetWidth+6,54])
  if(dots)for(const {b} of names)if(!b.hidden)boxes.push([b.offsetLeft,b.offsetTop,b.offsetLeft+b.offsetWidth,b.offsetTop+b.offsetHeight])
  const order=dots?labels.filter(l=>major.has(l[2])):wide?labels.filter(l=>l[3]==='city').concat(labels.filter(l=>l[3]!=='city'&&known.has(l[2]))):labels
  for(const [x,z,name,type] of order){
   const main=type==='city'||name==='Tarsus',margin=(main?6:4)*name.length+16
   let X=px(x),Y=py(z)
   if(detail||X<margin||X>w-margin||Y<24||Y>h-42||(!main&&type!=='town'&&scale<.017)||(!main&&!wide&&scale<.0075))continue
   const busy=(X,Y)=>X<margin||X>w-margin||boxes.some(([l,t,r,b])=>X+margin>l&&X-margin<r&&Y+16>t&&Y-16<b)
   // A field label over the town pushes its name to the nearest free side.
   const spot=(wide&&(main||known.has(name))?[[0,0],[0,24],[0,-24],[margin,0],[-margin,0],[0,44],[0,-44],[margin+16,26],[-margin-16,26],[margin+34,-16],[-margin-34,-16],[margin+80,0],[0,66]]:[[0,0]]).find(([a,b])=>!busy(X+a,Y+b))
   if(!spot)continue
   X+=spot[0];Y+=spot[1]
   const label=document.createElement('span')
   label.textContent=name.replace(/ Belediyesi$/,'');label.className=main?'city':type==='town'?'town':'village'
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
 return {open,sync,tick,hours,pilots,follow(list,red){mates=list;if(red)threats=red},reset(){points=[];time=last=-10;trace.setAttribute('d','')}}
}
