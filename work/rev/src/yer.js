// Room for three on the apron: each friend gets a stand of their own, the first
// to come nearest the way out, and the automatic taxi waits for the one ahead.
import {taxiRoute,nearest,SEATS} from './taxi.js'
import {localPoint} from './airports.js'
export function stands({f,multi,notify,moved}){
 const near=(o,p,d)=>Math.hypot(o.pos.x-p.x,o.pos.z-p.z)<d,down=()=>multi.pilots.filter(o=>o.ground&&o.pos)
 const spot=(r,k)=>taxiRoute(r,k).path[0]
 // A free stand behind the ones already there, so nobody is shut in; else any.
 function choose(r,skip=-1){
  const others=down();if(!others.length)return 0
  const taken=[...Array(SEATS).keys()].map(k=>k===skip||others.some(o=>near(o,spot(r,k),7))),last=taken.lastIndexOf(true)
  return last<0?0:last+1<SEATS?last+1:Math.max(0,taken.indexOf(false))
 }
 f.choose=r=>choose(r)
 let check=0,wait=0,told=false,passed=null
 return {choose,update(dt){
  if(!f.taxi||f.crash){f.hold=false;return}
  if((check-=dt)>0)return;check=.25
  const others=down(),{s}=nearest(f.taxi,f.pos)
  // Two who came at the same moment and saw nobody: one of them moves over.
  if(f.phase<5&&s<1){const o=others.find(o=>near(o,f.pos,5));if(o&&String(multi.id)>String(o.id)){const k=choose(f.origin,f.slot);if(k!==f.slot){f.seat(k);moved();notify('Yanındaki park yerine alındın')}}}
  // The deck is one lane for the way aft and the launch forward: whoever is still on
  // the stand leaves it only when nobody else is out there.
  const out=o=>{const l=localPoint(f.taxi.a,o.pos);return l.cross<(l.along<localPoint(f.taxi.a,f.pos).along?11:8.5)&&Math.abs(l.cross)<22&&l.along>-115&&l.along<100}
  const front=f.phase<5?null:f.sea&&s<4&&others.find(o=>o!==passed&&out(o))||others.find(o=>{const d=Math.hypot(o.pos.x-f.pos.x,o.pos.z-f.pos.z);if(d>40||o===passed)return false;const n=nearest(f.taxi,o.pos);return n.d<9&&n.s>s+3})
  wait=front&&front.vel.lengthSq()<1&&f.autoTaxi?wait+.25:0
  if(wait>25){passed=front;wait=0} // somebody who has left the game open does not close the deck
  f.hold=!!front&&front!==passed
  if(f.hold&&f.autoTaxi&&!told){told=true;notify('Öndeki uçak bekleniyor')}else if(!f.hold)told=false
 }}
}
