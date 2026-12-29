// The ship: stand, taxi, launch, approach, hook, wire. node gemi-test.mjs
import assert from 'node:assert/strict'
import {Flight,kts} from './src/flight.js'
import {deckAt,deck,sea,shipRoute,localPoint,byKey} from './src/airports.js'
import {advance,STANDS} from './src/taxi.js'
import {stands} from './src/yer.js'
const floor=(x,z)=>deckAt({x,z})??0,dt=1/120
function make(kind){const f=new Flight(floor);f.phantom=kind===1;f.lightning=kind===4;f.hornet=kind===7;f.kind=kind;return f}
assert.equal(byKey('TCGA-28'),shipRoute)
for(const kind of [1,4,7]){
 // Stand to launch line, by itself.
 let f
 for(const k of [2,1,0]){
 f=make(kind);f.choose=()=>k;f.reset('apron','TCGA-28');assert(f.taxi&&f.sea&&f.pos.y===sea.h&&f.slot===k)
 let n=0,edge=99,turn=0
 while(f.taxi&&n++<120*200&&!f.crash){if(f.phase<5)advance(f);else if(!f.autoTaxi&&!f.taxi===false)f.autoTaxi=true;f.step(dt,{});const p=localPoint(sea,f.pos);edge=Math.min(edge,16-Math.abs(p.cross));turn=Math.max(turn,f.deviation)}
 let p=localPoint(sea,f.pos);console.log(kind,'yer',k,'sapma',turn.toFixed(1),'taksi',(n*dt).toFixed(0)+' s','cross',p.cross.toFixed(1),'along',p.along.toFixed(1),'kenar',edge.toFixed(1),f.crash,f.linedUp)
 assert(!f.crash&&f.linedUp&&edge>4)}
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
// Three friends: everybody has a stand, and the one behind waits for the one ahead.
{const all=[],told=[];for(let i=0;i<3;i++){const f=make(1);f.id=i+1;const others=()=>all.filter(o=>o!==f).map(o=>({id:o.id,pos:o.pos,vel:o.vel,ground:o.onGround}));f.keep=stands({f,multi:{id:f.id,get pilots(){return others()}},notify:s=>told.push(s),moved(){}});f.reset('apron','TCGA-28');all.push(f)}
 assert.deepEqual(all.map(f=>f.slot),[0,1,2])
 // Two who saw nobody land on the same stand; one moves over.
 all[1].seat(0);for(let i=0;i<60;i++)all.forEach(f=>f.keep.update(dt));assert(all[1].slot!==0&&all[0].slot===0)
 let near=99;const gone=[];for(const f of all){f.phase=5;f.rpm=60;f.autoTaxi=true}all[0].autoTaxi=false
 for(let i=0;i<120*420&&gone.length<3;i++){if(i===120*10)all[0].autoTaxi=true;for(const f of all)if(!gone.includes(f)){f.keep.update(dt);f.step(dt,{});if(f.linedUp){gone.push(f);f.pos.y=900;f.onGround=false}}
  const g=all.filter(f=>!gone.includes(f));for(const a of g)for(const b of g)if(a!==b)near=Math.min(near,a.pos.distanceTo(b.pos))}
 console.log('uc ucak sirasi',gone.map(f=>f.id).join(),'en yakin',near.toFixed(1),'m',told[0]);assert(gone.length===3&&near>13)}
// The same on land.
{const a=make(0),b=make(0);a.surface=b.surface=()=>0;a.reset('apron','LTAN-01');b.choose=()=>1;b.reset('apron','LTAN-01');console.log('karada ara',a.pos.distanceTo(b.pos).toFixed(0),'m');assert(a.pos.distanceTo(b.pos)>25)}
console.log('gemi tamam')
