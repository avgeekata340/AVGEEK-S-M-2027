// The F/A-18E Super Hornet of VFA-143: profile, moving parts, lights, and what hangs under it.
// Models: hornet.py (with hornet_paint.py, hornet_gear.py) -> konya/hornet.bin,
// donanma.py -> konya/donanma.bin (the stores).
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {V,clamp,glow,blob,flashes,group} from './geo.js'
import {aircraftFinish} from './finish.js'
import {exhausts} from './plume.js'
import {ease} from './asena.js'
const deg=Math.PI/180
export const hornet={
 hornet:true,nation:'ABD',registration:'166608',name:'F/A-18E Super Hornet',variant:'ABD DONANMASI    /    VFA-143 · AG 105',file:'hornet',floor:'jet',far:25,frame:hornetFrame,display:hornetDisplay,
 wheels:[1.6,1.0],wing:{root:[1.93,-1.4,2.4,2.3],tip:[6.38,.9,2.6,2.05]},smokePorts:[[-6.5,2,3.2],[6.5,2,3.2]],
 engines:[-1,1].map(k=>({at:[k*.49,2.05,6.92],yaw:-Math.PI/2,radius:.35,length:4.9,tight:true})),decoys:{flare:[.8,1.25,1.2],chaff:[.8,1.25,1.5]},
 gun:{at:[0,2.5,-8.9],rounds:412,rate:100,name:'20 mm M61A2 Vulcan'},seat:[0,3.13,-5.27],sight:-.107,look:[122,73,69],stick:[0,-.719,-.573]
}
// Where the seven choices of the loading screen hang: across, pylon foot, middle of the pylon.
export const RAILS=[[0,.97,-.7],[2.36,1.9,.55],[3.52,1.81,.95],[6.6,2.02,1.55]]
// What it carries, and the model of each.
const ART={'Drop tank':'FPU-11','AIM-9X Sidewinder':'AIM-9X','AIM-9M Sidewinder':'AIM-9X','AIM-120B AMRAAM':'AIM-120','AIM-120C AMRAAM':'AIM-120','AIM-7 Sparrow':'AIM-7','AGM-65 Maverick':'AGM-65','AGM-88 HARM':'AGM-88','AGM-88E AARGM':'AGM-88','AGM-154 JSOW':'AGM-154','AGM-84 Harpoon':'AGM-84','AGM-84 SLAM-ER':'SLAM-ER','Mk-82':'MK82','Mk-83':'MK83','Mk-84':'MK84','GBU-10 Paveway':'GBU-10','GBU-12 Paveway':'GBU-12','GBU-24 Paveway':'GBU-24','GBU-31 JDAM':'GBU-31','GBU-32 JDAM':'GBU-32','GBU-38 JDAM':'GBU-38'}
export const NAVY=[...Object.keys(ART),'Kızılötesi kamera']
// Wing tips take only the Sidewinder; tanks go on the centre line and the inner wing.
export const fits=(name,i)=>i===0||i===6?/^AIM-9/.test(name):name==='Drop tank'?i>1&&i<5:name==='Kızılötesi kamera'?i===3:!/^AIM-9/.test(name)&&(i!==3||/AIM-120|Mk-8|JDAM|GBU-12/.test(name))
let shelf=null
const arsenal=()=>shelf||=import('./models.js').then(m=>m.model('donanma')).then(d=>new GLTFLoader().parseAsync(d,'')).then(g=>g.scene).catch(()=>{shelf=null;return null})
export function navyStore(name){
 const g=new T.Group();g.userData.done=arsenal().then(s=>{const o=s?.getObjectByName(ART[name]);if(!o)return;const c=o.clone();c.position.set(0,0,0);c.traverse(m=>{if(m.isMesh)m.castShadow=true});g.add(c);g.userData.ready=true});g.userData.tail=1.9;return g
}
// In the hangar it stands armed, with a tank on the centre line.
function hornetDisplay(jet){
 const load=['AIM-9X Sidewinder','AIM-120C AMRAAM','GBU-12 Paveway','Drop tank','AGM-88 HARM','AIM-120C AMRAAM','AIM-9X Sidewinder']
 return Promise.all(load.map((n,i)=>{const k=i-3,[x,y,z]=RAILS[Math.abs(k)],o=navyStore(n);o.position.set(Math.sign(k)*x,y,z);jet.add(o);return o.userData.done}))
}
export function hornetFrame(scene,jet,studio,profile){
 const root=group(scene),body=group(root),materials=new Set(),part=n=>jet.getObjectByName(n),spark=blob('#ffffff')
 body.add(jet);let beam=null
 jet.traverse(o=>{if(!o.isMesh)return
  const m=o.material;o.castShadow=o.receiveShadow=true
  if(m.name==='Canopy'){Object.assign(m,{transparent:true,opacity:.8,depthWrite:false,metalness:.35,roughness:.06});m.color.setHex(0x2a2519);o.castShadow=false;o.renderOrder=2}
  if(m.name==='Beam'){beam=m;m.emissive.setHex(0xfff0d0)}
  if(m.map)m.map.anisotropy=8;m.envMap=studio;materials.add(m)
 });aircraftFinish(materials)
 const pivot=n=>{const o=part(n);o.userData.home=o.position.clone();return o},q=new T.Quaternion(),m4=new T.Matrix4()
 const turn=(o,a)=>{const v=o.userData.axis;o.quaternion.setFromAxisAngle(o.userData.ax||=V(...v).normalize(),a*(Math.abs(v[0])>.5?Math.sign(v[0]):1))}
 // The main legs swing aft while they turn about themselves, so the tyre lies flat in its well.
 const basis=(a,b)=>{const y=a.clone().normalize(),x=b.clone().addScaledVector(y,-b.dot(y)).normalize();return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x,y,V().crossVectors(x,y)))}
 const legs=['L','R'].map((k,i)=>{const s=i?1:-1,leg=pivot('Main'+k),axle=part('Axle'+k),down=basis(axle.position,V(1,0,0)),up=basis(V(-s*.1,.05,1),V(0,-s,0));return {s,leg,axle,stow:up.multiply(down.invert())}})
 const nose=pivot('Nose'),steer=part('Steer'),axleN=part('AxleN'),stay=pivot('BraceN'),nDoors=['L','R'].map(k=>part('NoseDoor'+k)),mDoors=['L','R'].map(k=>part('MainDoor'+k))
 const at=V(0,.98,-5.07),from=V(),to=V(),none=new T.Quaternion(),pair=n=>[part(n+'L'),part(n+'R')]
 const flaps=pair('Flap'),ail=pair('Aileron'),lef=[...pair('Lef1'),...pair('Lef2')],stabs=pair('Stab'),rud=pair('Rudder'),hook=part('Hook'),gear=part('Gear'),wells=[];part('Airframe').traverse(o=>{if(o.isMesh&&o.material.name==='Bay')wells.push(o)});hook.userData.l=2.38
 const fire=exhausts(jet,profile)
 const nav=[[-6.47,2.03,.7],[6.47,2.03,.7],[1.8,4.62,5.5]].map((p,i)=>glow(body,...p,[0xff2e1a,0x00ffa3,0xffffff][i],i<2?.34:.3,spark)),strobe=[[-1.8,4.62,5.5],[0,1.02,-1.6]].map(p=>glow(body,...p,0xff2710,.8,spark)),shine=glow(steer,0,.42,-.2,0xfff3d8,.8,spark)
 let bank=0,pull=0,yaw=0
 return {root,body,hook,part,reflections(k){for(const m of materials)m.envMapIntensity=k*(m.name==='Canopy'?1.35:.7)},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.1*clamp(Math.sin(f.pitch||0))*clamp(1-(f.agl||0)/1.3)-(f.touch||0)*.05
   const g=f.gear??1,down=g>.004,sw=1-ease(g,.22,.82),open=ease(g,.02,.24);gear.visible=down;for(const o of wells)o.visible=down
   for(const l of legs){l.leg.quaternion.slerpQuaternions(none,l.stow,sw);l.leg.position.copy(l.leg.userData.home);l.leg.position.y+=.22*sw;l.leg.position.z-=.35*sw;l.leg.position.x-=l.s*.13*sw;l.axle.rotation.x=-(f.spin||0)}
   nose.rotation.x=sw*Math.PI/2;from.copy(at).sub(stay.userData.home);to.copy(at).sub(nose.userData.home).applyQuaternion(nose.quaternion).add(nose.position).sub(stay.userData.home)
   stay.rotation.x=Math.atan2(to.z,to.y)-Math.atan2(from.z,from.y);stay.scale.setScalar(to.length()/from.length())
   steer.rotation.y=clamp((f.yaw||0)+.65*(f.bank||0),-1,1)*-.6*(1-ease(f.ias||0,5,42))*g;axleN.rotation.x=-(f.noseSpin||0)
   for(const i of [0,1]){turn(nDoors[i],(i?-1:1)*-open*1.5);turn(mDoors[i],(i?-1:1)*open*1.45)}
   const k=dt?1-Math.exp(-dt*9):1,flap=(f.flap||0)/20,brake=(f.speedBrakeAngle||0)/60
   bank+=(clamp(f.bank||0,-1,1)-bank)*k;pull+=(clamp(f.stick||0,-1,1)-pull)*k;yaw+=(clamp(f.yaw||0,-1,1)-yaw)*k
   const lead=clamp(Math.max(flap*.7,((f.aoa||0)-.05)*3.4))
   for(const i of [0,1]){const s=i?1:-1
    turn(flaps[i],flap*36*deg);{const o=flaps[i],h=o.userData.home||=o.position.clone();o.position.copy(h);o.position.z+=o.userData.run*flap*.6;o.position.y-=o.userData.drop*flap*.6}turn(ail[i],(flap*24-s*bank*20-brake*18)*deg);turn(stabs[i],(-pull*15-s*bank*6-(f.aoa||0)*9)*deg)
    // Both rudders swing outwards as the speed brake, inwards for take-off.
    turn(rud[i],(yaw*22+s*(brake*32-flap*(f.onGround?18:0)))*deg)}
   for(const o of lef)turn(o,-lead*30*deg)
   const on=f.phase!==0,t=f.time||0
   for(const o of nav)o.visible=on;strobe[0].visible=on&&flashes(t);strobe[1].visible=on&&flashes(t+.6);shine.visible=on&&g>.97;if(beam)beam.emissiveIntensity=on&&g>.97?3:0
   if(!inside)fire.update(t,f.burner||0,f.ias||0,f.pos.y)
  }}
}
