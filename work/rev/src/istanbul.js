// The remote apron of Istanbul Airport for the menu: the A350 or the 777 stands there alone, and
// far behind it the long terminal with its vaulted roof and the tulip control tower.
import * as T from 'three'
import {asset} from './world.js'
import {group,mat,mesh,box,rod,paint,rng,batch} from './geo.js'
const FOG=0xbfd0de
export function istanbulApron(touch,redraw,stop){
 const root=new T.Group(),random=rng(23)
 const sky=paint(2048,1024,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h*.5);g.addColorStop(0,'#2d68b2');g.addColorStop(.55,'#74a6d8');g.addColorStop(1,'#cbdae6');c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<1100;i++){const y=h*(.2+.27*random()**.6),r=(14+60*random())*(1.2-y/h),x=w*(random()*.1+Math.floor(random()*11)/11);g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.save();c.translate(0,y);c.scale(1,.36);c.translate(0,-y);c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
  // low wooded hills towards the Black Sea
  for(const [top,col] of [[9,'#a9bccb'],[5,'#8fa59f']]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=4){const t=x/w*Math.PI*2;c.lineTo(x,h*.5+2-top*(.6+.2*Math.sin(4*t+top)+.1*Math.sin(13*t+top)+.04*Math.sin(41*t)))}c.lineTo(w,h);c.fill()}
  c.fillStyle='#93a08d';c.fillRect(0,h*.5+2,w,h/2)
 })
 const dome=new T.Mesh(new T.SphereGeometry(760,48,24),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,toneMapped:false}));root.add(dome)
 const load=(file,rx,ry)=>{const t=new T.TextureLoader().load(asset(file),redraw);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const plane=(w,d,m,x,y,z)=>{const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);const o=mesh(root,g,m,x,y,z);o.castShadow=false;return o}
 plane(1800,1800,mat(0xffffff,0,1,{map:load('grass_ground.webp',180,180)}),0,-.06,0)
 const slab=mat(0xffffff,.02,.9,{map:load('cracked_concrete_02.webp',90,60)});slab.color.setRGB(2.5,2.85,3.3);plane(560,380,slab,0,0,40)
 const S=touch?2048:4096,marks=paint(S,S/2,(c,w,h)=>{
  const X=280,Z=140;c.scale(w/(2*X),h/(2*Z));c.clearRect(0,0,2*X,2*Z);c.translate(X,Z)
  c.strokeStyle='rgba(50,53,56,.42)';c.lineWidth=.12;for(let x=-X;x<=X;x+=7.5){c.beginPath();c.moveTo(x,-Z);c.lineTo(x,Z);c.stroke()}for(let y=-Z;y<Z;y+=7.5){c.beginPath();c.moveTo(-X,y);c.lineTo(X,y);c.stroke()}
  for(let i=0;i<120;i++){c.fillStyle=`rgba(30,30,30,${.02+.04*random()})`;c.beginPath();c.ellipse((random()-.5)*2*X,(random()-.5)*2*Z,.6+2.6*random(),.3+1.2*random(),random()*3,0,7);c.fill()}
  // the taxi centreline ahead of the nose, the lead-in to this stand and its red box
  const line=(col,k,draw)=>{c.strokeStyle=col;c.lineWidth=k;c.beginPath();draw();c.stroke()}
  line('#22252855',.75,()=>{c.moveTo(-X,-72);c.lineTo(X,-72)});line('#e2b322',.3,()=>{c.moveTo(-X,-72);c.lineTo(X,-72)})
  line('#22252855',.75,()=>{c.moveTo(-34,-72);c.quadraticCurveTo(0,-72,0,-44);c.lineTo(0,4)});line('#e2b322',.3,()=>{c.moveTo(-34,-72);c.quadraticCurveTo(0,-72,0,-44);c.lineTo(0,4)})
  line('#e2b322',.3,()=>{c.moveTo(-3.2,stop);c.lineTo(3.2,stop)})
  line('#c23327',.28,()=>c.rect(-38,-40,76,82));line('#f2f2ee',.22,()=>{c.moveTo(-X,54);c.lineTo(X,54);c.moveTo(-X,62);c.lineTo(X,62)})
  c.setLineDash([3,3]);line('#f2f2ee',.18,()=>{c.moveTo(-X,58);c.lineTo(X,58)});c.setLineDash([])
  c.fillStyle='#e2b322';c.font='bold 4.6px sans-serif';c.textAlign='center';c.save();c.translate(9,-32);c.fillText('F12',0,0);c.restore()
 });marks.anisotropy=16
 plane(560,280,mat(0xffffff,.02,.88,{map:marks,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),0,.012,0).receiveShadow=true
 const far=group(root),white=mat(0xe9ebec,.05,.55),grey=mat(0x9aa2a8,.3,.5),steel=mat(0xc4c9cc,.55,.4),dark=mat(0x2b3036,.2,.6)
 // glass front: mullions and a pale reflection of the sky, one picture for the whole length
 const glass=paint(1024,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#9fc0d8');g.addColorStop(.55,'#5f7f97');g.addColorStop(1,'#33454f');c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<64;i++){c.fillStyle=`rgba(${random()<.5?'255,255,255':'10,25,35'},${.05+.09*random()})`;c.fillRect(i*16,Math.floor(random()*8)*32,16,32*(1+Math.floor(random()*3)))}
  c.fillStyle='#e4e8ea';for(let i=0;i<=16;i++)c.fillRect(i*64-3,0,6,h);c.fillStyle='rgba(225,230,233,.75)';for(let i=0;i<=64;i++)c.fillRect(i*16-.7,0,1.4,h);for(let j=0;j<=8;j++)c.fillRect(0,j*32-.9,w,1.8)})
 glass.wrapS=T.RepeatWrapping;glass.repeat.set(7,1);glass.anisotropy=16
 const Z=262,front=new T.Mesh(new T.PlaneGeometry(620,27),new T.MeshStandardMaterial({map:glass,roughness:.22,metalness:.35}));front.position.set(0,17.5,Z-22);front.rotation.y=Math.PI;root.add(front)
 box(far,white,0,2,Z-10,620,4,30);box(far,dark,0,3.4,Z-25.6,616,2.2,.3)
 // the vaulted roof: a row of shallow waves that rise over the front edge
 const N=touch?120:240,rows=5,v=[],ix=[],W=640
 for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){const x=-W/2+W*i/N,t=j/rows,arch=Math.abs(Math.sin(x/38*Math.PI/2+Math.PI/2));v.push(x,30.5+5.4*arch**.8*(1-.35*t)+3*(1-t)*.6,Z-34+110*t)}
 for(let j=0;j<rows;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;ix.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}
 const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(v,3));roof.setIndex(ix);roof.computeVertexNormals();const top=new T.Mesh(roof,mat(0xeef0f1,.1,.5,{side:T.DoubleSide}));root.add(top)
 // the white edge of the roof, and the glass that fills the vaults under it
 const strip=(lo,z,m)=>{const q=[],k=[];for(let i=0;i<=N;i++){const x=v[i*3],y=v[i*3+1];q.push(x,lo(y),z,x,y-.05,z);if(i)k.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setIndex(k);g.computeVertexNormals();root.add(new T.Mesh(g,m))}
 strip(y=>y-1.7,Z-34,new T.MeshStandardMaterial({color:0xf4f5f5,emissive:0x8d9296,emissiveIntensity:.5,roughness:.5,side:T.DoubleSide}));strip(()=>30.8,Z-22.1,new T.MeshStandardMaterial({color:0x8fb0c6,roughness:.25,metalness:.3,side:T.DoubleSide}))
 for(let x=-304;x<=304;x+=38)rod(far,steel,[x,0,Z-31],[x,31,Z-31],.55,.4,10)
 // boarding fingers along the front, with no aircraft at them
 for(let x=-285;x<=285;x+=57){rod(far,steel,[x,0,Z-60],[x,6,Z-60],.5,.5,8);box(far,grey,x,7.2,Z-43,3.4,3.2,36);box(far,white,x-1.2,7.3,Z-62,5,3.7,5.2);box(far,dark,x-1.2,7.3,Z-64.7,4,2.8,.2)}
 // the tulip tower
 const tower=group(root,-205,0,150),body=[[0,7.2],[6,6.1],[18,4.7],[34,4.1],[48,4.5],[58,5.9],[66,8.2],[71,9.3],[73,9.1]].map(([y,r])=>new T.Vector2(r,y)),turned=(p,m)=>{const o=new T.Mesh(new T.LatheGeometry(p,40),m);tower.add(o);return o}
 turned(new T.SplineCurve(body).getPoints(40),mat(0xf0f1f1,.08,.45,{side:T.DoubleSide}));turned([[9.05,72.8],[9.7,78.4]].map(p=>new T.Vector2(...p)),new T.MeshStandardMaterial({color:0x2a4658,roughness:.12,metalness:.5}));turned([[0,81.6],[5,81.2],[9.4,79.6],[10.2,78.6],[9.6,78.3],[0,78.3]].map(p=>new T.Vector2(...p)),mat(0xeceeef,.1,.5,{side:T.DoubleSide}))
 rod(far,steel,[-205,81,150],[-205,95,150],.35,.08,8);box(far,white,-205,3.2,154,52,6.4,26);box(far,dark,-205,3.4,140.9,50,2.4,.2)
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;rod(far,white,[-205+9.1*Math.cos(a),72.8,150+9.1*Math.sin(a)],[-205+9.75*Math.cos(a),78.5,150+9.75*Math.sin(a)],.12,.12,5)}
 // floodlight masts at the edge of the apron
 for(const x of [-190,-95,95,190]){rod(far,steel,[x,0,96],[x,30,96],.45,.2,10);const g=new T.CylinderGeometry(1.7,1.7,.35,18);mesh(far,g,dark,x,30.2,96);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;box(far,steel,x+1.9*Math.cos(a),29.9,96+1.9*Math.sin(a),.7,.5,.7)}}
 batch(far)
 const n=touch?120:320,trees=new T.InstancedMesh(new T.IcosahedronGeometry(1,3),mat(0x56683f,0,1),n),m=new T.Matrix4(),tint=new T.Color(),p=trees.geometry.attributes.position
 for(let i=0;i<p.count;i++){const k=.78+.34*Math.abs(Math.sin(p.getX(i)*9+p.getY(i)*7)*Math.cos(p.getZ(i)*8));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}trees.geometry.computeVertexNormals()
 for(let i=0;i<n;i++){const h=3+4*random(),s=i%3;m.makeScale(h*.7,h,h*.7).setPosition(s===0?-310-40*random():s===1?310+40*random():-420+840*random(),h*.7,s===2?-270-60*random():-260+480*random());trees.setMatrixAt(i,m);trees.setColorAt(i,tint.setScalar(.75+.5*random()))}root.add(trees)
 return {root,dome,fog:new T.Fog(FOG,330,1150)}
}
