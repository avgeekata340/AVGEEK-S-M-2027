import {DecalGeometry} from 'three/addons/geometries/DecalGeometry.js'
// USMC F-35B. Metres, nose -Z. RAF Lightning dimensions 15.6 × 10.7 × 4.36.
import * as T from 'three'
import {group,mesh,mat,bulb,rod,pipe,ring,paint,batch,clamp,tau} from './geo.js'
import {sheet,facet,spline} from './f22.js'
import {exhausts} from './plume.js'
import {aircraftFinish} from './finish.js'
const smooth=T.MathUtils.smoothstep
export function lightning(){
 const jet=new T.Group(),fixed=group(jet),metal=mat(0x7d8187,.68,.35),coat=mat(0x525862,.29,.62),edge=mat(0x777e88,.23,.66),dark=mat(0x16191f,.3,.64),rubber=mat(0x121316,0,.88),white=mat(0xc3c6c7,.26,.45),glass=mat(0x473e3b,.24,.155,{transparent:true,opacity:.735,depthWrite:false})
 const legs=[],surfaces=[]
 function panel(p,m,pts){
  const g=facet(pts);m.side=T.DoubleSide
  return mesh(p,g,m)
 }
 // Shared stencil atlas. Small service text is representative, not a serial record.
 const labels=['star','01','RESCUE','DANGER','INTAKE','VMFA-242','SERVICE','MARINES','F-35B','NO STEP','CAUTION']
 const atlas=paint(2048,1024,c=>{
  for(const [i,id] of labels.entries()){
   c.save();c.translate(i%4*512,Math.floor(i/4)*256)
   c.fillStyle=c.strokeStyle='#afb2b1';c.textAlign='center';c.lineWidth=9
   if(id==='star'){
   c.fillStyle='#a5a8ac';c.fillRect(24,89,464,79);c.beginPath();c.arc(256,128,112,0,tau);c.fill()
   c.fillStyle='#525861';c.fillRect(35,103,442,51);c.beginPath();c.arc(256,128,99,0,tau);c.fill()
   c.fillStyle='#a5a8ac';c.fillRect(35,119,442,18);c.beginPath()
   for(let i=0;i<10;i++){const a=i*tau/10,r=i%2?36:94;c.lineTo(256+r*Math.sin(a),128-r*Math.cos(a))}c.fill()
   }else if(id==='DANGER'){
    c.beginPath();c.moveTo(256,228);c.lineTo(445,28);c.lineTo(67,28);c.closePath();c.stroke()
    c.font='bold 43px sans-serif';c.fillText('DANGER',256,85);c.font='bold 28px sans-serif';c.fillText('EJECTION',256,121);c.fillText('SEAT',256,153)
   }else if(id==='INTAKE'){
    c.lineWidth=23;c.beginPath();c.moveTo(56,38);c.lineTo(421,130);c.lineTo(56,218);c.stroke()
    c.font='bold 36px sans-serif';c.fillText('JET INTAKE',185,141,171)
   }else if(id==='RESCUE'){
    c.strokeRect(108,49,371,158);c.beginPath();c.moveTo(17,128);c.lineTo(92,46);c.lineTo(92,210);c.fill()
    c.font='bold 109px sans-serif';c.fillText(id,294,168,344)
   }else if(id==='SERVICE'){
    c.strokeRect(22,31,468,194);c.font='bold 88px sans-serif';c.fillText('SERVICE',256,113);c.fillText('ACCESS',256,201)
   }else{
    if(id==='VMFA-242'||id==='01')c.fillStyle='#c49c51'
    c.font='bold 219px sans-serif';c.fillText(id,256,204,469)
   }
   c.restore()
  }
 })
 const ink=mat(0xffffff,.14,.73,{map:atlas,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const lettering=group(jet)
 function stamp(target,id,x,y,z,w,h,side){
  const rotation=side?new T.Euler(0,side*Math.PI/2,0):new T.Euler(-Math.PI/2,0,0)
  const geo=new DecalGeometry(target,new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,.47))
  const uv=geo.attributes.uv,n=labels.indexOf(id)
  for(let i=0;i<uv.count;i++)uv.setXY(i,(n%4+uv.getX(i))/4,(3-Math.floor(n/4)+uv.getY(i))/4)
  mesh(lettering,geo,ink)
 }
 // Half breadth, keel, chine and crown at each longitudinal station.
 const body=[[-7.8,.018,2.03,2.05,2.07],[-7.46,.22,1.9,2.08,2.29],[-6.7,.48,1.65,2.13,2.49],[-5.8,.64,1.42,2.17,2.65],[-4.9,.73,1.29,2.17,2.72],[-4,.81,1.23,2.17,2.73],[-3.28,.882,1.244,2.17,2.723],
  [-2.32,1.197,1.263,2.149,2.657],[-1.32,1.261,1.25,2.127,2.636],
  [.6,1.271,1.27,2.11,2.439],[2.9,1.318,1.316,2.09,2.415],[3.86,1.33,1.319,2.04,2.55],[4.37,1.318,1.327,2.024,2.69],[4.61,1.094,1.318,2,2.701],[4.82,.905,1.302,2,2.711]]
 function section([z,w,b,y,t]){
  const blend=smooth(z,-3.28,-1.4)*(1-smooth(z,2.8,4.65))
  const half=[[0,t],[.31-.072*blend,t-.035],[.59-.069*blend,y+(t-y)*(.69-.19*blend)],[.86,y+(t-y)*(.32-.113*blend)],[1,y],[.94,y-(y-b)*.28],[.81,b+.14*(y-b)],[.6,b+.02],[0,b]]
  return [...half,...half.slice(0,-1).reverse().map(([x,h])=>[-x,h])].map(([x,h])=>[x*w,h,z])
 }
 function shell(p,m,rows){
  const g=sheet(rows,true);m.side=T.DoubleSide;return mesh(p,g,m)
 }
 const seam=mat(0x3d434b,.24,.68),fastener=mat(0x88909a,.48,.55)
 // Skin lines and flush fasteners are batched with the stationary airframe.
 function line(points,r=.006,m=seam){
  for(let i=1;i<points.length;i++)rod(fixed,m,points[i-1],points[i],r,r,6)
 }
 // Low-visibility grey finish. Draw RAM borders in the UV space of
 // each surface so the panel colour follows the wing and spine at all angles.
 function skin(target,isWing){
  const g=target.geometry,points=g.attributes.position,uv=[]
  for(let i=0;i<points.count;i++){
   const x=Math.abs(points.getX(i)),z=points.getZ(i)
   uv.push(isWing?x/5.5:x/1.6,1-(z+(isWing?3.6:6))/(isWing?7.5:11))
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  target.material=isWing?wingSkin:bodySkin
 }
 function finishMap(isWing){
  const map=paint(1024,2048,c=>{
   c.fillStyle='#525862';c.fillRect(0,0,1024,2048)
   c.scale(1024/(isWing?5.5:1.6),2048/(isWing?7.5:11));c.translate(0,isWing?3.6:6)
   function tape(points,width=.044,tint='#69707b',fill){
    c.beginPath();points.forEach(([x,z])=>c.lineTo(x,z))
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    c.lineWidth=width;c.strokeStyle=tint;c.stroke()
    c.lineWidth=.006;c.strokeStyle='#454d58';c.stroke()
   }
   if(isWing){
    tape([[1.42,-.72],[1.56,-.24],[2.1,.143],[5.26,2.18],[5.34,2.26]],.107,'#737a84')
    tape([[1.81,.313],[2.12,.51],[2.12,.598],[2.33,.735],[2.41,.708],[4.79,2.22],[4.87,2.17],[5.31,2.458]],.049)
    tape([[1.87,3.656],[3.48,3.445],[3.58,3.33],[3.73,3.41],[5.31,3.19]],.056)
    tape([[2.18,1.12],[2.65,1.418],[2.65,1.99],[2.12,2.058],[2.12,1.181]],.022,'#646c77','#4e555f')
    tape([[1.55,-.15],[1.678,.2],[1.679,2.38],[1.556,2.5],[1.556,3.26],[1.775,3.68]],.06)
   }else{
    tape([[.43,-5.71],[.507,-5.62],[.51,-5.49],[.606,-5.387],[.612,-5.236],[.68,-5.162]],.034)
    tape([[.48,-3.72],[.536,-3.201],[.74,-2.973],[.829,-2.96],[.915,-2.683],[1.264,-2.323]],.046)
    tape([[0,-.414],[.408,-.414],[.606,-.212],[.606,.719],[.52,.818],[.52,1.266],[.392,1.393],[0,1.393]],.044,'#676f78','#4b525d')
    tape([[0,-.212],[.258,-.212],[.41,-.06],[.41,.419],[0,.419]],.022)
    tape([[.814,-1.13],[.85,-.304],[.948,-.205],[.948,1.93],[.801,2.096],[.801,3.16]],.05)
    tape([[0,1.816],[.454,1.816],[.632,1.993],[.632,2.758],[.49,2.89],[0,2.89]],.033,'#656d79','#555c67')
    for(const z of [-.056,2.033,2.602]){c.fillStyle='#414854';c.beginPath();c.arc(.246,z,.04,0,tau);c.fill()}
   }
  })
  return mat(0xffffff,.29,.62,{map,side:T.DoubleSide})
 }
 const wingSkin=finishMap(true),bodySkin=finishMap(false)
 const hull=spline(body,6).map(section)
 // Dish the centre beneath the rotor instead of stacking a pedestal on the skin.
 for(const row of hull)for(const point of row){
  const [x,y,z]=point
  if(y>2.23)point[1]-=.19*(1-smooth(Math.hypot(x,z+1.62),.64,1.04))
 }
 shell(fixed,edge,hull.slice(0,19));const fuselage=shell(fixed,coat,hull.slice(18));skin(fuselage,false)
 for(const i of [18,28,46,62])pipe(fixed,dark,hull[i],.008,60)
 const bow=spline([[-5.99,.022,2.61,2.625],[-5.58,.292,2.61,2.91],[-4.93,.445,2.61,3.225],[-4.38,.463,2.61,3.295],[-3.76,.428,2.65,3.19],[-3.07,.277,2.72,2.938],[-2.87,.04,2.8,2.826]],6).map(([z,w,b,t])=>Array.from({length:25},(_,i)=>[w*Math.cos(i*Math.PI/24),b+(t-b)*Math.sin(i*Math.PI/24)**.67,z]))
 shell(jet,glass,bow);glass.side=T.BackSide;for(const i of [6,28,32])pipe(fixed,coat,bow[i],i===6?.017:.031)
 for(const i of [0,24])pipe(fixed,edge,bow.map(row=>row[i]),.04)
 // Seat, harness, helmet shell, oxygen mask and hose seen through the hood.
 const suit=mat(0x565944,.04,.86),visor=mat(0x151923,.54,.089),strap=mat(0xa59b76,.05,.68)
 bulb(fixed,dark,0,2.719,-4.48,.396,.06,.804)
 bulb(fixed,dark,0,2.875,-4.224,.255,.297,.128)
 bulb(fixed,suit,0,2.793,-4.54,.246,.208,.162)
 bulb(fixed,suit,0,2.925,-4.538,.109,.137,.113)
 bulb(fixed,edge,0,3.046,-4.559,.155,.171,.167)
 bulb(fixed,visor,0,3.071,-4.648,.152,.115,.127)
 bulb(fixed,dark,0,2.958,-4.713,.084,.079,.074)
 pipe(fixed,rubber,[[0,2.95,-4.739],[.026,2.852,-4.814],[.134,2.796,-4.78],[.15,2.714,-4.676]],.022)
 for(const s of [-1,1]){
  bulb(fixed,suit,s*.215,2.784,-4.549,.085,.119,.146)
  bulb(fixed,metal,s*.142,3.019,-4.537,.024,.062,.055)
  pipe(fixed,strap,[[s*.103,2.775,-4.706],[s*.153,2.906,-4.616],[s*.183,2.89,-4.39]],.026)
  rod(fixed,dark,[s*.208,2.78,-4.51],[s*.192,2.716,-4.843],.069,.049)
 }
 for(const i of [1,23])pipe(fixed,dark,bow.slice(5,-4).map(r=>r[i]),.018)
 bulb(fixed,visor,0,1.418,-6.02,.211,.166,.37)
 function foil(p,m,a,b){
  const span=Math.abs(b[0]-a[0]),sections=[a,b]
  // Keep the planform dimensions, easing the last centimetres around each tip.
  if(span>1.9){
   sections.pop()
   const radius=Math.min(.14,(b[3]-b[2])*.245)
   for(let i=0;i<=7;i++){
    const t=i*Math.PI/14,d=radius*(1-Math.sin(t)),cut=radius*(1-Math.cos(t))
    const q=b.map((v,j)=>v+(a[j]-v)*d/span)
    q[2]+=cut;q[3]-=cut;q[4]*=.24+.76*Math.cos(t);sections.push(q)
   }
  }
  const rows=sections.map(([x,y,l,r,h])=>Array.from({length:33},(_,i)=>{const u=i*tau/32,k=(1-Math.cos(u))/2;return [x,y+h*Math.sin(u)*(1.3-k),l+(r-l)*k]}))
  shell(p,m,rows);for(const row of [rows[0],rows.at(-1)])panel(p,m,row.slice(0,-1))
 }
 for(const s of [-1,1]){
  // Diverterless intakes with a raked lip and inset compressor shadow.
  const mouth=[[.807,2.235,-4.125],[1.576,2.159,-3.75],[1.54,2.053,-3.687],[1.398,1.562,-3.445],[1.31,1.484,-3.433],[1.068,1.365,-3.46],[.861,1.487,-3.672],[.945,1.87,-3.87],[.807,2.235,-4.125]].map(([x,y,z])=>[s*(.8+(x-.8)*.754),2+(y-2)*.874,z])
  const throat=mouth.map(([x,y,z])=>[x*.947,1.87+(y-1.87)*.78,z+.396])
  shell(fixed,dark,[mouth,throat]);panel(fixed,rubber,throat)
  const duct=[mouth,mouth.map(([x,y,z])=>[x*1.037,y,z+.59]),mouth.map(([x,y])=>[x*1.06,y,-2.22]),mouth.map(([x,y])=>[x*.902,y,-.53])]
  const inlet=shell(fixed,coat,duct)
  for(let i=1;i<6;i++)rod(fixed,edge,mouth[i-1],mouth[i],.019)
  // A continuous low compression ramp leading into the inlet.
  shell(fixed,coat,[[.588,-4.91,.014],[.685,-4.633,.061],[.741,-4.42,.103],[.8,-4.107,.112],[.81,-3.91,.15]].map(([x,z,h])=>Array.from({length:13},(_,i)=>[s*(x+h*Math.sin(i*Math.PI/12)-.044*(1-i/12)),1.526+.688*i/12,z-.29*(i/12-.5)])))
  // Each span station carries its own camber. Blend into the chine inboard.
  const stations=[
   [.51,2.121,-3.49,3.64,.224],[.888,2.11,-3.39,3.673,.166],
   [1.155,2.105,-3.15,3.728,.141],[1.341,2.101,-2.28,3.75,.121],
   [1.481,2.099,-.718,3.754,.12],[1.83,2.094,-.245,3.75,.121],
   [2.13,2.078,.058,3.715,.117],[3.66,2.03,1.027,3.506,.086],
   [5.23,1.979,2.047,3.291,.052],[5.31,1.975,2.104,3.28,.045],
   [5.343,1.973,2.161,3.275,.028],[5.35,1.973,2.205,3.274,.011]]
  const wingPoint=([x,y,l,r,h],k,t=1)=>[s*x,y+t*h*2*Math.sqrt(k*(1-k))*(1.36-.82*k),l+(r-l)*k]
  const frames=stations.map(q=>Array.from({length:49},(_,i)=>wingPoint(q,(1-Math.cos(i*tau/48))/2,i<=24?1:-1)))
  const airfoil=shell(fixed,coat,frames);skin(airfoil,true);panel(fixed,coat,frames.at(-1).slice(0,-1))
  foil(fixed,coat,[s*.93,2.077,3.32,4.756,.157],[s*1.83,2.094,3.75,4.546,.048])
  const flap=group(jet,s*1.83,2.094,3.75)
  const axis=new T.Vector3(s*3.52,-.121,-.476).normalize()
  foil(flap,coat,[0,0,.01,.796,.056],[s*3.516,-.121,-.465,-.012,.034])
  surfaces.push({s,flap,axis})
  // Slat outline, removable access panel seams, hinge line and fastener runs.
  for(const k of [.14645,.69134]){
   const path=stations.slice(5,10).map(q=>wingPoint(q,k))
   line(path,.006)
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(Math.abs(a[0]-b[0])/.114)
    for(let j=0;j<n;j++){
     const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/n)
     bulb(fixed,fastener,x,y+.001,z,.009,.005,.009)
    }
   }
  }
  for(const i of [5,7,8])line(frames[i].slice(6,23),.005)
  line(stations.slice(5).map(q=>wingPoint(q,0)),.011,edge)
  line(stations.slice(5).map(q=>wingPoint(q,1)),.012,seam)
  // Taper the two tail booms into the upper engine shroud, carrying the fins
  // and stabilator bearings continuously aft of the wing root.
  const boom=spline([[2.49,1.29,.305,2.042,.097],[3.32,1.268,.391,2.035,.195],
   [4.34,1.223,.436,2.028,.251],[5.29,1.126,.512,2.018,.249],
   [5.96,1.118,.471,2.005,.16],[6.396,1.108,.421,1.987,.083],[6.572,1.087,.369,1.983,.047]],5)
  const rails=boom.map(([z,x,w,y,h])=>Array.from({length:33},(_,i)=>{
   const a=i*tau/32
   return [s*(x+w*Math.cos(a)),y+h*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.73,z]
  }))
  const fairing=shell(fixed,coat,rails);panel(fixed,seam,rails.at(-1).slice(0,-1))
  line(rails.map(r=>r[4]),.007)
  for(const i of [9,20,25])line(rails[i].slice(0,16),.006)
  rod(fixed,metal,[s*1.39,2,5.525],[s*1.59,2,5.525],.1,.081)
  const tail=group(jet,s*1.028,2,5.5)
  foil(tail,coat,[0,0,-.474,2.272,.094],[s*2.556,-.104,.832,1.667,.042]);surfaces.at(-1).tail=tail
  const fin=group(fixed,s*1.279,2.016,3.02)
  fin.rotation.z=-s*.43633
  const v=[[[0,0,0],[0,2.509,2.071],[0,2.566,2.138],[0,2.583,2.202],[0,2.583,3.078],[0,2.561,3.128],[0,2.514,3.143],[0,0,2.81]]]
  for(const k of [-1,1])panel(fin,coat,v[0].map(([x,y,z])=>[k*(.096-.029*y),y,z]))
  for(let i=0;i<v[0].length;i++){const a=v[0][i],b=v[0][(i+1)%v[0].length];panel(fin,edge,[-1,1].flatMap(k=>(k===1?[a,b]:[b,a]).map(([x,y,z])=>[k*(.096-.029*y),y,z])))}
  rod(fin,dark,[s*.098,0,2.18],[s*.026,2.56,2.812],.009)
  // VMFA-242 DT 01, Iwakuni, 2 April 2021. Low visibility port markings.
  const tex=paint(768,768,c=>{
   c.textAlign='center';c.fillStyle='#c09947';c.font='italic bold 62px serif'
   c.fillText('01',672,78);c.font='italic 104px serif'
   c.fillText('D',605,365);c.fillText('T',572,569)
   c.save();c.translate(352,355);c.rotate(-.18)
   c.beginPath();c.moveTo(-89,-100);c.lineTo(89,-100);c.lineTo(74,80);c.lineTo(0,122);c.lineTo(-74,80);c.closePath();c.clip()
   c.fillStyle='#731f2e';c.fillRect(-110,-100,220,230)
   c.fillStyle='#e3ded3'
   for(let a=-1.33;a<1.4;a+=.41){c.beginPath();c.moveTo(0,93);c.lineTo(260*Math.sin(a),93-260*Math.cos(a));c.lineTo(260*Math.sin(a+.19),93-260*Math.cos(a+.19));c.fill()}
   c.fillStyle='#292831';c.beginPath();c.moveTo(-76,-46);c.lineTo(-18,-12);c.lineTo(0,-85);c.lineTo(18,-12);c.lineTo(76,-46);c.lineTo(28,25);c.lineTo(0,76);c.lineTo(-28,25);c.fill();c.restore()
  })
  // Map artwork onto the actual fin polygon so it never floats off the skin.
  const fg=facet(v[0].map(([x,y,z])=>[s*(.099-.029*y),y,z]))
  const uv=[],positions=fg.attributes.position
  for(let n=0;n<positions.count;n++){
   const y=positions.getY(n),u=(positions.getZ(n)-.42*y-.51)/1.73
   uv.push(s<0?u:1-u,y/2.583)
  }
  fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh(fin,fg,mat(0xffffff,.12,.69,{map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}))
  // Project onto the actual tapered surfaces, avoiding flat floating labels.
  const side=(target,id,x,y,z,w,h)=>stamp(target,id,s*x,y,z,w,h,s)
  side(fuselage,'star',.671,1.948,-5.354,.612,.306)
  side(fuselage,'01',.605,2.303,-5.69,.199,.103)
  side(fuselage,'RESCUE',.54,2.439,-4.938,.435,.068)
  side(fuselage,'DANGER',.681,2.318,-4.478,.202,.171)
  side(inlet,'INTAKE',1.393,1.908,-3.244,.348,.354)
  side(inlet,'VMFA-242',1.408,1.941,-2.45,.696,.13)
  side(inlet,'SERVICE',1.37,1.746,-2.51,.259,.063)
  side(fairing,'MARINES',1.598,2.026,4.432,1.06,.188)
  side(fairing,'F-35B',1.547,2.024,5.153,.24,.073)
  for(const x of [2.3,3.47,4.62]){
   const t=(x-1.83)/3.52
   stamp(airfoil,'NO STEP',s*x,2.1,3.585-.396*t,.263,.061,0)
  }
  stamp(fuselage,'CAUTION',s*.419,2.512,.413,.316,.067,0)
  stamp(fuselage,'SERVICE',s*.46,2.41,2.236,.243,.078,0)
 }
 // Lift fan, hinged upper door and lower louvers.
 const fan=group(jet,0,2.542,-1.62),rotor=group(fan),lid=group(jet,0,2.571,-.788)
 rod(fan,dark,[0,-.041,0],[0,0,0],.709,.709,56);ring(fan,metal,0,0,0,.737,.029,'y',64)
 for(let i=0;i<25;i++){const p=group(rotor);p.rotation.y=i*tau/25;panel(p,metal,[[.143,.013,0],[.681,.014,-.13],[.687,.018,-.026],[.158,.027,.063]])}
 bulb(rotor,metal,0,0,0,.163,.051,.163)
 // Circular fan cover clipped only along the narrow hinge chord.
 const profile=Array.from({length:49},(_,i)=>{
  const angle=2.784*(1-i/48)
  return [.817*Math.sin(angle),.812+.867*Math.cos(angle)]
 })
 const lidPoint=([x,z],side,inset,outer)=>{
  const u=side*x*inset,v=.836+(z-.836)*inset
  return [u,(outer?.048:.015)-.06*u*u+.019*Math.sin(v*1.91),-v]
 }
 const perimeter=(inset,outer)=>[...profile.map(q=>lidPoint(q,1,inset,outer)),...profile.slice(0,-1).reverse().map(q=>lidPoint(q,-1,inset,outer))]
 const cover=mat(0xf3f2ec,.04,.76,{emissive:0x535451}),outerCoat=mat(0x616973,.24,.65)
 for(const outer of [true,false]){
  const face=profile.map(q=>Array.from({length:17},(_,i)=>lidPoint(q,i/8-1,1,outer)))
  shell(lid,outer?outerCoat:cover,face)
 }
 const rim=perimeter(1,true),liner=perimeter(1,false)
 // Taper the lift fan surround into the spine, including the hinge recess.
 const seat=liner.map(([x,y,z])=>[x,2.57+y,z-.788])
 const surround=seat.map(([x,y,z])=>[x*1.125,y-.041,(z+1.62)*1.157-1.62])
 const skirt=seat.map(([x,y,z])=>[x*1.58,2.092,(z+1.62)*1.62-1.62])
 const ramp=surround.map(([x,y,z],i)=>[x*.52+skirt[i][0]*.48,y*.61+skirt[i][1]*.39,z*.52+skirt[i][2]*.48])
 shell(fixed,coat,[seat,surround,ramp,skirt])
 shell(fixed,seam,[seat,seat.map(([x,y,z])=>[x*.88,2.479,z])])
 shell(lid,edge,[rim,liner])
 pipe(lid,edge,perimeter(.938,true),.012,100)
 pipe(lid,edge,perimeter(.945,false).map(([x,y,z])=>[x,y-.007,z]),.012,108)
 pipe(lid,seam,rim,.009,108)
 for(const s of [-1,1]){
  rod(lid,metal,[s*.1,.008,0],[s*.287,.008,0],.044)
  pipe(lid,white,[[s*.236,0,0],[s*.372,-.006,-.213],[s*.56,.002,-.479],[s*.637,.005,-.852]],.018)
  rod(lid,metal,[s*.219,-.025,-.031],[s*.379,-.022,-.339],.018)
 }
 const ribs=group(lid)
 for(const [i,[x,y,z]] of perimeter(.898,false).entries()){
  if(i%3===0)bulb(ribs,metal,x,y-.006,z,.008)
 }
 ring(ribs,white,0,-.006,-.758,.105,.008,'y')
 batch(ribs)
 const bat=paint(512,224,c=>{
  c.fillStyle='#5b5a57'
  for(const a of [-1,1]){c.save();c.translate(256,24);c.scale(a,1);c.beginPath();c.moveTo(0,110);c.quadraticCurveTo(86,-24,236,16);c.quadraticCurveTo(109,5,0,181);c.lineTo(0,110);c.fill();c.restore()}
 })
 const mark=mesh(lid,new T.PlaneGeometry(.716,.294),mat(0xffffff,.03,.76,{map:bat,transparent:true,depthWrite:false,side:T.DoubleSide}),0,.012,-1.182)
 mark.rotation.x=-Math.PI/2
 const vanes=[]
 for(let i=0;i<9;i++){const p=group(jet,0,1.225,-2.28+i*.162);vanes.push(p);foil(p,coat,[-.64,0,-.08,.08,.015],[.64,0,-.08,.08,.015])}
 // Fixed dorsal heat shield wraps the swivel bearings. The underside
 // stays open for nozzle travel and is closed by the two ventral doors.
 const cowl=spline([[3.51,1.149,.616],[3.974,1.056,.68],[4.413,.971,.722],
  [4.82,.895,.75],[5.23,.84,.746],[5.558,.768,.72],[5.68,.728,.703]],6)
 const arcs=cowl.map(([z,w,h])=>Array.from({length:49},(_,i)=>{
  const a=(i/48-.5)*3.67
  return [Math.sin(a)*w,2+h*Math.cos(a),z-.055*Math.sin(a)**2]
 }))
 shell(fixed,coat,arcs)
 for(const n of [12,24,32,36])line(arcs[n],n===36?.018:.007,n===36?metal:seam)
 for(const i of [9,16,32,39])line(arcs.map(a=>a[i]),.006)
 for(const i of [13,28,34])for(let j=6;j<=42;j+=3){
  bulb(fixed,fastener,...arcs[i][j],.011,.009,.011)
 }
 shell(fixed,metal,[arcs.at(-1),arcs.at(-1).map(([x,y,z])=>[x*.971,2+(y-2)*.971,z+.026])])
 // Shadowed rear bulkhead seen through the upper opening in hover.
 rod(fixed,dark,[0,2,4.742],[0,2,4.852],.696,.68,48)
 const swivelZ=4.81,nozzle=group(jet,0,2,swivelZ),hot=mat(0x231f28,.42,.49)
 // Three moving bearing collars. The outlet follows the articulated centreline.
 const bearings=[],doors=[],bronze=mat(0x706259,.66,.42)
 for(let i=0;i<3;i++){
  const joint=group(jet,0,2,4.81),r=.615+i*.009
  bearings.push(joint)
  rod(joint,i===1?bronze:metal,[0,0,-.102],[0,0,.345],r,r+.008,48)
  ring(joint,dark,0,0,.032,r+.01,.028)
  ring(joint,metal,0,0,.076,r+.021,.024)
  for(let b=0;b<16;b++){
   const link=group(joint);link.rotation.z=b*tau/16
   rod(link,bronze,[0,r,.08],[0,r+.014,.267],.016)
   bulb(link,metal,0,r+.044,.072,.019)
  }
  for(const s of [-1,1]){
   rod(joint,dark,[s*(r+.034),0,-.013],[s*(r+.04),.084,.22],.046)
   rod(joint,metal,[s*(r+.04),.084,.22],[s*(r+.014),.095,.316],.024)
   pipe(joint,bronze,[[s*r,-.154,0],[s*(r+.062),-.088,.162],[s*r,-.138,.302]],.017,10)
  }
  batch(joint)
 }
 for(const s of [-1,1]){
  const door=group(jet,s*.742,1.592,4.47)
  doors.push({door,s})
  foil(door,coat,[0,0,-.25,1.12,.032],[-s*.442,-.146,-.068,.913,.027])
  rod(door,white,[-s*.1,-.029,0],[-s*.36,-.14,.79],.018)
  rod(door,metal,[0,0,-.16],[0,0,.934],.046)
 }
 rod(nozzle,metal,[0,0,.646],[0,0,.79],.637,.664,48)
 ring(nozzle,dark,0,0,.78,.643,.027)
 rod(nozzle,hot,[0,0,.784],[0,0,.843],.62,.61,48)
 for(let i=0;i<18;i++){
  const p=group(nozzle);p.rotation.z=tau*i/18
  const overlap=group(p);overlap.rotation.z=tau/36
  panel(overlap,bronze,[[-.134,.633,.794],[.134,.633,.794],[.099,.513,1.619],[-.099,.513,1.619]])
  rod(p,dark,[.106,.661,.821],[.086,.546,1.588],.006)
  for(const z of [.835,.91])bulb(p,bronze,0,.661-(z-.8)*.15,z,.014)
  panel(p,i%2?metal:edge,[[-.119,.658,.774],[.119,.658,.774],[.098,.538,1.635],[.042,.528,1.754],[-.042,.528,1.754],[-.098,.538,1.635]])
  panel(p,dark,[[-.116,.646,.805],[.116,.646,.805],[.095,.521,1.58],[-.095,.521,1.58]])
 }
 ring(nozzle,metal,0,0,.86,.44,.017)
 // Oleo struts, torque links, brake lines, rims and inset hub bolts.
 for(const s of [-1,0,1]){
  const r=s?.393:.275,x=s*1.446,y=s?1.476:1.41,z=s?2.19:-4.28,leg=group(jet,x,y,z),w=group(leg,0,r-y,.08)
  if(s){
   // Tapered wing-body fillet enclosing the main strut trunnion.
   const socket=spline([[1.012,1.546,.344,.95],[1.242,1.605,.312,.85],[1.456,1.742,.289,.697],[1.676,1.899,.176,.55],[1.823,2.005,.071,.402]],4)
   shell(fixed,coat,socket.map(([u,h,a,b])=>Array.from({length:25},(_,i)=>[s*u,h+a*Math.cos(tau*i/24),z+b*Math.sin(tau*i/24)])))
   rod(fixed,metal,[s*1.23,1.503,z],[x,1.503,z],.078)
  }
  rod(leg,white,[0,0,0],[0,-.658,0],.099,.077)
  rod(leg,metal,[0,-.52,0],[0,r-y,.08],.052)
  rod(leg,white,[0,-.591,0],[-s*.42,-.128,.473],.039)
  pipe(leg,dark,[[.066,0,0],[.09,-.722,0],[.064,r-y,.09]],.015)
  for(const u of [-1,1]){
   rod(leg,white,[.035*u,-.55,0],[.055*u,-.78,-.147],.024)
   rod(leg,white,[.055*u,-.78,-.147],[.063*u,r-y,.08],.023)
   rod(leg,white,[.072*u,r-y+.24,.055],[.146*u,r-y,.08],.033)
   ring(w,rubber,.03*u,0,0,r*.732,r*.268,'x')
   ring(w,metal,u*r*.325,0,0,r*.504,.014,'x')
   for(let i=0;i<10;i++)bulb(w,dark,u*r*.34,Math.cos(i*tau/10)*r*.37,Math.sin(i*tau/10)*r*.37,r*.047)
  }
  rod(w,white,[-r*.33,0,0],[r*.33,0,0],r*.51,r*.51,36);rod(w,metal,[-r*.372,0,0],[r*.372,0,0],.073)
  const d=group(jet,x+(s||1)*.237,s?1.758:1.251,z)
  foil(d,coat,[0,0,-.34,.59,.028],[-(s||1)*.491,0,-.45,.421,.023])
  batch(w);legs.push({leg,w,d,s})
 }
 for(const p of [fixed,nozzle,rotor])p.traverse(o=>{if(o.isMesh&&!o.material.map){o.geometry=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).deleteAttribute("uv")}})
 batch(fixed);batch(nozzle);batch(rotor);batch(lettering,false)
 jet.userData.pose=(f)=>{
  const k=f.liftMode||0
  fan.visible=k>.025;lid.rotation.x=1.438*smooth(k,0,.68);nozzle.rotation.x=1.553*smooth(k,.16,1)
  rotor.rotation.y=f.time*29*k;hot.emissive.setRGB(.27,.135,.39).multiplyScalar(f.burner||0)
  const a=nozzle.rotation.x
  let y=2,z=swivelZ
  for(const [i,joint] of bearings.entries()){
   joint.position.set(0,y,z);joint.rotation.x=a*(i+.5)/3
   joint.rotation.z=(i===1?-1:1)*a*.31
   y-=.26*Math.sin(joint.rotation.x);z+=.26*Math.cos(joint.rotation.x)
  }
  nozzle.position.set(0,y+.78*Math.sin(a),z-.78*Math.cos(a))
  for(const {s,door} of doors){door.visible=k>.01;door.rotation.z=s*smooth(k,0,.32)*1.36}
  for(const v of vanes)v.rotation.x=k*1.17
  for(const {leg,w,d,s} of legs){
   const g=smooth(f.gear,.19,.98)
   leg.visible=g>.01;leg.rotation[s?'z':'x']=(s?-s:-1)*(1-g)*1.52
   w.rotation.x=-(s?f.spin:f.noseSpin)||0
   d.rotation.z=(s||1)*smooth(f.gear,0,.23)*1.31;d.visible=f.gear>.005
  }
  for(const {s,flap,tail,axis} of surfaces){
   flap.quaternion.setFromAxisAngle(axis,s*(f.flap||0)*.016+(f.bank||0)*.29)
   tail.rotation.x=-(f.stick||0)*.34+s*(f.bank||0)*.19
  }
 }
 return jet
}
export function lightningFrame(scene,jet,studio,profile){
 const root=group(scene),materials=new Set()
 root.add(jet)
 jet.traverse(o=>{if(o.isMesh){o.material.envMap=studio;materials.add(o.material)}})
 aircraftFinish(materials)
 const fire=exhausts(jet,profile)
 return {root,reflections(k){for(const m of materials)m.envMapIntensity=.78*k},update(f,dt,inside){
  root.visible=!inside;root.position.copy(f.pos);root.quaternion.copy(f.att)
  root.position.y+=2.19*Math.max(0,Math.sin(f.pitch))*clamp(1-f.agl/1.3)-f.touch*.045
  jet.userData.pose(f);fire.update(f.time,f.liftMode?0:f.burner,f.speed,f.agl)
 }}
}
