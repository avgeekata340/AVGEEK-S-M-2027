// The KC-135R as an aircraft to fly: profile, moving parts and lights.
// Model: tanker.py and tanker_gear.py -> konya/tanker.bin.
import * as T from 'three'
import {V,clamp,dusk,glow,blob,flashes,group} from './geo.js'
import {aircraftFinish} from './finish.js'
const deg=Math.PI/180
// The model hangs from its own origin; the main wheels stand under the flight position.
export const HANG=V(0,2.9,1.4)
export const ease=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
export const STOWED=6.5*deg // the boom under the tail, above the horizon
export const asena={
 heavy:true,tanker:true,hang:HANG,registration:'60-0325',name:'KC-135R Asena',variant:'101. FİLO    /    HAVADA YAKIT İKMAL UÇAĞI',file:'tanker',floor:'jet',far:74,size:2.45,
 wheels:[3.37,-.1],wing:{root:[1.9,-6.7,2.9,2.2],tip:[19.6,7.9,10.2,4.7]},smokePorts:[[-19,4.6,9],[19,4.6,9]],engines:[],decoys:{flare:[1.2,1.5,9.5],chaff:[1.2,1.5,9.8]},
 gun:{at:[0,1,0],rounds:0,rate:55},seat:[-.53,4.13,-15.42],sight:-.1,look:[150,72,70],stick:[-.53,-.6,-.5],lamp:[0,1.5,-14.2],frame:tankerFrame
}
// The E-7T of the 131st squadron: a Boeing 737-700 with the MESA radar on its back.
// Model: kartal.py -> konya/kartal.bin. Two engines, one pair of wheels a side that
// folds inward and stays in sight, as on every 737.
export const kartal={
 heavy:true,awacs:true,hang:V(0,2.9,3.4),registration:'13-001',name:'E-7T Barış Kartalı',variant:'131. FİLO    /    HAVADAN ERKEN İHBAR VE KONTROL',file:'kartal',floor:'jet',far:66,size:2.2,
 wheels:[2.86,0],wing:{root:[1.9,-5.7,1.4,1.95],tip:[17.6,2.9,4.2,3.9]},smokePorts:[[-17,4.1,4.6],[17,4.1,4.6]],engines:[],decoys:{flare:[1.2,1.6,8],chaff:[1.2,1.6,8.3]},
 gun:{at:[0,1,0],rounds:0,rate:55},seat:[-.53,3.95,-14.2],sight:-.1,look:[150,72,70],stick:[-.53,-.6,-.5],lamp:[0,1.5,-13],frame:tankerFrame
}
// The A350-900 of Turkish Airlines. Model: airbus.py and airbus_gear.py -> konya/a350.bin.
// Its two four-wheel trucks fold inward behind doors that close again once the legs are out.
export const a350={
 heavy:true,airliner:true,nation:'THY',hang:V(0,5.5,-13.29),registration:'TC-LGA',name:'THY A350-900',variant:'TÜRK HAVA YOLLARI    /    GENİŞ GÖVDELİ YOLCU UÇAĞI',file:'a350',floor:'jet',far:118,size:3.7,
 wheels:[5.3,0],wing:{root:[2.98,-11.4,2.6,3.8],tip:[32.2,11.7,12.8,9.5]},smokePorts:[[-31,8,11],[31,8,11]],engines:[],decoys:{flare:[1.4,2.4,6],chaff:[1.4,2.4,6.4]},
 gun:{at:[0,1,0],rounds:0,rate:55},seat:[-.53,6.42,-29.72],sight:-.1,look:[150,72,70],stick:[-.95,-.6,-.4],lamp:[0,2.2,-29],frame:tankerFrame,
 rig:{low:[5.1,-3.2,13.29],front:[0,-3.05,-15.25],shift:[.9,.45],nav:[[-32.15,4.04,25.9],[32.15,4.04,25.9],[0,1.3,45.45]],strobe:[[0,3.28,4.5],[0,-3.82,5]],shine:[.27,-1.2,-.55]}
}
// The 777-300ER of Turkish Airlines. Model: boeing.py and boeing_gear.py -> konya/b777.bin.
// Six-wheel trucks, GE90 engines and raked wing tips.
export const b777={
 heavy:true,airliner:true,triple:true,nation:'THY',hang:V(0,5.55,-17.11),registration:'TC-JJR',name:'THY Boeing 777-300ER',variant:'TÜRK HAVA YOLLARI    /    UZUN MENZİLLİ YOLCU UÇAĞI',file:'b777',floor:'jet',far:128,size:4,
 wheels:[5.485,0],wing:{root:[3.1,-10.2,3.1,3.9],tip:[32.2,10.8,11.9,8.2]},smokePorts:[[-31,7.7,10.6],[31,7.7,10.6]],engines:[],decoys:{flare:[1.4,2.4,6],chaff:[1.4,2.4,6.4]},
 gun:{at:[0,1,0],rounds:0,rate:55},seat:[-.53,6.3,-33.75],sight:-.1,look:[150,72,70],stick:[-.53,-.6,-.5],lamp:[0,2.2,-33],frame:tankerFrame,
 rig:{low:[5.285,-3.2,17.11],front:[0,-3.05,-13.99],shift:[.9,.45],nav:[[-32.2,2.62,28.4],[32.2,2.62,28.4],[0,1.05,53.1]],strobe:[[0,3.2,4.6],[0,-3.45,8]],shine:[.27,-1.2,-.55]}
}
export function tankerFrame(scene,jet,studio,profile){
 const root=group(scene),body=group(root,...profile.hang.toArray()),two=!!profile.awacs,rig=profile.rig,materials=new Set(),part=n=>jet.getObjectByName(n),spark=blob('#ffffff')
 body.add(jet);let beam=null,cabin=null
 jet.traverse(o=>{if(!o.isMesh)return
  const m=o.material;o.castShadow=!/^L[VH]\d$/.test(m.name);o.receiveShadow=o.castShadow
  if(/^L[VH]\d$/.test(m.name)){m.toneMapped=false;return}
  if(m.name==='Window'){cabin=m;m.emissive.setHex(0xffe2b0)}
  if(m.name==='Beam'){beam=m;m.emissive.setHex(0xfff0d0)}
  if(m.map)m.map.anisotropy=8;m.envMap=studio;materials.add(m)
 })
 const pivot=n=>{const o=part(n);o.userData.home=o.position.clone();return o}
 const legs=['L','R'].map(k=>({leg:pivot('Main'+k),axles:[part('Axle'+k+1),part('Axle'+k+2),part('Axle'+k+3)].filter(Boolean),brace:pivot('Brace'+k),slot:part('Slot'+k),door:part('Door'+k)&&pivot('Door'+k),s:k==='L'?1:-1}))
 const nose=pivot('Nose'),steer=part('Steer'),axle=part('AxleN'),stay=pivot('BraceN'),leaves=['L','R'].flatMap(k=>part('NoseDoor'+k+1)?[part('NoseDoor'+k+1),part('NoseDoor'+k+2)]:[part('NoseDoor'+k)])
 const flaps=[],ailerons=[],spoilers=[],elevators=['ElevatorL','ElevatorR'].map(pivot),rudder=pivot('Rudder')
 for(const k of 'LR'){for(const i of [1,2]){flaps.push(pivot('Flap'+i+k));if(part('Aileron'+i+k))ailerons.push(pivot('Aileron'+i+k))}for(const i of [1,2,3,4])spoilers.push(pivot('Spoiler'+i+k))}
 const turn=(o,a)=>{const v=o.userData.axis;o.quaternion.setFromAxisAngle(o.userData.ax||=V(...v),a*(Math.abs(v[0])>.5?Math.sign(v[0]):1))}
 const right=o=>/R(_\d+)?$/.test(o.name)
 const fans=[1,2,3,4].map(i=>part('Fan'+i)).filter(Boolean),boom=part('Boom'),nozzle=part('Nozzle')
 // A brace follows the point of the leg it is bolted to.
 const from=V(),to=V()
 function follow(brace,leg,at,axis){
  from.copy(at).sub(brace.userData.home);to.copy(at).sub(leg.userData.home).applyQuaternion(leg.quaternion).add(leg.position).sub(brace.userData.home)
  const a=axis==='z'?Math.atan2(to.y,to.x)-Math.atan2(from.y,from.x):Math.atan2(to.z,to.y)-Math.atan2(from.z,from.y)
  brace.rotation[axis]=a;brace.scale.setScalar(to.length()/from.length())
 }
 const low=rig?[V(-rig.low[0],rig.low[1],rig.low[2]),V(...rig.low)]:two?[V(-2.76,-1.72,-3.43),V(2.76,-1.72,-3.43)]:[V(-3.25,-1.72,-1.45),V(3.25,-1.72,-1.45)],front=rig?V(...rig.front):V(0,-1.3,two?-16:-15.28)
 const nav=(rig?rig.nav:two?[[-17.85,.93,1.6],[17.85,.93,1.6],[0,1.95,13.6]]:[[-19.9,1.95,7.4],[19.9,1.95,7.4],[0,1.7,21.1]]).map((p,i)=>glow(body,...p,[0xff2e1a,0x00ffa3,0xffffff][i],i<2?.8:.6,spark))
 const strobe=(rig?rig.strobe:two?[[0,2.15,-8.5],[0,-1.75,-7.5]]:[[0,2.75,-1.5],[0,-2.05,-2.5]]).map(p=>glow(body,...p,0xff2710,1.2,spark))
 const shine=[-1,1].map(s=>glow(nose,s*(rig?.shine[0]??.17),rig?.shine[1]??-.64,rig?.shine[2]??-.32,0xfff3d8,.9,spark))
 const sleeves=['SleeveL','SleeveR'].map(n=>root.getObjectByName(n)).filter(Boolean)
 let ailer=0,elev=0,rud=0,dump=0
 if(boom)boom.rotation.x=-STOWED
 return {root,body,boom,nozzle,part,reflections(k){for(const m of materials)m.envMapIntensity=k*.72},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.position.y+=(f.rise||0)-(f.touch||0)*.07
   // From the flight deck nothing of the own airframe is in sight but the nose, which the cockpit draws.
   root.visible=!inside;if(inside)return
   const g=f.gear??1,down=g>.004
   part('Gear').visible=true
   for(const [i,l] of legs.entries()){
    const swing=1-ease(g,.24,.8),door=ease(g,.02,.24)*(1-ease(g,.82,.99))
    l.leg.visible=down||two;l.brace.visible=l.slot.visible=down
    l.leg.rotation.z=l.s*swing*Math.PI/2;l.leg.position.copy(l.leg.userData.home);l.leg.position.x+=l.s*(rig?.shift[0]??(two?.68:1.02))*swing*swing;if(!two)l.leg.position.y+=(rig?.shift[1]??.3)*swing*swing
    follow(l.brace,l.leg,low[i],'z');if(l.door)l.door.rotation.z=l.s*door*1.5
    for(const a of l.axles)a.rotation.x=-(f.spin||0)
   }
   const up=1-ease(g,.26,.84);nose.visible=stay.visible=down;nose.rotation.x=up*Math.PI/2;follow(stay,nose,front,'x')
   for(const d of leaves)turn(d,(d.name[8]==='R'?1:-1)*ease(g,.02,.26)*(d.name[9]==='1'?1-ease(g,.84,.99):1)*1.62)
   steer.rotation.y=clamp((f.yaw||0)+.65*(f.bank||0),-1,1)*-.62*(1-ease(f.ias||0,5,42))*g;axle.rotation.x=-(f.noseSpin||0)
   // Flaps run aft on their tracks and turn down; the inner ailerons work at
   // any speed, the outer ones only with the flaps out.
   const flap=(f.flap||0)/50,soft=dt?1-Math.exp(-dt*7):1
   for(const o of flaps){turn(o,flap*46*deg);o.position.copy(o.userData.home);o.position.z+=o.userData.run*Math.min(1,flap*2.2);o.position.y-=o.userData.drop*Math.min(1,flap*1.6)}
   ailer+=(clamp(f.bank||0,-1,1)-ailer)*soft;elev+=(clamp(f.stick||0,-1,1)-elev)*soft;rud+=(clamp(f.yaw||0,-1,1)-rud)*soft
   for(const o of ailerons){const outer=o.name.includes('2')?Math.min(1,flap*3):1,s=right(o)?-1:1;turn(o,ailer*s*19*deg*outer)}
   for(const o of elevators)turn(o,-elev*17*deg)
   turn(rudder,rud*20*deg)
   dump+=((f.speedBrakeAngle||0)/60-dump)*soft
   for(const o of spoilers){const s=right(o)?1:-1;turn(o,-Math.max(dump*52,clamp(ailer*s-.12,0,1)*30)*deg)}
   for(const o of sleeves)o.position.z=(o.userData.home0??=o.position.z)+.72*(f.sleeve||0)
   const n=.6+(f.spool||0)*42;for(const o of fans)if(f.phase!==0)o.rotation.z+=dt*(f.phase<3?0:n)
   const on=f.phase!==0,phase=flashes(f.time||0)
   for(const o of nav)o.visible=on;strobe[0].visible=on&&phase;strobe[1].visible=on&&flashes((f.time||0)+.6)
   for(const o of shine)o.visible=on&&g>.97;if(cabin)cabin.emissiveIntensity=on?dusk.value*1.5:0;if(beam)beam.emissiveIntensity=on&&g>.97?3:0
  }}
}
