import {DecalGeometry} from 'three/addons/geometries/DecalGeometry.js'
// USMC F-35B. Metres, nose -Z, 15.6 long, 10.7 span. Every outline below was read off
// the public three-view of the aircraft (top, side and front at one scale).
import * as T from 'three'
import {group,mesh,mat,bulb,rod,pipe,ring,paint,batch,clamp,tau} from './geo.js'
import {sheet,facet,spline} from './f22.js'
import {cut,ribbon,polyline,teeth,Soup} from './kesim.js'
import {exhausts} from './plume.js'
import {aircraftFinish} from './finish.js'
const smooth=T.MathUtils.smoothstep
// Height of the nose tip above the wheels. All shapes are written relative to it.
export const RIDE=1.76
export function lightning(){
 const jet=new T.Group(),air=group(jet,0,RIDE,0),fixed=group(air),metal=mat(0x7d8187,.68,.35),coat=mat(0x525862,.29,.62),edge=mat(0x777e88,.23,.66),dark=mat(0x16191f,.3,.64),rubber=mat(0x121316,0,.88),white=mat(0xc3c6c7,.26,.45),bay=mat(0xc9ccca,.12,.6,{side:T.DoubleSide}),glass=mat(0x9c7f45,.82,.14,{envMapIntensity:1.5,transparent:true,opacity:.74})
 glass.name='Gold'
 const surfaces=[]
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
  if(!geo.attributes.position.count)return
  const uv=geo.attributes.uv,n=labels.indexOf(id)
  for(let i=0;i<uv.count;i++)uv.setXY(i,(n%4+uv.getX(i))/4,(3-Math.floor(n/4)+uv.getY(i))/4)
  mesh(lettering,geo,ink)
 }
 // Paint in plan view: x across, z along, in metres.
 function tape(c,points,width=.044,tint='#69707b',fill){
  c.beginPath();points.forEach(([x,z])=>c.lineTo(x,z))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  c.lineWidth=width;c.strokeStyle=tint;c.stroke();c.lineWidth=.006;c.strokeStyle='#454d58';c.stroke()
 }
 function paintwork(w,l,z0,draw){
  const map=paint(1024,2048,c=>{c.fillStyle='#525862';c.fillRect(0,0,1024,2048);c.scale(1024/w,2048/l);c.translate(0,z0);draw(c)})
  return mat(0xffffff,.29,.62,{map,side:T.DoubleSide})
 }
 function plan(g,w,l,z0,o={x:0,z:0}){
  const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(Math.abs(p.getX(i)+o.x)/w,1-(p.getZ(i)+o.z+z0)/l)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
 function shell(p,m,rows){const g=sheet(rows,true);m.side=T.DoubleSide;return mesh(p,g,m)}
 // Joins fixed parts by material after giving them the same attributes.
 function pack(p,shadows=true){
  p.traverse(o=>{if(!o.isMesh)return
   const g=o.geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   if(!o.material.map)g.deleteAttribute('uv');else if(!g.attributes.uv)stamped(g)
  })
  return batch(p,shadows)
 }
 const tails={},finSkin=paintwork(1,1,0,c=>{c.fillStyle='#525862';c.fillRect(0,0,1,1)}),stamped=g=>g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2).fill(.5),2))
 const side2=m=>(m.side=T.DoubleSide,m),seam=side2(mat(0x32373f,.2,.7))
 const tones='#525862'
 // Station z, then twelve points of the half outline, crown to keel: x, height.
 const STATIONS=[
  [-7.8,0,0,.004,0,.006,0,.007,0,.008,0,.009,0,.01,0,.009,0,.008,0,.006,0,.004,0,0,0],
  [-7.4,0,.18,.07,.172,.13,.147,.17,.115,.195,.08,.212,.04,.217,0,.212,-.045,.19,-.105,.15,-.16,.085,-.205,0,-.22],
  [-7,0,.32,.13,.305,.235,.262,.305,.207,.35,.145,.38,.075,.39,.01,.38,-.07,.345,-.165,.27,-.255,.155,-.32,0,-.34],
  [-6.6,0,.44,.155,.425,.285,.373,.38,.3,.445,.215,.488,.12,.505,.02,.492,-.09,.445,-.215,.35,-.34,.2,-.43,0,-.46],
  [-6.2,0,.55,.16,.535,.295,.48,.4,.4,.475,.3,.53,.175,.553,.035,.54,-.11,.485,-.255,.385,-.395,.225,-.5,0,-.53],
  [-5.9,0,.68,.155,.662,.285,.6,.39,.5,.475,.37,.548,.215,.59,.04,.578,-.12,.52,-.285,.41,-.425,.24,-.52,0,-.55],
  [-5.5,0,.93,.15,.905,.275,.815,.375,.67,.475,.49,.575,.275,.635,.05,.622,-.115,.56,-.3,.435,-.45,.26,-.535,0,-.56],
  [-5.2,0,1.14,.17,1.115,.32,1,.425,.8,.505,.56,.605,.31,.675,.07,.66,-.105,.595,-.31,.465,-.465,.285,-.55,0,-.57],
  [-4.8,0,1.29,.2,1.257,.375,1.09,.485,.835,.555,.585,.65,.34,.725,.09,.71,-.1,.635,-.32,.495,-.485,.315,-.563,0,-.58],
  [-4.4,0,1.35,.215,1.32,.41,1.165,.53,.9,.597,.635,.69,.37,.765,.105,.75,-.1,.67,-.33,.52,-.5,.34,-.583,0,-.6],
  [-4,0,1.35,.235,1.325,.45,1.19,.58,.95,.65,.7,.74,.405,.81,.125,.795,-.1,.7,-.34,.55,-.52,.36,-.603,0,-.62],
  [-3.6,0,1.33,.255,1.307,.49,1.19,.65,.97,.745,.71,.82,.44,.88,.17,.87,-.08,.76,-.34,.6,-.54,.4,-.625,0,-.64],
  [-3.1,0,1.285,.27,1.265,.52,1.165,.725,.965,.88,.7,.98,.46,1.02,.2,1,-.08,.86,-.36,.68,-.565,.46,-.655,0,-.67],
  [-2.4,0,1.235,.28,1.217,.53,1.127,.745,.945,.93,.695,.96,.46,.92,.2,.86,-.08,.75,-.36,.62,-.56,.46,-.68,0,-.7]]
 const HULL=[
  [-3.1,0,1.285,.27,1.265,.52,1.165,.725,.965,.88,.7,1.27,.51,1.66,.2,1.62,-.05,1.52,-.35,1.32,-.63,1.03,-.74,0,-.755],
  [-2.4,0,1.235,.28,1.217,.53,1.127,.745,.945,.93,.695,1.32,.51,1.69,.212,1.66,-.05,1.57,-.38,1.39,-.68,1.11,-.79,0,-.81],
  [-1.5,0,1.2,.28,1.18,.53,1.085,.74,.91,.935,.69,1.35,.52,1.73,.217,1.7,-.05,1.61,-.42,1.43,-.72,1.15,-.825,0,-.835],
  [-.7,0,1.15,.28,1.13,.53,1.037,.735,.87,.94,.68,1.37,.535,1.76,.23,1.73,-.04,1.63,-.42,1.45,-.73,1.17,-.836,0,-.845],
  [.5,0,1.1,.28,1.08,.52,.99,.725,.835,.94,.67,1.38,.55,1.8,.3,1.76,.03,1.64,-.4,1.45,-.72,1.16,-.838,0,-.85],
  [2,0,1.05,.275,1.03,.515,.94,.71,.785,.93,.63,1.37,.53,1.8,.31,1.74,.04,1.6,-.4,1.39,-.71,1.1,-.835,0,-.85],
  [3,0,1.03,.27,1.007,.505,.91,.69,.75,.9,.585,1.34,.48,1.78,.3,1.69,.05,1.5,-.36,1.25,-.66,.95,-.81,0,-.84],
  [3.8,0,1,.265,.972,.49,.865,.665,.69,.85,.51,1.24,.42,1.62,.27,1.52,.05,1.3,-.27,1.05,-.56,.78,-.74,0,-.8],
  [4.4,0,.95,.26,.918,.475,.805,.64,.62,.77,.42,.94,.34,1.08,.2,1.03,-.02,.94,-.27,.76,-.52,.52,-.68,0,-.74],
  ...[[4.9,.75,.77],[5.25,.7,.72],[5.53,.662,.67]].map(([z,r,t])=>[z,...[0,21,41,58,72,84,96,108,123,140,159,180].flatMap(a=>{const c=Math.cos(a*Math.PI/180);return [r*Math.sin(a*Math.PI/180),.1+c*(c>0?t:r)]})])]
 const dense=t=>spline(t,8),nosy=dense(STATIONS),broad=dense(HULL)
 function at(z){
  const t=z<-2.9?nosy:broad;let i=1;while(i<t.length-1&&t[i][0]<z)i++
  const a=t[i-1],b=t[i],k=clamp((z-a[0])/(b[0]-a[0]));return a.map((v,j)=>v+(b[j]-v)*k)
 }
 const inner=z=>{let i=1;while(i<nosy.length-1&&nosy[i][0]<z)i++;const a=nosy[i-1],b=nosy[i],k=clamp((z-a[0])/(b[0]-a[0]));return a.map((v,j)=>v+(b[j]-v)*k)}
 const FINE=4,HALF=11*FINE
 // Smooth outline through control points [x,y,z], mirrored to the other side.
 function outline(c){
  const get=i=>i<0?[-c[-i][0],c[-i][1],c[-i][2]]:i>11?[-c[22-i][0],c[22-i][1],c[22-i][2]]:c[i],half=[]
  for(let i=0;i<11;i++)for(let k=0;k<FINE;k++){const t=k/FINE,a=get(i-1),b=get(i),p=get(i+1),d=get(i+2);half.push(b.map((v,j)=>.5*(2*v+(p[j]-a[j])*t+(2*a[j]-5*v+4*p[j]-d[j])*t*t+(3*v-a[j]-3*p[j]+d[j])*t*t*t)))}
  half.push([0,c[11][1],c[11][2]]);half[0][0]=0
  return [...half,...half.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z])]
 }
 const points=(s,z=s[0])=>Array.from({length:12},(_,i)=>[s[1+2*i],s[2+2*i],z])
 const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
 // The intake lip, crown side to keel: swept forward to a point at the chine.
 const p4=points(at(-2.9))[4],LIP=[p4,[1.2,.4,-3.27],[1.45,.185,-3.56],[1.535,-.03,-3.41],[1.47,-.26,-3.23],[1.21,-.455,-3.05],[.74,-.515,-2.98],[0,-.69,-2.93]]
 const SEAM=-2.9,JOIN=-2.1
 const frontRows=[...steps(-7.8,-6.9,9),...steps(-6.9,-3.1,34).slice(1),-3,SEAM,-2.75,-2.55,-2.4],seamRow=frontRows.indexOf(SEAM)
 const front=frontRows.map(z=>outline(points(inner(z))))
 const aft=[...steps(SEAM,JOIN,8),...steps(JOIN,4.3,34).slice(1),...steps(4.3,5.53,9).slice(1)].map(z=>{
  const c=points(at(z)),t=(z-SEAM)/(JOIN-SEAM)
  if(t<1){const end=points(at(JOIN));for(let i=5;i<12;i++){const L=LIP[i-4],u=1-(1-t)**4,v=1-(1-t)**2;c[i]=[L[0]+(end[i][0]-L[0])*u,L[1]+(end[i][1]-L[1])*v,L[2]+(JOIN-L[2])*t]}}
  return outline(c)
 })
 // Saw-toothed lip over the engine.
 aft.at(-1).forEach((p,j)=>{p[2]+=[0,.04,.08,.04][j%4]})
 const CH=6*FINE,TOP=j=>j<CH||j>=2*HALF-CH,SHOULDER=j=>j<4*FINE||j>=2*HALF-4*FINE
 const top=new Soup(),low=new Soup()
 top.grid(front,(i,j)=>i<seamRow&&TOP(j)).grid(aft,(i,j)=>TOP(j))
 low.grid(front,(i,j)=>i<seamRow?!TOP(j):!SHOULDER(j)).grid(aft,(i,j)=>!TOP(j))
 // Height and normal of the skin at a point of the plan view.
 function on(x,z,below=false){
  const r=outline(points(at(z))).slice(0,HALF+1),s=x<0?-1:1,a=Math.abs(x),range=below?steps(HALF,CH,HALF-CH):steps(0,CH,CH)
  for(let n=1;n<range.length;n++){const p=r[range[n-1]],q=r[range[n]];if(a<=q[0]||n===range.length-1){const k=clamp((a-p[0])/((q[0]-p[0])||1)),nx=-(q[1]-p[1]),ny=q[0]-p[0],l=Math.hypot(nx,ny)||1,f=below?-1:1;return [x,p[1]+(q[1]-p[1])*k,z,s*nx/l*f,ny/l*f,0]}}
 }
 const mirror=pts=>[...pts,...pts.filter(p=>p[0]>.001).reverse().map(([x,z])=>[-x,z])]
 // Rounds the corners of an outline, leaving saw teeth alone.
 const round=(pts,n=2)=>{for(;n--;)pts=pts.flatMap((p,i)=>i===0||i===pts.length-1?[p]:[-.25,.25].map(k=>{const q=pts[i+(k<0?-1:1)];return [p[0]+(q[0]-p[0])*.25,p[1]+(q[1]-p[1])*.25]}));return pts}
 const parts=[]
 const lines=[]
 // Canopy: the gold glass is a piece of the same smooth surface.
 const hood=mirror([...round([[0,-5.94],[.19,-5.8],[.36,-5.45],[.5,-4.95],[.575,-4.5],[.622,-3.98],[.47,-3.69],[0,-3.56]],1)])
 const canopy=cut(top,hood);glass.side=T.FrontSide
 // The far side of the hood is drawn first and dark, so the landscape does not shine through.
 const shade=new T.MeshBasicMaterial({color:0x0c0a07,transparent:true,opacity:.84,side:T.BackSide,depthWrite:false})
 mesh(jet,canopy.piece.geometry(0,false,[0,-RIDE,0]),shade).renderOrder=1
 mesh(jet,canopy.piece.geometry(0,false,[0,-RIDE,0]),glass).renderOrder=2
 mesh(fixed,ribbon(canopy.rim,.05,.006),edge);mesh(fixed,ribbon(canopy.rim,.014,.009),seam)
 // Behind the half-gold glass only the pilot's helmet can be made out: the tub is unlit black.
 const void0=side2(new T.MeshBasicMaterial({color:0x07080a})),sill=hood.map(([x,z])=>{const q=on(x,z);return [x*.985,q[1]-.02,z]}),deep=hood.map(([x,z])=>[x*.8,.5,-4.6+(z+4.6)*.86])
 mesh(fixed,sheet([[...sill,sill[0]],[...deep,deep[0]]]),void0);mesh(fixed,facet(deep),void0);bulb(fixed,void0,0,.66,-4.32,.3,.2,.2);
 const helmet=mat(0x6a6e73,.15,.5),visor=mat(0x0d1015,.6,.1)
 bulb(fixed,helmet,0,1.04,-4.42,.132,.15,.158);bulb(fixed,visor,0,1.045,-4.5,.118,.085,.1);bulb(fixed,helmet,0,1.13,-4.46,.05,.03,.1);bulb(fixed,void0,0,.93,-4.53,.07,.07,.06)
 const bow=[];for(let i=-9;i<=9;i++)bow.push(on(i/9*.505,-4.86-.03*(1-(i/9)**2)));mesh(fixed,ribbon(polyline(bow),.055,.004),mat(0x3a2c12,.7,.42))
 // Hinged skin panels with real thickness, a pale inside and a rim.
 const links=[],vents=[],V=a=>new T.Vector3(...a)
 const well=group(air),arsenal=group(air),darts=[]
 function actuator(parent,base,tip){
  const ram=group(air,...base);rod(ram,metal,[0,0,0],[0,1,0],.012);rod(ram,white,[0,0,0],[0,.54,0],.022);links.push({parent,ram,tip:V(tip)})
 }
 function panelDoor(skin,poly,paintwork,a,b,angle,from,to,drive='lift',thick=.034){
  const {piece,rim}=cut(skin,poly),pivot=group(air,...a),axis=V(b).sub(V(a)).normalize(),o=pivot.position.toArray()
  mesh(pivot,piece.geometry(0,false,o),paintwork);mesh(pivot,piece.geometry(-thick,true,o),bay)
  const pos=[];for(let i=0;i<rim.length;i+=2){const p=rim[i],q=rim[i+1],h=(v,k)=>[0,1,2].map(d=>v[d]-v[d+3]*k-o[d]);pos.push(...h(p,0),...h(p,thick),...h(q,0),...h(q,0),...h(p,thick),...h(q,thick))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();mesh(pivot,g,rimMat)
  // Seam around the closed door and the lip of the opening.
  lines.push(ribbon(rim,.012,.002));const lip=[];for(let i=0;i<rim.length;i+=2){const p=rim[i],q=rim[i+1],h=(v,k)=>[0,1,2].map(d=>v[d]-v[d+3]*k);lip.push(...h(p,.002),...h(q,.002),...h(p,.07),...h(q,.002),...h(q,.07),...h(p,.07))}
  const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(lip,3));e.computeVertexNormals();mesh(drive==='arms'?arsenal:well,e,rimMat)
  vents.push({pivot,axis,angle,from,to,drive});return pivot
 }
 const rimMat=side2(mat(0x8f949a,.25,.6))
 const bodySkin=paintwork(1.9,13.8,8,c=>{
  tape(c,[[0,-6.42],[.3,-6.38],[.54,-6.5]],.05);tape(c,[[.82,-3],[.86,-2],[.92,-.9]],.03)
  tape(c,[[1.02,-3.02],[1.45,-3.47],[1.63,-3.12]],.075,'#737a84');tape(c,[[1.6,-3.1],[1.67,-1.4],[1.72,-.6]],.05)
  tape(c,[[.6,-1.5],[.78,-1.32],[.78,.36],[.62,.55],[0,.55]],.032);tape(c,[[0,.98],[.5,.98],[.62,1.12],[.62,1.72],[.5,1.86],[0,1.86]],.026,'#646c77')
  tape(c,[[.66,2],[.77,1.94],[.88,2],[.88,2.28],[.77,2.34],[.66,2.28],[.66,2]],.014)
  tape(c,[[0,2.75],[.52,2.75],[.6,2.88],[.6,3.7],[.5,3.82],[0,3.82]],.026,'#646c77');tape(c,[[0,4.62],[.7,4.62]],.03)
  tape(c,[[1.0,.9],[1.45,.9],[1.45,2.5],[1,2.5]],.02,'#606873');tape(c,[[1.12,3.2],[1.5,3.2],[1.5,4.2]],.026)
 })
 const lowSkin=coat
 // Lift fan door: one piece from the canopy frame to its aft hinge.
 const lidPoly=mirror([...round([[0,-3.4],[.3,-3.47],[.52,-3.46],[.69,-3.3],[.76,-2.9],[.76,-2.02],[.72,-1.93],[.5,-1.81]]),[.37,-1.87],[.25,-1.82],[.12,-1.88],[0,-1.85]])
 const hinge=on(0,-1.86),lid=panelDoor(top,lidPoly,bodySkin,[0,hinge[1]-.02,-1.86],[1,hinge[1]-.02,-1.86],1.2,0,.6,'lift',.045)
 for(const s of [-1,1])actuator(lid,[s*.66,.66,-2.42],[s*.6,-.12,-.72])
 const halves=[1,-1]
 for(const s of halves){
  const flat=pts=>pts.map(([x,z])=>[s*x,z])
  // Auxiliary intake doors behind it, opening like a book.
  const aux=[[.004,-1.07],...teeth([.03,-1.08],[.5,-1.06],3,-.075).slice(1),[.525,-1],[.525,.06],...teeth([.5,.12],[.03,.14],3,-.075),[.004,.13]]
  const h=on(.525,-1),k=on(.525,.06)
  panelDoor(top,flat(aux),bodySkin,[s*.525,h[1],-1],[s*.525,k[1],.06],-s*1.36,.04,.5)
  // Doors under the lift fan.
  const lower=[[.004,-3.12],...teeth([.03,-3.12],[.56,-3.02],3,-.075).slice(1),[.6,-2.95],[.6,-1.75],...teeth([.56,-1.68],[.03,-1.6],3,-.075),[.004,-1.6]]
  panelDoor(low,flat(lower),lowSkin,[s*.6,on(.6,-2.6,true)[1],-2.9],[s*.6,on(.6,-1.8,true)[1],-1.8],s*1.5,.02,.55)
  // Doors under the swivelling nozzle, curved like the engine bay and toothed at both ends.
  const rear=[[.004,3.72],...teeth([.03,3.74],[.6,3.9],3,-.08).slice(1),[.64,3.98],[.66,5.7],[.004,5.7]]
  panelDoor(low,flat(rear),lowSkin,[s*.66,-.22,4],[s*.66,-.16,5.5],s*1.62,0,.4)
  // Nose wheel bay.
  const nose=[[.004,-5.86],[.09,-5.9],[.2,-5.84],[.27,-5.74],[.29,-4.25],[.2,-4.15],[.1,-4.1],[.004,-4.13]]
  panelDoor(low,flat(nose),lowSkin,[s*.29,on(.29,-5.6,true)[1],-5.7],[s*.29,on(.29,-4.3,true)[1],-4.3],s*1.58,0,.4,'gear',.024)
  // Main wheel bay, along the belly.
  const main=[[1.2,.5],[1.34,.4],[1.46,.5],[1.56,.42],[1.58,.6],[1.58,1.7],[1.48,1.86],[1.36,1.76],[1.24,1.86],[1.2,1.74]]
  panelDoor(low,flat(main),lowSkin,[s*1.2,on(1.2,.5,true)[1],.5],[s*1.2,on(1.2,1.7,true)[1],1.7],-s*1.35,0,.4,'gear',.024)
  // Weapon bay: two saw-toothed doors on each side, one swinging in and one out.
  const inside=[...teeth([.2,-1.4],[.56,-1.34],2,.07),[.56,2.56],...teeth([.56,2.56],[.2,2.62],2,.07),[.2,-1.4]].slice(0,-1),outside=[...teeth([.56,-1.34],[.92,-1.28],2,.07),[.92,2.5],...teeth([.92,2.5],[.56,2.56],2,.07),[.56,-1.34]].slice(0,-1)
  panelDoor(low,flat(inside),lowSkin,[s*.2,on(.2,-1.2,true)[1],-1.2],[s*.2,on(.2,2.4,true)[1],2.4],-s*1.5,0,1,'arms',.03)
  panelDoor(low,flat(outside),lowSkin,[s*.92,on(.92,-1.2,true)[1],-1.2],[s*.92,on(.92,2.4,true)[1],2.4],s*1.9,.05,1,'arms',.03)
  {
   const y=.02,A=-1.42,B=2.64,foot=x=>on(x,.6,true)[1]+.03,a=s*.18,b=s*.94,fa=foot(.18),fb=foot(.94)
   panel(arsenal,bay,[[a,y,A],[b,y,A],[b,y,B],[a,y,B]]);panel(arsenal,bay,[[a,y,A],[a,fa,A],[a,fa,B],[a,y,B]]);panel(arsenal,bay,[[b,y,A],[b,fb,A],[b,fb,B],[b,y,B]])
   for(const z of [A,B])panel(arsenal,bay,[[a,y,z],[b,y,z],[b,fb,z],[a,fa,z]])
   for(let i=0;i<7;i++)rod(arsenal,metal,[a,y-.02,A+.3+i*.58],[b,y-.02,A+.3+i*.58],.02)
   for(const x of [.3,.82])rod(arsenal,dark,[s*x,y-.05,A+.1],[s*x,y-.05,B-.1],.014)
   // One AMRAAM on its ejector.
   const dart=group(air),x=s*.56,h=-.17,paint1=mat(0xb4b7b8,.12,.5);rod(dart,paint1,[x,h,-.72],[x,h,2.42],.089,.089,20);rod(dart,paint1,[x,h,-1.24],[x,h,-.72],.012,.089,20);rod(dart,dark,[x,h,2.42],[x,h,2.44],.07,.07,16)
   for(const z of [-.2,-.12])rod(dart,mat(0xb08a2a,.1,.6),[x,h,z],[x,h,z+.03],.0905,.0905,20)
   for(const [z,l,w] of [[.45,.34,.19],[2.12,.28,.2]])for(let i=0;i<4;i++){const q=i*Math.PI/2+Math.PI/4,c=Math.cos(q),d=Math.sin(q);panel(dart,paint1,[[x+c*.085,h+d*.085,z],[x+c*(.085+w),h+d*(.085+w),z+l*.75],[x+c*(.085+w),h+d*(.085+w),z+l],[x+c*.085,h+d*.085,z+l]])}
   for(const z of [.1,1.3])rod(dart,metal,[x,h+.08,z],[x,y,z],.03)
   darts.push({dart,slots:s<0?[1,2]:[4,5]})
  }
 }
 const deck=mesh(fixed,top.geometry(),bodySkin),fuselage=mesh(fixed,low.geometry(),side2(lowSkin))
 plan(deck.geometry,1.9,13.8,8);for(const v of vents)for(const m of v.pivot.children)if(m.material===bodySkin)plan(m.geometry,1.9,13.8,8,v.pivot.position)
 for(const g of lines)mesh(fixed,g,seam)

 // Intake: raked lip, a short visible throat and darkness behind it.
 for(const s of halves){
  const lipRow=aft[0].slice(5*FINE-1,10*FINE+2).map(([x,y,z])=>[s*x,y,z]),pull=(k,dz,j=0)=>lipRow.map(([x,y,z])=>[s*(1.08+(Math.abs(x)-1.08)*k),-.08+(y+.08)*k,z+(dz-z*j)])
  const inner1=pull(.965,.05),inner2=pull(.9,.5),inner3=lipRow.map(([x,y])=>[s*(1+(Math.abs(x)-1.08)*.62),-.05+(y+.08)*.66,-1.7])
  const sh=(a,m)=>{const g=sheet(a,s>0);m.side=T.DoubleSide;return mesh(fixed,g,m)}
  sh([lipRow,inner1],edge);sh([inner1,inner2],coat);sh([inner2,inner3],dark)
  mesh(fixed,ribbon(polyline(lipRow.map(p=>[...p,s*.6,.2,-.7])),.02,.002),edge)
  const wall=mesh(fixed,facet([[s*.66,.55,-1.75],[s*1.1,.5,-1.75],[s*1.4,.34,-1.75],[s*1.6,.02,-1.75],[s*1.45,-.44,-1.75],[s*1.2,-.68,-1.75],[s*.66,-.72,-1.75]]),side2(rubber));wall.castShadow=false
 }
 // ---- Flying surfaces. Real thickness, rounded noses, knife-thin trailing edges.
 const wingSkin=paintwork(5.5,8.6,3.6,c=>{
  tape(c,[[1.76,-.6],[2.16,.1],[5.3,2.24]],.1,'#737a84');tape(c,[[2.36,.66],[5.3,2.6]],.05);tape(c,[[1.95,3.76],[4.7,3.07],[4.78,3.2],[4.78,3.8]],.05)
  tape(c,[[2.95,1.33],[3.72,1.86]],.035,'#c9cdb8');tape(c,[[2.3,1.2],[2.75,1.5],[2.75,2.4],[2.3,2.5],[2.3,1.2]],.022,'#646c77','#4e555f');tape(c,[[3.9,2.2],[4.3,2.45],[4.3,2.85],[3.9,2.95],[3.9,2.2]],.018,'#606873')
  tape(c,[[2,.4],[2,3.6]],.04);tape(c,[[4.96,2.3],[4.96,3.5]],.035)
 })
 const naca=k=>10*(.2969*Math.sqrt(k)-.126*k-.3516*k*k+.2843*k**3-.1036*k**4)
 // place(u,chordwise,out) maps a section to space; from/to are chord fractions per station.
 function wingPiece(parent,m,stations,place,from=()=>0,to=()=>1){
  const n=14,chord=(u,i)=>{const a=from(u),b=to(u),t=a?(1-Math.cos(i/n*Math.PI))/2:1-Math.cos(i/n*Math.PI/2);return a+(b-a)*t}
  const at3=(st,i,side)=>{const [u,l,r,h]=st,k=chord(u,i);return place(u,l+(r-l)*k,side*h*naca(k))}
  const add=(g,mm=m)=>{mm.side=T.DoubleSide;return mesh(parent,g,mm)}
  const list=[];for(const side of [1,-1])list.push(add(sheet(stations.map(st=>Array.from({length:n+1},(_,i)=>at3(st,i,side))),side>0)))
  for(const e of [0,n])if((e?to:from)(stations[0][0])!==(e?1:0))add(sheet(stations.map(st=>[at3(st,e,1),at3(st,e,-1)])),coat)
  for(const st of [stations[0],stations.at(-1)])add(sheet([Array.from({length:n+1},(_,i)=>at3(st,i,1)),Array.from({length:n+1},(_,i)=>at3(st,i,-1))]),coat)
  return list
 }
 const lerpAt=(t,u)=>{let i=1;while(i<t.length-1&&t[i][0]<u)i++;const a=t[i-1],b=t[i],k=clamp((u-a[0])/(b[0]-a[0]));return a.map((v,j)=>v+(b[j]-v)*k)}
 // span, leading edge, trailing edge, half thickness: the planform of the drawing (42.7 m²).
 const PLAN=[[1.45,-1.35,4.68,.2],[1.76,-.73,4.6,.172],[2.14,.02,4.51,.135],[2.34,.157,4.46,.125],[4.7,1.76,3.865,.062],[5.24,2.127,3.733,.048],[5.32,2.18,3.712,.03]]
 const across=(a,b,n)=>[...new Set([a,b,...PLAN.map(p=>p[0]).filter(x=>x>a&&x<b),...steps(a,b,n)])].sort((p,q)=>p-q).map(x=>lerpAt(PLAN,x))
 const slatLine=x=>.58+(x-2.36)*.662,flapLine=x=>3.865-(x-1.8)*.2517
 const share=(x,z)=>{const [,l,r]=lerpAt(PLAN,x);return (z-l)/(r-l)}
 const height=x=>.3+.012*(x-1.8)
 for(const s of halves){
  const wingAt=(x,z,h)=>[s*x,height(x)+h,z]
  const skin=group(fixed),k1=x=>share(x,slatLine(x)),k2=x=>share(x,flapLine(x))
  const pieces=[...wingPiece(skin,wingSkin,across(1.45,2.34,5),wingAt,undefined,k2),...wingPiece(skin,wingSkin,across(2.34,4.7,8),wingAt,k1,k2),...wingPiece(skin,wingSkin,across(4.7,5.32,5),wingAt,k1)]
  for(const g of pieces)plan(g.geometry,5.5,8.6,3.6)
  // Trailing flaperon and drooping leading edge, each on its own hinge.
  function moving(x0,x1,line,from,to,n){
   const a=[s*x0,height(x0),line(x0)],b=[s*x1,height(x1),line(x1)],pivot=group(air,...a)
   for(const g of wingPiece(pivot,wingSkin,across(x0,x1,n),(x,z,h)=>[s*x-a[0],height(x)+h-a[1],z-a[2]],from,to))plan(g.geometry,5.5,8.6,3.6,pivot.position)
   const [p,q]=[x0,x1].map(x=>lerpAt(PLAN,x)[3]*naca(share(x,line(x)))*.97),axis=V(b).sub(V(a))
   rod(pivot,coat,[0,0,0],axis.toArray(),p,q,14);return {s,pivot,axis:axis.normalize().multiplyScalar(s)}
  }
  surfaces.push({flap:moving(1.86,4.69,flapLine,k2,undefined,8),slat:moving(2.35,5.31,slatLine,undefined,k1,9),s})
  // Fairing under the wing root: main gear and roll duct.
  const pod=new Soup().grid(spline([[-.35,1.72,.05,.16,.03],[.1,1.86,.3,.08,.16],[.8,2,.4,.03,.24],[1.8,2.03,.41,.03,.25],[2.7,1.98,.36,.06,.2],[3.4,1.86,.2,.12,.1],[3.75,1.78,.05,.16,.03]],5).map(([z,x,w,y,h])=>Array.from({length:33},(_,i)=>{const a=-i/32*Math.PI*2+Math.PI/2;return [x+w*Math.cos(a),y+h*Math.sin(a),z]}))
   .map(r=>s>0?r:r.map(([x,y,z])=>[-x,y,z]).reverse()))
  const gate=round([[1.68,.18],[1.86,.05],[2.18,.12],[2.32,.32],[2.32,2.02],[2.14,2.34],[1.84,2.36],[1.68,2.16]],1).map(([x,z])=>[s*x,z]);const down=new Soup(),up1=new Soup()
  for(let i=0;i<pod.v.length;i+=3)(pod.v[i][4]+pod.v[i+1][4]+pod.v[i+2][4]<0?down:up1).v.push(...pod.v.slice(i,i+3))
  const n0=lines.length;panelDoor(down,gate,coat,[s*2.33,.02,.4],[s*2.33,.02,2],s*1.5,0,.4,'gear',.026);for(const g of lines.slice(n0))mesh(fixed,g,seam)
  mesh(fixed,down.geometry(),coat);mesh(fixed,up1.geometry(),coat)
  // Roll post outlet, a small round-cornered door under the wing.
  const post=group(air,s*3.02,height(3.02)-.1,1.72),plate=mesh(post,new T.CylinderGeometry(.2,.2,.012,28),side2(coat));plate.position.x=s*.2;rod(post,metal,[0,.004,-.14],[0,.004,.14],.012)
  vents.push({pivot:post,axis:new T.Vector3(0,0,1),angle:-s*1.25,from:.12,to:.64,drive:'lift'});rod(fixed,dark,[s*3.22,height(3.22)-.1,1.72],[s*3.22,height(3.22)-.085,1.72],.185,.185,28);ring(fixed,metal,s*3.22,height(3.22)-.1,1.72,.185,.012,'y',28)
  // Tail boom, blending the wing root into the stabilator bearing.
  const boom=spline([[3.2,1.27,.4,.21,.1],[3.8,1.23,.5,.17,.23],[4.6,1.165,.545,.13,.275],[5.2,1.09,.46,.1,.275],[5.7,1.075,.42,.12,.235],[6.1,1.09,.365,.16,.17],[6.43,1.11,.31,.2,.085]],5)
  const tube=boom.map(([z,x,w,y,h],i)=>Array.from({length:37},(_,j)=>{const a=j/36*tau,c=Math.cos(a),q=Math.sin(a),px=w*Math.sign(c)*Math.abs(c)**.82;return [s*(x+px),y+h*Math.sign(q)*Math.abs(q)**.86,z-(i>boom.length-4?(i-boom.length+4)/3*.1*(px/w+1):0)]}))
  const fairing=shell(fixed,coat,tube);panel(fixed,seam,tube.at(-1).slice(0,-1));tails[s]=fairing
  // Shoulder blister over the wing root.
  shell(fixed,coat,spline([[.78,1.2,.02,.012],[1.05,1.235,.075,.085],[1.45,1.26,.095,.115],[1.95,1.25,.075,.08],[2.5,1.21,.02,.01]],5).map(([z,x,w,h])=>Array.from({length:17},(_,i)=>{const a=i/16*Math.PI;return [s*(x+w*Math.cos(a)),on(x,z)[1]-.03+h*Math.sin(a)+.02,z]})))
  // Stabilator, all moving, turning about its bearing.
  const tail=group(air,0,.2,5.95),STAB=[[.86,6.45,6.82,.02],[1,6.41,7.77,.06],[1.43,6.29,7.665,.068],[1.47,4.86,7.655,.085],[3.52,6.2,7.155,.034],[3.62,6.29,7.125,.02]]
  for(const g of [...wingPiece(tail,finSkin,STAB.slice(0,3),(x,z,h)=>[s*x,h,z-5.95]),...wingPiece(tail,finSkin,[STAB[3],...[.25,.5,.75].map(t=>STAB[3].map((v,i)=>v+(STAB[4][i]-v)*t)),STAB[4],STAB[5]],(x,z,h)=>[s*x,h,z-5.95])])stamped(g.geometry)
  surfaces.at(-1).tail=tail
  // Fin, canted, with a separate rudder.
  const fin=group(air,s*1.45,.36,0);fin.rotation.z=-s*.339
  const FIN=[[-.14,3.58,5.93,.1],[0,3.7,5.97,.095],[2.3,5.57,6.965,.034],[2.4,5.67,6.99,.02]],finRows=[FIN[0],FIN[1],...[.25,.5,.75].map(t=>FIN[1].map((v,i)=>v+(FIN[2][i]-v)*t)),FIN[2],FIN[3]]
  const rudderAt=y=>5.52+y*.463,cutAt=y=>{const [,l,r]=lerpAt(FIN,y);return (rudderAt(y)-l)/(r-l)},finAt=(y,z,h)=>[h,y,z]
  const fixedFin=group(fin);for(const g of wingPiece(fixedFin,finSkin,finRows,finAt,undefined,cutAt))stamped(g.geometry,true)
  const rudder=group(fin,0,0,rudderAt(0)),axisR=new T.Vector3(0,1,.463).normalize()
  for(const g of wingPiece(rudder,finSkin,finRows.slice(1),(y,z,h)=>[h,y,z-rudderAt(0)],cutAt))stamped(g.geometry,true,rudderAt(0))
  rod(rudder,coat,[0,0,0],[0,2.3,2.3*.463],.036,.013,12);surfaces.at(-1).rudder={rudder,axisR}
  // Drawn to scale: 768 pixels are 2.36 m of fin, so nothing is squeezed by its sweep.
  const artZ=z=>384-s*(z-5.6)/2.36*768,tex=paint(768,768,c=>{
   c.textAlign='center';c.fillStyle='#c09947';c.font='italic bold 62px serif'
   c.fillText('01',artZ(6.08),78);c.font='italic 104px serif'
   c.fillText('D',artZ(5.87),365);c.fillText('T',artZ(5.52),569)
   c.save();c.translate(artZ(5.33),355);c.rotate(s*.18)
   c.beginPath();c.moveTo(-89,-100);c.lineTo(89,-100);c.lineTo(74,80);c.lineTo(0,122);c.lineTo(-74,80);c.closePath();c.clip()
   c.fillStyle='#731f2e';c.fillRect(-110,-100,220,230)
   c.fillStyle='#e3ded3'
   for(let a=-1.33;a<1.4;a+=.41){c.beginPath();c.moveTo(0,93);c.lineTo(260*Math.sin(a),93-260*Math.cos(a));c.lineTo(260*Math.sin(a+.19),93-260*Math.cos(a+.19));c.fill()}
   c.fillStyle='#292831';c.beginPath();c.moveTo(-76,-46);c.lineTo(-18,-12);c.lineTo(0,-85);c.lineTo(18,-12);c.lineTo(76,-46);c.lineTo(28,25);c.lineTo(0,76);c.lineTo(-28,25);c.fill();c.restore()
  })
  // Artwork follows the curved outer face of the fin.
  const art=[],uvs=[],rowsUp=steps(.12,2.28,8),colsBack=steps(.1,.74,8)
  for(const y of rowsUp){const [,l,r,h]=lerpAt(FIN,y);art.push(colsBack.map(k=>{uvs.push(.5-s*(l+(r-l)*k-5.6)/2.36,(y-.02)/2.36);return [s*(h*naca(k)+.004),y,l+(r-l)*k]}))}
  const face=sheet(art);face.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));mesh(fin,face,mat(0xffffff,.12,.69,{map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}))
 }
 // Markings lie on the skin itself.
 jet.updateWorldMatrix(true,true)
 for(const s of halves){
  const side=(target,id,x,y,z,w,h)=>stamp(target,id,s*x,RIDE+y,z,w,h,s)
  side(fuselage,'star',.68,-.08,-5.15,.62,.31);side(fuselage,'01',.55,.3,-5.62,.2,.1);side(fuselage,'RESCUE',.72,.3,-4.35,.4,.075);side(fuselage,'DANGER',.75,.28,-3.95,.19,.16)
  side(fuselage,'INTAKE',1.6,-.1,-2.98,.42,.32);side(fuselage,'VMFA-242',1.7,-.13,-1.5,.72,.14);side(fuselage,'SERVICE',1.64,-.36,-1.55,.24,.06)
  side(tails[s],'MARINES',1.62,.1,4.75,.95,.17);side(tails[s],'F-35B',1.5,.1,5.55,.24,.07)
  for(const x of [2.45,3.5,4.4])stamp(deck,'NO STEP',s*x,RIDE+.32,3.4-.25*(x-2.3),.26,.06,0)
  stamp(deck,'CAUTION',s*.42,RIDE+1.04,1.45,.3,.065,0)
 }
 // Sensor window under the nose: flat sapphire panes, and the refuelling cover on top.
 const pane=mat(0x141821,.5,.12);const eots=[[-6.42,.05,.02],[-6.33,.17,.1],[-6.1,.2,.15],[-5.98,.13,.08],[-5.93,.03,.01]].map(([z,w,h])=>[[-w,0],[-w*.72,-h*.75],[-w*.25,-h],[w*.25,-h],[w*.72,-h*.75],[w,0]].map(([x,y])=>[x,y-.485,z]))
 mesh(fixed,sheet(eots).toNonIndexed(),side2(pane)).geometry.computeVertexNormals()
 for(const [z,w] of [[-6.2,.09]]){const q=on(0,z);bulb(fixed,pane,0,q[1]-.012,z,w,.028,.1)}
 // ---- Lift fan under its door.
 const fan=group(air,0,.58,-2.62),rotor=group(fan)
 rod(fan,dark,[0,-.06,0],[0,-.012,0],.62,.62,56);ring(fan,metal,0,0,0,.625,.022,'y',64);ring(fan,bay,0,.05,0,.655,.03,'y',64)
 for(let i=0;i<25;i++){
  const p=group(rotor);p.rotation.y=i*tau/25
  p.add(new T.Mesh(sheet(steps(.13,.61,6).map(r=>steps(0,1,4).map(k=>{const a=(k-.5)*.2+(r-.13)*.34;return [r*Math.cos(a),.05*(1-k)-.02,r*Math.sin(a)]}))),side2(metal)))
 }
 bulb(rotor,metal,0,0,0,.15,.075,.15);ring(fan,metal,0,.012,0,.15,.01,'y',32)
 for(let i=0;i<4;i++){const a=i*tau/4+.4;rod(fan,bay,[.14*Math.cos(a),.03,.14*Math.sin(a)],[.62*Math.cos(a),.03,.62*Math.sin(a)],.013)}
 {
  // Pale bay between the fan and the skin.
  const rimTop=lidPoly.map(([x,z])=>on(x,z)),floor=lidPoly.map(([x,z])=>[x*.93,.56,-2.62+(z+2.62)*.96])
  mesh(well,sheet([[...rimTop,rimTop[0]].map(([x,y,z])=>[x*.985,y-.03,z]),[...floor,floor[0]]]),bay);panel(well,mat(0x8b9094,.2,.6),floor)
  for(const s of halves){rod(well,metal,[s*.2,hinge[1]-.06,-1.88],[s*.42,hinge[1]-.06,-1.88],.035);pipe(well,rubber,[[s*.7,.62,-3],[s*.73,.75,-2.6],[s*.7,.68,-2.1]],.018)}
  const y=.8;panel(well,dark,[[-.56,y,-1.12],[.56,y,-1.12],[.56,y,.18],[-.56,y,.18]]);for(let j=0;j<9;j++)rod(well,metal,[-.52,y+.04,-1+j*.13],[.52,y+.04,-1+j*.13],.013)
  panel(well,dark,[[-.63,-.42,-3.12],[.63,-.42,-3.12],[.63,-.42,-1.55],[-.63,-.42,-1.55]])
 }
 // Vanes in the round lower outlet.
 const vanes=[];ring(well,metal,0,-.6,-2.36,.6,.03,'y',48)
 for(let i=0;i<9;i++){const z=-.52+i*.13,w=Math.sqrt(.36-z*z)*.97,p=group(air,0,-.62,-2.36+z);vanes.push(p);const g=wingPiece(p,coat,[[-w,-.075,.075,.012],[0,-.08,.08,.014],[w,-.075,.075,.012]],(x,k,h)=>[x,h,k])}
 // ---- Engine bay and the three-bearing nozzle.
 const liner=steps(4.35,5.5,6).map(z=>{const r=.72-.05*(z-4.35);return Array.from({length:41},(_,i)=>{const a=(i/40-.5)*Math.PI*1.24;return [r*Math.sin(a),.1+r*.98*Math.cos(a),z]})})
 mesh(fixed,sheet(liner),side2(mat(0x1b1d21,.45,.6)));rod(fixed,dark,[0,.1,4.3],[0,.1,4.36],.74,.74,48)
 const CORE=.1,BASE=4.5,LINK=.27,nozzle=group(air,0,CORE,BASE),hot=side2(mat(0x231f28,.42,.49)),bronze=side2(mat(0x6d625a,.72,.4)),steel=side2(mat(0x8a8d91,.78,.36))
 const bearings=[]
 for(let i=0;i<3;i++){
  const joint=group(air,0,CORE,BASE),r=.545+i*.016;bearings.push(joint)
  mesh(joint,sheet([[-.13,r-.02],[-.08,r],[.24,r+.006],[.3,r+.022],[.335,r+.022],[.35,r-.01]].map(([z,q])=>Array.from({length:49},(_,j)=>[q*Math.cos(j/48*tau),q*Math.sin(j/48*tau),z]))),i===1?bronze:steel)
  ring(joint,dark,0,0,.02,r+.008,.016,'z',48);ring(joint,steel,0,0,.27,r+.022,.014,'z',48)
  for(let b=0;b<24;b++)bulb(joint,metal,(r+.024)*Math.cos(b/24*tau),(r+.024)*Math.sin(b/24*tau),.315,.012)
  for(const s of halves)pipe(joint,bronze,[[s*r*.9,-.3,-.04],[s*(r+.03),-.2,.1],[s*r*.92,-.27,.28]],.013,10)
  pack(joint)
 }
 // Outer flaps: one curved skin whose edge ends in points, over an inner convergent set.
 const FLAPS=15,ang=j=>j/(FLAPS*6)*tau
 const petals=(r0,r1,z0,len,point,flip,m,wave=.012,turn=0)=>mesh(nozzle,sheet(steps(0,1,7).map(k=>Array.from({length:FLAPS*6+1},(_,j)=>{
  const u=(j%6)/6,ridge=Math.abs(u-.5)*2,a=ang(j)+turn,r=r0+(r1-r0)*(.35*k+.65*k*k)+wave*(ridge>.8?-1:.5)
  return [r*Math.sin(a),r*Math.cos(a),z0+k*(len+point*(1-ridge)-point*.3)]})),!flip),m)
 mesh(nozzle,sheet([[-.13,.56],[-.02,.615],[.1,.632],[.1,.6],[.04,.56]].map(([z,r])=>Array.from({length:61},(_,j)=>[r*Math.cos(j/60*tau),r*Math.sin(j/60*tau),z]))),steel);ring(nozzle,dark,0,0,.1,.628,.014,'z',60)
 petals(.638,.44,.08,.46,.1,false,bronze);petals(.618,.425,.1,.4,.08,true,hot,.006);petals(.6,.4,.06,.4,.05,true,hot,.004,tau/FLAPS/2)
 for(let i=0;i<FLAPS;i++){const a=(i+.5)/FLAPS*tau;rod(nozzle,steel,[.646*Math.sin(a),.646*Math.cos(a),.09],[.6*Math.sin(a),.6*Math.cos(a),.29],.008)}
 // Inside, as on the F110: a tail cone, flame-holder rings and radial vanes standing in front of
 // two rows of turbine blades, with darkness behind. All of it swivels with the nozzle.
 const pitch=new T.MeshBasicMaterial({color:0x040405}),holder=side2(mat(0x5b5753,.74,.4)),blade=side2(mat(0x2e2c2b,.7,.46))
 rod(nozzle,pitch,[0,0,-.13],[0,0,-.12],.56,.56,48);mesh(nozzle,sheet([[-.12,.545],[-.02,.545],[.02,.535],[.06,.545],[.1,.535],[.14,.545]].map(([z,r])=>Array.from({length:61},(_,j)=>[r*Math.cos(j/60*tau),r*Math.sin(j/60*tau),z]))),blade)
 for(const [n,r0,r1,z,turn] of [[44,.15,.54,-.1,.62],[30,.12,.53,-.045,-.95]])for(let i=0;i<n;i++){
  const m=mesh(nozzle,new T.BoxGeometry(r1-r0,.034,.003),n===44?blade:holder),a=i*tau/n;m.position.set(Math.cos(a)*(r0+r1)/2,Math.sin(a)*(r0+r1)/2,z)
  m.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),turn*1.35))
 }
 for(const [r,t] of [[.19,.007],[.255,.008],[.32,.008],[.385,.009],[.45,.009],[.51,.01]])ring(nozzle,holder,0,0,-.012,r,t,'z',56)
 for(let i=0;i<15;i++){const a=(i+.5)*tau/15;rod(nozzle,holder,[.11*Math.cos(a),.11*Math.sin(a),-.01],[.535*Math.cos(a),.535*Math.sin(a),.012],.009,.013,8)}
 mesh(nozzle,sheet([[-.05,.135],[0,.132],[.05,.112],[.09,.078],[.115,.038],[.122,.002]].map(([z,r])=>Array.from({length:41},(_,j)=>[r*Math.cos(j/40*tau),r*Math.sin(j/40*tau),z]))),holder)
 ring(nozzle,blade,0,0,.0,.134,.008,'z',40)
 // ---- Landing gear, after the close-up of a parked aircraft: white forgings, a dark
 // cylinder with clamps, a chrome piston and a wheel outboard of the leg.
 const chrome=mat(0xd9dcdf,.95,.14),gearDark=mat(0x2b2d30,.5,.5),forged=mat(0xd2d3cf,.2,.48),lamp=mat(0xffffff,.1,.2,{emissive:0xcfd8e0,emissiveIntensity:.35})
 function wheel(p,r,w){
  const tyre=new T.LatheGeometry([[.6,-.36],[.72,-.47],[.86,-.5],[.95,-.44],[.992,-.27],[1,-.1],[1,.1],[.992,.27],[.95,.44],[.86,.5],[.72,.47],[.6,.36]].map(([a,b])=>new T.Vector2(a*r,b*w)),44);tyre.rotateZ(-Math.PI/2);mesh(p,tyre,rubber)
  for(const g of [-.22,0,.22])ring(p,gearDark,g*w,0,0,r*.998,r*.008,'x',44)
  for(const u of [-1,1]){
   const rim=new T.LatheGeometry([[.08,.3],[.2,.3],[.24,.2],[.5,.24],[.56,.34],[.63,.37]].map(([a,b])=>new T.Vector2(a*r,b*w)),36);rim.rotateZ(-Math.PI/2);if(u<0)rim.rotateY(Math.PI);mesh(p,rim,side2(forged))
   for(let i=0;i<10;i++){const a=i*tau/10;const h=bulb(p,gearDark,u*w*.235,Math.cos(a)*r*.38,Math.sin(a)*r*.38,w*.05,r*.085,r*.085)}
   rod(p,forged,[u*w*.2,0,0],[u*w*.42,0,0],r*.15,r*.12,20);for(let i=0;i<6;i++)bulb(p,metal,u*w*.31,Math.cos(i*tau/6)*r*.16,Math.sin(i*tau/6)*r*.16,r*.022)
  }
 }
 const legs=[]
 for(const s of [-1,0,1]){
  const main=!!s,r=main?.41:.3,w=main?.235:.19,o=[s*2.02,main?.02:-.4,main?1.95:-4.2],L=RIDE+o[1]-r,leg=group(air,...o),slide=group(leg),hub=group(slide,main?s*.225:0,-L,0)
  // Fittings sit at fixed shares of the leg, so its length alone sets the stance.
  const y=v=>-v*L
  if(main){
   // Trunnion, two tapering forgings joined at a knuckle, side brace.
   rod(leg,forged,[-.17,.02,0],[.17,.02,0],.07,.07,16);rod(leg,forged,[0,.02,-.01],[-s*.02,y(.3),-.02],.1,.06,14);rod(leg,forged,[0,0,.1],[0,y(.29),.06],.05,.045)
   rod(leg,forged,[-.085,y(.29),-.03],[.085,y(.29),-.03],.07,.07,16);rod(leg,metal,[-.11,y(.29),-.03],[.11,y(.29),-.03],.03)
   rod(leg,forged,[0,y(.29),-.03],[0,y(.48),0],.052,.07,14);rod(leg,gearDark,[0,y(.15),.05],[0,y(.76),0],.08,.08,20)
   for(const k of [.52,.59,.67])ring(leg,forged,0,y(k),0,.085,.013,'y',24)
   rod(leg,forged,[0,y(.5),0],[0,y(.45),0],.1,.1,20);rod(leg,forged,[0,y(.42),0],[-s*.42,-.02,.52],.034);rod(leg,forged,[-s*.08,y(.35),.12],[s*.09,y(.35),.12],.026)
   pipe(leg,rubber,[[-s*.07,-.05,-.08],[-s*.13,y(.24),-.1],[-s*.08,y(.44),-.1],[-s*.12,y(.58),-.05],[-s*.09,y(.71),-.04]],.012);pipe(leg,rubber,[[s*.07,-.1,.12],[s*.11,y(.27),.14],[s*.09,y(.51),.1],[s*.1,y(.68),.06]],.01)
  }else{
   rod(leg,forged,[-.2,.02,0],[.2,.02,0],.055,.055,16);rod(leg,forged,[0,.02,0],[0,y(.62),0],.08,.066,20);for(const k of [.2,.4,.57])ring(leg,metal,0,y(k),0,.076,.012,'y',24)
   for(const u of halves){rod(leg,forged,[u*.17,.02,0],[u*.03,y(.32),0],.03);rod(leg,forged,[u*.05,y(.36),-.03],[u*.13,.02,-.6],.024)}
   for(const u of halves){const q=group(leg,u*.13,y(.42),-.1);rod(q,metal,[0,0,.05],[0,0,-.04],.05,.07,20);rod(q,lamp,[0,0,-.04],[0,0,-.052],.065,.065,20)}
   pipe(leg,rubber,[[.05,0,.07],[.09,y(.28),.09],[.06,y(.6),.08]],.01)
  }
  // Sliding part: piston, torque links, axle.
  rod(slide,chrome,[0,-L*.55,0],[0,-L+(main?.1:.31),0],main?.056:.047,main?.056:.047,20)
  const back=main?.12:-.12,yb=main?-L*.72:-L*.52
  for(const u of [-.035,.035]){rod(leg,forged,[u,yb+.05,back*.6],[u*.6,yb-.08,back*1.9],.018);rod(slide,forged,[u*.6,yb-.08,back*1.9],[u,-L+(main?.08:.34),back*.5],.018)}
  if(main){rod(slide,forged,[0,-L+.2,0],[0,-L-.1,0],.075,.085,16);rod(slide,forged,[0,-L,0],[s*.2,-L,0],.062,.055,16);rod(slide,gearDark,[s*.08,-L,0],[s*.13,-L,0],r*.42,r*.42,28)}
  else{rod(slide,forged,[-.14,-L+.32,0],[.14,-L+.32,0],.05,.05,14);for(const u of halves)rod(slide,forged,[u*.125,-L+.32,0],[u*.125,-L,0],.036,.03,12);rod(slide,metal,[-.15,0-L,0],[.15,-L,0],.028)}
  wheel(hub,r,w)
  // The panel carried by the main leg, notched like the real one.
  if(main){const d=mesh(leg,new T.ExtrudeGeometry(new T.Shape([[-.34,.12],[.36,.12],[.4,-.05],[.4,-.52],[.3,-.6],[.32,-.72],[.22,-.8],[-.2,-.8],[-.32,-.68],[-.38,-.3]].map(p=>new T.Vector2(...p))),{depth:.018,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:2}),coat);d.scale.y=.72;d.rotation.y=Math.PI/2;d.position.set(s*.15,.02,.02)}
  pack(hub);legs.push({leg,slide,hub,s,rest:hub.position.y,axis:main?new T.Vector3(1,0,-s*.36).normalize():new T.Vector3(1,0,0),swing:main?1.5:1.62})
  for(const g of [leg])g.traverse(m=>m.castShadow=true)
 }
 // Dark bays behind the gear doors.
 const wheelWell=group(air);panel(wheelWell,side2(mat(0x23262a,.2,.8)),[[-.3,-.3,-5.92],[.3,-.3,-5.92],[.32,-.36,-4.1],[-.32,-.36,-4.1]])
 for(const s of halves){panel(wheelWell,dark,[[s*1.66,.12,.02],[s*2.34,.12,.02],[s*2.34,.12,2.4],[s*1.66,.12,2.4]]);panel(wheelWell,dark,[[s*1.16,-.5,.36],[s*1.6,-.2,.36],[s*1.6,-.2,1.92],[s*1.16,-.5,1.92]]);for(const z of [.35,.9,1.45,2])rod(wheelWell,bay,[s*1.7,.1,z],[s*2.32,.1,z],.022)}
 const vector=new T.Vector3(),axisY=new T.Vector3(0,1,0)
 for(const p of [fixed,nozzle,rotor,well,arsenal,...darts.map(d=>d.dart)])pack(p)
 // In reheat the flame fills the pipe and hides the hardware behind it.
 const heat={uStage:{value:0},uTime:{value:0}},flame=new T.Mesh(new T.CircleGeometry(.6,48),new T.ShaderMaterial({toneMapped:false,uniforms:heat,
  vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float uStage,uTime;
   void main(){
    float r=length(v),a=atan(v.y,v.x),lick=.5+.5*sin(a*7.+uTime*19.)*sin(a*11.-uTime*31.);
    float k=exp(-2.6*r*r)*(.95+.05*sin(uTime*53.))+.1*lick*smoothstep(.4,.9,r);
    vec3 c=mix(vec3(.2,.07,.16),vec3(.94,.5,.42),smoothstep(.05,.5,k));
    gl_FragColor=vec4(mix(c,vec3(1.,.9,.8),smoothstep(.42,.95,k))*uStage,1.);
   }`}));flame.position.z=.128;flame.visible=false;nozzle.add(flame)
 pack(lettering,false)
 jet.userData.pose=(f)=>{
  const k=f.liftMode||0,turn=smooth(k,.16,1)*1.62,air1=clamp((f.agl??0)/1.2)
  fan.visible=well.visible=k>.002
  // Doors snap open, stay while the missile leaves, and close more gently.
  const arms=smooth(f.time-(f.armsFrom??1e9),0,.4)*(1-smooth(f.time-(f.armsUntil??-1),-1,0)),shiver=arms*.012*Math.sin(f.time*71)*clamp((f.ias||0)/200)
  arsenal.visible=arms>.004;for(const d of darts)d.dart.visible=arsenal.visible&&d.slots.some(i=>(f.load?.[i]??0)>=0)
  for(const v of vents){const t=v.drive==='gear'?f.gear:v.drive==='arms'?arms+shiver:k;v.pivot.quaternion.setFromAxisAngle(v.axis,v.angle*smooth(t,v.from,v.to))}
  rotor.rotation.y=f.time*29*k;hot.emissive.setRGB(.27,.135,.39).multiplyScalar(f.burner||0);holder.emissive.copy(hot.emissive).multiplyScalar(.4);blade.emissive.copy(holder.emissive);heat.uStage.value=Math.min(1,(f.burner||0)*1.4);heat.uTime.value=(f.time||0)%256;flame.visible=f.burner>.08
  let y=CORE,z=BASE
  for(const [i,joint] of bearings.entries()){
   joint.position.set(0,y,z);joint.rotation.x=turn*(i+.5)/3;joint.rotation.z=(i===1?-1:1)*turn*.31
   y-=LINK*Math.sin(joint.rotation.x);z+=LINK*Math.cos(joint.rotation.x)
  }
  const drop=.2*(1-turn/1.62);nozzle.rotation.x=turn;nozzle.position.set(0,y-drop*Math.sin(turn)*0,z+drop)
  for(const v of vanes){v.visible=k>.04;v.rotation.x=smooth(k,.19,.79)*1.17}
  for(const {parent,ram,tip} of links){
   ram.visible=k>.08;if(!ram.visible)continue
   vector.copy(tip).applyQuaternion(parent.quaternion).add(parent.position).sub(ram.position)
   ram.scale.y=vector.length();ram.quaternion.setFromUnitVectors(axisY,vector.normalize())
  }
  wheelWell.visible=f.gear>.005
  for(const {leg,slide,hub,s,axis,swing} of legs){
   const g=smooth(f.gear,.19,.98);leg.visible=g>.01
   leg.quaternion.setFromAxisAngle(axis,(1-g)*swing)
   // The struts hang further out once the weight is off the wheels.
   slide.position.y=g<1?.25*(1-g):-.15*air1
   hub.rotation.x=-(s?f.spin:f.noseSpin)||0
  }
  const pull=clamp((f.aoa||0)*1.6)
  for(const {s,flap,slat,tail,rudder} of surfaces){
   flap.pivot.quaternion.setFromAxisAngle(flap.axis,(f.flap||0)*.016*1+s*(f.bank||0)*.29)
   slat.pivot.quaternion.setFromAxisAngle(slat.axis,-Math.max((f.flap||0)*.011,pull*.42))
   tail.rotation.x=-(f.stick||0)*.34+s*(f.bank||0)*.19
   rudder.rudder.quaternion.setFromAxisAngle(rudder.axisR,(f.yaw||0)*.38)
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
 return {root,reflections(k){for(const m of materials)m.envMapIntensity=(m.name==="Gold"?1.5:.78)*k},update(f,dt,inside){
  root.visible=!inside;root.position.copy(f.pos);root.quaternion.copy(f.att)
  root.position.y+=1.95*Math.max(0,Math.sin(f.pitch))*clamp(1-f.agl/1.3)-f.touch*.045
  jet.userData.pose(f);fire.update(f.time,f.liftMode?0:f.burner,f.speed,f.agl)
 }}
}
