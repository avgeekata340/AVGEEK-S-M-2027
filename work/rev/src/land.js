import {clamp,mix} from './geo.js'
import {airports,localPoint} from './airports.js'
export function fieldMargin(x,z,a){
 const p=localPoint(a,{x,z})
 return Math.max(Math.abs(p.cross)-930,Math.abs(p.along)-a.length/2-1030)
}
export function elevations(dem){
 function ground(x,z){
  let level=0,edge=1200
  for(const a of airports){
   if(Math.abs(x-a.x)>5600||Math.abs(z-a.z)>5600)continue
   const d=fieldMargin(x,z,a)
   if(d<=0)return a.h
   if(d<edge){level=a.h;edge=d}
  }
  if(!dem)return 0
  const u=clamp(x*.01+600,0,1199.999),v=clamp(z*.01+500,0,999.999)
  const i=Math.floor(u),j=Math.floor(v),k=j*1201+i
  const h=mix(mix(dem[k],dem[k+1],u-i),mix(dem[k+1201],dem[k+1202],u-i),v-j)
  const f=clamp(edge/1200)
  return mix(level,h,f*f*(3-2*f))
 }
 ground.msl=0
 return ground
}
