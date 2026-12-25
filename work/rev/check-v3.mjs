import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controller} from './src/traffic-control.js'
import {Flight} from './src/flight.js'
import {routes,worldPoint} from './src/airports.js'
import {solo} from './src/aircraft.js'
import {checkpoint,restore,lastFlight} from './src/departure.js'
import {displaySmoke,canisters} from './src/smoke.js'
import {Scene,Vector3} from 'three'

const audio=readFileSync(new URL('../../konya/telsiz.wav',import.meta.url))
const cues=JSON.parse(readFileSync(new URL('./src/telsiz.json',import.meta.url)))
assert.equal(audio.toString('ascii',8,12),'WAVE')
const seconds=audio.readUInt32LE(40)/audio.readUInt32LE(28)
for(const [key,[start,length]] of Object.entries(cues)){
 assert(start>=0&&length>0&&length+start<=seconds+.001,key)
}
for(const r of routes){
 const events=[]
 const atc=controller((stage,a,lines)=>{
  events.push(stage)
  for(const line of lines){
   const [speaker,...tokens]=line.split(' ')
   for(const word of tokens){
    const k=(speaker==='p'?'pilot_':'kule_')+(word==='tower'?a.code.toLowerCase():word==='runway'?a.number:word)
    assert(cues[k],k)
   }
  }
 })
 const f=new Flight()
 const update=()=>{atc.update(f);atc.update(f)}
 f.reset('apron',r.key);atc.reset(f);update()
 f.phase=4;update()
 f.phase=5;f.progress=f.taxi.length-85;update()
 f.taxi=null;update()
 f.onGround=false;f.agl=30;f.hasFlown=true;update()
 assert.deepEqual(events,['start','taxi','line','takeoff','airborne'])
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
 assert.deepEqual(events.slice(5),['inbound','final','around','final','landed','clear'])
 console.log(r.key,events.join(' → '))
}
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

import {inDropZone} from './src/drop-zone.js'
{
 const flight={pos:new Vector3(0,500,0),vel:new Vector3(0,0,-135),roll:0}
 const marker=new Vector3(0,0,-200)
 assert.ok(inDropZone(flight,marker))
 for(const [x,y,z] of [[-300,0,0],[90,0,-20],[0,510,-100],[0,0,200],[0,0,-1800]]){
  assert.ok(!inDropZone(flight,new Vector3(x,y,z)))
 }
 flight.roll=.8
 assert.ok(!inDropZone(flight,marker))
 flight.roll=0
 flight.vel.negate()
 assert.ok(!inDropZone(flight,marker))
 flight.pos.z=-190
 assert.ok(inDropZone(flight,marker))
 console.log('V12 · Oyun alanı, yön, yatış ve üstten geçiş kontrolleri geçti.')
}

import {phantom} from './src/aircraft.js'
assert.equal(phantom.engines.length,2)
for(const digit of phantom.registration.replace('-',''))for(const voice of ['pilot','kule'])assert.ok(cues[voice+'_d'+digit])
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
