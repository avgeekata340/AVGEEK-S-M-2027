// What an aircraft leaves behind when it goes down: fire and black smoke while
// it falls, pieces that tumble on their own, a fireball and a burning column
// where it meets the ground. Also the smoke of an aircraft that is only hurt.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {billow} from './alev.js'
const rnd=k=>(Math.random()-.5)*2*k
// Sort the triangles of a whole airframe into wings, tail, nose and middle.
// The pieces share the vertices of the original; only the lists are new.
export function shatter(object){
 object.updateWorldMatrix(true,true)
 const back=object.matrixWorld.clone().invert(),local=new T.Matrix4(),p=V(),burnt=new Map(),pieces=Array.from({length:5},()=>({group:new T.Group(),box:new T.Box3()}))
 const shown=o=>{for(let q=o;q&&q!==object.parent;q=q.parent)if(!q.visible&&q!==object)return false;return true}
 object.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!shown(o)||!o.geometry.attributes.position)return
  const m=Array.isArray(o.material)?o.material[0]:o.material;if(m.transparent||m.blending===T.AdditiveBlending||m.isShaderMaterial)return
  const at=o.geometry.attributes.position,index=o.geometry.index,total=index?index.count:at.count;if(total<3)return
  local.multiplyMatrices(back,o.matrixWorld);const e=local.elements,lists=[[],[],[],[],[]],n=at.count,x=new Float32Array(n),z=new Float32Array(n)
  for(let i=0;i<n;i++){const a=at.getX(i),b=at.getY(i),c=at.getZ(i);x[i]=e[0]*a+e[4]*b+e[8]*c+e[12];z[i]=e[2]*a+e[6]*b+e[10]*c+e[14]}
  for(let k=0;k<total;k+=3){
   const i=index?index.getX(k):k,j=index?index.getX(k+1):k+1,l=index?index.getX(k+2):k+2,cx=(x[i]+x[j]+x[l])/3,cz=(z[i]+z[j]+z[l])/3,rip=.22*Math.sin(cz*9)+.16*Math.sin(cz*23+cx*7)
   lists[cx>2.15+rip&&cz>-3.4?0:cx<-2.15-rip&&cz>-3.4?1:cz>4.1+.3*Math.sin(cx*5)?2:cz<-3.1+.3*Math.sin(cx*4)?3:4].push(i,j,l)
  }
  let dark=burnt.get(m)
  if(!dark){dark=m.clone();dark.color?.multiplyScalar(.36);if('roughness'in dark)dark.roughness=.95;dark.metalness=Math.min(.3,dark.metalness||0);dark.side=T.DoubleSide;burnt.set(m,dark)}
  for(const [q,list] of lists.entries()){
   if(!list.length)continue
   const g=new T.BufferGeometry();for(const [name,a] of Object.entries(o.geometry.attributes))g.setAttribute(name,a);g.setIndex(list)
   const part=new T.Mesh(g,dark);part.matrixAutoUpdate=false;part.matrix.copy(local);part.frustumCulled=false;part.castShadow=true;pieces[q].group.add(part)
   for(let k=0;k<list.length;k+=Math.max(3,Math.floor(list.length/240))){p.fromBufferAttribute(at,list[k]).applyMatrix4(local);pieces[q].box.expandByPoint(p)}
  }
 })
 return pieces.filter(q=>q.group.children.length).map(({group,box})=>{
  const mid=box.getCenter(V()),holder=new T.Group();group.position.copy(mid).negate();holder.add(group);holder.userData.at=mid;holder.userData.size=box.getSize(V()).length();return holder
 })
}
export function wrecks({scene,surface,solid=()=>false,fx,ear,touch=false}){
 const air=billow(scene,touch?800:2400),many=touch?.55:1,falling=[],columns=[],a=V(),b=V(),c=V(),q=new T.Quaternion(),ahead=V(0,0,-1),spin=new T.Quaternion()
 const light=new T.PointLight(0xff9a4a,0,420,1.6);scene.add(light);light.visible=!touch;light.intensity=0;let lit=0,lamp=0 // on computers it is always there, dark: switching it would rebuild every shader mid-fight
 const far=pos=>pos.distanceTo(ear())
 // size 1: a warhead in the air · 3: an aircraft into the ground.
 function fireball(pos,vel,size=1,ground=false){
  const wide=size**.62,quick=Math.sqrt(size),low=surface(pos.x,pos.z),floor=ground||pos.y-low<60?low:-1e9
  for(let i=0,n=Math.round((30+size*20)*many);i<n;i++){
   const far=Math.random();a.set(rnd(1),ground?.15+Math.random()*1.25:rnd(1),rnd(1)).normalize().multiplyScalar((5+30*far)*quick).addScaledVector(vel,.34)
   air.add(pos,a,{life:(1.5+3.4*Math.random())*quick,drag:1.9,fall:-2.6,from:(4+4*Math.random())*wide,to:(14+13*Math.random())*wide,heat:1.4-.35*far,cool:(.9+1.6*Math.random())/quick,g:.07+.1*Math.random(),alpha:.85,floor})
  }
  // Burning splinters, each with a short tail.
  for(let i=0,n=(9+size*5)*many;i<n;i++){
   a.set(rnd(1),ground?.3+Math.random():rnd(1),rnd(1)).normalize().multiplyScalar(26+58*Math.random()).addScaledVector(vel,.6)
   air.add(pos,a,{life:.9+1.6*Math.random(),drag:.35,fall:9.8,from:.9,to:.3,heat:1.4,cool:.35,alpha:1,trail:i%2?null:(p,late)=>air.add(c.copy(p.pos).addScaledVector(p.vel,-late),b.set(rnd(1),rnd(1),rnd(1)),{life:.7,fall:-.4,from:2.3,to:3.6,heat:1,cool:2.8,g:.2,alpha:.3})})
  }
  // Dust races away over the ground ahead of the fire, and earth is thrown up.
  if(floor===low){for(let i=0,n=(16+10*size)*many;i<n;i++){const w=i/n*6.283+rnd(.1),v=(34+16*Math.random())*quick;b.set(Math.cos(w)*v,.6,Math.sin(w)*v);a.set(pos.x,low+.7,pos.z);air.add(a,b,{life:(1.7+1.3*Math.random())*quick,drag:2.4,fall:-.15,from:2*wide,to:(9+5*Math.random())*wide,g:.3,warm:.13,alpha:.34,floor:low})}
   for(let i=0,n=(5+4*size)*many;i<n;i++){b.set(rnd(9),16+34*Math.random(),rnd(9)).multiplyScalar(quick*.8);a.set(pos.x+rnd(2),low+.5,pos.z+rnd(2));air.add(a,b,{life:(1.5+1.5*Math.random())*quick,drag:.8,fall:11,from:1.6*wide,to:8*wide,g:.2+.08*Math.random(),warm:.09,alpha:.36,floor:low})}}
  air.add(pos,vel,{life:.14,drag:0,from:30*wide,to:22*wide,heat:1.6,cool:1,alpha:.75,floor})
  light.position.copy(pos);light.position.y+=3;lit=1;light.visible=true;fx.boom(far(pos),size)
 }
 // A trail laid along the way flown in this frame, so slow frames leave no gaps.
 function burn(pos,vel,dt,o,strength=1){
  const k=clamp((touch?5:2.3)/strength/Math.max(30,vel.length()),.007,.06);o.due=Math.min(.4,(o.due||0)+dt)
  while(o.due>k){
   o.due-=k;const back=o.due+Math.random()*k;a.copy(vel).multiplyScalar(.1).add(b.set(rnd(1.8),rnd(1.8),rnd(1.8)));b.copy(pos).addScaledVector(vel,-back)
   const hot=o.fire!==false
   air.add(b,a,{life:2.5+2*Math.random(),drag:.9,fall:-1.4,from:1.5*strength,to:(6+5*Math.random())*strength,heat:hot?1.1:0,cool:hot?5+5*Math.random():1,g:hot?.07+.06*Math.random():.2+.1*Math.random(),alpha:hot?.7:.46})
  }
 }
 // An aircraft goes down. `object` stands at pos/att; with `intact` it burns and
 // spins in one piece first, otherwise it comes apart where it was hit.
 function down(object,{pos,vel,att,intact=Math.random()<.5,own=false,keep=false,ground=false}){
  const w={object,pos:pos.clone(),vel:vel.clone(),att:att.clone(),own,keep,t:0,roll:0,way:rnd(1)<0?-1:1,pieces:null,down:false,rest:0,due:0}
  falling.push(w);if(ground){crash(w);return w}
  fireball(w.pos,w.vel,intact?.8:1.7)
  if(!intact)part(w,14)
  return w
 }
 function part(w,force,ground=false){
  w.object.position.copy(w.pos);w.object.quaternion.copy(w.att);w.object.visible=true
  let list=[];try{list=shatter(w.object)}catch(e){console.error(e)}
  w.pieces=list.map(o=>{
   const at=o.userData.at,out=V(at.x,at.y-1.6,at.z).normalize().multiplyScalar(force*(.5+Math.random()));if(ground)out.y=Math.abs(out.y)+force*(.4+.6*Math.random())
   o.position.copy(at).applyQuaternion(w.att).add(w.pos);o.quaternion.copy(w.att);scene.add(o)
   return {o,vel:w.vel.clone().multiplyScalar(ground?.22:1).add(out.applyQuaternion(ground?q.identity():w.att)),axis:V(rnd(1),rnd(1),rnd(1)).normalize(),rate:1.5+4*Math.random(),due:0,size:o.userData.size,still:false,drag:.05+.1*Math.random()}
  })
  w.object.visible=false;if(!w.keep)w.object.parent?.remove(w.object)
 }
 // The pieces borrow the vertices of the aircraft: give back only their own lists.
 function sweep(w){for(const p of w.pieces||[]){scene.remove(p.o);p.o.traverse(o=>{if(o.isMesh){for(const n of Object.keys(o.geometry.attributes))o.geometry.deleteAttribute(n);o.geometry.dispose();o.material.dispose()}})}if(!w.keep)w.object.parent?.remove(w.object)}
 function crash(w){
  w.down=true;const g=surface(w.pos.x,w.pos.z);w.pos.y=Math.max(g+.5,w.pos.y);fireball(w.pos,V(w.vel.x*.18,2,w.vel.z*.18),3,true)
  for(let i=0;i<26;i++){a.set(rnd(24),10+30*Math.random(),rnd(24)).addScaledVector(w.vel,.12);air.add(w.pos,a,{life:2.4+2*Math.random(),drag:1.1,fall:7,from:2.5,to:13,g:.2+.1*Math.random(),warm:.14,alpha:.42,floor:g})}
  columns.push({pos:w.pos.clone(),left:24,due:0,near:0});if(!w.pieces)part(w,16,true)
 }
 function update(dt,day=1){
  dt=Math.min(dt,.05)
  for(let i=falling.length-1;i>=0;i--){
   const w=falling[i];w.t+=dt
   if(!w.pieces){
    // One burning spinning aircraft: the nose drops along the path, the roll builds up.
    w.vel.y-=9.8*dt;w.vel.multiplyScalar(Math.exp(-.06*dt));w.roll=Math.min(4.6,w.roll+dt*2.4)
    w.pos.addScaledVector(w.vel,dt);q.setFromUnitVectors(a.copy(ahead).applyQuaternion(w.att),b.copy(w.vel).normalize());w.att.premultiply(spin.identity().slerp(q,1-Math.exp(-dt*1.3)))
    w.att.multiply(q.setFromAxisAngle(ahead,w.roll*w.way*dt)).normalize()
    w.object.position.copy(w.pos);w.object.quaternion.copy(w.att);w.object.visible=true
    burn(V(0,2,4.5).applyQuaternion(w.att).add(w.pos),w.vel,dt,w,1.25)
    if(w.pos.y<surface(w.pos.x,w.pos.z)+1||solid(w.pos.x,w.pos.y,w.pos.z))crash(w);else if(w.t>14)part(w,16)
   }else{
    let main=w.pieces.at(-1),low=true
    for(const p of w.pieces){
     if(p.still)continue
     p.vel.y-=9.8*dt;p.vel.multiplyScalar(Math.exp(-p.drag*dt));p.o.position.addScaledVector(p.vel,dt);p.o.quaternion.premultiply(q.setFromAxisAngle(p.axis,p.rate*dt))
     const g=surface(p.o.position.x,p.o.position.z)
     if(p.o.position.y<g+.6){
      p.o.position.y=g+.6;const hard=-p.vel.y
      if(p===main&&!w.down){w.pos.copy(p.o.position);w.vel.copy(p.vel);crash(w)}
      else if(hard>25)fireball(p.o.position,b.set(p.vel.x*.1,1,p.vel.z*.1).clone(),.5,true)
      if(hard>6){p.vel.set(p.vel.x*.45,hard*.16,p.vel.z*.45);p.rate*=.7}else{p.vel.set(0,0,0);p.still=true;p.rest=0}
     }else low=false
     if(p.o.position.y>g+1.5||w.t<8)burn(p.o.position,p.vel,dt,p,clamp(p.size/9,.45,1.1))
    }
    if(!w.down)w.pos.copy(main?main.o.position:w.pos),main&&w.vel.copy(main.vel)
    if(w.down)w.rest+=dt
    if(!w.pieces.length||w.rest>26||w.t>60){sweep(w);falling.splice(i,1)}
   }
  }
  for(let i=columns.length-1;i>=0;i--){
   const c=columns[i];c.left-=dt;if(c.left<=0){columns.splice(i,1);continue}
   if(c.pos.distanceTo(ear())<26000){c.due+=dt;while(c.due>(touch?.16:.09)){c.due-=touch?.16:.09;const k=clamp(c.left/9,.3,1),g=surface(c.pos.x,c.pos.z);a.set(3+rnd(2.4),9+6*Math.random(),rnd(2.4));b.copy(c.pos).add(V(rnd(4),0,rnd(4)));air.add(b,a,{life:6.5,drag:.18,fall:-.7,from:5*k,to:26*k,heat:c.left>7?.95:0,cool:1.5+1.6*Math.random(),g:.07+.08*Math.random(),alpha:.62*k,floor:g})}}
  }
  if(light.visible){lit*=Math.exp(-dt*(lit>.05?2.4:9))*(.94+.12*Math.random());light.color.set(lit<.0008?0xffe9cc:0xff9a4a);light.intensity=lit<.0008?lamp:9000*lit;if(touch&&lit<.01)light.visible=false}
  lamp=0
  air.update(dt,day)
 }
 return {down,fireball,update,
  // Between explosions the same lamp serves as the ship's deck light.
  deck(pos,k){if(lit>=.0008||!light.visible)return;light.position.copy(pos);lamp=k},
  glow(pos,k){if(k<lit)return;lit=k;light.position.copy(pos)},
  // Smoke from an aircraft that is still flying: `o` keeps its own clock.
  smoulder(o,pos,att,vel,fire,dt,side=0){
   o.fire=fire;burn(V(side*.8,2.7,4.8).applyQuaternion(att).add(pos),vel,dt,o,fire?.95:.6)
   // Flames that lick along the rear fuselage and stay with the aircraft.
   if(fire){o.lick=Math.min(.3,(o.lick||0)+dt);while(o.lick>.016){o.lick-=.016;air.add(V(side*.8+rnd(.5),3+rnd(.35),1.2+3.6*Math.random()).applyQuaternion(att).add(pos),a.copy(vel).multiplyScalar(.93).add(b.set(rnd(2),2,rnd(2))),{life:.16+.22*Math.random(),drag:.1,from:.7,to:1.9+Math.random(),heat:1.25,cool:2.2,g:.1,alpha:.9})}}
  },
  // A tank gun: flash, smoke along the barrel's line, dust thrown off the ground below it.
  cannon(pos,dir,low){
   if(far(pos)>9000)return
   air.add(pos,a.copy(dir).multiplyScalar(30),{life:.12,drag:0,from:2,to:4.6,heat:1.6,cool:1,alpha:.9})
   for(let i=0,n=16*many;i<n;i++){a.copy(dir).multiplyScalar(8+34*Math.random()).add(b.set(rnd(4),rnd(3),rnd(4)));air.add(pos,a,{life:1.6+1.8*Math.random(),drag:2.4,fall:-.5,from:1.2,to:6+4*Math.random(),heat:1.3,cool:4.5,g:.5,warm:.05,alpha:.42})}
   for(let i=0,n=16*many;i<n;i++){const w=i/n*6.3;a.set(Math.cos(w)*(6+9*Math.random()),1+2*Math.random(),Math.sin(w)*(6+9*Math.random()));b.set(pos.x-dir.x*2,low+.4,pos.z-dir.z*2);air.add(b,a,{life:1.8+2*Math.random(),drag:1.7,fall:-.1,from:1,to:5+4*Math.random(),g:.4,warm:.14,alpha:.32,floor:low})}
   fx.boom(far(pos),.3)
  },
  // Earth thrown up by a near miss, or by the tracks.
  dirt(pos,size=1){for(let i=0,n=size>1?6:1;i<n;i++)air.add(pos,a.set(rnd(3*size),(2+7*Math.random())*size,rnd(3*size)),{life:1.3+1.4*Math.random(),drag:1.5,fall:size>1?4:.4,from:.8*size,to:(3.4+2.5*Math.random())*size,g:.34,warm:.14,alpha:.4,floor:pos.y})},
  dust(kind,pos,vel){
   if(kind==='muzzle'){air.add(pos,a.copy(vel),{life:.055,drag:0,from:1.1,to:.5,heat:1.7,cool:1,alpha:.95});air.add(pos,a.copy(vel).multiplyScalar(.7),{life:.5,drag:1.5,from:.4,to:2,g:.5,alpha:.2});return}
   if(kind==='spark')for(let i=0;i<7;i++)air.add(pos,a.set(rnd(16),rnd(16),rnd(16)).addScaledVector(vel,.92),{life:.22+.2*Math.random(),fall:6,from:1.1,to:.3,heat:1.4,cool:1,alpha:1})
   else air.add(pos,a.set(rnd(2),7+4*Math.random(),rnd(2)),{life:1.1,drag:1.6,fall:5,from:.5,to:3.6,g:.32,warm:.12,alpha:.5})
  },
  get falling(){return falling},
  clear(){for(const w of falling)sweep(w);falling.length=columns.length=0;air.clear()}}
}
