import {clamp,rng,mix} from './geo.js'
import {plateau} from './airports.js'
export const SIZE=61440
const rand=rng(8021),a=Float32Array.from({length:256*256},rand)
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const h=(x,y)=>a[(x&255)+((y&255)<<8)]
export function noise(x,z){
 let i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j)
 return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)
}
export const highway=z=>1030+Math.sin(z*.00071)*226+Math.sin(z*.00177)*85
export const lakeDist=(x,z)=>Math.hypot((x+5080)/1.27,z+2460)+385*noise(x/628,z/610)+176*Math.sin(x/331+z/614)+83*Math.sin(x/400-z/237)+75*noise(x/115,z/125)
export function elevations(){
 function ground(x,z){
  const dx=Math.max(0,Math.abs(x+140)-830),dz=Math.max(0,Math.abs(z+1600)-2350)
  const d=Math.hypot(dx,dz)
  if(d<1)return 0
  // The northern valley has a level platform and unobstructed final approaches.
  const rim=Math.hypot(Math.max(0,Math.abs(x+520)-855),Math.max(0,Math.abs(z+12500)-2920))
  const township=Math.hypot(Math.max(0,Math.abs(x-530)-244),Math.max(0,Math.abs(z+12600)-1080))
  if(rim<=0||township<=0)return plateau
  const it=lakeDist(x,z),r=Math.sqrt(x*x+(z+1600)**2)
  if(it<1110)return -61
  let mountains=0,flat=0,amp=1
  let X=x*.00033+12.5,Z=z*.00033-8.68
  const scarp=1-.92*ease((1900-Math.abs(x))*.001)
  for(let i=0;i<6;i++){
   let n=noise(X,Z)
   mountains+=amp*(1-Math.sqrt((2*n-1)**2+.034))**2
   flat+=amp*(n-.46)
   amp*=.49
   let tmp=X;X=X*1.68+Z*1.33;Z=Z*1.68-tmp*1.33
  }
  let ridge=ease((r-2950)/4900)*scarp*(430+715*noise(x/6200+31,z/6200+5))
  let val=mountains*ridge+flat*(24+ease((r-1500)/3800)*105)+16*ease(d/2600)
  const cut=1-.84*ease((1520-Math.abs(x-highway(z)))/1400)
  val*=ease(d/825)*cut
  if(Math.abs(x-1490)<510&&Math.abs(z+860)<685)val*=ease(Math.max((Math.abs(x-1490)-282)/214,(Math.abs(z+860)-425)/255))
  const height=mix(-61,6,ease((it-1110)/370))+val*ease((it-1340)/1720)-6*ease((it-1300)/600)
  return mix(plateau,height,ease(Math.min(rim/1630,township/870)))
 }
 ground.msl=1014
 return ground
}
