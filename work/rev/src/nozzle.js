import {gl1} from './gl1.js'
import * as T from 'three'
// Deflection relative to the parked F110 petals. Keep the base flange,
// flame holders and plug stationary. Inner and outer skins use the same
// opening so that their edges and the neighbouring seals stay together.
export function nozzle(model){
 const movable=[]
 model.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.name.startsWith('06'))return
  const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal')
  const pos=new Float32Array(p.count*3),nor=new Float32Array(p.count*3)
  const norm=new T.Vector3()
  let count=0
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)-196/104.5,z=p.getZ(i)
   const t=(x-(1438-830)/104.5)/(76/104.5)
   if(t<=0||Math.hypot(y,z)<.29)continue
   count++
   const w=1+.136*t
   pos[i*3+1]=(w-1)*y
   pos[i*3+2]=(w-1)*z
   const slope=.136*104.5/76
   norm.set(n.getX(i)-slope*(y*n.getY(i)+z*n.getZ(i))/w,n.getY(i)/w,n.getZ(i)/w).normalize()
   nor[i*3]=norm.x-n.getX(i);nor[i*3+1]=norm.y-n.getY(i);nor[i*3+2]=norm.z-n.getZ(i)
  }
  if(count){
   g.morphTargetsRelative=true
   g.morphAttributes.position=[new T.BufferAttribute(pos,3)]
   g.morphAttributes.normal=[new T.BufferAttribute(nor,3)]
   if(gl1.on){g.setAttribute('morphAt',g.morphAttributes.position[0]);g.setAttribute('morphUp',g.morphAttributes.normal[0])}
   mesh.updateMorphTargets()
   g.computeBoundingSphere()
   movable.push(mesh)
  }
 })
 return value=>{
  const opening=T.MathUtils.smoothstep(value,.02,.98)
  movable.forEach(m=>m.morphTargetInfluences[0]=opening)
 }
}
