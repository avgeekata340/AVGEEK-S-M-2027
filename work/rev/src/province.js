import {plant} from './vegetation.js'
import bridges from './bridges.json'
import * as T from 'three'
import {V,group,mesh,mat,flat,box,bulb,rod,grid,paint,blob,batch,rng,tau,pi,clamp} from './geo.js'
import {airports,worldPoint} from './airports.js'
import {fieldMargin} from './land.js'
import schools from './schools.json'
import routes from './traffic.json'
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
 const matWindow=mat(0x335365)
 const open=(x,z)=>airports.every(a=>Math.abs(x-a.x)>3600||Math.abs(z-a.z)>3600||fieldMargin(x,z,a)>-125)
 const campuses=schools.filter(([x,z],i)=>Math.abs(x)<60000&&Math.abs(z)<50000&&open(x,z)&&!schools.slice(0,i).some(([u,v])=>Math.hypot(x-u,z-v)<130))
 for(let i=0;i<t.town.length;i+=3){
  const x=t.town[i],z=t.town[i+1],factory=t.town[i+2]===2
  if(!open(x,z)||Math.abs(x)>60000||Math.abs(z)>50000||campuses.some(([u,v])=>Math.abs(x-u)<62&&Math.abs(z-v)<60))continue
  const metro=Math.min(Math.hypot(x-11156,z+1815),Math.hypot(x+50768,z-19104),Math.hypot(x+27144,z-5939)*2)
  if(Math.hypot(x-11880,z+2250)<120)continue
  const urban=metro<6900,w=(factory?26:urban?15:9)+rand()*9
  const h=factory?9+rand()*6:urban?6+Math.floor(rand()**2*14)*3.15:4+rand()*5
  layout.push([x,t.meshHeight(x,z),z,w,h,w*(.63+rand()*.41),glaze[Math.floor(rand()*6)]])
 }
 for(const [x,z] of campuses){
  const g=group(scene,x,t.meshHeight(x,z),z)
  const paint=mat(0xf3cc8e),roof=mat(0xa4513e),yard=mat(0xa6a495),court=mat(0x597966)
  box(g,yard,0,-1,0,91,2.7,81)
  box(g,paint,0,7,-21,68,14,17)
  box(g,roof,0,14.5,-21,70,1.3,19)
  box(g,court,-7,.85,15,41,.4,22)
  for(let j=0;j<3;j++)box(g,flatRoof,j*20-27,1.12,15,.32,.12,21)
  for(let j=0;j<3;j++)for(let k=-7;k<=7;k++)box(g,matWindow,k*4,3+j*4,-12.42,2.6,2.4,.2)
  batch(g,false)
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
   if(!zone.root)zone.root=group(scene)
   zone.root.add(m);zone.meshes.push(m)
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
 // A short driveway and an irregular garden fit each rural home.
 const earth=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const scatter=rng(335)
 for(const zone of zones.values()){
  const pts=[],colors=[],idx=[]
  for(const [x,y,z,w,h,b] of zone.lots){
   if(w>=18||h>=9)continue
   const i=pts.length/3
   const c=new T.Color([0x987950,0xb49f78,0x8f884d,0xada07b,0x7a8145][Math.floor(scatter()*5)])
   const ext=4+scatter()*8
   for(const [u,v] of [[-1,-.7],[-.69,-1],[1,-.83],[1.1,.82],[.43,1.3],[-.31,1.12],[-1,.8]]){
    const a=x+u*(w*.53+ext*scatter()+1),k=z+v*(b*.62+ext*scatter()+2)
    pts.push(a,t.meshHeight(a,k)+.095,k)
    const bright=.8+.32*scatter()
    colors.push(c.r*bright,c.g*bright,c.b*bright)
   }
   for(let j=1;j<6;j++)idx.push(i,i+j+1,i+j)
  }
  if(pts.length){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(idx);g.computeVertexNormals()
   zone.yards=new T.Mesh(g,earth);zone.root.add(zone.yards)
  }
  delete zone.lots
 }
 const monument=group(scene,11880,t.meshHeight(11880,-2250),-2250)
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
 const crossings=[]
 for(const [x,z,dx,dz,width] of bridges){
  const len=Math.hypot(dx,dz),g=group(scene,x,t.meshHeight(x,z),z)
  g.rotation.y=-Math.atan2(dz,dx)
  box(g,trim,0,3.5,0,len+20,2,width)
  box(g,lead,0,4.6,0,len+20,.32,width-1.4)
  for(let a=-len/2+15;a<len/2;a+=31)box(g,marble,a,-.6,0,3,8,width-3)
  for(let side of [-1,1]){
   const ramp=box(g,lead,side*(len/2+26),2.3,0,33,.9,width-1.4)
   ramp.rotation.z=-side*.134
   box(g,marble,0,5.2,side*(width/2-.5),len+20,1.1,.56)
  }
  batch(g,false);crossings.push(g)
 }
 return cam=>{
  const scale=(prefs.fast?.54:1)*prefs.range*Math.min(2.5,35/cam.fov)
  for(const zone of zones.values()){
   const range=Math.sqrt((cam.position.x-zone.x)**2+(cam.position.z-zone.z)**2+cam.position.y**2)
   const [wall,roof,plant,shade]=zone.meshes
   zone.root.visible=range<2000+17500*scale
   if(!zone.root.visible)continue
   if(zone.yards)zone.yards.visible=range<2700+5800*scale
   roof.visible=range<2100+7300*scale
   plant.visible=range<2100+2850*scale
   shade.visible=range<2000+8900*scale
  }
  for(const g of crossings)g.visible=cam.position.distanceTo(g.position)<8000
  monument.visible=cam.position.distanceTo(monument.position)<12300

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
 const roads=routes.map(points=>{
  let length=0
  const pts=points.map(([x,z],i)=>{
   if(i)length+=Math.hypot(x-points[i-1][0],z-points[i-1][1])
   return {x,z,s:length}
  })
  return {pts,length}
 })
 return (time,cam)=>{
  for(const [j,[v,start,s,spd,lane]] of vehicles.entries()){
   const {pts,length}=roads[j%roads.length]
   const d=((start+time*spd*s)%length+length)%length
   const k=pts.findIndex(p=>p.s>d),a=pts[k-1],b=pts[k],u=(d-a.s)/(b.s-a.s)
   const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
   v.visible=Math.hypot(cam.position.x-x,cam.position.z-z,cam.position.y)<Math.min(7000,38000/cam.fov)
   if(!v.visible)continue
   v.position.set(x,t.meshHeight(x,z)+.10,z);v.rotation.y=Math.atan2(-s*(b.x-a.x),s*(b.z-a.z))
  }
 }
}
export function landscape(scene,t,prefs){
 const blocks=estate(scene,t,prefs),trees=plant(scene,t,prefs),drive=traffic(scene,t)
 return (time,f,cam)=>{blocks(cam);trees(cam);drive(time,cam)}
}
