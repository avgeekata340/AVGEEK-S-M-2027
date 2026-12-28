// Aircraft carry far more triangles than a screen can show from a few steps
// away. Corners closer together than a pixel are joined into one, so the
// picture stays the same while the graphics card does a fraction of the work.
// The full mesh stays in geometry.index; a shorter list is lent for one draw.
import * as T from 'three'
const at=new T.Vector3(),half=new T.Vector3(),size=new T.Vector2()
let table=new Int32Array(1<<12),stamp=new Int32Array(1<<12),round=0
// Join the corners in each cell of c metres that also share facing and paint.
export function thin(g,c,shape=false){
 const p=g.attributes.position,n=!shape&&g.attributes.normal,uv=!shape&&g.attributes.uv,col=!shape&&g.attributes.color,q=g.index,total=q?q.count:p.count,N=p.count
 if(g.groups.length||g.morphAttributes.position||g.drawRange.count!==Infinity)return null
 let bits=12;while(1<<bits<N*2)bits++
 if(table.length<1<<bits){table=new Int32Array(1<<bits);stamp=new Int32Array(1<<bits);round=0}
 round++
 const mask=(1<<bits)-1,to=new Int32Array(N),K=new Int32Array(N*(shape?1:2)),X=new Int32Array(N),Y=new Int32Array(N),Z=new Int32Array(N)
 for(let i=0;i<N;i++){
  const x=X[i]=Math.floor(p.getX(i)/c),y=Y[i]=Math.floor(p.getY(i)/c),z=Z[i]=Math.floor(p.getZ(i)/c)
  let a=0,b=0
  if(n)a=(Math.round(n.getX(i)*2)+2)*25+(Math.round(n.getY(i)*2)+2)*5+Math.round(n.getZ(i)*2)+2
  if(uv)b=(Math.floor(uv.getX(i)*96)&1023)|(Math.floor(uv.getY(i)*96)&1023)<<10
  if(col)a|=(Math.round(col.getX(i)*15)*256+Math.round(col.getY(i)*15)*16+Math.round(col.getZ(i)*15))<<7
  if(!shape){K[i*2]=a;K[i*2+1]=b}
  let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^Math.imul(a,2654435761)^Math.imul(b,1597334677));h=(h^h>>>15)&mask
  for(;;h=h+1&mask){
   if(stamp[h]!==round){stamp[h]=round;table[h]=i;to[i]=i;break}
   const k=table[h];if(X[k]===x&&Y[k]===y&&Z[k]===z&&(shape||K[k*2]===a&&K[k*2+1]===b)){to[i]=k;break}
  }
 }
 const out=new (N>65535?Uint32Array:Uint16Array)(total);let m=0
 for(let i=0;i<total;i+=3){
  const a=to[q?q.getX(i):i],b=to[q?q.getX(i+1):i+1],d=to[q?q.getX(i+2):i+2]
  if(a!==b&&b!==d&&a!==d){out[m++]=a;out[m++]=b;out[m++]=d}
 }
 return m<total*.8?new T.BufferAttribute(out.slice(0,m),1):null
}
// px: how many screen pixels a joined corner may move. shadow: one shadow texel in metres.
export const detail={px:.7,shadow:.035}
const cells=[.008,.018,.034,.07],queue=[],shelf=new Map()
let eye=null,frame=-1,buffer=1
// kind: aircraft built alike share their lists.
export function refine(root,kind){
 root.updateWorldMatrix(true,true)
 const known=new Map();let place=0
 root.traverse(o=>{
  const g=o.geometry
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!g.attributes.position||Object.hasOwn(o,'onBeforeRender'))return
  const total=(g.index?g.index.count:g.attributes.position.count)/3,k=o.matrixWorld.getMaxScaleOnAxis()||1
  if(!g.boundingSphere)g.computeBoundingSphere()
  if(o.castShadow&&!o.userData.folded&&g.boundingSphere.radius*k<.045)o.castShadow=false
  if(total<260)return
  let e=known.get(g)
  if(!e){
   const id=[kind,place++,total,g.attributes.position.count].join(),old=shelf.get(id)
   known.set(g,e=old?{...old,base:g.index}:{g,k,base:g.index,main:[],shade:[]})
   if(!old){
    shelf.set(id,e)
    for(let i=0;i<cells.length;i++)queue.push([e,i,false])
    for(let i=0;i<cells.length&&cells[i]<.05;i++)queue.push([e,i,true])
   }
  }
  // Bolts and spokes crowded into a wheel or a nozzle: finer than anyone can follow.
  const crowd=total/(g.boundingSphere.radius*k)**2>12000?2.2:1
  let kept=null
  o.onBeforeRender=(r,scene,cam)=>{
   kept=g.index
   if(eye!==cam||frame!==r.info.render.frame){eye=cam;frame=r.info.render.frame;r.getDrawingBufferSize(size);buffer=size.y*cam.projectionMatrix.elements[5]*.5}
   at.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld)
   const far=at.distanceTo(half.setFromMatrixPosition(cam.matrixWorld))-g.boundingSphere.radius*k,limit=crowd*detail.px*Math.max(.4,far)/buffer
   for(let i=cells.length-1;i>=0;i--)if(cells[i]<=limit&&e.main[i]!==undefined){if(e.main[i]&&(kept===e.base||e.main[i].count<kept.count))g.index=e.main[i];break}
  }
  o.onAfterRender=()=>{g.index=kept}
  if(o.castShadow){
   o.onBeforeShadow=()=>{kept=g.index;for(let i=cells.length-1;i>=0;i--)if(cells[i]<=detail.shadow&&e.shade[i]!==undefined){if(e.shade[i])g.index=e.shade[i];break}}
   o.onAfterShadow=()=>{g.index=kept}
  }
 })
}
// The lists are made between frames, a few milliseconds at a time.
export function prepare(ms=3){
 const until=performance.now()+ms
 while(queue.length&&performance.now()<until){
  const [e,i,shape]=queue.shift(),list=shape?e.shade:e.main,q=e.g.index
  const low=e.g.userData.low;e.g.index=low||q
  // Where a coarser cell saves nothing more, the finer list stays.
  list[i]=thin(e.g,cells[i]/e.k,shape)||(i?list[i-1]:null)||(shape&&low)||null
  e.g.index=q
 }
 return queue.length
}
