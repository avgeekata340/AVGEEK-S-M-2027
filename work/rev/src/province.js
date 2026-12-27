import {surfaces} from './finish.js'
import bridges from './bridges.json'
import {campuses} from './settle.js'
import {group,mat,box,bulb,rod,batch,pi} from './geo.js'
import {boxes} from './engel.js'
// Fixed structures around Adana: schools, bridges and the central mosque.
export function landscape(scene,t){
 const flatRoof=mat(0xb9b6ad,.04,.9),matWindow=mat(0x335365),yards=[]
 surfaces({glass:[matWindow],masonry:[flatRoof]})
 for(const [x,z] of campuses){
  const g=group(scene,x,t.meshHeight(x,z),z)
  const paint=mat(0xf3cc8e),roof=mat(0xa4513e),yard=mat(0xa6a495),court=mat(0x597966)
  surfaces({plaster:[paint],cladding:[roof],masonry:[yard]})
  box(g,yard,0,-1,0,91,2.7,81)
  box(g,paint,0,7,-21,68,14,17)
  box(g,roof,0,14.5,-21,70,1.3,19)
  box(g,court,-7,.85,15,41,.4,22)
  for(let j=0;j<3;j++)box(g,flatRoof,j*20-27,1.12,15,.32,.12,21)
  for(let j=0;j<3;j++)for(let k=-7;k<=7;k++)box(g,matWindow,k*4,3+j*4,-12.42,2.6,2.4,.2)
  batch(g,false);yards.push(g)
 }
 const monument=group(scene,11880,t.meshHeight(11880,-2250),-2250)
 const marble=mat(0xe5decd,.02,.8),lead=mat(0x546467,.37,.6),trim=mat(0xb3aa97)
 surfaces({masonry:[marble,trim],alloy:[lead]})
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
 const base=t.meshHeight(11880,-2250),blocks=boxes([...campuses.map(([x,z])=>[x,z-21,68,17,t.meshHeight(x,z),15,1,0]),[11880,-2250,74,74,base,24,1,0],[11880,-2250,40,40,base,48,1,0],
  ...Array.from({length:6},(_,i)=>[11880+54*Math.cos(i*pi/3),-2250+54*Math.sin(i*pi/3),5,5,base,88,1,0])])
 t.solids?.test(blocks)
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
 return (time,f,cam)=>{
  for(const g of crossings)g.visible=cam.position.distanceTo(g.position)<8000
  for(const g of yards)g.visible=cam.position.distanceTo(g.position)<11000
  monument.visible=cam.position.distanceTo(monument.position)<12300
 }
}
