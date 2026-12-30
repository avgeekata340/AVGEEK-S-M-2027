// Small helps for older browsers (consoles, televisions, old phones). A
// current browser already has all of this and skips it.
const give=(o,n,f)=>{if(o&&!o[n])Object.defineProperty(o,n,{value:f,writable:true,configurable:true})}
const at=function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]}
for(const t of [Array,String,Object.getPrototypeOf(Uint8Array)])give(t.prototype,'at',at)
give(Object,'hasOwn',(o,k)=>Object.prototype.hasOwnProperty.call(o,k))
give(Array.prototype,'findLast',function(f){for(let i=this.length-1;i>=0;i--)if(f(this[i],i,this))return this[i]})
give(Array.prototype,'findLastIndex',function(f){for(let i=this.length-1;i>=0;i--)if(f(this[i],i,this))return i;return -1})
give(String.prototype,'replaceAll',function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(typeof b==='function'?b(a):b)})
if(typeof window!=='undefined'){
 if(!window.ResizeObserver)window.ResizeObserver=class{constructor(f){this.f=()=>f([])}observe(){addEventListener('resize',this.f)}unobserve(){}disconnect(){removeEventListener('resize',this.f)}}
 if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal){
  const s=document.createElement('style');s.textContent='dialog{position:fixed;inset:0;margin:auto;z-index:9999}dialog:not([open]){display:none!important}';document.head.append(s)
  const p=(window.HTMLDialogElement||HTMLElement).prototype
  p.showModal=p.show=function(){this.setAttribute('open','')};p.close=function(v){if(v!==undefined)this.returnValue=v;this.removeAttribute('open');this.dispatchEvent(new Event('close'))}
  if(!('open' in p))Object.defineProperty(p,'open',{get(){return this.hasAttribute('open')},set(v){v?this.setAttribute('open',''):this.removeAttribute('open')},configurable:true})
 }
}
// gzip, by the browser where it can, by hand where it cannot.
export async function gunzip(bytes){
 bytes=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)
 if(typeof DecompressionStream!=='undefined')return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return inflate(bytes)
}
export function inflate(d){
 let p=10;const flags=d[3]
 if(flags&4)p+=2+d[p]+(d[p+1]<<8);if(flags&8)while(d[p++]);if(flags&16)while(d[p++]);if(flags&2)p+=2
 const n=d.length,size=(d[n-4]|d[n-3]<<8|d[n-2]<<16|d[n-1]<<24)>>>0,out=new Uint8Array(size);let o=0,hold=0,have=0
 const bits=k=>{while(have<k){hold|=d[p++]<<have;have+=8}const v=hold&(1<<k)-1;hold>>>=k;have-=k;return v}
 const table=len=>{const count=new Uint16Array(16),first=new Uint16Array(16),sym=new Uint16Array(len.length);for(const l of len)count[l]++;count[0]=0;for(let i=1;i<16;i++)first[i]=first[i-1]+count[i-1];for(let i=0;i<len.length;i++)if(len[i])sym[first[len[i]]++]=i;return {count,sym}}
 const read=t=>{let code=0,first=0,at=0;for(let l=1;l<16;l++){if(!have){hold=d[p++];have=8}code|=hold&1;hold>>>=1;have--;const c=t.count[l];if(code-c<first)return t.sym[at+code-first];at+=c;first=first+c<<1;code<<=1}throw Error('gzip')}
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]
 const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]
 for(let last=0;!last;){
  last=bits(1);const kind=bits(2)
  if(kind===0){hold=have=0;const len=d[p]|d[p+1]<<8;p+=4;out.set(d.subarray(p,p+len),o);o+=len;p+=len;continue}
  let lit,dist
  if(kind===1){const l=new Uint8Array(288).fill(8);l.fill(9,144,256);l.fill(7,256,280);lit=table(l);dist=table(new Uint8Array(30).fill(5))}
  else{
   const a=bits(5)+257,b=bits(5)+1,c=bits(4)+4,l=new Uint8Array(19);for(let i=0;i<c;i++)l[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3)
   const t=table(l),all=new Uint8Array(a+b);for(let i=0;i<a+b;){const s=read(t);if(s<16)all[i++]=s;else{const v=s===16?all[i-1]:0;let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(r--)all[i++]=v}}
   lit=table(all.subarray(0,a));dist=table(all.subarray(a))
  }
  for(;;){let s=read(lit);if(s<256){out[o++]=s;continue}if(s===256)break;s-=257;const len=LB[s]+bits(LX[s]),q=read(dist);let from=o-DB[q]-bits(DX[q]);for(let i=0;i<len;i++)out[o++]=out[from++]}
 }
 return out.buffer
}
