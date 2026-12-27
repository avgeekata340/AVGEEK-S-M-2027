import {surfaces} from './finish.js'
import * as T from 'three'
import {V,pi,tau,rad,clamp,mix,group,grid,mesh,mat,flat,box,rod,bulb,ring,place,paint,blob,glow,rng,poly,batch} from './geo.js'
const zinc=mat(0x535558,.47,.55),ivory=mat(0xe1ddd0),cement=mat(0xa69a86),red=mat(0xd13d27),olive=mat(0x646353),shadow=mat(0x141617),windows=mat(0x213643,.65,.17),trim=mat(0x8a9092),yellow=mat(0xf5af1c)
surfaces({cladding:[olive,trim],alloy:[zinc],masonry:[cement],glass:[windows],plaster:[ivory,red,yellow]})
const rand=rng(187)
function tower(g){
 box(g,cement,0,3.3,0,18,6.6,26)
 for(let y of [1.8,4.8])box(g,windows,9,y,0,.12,1.41,24)
 for(let z=-12;z<13;z+=2)box(g,ivory,9.1,3,z,.2,6,.184)
 box(g,zinc,0,6.69,0,18.82,.56,26.82)
 rod(g,cement,[0,4,0],[0,22,0],5.93,4.57,8)
 for(let i=0;i<8;i++){
  let a=i*tau/8;rod(g,zinc,[Math.sin(a)*5.95,5,Math.cos(a)*5.95],[Math.sin(a)*4.73,22,Math.cos(a)*4.73],.237)
 }
 for(let [start,end,r,R,m] of [[18.3,19.1,5.8,5.8,ivory],[19.1,21,5.25,5.25,windows],[21,22.9,5.54,7.62,cement],[22.9,23.43,8.24,8.24,ivory],[23.43,24.3,6.26,6.26,zinc],[24.3,28,6.26,7.54,windows],[28,28.58,8.29,8.29,zinc],[28.58,29.3,8.19,5.78,cement],[29.3,30.27,4.74,4.74,olive]])rod(g,m,[0,start,0],[0,end,0],r,R,12)
 for(let i=0;i<12;i++){
  let a=i*tau/12,x=Math.sin(a),z=Math.cos(a)
  rod(g,trim,[x*6.26,24,z*6.26],[x*7.61,28,z*7.61],.094)
  rod(g,zinc,[x*7.91,23,z*7.91],[x*7.91,24.62,z*7.91],.054)
  if(i%2===0)rod(g,zinc,[x*5.7,28,z*5.7],[x*5.7,32.4+rand()*3,z*5.7],.054)
 }
 for(let y of [24,24.62])ring(g,zinc,0,y,0,7.91,.061,'y',12)
 rod(g,trim,[0,29,0],[0,34,0],.54,.38)
 bulb(g,ivory,0,34.87,0,2.12,2.05,2.12)
 rod(g,red,[2.88,29,0],[2.88,39.67,0],.105,.054)
 bulb(g,flat(0xff4f22),2.88,39.71,0,.14)
}
function hanger(g,id){
 let open=id%3===0
 // curved sheet-metal skin, truss ribs, deep door reveal and clerestory
 let a=Array.from({length:17},(_,i)=>[11.5+Math.sin(i*pi/16)*3.5,(i-8)*2.75])
 for(let i=0;i<16;i++){
  let [y,z]=a[i],[Y,Z]=a[i+1]
  let o=box(g,olive,-17,(y+Y)/2,(z+Z)/2,37,.23,Math.hypot(Y-y,Z-z)+.02);o.rotation.x=-Math.atan2(Y-y,Z-z)
  rod(g,zinc,[1.51,y,z],[1.51,Y,Z],.19)
  box(g,cement,.112,11+(y-11)/2,z+1.375,.28,y-10.8,2.78)
 }
 box(g,olive,-34,5.5,0,.5,11,44)
 for(let s of [-1,1]){
  box(g,cement,-16.94,5.75,s*21.7,34,11.5,.61)
  box(g,zinc,-17,8,s*22,34,1.9,.12)
  for(let i=0;i<8;i++)box(g,trim,-i*4.75,5.64,s*22.19,.31,11.3,.38)
  box(g,cement,.5,5.52,s*20.2,1,11,3.63)
  for(let i=0;i<6;i++){
   let z=s*(18.1-(i+.5)*(open?1.03:3))
   box(g,open?olive:trim,.31,.1+4.91,z,.28,9.92,open?1.04:3.01)
   box(g,zinc,.58,5,z,.16,10,.096)
   box(g,windows,.58,7.6,z,.17,1.62,open?.89:2.79)
  }
  box(g,red,1,10.91,s*19.8,.68,.24,4.33)
 }
 if(open)box(g,shadow,-6,5.26,0,.28,10.6,39)
 box(g,zinc,.56,10.55,0,.83,.92,44.1)
 box(g,ivory,.56,11.27,0,1.02,.45,44.1)
}
function sign(p,text,x,y,z,col,bg,width,height,rotation=pi/2){
 let map=paint(512,192,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=col;c.textAlign='center'
  c.font='bold 150px sans-serif';c.fillText(text,256,147,458)
 })
 let o=mesh(p,new T.PlaneGeometry(width,height),mat(0xffffff,.1,.58,{map,side:T.DoubleSide}),x,y,z)
 o.rotation.y=rotation
}
function mast(g,x,z,height){
 for(let i=0;i<7;i++)rod(g,i%2?ivory:red,[x,i*height/7,z],[x,(i+1)*height/7,z],.198,.164)
 box(g,zinc,x,height,z,.72,1.17,4.86)
 for(let j=-2;j<=2;j++)box(g,ivory,x+.464,height,z+j*.92,.32,.937,.78)
}
function flag(c,x,y,size){
 function disk(x,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 disk(x,size,'#fff');disk(x+size*.25,size*.8,'#d90c1f')
 c.beginPath();for(let i=0;i<10;i++){let a=pi+pi*i/5,r=size*(i%2?.192:.5);c.lineTo(x+size*1.26+Math.cos(a)*r,y+Math.sin(a)*r)}
 c.fillStyle='white';c.fill()
}
function radar(scene,x,z){
 const g=group(scene,x,0,z),st=group(g)
 for(let i=0;i<4;i++){
  let a=i*pi/2+pi/4,X=Math.sin(a),Z=Math.cos(a)
  rod(st,zinc,[X*5,0,Z*5],[X*2.7,17,Z*2.7],.26,.17,8)
  for(let j=0;j<5;j++){
   let r=5-.46*j
   for(let sign of [-1,1])rod(st,trim,[X*r,3.4*j,Z*r],[(X+sign*Z)*.44*(r-.46),3.4*(j+1),(Z-sign*X)*.44*(r-.46)],.092,.092,6)
  }
 }
 rod(st,cement,[0,16,0],[0,17,0],4.42,4.44,16)
 rod(st,ivory,[0,17,0],[0,19.4,0],1.54,1.54,16)
 const turn=group(g,0,20.3,0)
 for(let i=-12;i<=12;i++){
  const x=i*.37
  rod(turn,olive,[x,-1.05,.41],[x,1.86,-.49],.161,.148,6)
 }
 for(let y of [-1,0,1.8])rod(turn,zinc,[-4.6,y,.1-y*.3],[4.6,y,.1-y*.3],.123,.123,6)
 for(let x of [-3.4,3.4])rod(turn,trim,[x,.05,.06],[0,.32,2.97],.087,.087,6)
 rod(turn,ivory,[0,.28,2.7],[0,.28,3.3],.43,.14,8)
 batch(st,false);batch(turn,false)
 return t=>turn.rotation.y=t*.72
}
function shelters(root,x,z){
 const g=group(root,x,0,z);g.rotation.y=0
 const segments=22
 for(let j=0;j<segments;j++){
  let a=pi*j/segments,b=pi*(j+1)/segments
  let Y=1.4+9*Math.sin(a),Z=13*Math.cos(a),y=1.4+9*Math.sin(b),v=13*Math.cos(b)
  let q=box(g,olive,-15,(Y+y)/2,(Z+v)/2,31,.5,Math.hypot(y-Y,v-Z)+.1)
  q.rotation.x=-Math.atan2(y-Y,v-Z)
  for(let u of [.6,-30.6])rod(g,cement,[u,y,v],[u,Y,Z],.52,.52,7)
 }
 for(let i=-12;i<=12;i++){
  let h=1.42+8.95*Math.sqrt(1-i*i/163.)
  box(g,trim,.22,h*.5,i,.43,h,1.01)
  box(g,olive,-30.3,h*.5,i,.43,h,1.02)
 }
 for(let i of [-1,1]){box(g,cement,0,3,i*12.94,1.8,6,1.72);box(g,zinc,.62,4.18,i*5.4,.29,7.93,10.64)}
 box(g,yellow,.77,1,0,.08,.12,21)
}
export function base(scene,t){
 let built=group(scene),signs=group(scene)
 const spin=radar(scene,-564,-2195)
 for(let i=0;i<12;i++){
  let z=-156-66*i
  const h=group(built,-411,0,z);hanger(h,i)
  sign(signs,'H'+String(i+1).padStart(2,'0'),-409.65,12.92,z,'#eee','#2e3235',6.37,2.3)
  mast(built,-399,z-29,15.2)
  for(let s of [-1,1]){
   let q=group(built,-407,0,z+s*21)
   for(let y=0;y<5;y++)rod(q,y%2?red:ivory,[0,y*.245,0],[0,(y+1)*.245,0],.098)
  }
 }
 for(let j=0;j<7;j++){
  let z=-2070-j*122
  shelters(built,-372,z)
  sign(signs,'0'+(j+1),-370.91,8.57,z,'#fff','#333735',3.6,1.24,pi/2)
  mast(built,-358,z-30,10.42)
 }
 // Administrative side, clear of the taxi lanes and the threshold.
 tower(group(built,-472,0,-1224))
 // Apron service bays and the two-storey dispatch office, facing the access road.
 for(const [z,bays] of [[-1152,true],[-1308,false]]){
  const office=group(built,-502,0,z),h=bays?6.6:8.1
  box(office,cement,0,.085,0,49,.17,46)
  box(office,ivory,-9,h/2,0,18,h,36)
  box(office,zinc,-9,h,0,19.4,.54,37.4)
  box(office,trim,-9,h+.29,0,18.5,.12,36.5)
  box(office,bays?red:olive,.08,h-.81,0,.22,.58,36.12)
  for(let i=-1;i<=1;i++){
   const u=i*11.2
   box(office,zinc,-10,h+.74,u,2.6,1,4)
   for(let k of [-1,1])rod(office,shadow,[-10,h+1.23,u+k],[-10,h+1.32,u+k],.8,.8,16)
   if(bays){
    box(office,shadow,.1,2.7,u,.23,5.4,9.9)
    for(let j=0;j<7;j++)box(office,j===4?windows:trim,.24,.51+j*.724,u,.12,.688,9.5)
    for(let k of [-1,1])rod(office,yellow,[1.2,0,u+5*k],[1.2,1.26,u+5*k],.106)
    for(let k of [-1,1])box(office,ivory,12,.18,u+4.77*k,23,.012,.105)
   }else{
    for(let y of [2.1,5.53]){
     box(office,windows,.12,y,u,.21,1.97,10)
     for(let j=-2;j<=2;j++)box(office,zinc,.25,y,u+j*2,.16,2,.107)
     box(office,trim,.55,y+1.09,u,1.4,.17,10.34)
    }
   }
  }
  if(!bays){
   box(office,zinc,.8,1.7,0,1.45,3.4,4.8)
   box(office,windows,1.57,1.64,0,.11,3,3.7)
   box(office,olive,2.4,3.45,0,5,.33,6.7)
   for(let k of [-1,1])rod(office,zinc,[4.4,0,3*k],[4.4,3.4,3*k],.093)
  }
  sign(signs,bays?'ARFF':'OPS',-501.62,h-.81,z,bays?'#fff':'#f2ead6',bays?'#a82b1d':'#343c32',5.2,.97)
 }
 for(let j=0;j<6;j++){
  let x=-543-j%3*27,z=-1485-Math.floor(j/3)*27
  rod(built,ivory,[x,0,z],[x,8,z],10,10,32)
  rod(built,trim,[x,8,z],[x,8.87,z],10,1.6,32)
  ring(built,zinc,x,7.8,z,10.1,.095,'y',32)
  for(let i=0;i<8;i++)rod(built,trim,[x+9.5*Math.cos(pi*i/4),7.8,z+9.5*Math.sin(pi*i/4)],[x+9.5*Math.cos(pi*i/4),9.15,z+9.5*Math.sin(pi*i/4)],.061)
  ring(built,zinc,x,9.15,z,9.5,.05,'y',24)
 }
 for(let [j,d] of [40,640,1100,1600,2100,2560,3160].entries()){
  sign(signs,'A'+(j+1)+' ↖',-35,1.01,-d+31,'#171613','#e4ad23',4.83,1.37,.4)
  for(let i of [-1,1])rod(built,zinc,[-35+i*1.1,0,-d+31],[-35+i*1.1,1,-d+31],.074)
 }
 for(let i=0;i<8;i++){
  let z=-298-i*382
  sign(signs,String(8-i),32,1.15,z,'#fff','#171b20',1.8,1.82,-.16)
  rod(built,trim,[32,0,z],[32,1.17,z],.092)
 }
 const x=85,z=-248
 rod(built,ivory,[x,0,z],[x,7.3,z],.136,.064)
 const sock=group(scene,x,7.23,z)
 for(let i=0;i<5;i++)rod(sock,i%2?ivory:red,[i*.728,-i*.12,0],[(i+1)*.728,-(i+1)*.12,0],.526-i*.068,.458-i*.068)
 const flagMap=paint(768,512,c=>{c.fillStyle='#d90c1f';c.fillRect(0,0,768,512);flag(c,256,256,128)})
 const fabric=grid(3,30,(a,b)=>[b*8,5.3*(1-a),0])
 const banner=mesh(scene,fabric,mat(0xffffff,.018,.72,{map:flagMap,side:T.DoubleSide}),-405,14,-1180)
 rod(built,ivory,[-405,0,-1180],[-405,19.53,-1180],.154,.078)
 batch(built,false);t.built=built
 const beacon=glow(scene,-469.12,39.87,-1224,0xff4818,4,blob('#ffffff'))
 return (t,f)=>{
  spin(t);beacon.material.opacity=t%1.77<.21?1:.047
  banner.rotation.y=.48
  let p=fabric.attributes.position
  for(let i=0;i<p.count;i++){let x=p.getX(i);p.setZ(i,Math.sin(2.1*x-6*t)*x*.085)}
  p.needsUpdate=true;fabric.computeVertexNormals()
  sock.rotation.y=.38+Math.sin(t*1.7)*.21;sock.rotation.z=Math.sin(t*3.5)*.083
 }
}
