// The whole country outside the detailed survey: heights every 500 m, cover every 250 m.
import {clamp,mix} from './geo.js'
export const TW=-875000,TE=875000,TN=-605000,TS=155000
export function countryHeights(buf){
 const d=new Int16Array(buf),W=3501,H=1521,h=new Int16Array(W*H)
 for(let j=0,k=0;j<H;j++)for(let i=0,v=0;i<W;i++,k++){v=i?v+d[k]:d[k];h[k]=v}
 return (x,z)=>{
  const u=clamp((x-TW)*.002,0,W-1.001),v=clamp((z-TN)*.002,0,H-1.001),i=Math.floor(u),j=Math.floor(v),k=j*W+i
  return mix(mix(h[k],h[k+1],u-i),mix(h[k+W],h[k+W+1],u-i),v-j)
 }
}
// Town, wood, water and dry ground, each 0…255.
export function countryCover(buf){
 const d=new Uint8Array(buf),W=7000,H=3040,out=new Float32Array(4)
 return (x,z)=>{
  const u=clamp((x-TW)*.004-.5,0,W-1.001),v=clamp((z-TN)*.004-.5,0,H-1.001),i=Math.floor(u),j=Math.floor(v),k=j*W+i,a=u-i,b=v-j
  const p=d[k],q=d[k+1],r=d[k+W],s=d[k+W+1],A=(1-a)*(1-b)*85,B=a*(1-b)*85,C=(1-a)*b*85,D=a*b*85
  for(let n=0;n<4;n++){const t=n*2;out[n]=(p>>t&3)*A+(q>>t&3)*B+(r>>t&3)*C+(s>>t&3)*D}
  return out
 }
}
