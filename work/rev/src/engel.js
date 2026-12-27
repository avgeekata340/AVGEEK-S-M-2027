// What stands on the ground and can be flown into: houses, towers, mosques,
// stadiums, airport buildings and suspension bridges. Everything answers one
// question, hit(x,y,z), and does its work only when somebody is low and near.
import * as T from 'three'
import {V} from './geo.js'
const clear=2.6,near=2200
// Tallest point over every square of a site, rasterised from its own meshes a
// little at a time, so that a low pass never waits for it.
export function relief(parts,{x,z,r,cell=3,surface}){
 const n=Math.ceil(2*r/cell),x0=x-r,z0=z-r
 let data=null,job=null,done=false
 const m=new T.Matrix4(),one=new T.Matrix4(),base=new T.Matrix4(),a=V(),b=V(),c=V()
 function mark(px,py,pz){
  const i=Math.floor((px-x0)/cell),j=Math.floor((pz-z0)/cell);if(i<0||j<0||i>=n||j>=n)return
  const k=j*n+i;if(py>data[k])data[k]=py
 }
 function edge(p,q){
  const s=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/cell*1.4))
  for(let k=0;k<=s;k++){const t=k/s;mark(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,p.z+(q.z-p.z)*t)}
 }
 function triangle(){
  edge(a,b);edge(b,c);edge(c,a)
  const wide=Math.max(a.x,b.x,c.x)-Math.min(a.x,b.x,c.x),deep=Math.max(a.z,b.z,c.z)-Math.min(a.z,b.z,c.z)
  if(wide<cell*1.5&&deep<cell*1.5)return
  const area=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);if(Math.abs(area)<.5)return
  const i0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-x0)/cell)),i1=Math.min(n-1,Math.floor((Math.max(a.x,b.x,c.x)-x0)/cell))
  const j0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-z0)/cell)),j1=Math.min(n-1,Math.floor((Math.max(a.z,b.z,c.z)-z0)/cell))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const px=x0+(i+.5)*cell-a.x,pz=z0+(j+.5)*cell-a.z,u=(px*(c.z-a.z)-(c.x-a.x)*pz)/area,v=((b.x-a.x)*pz-px*(b.z-a.z))/area
   if(u>=0&&v>=0&&u+v<=1){const y=a.y+u*(b.y-a.y)+v*(c.y-a.y),k=j*n+i;if(y>data[k])data[k]=y}
  }
 }
 function* draw(){
  data=new Float32Array(n*n).fill(-1e4);let count=0
  for(const part of parts()){
   // The whole scene slides under the camera: take that shift out again.
   let top=part;while(top.parent)top=top.parent
   const list=[];part.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position&&!o.userData.thin)list.push(o)})
   for(const o of list){
    const p=o.geometry.attributes.position,q=o.geometry.index,total=q?q.count:p.count,copies=o.isInstancedMesh?o.count:1
    o.updateWorldMatrix(true,false);base.copy(top.matrixWorld).invert().multiply(o.matrixWorld)
    for(let e=0;e<copies;e++){
     m.copy(base);if(o.isInstancedMesh){o.getMatrixAt(e,one);m.multiply(one)}
     for(let k=0;k<total;k+=3){
      a.fromBufferAttribute(p,q?q.getX(k):k).applyMatrix4(m);b.fromBufferAttribute(p,q?q.getX(k+1):k+1).applyMatrix4(m);c.fromBufferAttribute(p,q?q.getX(k+2):k+2).applyMatrix4(m)
      triangle();if(++count%900===0)yield
     }
    }
   }
  }
 }
 return {x,z,r,
  step(all){if(done)return;job??=draw();const until=performance.now()+2;do{if(job.next().done){done=true;job=null}}while(!done&&(all||performance.now()<until))},
  get ready(){return done},
  top(px,pz){if(!done)return -1e4;const i=Math.floor((px-x0)/cell),j=Math.floor((pz-z0)/cell);return i<0||j<0||i>=n||j>=n?-1e4:data[j*n+i]},
  hit(px,py,pz){const h=this.top(px,pz);return h>py&&h>surface(px,pz)+clear}}
}
// Boxes turned about the vertical axis: [x,z,width,depth,base,height,cos,sin].
export function boxes(list){
 const size=40,grid=new Map()
 for(const b of list){
  const r=Math.hypot(b[2],b[3])/2
  for(let i=Math.floor((b[0]-r)/size);i<=Math.floor((b[0]+r)/size);i++)for(let j=Math.floor((b[1]-r)/size);j<=Math.floor((b[1]+r)/size);j++){
   const k=i*4096+j;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(b)
  }
 }
 return (x,y,z)=>{
  const l=grid.get(Math.floor(x/size)*4096+Math.floor(z/size));if(!l)return false
  for(const [bx,bz,w,d,y0,h,c,s] of l){
   const dx=x-bx,dz=z-bz;if(y<y0+h&&Math.abs(dx*c+dz*s)<w/2&&Math.abs(dz*c-dx*s)<d/2)return true
  }
  return false
 }
}
// The aircraft against all of it: nose, tail, belly and both wing tips.
export function obstacles(t){
 const fields=new Set(),tests=new Set(),last=V(),p=V(),q=V();let armed=false,shapes=null,span=0
 const hit=(x,y,z)=>{
  for(const f of fields)if(Math.abs(x-f.x)<f.r&&Math.abs(z-f.z)<f.r&&f.hit(x,y,z))return true
  for(const f of tests)if(f(x,y,z))return true
  return false
 }
 function points(wing){
  if(span!==wing){span=wing;shapes=[V(0,-.6,-6.5),V(0,-.6,6),V(-wing,0,2.4),V(wing,0,2.4),V(0,-1,0)]}
  return shapes
 }
 return {hit,add:f=>fields.add(f),drop:f=>fields.delete(f),test(f){tests.add(f);return ()=>tests.delete(f)},
  // Finish whatever is around a place at once: used by the tests.
  prime(x,z){for(const f of fields)if(Math.hypot(f.x-x,f.z-z)<f.r+near)f.step(true)},
  update(f,wing=5){
   if(f.agl>420){last.copy(f.pos);armed=true;return false}
   for(const o of fields)if(!o.ready&&Math.abs(f.pos.x-o.x)<o.r+near&&Math.abs(f.pos.z-o.z)<o.r+near){o.step();break}
   const move=p.subVectors(f.pos,last).length(),steps=move>400||move<.01?1:Math.min(12,Math.ceil(move/3));let found=false
   for(let k=steps-1;k>=0&&!found;k--)for(const s of points(wing)){
    q.copy(s).applyQuaternion(f.att).add(f.pos).addScaledVector(p,-k/steps);q.y+=f.onGround?1.5:0
    if(hit(q.x,q.y,q.z)){found=true;break}
   }
   last.copy(f.pos)
   // An aircraft that starts between buildings is free until it has left them.
   if(!armed){armed=!found;return false}
   return found&&f.speed>3
  },
  reset(f){last.copy(f.pos);armed=false}}
}
