import {strict as assert} from 'node:assert'
import {Flight,kts} from './src/flight.js'
import {routes,nearestStrip,stripAt} from './src/airports.js'
import {elevations} from './src/land.js'
const ground=elevations(),dt=1/120
for(const r of routes){
 const f=new Flight(ground)
 f.reset('runway',r.key)
 assert.equal(stripAt(f.pos)?.id,r.id)
 assert.equal(Math.round(f.heading)||360,r.heading)
 assert.equal(f.pos.y,r.h)
 for(let x of [-22,0,22])for(let d=-700;d<r.length+700;d+=5)
   assert.equal(ground(r.x+x,r.threshold-r.sign*d),r.h)
 f.power=1
 for(let i=0;i<2000&&f.onGround&&!f.crash;i++)f.step(dt,{pitch:f.ias*kts>=140?.83:0})
 assert(!f.crash&&!f.onGround)
 const rotate=f.ias*kts
 f.toggleGear()
 for(let i=0;i<620;i++)f.step(dt)
 assert.equal(f.gear,0)
 assert(!f.crash&&f.agl>3)
 f.reset('landing',r.key)
 for(let i=0;i<3600&&!f.contactId&&!f.crash;i++)f.step(dt)
 assert.equal(f.touchdown?.key,r.key)
 assert(!f.crash)
 f.power=0;f.toggleChute()
 assert(f.deployed)
 for(let i=0;i<3500&&f.speed>.55;i++)f.step(dt,{brake:true})
 assert(!f.crash&&f.speed<.56&&f.runout<1000)
 console.log(r.label,Math.round(rotate),'kt kalkış',Math.round(f.touchSpeed),'kt temas',Math.round(f.runout),'m fren')
 f.reset('air',r.key)
 for(let i=0;i<600;i++)f.step(dt)
 assert(f.agl>200&&!f.crash)
}
const trip=new Flight(ground)
trip.power=1
while(trip.time<60&&!trip.crash){
 if(!trip.onGround&&trip.gearDown)trip.toggleGear()
 trip.step(dt,{pitch:trip.onGround&&trip.ias*kts>140?.83:0})
 if(trip.pos.z < -11200)break
}
assert(!trip.crash&&trip.pos.z<-11200)
assert.equal(nearestStrip(trip.pos).id,'E')
console.log('Bozkır 36 → Gölova 36R kesintisiz geçiş',trip.time.toFixed(1),'s')
