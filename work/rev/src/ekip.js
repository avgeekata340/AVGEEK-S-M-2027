// Life around the aircraft on the ground: the marshaller with his wands, the
// fuel truck with its man, two technicians. They work while the aircraft is
// cold, step aside for the engine start and guide it to the taxi line.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {people,person,MOVES,OUTFITS} from './insan.js'
import {sea,localPoint,worldPoint} from './airports.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const M=(c,r=.6,m=0,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x})
// Half length ahead of the origin, half span and wing height, by aircraft.
export const SIZE=[[9,5.2],[11,6],[11,7],[9.5,5.7],[8.5,5.6],[18.6,20],[16.8,18],[10.6,6.8],[11.5,6.7],[33.4,32.4]]
// Whoever stands in the way of a rolling aircraft runs aside, and comes back
// when it has passed. `m.off` is how far from the own place, `free` where one may stand.
const way=new T.Vector3()
export function shy(m,base,f,[nose,wing],dt,free){
 m.off??=V();const h=f.heading*Math.PI/180,cs=Math.cos(h),sn=Math.sin(h),rolling=f.phase>=4&&(f.speed>.5||f.power>.12)
 const place=way.copy(base).add(m.off);let dx=place.x-f.pos.x,dz=place.z-f.pos.z,side=dx*cs+dz*sn,ahead=dx*sn-dz*cs
 const inside=a=>a>-nose-4&&a<nose+9+f.speed*3.2,edge=wing+2.2;let tx=0,tz=0,go=false
 if(rolling&&inside(ahead)&&Math.abs(side)<edge+1){
  // To the nearer side, or to the other one when there is no room.
  let want=null;for(const s of side<0?[-1,1]:[1,-1]){const u=s*(edge+1.4),x=f.pos.x+cs*u+sn*ahead,z=f.pos.z+sn*u-cs*ahead;if(!free||free({x,z})){want=[x,z];break}}
  want??=[f.pos.x+sn*(nose+30),f.pos.z-cs*(nose+30)];tx=want[0]-base.x;tz=want[1]-base.z;go=true
 }else if(rolling&&m.off.lengthSq()>.01){ // stay out until the place itself is clear
  const bx=base.x-f.pos.x,bz=base.z-f.pos.z,s0=bx*cs+bz*sn,a0=bx*sn-bz*cs;if(inside(a0)&&Math.abs(s0)<edge+2){tx=m.off.x;tz=m.off.z}
 }
 dx=tx-m.off.x;dz=tz-m.off.z;const d=Math.hypot(dx,dz),v=Math.min(d,(go?4.2:1.7)*dt);if(d>1e-3){m.off.x+=dx/d*v;m.off.z+=dz/d*v}
 m.running=d>.1;m.course=Math.atan2(dx,-dz)
 place.copy(base).add(m.off);dx=place.x-f.pos.x;dz=place.z-f.pos.z
 // Too late to get away: better out of sight than run through.
 m.under=f.onGround&&f.speed>.5&&Math.abs(dx*cs+dz*sn)<wing*.96&&Math.abs(dx*sn-dz*cs)<nose
 m.away=m.off.length();return place
}
export function fuelTruck(){
 const g=new T.Group(),body=M(0xe9eae6,.42,.05),olive=M(0x4c523d,.6),dark=M(0x15171a,.75),glass=M(0x0f161b,.08,.4),steel=M(0xb4b8ba,.32,.75),red=M(0xb3201a,.5),rubber=M(0x131313,.95),lamp=M(0xfff2d0,.3,0,{emissive:0xffe9b8,emissiveIntensity:.5}),amber=M(0xff9a1a,.4,0,{emissive:0xff8a10,emissiveIntensity:1.2})
 const kept=new Map(),put=(m,o,x=0,y=0,z=0,q)=>{if(q)o.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...q)));o.translate(x,y,z);if(o.index)o=o.toNonIndexed();for(const n of Object.keys(o.attributes))if(n!=='position'&&n!=='normal')o.deleteAttribute(n);kept.has(m)?kept.get(m).push(o):kept.set(m,[o])}
 // Rounded boxes: an outline in side view, bevelled across the width.
 const shell=(m,pts,w,r=.05,z=0)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p))),o=new T.ExtrudeGeometry(s,{depth:w-2*r,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:3,curveSegments:8});o.translate(0,0,-(w-2*r)/2);put(m,o,0,0,z)}
 const cyl=(m,r,l,x,y,z,axis='z',r2=r,n=20)=>put(m,new T.CylinderGeometry(r,r2,l,n),x,y,z,axis==='z'?[Math.PI/2,0,0]:axis==='x'?[0,0,Math.PI/2]:undefined)
 const box=(m,w,h,d,x,y,z)=>put(m,new T.BoxGeometry(w,h,d),x,y,z)
 // x runs forward. Cab over the front axle, elliptical tank behind.
 shell(olive,[[2.35,.62],[4.18,.62],[4.24,1.35],[4.02,2.62],[3.86,2.78],[2.5,2.78],[2.35,2.62]],2.42,.07)
 put(glass,new T.PlaneGeometry(2.12,.98),4.155,2.03,0,[0,Math.PI/2,0]);kept.get(glass)[0].applyMatrix4(new T.Matrix4().makeTranslation(-4.155,-2.03,0)).applyMatrix4(new T.Matrix4().makeRotationZ(.172)).translate(4.152,2.02,0)
 for(const s of [-1,1]){
  shell(glass,[[2.72,1.62],[3.9,1.62],[3.76,2.42],[2.76,2.42]],.05,.01,s*1.2)
  box(dark,1.16,.03,.03,3.3,1.52,s*1.222);box(dark,.03,1.6,.02,2.62,1.6,s*1.215);box(steel,.16,.035,.05,2.8,1.42,s*1.23)
  box(dark,.1,.42,.2,4.12,2.08,s*1.42);cyl(dark,.018,.3,4.05,2.3,s*1.32)
  cyl(lamp,.12,.06,4.24,.93,s*.86,'x');cyl(dark,.15,.05,4.235,.93,s*.86,'x');box(amber,.05,.08,.16,4.22,1.13,s*.98)
  box(dark,.5,.06,.3,3.3,.5,s*1.1);box(olive,.9,.42,.42,-.9,.72,s*.98);box(steel,3.4,.06,.05,-1,1.02,s*1.16)
  box(M(0xc3121a,.4,0,{emissive:0x500508}),.05,.14,.24,-4.2,.86,s*.95)
 }
 box(dark,.1,.34,2.2,4.22,.7,0);for(let i=0;i<4;i++)box(dark,.03,.04,1.5,4.25,1.02+i*.09,0)
 box(dark,8,.24,.92,.1,.78,0)
 {const e=new T.Shape();e.absellipse(0,0,1.16,.86,0,Math.PI*2);const o=new T.ExtrudeGeometry(e,{depth:5.7,bevelThickness:.22,bevelSize:.3,bevelOffset:-.3,bevelSegments:5,curveSegments:28});o.rotateY(Math.PI/2);put(body,o,-3.85,1.95,0)}
 for(const x of [-3.2,-1.6,0,1.4]){const o=new T.TorusGeometry(1,.02,6,40);o.scale(1.172,.872,1);o.rotateY(Math.PI/2);put(steel,o,x,1.95,0)}
 box(steel,5.2,.03,.5,-.95,2.84,0);for(const s of [-1,1]){box(steel,5.2,.025,.025,-.95,3.2,s*.42);for(let i=0;i<6;i++)box(steel,.025,.38,.025,-3.5+i*1.02,3.02,s*.42)}
 for(const x of [-2.4,-.4])cyl(steel,.24,.12,x,2.88,0,'y')
 box(red,3.6,.2,.02,-1,1.95,1.166);box(red,3.6,.2,.02,-1,1.95,-1.166)
 for(let i=0;i<7;i++)box(steel,.03,.03,.42,-4.16,1.05+i*.28,0);for(const s of [-1,1])box(steel,.03,1.9,.03,-4.16,1.9,s*.21)
 // Pump cabinet with the reel and the gauges.
 box(dark,1.1,.82,.06,-2.6,.93,1.2);cyl(rubber,.3,.34,-2.6,.98,1.06);cyl(steel,.33,.03,-2.6,.98,1.24);cyl(steel,.33,.03,-2.6,.98,.9);for(let i=0;i<3;i++)cyl(body,.065,.02,-3.02+i*.0,1.18-i*.17,1.24)
 cyl(red,.075,.46,2.18,1.3,1.1,'y');cyl(amber,.07,.12,3.2,2.86,0,'y')
 for(const [x,d] of [[3.18,0],[-1.75,1],[-3.05,1]])for(const s of [-1,1]){
  for(const k of d?[0,.3]:[0]){cyl(rubber,.5,.27,x,.5,s*(1.06-k),'z',.5,30);cyl(steel,.27,.275,x,.5,s*(1.06-k),'z',.27,20)}
  cyl(dark,.1,.3,x,.5,s*1.07);{const o=new T.CylinderGeometry(.62,.62,.36,20,1,true,Math.PI*.5,Math.PI);const p=o.toNonIndexed();put(dark,p,x,.5,s*1.0,[Math.PI/2,0,0])}
 }
 dark.side=T.DoubleSide
 for(const [m,l] of kept){const o=new T.Mesh(mergeGeometries(l),m);o.castShadow=o.receiveShadow=true;g.add(o)}
 return g
}
// Soft contact shadow: under feet and wheels, in every light.
let soot=null
export function shade(w,d,k=.6){
 if(!soot){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.45,'rgba(0,0,0,.62)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);soot=new T.CanvasTexture(c)}
 const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:soot,color:0,transparent:true,opacity:k,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));o.rotation.x=-Math.PI/2;o.position.y=.025;o.renderOrder=1;return o
}
const chock=()=>{const s=new T.Shape([[-.14,0],[.14,0],[.05,.17],[-.05,.17]].map(p=>new T.Vector2(...p))),o=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false});o.translate(0,0,-.25);o.rotateY(Math.PI/2);return o}
// On the ship nothing bigger than a hose cart fits beside the aircraft.
function hoseCart(){
 const g=new T.Group(),put=(geo,c,x,y,z,r=.6)=>{const o=new T.Mesh(geo,M(c,r));o.position.set(x,y,z);g.add(o);return o}
 put(new T.BoxGeometry(1.5,.5,2.5),0xc79a14,0,.62,0);put(new T.BoxGeometry(1.4,.7,.8),0xc79a14,0,1.2,-.8);const reel=put(new T.CylinderGeometry(.46,.46,.9,20),0x1a1b1d,0,1.22,.45);reel.rotation.z=Math.PI/2
 for(const s of [-1,1]){const d=put(new T.CylinderGeometry(.58,.58,.05,22),0xd8d8d2,s*.48,1.22,.45);d.rotation.z=Math.PI/2;for(const k of [-.8,.8]){const w=put(new T.CylinderGeometry(.3,.3,.2,16),0x141414,s*.68,.3,k,.9);w.rotation.z=Math.PI/2}}
 put(new T.BoxGeometry(.5,.34,.06),0xe8e8e4,.3,1.35,-1.21);const o=shade(3.4,4,.7);g.add(o);return g
}
// Where the chocks lie: main wheels to the side, their middle, half the gap.
const CHOCK={5:[3.37,0,1.5],6:[2.86,0,.75],9:[5.3,0,1.95]}
export function groundCrew({scene,f,touch,notify}){
 const root=new T.Group();root.visible=false;scene.add(root)
 let made=null,wanted=false,at=V(),face=0,men=[],truck=null,hose=null,wedges=null,time=0,stage='off',since=0,rested=0,away=0,seen=0
 const spot=V(),rel=V(),q=new T.Quaternion(),up=V(0,1,0)
 let aboard=false,cart=null
 // Nobody steps over the edge of the deck or into the island.
 const keep=o=>{const p=localPoint(sea,o);let s=Math.min(87,p.along),x=Math.max(-14.8,Math.min(s>43?22:15,p.cross));if(x>6.6&&s<37.5&&s>-41)if(37.5-s<x-6.6)s=37.5;else x=6.6;const w=worldPoint(sea,x,s);o.x=w.x;o.z=w.z}
 const load=()=>{if(wanted)return;wanted=true;people().then(p=>{made=p}).catch(()=>{wanted=false})}
 // Places are in the aircraft's axes at the stand: + right, + ahead.
 const world=(x,a,o=spot)=>{o.set(at.x+Math.cos(face)*x+Math.sin(face)*a,0,at.z+Math.sin(face)*x-Math.cos(face)*a);if(aboard)keep(o);o.y=f.surface(o.x,o.z);return o}
 function build(){
  const add=(who,x,a,turn,move)=>{const p=person(made,who,{height:.97+.06*Math.random()});root.add(p.g);p.g.add(shade(1.05,.95,.62));const m={p,x,a,turn,move,goal:null,want:move,shift:Math.random()*9,next:null};p.pose(MOVES[move](0));men.push(m);return m}
  const [nose,wing]=SIZE[f.kind]||SIZE[0]
  if(aboard){men=[];for(const [i,c] of [[1,0xd9a916],[2,0x7a4a26],[0,0x6b2f8c],[3,0x1f7a3d],[2,0x2458a8]].slice(0,touch?4:5))add(i===1?{...OUTFITS.deck(i,c),wand:0x1a1a1a,glow:0xff5a10}:OUTFITS.deck(i,c),0,0,0,'stand')}
  else{men=[];add(OUTFITS.marshal(1),-5.5,nose+15,180,'stand');add(OUTFITS.crew(1),1.7,nose-1.5,-65,'board');add(OUTFITS.fuel(0),wing+1.1,-2.2,-90,'hold');add(OUTFITS.crew(2),-3.1,-1.2,75,'kneel')
  if(!touch)add(OUTFITS.crew(3),wing+8.6,3,-80,'stand')}
  truck=fuelTruck();{const o=shade(11,4.6,.85);truck.add(o)}root.add(truck);if(aboard){cart=hoseCart();root.add(cart)}truck.userData.home=aboard?[5.2,3.6]:[wing+6.2,-3.4]
  const mat=M(0x17181a,.75);hose=new T.Mesh(new T.BufferGeometry(),mat);hose.castShadow=true;root.add(hose)
  wedges=new T.Group();const w=M(0xd8a712,.7);for(const s of [-1,1])for(const k of [-1,1]){const o=new T.Mesh(chock(),w);{const c=CHOCK[f.kind]||[1.25,.62,.36];o.position.set(s*c[0],.0,c[2]*k+c[1])};o.castShadow=true;wedges.add(o)}root.add(wedges)
 }
 function place(){
  for(const m of men){world(m.x,m.a,m.p.g.position);m.p.g.rotation.y=-(face+m.turn*Math.PI/180)}
  drive(0);if(cart)cart.visible=true;wedges.position.copy(at);wedges.rotation.y=-face
  const n=truck.userData.home,a=aboard?world(n[0]-.5,n[1]+.5,V()).add(V(0,1.25,0)):world(n[0]-1.25,n[1]-2.6,V()).add(V(0,.98,0)),b=world(men[2].x-.35,men[2].a,V()).add(V(0,1.08,0)),c=world((SIZE[f.kind]||SIZE[0])[1]*.2+.9,-1.2,V()).add(V(0,1.35,0)),mid=world((n[0]+men[2].x)/2-.6,men[2].a+1.3,V()).add(V(0,.05,0)),mid2=world((n[0]+men[2].x)/2-1.2,men[2].a+.4,V()).add(V(0,.05,0))
  hose.geometry.dispose();hose.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([a,a.clone().add(V(0,-.6,0)).lerp(mid,.25),mid,mid2,b,c]),44,.034,8);hose.visible=true
 }
 function drive(d){const [x,a]=truck.userData.home;world(x,a+d,truck.position);truck.rotation.y=Math.PI/2-face;away=d;if(cart){world(x,a,cart.position);cart.rotation.y=-face}}
 function come(){load();if(!made)return false;if(aboard!==!!f.sea&&men.length){for(const m of men){root.remove(m.p.g);m.p.dispose()}for(const o of [truck,hose,wedges,cart])if(o)root.remove(o);men=[];cart=null}aboard=!!f.sea;if(!men.length)build();at.copy(f.pos);face=f.heading*Math.PI/180;time=since=0;const [nose,wing]=SIZE[f.kind]||SIZE[0];const l=[[-5.5,nose+15,180,'stand'],[1.7,nose-1.5,-65,'board'],[wing+1.1,-2.2,-90,'hold'],[-3.1,-1.2,75,'kneel'],aboard?[3.4,7.6,-110,'thumbs']:[wing+8.6,3,-80,'stand']];if(aboard)l[0]=[wing+1.6,nose*.55,-105,"stand"];men.forEach((m,i)=>{[m.x,m.a,m.turn,m.want]=l[i];m.goal=null});place();truck.visible=!aboard;wedges.visible=true;root.visible=true;stage='work';return true}
 function clear(){stage='off';root.visible=false}
 const send=(m,x,a,turn,then='stand')=>{m.goal=[x,a,turn,then]}
 return {root,clear,get stage(){return stage},get men(){return men},come,
  update(dt,cam){
   if(stage==='off'){
    // Cold on the stand, or parked again after a flight.
    if(!f.onGround||f.crash||f.training){rested=0;return}
    const cold=f.phase===0&&f.speed<.3;rested=f.speed<.3&&f.hasFlown&&f.power<.1?rested+dt:0
    if(cold||rested>3)come();return
   }
   const far=at.distanceTo(f.pos);if(far>420||f.crash&&far>60||!f.onGround&&far>150)return clear()
   time+=dt;since+=dt
   const [nose,wing]=SIZE[f.kind]||SIZE[0],turning=f.phase>=1&&!(f.hasFlown&&f.power<.1&&f.speed<.3)
   if(stage==='work'&&turning){stage='clear';since=0;if(aboard){
     // Clear the forward arc before taxi, including the yellow marshaller.
     send(men[0],wing+1.7,-4,-105);send(men[1],wing+1.1,-2,-90)
     send(men[2],wing+1,-6,-80);send(men[3],-wing-1,-4,80)
     if(men[4])send(men[4],wing+2,-1,-95)
     if(cart)cart.visible=false
    }else{send(men[1],-12.5,nose+4,70);send(men[2],wing+4.6,2.2,-80);send(men[3],-13.5,nose+1,70)}wedges.visible=false;hose.visible=false}
   if(stage==='clear'&&!aboard){if(since>5&&truck.visible)drive(Math.min(200,(since-5)**2*.55*(since<14?1:1)));if(away>150)truck.visible=false
    if(since>4&&men[2].goal===null&&men[2].x<wing+16)send(men[2],wing+16.5,4,-75)}
   rel.copy(f.pos).sub(men[0].p.g.position);const head=f.heading*Math.PI/180,ahead=-(rel.x*Math.sin(head)-rel.z*Math.cos(head)),side_=rel.x*Math.cos(head)+rel.z*Math.sin(head)
   if(stage!=='off'){
    // The marshaller: ready, come ahead, the way to turn, and a salute at the end.
    const m=men[0];let w='stand';if(turning){const t=road(head);w=f.phase<5?(f.phase===4?'thumbs':'stand'):f.parking?'stop':ahead<nose-2?'salute':ahead<nose+34?(t>.35?'right':t<-.35?'left':'come'):'come'}
    m.want=w;const face0=Math.atan2(rel.x,-rel.z)*180/Math.PI-face*180/Math.PI;m.turn=face0
   }
   for(const m of men){
    const g=m.p.g;if(m.goal){
     const [x,a,turn,then]=m.goal,dx=x-m.x,da=a-m.a,d=Math.hypot(dx,da);if(d<.15){m.goal=null;m.turn=turn;m.want=then}else{const v=Math.min(1.7*dt,d);m.x+=dx/d*v;m.a+=da/d*v;m.turn=Math.atan2(dx,da)*180/Math.PI;m.want='walk'}
     world(m.x,m.a,g.position)
    }
    world(m.x,m.a,m.base??=V());const o=shy(m,m.base,f,[nose,wing],dt,aboard?p=>{const l=localPoint(sea,p);return l.cross>-15&&l.cross<(l.along>38?21:6.8)&&l.along>-110&&l.along<86}:null);g.visible=!m.under
    if(m.away>.02){g.position.set(o.x,f.surface(o.x,o.z),o.z);if(m.running){m.turn=m.course*180/Math.PI-face*180/Math.PI;}}
    q.setFromAxisAngle(up,-(face+m.turn*Math.PI/180));g.quaternion.slerp(q,1-Math.exp(-dt*5))
    const act=m.running&&m.away>.02?'walk':m.want;m.p.pose(MOVES[act](time*(m.running?1.6:1)+m.shift,1.7),1-Math.exp(-dt*(act==='walk'?14:6)));if(cam)m.p.level(cam.position.distanceTo(g.position))
   }
  }}
 // How the taxi line bends in the next forty metres: + right, − left.
 function road(head){
  const p=f.taxi?.path;if(!p)return 0;let k=0,b=1e9;for(let i=0;i<p.length;i++){const d=Math.hypot(p[i].x-f.pos.x,p[i].z-f.pos.z);if(d<b){b=d;k=i}}
  let i=k,l=0;while(i<p.length-1&&l<40){l+=Math.hypot(p[i+1].x-p[i].x,p[i+1].z-p[i].z);i++}
  const a=Math.atan2(p[i].x-f.pos.x,-(p[i].z-f.pos.z));return Math.atan2(Math.sin(a-head),Math.cos(a-head))
 }
}
