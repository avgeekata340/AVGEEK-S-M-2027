// The mosques modelled in Blender (work/rev/cami.py): a great one with four
// minarets and the one of the neighbourhood, each with a light far version.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {model,release} from './models.js'
import {mat} from './geo.js'
import {surfaces} from './finish.js'
import {flood} from './cephe.js'
import {day} from './daylight.js'
export async function mosques(){
 const d=await model('cami');release('cami')
 const {scene}=await new GLTFLoader().parseAsync(d,''),kits={}
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{if(!o.isMesh)return;const [name,part]=o.name.split('_');(kits[name]||=[]).push([part,o.geometry.applyMatrix4(o.matrixWorld)])})
 // Porch of the small one towards +z, as the streets expect it.
 for(const k of ['semt','semtk'])for(const [,g] of kits[k])g.rotateY(-Math.PI/2)
 const paints=power=>{
  const side={side:T.DoubleSide},stone=mat(0xcfc3ab,.02,.84,side),marble=mat(0xdcd6c8,.03,.62,side),lead=mat(0x7b817f,.12,.7,side),gold=mat(0xd3a83c,.7,.32,side),wood=mat(0x5a3822,.02,.7,side),paving=mat(0xb4aea2,.02,.9),pane=mat(0x2a3640,.1,.22,side)
  surfaces({masonry:[stone,paving],plaster:[marble],alloy:[lead]})
  flood(stone,.62,power);flood(marble,.6,power);flood(lead,.5,power);flood(gold,.9,power*1.4);flood(paving,.34,30)
  // Lamps are on inside after dark.
  pane.onBeforeCompile=s=>{s.uniforms.night=day.uniforms.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.66,.3)*1.15*night;')};pane.customProgramCacheKey=()=>'mosque-pane'
  return {stone,marble,lead,gold,wood,paving,pane}
 }
 const big=paints(66),small=paints(34),dress=(k,m)=>kits[k].map(([part,g])=>[g,m[part]])
 return {ulu:dress('ulu',big),uluk:dress('uluk',big),semt:dress('semt',small),semtk:dress('semtk',small)}
}
// All great mosques around the aircraft, drawn together: detailed near, light far.
export function greatMosques(root,t,list,light){
 const hub=new T.Group();root.add(hub);const NEAR=light?3:8,FAR=light?24:70,m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),size=new T.Vector3()
 const make=(kit,n)=>t.shrines[kit].map(([g,material])=>{const M=new T.InstancedMesh(g,material,n);M.count=0;M.frustumCulled=false;M.castShadow=kit==='ulu';M.receiveShadow=true;hub.add(M);return M})
 const fine=make('ulu',NEAR),far=make('uluk',FAR);let last=null
 return (p,reach)=>{
  if(last&&Math.hypot(p.x-last.x,p.z-last.z)<250&&last.reach===reach)return
  last={x:p.x,z:p.z,reach};hub.position.set(Math.round(p.x),0,Math.round(p.z))
  const close=light?1500:3200,near=list.map(v=>[Math.hypot(v[0]-p.x,v[1]-p.z),v]).filter(v=>v[0]<reach).sort((a,b)=>a[0]-b[0]);let i=0,j=0
  for(const [d,[x,z,angle,s]] of near){
   const [set,k]=d<close&&i<NEAR?[fine,i++]:[far,j++];if(k>=FAR)break
   m.compose(at.set(x-hub.position.x,t.meshHeight(x,z),z-hub.position.z),q.setFromAxisAngle(up,-angle),size.setScalar(s/70));for(const M of set)M.setMatrixAt(k,m)
  }
  for(const [set,n] of [[fine,i],[far,Math.min(j,FAR)]])for(const M of set){M.count=n;M.visible=n>0;M.instanceMatrix.needsUpdate=true}
 }
}
