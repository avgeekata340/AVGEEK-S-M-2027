import * as T from 'three'
// Triangle lists that can be cut along an outline drawn in plan view (x, z). Doors
// come out of the aircraft's own skin, so a closed door is flush by construction.
export class Soup{
 constructor(){this.v=[]}
 // Cells of a grid of points; normals come from the whole grid, so parts of it still blend.
 grid(rows,keep=()=>true){
  const n=rows[0].length,P=[],idx=[]
  for(const row of rows)for(const p of row)P.push(...p)
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n;idx.push(a,c,b,b,c,c+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(idx);g.computeVertexNormals()
  const q=g.attributes.normal.array
  // The first and last columns meet on the centreline.
  if(Math.hypot(...rows[1][0].map((v,k)=>v-rows[1][n-1][k]))<1e-6)for(let j=0;j<rows.length;j++){
   const a=3*j*n,b=a+3*(n-1),m=[0,1,2].map(k=>q[a+k]+q[b+k]),l=Math.hypot(...m)||1
   for(let k=0;k<3;k++)q[a+k]=q[b+k]=m[k]/l
  }
  for(let c=0;c<idx.length;c+=6){
   const cell=c/6;if(!keep(Math.floor(cell/(n-1)),cell%(n-1)))continue
   for(let k=0;k<6;k++){const i=3*idx[c+k];this.v.push([P[i],P[i+1],P[i+2],q[i],q[i+1],q[i+2]])}
  }
  return this
 }
 geometry(offset=0,flip=false,origin=[0,0,0]){
  const pos=[],nor=[],s=flip?-1:1
  for(let i=0;i<this.v.length;i+=3)for(const k of flip?[0,2,1]:[0,1,2]){
   const v=this.v[i+k];for(let d=0;d<3;d++){pos.push(v[d]+v[d+3]*offset-origin[d]);nor.push(v[d+3]*s)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g
 }
}
// Signed distance to a closed outline, positive inside.
function inside(poly,x,z){
 let d=1e9,s=-1
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [ax,az]=poly[i],[bx,bz]=poly[j],ex=bx-ax,ez=bz-az,wx=x-ax,wz=z-az
  const t=Math.min(1,Math.max(0,(wx*ex+wz*ez)/(ex*ex+ez*ez||1)));d=Math.min(d,(wx-ex*t)**2+(wz-ez*t)**2)
  if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)s=-s
 }
 return s*Math.sqrt(d)
}
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
// Takes the outline out of the skin. Returns the piece and its edge, pairs of points in order.
// Whether an edge is halved depends on that edge alone, so neighbours always agree and no pinholes open.
export function cut(skin,poly,fine=.018){
 const piece=new Soup(),rest=[],rim=[],xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),at=v=>inside(poly,v[0],v[2])
 const half=(a,b)=>a.map((v,i)=>(v+b[i])/2)
 const cross=(a,b,p,q)=>p<q?blend(a,b,p/(p-q)):blend(b,a,q/(q-p))
 const halved=(a,b)=>{
  const l=Math.hypot(a[0]-b[0],a[2]-b[2]);if(l<fine)return null
  const m=half(a,b);if(m[0]<x0-l||m[0]>x1+l||m[2]<z0-l||m[2]>z1+l)return null
  return Math.abs(at(m))<=l*.5001?m:null
 }
 const split=(a,b,c)=>{
  const p=halved(a,b),q=halved(b,c),r=halved(c,a),n=!!p+!!q+!!r
  if(n===3){split(a,p,r);split(p,b,q);split(r,q,c);split(p,q,r);return}
  if(n===2){const [A,B,C,P,Q]=!r?[a,b,c,p,q]:!p?[b,c,a,q,r]:[c,a,b,r,p];split(P,B,Q);split(A,P,Q);split(A,Q,C);return}
  if(n===1){const [A,B,C,P]=p?[a,b,c,p]:q?[b,c,a,q]:[c,a,b,r];split(A,P,C);split(P,B,C);return}
  const T3=[a,b,c],D=T3.map(at),k3=D.filter(v=>v>0).length
  if(!k3){rest.push(a,b,c);return}
  if(k3===3){piece.v.push(a,b,c);return}
  const k=D.findIndex(v=>k3===1?v>0:v<=0),[k1,k2]=[(k+1)%3,(k+2)%3],A=T3[k],B=T3[k1],C=T3[k2]
  const u=cross(A,B,D[k],D[k1]),w=cross(A,C,D[k],D[k2]),one=k3===1?piece.v:rest,two=k3===1?rest:piece.v
  one.push(A,u,w);two.push(u,B,C,u,C,w);rim.push(u,w)
 }
 const v=skin.v
 for(let i=0;i<v.length;i+=3){
  const a=v[i],b=v[i+1],c=v[i+2]
  const X=[a[0],b[0],c[0]],Z=[a[2],b[2],c[2]],lx=Math.min(...X),hx=Math.max(...X),lz=Math.min(...Z),hz=Math.max(...Z),far=hx-lx+hz-lz
  if(hx<x0-far||lx>x1+far||hz<z0-far||lz>z1+far)rest.push(a,b,c)
  else split(a,b,c)
 }
 skin.v=rest;return {piece,rim}
}
// A thin line lying on the skin, from pairs of points that carry normals.
export function ribbon(rim,width,lift=.002){
 const pos=[],nor=[],t=new T.Vector3(),n=new T.Vector3(),b=new T.Vector3()
 for(let i=0;i<rim.length;i+=2){
  const p=rim[i],q=rim[i+1];n.set(p[3],p[4],p[5]);b.crossVectors(n,t.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]))
  if(b.lengthSq()<1e-12)continue
  b.setLength(width/2)
  const c=[[p,1],[p,-1],[q,1],[q,1],[p,-1],[q,-1]]
  for(const [v,s] of c){pos.push(v[0]+v[3]*lift+s*b.x,v[1]+v[4]*lift+s*b.y,v[2]+v[5]*lift+s*b.z);nor.push(v[3],v[4],v[5])}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g
}
export const polyline=pts=>pts.slice(1).flatMap((p,i)=>[pts[i],p])
// Saw teeth between two points, the way radar-shy panels end.
export function teeth([ax,az],[bx,bz],count,size){
 const l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l,out=[]
 for(let i=0;i<=count*2;i++){const t=i/(count*2),k=i%2?size:0;out.push([ax+(bx-ax)*t+nx*k,az+(bz-az)*t+nz*k])}
 return out
}
