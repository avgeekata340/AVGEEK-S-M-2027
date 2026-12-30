// Computer pilots for Story Mode. One player's game flies all of them and tells the others.
// They obey the same lift, drag and thrust as the player's aircraft; the rank decides how
// soon they notice things, how hard they turn and how well they use their weapons.
import * as T from 'three'
import {V,clamp,approach,mix,up} from './geo.js'
import {items,gun} from './stores.js'
import {envelope,specOf,lureChance} from './havahava.js'
import {radarGuided} from './tedbir.js'
import {byKey,worldPoint} from './airports.js'
import {fresh,strike,flags} from './hasar.js'
const G=9.80665,M=11200,S=27.87
export function skillOf(rank){
 const k=clamp(rank/8),m=(a,b)=>mix(a,b,k)
 return {react:m(3.2,.35),aware:m(.5,1),g:m(4.6,8.8),lock:m(7.5,1.8),pause:m(26,8),reach:m(.42,.72),decoy:m(.3,1.05),tries:Math.round(m(1,4)),dodge:m(.01,.1),
  gun:m(.12,.62),mercy:m(26,8),salvo:rank>4?2:1,crank:rank>2,height:m(1500,6200)}
}
// Everybody starts on the runway, two abreast; index counts from the front.
export function spot(key,index){
 const r=byKey(key),row=index>>1,p=worldPoint(r,(index%2?1:-1)*Math.min(11,r.width*.24),-r.length/2+(row?60:125))
 return {x:p.x,z:p.z,r}
}
const fwd=V(),want=V(),lift=V(),side=V(),nose=V(),los=V(),dir=V(),lead=V(),p=V(),basis=new T.Matrix4(),back=V()
export function bots({surface,emit,foes,threats,flying,now}){
 const crew=new Map()
 let time=0
 const airborne=new Map()
 function add(seat,info,start){
  const [kind,rank,shortId,shortN,longId,longN]=info.d
  const b={id:-seat-1,seat,side:info.side??(seat<4?0:1),name:info.name,rank,kind,skill:skillOf(rank),pos:V(),vel:V(),up:V(0,1,0),att:new T.Quaternion(),
   short:items[shortId]?.type==='air'?{id:shortId,n:shortN}:{id:-1,n:0},long:items[longId]?.type==='air'?{id:longId,n:longN}:{id:-1,n:0},
   gear:1,burner:0,nz:1,phase:'roll',wait:1+(seat%4)*1.4+(8-rank)*.35,lock:0,cool:0,target:null,pick:0,decoyAt:-9,tries:0,gunAt:0,hand:Math.random()<.5?-1:1,held:0,roll:0,smooth:V(),harm:null}
  if(start.state){
   const s=start.state;b.pos.set(s[1],s[2],s[3]);b.att.set(s[4],s[5],s[6],s[7]).normalize();b.vel.set(s[8],s[9],s[10]);b.up.set(0,1,0).applyQuaternion(b.att)
   b.gear=s[11];b.phase=s[14]&8?'roll':'fight';b.wait=0;b.heading=V(0,0,-1).applyQuaternion(b.att).setY(0).normalize()
   if(start.left){b.short.n=start.left[0];b.long.n=start.left[1]}
  }else{
   const at=spot(start.key,seat%4);b.heading=V(at.r.dx,0,at.r.dz);b.pos.set(at.x,surface(at.x,at.z),at.z)
   if(start.air){b.phase='fight';b.gear=0;b.pos.y+=2600;b.vel.copy(b.heading).multiplyScalar(230)}
   pose(b,b.heading,0)
  }
  b.smooth.copy(b.vel.lengthSq()>1?b.vel:b.heading).normalize()
  crew.set(b.id,b);return b
 }
 function pose(b,forward,aoa){
  nose.copy(forward).multiplyScalar(Math.cos(aoa)).addScaledVector(b.up,Math.sin(aoa)).normalize()
  side.crossVectors(nose,b.up).normalize();lift.crossVectors(side,nose)
  b.att.setFromRotationMatrix(basis.makeBasis(side,lift,back.copy(nose).negate()))
 }
 // Point-mass flight with the coefficients of flight.js: bank first, then pull.
 function fly(b,wish,power,most,dt){
  const v=b.vel.length()||1;fwd.copy(b.vel).divideScalar(v)
  const h=b.pos.y+(surface.msl||0),rho=Math.max(.12,1-Math.max(0,h)*.00002256)**4.256,qS=.5*1.225*rho*v*v*S,mach=v/Math.sqrt(401.8*Math.max(216,288-.0065*h))
  want.copy(wish).addScaledVector(fwd,-wish.dot(fwd));let s=want.length();const c=wish.dot(fwd)
  if(s<.02&&c<0){want.crossVectors(fwd,up);s=1}
  if(s>1e-5)want.multiplyScalar(Math.min(Math.atan2(s,c)*1.35,1)*v/s)
  lift.copy(up).addScaledVector(fwd,-fwd.y).multiplyScalar(G).add(want)
  const ill=b.harm,cap=Math.min(most*G*(ill?1-.4*Math.abs(ill.wing)-.25*ill.control:1),qS*(b.kind===2?1.95:b.kind===3?1.82:b.kind===4?1.76:b.kind===7?1.8:b.kind===8?1.86:1.7)/M),need=Math.min(cap,lift.length())
  // Roll towards the lift that is wanted.
  b.up.addScaledVector(fwd,-b.up.dot(fwd)).normalize();lift.normalize()
  const off=Math.atan2(side.crossVectors(b.up,lift).dot(fwd),b.up.dot(lift)),rate=(b.kind===1?2.6:b.kind>1?3.8:3.5)*clamp(v/150,.35,1)
  b.roll=approach(b.roll,clamp(off*3.4,-rate,rate),8,dt);b.up.applyAxisAngle(fwd,b.roll*dt)
  const n=need*clamp(b.up.dot(lift),.12,1),cl=n*M/Math.max(1,qS)
  b.nz=approach(b.nz,n/G,7,dt);b.burner=approach(b.burner,clamp((power-.8)*5),3,dt)
  const thrust=(1250+75060*Math.min(1,power/.8)**1.36+54690*b.burner)*rho**.77*(1+.2*mach*mach-.13*Math.sin(Math.min(1.5,mach*2)))*([1,.93,1.24,1.2,1.12,1,1,1.08][b.kind])*(ill?1-.5*ill.engine:1)
  const drag=qS*(.019+.047*b.gear+.082*cl*cl+.033*clamp((mach-.82)*4)+.01*clamp(mach-1))
  b.vel.addScaledVector(b.up,n*dt).addScaledVector(fwd,(thrust-drag)/M*dt);b.vel.y-=G*dt
  if(b.vel.lengthSq()<8100)b.vel.setLength(90)
  b.pos.addScaledVector(b.vel,dt)
  const floor=surface(b.pos.x,b.pos.z)+18;if(b.pos.y<floor&&b.phase==='fight'){b.pos.y=floor;b.vel.y=Math.max(6,b.vel.y)}
  pose(b,fwd.copy(b.vel).normalize(),clamp((cl-.06)/4.3,-.05,.42))
 }
 // Never into a hill: look ahead along the path and raise the wish over whatever is there.
 function clearTerrain(b,wish,most){
  const v=b.vel.length();let need=-1
  for(const t of [1.5,3,5,8,12]){
   p.copy(b.pos).addScaledVector(b.vel,t);const flat=Math.hypot(p.x-b.pos.x,p.z-b.pos.z)||1,h=surface(p.x,p.z)+170
   need=Math.max(need,(h-b.pos.y)/flat)
  }
  const agl=b.pos.y-surface(b.pos.x,b.pos.z),down=clamp(-b.vel.y/v),able=Math.min(most,v*v*.00024),radius=v*v/(G*Math.max(1,able-1.2))
  if(down>0&&agl<radius*(1-Math.sqrt(1-down*down))+down*v*1.8+220)need=Math.max(need,.4)
  if(wish.y<need){wish.y=0;wish.normalize();wish.y=Math.min(1.4,need+.04);wish.normalize()}
 }
 const kit=b=>b.kind===2||b.kind===4||b.kind===8?{radar:90000,ir:60000,delay:.3}:b.kind===3||b.kind===7?{radar:55000,ir:30000,delay:.4}:b.kind===1?{radar:12000,ir:4000,delay:1.1}:{radar:24000,ir:7000,delay:.6}
 function danger(b,dt){
  let worst=null
  for(const m of threats(b.id)){
   const d=m.pos.distanceTo(b.pos),heat=!radarGuided(items[m.id].name),k=kit(b)
   m.blind??=Math.random()>b.skill.aware
   if(d<(m.blind?2600:heat?k.ir:k.radar))m.noted=(m.noted||0)+dt
   if((m.noted||0)<k.delay+b.skill.react)continue
   const left=d/Math.max(200,p.subVectors(m.vel,b.vel).length());if(!worst||left<worst.left)worst={m,d,left,heat}
  }
  return worst
 }
 function defend(b,{m,left,heat}){
  los.subVectors(m.pos,b.pos).normalize();dir.crossVectors(los,up).normalize()
  if(dir.dot(b.vel)<0)dir.negate()
  if(left<4.5)dir.addScaledVector(los,.45).addScaledVector(up,.5*Math.sin(time*2.2+b.seat));else dir.y-=b.pos.y-surface(b.pos.x,b.pos.z)>1800?.22:0
  dir.normalize()
  if(left<6.5&&time-b.decoyAt>1.7&&(m.tries||0)<b.skill.tries){
   b.decoyAt=time;m.tries=(m.tries||0)+1
   const worked=Math.random()<lureChance(m,left,b.nz)*b.skill.decoy
   p.copy(b.vel).multiplyScalar(.96);emit(b,'cm',[(heat?0:1)+(worked?2:0),b.pos.x,b.pos.y,b.pos.z,p.x,p.y-5,p.z])
  }
 }
 function choose(b,list){
  let best=null,score=1e12
  for(const o of list){const s=o.pos.distanceTo(b.pos)*(o.ground?2.6:1)*(o.stopped?3:1)*(o===b.target||o.id===b.target?.id?.75:1)*(o.id===b.prey?.35:1);if(s<score){score=s;best=o}}
  if(best?.id!==b.target?.id)b.lock=0
  b.target=best
 }
 function attack(b,o,d,dt){
  if(o.ground||o.stopped||time-(airborne.get(o.id)??time)<b.skill.mercy){b.lock=0;return}
  nose.set(0,0,-1).applyQuaternion(b.att);los.subVectors(o.pos,b.pos).divideScalar(d);const off=Math.acos(clamp(los.dot(nose),-1,1))*180/Math.PI
  const fit=w=>{if(w.n<1)return false;const s=specOf(w.id),e=envelope(w.id,b,o);return off<s.cone*.72&&d<e.max*b.skill.reach&&d>e.min*1.25}
  const w=fit(b.short)?b.short:fit(b.long)?b.long:null
  if(w){
   b.lock=Math.min(1,b.lock+dt/b.skill.lock)
   if(b.lock>=1&&time>b.cool&&flying(o.id,b.side)<b.skill.salvo){
    w.n--;b.cool=time+b.skill.pause*(.8+.4*Math.random());b.lock=.35;b.guiding=time+(radarGuided(items[w.id].name)?Math.min(14,d/900):0)
    p.set(0,-.6,-2).applyQuaternion(b.att).add(b.pos);emit(b,'shot',[w.id,p.x,p.y,p.z,b.vel.x,b.vel.y,b.vel.z,o.id])
   }
  }else b.lock=Math.max(0,b.lock-dt*.5)
  if(d<1100&&off<5&&time>b.gunAt){
   b.gunAt=time+1.25;emit(b,'shot',[gun,b.pos.x,b.pos.y,b.pos.z,b.vel.x,b.vel.y,b.vel.z,o.id])
   if(Math.random()<b.skill.gun)b.burst={at:time+.55,id:o.id}
  }
 }
 function think(b,dt,list){
  const threat=danger(b,dt);let power=1,most=b.skill.g
  if(b.order==='back'&&b.lead)list=[];else if(b.order==='cover'&&b.lead)list=list.filter(o=>o.pos.distanceTo(b.lead.pos)<11000)
  b.pick-=dt;if(b.pick<=0||!list.some(o=>o.id===b.target?.id)){b.pick=2.5;choose(b,list)}else b.target=list.find(o=>o.id===b.target.id)
  const o=b.target
  if(threat&&threat.left<15)defend(b,threat)
  else if(b.route){ // bound for a place, not for a fight
   const {x,z,h,v}=b.route;dir.set(x-b.pos.x,0,z-b.pos.z).normalize();dir.y=clamp((h+surface(b.pos.x,b.pos.z)*.5-b.pos.y)/4000,-.12,.14);dir.normalize();power=b.vel.length()<v?.86:.46;most=Math.min(most,3.5)
  }
  else if(!o&&b.order&&b.lead&&!b.lead.crash){ // beside the leader, a little behind
   const l=b.lead,h=Math.atan2(l.vel.x,-l.vel.z),n=b.slot||0,s=n%2?-1:1,k=1+(n>>1),out=s*(55+45*k),aft=35+40*k,lv=Math.max(120,l.vel.length())
   lead.set(l.pos.x+Math.cos(h)*out-Math.sin(h)*aft,l.pos.y-6*k,l.pos.z+Math.sin(h)*out+Math.cos(h)*aft);if(l.onGround){const a=time*.05+n;lead.set(l.pos.x+Math.cos(a)*3500,l.pos.y+1500,l.pos.z+Math.sin(a)*3500)}
   dir.subVectors(lead,b.pos);const d=dir.length(),v=b.vel.length(),along=(dir.x*Math.sin(h)-dir.z*Math.cos(h));dir.addScaledVector(l.vel,l.onGround?0:clamp(2.6-d/3000,1.2,2.6)).normalize()
   const want=l.onGround?200:lv+clamp(along*.14,-45,110);power=v<want?clamp(.5+(want-v)*.04,.5,1):.12;most=Math.min(most,d<900?5:7)
  }
  else if(!o){dir.copy(b.vel).setY(0).normalize();power=.7}
  else{
   const d=o.pos.distanceTo(b.pos),v=b.vel.length()
   if(o.ground||o.stopped){
    // Wait overhead until the opponent flies.
    const a=Math.atan2(b.pos.z-o.pos.z,b.pos.x-o.pos.x)+b.hand*.5;lead.set(o.pos.x+Math.cos(a)*6500,0,o.pos.z+Math.sin(a)*6500);lead.y=surface(o.pos.x,o.pos.z)+2600
    dir.subVectors(lead,b.pos).normalize();dir.y=clamp((lead.y-b.pos.y)/2500,-.25,.3);dir.normalize();power=v>240?.6:.85;most=Math.min(most,4)
   }else{
    lead.copy(o.pos).addScaledVector(o.vel,clamp(d/(v+280),0,14)*(.35+.65*b.rank/8));dir.subVectors(lead,b.pos)
    const high=surface(b.pos.x,b.pos.z)+b.skill.height
    if(d>16000){dir.y=0;dir.normalize();dir.y=clamp((high-b.pos.y)/5000,-.2,.32)}
    dir.normalize()
    // Keep the target at the edge of the radar while a missile is on its way.
    if(time<(b.guiding||0)&&b.skill.crank&&d>7000)dir.applyAxisAngle(up,b.hand*.75)
    if(d<650){side.crossVectors(los.subVectors(o.pos,b.pos).normalize(),up);dir.addScaledVector(side,b.hand*1.4).normalize()}
    power=d<5000&&v>300?.55:d>30000&&v>330?.82:1
   }
   attack(b,o,d,dt)
  }
  // Out of speed: nose down and let it build up again.
  if(b.vel.length()<135){dir.y=Math.min(dir.y,-.12);dir.normalize();most=Math.min(most,2.5)}
  clearTerrain(b,dir,most)
  // Eased, so that a change of mind does not show as a jerk.
  b.smooth.lerp(dir,1-Math.exp(-dt*5)).normalize();fly(b,b.smooth,power,most,dt)
 }
 function roll(b,dt){
  b.wait-=dt;if(b.wait>0)return
  const v=b.vel.length()+dt*([9.2,7.6,11,10.8,9.6,9,9,9.8][b.kind]);b.burner=approach(b.burner,1,2,dt)
  b.vel.copy(b.heading).multiplyScalar(v);b.pos.addScaledVector(b.vel,dt);b.pos.y=surface(b.pos.x,b.pos.z)
  b.up.set(0,1,0);pose(b,b.heading,clamp((v-68)/40,0,.19));b.nz=1
  if(v>88){b.phase='climb';b.vel.y=3;b.smooth.copy(b.vel).normalize()}
 }
 function climb(b,dt){
  const agl=b.pos.y-surface(b.pos.x,b.pos.z);if(agl>14)b.gear=Math.max(0,b.gear-dt*.31)
  dir.copy(b.heading);dir.y=agl<60?.12:.24;dir.normalize();clearTerrain(b,dir,3);if(agl<120)dir.y=Math.max(.1,dir.y)
  b.smooth.lerp(dir,1-Math.exp(-dt*3)).normalize();fly(b,b.smooth,1,3,dt)
  if(b.pos.y<surface(b.pos.x,b.pos.z)+.2)b.pos.y=surface(b.pos.x,b.pos.z)+.2
  if(agl>320&&b.gear===0){b.phase='fight'}
 }
 function update(dt){
  if(!crew.size)return
  const n=Math.max(1,Math.ceil(dt/.034)),h=dt/n
  for(let i=0;i<n;i++){
   time+=h
   for(const team of [0,1])for(const o of foes(team))if(o.ground)airborne.delete(o.id);else if(!airborne.has(o.id))airborne.set(o.id,time)
   for(const b of [...crew.values()]){
    if(b.harm?.fire){b.harm.hp-=h*.014;b.harm.calm+=h;if(b.harm.calm>18)b.harm.fire=0;if(b.harm.hp<=0){lose(b,...b.by);continue}}
    if(b.phase==='roll')roll(b,h);else if(b.phase==='climb')climb(b,h);else think(b,h,foes(b.side))
    if(b.burst&&time>=b.burst.at){const o=foes(b.side).find(o=>o.id===b.burst.id);b.burst=null;if(o&&!o.ground)emit(b,'blast',[gun,o.pos.x,o.pos.y,o.pos.z,o.id])}
   }
  }
 }
 function lose(b,from,weapon){if(!crew.delete(b.id))return;emit(b,'down',[from,weapon,b.pos.x,b.pos.y,b.pos.z])}
 // A weapon has reached this pilot: escaped, or shot down by `from`.
 function hit(id,from,weapon){
  const b=crew.get(id);if(!b)return false
  if(items[weapon]?.type==='air'&&b.nz>4.6&&Math.random()<b.skill.dodge||weapon===gun&&Math.random()<.2)return false
  b.harm??=fresh();strike(b.harm,weapon,b.kind>0&&b.kind!==4);b.by=[from,weapon]
  if(b.harm.hp>0)return true
  lose(b,from,weapon);return true
 }
 const r=(v,n=2)=>+v.toFixed(n)
 const state=b=>[Math.round(now()),r(b.pos.x),r(b.pos.y),r(b.pos.z),r(b.att.x,5),r(b.att.y,5),r(b.att.z,5),r(b.att.w,5),r(b.vel.x),r(b.vel.y),r(b.vel.z),r(b.gear),0,r(b.burner),4|(b.phase==='roll'?8:0)|flags(b.harm),b.kind]
 return {add,update,hit,state,crew,has:id=>crew.has(id),remove:id=>crew.delete(id),clear(){crew.clear();airborne.clear();time=0},
  pack:()=>[...crew.values()].map(b=>[b.seat,...state(b),b.short.n,b.long.n])}
}
