// The small things that stand off the Raptor's skin: formation strips, static
// dischargers, antennas, light lenses, fairings and doors. Each one is counted.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const at=d=>d-9.9
export function fittings(jet,{F,controls,white,dark,chrome,coat,drape,skinTop}){
 const tally={},add=(kind,n=1)=>tally[kind]=(tally[kind]||0)+n
 const slime=new T.MeshStandardMaterial({color:0xaeb39c,emissive:0x6d7a3e,emissiveIntensity:.08,metalness:.2,roughness:.45});slime.name='Formation'
 const edging=new T.MeshStandardMaterial({color:0x3b3f45,metalness:.15,roughness:.76})
 const grey=new T.MeshStandardMaterial({color:0x50545a,metalness:.12,roughness:.8});grey.name='Trim'
 const wick=new T.MeshStandardMaterial({color:0x26282c,metalness:.3,roughness:.6})
 const red=new T.MeshStandardMaterial({color:0x8d1f18,emissive:0x3a0704,metalness:.2,roughness:.15}),green=new T.MeshStandardMaterial({color:0x147a4d,emissive:0x043019,metalness:.2,roughness:.15}),clear=new T.MeshStandardMaterial({color:0xdfe4e6,metalness:.6,roughness:.1})
 const buckets=new Map()
 // Static parts are joined by material so they cost a handful of draw calls.
 const put=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const g=geo.index?geo.toNonIndexed():geo;g.deleteAttribute('uv')
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)))
  if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(g)
 }
 const box=(w,h,l)=>new T.BoxGeometry(w,h,l)
 // A flat shape seen from above, extruded to a thin chamfered plate.
 const plate=(pts,t)=>new T.ExtrudeGeometry(new T.Shape(pts.map(([x,d])=>new T.Vector2(x,d))),{depth:t,bevelEnabled:true,bevelThickness:t*.4,bevelSize:t*.6,bevelSegments:1}).rotateX(Math.PI/2)
 // body section at a station
 const row=d=>{const i=Math.max(1,F.findIndex(r=>r[0]>=d)),a=F[i-1],b=F[i],k=(d-a[0])/(b[0]-a[0]);return a.map((v,n)=>v+(b[n]-v)*k)}
 // on the upper flank between shoulder (t=0) and chine (t=1)
 const flank=(s,d,t,off=.012)=>{const r=row(d);return new T.Vector3(s*(r[3]+(r[1]-r[3])*t+off),r[4]+(r[2]+.015-r[4])*t+off,at(d))}
 const strip=(a,b,w,h,m)=>{
  const dir=b.clone().sub(a),g=box(w,h,dir.length())
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize()))
  const c=a.clone().add(b).multiplyScalar(.5);put(g,m,c.x,c.y,c.z)
 }
 for(const s of [-1,1]){
  // formation strips: nose, boom, wing tip and fin
  strip(flank(s,3.3,.55),flank(s,4.35,.55),.045,.012,slime);add('formasyon ışığı')
  put(box(.012,.04,.62),slime,s*6.826,2.27-(6.82-2.1)*.056,at(12.75));add('formasyon ışığı')
  const lean=28*Math.PI/180,fin=(u,d)=>new T.Vector3(s*(1.72+u*Math.sin(lean)+(.085-.011*u)*Math.cos(lean)),2.42+u*Math.cos(lean)-(.085-.011*u)*Math.sin(lean),at(d))
  {
   const half=.1-.061*(2.34+.12)/2.78+.009,n=new T.Vector3(s*Math.cos(lean),-Math.sin(lean),0),up=new T.Vector3(s*Math.sin(lean),Math.cos(lean),0),c=new T.Vector3(s*(1.72+2.34*Math.sin(lean)),2.42+2.34*Math.cos(lean),at(14.62)).addScaledVector(n,half)
   put(box(.62,.055,.008).applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),up,n)),slime,c.x,c.y,c.z);add('formasyon ışığı')
  }
  strip(new T.Vector3(s*2.33,2.19,at(14.55)),new T.Vector3(s*2.14,2.22,at(15.5)),.012,.04,slime);add('formasyon ışığı')
  // static dischargers off the wing tip and the fin
  const y=x=>2.27-(x-2.1)*.056
  for(const [x,d] of [[6.48,13.95],[6.64,13.72],[6.77,13.33]]){put(new T.CylinderGeometry(.004,.007,.24,6).rotateX(Math.PI/2),wick,s*x,y(x),at(d+.1));add('statik deşarj çubuğu')}
  for(const [u,d] of [[2.72,15.66],[2.91,15.42]]){const p=fin(u,d);put(new T.CylinderGeometry(.004,.007,.22,6).rotateX(Math.PI/2),wick,s*(1.72+u*Math.sin(lean)),p.y,at(d+.09));add('statik deşarj çubuğu')}
  // light lenses
  put(new T.SphereGeometry(.045,10,8).scale(.6,.8,2.2),s<0?red:green,s*6.81,y(6.81),at(12.42));add('seyir lambası camı')
  // air-data plates and angle-of-attack vanes on the nose
  for(const [d,t] of [[2.0,.62],[2.55,.45]]){const p=flank(s,d,t,.006);put(box(.07,.006,.11),edging,p.x,p.y,p.z,0,0,-s*.62);add('hava veri plakası')}
  // chaff and flare dispensers in the lower flanks
  for(let i=0;i<4;i++){
   const d=9.95+i*.34,r=row(d),x=(r[1]+r[7])/2+.04,yy=(r[2]+r[8])/2-.05,tilt=Math.atan2(r[2]-r[8],r[1]-r[7])
   put(box(.3,.014,.27),edging,s*x,yy,at(d),0,0,s*tilt);put(box(.24,.016,.2),dark,s*(x+.004),yy-.004,at(d),0,0,s*tilt);add('flare atıcı kapağı')
  }
  // flush pylon stations under each wing
  for(const x of [3.35,4.55]){put(plate([[-.07,-.55],[.07,-.55],[.07,.55],[-.07,.55]],.004),grey,s*x,y(x)-.1,at(x<4?11.6:12.2));add('pilon yuvası')}
  put(new T.CylinderGeometry(.07,.07,.02,16),edging,s*3.9,y(3.9)-.1,at(12.4));add('kriko noktası')
  // actuator fairings over the flap roots
  for(const k of [-.34,.34]){put(new T.CylinderGeometry(.012,.04,.3,8).rotateX(Math.PI/2).scale(1,.4,1),grey,s*.9+k,2.452,at(16.25));add('nozul eyleyici kaporta')}
 }
 // stabilator dischargers travel with the surfaces
 controls.stabs.forEach((pivot,i)=>{
  const s=i?1:-1
  for(const [x,d] of [[4.36,17.2],[4.47,16.92]]){
   const o=new T.Mesh(new T.CylinderGeometry(.004,.007,.22,6).rotateX(Math.PI/2),wick);o.position.set(s*(x-2.35),0,d-16+.08);pivot.add(o);add('statik deşarj çubuğu')
  }
 })
 // gun muzzle door in the right wing root
 put(drape([[1.52,8.6],[1.72,8.6],[1.76,9.3],[1.54,9.3]],.01),grey);add('top ağzı kapağı')
 // refuelling receptacle lamps and door edge
 for(const s of [-1,1]){put(new T.SphereGeometry(.03,8,6).scale(1,.4,1),clear,s*.24,skinTop(.24,9.5)+.004,at(9.5));add('yakıt ikmal lambası')}
 // beacons, tail light, blade antennas
 put(new T.SphereGeometry(.07,12,8,0,Math.PI*2,0,Math.PI/2).scale(1,.6,1.6),red,0,skinTop(0,11.4)+.002,at(11.4));add('çarpışma lambası')
 put(new T.SphereGeometry(.07,12,8,0,Math.PI*2,0,Math.PI/2).scale(1,.6,1.6),red,0,row(13.05)[8]-.01,at(13.05),Math.PI);add('çarpışma lambası')
 put(new T.SphereGeometry(.035,8,6),clear,0,2.12,at(17.46));add('kuyruk lambası')
 for(const d of [4.9,13.6]){put(new T.ExtrudeGeometry(new T.Shape([[-.11,.02],[.13,.02],[.15,-.12],[.05,-.12]].map(([z,h])=>new T.Vector2(z,h))),{depth:.012,bevelEnabled:false}).translate(0,0,-.006).rotateY(-Math.PI/2),edging,0,row(d)[8],at(d));add('anten')}
 // arrester hook fairing under the tail
 put(new T.CylinderGeometry(.03,.14,2.1,10).rotateX(Math.PI/2).scale(1,.55,1),grey,0,row(14.8)[8]-.015,at(15));add('kanca kaportası')
 put(box(.07,.035,.22),edging,0,row(14.8)[8]-.018,at(16.08));add('kanca ucu')
 for(const [m,list] of buckets){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=true;o.receiveShadow=false;jet.add(o)}
 return {count:Object.values(tally).reduce((a,b)=>a+b,0),tally,lamps:slime}
}
