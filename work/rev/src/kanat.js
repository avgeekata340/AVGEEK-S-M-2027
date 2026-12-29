// A wing tip that has been shot away: the outer part disappears, torn skin and
// spars stay at the edge and the lost piece tumbles off behind the aircraft.
import * as T from 'three'
import {V,rng} from './geo.js'
const SHARE=.6 // of the half span stays
export function tornWing({scene,root,wing,renderer,surface,dust}){
 const plane2=new T.Plane(),plane=new T.Plane(),planes=[plane],normal=new T.Matrix3(),n=V(),at=V(),q=new T.Quaternion(),e=new T.Euler()
 let side=0,edge=null,touched=[],lost=null
 const metal=new T.MeshStandardMaterial({color:0x2a2826,roughness:.82,metalness:.35,side:T.DoubleSide}),spar=new T.MeshStandardMaterial({color:0x8d8a80,roughness:.6,metalness:.5,side:T.DoubleSide})
 const cutX=()=>wing.root[0]+(wing.tip[0]-wing.root[0])*SHARE
 // Where the wing is cut: leading and trailing edge and height at that span.
 const section=()=>{const k=SHARE,mix=i=>wing.root[i]+(wing.tip[i]-wing.root[i])*k;return [mix(1),mix(2),mix(3)]}
 const visible=o=>{for(let q=o;q&&q!==root;q=q.parent)if(!q.visible)return false;return true}
 // The real skin at the cut, measured from the triangles that cross it.
 function measure(s){
  const x0=s*cutX(),back=root.matrixWorld.clone().invert(),m=new T.Matrix4(),a=V(),b=V(),c=V(),[lead,tail,mid]=section(),N=22,high=new Array(N).fill(-1e9),low=new Array(N).fill(1e9)
  root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.position||o.material.transparent)return
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const bs=o.geometry.boundingSphere;a.copy(bs.center).applyMatrix4(m.multiplyMatrices(back,o.matrixWorld));if((a.x-x0)*s<-bs.radius*1.1)return
   const p=o.geometry.attributes.position,i=o.geometry.index,total=i?i.count:p.count,far=[],shown=visible(o)
   for(let k=0;k<total;k+=3){
    const v=[a,b,c].map((w,j)=>w.fromBufferAttribute(p,i?i.getX(k+j):k+j).applyMatrix4(m))
    if(shown&&Math.max((a.x-x0)*s,(b.x-x0)*s,(c.x-x0)*s)>.01)far.push(i?i.getX(k):k,i?i.getX(k+1):k+1,i?i.getX(k+2):k+2)
    for(let j=0;j<3;j++){const u=v[j],w=v[(j+1)%3];if((u.x-x0)*(w.x-x0)>=0)continue;const t=(x0-u.x)/(w.x-u.x),z=u.z+(w.z-u.z)*t,y=u.y+(w.y-u.y)*t,g=Math.floor((z-lead)/(tail-lead)*N);if(g<0||g>=N||Math.abs(y-mid)>.42)continue;high[g]=Math.max(high[g],y);low[g]=Math.min(low[g],y)}
   }
   if(far.length&&loose.length<60){const g=new T.BufferGeometry();for(const [n,v] of Object.entries(o.geometry.attributes))g.setAttribute(n,v);g.setIndex(far);const mat=[o.material].flat()[0].clone();mat.side=T.DoubleSide;mat.clippingPlanes=[plane2];mat.clipShadows=true;loose.push({g,mat,m:m.clone()})}
  })
  const out=[];for(let g=0;g<N;g++)if(high[g]>-1e8)out.push([lead+(tail-lead)*(g+.5)/N,Math.max(high[g],low[g]+.025),low[g]])
  return out.length>3?out:[0,.25,.5,.75,1].map(k=>[lead+(tail-lead)*k,mid+.05,mid-.05])
 }
 function tear(s){
  if(side)return;side=s;root.updateWorldMatrix(true,true)
  const cut=measure(s),x0=s*cutX(),r=rng(77),pos=[],pos2=[],tri=(l,...p)=>l.push(...p.flat())
  for(let k=1;k<cut.length;k++){
   const [z0,h0,l0]=cut[k-1],[z1,h1,l1]=cut[k]
   // The section behind the skin is dark, with a bright spar here and there.
   tri(pos,[x0-s*.03,h0,z0],[x0-s*.03,h1,z1],[x0-s*.03,l0,z0]);tri(pos,[x0-s*.03,l0,z0],[x0-s*.03,h1,z1],[x0-s*.03,l1,z1])
   for(const [a0,a1,up] of [[h0,h1,1],[l0,l1,-1]]){
    const long=(.03+.13*r()+(r()>.86?.2:0))*s,bend=up*(.01+.07*r()*r()),z=z0+(z1-z0)*(.1+.8*r())
    tri(pos,[x0-s*.06,a0+up*.006,z0],[x0-s*.06,a1+up*.006,z1],[x0+long,(a0+a1)/2+bend,z])
    tri(pos,[x0-s*.35*r()-s*.05,a0+up*.008,z0],[x0-s*.02,a1+up*.008,z1],[x0-s*.02,a0+up*.008,z0])
   }
   if(k%4===2)for(const y of [h0-.012,l0+.012]){const l=x0+s*(.15+.45*r()),z=z0,w=.035;tri(pos2,[x0-s*.1,y,z],[l,y-.03,z],[l,y-.03,z+w]);tri(pos2,[x0-s*.1,y,z],[l,y-.03,z+w],[x0-s*.1,y,z+w])}
  }
  edge=new T.Group();for(const [p,mat] of [[pos,metal],[pos2,spar]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const o=new T.Mesh(g,mat);o.castShadow=true;edge.add(o)}
  renderer.localClippingEnabled=true
  const seen=new Set();root.traverse(o=>{if(!o.isMesh&&!o.isSprite&&!o.isLine)return;for(const m of [o.material].flat())if(m&&!seen.has(m)&&!m.isShaderMaterial){seen.add(m);m.clippingPlanes=planes;m.clipShadows=true;m.needsUpdate=true;touched.push(m)}})
  root.add(edge)
  // The part that has gone is the real wing tip, with its own paint.
  const o=new T.Group(),inner=new T.Group(),[lead,tail,mid]=section(),centre=at.set(s*(cutX()+wing.tip[0])/2,mid,(lead+tail)/2).clone();inner.position.copy(centre).negate();o.add(inner)
  for(const p of loose){const m=new T.Mesh(p.g,p.mat);m.matrixAutoUpdate=false;m.matrix.copy(p.m);m.frustumCulled=false;m.castShadow=true;inner.add(m)}
  const ragged=edge.clone();ragged.scale.x=-1;ragged.position.x=2*x0;inner.add(ragged)
  o.position.copy(centre).applyQuaternion(root.quaternion).add(root.position);o.quaternion.copy(root.quaternion);scene.add(o)
  lost={o,t:0,vel:null,side:s,down:0}
 }
 const loose=[]
 function gone(){if(!lost)return;scene.remove(lost.o);for(const p of loose){for(const n of Object.keys(p.g.attributes))p.g.deleteAttribute(n);p.g.dispose();p.mat.dispose()}loose.length=0;lost=null}
 function mend(){
  gone()
  if(!side)return;side=0;edge.removeFromParent();for(const o of edge.children)o.geometry.dispose();edge=null
  for(const m of touched){m.clippingPlanes=null;m.needsUpdate=true}touched=[];renderer.localClippingEnabled=false
 }
 return {tear,mend,get side(){return side},update(dt,harm,vel){
  const want=harm?.torn||0;if(want!==side){mend();if(want)tear(want)}
  if(lost){
   // Air stops it quickly, then it flutters down like a leaf of metal.
   lost.t+=dt
   if(!lost.down){
    lost.vel??=vel.clone().add(at.set(lost.side*7,6,0).applyQuaternion(root.quaternion));lost.vel.multiplyScalar(Math.exp(-dt*.75));lost.vel.y-=9.8*dt
    lost.o.position.addScaledVector(lost.vel,dt);lost.o.quaternion.multiply(q.setFromEuler(e.set(dt*4.2,dt*1.7,dt*6*lost.side)))
    const p=lost.o.position,g=surface(p.x,p.z);if(p.y<g+.15){p.y=g+.12;lost.down=lost.t;lost.o.rotation.set(.06,lost.o.rotation.y,.05);dust?.(p)}
   }else if(lost.t-lost.down>25)gone()
   if(lost&&lost.t>150)gone()
   if(lost){const o=lost.o;o.updateMatrixWorld(true);plane2.setFromNormalAndCoplanarPoint(n.set(lost.side,0,0),at.set(lost.side*cutX(),0,0)).applyMatrix4(o.children[0].matrixWorld)}
  }
 },
 // Called after the aircraft has taken its place for this frame.
 place(){if(!side)return;root.updateWorldMatrix(true,false);n.set(-side,0,0);at.set(side*cutX(),0,0);plane.setFromNormalAndCoplanarPoint(n,at).applyMatrix4(root.matrixWorld,normal.getNormalMatrix(root.matrixWorld))
  // The torn edge itself is not cut.
  }}
}
