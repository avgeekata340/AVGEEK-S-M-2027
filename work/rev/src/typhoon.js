// Eurofighter Typhoon FGR4 in one plain grey, built in code. Scene axes:
// nose -Z, right +X, up +Y, wheels on the ground at y=0. Stations are metres aft
// of the nose tip: 15.96 m long, 10.95 m across the wing tips, 5.28 m to the fin top.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,clamp,group,glow,blob,batch,pipe,bulb,rod,box} from './geo.js'
import {sheet,facet,spline,lathe,blade,store,trolleys} from './f22.js'
import {brakingChute} from './braking-chute.js'
import {exhausts} from './plume.js'

const LONG=1.03,at=d=>(d-7.95)*LONG,SIT=.26,deg=Math.PI/180,smooth=T.MathUtils.smoothstep
// --- finish: one plain matt grey, no markings or lettering ------------------
// Panel joints and fasteners are only a shallow relief in that same grey. The
// upper 11.6 m of the sheet hold the view from above, the rest the view from the side.
const S=16.4
let grain=null
function joints(){
 if(grain)return grain
 const N=matchMedia('(pointer:coarse)').matches?2048:4096,k=N/S
 grain=paint(N,N,c=>{
  c.fillStyle='#808080';c.fillRect(0,0,N,N)
  const P=s=>(d,x)=>[d*k,(s*x+5.8)*k],Q=(d,y)=>[d*k,(11.6+5.35-y)*k]
  const seam=(M,pts,w=.007,close=false)=>{c.beginPath();pts.forEach((p,i)=>{const [a,b]=M(...p);i?c.lineTo(a,b):c.moveTo(a,b)});if(close)c.closePath();c.strokeStyle='#474747';c.lineWidth=Math.max(1,w*k);c.stroke()}
  const bolts=(M,a,b,step=.085)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step);c.fillStyle='#5a5a5a';for(let i=0;i<=n;i++){const [x,y]=M(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);c.beginPath();c.arc(x,y,Math.max(.8,.005*k),0,7);c.fill()}}
  const hatch=(M,d,x,l,w)=>{const q=.03,e=(a,b)=>[[d+a,x+b],[d+l-a,x+b],[d+l-a,x+w-b],[d+a,x+w-b]],o=e(0,0),n=e(q,q);seam(M,o,.006,true);for(let i=0;i<4;i++)bolts(M,n[i],n[(i+1)%4])}
  for(const s of [-1,1]){const M=P(s)
   seam(M,[[2.33,0],[2.33,1]],.012)
   for(const d of [6.6,7.9,9.3,10.7,12.1,13.3])seam(M,[[d,0],[d,.95]])
   seam(M,[[2.6,.34],[6.3,.62],[9.2,.72],[13.9,.6]]);bolts(M,[6.5,.67],[13.6,.64],.11)
   for(const [d,x,l,w] of [[2.5,.05,.4,.2],[9.5,.42,.9,.22],[10.95,.42,.9,.22],[12.3,.3,.8,.24]])hatch(M,d,x,l,w)
   // wing: two spars, five ribs, tank covers
   for(const [a,b] of [[[8.2,1.05],[12.25,4.4]],[[10.2,1.05],[12.35,3.1]]])seam(M,[a,b],.006)
   for(const x of [1.75,2.45,3.02,3.65,4.35]){const l=6.45+(x-.85)*1.29+.5;seam(M,[[l,x],[12.55,x]],.006);bolts(M,[l+.05,x+.04],[12.45,x+.04],.12)}
   for(const [d,x,l,w] of [[9.4,1.95,.62,.3],[10.6,2.55,.6,.3],[11.4,3.2,.5,.28]])hatch(M,d,x,l,w)
   seam(M,[[3.05,.9],[4.1,1.5]],.005)}
  seam(Q,[[2.33,1.6],[2.33,2.9]],.012)
  for(const d of [3.4,5,6.6,7.9,9.3,10.7,12.1,13.3])seam(Q,[[d,1.0],[d,2.95]])
  seam(Q,[[2.33,2.2],[6,2.1],[14,2.35]]);seam(Q,[[5,1.62],[13.4,1.6]])
  for(const [d,y,l,h] of [[2.5,2.34,.6,.2],[2.55,1.88,.6,.2],[3.55,1.84,.9,.24],[5.2,2.6,.9,.24],[6.75,2.45,.95,.28],[7.15,1.25,.7,.24],[8.05,2.5,1,.28],[9.45,2.45,1,.28],[10.85,2.45,1,.26],[12.25,2.45,.9,.24]])hatch(Q,d,y,l,h)
  for(const [a,b] of [[[12.5,3.75],[14.0,3.75]],[[13.3,4.35],[14.35,4.35]]]){seam(Q,[a,b],.006);bolts(Q,[a[0]+.05,a[1]+.04],[b[0],b[1]+.04],.12)}
 },false)
 return grain
}
function dressed(){
 const m=new T.MeshStandardMaterial({color:0x939ba3,metalness:.08,roughness:.58,side:T.DoubleSide,shadowSide:T.BackSide});m.name='TyphoonSkin'
 m.onBeforeCompile=s=>{
  s.uniforms.uJoints={value:joints()}
  s.vertexShader='attribute vec3 rest;attribute vec3 facing;varying vec3 vRest,vFacing;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRest=rest;vFacing=facing;')
  s.fragmentShader=`uniform sampler2D uJoints;varying vec3 vRest,vFacing;
   float jointAt(){float k=smoothstep(.56,.76,abs(normalize(vFacing).x));vec2 a=vec2(vRest.z/16.4,1.-(vRest.x+5.8)/16.4),b=vec2(vRest.z/16.4,1.-(16.95-vRest.y)/16.4);
    return mix(texture2D(uJoints,a).r,texture2D(uJoints,b).r,k)*1.992;}\n`+s.fragmentShader
   .replace('#include <map_fragment>','float cut=jointAt();diffuseColor.rgb*=mix(1.,cut,.3*(1.-.6*smoothstep(10.,45.,length(vViewPosition))));')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec2 dH=vec2(dFdx(cut),dFdy(cut));vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float near=1.-smoothstep(7.,20.,length(vViewPosition));
     vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 slope=sign(det)*(dH.x*r1+dH.y*r2)*.006*near;normal=normalize(max(abs(det),1e-9)*normal-slope);}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 nw=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.24,.23,.22),vec3(.17,.2,.24),.5+.5*nw.y)*envMapIntensity*.45;`)}
 m.customProgramCacheKey=()=>'typhoon-skin';return m
}
// Freeze where a surface sits on the aircraft before it is hung on a hinge.
function rest(g){
 g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,a=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++)a.set([p.getX(i),p.getY(i),p.getZ(i)/LONG+7.95],i*3)
 for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
 g.setAttribute('rest',new T.BufferAttribute(a,3));g.setAttribute('facing',new T.BufferAttribute(new Float32Array(n.array),3));return g
}
const plain=list=>mergeGeometries(list.map(g=>{const q=g.index?g.toNonIndexed():g.clone();for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q}))
// --- shapes ---------------------------------------------------------------------
// Fuselage sections: [d, half width, top, widest at, bottom, squareness across, up]
const BODY=[[0,.012,2.032,2.02,2.008,1,1],[.12,.054,2.078,2.03,1.974,1,1],[.35,.117,2.156,2.05,1.936,1,1],[.9,.23,2.33,2.11,1.865,1,1],[1.6,.34,2.52,2.19,1.8,.99,1],[2.35,.43,2.715,2.26,1.745,.97,.99],
 [3.2,.495,2.82,2.3,1.71,.93,.97],[4.2,.548,2.9,2.33,1.685,.89,.95],[5.2,.605,2.96,2.34,1.66,.85,.93],[6.2,.7,3.02,2.32,1.62,.8,.92],[7.2,.83,3.06,2.27,1.5,.76,.91],[8.1,.92,3.06,2.2,1.37,.74,.9],[9.2,.965,3.04,2.17,1.3,.72,.9],
 [10.6,.975,2.99,2.15,1.29,.72,.9],[12,.95,2.92,2.13,1.37,.74,.91],[13.2,.9,2.81,2.12,1.51,.76,.92],[14.05,.85,2.68,2.12,1.62,.78,.94]]
const FINE=spline(BODY,5)
const row=d=>{const i=Math.max(1,FINE.findIndex(r=>r[0]>=d)),a=FINE[i-1],b=FINE[i]||a,k=clamp((d-a[0])/(b[0]-a[0]||1));return a.map((v,n)=>v+(b[n]-v)*k)}
const NOSE=40
const outline=r=>Array.from({length:NOSE+1},(_,i)=>{const a=Math.PI/2-i/NOSE*Math.PI*2,c=Math.cos(a),q=Math.sin(a);return [r[1]*Math.sign(c)*Math.abs(c)**r[5],r[3]+(q>0?r[2]-r[3]:r[3]-r[4])*Math.sign(q)*Math.abs(q)**r[6],at(r[0])]})
// Height of the upper skin at a distance from the centre line.
const deck=(d,x)=>{const r=row(d),c=clamp(x/r[1])**(1/r[5]);return r[3]+(r[2]-r[3])*Math.sqrt(Math.max(0,1-c*c))**r[6]}
// Half width of the body at a height, for markings that follow the skin.
const flank=(d,y)=>{const r=row(d),h=clamp(Math.abs(y-r[3])/(y>r[3]?r[2]-r[3]:r[3]-r[4])),q=h**(1/r[6]);return r[1]*Math.sqrt(Math.max(0,1-q*q))**r[5]}
const chordShape=[0,.006,.02,.045,.085,.14,.22,.32,.45,.6,.8,1],tall=c=>c<=0||c>=1?.04:c<.3?.06+.94*Math.sqrt(1-(1-c/.3)**2):.02+.98*Math.cos(Math.PI/2*((c-.3)/.7)**1.35)
// A flying surface cut out of its own section: rows are [u, leading, trailing, thickness, from, to].
function foil(rows,place,flip=false){
 const geo=[],P=(r,c,side)=>{const [u,l,t,h]=r;return place(u,l+(t-l)*c,side*h/2*tall(c))},cs=r=>chordShape.map(v=>(r[4]??0)+v*((r[5]??1)-(r[4]??0)))
 for(const side of [1,-1])geo.push(sheet(rows.map(r=>cs(r).map(c=>P(r,c,side))),side<0!==flip))
 for(const n of [0,rows.length-1]){const r=rows[n],c=cs(r);geo.push(facet([...c.map(v=>P(r,v,1)),...c.slice().reverse().map(v=>P(r,v,-1))],(n===0)!==flip))}
 for(const e of [4,5]){const v=r=>r[e]??(e-4);if(rows.some(r=>v(r)>0&&v(r)<1))geo.push(sheet(rows.map(r=>[P(r,v(r),1),P(r,v(r),-1)]),(e===4)!==flip))}
 return mergeGeometries(geo.map(g=>g.index?g.toNonIndexed():g))
}
const mixRow=(rows,u)=>{const i=Math.max(1,rows.findIndex(r=>r[0]>=u)),a=rows[i-1],b=rows[i]||a,k=(u-a[0])/(b[0]-a[0]||1);return a.map((v,n)=>v+(b[n]-v)*k)}

// The weapons it carries; nose towards -Z.
export function arms(kind){
 if(['amraam','sidewinder'].includes(kind))return store(kind)
 const g=new T.Group(),grey=new T.MeshStandardMaterial({color:0xb9bfc2,metalness:.2,roughness:.55}),dark=new T.MeshStandardMaterial({color:0x34393e,metalness:.3,roughness:.6}),olive=new T.MeshStandardMaterial({color:0x5f6650,metalness:.1,roughness:.75}),band=new T.MeshStandardMaterial({color:0xd8b23c,roughness:.6})
 const add=(geo,m=grey)=>{const o=new T.Mesh(geo,m);o.castShadow=true;g.add(o);return o},fins=(a,m=grey,turn=.785)=>{for(let i=0;i<4;i++)add(blade(...a,i*Math.PI/2+turn),m)},ring=(z,r,m=band,w=.05)=>add(new T.CylinderGeometry(r,r,w,18).rotateX(Math.PI/2),m).position.z=z
 if(kind==='meteor'){
  add(lathe([[-1.45,.089],[1.7,.089],[1.8,.07],[1.82,0]]));add(lathe([[-1.86,0],[-1.8,.03],[-1.65,.062],[-1.45,.089]]),dark);ring(-1,.0905);ring(-.6,.0905,band,.03)
  // the two ramjet intakes that tell it from an AMRAAM
  for(const s of [-1,1]){const o=add(new T.BoxGeometry(.075,.085,1.75));o.position.set(s*.1,-.055,.78);const tip=add(new T.BoxGeometry(.066,.075,.03),dark);tip.position.set(s*.1,-.055,-.1)}
  fins([.085,.2,1.38,1.72,1.52,1.72],dark)
 }else if(kind==='asraam'){
  add(lathe([[-1.3,.083],[1.35,.083],[1.4,0]]));add(lathe([[-1.45,0],[-1.42,.04],[-1.36,.068],[-1.3,.083]]),dark);ring(-.8,.0845);fins([.08,.14,1.05,1.36,1.24,1.36],dark)
 }else if(kind==='paveway'){
  add(lathe([[-1.14,.085],[-.86,.135],[.68,.137],[1.05,.09],[1.44,.08],[1.45,0]]),olive);add(lathe([[-1.65,0],[-1.62,.045],[-1.52,.07],[-1.17,.075]]),dark);ring(-.55,.139)
  fins([.07,.12,-1.46,-1.24,-1.33,-1.22],dark);fins([.09,.2,.98,1.42,1.24,1.44],dark)
 }else if(kind==='brimstone'){
  // three to a rail
  add(new T.BoxGeometry(.16,.14,1.2),grey).position.y=.05
  for(const [x,y] of [[0,-.14],[-.17,.0],[.17,.0]]){const q=new T.Group();q.position.set(x,y,0);g.add(q);const put=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=true;q.add(o)};put(lathe([[-.78,.089],[.88,.089],[.9,0]]),olive);put(lathe([[-.93,0],[-.9,.05],[-.84,.077],[-.78,.089]]),dark);for(let i=0;i<4;i++)put(blade(.085,.07,.6,.86,.7,.86,i*Math.PI/2+.785),dark)}
 }else if(kind==='storm'){
  const hull=add(lathe([[-2.55,0],[-2.45,.09],[-2.2,.2],[-1.7,.29],[1.6,.29],[2.2,.24],[2.55,.13],[2.56,0]],8));hull.scale.set(.85,.8,1);hull.rotation.z=Math.PI/8
  for(const s of [-1,1]){const w=add(blade(.2,.62,-.35,.25,.15,.42,0,.03));w.scale.x=s;w.position.y=.16}
  fins([.18,.26,1.85,2.35,2.15,2.4],dark,.5);add(new T.BoxGeometry(.24,.12,1.1),dark).position.set(0,-.25,.7)
 }else if(kind==='litening'){
  add(new T.BoxGeometry(.16,.24,1.1),grey).position.set(0,.26,.1);add(lathe([[-.62,.2],[.95,.2],[1.15,.15],[1.17,0]],22));const ball=add(new T.SphereGeometry(.2,24,16),dark);ball.position.z=-.68;add(new T.CylinderGeometry(.205,.205,.1,22).rotateX(Math.PI/2),dark).position.z=-.6;const eye=add(new T.CylinderGeometry(.095,.095,.03,20).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x7a2f3a,metalness:.9,roughness:.08}));eye.position.set(0,-.03,-.875)
 }else if(kind==='tank'){
  add(lathe([[-2.55,0],[-2.4,.09],[-2.05,.2],[-1.5,.29],[-.7,.33],[1,.32],[1.8,.24],[2.35,.12],[2.6,0]],24),new T.MeshStandardMaterial({color:0x8d959c,roughness:.6,metalness:.1}));fins([.1,.3,1.7,2.3,2.05,2.35],grey,0)
 }
 return g
}
export const kindOf=o=>/Meteor/.test(o.name)?'meteor':/ASRAAM/.test(o.name)?'asraam':/AMRAAM/.test(o.name)?'amraam':/Paveway/.test(o.name)?'paveway':/Brimstone/.test(o.name)?'brimstone':/Storm/.test(o.name)?'storm':/tank/i.test(o.name)?'tank':/Sidewinder/.test(o.name)?'sidewinder':'paveway'

export function typhoon(){
 const jet=new T.Group();jet.name='Typhoon'
 const coat=dressed(),std=(color,metalness,roughness,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
 const dark=std(0x1d2023,.2,.8,{side:T.DoubleSide}),black=std(0x0a0b0c,0,1,{side:T.DoubleSide}),metal=std(0x9a968f,.75,.42,{side:T.DoubleSide}),burnt=std(0x3b3a3b,.7,.5,{side:T.DoubleSide}),white=std(0xd3d6d4,.2,.55),chrome=std(0xc9ced2,.85,.3),tyre=std(0x17181a,0,.92),hose=std(0x1d1e20,.1,.7),light=std(0x9aa1a6,.1,.65)
 const mesh=(geo,m,parent=jet)=>{const o=new T.Mesh(geo,m);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o}
 const hinged=(x,y,d,parent=jet)=>{const g=new T.Group();g.position.set(x,y,at(d));parent.add(g);return g}
 const skin=[] // everything painted that never moves
 // On a hinge: rest first, then into the hinge's own axes.
 const moving=(geo,pivot)=>{const g=rest(geo);g.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z);return mesh(g,coat,pivot)}
 const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

 // Canopy and the spine that carries its line aft; one formula for both.
 const GLASS=spline([[2.38,.03,2.735,.012],[2.8,.25,2.76,.2],[3.35,.39,2.79,.44],[4,.465,2.82,.65],[4.45,.485,2.85,.74],[5,.475,2.88,.69],[5.6,.445,2.92,.56],[6.15,.41,2.95,.43]],6)
 const SPINE=spline([[6.15,.41,2.95,.43],[7.1,.42,2.96,.38],[8.3,.42,2.96,.31],[9.5,.4,2.94,.26],[10.8,.34,2.9,.225],[12,.26,2.85,.2],[13.2,.17,2.78,.16],[14,.1,2.7,.1]],4)
 const dome=([d,w,y,h],n=40)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n),c=Math.cos(a);return [w*Math.sign(c)*Math.abs(c)**.82,y+h*Math.sin(a)**.9,at(d)]})
 // Body; the cockpit opening follows the sill exactly, so its edge is one clean curve.
 const rows=spline(BODY,9).map(r=>{
  const line=outline(r),i=GLASS.findIndex(q=>q[0]>=r[0]);if(i<1||r[0]>6.1)return line
  const a=GLASS[i-1],b=GLASS[i],w=a[1]+(b[1]-a[1])*(r[0]-a[0])/(b[0]-a[0]),edge=deck(r[0],w),top=line.reduce((m,p,n)=>p[1]>line[m][1]?n:m,0)
  return line.map(([x,y,z],n)=>{const k=n-top;if(!k)return [0,2.36,z];if(Math.abs(k)<3||(y>2.5&&Math.abs(x)<w))return [Math.sign(x||k)*w,Math.abs(k)<2?2.36:edge,z];return [x,y,z]})
 })
 skin.push(sheet(rows,true),sheet(SPINE.map(r=>dome(r)),true),facet(outline(BODY.at(-1)).slice(0,-1).map(([x,y,z])=>[x,y,z]),true))

 // The intake "smile": a wide, curved, twin mouth hung below the nose.
 const smile=(d,half,yt,kt,yb,kb,slant=0)=>{
  // the lower corners are well rounded, the sides belly out a little
  const R=.24,round=x=>{const t=clamp((Math.abs(x)-(half-R))/R);return R*(1-Math.sqrt(1-t*t))},top=x=>yt+kt*x*x,low=x=>yb+kb*x*x+round(x),n=28,out=[]
  for(let i=0;i<=n;i++){const x=-half+2*half*i/n;out.push([x,top(x)])}
  for(let i=1;i<6;i++){const k=i/6,a=k*Math.PI;out.push([half+.05*Math.sin(a),top(half)+(low(half)-top(half))*(k-.06*Math.sin(2*a))])}
  for(let i=0;i<=n;i++){const x=half-2*half*i/n;out.push([x,low(x)])}
  for(let i=1;i<6;i++){const k=i/6,a=k*Math.PI;out.push([-half-.05*Math.sin(a),low(half)+(top(half)-low(half))*(k-.06*Math.sin(2*a))])}
  out.push(out[0]);return out.map(([x,y])=>[x,y,at(d+slant*(yt+.35-y))])
 }
 const LIP=smile(4.42,.85,1.6,.42,1.01,.42,.95),trunk=[LIP,smile(5.2,.87,1.61,.41,1.0,.4,.7),smile(6.3,.92,1.67,.36,1.02,.32,.3),smile(7.6,.97,1.78,.27,1.09,.2,0),smile(9.2,.98,1.95,.15,1.2,.1,0),smile(10.4,.9,2,.1,1.32,.1,0)]
 skin.push(sheet(trunk.slice(0,2).concat(trunk.slice(2)),true))
 const inside=[smile(4.43,.825,1.575,.42,1.035,.42,.95),smile(5.4,.82,1.58,.38,1.05,.36,.6),smile(7.2,.76,1.7,.3,1.15,.2,0)]
 mesh(sheet([LIP,inside[0]],true),light)
 mesh(plain([sheet(inside)]),dark);mesh(facet(inside[2].slice(0,-1)),black)
 {const s=new T.Shape([[5.36,1.03],[4.82,1.6],[7.2,1.72],[7.2,1.12]].map(([d,y])=>new T.Vector2(at(d),y)));mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}).rotateY(-Math.PI/2).translate(.025,0,0),light)}
 // diverter between intake and belly
 mesh(new T.BoxGeometry(.34,.16,1.7).translate(0,1.62,at(5.9)),dark)

 // Wing: 53 degrees, low on the body, slats and two flaperons a side.
 const controls={flaps:[],slats:[],canards:[],rudder:null}
 const WING=[[.7,6.2,13.62,.5],[.95,6.6,13.6,.36],[1.5,7.32,13.6,.27],[3.3,9.65,13.57,.17],[5,11.83,13.54,.09],[5.27,12.18,13.53,.06]]
 const wy=x=>1.9-.012*(x-1),cutF=(r,c)=>1-c/(r[2]-r[1]),flapChord=u=>.98-.155*(u-1.2),slatChord=u=>.44-.03*(u-1.2)
 const slice=(u,a,b)=>{const r=mixRow(WING,u);return [...r.slice(0,4),a?slatChord(u)/(r[2]-r[1]):0,b?cutF(r,flapChord(u)):1]}
 for(const s of [-1,1]){
  const place=(x,d,h)=>[s*x,wy(x)+h,at(d)]
  skin.push(foil([WING[0],WING[1],mixRow(WING,1.2)],place,s<0),foil([slice(1.2,1,1),slice(1.5,1,1),slice(3.3,1,1),slice(5,1,1)],place,s<0),foil([mixRow(WING,5),WING.at(-1)],place,s<0))
  for(const [a,b] of [[1.215,3.01],[3.03,4.985]]){
   const A=slice(a,0,1),B=slice(b,0,1),pa=new T.Vector3(...place(a,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...place(b,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot)
   const cut=r=>[...r.slice(0,4),r[5]+.004,1];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s),side:s,outer:a>3};controls.flaps.push(pivot)
  }
  {const A=slice(1.215,1,0),B=slice(4.985,1,0),pa=new T.Vector3(...place(1.215,A[1]+slatChord(1.215),0)),pb=new T.Vector3(...place(4.985,B[1]+slatChord(4.985),0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);const cut=r=>[...r.slice(0,4),0,r[4]-.003];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s)};controls.slats.push(pivot)}
  // Tip pods: electronic support ahead, towed decoys behind.
  skin.push(lathe([[-1.5,0],[-1.44,.05],[-1.25,.095],[-.9,.128],[1.0,.13],[1.3,.105],[1.36,.085]],20).translate(s*5.36,wy(5.36),at(12.55)));mesh(new T.CircleGeometry(.09,16).translate(s*5.36,wy(5.36),at(12.55)+1.36),dark)
  // Canard: low on the nose sides, ten degrees down, all of it moves.
  const hub=hinged(s*.46,2.27,3.5),down=10*deg,cp=(u,d,h)=>[s*(.46+u*Math.cos(down)+h*Math.sin(down)),2.27-u*Math.sin(down)+h*Math.cos(down),at(d)]
  moving(foil([[0,2.42,4.15,.1],[1.32,3.66,4.24,.045],[1.43,3.83,4.25,.03],[1.49,3.98,4.2,.01]],cp,s<0),hub);hub.userData.axis=new T.Vector3(1,0,0);controls.canards.push(hub)
  // strake below the cockpit
  skin.push(foil([[0,4.55,5.9,.05],[.16,4.95,5.9,.045],[.28,5.3,5.88,.04],[.34,5.52,5.84,.03],[.36,5.64,5.78,.012]],(u,d,h)=>[s*(.52+u),2.4-.12*u+h,at(d)],s<0))
  // pylons
  for(const [x,d,l] of [[2.7,10.05,1.7],[4.2,11.75,1.25]]){
   const sh=new T.Shape([[-l*.62,.3],[-l*.4,.06],[l*.5,.06],[l*.62,.3]].map(([a,b])=>new T.Vector2(a,b)));skin.push(new T.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}).rotateY(-Math.PI/2).translate(s*x+.045,1.52,at(d)))
  }
 }
 // Fin with its rudder, fillet and the ram-air scoop at its foot.
 const FIN=[[-.12,10.8,14.5,.24],[.4,11.55,14.62,.2],[2.4,14.42,15.42,.09],[2.76,14.93,15.52,.055],[2.82,15.16,15.45,.02]],fp=(u,d,h)=>[h,2.72+u,at(d)],rc=u=>1.08-.2*u
 {const cut=u=>{const r=mixRow(FIN,u);return [...r.slice(0,4),0,1-rc(u)/(r[2]-r[1])]}
  skin.push(foil([FIN[0],mixRow(FIN,.22)],fp,true),foil([cut(.22),cut(1.2),cut(2.5)],fp,true),foil([mixRow(FIN,2.5),FIN[3],FIN[4]],fp,true))
  const tail=u=>{const r=cut(u);return [...r.slice(0,4),r[5]+.004,1]},A=cut(.235),B=cut(2.485),pa=new T.Vector3(...fp(.235,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...fp(2.485,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);moving(foil([tail(.235),tail(1.2),tail(2.485)],fp,true),pivot);pivot.userData.axis=pb.sub(pa).normalize();controls.rudder=pivot
  skin.push(sheet([[11.05,.2,2.9,.36],[11.8,.17,2.86,.36],[12.9,.1,2.8,.26]].map(r=>dome(r,16)),true));mesh(facet(dome([11.06,.17,2.93,.29],16),false),black)}
 // Housing of the brake parachute under the rudder.
 skin.push(lathe([[-1.7,.02],[-1.1,.12],[-.4,.155],[.55,.145],[.95,.1]],22).translate(0,2.76,at(14.45)));mesh(lathe([[.95,.1],[1.07,.045],[1.08,0]],22).translate(0,2.76,at(14.45)),light)

 // Two EJ200 nozzles: overlapping petals, wide open in reheat.
 const nozzles=[]
 for(const s of [-1,1]){
  const n=hinged(s*.43,2.12,14.1),P=15,ringOf=(r,z,lap,inner)=>Array.from({length:P*4+1},(_,i)=>{const a=i/(P*4)*Math.PI*2*(inner?-1:1),q=i%4,k=r+(q===0?lap:q===2?-lap*.3:0);return [Math.cos(a)*k,Math.sin(a)*k,z]})
  mesh(sheet([ringOf(.505,-.1,0),ringOf(.5,.3,0),ringOf(.47,.62,0)]),metal,n)
  n.scale.set(.9,.9,1);const petals=new T.Group();petals.position.z=.62;n.add(petals)
  mesh(sheet([ringOf(.468,0,.008),ringOf(.45,.2,.014),ringOf(.42,.42,.014),ringOf(.395,.6,.01)]),burnt,petals)
  mesh(sheet([ringOf(.395,.6,.01),ringOf(.37,.59,0)]),metal,petals)
  mesh(sheet([ringOf(.37,.59,0,true),ringOf(.32,.2,.006,true),ringOf(.36,-.56,.006,true)]),burnt,petals)
  const glowing=new T.MeshBasicMaterial({color:0x090706});mesh(new T.CircleGeometry(.44,30).translate(0,0,.075),glowing,n)
  const holder=new T.Group();holder.position.z=.12;n.add(holder);const flameholder=std(0x2a2522,.6,.6)
  for(const r of [.13,.25])mesh(new T.TorusGeometry(r,.012,6,30),flameholder,holder);for(let i=0;i<9;i++){const a=i*Math.PI*2/9,o=mesh(new T.BoxGeometry(.33,.014,.03),flameholder,holder);o.position.set(Math.cos(a)*.2,Math.sin(a)*.2,0);o.rotation.z=a}
  nozzles.push({petals,glowing})
 }
 skin.push(sheet([[13.5,.3,2.12,.42],[14.1,.2,2.12,.4],[14.4,.06,2.12,.3],[14.75,.01,2.12,.12]].map(([d,w,y,h])=>Array.from({length:21},(_,i)=>{const a=Math.PI/2-i/20*Math.PI*2;return [w*Math.cos(a),y+h*Math.sin(a),at(d)]})),true))
 // rounded shrouds from body to nozzle
 for(const s of [-1,1])skin.push(sheet([[13,.45,.5],[13.7,.47,.485],[14.12,.461,.472]].map(([d,w,h])=>Array.from({length:31},(_,i)=>{const a=Math.PI/2-i/30*Math.PI*2;return [s*.43+w*Math.cos(a),2.12+h*Math.sin(a),at(d)]})),true))

 // Airbrake: a wide panel on the spine right behind the canopy, hinged ahead.
 const board=[6.95,7.4,7.95,8.5,8.92],lid=d=>{const i=Math.max(1,SPINE.findIndex(r=>r[0]>=d)),a=SPINE[i-1],b=SPINE[i],k=(d-a[0])/(b[0]-a[0]);return a.map((v,n)=>v+(b[n]-v)*k)}
 const across=(d,lift)=>{const r=lid(d);return span(-.88,.88,14).map(c=>{const a=Math.acos(c);return [r[1]*Math.sign(c)*Math.abs(c)**.82,r[2]+r[3]*Math.sin(a)**.9+lift,at(d)]})}
 const brake=new T.Group();brake.position.set(0,lid(6.95)[2]+lid(6.95)[3]*.95,at(6.95));jet.add(brake)
 moving(sheet(board.map(d=>across(d,.012)),true),brake)
 {const g=sheet(board.map(d=>across(d,-.022)));g.translate(0,-brake.position.y,-brake.position.z);mesh(g,light,brake);const edge=sheet([...[across(board.at(-1),.012),across(board.at(-1),-.022)]],true);edge.translate(0,-brake.position.y,-brake.position.z);mesh(edge,light,brake)
  for(const x of [-.16,0,.16])mesh(new T.BoxGeometry(.02,.03,1.6).translate(x,-.1,1),light,brake)}
 const well=mesh(sheet(board.map(d=>across(d,.004).map(([x,y,z])=>[x*.97,y,z])),true),black);well.visible=false;well.castShadow=false
 const ram=mesh(new T.CylinderGeometry(.028,.034,1,12).translate(0,.5,0),chrome);ram.visible=false

 // Cockpit under the glass: seat, pilot, coaming, head-up display.
 const trim=std(0x939ba3,.08,.6),cabin=group(jet,0,-.03,-.46),matt=std(0x202428,.05,.85),strap=std(0x4c5444,0,.9),helmet=std(0xb4b8b6,.1,.45),visor=std(0x14181c,.5,.15),stripe=std(0xd0b23a,.1,.6)
 {const put=(x,y,d,w,h,l,m,rx=0)=>{const o=box(cabin,m,x,y,at(d),w,h,l);o.rotation.x=rx;return o}
  put(0,2.42,4.9,.7,.06,2.5,matt);for(const s of [-1,1])put(s*.35,2.64,5.05,.08,.32,2.1,matt)
  put(0,2.85,3.78,.52,.1,.5,matt,.1);put(0,2.73,4.02,.6,.28,.1,matt)
  for(const s of [-1,0,1]){const o=put(s*.19,2.71,4.08,.165,.165,.01,new T.MeshBasicMaterial({color:s?0x123c30:0x12304a}))}
  put(0,2.98,3.8,.26,.012,.2,matt);const hud=box(cabin,new T.MeshStandardMaterial({color:0x9fd0b8,transparent:true,opacity:.22,roughness:.1,metalness:.3,depthWrite:false}),0,3.1,at(3.82),.3,.26,.012);hud.rotation.x=.5
  put(0,2.62,5.15,.46,.12,.5,strap);put(0,2.98,5.5,.44,.86,.14,matt,.28);put(0,3.38,5.62,.3,.22,.12,matt,.2);for(const s of [-1,1])put(s*.17,3.45,5.6,.04,.14,.13,stripe,.2)
  bulb(cabin,strap,0,2.92,at(5.18),.21,.27,.17);for(const s of [-1,1]){rod(cabin,strap,[s*.2,3.05,at(5.2)],[s*.27,2.8,at(4.85)],.055,.05);rod(cabin,strap,[s*.27,2.8,at(4.85)],[s*.13,2.74,at(4.55)],.045,.04);rod(cabin,strap,[s*.1,2.72,at(5.05)],[s*.14,2.72,at(4.45)],.075,.065)}
  bulb(cabin,helmet,0,3.3,at(5.18),.135,.15,.155);bulb(cabin,visor,0,3.29,at(5.1),.118,.085,.1);rod(cabin,matt,[0,3.22,at(5.06)],[0,3.05,at(5.0)],.03,.022)
  put(0,2.82,6.05,.74,.44,.62,matt);batch(cabin);mesh(facet(dome(SPINE[0],24)).translate(0,0,-.012),matt)}
 const glass=new T.MeshPhysicalMaterial({color:0x2b2a2c,metalness:.15,roughness:.05,transparent:true,opacity:.6,depthWrite:false,envMapIntensity:1.6,side:T.FrontSide,specularIntensity:1});glass.name='Glass'
 const bubble=mesh(sheet(GLASS.map(r=>dome(r,48)),true),glass);bubble.castShadow=false;bubble.renderOrder=3
 const arch=(d,t,w=.05)=>{const i=Math.max(1,GLASS.findIndex(r=>r[0]>=d)),a=GLASS[i-1],b=GLASS[i]||a,k=clamp((d-a[0])/(b[0]-a[0]||1)),r=a.map((v,n)=>v+(b[n]-v)*k);return sheet([-w/2,w/2].map(o=>dome([d+o,r[1]+t,r[2],r[3]+t],40)),true)}
 mesh(plain([arch(3.6,.008,.07),arch(6.12,.006,.05)]),trim)
 for(const s of [-1,1])mesh(sheet(GLASS.map(([d,w,y])=>[[s*(w+.09),deck(d,w+.09)-.015,at(d)],[s*(w+.05),Math.max(deck(d,w+.05)+.004,y-.03),at(d)],[s*(w+.012),y+.05,at(d)]]),s>0),trim)
 // PIRATE infrared ball left of the windscreen, and the probe door on the right.
 const eye=std(0x15191d,.7,.12);bulb(jet,trim,-.24,2.77,at(2.5),.095,.09,.2);bulb(jet,eye,-.24,2.82,at(2.37),.07,.07,.07)

 // Aerials, probes, lights, wicks, gun port.
 const bits=group(jet)
 rod(bits,chrome,[0,2.02,at(-.16)],[0,2.02,at(.05)],.008,.02,10)
 for(const s of [-1,1]){rod(bits,chrome,[s*.27,2.14,at(1.15)],[s*.36,2.1,at(1.02)],.012,.006,8);rod(bits,chrome,[s*.36,2.35,at(1.75)],[s*.45,2.35,at(1.6)],.012,.006,8)}
 for(const [d,y,h,l] of [[8.4,1.24,-.16,.24],[11.6,1.3,-.14,.2]])box(bits,light,0,y+h/2,at(d),.02,Math.abs(h),l)
 for(const s of [-1,1])for(const x of [1.8,2.7,3.7,4.6])rod(bits,dark,[s*x,wy(x),at(mixRow(WING,x)[2])],[s*x,wy(x),at(mixRow(WING,x)[2]+.12)],.004,.002,5)
 // blades under the intake and on the spine, upper identification bump, vents
 for(const [y,d,h,l] of [[.93,6.75,.2,.22],[1.23,11.9,.17,.2]])skin.push(facet([[.012,y+.05,at(d-l)],[.012,y+.05,at(d+l*.5)],[.012,y-h,at(d+l*.75)],[.012,y-h,at(d+l*.2)]],false),facet([[-.012,y+.05,at(d-l)],[-.012,y+.05,at(d+l*.5)],[-.012,y-h,at(d+l*.75)],[-.012,y-h,at(d+l*.2)]],true))
 skin.push(new T.SphereGeometry(1,20,10).scale(.09,.05,.3).translate(0,3.31,at(10.2)))
 for(const s of [-1,1]){
  // flaperon actuator fairings below the wing, decoy dispensers at the root
  for(const x of [2.05,3.75])skin.push(lathe([[-.62,.005],[-.42,.05],[0,.075],[.4,.055],[.66,.005]],14).scale(.8,1,1).translate(s*x,wy(x)-.09,at(12.75)))
  box(bits,dark,s*1.12,wy(1.1)-.15,at(12.2),.22,.02,.5)
  // mirror-smooth sensor windows of the tip pods
  mesh(new T.SphereGeometry(.052,14,10).translate(s*5.36,wy(5.36),at(12.55)-1.46),dark)
  // steps and probes on the nose
  rod(bits,chrome,[s*.33,1.86,at(2.0)],[s*.44,1.83,at(1.88)],.01,.005,8)
 }
 const port=mesh(new T.CylinderGeometry(.05,.05,.3,14).rotateX(Math.PI/2).translate(.8,2.24,at(6.95)),black)
 batch(bits)
 // Exhaust of the auxiliary power unit in the left wing root.
 mesh(new T.CircleGeometry(.075,18).rotateY(-Math.PI/2).translate(-flank(8.65,2.24)-.01,2.24,at(8.65)),black)

 // Undercarriage: single wheels, main legs folding inwards, nose leg aft.
 const legs=[],wheel=(parent,r,w,y,x=0)=>{
  const g=new T.Group();g.position.set(x,y,0);parent.add(g);const h=w/2,add=(geo,m,ox=0)=>{const o=mesh(geo,m,g);o.position.x=ox;return o}
  add(new T.LatheGeometry([[.58,-.8],[.74,-.97],[.88,-1],[.96,-.86],[1,-.45],[1,.45],[.96,.86],[.88,1],[.74,.97],[.58,.8]].map(([a,b])=>new T.Vector2(a*r,b*h)),40).rotateZ(Math.PI/2),tyre)
  for(const k of [-.36,0,.36])add(new T.TorusGeometry(r*.997,r*.012,6,40).rotateY(Math.PI/2),hose,k*h)
  for(const s of [-1,1]){add(new T.CylinderGeometry(r*.58,r*.58,.02,32).rotateZ(Math.PI/2),white,s*h*.72);add(new T.TorusGeometry(r*.56,r*.035,8,36).rotateY(Math.PI/2),chrome,s*h*.8);add(new T.CylinderGeometry(r*.2,r*.28,h*.3,20).rotateZ(Math.PI/2),white,s*h*.8);for(let i=0;i<10;i++){const a=i*Math.PI/5,o=add(new T.CylinderGeometry(r*.062,r*.062,.014,10).rotateZ(Math.PI/2),hose,s*h*.8);o.position.y=Math.sin(a)*r*.41;o.position.z=Math.cos(a)*r*.41}}
  batch(g);return g
 }
 const plate=(w,l,t=.03)=>new T.BoxGeometry(t,w,l).translate(0,-w/2,0),wells=group(jet)
 for(const [x0,x1,d0,d1,y] of [[-.24,.24,5.95,7.35,1.0],[-1.5,-.5,9.55,10.9,1.235],[.5,1.5,9.55,10.9,1.235]])mesh(facet([[x0,y,at(d0)],[x1,y,at(d0)],[x1,y,at(d1)],[x0,y,at(d1)]]),black,wells).castShadow=false
 {const hub=hinged(0,1.3+SIT,6.05),r=.3,ax=-1.3+r
  rod(hub,white,[0,.1,0],[0,-.52,.02],.075,.07);rod(hub,chrome,[0,-.5,.02],[0,-.72,.05],.045);rod(hub,white,[0,-.2,.02],[0,.02,.7],.03);rod(hub,white,[0,-.42,.04],[0,-.6,.2],.022);rod(hub,white,[0,-.6,.2],[0,-.78,.08],.022)
  for(const s of [-1,1]){rod(hub,white,[0,-.7,.05],[s*.13,-.78,.06],.036);rod(hub,white,[s*.13,-.78,.06],[s*.13,ax,.08],.032)}
  rod(hub,chrome,[-.16,ax,.08],[.16,ax,.08],.03);pipe(hub,hose,[[.07,0,-.03],[.09,-.35,-.05],[.08,-.7,0],[.15,ax,.03]],.009,16,6)
  const lamp=bulb(hub,new T.MeshBasicMaterial({color:0xfff2cf}),0,-.38,-.09,.07,.07,.03),w=wheel(hub,r,.2,ax);w.position.z=.08
  const doors=[];for(const s of [-1,1]){const d=hinged(s*.25,1.02,6.85);moving(plate(.26,1.0).translate(s*.25,1.02,at(6.85)),d);d.userData={closed:-s*1.55,open:s*.1};doors.push(d)}
  legs.push({hub,wheel:w,doors,nose:true,fold:-1.5,lamp})}
 for(const s of [-1,1]){
  const hub=hinged(s*1.36,1.62+SIT,10.25),r=.39,ax=-1.62+r
  rod(hub,white,[0,.08,0],[s*.42,-.72,0],.085,.075);rod(hub,chrome,[s*.41,-.7,0],[s*.52,-.95,0],.052);rod(hub,white,[s*.5,-.9,0],[s*.55,ax,.0],.06);rod(hub,white,[s*.2,-.35,0],[-s*.25,.05,-.5],.04);rod(hub,white,[s*.2,-.35,0],[-s*.1,.08,.55],.034)
  rod(hub,white,[s*.36,-.6,.08],[s*.47,-.8,.26],.024);rod(hub,white,[s*.47,-.8,.26],[s*.54,-1.08,.09],.024);rod(hub,chrome,[s*.5,ax,0],[s*.78,ax,0],.05)
  for(const z of [-.07,.07])pipe(hub,hose,[[s*.05,0,z],[s*.3,-.5,z*1.4],[s*.5,-.95,z*1.3],[s*.56,ax+.1,z]],.01,16,6)
  const w=wheel(hub,r,.25,ax,s*.68),d=hinged(s*1.44,1.42,10.2);moving(plate(.78,1.15).translate(s*1.44,1.42,at(10.2)),d);d.userData={closed:-s*1.6,open:s*.42}
  const inner=hinged(s*.45,1.25,10.2);moving(plate(.5,1.3).translate(s*.45,1.25,at(10.2)),inner);inner.userData={closed:s*1.57,open:s*.08}
  legs.push({hub,wheel:w,doors:[d,inner],side:s,fold:1.62})
 }
 mesh(rest(mergeGeometries(skin.map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q}))),coat)
 jet.position.y=-SIT
 jet.userData={controls,legs,wells,brake,well,ram,nozzles,glass,cabin}
 return jet
}
// --- in the air -------------------------------------------------------------------
export function typhoonFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),materials=new Set(),{controls,legs,wells,brake,well,ram,nozzles,glass}=jet.userData
 root.add(jet)
 jet.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){materials.add(o.material);o.material.envMap=studio}})
 const chute=brakingChute(root,profile,canopy),fire=exhausts(jet,profile),spark=blob('#ffffff')
 const lamp=canopy&&!matchMedia('(pointer:coarse)').matches?new T.PointLight(0xffb27a,0,9,1.7):null
 if(lamp){lamp.position.set(0,2.3,at(16.4));jet.add(lamp)}
 const nav=[-1,1].map(s=>glow(jet,s*5.38,1.86,at(11.1),s<0?0xff2e1a:0x00ffa3,.32,spark,.9)),strobe=glow(jet,0,5.58,at(15.2),0xff2710,.34,spark)
 const hot=new T.Color(),cold=new T.Color(0x090706),lit=new T.Color(0xffa24a),tip=new T.Vector3(),foot=new T.Vector3(),up=new T.Vector3(0,1,0)
 let open=0,canard=0
 return {root,reflections(k){for(const m of materials)m.envMapIntensity=k*(m===glass?1.7:.74)},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.9*clamp(Math.sin(f.pitch),0,1)*clamp(1-f.agl/1.3,0,1)-f.touch*.05
   chute(f);if(inside)return
   const g=smooth(f.gear,.22,.985),door=smooth(f.gear,.01,.24)
   for(const leg of legs){
    leg.hub.visible=g>.02
    if(leg.nose){leg.hub.rotation.x=(1-g)*-leg.fold;leg.hub.rotation.y=clamp(f.yaw+.65*f.bank,-1,1)*.4*(1-smooth(f.ias,5,37))*g;leg.wheel.rotation.x=-(f.noseSpin||0);leg.lamp.visible=f.phase!==0&&g>.98}
    else{leg.hub.rotation.z=-leg.side*(1-g)*leg.fold;leg.wheel.rotation.x=-(f.spin||0)}
    for(const d of leg.doors)d.rotation.z=d.userData.closed*(1-door)+d.userData.open*door
   }
   wells.visible=door>.02
   // The canards lead the nose, the flaperons follow; on the ground and in the
   // landing roll the canards tip fully down as an extra brake.
   const dump=f.onGround&&f.ias>25&&(f.speedBrakeAngle||0)>8?-.95:0,want=dump||clamp((f.stick||0)*.34-(f.aoa||0)*.75,-.5,.42)
   canard+=dt?(want-canard)*(1-Math.exp(-dt*9)):want-canard
   for(const c of controls.canards)c.quaternion.setFromAxisAngle(c.userData.axis,canard)
   const droop=clamp(Math.max((f.flap||0)*.5,(f.aoa||0)*60),0,20)
   for(const p of controls.slats)p.quaternion.setFromAxisAngle(p.userData.axis,-droop*deg)
   for(const p of controls.flaps)p.quaternion.setFromAxisAngle(p.userData.axis,clamp((f.flap||0)*.55-(f.stick||0)*13+p.userData.side*(f.bank||0)*(p.userData.outer?19:12),-25,25)*deg)
   controls.rudder.quaternion.setFromAxisAngle(controls.rudder.userData.axis,-(f.yaw||0)*24*deg)
   const angle=clamp(f.speedBrakeAngle||0,0,52)*deg
   brake.rotation.x=-angle;well.visible=ram.visible=angle>.01
   if(ram.visible){foot.set(0,3,at(7.55));tip.set(0,-.1,.95).applyEuler(brake.rotation).add(brake.position).sub(foot);ram.position.copy(foot);ram.scale.y=tip.length();ram.quaternion.setFromUnitVectors(up,tip.normalize())}
   // petals: open at idle, closed at full dry power, wide in reheat
   const target=f.burner>.03?1.07+.05*f.burner:1.02-.16*clamp(f.spool||0);open+=dt?(target-open)*(1-Math.exp(-dt*4)):target-open
   hot.copy(cold).lerp(lit,clamp((f.burner||0)*1.2+Math.max(0,(f.spool||0)-.75)*.4))
   for(const n of nozzles){n.petals.scale.set(open,open,1);n.glowing.color.copy(hot)}
   fire.update(f.time,f.burner,f.speed??f.ias,f.agl)
   if(lamp)lamp.intensity=(f.burner||0)*(.6+.05*Math.sin(f.time*47))
   for(const l of nav)l.visible=f.phase!==0
   strobe.visible=f.phase!==0&&f.time%1.5<.12
  }}
}
export function typhoonDisplay(jet){
 const {brake,well,ram}=jet.userData
 // Semi-recessed Meteors, ASRAAMs outboard, Paveway IVs between them.
 for(const s of [-1,1]){for(const d of [8.5,11.9]){const m=arms('meteor');m.position.set(s*.62,1.2,at(d));jet.add(m)}
  const a=arms('asraam');a.position.set(s*4.2,1.48,at(11.8));jet.add(a);const p=arms('paveway');p.position.set(s*2.7,1.42,at(10.1));jet.add(p)}
 const pod=arms('litening');pod.position.set(0,.9,at(8.9));jet.add(pod)
 trolleys(jet,[['meteor',2,30],['asraam',2,50],['paveway',2,70],['brimstone',2,90],['storm',1,112],['tank',1,135]],arms);jet.children.at(-1).position.y=SIT
}
