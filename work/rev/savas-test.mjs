// Story Mode without a screen: whole matches between computer pilots, over hills, from two real airfields.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {bots,spot,skillOf} from './src/botlar.js'
import {launch,guide} from './src/havahava.js'
import {items,gun,valid} from './src/stores.js'
import {RANKS,STEPS,rankOf} from './src/ranks.js'
import {rack} from './src/savas.js'
import {routes,byKey,stripAt} from './src/airports.js'
assert.equal(RANKS.length,STEPS.length);assert.deepEqual([0,299,300,15999,16000,9e6].map(rankOf),[0,0,1,7,8,8])
const F16=[4,2,6,4],F4=[3,2,7,4]
for(const [plane,l] of [[0,F16],[1,F4],[2,F16],[4,F16]]){const p=rack(plane,l);assert.ok(valid(p));assert.equal(p.filter(i=>items[i]?.type==='air').length,6)}
assert.deepEqual(rack(1,[3,0,7,0]),Array(7).fill(-1))
const home='LTAG-23',away='LTDB-03L'
for(let i=0;i<4;i++){const p=spot(home,i);assert.ok(stripAt(p),'seat '+i)}
export function match(us,them,{air=0,limit=900,seed=0}={}){
 const surface=Object.assign((x,z)=>{const d=Math.min(...[home,away].map(k=>Math.hypot(byKey(k).x-x,byKey(k).z-z)));return 40+Math.max(0,Math.min(1,(d-5000)/5000))*(500+450*Math.sin(x/3900)*Math.cos(z/4700))},{msl:0})
 const missiles=[],log={shots:0,cm:0,guns:0,crash:0,low:1e9,fast:0,g:0,air:1e9,kills:[]};let t=0,crew
 const list=side=>[...crew.crew.values()].filter(b=>b.side!==side).map(b=>Object.assign(b,{ground:b.phase==='roll'}))
 crew=bots({surface,now:()=>t*1000,foes:list,threats:id=>missiles.filter(m=>m.aim===id&&!m.lured),flying:(id,side)=>missiles.filter(m=>m.aim===id&&!m.lured).length,
  emit(b,kind,d){
   assert.ok(d.every(Number.isFinite),kind)
   if(kind==='shot'){if(d[0]===gun){log.guns++;return}log.shots++;const target=crew.crew.get(d[7]);missiles.push(Object.assign(launch(d[0],new Vector3(d[1],d[2],d[3]),new Vector3(d[4],d[5],d[6]),target),{from:b.id,aim:d[7]}))}
   if(kind==='cm'){log.cm++;if(d[0]>1)for(const m of missiles)if(m.aim===b.id&&/AIM-9/.test(items[m.id].name)===!(d[0]&1))m.lured=true}
   if(kind==='blast')crew.hit(d[4],b.id,d[0])
   if(kind==='down')log.kills.push([d[0],b.id,Math.round(t),items[d[1]].name])
  }})
 us.forEach((d,i)=>crew.add(i,{name:'U'+i,d},{key:home,air}));them.forEach((d,i)=>crew.add(4+i,{name:'T'+i,d},{key:away,air}))
 const dt=1/30
 for(;t<limit;t+=dt){
  crew.update(dt)
  for(let i=missiles.length-1;i>=0;i--){
   const m=missiles[i];if(m.lured){missiles.splice(i,1);continue}
   let r=null;for(let k=0;k<2&&!r;k++)r=guide(m,dt/2,surface);if(r){missiles.splice(i,1);if(r==='hit')crew.hit(m.aim,m.from,m.id)}
  }
  for(const b of crew.crew.values()){
   const v=b.vel.length(),agl=b.pos.y-surface(b.pos.x,b.pos.z);if(b.phase==='fight'){log.low=Math.min(log.low,agl);log.air=Math.min(log.air,v);if(agl<19)log.crash++}
   log.fast=Math.max(log.fast,v);log.g=Math.max(log.g,b.nz);assert.ok(Number.isFinite(b.pos.x+b.att.x+v))
  }
  const s=[0,1].map(x=>[...crew.crew.values()].filter(b=>b.side===x).length);if(!s[0]||!s[1])return {...log,time:t,left:s}
 }
 return {...log,time:t,left:[0,1].map(x=>[...crew.crew.values()].filter(b=>b.side===x).length)}
}
const row=(plane,rank)=>[plane,rank,...(plane===1?F4:F16)]
if(process.argv[2]==='dene'){
 for(const [name,a,b,n] of [['F16 r0-r0',[row(0,0)],[row(0,0)],12],['r4-r0',[row(0,4)],[row(0,0)],16],['r8-r4',[row(0,8)],[row(0,4)],16],['r8-r8',[row(0,8)],[row(0,8)],12],['F22r2-F4r2',[row(2,2)],[row(1,2)],12],['4-4 r3',Array(4).fill(row(0,3)),Array(4).fill(row(0,3)),6]]){
  const r=Array.from({length:n},()=>match(a,b));const m=k=>(r.reduce((s,x)=>s+x[k],0)/n).toFixed(1)
  console.log(name,'kazanan',r.filter(x=>!x.left[1]).length+'/'+r.filter(x=>!x.left[0]).length+' /'+n,'süre',m('time'),'atış',m('shots'),'cm',m('cm'),'top',m('guns'),'alçak',Math.min(...r.map(x=>x.low)).toFixed(0),'yer',m('crash'),'hız',Math.min(...r.map(x=>x.air)).toFixed(0)+'-'+Math.max(...r.map(x=>x.fast)).toFixed(0),'G',Math.max(...r.map(x=>x.g)).toFixed(1))
 }
}
else{
 for(const rank of [0,4,8])assert.ok(skillOf(rank).react>0)
 const win=(a,b,n)=>{let w=0;for(let i=0;i<n;i++){const r=match(a,b);assert.ok(r.low>10&&r.g<9.3&&r.fast<560,JSON.stringify(r));if(!r.left[1])w++}return w}
 assert.ok(win([row(0,4)],[row(0,0)],30)>=22,'colonel beats lieutenant')
 assert.ok(win([row(2,8)],[row(1,1),row(1,1)],20)>=14,'general in a Raptor beats two captains')
 for(const air of [0,1]){const r=match([row(4,3),...Array(3).fill(row(0,3))],[row(1,2),row(2,2),row(4,2),row(0,5)],{air});assert.ok(r.kills.length>=4,'4–4 ends');assert.ok(r.left.includes(0))}
 // Guns only: the colonel never loses, but a lieutenant may last until time runs out (about one fight in ten).
 {let won=0;for(let i=0;i<4&&!won;i++){const r=match([[0,8,-1,0,-1,0]],[[1,0,-1,0,-1,0]],{limit:1500});assert.ok(r.guns>0&&r.left[0]===1,'guns only');assert.equal(new Set(r.kills.map(k=>k[1])).size,r.kills.length,'one loss a pilot');won+=!r.left[1]}assert.ok(won,'guns decide')}
 console.log('Story Mode: rütbeler, kalkış, arazi, füze, flare/chaff, top ve 4’e 4 savaş geçti.')
}
