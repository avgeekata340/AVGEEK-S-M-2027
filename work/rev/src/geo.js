import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const pi=Math.PI,tau=2*pi,rad=pi/180,up=new T.Vector3(0,1,0)
export const V=(...v)=>new T.Vector3(...v)
export const mix=(a,b,t)=>a+(b-a)*t, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export const approach=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-dt*rate))
export function rng(s=712){return ()=> ((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
export function paint(w,h,draw,srgb=true){
 let c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c); t.anisotropy=8
 if(srgb)t.colorSpace=T.SRGBColorSpace
 return t
}
export function poly(c,fill,...v){
 c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
 if(fill){c.fillStyle=fill;c.closePath();c.fill()}else c.stroke()
}
export function blob(col,deep=0){
 return paint(128,128,c=>{let a=c.createRadialGradient(64,64,deep,64,64,64)
 a.addColorStop(0,col);a.addColorStop(.55,col+'69');a.addColorStop(1,col+'00')
 c.fillStyle=a;c.fillRect(0,0,128,128)})
}
export const mat=(color,metalness=.15,roughness=.56,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
export const flat=(color,extra)=>new T.MeshBasicMaterial({color,...extra})
export function place(o,p,x=0,y=0,z=0){o.position.set(x,y,z);p.add(o);return o}
export const group=(p,...xyz)=>place(new T.Group(),p,...xyz)
export function mesh(p,g,m,...xyz){let o=place(new T.Mesh(g,m),p,...xyz);o.castShadow=o.receiveShadow=!m.transparent;return o}
const block=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,28,18)
export function box(p,m,x,y,z,w,h,d){let o=mesh(p,block,m,x,y,z);o.scale.set(w,h,d);return o}
export function bulb(p,m,x,y,z,w,h=w,d=w){let o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
export function rod(p,m,a,b,r,R=r,n=12){
 let v=V(...b).sub(V(...a)),o=mesh(p,new T.CylinderGeometry(R,r,v.length(),n),m)
 o.position.copy(v).multiplyScalar(.5).add(V(...a));o.quaternion.setFromUnitVectors(up,v.normalize());return o
}
export function pipe(p,m,pts,r,seg=32,n=6){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),seg,r,n,false),m)
}
export function grid(rows,cols,func,reverse=false,uvfunc){
 let pos=[],uv=[],idx=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  let a=i/rows,b=j/cols,k=i*(cols+1)+j,l=k+cols+1,v=func(a,b,i,j)
  pos.push(...v);uv.push(...(uvfunc?uvfunc(v,a,b,i,j):[b,1-a]))
  if(i<rows&&j<cols)idx.push(...(reverse?[k,l,k+1,l,l+1,k+1]:[k,k+1,l,l,k+1,l+1]))
 }
 let g=new T.BufferGeometry()
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals();return g
}
// Join only fixed parts in local space. Movable surfaces live outside these groups.
export function batch(p,shadows=true){
 p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert(),byMat=new Map()
 p.traverse(o=>{if(!o.isMesh)return
  let g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
  if(!byMat.has(o.material))byMat.set(o.material,[])
  byMat.get(o.material).push(g)
 })
 p.clear()
 for(let [m,gs] of byMat){let o=mesh(p,mergeGeometries(gs),m);o.castShadow=shadows&&!m.transparent;o.receiveShadow=true}
 return p
}
export function ring(p,m,x,y,z,r,t,axis='z',n=40){
 let o=mesh(p,new T.TorusGeometry(r,t,8,n),m,x,y,z)
 if(axis==='x')o.rotation.y=pi/2
 if(axis==='y')o.rotation.x=pi/2
 return o
}
// How dark it is outside, for lamps: they bloom at night and stay visible far off.
export const dusk={value:0}
const bloom=s=>{s.uniforms.dusk=dusk
 s.vertexShader='uniform float dusk;\n'+s.vertexShader.replace('vec2 alignedPosition','scale*=1.+1.3*dusk;scale+=min(9.,-mvPosition.z*.0052*(.25+dusk));vec2 alignedPosition')
 s.fragmentShader='uniform float dusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float hub=smoothstep(.55,1.,diffuseColor.a/max(.001,opacity));outgoingLight=mix(outgoingLight,vec3(1.),hub*.75);diffuseColor.a*=.8+.5*dusk;\n#include <opaque_fragment>')
}
// Two quick flashes, then dark, like the discharge lamps of real aircraft.
export const flashes=t=>{const p=t%1.35;return p<.06||p>.17&&p<.23}
export function glow(p,x,y,z,color,size,tex,opacity=1){
 let o=place(new T.Sprite(new T.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending,toneMapped:false})),p,x,y,z)
 o.material.onBeforeCompile=bloom;o.material.customProgramCacheKey=()=>'lamp'
 o.scale.set(size,size,1);return o
}
