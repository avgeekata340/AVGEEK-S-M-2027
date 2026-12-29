// Every runway of the country: takeoff, landing, taxi, and a recording for every word spoken.
import {Flight,kts} from './src/flight.js'
import {routes,airports,worldPoint,stripAt} from './src/airports.js'
import {elevations} from './src/land.js'
import {heights} from './src/region.js'
import {countryHeights} from './src/turkey.js'
import {controller,towers,radars,station,published} from './src/traffic-control.js'
import {resolve} from './src/voice.js'
import {advance} from './src/taxi.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const clips=JSON.parse(readFileSync(new URL('src/telsiz.json',import.meta.url)))
const file=n=>readFileSync(new URL('../../konya/'+n,import.meta.url)),plain=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),open=n=>plain(gunzipSync(file(n)))
const ground=elevations(new Uint16Array(plain(file('ground.bin'))),heights(open('relief.bin')),countryHeights(open('tr-relief.bin'))),dt=1/120
const fail={},add=(kind,key,why='')=>(fail[kind]??=[]).push(key+(why?' '+why:''))
const missing=new Set();let spoken=0
function talker(f,phantom){
 const logic=controller((stage,r,lines)=>{
  for(const line of lines){
   const [role,...tokens]=line.split(' ')
   if(role==='tune')continue
   for(const t of tokens){const k=resolve(t,stage==='crew'?'c':role,r,phantom);spoken++;if(!clips[k])missing.add(k)}
  }
 })
 logic.reset(f);return logic
}
for(const phantom of [false,true])for(const r of routes){
 const make=()=>Object.assign(new Flight(ground),{phantom})
 let f=make();f.reset('runway',r.key)
 let t=talker(f,phantom)
 if(stripAt(f.pos)?.id!==r.id)add('pist',r.key,'ucak pistte degil')
 let bump=0
 for(let x of [-r.width/2,0,r.width/2])for(let d=0;d<=r.length;d+=50){const p=worldPoint(r,x,d-r.length/2);bump=Math.max(bump,Math.abs(ground(p.x,p.z)-r.h))}
 if(bump>.01)add('zemin',r.key,bump.toFixed(1)+' m')
 f.power=1
 for(let i=0;i<2400&&f.onGround&&!f.crash;i++){f.step(dt,{pitch:f.ias*kts>=140?.83:0});if(i%12===0)t.update(f)}
 if(f.crash||f.onGround)add('kalkis',r.key,String(f.crash))
 f.toggleGear();for(let i=0;i<1800&&!f.crash;i++){f.step(dt);if(i%12===0)t.update(f)}
 if(f.crash)add('tirmanis',r.key,String(f.crash))
 f=make();f.reset('landing',r.key);t=talker(f,phantom)
 let low=1e9
 for(let i=0;i<11000&&!f.contactId&&!f.crash;i++){f.step(dt);if(i%12===0)t.update(f)}
 if(f.crash||f.touchdown?.key!==r.key)add('inis',r.key,String(f.crash||f.touchdown?.key||'temas yok'))
 else{f.power=0;f.toggleChute();f.speedbrake=true;for(let i=0;i<4200&&f.speed>.55&&!f.crash;i++){f.step(dt,{brake:true});if(i%12===0)t.update(f)}
  if(f.crash||f.speed>=.56)add('durus',r.key,String(f.crash||f.speed.toFixed(1)))}
 f=make();f.reset('apron',r.key);t=talker(f,phantom)
 advance(f);advance(f);advance(f);advance(f);for(let i=0;i<300;i++){f.step(dt);if(i%12===0)t.update(f)}
 advance(f);advance(f);for(let i=0;i<450;i++){f.step(dt);if(i%12===0)t.update(f)}
 advance(f);f.autoTaxi=true
 let worst=0
 for(let i=0;i<90000&&f.autoTaxi&&!f.crash;i++){f.step(dt);worst=Math.max(worst,f.deviation);if(i%60===0)t.update(f)}
 if(!f.linedUp||stripAt(f.pos)?.id!==r.id||f.crash||worst>=8)add('taksi',r.key,String(f.crash||('sapma '+worst.toFixed(0))))
}
// Words the short flights do not reach.
for(const a of airports)for(const k of ['k:tower.'+a.icao.toLowerCase(),'p:tower.'+a.icao.toLowerCase(),'r:to.'+a.icao.toLowerCase(),'p:to.'+a.icao.toLowerCase(),'r:for.'+a.icao.toLowerCase()])if(!clips[k])missing.add(k)
// The ship has no published frequencies.
const bands=Object.entries(towers).filter(([code])=>airports.some(a=>a.code===code)).flatMap(([code])=>['gnd','atis'].map(k=>published({icao:airports.find(a=>a.code===code).icao})[k]&&station(k+':'+code).f)).filter(Boolean)
for(const f of [...Object.values(towers),...bands,...Object.values(radars).map(v=>v.f)])for(const role of 'pkr')if(!clips[role+':f.'+f])missing.add(role+':f.'+f)
for(const k of Object.keys(radars))for(const c of ['p:radar.','r:radar.','k:to.','r:to.'])if(!clips[c+k])missing.add(c+k)
for(const r of routes)for(const role of 'pk')if(!clips[role+':'+r.number])missing.add(role+':'+r.number)
console.log('meydan',new Set(airports.map(a=>a.icao)).size,'pist yonu',routes.length,'telsiz sozcugu',spoken,'eksik kayit',missing.size,[...missing].slice(0,30).join(' '))
for(const [k,v] of Object.entries(fail))console.log(k,v.length,v.slice(0,40).join(' | '))
if(!Object.keys(fail).length&&!missing.size)console.log('HEPSI GECTI')
