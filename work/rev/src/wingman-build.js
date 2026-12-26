// Development only: bakes light copies of both aircraft for other players.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptSimplifier} from 'meshoptimizer'
import {airframe} from './airframe.js'
import {phantomFrame} from './phantom.js'
import {solo,phantom} from './aircraft.js'
window.bake=async name=>{
 await MeshoptSimplifier.ready
 const profile=name==='jet'?solo:phantom
 const {scene:jet}=await new GLTFLoader().loadAsync('/konya/'+name+'.glb')
 const scene=new T.Scene(),ac=(profile.phantom?phantomFrame:airframe)(scene,jet,null,profile,null)
 const state=gear=>({pos:new T.Vector3(),att:new T.Quaternion(),pitch:0,roll:0,agl:200,touch:0,gear,speedBrakeAngle:0,flap:0,aoa:0,stick:0,bank:0,yaw:0,ias:120,burner:0,cord:0,chute:0,phase:5,time:0,spin:0,noseSpin:0,rollRate:0,nz:1,vel:new T.Vector3()})
 const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
 function pose(gear){
  for(let i=0;i<40;i++)ac.update(state(gear),.1)
  scene.updateMatrixWorld(true);const m=new Map()
  ac.root.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial||/^Panel |Askı ipi|Örgü dikiş/.test(o.material.name)||!shown(o))return
   m.set(o,o.matrixWorld.clone())
  });return m
 }
 const down=pose(1),up=pose(0),sets={Fixed:[],Down:[],Up:[]}
 const same=(a,b)=>a.elements.every((v,i)=>Math.abs(v-b.elements[i])<1e-4)
 for(const [o,m] of down){const u=up.get(o);if(u&&same(m,u))sets.Fixed.push([o,m]);else{sets.Down.push([o,m]);if(u)sets.Up.push([o,u])}}
 for(const [o,m] of up)if(!down.has(o))sets.Up.push([o,m])
 const out=new T.Scene(),mats=new Map(),report={}
 for(const [key,list] of Object.entries(sets)){
  const g=new T.Group();g.name=key;out.add(g);const by=new Map()
  for(const [o,m] of list){
   let geo=o.geometry.clone();const uv=!!o.material.map
   for(const a of Object.keys(geo.attributes))if(!['position','normal'].includes(a)&&!(a==='uv'&&uv))geo.deleteAttribute(a)
   for(const a of Object.keys(geo.attributes)){const s=geo.attributes[a];if(s.isInterleavedBufferAttribute||!(s.array instanceof Float32Array)){const f=new Float32Array(s.count*s.itemSize);for(let i=0;i<s.count;i++)for(let k=0;k<s.itemSize;k++)f[i*s.itemSize+k]=s.getComponent(i,k);geo.setAttribute(a,new T.BufferAttribute(f,s.itemSize))}}
   geo.applyMatrix4(m);geo.morphAttributes={}
   if(!geo.index)geo=mergeVertices(geo)
   const source=o.material,id=[source.name,source.color.getHex(),source.map?.uuid].join()
   if(!by.has(id))by.set(id,[source,[]]);by.get(id)[1].push(geo)
  }
  for(const [id,[source,geos]] of by){
   let geo=mergeGeometries(geos,false);if(!geo)throw Error(id)
   const before=geo.index.count,paint=!!source.map
   const target=Math.min(before,Math.max(180,Math.floor(before*(profile.phantom?.62:paint?.52:.2)/3)*3))
   const [idx]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(geo.index.array),geo.attributes.position.array,3,geo.attributes.normal.array,3,[.35,.35,.35],null,target,paint?.0012:.004,[])
   geo.setIndex(new T.BufferAttribute(idx,1));
   const [remap,count]=MeshoptSimplifier.compactMesh(idx)
   const small=new T.BufferGeometry()
   for(const [k,a] of Object.entries(geo.attributes)){const f=new Float32Array(count*a.itemSize);for(let i=0;i<a.count;i++)if(remap[i]!==0xffffffff)for(let c=0;c<a.itemSize;c++)f[remap[i]*a.itemSize+c]=a.array[i*a.itemSize+c]
    small.setAttribute(k,new T.BufferAttribute(f,a.itemSize))}
   small.setIndex(new T.BufferAttribute(count<65536?new Uint16Array(idx):idx,1))
   if(!mats.has(id)){
    const m=new T.MeshStandardMaterial({name:source.name,color:source.color,map:source.map,roughness:source.roughnessMap?.6:source.roughness,metalness:source.metalnessMap?.12:source.metalness,transparent:source.transparent,opacity:source.opacity,side:source.side})
    if(m.map)m.map.userData.mimeType=source.transparent||source.alphaTest?'image/png':'image/jpeg'
    mats.set(id,m)
   }
   g.add(new T.Mesh(small,mats.get(id)));report[key]=(report[key]||0)+idx.length/3
  }
 }
 report.materials=mats.size;report.meshes=out.children.map(g=>g.children.length)
 const data=await new GLTFExporter().parseAsync(out,{binary:true,maxTextureSize:profile.phantom?1024:1024})
 let s='';const bytes=new Uint8Array(data);for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768))
 return {report,data:btoa(s)}
}
window.ready=true
