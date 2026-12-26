import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controller} from './src/traffic-control.js'
import {Flight} from './src/flight.js'
import {routes,worldPoint} from './src/airports.js'
import {solo} from './src/aircraft.js'
import {checkpoint,restore,lastFlight} from './src/departure.js'
import {displaySmoke,canisters} from './src/smoke.js'
import {Scene,Vector3} from 'three'

const {resolve,decode}=await import('./src/voice.js')
const audio=new Uint8Array(readFileSync(new URL('../../konya/telsiz.bin',import.meta.url)))
const cues=JSON.parse(readFileSync(new URL('./src/telsiz.json',import.meta.url)))
let used=0
for(const [key,[start,length,text]] of Object.entries(cues)){
 assert(start===used&&length>1500&&start+Math.ceil(length/2)<=audio.length&&text,key);used+=Math.ceil(length/2)
}
assert.equal(used,audio.length)
const sample=decode(audio,cues['p:s.520'])
assert(Math.max(...sample)>.5&&cues['p:s.520'][2]==='hız 520 knot,')
const spoken=[]
function listen(phantom,events){
 return controller((stage,r,lines)=>{
  if(stage!=='crew')events.push(stage.replace(/\d+$/,''))
  for(const line of lines){
   const [role,...tokens]=line.split(' ')
   if(role==='tune'){spoken.push('   ⟳ '+tokens[0]);continue}
   const keys=tokens.map(t=>resolve(t,role,r,phantom))
   for(const k of keys)assert(cues[k],k)
   spoken.push('   '+role+' '+keys.map(k=>cues[k][2]).join(' '))
  }
 })
}
for(const r of routes)for(const phantom of [false,true]){
 const events=[],atc=listen(phantom,events),f=new Flight()
 const update=()=>{atc.update(f);atc.update(f)}
 f.reset('apron',r.key);atc.reset(f);update()
 f.phase=4;update()
 f.phase=5;f.progress=f.taxi.length-85;update()
 f.taxi=null;update()
 f.onGround=false;f.agl=30;f.hasFlown=true;update()
 assert.deepEqual(events,['start','taxi','line','takeoff','airborne'])
 f.time+=12;f.agl=900;f.pos.y=r.h+900;update()
 assert.equal(events.at(-1),'radar')
 f.reset('landing',r.key);atc.reset(f)
 const p=worldPoint(r,0,-r.length/2-8100)
 const pos=f.pos.clone()
 f.pos.set(p.x,r.h+445,p.z);f.agl=445;update()
 f.pos.copy(pos);f.agl=260;update()
 f.vel.y=10;f.agl=310;update()
 f.vel.y=-3;update()
 f.onGround=true;f.contactId=1;f.touchdown=r
 f.pos.set(r.x,r.h,r.z);update()
 f.pos.x+=r.dz*100;f.pos.z-=r.dx*100;update()
 assert.deepEqual(events.slice(6),['inbound','final','around','final','landed','clear'])
}
// A whole trip between every pair of fields: radar changes hands on the way
// and the destination tower has the aircraft before it lands.
let trip=''
for(const a of ['LTFG-26','LTAG-05','LTAN-19R'])for(const b of ['LTAN-01L','LTFG-08','LTAF-23'])if(a.slice(0,4)!==b.slice(0,4)){
 const events=[],atc=listen(false,events),f=new Flight();spoken.length=0
 f.reset('runway',a,b);atc.reset(f);atc.update(f)
 f.onGround=false;f.hasFlown=true;f.speed=250;f.ias=250;f.agl=1500;f.gearDown=false
 const r=f.target,gate=worldPoint(r,0,-r.length/2-13000),legs=[gate,worldPoint(r,0,-r.length/2-300)]
 f.pos.y=2600
 for(const g of legs)for(let left=1e9;left>400;){
  const dx=g.x-f.pos.x,dz=g.z-f.pos.z;left=Math.hypot(dx,dz)
  const v=g===legs[0]?240:80;f.vel.set(dx/left*v,g===legs[0]?0:-4,dz/left*v);f.pos.x+=dx/left*v;f.pos.z+=dz/left*v;f.time++;f.speed=v
  if(g===legs[1]){f.agl=left*.055+15;f.gearDown=true;f.pos.y=r.h+f.agl}
  atc.update(f)
 }
 assert.equal(atc.unit,r.code,a+b);assert.equal(events.at(-1),'final')
 if(a!=='LTAG-05'||b!=='LTAF-23')assert(events.filter(e=>e==='sector').length>=1&&events.includes('vector')&&events.includes('inbound'),a+b+events.join())
 if(process.argv.includes('--dialog'))console.log(a,'→',b,events.join(' ')+'\n'+spoken.join('\n'))
 trip+=events.length+' '
}
console.log('Telsiz: 14 yön, iki uçak ve meydanlar arası radar devirleri doğrulandı.',trip)
const mem=new Map()
globalThis.localStorage={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)}
const f=new Flight();f.reset('landing','LTAG-05');f.smoke=true;checkpoint(f)
const other=new Flight();restore(other,lastFlight());assert(other.smoke)
for(const small of [true,false]){
 const scene=new Scene()
 const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const stream=displaySmoke(scene,solo,small)
 assert.equal(scene.children.length,2)
 stream.reset();stream.update(f)
 for(const [k,o] of scene.children.entries()){
  const port=new Vector3(...solo.smokePorts[k]).applyQuaternion(f.att).add(f.pos)
  assert(o.visible&&o.geometry.instanceCount===1)
  assert(port.distanceTo(new Vector3().fromBufferAttribute(o.geometry.attributes.puff,0))<.01)
 }
 f.smoke=false;f.time+=.25;stream.update(f)
 assert(scene.children.every(o=>o.visible&&o.geometry.instanceCount===1))
 f.time+=13;stream.update(f)
 assert(scene.children.every(o=>!o.visible))
 f.smoke=true;stream.update(f);stream.reset()
 assert(scene.children.every(o=>!o.visible))
}
const jet=new Scene()
canisters(jet,solo)
assert(jet.children[0].children.length>=3)
console.log('İki kanat ucu, dumanı açma, kesme, dağılma, sıfırlama ve kayıt doğrulandı.')

import {items,gun,inspect,valid} from './src/stores.js'
const preset=[8,13,0,1,0,13,8]
assert.ok(valid(preset))
assert.equal(inspect(preset).balance,0)
assert.ok(!valid(Array(7).fill(8)))
assert.ok(!valid([8,-1,-1,-1,-1,-1,-1]))
assert.ok(!valid([-1,-1,1,-1,1,-1,-1]))
assert.ok(!valid([-1,-1,-1,gun,-1,-1,-1]))
assert.equal(items.filter(x=>x.type==='air'&&!x.usable).length,9)
console.log('V4 yük, denge, donanım ve çevrimdışı kontrolü geçti',items.length)

import {PerspectiveCamera,Quaternion} from 'three'
import {gimbal} from './src/gimbal.js'
{
 const ui={},node=id=>ui[id]??={setAttribute(){},style:{}}
 const aircraft={pos:new Vector3(0,500,0),att:new Quaternion(),surface:()=>0,agl:500}
 const sensor=gimbal(new Scene(),aircraft,node),camera=new PerspectiveCamera()
 sensor.toggle(true)
 assert.equal(sensor.enabled,false)
 sensor.equip(true);sensor.toggle(true);sensor.update(camera)
 const first=sensor.anchor.clone()
 aircraft.pos.z-=100; sensor.update(camera)
 assert.ok(Math.abs(sensor.anchor.z-first.z+100)<1e-6)
 assert.ok(first.project(camera).y<-.1)
 aircraft.att.setFromAxisAngle(new Vector3(0,1,0),Math.PI/2)
 sensor.update(camera)
 assert.ok(camera.getWorldDirection(new Vector3()).x<-.6)
 aircraft.att.identity();aircraft.pos.z=0;sensor.update(camera)
 node('focusLock').onclick();sensor.update(camera)
 console.log('V10 ileri takip ve yön değişimi geçti.')
 const point=sensor.anchor.clone()
 sensor.closer(-12000);sensor.update(camera)
 const start=camera.position.clone()
 const pivot=new Vector3(.87,.81,-2.82)
 const initial=aircraft.pos.clone()
 const previous=camera.quaternion.clone()
 for(let i=0;i<=720;i++){
  const t=i/720
  aircraft.pos.copy(initial).add(new Vector3(120*Math.sin(t*2*Math.PI),110*Math.sin(3*t),-760*t))
  aircraft.att.setFromAxisAngle(new Vector3(.2,1,.6).normalize(),t*6)
  sensor.update(camera)
  assert.equal(camera.fov,.3)
  assert.ok(camera.position.distanceTo(pivot.clone().applyQuaternion(aircraft.att).add(aircraft.pos))<1e-8)
  assert.ok(sensor.anchor.equals(point))
  const projected=point.clone().project(camera)
  assert.ok(Math.hypot(projected.x,projected.y)<1e-7)
  assert.ok(camera.quaternion.angleTo(previous)<.02)
  previous.copy(camera.quaternion)
 }
 assert.ok(camera.position.distanceTo(start)>700)
 sensor.toggle(false);sensor.toggle(true);sensor.update(camera)
 assert.ok(sensor.anchor.equals(point))
 node('recenter').onclick();sensor.update(camera)
 assert.ok(!sensor.anchor.equals(point))
 console.log('V7 hareketli sensör ve sabit odak 160× yakınlaştırmada 721 kare boyunca doğrulandı.')
 for(const fps of [30,60,120]){
  aircraft.pos.copy(initial);aircraft.att.identity();aircraft.time=0
  node('recenter').onclick();sensor.closer(-12000);sensor.update(camera);node('focusLock').onclick();sensor.update(camera)
  const focus=sensor.anchor.clone(),before=camera.quaternion.clone()
  for(let frame=1;frame<=fps*8;frame++){
   aircraft.time=frame/fps
   aircraft.pos.z=-150*aircraft.time
   sensor.update(camera)
   const projected=focus.clone().project(camera)
   assert.ok(Math.hypot(projected.x,projected.y)<1e-7)
   assert.ok(camera.quaternion.angleTo(before)<4.2/fps)
   before.copy(camera.quaternion)
  }
  assert.ok(camera.getWorldDirection(new Vector3()).z>.6)
  assert.ok(new Vector3(0,1,0).applyQuaternion(camera.quaternion).y>.6)
  assert.equal(camera.fov,.3)
  node('focusLock').onclick();sensor.update(camera)
  assert.ok(camera.getWorldDirection(new Vector3()).z<-.6)
  assert.equal(camera.fov,.3)
 }
 console.log('V9 otomatik arka görüş, ufuk düzeltme ve merkez kontrolü 30/60/120 FPS testlerinde geçti.')
 sensor.equip(false);assert.ok(!sensor.enabled&&ui.sensorTools.hidden)
 console.log('V5 gimbal, sabit bakış, yakınlaştırma ve sensör sökme kontrolü geçti.')
}

assert.equal(inspect([16,-1,-1,-1,-1,-1,-1]).error,'Denge bozuldu')
assert.equal(inspect([16,-1,-1,-1,-1,-1,16]).balance,0)
assert.equal(inspect([16,-1,-1,-1,-1,-1,16]).kg,1200)
assert.ok(valid([13,-1,-1,-1,-1,-1,-1]))
console.log('V6 kg, yuva dengesi ve 160× sabit odak kontrolü geçti.')

import {missions,requirement,rank} from './src/episodes.js'
assert.equal(missions.length,25)
for(const m of missions){
 assert.ok(valid(m.plan))
 assert.equal(inspect(m.plan).balance,0)
 assert.equal(requirement(m,m.plan),'')
 assert.ok(requirement(m,Array(7).fill(-1)))
 assert.equal(items[m.air].type,'air')
 assert.ok(['drop','glide'].includes(items[m.bomb].type))
}
assert.deepEqual([0,5,10,15,20,25].map(rank),['Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay','Albay'])
console.log('V11 · 25 görev, dengeli yükler, zorunlu kamera ve terfiler doğrulandı.')

import {inDropZone,releaseIn} from './src/drop-zone.js'
{
 const flight={pos:new Vector3(0,500,0),vel:new Vector3(0,0,-135),roll:0}
 const marker=new Vector3(0,0,-200)
 assert.ok(inDropZone(flight,marker))
 for(const [x,y,z] of [[-900,0,0],[0,510,-100],[0,0,900],[0,0,-2400]]){
  assert.ok(!inDropZone(flight,new Vector3(x,y,z)))
 }
 // Any height is fine and more height reaches farther. The wait is measured from the present position.
 const far=new Vector3(0,0,-4000)
 for(const y of [30,2700,9000]){flight.pos.y=y;assert.ok(inDropZone(flight,marker))}
 assert.ok(inDropZone(flight,far));flight.pos.y=500
 const wait=releaseIn(flight,far);assert.ok(wait>10&&wait<20)
 flight.pos.z=-675;assert.ok(Math.abs(releaseIn(flight,far)-(wait-5))<.01)
 flight.vel.z=-270;assert.ok(releaseIn(flight,far)<wait/2);flight.vel.z=-135
 flight.pos.z=0;assert.equal(releaseIn(flight,new Vector3(0,0,900)),null)
 flight.roll=1.1
 assert.ok(!inDropZone(flight,marker))
 flight.roll=0
 flight.vel.negate()
 assert.ok(!inDropZone(flight,marker))
 flight.pos.z=-190
 assert.ok(inDropZone(flight,marker))
 console.log('V18 · Her irtifadan bırakma, yön, yatış ve güncel geri sayım kontrolleri geçti.')
}

import {phantom} from './src/aircraft.js'
assert.equal(phantom.engines.length,2)
const glb=readFileSync(new URL('../../konya/phantom.glb',import.meta.url))
const parts=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).nodes
for(const name of ['Body','Tail1','Tail-1','Gear0','Gear1','Gear-1','Brake1','Brake-1'])assert.ok(parts.some(n=>n.name===name))
const twin=new Flight()
twin.phantom=true;twin.parking=true
for(let i=0;i<240;i++)twin.step(1/120,{gas:1})
assert.equal(twin.speed,0)
checkpoint(twin)
assert.equal(lastFlight(true).state.parking,true)
assert.ok(lastFlight().state.smoke)
assert.equal(items[51].name,'AGM-65A Maverick')
assert.ok(valid([51,13,0,1,0,13,51]))
console.log('V13 · Phantom model parçaları, park freni, telsiz, örnek yük ve iki ayrı kayıt doğrulandı.')
const tint=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).materials.find(m=>m.name==='Tint')
assert.equal(tint.alphaMode,'BLEND')
const opacity=tint.pbrMetallicRoughness.baseColorFactor[3]
assert.ok(opacity>0&&opacity<1)
assert.equal(tint.doubleSided??false,false)
console.log('V15 · F-4E dış kanopi saydamlığı ve tek yüzlü çizim doğrulandı.')
