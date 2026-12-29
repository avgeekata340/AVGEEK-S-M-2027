// The SOLOTÜRK display at Konya: stands, crowd, jury and big screen beside the
// runway. The player flies seven figures for the jury, or stands among the people
// and watches the whole programme being flown.
import * as T from 'three'
import {V,clamp,group,mat,mesh,box,rod,paint,batch,rng} from './geo.js'
import {people,person,OUTFITS,SKIN,HAIR} from './insan.js'
import {thin} from './incelt.js'
import {airports} from './airports.js'
import {kts} from './flight.js'
const deg=Math.PI/180,field=airports.find(a=>a.code==='LTAN')
// Across and along the field: where the crowd stands, and the line that is flown.
const CROWD=178,LINE=-50,MID=-450
const lerp=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k)
// ---- the programme for the aircraft that is watched -------------------------------
// Straight lines, arcs and rolls put one after the other; every figure ends exactly
// on the line it began on, so nothing has to be corrected in between.
export function programme(){
 const out=[],pos=V(0,130,1900),q=new T.Quaternion(),fwd=V(),turn=new T.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);let state={v:195,aoa:.05,gear:0,smoke:true,burn:0,name:''}
 const put=g=>out.push({p:pos.clone(),q:q.clone(),g,...state}),go=d=>pos.addScaledVector(fwd.set(0,0,-1).applyQuaternion(q),d)
 const set=o=>state={...state,...o}
 const line=(len,roll=0)=>{const n=Math.max(1,Math.round(len/5)),from=q.clone();for(let i=1;i<=n;i++){go(len/n);q.copy(from).multiply(turn.setFromAxisAngle(Z,-roll*deg*soft(i/n)));put(Math.abs(fwd.y)<.5?1:.2)}}
 const pull=(a,R)=>{const n=Math.max(2,Math.round(Math.abs(a)*deg*R/5)),d=a*deg/n;for(let i=0;i<n;i++){q.multiply(turn.setFromAxisAngle(X,d/2));go(Math.abs(d)*R);q.multiply(turn.setFromAxisAngle(X,d/2));put(1+state.v**2/R/9.81*Math.sign(a))}}
 const circle=(a,R)=>{const n=Math.round(Math.abs(a)*deg*R/5),d=-a*deg/n;for(let i=0;i<n;i++){q.premultiply(turn.setFromAxisAngle(Y,d/2));go(Math.abs(d)*R);q.premultiply(turn.setFromAxisAngle(Y,d/2));put(state.v**2/R/9.81)}}
 const to=z=>line(Math.abs(pos.z-z)) // fly level to a place on the line
 const back=()=>{set({name:'',burn:1});pull(225,450);set({burn:.2});line(280);line(330,180);line(290);pull(45,450);set({burn:0})}
 put(1);set({name:'Bıçak geçişi'});to(600);line(170,90);line(860);line(170,-90);to(-1950);back()
 set({name:'Takla',burn:1});to(0);pull(360,450);set({burn:.4});to(1950);back()
 set({name:'Dört noktalı tono'});to(420);for(let i=0;i<4;i++){line(80,90);line(130)}to(-1950);back()
 set({name:'360 derece tur',burn:1});to(0);line(150,79);circle(360,520);line(150,-79);set({burn:0});to(3050);back()
 set({name:'Yavaş geçiş',v:86,aoa:.34,gear:1});to(-900);set({v:195,aoa:.05,gear:0,burn:1});to(-1950);back()
 set({name:'Ters geçiş',burn:0});to(-350);line(170,180);line(420);line(170,180);to(1950);back()
 set({name:'Dikey veda',burn:1});to(150);pull(90,450);line(420);set({flare:true});line(1300,720);set({flare:false});line(400);pull(90,420);line(900)
 // Speed follows height, and changes no faster than an aircraft can.
 let t=0,v=195;for(let i=0;i<out.length;i++){const o=out[i],d=i?o.p.distanceTo(out[i-1].p):0;let want=o.v>100?Math.sqrt(Math.max(105**2,o.v**2-11*(o.p.y-130))):o.v;const dt=d/v;v+=clamp(want-v,-11*dt,14*dt);t+=dt;o.t=t;o.speed=v}
 return out
}
// ---- what the jury wants to see: seven figures, each judged on its own ----------------
const cut=x=>clamp(x,0,10)
export const FIGURES=[
 {name:'Selamlama geçişi',how:'Seyircinin önünden düz ve alçak geç, 100 metre civarı',judge:(m,o)=>o.crossed?cut(10-Math.abs(o.h-100)/28-Math.abs(o.roll)/9-Math.abs(o.c)/140):null},
 {name:'Tono',how:'Merkezde kendi ekseninde tam bir tur at, irtifa kaybetme',judge(m,o,dt){
  if(Math.abs(o.dr)>55){m.on??={h:o.h,s:o.s,sum:0};m.rest=0}else if(m.on&&(m.rest=(m.rest||0)+dt)>.9)m.on=null
  if(!m.on)return null;m.on.sum+=o.dr*dt;return Math.abs(m.on.sum)>335&&Math.abs(o.roll)<25?cut(10-Math.abs(o.h-m.on.h)/22-Math.abs(o.s)/450):null}},
 {name:'Takla',how:'Tam gaz, burnu çek ve bırakma; başladığın yerden çık',judge(m,o,dt){
  if(o.dp>7){m.on??={h:o.h,s:o.s,sum:0,head:o.head};m.rest=0}else if(m.on&&(m.rest=(m.rest||0)+dt)>1.6)m.on=null
  if(!m.on)return null;m.on.sum+=o.dp*dt;return m.on.sum>330&&Math.abs(o.pitch)<22&&Math.abs(o.roll)<60?cut(10-Math.abs(o.h-m.on.h)/42-Math.abs(((o.head-m.on.head+540)%360)-180)/7-Math.abs(m.on.s)/600):null}},
 {name:'360 derece tur',how:'Yan yat, irtifayı koruyarak tam bir daire çiz',judge(m,o,dt){
  if(Math.abs(o.roll)>48&&Math.abs(o.roll)<115){m.on??={sum:0,lo:o.h,hi:o.h,t:0};m.rest=0}else if(m.on&&(m.rest=(m.rest||0)+dt)>1.2)m.on=null
  if(!m.on)return null;const k=m.on;k.sum+=o.dh;k.t+=dt;k.lo=Math.min(k.lo,o.h);k.hi=Math.max(k.hi,o.h);return Math.abs(k.sum)>350?cut(10.5-(k.hi-k.lo)/38-Math.max(0,k.t-18)/4):null}},
 {name:'Bıçak uçuşu',how:'Uçağı 90 derece yatır ve dört saniye öyle tut',judge(m,o,dt){
  const e=Math.abs(Math.abs(o.roll)-90);if(e<20){m.on??={h:o.h,t:0,e:0};m.on.t+=dt;m.on.e+=e*dt}else m.on=null
  return m.on?.t>4?cut(10-Math.abs(o.h-m.on.h)/20-m.on.e/m.on.t/4):null}},
 {name:'Yavaş geçiş',how:'İniş takımı açık, seyircinin önünden olabildiğince yavaş geç',judge:(m,o)=>o.crossed?cut(10-Math.max(0,o.kt-140)/9-Math.abs(o.roll)/9-Math.max(0,Math.abs(o.h-150)-60)/30-(o.gear?0:3)):null},
 {name:'Dikey veda',how:'Merkezde burnu göğe dik, 1.500 metreyi geçene kadar tırman',judge(m,o,dt){
  if(o.pitch>62){m.on??={s:o.s,h:o.h,e:0,t:0};m.on.t+=dt;m.on.e+=(90-o.pitch)*dt}else if(m.on&&o.pitch<45)m.on=null
  return m.on&&o.h>1500&&m.on.h<900?cut(10-m.on.e/m.on.t/3-Math.abs(m.on.s)/420):null}}
]
export function airshow({scene,f,el,audio,touch,speak,notify}){
 const eye=el('showEye'),q=new T.Quaternion(),was=new T.Quaternion(),e=V(),nose=V(),random=rng(17)
 let root=null,crowd=[],screen=null,on=null,watching=false,look=V(),zoom=30,cheer=0,time=0,track=null,at=0,fig=0,marks=[],memo={},left=0,last=null,line='',hold=0,started=false,shout=0
 const base=()=>f.surface(field.x,field.z),world=(c,h,s,v)=>v.set(field.x-field.dz*c+field.dx*s,ground+h,field.z+field.dx*c+field.dz*s);let ground=0
 const local=p=>{const x=p.x-field.x,z=p.z-field.z;return {c:-field.dz*x+field.dx*z,s:field.dx*x+field.dz*z-MID}}
 const title=(c,t,x,y,size,col='#fff',width)=>{c.fillStyle=col;c.font='900 '+size+'px Mont,Montserrat,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y,width)}
 const flag=()=>paint(384,256,(c,w,h)=>{c.fillStyle='#d3121f';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.beginPath();c.arc(.5*h,.5*h,.25*h,0,7);c.fill();c.fillStyle='#d3121f';c.beginPath();c.arc(.5625*h,.5*h,.2*h,0,7);c.fill();c.fillStyle='#fff';c.beginPath();for(let i=0;i<10;i++){const a=Math.PI+i*Math.PI/5,r=(i%2?.0478:.125)*h;c.lineTo(.82*h+Math.cos(a)*r,.5*h+Math.sin(a)*r)}c.fill()})
 // One figure of the crowd, its joints set once and then frozen into a plain mesh.
 function freeze(parts,outfit,pose,trousers){
  const p=person(parts,outfit,{far:true});p.pose(pose);p.g.updateMatrixWorld(true);const m=p.near,g=new T.BufferGeometry(),n=m.geometry.attributes.position.count,pos=new Float32Array(n*3),col=m.geometry.attributes.color.array.slice(),old=m.geometry.attributes.position,suit=new T.Color(outfit.suit),legs=new T.Color(trousers)
  m.skeleton.update();for(let i=0;i<n;i++){e.fromBufferAttribute(old,i);const y=e.y,x=Math.abs(e.x);m.applyBoneTransform(i,e);e.toArray(pos,i*3)
   const c=[col[i*3],col[i*3+1],col[i*3+2]],k=c[1]/Math.max(.002,suit.g);if(y<1.03&&y>.09&&x<.3&&Math.abs(c[0]/k-suit.r)<.03+suit.r*.1){col[i*3]=legs.r*k;col[i*3+1]=legs.g*k;col[i*3+2]=legs.b*k}}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(m.geometry.index.clone());g.computeVertexNormals();const less=thin(g,touch?.075:.05);if(less)g.setIndex(less);p.dispose();return g
 }
 const POSES=[
  {head:[-16,6,0],armR:[4,0,-22],armL:[4,0,-22],foreR:[16,0,-4],foreL:[16,0,-4]},
  {head:[-20,-10,0],armR:[118,0,6],foreR:[12,0,0],armL:[6,0,-20],foreL:[18,0,0],spine:[-4,0,0]}, // points at it
  {head:[-14,0,0],armR:[74,0,-4],foreR:[58,-16,0],armL:[74,0,-4],foreL:[58,-16,0]}, // films it
  {head:[-18,14,0],armR:[36,0,56],foreR:[128,0,34],armL:[4,0,-22]}, // shades the eyes
  {head:[-18,0,0],armR:[158,0,14],armL:[158,0,14],foreR:[8,0,0],foreL:[8,0,0]}, // both arms up
  {head:[-12,-6,0],armR:[56,0,-14],foreR:[62,-30,0],armL:[56,0,-14],foreL:[62,-30,0]} // claps
 ]
 function build(){
  ground=base();root=group(scene);root.position.set(field.x-field.dz*0+field.dx*MID,ground,field.z+field.dx*0+field.dz*MID);root.rotation.y=-Math.atan2(field.dx,-field.dz)
  const stuff=group(root),white=mat(0xe9e9e4,.02,.7),steel=mat(0xa5abae,.6,.42),dark=mat(0x1c1f22,.15,.75),red=mat(0xb81a22,.05,.65),deck=mat(0x6c7074,.2,.8),grass=mat(0x8f8c80,0,.95)
  // trodden ground under the feet of the crowd
  const g=new T.PlaneGeometry(62,350);g.rotateX(-Math.PI/2);const mat_=mesh(root,g,grass,CROWD+27,.04,0);mat_.receiveShadow=true;mat_.castShadow=false
  // barrier with cloth: the name in full on every panel
  const cloth=paint(1024,96,(c,w,h)=>{c.fillStyle='#101215';c.fillRect(0,0,w,h);c.fillStyle='#c8161f';c.fillRect(0,h-10,w,10);title(c,'SOLOTÜRK',w*.25,h*.47,52);title(c,'TÜRK HAVA KUVVETLERİ',w*.7,h*.47,42,'#fff',w*.5)}),sign=mat(0xffffff,0,.8,{map:cloth,side:T.DoubleSide})
  const n=touch?14:20;for(let i=0;i<n;i++){const z=(i-(n-1)/2)*16;for(const s of [1,-1]){const o=mesh(root,new T.PlaneGeometry(15.7,1.05),sign,CROWD+s*.03,.62,z);o.rotation.y=s*Math.PI/2;o.castShadow=false}rod(stuff,steel,[CROWD,0,z-8],[CROWD,1.22,z-8],.03,.03,8);rod(stuff,steel,[CROWD,1.2,z-8],[CROWD,1.2,z+8],.025,.025,8)}
  rod(stuff,steel,[CROWD,0,n*8],[CROWD,1.22,n*8],.03,.03,8)
  // stand with six steps behind the crowd, open below, stairs at both ends
  for(let r=0;r<6;r++){const x=CROWD+26+r*1.1,y=.5+r*.46;box(stuff,deck,x,y,0,1.1,.09,46);box(stuff,white,x+.32,y+.42,0,.42,.07,45.4);for(const z of [-22.9,-11.5,0,11.5,22.9])rod(stuff,steel,[x,0,z],[x,y,z],.035,.035,6);for(let z=-21;z<=21;z+=3)box(stuff,steel,x+.32,y+.21,z,.06,.4,.06)}
  for(const z of [-23,23]){rod(stuff,steel,[CROWD+25.5,1.5,z],[CROWD+32.2,4,z],.03,.03,8);rod(stuff,steel,[CROWD+32.2,2.8,z],[CROWD+32.2,4,z],.03,.03,8)}rod(stuff,steel,[CROWD+32.2,4,-23],[CROWD+32.2,4,23],.03,.03,8)
  // roof of the stand on masts
  for(const z of [-23,-7.6,7.6,23]){rod(stuff,steel,[CROWD+32.9,0,z],[CROWD+32.9,6.6,z],.11,.09,12);rod(stuff,steel,[CROWD+32.9,6.5,z],[CROWD+24.2,7.4,z],.07,.05,10)}
  {const o=box(stuff,white,CROWD+28.5,7.06,0,9.6,.12,48);o.rotation.z=-.103}
  // white tents, the one of the jury in front with its own table
  const tent=(x,z,w)=>{for(const a of [-1,1])for(const b of [-1,1])rod(stuff,steel,[x+a*w/2,0,z+b*w/2],[x+a*w/2,2.5,z+b*w/2],.035,.035,8);const c=new T.ConeGeometry(w*.735,1.7,4,1);c.rotateY(Math.PI/4);mesh(stuff,c,white,x,3.33,z);for(const [dx,dz,a,b] of [[0,-w/2,w,.03],[0,w/2,w,.03],[-w/2,0,.03,w],[w/2,0,.03,w]])box(stuff,white,x+dx,2.42,z+dz,a,.3,b)}
  for(let i=0;i<8;i++)tent(CROWD+46,(i-3.5)*13+(i<4?-22:22),5.6);tent(CROWD+6.5,34,6)
  box(stuff,dark,CROWD+4.6,.74,34,.8,.06,4.6);for(const z of [32,36])box(stuff,dark,CROWD+4.6,.36,z,.6,.72,.06)
  const jury=paint(512,96,(c,w,h)=>{c.fillStyle='#c8161f';c.fillRect(0,0,w,h);title(c,'JÜRİ',w/2,h*.53,64)});for(const [x,a] of [[CROWD+4.18,-1],[CROWD+3.46,-1]]){const o=mesh(root,new T.PlaneGeometry(x>CROWD+4?4.4:3.4,x>CROWD+4?.62:.5),mat(0xffffff,0,.8,{map:jury,side:T.DoubleSide}),x,x>CROWD+4?.36:2.92,34);o.rotation.y=-Math.PI/2;o.castShadow=false}
  // loudspeaker towers and flags
  for(const z of [-96,-48,58,104]){for(const a of [-.3,.3])for(const b of [-.3,.3])rod(stuff,steel,[CROWD+1.6+a,0,z+b],[CROWD+1.6+a,6,z+b],.03,.03,6);for(let y=.8;y<6;y+=1.05)for(const a of [-.3,.3])rod(stuff,steel,[CROWD+1.6+a,y,z-.3],[CROWD+1.6+a,y+.9,z+.3],.016,.016,5);for(let i=0;i<4;i++)box(stuff,dark,CROWD+1.7,5.6-i*.52,z,.62,.48,.95)}
  const tr=mat(0xffffff,0,.85,{map:flag(),side:T.DoubleSide});for(let i=0;i<(touch?7:13);i++){const z=(i-(touch?3:6))*24+6;rod(stuff,steel,[CROWD+38,0,z],[CROWD+38,11,z],.06,.035,10);const g=new T.PlaneGeometry(2.7,1.8,10,4),p=g.attributes.position;for(let k=0;k<p.count;k++){const u=(p.getX(k)+1.35)/2.7;p.setZ(k,Math.sin(u*6.5+i)*.2*u)}g.computeVertexNormals();g.rotateY(-Math.PI/2);mesh(root,g,tr,CROWD+38,9.9,z+1.4)}
  // the big screen stands beyond the barrier, facing the people
  const S=paint(1024,576,()=>{});S.anisotropy=8;screen={map:S,c:S.image.getContext('2d')};const sx=CROWD-24,sz=46
  box(stuff,dark,sx-.42,5.2,sz,.55,6.2,10.8);{const o=mesh(root,new T.PlaneGeometry(10.2,5.74),new T.MeshBasicMaterial({map:S,toneMapped:false}),sx-.12,5.2,sz);o.rotation.y=Math.PI/2;o.castShadow=false}
  box(stuff,steel,sx-1.1,1.1,sz,2.6,.5,9);for(const z of [-3.4,3.4]){for(const a of [-1.8,-.4]){const g=new T.CylinderGeometry(.48,.48,.3,22);g.rotateX(Math.PI/2);mesh(stuff,g,dark,sx+a,.48,sz+z)}box(stuff,steel,sx-.7,1.6,sz+z,.3,1,.3)}
  batch(stuff)
  show();return people().then(parts=>{if(!root)return
   const shirts=[0xc3c7ca,0x7d1f24,0x27406b,0x2f5b3c,0xd8b24a,0x1f2226,0x8a5a3a,0x5d7f9c,0xe4ddd0,0xb8562c,0x4b3a5e,0x8c9299],pants=[0x1b2430,0x2b2c2f,0x4a4438,0x23344f],k=touch?6:12,want=touch?150:470,rows=[],spots=[]
   for(let i=0;i<want*.62;i++){const row=Math.floor(random()**1.5*9);spots.push([CROWD+1.1+row*1.15+random()*.5,0,(random()-.5)*(touch?110:230)])}
   for(let r=0;r<6;r++)for(let z=-21.5;z<21.5;z+=touch?2.4:1.15)if(random()<.8&&spots.length<want)spots.push([CROWD+25.85+r*1.1,.545+r*.46,z+random()*.4])
   const free=spots.filter(([x,y,z])=>!(x<CROWD+10.4&&z>29.6&&z<38.4)&&![-96,-48,58,104].some(t=>x<CROWD+2.6&&Math.abs(z-t)<.9)&&!(Math.abs(x-CROWD-9)<1.6&&Math.abs(z)<1.1))
   const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
   for(let i=0;i<k;i++){const outfit={...OUTFITS.crew(1),camo:null,vest:null,muffs:null,suit:shirts[i%12],cap:i%3===1?shirts[(i*5+3)%12]:null,hair:HAIR[i%3],head:SKIN[i%4],hands:SKIN[i%4]};rows.push({g:freeze(parts,outfit,POSES[i%6],pants[i%4]),list:[]})}
   for(const s of free)rows[Math.floor(random()*k)].list.push(s)
   const m=new T.Matrix4(),o=new T.Object3D();for(const r of rows){const c=new T.InstancedMesh(r.g,cloth,r.list.length);c.castShadow=!touch;c.receiveShadow=true;c.frustumCulled=false;r.list=r.list.map(([x,y,z])=>{o.position.set(x,y,z);o.rotation.y=Math.PI/2+(random()-.5)*.9;o.scale.setScalar(y===0&&random()<.13?.66:.94+.12*random());o.updateMatrix();return {m:o.matrix.clone(),y,p:random()*6}});r.list.forEach((s,i)=>c.setMatrixAt(i,s.m));root.add(c);crowd.push({c,list:r.list})}
   // the three of the jury behind their table
   for(const [i,z] of [32.4,34,35.6].entries()){const p=person(parts,{...OUTFITS.crew(0),camo:null,vest:null,muffs:null,cap:null,suit:[0x1d2a44,0x22262b,0x1d2a44][i]},{});p.pose(i===1?{head:[-14,0,0],armR:[40,0,-16],foreR:[66,0,0],armL:[40,0,-16],foreL:[66,0,0]}:POSES[i?3:0]);p.g.position.set(CROWD+6,0,z);p.g.rotation.y=Math.PI/2;root.add(p.g)}
  }).catch(e=>console.error(e))
 }
 // ---- screen and sound ------------------------------------------------------------
 function show(){if(!screen)return;const {c,map}=screen,w=1024,h=576;c.fillStyle='#0b0d10';c.fillRect(0,0,w,h);c.fillStyle='#c8161f';c.fillRect(0,0,w,10);c.fillRect(0,h-10,w,10);title(c,'SOLOTÜRK',w/2,70,64)
  if(on==='izle'){title(c,line||'GÖSTERİ BAŞLIYOR',w/2,h*.52,line.length>13?84:104,'#fff',w-80);title(c,'KONYA HAVACILIK GÜNÜ',w/2,h-70,40,'#cfd4d8')}
  else{title(c,marks.length>=FIGURES.length?'TOPLAM':FIGURES[Math.min(fig,FIGURES.length-1)].name.toLocaleUpperCase('tr-TR'),w/2,170,62,'#cfd4d8',w-80)
   const l=marks.at(-1);if(l){l.jury.forEach((v,i)=>{const x=w/2+(i-1)*230;c.fillStyle='#1b2026';c.fillRect(x-95,240,190,150);title(c,v.toFixed(1).replace('.',','),x,318,88)});title(c,l.name+' · Toplam '+total().toFixed(1).replace('.',','),w/2,h-80,42,'#fff',w-60)}else title(c,'BAŞARILAR',w/2,320,110)}
  map.needsUpdate=true}
 function noise(k){ // the crowd: a rush of voices that swells and dies away
  const x=audio.context;if(!x||audio.muted||x.state!=='running')return;const near=clamp(1-f.pos.distanceTo(world(CROWD,0,MID,e))/2600,watching?.8:.12,1),len=3.4+2*k,b=x.createBuffer(1,Math.floor(x.sampleRate*len),x.sampleRate),d=b.getChannelData(0);let a=0
  for(let i=0;i<d.length;i++){const t=i/x.sampleRate,env=Math.min(1,t*2.2)*Math.max(0,1-t/len)**.8;a+=(Math.random()*2-1-a)*.32;d[i]=a*env*(.72+.28*Math.sin(t*21+Math.sin(t*7)*2))+(Math.random()<.004?(Math.random()-.5)*env*.9:0)}
  const s=x.createBufferSource(),w=x.createBiquadFilter(),g=x.createGain();s.buffer=b;w.type='bandpass';w.frequency.value=1150;w.Q.value=.55;g.gain.value=1.1*k*near;s.connect(w);w.connect(g);g.connect(x.destination);s.start()}
 const applaud=k=>{cheer=Math.max(cheer,3.6*k);noise(k)}
 const total=()=>marks.reduce((a,m)=>a+m.mark,0)
 // ---- both ways of taking part ------------------------------------------------------
 function begin(kind){
  end();on=kind;ground=base();if(!root)build();root.visible=true;marks=[];fig=0;memo={};left=100;last=null;line='';hold=0;time=0;started=false;look.set(0,0,0);watching=kind==='izle'
  if(kind==='izle'){track??=programme();at=0;f.script=play;f.gear=0;f.gearDown=false}
  eye.hidden=false;show();button()
 }
 function end(){if(!on)return;on=null;f.script=null;watching=false;button();eye.hidden=true;if(root)root.visible=false}
 const button=()=>{document.body.classList.toggle("crowd",!!on&&watching);const t=watching?'Uçağa dön':'Seyirci gözü';if(eye.textContent!==t)eye.textContent=t;eye.setAttribute('aria-pressed',String(watching))}
 eye.onclick=()=>{watching=!watching;look.set(0,0,0);button()}
 // The watched aircraft: carried along the programme instead of flown.
 const turn=new T.Quaternion()
 function play(dt){
  const L=track;while(at<L.length-2&&L[at+1].t<time)at++;const a=L[at],b=L[at+1],k=clamp((time-a.t)/Math.max(1e-4,b.t-a.t));time+=dt
  turn.setFromAxisAngle(V(0,1,0),-Math.atan2(field.dx,-field.dz));e.copy(a.p).lerp(b.p,k);world(LINE+e.x,e.y,MID-e.z,f.pos);f.frame.copy(turn).multiply(q.copy(a.q).slerp(b.q,k)).normalize()
  const v=lerp(a.speed,b.speed,k);f.aoa+=(a.aoa+clamp(a.g*.012,-.04,.12)-f.aoa)*Math.min(1,dt*2.4);f.vel.set(0,0,-v).applyQuaternion(f.frame);f.speed=v;f.ias=v*.95;f.mach=v/335;f.vertical=f.vel.y;f.agl=e.y;f.onGround=false;f.hasFlown=true
  f.nz+=(a.g-f.nz)*Math.min(1,dt*4);f.power=f.spool=.8;f.burner+=(a.burn-f.burner)*Math.min(1,dt*3);f.gearDown=!!a.gear;f.gear=clamp(f.gear+(a.gear?dt:-dt)*.31);f.stick=clamp((a.g-1)/8,-1,1);f.smoke=a.smoke;f.orient()
  const ch=a.name;if(ch!==line){if(line&&!ch)applaud(.8);line=ch;show();if(ch)speak('Sırada '+ch+'.')}
  if(a.flare&&(shout-=dt)<=0){shout=.38;drop()}
 }
 let drop=()=>{}
 function update(dt){
  if(!on)return null
  if(cheer>0||crowd.moved){cheer-=dt;crowd.moved=cheer>0;const m=new T.Matrix4();for(const {c,list} of crowd){for(const [i,s] of list.entries()){m.copy(s.m);if(cheer>0)m.elements[13]+=Math.max(0,Math.sin(f.time*8.5+s.p))*.17*Math.min(1,cheer);c.setMatrixAt(i,m)}c.instanceMatrix.needsUpdate=true}}
  if(on==='izle'){if(at>=track.length-2&&(hold+=dt)>2){applaud(1);return {won:true,why:'Seyirciler ayakta alkışlıyor'}}return null}
  // The jury watches the player.
  const p=local(f.pos),o={h:f.agl,s:p.s,c:p.c-LINE,roll:f.roll/deg,pitch:f.pitch/deg,head:f.heading,kt:f.ias*kts,gear:f.gearDown,crossed:false,dr:0,dp:0,dh:0}
  if(last){was.copy(last.att).invert().multiply(f.att);const s=was.w<0?-1:1;o.dp=2*was.x*s/dt/deg;o.dr=2*was.z*s/dt/deg;o.dh=((f.heading-last.head+540)%360)-180;o.crossed=Math.abs(o.c)<420&&Math.sign(last.s)!==Math.sign(o.s)&&Math.abs(o.s)<200}
  last={att:f.att.clone(),head:f.heading,s:o.s}
  if(!started){if(Math.abs(o.s)<2600)started=true;else return null}
  if(p.c>CROWD-70&&f.agl<450&&Math.abs(o.s)<500&&(shout-=dt)<=0){shout=6;memo.minus=(memo.minus||0)+1.5;notify('Seyircinin üstüne gelme · Puan kırılır')}
  left-=dt;let mark=FIGURES[fig].judge(memo,o,dt);if(mark===null&&left<=0)mark=0
  if(mark!==null){
   mark=cut(mark-(memo.minus||0));const jury=[-.5,0,.5].map(d=>Math.round(cut(mark+(mark>0?d*Math.random()*1.6:0))*2)/2),sum=Math.round(jury.reduce((a,b)=>a+b)/3*10)/10,name=FIGURES[fig].name;marks.push({name,jury,mark:sum});notify(name+' · Jüri '+jury.map(v=>v.toFixed(1).replace('.',',')).join('  '));speak(name+'. '+String(sum).replace('.',',')+' puan.');if(sum>4)applaud(sum/10)
   fig++;memo={};left=100;show();if(fig>=FIGURES.length){const t=Math.round(total()*10/7);return {won:true,score:t,why:'Jüri puanın '+t+' / 100'+(t>=85?' · Mükemmel':t>=65?' · Çok iyi':t>=40?' · İyi':'')}}
  }
  return null
 }
 function text(){if(on==='izle')return line?'Şimdi · '+line:'SOLOTÜRK gösterisi';if(!started)return 'Seyircinin önüne gel · Merkeze '+Math.max(0,Math.round(Math.abs(local(f.pos).s)/100)/10).toString().replace('.',',')+' km';const F=FIGURES[fig];return F?(fig+1)+'/'+FIGURES.length+' '+F.name+' · '+F.how+' · '+Math.ceil(left)+' sn':''}
 // From among the people, a little behind the front rows, with the eyes on the aircraft.
 function camera(cam,dt){
  if(!on||!watching||!root)return false
  world(CROWD+9,1.72,MID,cam.position);nose.copy(f.pos).addScaledVector(f.vel,.12);nose.y=Math.max(nose.y,ground+4);if(!look.lengthSq())look.copy(nose);else look.lerp(nose,1-Math.exp(-Math.max(dt,.001)*7))
  const d=cam.position.distanceTo(f.pos),want=clamp(2*Math.atan(27/d)/deg,8,cam.aspect<1?62:46);zoom+=(want-zoom)*(1-Math.exp(-Math.max(dt,.001)*1.6));if(cam.parent)e.copy(look).add(cam.parent.position);else e.copy(look)
  cam.up.set(0,1,0);cam.near=.2;cam.lookAt(e);cam.fov=zoom;cam.updateProjectionMatrix();return true
 }
 const middle=V()
 return {begin,end,update,text,camera,get goal(){return on==='gosteri'?{pos:world(LINE,150,MID,middle)}:null},get on(){return on},get watching(){return !!on&&watching},get marks(){return marks},set flares(fn){drop=fn},get root(){return root},
  start(){ground=base();const v=205;world(LINE,320,MID-3600,f.pos);f.vel.set(field.dx*v,0,field.dz*v);return v}}
}
