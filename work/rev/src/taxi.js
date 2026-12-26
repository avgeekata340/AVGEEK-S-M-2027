import {airports,localPoint,worldPoint,stripAt} from './airports.js'
import {clamp,rad,up} from './geo.js'

// Taxi lines, in the airport's cross / along reference frame.
// lane, stand and along. LTAN has a military lane west and a civil lane east.
export const ramp=r=>r.ramp?r.ramp:r.code==='LTAN'?(r.side<0?[-258,-436,-1000]:[258,452,300]):
 {LTAG:[236,362,45],LTAF:[205,383,956],LTFG:[118,212,450]}[r.code]
// LTDB uses the opposite strip for backtracking in this single-aircraft game.
export function taxiRoute(r){
 const a=airports.find(v=>v.code===r.code),dir=r.sign
 const entry=(r.shift||0)-dir*(r.length/2-(r.code==='LTDB'?32:52)),axis=r.code==='LTDB'?0:r.offset
 let knots
 // Fields of the country carry their own routes along the mapped taxiways.
 const mapped=a.taxi?.[r.number]
 if(mapped)knots=mapped
 else if(a.code==='LTDB'){
  const y=dir===1?123:1097,lane=-r.offset
  knots=[[-552,y],[-445,y],[lane,y],[lane,entry],[r.offset,entry],[r.offset,entry+dir*85]]
 }else{
  const [lane,stand,y]=ramp(r)
  knots=[[stand,y],[lane,y],[lane,entry],[axis,entry],[axis,entry+dir*85]]
 }
 const path=[]
 const append=([x,y])=>path.push(worldPoint(a,x,y))
 append(knots[0])
 for(let i=1;i<knots.length-1;i++){
  const p=knots[i-1],q=knots[i],r=knots[i+1]
  const edge=b=>q.map((v,j)=>v+Math.sign(b[j]-v)*Math.min(23,Math.abs(b[j]-v)*.4))
  const u=edge(p),v=edge(r)
  for(let j=0;j<=12;j++){
   const t=j/12
   append(q.map((x,k)=>u[k]*(1-t)**2+2*t*(1-t)*x+v[k]*t*t))
  }
 }
 append(knots.at(-1))
 let length=0
 for(let i=0;i<path.length;i++){
  if(i)length+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z)
  path[i].s=length
 }
 return {a,knots,path,length}
}
export function sample(route,s){
 const pts=route.path
 let i=1
 while(i<pts.length-1&&pts[i].s<s)i++
 const a=pts[i-1],b=pts[i],p=clamp((s-a.s)/(b.s-a.s))
 return {x:a.x+(b.x-a.x)*p,z:a.z+(b.z-a.z)*p}
}
export function nearest(route,pos){
 let d=Infinity,s=0
 for(let i=1;i<route.path.length;i++){
  const a=route.path[i-1],b=route.path[i],x=b.x-a.x,z=b.z-a.z
  const p=clamp(((pos.x-a.x)*x+(pos.z-a.z)*z)/(x*x+z*z))
  const sep=Math.hypot(pos.x-a.x-x*p,pos.z-a.z-z*p)
  if(sep<d){d=sep;s=a.s+p*(b.s-a.s)}
 }
 return {d,s}
}
export const startup=['Aküyü aç','Yakıtı aç','Marşa bas','Rölantiye al','Park frenini bırak']
export function advance(f){
 if(!f.taxi||f.phase>=5||f.phase===3&&f.rpm<20||f.phase===4&&f.rpm<59)return
 f.phase++
}
export function groundControls(f,dt,u){
 if(!f.taxi)return u
 f.rpm=Math.min(f.phase>=4?60:f.phase>=3?24:0,f.rpm+dt*(f.phase===3?10:14))
 if(f.phase<5){f.power=0;return {...u,gas:0,brake:true}}
 const route=f.taxi,{s,d}=nearest(route,f.pos)
 f.progress=s;f.deviation=d
 const error=Math.abs((f.heading-f.origin.heading+540)%360-180)
 if(stripAt(f.pos)?.id===f.origin.id&&error<4&&Math.abs(localPoint(f.origin,f.pos).cross)<6&&s>route.length-70){
  if(!f.autoTaxi||f.speed<.35){
   if(f.autoTaxi){f.power=0;f.vel.set(0,0,0)}
   f.taxi=null;f.autoTaxi=false;f.linedUp=true
   return {...u,gas:0}
  }
 }
 if(!f.autoTaxi)return u
 if(u.yaw||u.roll||u.brake||u.gas||d>15){f.autoTaxi=false;f.power=0;return u}
 const p=sample(route,s+10),delta=Math.atan2(p.x-f.pos.x,f.pos.z-p.z)-f.heading*rad
 const yaw=clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*5.2,-1,1)
 const left=route.length-s
 const bend=route.path.some((p,i)=>i>0&&i<route.path.length-1&&p.s>=s&&p.s-s<45)
 const target=left<12?0:bend||left<60?4.1:9.4
 f.power=clamp(.04+.068*(target-f.speed),0,.34)
 return {...u,yaw,brake:f.speed>target+.55||target===0}
}
