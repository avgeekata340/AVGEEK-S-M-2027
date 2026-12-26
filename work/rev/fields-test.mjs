import {strict as assert} from 'node:assert'
import {Flight,kts} from './src/flight.js'
import {routes,airports,worldPoint,nearestStrip,stripAt,direction,localPoint,finalDistance} from './src/airports.js'
import {elevations} from './src/land.js'
import {heights} from './src/region.js'
import {countryHeights} from './src/turkey.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const file=n=>readFileSync(new URL('../../konya/'+n,import.meta.url)),plain=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
const open=n=>plain(gunzipSync(file(n)))
const ground=elevations(new Uint16Array(plain(file('ground.bin'))),heights(open('relief.bin')),countryHeights(open('tr-relief.bin'))),dt=1/120
// The five surveyed fields; country-test.mjs covers the rest.
const own=routes.filter(r=>!r.generic)
assert.equal(new Set(own.map(r=>r.key)).size,14)
assert.equal(new Set(routes.map(r=>r.key)).size,routes.length)
for(const [i,j,expected] of [[0,1,13.1],[0,2,33.8],[1,2,21.2]]){
 const a=airports[i].arp,b=airports[j].arp
 assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)/1000-expected)<.15)
}
for(const r of own){
 const f=Object.assign(new Flight(ground),{phantom:process.argv.includes("--phantom")})
 f.reset('runway',r.key)
 assert.equal(stripAt(f.pos)?.id,r.id)
 assert(Math.abs(f.heading-r.heading)<.001)
 assert.equal(f.pos.y,r.h)
 for(let x of [-r.width/2,0,r.width/2])for(let d=-720;d<r.length+720;d+=20){
  const p=worldPoint(r,x,d-r.length/2)
  assert.equal(ground(p.x,p.z),r.h)
 }
 f.power=1
 for(let i=0;i<2000&&f.onGround&&!f.crash;i++)f.step(dt,{pitch:f.ias*kts>=140?.83:0})
 assert(!f.crash&&!f.onGround)
 const rotate=f.ias*kts
 f.toggleGear()
 for(let i=0;i<620;i++)f.step(dt)
 assert.equal(f.gear,0)
 assert(!f.crash&&f.agl>3)
 f.reset('landing',r.key)
 assert(Math.abs(direction(f).delta)<.0001)
 assert(Math.abs(direction(f).distance-finalDistance)<.01)
 for(let i=0;i<11000&&!f.contactId&&!f.crash;i++)f.step(dt)
 assert.equal(f.touchdown?.key,r.key)
 assert(direction(f).remaining>1500&&!f.crash)
 assert(f.time>55&&f.time<70)
 const offset=localPoint(r,f.pos).along+r.length/2
 assert(offset>150&&offset<390,r.key+' touchdown '+offset)
 f.power=0;f.toggleChute();f.speedbrake=true
 assert(f.deployed)
 for(let i=0;i<3500&&f.speed>.55;i++)f.step(dt,{brake:true})
 assert(!f.crash&&f.speed<.56&&f.runout<1000)
 assert.equal(f.speedBrakeAngle,60)
 console.log(r.label,Math.round(rotate),'kt kalkış',Math.round(f.touchSpeed),'kt temas',Math.round(f.runout),'m fren')
 f.reset('landing',r.key)
 assert(!f.toggleChute().includes('açılıyor'))
 f.speedbrake=true
 for(let i=0;i<210;i++)f.step(dt)
 assert.equal(f.speedBrakeAngle,43)
}
const f=Object.assign(new Flight(ground),{phantom:process.argv.includes("--phantom")})
f.reset('runway','LTAG-23','LTDB-21R');f.power=1
let best=1e10
while(f.time<240&&!f.crash){
 if(!f.onGround&&f.gearDown)f.toggleGear()
 const d=direction(f)
 best=Math.min(best,d.distance)
 if(d.distance<1200)break
 const bank=Math.max(-.86,Math.min(.86,d.delta*3))
 f.step(dt,{roll:f.onGround||f.agl<40?0:Math.max(-.47,Math.min(.47,(bank-f.roll)*1.6)),pitch:f.onGround?(f.ias*kts>140?.83:0):f.agl<180?.045:.014})
}
console.log('İncirlik → Çukurova',Math.round(best),'m kaldı',Math.round(f.time),'sn',f.crash)
assert(!f.crash&&best<1200&&nearestStrip(f.pos).code==='LTDB')
const {advance}=await import('./src/taxi.js')
for(const r of own){
 const f=Object.assign(new Flight(ground),{phantom:process.argv.includes("--phantom")})
 f.reset('apron',r.key)
 const p=f.pos.clone()
 f.power=1
 for(let i=0;i<200;i++)f.step(dt,{gas:1})
 assert.equal(f.speed,0)
 advance(f);advance(f);advance(f);advance(f);assert.equal(f.phase,3)
 for(let i=0;i<300;i++)f.step(dt)
 advance(f);advance(f);assert.equal(f.phase,4)
 for(let i=0;i<450;i++)f.step(dt)
 assert.equal(f.pos.distanceTo(p),0)
 advance(f);f.autoTaxi=true
 let worst=0
 for(let i=0;i<68000&&f.autoTaxi&&!f.crash;i++){f.step(dt);worst=Math.max(worst,f.deviation)}
 console.log('Taksi',r.key,Math.round(f.time),'sn',worst.toFixed(1),'m sapma',f.heading.toFixed(1),f.speed.toFixed(1),f.crash)
 assert(f.linedUp&&stripAt(f.pos)?.id===r.id&&!f.crash&&f.speed<.5&&worst<5)
 f.power=1
 for(let i=0;i<2000&&f.onGround&&!f.crash;i++)f.step(dt,{pitch:f.ias*kts>140?.83:0})
 assert(!f.onGround&&!f.crash)
}
