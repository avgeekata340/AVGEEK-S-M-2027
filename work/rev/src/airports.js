// Coordinates in metres. North is -Z. Physical strips and reciprocal ends share one centre.
export const plateau=54
export const strips=[
 {id:'B',name:'Bozkır',x:0,z:-1600,length:3200,h:0,ends:['36','18']},
 {id:'W',name:'Gölova',x:-1040,z:-12500,length:3400,h:plateau,ends:['36L','18R']},
 {id:'E',name:'Gölova',x:0,z:-12500,length:3000,h:plateau,ends:['36R','18L']}
]
export const routes=strips.flatMap(s=>s.ends.map((number,i)=>{
 const sign=i?-1:1
 return {...s,key:s.id+i,number,sign,heading:i?180:360,threshold:s.z+sign*s.length/2,label:s.name+' '+number}
}))
export const byKey=key=>routes.find(r=>r.key===key)||routes[0]
export function stripAt(pos,margin=0){
 return strips.find(s=>Math.abs(pos.x-s.x)<=22.8&&Math.abs(pos.z-s.z)<=s.length/2+margin)
}
export function nearestStrip(pos){
 let best=strips[0],nearest=Infinity
 for(const s of strips){
  const d=(pos.x-s.x)**2+Math.max(0,Math.abs(pos.z-s.z)-s.length*.5)**2
  if(d<nearest){nearest=d;best=s}
 }
 return best
}
export function direction(f){
 const r=f.target,x=r.x-f.pos.x,z=f.pos.z-r.threshold
 const onAxis=Math.abs(x)<36&&z*r.sign<=0&&z*r.sign>=-r.length&&f.agl<100&&f.vel.z*r.sign<0
 // Once over the threshold guide along the centreline, never back towards the pilot.
 const bearing=Math.atan2(x,onAxis?z+r.sign*r.length:z),delta=bearing-f.heading*Math.PI/180
 return {remaining:onAxis?Math.max(0,r.length+z*r.sign):null,distance:Math.hypot(x,z),bearing:(Math.round(bearing*180/Math.PI)+360)%360||360,
  delta:Math.atan2(Math.sin(delta),Math.cos(delta)),along:z*r.sign,cross:x*r.sign}
}
export function nextTarget(f){
 const key=f.target.key
 f.target=routes[(routes.findIndex(r=>r.key===key)+1)%routes.length]
 return f.target
}
export function arrival(f){
 if(f.mode!=='runway')return f.origin
 if(f.origin.id==='B')return byKey('E0')
 return byKey('B1')
}
