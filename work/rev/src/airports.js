// Local tangent plane. X east, -Z north, in metres. OurAirports ARPs, Dec 2026.
// At LTAF/LTAG the additional left strip is fictional. LTDB alignment is approximate.
const rad=Math.PI/180
export const region={west:-60000,east:60000,north:-50000,south:50000}
function field(code,name,lat,lon,h,heading,n,length,width,role){
 const dx=Math.sin(heading*rad),dz=-Math.cos(heading*rad)
 const x=(lon-35.280399)*89025,z=(36.982201-lat)*110980
 const offset=code==='LTDB'?0:520
 return {code,name,h,heading,n,length,width,role,dx,dz,x:x+offset*dz,z:z-offset*dx,arp:{x,z}}
}
export const airports=[
 field('LTAG','İncirlik',37.002102,35.4259,72.54,52.9,'05',3048,45,'Üs'),
 field('LTAF','Şakirpaşa',36.982201,35.280399,19.81,54,'05',2750,45,'Şehir'),
 field('LTDB','Çukurova',36.891478,35.071235,10.67,35,'03',3500,60,'Uluslararası')
]
export function worldPoint(a,lateral,along){
 return {x:a.x-a.dz*lateral+a.dx*along,z:a.z+a.dx*lateral+a.dz*along}
}
export function localPoint(a,p){
 const x=p.x-a.x,z=p.z-a.z
 return {cross:-a.dz*x+a.dx*z,along:a.dx*x+a.dz*z}
}
export const strips=airports.flatMap(a=>[-1,1].map(side=>({
 ...a,...worldPoint(a,side*520,0),side,id:a.code+(side<0?'L':'R'),fictional:a.code!=='LTDB'&&side<0,
 ends:[a.n+(side<0?'L':'R'),String(Number(a.n)+18)+(side<0?'R':'L')]
})))
export const routes=strips.flatMap(s=>s.ends.map((number,i)=>{
 const sign=i?-1:1,heading=s.heading+i*180,threshold=worldPoint(s,0,-sign*s.length/2)
 return {...s,sign,heading,dx:s.dx*sign,dz:s.dz*sign,threshold,key:s.code+'-'+number,number,label:s.name+' '+number}
}))
const legacy={B0:1,B1:0,W0:8,W1:9,E0:10,E1:11}
export const byKey=key=>routes.find(r=>r.key===key)||routes[legacy[key]]||routes[3]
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
export function nextTarget(f){
 f.target=routes[(routes.findIndex(r=>r.key===f.target.key)+1)%routes.length]
 return f.target
}
export function arrival(f){
 if(f.mode!=='runway')return f.origin
 return f.origin.code==='LTDB'?byKey('LTAG-05R'):byKey('LTDB-21R')
}
