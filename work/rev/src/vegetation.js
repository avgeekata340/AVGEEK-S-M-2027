import * as T from 'three'
import {rng,paint,flat,blob,pi,tau} from './geo.js'
import {airports,worldPoint,strips} from './airports.js'
import {fieldMargin} from './land.js'
import groves from './groves.json'

// Upload immutable positions once. The frame loop operates only on occupied
// sectors and never copies individual plants or re-packs instance buffers.
export function plant(scene,t,prefs){
 const rand=rng(38271),cells=new Map(),mobile=matchMedia('(pointer:coarse)').matches
 function tree(x,z,h){
  if(Math.abs(x)>59980||Math.abs(z)>49980||airports.some(a=>Math.abs(x-a.x)<3500&&Math.abs(z-a.z)<3500&&fieldMargin(x,z,a)<-117))return
  const u=Math.floor(x/3100),v=Math.floor(z/3100),id=u*100+v
  if(!cells.has(id))cells.set(id,{x:u*3100+1550,z:v*3100+1550,lots:[]})
  cells.get(id).lots.push([x,t.meshHeight(x,z),z,h])
 }
 for(let i=0;i<t.town.length;i+=12){
  const x=t.town[i],z=t.town[i+1]
  if(i%24===0||((x-11156)**2+(z+1815)**2>8300**2&&x>-41000))tree(x+11,z+9,5+rand()*8)
 }
 for(const [x,z] of groves){
  const a=rand()*pi
  for(let i=0;i<14;i++)tree(x+7*i*Math.cos(a)+rand()*21,z+7*i*Math.sin(a)+rand()*17,5+rand()*14)
 }
 for(const a of airports)for(let i=0;i<290;i++){
  const side=i%2?1:-1,along=(rand()-.5)*4700,cross=823+rand()*425
  for(let k=0;k<4;k++){
   const p=worldPoint(a,side*(cross+rand()*8),along+k*10)
   tree(p.x,p.z,5+rand()*10)
  }
 }
 const atlas=paint(256,256,c=>{
  c.fillStyle='#62533c';c.fillRect(121,103,14,151)
  for(let i=0;i<1560;i++){
   const a=i*2.4,r=Math.sqrt(rand())*(.92+.11*Math.sin(a*7))
   const x=128+106*r*Math.sin(a),y=102+86*r*Math.cos(a),v=Math.floor(62+122*(1-y/200)+rand()*65)
   c.fillStyle='rgb('+v+','+v+','+v+')'
   c.beginPath();c.arc(x,y,2+rand()*12,0,tau);c.fill()
  }
 })
 const canopy=flat(0xffffff,{map:atlas,alphaTest:.37})
 canopy.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*mvPosition;`)
 }
 const shape=new T.PlaneGeometry(1,1)
 const shade=flat(0x171507,{map:blob('#ffffff',18),transparent:true,opacity:.57,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const d=new T.Object3D(),color=new T.Color()
 for(const a of cells.values()){
  const count=a.lots.length
  const trees=a.mesh=new T.InstancedMesh(shape,canopy,count),shadows=a.shadows=new T.InstancedMesh(shape,shade,count)
  for(let i=0;i<count;i++){
   const [x,y,z,h]=a.lots[i],w=h*(.4+rand()*.55)
   d.position.set(x,y+h*.475,z);d.scale.set(w,h,1);d.rotation.set(0,0,0)
   d.updateMatrix();trees.setMatrixAt(i,d.matrix)
   const s=rand()
   trees.setColorAt(i,color.setRGB(.062+s*.184,.139+s*.19,.036+s*.061))
   d.position.set(x+h*.80,y+.23,z+h*.53);d.scale.set(h*2.96,w*1.75,1)
   d.rotation.set(-pi/2,0,-.59);d.updateMatrix();shadows.setMatrixAt(i,d.matrix)
  }
  delete a.lots
  scene.add(trees,shadows)
 }
 // Blade clusters stop at the paved edge. One static geometry per runway.
 const grass=paint(128,64,c=>{
  for(let i=0;i<175;i++){
   const x=rand()*128,h=rand()**2*61
   c.fillStyle=rand()>.5?'#a4a063':'#68733c';c.beginPath();c.moveTo(x,64);c.lineTo(x-5+rand()*10,62-h);c.lineTo(x+2,64);c.fill()
  }
 })
 const verge=flat(0xffffff,{map:grass,alphaTest:.35,side:T.DoubleSide})
 const margins=strips.map(s=>{
  const count=mobile?1800:4300,mesh=new T.InstancedMesh(shape,verge,count)
  let n=0
  for(let i=0;i<count;i++){
   const lateral=(i%2?1:-1)*(s.width*.5+6.1+rand()**2*34)
   const p=worldPoint(s,lateral,(rand()-.5)*s.length)
   if(t.paved(p))continue
   const h=.085+rand()*.23
   d.position.set(p.x,s.h+h*.4,p.z);d.rotation.set(0,rand()*pi,0);d.scale.set(.5+rand()*1.48,h,1)
   d.updateMatrix();mesh.setMatrixAt(n++,d.matrix)
  }
  mesh.count=n;scene.add(mesh)
  return {mesh,s}
 })
 return cam=>{
  const x=cam.position.x,z=cam.position.z,y=cam.position.y
  const r=2200+Math.min(2,42/cam.fov)*(prefs.fast?4300:8200)*prefs.range
  for(const a of cells.values()){
   const dd=(a.x-x)**2+(a.z-z)**2+y*y
   a.mesh.visible=dd<r*r
   a.shadows.visible=dd<Math.min(r,prefs.fast?3150:6700)**2
  }
  for(const {mesh,s} of margins)mesh.visible=y-s.h<175&&(x-s.x)**2+(z-s.z)**2<5400000
 }
}
