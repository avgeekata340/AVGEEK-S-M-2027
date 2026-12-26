import {clamp,mix} from './geo.js'
import {airports,localPoint} from './airports.js'
import {foldX,foldZ} from './region.js'
export function fieldMargin(x,z,a){
 const p=localPoint(a,{x,z})
 return Math.max(Math.abs(p.cross)-a.clear[0],Math.abs(p.along)-a.length/2-a.clear[1])
}
// The 100 m Adana grid sits inside the 200 m regional grid.
export function elevations(dem,relief){
 function near(x,z){
  const u=clamp(x*.01+600,0,1199.999),v=clamp(z*.01+500,0,999.999)
  const i=Math.floor(u),j=Math.floor(v),k=j*1201+i
  return mix(mix(dem[k],dem[k+1],u-i),mix(dem[k+1201],dem[k+1202],u-i),v-j)
 }
 function raw(x,z){
  if(!relief)return near(x,z)
  const X=foldX(x),Z=foldZ(z),inner=Math.min(60000-Math.abs(X),50000-Math.abs(Z),z>50000?0:1e9)
  if(inner<=0)return relief(x,z)
  const f=clamp(inner/1800),h=near(X,Z)
  return f>=1?h:mix(relief(x,z),h,f)
 }
 // Hills east of Gazipaşa stay below the glide path along the runway axis.
 function valley(x,z,h){
  for(const a of airports){
   if(!a.valley||Math.abs(x-a.x)>9000||Math.abs(z-a.z)>9000)continue
   const p=localPoint(a,{x,z}),d=p.along-a.length/2,k=Math.abs(p.cross)
   if(d<0||d>7600||k>1150)continue
   const cap=a.h+Math.max(0,d-700)*a.valley
   if(h>cap)return mix(cap,h,Math.max(clamp((k-260)/890)**2,clamp((d-6000)/1600)))
  }
  return h
 }
 function ground(x,z){
  let level=0,edge=Infinity,fade=1
  for(const a of airports){
   if(Math.abs(x-a.x)>5600||Math.abs(z-a.z)>5600)continue
   const d=fieldMargin(x,z,a)
   if(d<=0)return a.h
   if(d<a.clear[2]&&d<edge){level=a.h;edge=d;fade=a.clear[2]}
  }
  if(!dem)return 0
  const h=valley(x,z,raw(x,z))
  if(edge===Infinity)return h
  const f=clamp(edge/fade)
  return mix(level,h,f*f*(3-2*f))
 }
 ground.msl=0
 return ground
}
