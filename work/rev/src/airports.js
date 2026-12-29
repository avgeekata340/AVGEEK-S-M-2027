import extra from './meydanlar.json' with {type:'json'}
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
,
 // Every other Turkish field, from OurAirports runway ends. See work/maps/meydan.py.
 ...extra.map(e=>({...e,n:e.runways[0].ends[0],arp:{x:e.x,z:e.z},role:e.kind==='base'?'Üs':e.intl?'Uluslararası':e.kind==='civil'?'Şehir':'Küçük meydan',
  dx:Math.sin(e.heading*rad),dz:-Math.cos(e.heading*rad),// Ground is level out to the farthest building of the field.
  clear:((c,w)=>[Math.max(c[0],w||0),c[1],c[2]])(e.wet?[380,520,300]:e.kind==='small'?[520,650,700]:[930,1030,1200],e.flat),valley:.027,both:true,generic:true}))
]
for(const a of airports){a.icao??=a.code;a.half??={LTAG:950,LTAF:900,LTDB:950,LTFG:600,LTAN:950}[a.code]}
// Fields by 20 km square, so that nearby ones are found without a search.
const bins=new Map(),bin=20000
for(const a of airports)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 const key=(Math.floor(a.x/bin)+i)+':'+(Math.floor(a.z/bin)+j);let list=bins.get(key);if(!list)bins.set(key,list=[]);list.push(a)
}
const none=[]
// Every field within at least 20 km of the point.
export const fieldsNear=(x,z)=>bins.get(Math.floor(x/bin)+':'+Math.floor(z/bin))||none
// Inside the airport fence, or within pad metres of it.
export function airside(x,z,pad=0){
 return fieldsNear(x,z).some(a=>{
  if(Math.abs(x-a.x)>5200+pad||Math.abs(z-a.z)>5200+pad)return false
  const u=x-a.x,v=z-a.z
  return Math.abs(-a.dz*u+a.dx*v)<a.half+pad&&Math.abs(a.dx*u+a.dz*v)<a.length/2+600+pad
 })
}
export function worldPoint(a,lateral,along){
 return {x:a.x-a.dz*lateral+a.dx*along,z:a.z+a.dx*lateral+a.dz*along}
}
export function localPoint(a,p){
 const x=p.x-a.x,z=p.z-a.z
 return {cross:-a.dz*x+a.dx*z,along:a.dx*x+a.dz*z}
}
export const strips=airports.flatMap(a=>{
 if(a.generic)return a.runways.map((r,i)=>{
  const q=localPoint(a,r),side=a.runways.length>1?(i?1:-1):0
  return {...a,x:r.x,z:r.z,length:r.length,width:r.width,offset:q.cross,shift:q.along,side,id:a.code+r.ends[0],ends:r.ends}
 })
 return (a.pair?[-1,1]:[0]).map(side=>{
  const offset=side*a.pair, suffix=side<0?'L':side>0?'R':''
  return {...a,...worldPoint(a,offset,0),width:side===1&&a.code==='LTDB'?60:45,offset,shift:0,side,id:a.code+suffix,
  ends:[a.n+suffix,String(Number(a.n)+18)+(side<0?'R':side>0?'L':'')]}
 })
})
export const routes=strips.flatMap(s=>s.ends.map((number,i)=>{
 const sign=i?-1:1,heading=s.heading+i*180,threshold=worldPoint(s,0,-sign*s.length/2)
 return {...s,sign,heading,dx:s.dx*sign,dz:s.dz*sign,threshold,key:s.code+'-'+number,number,label:(s.sides?s.sides[s.side>0?1:0]:s.name)+' '+number}
}))
// ---- TCG Anadolu, at anchor in the Gulf of İzmir off the naval yard. Its own
// axes: x to starboard, s towards the bow, both from amidships.
export const sea=(()=>{
 const heading=285,lat=38.432,lon=26.985,x=(lon-35.2)*89040,z=(36.97-lat)*110970
 return {code:'TCGA',icao:'TCGA',name:'TCG Anadolu',kind:'civil',role:'Gemi',sea:true,h:19,heading,n:'28',length:202,width:32,pair:0,half:16,x,z,arp:{x,z},lat,lon,dx:Math.sin(heading*rad),dz:-Math.cos(heading*rad)}
})()
export const LINE=-6.5,WIRES=[-75,-65,-55,-45]
// The ramp keeps to the port side; to starboard, ahead of the island, the deck widens into the apron.
const RAMP=41,BOW=89,SIDE=.5,ROUND=48/Math.sin(12*rad)
// Height of the flight deck under a point, or null beside the ship.
export function deckAt(p){
 const u=p.x-sea.x,v=p.z-sea.z;if(u>130||u<-130||v>130||v<-130)return null
 const x=-sea.dz*u+sea.dx*v,s=sea.dx*u+sea.dz*v
 if(x<-16||s<-113||s>(x<SIDE?BOW:88)||x>16+Math.max(0,Math.min(7,s-35)))return null
 return sea.h+(x<SIDE&&s>RAMP?ROUND-Math.sqrt(ROUND*ROUND-(s-RAMP)**2):0)
}
// Upward slope of the ramp at the bow, in radians.
export function deckSlope(p){const {cross:x,along:s}=localPoint(sea,p);return x<SIDE&&s>RAMP?Math.asin(Math.min(1,(s-RAMP)/ROUND)):0}
export const deck={...sea,...worldPoint(sea,LINE,-12),offset:0,shift:0,side:0,id:'TCGA28',ends:['28','10']}
export const shipRoute={...deck,sign:1,threshold:worldPoint(sea,LINE,-113),key:'TCGA-28',number:'28',label:'TCG Anadolu 28'}
// Everything one can leave from or arrive at, the ship included.
export const places=[...airports,sea],lanes=[...strips,deck],ways=[...routes,shipRoute]
// The naval yard at Alaybey: middle of the quay front, and the way the water lies.
export const yard=(()=>{const a=151*rad;return {x:(27.1207-35.2)*89040,z:(36.97-38.4535)*110970,dx:Math.sin(a),dz:-Math.cos(a),turn:a}})()
export function inYard(x,z,pad=0){const u=x-yard.x,v=z-yard.z;if(Math.abs(u)>420+pad||Math.abs(v)>420+pad)return false;const s=yard.dx*u+yard.dz*v;return Math.abs(-yard.dz*u+yard.dx*v)<284+pad&&s>-124-pad&&s<12+pad}
export const byKey=key=>ways.find(r=>r.key===key)||routes[1]
export const finalDistance=4500
export const finalHeight=(finalDistance+310)*Math.tan(3*rad)
export const finalFor=r=>r.sea?(finalDistance+62)*Math.tan(3*rad):finalHeight
export const onFinal=r=>worldPoint(r,0,-r.length/2-finalDistance)
export function stripAt(pos,margin=0){
 if(deckAt(pos)!==null)return deck
 return strips.find(s=>{if(Math.abs(s.x-pos.x)>5000||Math.abs(s.z-pos.z)>5000)return false;const {along,cross}=localPoint(s,pos)
  return Math.abs(cross)<=s.width/2&&Math.abs(along)<=s.length/2+margin})
}
export function nearestStrip(pos){
 if(Math.abs(pos.x-sea.x)<5000&&Math.abs(pos.z-sea.z)<5000)return deck
 let best=strips[0],nearest=Infinity
 const close=fieldsNear(pos.x,pos.z)
 for(const s of close.length?strips.filter(s=>close.some(a=>a.code===s.code)):strips){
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
