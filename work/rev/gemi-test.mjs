// The ship: stand, taxi, launch, approach, hook, wire. node gemi-test.mjs
import assert from 'node:assert/strict'
import {Flight,kts} from './src/flight.js'
import {deckAt,deck,sea,shipRoute,localPoint,byKey} from './src/airports.js'
import {advance} from './src/taxi.js'
const floor=(x,z)=>deckAt({x,z})??0,dt=1/120
function make(kind){const f=new Flight(floor);f.phantom=kind===1;f.lightning=kind===4;f.kind=kind;return f}
assert.equal(byKey('TCGA-28'),shipRoute)
for(const kind of [1,4]){
 // Stand to launch line, by itself.
 let f=make(kind);f.reset('apron','TCGA-28');assert(f.taxi&&f.sea&&f.pos.y===sea.h)
 let n=0,edge=99
 while(f.taxi&&n++<120*200&&!f.crash){if(f.phase<5)advance(f);else if(!f.autoTaxi&&!f.taxi===false)f.autoTaxi=true;f.step(dt,{});const p=localPoint(sea,f.pos);edge=Math.min(edge,16-Math.abs(p.cross))}
 let p=localPoint(sea,f.pos);console.log(kind,'taksi',(n*dt).toFixed(0)+' s','cross',p.cross.toFixed(1),'along',p.along.toFixed(1),'kenar',edge.toFixed(1),f.crash,f.linedUp)
 assert(!f.crash&&f.linedUp)
 // Launch.
 for(const from of ['taksi','cizgi']){
  if(from==='cizgi')f.reset('runway','TCGA-28')
  let low=1e9,left=0;for(let i=0;i<120*14;i++){f.step(dt,{gas:1,pitch:f.onGround?0:.12});if(!f.onGround){left||=f.ias*kts;low=Math.min(low,f.pos.y)}}
  console.log(kind,from,'kalkis hizi',left.toFixed(0),'kt en alcak',low.toFixed(1),'m, 14 s sonra',f.pos.y.toFixed(0),'m',f.crash);assert(!f.crash&&low>14&&f.pos.y>60)
 }
 // Approach held on the slope by a simple pilot.
 for(const off of [0,8]){
 f.reset('landing','TCGA-28');let down=0
 for(let i=0;i<120*90&&!f.crash&&!(f.onGround&&f.speed<.5);i++){
  const q=localPoint(deck,f.pos),d=-q.along-101+44,want=sea.h+d*Math.tan(3*Math.PI/180),v=f.vel.y+ (f.onGround?0:0)
  const vy=-4.05+(want-f.pos.y)*.35,pitch=f.onGround?0:Math.max(-.4,Math.min(.4,(vy-f.vel.y)*.12)),gas=f.onGround?-1:Math.max(-1,Math.min(1,(73-f.ias)*.3))
  f.step(dt,{pitch,gas,roll:f.onGround?0:Math.max(-.2,Math.min(.2,(-(q.cross-off*Math.max(0,d/4000))*.01-(f.vel.x*-deck.dz+f.vel.z*deck.dx)*.05-f.roll*1.2)))})
  if(f.hook>.9&&!down)down=d
 }
 const q=localPoint(sea,f.pos);console.log(kind,'inis',f.crash||'tamam','halat',f.wire,'durus',q.along.toFixed(0),'cross',q.cross.toFixed(1),'temas',f.impact.toFixed(1),'m/s',f.touchSpeed.toFixed(0),'kt kanca',down.toFixed(0),'m once')
 assert(!f.crash&&f.wire!==null&&f.sea)}
}
// Without a hook the deck is too short.
{const f=make(0);f.reset('landing','TCGA-28');let h=0;for(let i=0;i<120*60&&!f.crash;i++){f.step(dt,{});h=Math.max(h,f.hook)}assert.equal(h,0)}
console.log('gemi tamam')
