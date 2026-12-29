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
 const radius=profile.tanker?3.3:profile.raptor?2.65:profile.phantom?1.6:profile.typhoon?1.95:1.65
 // Extend the side consoles around the seat to seal the near cutout.
 const rim=new T.Group();rim.visible=false
 cam.add(rim)
 if(!profile.tanker){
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
   const top=-.235-.154*z*z+(profile.file==="jet" ? .284 : .191)*z**18-.09*(front?1:0)
   for(const [offset,h,l] of section){
    const k=positions.length/3,a=k-section.length
    positions.push(x*(span+offset+(front ? .19 : 0)),top+h,front?-.89:.07+z*(.72+offset))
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
