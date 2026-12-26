// Open country between Adana, Alanya Gazipaşa and Konya, in 5 km cells.
// Beyond the surveyed area the land repeats by reflection and the south is sea.
import {clamp,mix} from './geo.js'
export const west=-330000,east=60000,north=-170000,south=120000,cell=5000,nx=78,nz=58
const span=east-west,band=150000
export const core=(x,z)=>Math.abs(x)<60000&&Math.abs(z)<50000
const wrap=(v,n)=>v-n*Math.floor(v/n)
export function foldX(x){
 if(x>=west&&x<=east)return x
 const u=wrap(x-west,2*span)
 return west+(u>span?2*span-u:u)
}
// Reflect northwards inside a strip that holds no coast.
export function foldZ(z){
 if(z>=north)return Math.min(z,south)
 const u=wrap(north-z,2*band)
 return north+(u>band?2*band-u:u)
}
export async function unpack(response){
 if(!response.ok)throw Error(response.url)
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export function heights(buf){
 const d=new Int16Array(buf),W=1951,H=1451,h=new Uint16Array(W*H)
 for(let j=0,k=0;j<H;j++)for(let i=0,v=0;i<W;i++,k++){v=i?v+d[k]:d[k];h[k]=v}
 return (x,z)=>{
  if(z>=south)return 0
  const u=clamp((foldX(x)-west)*.005,0,W-1.001),v=clamp((foldZ(z)-north)*.005,0,H-1.001)
  const i=Math.floor(u),j=Math.floor(v),k=j*W+i
  return mix(mix(h[k],h[k+1],u-i),mix(h[k+W],h[k+W+1],u-i),v-j)
 }
}
// Offsets for nx × nz cells, then the bodies.
export function cells(buf){
 const n=nx*nz,head=new Uint32Array(buf,0,n+1),start=4*(n+1)
 return id=>id<0?null:buf.slice(start+head[id],start+head[id+1])
}
// Which surveyed cell fills a world cell, and whether it is mirrored.
export const surveyed=(x,z)=>x>west&&x<east&&z>north&&z<south
export function origin(i,j){
 const x=(i+.5)*cell,z=(j+.5)*cell,far=!surveyed(x,z)
 return {id:far?-1:Math.floor((z-north)/cell)*nx+Math.floor((x-west)/cell),X:x,Z:z,core:core(x,z),far,fx:1,fz:1}
}
