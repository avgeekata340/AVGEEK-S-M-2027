// TUSAŞ KAAN, the Turkish fighter: profile, moving parts, lights and its weapon bays.
// Model: kaan.py (with kaan_paint.py, kaan_gear.py, kaan_bay.py) -> konya/kaan.bin.
import * as T from 'three'
import {V,clamp,glow,blob,flashes,group} from './geo.js'
import {aircraftFinish} from './finish.js'
import {exhausts} from './plume.js'
import {display} from './ordnance-art.js'
import {items as shelf} from './stores.js'
import {YERLI,ready as yerliReady} from './yerli.js'
import {brakingChute} from './braking-chute.js'
import {trolleys} from './f22.js'
import {ease} from './asena.js'
const deg=Math.PI/180
export const kaan={
 kaan:true,registration:'P0 PROTOTİP',name:'MMU KAAN',variant:'TUSAŞ    /    MİLLİ MUHARİP UÇAK    /    5. NESİL',file:'kaan',floor:'jet',far:27,frame:kaanFrame,display:kaanDisplay,
 wheels:[1.42,1.86],wing:{root:[2.4,-3.1,3.3,2.48],tip:[6.68,.8,2.3,2.45]},smokePorts:[[-6.68,2.45,2.4],[6.68,2.45,2.4]],
 engines:[-1,1].map(k=>({at:[k*.66,2.21,6.45],yaw:-Math.PI/2,radius:.4,length:5.4,tight:true})),chute:[0,2.36,7.74],decoys:{flare:[1.5,1.6,3.2],chaff:[1.5,1.6,3.6]},
 gun:{at:[1.3,2.8,-5.4],rounds:480,rate:100,name:'20 mm top'},seat:[0,3.4,-7.05],sight:-.107,look:[150,80,78],stick:[.465,-.64,-.485]
}
// What fits inside, and where it hangs: two bays on the centre line, one in each cheek.
export const KAAN=['AIM-9L Sidewinder','AIM-9M Sidewinder','AIM-9X Sidewinder','AIM-120B AMRAAM','AIM-120C AMRAAM',...YERLI.filter(n=>n!=='SOM')]
const SPOT={side:[[-1.15,1.58,-2.5],[1.15,1.58,-2.5]],long:[[-.2,1.6,-2.45],[.2,1.6,-2.45],[-.46,1.68,-2.35],[.46,1.68,-2.35]],bomb:[[-.33,1.64,-2.5],[.33,1.64,-2.5]]}
const hang=name=>{const o=display(shelf.find(i=>i.name===name));o.traverse(m=>{if(m.isMesh)m.castShadow=true});return o}
// Shown in the hangar with every bay open and the Turkish missiles beside it.
function kaanDisplay(jet){
 for(const p of SPOT.long){const o=hang('AIM-120C AMRAAM');o.position.set(...p);jet.add(o)}
 for(const p of SPOT.side){const o=hang('AIM-9X Sidewinder');o.position.set(...p);o.scale.z=.95;jet.add(o)}
 // The missiles of the F-16 inside; outside, the Turkish shelf.
 return yerliReady().then(()=>trolleys(jet,[['amraam',3,27],['sidewinder',3,46],['meteor',2,63],['bomb',2,81],['storm',1,98],['sdb',3,115],['paveway',2,133]],k=>hang({amraam:'GÖKDOĞAN',sidewinder:'BOZDOĞAN',meteor:'GÖKHAN',bomb:'HGK',storm:'SOM-J',sdb:'TEBER',paveway:'ÇAKIR'}[k])))
}
export function kaanFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),body=group(root),materials=new Set(),part=n=>jet.getObjectByName(n),spark=blob('#ffffff')
 body.add(jet);let beam=null
 jet.traverse(o=>{if(!o.isMesh)return
  const m=o.material;o.castShadow=o.receiveShadow=true
  if(m.name==='Canopy'){Object.assign(m,{transparent:true,opacity:.9,depthWrite:false,metalness:.4,roughness:.06});m.color.setHex(0x2b281e);o.castShadow=false;o.renderOrder=2}
  if(m.name==='Beam'){beam=m;m.emissive.setHex(0xfff0d0)}
  if(m.map)m.map.anisotropy=8;m.envMap=studio;materials.add(m)
 });aircraftFinish(materials)
 const chute=brakingChute(body,profile,canopy),q=new T.Quaternion(),m4=new T.Matrix4(),none=new T.Quaternion()
 const pivot=n=>{const o=part(n);o.userData.home=o.position.clone();return o}
 const turn=(o,a)=>{const v=o.userData.axis;o.quaternion.setFromAxisAngle(o.userData.ax||=V(...v).normalize(),a*(Math.abs(v[0])>.5?Math.sign(v[0]):1))}
 const basis=(a,b)=>{const y=a.clone().normalize(),x=b.clone().addScaledVector(y,-b.dot(y)).normalize();return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x,y,V().crossVectors(x,y)))}
 // The main legs swing aft first; only inside the well do they turn about themselves, so the
 // tyre comes to lie flat without ever touching its door.
 const legs=['L','R'].map((k,i)=>{const s=i?1:-1,leg=pivot('Main'+k),brace=pivot('Brace'+k),axle=part('Axle'+k),down=basis(axle.position,V(1,0,0)),up=basis(V(s*.06,.0,1),V(0,-s,0));const stow=up.multiply(down.invert()),lay=new T.Quaternion().setFromUnitVectors(axle.position.clone().normalize(),V(s*.06,0,1).normalize()),roll=lay.clone().invert().multiply(stow);return {s,leg,axle,brace,grip:V(s*1.08,.93,.3),lay,roll}})
 const nose=pivot('Nose'),steer=part('Steer'),axleN=part('AxleN'),stay=pivot('BraceN'),nDoors=['L','R'].map(k=>part('NoseDoor'+k)),mDoors=['L','R'].map(k=>part('MainDoor'+k))
 const at=V(0,1.1,-5.97),from=V(),to=V(),pair=n=>[part(n+'L'),part(n+'R')]
 const flaps=pair('Flap'),ail=pair('Aileron'),lef=pair('Lef'),stabs=pair('Stab'),rud=pair('Rudder'),bay=pair('DoorBay'),side=pair('DoorSide'),holds=[pair('HoldBay'),pair('HoldSide')],gear=part('Gear'),loads=group(body),nozzles=pair('Nozzle')
 const fire=exhausts(jet,profile)
 const nav=[[-6.66,2.45,1.4],[6.66,2.45,1.4]].map((p,i)=>glow(body,...p,[0xff2e1a,0x00ffa3][i],.34,spark)),strobe=[[0,3.05,1.7],[0,1.28,-1.0]].map(p=>glow(body,...p,0xff2710,.6,spark)),shine=glow(steer,.13,1.1,-.25,0xfff3d8,.8,spark)
 let bank=0,pull=0,yaw=0,carried=''
 // Weapons lie in the bays where the loadout put them; the doors hide them until release.
 function stow(list){
  const names=list.map(l=>l[2]),key=names.join();if(key===carried)return;carried=key;loads.clear()
  const next={side:0,long:0,bomb:0}
  for(const n of names){const k=/BOZDOĞAN|AIM-9/.test(n)?'side':/GÖK(DOĞAN|HAN|BORA)|AIM-120/.test(n)?'long':'bomb',p=SPOT[k][next[k]++];if(!p)continue;const o=hang(n);o.position.set(...p);loads.add(o)}
 }
 return {root,body,part,hang:stow,reflections(k){for(const m of materials)m.envMapIntensity=k*(m.name==='Canopy'?1.35:.7)},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.9*clamp(Math.sin(f.pitch||0))*clamp(1-(f.agl||0)/1.3)-(f.touch||0)*.05
   chute(f);if(inside)return
   for(const [now,until] of [['bayOpen','bayUntil'],['sideOpen','sideUntil']]){const want=f.time<(f[until]||0)&&f.time>(f[until]||0)-3?1:0;f[now]=dt?(f[now]||0)+clamp(want-(f[now]||0),-dt*1.7,dt*5):f[now]||0}
   const g=f.gear??1,down=g>.004,sw=1-ease(g,.3,.86),flat=1-ease(g,.2,.44),open=ease(g,.02,.24);gear.visible=down
   for(const l of legs){l.leg.quaternion.slerpQuaternions(none,l.lay,sw).multiply(q.slerpQuaternions(none,l.roll,flat));l.leg.position.copy(l.leg.userData.home);l.leg.position.y-=.06*sw;l.axle.rotation.x=-(f.spin||0)
    // The drag stay follows the leg it is bolted to.
    const b=l.brace.userData.home;from.copy(l.grip).sub(b);to.copy(l.grip).sub(l.leg.userData.home).applyQuaternion(l.leg.quaternion).add(l.leg.position).sub(b);l.brace.scale.setScalar(to.length()/from.length());l.brace.quaternion.setFromUnitVectors(from.normalize(),to.normalize())}
   nose.rotation.x=sw*Math.PI/2;from.copy(at).sub(stay.userData.home);to.copy(at).sub(nose.userData.home).applyQuaternion(nose.quaternion).add(nose.position).sub(stay.userData.home)
   stay.rotation.x=Math.atan2(to.z,to.y)-Math.atan2(from.z,from.y);stay.scale.setScalar(to.length()/from.length())
   steer.rotation.y=clamp((f.yaw||0)+.65*(f.bank||0),-1,1)*-.6*(1-ease(f.ias||0,5,42))*g;axleN.rotation.x=-(f.noseSpin||0)
   for(const i of [0,1]){turn(nDoors[i],(i?-1:1)*-open*1.5);turn(mDoors[i],(i?1:-1)*-open*1.92)}
   const shake=1+.012*Math.sin((f.time||0)*67)*clamp((f.ias||0)/200)
   for(const [k,doors,hold] of [[f.bayOpen||0,bay,holds[0]],[f.sideOpen||0,side,holds[1]]])for(const i of [0,1]){doors[i].rotation.z=(i?1:-1)*k*k*(3-2*k)*1.62*shake;hold[i].visible=k>.01}
   loads.visible=(f.bayOpen||0)>.02||(f.sideOpen||0)>.02
   const k=dt?1-Math.exp(-dt*9):1,flap=(f.flap||0)/20,brake=(f.speedBrakeAngle||0)/60
   bank+=(clamp(f.bank||0,-1,1)-bank)*k;pull+=(clamp(f.stick||0,-1,1)-pull)*k;yaw+=(clamp(f.yaw||0,-1,1)-yaw)*k
   const lead=clamp(Math.max(flap*.7,((f.aoa||0)-.05)*3.4))
   for(const i of [0,1]){const s=i?1:-1
    // No speed brake on the back: ailerons up, flaps down and both rudders outwards.
    turn(flaps[i],(flap*30+brake*22)*deg);turn(ail[i],(flap*16-s*bank*20-brake*26)*deg);turn(stabs[i],(-pull*16-s*bank*6-(f.aoa||0)*12)*deg);turn(lef[i],-lead*24*deg)
    turn(rud[i],(yaw*22+s*(brake*30-flap*(f.onGround?12:0)))*deg)}
   const dry=clamp(1-(f.burner||0)*1.4);for(const o of nozzles)o.scale.set(1-.13*dry*clamp((f.spool??.3)*1.4),1-.13*dry*clamp((f.spool??.3)*1.4),1)
   const on=f.phase!==0,t=f.time||0
   for(const o of nav)o.visible=on;strobe[0].visible=on&&flashes(t);strobe[1].visible=on&&flashes(t+.6);shine.visible=on&&g>.97;if(beam)beam.emissiveIntensity=on&&g>.97?3:0
   fire.update(t,f.burner||0,f.ias||0,f.pos.y)
  }}
}
