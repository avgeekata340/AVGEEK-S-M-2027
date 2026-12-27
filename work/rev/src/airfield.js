import {surfaces} from './finish.js'
// Buildings of the fields that have no hand-made scene. Local x is across the
// runway, -z along it. They stand beyond the apron, on its side of the runway.
import * as T from 'three'
import {pi,group,mesh,mat,box,rod,paint,rng} from './geo.js'
import {localPoint,routes} from './airports.js'
import {taxiRoute} from './taxi.js'
const white=mat(0xe8eae6,.25,.42),red=mat(0xb8262b,.2,.5),navy=mat(0x1d3a63,.25,.45),olive=mat(0x67705a,.1,.8),concrete=mat(0x9d9a90,.03,.9),door=mat(0x50575c,.35,.6),dark=mat(0x202427,.2,.7),tank=mat(0xd4d2c6,.3,.5)
const silver_=mat(0xc2c7ca,.6,.35),steel_=mat(0x8f969a,.5,.5),yellow_=mat(0xd8a411,.2,.6),lamp_=mat(0xfff3cf,0,.4,{emissive:0xffe9ae,emissiveIntensity:.55})
const grey=mat(0x8c939a,.3,.55),darkGrey=mat(0x60676f,.3,.55),lawn=mat(0x4f7a35,0,.95),hedge=mat(0x2c4a27,0,.95),path=mat(0xcfc6b2,.02,.9),soil=mat(0x5a4330,0,1),water=mat(0x2b6e86,.4,.15),spray=mat(0xdfeff5,.1,.3),stone_=mat(0xd8d2c4,.03,.8),tarmac=mat(0x56585b,.04,.92)
tarmac.polygonOffset=true;tarmac.polygonOffsetFactor=-4;tarmac.polygonOffsetUnits=-4
surfaces({alloy:[silver_,steel_,tank,grey,darkGrey],masonry:[concrete,path,stone_],cladding:[door,olive],plaster:[white,red,dark,yellow_],glass:[navy]})
const flowers=[mat(0xd4202f,0,.7),mat(0xf2c230,0,.7),mat(0x8b3fae,0,.7),mat(0xf4f1e8,0,.7),mat(0xe8708f,0,.7)]
const delta=new T.ShapeGeometry(new T.Shape([[2.6,.5],[-2.3,4.5],[-3.6,4.5],[-3.2,.6],[-3.2,-.6],[-3.6,-4.5],[-2.3,-4.5],[2.6,-.5]].map(([x,y])=>new T.Vector2(x,y))))
grey.side=darkGrey.side=T.DoubleSide
const half=new T.CylinderGeometry(1,1,1,18,1,true,0,pi),cap=new T.CircleGeometry(1,18,0,pi),tube=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,12)
// Arched shed, door towards local -x.
function arch(p,m,x,z,width,height,depth){
 const g=group(p,x,0,z)
 const shell=mesh(g,half,m);shell.rotation.z=pi/2;shell.scale.set(height,depth,width/2)
 for(const s of [-1,1]){const end=mesh(g,cap,s<0?door:m,s*depth/2,0,0);end.rotation.y=s*pi/2;end.scale.set(width/2,height,1)}
 box(g,dark,-depth/2-.3,height*.34,0,.5,height*.68,width*.66)
 for(let i=-3;i<=3;i++)box(g,door,-depth/2-.62,height*.34,i*width*.094,.16,height*.68,.5)
}
// Parked airliner, nose towards local +x of its own group.
function airliner(p,x,z,turn,livery){
 const g=group(p,x,0,z);g.rotation.y=turn
 const body=mesh(g,tube,white,0,4.2,0);body.rotation.z=pi/2;body.scale.set(2.05,31,2.05)
 const nose=mesh(g,cone,white,18.5,4.2,0);nose.rotation.z=-pi/2;nose.scale.set(2.05,6,2.05)
 const tail=mesh(g,cone,white,-19.6,4.6,0);tail.rotation.z=pi/2;tail.scale.set(2.02,8.6,2.02)
 box(g,dark,16.2,5.1,0,2.2,.9,3.4);box(g,navy,0,4.55,0,30,.42,4.14)
 for(const s of [-1,1]){
  const wing=box(g,white,-2.4,3.5,s*9.4,4.3,.42,16.6);wing.rotation.y=-s*.42
  const engine=mesh(g,tube,white,.5,2.45,s*6.2);engine.rotation.z=pi/2;engine.scale.set(1.18,4.4,1.18)
  box(g,dark,2.75,2.45,s*6.2,.2,1.7,1.7)
  const flat=box(g,white,-19.4,5,s*3.8,2.5,.24,6.6);flat.rotation.y=-s*.5
  rod(g,dark,[-3.2,0,s*3],[-3.2,3,s*3],.34,.3,6)
  box(g,dark,-3.2,.55,s*3,1.3,1.1,.7)
 }
 const fin=box(g,livery,-18.6,8.6,0,4.4,7,.34);fin.rotation.z=.5
 rod(g,dark,[13,0,0],[13,3,0],.26,.24,6);box(g,dark,13,.45,0,.9,.9,.6)
}
function tower(p,x,z,h){
 const g=group(p,x,0,z)
 rod(g,concrete,[0,0,0],[0,h,0],h*.105,h*.075,12)
 rod(g,white,[0,h,0],[0,h+1.6,0],h*.1,h*.19,12);rod(g,navy,[0,h+1.6,0],[0,h+5.6,0],h*.165,h*.2,12)
 rod(g,white,[0,h+5.6,0],[0,h+6.6,0],h*.23,h*.23,12);rod(g,door,[0,h+6.6,0],[0,h+15,0],.35,.12,6)
 box(g,white,-h*.18,3,0,h*.55,6,h*.6)
}
function board(p,text,x,y,z,turn,width){
 const map=paint(1024,96,c=>{
  c.fillStyle='#12232b';c.fillRect(0,0,1024,96);c.fillStyle='#f5f4ed';c.textAlign='center';c.font='bold 62px sans-serif';c.fillText(text,512,70,990)
 })
 const face=mesh(p,new T.PlaneGeometry(width,width*.094),new T.MeshStandardMaterial({map,roughness:.55}),x,y,z);face.rotation.y=turn
}
function fighter(p,x,z,turn){
 const g=group(p,x,0,z);g.rotation.y=turn
 const body=mesh(g,tube,grey,-.6,2.1,0);body.rotation.z=pi/2;body.scale.set(.78,11,.78)
 const nose=mesh(g,cone,darkGrey,6.9,2.1,0);nose.rotation.z=-pi/2;nose.scale.set(.76,4,.76)
 const nozzle=mesh(g,tube,dark,-6.6,2.1,0);nozzle.rotation.z=pi/2;nozzle.scale.set(.62,1.2,.62)
 const wings=mesh(g,delta,grey,0,2,0);wings.rotation.x=-pi/2
 box(g,dark,3.4,2.85,0,2.6,.7,.8);box(g,darkGrey,1.4,1.4,0,2.6,.7,.9)
 const fin=box(g,grey,-4.8,3.9,0,2.2,3,.18);fin.rotation.z=.55
 for(const s of [-1,1]){box(g,grey,-5.7,2,s*2,1.7,.14,2.4);rod(g,white,[-2,1.85,s*4.3],[1.4,1.85,s*4.3],.13,.13,6);rod(g,dark,[-1,0,s*1.3],[-1,1.6,s*.8],.14,.14,6)}
 rod(g,dark,[3.8,0,0],[3.8,1.5,0],.14,.14,6)
}
// Lawn with flower beds, hedges and a pool in front of a terminal.
function garden(p,x,z,length,out,rand){
 const g=group(p,x,0,z),n=Math.max(2,Math.floor(length/34))
 box(g,lawn,0,.08,0,56,.16,length+12);box(g,path,0,.18,0,5,.1,length+12)
 for(const s of [-1,1])box(g,hedge,s*29,.7,0,1.6,1.4,length+12)
 for(let i=0;i<n;i++){
  const c=(i-(n-1)/2)*(length/n)
  box(g,path,0,.2,c+length/n/2,52,.08,2.6)
  if(i===n>>1){
   rod(g,stone_,[0,0,c],[0,1,c],9,9,24);rod(g,water,[0,1,c],[0,1.15,c],8,8,24)
   rod(g,stone_,[0,0,c],[0,2.8,c],1.2,.7,8);rod(g,spray,[0,2.8,c],[0,6,c],.12,.55,8)
  }
  for(const s of [-1,1]){
   const colour=flowers[(i+(s>0?2:0))%flowers.length]
   rod(g,soil,[s*15,0,c],[s*15,.45,c],6.4,6.4,18)
   for(let k=0;k<30;k++){const r=Math.sqrt(rand())*5.9,q=rand()*pi*2;box(g,k%7?colour:flowers[3],s*15+r*Math.cos(q),.75,c+r*Math.sin(q),.85,.6,.85)}
   for(let k=0;k<6;k++)box(g,flowers[(i+k)%4],s*24,.55,c-length/n/2+3+k*(length/n-6)/5,2.4,.5,3)
  }
 }
}
// What stands around an aircraft on its stand: fuel bowser, tug, baggage train.
function servicing(p,x,z,dir){
 const g=group(p,x,0,z);g.rotation.y=dir>0?0:pi
 const wheels=(w,l,cx,cz)=>{for(const a of [-l/2,l/2])for(const b of [-w/2,w/2])rod(g,dark,[cx+a,.45,cz+b-.2],[cx+a,.45,cz+b+.2],.45,.45,10)}
 box(g,white,-7,1.9,12,2.6,2.2,2.6);rod(g,silver_,[-5.4,2,12],[1.2,2,12],1.25,1.25,14);box(g,red,-7,3.1,12,2.7,.3,2.7);wheels(2.4,8,-3,12)
 box(g,yellow_,19,1,0,4.6,1.2,2.6);box(g,dark,18.2,2,0,1.8,.9,2.2);wheels(2.6,3,19,0);rod(g,dark,[16.6,.8,0],[13,.8,0],.14,.14,6)
 for(let i=0;i<4;i++){const cx=-6+i*3.4;box(g,yellow_,cx,.85,-12,2.9,.2,1.9);box(g,[navy,olive,red,door][i],cx,1.55,-12,2.6,1.2,1.7);wheels(1.8,2,cx,-12)}
 box(g,white,8,2.2,-8,5,.25,2);rod(g,steel_,[6,0,-8],[10,2.2,-8],.12,.12,6);box(g,white,6,1,-8,2,1.4,2.2);wheels(2,2,6,-8)
 for(const [a,b] of [[14,9],[14,-9],[-10,0]]){rod(g,red,[a,0,b],[a,.8,b],.28,.04,8)}
}
function floodlight(p,x,z){
 rod(p,steel_,[x,0,z],[x,27,z],.45,.22,8);box(p,dark,x,27.3,z,1.2,.6,5)
 for(let i=-2;i<=2;i++)box(p,lamp_,x+.66,27.3,z+i*.95,.15,.42,.7)
}
// Returns where the beacon sits.
export function airfield(root,a,plans,shared){
 const {stone,glass,roof,steel,silver}=shared,rand=rng(Math.abs(Math.round(a.x+a.z))+7)
 const [,stand,y]=a.ramp,side=Math.sign(stand),S=Math.abs(stand),civil=a.kind==='civil',big=a.intl&&civil,base=a.kind==='base'
 const X=v=>side*v,centre=-y
 const own=plans.filter(v=>v[3]===a.code),mapped=!!a.mapped
 const gardens=[]
 const outline=pts=>pts.map(q=>{const p=localPoint(a,Array.isArray(q)?{x:q[0],z:q[1]}:q);return [p.cross,-p.along]})
 const walls=own.filter(v=>v[0]!=='A').map(v=>outline(v[1]))
 const aprons=plans.filter(v=>(v[0]==='a'||v[0]==='A')&&Math.hypot(v[1][0][0]-a.x,v[1][0][1]-a.z)<3600).map(v=>outline(v[1]))
 const within=(q,x,z)=>q.reduce((odd,p,i)=>{const o=q[(i+q.length-1)%q.length];return (p[1]>z)!==(o[1]>z)&&x<(o[0]-p[0])*(z-p[1])/(o[1]-p[1])+p[0]?!odd:odd},false)
 // Is a w × d patch of ground clear of them?
 const free=(x,z,w,d,list=walls)=>[[0,0],[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1],[-1,0],[1,0]].every(([i,j])=>!list.some(q=>within(q,x+i*w/2,z+j*d/2)))
 const hangars=own.filter(v=>v[0]==='H').length
 // Nothing is parked where aircraft taxi: metres from the nearest route line.
 const segments=paths=>paths.flatMap(k=>k.slice(1).map((p,i)=>[...k[i],...p]))
 const lanes=segments(routes.filter(r=>r.code===a.code).map(r=>outline(taxiRoute(r).path))),marked=segments(plans.filter(v=>v[0]==='t'&&Math.hypot(v[1][0][0]-a.x,v[1][0][1]-a.z)<3200).map(v=>outline(v[1])))
 const lane=(x,z,all=lanes)=>all.reduce((m,[u,v,s,t])=>{const dx=s-u,dz=t-v,q=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));return Math.min(m,Math.hypot(x-u-dx*q,z-v-dz*q))},1e9)
 // First place along a row, from the usual one outwards, that is free of both.
 const berth=(from,z,w,d,keep)=>{const l=[0,14,28,42,56,70,84].map(v=>X(S+from+v)).filter(x=>lane(x,z)>keep&&free(x,z,w,d));return l.find(x=>lane(x,z,marked)>keep*.7)??l[0]}
 for(const [kind,pts,height] of own){
  const q=pts.map(([x,z])=>localPoint(a,{x,z}))
  const slab=(m,h)=>{const top=mesh(root,new T.ShapeGeometry(new T.Shape(q.map(p=>new T.Vector2(p.cross,p.along)))),m,0,h,0);top.rotation.x=-pi/2;top.castShadow=false}
  if(kind==='A'){slab(tarmac,.09);continue}
  const h=height
  for(let i=1;i<q.length;i++){
   const dx=q[i].cross-q[i-1].cross,dz=-(q[i].along-q[i-1].along),L=Math.hypot(dx,dz);if(L<1.5)continue
   const w=group(root,(q[i].cross+q[i-1].cross)/2,0,-(q[i].along+q[i-1].along)/2);w.rotation.y=Math.atan2(-dz,dx)
   if(kind==='T'){
    box(w,stone,0,1.4,0,L,2.8,1);box(w,glass,0,2.8+(h-2.8)/2,0,L,h-2.8,.7);box(w,roof,0,h,0,L+1,1.2,2.6)
    for(let u=-L/2+4;u<L/2;u+=9)box(w,silver,u,h/2+1.4,0,.5,h-2.8,1.1)
   }else if(kind==='H'){
    box(w,door,0,h/2,0,L,h,.8);box(w,white,0,h,0,L+1,.8,1.4)
    for(let u=-L/2+3;u<L/2;u+=7)box(w,silver,u,h/2,0,.4,h,1)
   }else if(kind==='R'){for(let u=-L/2;u<=L/2;u+=10)rod(w,steel,[u,0,0],[u,h,0],.3,.3,6)}
   else if(kind==='P'){box(w,concrete,0,h*.3,0,L,1,1);box(w,concrete,0,h*.65,0,L,1,1);box(w,concrete,0,h,0,L,1.2,1);for(let u=-L/2;u<=L/2;u+=12)box(w,concrete,u,h/2,0,1,h,1)}
   else{box(w,stone,0,h/2,0,L,h,.8);box(w,dark,0,h*.55,0,L*.92,h*.22,1)}
  }
  slab(kind==='H'?white:kind==='P'?tarmac:roof,h+.6)
  const along=q.map(p=>p.along),cross=q.map(p=>p.cross),mid=cross.reduce((m,v)=>m+v,0)/q.length
  if(kind==='T'){
   const lo=Math.min(...along),hi=Math.max(...along)
   if(hi-lo>40){
    // Skylights along the hall.
    for(let v=lo+18;v<hi-12;v+=34)box(root,steel,mid,h+1.3,-v,Math.min(26,(Math.max(...cross)-Math.min(...cross))*.3),1,7)
    const out=Math.sign(mid)||side
    gardens.push({x:(out>0?Math.max(...cross):Math.min(...cross))+out*46,z:-(lo+hi)/2,length:Math.min(260,hi-lo),out})
   }
  }
  if(kind==='P')for(let i=0;i<60;i++){
   const x=Math.min(...cross)+rand()*(Math.max(...cross)-Math.min(...cross)),v=Math.min(...along)+rand()*(Math.max(...along)-Math.min(...along))
   box(root,[white,red,navy,silver,dark][i%5],x,h+1.3,-v,4.4,.9,1.9)
  }
 }
 gardens.sort((a,b)=>b.length-a.length)
 for(const g of gardens.slice(0,3))if(free(g.x,g.z,60,g.length)&&free(g.x,g.z,60,g.length,aprons))garden(root,g.x,g.z,g.length,g.out,rand)
 const length=base?0:big?290:civil?150:46,h=big?15:civil?11:6,depth=civil?44:18
 const tx=X(S+200+depth/2)
 if(!base&&!mapped){
  box(root,stone,tx,h*.18,centre,depth,h*.36,length);box(root,glass,tx,h*.66,centre,depth+.8,h*.62,length-1)
  box(root,roof,tx-side*3,h+.7,centre,depth+12,1.4,length+6)
  for(let u=-length/2+5;u<length/2;u+=9){
   box(root,silver,tx-side*(depth/2+.7),h*.66,centre+u,.5,h*.62,.5)
   if(civil)rod(root,white,[tx-side*(depth/2+7),0,centre+u],[tx-side*(depth/2+7),h,centre+u],.35,.28,6)
  }
  for(let u=-length/2+20;u<length/2-10;u+=40)box(root,steel,tx+side*6,h+2.4,centre+u,11,2,9)
  garden(root,tx+side*(depth/2+40),centre,Math.min(220,length),side,rand)
  board(root,a.name.toLocaleUpperCase('tr-TR')+' HAVALİMANI',tx-side*(depth/2+9.2),h+.9,centre,side>0?-pi/2:pi/2,Math.min(70,length*.8))
 }
 if(civil){
  // Stands either side of the taxi lane, each with its aircraft.
  const n=big?6:a.intl?4:2
  for(let i=0;i<n;i++){
   const along=y+(i%2?-1:1)*(92+Math.floor(i/2)*70),px=berth(88,-along,44,40,36)
   if(px===undefined)continue
   airliner(root,px,-along,side>0?0:pi,i%3===1?navy:red)
   if(big&&!mapped){
    const end=tx-side*depth/2,door_=X(S+104)
    box(root,white,(end+door_)/2,4.4,-along+3.4,Math.abs(end-door_),3,3.2);box(root,steel,door_,2,-along+3.4,1.2,4,1.2)
   }
   servicing(root,px,-along,side>0?1:-1)
  }
 }
 // Floodlight masts along the back of the apron.
 if(civil||base)for(let v=-260;v<=260;v+=104){const fx=X(S+(base?150:138)),fz=-(y+v);if(free(fx,fz,6,6)&&lane(fx,fz)>14)floodlight(root,fx,fz)}
 if(base){
  // Fighters in a line on the military apron.
  for(let i=0;i<8;i++){const z=-(y+(i%2?-1:1)*(70+Math.floor(i/2)*34)),x=berth(92,z,18,14,20);if(x!==undefined)fighter(root,x,z,side>0?pi:0)}
 }
 if(a.joint){
  // The air force side, across the runway from the passenger terminal.
  const Y=v=>-side*(a.pair+v)
  for(let i=0;i<6;i++)fighter(root,Y(215),-(y-150+i*56),side>0?0:pi)
  for(let i=0;i<8;i++)arch(root,olive,Y(380),centre-190+i*52,32,10,34)
  for(let i=0;i<2;i++)arch(root,concrete,Y(390),centre+250+i*66,56,15,48)
  rod(root,white,[Y(330),0,centre-260],[Y(330),16,centre-260],.3,.2,6);box(root,red,Y(330)+4,14,centre-260,8,4.5,.2)
 }
 const towerAt=[X(S+215),centre+(length/2+70)],th=big?38:civil?26:base?24:12
 // The tower moves along until it finds open ground.
 for(let k=0;k<12&&!free(towerAt[0],towerAt[1],34,34);k++)towerAt[1]+=45
 tower(root,towerAt[0],towerAt[1],th)
 if(base){
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){const x=X(S+185+row*78),z=centre-90-i*52;if(free(x,z,38,36))arch(root,olive,x,z,32,10,34)}
  for(let i=0;i<3&&!hangars;i++){const z=centre+165+i*66;if(free(X(S+215),z,52,58))arch(root,concrete,X(S+215),z,56,15,48)}
  for(let i=0;i<3;i++)if(free(X(S+340),centre+i*26,20,20))rod(root,tank,[X(S+340),0,centre+i*26],[X(S+340),11,centre+i*26],9,9,16)
  for(let i=0;i<5;i++)if(free(X(S+330),centre-120-i*44,20,36)){box(root,stone,X(S+330),4,centre-120-i*44,18,8,34);box(root,dark,X(S+330),8.4,centre-120-i*44,19,.8,35)}
 }else{
  for(let i=0;i<(hangars?0:big?3:civil?2:1);i++){const z=centre-length/2-70-i*(civil?66:36);if(free(X(S+215),z,civil?50:24,civil?56:26))arch(root,i%2?white:concrete,X(S+215),z,civil?54:24,civil?15:8,civil?46:22)}
  // Fire station, offices and the car park behind the hall.
  if(free(X(S+205),towerAt[1]+52,26,42)){box(root,stone,X(S+205),4,towerAt[1]+52,24,8,40);for(let i=-2;i<=2;i++)box(root,red,X(S+192.6),2.8,towerAt[1]+52+i*7,.5,5,5.6)}
  const paintwork=[white,red,navy,steel,silver,dark]
  for(let i=0;i<(big?150:civil?60:10);i++){
   const row=Math.floor(i/15),cx=X(S+200+depth+100+row*13),cz=centre+(i%15-7)*6.4
   if(rand()<.2||!free(cx,cz,6,4))continue
   const c=group(root,cx,0,cz)
   box(c,paintwork[Math.floor(rand()*6)],0,.75,0,4.4,.8,1.9);box(c,dark,.2,1.4,0,2.3,.55,1.72)
  }
 }
 return {x:towerAt[0],y:th+16,z:towerAt[1]}
}
