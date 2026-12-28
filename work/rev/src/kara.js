// The war on the ground: tanks that fight each other with their guns, and air defence
// that sends its big missiles up at aircraft. Tanks never fire at the sky: their guns
// rise 20 degrees at most. Every game in a match runs the same clockwork; only the pilot
// who flies the bots (`host`) decides what is lost and when a missile leaves.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {items,gun,SAM} from './stores.js'
import {vehicle,burntSkin} from './zirhli.js'
import {keepOut} from './orman.js'
import towns from './towns.json' with {type:'json'}
import villages from './yerler.json' with {type:'json'}
import cities from './iller.json' with {type:'json'}
import {airports} from './airports.js'
const STEP=.1,PI2=Math.PI*2,wrap=a=>((a+Math.PI)%PI2+PI2)%PI2-Math.PI
const dice=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)}
const MODELS=[['Leopard 2A4','T-72'],['SİPER rampası','S-300 rampası'],['Radar'],['Yakıt tankeri'],['Hedef']]
export const NAMES=['Tank','Hava savunma','Radar','Yakıt tankeri','Konteyner']
// --- where the two forces meet: open, fairly level ground between two airfields -------
export function plain(a,b,surface){
 let best=null
 const built=[...cities,...towns,...villages],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,span=Math.hypot(a.x-b.x,a.z-b.z),near=built.filter(([x,z])=>Math.hypot(x-mx,z-mz)<span*.5+30000)
 for(let i=0;i<150;i++){
  const t=.28+.44*dice(i,1),side=(dice(i,2)-.5)*Math.min(30000,span*.7),dx=(b.x-a.x)/span,dz=(b.z-a.z)/span,x=a.x+dx*span*t-dz*side,z=a.z+dz*span*t+dx*side
  let lo=1e9,hi=-1e9;for(let u=-2;u<3;u++)for(let v=-2;v<3;v++){const h=surface(x+u*750,z+v*750);lo=Math.min(lo,h);hi=Math.max(hi,h)}
  if(lo<2)continue
  let clear=1e9;for(const [u,v,,kind] of near)clear=Math.min(clear,Math.hypot(u-x,v-z)/(kind==='city'?9000:kind==='town'?5500:2600))
  for(const p of airports)clear=Math.min(clear,Math.hypot(p.x-x,p.z-z)/7000)
  const s=Math.min(1.2,clear)*300-(hi-lo)-Math.abs(t-.5)*120;if(!best||s>best.s)best={x,z,s}
 }
 return best||{x:mx,z:mz}
}
// Rows for the server: [side, kind, x, z, heading]. Tanks in a loose line, air defence behind them.
export function deploy(home,away,[ours,theirs],surface){
 const c=plain(home,away,surface),d=Math.atan2(away.x-home.x,-(away.z-home.z)),rows=[]
 for(const [side,n] of [[0,ours],[1,theirs]]){
  const s=side?1:-1,fx=Math.sin(d)*s,fz=-Math.cos(d)*s,rx=-Math.cos(d)*s,rz=-Math.sin(d)*s,to=((side?d+Math.PI:d)*180/Math.PI%360+360)%360
  const put=(kind,back,wide)=>rows.push([side,kind,Math.round(c.x+fx*back+rx*wide),Math.round(c.z+fz*back+rz*wide),Math.round(to)])
  for(let i=0;i<n.tank;i++)put(0,1250+60*(i%2),(i-(n.tank-1)/2)*95+25*dice(i,side+5))
  for(let i=0;i<n.sam;i++)put(1,3300+120*(i%2),(i-(n.sam-1)/2)*420+80)
  if(n.sam)put(2,3650,-260)
 }
 return rows
}
export function forces({scene,cam,f,wreck,speak,touch=false}){
 let units=[],lost=[],root=null,time=0,sim=0,opt={},tracers=[],later=[]
 const bare=new T.CircleGeometry(75,18).rotateX(-Math.PI/2),blank=new T.MeshBasicMaterial(),p=V(),q=V(),r=V(),up=V(),side=V(),fwd=V(),basis=new T.Matrix4()
 const streak=new T.CylinderGeometry(.11,.05,11,6).rotateX(Math.PI/2),hot=new T.MeshBasicMaterial({color:0xffb45a,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const surface=(x,z)=>f.surface(x,z)
 function clear(){if(root)scene.remove(root);root=null;units=[];lost=[];tracers=[];later=[];time=sim=0}
 // list: {id,side,kind,x,z,to,name[,go,v,loop]}: go metres ahead at v m/s, loop: and back again.
 // options: ours (side of the player), host(), air(side): aircraft it may fire at, busy(id): missiles on the way to id,
 // sideOf(id), see: how far air defence reaches, drive, tame: shells never kill, odds, again: seconds until a wreck is replaced, quick, reach
 function set(list,options={}){
  clear();opt=options;root=new T.Group();scene.add(root)
  for(const d of list){
   const y=surface(d.x,d.z),body=vehicle(d.kind,d.side),o={...d,site:true,unit:true,rank:-1,type:MODELS[d.kind][d.side]||MODELS[d.kind][0],at:d.kind,kind:0,pos:V(d.x,y+1.6,d.z),base:V(d.x,y,d.z),vel:V(),att:new T.Quaternion(),ground:true,armed:true,range:1e5,hp:1,body,yaw:d.to*Math.PI/180,gone:0,far:0,
    seed:Math.abs(d.id%97),aim:0,lift:.03,due:0,tubes:4,wait:9+7*dice(d.id,3),track:0}
   o.friend=d.side===opt.ours;o.foe=!o.friend;o.gunner=body.getObjectByName('turret');o.barrel=body.getObjectByName('gun');o.dish=body.getObjectByName('dish');o.nearBody=body.getObjectByName('near');o.farBody=body.getObjectByName('far');o.farTurret=body.getObjectByName('farTurret')
   o.reach=d.go??(d.kind===0&&opt.drive!==false?430+260*dice(d.id,9):0);o.pace=d.v||6.2;o.next=(opt.quick||d.go!==undefined?3:o.reach/6+8)+9*dice(d.id,4)
   body.traverse(m=>{if(m.isMesh)m.castShadow=true});root.add(body)
   const lot=new T.Mesh(bare,blank);lot.layers.set(keepOut);lot.position.set(d.x,y+3,d.z);root.add(lot);for(let k=110;k<o.reach+60;k+=110){const l=lot.clone();l.position.x+=Math.sin(o.yaw)*k;l.position.z-=Math.cos(o.yaw)*k;l.position.y=surface(l.position.x,l.position.z)+3;root.add(l)}
   stand(o);units.push(o)
  }
 }
 // On its wheels or tracks along the slope.
 function stand(o){
  const s=Math.sin(o.yaw),c=Math.cos(o.yaw),L=o.at?4.6:2.8,W=1.5,x=o.base.x,z=o.base.z,a=surface(x+s*L,z-c*L),b=surface(x-s*L,z+c*L),l=surface(x-c*W,z-s*W),e=surface(x+c*W,z+s*W)
  o.base.y=(a+b+l+e)/4;fwd.set(s*2*L,a-b,-c*2*L).normalize();side.set(c*2*W,e-l,s*2*W).normalize();up.crossVectors(side,fwd).normalize();side.crossVectors(fwd,up)
  o.att.setFromRotationMatrix(basis.makeBasis(side,up,q.copy(fwd).negate()));o.pos.copy(o.base).addScaledVector(up,o.at?2.2:1.5);o.body.position.copy(o.base);o.body.quaternion.copy(o.att)
 }
 const alive=s=>units.filter(o=>!o.over&&o.side===s)
 function clock(dt){ // one tick of the common clockwork
  sim+=dt
  for(const o of units){
   if(o.over){if(opt.again&&(o.gone+=dt)>opt.again)revive(o);continue}
   if(o.reach>0&&sim>4+o.seed%7){const v=Math.min(o.pace,o.reach*.35+.4),d=Math.min(o.reach,v*dt);o.reach-=d;o.base.x+=Math.sin(o.yaw)*d;o.base.z-=Math.cos(o.yaw)*d;o.vel.set(Math.sin(o.yaw)*v,0,-Math.cos(o.yaw)*v);o.moved=true;if(o.reach<=.01){o.reach=0;o.vel.set(0,0,0);if(o.loop)o.yaw=wrap(o.yaw+Math.PI),o.reach=o.go}}
   if(o.at===0)tank(o,dt)
   else if(o.at===1&&opt.host?.())defend(o,dt)
  }
 }
 function tank(o,dt){
  let t=null,least=opt.reach||3600;for(const e of units)if(!e.over&&e.side!==o.side){const d=Math.hypot(e.base.x-o.base.x,e.base.z-o.base.z)*(e.at===0?1:1.35);if(d<least){least=d;t=e}}
  if(!t){
   // Nothing in range: close in on whatever is left.
   if(opt.drive!==false&&!o.reach){let n=null,far=1e9;for(const e of units)if(!e.over&&e.side!==o.side){const d=Math.hypot(e.base.x-o.base.x,e.base.z-o.base.z);if(d<far){far=d;n=e}}if(n){const want=Math.atan2(n.base.x-o.base.x,-(n.base.z-o.base.z));o.yaw+=clamp(wrap(want-o.yaw),-.16*dt,.16*dt);if(Math.abs(wrap(want-o.yaw))<.1)o.reach=40}}
   o.goal=0;return
  }
  const dx=t.base.x-o.base.x,dz=t.base.z-o.base.z,d=Math.hypot(dx,dz);o.goal=wrap(Math.atan2(dx,-dz)-o.yaw);o.high=clamp(Math.atan2(t.base.y-o.base.y,d)+d*9.8/(2*1500*1500)*1.6,-.15,.35) // −9° … +20°
  if(sim<o.next||Math.abs(wrap(o.goal-o.aim))>.05)return
  o.shots=(o.shots||0)+1;o.next=sim+(opt.quick?9:12)+6*dice(o.seed,o.shots)
  const luck=dice(o.seed*3.7,o.shots),hit=luck<(opt.odds??.13)
  fire(o,t,hit,d)
  if(hit&&!opt.tame)later.push({at:sim+d/1500,o:t,by:o.id})
 }
 function defend(o,dt){
  o.wait-=dt;if(o.tubes<=0){if(o.wait<=0)o.tubes=4,lids(o);return}
  // Blind without its radar: then only what the crew can see themselves.
  const eyes=units.some(e=>!e.over&&e.at===2&&e.side===o.side)||!units.concat(lost).some(e=>e.at===2&&e.side===o.side),reach=opt.see||(eyes?38000:9000)
  let t=null,least=reach
  for(const a of opt.air(o.side)){
   if(a.ground||a.site)continue;const d=a.pos.distanceTo(o.pos);if(d>least||d<1700||a.pos.y-surface(a.pos.x,a.pos.z)<45||!sees(o,a.pos,d))continue;least=d;t=a
  }
  if(!t){o.track=Math.max(0,o.track-dt);o.eye=null;return}
  if(o.eye!==t.id){o.eye=t.id;o.track=0}
  o.track+=dt;if(o.wait>0||o.track<(eyes?5:9)||opt.busy(t.id)>0)return
  o.wait=--o.tubes?(opt.pause||24)+14*Math.random():95;lids(o)
  p.set(o.tubes%2?.78:-.78,6.8,o.tubes<2?4.93:6.05).applyQuaternion(o.att).add(o.base)
  speak(o,'shot',[SAM[o.side],p.x,p.y,p.z,0,31,0,t.id])
 }
 function sees(o,to,d){for(let i=1;i<14;i++){const k=i/14;if(surface(o.pos.x+(to.x-o.pos.x)*k,o.pos.z+(to.z-o.pos.z)*k)>o.pos.y+4+(to.y-o.pos.y-4)*k)return false}return true}
 const lids=o=>{for(let i=0;i<4;i++){const l=o.body.getObjectByName('lid'+i);if(l)l.visible=i<o.tubes}}
 // --- what one sees ---------------------------------------------------------------
 function fire(o,t,hit,d){
  if(o.far>9000&&t.far>9000)return
  o.kick=1;muzzle(o,p);r.copy(t.base);r.y+=1.3;if(!hit){const a=dice(o.shots,o.seed)*6.3,m=5+9*dice(o.seed,o.shots+3);r.x+=Math.cos(a)*m;r.z+=Math.sin(a)*m;r.y=surface(r.x,r.z)+.1}
  const m=new T.Mesh(streak,hot);m.position.copy(p);m.lookAt(r);root.add(m);tracers.push({m,from:p.clone(),to:r.clone(),t:0,time:d/1500,hit});q.subVectors(r,p).normalize();wreck.cannon(p,q,surface(p.x,p.z))
 }
 const muzzle=(o,to)=>{o.body.updateWorldMatrix(true,true);return to.set(0,0,-(o.body.userData.muzzle||5.2)).applyMatrix4(o.barrel.matrixWorld).sub(q.setFromMatrixPosition(scene.matrixWorld))}
 function show(dt){
  const glass=Math.tan(cam.fov*Math.PI/360)/.55 // a telescope brings them closer
  for(const o of units){
   o.range=o.pos.distanceTo(f.pos);o.far=o.pos.distanceTo(cam.position)*glass;o.body.visible=o.far<(touch?5200:7500)*(o.at?1.5:1);const near=o.far<1600;const close=o.far<(touch?450:900);o.nearBody.visible=close;o.farBody.visible=!close
   if(near!==o.near){o.near=near;o.body.traverse(m=>{if(m.isMesh)m.castShadow=near})}
   if(o.over||!o.body.visible)continue
   if(o.moved||(o.due-=dt)<0){o.moved=false;o.due=1.5+dice(o.id,sim);stand(o)}
   if(o.at===0){
    if(o.moved!==undefined&&o.vel.lengthSq()>1&&o.far<2600&&Math.random()<dt*9){p.set((Math.random()-.5)*3,.3,3.8).applyQuaternion(o.att).add(o.base);wreck.dirt(p,.5)}
    o.aim+=clamp(wrap((o.goal||0)-o.aim),-.62*dt,.62*dt);o.lift+=clamp((o.high||.02)-o.lift,-.2*dt,.2*dt);o.kick=Math.max(0,(o.kick||0)-dt*1.9)
    o.gunner.rotation.y=-o.aim;if(o.farTurret)o.farTurret.rotation.y=-o.aim;o.barrel.rotation.x=o.lift;o.barrel.position.z=(o.body.userData.muzzle>5.3?-1.05:-1.55)+.42*o.kick**2
   }else if(o.dish){const t=o.foe&&o.range<38000?wrap(o.yaw-Math.atan2(f.pos.x-o.pos.x,f.pos.z*-1+o.pos.z)-o.dish.rotation.y):.6;o.dish.rotation.y+=clamp(t,-.6*dt,.6*dt)}
  }
  for(let i=tracers.length-1;i>=0;i--){
   const s=tracers[i];s.t+=dt;const k=Math.min(1,s.t/s.time);s.m.position.lerpVectors(s.from,s.to,k);s.m.position.y+=Math.sin(k*Math.PI)*s.time*s.time*1.2
   if(k>=1){root.remove(s.m);tracers.splice(i,1);if(s.hit)wreck.fireball(s.to,V(),.35,true);else for(let j=0;j<5;j++)wreck.dirt(s.to,1.5)}
  }
  for(const o of units)if(o.over&&o.gone<90&&o.far<14000)wreck.smoulder(o.haze??={},p.copy(o.base).add(q.set(0,o.at?1:-.6,-4.8)),still,calm,o.gone<50,dt)
 }
 const still=new T.Quaternion(),calm=V(2,1.5,0)
 function update(dt){
  if(!root)return
  time+=dt;for(let n=0;sim+STEP<=time&&n<12;n++)clock(STEP)
  if(sim+STEP<=time)time=sim
  for(let i=later.length-1;i>=0;i--)if(sim>=later[i].at){const {o,by}=later[i];later.splice(i,1);if(units.includes(o)&&!o.over){o.hp-=o.at?.7:.34;if(o.hp<=0&&opt.host?.())fallen(o,by,gun)}}
  for(const o of units)if(o.over)o.gone+=opt.again?0:dt
  show(dt)
 }
 // The host tells everybody; the news comes back through kill().
 function fallen(o,by,weapon){if(o.told)return;o.told=true;speak(o,'down',[by,weapon,o.pos.x,o.pos.y,o.pos.z])}
 function kill(id){
  const o=units.find(u=>u.id===id);if(!o||o.over)return null
  o.over=o.told=true;o.gone=0;wreck.fireball(o.pos,V(),o.at===3?2.4:1.5,true);o.armed=false;o.burning=true;o.vel.set(0,0,0);o.reach=0;lost.push(o)
  o.body.traverse(m=>{if(m.isMesh){m.userData.paint??=m.material;m.material=burntSkin()}})
  if(o.at===0){o.gunner.position.y-=.12;o.gunner.rotation.set(.1,o.gunner.rotation.y+.5,.09);o.barrel.rotation.x=-.12}else{o.body.scale.y=.82}
  return o
 }
 function revive(o){
  o.over=o.told=o.burning=false;o.armed=true;o.hp=1;o.gone=0;o.haze=null;o.aim=0;lost=lost.filter(u=>u!==o);o.body.scale.y=1;if(o.at===0){o.gunner.position.y+=.12;o.gunner.rotation.set(0,0,0)}
  o.body.traverse(m=>{if(m.isMesh&&m.userData.paint)m.material=m.userData.paint})
 }
 // A weapon of an aircraft came down somewhere: [weapon,x,y,z,victim].
 function strike([id,x,y,z,victim],by){
  if(!opt.host?.())return
  const t=items[id]?.type;if(!['glide','drop','dart','gun'].includes(t))return
  const from=units.find(u=>u.id===by),team=from?from.side:opt.sideOf?.(by)
  for(const o of units){
   if(o.over||team===o.side)continue
   if(t==='gun'){if(o.id===victim){o.hp-=o.at?.2:.1;if(o.hp<=0)fallen(o,by,id)}continue}
   const d=Math.hypot(o.pos.x-x,o.pos.z-z);if(o.id===victim&&d<60||d<(t==='dart'?11:34*items[id].scale))fallen(o,by,id)
  }
 }
 return {set,clear,update,kill,strike,surface,get units(){return units},get alive(){return units.filter(o=>!o.over)},count:s=>alive(s).length,get lost(){return lost}}
}
