// Tangent plane shared with the terrain export. +X east, -Z north, metres.
// LTDB surveyed threshold midpoints (DHMİ ADC), LTAG/LTAF OurAirports.
// LTFG and LTAN runway ends from OpenStreetMap. clear: flat ground beside and
// beyond the runway and the blend into the hills, in metres.
const rad=Math.PI/180
function field(code,name,lat,lon,h,heading,n,length,role,extra){
 const dx=Math.sin(heading*rad),dz=-Math.cos(heading*rad)
 const x=(lon-35.2)*89040,z=(36.97-lat)*110970
 return {code,name,h,heading,n,length,width:45,role,dx,dz,x,z,arp:{x,z},pair:0,clear:[930,1030,1200],...extra}
}
export const airports=[
 field('LTAG','İncirlik',37.002,35.42585,70.7,52.9,'05',3048,'Üs'),
 field('LTAF','Şakirpaşa',36.98215,35.2804,19.81,54,'05',2750,'Şehir'),
 field('LTDB','Çukurova',36.89229445,35.070382,7.62,31.41544,'03',3500,'Uluslararası',{pair:105}),
 field('LTFG','Gazipaşa',36.298925,32.297641,25,81.53,'08',2350,'Alanya',{clear:[640,740,250],valley:.027}),
 field('LTAN','Konya',37.979318,32.560804,1031,16.95,'01',3340,'Üs ve sivil',{pair:108,sides:['Konya Hava Üssü','Konya Havalimanı']})
]
export function worldPoint(a,lateral,along){
 return {x:a.x-a.dz*lateral+a.dx*along,z:a.z+a.dx*lateral+a.dz*along}
}
export function localPoint(a,p){
 const x=p.x-a.x,z=p.z-a.z
 return {cross:-a.dz*x+a.dx*z,along:a.dx*x+a.dz*z}
}
export const strips=airports.flatMap(a=>(a.pair?[-1,1]:[0]).map(side=>{
 const offset=side*a.pair, suffix=side<0?'L':side>0?'R':''
 return {...a,...worldPoint(a,offset,0),width:side===1&&a.code==='LTDB'?60:45,offset,side,id:a.code+suffix,
 ends:[a.n+suffix,String(Number(a.n)+18)+(side<0?'R':side>0?'L':'')]}
}))
export const routes=strips.flatMap(s=>s.ends.map((number,i)=>{
 const sign=i?-1:1,heading=s.heading+i*180,threshold=worldPoint(s,0,-sign*s.length/2)
 return {...s,sign,heading,dx:s.dx*sign,dz:s.dz*sign,threshold,key:s.code+'-'+number,number,label:(s.sides?s.sides[s.side>0?1:0]:s.name)+' '+number}
}))
// Two groups of up to three fields share the ground shader and its textures.
export const clusters=[airports.slice(0,3),airports.slice(3)]
export const clusterAt=p=>{
 const near=g=>Math.min(...g.map(a=>Math.hypot(a.x-p.x,a.z-p.z)))
 return near(clusters[0])<=near(clusters[1])?0:1
}
export const byKey=key=>routes.find(r=>r.key===key)||routes[1]
export const finalDistance=4500
export const finalHeight=(finalDistance+310)*Math.tan(3*rad)
export const onFinal=r=>worldPoint(r,0,-r.length/2-finalDistance)
export function stripAt(pos,margin=0){
 return strips.find(s=>{const {along,cross}=localPoint(s,pos)
  return Math.abs(cross)<=s.width/2&&Math.abs(along)<=s.length/2+margin})
}
export function nearestStrip(pos){
 let best=strips[0],nearest=Infinity
 for(const s of strips){
  const {along,cross}=localPoint(s,pos)
  const d=cross**2+Math.max(0,Math.abs(along)-s.length/2)**2
  if(d<nearest){nearest=d;best=s}
 }
 return best
}
export function direction(f){
 const r=f.target,p=localPoint(r,f.pos),along=-p.along-r.length/2
 const onAxis=Math.abs(p.cross)<r.width*.8&&along<=0&&along>=-r.length&&f.agl<100&&f.vel.x*r.dx+f.vel.z*r.dz>0
 const aim=onAxis?worldPoint(r,0,r.length/2):r.threshold
 const bearing=onAxis&&Math.abs(p.cross)<1?r.heading*rad:Math.atan2(aim.x-f.pos.x,f.pos.z-aim.z)
 const delta=bearing-f.heading*rad
 return {remaining:onAxis?Math.max(0,r.length+along):null,distance:Math.hypot(along,p.cross),bearing:(Math.round(bearing/rad)+360)%360||360,
  delta:Math.atan2(Math.sin(delta),Math.cos(delta)),along,cross:p.cross}
}
