import {clamp,mix} from './geo.js'
import {localPoint,fieldsNear,inYard} from './airports.js'
import {west,east,north,south} from './region.js'
export function fieldMargin(x,z,a){
 const p=localPoint(a,{x,z})
 return Math.max(Math.abs(p.cross)-a.clear[0],Math.abs(p.along)-a.length/2-a.clear[1])
}
// The 100 m Adana grid sits inside the 200 m regional grid.
export function elevations(dem,relief,country){
 function near(x,z){
  const u=clamp(x*.01+600,0,1199.999),v=clamp(z*.01+500,0,999.999)
  const i=Math.floor(u),j=Math.floor(v),k=j*1201+i
  return mix(mix(dem[k],dem[k+1],u-i),mix(dem[k+1201],dem[k+1202],u-i),v-j)
 }
 function raw(x,z){
  if(!relief)return near(x,z)
  // Survey around Adana, Konya and Gazipaşa; the country grid beyond it.
  const edge=country?Math.min(x-west,east-x,z-north,south-z):1e9
  if(edge<=0)return country(x,z)
  const inner=Math.min(60000-Math.abs(x),50000-Math.abs(z))
  let h
  if(inner<=0)h=relief(x,z)
  else{const f=clamp(inner/1800),d=near(x,z);h=f>=1?d:mix(relief(x,z),d,f)}
  return edge>=6000?h:mix(country(x,z),h,edge/6000)
 }
 // Hills east of Gazipaşa stay below the glide path along the runway axis.
 function valley(x,z,h){
  for(const a of fieldsNear(x,z)){
   if(!a.valley||Math.abs(x-a.x)>9000||Math.abs(z-a.z)>9000)continue
   const p=localPoint(a,{x,z}),d=(a.both?Math.abs(p.along):p.along)-a.length/2,k=Math.abs(p.cross)
   if(d<0||d>7600||k>1150)continue
   const cap=a.h+Math.max(0,d-700)*a.valley
   if(h>cap)return mix(cap,h,Math.max(clamp((k-260)/890)**2,clamp((d-6000)/1600)))
  }
  return h
 }
 function ground(x,z){
  let level=0,edge=Infinity,fade=1,flat=null,close=Infinity
  for(const a of fieldsNear(x,z)){
   if(Math.abs(x-a.x)>5600||Math.abs(z-a.z)>5600)continue
   const d=fieldMargin(x,z,a)
   if(d<=0){
    const p=localPoint(a,{x,z}),q=Math.hypot(Math.max(0,Math.abs(p.cross)-a.pair-60),Math.max(0,Math.abs(p.along)-a.length/2-150))
    if(q<close){close=q;flat=a.h}
    continue
   }
   if(d<a.clear[2]&&d<edge){level=a.h;edge=d;fade=a.clear[2]}
  }
  if(flat!==null)return flat
  if(!dem)return 0
  let h=valley(x,z,raw(x,z))
  if(h>1.4&&x<-718000&&x>-720500&&z<-163400&&z>-166000&&inYard(x,z,60))h=1.4+(h-1.4)*(inYard(x,z)?0:.45) // the quay of the naval yard
  if(edge===Infinity)return h
  const f=clamp(edge/fade)
  return mix(level,h,f*f*(3-2*f))
 }
 ground.msl=0
 return ground
}
