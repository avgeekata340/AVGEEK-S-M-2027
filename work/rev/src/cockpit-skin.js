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
 const radius=profile.tanker?3.3:profile.raptor?2.65:profile.phantom?1.6:profile.typhoon?1.12:1.38
 // Extend the side consoles around the seat to seal the near cutout.
 const rim=new T.Group();rim.visible=false
 cam.add(rim)
 if(!profile.tanker){
  const positions=[],indices=[],colors=[]
  const section=[[.50,-1.3,.055],[.50,-.38,.09],[.515,-.355,.20],[.55,-.352,.12],[.56,-.36,.04],[.59,-.36,.045],[.6,-.35,.16],[.66,-.35,.12],[.69,-.37,.05],[.69,-1.3,.04]]
  const extend=profile.raptor||profile.typhoon?1:0
  for(let j=-extend;j<=36+extend;j++){
   const t=Math.PI*(Math.min(36,Math.max(0,j))/36-.5)
   for(let i=0;i<section.length;i++){
    const [r,y,l]=section[i],k=positions.length/3
    positions.push(Math.sin(t)*(r+.35),y+.085-.18*Math.cos(t),j<0||j>36?-.94:.54+Math.cos(t)*(r-.05))
    colors.push(l*.13,l*.16,l*.20)
    if(i&&j>-extend){const a=k-section.length;indices.push(a-1,a,k,k,k-1,a-1)}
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
