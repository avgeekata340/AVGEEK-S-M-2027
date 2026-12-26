import {paint} from './geo.js'
import {airports,strips,routes,localPoint,fieldsNear} from './airports.js'
import {taxiRoute,ramp} from './taxi.js'
import shapes from './air.json'
// Runway numbers of up to three fields: a row each, four slots across.
export function numbers(list){
 return paint(2048,3072,c=>{
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(const [row,a] of list.entries())for(const s of strips.filter(s=>s.code===a.code))for(const [end,str] of s.ends.entries()){
   const letter=str.slice(2)
   for(const slot of s.side?[s.side<0?0:1]:[0,1]){
    c.save();c.translate((slot+end*2)*512+256,row*1024);c.scale(1,1.82)
    c.font='bold 318px sans-serif';c.fillText(str.slice(0,2),0,letter?178:275,416)
    if(letter){c.font='bold 242px sans-serif';c.fillText(letter,0,440,210)}
    c.restore()
   }
  }
 })
}
// R pavement, G lead-in marking, B stand limit. This texture is sampled in
// the surface shader, so no coplanar overlay can flicker at long range.
export function pavement(t){
 const maps=new Map()
 const ground=shapes.concat((t.ports||[]).filter(v=>v[0]==='a'||v[0]==='t').map(([k,p])=>[k==='a'?'apron':'taxi',p]))
 t.paved=p=>fieldsNear(p.x,p.z).some(a=>{
  if(Math.abs(a.x-p.x)>2800||Math.abs(a.z-p.z)>2800)return false
  const q=localPoint(a,p)
  if(Math.abs(q.cross)>=768||Math.abs(q.along)>=2048)return false
  if(!maps.has(a.code))sheet([a],maps,ground,1).dispose()
  return maps.get(a.code)[Math.floor(2048-q.along)*1365+Math.floor(682.5+q.cross*1365/1536)]>100
 })
 // The painted ground and numbers of the fields in view.
 return list=>[sheet(list,maps,ground,3),numbers(list)]
}
// Apron rectangles: cross, along, width, length.
const aprons={LTAG:[[-417,-1500,168,2380],[231,-635,188,1550]],LTAF:[[198,775,245,547]],LTDB:[[-621,-110,215,1290]],
 LTFG:[[146,286,108,330]],LTAN:[[-525,-1500,168,2900],[392,-20,150,640]]}
function sheet(list,maps,ground,slots){
 const texture=paint(slots*1365,4096,c=>{
  c.fillStyle='black';c.fillRect(0,0,slots*1365,4096)
  const grey='#ff0000',yellow='#ffff00'
  for(const [i,a] of list.entries()){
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
   for(const [type,pts] of ground){
    if(Math.hypot(pts[0][0]-a.x,pts[0][1]-a.z)>3300)continue
    const path=pts.map(([x,z])=>asPair({x,z}))
    if(type==='apron')stroke(path,1,grey,true)
    else lines.push(path)
   }
   for(const p of plans)lines.push(p.path.map(asPair))
   if(a.code==='LTAN')lines.push([[-258,-1000],[-258,960],[-440,960]],[[-441,-1480],[-441,1380]])
   if(a.code==='LTFG')lines.push([[0,450],[118,450]])
   c.fillStyle=grey
   if(a.generic){
    const [,x,y]=a.ramp;c.fillRect(x>0?x-45:x-150,y-280,195,560)
    // The air force has its own apron across the runway at shared fields.
    if(a.joint){const s=-Math.sign(x);c.fillRect(s>0?a.pair+150:-a.pair-330,y-300,180,600)}
   }else for(const v of aprons[a.code])c.fillRect(...v)
   // A yellow line along each edge of the taxiways.
   for(const path of lines)stroke(path,28,yellow)
   for(const path of lines)stroke(path,26.4,grey)
   for(const path of lines)stroke(path,1.05,yellow)
   const [x,z]=plans[0].knots[0],dual=a.code==='LTDB'
   const stands=a.generic?[[x,z,a.ramp[0]>x?1:-1]]:a.code==='LTAN'?[-1,1].map(side=>ramp({code:'LTAN',side})).map(([lane,s,y])=>[s,y,lane>s?1:-1]):(dual?[z,1097]:[z]).map(y=>[x,y,dual?1:-1])
   for(const [x,y,dir] of stands)for(let j=-3;j<=3;j++){
    const p=y+48*j
    if(dual&&p<0)continue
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
  for(const [i,a] of list.entries()){
   if(maps.size>24)maps.delete(maps.keys().next().value)
   const src=c.getImageData(i*1365,0,1365,4096).data
   const pixels=new Uint8Array(src.length/4)
   for(let j=0;j<pixels.length;j++)pixels[j]=src[4*j]
   maps.set(a.code,pixels)
  }
 },false)
 texture.anisotropy=4
 return texture
}
