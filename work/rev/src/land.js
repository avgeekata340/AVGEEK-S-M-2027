import {clamp,rng,mix} from './geo.js'
import {airports,localPoint} from './airports.js'
const rand=rng(8021),a=Float32Array.from({length:256*256},rand)
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const h=(x,y)=>a[(x&255)+((y&255)<<8)]
export function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j)
 return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)
}
// The following lines also drive the vector navigation chart. No raster basemap.
export const coast=x=>36500+5200*Math.sin(x*.000063)+2350*Math.sin(x*.000131)+1220*Math.sin(x*.000326)
export const river=z=>4350+.19*z+870*Math.sin(.00063*z)+390*Math.sin(.00137*z)-.56*Math.max(0,z-5600)
export const highway=x=>-5340-.109*x+1010*Math.sin(x*.00024)-800*Math.cos(x*.000089)
export function lakeDist(x,z){
 return Math.hypot((x-2270)/.81,(z+12100)/1.24)-3370-530*Math.sin(x*.0013+z*.001)-260*Math.cos(z*.0022-x*.0017)
}
export const water=(x,z)=>z>=coast(x)||Math.abs(x-river(z))<92||lakeDist(x,z)<0
export function fieldMargin(x,z,a){
 const p=localPoint(a,{x,z})
 return Math.max(Math.abs(p.cross)-910,Math.abs(p.along)-a.length/2-1030)
}
export function elevations(){
 function ground(x,z){
  let level=0,edge=1500
  for(const a of airports){
   if(Math.abs(x-a.x)>5600||Math.abs(z-a.z)>5600)continue
   const d=fieldMargin(x,z,a)
   if(d<=0)return a.h
   if(d<edge){level=a.h;edge=d}
  }
  const n=noise(x/3600,z/3600),sea=coast(x)-z
  const low=clamp(21-.00058*z+.00051*x+12*(n-.47)+4*noise(x/770,z/770),3,130)
  let m=0,w=1
  for(let i=0;i<5;i++){
   m+=w*(1-Math.abs(noise(x*(1<<i)/8300+17*i,z*(1<<i)/8300)-.5)*2)**2
   w*=.505
  }
  const foothills=ease((-z-7800+Math.sin(x*.00018)*2300+n*3600)/31700)
  let v=low+foothills*(155+m*1310)
  v=mix(36+low*.16,v,ease((lakeDist(x,z)-300)/1250))
  v=mix(21-.00046*z,v,ease((Math.abs(x-river(z))-130)/860))
  v*=ease((sea-490)/5200)
  return mix(level,v,ease(edge/1340))
 }
 ground.msl=0
 return ground
}
