// Shot down: the canopy goes, the seat rides its rocket out of the cockpit, a small
// drogue steadies it, then the seat falls away and the pilot hangs under a round canopy.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {model,release} from './models.js'
import {V,group,mesh,mat,rod,glow,blob,clamp} from './geo.js'
import {billow} from './alev.js'
const GORES=28,PER=4,RINGS=9,LINE=7.4,G=9.81,up=V(0,1,0)
// Four colours, seven gores each: orange, white, sand and olive.
const CLOTH=[0xd9531e,0xe9e7df,0xb79a6c,0x59623c].map(c=>new T.Color(c))
function cloth(root){
 const N=GORES*PER,row=N+1,at=new Float32Array(row*(RINGS+1)*3),tint=new Float32Array(at.length),index=[],strings=new Float32Array(GORES*6)
 for(let j=0;j<=RINGS;j++)for(let i=0;i<=N;i++){const c=CLOTH[Math.floor((i%N)/PER/7)],k=i%PER===0?.72:1,q=(j*row+i)*3;tint[q]=c.r*k;tint[q+1]=c.g*k;tint[q+2]=c.b*k}
 for(let j=0;j<RINGS;j++)for(let i=0;i<N;i++){const a=j*row+i;index.push(a,a+row,a+1,a+1,a+row,a+row+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('color',new T.BufferAttribute(tint,3));g.setIndex(index)
 const skin=mat(0xffffff,0,.88,{side:T.DoubleSide,vertexColors:true,emissive:0xffffff,emissiveIntensity:.0});const o=mesh(root,g,skin);o.frustumCulled=false
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(strings,3));const lines=new T.LineSegments(lg,new T.LineBasicMaterial({color:0xd9d8cf,transparent:true,opacity:.75}));lines.frustumCulled=false;root.add(lines)
 // open: 0 a streamer … 1 full; fold: 0 flying … 1 lying on the ground beside the pilot
 return {o,lines,shape(open,time,fold=0,lean=null){
  const R=.16+2.85*open**.8,H=1.1+1.25*open+3.6*(1-open),top=LINE*(.55+.45*clamp(open*3)),flap=.05+.5*(1-open)*open+.35*fold
  for(let j=0;j<=RINGS;j++){
   const t=j/RINGS,a=t*1.72,r0=.05+R*Math.sin(Math.min(a,1.72))*(open>.5?1:.35+.65*t),h0=top+H*(Math.cos(a)*.93+.07)*(1-.15*t)
   for(let i=0;i<=N;i++){
    const w=i/N*Math.PI*2,s=Math.abs(Math.sin(w*GORES/2)),r=r0*(1+.055*s*t*open)+flap*t*Math.sin(w*5+time*9)*.18,q=(j*row+i)*3
    let x=Math.cos(w)*r,y=h0-.12*(1-s)*t*open+flap*t*.2*Math.sin(w*7-time*12),z=Math.sin(w)*r
    if(fold){const d=lean;x+=d.x*fold*(3+y*.75);z+=d.z*fold*(3+y*.75);y=y*(1-fold)+fold*(-.8+.35*Math.max(0,Math.cos(a))*(.4+.6*s)+.12*Math.sin(w*9+j))}
    at[q]=x;at[q+1]=y;at[q+2]=z
   }
  }
  for(let i=0;i<GORES;i++){const q=(RINGS*row+i*PER)*3,k=i*6,s=Math.cos(i/GORES*Math.PI*2)>0?1:-1;strings[k]=s*.2;strings[k+1]=1.55*(1-fold*.8);strings[k+2]=-.03;strings[k+3]=at[q];strings[k+4]=at[q+1];strings[k+5]=at[q+2]}
  g.attributes.position.needsUpdate=lg.attributes.position.needsUpdate=true;g.computeVertexNormals()
 }}
}
export function ejection({scene,surface,touch,fx,light}){
 let kit=null,loading=null,on=null
 const p=V(),q=V(),r=V(),turn=new T.Quaternion(),look=new T.Matrix4(),eye=V(),aim=V()
 const load=()=>loading??=model('koltuk').then(d=>{release('koltuk');return new GLTFLoader().parseAsync(d,'')}).then(({scene:g})=>{
  const root=group(scene);root.visible=false;const get=n=>{const o=g.getObjectByName(n);o.traverse(m=>{if(m.isMesh){m.castShadow=!m.material.transparent;m.frustumCulled=false}});return o}
  // Exported with +Y forward, so the pilot already looks along −Z like the aircraft.
  const man=group(root),seat=group(root),lid=group(root),chute=group(root),drogue=group(root),flame=group(seat,0,-.35,.27)
  man.add(get('Seated'),get('Hanging'));seat.add(get('Seat'));lid.add(get('Lid'));const main=cloth(chute)
  const cup=new T.SphereGeometry(.75,20,8,0,Math.PI*2,0,1.25);mesh(drogue,cup,mat(0xdedccf,0,.9,{side:T.DoubleSide}));for(let i=0;i<8;i++){const a=i/8*Math.PI*2;rod(drogue,mat(0xcfcdc0,0,.9),[Math.cos(a)*.7,.24,Math.sin(a)*.7],[0,-3.6,0],.008,.008,4)}
  const spark=blob('#ffffff');for(let i=0;i<5;i++)glow(flame,0,-.25-.42*i,0,[0xfff3d0,0xffdf9c,0xffb860,0xff8a3c,0xd96a35][i],1.15-.13*i,spark,.95-.13*i)
  kit={root,man,seat,lid,chute,drogue,flame,main,sit:man.children[0],hang:man.children[1],smoke:billow(scene,touch?160:420)}
 }).catch(()=>{loading=null})
 // cockpit: the pilot's eye in the axes of the aircraft
 function start({body,vel,cockpit,wind}){
  if(!kit)return false
  const k=kit,pos=body.position,att=body.quaternion;on={body,cockpit,t:0,pos:V(cockpit[0],cockpit[1]-.74,cockpit[2]).applyQuaternion(att).add(pos),vel:vel.clone(),att:att.clone(),spin:V(1.1,.5,.7),up:up.clone().applyQuaternion(att),base:vel.clone(),
   out:false,free:false,open:0,cut:false,down:0,due:0,wind,seatPos:V(),seatVel:V(),seatAtt:new T.Quaternion(),lidPos:V(),lidVel:V(),lidAtt:att.clone(),anchor:V(),heading:Math.atan2(-vel.x,-vel.z),swing:0,done:false,near:0,over:0}
  on.lidPos.copy(on.pos).addScaledVector(on.up,.62);on.lidVel.copy(vel).addScaledVector(on.up,11);on.anchor.copy(on.pos)
  k.root.visible=true;k.sit.visible=k.seat.visible=k.lid.visible=true;k.hang.visible=k.chute.visible=k.drogue.visible=k.flame.visible=false;return true
 }
 function drag(vel,wind,k,dt){p.copy(vel);p.x-=wind.x;p.z-=wind.z;const s=p.length(),d=1-1/(1+k*s*dt);vel.addScaledVector(p,-d)}
 function update(dt){
  if(!on)return
  const s=on,k=kit;dt=Math.min(dt,.05);s.t+=dt;const t=s.t
  if(t<.34){ // still in the cockpit while the canopy leaves
   s.att.copy(s.body.quaternion);p.set(s.cockpit[0],s.cockpit[1]-.74,s.cockpit[2]).applyQuaternion(s.att).add(s.body.position);if(dt)s.vel.subVectors(p,s.pos).divideScalar(dt).clampLength(0,900).lerp(s.base,.8);s.pos.copy(p)
  }else if(!s.down){
   if(!s.out){s.out=true;fx.boom(14,.5)}
   const burn=t<.95
   s.vel.y-=G*dt;if(burn)s.vel.addScaledVector(q.copy(up).applyQuaternion(s.att),62*dt)
   k.flame.visible=burn;k.flame.scale.setScalar(.8+.35*Math.random())
   const calm=Math.hypot(s.vel.x-s.wind.x,s.vel.z-s.wind.z)<95
   if(!s.free&&t>2.1&&(calm||t>3.6)){ // the seat falls away, the big canopy streams out
    s.free=true;s.seatPos.copy(s.pos);s.seatVel.copy(s.vel).add(q.set(0,-3,0));s.seatAtt.copy(s.att);k.sit.visible=false;k.hang.visible=k.chute.visible=true;fx.boom(12,.12)}
   if(s.free)s.open=Math.min(1,s.open+dt*(s.open<.25?.45:.95))
   drag(s.vel,s.wind,s.free?.004+.205*s.open**2.2:t>1.05?.0062:.0021,dt);s.pos.addScaledVector(s.vel,dt)
   if(burn){s.due+=dt;while(s.due>.012){s.due-=.012;p.set(0,-1.6,.27).applyQuaternion(s.att).add(s.pos).addScaledVector(s.vel,-s.due);r.set(0,-26,0).applyQuaternion(s.att).addScaledVector(s.vel,.55);k.smoke.add(p,r,{life:1.6+Math.random(),drag:2.4,fall:-.3,from:.45,to:2.8+Math.random(),g:.72,alpha:.42})}}
   // Attitude: tumbling a little on the rocket, then lined up behind the drogue, then hanging.
   if(s.free){
    s.swing+=dt;const w=.34*Math.exp(-s.swing*.16)*clamp(s.open*1.4),a=s.swing*2.05;q.copy(s.vel).sub(p.set(s.wind.x,0,s.wind.z)).negate();const stream=clamp(1-s.open*1.3);q.normalize().multiplyScalar(stream).addScaledVector(up,1.05-stream);q.x+=Math.sin(a)*w;q.z+=Math.cos(a*.93)*w*.8;q.normalize()
    turn.setFromAxisAngle(up,s.heading+.25*s.swing*Math.exp(-s.swing*.1));r.set(0,1,0);turn.premultiply(new T.Quaternion().setFromUnitVectors(r,q));s.att.slerp(turn,1-Math.exp(-dt*4))
   }else if(t>1.05){q.copy(s.vel).normalize().negate();look.lookAt(p.set(0,0,0),r.copy(q).negate(),up);turn.setFromRotationMatrix(look);s.att.slerp(turn,1-Math.exp(-dt*3.5))}
   else s.att.multiply(turn.setFromAxisAngle(p.set(1,0,0),dt*.55))
   const ground=surface(s.pos.x,s.pos.z)
   // The long way down is left out: the last metres follow after a cut.
   if(s.open>=1&&s.swing>8.5&&!s.cut){s.cut=true;s.fresh=true;if(s.pos.y-ground>70){s.pos.y=ground+38;s.vel.set(s.wind.x+1.2,-6.3,s.wind.z)}s.mark=s.pos.clone();s.mark.addScaledVector(s.vel,6)}
   if(s.pos.y<ground+1){s.pos.y=ground+1;s.down=dt;s.vel.set(0,0,0);k.hang.visible=true;k.sit.visible=k.seat.visible=k.drogue.visible=false;k.chute.visible=s.free
    for(let i=0;i<9;i++)k.smoke.add(p.copy(s.pos).setY(ground+.2),r.set((Math.random()-.5)*3,.6,(Math.random()-.5)*3),{life:1.5,drag:2,from:.3,to:1.6,g:.4,warm:.12,alpha:.25,floor:ground})}
  }else{ // on his feet, the canopy sinks down beside
   s.down+=dt;const g=surface(s.pos.x,s.pos.z);turn.setFromAxisAngle(up,new T.Euler().setFromQuaternion(s.att,'YXZ').y);s.att.slerp(turn,1-Math.exp(-dt*6));const dip=.28*Math.sin(Math.PI*clamp(s.down/.7));s.pos.y=g+1-dip;if(s.down>3.4)s.done=true
  }
  // Lid, seat and drogue.
  if(k.lid.visible){s.lidVel.y-=G*dt;drag(s.lidVel,s.wind,.02,dt);s.lidPos.addScaledVector(s.lidVel,dt);s.lidAtt.multiply(turn.setFromAxisAngle(p.set(1,.25,.1).normalize(),dt*5.5));k.lid.position.copy(s.lidPos);k.lid.quaternion.copy(s.lidAtt);if(t>9)k.lid.visible=false}
  if(!s.free){s.seatPos.copy(s.pos);s.seatAtt.copy(s.att)}else if(k.seat.visible){s.seatVel.y-=G*dt;drag(s.seatVel,s.wind,.0023,dt);s.seatPos.addScaledVector(s.seatVel,dt);s.seatAtt.multiply(turn.setFromAxisAngle(p.set(.8,.3,.5).normalize(),dt*3.2));if(s.seatPos.y<surface(s.seatPos.x,s.seatPos.z)||t>12)k.seat.visible=false}
  k.seat.position.copy(s.seatPos);k.seat.quaternion.copy(s.seatAtt)
  k.man.position.copy(s.pos);k.man.quaternion.copy(s.att)
  k.drogue.visible=t>1&&!s.free
  if(k.drogue.visible){const e=clamp((t-1)/.35);q.copy(s.vel).normalize().negate();k.drogue.position.copy(s.pos).addScaledVector(q,.9+3.8*e).add(p.set(0,.5,0));k.drogue.quaternion.setFromUnitVectors(up,q);k.drogue.scale.set(.25+.75*e,.35+.65*e,.25+.75*e)}
  if(k.chute.visible){
   const fold=s.down?clamp((s.down-.5)/2.4):0;k.chute.position.copy(s.pos);if(s.down){k.chute.quaternion.identity()}else k.chute.quaternion.copy(s.att)
   k.main.shape(Math.max(.02,s.open),t,fold*fold*(3-2*fold),p.set(Math.sin(s.heading),0,Math.cos(s.heading)))
  }
  k.smoke.update(dt,light())
 }
 // The camera leaves with the pilot, circles below the canopy and waits on the ground at the end.
 function view(cam,dt){
  const s=on,h=s.heading,side=p.set(Math.cos(h),0,-Math.sin(h)),fwd=q.set(-Math.sin(h),0,-Math.cos(h))
  if(!s.cut){
   s.anchor.addScaledVector(s.base,dt);const k=clamp((s.t-.55)/1.5),e=k*k*(3-2*k);s.anchor.lerp(s.pos,e>=1?1:e*.35)
   if(s.t<.34)s.anchor.copy(s.pos)
   const w=clamp((s.t-2)/3),turnBy=s.t*.13;eye.copy(s.anchor).addScaledVector(side,(10.5+7*w)*Math.cos(turnBy)).addScaledVector(fwd,(7.5-2*w)*(1-w*.6)-6*Math.sin(turnBy)).addScaledVector(up,3.1-5.6*w)
   const g=surface(eye.x,eye.z)+1.5;if(eye.y<g)eye.y=g
   aim.copy(s.pos).lerp(s.anchor,.35*(1-e)).addScaledVector(up,.6+3.6*w);cam.fov=50
  }else{
   const g=V(s.mark.x+side.x*9+fwd.x*5,0,s.mark.z+side.z*9+fwd.z*5);g.y=surface(g.x,g.z)+1.7;eye.copy(g);aim.copy(s.pos).addScaledVector(up,s.down?1.6:2.6);cam.fov=s.down?40:46
  }
  if(s.fresh||s.t<=dt*2){s.fresh=false;s.look=aim.clone()}else s.look.lerp(aim,1-Math.exp(-dt*14))
  cam.position.copy(eye);cam.up.set(0,1,0);r.copy(s.look);if(cam.parent)r.add(cam.parent.position);cam.lookAt(r);if(cam.aspect<1)cam.fov*=1.25;cam.near=.2;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function clear(){on=null;if(kit){kit.root.visible=false;kit.smoke.clear()}}
 return {load,start,update,view,clear,get on(){return !!on},get done(){return !on||on.done},get safe(){return !!on&&on.down>0},get state(){return on}}
}
