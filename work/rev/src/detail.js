import {BufferAttribute} from 'three'
import {detail} from './incelt.js'
export function detailLevel(root,buf){
 if(!buf)return ()=>{}
 const n=new DataView(buf).getUint32(0,true)
 const entries=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)))
 const start=4+n+(n%2),sets=[]
 root.traverse(o=>{
  if(!o.isMesh)return
  const item=entries[o.userData.name]
  if(!item||o.geometry.index?.count!==item[2])return
  const [offset,length]=item
  const low=new BufferAttribute(new Uint16Array(buf,start+offset*2,length),1)
  o.geometry.userData.low=low;sets.push([o.geometry,o.geometry.index,low])
 })
 let reduced=false
 return px=>{
  const near=150*detail.px,next=px<(reduced?near*1.15:near)
  if(next===reduced)return
  reduced=next
  for(const [g,high,low] of sets)g.setIndex(reduced?low:high)
 }
}
