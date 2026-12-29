// TCG Anadolu at anchor off İzmir and the naval yard at Alaybey: the models,
// the deck crew, the arresting wires, the tail hook. Where the deck is and how
// it lies: airports.js; launch and arrest: flight.js. Models: gemi.py.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {model,release} from './models.js'
import {V} from './geo.js'
import {day} from './daylight.js'
import {relief} from './engel.js'
import {sea,yard,WIRES,worldPoint,localPoint} from './airports.js'
import {people,person,MOVES,OUTFITS} from './insan.js'
import {shade,shy,SIZE} from './ekip.js'
const UP=V(0,1,0)
// Hook of each naval aircraft: pivot under the tail, length of the arm, in the aircraft's axes.
const HOOK={1:{z:4.1,l:2.3},4:{z:3.9,l:2.1},7:{z:3.55,l:2.4}}
export function anadolu({scene,f,t,ac,touch,floor,shine}){
 const root=new T.Group(),dock=new T.Group();root.position.set(sea.x,0,sea.z);root.rotation.y=-sea.heading*Math.PI/180
 dock.position.set(yard.x,0,yard.z);dock.rotation.y=-yard.turn;dock.visible=root.visible=false;scene.add(root,dock)
 let shipState=0,yardState=0,radar=null,lamps=[],floods=[],time=0,made=null,men=[],wires=null,rig=null,wait=0 // the naval aircraft fetch the ship before it is chosen
 const a=V(),b=V(),q=new T.Quaternion(),m4=new T.Matrix4(),one=V(1,1,1),to=V()
 // Beside the edge the deck still counts as the ground, or a low pass over the bow or stern would strike it.
 const brim=(x,z)=>{
  // Continue the ramp height beneath the last collision cells at the lip.
  const {cross,along}=localPoint(sea,{x,z})
  const edge=worldPoint(sea,Math.max(-15.99,Math.min(15.99,cross)),Math.max(-112.99,Math.min(88.99,along)))
  return Math.max(floor(x,z),floor(edge.x,edge.z))
 }
 async function bring(name,parent,r){
  const d=await model(name);release(name);const {scene:g}=await new GLTFLoader().parseAsync(d,'')
  g.traverse(o=>{if(!o.isMesh)return;const k=o.material;if(k.map)k.map.anisotropy=touch?4:16;if(/ayyildiz|deck/.test(k.name))k.side=T.DoubleSide;if(/lamp|green/.test(k.name)){k.toneMapped=false;lamps.push(k)}if(/deck|house|hull|fore|wall|concrete|name|^no$|white|yellow/.test(k.name)){k.emissive=new T.Color(1,.86,.66);k.emissiveMap=k.map;if(!k.map)k.emissive.multiply(k.color);floods.push([k,/hull|name|^no$/.test(k.name)?.035:/fore|house|white/.test(k.name)?.1:.2])}if(/steel|net/.test(k.name))o.userData.thin=true})
  parent.add(g);parent.visible=true
  // The island, masts and parked aircraft are solid, and so is the yard.
  t.solids?.add(relief(()=>[g],{x:parent.position.x,z:parent.position.z,r,cell:r>200?4:.5,surface:name==='gemi'?brim:floor}));return g
 }
 function crew(){
  // Ship's own hands: the launch officer, the landing officer aft, the men at the
  // wires, the watch along the island. [x, s, facing in degrees, vest, movement]
  const list=[[-14.8,-20,95,0xd9a916,'stand'],[-14.4,-88,190,0xe9e7df,'hold'],[9,-52,-80,0x1f7a3d,'stand'],[6.7,-22,-90,0xb0221c,'stand'],[6.3,8,-90,0x2458a8,'walk'],[9.6,-70,40,0x7a4a26,'kneel'],[9.2,-100,20,0x7a4a26,'board'],[6.6,28,-60,0x2458a8,'stand']]
  men=list.slice(0,touch?5:8).map(([x,s,turn,vest,move],i)=>{const p=person(made,OUTFITS.deck(i,vest),{height:.97+.02*(i%4)});p.g.add(shade(1.05,.95,.6));p.g.position.set(x,sea.h,-s);p.g.rotation.y=-turn*Math.PI/180;p.pose(MOVES[move](i));root.add(p.g);return {p,x,s,turn,move,i}})
 }
 function cables(){
  wires=new T.InstancedMesh(new T.CylinderGeometry(.021,.021,1,6),new T.MeshStandardMaterial({color:0x33363a,metalness:.6,roughness:.45}),WIRES.length*2);wires.frustumCulled=false;root.add(wires)
 }
 const PORT=-15.4,STAR=2.6
 function cable(i,p){wires.setMatrixAt(i[0],m4.compose(a.copy(i[1]).add(p).multiplyScalar(.5),q.setFromUnitVectors(UP,b.copy(p).sub(i[1]).normalize()),one.set(1,Math.max(.01,p.distanceTo(i[1])),1)))}
 // The hook: arm and point, hinged under the tail; not drawn while it is up.
 function hang(){
  const h=HOOK[f.kind];if(!h||!ac.root)return
  if(ac.hook){rig=ac.hook;return} // the Super Hornet's hook is part of its model, striped as the real one
  ac.root.updateWorldMatrix(true,true);const inv=ac.root.matrixWorld.clone().invert(),from=V(0,-6,h.z).applyMatrix4(ac.root.matrixWorld),ray=new T.Raycaster(from,V(0,1,0).transformDirection(ac.root.matrixWorld),0,14)
  const hit=ray.intersectObject(ac.root,true).find(o=>{let n=o.object;while(n){if(!n.visible)return false;n=n.parent}return true}),y=hit?hit.point.applyMatrix4(inv).y:.9
  const dark=new T.MeshStandardMaterial({color:0x2b2d30,metalness:.55,roughness:.5}),pale=new T.MeshStandardMaterial({color:0xd8d6cf,roughness:.6})
  rig=new T.Group();rig.position.set(0,y+.02,h.z);const put=(g,m,yy,z)=>{const o=new T.Mesh(g,m);o.position.set(0,yy,z);rig.add(o)}
  for(let i=0;i<5;i++)put(new T.CylinderGeometry(.045,.045,h.l/5,10).rotateX(Math.PI/2),i%2?pale:dark,0,h.l*(i+.5)/5)
  put(new T.BoxGeometry(.13,.1,.2),dark,-.02,h.l+.04);put(new T.CylinderGeometry(.09,.09,.13,12,1,false,0,Math.PI).rotateZ(Math.PI/2),dark,-.05,h.l+.12);put(new T.CylinderGeometry(.07,.07,.2,10).rotateZ(Math.PI/2),dark,0,0)
  rig.userData={l:h.l,y};ac.root.add(rig)
 }
 const point=()=>rig?to.set(0,0,rig.userData.l+.1).applyQuaternion(rig.quaternion).add(rig.position).applyQuaternion(f.att).add(f.pos):to.copy(f.pos)
 const worldOf=(p,o)=>{const w=worldPoint(sea,p.x,-p.z);return o.set(w.x,p.y,w.z)}
 return {root,dock,get men(){return men},get rig(){return rig},
  update(dt,cam){
   if(f.training){root.visible=dock.visible=false;return}
   time+=dt;const far=Math.hypot(cam.position.x-sea.x,cam.position.z-sea.z),away=Math.hypot(cam.position.x-yard.x,cam.position.z-yard.z)
   if(!shipState&&(far<42000||(HOOK[f.kind]&&(wait+=1)>90))){shipState=1;bring('gemi',root,122).then(g=>{radar=g.getObjectByName('Radar');cables();shipState=2}).catch(()=>{shipState=0});people().then(p=>made=p).catch(()=>{})}
   if(!yardState&&away<(touch?14000:26000)){yardState=1;bring('tersane',dock,400).then(()=>yardState=2).catch(()=>{yardState=0})}
   root.visible=shipState===2&&far<45000;dock.visible=yardState===2&&away<(touch?16000:30000)
   if(!rig&&HOOK[f.kind]&&(f.hook>0||f.sea))hang()
   if(rig){rig.visible=f.hook>.02||!!ac.hook;rig.rotation.x=.9*Math.min(1,f.hook)*(f.onGround?.62:1)}
   const glow=.02+1.5*day.night;for(const k of lamps)k.emissiveIntensity=glow;for(const [k,p] of floods)k.emissiveIntensity=p*day.night // deck lighting
   if(f.sea&&f.onGround)shine(a.set(f.pos.x-9*Math.sin(sea.heading*Math.PI/180+Math.PI/2),f.pos.y+15,f.pos.z+9*Math.cos(sea.heading*Math.PI/180+Math.PI/2)),430*day.night)
   if(!root.visible)return
   if(radar)radar.rotation.y=-time*1.15
   if(far>2600){for(const m of men)m.p.g.visible=false;return}
   if(made&&!men.length)crew()
   // The wires lie across the deck; the caught one runs out to the hook.
   WIRES.forEach((w,i)=>{
    const l=V(PORT,sea.h+.09,-w),r=V(STAR,sea.h+.09,-w);let p=V(-6.4,sea.h+.09,-w)
    if(f.wire===i&&f.onGround&&rig){const h=point(),o=localPoint(sea,h);p=V(o.cross,Math.max(sea.h+.07,h.y),-o.along)}
    cable([i*2,l],p);cable([i*2+1,r],p)
   })
   wires.instanceMatrix.needsUpdate=true
   const here=localPoint(sea,f.pos),near=Math.abs(here.cross)<40&&Math.abs(here.along)<150,ready=f.sea&&!f.taxi&&!f.contactId&&f.speed<4
   for(const m of men){
    let want=m.move,k=1-Math.exp(-dt*6);const g=m.p.g;g.visible=true
    if(m.i===0)want=ready?(f.power>.55?'launch':'thumbs'):f.sea&&f.taxi?'come':'stand'
    else if(m.i===1)want=!f.sea&&near?'salute':'hold'
    else if(near&&!f.sea&&f.agl<60||f.sea&&f.speed>18)want='crouch'
    if(want==='walk'){const u=(time*1.15+11)%60,s=u<30?u-22:38-u;g.position.z=-s;g.rotation.y=u<30?0:Math.PI;k=1-Math.exp(-dt*14)}
    if(f.taxi&&m.i===0){a.copy(f.pos);const o=localPoint(sea,a);g.rotation.y=-Math.atan2(o.cross-m.x,o.along-m.s)}else if(m.i===0)g.rotation.y=-m.turn*Math.PI/180
    if(near&&f.onGround){ // out of the way of a moving aircraft, never over the edge
     g.position.x=m.x;if(want!=='walk')g.position.z=-m.s;m.base??=V();worldOf(g.position,m.base)
     const o=shy(m,m.base,f,SIZE[f.kind]||SIZE[0],dt,p=>{const l=localPoint(sea,p);return l.cross>-15.2&&l.cross<(l.along>37?21:7)&&l.along>-111&&l.along<86});g.visible=!m.under;if(m.away>.05){const l=localPoint(sea,o);g.position.x=l.cross;g.position.z=-l.along;if(m.running)want='walk'}
    }
    m.p.pose(MOVES[want](time+m.i*2.3,1.15),k);m.p.level(cam.position.distanceTo(g.getWorldPosition(b)))
   }
  }}
}
