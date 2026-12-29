// The people of the base and of the ship. One body from insan.py: pieces of
// clothing are chosen per person, and the joints are moved here.
import * as T from 'three'
import {link} from './models.js'
let store=null
async function open(){
 const raw=new Response((await fetch(link('insan','.bin'))).body.pipeThrough(new DecompressionStream('gzip')));const data=await raw.arrayBuffer()
 const n=new DataView(data).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));return {head,data,base:4+n}
}
export const people=()=>store??=open().catch(e=>{store=null;throw e})
export const SKIN=[0xc99a78,0xb98763,0xd3a686,0xa87450],HAIR=[0x17120f,0x2a1d15,0x3a2a1e]
const linear=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]}
// outfit: {piece:colour}; `band` paints reflective stripes on the vest.
function dress({head,data,base},outfit,far){
 const list=head.pieces.filter(p=>outfit[p[0]]!=null&&p[far?2:1]);let nv=0,ni=0;for(const p of list){const l=p[far?2:1];nv+=l[1];ni+=l[2]*3}
 const pos=new Float32Array(nv*3),nor=new Int8Array(nv*3),col=new Float32Array(nv*3),bone=new Uint8Array(nv*4),wei=new Uint8Array(nv*4),rough=new Float32Array(nv*2),idx=new Uint16Array(ni);let v=0,i=0
 for(const p of list){
  const [at,n,t]=p[far?2:1];let o=base+at;const take=(C,k)=>{const b=data.slice(o,o+k*C.BYTES_PER_ELEMENT);o+=b.byteLength;return new C(b)}
  const q=take(Int16Array,n*3),m=take(Int8Array,n*3),ao=take(Uint8Array,n),b=take(Uint8Array,n*4),w=take(Uint8Array,n*4),f=take(Uint16Array,t*3)
  nor.set(m,v*3);bone.set(b,v*4);wei.set(w,v*4);for(let k=0;k<f.length;k++)idx[i+k]=f[k]+v
  const c=linear(outfit[p[0]]),name=p[0]
  for(let k=0;k<n;k++){
   const x=q[k*3]/17000,y=q[k*3+1]/17000,z=q[k*3+2]/17000,j=(v+k)*3;pos[j]=x;pos[j+1]=y;pos[j+2]=z
   let r=c,s=name==='goggles'?.12:name==='head'?.62:name==='helmet'||name==='muffs'?.42:name==='boots'?.5:name==='eyes'?.15:.9,e=0;const a=.42+.58*ao[k]/255
   if(name==='head'){if(y<1.607&&y>1.578&&z<-.079&&Math.abs(x)<.024)r=[c[0]*.82,c[1]*.55,c[2]*.52];else if(outfit.beard&&y<1.622&&z<.0&&Math.hypot(x,(y-1.594)*1.6)>.02&&y>1.545)r=[c[0]*.55,c[1]*.52,c[2]*.52];else if(y>1.676&&y<1.691&&z<-.068&&Math.abs(x)>.013)r=[.02,.015,.012]}
   else if(name==='eyes')r=Math.hypot(Math.abs(x)-.0315,y-1.66)<.0066&&z<-.08?[.02,.012,.008]:[.62,.6,.57]
   else if(name==='suit'&&Math.abs(y-1.035)<.021&&Math.abs(x)<.22)r=[c[0]*.35,c[1]*.35,c[2]*.35]
   else if(name==='boots'&&y<.03)r=[.012,.012,.012]
   else if(name==='glow')e=1
   if(name==='suit'&&outfit.camo){const u=Math.sin(x*23+z*9)+Math.sin(y*19-x*11+z*13)+Math.sin(z*31+y*7),g=linear(outfit.camo[u>.9?0:u<-.8?1:2]);if(!(Math.abs(y-1.035)<.021&&Math.abs(x)<.22))r=g}
   col[j]=r[0]*a;col[j+1]=r[1]*a;col[j+2]=r[2]*a;rough[(v+k)*2]=s;rough[(v+k)*2+1]=e
  }
  v+=n;i+=t*3
 }
 const g=new T.BufferGeometry(),set=(n,a,s,z)=>g.setAttribute(n,new T.BufferAttribute(a,s,z))
 set('position',pos,3);set('normal',nor,3,true);set('color',col,3);set('skinIndex',bone,4);set('skinWeight',wei,4,true);set('look',rough,2);g.setIndex(new T.BufferAttribute(idx,1));return g
}
let cloth=null
const fabric=()=>{
 if(cloth)return cloth;cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0})
 cloth.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 look;varying vec2 vLook;varying vec3 vBody;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=look;vBody=position;')
  s.fragmentShader='varying vec2 vLook;varying vec3 vBody;\n'+s.fragmentShader
   // Reflective stripes stay sharp because they are drawn per pixel, on what carries the vest colour.
   .replace('#include <color_fragment>','#include <color_fragment>\nif(vLook.x>.85&&vBody.y>.98&&vBody.y<1.53){float yel=smoothstep(.12,.3,max(diffuseColor.r,diffuseColor.g)-diffuseColor.b);float d=min(abs(vBody.y-1.075),abs(vBody.y-1.185));float w=max(fwidth(vBody.y),.0008);float b=1.-smoothstep(.02-w,.02+w,d);float u=(1.-smoothstep(.017-w,.017+w,abs(abs(vBody.x)-.105)))*step(1.185,vBody.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.6,.61),max(b,u)*yel);}')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vLook.x;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vLook.y*vColor*1.6;')
 }
 return cloth
}
const D=Math.PI/180
// Poses in degrees: [x,y,z] per joint. x swings forward (+), z lifts an arm outward (+) on either side.
const REST={armR:[4,0,-22],armL:[4,0,-22],foreR:[14,0,-4],foreL:[14,0,-4]}
export function person(parts,outfit,{far=false,height=1}={}){
 const bones=parts.head.bones.map(([name,,at])=>Object.assign(new T.Bone(),{name}));parts.head.bones.forEach(([,p,at],i)=>{const q=p<0?[0,0,0]:parts.head.bones[p][2];bones[i].position.set(at[0]-q[0],at[1]-q[1],at[2]-q[2]);if(p>=0)bones[p].add(bones[i])})
 const g=new T.Group(),b=Object.fromEntries(bones.map(o=>[o.name,o])),skeleton=new T.Skeleton(bones)
 const make=l=>{const m=new T.SkinnedMesh(dress(parts,outfit,l),fabric());m.castShadow=!l;m.frustumCulled=false;return m}
 const near=make(far);near.add(bones[0]);near.updateMatrixWorld(true);skeleton.calculateInverses();near.bind(skeleton,new T.Matrix4());g.add(near)
 const small=far?null:make(true);if(small){small.bind(skeleton,new T.Matrix4());small.visible=false;g.add(small)}
 g.scale.setScalar(height);const rest=bones[0].position.clone(),e=new T.Euler(),q=new T.Quaternion(),now={}
 return {g,b,near,small,
  // Moves towards a pose; `k` is how much of the way is made now.
  pose(p,k=1){for(const o of bones){const t=p[o.name]||REST[o.name]||[0,0,0],left=o.name.endsWith('L')?-1:1,c=now[o.name]??=[0,0,0];for(let i=0;i<3;i++)c[i]+=(t[i]-c[i])*k;o.quaternion.setFromEuler(e.set(c[0]*D,c[1]*D*left,c[2]*D*left,'YXZ'))}
   const y=p.y||0;now.y=(now.y||0)+(y-(now.y||0))*k;bones[0].position.y=rest.y+now.y},
  level(d){if(small){small.visible=d>38;near.visible=!small.visible}},
  dispose(){near.geometry.dispose();small?.geometry.dispose();skeleton.dispose()}}
}
// ---- movements: t seconds
const s=Math.sin
export const MOVES={
 stand:t=>({spine:[1+s(t*1.5)*.7,s(t*.31)*4,0],head:[s(t*.43)*5,s(t*.23)*24,0],armR:[4+s(t*.8)*2,0,-22],armL:[4,0,-22],foreR:[16,0,-4],foreL:[16,0,-4],legR:[0,0,3],legL:[0,0,3]}),
 // Come ahead: both forearms beat towards the body above the shoulders.
 come:t=>{const k=.5+.5*s(t*4.2);return {spine:[1,0,0],armR:[62,0,62],armL:[62,0,62],foreR:[34+74*k,0,0],foreL:[34+74*k,0,0],legR:[0,0,5],legL:[0,0,5]}},
 left:t=>{const k=.5+.5*s(t*4.2);return {armR:[0,0,64],foreR:[0,0,0],armL:[62,0,62],foreL:[34+74*k,0,0],head:[0,-14,0],legR:[0,0,5],legL:[0,0,5]}},
 right:t=>{const k=.5+.5*s(t*4.2);return {armL:[0,0,64],foreL:[0,0,0],armR:[62,0,62],foreR:[34+74*k,0,0],head:[0,14,0],legR:[0,0,5],legL:[0,0,5]}},
 // Stop: arms crossed above the head.
 stop:()=>({armR:[24,0,128],armL:[24,0,128],foreR:[20,0,62],foreL:[20,0,62],head:[4,0,0],legR:[0,0,5],legL:[0,0,5]}),
 salute:()=>({armR:[36,0,56],foreR:[128,0,34],handR:[0,0,0],chest:[-3,0,0]}),
 thumbs:t=>({armR:[72+s(t*3)*4,0,4],foreR:[52,0,0],head:[-2,0,0]}),
 kneel:t=>({y:-.44,legR:[88,0,4],shinR:[-88,0,0],legL:[2,0,6],shinL:[-92,0,0],footL:[-40,0,0],spine:[16,0,0],chest:[8+s(t*1.7)*3,0,0],head:[14,s(t*.5)*10,0],armR:[52+s(t*2.6)*9,0,-14],foreR:[42+s(t*2.6)*14,0,0],armL:[48,0,-14],foreL:[52,0,0]}),
 hold:t=>({spine:[7,0,0],armR:[44+s(t*1.2),0,-18],foreR:[40,0,0],armL:[34,0,-20],foreL:[54,0,0],head:[-10,s(t*.4)*8,0],legR:[10,0,4],legL:[-9,0,4]}),
 board:t=>({armL:[30,0,-24],foreL:[82,-24,0],armR:[34,0,-22],foreR:[76+s(t*6)*3*(s(t*.7)>0),30,0],head:[22,0,0],neck:[8,0,0]}),
 crouch:t=>({y:-.33,legR:[78,0,8],shinR:[-104,0,0],footR:[26,0,0],legL:[60,0,8],shinL:[-104,0,0],footL:[42,0,0],spine:[24,0,0],head:[-22,s(t*.6)*12,0],armR:[30,0,-12],foreR:[62,0,0],armL:[30,0,-12],foreL:[62,0,0]}),
 launch:t=>{const k=Math.min(1,Math.max(0,s(t*.9)*1.4));return {y:-.3*k,legR:[74*k,0,6],shinR:[-84*k,0,0],footR:[12*k,0,0],legL:[-22*k,0,4],shinL:[-34*k,0,0],spine:[18*k,0,0],armR:[88,0,10],foreR:[4,0,0],armL:[-24,0,20],foreL:[6,0,0]}},
 walk:(t,v=1.35)=>{const w=t*v*4.4,a=s(w),up=x=>Math.max(0,x);return {y:-.018+.02*Math.cos(2*w),spine:[4,a*4,0],legR:[a*25,0,1],legL:[-a*25,0,1],shinR:[-8-46*up(Math.cos(w)),0,0],shinL:[-8-46*up(-Math.cos(w)),0,0],footR:[a*9,0,0],footL:[-a*9,0,0],armR:[-a*24,0,-24],armL:[a*24,0,-24],foreR:[22+up(-a)*12,0,-4],foreL:[22+up(a)*12,0,-4]}},
 run:t=>{const w=t*11,a=s(w),up=x=>Math.max(0,x);return {y:-.03+.05*Math.cos(2*w),spine:[13,a*7,0],legR:[14+a*46,0,1],legL:[14-a*46,0,1],shinR:[-18-78*up(Math.cos(w)),0,0],shinL:[-18-78*up(-Math.cos(w)),0,0],armR:[-a*46,0,-20],armL:[a*46,0,-20],foreR:[84,0,0],foreL:[84,0,0],head:[-8,0,0]}}
}
// ---- outfits
const CAMO=[0x56604a,0x3b3f2f,0x7d7a5e]
export const OUTFITS={
 marshal:i=>({suit:0x4b5340,vest:0xc6e01c,head:SKIN[i%4],hands:0x20211f,boots:0x141312,eyes:1,hair:HAIR[i%3],cap:0x2f3628,muffs:0x9a1f18,wand:0x1a1a1a,glow:0xff5a10}),
 crew:i=>({suit:0x4b5340,camo:i%2?CAMO:null,vest:i%3?0xc6e01c:null,head:SKIN[(i+1)%4],hands:SKIN[(i+1)%4],boots:0x141312,eyes:1,hair:HAIR[i%3],cap:i%2?0x4c523d:0x2f3628,muffs:i%2?0x23262a:0x9a1f18,beard:0}),
 fuel:i=>({suit:0x3a4650,vest:0xf07a12,head:SKIN[(i+2)%4],hands:0x8a5a2a,boots:0x141312,eyes:1,hair:HAIR[i%3],helmet:0xe8e6df,goggles:0x15181b,frame:0x202224}),
 // Flight deck: the colour tells the job, as on every ship.
 deck:(i,c)=>({suit:0x28313d,vest:c,head:SKIN[i%4],hands:0x23251f,boots:0x141312,eyes:1,helmet:c,goggles:0x2a2420,frame:0x17181a})
}
