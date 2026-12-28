import * as T from 'three'
import {west,east,north,south} from './region.js'
import {clamp,mix} from './geo.js'
// Settlement, vegetation, water and dry ground around the aircraft. The texture
// wraps, so moving on replaces only the blocks that came into range.
const CW=6500,CH=4834,NW=4032,NH=3392
const spread=new Uint32Array(256)
for(let v=0;v<256;v++)spread[v]=v&3|(v&12)<<6|(v&48)<<12|(v&192)<<18
const reds=[0,167,195,255],greens=[0,126,190,255],blues=[0,172,255,255]
export function packCore(image){
 const c=document.createElement('canvas');c.width=NW;c.height=256
 const g=c.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(NW*NH)
 const near=(v,s)=>{let b=0;for(let i=1;i<4;i++)if(Math.abs(s[i]-v)<Math.abs(s[b]-v))b=i;return b}
 const tables=[reds,greens,blues].map(s=>Uint8Array.from({length:256},(_,v)=>near(v,s)))
 for(let y=0;y<NH;y+=256){
  g.drawImage(image,0,-y);const h=Math.min(256,NH-y),d=g.getImageData(0,0,NW,h).data
  for(let i=0,k=y*NW;i<NW*h*4;i+=4,k++)out[k]=tables[0][d[i]]|tables[1][d[i+1]]<<2|tables[2][d[i+2]]<<4
 }
 return out
}
export function coverage(r,t,mobile){
 const {cover,near}=t
 function axis(first,step,n,from,size,half,shift,limit){
  const a=new Int32Array(n),b=new Int32Array(n),k=new Int32Array(n),w=new Float32Array(n),v=new Float64Array(n)
  for(let i=0;i<n;i++){
   const V=v[i]=first+i*step,u=(V-from)/60,c=clamp(Math.floor(u),0,size-1)
   a[i]=c;b[i]=clamp(u-c>.5?c+1:c-1,0,size-1);k[i]=clamp(Math.floor((V+shift)/30),0,limit-1)
   w[i]=clamp((half-Math.abs(V))/2400)
  }
  return {a,b,k,w,v}
 }
 function compose(out,x,y,n,m,res){
  const h=axis(x+res/2,res,n,west,CW,60000,60480,NW),v=axis(-(y+res/2),-res,m,north,CH,50000,50880,NH)
  for(let j=0,o=0;j<m;j++){
   const A=v.a[j]*CW,B=v.b[j]*CW,K=v.k[j]*NW,Z=v.v[j],ez=Math.min(Z-north,south-Z)
   for(let i=0;i<n;i++,o+=4){
    const X=h.v[i],edge=Math.min(X-west,east-X,ez)
    let R,G,W,D
    if(edge>0){
     const s=9*spread[cover[A+h.a[i]]]+3*(spread[cover[A+h.b[i]]]+spread[cover[B+h.a[i]]])+spread[cover[B+h.b[i]]]
     R=(s&255)*5.3125;G=(s>>>8&255)*5.3125;W=(s>>>16&255)*5.3125;D=(s>>>24)*5.3125
    }
    if(edge<4000){
     // The country grid takes over beyond the survey.
     const c=t.country(X,Z),f=edge>0?edge/4000:0
     if(f){R=mix(c[0],R,f);G=mix(c[1],G,f);W=mix(c[2],W,f);D=mix(c[3],D,f)}else{R=c[0];G=c[1];W=c[2];D=c[3]}
    }
    const f=Math.min(h.w[i],v.w[j])
    if(f>0){
     const c=near[K+h.k[i]]
     R+=(reds[c&3]-R)*f;G+=(greens[c>>2&3]-G)*f;W+=(blues[c>>4]-W)*f
     if(W<200)D*=1-f
    }
    out[o]=R;out[o+1]=G;out[o+2]=W;out[o+3]=D
   }
  }
 }
 function clip(size,res){
  const block=size/32,length=block*res,win=size*res,slots=new Array(1024).fill(null)
  const map=new T.DataTexture(null,size,size,T.RGBAFormat,T.UnsignedByteType)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=mobile?1:2
  const patch=new T.DataTexture(new Uint8Array(block*block*4),block,block,T.RGBAFormat,T.UnsignedByteType)
  const mod=v=>(v%32+32)%32
  function whole(cx,cy){
   const data=new Uint8Array(size*size*4),part=new Uint8Array(block*block*4)
   for(let j=cy-16;j<cy+16;j++)for(let i=cx-16;i<cx+16;i++){
    compose(part,i*length,j*length,block,block,res)
    const X=mod(i)*block*4,Y=mod(j)*block
    for(let k=0;k<block;k++)data.set(part.subarray(k*block*4,(k+1)*block*4),((Y+k)*size)*4+X)
    slots[mod(j)*32+mod(i)]=i+':'+j
   }
   map.image.data=data;map.needsUpdate=true
   map.onUpdate=()=>{map.image.data=null;map.onUpdate=null}
  }
  function update(p,limit){
   const cx=Math.round(p.x/length),cy=Math.round(-p.z/length),jobs=[]
   for(let j=cy-16;j<cy+16;j++)for(let i=cx-16;i<cx+16;i++)if(slots[mod(j)*32+mod(i)]!==i+':'+j)jobs.push([i,j,(i-cx)**2+(j-cy)**2])
   if(!jobs.length)return
   if(jobs.length>300)return whole(cx,cy)
   jobs.sort((a,b)=>a[2]-b[2])
   const todo=jobs.slice(0,limit),rest=jobs.length>todo.length
   for(const [n,[i,j]] of todo.entries()){
    compose(patch.image.data,i*length,j*length,block,block,res)
    // The new squares lie at the far edge; their small copies can wait a few frames.
    map.generateMipmaps=n===todo.length-1&&(!rest||jobs.length%8===0)
    r.copyTextureToTexture(patch,map,null,new T.Vector2(mod(i)*block,mod(j)*block))
    slots[mod(j)*32+mod(i)]=i+':'+j
   }
   map.generateMipmaps=true
  }
  return {map,win,update}
 }
 const fine=mobile?clip(2048,60):clip(4096,30),far=clip(1024,480)
 return {fine,far,update(p,limit=1){fine.update(p,limit);far.update(p,limit)}}
}
