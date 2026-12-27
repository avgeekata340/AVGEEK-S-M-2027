// Repeating noise for clouds, worked out once while the game loads.
import {rng} from './geo.js'
export function field(rand,k){
 const g=new Float32Array(k*k);for(let i=0;i<g.length;i++)g[i]=rand()
 const s=t=>t*t*t*(t*(t*6-15)+10)
 return (u,v)=>{const x=u*k,y=v*k,i=Math.floor(x),j=Math.floor(y),a=s(x-i),b=s(y-j),I=(i%k+k)%k,J=(j%k+k)%k,P=(I+1)%k,Q=(J+1)%k;return (g[J*k+I]*(1-a)+g[J*k+P]*a)*(1-b)+(g[Q*k+I]*(1-a)+g[Q*k+P]*a)*b}
}
export function octaves(rand,k,n,fall=.5){
 const f=Array.from({length:n},(_,i)=>field(rand,k<<i)),sum=(1-fall**n)/(1-fall)
 return (u,v)=>{let s=0,w=1;for(const q of f){s+=q(u,v)*w;w*=fall}return s/sum}
}
// Red: where clouds stand (every value equally common, so a threshold is a
// share of the sky). Green: how tall. Blue: high feathered ice. Alpha: grain.
export function weather(n=256){
 const rand=rng(5170),big=octaves(rand,3,3),mid=octaves(rand,15,4,.62),tall=octaves(rand,9,3),ice=octaves(rand,4,5,.58),bend=octaves(rand,3,3),grain=octaves(rand,16,4,.62)
 const d=new Uint8Array(n*n*4),raw=new Float32Array(n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,k=j*n+i,w=bend(u,v)-.5
  raw[k]=big(u,v)*.62+mid(u,v)
  d[k*4+1]=Math.min(255,Math.max(0,(tall(u,v)-.5)*2.2*255+128));d[k*4+2]=Math.min(255,Math.max(0,(ice(u+w*.5,v*2+w*1.2)-.5)*2.1*255+128));d[k*4+3]=Math.min(255,Math.max(0,(grain(u,v)-.5)*2.2*255+128))
 }
 const order=Array.from(raw.keys()).sort((a,b)=>raw[a]-raw[b]);order.forEach((k,r)=>d[k*4]=r/order.length*255)
 return d
}
// Billows: smooth noise pushed apart by cells. Red large, green fine.
export function billows(n=64){
 const rand=rng(911),d=new Uint8Array(n*n*n*2)
 function cells(k){
  const p=new Float32Array(k*k*k*3);for(let i=0;i<p.length;i++)p[i]=rand()
  return (x,y,z)=>{
   x*=k;y*=k;z*=k;const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let m=9
   for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
    const i=X+a,j=Y+b,l=Z+c,q=(((l%k+k)%k)*k*k+((j%k+k)%k)*k+(i%k+k)%k)*3,e=i+p[q]-x,f=j+p[q+1]-y,g=l+p[q+2]-z,s=e*e+f*f+g*g;if(s<m)m=s
   }
   return 1-Math.min(1,Math.sqrt(m))
  }
 }
 function smooth(k){
  const g=new Float32Array(k*k*k);for(let i=0;i<g.length;i++)g[i]=rand()
  const s=t=>t*t*(3-2*t)
  return (x,y,z)=>{
   x*=k;y*=k;z*=k;const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=s(x-X),b=s(y-Y),c=s(z-Z),I=X%k,J=Y%k,L=Z%k,P=(I+1)%k,Q=(J+1)%k,M=(L+1)%k,at=(i,j,l)=>g[(l*k+j)*k+i]
   return ((at(I,J,L)*(1-a)+at(P,J,L)*a)*(1-b)+(at(I,Q,L)*(1-a)+at(P,Q,L)*a)*b)*(1-c)+((at(I,J,M)*(1-a)+at(P,J,M)*a)*(1-b)+(at(I,Q,M)*(1-a)+at(P,Q,M)*a)*b)*c
  }
 }
 const c4=cells(4),c8=cells(8),c13=cells(14),s4=smooth(4),s8=smooth(9)
 for(let z=0,q=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,q+=2){
  const a=x/n,b=y/n,c=z/n,w1=c4(a,b,c),w2=c8(a,b,c),w3=c13(a,b,c),s=s4(a,b,c)*.65+s8(a,b,c)*.35
  const w=w1*.6+w2*.27+w3*.13,v=s+(1-s)*w*.55
  d[q]=Math.min(255,Math.max(0,(v-.42)*2.05*255));d[q+1]=Math.min(255,Math.max(0,(w2*.62+w3*.38-.28)*1.85*255))
 }
 return d
}
