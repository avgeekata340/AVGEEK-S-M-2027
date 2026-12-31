import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {V,group,glow,blob,clamp} from './geo.js'
import {solo,phantom,raptor,typhoon,f35,asena,kartal,hornet,kaan,a350,b777} from './aircraft.js'
import {model,release} from './models.js'
import {displaySmoke} from './smoke.js'
import {refine} from './incelt.js'
import {rise} from './taban.js'
// Other players' aircraft. Positions arrive a few times a second; each one is
// carried forward along its own velocity and eased onto the newest report.
const profiles=[solo,phantom,raptor,typhoon,f35,asena,kartal,hornet,kaan,a350,b777]
export function wingmen(scene,studio,touch){
 const models=[],pilots=new Map(),spark=blob('#ffffff')
 const load=k=>models[k]??=model('filo-'+profiles[k].file).then(data=>{release('filo-'+profiles[k].file);return new GLTFLoader().parseAsync(data,'')}).then(({scene:g})=>{
  g.traverse(o=>{if(o.isMesh){const m=o.material;m.envMap=studio;m.envMapIntensity=.58*glare;if(m.map)m.map.anisotropy=4;if(m.transparent){m.depthWrite=false}}})
  return g
 }).catch(()=>{setTimeout(()=>{models[k]=null},20000);return null})
 let glare=1;const heavy={}
 function reflections(k){
  glare=k;for(const p of models)p?.then(g=>g?.traverse(o=>{if(o.isMesh)o.material.envMapIntensity=.58*k}))
  for(const o of pilots.values())o.frame?.reflections(k)
 }
 const q=new T.Quaternion(),want=V(),flat=new T.Euler()
 // state: t, x,y,z, qx,qy,qz,qw, vx,vy,vz, gear, brake, burner, flags, aircraft
 function report(p,arrival){
  let o=pilots.get(p.id)
  if(!p.s){if(o)drop(p.id);return}
  if(!o){
   o={id:p.id,pos:V(),att:new T.Quaternion(),vel:V(),error:V(),root:group(scene),time:0,phase:5,crash:'',smoke:false,fresh:true}
   o.root.visible=false;pilots.set(p.id,o)
  }
  o.name=p.name;o.armed=!!p.armed;o.rank=p.r??-1;if(p.x)o.left=p.x;o.heard=performance.now()
  const s=p.s;if(o.last&&s[0]===o.last[0])return
  const at=arrival-p.age
  want.set(s[1],s[2],s[3])
  const jump=o.fresh||want.distanceTo(o.pos)>900||s[15]!==o.kind
  o.kind=profiles[s[15]]?s[15]:0;o.last=s;o.at=at
  o.vel.set(s[8],s[9],s[10]);o.turn=new T.Quaternion(s[4],s[5],s[6],s[7]).normalize()
  o.gear=s[11];o.burner=s[13];o.smoke=!!(s[14]&1);o.stopped=!!(s[14]&16);o.lights=!!(s[14]&4);o.ground=!!(s[14]&8);o.hurt=!!(s[14]&32);o.burning=!!(s[14]&64)
  // Keep the picture where it was and let the difference fade out.
  want.addScaledVector(o.vel,o.stopped?0:clamp((performance.now()-at)/1000,0,2.5))
  if(p.live)Object.assign(o,{fresh:false}),o.pos.copy(want),o.att.copy(o.turn),o.error.set(0,0,0) // flown by this very game
  else if(jump){o.pos.copy(want);o.att.copy(o.turn);o.error.set(0,0,0);o.fresh=false}else o.error.subVectors(o.pos,want)
 }
 const strip=o=>{if(o.frame){scene.remove(o.frame.root);o.frame=null}}
 function lamps(o,p){
  const lamp=(x,y,z,c,s)=>glow(o.root,x,y,z,c,s,spark,.95)
  const [x,lead,,y]=p.wing.tip,z=lead+.25 // on the leading edge of the wing tips
  o.nav=[lamp(-x,y,z,0xff2e1a,.8),lamp(x,y,z,0x00ffa3,.8)]
  o.strobe=lamp(0,5.2,7,0xff2710,1.1)
 }
 function dress(o){
  if(o.shape===o.kind||o.loading)return
  const own=profiles[o.kind]
  if(own.build){
   // Built in code, so each pilot gets their own moving airframe.
   o.root.clear();strip(o);o.frame=own.frame(scene,own.build(),studio,own);refine(o.frame.root,own.file||o.kind);o.frame.reflections(glare)
   Object.assign(o,{pitch:0,agl:100,touch:0,yaw:0,bank:0,ias:200,stick:0,aoa:0,flap:0,pull:0,speedBrakeAngle:0,tanks:false})
   o.shape=o.kind;o.down=null;o.flames=[];lamps(o,own);return
  }
  o.loading=true;const kind=o.kind
  if(own.heavy||own.hornet||own.kaan){
   // A tanker has moving gear, flaps and boom; it stays what it is for the whole flight.
   (heavy[kind]??=model(own.file).then(d=>new GLTFLoader().parseAsync(d,''))).then(({scene:g})=>{
    o.loading=false;if(pilots.get(o.id)!==o||kind!==o.kind)return
    o.root.clear();strip(o);o.frame=own.frame(scene,g.clone(true),studio,own);refine(o.frame.root,own.file);o.frame.reflections(glare)
    Object.assign(o,{pitch:0,agl:100,touch:0,yaw:0,bank:0,ias:200,stick:0,flap:0,spool:.5,speedBrakeAngle:0,tanks:false});o.shape=kind;o.down=null;o.flames=[];lamps(o,own)
   }).catch(()=>{heavy[kind]=null;o.loading=false});return
  }
  load(kind).then(g=>{
   o.loading=false;if(!g||pilots.get(o.id)!==o||kind!==o.kind)return
   o.root.clear();strip(o);const jet=g.clone(true);o.root.add(jet)
   o.down=jet.getObjectByName('Down');o.shape=kind
   const p=profiles[kind];lamps(o,p)
   o.flames=p.engines.map(e=>[.0,.9,1.8,2.7].map((d,i)=>glow(o.root,-e.at[2],e.at[1],e.at[0]+.3+d,[0xffd9a0,0xffa552,0xff7a35,0xb0508a][i],1.35-.24*i,spark,.8-.17*i)))
  })
 }
 function drop(id){const o=pilots.get(id);if(o){scene.remove(o.root);strip(o);o.trail?.reset();pilots.delete(id)}}
 function update(now,dt,cam){
  const eye=cam.position
  for(const o of pilots.values()){
   if(now-o.heard>45000){drop(o.id);continue}
   const ahead=o.stopped?0:clamp((now-o.at)/1000,0,2.5)
   want.set(o.last[1],o.last[2],o.last[3]).addScaledVector(o.vel,ahead)
   o.error.multiplyScalar(Math.exp(-dt*3.2));o.pos.copy(want).add(o.error)
   o.att.slerp(o.turn,1-Math.exp(-dt*7))
   o.range=o.pos.distanceTo(eye);o.time+=dt
   const near=o.range<14000
   if(o.range<16000)dress(o)
   o.root.visible=near&&o.shape!==undefined&&!o.hidden
   if(o.frame){o.frame.update(o,dt,false);o.frame.root.visible=o.root.visible}
   if(o.root.visible){
    o.root.position.copy(o.pos);o.root.quaternion.copy(o.att)
    if(o.ground&&o.gear>.5){o.agl=0;o.root.position.y+=rise(o);o.agl=100} // turns about its wheels
    if(o.down)o.down.visible=o.gear>.5
    const blink=now%1300<90
    // Lamps keep a minimum size on screen, as real ones do at night.
    const grow=Math.max(1,o.range*.0011)
    for(const n of o.nav){n.visible=o.lights;n.scale.setScalar(.55*grow)}
    o.strobe.visible=o.lights&&blink;o.strobe.scale.setScalar(.9*grow)
    for(const set of o.flames)for(const [i,f] of set.entries()){f.visible=o.burner>.05;f.scale.setScalar((1.35-.24*i)*(.6+.55*o.burner)*(.95+.1*Math.sin(now*.06+i)))}
   }
   if(o.smoke&&near&&!o.trail)o.trail=displaySmoke(scene,profiles[o.kind],touch)
   o.trail?.update(o)
  }
 }
 // The airframe of a pilot who has been shot down, for the wreck to use.
 function release(id){
  const o=pilots.get(id);if(!o)return null
  const body=o.shape===undefined||!o.root.visible?null:o.frame?o.frame.root:o.root,out={body,pos:o.pos.clone(),vel:o.vel.clone(),att:o.att.clone()}
  for(const n of [...o.nav||[],o.strobe,...(o.flames||[]).flat()])n?.removeFromParent()
  if(body===o.root)o.root=group(scene);else if(body)o.frame=null
  drop(id);return out
 }
 return {report,update,drop,release,reflections,pilots,clear(){for(const id of [...pilots.keys()])drop(id)}}
}
