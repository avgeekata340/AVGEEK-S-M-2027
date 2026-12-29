import * as T from 'three'
import {V,group,mesh,mat,flat,box,bulb,rod,grid,paint,blob,batch,rng,tau,pi,clamp} from './geo.js'
import {highway,lakeDist,noise} from './land.js'
import {airside} from './airports.js'
const rand=rng(34819)
function estate(scene,t){
 const district=group(scene),north=group(scene),shadows=group(scene),northShade=group(scene)
 const shadowMat=flat(0x191716,{transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const white=mat(0xb3afa0),dark=mat(0x3d443d,.22,.82),detail=mat(0x8b8e89,.42),tile=mat(0x783e2c,.03,.92)
 const facade=paint(384,256,(c,w,h)=>{
  c.fillStyle='#dbd7c9';c.fillRect(0,0,w,h)
  for(let j=0;j<3000;j++){c.fillStyle='rgba(65,47,36,.08)';c.fillRect(rand()*w,rand()*h,3,2)}
  c.fillStyle='#8a857c';c.fillRect(0,3,w,6)
  for(let i=0;i<2;i++){
   let x=24+i*191;c.fillStyle='#9a9289';c.fillRect(x+4,58,140,118)
   c.fillStyle='#58534c';c.fillRect(x,49,136,113)
   c.fillStyle='#e2e4db';c.fillRect(x+6,54,128,109)
   for(let k=0;k<2;k++){
    let g=c.createLinearGradient(0,62,0,160);g.addColorStop(0,'#22282a');g.addColorStop(.35,'#516571');g.addColorStop(1,k?'#7e8383':'#39444b')
    c.fillStyle=g;c.fillRect(x+11+k*61,60,56,96)
    c.fillStyle='#dddacc42';c.fillRect(x+11+k*61,60,9,96)
   }
   c.fillStyle='#f0eadd';c.fillRect(x-4,161,146,7)
  }
 })
 facade.wrapS=facade.wrapT=T.RepeatWrapping
 const clay=[0xd6c1a0,0xe4d3b8,0xf2efdf,0xc99f8a,0xbabaa4].map(c=>mat(c,.05,.8,{map:facade}))
 function block(x,z,floors,w,d,red){
  let storey=3.17,h=storey*floors
  const northern=z<-7000,baseY=t.ground(x,z)
  const lot=group(northern?north:district,x,baseY,z)
  const wall=box(lot,clay[Math.floor(rand()*clay.length)],0,h*.5,0,w,h,d)
  wall.geometry=wall.geometry.clone()
  let uv=wall.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round((i<8?d:w)/5.2),uv.getY(i)*floors)
  box(lot,white,0,.38,0,w+.47,.76,d+.47)
  box(lot,dark,0,h,0,w+.93,.34,d+.93)
  for(let s of [-1,1]){
   for(let j=1;j<floors;j++){
    box(lot,white,s*(w*.5+.72),j*storey,0,1.63,.23,d*.35)
    box(lot,dark,s*(w*.5+1.42),j*storey+.54,0,.084,1.03,d*.35)
   }
   if(red){
    const slab=box(lot,tile,s*w*.258,h+1.03,0,w*.57,.28,d+1.05)
    slab.rotation.z=-s*Math.atan2(1.91,w*.52)
   }
  }
  if(!red){
   box(lot,white,0,h+.9,0,5.23,1.66,4.86)
   for(let i of [-1,1])rod(lot,detail,[i*3.9,h,3],[i*3.9,h+1.53,3],1.29,1.25,12)
   rod(lot,dark,[2,h,-3],[2,h+5.11,-3],.097,.044,7)
  }else{
   box(lot,white,-w*.22,h+1.17,d*.3,.91,2.64,1.31)
   rod(lot,detail,[w*.14,h+2.2,-1.8],[w*.14,h+2.2,1.8],.75,.75,14)
  }
  const sh=mesh(northern?northShade:shadows,new T.PlaneGeometry(w+1.3,d+.65),shadowMat,x,baseY+.068,z)
  sh.rotation.x=-pi/2
  let p=sh.geometry.attributes.position
  for(let i=0;i<4;i++)if(p.getX(i)>0)p.setXY(i,p.getX(i)+h*2.9,p.getY(i)-h*2.25)
 }
 for(let [i,j] of [[0,1],[1,1],[1,2],[2,1],[2,2],[2,3],[3,3],[3,2],[1,3],[0,3]]){
  let x=1322+112*i,z=-604-128*j
  for(let s of [-1,1]){
   let h=2+Math.floor(rand()*5)
   block(x+s*24,z+24*(rand()-.5),h,17+rand()*6,19+rand()*8,h<5)
  }
  for(let s of [-1,1])box(district,white,x,.58,z+48*s,90,1.16,.29)
 }
 const urban=rng(738)
 for(let col=0;col<4;col++)for(let row=0;row<8;row++){
  if(urban()<.17)continue
  const x=395+90*col,z=-12264-96*row
  for(const side of [-1,1]){
   const floors=2+Math.floor(urban()*4)
   block(x+side*20,z+urban()*26-13,floors,15+7*urban(),19+8*urban(),floors<4)
  }
 }
 for(const g of [north,district,shadows,northShade])batch(g,false)
 return cam=>{
  district.visible=shadows.visible=Math.hypot(cam.position.x-1490,cam.position.z+860)<9000
  north.visible=northShade.visible=Math.hypot(cam.position.x-530,cam.position.z+12600)<9000
 }
}
function plant(scene,t){
 const positions=[]
 function tree(x,z,size,urban=false){
  if(Math.abs(x-highway(z))<20||lakeDist(x,z)<1370)return
  if(Math.abs(z+1600)<2030&&x>-656&&x<154)return
  if(!urban&&x>1250&&x<1750&&z<-512&&z>-1225)return
  if(Math.abs(z+924)<9&&x>765&&x<1660)return
  const y=t.meshHeight(x,z)
  if(y>320||airside(x,z,450)||t.occupied(x,z)||t.landmark?.yard(x,z,10))return
  positions.push([x,y,z,size])
 }
 for(let i=0;i<118;i++){
  let x=(rand()-.50)*9800,z=rand()*10600-7000
  for(let j=0;j<12+rand()*20;j++){
   const l=rand()*200,a=rand()*tau
   tree(x+Math.sin(a)*l,z+Math.cos(a)*l,4.8+rand()*10)
  }
 }
 for(let z=-3430;z<435;z+=15){
  if(rand()<.72)tree(-688+rand()*38,z,5+rand()*10)
  if(rand()<.65)tree(238+rand()*34,z,4.8+rand()*9)
  if(rand()<.34)tree(highway(z)+29+rand()*13,z,6+rand()*7)
 }
 for(let i=0;i<28;i++){
  const x=rand()>.5?rand()*296+305:-rand()*285-738,z=rand()*3900-3500
  for(let j=0;j<15;j++)tree(x+rand()*86,z+rand()*50,3.7+rand()*10)
 }
 for(let i=0;i<4;i++)for(let j=0;j<5;j++){
  let x=1322+112*i,z=-604-128*j
  for(let s of [-1,1])for(let k=0;k<10;k++){
   tree(x+(rand()-.5)*88,z+s*(30+rand()*17),5+rand()*8,true)
  }
 }
 // Plant outside runway safety strips and leave both approach light corridors clear.
 const north=rng(390)
 for(let z=-15440;z<-7100;z+=18+20*north()){
  for(const k of [-1,1]){
   if(north()<.71)tree(highway(z)+k*(24+13*north()),z,5+8*north())
   if(z<-10060&&z>-14500&&north()<.81)tree(-520+k*(708+75*north()),z,5+10*north())
  }
 }
 for(let k of [-1,1]){
  for(let i=0;i<80;i++){
   const z=-10052-i*21
   if(z>-11646)tree(-520+17*k,z,6+3*north())
  }
  for(let j=0;j<8;j++)for(let i=0;i<4;i++)for(let m=0;m<4;m++){
   tree(395+90*i+k*(34+3*north()),-12234-96*j-16*m,4+6*north(),true)
  }
 }
 for(let i=0;i<90;i++){
  const x=(north()<.5?-1:1)*(365+2100*north())-520,z=-6100-9300*north()
  if(z< -9700&&z> -14900&&x> -1350&&x<850)continue
  if(Math.abs(z+10014)<160||Math.abs(z+12600)<160)continue
  for(let k=0;k<12;k++)tree(x+north()*132-66,z+north()*166-83,4+north()*11)
 }
 const stem=new T.InstancedMesh(new T.CylinderGeometry(.012,.022,.67,5).translate(0,.32,0),mat(0x473829,.01,1),positions.length)
 const foliage=new T.IcosahedronGeometry(1,0)
 // Dappled and perforated canopies. The crown core occludes the far leaves.
 const leaves=paint(256,256,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  for(let i=0;i<690;i++){
   let a=rand()*tau,x=w*rand(),y=h*rand()
   let tone=95+rand()*160
   c.fillStyle='rgb('+tone+','+tone+','+(tone*.92)+')'
   c.beginPath();c.ellipse(x,y,4+rand()*7,3+rand()*3,a,0,tau);c.fill()
  }
 })
 leaves.wrapS=leaves.wrapT=T.RepeatWrapping;leaves.repeat.set(3,3)
 const canopyMat=mat(0xe7e2a4,.014,.93,{map:leaves,alphaTest:.46,alphaToCoverage:true,side:T.DoubleSide})
 canopyMat.onBeforeCompile=s=>{
  s.vertexShader='varying float halfShade;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    halfShade=(position.y*.42+.76)*(1.+.24*sin(position.x*28.+position.z*44.));`)
  s.fragmentShader='varying float halfShade;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=halfShade;')
 }
 const crowns=new T.InstancedMesh(foliage,canopyMat,positions.length*6)
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),flat(0x100e0c,{map:blob('#ffffff',27),transparent:true,opacity:.53,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),positions.length)
 const d=new T.Object3D()
 let i=0,j=0
 for(let [x,y,z,size] of positions){
  d.position.set(x,y-.65,z);d.rotation.set(0,0,0);d.scale.setScalar(size);d.updateMatrix();stem.setMatrixAt(i,d.matrix)
  const sw=size*(rand()*.225+.12),clr=rand()
  for(let k=0;k<6;k++){
   let a=k*2.39,dist=(k===5?0:.59)*sw,high=k===5?.81:.54+rand()*.21
   let scale=sw*(.51+rand()*.34)
   d.position.set(x+dist*Math.cos(a),y+size*high-.51,z+dist*Math.sin(a))
   d.scale.set(scale,size*(.151+rand()*.128),scale*.96)
   d.rotation.set(.34*rand(),a,rand()*.35-.21);d.updateMatrix()
   crowns.setMatrixAt(j,d.matrix)
   const hue=new T.Color().setRGB(.089+clr*.154,.145+clr*.189,.107+clr*.099)
   crowns.setColorAt(j++,hue.multiplyScalar(.5+high*.52+rand()*.41))
  }
  d.position.set(x+size*1.58,y+.164,z+size*1.18);d.scale.set(3.74*size,2.95*sw,1)
  d.rotation.set(-pi/2,0,-.66);d.updateMatrix();shade.setMatrixAt(i++,d.matrix)
 }
 // Keep all branch clusters near the camera. Farther away a single softly
 // filtered crown replaces 136 tiny triangles and their high-frequency cutouts.
 const outline=paint(128,128,c=>{
  const pick=rng(572)
  c.fillStyle='#685f4c';c.fillRect(61,66,6,60)
  for(let i=0;i<310;i++){
   const a=i*2.4,sz=5+pick()*9,r=Math.sqrt(pick())*(1+.11*Math.sin(a*7))
   const x=64+47*r*Math.sin(a),y=48+34*r*Math.cos(a)
   const v=Math.floor(124+94*(1-y/92)+pick()*35)
   c.fillStyle='rgb('+v+','+v+','+v+')'
   c.beginPath();c.arc(x,y,sz,0,tau);c.fill()
  }
 })
 outline.anisotropy=1
 const coarse=new T.MeshBasicMaterial({map:outline,transparent:true,depthWrite:false})
 coarse.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*mvPosition;`)
 }
 const trees=new T.InstancedMesh(new T.PlaneGeometry(1,1),coarse,positions.length)
 const proxy=new Float32Array(positions.length*16),colors=new Float32Array(positions.length*3)
 const woody=stem.instanceMatrix.array.slice(),leafy=crowns.instanceMatrix.array.slice(),tones=crowns.instanceColor.array.slice()
 for(let k=0;k<positions.length;k++){
  const [x,y,z,size]=positions[k]
  d.position.set(x,y+size*.49,z);d.rotation.set(0,0,0)
  d.scale.set(size*(.32+.84*leafy[k*96+5]/size),size,1);d.updateMatrix()
  d.matrix.toArray(proxy,k*16)
  const color=new T.Color().fromArray(tones,k*18)
  color.setRGB(color.r*.48,color.g*.42,color.b*.28)
  color.toArray(colors,k*3);trees.setColorAt(k,color)
 }
 for(const o of [trees,stem,crowns]){
  o.frustumCulled=false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(o.instanceColor)o.instanceColor.setUsage(T.DynamicDrawUsage)
 }
 scene.add(stem,crowns,trees,shade)
 const previous=V(1e8,0,0)
 let oldFov=-1
 const close=new Uint8Array(positions.length)
 return cam=>{
  if(cam.position.distanceToSquared(previous)<24*24&&Math.abs(cam.fov-oldFov)<1)return
  previous.copy(cam.position);oldFov=cam.fov
  const limit=clamp(176/Math.tan(cam.fov*pi/360),240,1600)
  let near=0,far=0
  for(let k=0;k<positions.length;k++){
   const [x,y,z,size]=positions[k]
   const d2=(x-previous.x)**2+(z-previous.z)**2+(y-previous.y)**2
   if(d2>9300*9300&&cam.fov>12)continue
   const cutoff=limit*(.54+size*.052)*(close[k]?1.15:1)
   if(d2<cutoff*cutoff){
    close[k]=1
    stem.instanceMatrix.array.set(woody.subarray(16*k,16*k+16),16*near)
    crowns.instanceMatrix.array.set(leafy.subarray(96*k,96*k+96),96*near)
    crowns.instanceColor.array.set(tones.subarray(18*k,18*k+18),18*near++)
   }else{
    close[k]=0
    trees.instanceMatrix.array.set(proxy.subarray(16*k,16*k+16),16*far)
    trees.instanceColor.array.set(colors.subarray(3*k,3*k+3),3*far++)
   }
  }
  stem.count=near;crowns.count=near*6;trees.count=far
  for(const o of [trees,stem,crowns])for(const buf of [o.instanceMatrix,o.instanceColor]){
   if(!buf||o.count===0)continue
   buf.clearUpdateRanges();buf.addUpdateRange(0,o.count*buf.itemSize);buf.needsUpdate=true
  }
 }
}
function traffic(scene,t){
 const white=mat(0xe8e6dc),rubber=mat(0x191a1b),wind=mat(0x31404d,.53,.25),grey=mat(0x9a9d98,.55,.39)
 const palettes=[0x762e24,0x223744,0x868885,0xd9d8cd,0xd3c799].map(c=>mat(c))
 let vehicles=[]
 for(let j=0;j<6;j++){
  const car=group(scene),truck=j===0,paint=palettes[j%5]
  box(car,paint,0,.78,0,truck?2.48:1.84,.78,truck?10.2:4.61)
  if(truck){
   box(car,white,0,2.43,1.17,2.48,2.62,7.72);box(car,paint,0,1.94,-4,2.45,1.99,2.01)
   box(car,wind,0,2.35,-4,2.49,.73,2.08)
   for(let s of [-1,1])for(let i=0;i<8;i++)box(car,grey,s*1.25,2.42,-2.58+i*1.05,.05,2.55,.042)
  }else{
   box(car,wind,0,1.37,.25,1.68,.6,2.56)
   box(car,paint,0,1.69,.28,1.7,.12,2.31)
   box(car,paint,0,1.41,.51,1.71,.62,.11)
  }
  for(let k of [-1,1]){
   for(let z of truck?[-3.8,2.67,3.88]:[-1.58,1.58]){
    let x=truck?1.25:.92
    rod(car,rubber,[(x-.23)*k,.39,z],[(x+.08)*k,.39,z],.405,.405,12)
   }
   box(car,white,k*.64,.78,truck?-5.13:-2.31,.36,.18,.059)
  }
  batch(car,false)
  for(let j=0;j<10;j++){
   let v=j===0?car:car.clone();if(j)scene.add(v)
   vehicles.push([v,rand()*17200,rand()>.5?1:-1,truck?20:29+rand()*8,rand()<.75?10.06:6.39])
  }
 }
 return (time,cam)=>{
  for(let [v,start,s,spd,lane] of vehicles){
   let z=(start+time*spd*s+1720000)%17200-15700,x=highway(z)+lane*s
   const dist2=(cam.position.x-x)**2+(cam.position.z-z)**2+cam.position.y**2
   v.visible=dist2<Math.min(7000,38000/cam.fov)**2
   if(!v.visible)continue
   v.position.set(x,t.meshHeight(x,z)+.10,z);v.rotation.y=(s>0?pi:0)+Math.atan((highway(z+2)-highway(z-2))*.25)
  }
 }
}
export function landscape(scene,t){
 const houses=estate(scene,t)
 const vegetation=plant(scene,t)
 const tick=traffic(scene,t)
 const waterMat=mat(0x135356,.18,.38,{side:T.DoubleSide})
 const t1={value:0}
 waterMat.onBeforeCompile=s=>{
  s.uniforms.ripples={value:t.grass_ground};s.uniforms.flow=t1
  s.vertexShader='varying vec2 wuv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wuv=uv;')
  s.fragmentShader='uniform sampler2D ripples;uniform float flow;varying vec2 wuv;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 dn=texture2D(ripples,wuv*vec2(27.,78.)+flow*.012).gr-vec2(.153,.15);
    normal=normalize(normal+vec3(dn*.41,0.));`)
 }
 const water=mesh(scene,new T.PlaneGeometry(4700,4000),waterMat,-5080,-42,-2460)
 water.rotation.x=-pi/2;water.castShadow=false
 return (time,f,cam)=>{
  houses(cam)
  t1.value=time;tick(time,cam);vegetation(cam)
 }
}
