// The gun: a stream of shells that fly and fall like shells, tracers one can
// follow, and a sight that shows where shells fired now will pass the target.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {gun} from './stores.js'
const life=2.3,muzzle=1030,reach=2100
const touch=matchMedia('(pointer:coarse)').matches
export function cannon(scene,cam,f,el,profile,{rivals,fx,solid,dust,notify}){
 const spec=profile.gun,N=170,step=1/25,shells=Array.from({length:N},()=>({pos:V(),vel:V(),from:V(),age:9,own:false,seed:0}))
 const geo=new T.LatheGeometry([[0,-.5],[.7,-.3],[1,.25],[.75,.44],[0,.5]].map(p=>new T.Vector2(...p)),6).rotateX(Math.PI/2)
 const line=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),N*2)
 line.frustumCulled=false;line.count=0;line.renderOrder=4;scene.add(line)
 const core=new T.Color(1,.93,.72),glow=new T.Color(1,.42,.1).multiplyScalar(.42),m=new T.Matrix4(),q=new T.Quaternion(),size=V(),ahead=V(0,0,1),dir=V(),p=V(),r=V(),nose=V(),mid=V()
 for(let i=0;i<N*2;i++)line.setColorAt(i,i%2?glow:core)
 const flash=new T.PointLight(0xffc27a,0,26,1.8);scene.add(flash);flash.visible=false
 let held=false,due=0,next=0,told=0,hits=0,score=0,since=9,firing=false
 function shoot(from,vel,direction,own,spread=.0034){
  const s=shells[next++%N];s.pos.copy(from);s.from.copy(from);s.own=own;s.age=0;s.seed=next
  dir.copy(direction);dir.x+=(Math.random()-.5)*spread*2;dir.y+=(Math.random()-.5)*spread*2;dir.z+=(Math.random()-.5)*spread*2
  s.vel.copy(vel).addScaledVector(dir.normalize(),muzzle);return s
 }
 // The opponent the sight works on: the nearest one well inside the nose cone.
 function mark(){
  let best=null,least=reach*1.25;nose.set(0,0,-1).applyQuaternion(f.att)
  for(const o of rivals.pilots){
   if(o.friend||!o.armed||o.stopped)continue;const d=r.subVectors(o.pos,f.pos).length();if(d<least&&r.dot(nose)>d*.72){least=d;best=o}
  }
  return best
 }
 // Where shells fired now will be, seen beside the target, when they get as far as it is.
 function solution(o){
  nose.set(0,0,-1).applyQuaternion(f.att);const d=r.subVectors(o.pos,f.pos).length(),close=muzzle+(f.vel.dot(r)-o.vel.dot(r))/d,t=d/Math.max(300,close)
  p.copy(f.pos).addScaledVector(f.vel,t).addScaledVector(nose,muzzle*t);p.y-=4.9*t*t;p.addScaledVector(o.vel,-t)
  return {d,t,miss:mid.copy(p).sub(o.pos).length(),at:p}
 }
 const sight=el('gunSight'),note=el('gunNote'),view=V()
 function aim(cam,on){
  const o=on&&mark();sight.hidden=!on;if(!on)return
  let at,go=false,text=''
  if(o){const s=solution(o);at=s.at;go=s.miss<9&&s.d<1500;text=s.d<reach?(s.d<1000?Math.round(s.d/10)*10+' m':(s.d/1000).toFixed(1).replace('.',',')+' km'):'Uzak'}
  else{nose.set(0,0,-1).applyQuaternion(f.att);at=p.copy(f.pos).addScaledVector(nose,900).addScaledVector(f.vel,.8);at.y-=3}
  view.copy(at);if(cam.parent)view.add(cam.parent.position);view.project(cam)
  if(view.z>1){sight.hidden=true;return}
  sight.style.transform='translate('+((view.x+1)/2*innerWidth).toFixed(1)+'px,'+((1-view.y)/2*innerHeight).toFixed(1)+'px)'
  sight.classList.toggle('go',go);text=(go?'ATEŞ · ':'')+text;if(note.textContent!==text)note.textContent=text
 }
 const muzzleAt=()=>V(...spec.at).applyQuaternion(f.att).add(f.pos)
 function fire(dt){
  const can=held&&!f.onGround&&!f.crash&&f.rounds>0
  if(can!==firing){firing=can;fx.gun(can,spec.rate);if(can){told=0;due=0}}
  if(!can){if(held&&f.rounds<=0&&since>2){since=0;notify('Mermi bitti · İkmal için in')}return}
  due+=dt;told-=dt;f.shake=Math.max(f.shake,.12)
  while(due>=step&&f.rounds>0){
   due-=step;f.rounds=Math.max(0,f.rounds-Math.round(spec.rate*step))
   nose.set(0,0,-1).applyQuaternion(f.att);dir.copy(nose)
   // A little help, as a real sight computer steadies the stream: never more than a degree and a half.
   const o=mark();if(o){const s=solution(o);if(s.d<1700){r.copy(o.pos).sub(s.at).divideScalar(muzzle*s.t);if(r.length()>.026)r.setLength(.026);dir.add(r)}}
   const s=shoot(muzzleAt(),f.vel,dir,true);if((s.seed&1)||touch)dust('muzzle',muzzleAt(),f.vel);s.pos.addScaledVector(s.vel,due);s.weight=spec.weight||1
  }
  if(told<=0&&rivals.armed){told=.5;const a=muzzleAt();rivals.report('shot',[gun,a.x,a.y,a.z,f.vel.x,f.vel.y,f.vel.z,mark()?.id||0])}
 }
 const sparks=[]
 function strikeAt(o,s,at){
  hits+=s.weight;dust('spark',at,o.vel);fx.tick()
  if(hits>=5){hits=0;score++;rivals.report('blast',[gun,at.x,at.y,at.z,o.id])}
 }
 function fly(dt){
  since+=dt;fire(dt)
  let n=0
  for(const s of shells){
   if(s.age>life)continue
   s.age+=dt;p.copy(s.pos);s.vel.y-=9.8*dt;s.vel.multiplyScalar(Math.exp(-.16*dt));s.pos.addScaledVector(s.vel,dt)
   if(s.own&&rivals.armed)for(const o of rivals.pilots){
    if(o.friend||!o.armed)continue
    // Closest pass of this step, in the target's own frame.
    mid.copy(o.pos).addScaledVector(o.vel,-dt).sub(p);r.copy(s.pos).sub(p).addScaledVector(o.vel,-dt);const k=clamp(mid.dot(r)/(r.lengthSq()||1))
    if(mid.addScaledVector(r,-k).lengthSq()<49){s.age=9;strikeAt(o,s,mid.copy(o.pos));break}
   }
   if(s.age>life)continue
   if(s.pos.y<f.surface(s.pos.x,s.pos.z)||s.age>.05&&s.seed%2&&solid(s.pos.x,s.pos.y,s.pos.z)){s.age=9;dust('dirt',s.pos);continue}
   const L=Math.min(26,s.age*muzzle*.6);q.setFromUnitVectors(ahead,dir.copy(s.vel).normalize());mid.copy(s.pos).addScaledVector(dir,-L/2)
   const off=s.pos.distanceTo(cam.position),wide=Math.max(clamp(1.5-s.age*.4,.5,1.4),off*.021)*clamp(2.4-s.age,0,1)
   line.setMatrixAt(n++,m.compose(mid,q,size.set(.055*wide,.055*wide,L)));line.setMatrixAt(n++,m.compose(mid,q,size.set(.17*wide,.17*wide,L*1.08)))
  }
  line.count=n;line.visible=n>0;if(n)line.instanceMatrix.needsUpdate=true
  flash.visible=firing;if(firing){flash.position.copy(muzzleAt()).addScaledVector(nose.set(0,0,-1).applyQuaternion(f.att),1.2);flash.intensity=30+40*Math.random()}
  for(let i=sparks.length-1;i>=0;i--){const b=sparks[i];b.left-=dt;b.due-=dt
   const o=rivals.pilots.find(o=>o.id===b.from)
   while(b.due<=0&&b.left>0){b.due+=step;if(o){nose.set(0,0,-1).applyQuaternion(o.att);const a=V(0,1.2,-5).applyQuaternion(o.att).add(o.pos);const v=b.who?r.copy(b.who.pos).addScaledVector(b.who.vel,o.pos.distanceTo(b.who.pos)/1200).sub(o.pos).normalize():nose;shoot(a,o.vel,v.dot(nose)>.94?v:nose,false,.005)}}
   if(b.left<=0)sparks.splice(i,1)}
 }
 return {fly,aim,set held(v){held=v},get held(){return held},get firing(){return firing},
  // Another pilot's burst, as reported: a stream from their nose for half a second.
  remote(from,at,who){sparks.push({from,left:.55,due:0,who});fx.distant(at.distanceTo(f.pos),.5,90)},
  reset(){held=false;firing=false;fx.gun(false);for(const s of shells)s.age=9;hits=0;line.count=0;flash.visible=false;sparks.length=0;sight.hidden=true}}
}
