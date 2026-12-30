import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from "three"
// Keep the actual wing, tail and control surfaces around the cockpit.
// Clip just the near exterior shell around the pilot, in camera metres.
// The aircraft, its shadows and the separate instrument panel stay intact.
export function cockpitSkin(root,profile,cam){
 if(profile.lightning)return inside=>inside
 const cut={value:0},seen=new Set()
 root.traverse(o=>{
  if(!o.isMesh)return
  for(const m of [o.material].flat()){
   if(!m||m.isShaderMaterial||seen.has(m))continue
   seen.add(m)
   const old=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-pilot-cut'
   m.onBeforeCompile=function(s,r){
    old.call(this,s,r)
    if(!s.vertexShader.includes('#include <project_vertex>'))return
    s.uniforms.pilotRadius=cut
    s.vertexShader='varying vec3 pilotVector;\n'+s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n pilotVector=mvPosition.xyz;')
    s.fragmentShader='uniform float pilotRadius; varying vec3 pilotVector;\n'+s.fragmentShader.replace('void main() {','void main() {\n if(pilotRadius>0. && dot(pilotVector,pilotVector)<pilotRadius*pilotRadius)discard;')
   }
  }
 })
 const radius=profile.heavy?3.3:profile.raptor||profile.kaan?2.65:profile.phantom?1.6:profile.typhoon||profile.hornet?1.95:1.65
 // Extend the side consoles around the seat to seal the near cutout.
 const rim=new T.Group();rim.visible=false
 cam.add(rim)
 if(!profile.heavy){
  seatBack(rim,profile)
  const positions=[],indices=[],colors=[]
  // One continuous sill, tangent to the straight rails on both sides.
  // Sweep the rubber seal, groove and backing as one indexed surface.
  const section=[
   [0,-1.22,.028],[0,-.16,.075],[.002,-.141,.1],[.007,-.134,.14],[.01,-.131,.04],[.01,-.127,.04],[.005,-.125,.18],[0,-.12,.115],[.002,-.09,.11],[.006,-.072,.14],
   [.015,-.061,.16],[.015,-.055,.05],[.002,-.051,.055],
   [-.007,-.046,.09],[-.012,-.037,.13],[-.014,-.024,.16],
   [-.011,-.013,.20],[-.004,-.005,.245],[.006,-.001,.24],
   [.017,0,.19],[.028,-.005,.12],[.036,-.015,.07],[.041,-.032,.04],
   [.049,-.033,.04],[.055,-.017,.27],[.065,-.012,.32],
   [.077,-.013,.22],[.085,-.024,.09],[.18,-.054,.035],[.18,-1.22,.03]]
  const span=profile.typhoon ? .54 : .785
  const steps=96
  for(let j=-1;j<=steps+1;j++){
   const t=Math.PI*(T.MathUtils.clamp(j/steps,0,1)-.5)
   const x=Math.sin(t),z=Math.cos(t),front=j<0||j>steps
   const top=-.237-.22*z*z+(profile.file==="jet" ? .292 : .16)*z**18-.09*(front?1:0)
   for(const [offset,h,l] of section){
    const k=positions.length/3,a=k-section.length
    positions.push(x*(span+offset+(front ? .19 : 0)),top+h,front?-1.35:.07+z*(.72+offset))
    const v=l*(.81+.19*z)
    colors.push(v*.13,v*.16,v*.20)
    if(j>=0&&k%section.length)indices.push(a-1,a,k,k,k-1,a-1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  rim.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 }
 return inside=>{
  rim.visible=inside
  if(inside)rim.quaternion.copy(cam.userData.head).invert()
  cut.value=inside?radius:0
  return false
 }
}

// Solid rear pressure panel and ejection seat, fixed in the pilot's frame.
// Bake the small fittings into the same draw as the headbox.
function seatBack(rim,profile){
 const parts=[]
 function pad(x,y,z,w,h,d,r,tint,roll=0,lean=0){
  const g=new RoundedBoxGeometry(w,h,d,3,r)
  g.rotateZ(roll);g.rotateX(lean);g.translate(x,y,z)
  const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(3*p.count),base=new T.Color(tint)
  for(let i=0;i<p.count;i++){
   const light=(.68+.28*n.getY(i)-.13*n.getZ(i))*T.MathUtils.clamp(1+p.getY(i)*.62,.42,1.1)
   c[3*i]=base.r*light;c[3*i+1]=base.g*light;c[3*i+2]=base.b*light
  }
  g.setAttribute('color',new T.BufferAttribute(c,3))
  parts.push(g)
 }
 const graphite=0x30363c,seal=0x171c20,alloy=0x626b71
 const half=profile.typhoon ? .49:.65
 pad(0,-1.18,-.43,2.08,.12,2.3,.045,seal)
 pad(0,-.923,-1.39,2.12,1.06,.18,.055,graphite)
 pad(0,-.635,.615,2*half,.87,.13,.055,graphite)
 pad(0,-.54,.475,.63,.84,.18,.066,seal)
 pad(0,-.045,.447,.42,.487,.235,.052,graphite,0,.14)
 pad(0,-.025,.332,.37,.388,.098,.046,seal,0,.14)
 pad(0,-.025,.302,.344,.355,.079,.038,0x343536,0,.14)
 for(const s of [-1,1]){
  pad(s*.23,-.17,.46,.053,.631,.114,.019,seal,0,.13)
  pad(s*.229,-.16,.421,.038,.566,.049,.012,alloy,0,.13)
  pad(s*.222,.068,.394,.069,.076,.048,.013,graphite)
  pad(s*.222,.068,.367,.022,.022,.012,.006,0x9ca1a4,.78)
  pad(s*.246,-.217,.354,.176,.141,.109,.028,graphite,-s*.43)
  pad(s*.179,-.427,.302,.097,.493,.039,.016,0x514f3c,s*.18,.08)
  pad(s*.206,-.296,.289,.108,.06,.033,.009,alloy,s*.18)
  pad(s*.206,-.296,.269,.083,.032,.012,.005,seal,s*.18)
 }
 const seat=new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true}))
 seat.position.z=.135;seat.scale.x=.93
 rim.add(seat)
}
