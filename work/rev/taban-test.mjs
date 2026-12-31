// Nothing of an aircraft may touch the ground on take-off or landing but its tyres,
// with the stick held right back, on runways and on the ship. node taban-test.mjs
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Flight,kts} from './src/flight.js'
import {deckAt,sea,byKey} from './src/airports.js'
import {V} from './src/geo.js'
const NAMES=['F-16','F-4','F-22','Typhoon','F-35B','KC-135','E-7T','F/A-18E','KAAN','A350','777'],P=JSON.parse(readFileSync(new URL('./taban-olcu.json',import.meta.url))),dt=1/60,p=V(),at=V()
const floor=(x,z)=>deckAt({x,z})??(Math.hypot(x-sea.x,z-sea.z)<9000?0:byKey('LTFM-17R').h)
function make(k){const f=new Flight(floor);Object.assign(f,{kind:k,phantom:k===1,raptor:k===2,typhoon:k===3,lightning:k===4,tanker:k===5,awacs:k===6,hornet:k===7,kaan:k===8,airliner:k>8,triple:k===10,heavy:k===5||k===6||k>8});return f}
// Clearance of tyres and of everything else, as drawn.
function gap(f,k){let tyre=99,body=99
 for(const [x,y,z] of P[k])for(const s of [1,-1]){p.set(x*s,y,z).applyQuaternion(f.att);at.copy(f.pos).add(p);at.y+=f.rise
  const near=Math.abs(f.pos.x-sea.x)<160&&Math.abs(f.pos.z-sea.z)<160,h=near?deckAt(at):f.pos.y-f.agl;if(h===null)continue
  if(y<.45)tyre=Math.min(tyre,at.y-h);else if(!(k===6&&y<.99&&z>9))body=Math.min(body,at.y-h)}
 return [tyre,body]}
let bad=0
function watch(f,k,name,go,time){
 let tyre=99,body=99,jump=0,old=f.pos.y+f.rise,off=0,offAt=0,after=null,nose=0
 for(let i=0;i<time/dt&&!f.crash&&!(off&&f.time-offAt>9)&&!(name[0]==='i'&&f.onGround&&f.speed<3);i++){
  const was=f.onGround;f.step(dt,go(f,i*dt));const y=f.pos.y+f.rise;jump=Math.max(jump,Math.abs(y-old)-Math.abs(f.vel.y)*dt*1.5);old=y
  if(f.agl<20){const [t,b]=gap(f,k);tyre=Math.min(tyre,t);body=Math.min(body,b);nose=Math.max(nose,f.pitch)}
  if(was&&!f.onGround&&!off){off=f.ias*kts;offAt=f.time}
  if(off&&after===null&&f.time-offAt>=4)after=f.agl
 }
 const ok=!f.crash&&tyre>-.12&&body>.05&&jump<.12;if(!ok)bad++
 console.log((ok?'tamam ':'HATA  ')+NAMES[k].padEnd(8),name.padEnd(16),'teker',tyre.toFixed(2),'govde',body.toFixed(2),'burun',(nose*57.3).toFixed(1),'sicrama',jump.toFixed(2),off?'kalkis '+off.toFixed(0)+' kt, 4 sn sonra '+(after??0).toFixed(0)+' m':'inis '+f.touchSpeed.toFixed(0)+' kt '+f.impact.toFixed(1)+' m/s',f.crash)
}
for(let k=0;k<11;k++){
 const f=make(k),fast=[70,80,70,68,70,76,74,70,70,80,84][k]
 f.reset('runway','LTFM-17R');watch(f,k,'cubuk sonuna dek',f=>({gas:1,pitch:f.ias>fast||!f.onGround?1:0}),45)
 f.reset('runway','LTFM-17R');watch(f,k,'yumusak',f=>({gas:1,pitch:f.ias>fast&&f.onGround?.8:0}),50)
 // A pilot on the slope who pulls right back before the wheels meet the runway.
 f.reset('landing','LTFM-17R');watch(f,k,'inis, geri cek',f=>{const h=f.agl,vy=h>14?-4.05:-1.8;return {pitch:f.onGround?(f.ias<58?1:.2):h<(f.heavy?.7:2.2)?1:h<7?Math.max(-.2,Math.min(.8,(-1.4-f.vel.y)*.35)):Math.max(-.4,Math.min(.4,(vy-f.vel.y)*.12)),gas:f.onGround?-1:h<5?-1:Math.max(-1,Math.min(1,((f.heavy?74:73)-f.ias)*.3)),brake:f.onGround&&f.speed<50}},110)
 if([1,4,7].includes(k)){
  f.reset('runway','TCGA-28');watch(f,k,'gemi, cubuk geri',f=>({gas:1,pitch:1}),12)
  f.reset('runway','TCGA-28');watch(f,k,'gemi, yumusak',f=>({gas:1,pitch:f.onGround?0:.12}),12)
 }
}
assert.equal(bad,0);console.log('alt surtmesi yok')
