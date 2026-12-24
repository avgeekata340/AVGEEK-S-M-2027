import {paint} from './geo.js'
import {airports,routes,localPoint} from './airports.js'
import {taxiRoute} from './taxi.js'
import shapes from './air.json'
export function numbers(n){
 const paired=n==='03'
 return paint(2048,1024,c=>{
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(const [i,str] of [n+'L',n+'R',(+n+18)+'R',(+n+18)+'L'].entries()){
   c.save();c.translate(i*512+256,0);c.scale(1,1.82)
   c.font='bold 318px sans-serif';c.fillText(str.slice(0,2),0,paired?178:275,416)
   if(paired){c.font='bold 242px sans-serif';c.fillText(str.slice(-1),0,440,210)}
   c.restore()
  }
 })
}
// R pavement, G lead-in marking, B stand limit. This texture is sampled in
// the surface shader, so no coplanar overlay can flicker at long range.
export function pavement(t){
 const maps=[]
 const texture=paint(4095,4096,c=>{
  c.fillStyle='black';c.fillRect(0,0,4095,4096)
  const grey='#ff0000',yellow='#ffff00'
  for(const [i,a] of airports.entries()){
   c.save();c.translate((i+.5)*1365,2048);c.scale(1365/1536,-1)
   c.beginPath();c.rect(-768,-2048,1536,4096);c.clip()
   c.lineCap=c.lineJoin='round'
   const asPair=p=>{const q=localPoint(a,p);return [q.cross,q.along]}
   function stroke(seq,width,col,fill=false){
    c.beginPath()
    for(const p of seq)c.lineTo(...p)
    c.lineWidth=width;c.strokeStyle=c.fillStyle=col
    if(fill)c.fill();else c.stroke()
   }
   const lines=[],plans=routes.filter(r=>r.code===a.code).map(r=>taxiRoute(r))
   for(const [type,pts] of shapes){
    if(Math.hypot(pts[0][0]-a.x,pts[0][1]-a.z)>3300)continue
    const path=pts.map(([x,z])=>asPair({x,z}))
    if(type==='apron')stroke(path,1,grey,true)
    else lines.push(path)
   }
   for(const p of plans)lines.push(p.path.map(asPair))
   const [x,z]=plans[0].knots[0]
   c.fillStyle=grey
   if(i===0){c.fillRect(-417,-1500,168,2380);c.fillRect(231,-635,188,1550)}
   if(i===1)c.fillRect(198,775,245,547)
   if(i===2)c.fillRect(-621,-110,215,1290)
   for(const path of lines)stroke(path,27,grey)
   for(const path of lines)stroke(path,1.05,yellow)
   const centers=i===2?[z,1097]:[z]
   for(const y of centers)for(let j=-3;j<=3;j++){
    const dir=i===2?1:-1,p=y+48*j
    if(i===2&&p<0)continue
    stroke([[x-dir*22,p],[x+dir*74,p]],.94,yellow)
    stroke([[x-dir*12,p-5],[x-dir*12,p+5]],1.08,yellow)
    stroke([[x-dir*24,p-23],[x+dir*51,p-23]],.9,'#ff00ff')
   }
   for(const route of plans){
    const q=route.knots.at(-2),lane=route.knots.at(-3)
    for(const k of [0,1.8,4,5.8]){
     const v=q[0]+Math.sign(lane[0]-q[0])*(62+k)
     stroke([[v,q[1]-12],[v,q[1]+12]],.9,yellow)
    }
   }
   c.restore()
  }
  for(let i=0;i<3;i++){
   const src=c.getImageData(i*1365,0,1365,4096).data
   const pixels=new Uint8Array(src.length/4)
   for(let j=0;j<pixels.length;j++)pixels[j]=src[4*j]
   maps.push(pixels)
  }
 },false)
 texture.anisotropy=4
 t.paved=p=>airports.some((a,i)=>{
  if(Math.abs(a.x-p.x)>2800||Math.abs(a.z-p.z)>2800)return false
  const q=localPoint(a,p)
  if(Math.abs(q.cross)>=768||Math.abs(q.along)>=2048)return false
  return maps[i][Math.floor(2048-q.along)*1365+Math.floor(682.5+q.cross*1365/1536)]>100
 })
 return texture
}
