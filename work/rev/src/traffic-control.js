import {localPoint,stripAt,ways as routes,places as airports} from './airports.js'
import bands from './frekans.json' with {type:'json'}
// Units, their frequencies and who works which piece of sky.
// Published frequencies (work/maps/frekans.py). A field without one of its own
// answers on the military common channel.
export const tuned=v=>Number.isInteger(v)?v.toFixed(1):String(v)
export const published=a=>bands[a.icao||a]||{}
export const towers={}
// Approach units of the rest of the country: name, frequency, centre, range.
const at=(name,f,lat,lon,r)=>({name,f,x:(lon-35.2)*89040,z:(36.97-lat)*110970,r})
export const radars={istanbul:at('İstanbul Yaklaşma','120.5',41.2,28.9,170000),izmir:at('İzmir Yaklaşma','119.5',38.4,27.2,150000),
 dalaman:at('Dalaman Yaklaşma','119.225',36.9,28.6,95000),esenboga:at('Esenboğa Yaklaşma','119.1',40.1,32.9,150000),
 samsun:at('Samsun Yaklaşma','118.175',41.1,35.9,130000),trabzon:at('Trabzon Yaklaşma','120.1',40.8,39.9,120000),
 erzurum:at('Erzurum Yaklaşma','118.1',39.6,42.0,180000),diyarbakir:at('Diyarbakır Yaklaşma','122.1',37.9,40.5,170000),
 gaziantep:at('Gaziantep Yaklaşma','120.1',37.2,37.6,110000),kayseri:at('Kayseri Yaklaşma','122.1',38.8,35.6,100000),adana:{name:'Adana Yaklaşma',f:'126.5',x:5000,z:0,r:88000},konya:{name:'Konya Yaklaşma',f:'124.4',x:-235000,z:-112000,r:78000},
 antalya:{name:'Antalya Yaklaşma',f:'124.35',x:-262000,z:70000,r:74000},ankara:{name:'Ankara Kontrol',f:'132.7'}}
export const home={LTAG:'adana',LTAF:'adana',LTDB:'adana',LTFG:'antalya',LTAN:'konya'}
for(const a of airports){
 const f=published(a);towers[a.code]=tuned(f.twr||f.app||122.1)
 if(a.sea)home[a.code]='izmir'
 if(!a.generic)continue
 home[a.code]=Object.keys(radars).filter(k=>radars[k].r).sort((p,q)=>Math.hypot(a.x-radars[p].x,a.z-radars[p].z)/radars[p].r-Math.hypot(a.x-radars[q].x,a.z-radars[q].z)/radars[q].r)[0]
}
const icao=u=>airports.find(a=>a.code===u).icao.toLowerCase()
// Ground control and the broadcast are units of their own: 'gnd:CODE', 'atis:CODE'.
export function station(u){
 const [kind,code]=u.includes(':')?u.split(':'):['twr',u]
 if(radars[u])return {kind:'radar',name:radars[u].name,f:radars[u].f}
 const a=airports.find(a=>a.code===code)
 if(kind==='twr')return {kind,name:a.name+' Kule',f:towers[code],code}
 return {kind,name:a.name+(kind==='gnd'?' Yer':' ATIS'),f:tuned(published(a)[kind]),code}
}
const winds=[50,230,30,210,80,260,10,190]
// Knots that belong to each direction in the recorded weather reports.
export const windKnots={50:6,230:8,30:5,210:9,80:7,260:10,10:6,190:11}
export const windFor=r=>winds.reduce((a,b)=>Math.abs(b-r.heading%360)<Math.abs(a-r.heading%360)?b:a)
const feet=3.28084,thousand=y=>Math.max(1,Math.min(40,Math.round(y*feet/1000)))
const step=v=>Math.max(200,Math.min(700,Math.round(v/20)*20))
export function sector(p,now){
 const inside=(k,m)=>Math.hypot(p.x-radars[k].x,p.z-radars[k].z)<radars[k].r+m
 if(now&&now!=='ankara'&&inside(now,5000))return now
 return Object.keys(radars).filter(k=>k!=='ankara'&&inside(k,0)).sort((a,b)=>Math.hypot(p.x-radars[a].x,p.z-radars[a].z)/radars[a].r-Math.hypot(p.x-radars[b].x,p.z-radars[b].z)/radars[b].r)[0]||'ankara'
}
// Events are derived from simulation state. A new plan, a go-around or a
// touchdown invalidates queued calls from the previous flight segment.
// unit: 'LTAG' (tower) or a radar key. A line is 'role token token…'.
export function controller(transmit){
 let state='',arrival='',lastContact=0,departed=false,low=Infinity,prior=null,unit='',calls=0,last=null,told=0,vector='',speed=0,height=Infinity,gear=true,hooked=false
 function reset(f,restored=false){
  hooked=false;state='';arrival='';prior=null;low=Infinity;lastContact=f.contactId;calls=0;last=null;told=f.time;vector='';speed=0;height=Infinity;gear=f.gearDown
  departed=f.mode==='landing'||(restored&&f.hasFlown)
  unit=departed&&!f.onGround?(f.agl<1100?f.target.code:sector(f.pos)):f.origin.code
  if(restored&&f.onGround&&f.hasFlown)state='landed'
 }
 const freq=u=>towers[u]||radars[u].f,to=u=>'to.'+(towers[u]?icao(u):u)
 // A frequency change: instruction, read-back, the click of the selector.
 function handoff(next,before=[]){
  const from=unit,role=towers[from]||from.includes(':')?'k':'r';unit=next
  return [role+' id '+before.concat(to(next),'f.'+freq(next)).join(' '),
   'p f.'+freq(next)+' '+(towers[next]?'to.'+icao(next):'radar.'+next)+' bye id.','tune '+next]
 }
 const ground=r=>published(airports.find(a=>a.code===r.code)).gnd?'gnd:'+r.code:r.code
 function update(f){
  const send=(stage,r,lines,clear=false)=>{
   if(stage===state)return
   state=stage;prior=r
   transmit(stage,r,lines,clear)
  }
  if(f.crash)return
  callouts(f)
  const origin=f.origin,wind=r=>'w.'+windFor(r)
  if(f.onGround){
   if(f.contactId!==lastContact){
    lastContact=f.contactId
    if(f.touchdown?.sea)send('landed',f.touchdown,f.vtol?['k id sea.vert','p roger id.']:['p id sea.touch','k id sea.wire'],true)
    else if(f.touchdown)send('landed',f.touchdown,['p id touch','k id touch','p vacate id.'],true)
    return
   }
   if(f.hasFlown){
    if(state==='landed'&&f.touchdown&&!stripAt(f.pos,3)){
     const g=tuned(published(airports.find(a=>a.code===f.touchdown.code)).gnd||121.9)
     send('clear',f.touchdown,['p tower id clear','k id clear f.'+g,'p f.'+g+' thanks id.'],true)
    }
    return
   }
   // The first call of a flight listens to the broadcast, where there is one.
   const first=lines=>{
    const got=published(airports.find(a=>a.code===origin.code))
    if(state||!got.atis)return lines
    return ['tune atis:'+origin.code,'r atis.'+icao(origin.code)+' inuse runway wind.'+windFor(origin)+' wx','tune '+unit,'p atisok id.',...lines]
   }
   // The ship has a deck of its own way: fuel, the marshaller, the line, the launch.
   if(origin.sea){
    const left=f.taxi?f.taxi.length-f.progress:0
    if(f.taxi&&f.phase<4){if(state!=='start')send('start',origin,['tune '+unit,'p tower id sea.ready','k id sea.start','p startok id.'])}
    else if(f.taxi&&left>70)send('taxi',origin,['p id sea.taxi','k id sea.taxi','p roger id.'])
    else if(f.taxi)send('line',origin,['p id sea.line','k id sea.line'],true)
    else send('takeoff',origin,['p tower id ready','k id '+wind(origin)+' sea.go','p go id.'])
    return
   }
   if(f.taxi){
    const left=f.taxi.length-f.progress,g=ground(origin),call=g===origin.code?'tower':'ground'
    if(f.phase<4){
     if(state!=='start'){unit=g;send('start',origin,['tune '+g,...first(['p '+call+' id start','k id '+call+' start','p startok id.'])])}
    }else if(left>110)send('taxi',origin,['p id taxi','k id runway taxi','p runway taxiok id.'])
    else if(state!=='line'){
     const over=unit!==origin.code?handoff(origin.code):[]
     send('line',origin,[...over,'k id runway line','p runway line id.'],true)
    }
   }else send('takeoff',origin,first(['p tower id runway ready','k id '+wind(origin)+' runway go','p runway go id.']))
   return
  }
  if(!departed){
   if(f.agl<6)return
   departed=true;told=f.time
   if(unit!==origin.code&&unit.includes(':'))unit=origin.code
   send('airborne',origin,['k id air'],true)
   return
  }
  // Prefer the selected threshold. For a local flight infer the runway
  // only when actually approaching from the correct side.
  let r=f.hasRoute?f.target:null
  if(!r){
   if(state==='final'||state==='inbound')r=prior
   else if(f.gearDown&&f.agl<800)r=routes.find(a=>{
    const p=localPoint(a,f.pos),d=-p.along-a.length*.5
    return d>300&&d<8000&&Math.abs(p.cross)<Math.max(90,.14*d)&&f.vel.x*a.dx+f.vel.z*a.dz>f.speed*.94
   })
  }
  const p=r?localPoint(r,f.pos):null,d=r?-p.along-r.length*.5:Infinity,cross=r?Math.abs(p.cross):Infinity
  const towards=r?f.vel.x*r.dx+f.vel.z*r.dz:0,far=r?Math.hypot(d,cross):Infinity
  if(r&&arrival!==r.key){
   if(arrival&&(state==='final'||state==='inbound')){state='';transmit('change',r,[],true)}
   arrival=r.key;low=Infinity;vector=''
  }
  if(state==='final'&&r){
   low=Math.min(low,f.agl)
   if((f.agl>low+32&&f.vel.y>3)||d< -r.length||towards<0){
    send('around',r,['p id around','k id around','p roger id.'],true)
    told=f.time;low=Infinity
   }
   return
  }
  const level=(h,up)=>[3,4,6,8,10,12,15,18].reduce((a,b)=>(up?b*1000>h*feet+1500:true)&&Math.abs(b*1000-h*feet)<Math.abs(a*1000-h*feet)?b:a,up?18:3)
  if(r&&Number.isFinite(d)&&d>=0&&f.agl<=2200&&towards>=25){
   const settled=!(state==='around'&&(d<1200||f.vel.y>1))
   if(settled&&d<5000&&cross<Math.max(70,.12*d)&&towards>f.speed*.89&&f.agl<550&&f.vel.y<3){
    low=f.agl
    const join=unit!==r.code?handoff(r.code):[]
    if(r.sea)send('final',r,[...join,'p tower id sea.final','k id '+wind(r)+' sea.land','p land id.'],true)
    else send('final',r,[...join,'p tower id runway final','k id '+wind(r)+' runway land','p runway land id.'],true)
    return
   }
   if(settled&&d<19000&&d>5200&&cross<4500&&towards>f.speed*.55&&state!=='inbound'){
    const join=unit!==r.code?handoff(r.code,['here']):[]
    send('inbound',r,[...join,r.sea?'p tower id inbound':'p tower id runway inbound',r.sea?'k id sea.cont':'k id tower cont','p cont id.'])
    return
   }
  }
  // Everything below is spoken to radar, one exchange at a time.
  if(state==='inbound'&&far<26000)return
  const now=f.time,here=sector(f.pos,towers[unit]?undefined:unit),alt=f.pos.y
  if(towers[unit]){
   // Tower hands over once clear of the circuit.
   if(now-told<9||f.agl<240&&state!=='around')return
   if(far<13000&&f.agl<1200&&state==='around')return
   told=now
   send('radar'+calls++,origin,[...handoff(here),'p radar.'+here+' id climb a.'+thousand(alt),'r id radar.'+here+' contact up.'+level(alt,true),'p up.'+level(alt,true)+' id.'])
   last=here;return
  }
  if(here!==unit){
   const old=unit;told=now
   send('sector'+calls++,origin,[...handoff(here,['leave']),'p radar.'+here+' id a.'+thousand(alt)+' hello','r id radar.'+here+' swap','p roger id.'],old==='')
   last=here;return
  }
  if(now-told<22)return
  if(r&&vector!==r.key&&far<62000&&far>21000&&home[r.code]===here){
   // Steer for a point 12 km out on the extended centreline.
   const x=r.threshold.x-r.dx*12000,z=r.threshold.z-r.dz*12000
   const h=(Math.round(Math.atan2(x-f.pos.x,f.pos.z-z)*18/Math.PI)+36)%36*10||360,down=[3,4,6,8,10,12,15,18].find(v=>v*1000>r.h*feet+2000)||18
   vector=r.key;told=now
   send('vector'+calls++,r,['r id radar.'+here+' vector for.'+r.icao.toLowerCase()+' h.'+h+' '+(alt*feet>down*1000+600?'down.':'up.')+down,'p h.'+h+' '+(alt*feet>down*1000+600?'down.':'up.')+down+' id.','r id runway cleared','p runway cleared id.'])
   return
  }
  if(now-told>150){
   told=now
   send('report'+calls++,origin,['r id report','p a.'+thousand(alt)+' s.'+step(f.ias*1.943844)+' id.','r id roger'])
  }
 }
 // Crew voice inside the cockpit. It never waits for the radio.
 function callouts(f){
  const kt=f.ias*1.943844,say=(key,first)=>transmit('crew',f.origin,['c '+key],false,first)
  if(f.onGround&&!f.hasFlown&&!f.taxi){
   for(const v of [80,100,120,140,150])if(speed<v&&kt>=v){say(v===150?'v.150 ready':'v.'+v,true);break}
   speed=kt
  }
  if(!f.onGround){
   if(gear&&!f.gearDown&&f.agl>8&&f.vel.y>1&&f.agl<900)say('positive')
   if(!gear&&f.gearDown)say('down')
   if(f.hook>.9&&!hooked){hooked=true;say('hook')}
   gear=f.gearDown
   if(f.gearDown&&f.vel.y<-.5)for(const v of [1000,500,200,100,50,30,10])if(height>v/feet&&f.agl<=v/feet){say('h.'+v,v<=100);break}
   height=f.vel.y<-.5?f.agl:Infinity
  }
 }
 return {reset,update,get stage(){return state},get unit(){return unit},get frequency(){return freq(unit)}}
}
