import * as T from 'three'
import {V,group,mesh,mat,flat,box,bulb,rod,grid,paint,blob,batch,rng,tau,pi,clamp} from './geo.js'
import {airports,worldPoint} from './airports.js'
import {highway,river,lakeDist,fieldMargin,water} from './land.js'
const rand=rng(34819)
function estate(scene,t,prefs){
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
 const walls=mat(0xffffff,.03,.86,{map:facade})
 const flatRoof=mat(0xb9b6ad,.04,.9)
 const d=new T.Object3D(),layout=[]
 const glaze=[0xeadac6,0xd3c9ab,0xf1e8d7,0xd1a581,0xbfc1bc,0xced4ce]
 const open=(x,z)=>!water(x,z)&&Math.abs(z-highway(x))>65&&Math.abs(x-river(z))>175&&airports.every(a=>fieldMargin(x,z,a)>50)
 for(const [cx,cz,rx,rz] of [[2700,-1800,5100,4060],[-21700,4600,2020,1840],[7700,-2660,2300,1600],[-7700,400,1450,840],[12900,380,1550,880]]){
  for(let i=-Math.floor(rx/165);i<rx/165;i++)for(let j=-Math.floor(rz/155);j<rz/155;j++){
   const x=cx+i*165,z=cz+j*155
   const radius=Math.hypot((x-cx)/rx,(z-cz)/rz)
   if(rand()*.29+radius>1.08||rand()<.115||!open(x,z))continue
   if(Math.hypot(x-3760,z+1050)<255)continue
   const density=rand(),tower=density>.79
   for(let k=0;k<(density<.13?2:4);k++){
    const X=x+(k%2===0?-36:36)+rand()*22-11,Z=z+(k<2?-36:36)+rand()*16-8
    if(!open(X,Z))continue
    layout.push([X,t.meshHeight(X,Z),Z,25+rand()*29,(tower?17:6)+Math.floor((tower?18:8)*rand()*(1.23-radius))*3.12,30+rand()*26,glaze[Math.floor(rand()*6)]])
   }
  }
 }
 // District-sized instance buffers retain the skyline but skip hidden districts
 // and roof hardware once those pieces cover less than a few pixels.
 const zones=new Map()
 for(const lot of layout){
  const col=Math.floor(lot[0]/2900),row=Math.floor(lot[2]/2900),id=col+':'+row
  if(!zones.has(id))zones.set(id,{x:2900*col+1450,z:2900*row+1450,lots:[],meshes:[]})
  zones.get(id).lots.push(lot)
 }
 function layer(geo,material,place){
  for(const zone of zones.values()){
   const m=new T.InstancedMesh(geo,material,zone.lots.length)
   for(const [i,[x,y,z,w,h,b,tint]] of zone.lots.entries()){
    place(x,y,z,w,h,b);d.updateMatrix();m.setMatrixAt(i,d.matrix)
    if(material===walls)m.setColorAt(i,new T.Color(tint))
    if(material===flatRoof)m.setColorAt(i,new T.Color([0xeee4d6,0xb16f57,0xafafa5,0xbbac97,0xc9c9c9][i%5]))
   }
   scene.add(m);zone.meshes.push(m)
  }
 }
 const wall=new T.BoxGeometry(),uv=wall.attributes.uv
 for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*4,uv.getY(k)*5)
 layer(wall,walls,(x,y,z,w,h,b)=>{d.position.set(x,y+h*.5-1,z);d.scale.set(w,h+2,b)})
 layer(new T.BoxGeometry(),flatRoof,(x,y,z,w,h,b)=>{d.position.set(x,y+h+.42,z);d.scale.set(w+1.4,.92,b+1.5)})
 layer(new T.BoxGeometry(),mat(0x958b79,.17,.71),(x,y,z,w,h,b)=>{d.position.set(x+w*.13,y+h+1.92,z-b*.19);d.scale.set(w*.34,2.8,b*.32)})
 d.rotation.x=-pi/2
 layer(new T.PlaneGeometry(),flat(0x161410,{transparent:true,opacity:.36,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),(x,y,z,w,h,b)=>{
  d.position.set(x+h*.43,y+.17,z+h*.27);d.scale.set(w+1.16*h,b+h*.76,1)
 })
 const monument=group(scene,3760,t.meshHeight(3760,-1050),-1050)
 const marble=mat(0xe5decd,.02,.8),lead=mat(0x546467,.37,.6),trim=mat(0xb3aa97)
 rod(monument,marble,[0,-2,0],[0,23,0],41,39,8)
 rod(monument,trim,[0,22,0],[0,30,0],26,22,16)
 bulb(monument,lead,0,29,0,22,20,22)
 for(let i=0;i<6;i++){
  const a=i*pi/3,x=54*Math.cos(a),z=54*Math.sin(a)
  bulb(monument,lead,x*.53,23,z*.53,13,10,13)
  rod(monument,marble,[x,-3,z],[x,75,z],2.5,1.32)
  for(let h of [39,53,66])rod(monument,trim,[x,h-2,z],[x,h,z],1.65,3.25)
  rod(monument,lead,[x,75,z],[x,92,z],1.72,.04)
 }
 batch(monument,false)
 const overpasses=[]
 for(const z of [-2460,-890,1140,3650]){
  const x=river(z),y=t.meshHeight(x,z),span=group(scene,x,y,z)
  box(span,trim,0,4.75,0,394,1.5,21)
  box(span,lead,0,5.6,0,394,.28,19)
  for(let i=-5;i<=5;i++){
   box(span,marble,i*32,1.4,0,2.4,8.5,16)
   for(let s of [-1,1])rod(span,lead,[i*32,5,s*9],[i*32,12,s*9],.12)
  }
  for(let s of [-1,1])box(span,marble,0,6,s*10,394,1,1)
  for(let side of [-1,1]){
   const ramp=box(span,lead,side*244,2.69,0,98,.64,20)
   ramp.rotation.z=-side*.061
  }
  batch(span,false);overpasses.push(span)
 }
 const links=group(scene)
 for(const a of airports){
  const start=worldPoint(a,0,-a.length/2-945)
  const endX=start.x-3900
  const list=[[start.x,start.z],[endX,start.z+500],[endX,highway(endX)]]
  for(let l=1;l<list.length;l++){
   const [x,z]=list[l-1],[u,v]=list[l],len=Math.hypot(u-x,v-z)
   const ribbon=grid(Math.ceil(len/38),1,(f,b)=>{
    const X=x+(u-x)*f-13*(v-z)*(b-.5)/len,Z=z+(v-z)*f+13*(u-x)*(b-.5)/len
    return [X,t.meshHeight(X,Z)+.29,Z]
   })
   mesh(links,ribbon,lead)
  }
 }
 lead.side=T.DoubleSide;batch(links,false)
 return cam=>{
  const scale=prefs.range*Math.min(2.5,35/cam.fov)
  for(const zone of zones.values()){
   const range=Math.hypot(cam.position.x-zone.x,cam.position.z-zone.z,cam.position.y)
   const [wall,roof,plant,shade]=zone.meshes
   wall.visible=range<2000+17500*scale
   roof.visible=range<2100+7300*scale
   plant.visible=range<2100+2850*scale
   shade.visible=range<2000+8900*scale
  }
  monument.visible=cam.position.distanceTo(monument.position)<12300
  for(const span of overpasses)span.visible=cam.position.distanceTo(span.position)<8200
 }
}
function plant(scene,t){
 const positions=[]
 function tree(x,z,size){
  if(water(x,z)||Math.abs(z-highway(x))<20||airports.some(a=>fieldMargin(x,z,a)<-117))return
  positions.push([x,t.meshHeight(x,z),z,size])
 }
 for(let i=0;i<560;i++){
  let x=rand()*54300-31500,z=rand()*36300-16200
  for(let j=0;j<8;j++)tree(x+rand()*165,z+rand()*94,6+rand()*9)
 }
 for(let i=0;i<2200;i++){
  const z=rand()*16600-7600
  tree(river(z)+(i%2?1:-1)*(108+rand()*143),z,6+rand()*12)
 }
 for(let i=0;i<2100;i++){
  const x=(Math.floor(rand()*51)-24)*165+2700+rand()*14-7
  tree(x,-5800+rand()*7730,7+rand()*10)
 }
 for(const a of airports)for(let i=0;i<490;i++){
  const p=worldPoint(a,(i%2?1:-1)*(823+rand()*414),(rand()-.5)*4700)
  tree(p.x,p.z,4+rand()*9)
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
   let x=(start+time*spd*s+1720000)%17200-9350,z=highway(x)+lane*s
   const dist2=(cam.position.x-x)**2+(cam.position.z-z)**2+cam.position.y**2
   v.visible=dist2<Math.min(7000,38000/cam.fov)**2
   if(!v.visible)continue
   v.position.set(x,t.meshHeight(x,z)+.10,z);v.rotation.y=-s*pi/2-Math.atan((highway(x+2)-highway(x-2))*.25)
  }
 }
}

export function landscape(scene,t,prefs){
 const blocks=estate(scene,t,prefs),trees=plant(scene,t),drive=traffic(scene,t)
 return (time,f,cam)=>{blocks(cam);trees(cam);drive(time,cam)}
}
