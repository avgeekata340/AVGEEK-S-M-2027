import {aircraftFinish} from './finish.js'
import {brakingChute} from './braking-chute.js'
// Lockheed Martin F-22A Raptor, built in code. Scene axes: nose -Z, right +X,
// up +Y, wheels on the ground at y=0. Stations are given in metres aft of the
// nose tip (18.9 m long, 13.56 m span, fins canted 28 degrees).
import * as T from 'three'
import {recess,baywork,belly} from './sidebay.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,clamp,rng,group,glow,blob,batch,pipe,bulb} from './geo.js'
import {surfaceMaps,TOP,SIDE,WIDE,LONG} from './f22skin.js'
import {fittings} from './f22parts.js'
import {flame,liner} from './f22fire.js'
import {f22 as hollows} from './golgeler.js'

const at=d=>d-9.9,deg=Math.PI/180
// --- paint ------------------------------------------------------------
// One sheet: the top projection above, the side projection below it.
const tu=(x,d)=>[(x/WIDE+.5),1-(d/LONG*TOP)/(TOP+SIDE)]
const su=(d,y)=>[d/LONG,(1-clamp((y-.6)/4.8,0,1))*-1*SIDE/(TOP+SIDE)+SIDE/(TOP+SIDE)]
// Project the sheet onto a finished surface, side faces from the side.
function skin(g,wide=.62){
 const out=g.index?g.toNonIndexed():g
 const p=out.attributes.position,uv=new Float32Array(p.count*2)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
  n.subVectors(b,a).cross(c.clone().sub(a)).normalize()
  const flank=Math.abs(n.x)>wide,under=n.y<-.02&&!flank,belly=under&&Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(c.x))<2.25
  for(const [k,v] of [[0,a],[1,b],[2,c]]){const q=flank?su(v.z+9.9,v.y):belly?tu(5-v.x*.55,(v.z+9.9)*.42+.1):under&&Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(c.x))>2.25?tu(-v.x,v.z+9.9):under?tu(-7.3+Math.abs(v.x)*.05,(v.z+9.9)*.3):tu(v.x,v.z+9.9);uv[(i+k)*2]=q[0];uv[(i+k)*2+1]=q[1]}
 }
 out.setAttribute('uv',new T.BufferAttribute(uv,2));return out
}
// A rounded surface takes the top sheet and turns to the side sheet pixel by
// pixel as it steepens, so no facet edge shows in the paint.
function wrap(g){
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),side=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const [x,y,d]=[p.getX(i),p.getY(i),p.getZ(i)+9.9];uv.set(tu(x,d),i*2);side.set([...su(d,y),clamp((Math.abs(n.getX(i))-.5)/.24)],i*3)
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('side',new T.BufferAttribute(side,3));return g
}
// --- shape helpers ------------------------------------------------------
// A surface through rows of points. Tubes whose rows run aft, clockwise seen
// from behind, need flip to face outwards: the paint is chosen by that side.
export function sheet(rows,flip=false){
 const pos=[],idx=[],n=rows[0].length
 for(const row of rows)for(const p of row)pos.push(...p)
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){
  const a=j*n+i,b=a+1,c=a+n,d=c+1
  if(flip)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// A flat polygon given as [x,y,z] corners.
export function facet(pts,flip=false){
 const pos=[]
 for(let i=1;i<pts.length-1;i++){const t=[pts[0],pts[i],pts[i+1]];if(flip)t.reverse();pos.push(...t.flat())}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g
}
// Thin flying surface: sections are [u, leading d, trailing d, thickness];
// place(u,d,h) puts a point of the section in space.
function foil(sections,place,flip=false,from=0,to=1){
 const chord=[0,.006,.02,.045,.085,.14,.22,.32,.45,.6,.8,1].map(v=>from+v*(to-from)),tall=c=>c<=0||c>=1?.04:c<.3?.06+.94*Math.sqrt(1-(1-c/.3)**2):.02+.98*Math.cos(Math.PI/2*((c-.3)/.7)**1.35)
 const geo=[]
 for(const side of [1,-1])geo.push(sheet(sections.map(([u,l,t,h])=>chord.map(c=>place(u,l+(t-l)*c,side*h/2*tall(c)))),side<0!==flip))
 // Close the root, the tip and the cut edges.
 for(const k of [0,sections.length-1]){
  const [u,l,t,h]=sections[k],ring=[...chord.map(c=>place(u,l+(t-l)*c,h/2*tall(c))),...chord.slice().reverse().map(c=>place(u,l+(t-l)*c,-h/2*tall(c)))]
  geo.push(facet(ring,(k===0)!==flip))
 }
 for(const c of [from,to])if(c>0&&c<1)geo.push(sheet(sections.map(([u,l,t,h])=>[place(u,l+(t-l)*c,h/2*tall(c)),place(u,l+(t-l)*c,-h/2*tall(c))]),(c===from)!==flip))
 return mergeGeometries(geo.map(g=>g.index?g.toNonIndexed():g))
}
// Catmull-Rom through equal-length points, n steps to a span.
export function spline(pts,n){
 const out=[],pick=i=>pts[Math.max(0,Math.min(pts.length-1,i))]
 for(let i=0;i<pts.length-1;i++)for(let k=0;k<n;k++){
  const t=k/n,a=pick(i-1),b=pick(i),c=pick(i+1),d=pick(i+2)
  out.push(b.map((v,j)=>.5*(2*v+(c[j]-a[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(3*v-a[j]-3*c[j]+d[j])*t*t*t)))
 }
 out.push(pts.at(-1));return out
}
// A closed, rounded cross-section, clockwise from the top seen from behind.
const oval=(cx,cy,w,h,d,ex=.55,n=24)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI/2-i/n*Math.PI*2,c=Math.cos(a),q=Math.sin(a);return [cx+w*Math.sign(c)*Math.abs(c)**ex,cy+h*Math.sign(q)*Math.abs(q)**.75,at(d)]})
// Cuts a box-shaped opening out of a skin: whatever lies inside every plane goes.
// planes: [axis, limit, +1 to keep what is above it | -1 to keep what is below]
function carve(g,planes,facing=()=>true){
 const src=g.index?g.toNonIndexed():g,P=src.attributes.position,N=src.attributes.normal,pos=[],nor=[]
 const emit=q=>{for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){pos.push(v[0],v[1],v[2]);nor.push(v[3],v[4],v[5])}}
 for(let i=0;i<P.count;i+=3){
  let q=[0,1,2].map(k=>[P.getX(i+k),P.getY(i+k),P.getZ(i+k),N.getX(i+k),N.getY(i+k),N.getZ(i+k)])
  if(!facing(q)){emit(q);continue}
  for(const [axis,limit,keep] of planes){
   const kept=[],left=[]
   for(let j=0;j<q.length;j++){
    const a=q[j],b=q[(j+1)%q.length],da=keep*(a[axis]-limit),db=keep*(b[axis]-limit)
    ;(da>0?kept:left).push(a)
    if(da>0!==db>0){const t=da/(da-db),m=a.map((v,n)=>v+(b[n]-v)*t);kept.push(m);left.push(m)}
   }
   if(kept.length>2)emit(kept)
   q=left;if(q.length<3)break
  }
 }
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return out
}
const merged=list=>mergeGeometries(list.map(g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');return q}))
// A body of revolution from [station, radius] pairs, nose towards -Z.
export const lathe=(pts,n=18)=>new T.LatheGeometry(pts.map(([z,r])=>new T.Vector2(r,z)),n).rotateX(Math.PI/2)
// A thin swept surface standing out of a body: root and tip chords.
export function blade(r,span,lead,trail,tipLead,tipTrail,angle,t=.014){
 const shape=new T.Shape([[r,lead],[r+span,tipLead],[r+span,tipTrail],[r,trail]].map(([x,z])=>new T.Vector2(x,z)))
 return new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false}).translate(0,0,-t/2).rotateX(Math.PI/2).rotateZ(angle)
}
// Missiles and bombs as they hang in the bays; nose towards -Z.
export function store(kind){
 const g=new T.Group()
 const body=new T.MeshStandardMaterial({color:kind==='bomb'?0x6c6f57:0xd9dcda,metalness:.25,roughness:.5}),dark=new T.MeshStandardMaterial({color:0x33393f,metalness:.4,roughness:.5}),band=new T.MeshStandardMaterial({color:0xe0b23c,roughness:.6})
 const add=(geo,m=body)=>{const o=new T.Mesh(geo,m);o.castShadow=true;g.add(o);return o}
 const ring=(z,r,m=band,w=.05)=>add(new T.CylinderGeometry(r,r,w,18).rotateX(Math.PI/2),m).position.z=z
 const fins=(args,m=body,turn=.785)=>{for(let i=0;i<4;i++)add(blade(...args,i*Math.PI/2+turn),m)}
 if(kind==='amraam'){
  add(lathe([[-1.5,.089],[1.5,.089],[1.54,.07],[1.55,0]]))
  add(lathe([[-2.05,0],[-1.98,.028],[-1.86,.05],[-1.68,.072],[-1.5,.089]]),dark);ring(-1.1,.0905)
  fins([.085,.12,-.34,.05,-.06,.03],body);fins([.085,.14,1.12,1.5,1.34,1.52],body);ring(1.5,.07,dark,.08)
 }else if(kind==='sidewinder'){
  add(lathe([[-1.32,.064],[1.3,.064],[1.34,0]]))
  add(lathe([[-1.5,0],[-1.47,.035],[-1.4,.057],[-1.32,.064]]),dark);ring(-.9,.066)
  fins([.062,.085,-1.2,-.98,-1.04,-.98],body);fins([.062,.15,.82,1.28,1.14,1.3],body)
 }else if(kind==='bomb'){
  add(lathe([[-1.18,0],[-1.12,.07],[-.95,.13],[-.68,.185],[-.3,.2],[.62,.19],[1.05,.15],[1.2,.11],[1.22,0]]))
  ring(-.45,.202,band,.08);fins([.12,.2,.72,1.22,1.02,1.24],dark);fins([.18,.06,-.62,.38,-.4,.3],dark,0)
 }else if(kind==='sdb'){
  const hull=add(lathe([[-1.02,0],[-.94,.05],[-.8,.09],[-.55,.115],[.72,.11],[.8,0]],8));hull.scale.x=.86
  add(new T.BoxGeometry(.1,.035,.95),dark).position.set(0,.112,.05)
  fins([.08,.14,.42,.76,.64,.78],dark)
 }
 return g
}
// A landing-gear or bay door hanging from y=0, with saw-toothed ends.
function doorPlate(length,drop,t){
 const h=length/2,a=drop/4
 const pts=[[-h,0],[h,0],[h+.14,-a],[h,-2*a],[h+.14,-3*a],[h,-drop],[-h,-drop],[-h-.14,-3*a],[-h,-2*a],[-h-.14,-a]]
 return new T.ExtrudeGeometry(new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y))),{depth:t,bevelEnabled:false}).translate(0,0,-t/2).rotateY(-Math.PI/2)
}
// Stencils and warnings, laid flat on the flanks so they read from each side.
function label(w,h,draw){
 return new T.MeshStandardMaterial({map:paint(w,h,draw),transparent:true,metalness:.3,roughness:.55,polygonOffset:true,polygonOffsetFactor:-3,side:T.DoubleSide,depthWrite:false})
}
function decals(jet,F,skinTop){
 const rescue=label(512,128,c=>{
  c.fillStyle='#d8c16a';c.beginPath();[[0,44],[356,44],[356,12],[512,64],[356,116],[356,84],[0,84]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.fill()
  c.fillStyle='#22262c';c.font='900 34px Arial';c.textBaseline='middle';c.fillText('RESCUE',150,65)
 })
 const warning=label(256,224,c=>{
  c.fillStyle='#b03a2e';c.beginPath();c.moveTo(128,6);c.lineTo(250,200);c.lineTo(6,200);c.fill()
  c.fillStyle='#e8e6df';c.textAlign='center';c.font='900 30px Arial';c.fillText('DANGER',128,128);c.font='700 19px Arial';c.fillText('EJECTION SEAT',128,162);c.fillText('CANOPY',128,188)
 })
 const data=label(512,256,c=>{
  c.fillStyle='#2f343c';c.font='700 34px Arial'
  ;['F-22A-35-LM','AF SERIAL 09-4191','CREW CHIEF','JP-8  ·  NO STEP','TIRE PRESSURE 350 PSI'].forEach((t,i)=>c.fillText(t,8,44+i*46))
 })
 const intake=label(512,128,c=>{
  c.fillStyle='#b03a2e';c.textAlign='center';c.textBaseline='middle';c.font='900 56px Arial';c.fillText('DANGER',256,36);c.font='700 40px Arial';c.fillText('JET  INTAKE',256,96)
 })
 const badge=label(256,256,c=>{
  c.strokeStyle=c.fillStyle='#343a43';c.lineWidth=10;c.beginPath();c.arc(128,128,108,0,7);c.stroke()
  c.beginPath();c.moveTo(128,46);c.lineTo(176,190);c.lineTo(128,156);c.lineTo(80,190);c.fill()
  c.font='900 40px Arial';c.textAlign='center';c.fillText('1st FW',128,222)
 })
 const put=(corner,m,s)=>{
  // corner(u,v): u runs aft, v runs down; flipped on the right side to read.
  const q=[];for(let i=0;i<10;i++)for(let j=0;j<5;j++)for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])q.push([(i+a)/10,(j+b)/5])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(q.flatMap(([u,v])=>corner(u,v)),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(q.flatMap(([u,v])=>[s<0?u:1-u,1-v]),2))
  g.computeVertexNormals();const o=new T.Mesh(g,m);o.renderOrder=2;jet.add(o)
 }
 for(const s of [-1,1]){
  const row=d=>{const i=Math.max(1,F.findIndex(r=>r[0]>=d)),a=F[i-1],b=F[i],k=(d-a[0])/(b[0]-a[0]);return a.map((v,n)=>v+(b[n]-v)*k)}
  // the upper flank facet, between the shoulder crease and the chine
  const flank=(d0,d1,t0,t1)=>(u,v)=>{const d=d0+(d1-d0)*u,r=row(d),t=t0+(t1-t0)*v;const x=r[3]+(r[1]-r[3])*t;return [s*(x+.007),skinTop(x,d)+.004,at(d)]}
  put(flank(3.35,4.35,.22,.48),rescue,s);put(flank(2.55,2.95,.2,.75),warning,s);put(flank(4.6,5.55,.34,.86),data,s)
  // the outer wall of the intake
  const wall=(d0,d1,t0,t1)=>(u,v)=>{const t=t0+(t1-t0)*v,j=(d0+(d1-d0)*u-5.55)/3.5,on=(a,b,c,e)=>(a+(b-a)*t)*(1-j)+(c+(e-c)*t)*j;return [s*(on(1.96,1.72,2,1.5)+.008),on(2.33,1.4,2.25,1.5)+.002,at(on(5.55,6.55,9.1,8.9))]}
  put(wall(5.6,6.2,.1,.32),intake,s);put(wall(5.72,6.18,.4,.86),badge,s)
 }
}
// --- the aircraft ---------------------------------------------------------
export function raptor(){
 const jet=new T.Group();jet.name='F22'
 const {map,roughnessMap,bumpMap,count:surfaceDetails}=surfaceMaps()
 const code=new T.MeshStandardMaterial({transparent:true,metalness:.35,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2,map:paint(512,512,c=>{
  c.textAlign='center';c.textBaseline='alphabetic'
  const write=(t,x,y,size,weight=900,tone='#cdd1d6')=>{c.font=weight+' '+size+"px 'Arial Narrow',Arial";c.fillStyle='rgba(24,27,32,.9)';c.fillText(t,x+size*.035,y+size*.035);c.fillStyle=tone;c.fillText(t,x,y)}
  // command shield
  c.beginPath();c.moveTo(222,16);c.lineTo(290,16);c.lineTo(290,56);c.quadraticCurveTo(286,90,256,104);c.quadraticCurveTo(226,90,222,56);c.closePath()
  c.fillStyle='#a9aeb5';c.fill();c.strokeStyle='#2a2e35';c.lineWidth=5;c.stroke()
  c.fillStyle='#3a3f47';c.beginPath();c.moveTo(232,64);c.lineTo(256,30);c.lineTo(280,64);c.lineTo(256,54);c.fill();write('ACC',256,86,20)
  c.save();c.translate(256,0);c.scale(.92,1);write('FF',0,296,236);c.restore()
  write('27 FS',256,362,66,900,'#b6bbc1')
  write('AF',122,424,46);write('09',122,478,56);write('191',300,478,128)
 })})
 const coat=new T.MeshStandardMaterial({map,roughnessMap,bumpMap,bumpScale:1.1,metalness:.12,roughness:1,side:T.DoubleSide,shadowSide:T.BackSide,aoMap:new T.TextureLoader().load(hollows)});coat.name='RaptorSkin'
 // Only the rounded back reads both sheets; everything else keeps the cheap path.
 const rounded=coat.clone();rounded.userData.both=true
 const dark=new T.MeshStandardMaterial({color:0x22252b,metalness:.35,roughness:.65,side:T.DoubleSide})
 const edge=new T.MeshStandardMaterial({color:0x33363a,metalness:.1,roughness:.9,side:T.DoubleSide})
 const inner=new T.MeshStandardMaterial({color:0x7d8388,metalness:.2,roughness:.7,side:T.DoubleSide})
 const burnt=new T.MeshStandardMaterial({color:0x5a5d5c,metalness:.75,roughness:.4,side:T.DoubleSide})
 const gold=new T.MeshStandardMaterial({color:0xd2a84c,metalness:1,roughness:.2,envMapIntensity:1.5,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});gold.name='Gold'
 const chrome=new T.MeshStandardMaterial({color:0xc9ced2,metalness:.85,roughness:.3}),tyre=new T.MeshStandardMaterial({color:0x17181a,roughness:.92}),white=new T.MeshStandardMaterial({color:0xd4d6d2,metalness:.3,roughness:.5})
 const mesh=(geo,m,parent=jet)=>{const o=new T.Mesh(geo,m);o.castShadow=true;o.receiveShadow=m===coat||m===rounded;parent.add(o);return o}
 const painted=(list,parent=jet)=>mesh(skin(merged(list)),coat,parent)
 const hinged=(x,y,d,parent=jet)=>{const g=new T.Group();g.position.set(x,y,at(d));parent.add(g);return g}

 // Fuselage: [d, chine half width, chine y, shoulder x, shoulder y, top half, top y, keel half, keel y]
 const F=[[0,.015,2.34,.012,2.348,.008,2.355,.01,2.33],[.7,.34,2.34,.26,2.47,.12,2.56,.15,2.13],[1.8,.6,2.33,.45,2.58,.2,2.8,.3,1.88],[3,.8,2.33,.6,2.68,.3,2.99,.44,1.7],
  [4.4,.98,2.33,.72,2.72,.36,3.02,.58,1.55],[5.9,1.1,2.33,.86,2.8,.46,3.1,.7,1.45],[7,1.3,2.32,1.02,2.82,.55,3.18,.9,1.42],[8.2,2,2.3,1.35,2.74,.62,3.14,1.5,1.4],
  [9.5,2.18,2.28,1.5,2.68,.66,3.03,1.7,1.38],[11,2.28,2.25,1.55,2.6,.62,2.86,1.76,1.4],[12.7,2.25,2.22,1.5,2.52,.56,2.72,1.72,1.45],[14.3,2.05,2.18,1.45,2.41,.9,2.53,1.55,1.6],[15.6,1.56,2.15,1.45,2.37,1.15,2.44,1.45,1.71]]
 const fine=spline(F,4)
 // The half section is one curve, level where it meets its mirror image, so
 // the back is rounded like the real one and only the chine stays sharp.
 const round=line=>{
  const mirror=[-line[1][0],line[1][1]],pts=[mirror,...line],out=[]
  for(let i=1;i<pts.length-1;i++)for(let k=0;k<4;k++){
   const t=k/4,a=pts[i-1],b=pts[i],c=pts[i+1],d=pts[i+2]||c.map((v,n)=>v*2-b[n])
   // chord lengths keep the curve from overshooting between uneven points
   const h0=b[0]-a[0]||1e-3,h1=c[0]-b[0]||1e-3,h2=d[0]-c[0]||1e-3,s0=(b[1]-a[1])/h0,s1=(c[1]-b[1])/h1,s2=(d[1]-c[1])/h2
   const lim=(p,q)=>p*q<=0?0:2*p*q/(p+q),m0=lim(s0,s1)*h1,m1=lim(s1,s2)*h1
   out.push([b[0]+(c[0]-b[0])*t,b[1]*(1-3*t*t+2*t**3)+c[1]*(3*t*t-2*t**3)+m0*(t-2*t*t+t**3)+m1*(t**3-t*t)])
  }
  out.push(line.at(-1));return out
 }
 // Upper half section, centre to chine; behind the canopy the engines show as
 // two raised tunnels either side of a flat spine.
 const crown=r=>{
  const k=T.MathUtils.smoothstep(r[0],7.6,10.6),m=(a,b)=>a+(b-a)*k
  return round([[0,r[6]+.018*(1-k)],[m(r[5]*.45,.25),m(r[6]+.008,r[6]-.012)],[m(r[5]*.8,.47),m(r[6]-.035,r[6]-.085)],
   [m(r[5],.72),m(r[6]-.075,r[6]-.012)],[m((r[5]+r[3])/2,1.1),m((r[6]+r[4])/2+.012,r[6]-.018)],[r[3],r[4]],[r[1],r[2]+.015]])
 }
 // Under the glass the body is cut down to the sill, so nothing shows through.
 const sill=spline([[2.6,.05,2.9],[2.95,.27,2.87],[3.4,.43,2.86],[3.9,.53,2.87],[4.5,.59,2.89],[5.1,.58,2.94],[5.7,.53,2.99],[6.4,.43,3.04],[7.1,.3,3.1],[7.7,.15,3.13]],8)
 const height=(line,x)=>{const i=line.findIndex(p=>p[0]>=x),j=i<0?line.length-1:Math.max(1,i),[p,q]=[line[j-1],line[j]];return p[1]+(q[1]-p[1])*clamp((x-p[0])/(q[0]-p[0]||1))}
 const upper=spline(F,12).map(r=>{
  // Two extra creases run just outside the glass, so the sill is cut cleanly.
  const line=crown(r),under=r[0]>2.6&&r[0]<7.7
  let edge=.05,floor=null
  if(under){const i=Math.max(1,sill.findIndex(q=>q[0]>=r[0])),a=sill[i-1],b=sill[i],k=(r[0]-a[0])/(b[0]-a[0]);edge=a[1]+(b[1]-a[1])*k+.03;floor=a[2]+(b[2]-a[2])*k-.02}
  const low=x=>floor===null?height(line,x):Math.min(floor,height(line,x))
  const half=[[0,low(0)],[edge*.5,low(edge*.5)],[edge,low(edge)],[edge+.012,height(line,edge+.012)],...line.slice(1).map(([x,y])=>x<edge+.012?[edge+.012,height(line,edge+.012)]:[x,y])]
  return [...half.slice(1).reverse().map(([x,y])=>[-x,y,at(r[0])]),...half.map(([x,y])=>[x,y,at(r[0])])]
 })
 const lower=fine.map(r=>{
  const half=spline([[r[1],r[2]+.015],[(r[1]+r[7])/2+.035,(r[2]+r[8])/2-.035],[r[7],r[8]+.025],[r[7]*.78,r[8]],[0,r[8]-.015]],5)
  return [...half.map(([x,y])=>[x,y,at(r[0])]),...half.slice(0,-1).reverse().map(([x,y])=>[-x,y,at(r[0])])]
 })
 // One sheet each side of the glass and one under it: light breaks at the
 // chine and the sill, and flows everywhere else.
 const mid=(upper[0].length-1)/2,cuts=[0,mid-3,mid-2,mid+2,mid+3,mid*2]
 const hull=[sheet(lower,true),...cuts.slice(1).map((b,i)=>sheet(upper.map(row=>row.slice(cuts[i],b+1)),true))]
 // Behind the glass the five pieces are one surface again.
 const seams=new Map(),key=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e3)).join()
 for(const pass of [0,1])for(const g of hull.slice(1)){
  const p=g.attributes.position,q=g.attributes.normal
  for(let i=0;i<p.count;i++){
   if(p.getZ(i)<at(7.72))continue
   const k=key(p,i),v=new T.Vector3().fromBufferAttribute(q,i)
   if(!pass)seams.set(k,(seams.get(k)||new T.Vector3()).add(v));else{v.copy(seams.get(k)).normalize();q.setXYZ(i,v.x,v.y,v.z)}
  }
 }
 const tail=F.at(-1),back=at(tail[0])
 // The spine and the valleys beside it run on between the nozzles, with no step.
 {const end=crown(F.at(-1));hull.push(sheet([0,.45,1].map(k=>Array.from({length:25},(_,i)=>{const x=(i-12)*.06;return [x,height(end,Math.abs(x))-.002-.05*k*k,at(15.6+k*.9)]})),true))}
 hull.push(facet([...upper.at(-1),...lower.at(-1).slice(1,-1)],true))
 // The pointed fairing between the two nozzles.
 hull.push(sheet([[14.6,.3,1.73,2.34],[15.2,.38,1.73,2.44],[15.6,.4,1.73,2.452],[16.0,.36,1.74,2.45],[16.5,.3,1.76,2.43],[16.95,.19,1.94,2.3],[17.45,.006,2.1,2.125]].map(([d,w,lo,hi])=>oval(0,(lo+hi)/2,w,(hi-lo)/2,d)),true))
 const cheek=g=>[-1,1].reduce((o,k)=>carve(o,[[0,k*1.35,-k],[1,1.62,-1],[1,2.14,1],[2,at(7.02),-1],[2,at(9.72),1]]),g)
 mesh(wrap(merged(hull.slice(1,6))),rounded)
 painted(hull.filter((g,i)=>!i||i>5).map((g,i)=>i?g:cheek(carve(g,[[0,-.9,-1],[0,.9,1],[2,at(8.32),-1],[2,at(12.68),1]],q=>q.every(v=>v[1]<1.75)))))

 // Caret intakes: a swept four-sided mouth, the duct running into the body.
 const lips=[],throat=[],shell=new T.Mesh(hull[0],new T.MeshBasicMaterial({side:T.DoubleSide}))
 for(const s of [-1,1]){
  const mouth=[[s*1.02,2.5,at(5.75)],[s*1.96,2.33,at(5.55)],[s*1.72,1.4,at(6.55)],[s*.92,1.38,at(6.75)]]
  const rear=[[s*1.1,2.52,at(8.6)],[s*2,2.25,at(9.1)],[s*1.5,1.5,at(8.9)],[s*.94,1.5,at(8.25)]]
  for(let k=0;k<4;k++){
   const q=(k+1)%4;if(k!==1){lips.push(facet([mouth[k],mouth[q],rear[q],rear[k]],s>0));continue}
   // The outer wall eases into the body: its light turns to the hull's own.
   const N=12,mix=(a,b,t)=>a.map((v,n)=>v+(b[n]-v)*t),g=sheet(Array.from({length:N+1},(_,j)=>Array.from({length:N+1},(_,i)=>mix(mix(mouth[1],mouth[2],i/N),mix(rear[1],rear[2],i/N),j/N))),s>0)
   const P=g.attributes.position,Q=g.attributes.normal,ray=new T.Raycaster(),n=new T.Vector3(),flat=new T.Vector3()
   for(let v=0;v<P.count;v++){
    const w=T.MathUtils.smoothstep(Math.floor(v/(N+1))/N,.1,.62);flat.fromBufferAttribute(Q,v)
    ray.set(new T.Vector3(s*4,P.getY(v),P.getZ(v)),new T.Vector3(-s,0,0));const hit=ray.intersectObject(shell,false)[0]
    if(!hit?.normal)continue
    n.copy(hit.normal);if(n.x*s<0)n.negate();if(flat.x*s<0)flat.negate()
    flat.lerp(n,w).normalize();Q.setXYZ(v,flat.x,flat.y,flat.z)
   }
   lips.push(g)
  }
  const deep=mouth.map(([x,y,z],i)=>[x+(i===1||i===2?-.12:.1)*s,y+(i<2?-.1:.1),z+.42])
  for(let k=0;k<4;k++){const q=(k+1)%4;throat.push(facet([mouth[k],mouth[q],deep[q],deep[k]],s>0))}
  throat.push(facet(deep,s<0))
  // Boundary-layer gap plate between the duct and the nose.
  lips.push(facet([[s*.86,2.52,at(5.9)],[s*1.02,2.5,at(5.75)],[s*.92,1.38,at(6.75)],[s*.78,1.45,at(6.9)]],s>0))
 }
 const cheeks=[hull[0],...lips].map(g=>new T.Mesh(g.clone(),new T.MeshBasicMaterial({side:T.DoubleSide})))
 const lidded=coat.clone();lidded.name=coat.name;lidded.side=T.DoubleSide
 painted(lips.map(cheek));mesh(merged(throat),dark)

 // Canopy: one solid gold piece, frameless ahead, nothing seen through it.
 // A fifth lower than the first cut, so it sits into the nose instead of bulging.
 const C=[[2.6,.05,2.9,.01],[2.95,.27,2.87,.25],[3.4,.43,2.86,.54],[3.9,.53,2.87,.76],[4.5,.59,2.89,.89],[5.1,.58,2.94,.87],[5.7,.53,2.99,.74],[6.4,.43,3.04,.52],[7.1,.3,3.1,.27],[7.7,.15,3.13,.06]]
  .map(([d,w,y,h])=>[d,w,y,h*.8])
 const fairC=spline(C,8),glassAt=d=>{const i=Math.max(1,fairC.findIndex(r=>r[0]>=d)),a=fairC[i-1],b=fairC[i],k=(d-a[0])/(b[0]-a[0]);return a.map((v,n)=>v+(b[n]-v)*k)}
 mesh(sheet(fairC.map(([d,w,y,h])=>Array.from({length:61},(_,i)=>{const a=Math.PI*(1-i/60),q=Math.cos(a),r=Math.sin(a);return [w*Math.sign(q)*Math.abs(q)**.8,y+h*Math.abs(r)**.92,at(d)]})),true),gold)
  const rim=[]
 for(const s of [-1,1])rim.push(sheet(fairC.map(([d,w,y])=>[[s*(w+.045),y-.03,at(d)],[s*w*.985,y+.035,at(d)]]),s>0))
 rim.push(sheet([-.045,-.02,.005,.03].map(k=>{const bow=glassAt(5.7+k);return Array.from({length:61},(_,i)=>{const a=Math.PI*(1-i/60),q=Math.cos(a);return [(bow[1]+.016)*Math.sign(q)*Math.abs(q)**.8,bow[2]+(bow[3]+.016)*Math.abs(Math.sin(a))**.92,at(bow[0])]})})))
 // The frame wins over the glass at any distance.
 const frame=dark.clone();frame.polygonOffset=true;frame.polygonOffsetFactor=-3;frame.polygonOffsetUnits=-14
 mesh(merged(rim),frame)

 // Wings with their trailing-edge flaperons, 3 degrees of anhedral.
 const controls={slats:[],flaperons:[],stabs:[],rudders:[]}
 const spar=(a,b,r0,r1)=>{
  const v=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r1,r0,v.length(),10),dark)
  o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.castShadow=false
 }
 const wing=s=>{
  const y=x=>2.27-(x-2.1)*.056
  const place=(x,d,h)=>[s*x,y(x)+h,at(d)]
  const rows=[[1.9,7.75,15.35,.3],[2.7,8.53,15.1,.27],[6.2,11.68,14.12,.11],[6.55,11.99,13.9,.075],[6.74,12.2,13.45,.05],[6.82,12.4,13.05,.018]]
  painted([foil(rows.slice(0,2),place,s<0),foil([rows[1],rows[2]],place,s<0,.1412,.7755),foil(rows.slice(2),place,s<0)])
  const line=rows.slice(1,3).map(([u,l,t])=>new T.Vector3(...place(u,l+(t-l)*.141,0)))
  const slat=new T.Group();slat.position.copy(line[0]);jet.add(slat)
  slat.userData.axis=line[1].sub(line[0]).normalize().multiplyScalar(s)
  const leading=skin(foil(rows.slice(1,3),place,s<0,0,.1408))
  leading.translate(-line[0].x,-line[0].y,-line[0].z)
  mesh(leading,coat,slat);controls.slats.push(slat)
  // Hinge line at 77 % chord.
  const hinge=(x)=>{const [a,b]=[rows[1],rows[2]],k=(x-a[0])/(b[0]-a[0]);const l=a[1]+(b[1]-a[1])*k,t=a[2]+(b[2]-a[2])*k;return l+(t-l)*.775}
  const p0=new T.Vector3(...place(2.72,hinge(2.72),0)),p1=new T.Vector3(...place(6.43,hinge(6.43),0))
  spar(p0,p1,.075,.03);spar(new T.Vector3(...place(rows[1][0],rows[1][1]+(rows[1][2]-rows[1][1])*.141,0)),new T.Vector3(...place(rows[2][0],rows[2][1]+(rows[2][2]-rows[2][1])*.141,0)),.07,.026)
  const pivot=new T.Group();pivot.position.copy(p0);jet.add(pivot)
  const geo=skin(foil([rows[1],rows[2]],place,s<0,.7765,1));geo.translate(-p0.x,-p0.y,-p0.z)
  mesh(geo,coat,pivot);pivot.userData.axis=p1.sub(p0).normalize().multiplyScalar(s);controls.flaperons.push(pivot)
 }
 // Booms that carry the tails.
 const boom=s=>{
  const R=spline([[11.4,1.6,2.3,2.05,2.5],[13.5,1.55,2.52,1.96,2.46],[15.2,1.46,2.45,1.95,2.38],[16.2,1.45,2.36,2.0,2.31],[17.05,1.5,1.56,2.14,2.17]],4)
  painted([sheet(R.map(([d,a,b,lo,hi])=>oval(s*(a+b)/2,(lo+hi)/2,(b-a)/2,(hi-lo)/2,d)),true)])
 }
 const stab=s=>{
  const pivot=hinged(s*2.35,2.16,16)
  const place=(x,d,h)=>[s*(x-2.35),h,d-16]
  const g=foil([[2.3,14.15,18.35,.14],[2.95,14.75,18.9,.12],[4.22,15.92,17.42,.065],[4.4,16.12,17.12,.045],[4.5,16.35,16.82,.016]],place,s<0)
  // texture by where the surface really is
  g.translate(s*2.35,2.16,at(16));const q=skin(g);q.translate(-s*2.35,-2.16,-at(16))
  mesh(q,coat,pivot);controls.stabs.push(pivot)
 }
 const fin=s=>{
  const lean=28*deg
  const place=(u,d,h)=>[s*(1.72+u*Math.sin(lean)+h*Math.cos(lean)),2.42+u*Math.cos(lean)-h*Math.sin(lean),at(d)]
  const rows=[[-.12,11.75,16.45,.2],[2.66,14.25,15.66,.078],[2.86,14.45,15.55,.052],[2.95,14.68,15.32,.018]]
  painted([foil(rows,place,s>0,0,.73)])
  const hinge=u=>{const k=(u+.12)/2.94,l=rows[0][1]+(rows[1][1]-rows[0][1])*k,t=rows[0][2]+(rows[1][2]-rows[0][2])*k;return l+(t-l)*.735}
  const p0=new T.Vector3(...place(.45,hinge(.45),0)),p1=new T.Vector3(...place(2.5,hinge(2.5),0))
  spar(p0,p1,.055,.024)
  const pivot=new T.Group();pivot.position.copy(p0);jet.add(pivot)
  const geo=skin(foil([[.45,...lerpRow(rows,.45)],[2.5,...lerpRow(rows,2.5)]],place,s>0,.738,1));geo.translate(-p0.x,-p0.y,-p0.z);mesh(geo,coat,pivot)
  // The fixed strips above and below the rudder.
  painted([foil([rows[0],[.448,...lerpRow(rows,.448)]],place,s>0,.73,1),foil([[2.502,...lerpRow(rows,2.502)],...rows.slice(1)],place,s>0,.73,1)])
  pivot.userData.axis=p1.sub(p0).normalize();controls.rudders.push(pivot)
  // Tail code on the outer face, reading the right way from each side.
  const corner=(u,d)=>place(u,d,(.2-.13*(u+.12)/2.94)/2+.012)
  const left=s>0?15.2:13.7,right=s>0?13.7:15.2
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([corner(.55,left),corner(.55,right),corner(2.2,right),corner(.55,left),corner(2.2,right),corner(2.2,left)].flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2))
  g.computeVertexNormals();const tag=mesh(g,code);tag.material.side=T.DoubleSide;tag.castShadow=false
 }
 function lerpRow(rows,u){const k=(u-rows[0][0])/(rows[1][0]-rows[0][0]);return [1,2,3].map(i=>rows[0][i]+(rows[1][i]-rows[0][i])*k)}
 for(const s of [-1,1]){wing(s);boom(s);stab(s);fin(s)}

 // Two thrust-vectoring nozzles. As on the aircraft only the short upper and
 // lower flaps stand out of the body; their roots and the ducts are inside it.
 const vanes=[],walls=[],flames=[],shroud=[],lining=[],seals=[]
 const scorched=paint(256,512,(c,W,H)=>{
  // heat-stained titanium: grey at the root, bronze and a blue bloom at the lip
  const g=c.createLinearGradient(0,0,0,H);for(const [at_,tone] of [[0,'#74767a'],[.36,'#6d6e6e'],[.58,'#776d60'],[.74,'#5c5b68'],[.9,'#55565a'],[1,'#434346']])g.addColorStop(at_,tone)
  c.fillStyle=g;c.fillRect(0,0,W,H)
  const noise=rng(52)
  // cloudy heat staining, then fine brushing across the flow
  for(let i=0;i<90;i++){const x=noise()*W,y=noise()*H,r=18+noise()*70,g=c.createRadialGradient(x,y,0,x,y,r),t=noise()<.5?'205,204,200':'24,24,30';g.addColorStop(0,'rgba('+t+',.10)');g.addColorStop(1,'rgba('+t+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<500;i++){c.fillStyle=noise()<.5?'rgba(215,215,212,.05)':'rgba(18,18,20,.06)';c.fillRect(noise()*W,noise()*H,20+noise()*80,1)}
  // staggered heat tiles with a fastener at every corner
  const rows=[.16,.31,.46,.61],line=(...p)=>{c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.stroke()}
  c.strokeStyle='rgba(20,20,23,.55)';c.lineWidth=1.6
  rows.forEach((y,n)=>{
   line([0,y*H],[W,y*H]);const next=(rows[n+1]??.74)*H
   for(let x=n%2?W/8:W/4;x<W;x+=W/4){line([x,y*H],[x,next]);c.fillStyle='rgba(18,18,20,.6)';for(const [i,j] of [[-6,7],[6,7]]){c.beginPath();c.arc(x+i,y*H+j,1.7,0,7);c.fill()}}
  })
  c.lineWidth=2.4;c.beginPath();for(let i=0;i<=8;i++)c.lineTo(i*W/8,H*(.74+(i%2?.045:0)));c.stroke()
 })
 const petal=new T.MeshStandardMaterial({map:scorched,bumpMap:scorched,bumpScale:.8,metalness:.4,roughness:.62,side:T.DoubleSide});petal.name='Petal'
 const flankMetal=new T.MeshStandardMaterial({color:0x44464a,metalness:.4,roughness:.62,side:T.DoubleSide})
 const planar=(g,uv)=>{const p=g.attributes.position,out=new Float32Array(p.count*2);for(let i=0;i<p.count;i++)out.set(uv(p.getX(i),p.getZ(i)),i*2);g.setAttribute('uv',new T.BufferAttribute(out,2));return g}
 const groove=new T.MeshStandardMaterial({color:0x3c3d40,metalness:.5,roughness:.6,side:T.DoubleSide})
 const fire=liner(),duct=fire.material
 const shade=(g,level)=>{const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.fill(level(p,i),i*3,i*3+3);g.setAttribute('color',new T.BufferAttribute(c,3));return g}
 const HINGE=16.65,TIP=17.78
 // Flap outline: [station, width, outer height, inner height] about its pivot.
 const R=[[HINGE-.1,.93,.17,.05],[HINGE+.3,1,.128,.05],[HINGE+.56,.93,.09,.04]]
 for(const s of [-1,1]){
  const x=s*.9,w=.6,y0=2.08
  const pair=[1,-1].map(up=>{
   const pivot=hinged(x,y0+up*.13,HINGE)
   const P=(k,d,h)=>[k*w,up*h,d-HINGE]
   const outer=[],inside=[],seam=[]
   for(let n=0;n<R.length-1;n++){
    const [d0,a0,o0,i0]=R[n],[d1,a1,o1,i1]=R[n+1]
    for(const q of [-1,1]){
     // a shallow ridge down the middle with chamfered shoulders
     outer.push(facet([P(0,d0,o0+.028),P(q*a0*.6,d0,o0+.012),P(q*a1*.6,d1,o1+.012),P(0,d1,o1+.028)],q*up<0))
     outer.push(facet([P(q*a0*.6,d0,o0+.012),P(q*a0,d0,o0*.55),P(q*a1,d1,o1*.55),P(q*a1*.6,d1,o1+.012)],q*up<0))
     outer.push(facet([P(q*a0,d0,o0*.55),P(q*a0*.97,d0,i0),P(q*a1*.97,d1,i1),P(q*a1,d1,o1*.55)],q*up<0))
     inside.push(facet([P(0,d0,i0),P(q*a0*.97,d0,i0),P(q*a1*.97,d1,i1),P(0,d1,i1)],q*up>0))
    }
   }
   const [d,a,o,i_]=R.at(-1),point=P(0,TIP,.035)
   for(const q of [-1,1]){
    outer.push(facet([P(0,d,o+.028),P(q*a*.6,d,o+.012),point],q*up<0),facet([P(q*a*.6,d,o+.012),P(q*a,d,o*.55),point],q*up<0))
    outer.push(facet([P(q*a,d,o*.55),P(q*a*.97,d,i_),point],q*up<0))
    inside.push(facet([P(0,d,i_),P(q*a*.97,d,i_),P(0,TIP-.02,.025)],q*up>0))
    // panel joint along the flap and the saw-tooth joint near the lip
    seam.push(new T.BoxGeometry(.009,.008,.5).rotateX(up*.095).translate(q*w*.55,up*.15,.27))
    seam.push(new T.BoxGeometry(w*.52,.008,.014).rotateY(q*.55).translate(q*w*.24,up*.098,.68))
   }
   mesh(planar(merged(outer),(x,z)=>[.5+x/(w*2.1),1-(z+.12)/1.3]),petal,pivot);mesh(shade(merged(inside),(p,i)=>1-.94*clamp((p.getZ(i)+.1)/.95,0,1)),duct,pivot);mesh(merged(seam),groove,pivot)
   return {pivot,up}
  })
  vanes.push(pair)
  // Short side walls between the flaps: a skin outside, black inside.
  for(const k of [-1,1])for(const [m,off] of [[flankMetal,.006],[duct,-.006]]){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(21),3))
   g.setIndex([0,3,1,1,3,4,1,4,2,2,4,5,2,5,6])
   if(m===duct)shade(g,(p,i)=>[1,.5,.2,1,.5,.2,.05][i])
   const o=mesh(g,m);o.frustumCulled=false
   walls.push({g,pair,k,x:x+k*off,w,y0,lit:m===duct})
  }
  // The body around the duct, ending in a chevron over the flap roots.
  const ring=(d,half,top,bot,k=1)=>[[-.8,top,0],[0,top,.28],[.8,top,0],[1,top-.11,-.08],[1,bot+.11,-.08],[.8,bot,0],[0,bot,.28],[-.8,bot,0],[-1,bot+.11,-.08],[-1,top-.11,-.08],[-.8,top,0]]
   .map(([a,y,late])=>[x+a*half*k,y,at(d+late*(d>16.5?1:0))])
  shroud.push(sheet([ring(14.9,.6,2.44,1.71),ring(15.6,.6,2.452,1.705),ring(16.2,.598,2.452,1.71),ring(16.58,.59,2.44,1.722)],true))
  const deep=ring(16.42,.575,2.425,1.735)
  seals.push(sheet([deep,ring(16.57,.575,2.425,1.737)],true).toNonIndexed(),facet(deep.slice(0,-1),true))
  const frame=(a,b,d)=>[[x-a,y0-b,at(d)],[x-a,y0+b,at(d)],[x+a,y0+b,at(d)],[x+a,y0-b,at(d)],[x-a,y0-b,at(d)]]
  lining.push(shade(facet(frame(.545,.168,16.44).slice(0,4),true),()=>1),shade(sheet([frame(.545,.168,16.44),frame(.545,.168,16.62)]).toNonIndexed(),()=>.97))
  seals.push(sheet([frame(.553,.19,16.43),frame(.553,.19,16.56)]).toNonIndexed())
  const throat=hinged(x,y0,HINGE)
  flames.push({throat,burn:flame(throat)})
 }
 painted(shroud);mesh(mergeGeometries(lining),duct);mesh(merged(seals),new T.MeshStandardMaterial({color:0x0b0b0d,metalness:0,roughness:1,side:T.DoubleSide}))
 // swing: thrust vector angle, spread: how far the lips stand apart.
 const nozzle=(swing,spread)=>{
  for(const pair of vanes)for(const {pivot,up} of pair)pivot.rotation.x=-swing-up*spread
  for(const {g,pair,k,x,w,y0,lit} of walls){
   const pos=g.attributes.position
   pair.forEach(({pivot,up},row)=>R.forEach(([d,a,,i],n)=>{
    const turn=n?pivot.rotation.x:0,c=Math.cos(turn),q=Math.sin(turn),y=up*(lit?i-.02:i+.004+(n?0:.1)),z=n?d-HINGE:-.24
    pos.setXYZ(row*3+n,x+k*a*w*.985,y0+up*.13+y*c-z*q,at(HINGE)+y*q+z*c)
   }))
   // the pointed rear edge of the side wall
   pos.setXYZ(6,x+k*R[2][1]*w*.9,(pos.getY(2)+pos.getY(5))/2,(pos.getZ(2)+pos.getZ(5))/2+.26)
   pos.needsUpdate=true;g.computeVertexNormals()
  }
 }
 nozzle(0,-.12)

 // Upper skin at a point: height of the crown's facets there.
 const skinTop=(x,d)=>{
  const i=Math.max(1,fine.findIndex(r=>r[0]>=d)),a=fine[i-1],b=fine[i],k=(d-a[0])/(b[0]-a[0]),A=crown(a),B=crown(b),X=Math.abs(x)
  const line=A.map((p,n)=>[p[0]+(B[n][0]-p[0])*k,p[1]+(B[n][1]-p[1])*k]),past=line.findIndex(p=>p[0]>=X),j=past<0?line.length-1:Math.max(1,past),[p,q]=[line[j-1],line[j]]
  return p[1]+(q[1]-p[1])*clamp((X-p[0])/(q[0]-p[0]||1))
 }
 decals(jet,F,skinTop)
 const fitted=fittings(jet,{F,controls,white,dark,chrome,coat,skinTop})

 // Weapon bays: the long belly bay and a shallow one outside each intake.
 const bays=[],loads=new T.Group();jet.add(loads)
 const sidebay=[]
 const lining2=new T.MeshStandardMaterial({color:0xb9bdbd,metalness:.05,roughness:.62,side:T.DoubleSide});lining2.name='BayPaint'
 const doorPaint=new T.MeshStandardMaterial({color:0x8d9293,metalness:.05,roughness:.66,side:T.DoubleSide})
 for(const s of [-1,1]){
  // main doors hinge at their outer edges
  const door=hinged(s*.93,1.38,10.5)
  const toothed=(w,l,t)=>{
   const half=l/2,pts=[[0,-half],[-w*.25,-half-.17],[-w*.5,-half],[-w*.75,-half-.17],[-w,-half],[-w,half],[-w*.75,half+.17],[-w*.5,half],[-w*.25,half+.17],[0,half]]
   const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x*s,z)))
   return new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false}).rotateX(Math.PI/2)
  }
  // painted in place, so the belly's strips run on across the closed doors
  {
   const solid=toothed(.92,4.3,.04).translate(s*.93,1.38,at(10.5))
   for(const {start,count,materialIndex} of solid.groups){
    const part=new T.BufferGeometry(),from=solid.attributes.position.array.slice(start*3,(start+count)*3)
    part.setAttribute('position',new T.BufferAttribute(from,3));part.computeVertexNormals()
    const g=materialIndex?part:skin(part);g.translate(-s*.93,-1.38,-at(10.5));mesh(g,materialIndex?edge:coat,door)
   }
  }
  // One door carries the seal over the joint between the two.
  if(s<0){const seal=mesh(new T.BoxGeometry(.09,.008,4.3),dark,door);seal.position.set(.93,.012,0)}
  const lining=new T.Mesh(toothed(.8,4.1,.012),inner);lining.position.set(-s*.06,.02,0);door.add(lining)
  bays.push({door,open:s*1.72})
  // The side bay: two saw-toothed doors that part at the middle, one folding up
  // under the chine and one down, so the missile stands clear of both.
  const ray=new T.Raycaster(),from=new T.Vector3(),way=new T.Vector3(-s,0,0),FROM=7.02,TO=9.72,TOP=2.14,LOW=1.62,N=16,M=8
  const tooth=t=>.1*(1-Math.abs(((t*2)%1)*2-1)) // one point to each door
  const wallAt=(y,z)=>{ray.set(from.set(s*4,y,z),way);const hit=ray.intersectObjects(cheeks,false).find(h=>h.point.x*s<2.4);return hit?hit.point.x:s*1.85}
  const rows=Array.from({length:N+1},(_,i)=>Array.from({length:M+1},(_,j)=>{
   const t=j/M,y=TOP+(LOW-TOP)*t,a=at(FROM)-tooth(t),b=at(TO)+tooth(t),z=a+(b-a)*i/N;return [wallAt(y,z)+s*.006,y,z]
  }))
  // The doors bridge the shallow bend where the intake wall meets the hull.
  for(let j=0;j<=M;j++){const a=rows[0][j][0],b=rows[N][j][0];for(let i=1;i<N;i++){const p=rows[i][j];p[0]=s*Math.max(p[0]*s,(p[0]+(a+(b-a)*i/N-p[0])*.45)*s)}}
  for(const [j0,j1,turn] of [[0,M/2,1.6],[M,M/2,-2.62]]){
   const part=rows.map(r=>j0<j1?r.slice(j0,j1+1):r.slice(j1,j0+1)),A=new T.Vector3(...rows[0][j0]),B=new T.Vector3(...rows[N][j0]),axis=B.clone().sub(A).normalize(),pin=A.clone().add(B).multiplyScalar(.5)
   const door=new T.Group();door.position.copy(pin);jet.add(door)
   const cover=skin(sheet(part,s>0));cover.translate(-pin.x,-pin.y,-pin.z);mesh(cover,lidded,door).castShadow=false
   // the inner skin, a rim all round and two stiffeners
   const deep=part.map(r=>r.map(([x,y,z])=>[x-s*.034,y,z])),ring=g=>[...g[0],...g.slice(1).map(r=>r.at(-1)),...g.at(-1).slice(0,-1).reverse(),...g.slice(1,-1).map(r=>r[0]).reverse(),g[0][0]]
   const back=merged([sheet(deep,s<0),...deep.filter((r,i)=>i%4===2).map(r=>{const a=r[0],b=r.at(-1);return new T.BoxGeometry(.018,Math.abs(a[1]-b[1])*.86,.035).translate((a[0]+b[0])/2-s*.006,(a[1]+b[1])/2,a[2])})]);back.translate(-pin.x,-pin.y,-pin.z);mesh(back,doorPaint,door)
   const rim=sheet([ring(part),ring(deep)],s>0);rim.translate(-pin.x,-pin.y,-pin.z);mesh(rim,edge,door)
   for(const k of [.18,.5,.82]){const g=new T.CylinderGeometry(.016,.016,.16,8);const o=mesh(g,chrome,door);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);o.position.copy(A).lerp(B,k).sub(pin);o.position.x-=s*.04}
   bays.push({door,axis,open:s*turn,side:true})
  }
  sidebay.push(...recess(s,rows,{at,N,M,TOP,LOW}))
 }
 // Main bay: a real well inside the belly, so everything hangs within the body.
 baywork(jet,[...sidebay,...belly({at})],{lining2,dark,chrome,mesh})
 // Dark seals behind the door joints, so the white bay never shines through.
 mesh(merged([[-.95,.95,8.28,8.5],[-.95,.95,12.5,12.72],[-.95,-.885,8.3,12.7],[.885,.95,8.3,12.7]].map(([a,b,c,d])=>facet([[a,1.425,at(c)],[b,1.425,at(c)],[b,1.425,at(d)],[a,1.425,at(d)]]))),dark)

 // Undercarriage.
 const red=new T.LineBasicMaterial({color:0x8d2c25}),groove2=new T.MeshStandardMaterial({color:0x36383b,roughness:.85}),hose=new T.MeshStandardMaterial({color:0x1d1e20,roughness:.7})
 const trimRed=(d,l,h)=>{const o=new T.LineSegments(new T.EdgesGeometry(doorPlate(l,h,.046),20),red);d.add(o);return o}
 const legs=[]
 function wheel(parent,r,w,y){
  const g=new T.Group();g.position.y=y;parent.add(g)
  const h=w/2,add=(geo,m,x=0)=>{const o=new T.Mesh(geo,m);o.position.x=x;o.castShadow=true;g.add(o);return o}
  const hoop=(radius,tube,x,m)=>add(new T.TorusGeometry(radius,tube,8,44).rotateY(Math.PI/2),m,x)
  // round-shouldered tyre with tread grooves and a raised sidewall bead
  add(new T.LatheGeometry([[.6,-.8],[.74,-.97],[.86,-1],[.94,-.9],[.985,-.68],[1,-.4],[1,.4],[.985,.68],[.94,.9],[.86,1],[.74,.97],[.6,.8]].map(([a,b])=>new T.Vector2(a*r,b*h)),44).rotateZ(Math.PI/2),tyre)
  for(const k of [-.38,0,.38])hoop(r*.997,r*.012,k*h,groove2)
  for(const s of [-1,1]){
   hoop(r*.8,r*.016,s*h*.985,groove2)
   hoop(r*.6,r*.045,s*h*.82,chrome)
   add(new T.CylinderGeometry(r*.57,r*.57,.02,36).rotateZ(Math.PI/2),white,s*h*.74)
   add(new T.CylinderGeometry(s>0?r*.2:r*.36,s>0?r*.36:r*.2,h*.22,28).rotateZ(Math.PI/2),white,s*h*.84)
   add(new T.CylinderGeometry(r*.11,r*.11,h*.5,14).rotateZ(Math.PI/2),chrome,s*h*.86)
   // Dished hub, rolled bead, recessed vents and two concentric fastening rings.
   hoop(r*.522,r*.024,s*h*.86,white)
   hoop(r*.292,r*.013,s*h*.93,groove2)
   hoop(r*.16,r*.012,s*h*1.05,chrome)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    for(const [rc,diam,offset,m] of [[.418,.074,.84,groove2],[.42,.053,.865,hose],[.232,.025,1,chrome]]){
     const part=add(new T.CylinderGeometry(r*diam,r*diam,.012,12).rotateZ(Math.PI/2),m,s*h*offset)
     part.position.y=Math.sin(a)*r*rc;part.position.z=Math.cos(a)*r*rc
    }
   }
  }
  batch(g)
  return g
 }
 // A door: painted outside, white within, on two short links.
 const leaf=(d,l,h,t,inward,plate)=>{
  mesh(plate,coat,d);const trim=trimRed(d,l,h)
  const lining=mesh(doorPlate(l*.9,h*.84,.008),white,d);lining.position.set(inward*(t/2+.006),-h*.07,0)
  for(const z of [-l*.28,l*.28])rod(d,[inward*(t/2+.01),-h*.55,z],[inward*(t/2+.15),-h*.12,z*.86],.014,chrome)
  return [trim,lining]
 }
 const rod=(parent,a,b,r,m=white)=>{
  const p=new T.Vector3(...a),q=new T.Vector3(...b),o=new T.Mesh(new T.CylinderGeometry(r,r,p.distanceTo(q),10),m)
  o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());o.castShadow=true;parent.add(o);return o
 }
 // dark wheel wells, seen while the doors are open
 const wells=new T.Group();jet.add(wells)
 for(const [x0,x1,d0,d1,y] of [[-.27,.27,5.3,6.55,1.462],[-1.72,-1.02,11.35,12.75,1.392],[1.02,1.72,11.35,12.75,1.392]]){
  const o=mesh(facet([[x0,y,at(d0)],[x1,y,at(d0+(d0<8?0:0))],[x1,y+(d0<8?-.035:.02),at(d1)],[x0,y+(d0<8?-.035:.02),at(d1)]]),dark,wells);o.castShadow=false
 }
 // nose leg
 {
  const hub=hinged(0,1.62,6.1)
  rod(hub,[0,0,0],[0,-.82,0],.11);rod(hub,[0,-.75,0],[0,-.92,.03],.064,chrome)
  rod(hub,[0,-.55,0],[0,-.05,-.75],.04)
  for(const [y,r] of [[-.2,.128],[-.74,.124],[-.83,.084]])rod(hub,[0,y,0],[0,y-.045,0],r,chrome)
  rod(hub,[0,-.34,-.38],[0,-.18,-.56],.062,chrome)
  // The fork clears both shoulders of the rotating tyre.
  for(const s of [-1,1]){
   rod(hub,[0,-.91,.03],[s*.145,-.994,.03],.044)
   rod(hub,[s*.145,-.994,.03],[s*.145,-1.31,.03],.035)
   rod(hub,[s*.116,-1.31,.03],[s*.185,-1.31,.03],.05)
   rod(hub,[s*.18,-1.31,.03],[s*.196,-1.31,.03],.03,chrome)
  }
  rod(hub,[-.14,-1.31,.03],[.14,-1.31,.03],.03,chrome)
  rod(hub,[-.075,-.9,.235],[.075,-.9,.235],.026,chrome)
  rod(hub,[0,-.90,.24],[0,-.93,.055],.024)
  pipe(hub,hose,[[.08,-.22,0],[.126,-.51,.024],[.135,-.73,.096],[.117,-.88,.18],[.158,-1.03,.08],[.166,-1.27,.045]],.009,20,7)
  const w=wheel(hub,.31,.2,-1.31);w.position.z=.03
  // torque links, steering collar and hydraulic lines
  rod(hub,[0,-.66,.07],[0,-.9,.24],.022);
  rod(hub,[0,-.5,0],[0,-.66,0],.115);for(const x of [-.09,.09])rod(hub,[x,-.05,-.05],[x*.7,-.91,-.06],.01,hose)
  rod(hub,[0,-.62,-.07],[0,-.62,-.195],.087,groove2)
  rod(hub,[0,-.62,-.17],[0,-.62,-.209],.092,chrome)
  const lamp=bulb(hub,new T.MeshBasicMaterial({color:0xfff2cf}),0,-.62,-.206,.071,.071,.018)
  const doors=[]
  for(const s of [-1,1]){
   const d=hinged(s*.29,1.49,5.75),[trim]=leaf(d,.95,.34,.028,-s,skin(doorPlate(.95,.34,.028)))
   d.userData={closed:s*-1.5,open:s*.14,trim};doors.push(d)
  }
  legs.push({hub,wheel:w,doors,nose:true,fold:1.5,lamp})
 }
 for(const s of [-1,1]){
  const hub=hinged(s*1.42,1.62,12.05)
  const brakes=group(hub)
  for(let j=0;j<5;j++)rod(brakes,[s*(-.05-j*.014),-1.17,0],[s*(-.064-j*.014),-1.17,0],.224-j*.006,j%2?groove2:chrome)
  rod(brakes,[s*(-.18),-1.17,0],[s*.33,-1.17,0],.069,chrome)
  rod(brakes,[s*.105,-.78,.30],[s*.27,-.78,.30],.038,chrome)
  for(const d of [-.04,.04])pipe(brakes,hose,[[s*.1+d,-.12,.03],[s*.09+d,-.48,.14],[s*.055+d,-.65,.22],[-s*.083+d,-.79,.202],[-s*.144+d,-1.02,.087],[-s*.112+d,-1.13,.048]],.011,20,7)
  batch(brakes)
  rod(hub,[0,0,0],[s*.2,-.72,0],.145);rod(hub,[s*.19,-.68,0],[s*.24,-1.17,0],.092,chrome)
  rod(hub,[s*.1,-.45,0],[-s*.35,-.05,-.55],.045);rod(hub,[s*.19,-.9,0],[s*.19,-.5,.36],.035)
  for(const [a,b,r] of [[[.05,-.18],[.063,-.23],.17],[[.17,-.62],[.183,-.67],.162],[[.195,-.74],[.203,-.78],.118]])rod(hub,[s*a[0],a[1],0],[s*b[0],b[1],0],r,chrome)
  rod(hub,[-s*.14,-.2,-.3],[-s*.28,-.1,-.45],.07,chrome)
  rod(hub,[s*.24,-1.17,0],[s*.16,-1.17,0],.07)
  const w=wheel(hub,.45,.3,-1.17);w.position.x=s*.12
  // brake disc, torque links, actuator and hydraulic lines
  rod(hub,[s*.2,-1.17,0],[s*.3,-1.17,0],.2,chrome)
  rod(hub,[s*.13,-.55,.09],[s*.19,-.78,.3],.028);rod(hub,[s*.19,-.78,.3],[s*.22,-1.04,.11],.028)
  rod(hub,[s*.02,-.02,.22],[s*.15,-.6,.06],.05,chrome);rod(hub,[s*.17,-.6,0],[s*.19,-.72,0],.13)
  for(const z of [-.1,-.13])rod(hub,[s*.02,-.02,z],[s*.2,-1.05,z*.8],.012,hose)
  const d=hinged(s*1.74,1.46,12),[trim]=leaf(d,1.1,.52,.036,-s,skin(doorPlate(1.1,.52,.036)))
  d.userData={closed:-s*1.62,open:s*.24,trim}
  legs.push({hub,wheel:w,doors:[d],side:s,fold:1.45})
 }
 // Small fittings: air-data ports, cannon door, refuelling receptacle, lamps.
 const bits=[]
 for(const s of [-1,1])bits.push(new T.ConeGeometry(.03,.3,8).rotateX(-Math.PI/2).translate(s*.62,2.33,at(2.2)))
 mesh(merged(bits),dark)
 // External tanks on the inner pylons, only when carried.
 const tanks=[-1,1].map(s=>{
  const g=hinged(s*3.35,1.62,11.4)
  const tankMat=new T.MeshStandardMaterial({color:0x6b7078,metalness:.55,roughness:.45})
  g.add(new T.Mesh(lathe([[-2.8,0],[-2.6,.11],[-2.25,.23],[-1.7,.34],[-.9,.38],[1.0,.37],[1.9,.28],[2.6,.15],[3.0,.03],[3.02,0]],24),tankMat))
  const pylon=new T.Mesh(new T.ExtrudeGeometry(new T.Shape([[-1.15,.62],[1.05,.62],[.75,.3],[-.7,.3]].map(([x,y])=>new T.Vector2(x,y))),{depth:.11,bevelEnabled:false}).translate(0,0,-.055).rotateY(-Math.PI/2),tankMat);g.add(pylon)
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.visible=false;return g
 })
 // Where each bay store sits.
 // Every station lies above the bay doors.
 const stations={
  side:[-1,1].map(s=>[s*1.7,1.86,at(8.37)]),
  amraam:[[-.69,1.76,at(10.6)],[.69,1.76,at(10.6)],[-.23,1.76,at(10.6)],[.23,1.76,at(10.6)],[-.46,1.56,at(10.95)],[.46,1.56,at(10.95)]],
  mixed:[[-.17,1.72,at(10.65)],[.17,1.72,at(10.65)]],
  jdam:[[-.62,1.68,at(10.5)],[.62,1.68,at(10.5)]],
  sdb:[-.74,-.46,.46,.74].flatMap(x=>[[x,1.7,at(9.45)],[x,1.7,at(11.5)]])
 }
 tyre.name='Tread';chrome.name='Krom piston';burnt.name='Titanium'
 jet.userData={controls,bays,legs,tanks,loads,stations,gold,nozzle,flames,fire,petal,wells,lamps:fitted.lamps,details:{skin:surfaceDetails,parts:fitted.tally}}
 return jet
}
const turn=(b,k)=>{if(b.axis)b.door.quaternion.setFromAxisAngle(b.axis,b.open*k);else b.door.rotation.z=b.open*k}
// --- in the air -------------------------------------------------------------
export function raptorFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),materials=new Set()
 root.add(jet)
 jet.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(m.isMeshStandardMaterial){materials.add(m);m.envMap=studio}
  if(m===jet.userData.gold&&!m.userData.sky){
   // Outside, the film mirrors sky, horizon and ground in gold; nothing shows
   // through it. From the seat the aircraft is not drawn, so the view is clear.
   m.userData.sky=true
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 gv=normalize(vViewPosition),gr=inverseTransformDirection(reflect(-gv,normal),viewMatrix);
    float gh=gr.y+.03*sin(gr.x*7.+2.*sin(gr.z*5.));
    vec3 sky=mix(vec3(1.,.97,.9),vec3(.22,.27,.36),pow(clamp(gh,0.,1.),.55));
    vec3 land=mix(vec3(.40,.37,.29),vec3(.13,.125,.10),clamp(-gh*1.6,0.,1.));
    float graze=pow(1.-clamp(dot(normal,gv),0.,1.),4.);
    vec3 film=mix(vec3(.86,.50,.115),vec3(1.,.84,.56),graze);
    reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*.42+film*mix(land,sky,smoothstep(-.05,.05,gh))*envMapIntensity*.3;`)}
   m.customProgramCacheKey=()=>'raptor-gold'
  }
  const skyFill=m.name==='RaptorSkin'||m.name==='Petal'||m.name==='Trim'?`reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.27,.26,.25),vec3(.17,.2,.245),.5+.5*nw.y)*envMapIntensity*.8;`
   :''
  if(skyFill&&!m.userData.sky){
   m.userData.sky=true
   m.onBeforeCompile=s=>{
    if(m.userData.both){
     s.vertexShader='attribute vec3 side;varying vec3 vSide;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvSide=side;')
     const both=(tex,uv)=>'mix(texture2D('+tex+','+uv+'),texture2D('+tex+',vSide.xy'+(uv.includes('+')?'+'+uv.split('+')[1]:'')+'),smoothstep(.3,.7,vSide.z))'
     s.fragmentShader='varying vec3 vSide;\n'+s.fragmentShader
      .replace('#include <map_fragment>','diffuseColor*='+both('map','vMapUv')+';')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*'+both('roughnessMap','vRoughnessMapUv')+'.g;')
      .replace('#include <aomap_fragment>',T.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv )',both('aoMap','vAoMapUv')))
      .replace('#include <bumpmap_pars_fragment>',T.ShaderChunk.bumpmap_pars_fragment.replace(/texture2D\( bumpMap, vBumpMapUv \)/,both('bumpMap','vBumpMapUv')).replace(/texture2D\( bumpMap, vBumpMapUv \+ dSTdx \)/,both('bumpMap','vBumpMapUv+dFdx(vSide.z>.5?vSide.xy:vBumpMapUv)')).replace(/texture2D\( bumpMap, vBumpMapUv \+ dSTdy \)/,both('bumpMap','vBumpMapUv+dFdy(vSide.z>.5?vSide.xy:vBumpMapUv)')))
    }
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 nw=inverseTransformDirection(normal,viewMatrix);
    ${skyFill}`)}
   m.customProgramCacheKey=()=>'raptor-'+m.name+(m.userData.both?'-both':'')
  }
 })
 aircraftFinish(materials)
 const {controls,bays,legs,tanks,loads,gold,nozzle,flames,fire,petal,wells,lamps}=jet.userData
 const chute=brakingChute(root,profile,canopy)
 const spark=blob('#ffffff')
 // Light thrown on the tail by the reheat, for the player's own aircraft.
 const lamp=canopy&&!matchMedia('(pointer:coarse)').matches?new T.PointLight(0xd9a0ff,0,9,1.7):null
 if(lamp){lamp.position.set(0,2.3,at(18.6));jet.add(lamp)}
 const nav=[-1,1].map(s=>glow(jet,s*6.82,1.99,at(13),s<0?0xff2e1a:0x00ffa3,.34,spark,.9))
 const strobe=glow(jet,0,3.25,at(10.8),0xff2710,.34,spark)
 const base=controls.stabs.map(s=>s.quaternion.clone())
 let carried='',swing=0,stream=0,drift=0;const last=new T.Quaternion(),spin=new T.Quaternion()
 // Weapons hang where the loadout put them; the bay doors hide them until release.
 function hang(items){
  const key=items.join()
  if(key===carried)return
  carried=key
  loads.clear()
  for(const [kind,p] of items){const s=store(kind);s.position.set(...p);if(kind==='sidewinder')s.scale.z=.83;loads.add(s)}
 }
 return {root,hang,stations:jet.userData.stations,reflections(amount){for(const m of materials)m.envMapIntensity=amount*(m===gold?1.5:.72);lamps.emissiveIntensity=.12+.9*clamp(1-amount,0,1)},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=2.15*clamp(Math.sin(f.pitch),0,1)*clamp(1-f.agl/1.3,0,1)-f.touch*.06
   chute(f)
   if(inside)return
   for(const [now,until] of [['bayOpen','bayUntil'],['sideOpen','sideUntil']]){
    const want=f.time<(f[until]||0)&&f.time>(f[until]||0)-3?1:0
    f[now]=dt?(f[now]||0)+clamp(want-(f[now]||0),-dt*3,dt*3):f[now]||0
   }
   const g=T.MathUtils.smoothstep(f.gear,.22,.985),door=T.MathUtils.smoothstep(f.gear,.01,.24)
   for(const leg of legs){
    leg.hub.position.y=1.62+(f.touch||0)*.06
    leg.hub.visible=g>.02
    if(leg.nose){
     leg.hub.rotation.x=-(1-g)*leg.fold
     leg.hub.rotation.y=clamp(f.yaw+.65*f.bank,-1,1)*.4*(1-T.MathUtils.smoothstep(f.ias,5,37))*g
     leg.wheel.rotation.x=-(f.noseSpin||0);leg.lamp.visible=f.phase!==0&&g>.98
    }else{leg.hub.rotation.z=-leg.side*(1-g)*leg.fold;leg.wheel.rotation.x=-(f.spin||0)}
    for(const d of leg.doors){d.visible=door>.01;d.rotation.z=d.userData.closed*(1-door)+d.userData.open*door;d.userData.trim.visible=door>.02;d.children.forEach((o,i)=>{if(i>1)o.visible=door>.02})}
   }
   wells.visible=door>.02
   for(const b of bays)turn(b,b.side?f.sideOpen||0:f.bayOpen||0)
   loads.visible=(f.bayOpen||0)>.02||(f.sideOpen||0)>.02
   const brake=f.speedBrakeAngle||0,stick=(f.stick*18+(f.aoa||0)*16)*deg
   controls.stabs.forEach((p,i)=>{const s=i?1:-1;p.quaternion.copy(base[i]);p.rotateX(-clamp(stick+s*f.bank*5*deg,-.42,.42))})
   const droop=clamp(Math.max((f.flap||0)*.61,(f.aoa||0)*58),0,21)
   controls.slats.forEach(p=>p.quaternion.setFromAxisAngle(p.userData.axis,-droop*deg))
   controls.flaperons.forEach((p,i)=>{const s=i?1:-1;p.quaternion.setFromAxisAngle(p.userData.axis,((f.flap||0)-brake*.35+s*f.bank*19)*deg)})
   // No speed brake on the back: both rudders toe out instead.
   controls.rudders.forEach((p,i)=>{const s=i?1:-1;p.quaternion.setFromAxisAngle(p.userData.axis,(-f.yaw*23+s*brake*.45)*deg)})
   tanks.forEach(t=>t.visible=!!f.tanks)
   for(const l of nav)l.visible=f.phase!==0
   strobe.visible=f.phase!==0&&f.time%1.5<.12
   // Vectoring is pitch only, up to 20 degrees, both engines together. The
   // flaps close up in dry power and open as reheat lights.
   const want=clamp(f.pull||0,-1,1)*.35
   swing+=dt?clamp(want-swing,-dt*1.4,dt*1.4):want-swing
   nozzle(swing,-.12+.165*clamp(f.burner*3))
   fire.update(f.burner,f.time);
   // The jet is let go, not carried: it lines up with the air behind the
   // aircraft and trails a little when the nose swings.
   if(dt){
    spin.copy(last).invert().multiply(f.att);last.copy(f.att);const k=1-Math.exp(-dt*7),rate=v=>clamp(2*v*Math.sign(spin.w||1)/dt,-2,2)
    stream+=(clamp((f.aoa||0)*.55+rate(spin.x)*.10,-.2,.3)-stream)*k;drift+=(clamp(rate(spin.y)*.22+rate(spin.z)*.05,-.3,.3)-drift)*k
   }else last.copy(f.att)
   for(const {burn} of flames)burn(f.burner,f.time,Math.tan(swing),stream,drift)
   if(lamp)lamp.intensity=f.burner*(.55+.05*Math.sin(f.time*47))
  }}
}
// The hangar shows the aircraft with its bays open and its stores around it.
export function raptorDisplay(jet){
 const {bays,loads,stations,tanks}=jet.userData
 for(const b of bays)turn(b,1)
 for(const p of stations.amraam){const s=store('amraam');s.position.set(...p);loads.add(s)}
 for(const p of stations.side){const s=store('sidewinder');s.position.set(...p);s.scale.z=.83;loads.add(s)}
 trolleys(jet,[['amraam',3,28],['sidewinder',2,47],['bomb',2,66],['sdb',4,85],['amraam',2,106],['tank',1,128]],store,tanks)
}
// Stores on their dollies, noses outwards, both sides of the aircraft.
export function trolleys(jet,sets,make,tanks){
 const cart=new T.MeshStandardMaterial({color:0x6b6f4a,roughness:.7,metalness:.2}),steel=new T.MeshStandardMaterial({color:0x9aa0a3,roughness:.4,metalness:.7}),rubber=new T.MeshStandardMaterial({color:0x17181a,roughness:.9})
 const floor=new T.Group();jet.add(floor)
 for(const side of [-1,1])for(const [kind,count,angle] of sets){
  const a=angle*deg,n=new T.Group();n.position.set(side*9.6*Math.sin(a),0,-12.4*Math.cos(a));n.rotation.y=-side*Math.atan2(Math.sin(a)/9.6,Math.cos(a)/12.4);floor.add(n)
  const long={amraam:2.3,meteor:2.4,asraam:2,sidewinder:2,bomb:1.5,paveway:1.6,brimstone:1.2,storm:3.2,sdb:1.3,tank:3.4}[kind],gap={amraam:.42,meteor:.5,asraam:.42,sidewinder:.4,bomb:.55,paveway:.5,brimstone:.62,storm:0,sdb:.33,tank:0}[kind],wide=.3+gap*(count-1)/2
  const add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;n.add(o);return o}
  for(const q of [-1,1]){
   add(new T.BoxGeometry(.07,.07,long),cart,q*wide*.75,.32,0)
   add(new T.BoxGeometry(wide*2,.09,.09),cart,0,.38,q*long*.34)
   for(const u of [-1,1]){add(new T.CylinderGeometry(.15,.15,.1,18).rotateZ(Math.PI/2),rubber,u*(wide+.06),.15,q*long*.4);add(new T.CylinderGeometry(.06,.06,.12,10).rotateZ(Math.PI/2),steel,u*(wide+.06),.15,q*long*.4)}
  }
  add(new T.CylinderGeometry(.022,.022,.7,8).rotateX(Math.PI/2),steel,0,.34,long*.5+.3)
  for(let i=0;i<count;i++){
   const x=(i-(count-1)/2)*gap
   if(kind==='tank'&&tanks){const t=tanks[0].clone();t.visible=true;t.children.at(-1).visible=false;t.position.set(x,.8,0);n.add(t)}
   else{const s=make(kind);s.position.set(x,{amraam:.55,meteor:.6,asraam:.53,sidewinder:.53,bomb:.66,paveway:.6,brimstone:.68,storm:.74,tank:.8,sdb:.56}[kind],0);n.add(s)}
  }
 }
}
