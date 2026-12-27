import {surfaces} from './finish.js'
import * as T from 'three'
import {V,pi,group,mesh,mat,flat,box,rod,bulb,grid,paint,blob,glow,rng,batch,ring} from './geo.js'
import {strips,routes,localPoint,worldPoint} from './airports.js'
import {ramp} from './taxi.js'
import {taxiway} from './taxiway.js'
import {airfield} from './airfield.js'
import {day} from './daylight.js'
const steel=mat(0x525c66,.53,.4),silver=mat(0xbec3be,.43,.46),roof=mat(0xdddcd2,.37,.55)
const stone=mat(0xb9afa2,.03,.83),charcoal=mat(0x2b3035,.15,.67),glass=mat(0x214054,.56,.16)
surfaces({alloy:[steel,silver],cladding:[roof],masonry:[stone],glass:[glass],plaster:[charcoal]})
const stripe=mat(0xbd4329,.11,.53),amber=mat(0xeaa632),tyre=mat(0x1c1b1a,.04,.98)
function terminal(root){
 const g=group(root)
 box(g,stone,0,2.75,0,67,5.5,512)
 box(g,glass,0,10.45,0,69,9.8,510)
 box(g,steel,0,5.62,0,72,.69,513)
 for(let side of [-1,1]){
  const wall=group(g)
  if(side<0)wall.rotation.y=pi
  for(let z=-252;z<=252;z+=6){
   box(wall,silver,34.75,10.96,z,.61,10.68,.36)
   if(z%24===0){
    for(let k of [-1,1])rod(wall,roof,[37,.2,z],[41,16.7,z+k*6],.36,.22,7)
   }
  }
  for(let y of [8.8,12.2,14.9])box(wall,steel,34.8,y,0,.67,.18,510)
  box(wall,roof,36,4.36,0,7,.48,506)
  for(let i=-3;i<=3;i++){
   const pier=group(wall,35,0,66*i)
   box(pier,charcoal,3,3.96,0,8,7.92,9.4)
   box(pier,silver,18,5.37,0,26,3.4,4.14)
   box(pier,glass,18,5.69,0,26.08,1.79,4.23)
   for(let j=0;j<=8;j++)box(pier,steel,7+j*2.89,5.52,0,.174,2.76,4.4)
   rod(pier,steel,[26,0,0],[26,4,0],.52)
   rod(pier,steel,[26,.67,-1.92],[26,.67,1.92],.31)
   for(const k of [-1,1])rod(pier,tyre,[26,.61,k*1.49],[26,.61,k*2.04],.62)
   rod(pier,charcoal,[31,3.5,0],[31,7.44,0],2.72,2.72,12)
   box(pier,amber,33.6,5.15,0,1,3.38,3.28)
   box(pier,charcoal,34.28,5.15,0,.56,3.04,3)
  }
 }
 // Folded roof bays with continuous clerestories and projecting eaves.
 for(let i=0;i<16;i++){
  const z=-256+32*i
  const arch=grid(1,18,(a,b)=>[(a-.5)*87,15.8+5.1*Math.sin(b*pi)+1.4*Math.cos(a*pi),z+32*b])
  const skin=mesh(g,arch,roof)
  skin.geometry.computeVertexNormals()
  for(let k of [-1,1]){
   for(let j=0;j<8;j++){
    const y=b=>15.8+5.1*Math.sin(b*pi/8)-k*1.4
    rod(g,silver,[k*43.5,y(j),z+j*4],[k*43.5,y(j+1),z+(j+1)*4],.37,.37,6)
   }
  }
  for(let side of [-1,1]){
   const wall=grid(1,12,(a,b)=>[35*side,15.1+a*(.74+5.1*Math.sin(pi*b)-side*1.13),z+b*32],side>0)
   mesh(g,wall,glass)
  }
  const strip=box(g,glass,0,16.21,z+1.15,76,.29,2.15);strip.rotation.z=-.032
  strip.rotation.x=-.39
 }
 const sign=paint(1024,128,c=>{
  c.fillStyle='#12232b';c.fillRect(0,0,1024,128)
  c.fillStyle='#f5f4ed';c.textAlign='center';c.font='bold 79px sans-serif'
  c.fillText('ÇUKUROVA HAVALİMANI',512,93,965)
 })
 for(const side of [-1,1]){
  let board=mesh(g,new T.PlaneGeometry(50,6.25),mat(0xffffff,.1,.52,{map:sign}),0,10.1,side*255.26)
  if(side<0)board.rotation.y=pi
 }
}
function control(root){
 const g=group(root,0,0,-359)
 for(const [y,a,r,R,m] of [[0,5,14,13,stone],[5,6,14,14,steel],[6,34,6.4,3.91,silver],[34,37,4,10,roof],[37,38,10.4,10.4,charcoal],[38,43,8.3,10,glass],[43,44,11,11,silver],[44,45,10.4,6.9,steel],[45,47,4.3,4.3,roof]]){
  rod(g,m,[0,y,0],[0,a,0],r,R,16)
 }
 for(let i=0;i<16;i++){
  const a=i*pi/8,c=Math.cos(a),s=Math.sin(a)
  rod(g,steel,[8.3*c,38,8.3*s],[10*c,43,10*s],.113)
  rod(g,steel,[10.2*c,38,10.2*s],[10.2*c,39.28,10.2*s],.07)
  if(i%4===0)rod(g,steel,[7*c,44,7*s],[7*c,49,7*s],.11)
 }
 ring(g,silver,0,39.28,0,10.2,.063,'y',32)
 rod(g,steel,[0,46,0],[0,56,0],.42,.16)
 bulb(g,roof,0,50,0,2.33)
}
function service(g){
 const pick=rng(688)
 for(let side of [-1,1]){
  for(let k=-2;k<=2;k++){
   const hang=group(g,side*119,0,-887+k*63)
   if(side<0)hang.rotation.y=pi
   box(hang,stone,0,7.1,0,73,14.2,56)
   for(let s of [-1,1]){
    const cap=box(hang,k===0?steel:silver,0,16.7,s*14,77,.91,29.8)
    cap.rotation.x=.17*s
   }
   box(hang,charcoal,36.65,6.18,0,.67,12.3,49)
   for(let i=-3;i<=3;i++){
    box(hang,roof,37.13,6.44,i*6.85,.38,11.98,6.69)
    box(hang,glass,37.4,8.27,i*6.85,.24,1.69,6.15)
   }
   box(hang,stripe,37.1,13.11,0,1.21,1.17,56.8)
  }
  for(let i=-4;i<=4;i++){
   const z=i*108
   rod(g,steel,[side*102,0,z],[side*102,22,z],.285,.18)
   box(g,silver,side*102,22,z,1,1.6,4.8)
   for(let j=0;j<4;j++)box(g,charcoal,side*102.57,22,z+1.8-j*1.2,.33,1.13,.97)
  }
  for(let i=0;i<10;i++){
   const lot=group(g,side*(78+pick()*11),0,66*(i%7-3)+16*(i<7?1:-1))
   lot.rotation.y=side*(i%3===0?pi:.11)
   box(lot,i%2?silver:amber,0,1.22,0,2.58,1.83,5.9)
   box(lot,glass,0,2.63,-1.72,2.48,1.02,2.31)
   box(lot,roof,0,3.24,-1.72,2.58,.21,2.47)
   for(const z of [-1.9,2.04])rod(lot,tyre,[-1.44,.54,z],[1.44,.54,z],.54,.54,7)
  }
 }
 // Cars on the landside of the passenger terminal, outside the apron.
 for(let side of [-1,1]){
  for(let j=0;j<124;j++){
   const row=Math.floor(j/16),col=j%16
   if(pick()<.18)continue
   const car=group(g,side*(18.5+row*15),0,696+(col*5-37.5)*2.7)
   const m=[steel,roof,stone,stripe,silver,charcoal][Math.floor(pick()*6)]
   box(car,m,0,.74,0,4.55,.87,1.88)
   box(car,glass,.19,1.29,0,2.7,.57,1.77)
   box(car,m,.19,1.61,0,2.62,.13,1.78)
   for(const x of [-1.49,1.55])rod(car,tyre,[x,.36,-.975],[x,.36,.975],.36,.36,6)
  }
 }
 // Landside forecourt with drop-off canopies, traffic islands and coach stands.
 for(let k=-1;k<=1;k++){
  const bay=group(g,k*27,0,357)
  for(let i=-6;i<=6;i++)rod(bay,steel,[0,0,i*11],[0,5.3,i*11],.28)
  const canopy=box(bay,roof,0,5.3,0,10,.5,142)
  canopy.rotation.z=.07
  box(bay,stone,0,.14,0,4.5,.28,148)
 }
}
function airLights(root,airport){
 const points=[],colors=[]
 const push=(x,y,z,c)=>{points.push(x,y,z);colors.push(...new T.Color(c).multiplyScalar(1.7).toArray())}
 for(let r of strips.filter(v=>v.code===airport.code)){
  let x=r.offset
  for(let z=-r.length/2;z<=r.length/2;z+=30){
   for(let k of [-1,1]){
    push(x+k*(r.width/2+.5),.29,z-r.shift,Math.abs(z)>r.length/2-450?0xffbd68:0xfff2db)
    if(r.code!=='LTDB'&&!airport.taxi&&(z+r.length/2)%60===0)push(ramp(r)[0]+k*13,.22,z-r.shift,0x2f70ff)
   }
   push(x,.09,z-r.shift,0xfff5d5)
  }
  for(let sign of [-1,1]){
   // Local -z is along the runway.
   const threshold=sign*r.length*.5-r.shift
   for(let i=-11;i<=11;i++)push(x+r.width*i/22,.25,threshold,0x30ff85)
   for(let i=1;i<=24;i++){
    for(let k=-2;k<=2;k++)push(x+k*1.37,.37,threshold+sign*i*30,0xffe7b6)
    if(i===10||i===5)for(let k of [-1,1])for(let l=4;l<=11;l++)push(x+1.44*l*k,.37,threshold+sign*i*30,0xfff4e4)
   }
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const lights=new T.Points(geom,new T.ShaderMaterial({
  uniforms:{sprite:{value:blob('#ffffff',10)},night:day.uniforms.night},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 c;uniform float night;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(1.6+508./max(1.,-p.z),1.6,19.)*(1.+.7*night);c=color*(1.+.5*night)*(1.-smoothstep(2500.+7000.*night,6900.+6500.*night,-p.z));}`,
  fragmentShader:`varying vec3 c;uniform sampler2D sprite;void main(){float a=texture2D(sprite,gl_PointCoord).a;gl_FragColor=vec4(c,.56*a);}`
 }))
 root.add(lights)
}
export function indicators(scene){
 const map=blob('#ffffff',42),systems=[]
 for(const r of routes){
  const anchor=worldPoint(r,-r.width/2-12,-r.length/2+309)
  const g=group(scene,anchor.x,r.h+.78,anchor.z)
  g.rotation.y=-r.heading*pi/180
  const markers=[]
  for(let j=0;j<4;j++){
   const lamp=glow(g,-j*7.4,0,0,0xfff4e3,2.46,map)
   lamp.material.blending=T.NormalBlending;markers.push(lamp)
  }
  systems.push({r,g,markers})
 }
 return cam=>{
  for(const {r,g,markers} of systems){
   const p=localPoint(r,cam.position),dx=p.cross,dz=-p.along-r.length/2+309
   g.visible=dz>12&&dz<6400&&Math.abs(dx)<90+dz*.23
   if(!g.visible)continue
   const angle=Math.atan2(cam.position.y-g.position.y,dz)*180/pi
   const size=Math.max(1.45,Math.min(7.2,dz*.0069))
   for(let j=0;j<4;j++){
    markers[j].material.color.set(angle>3.5-j/3?0xfffbde:0xff2111)
    markers[j].scale.set(size,size*.87,1)
    markers[j].material.opacity=.98*Math.min(1,(6400-dz)/2200)
   }
  }
 }
}
export function facilities(root,a,buildings,plans){
 let mast=null
 if(a.generic){
  mast=airfield(buildings,a,plans,{stone,glass,roof,steel,silver})
 }else if(a.code==='LTDB'){
  terminal(buildings);control(buildings);service(group(buildings,-82,0,375))
 }else if(a.code!=='LTAG'){
  // Low, linear regional terminals with a short apron and their own tower.
  const town=group(buildings),[half,name]={LTAF:[2,''],LTFG:[1,'GAZİPAŞA ALANYA HAVALİMANI'],LTAN:[2,'KONYA HAVALİMANI']}[a.code]
  for(let i=-half;i<=half;i++){
   const h=i===0?13:9
   box(town,stone,0,h/2,i*58,68,h,57.8)
   box(town,roof,0,h+.6,i*58,82,1.2,58)
   for(let s of [-1,1]){
    box(town,glass,34.1*s,h*.64,i*58,.5,h*.43,55.6)
    for(let j=-4;j<=4;j++)box(town,silver,s*35,h*.5,i*58+j*6.13,.83,h,1.1)
    box(town,steel,s*39,4,i*58,11,.5,57.8)
    for(let j=-2;j<=2;j++)rod(town,roof,[s*43,0,i*58+12*j],[s*43,4,i*58+12*j],.25)
   }
  }
  if(name){
   // Raised name board on the roof, readable from the runway side.
   const sign=paint(1024,96,c=>{
    c.fillStyle='#12232b';c.fillRect(0,0,1024,96);c.fillStyle='#f5f4ed';c.textAlign='center';c.font='bold 66px sans-serif';c.fillText(name,512,72,980)
   }),face=mat(0xffffff,.1,.52,{map:sign})
   for(const side of [-1,1]){const board=mesh(town,new T.PlaneGeometry(54,5.1),face,side*34.6,16.3,0);board.rotation.y=side*pi/2}
   box(town,charcoal,0,16.3,0,68.8,5.5,54.4)
  }
  const tower=group(town,0,0,a.code==='LTFG'?214:0);tower.scale.setScalar(a.code==='LTFG'?.62:.77);control(tower)
  if(a.code==='LTFG'){
   // Two aircraft stands' worth of vehicles and a small fire station.
   box(town,stone,-14,4,150,34,8,26);box(town,stripe,-31.2,3,150,.4,5,22);box(town,roof,-14,8.4,150,36,.8,28)
   for(let i=0;i<26;i++){const m=[steel,roof,stone,stripe,silver,charcoal][i%6];box(town,m,62+(i%2)*7,.74,(i>>1)*2.8-90,4.4,.9,1.9);box(town,glass,62+(i%2)*7,1.35,(i>>1)*2.8-90,2.6,.5,1.7)}
  }else{const depot=group(town);service(depot)}
 }
 if(a.code!=='LTAG')batch(buildings,false)
 airLights(root,a)
 taxiway(root,a,plans)
 const [sx,sz]=a.generic?[Math.sign(a.ramp[1])*(a.pair+150),Math.min(a.length/2-300,900)]:a.code==='LTFG'?[-150,700]:[439,1130],sock=group(root,sx,8.1,sz)
 rod(root,silver,[sx,0,sz],[sx,8.1,sz],.122,.054)
 for(let i=0;i<5;i++)rod(sock,i%2?roof:stripe,[.76*i,-.1*i,0],[.76*(i+1),-.1*(i+1),0],.59-i*.079,.51-i*.079)
 const beacon=glow(root,mast?mast.x:buildings.position.x,mast?mast.y:{LTAF:43,LTAN:43,LTFG:35}[a.code]||56,mast?mast.z:buildings.position.z+({LTAF:-276,LTAN:-276,LTFG:-9}[a.code]||-359),0xff3623,6,blob('#ffffff'))

 return (time,cam)=>{
  const dist=cam.position.distanceTo(root.position)
  root.visible=dist<13700
  glass.emissive.set(0xffc67a);glass.emissiveIntensity=.62*day.night
  sock.rotation.y=.38+.21*Math.sin(1.7*time);sock.rotation.z=.083*Math.sin(3.5*time)
  beacon.visible=a.code!=="LTAG";beacon.material.opacity=time%1.5<.125?.99:.09
  buildings.visible=dist<10800
 }
}
