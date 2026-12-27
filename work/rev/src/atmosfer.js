// Clear sky from the physics of air: Rayleigh and Mie scattering, ozone and
// light scattered more than once. Everything is worked out here on the
// processor in small steps; the shaders only read the finished tables.
const R=6360e3,TOP=6460e3,HR=8000,HM=1200
const RAY=[5.802e-6,13.558e-6,33.1e-6],MIE=5.6e-6,MIEX=6.4e-6,OZONE=[.65e-6,1.881e-6,.085e-6]
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
const TW=128,TH=32,trans=new Float32Array(TW*TH*3)
const squash=Math.atan(5.4),pack=mu=>(Math.atan(mu*5.4)/squash+1)/2,open=u=>Math.tan((u*2-1)*squash)/5.4
const ozone=h=>Math.max(0,1-Math.abs(h-25000)/15000)
function toTop(r,mu){return -r*mu+Math.sqrt(Math.max(0,r*r*(mu*mu-1)+TOP*TOP))}
function toGround(r,mu){const d=r*r*(mu*mu-1)+R*R;return mu<0&&d>=0?-r*mu-Math.sqrt(d):-1}
for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){
 const h=100e3*((j/(TH-1))**2)*.9999,mu=open(i/(TW-1)),r=R+h,far=toTop(r,mu),n=36
 let a=0,b=0,c=0,t=0
 for(let k=0;k<n;k++){
  const T=far*((k+1)/n)**2,s=(t+T)/2,dt=T-t,q=Math.max(0,Math.sqrt(r*r+s*s+2*r*s*mu)-R);t=T
  a+=Math.exp(-q/HR)*dt;b+=Math.exp(-q/HM)*dt;c+=ozone(q)*dt
 }
 for(let k=0;k<3;k++)trans[(j*TW+i)*3+k]=Math.exp(-RAY[k]*a-MIEX*b-OZONE[k]*c)
}
// Sunlight left at height h when the sun stands at the cosine mu; the disc
// sinks behind the earth's edge over its own width.
export function sunlight(h,mu,out=[0,0,0]){
 h=clamp(h,0,99e3)
 const v=Math.sqrt(h/100e3)*(TH-1),u=clamp(pack(mu))*(TW-1),i=Math.min(TW-2,Math.floor(u)),j=Math.min(TH-2,Math.floor(v)),a=u-i,b=v-j,q=(j*TW+i)*3
 const edge=-Math.sqrt(Math.max(0,1-(R/(R+h))**2)),x=clamp((mu-edge+.0047)/.0094),seen=x*x*(3-2*x)
 for(let k=0;k<3;k++)out[k]=seen*((trans[q+k]*(1-a)+trans[q+3+k]*a)*(1-b)+(trans[q+TW*3+k]*(1-a)+trans[q+TW*3+3+k]*a)*b)
 return out
}
// Light that has scattered twice or more, by height and sun angle.
const MW=20,MH=10,multi=new Float32Array(MW*MH*3),buf=[0,0,0]
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){
 const h=20+60e3*(j/(MH-1))**2,ms=open(i/(MW-1)),r=R+h,L=[0,0,0],F=[0,0,0],count=32
 for(let d=0;d<count;d++){
  const cz=1-2*(Math.floor(d/4)+.5)/8,sz=Math.sqrt(1-cz*cz),dx=Math.cos((d%4+.5)*Math.PI/2)*sz,ground=toGround(r,cz),far=ground>0?ground:toTop(r,cz),n=12,T=[1,1,1]
  let t=0
  for(let k=0;k<n;k++){
   const e=far*((k+1)/n)**2,s=(t+e)/2,dt=e-t,rr=Math.sqrt(r*r+s*s+2*r*s*cz),q=Math.max(0,rr-R);t=e
   const ray=Math.exp(-q/HR),mie=Math.exp(-q/HM),oz=ozone(q),mu=clamp((r*ms+s*(cz*ms+dx*Math.sqrt(Math.max(0,1-ms*ms))))/rr,-1,1);sunlight(q,mu,buf)
   for(let c=0;c<3;c++){const sc=RAY[c]*ray+MIE*mie,ex=RAY[c]*ray+MIEX*mie+OZONE[c]*oz,st=Math.exp(-ex*dt),w=(1-st)/ex*T[c];L[c]+=sc*buf[c]*w/(4*Math.PI);F[c]+=sc*w;T[c]*=st}
  }
  if(ground>0){sunlight(0,ms,buf);for(let c=0;c<3;c++)L[c]+=T[c]*buf[c]*Math.max(0,ms)*.2/Math.PI}
 }
 for(let c=0;c<3;c++)multi[(j*MW+i)*3+c]=L[c]/count/(1-Math.min(.96,F[c]/count))
}
function again(h,mu,out){
 const v=Math.sqrt(clamp(h/60e3))*(MH-1),u=clamp(pack(mu))*(MW-1),i=Math.min(MW-2,Math.floor(u)),j=Math.min(MH-2,Math.floor(v)),a=u-i,b=v-j,q=(j*MW+i)*3
 for(let k=0;k<3;k++)out[k]=(multi[q+k]*(1-a)+multi[q+3+k]*a)*(1-b)+(multi[q+MW*3+k]*(1-a)+multi[q+MW*3+3+k]*a)*b
}
// Radiance along one ray for unit sunlight: air and repeated scattering in
// out[0…2], haze without its phase function in out[3…5].
const lit=[0,0,0],ms=[0,0,0]
export function ray(h,up,az,sun,out){
 const r=R+Math.max(5,h),flat=Math.sqrt(Math.max(0,1-up*up)),flatSun=Math.sqrt(Math.max(0,1-sun*sun)),cos=up*sun+flat*flatSun*Math.cos(az)
 const ground=toGround(r,up),far=ground>0?ground:toTop(r,up),n=26,phase=3/(16*Math.PI)*(1+cos*cos)
 let t=0,T0=1,T1=1,T2=1;out.fill(0)
 for(let k=0;k<n;k++){
  const e=far*((k+1)/n)**2,s=(t+e)/2,dt=e-t,rr=Math.sqrt(r*r+s*s+2*r*s*up),q=Math.max(0,rr-R);t=e
  if(q>99e3)continue
  const mu=(r*sun+s*cos)/rr,a=Math.exp(-q/HR),b=Math.exp(-q/HM),o=ozone(q);sunlight(q,mu,lit);again(q,mu,ms)
  for(let c=0;c<3;c++){
   const sr=RAY[c]*a,sm=MIE*b,ex=sr+MIEX*b+OZONE[c]*o,st=Math.exp(-ex*dt),T=c===0?T0:c===1?T1:T2,w=(1-st)/ex*T
   out[c]+=w*(sr*phase*lit[c]+(sr+sm)*ms[c]);out[c+3]+=w*sm*lit[c]
   if(c===0)T0*=st;else if(c===1)T1*=st;else T2*=st
  }
 }
 if(ground>0){sunlight(0,sun,lit);const m=Math.max(0,sun)*.13/Math.PI;out[0]+=T0*lit[0]*m;out[1]+=T1*lit[1]*m;out[2]+=T2*lit[2]*m*.8}
 return out
}
export const haze=c=>{const g=.79;return 3/(8*Math.PI)*(1-g*g)*(1+c*c)/((2+g*g)*(1+g*g-2*g*c)**1.5)}
export const W=32,H=72
export const rise=v=>{const s=v*2-1;return Math.sign(s)*s*s*Math.PI/2}
// A table of the whole sky, a few rows per call: azimuth from the sun across,
// elevation up, both squeezed towards sun and horizon.
export function* survey(h,sun,air,mie){
 const o=new Float32Array(6)
 for(let j=0;j<H;j++){
  const up=Math.sin(rise((j+.5)/H))
  for(let i=0;i<W;i++){
   ray(h,up,((i+.5)/W)**2*Math.PI,sun,o);const q=(j*W+i)*4
   for(let c=0;c<3;c++){air[q+c]=o[c];mie[q+c]=o[c+3]}
  }
  if(j%2)yield
 }
}
