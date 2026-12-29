import {surfaces} from './finish.js'
import {flood} from './cephe.js'
import bridges from './bridges.json'
import {campuses} from './settle.js'
import {group,mat,box,bulb,rod,batch,mesh,pi} from './geo.js'
import * as T from 'three'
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
 const monument=group(scene,11967,t.meshHeight(11967,-2375),-2375)
 const marble=mat(0xe5decd,.02,.8),lead=mat(0x546467,.37,.6),trim=mat(0xcfc6b2,.02,.8)
 surfaces({masonry:[marble,trim],alloy:[lead]});flood(marble,.72,110);flood(trim,.8,110);flood(lead,.6,90,[.75,.88,1])
 // Sabancı Merkez Camii: a 32 m dome 54 m above the river bank between four
 // half domes, a court with its arcade to the north, and six minarets, four of
 // 99 m and two of 75 m.
 const cap=new T.SphereGeometry(1,28,10,0,2*pi,0,pi/2),dome=(x,y,z,r,h)=>{const m=mesh(monument,cap,lead,x,y,z);m.scale.set(r,h,r);rod(monument,gilt,[x,y+h-.2,z],[x,y+h+r*.17+.8,z],.16+r*.012,.04,6)}
 const gilt=mat(0xc9a44c,.6,.35),opening=mat(0x25313a,.25,.35);flood(gilt,.9,120);flood(opening,5,140,[1,.7,.36])
 // A row of tall windows along one side of a square storey.
 const lights=(half,y,h,n,wide)=>{for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])for(let k=0;k<n;k++){const u=((k+.5)/n-.5)*2*half*.9;box(monument,opening,a?a*(half+.06):u,y,b?b*(half+.06):u,a?.22:wide,h,b?.22:wide)}}
 box(monument,trim,0,-1,-22,112,3,152)
 box(monument,marble,0,8,0,66,18,66);box(monument,trim,0,17.4,0,68,.8,68);lights(33,5.2,6,9,2.3);lights(33,13,4,13,1.7)
 box(monument,marble,0,21,0,52,8,52);box(monument,trim,0,25.2,0,53.4,.6,53.4);lights(26,21.3,3.6,11,1.5)
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){rod(monument,marble,[a*15,24,b*15],[a*15,27.5,b*15],15.4,15.2,28);dome(a*15,27.5,b*15,15.2,10.5)}
 for(const a of [-1,1])for(const b of [-1,1]){rod(monument,marble,[a*25.5,17,b*25.5],[a*25.5,20.5,b*25.5],6.3,6.2,18);dome(a*25.5,20.5,b*25.5,6.2,4.8);rod(monument,marble,[a*17.6,24,b*17.6],[a*17.6,40,b*17.6],2.4,2.2,10);dome(a*17.6,40,b*17.6,2.4,2.6)}
 rod(monument,marble,[0,30,0],[0,39.4,0],17,16.8,32);rod(monument,trim,[0,39.2,0],[0,39.9,0],17.4,17.4,32);dome(0,39.7,0,16.4,14.3)
 for(let k=0;k<32;k++){const a=(k+.5)*pi/16,m=box(monument,opening,17*Math.cos(a),36.6,17*Math.sin(a),.4,3.4,1.5);m.rotation.y=-a}
 // The court.
 for(const [x,z,w,d] of [[-31,-58,5,50],[31,-58,5,50],[0,-81,66,5]]){box(monument,marble,x,4,z,w,8,d);box(monument,trim,x,8.2,z,w+1,.5,d+1)
  const along=Math.max(w,d),n=Math.floor(along/5.6);for(let k=0;k<n;k++){const u=((k+.5)/n-.5)*along;dome(x+(w>d?u:0),8.3,z+(w>d?0:u),2.3,1.9);for(const s of [-1,1])box(monument,opening,x+(w>d?u:s*(w/2+.06)),3.2,z+(w>d?s*(d/2+.06):u),w>d?2.8:.2,4.6,w>d?.2:2.8)}}
 rod(monument,marble,[0,0,-57],[0,3.4,-57],3.6,3.6,12);dome(0,3.4,-57,4.2,2.6);box(monument,marble,0,6,-83.6,11,12,3);box(monument,opening,0,4,-85.2,5,7,.2)
 const towers=[[-35,35,99],[35,35,99],[-35,-35,99],[35,-35,99],[-33,-83,75],[33,-83,75]]
 for(const [x,z,H] of towers){
  const top=H*.82
  box(monument,marble,x,7,z,6.4,16,6.4);rod(monument,marble,[x,15,z],[x,19,z],3.1,2.1,14);rod(monument,marble,[x,19,z],[x,top,z],2.05,1.75,14)
  for(const k of H>80?[.42,.56,.7]:[.46,.64]){rod(monument,trim,[x,H*k-1.8,z],[x,H*k,z],2,3.3,14);rod(monument,marble,[x,H*k,z],[x,H*k+1.1,z],3.3,3.3,14)}
  rod(monument,lead,[x,top,z],[x,H-3,z],2,.12,14);rod(monument,gilt,[x,H-3.2,z],[x,H,z],.16,.05,6)
 }
 monument.rotation.y=.27
 batch(monument,false)
 const base=t.meshHeight(11967,-2375),blocks=boxes([...campuses.map(([x,z])=>[x,z-21,68,17,t.meshHeight(x,z),15,1,0]),...(([c,s])=>[[0,0,66,66,26],[0,0,36,36,52],[0,-58,68,52,9],...towers.map(([x,z,H])=>[x,z,5,5,H*.9])].map(([x,z,w,d,h])=>[11967+x*c+z*s,-2375-x*s+z*c,w,d,base,h,c,-s]))([Math.cos(.27),Math.sin(.27)])])
 t.solids?.test(blocks)
 const crossings=[],tarmac=flood(mat(0x55565a,.02,.92),.55,99,[1,.66,.34])
 for(const [x,z,dx,dz,width] of bridges){
  const len=Math.hypot(dx,dz),g=group(scene,x,t.meshHeight(x,z),z)
  g.rotation.y=-Math.atan2(dz,dx)
  box(g,trim,0,3.5,0,len+20,2,width)
  box(g,tarmac,0,4.6,0,len+20,.32,width-1.4)
  for(let a=-len/2+15;a<len/2;a+=31)box(g,marble,a,-.6,0,3,8,width-3)
  for(let side of [-1,1]){
   const ramp=box(g,tarmac,side*(len/2+26),2.3,0,33,.9,width-1.4)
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
