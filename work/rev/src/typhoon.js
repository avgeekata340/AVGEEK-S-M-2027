// Eurofighter F-2000A Typhoon of the Italian Air Force (4° Stormo), built in code. Scene axes:
// nose -Z, right +X, up +Y, wheels on the ground at y=0. Stations are metres aft
// of the nose tip: 15.96 m long, 10.95 m across the wing tips, 5.28 m to the fin top.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,clamp,rng,group,glow,blob,batch,pipe,bulb,rod,box} from './geo.js'
import {sheet,facet,spline,lathe,blade,store,trolleys} from './f22.js'
import {brakingChute} from './braking-chute.js'
import {exhausts} from './plume.js'

const LONG=1.03,at=d=>(d-7.95)*LONG,deg=Math.PI/180,smooth=T.MathUtils.smoothstep
// --- paint: camouflage (barley) grey, one square sheet ------------------------
// The upper 11.6 m hold the view from above, the lower 4.8 m the view from the side.
const S=16.4
let skinMap=null
function sheetMap(){
 if(skinMap)return skinMap
 const N=matchMedia('(pointer:coarse)').matches?2048:4096,k=N/S,rand=rng(4417)
 skinMap=paint(N,N,c=>{
  c.fillStyle='#737a7e';c.fillRect(0,0,N,N)
  const P=(d,x)=>[d*k,(x+5.8)*k],Q=(d,y)=>[d*k,(11.6+5.35-y)*k]
  const trace=(pts,close)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));if(close)c.closePath()}
  const both=(fn)=>{for(const s of [-1,1])fn((d,x)=>P(d,s*x))}
  const area=(M,pts,tone)=>{trace(pts.map(p=>M(...p)),true);c.fillStyle=tone;c.fill()}
  const seam=(M,pts,w=.009,close=false,tone='#4c5357')=>{
   trace(pts.map(p=>M(...p)),close);c.strokeStyle='rgba(190,197,200,.2)';c.lineWidth=Math.max(1,w*k*2.2);c.stroke();c.strokeStyle=tone;c.lineWidth=Math.max(.8,w*k);c.stroke()}
  const bolts=(M,a,b,step=.09)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step);c.fillStyle='rgba(52,58,62,.5)';for(let i=0;i<=n;i++){const [x,y]=M(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);c.beginPath();c.arc(x,y,Math.max(.7,.0055*k),0,7);c.fill()}}
  const panel=(M,d,x,l,w)=>{const p=[[d,x],[d+l,x],[d+l,x+w],[d,x+w]];seam(M,p,.007,true);for(let i=0;i<4;i++)bolts(M,p[i].map((v,n)=>v+(p[(i+2)%4][n]-v)*.06),p[(i+1)%4].map((v,n)=>v+(p[(i+3)%4][n]-v)*.06),.1)}
  // soft cloudiness and streaks along the airflow: a used, matt aircraft
  for(let i=0;i<620;i++){const x=rand()*N,y=rand()*N,r=(.15+.7*rand())*k,g=c.createRadialGradient(x,y,0,x,y,r),t=rand()<.5?'255,255,255':'40,48,56';g.addColorStop(0,'rgba('+t+',.035)');g.addColorStop(1,'rgba('+t+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<900;i++){c.fillStyle=rand()<.5?'rgba(255,255,255,.03)':'rgba(38,44,50,.045)';c.fillRect(rand()*N,rand()*N,(.2+.9*rand())*k,Math.max(1,.012*k*rand()))}
  // radome: a slightly different grey behind the pitot base
  for(const M of [P,Q]){const lo=M===P?-1.2:1.2,hi=M===P?1.2:3.4;area(M,[[0,lo],[2.05,lo],[2.05,hi],[0,hi]],'#6b7276');seam(M,[[2.05,lo],[2.05,hi]],.014)}
  both(M=>{
   // wing: slats, flaperons, spars, ribs, fuel panels
   area(M,[[6.95,1.2],[12,5],[12.32,5],[7.4,1.2]],'#6d7478')
   seam(M,[[7.4,1.2],[12.32,5]],.013);seam(M,[[12.62,1.25],[12.42,3.02],[12.63,5]],.016)
   for(const x of [1.25,3.02,5])seam(M,[[12.5,x],[13.6,x]],.014)
   for(const [a,b] of [[[8.6,1.1],[12.3,3.9]],[[10.0,1.1],[12.4,3.0]],[[11.4,1.1],[12.5,2.0]]])seam(M,[a,b],.008)
   for(const x of [1.75,2.35,2.95,3.6,4.2,4.75]){const l=6.55+(x-.9)*1.328+.42;seam(M,[[l,x],[12.5,x]],.007);bolts(M,[l+.05,x+.035],[12.4,x+.035],.11)}
   for(const [d,x,l,w] of [[9.3,1.9,.7,.32],[10.4,1.9,.9,.34],[10.7,2.5,.8,.34],[11.4,3.15,.6,.34],[11.7,3.75,.45,.32]])panel(M,d,x,l,w)
   // canard
   seam(M,[[4.55,.7],[5.3,1.75]],.008)
   // upper fuselage
   for(const d of [6.35,7.55,8.9,10.3,11.8,13.1,14.2])seam(M,[[d,0],[d,1.25]],.011)
   seam(M,[[2.05,.36],[3.4,.62],[6.4,.72],[9,.62],[14.2,.5]],.009)
   for(const [d,x,l,w] of [[2.3,.08,.5,.24],[7.7,.72,.9,.3],[9.1,.7,.95,.34],[10.5,.7,1.0,.34],[12,.62,.85,.3],[13.2,.16,.8,.28]])panel(M,d,x,l,w)
   bolts(M,[6.4,.76],[14,.55],.13)
  })
  // side view: hatches, intake, access doors, fin with its rudder
  for(const d of [3.3,4.6,5.9,7.4,8.9,10.4,11.9,13.2,14.2])seam(Q,[[d,1.0],[d,3.1]],.011)
  seam(Q,[[2.05,2.18],[5.4,2.05],[8,1.95],[14.2,2.1]],.01)
  seam(Q,[[5.35,1.72],[8.3,1.55],[13.2,1.6]],.009)
  for(const [d,y,l,h] of [[2.35,2.3,.62,.24],[2.35,1.92,.55,.22],[3.5,2.3,.9,.26],[3.55,1.86,.8,.26],[4.75,2.25,.9,.3],[6.1,1.98,1.0,.34],[7.6,2.35,1.0,.32],[7.7,1.35,.9,.3],[9.1,2.35,1.0,.34],[9.2,1.36,.9,.3],[10.6,2.3,1.0,.32],[12.1,2.25,.9,.3],[13.35,2.2,.7,.28]])panel(Q,d,y,l,h)
  area(Q,[[9.1,2.72],[12.95,5.25],[13.25,5.25],[9.62,2.72]],'#6d7478')
  seam(Q,[[9.62,2.8],[13.25,5.25]],.012);seam(Q,[[13.62,2.95],[13.98,5.0]],.016);seam(Q,[[13.5,2.95],[14.7,2.95]],.014);seam(Q,[[13.6,5],[14.7,5]],.014)
  for(const [a,b] of [[[10.9,3.0],[13.5,4.6]],[[12.1,3.0],[13.6,3.9]],[[11,3.45],[13.6,3.45]],[[12.1,4.25],[13.8,4.25]]]){seam(Q,[a,b],.008);bolts(Q,a,b,.12)}
  // small stencils: far too small to read, right for the scale
  c.fillStyle='rgba(48,54,58,.5)';for(let i=0;i<110;i++){const [x,y]=i%2?P(2.4+rand()*11,-5+rand()*10):Q(2.4+rand()*11.5,1.2+rand()*1.7);for(let j=0;j<1+rand()*3;j++)c.fillRect(x,y+j*.02*k,(.03+.07*rand())*k,.008*k)}
  // rescue arrow and grey walkway edge beside the cockpit
  for(const [d,y] of [[4.35,2.5],[5.15,2.2]]){c.strokeStyle='#a9836f';c.lineWidth=.012*k;const [x,z]=Q(d,y);c.strokeRect(x,z,.16*k,.1*k)}
 })
 return skinMap
}
// The sheet is laid on by position, not by texture coordinates: every surface
// takes the view it faces, and turns from one to the other without an edge.
function dressed(){
 const m=new T.MeshStandardMaterial({map:sheetMap(),metalness:.08,roughness:.6,side:T.DoubleSide,shadowSide:T.BackSide});m.name='TyphoonSkin'
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 rest;attribute vec3 facing;varying vec3 vRest,vFacing;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRest=rest;vFacing=facing;')
  s.fragmentShader=`varying vec3 vRest,vFacing;
   vec3 coatAt(){float k=smoothstep(.56,.76,abs(normalize(vFacing).x));vec2 a=vec2(vRest.z/16.4,1.-(vRest.x+5.8)/16.4),b=vec2(vRest.z/16.4,1.-(16.95-vRest.y)/16.4);
    return mix(texture2D(map,a).rgb,texture2D(map,b).rgb,k);}\n`.replace('vec3 coatAt','uniform sampler2D map;\nvec3 coatAt')+s.fragmentShader
   .replace('#include <map_pars_fragment>','').replace('#include <map_fragment>','vec3 coatRGB=coatAt();diffuseColor.rgb*=coatRGB;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness+.16*(.5-coatRGB.g*1.6);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {float h=coatRGB.g;vec2 dH=vec2(dFdx(h),dFdy(h));vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float near=1.-smoothstep(14.,46.,length(vViewPosition));
     vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 grad=sign(det)*(dH.x*r1+dH.y*r2)*.02*near;normal=normalize(max(abs(det),1e-9)*normal-grad);}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 nw=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(.24,.23,.22),vec3(.17,.2,.24),.5+.5*nw.y)*envMapIntensity*.45;`)
 }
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
const BODY=[[0,.012,2.262,2.25,2.238,1,1],[.12,.056,2.305,2.253,2.199,1,1],[.35,.122,2.377,2.26,2.133,1,1],[.9,.243,2.507,2.275,2.02,1,1],[1.6,.362,2.63,2.295,1.91,.98,1],[2.4,.462,2.748,2.31,1.815,.94,.98],
 [3.2,.532,2.84,2.33,1.745,.88,.95],[4.2,.592,2.91,2.34,1.69,.82,.92],[5.2,.655,2.965,2.34,1.655,.76,.88],[6.2,.77,3.02,2.32,1.61,.7,.86],[7.2,.94,3.06,2.27,1.5,.64,.84],[8.1,1.05,3.05,2.2,1.36,.6,.82],[9.2,1.1,3.0,2.15,1.29,.58,.82],
 [10.6,1.11,2.92,2.12,1.28,.58,.84],[12,1.07,2.82,2.12,1.36,.6,.86],[13.2,1.0,2.74,2.12,1.49,.64,.88],[14.3,.93,2.66,2.12,1.6,.7,.92]]
const FINE=spline(BODY,5)
const row=d=>{const i=Math.max(1,FINE.findIndex(r=>r[0]>=d)),a=FINE[i-1],b=FINE[i]||a,k=clamp((d-a[0])/(b[0]-a[0]||1));return a.map((v,n)=>v+(b[n]-v)*k)}
const NOSE=40
const outline=r=>Array.from({length:NOSE+1},(_,i)=>{const a=Math.PI/2-i/NOSE*Math.PI*2,c=Math.cos(a),q=Math.sin(a);return [r[1]*Math.sign(c)*Math.abs(c)**r[5],r[3]+(q>0?r[2]-r[3]:r[3]-r[4])*Math.sign(q)*Math.abs(q)**r[6],at(r[0])]})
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
  add(lathe([[-1.02,.085],[-.75,.135],[.55,.137],[.9,.09],[1.2,.08],[1.21,0]]),olive);add(lathe([[-1.5,0],[-1.47,.045],[-1.38,.07],[-1.05,.075]]),dark);ring(-.55,.139)
  fins([.07,.12,-1.32,-1.12,-1.2,-1.1],dark);fins([.09,.2,.78,1.2,1.02,1.22],dark)
 }else if(kind==='brimstone'){
  // three to a rail
  add(new T.BoxGeometry(.16,.14,1.2),grey).position.y=.05
  for(const [x,y] of [[0,-.14],[-.17,.0],[.17,.0]]){const q=new T.Group();q.position.set(x,y,0);g.add(q);const put=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=true;q.add(o)};put(lathe([[-.78,.089],[.88,.089],[.9,0]]),olive);put(lathe([[-.93,0],[-.9,.05],[-.84,.077],[-.78,.089]]),dark);for(let i=0;i<4;i++)put(blade(.085,.07,.6,.86,.7,.86,i*Math.PI/2+.785),dark)}
 }else if(kind==='storm'){
  const hull=add(lathe([[-2.55,0],[-2.45,.09],[-2.2,.2],[-1.7,.29],[1.6,.29],[2.2,.24],[2.55,.13],[2.56,0]],8));hull.scale.set(.85,.8,1);hull.rotation.z=Math.PI/8
  for(const s of [-1,1]){const w=add(blade(.2,.62,-.35,.25,.15,.42,0,.03));w.scale.x=s;w.position.y=.16}
  fins([.18,.26,1.85,2.35,2.15,2.4],dark,.5);add(new T.BoxGeometry(.24,.12,1.1),dark).position.set(0,-.25,.7)
 }else if(kind==='tank'){
  add(lathe([[-2.55,0],[-2.4,.09],[-2.05,.2],[-1.5,.29],[-.7,.33],[1,.32],[1.8,.24],[2.35,.12],[2.6,0]],24),new T.MeshStandardMaterial({color:0x8d959c,roughness:.6,metalness:.1}));fins([.1,.3,1.7,2.3,2.05,2.35],grey,0)
 }
 return g
}
export const kindOf=o=>/Meteor/.test(o.name)?'meteor':/ASRAAM/.test(o.name)?'asraam':/AMRAAM/.test(o.name)?'amraam':/Paveway/.test(o.name)?'paveway':/Brimstone/.test(o.name)?'brimstone':/Storm/.test(o.name)?'storm':/tank/i.test(o.name)?'tank':/Sidewinder/.test(o.name)?'sidewinder':'paveway'

// --- markings --------------------------------------------------------------------
const INK='#33383c',GREEN='#2c7a4b',RED='#b3282d'
const ink=(w,h,draw)=>new T.MeshStandardMaterial({map:paint(w,h,draw),transparent:true,metalness:.05,roughness:.62,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,depthWrite:false})
const text=(w,h,t,size)=>ink(w,h,c=>{c.fillStyle=INK;c.font='900 '+size+"px 'Arial Narrow',Arial";c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,h*.54)})
// The black prancing horse of the 4th Wing, tail down, looking ahead on both sides.
const HORSE=[[38,4],[43,14],[52,25],[59,37],[63,47],[69,58],[74,70],[79,82],[85,87],[92,95],[96,108],[93,124],[86,132],[88,113],[82,102],[79,107],[83,118],[79,128],[81,139],[70,139],[71,126],[67,114],[60,105],[57,113],[51,121],[53,132],[55,140],[44,140],[43,124],[46,111],[47,97],[43,86],[39,75],[30,79],[21,87],[23,97],[14,97],[12,84],[23,71],[32,64],[31,57],[21,56],[14,47],[7,53],[2,47],[12,36],[24,44],[32,46],[34,37],[32,29],[24,31],[14,31],[10,25],[14,18],[28,10]]
const horse=flip=>ink(256,384,c=>{c.save();if(flip){c.translate(256,0);c.scale(-1,1)}c.scale(2.56,2.66);c.fillStyle='#17191b';c.beginPath();HORSE.forEach(([x,y],i)=>{const [a,b]=HORSE[(i+1)%HORSE.length];i?c.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2):c.moveTo((x+a)/2,(y+b)/2)});c.closePath();c.fill();c.restore()})
let marks=null
const markings=()=>marks??={
 // green outside, white, red in the middle
 roundel:ink(256,256,c=>{for(const [r,f] of [[122,GREEN],[82,'#dfe2e0'],[41,RED]]){c.fillStyle=f;c.beginPath();c.arc(128,128,r,0,7);c.fill()}}),
 serial:text(512,96,'MM7290',86),code:text(384,192,'4-7',188),horseL:horse(false),horseR:horse(true)
}
export function typhoon(){
 const jet=new T.Group();jet.name='Typhoon'
 const coat=dressed(),std=(color,metalness,roughness,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
 const dark=std(0x1d2023,.2,.8,{side:T.DoubleSide}),black=std(0x0a0b0c,0,1,{side:T.DoubleSide}),metal=std(0x6b6660,.8,.42,{side:T.DoubleSide}),burnt=std(0x4a4644,.75,.5,{side:T.DoubleSide}),white=std(0xd3d6d4,.2,.55),chrome=std(0xc9ced2,.85,.3),tyre=std(0x17181a,0,.92),hose=std(0x1d1e20,.1,.7),light=std(0x9aa1a6,.1,.65)
 const mesh=(geo,m,parent=jet)=>{const o=new T.Mesh(geo,m);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o}
 const hinged=(x,y,d,parent=jet)=>{const g=new T.Group();g.position.set(x,y,at(d));parent.add(g);return g}
 const skin=[] // everything painted that never moves
 // On a hinge: rest first, then into the hinge's own axes.
 const moving=(geo,pivot)=>{const g=rest(geo);g.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z);return mesh(g,coat,pivot)}
 const decal=(m,grid)=>{const o=mesh(sheet(grid),m);const g=o.geometry,R=grid.length,C=grid[0].length,uv=new Float32Array(R*C*2);for(let j=0;j<R;j++)for(let i=0;i<C;i++)uv.set([i/(C-1),1-j/(R-1)],(j*C+i)*2);g.setAttribute('uv',new T.BufferAttribute(uv,2));o.castShadow=false;o.renderOrder=1;return o}
 const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

 // Canopy and the spine that carries its line aft; one formula for both.
 const GLASS=spline([[2.62,.03,2.77,.012],[3,.27,2.78,.24],[3.55,.4,2.8,.45],[4.25,.465,2.83,.625],[5,.48,2.87,.69],[5.7,.455,2.91,.665],[6.3,.4,2.95,.565]],6)
 const SPINE=spline([[6.3,.4,2.95,.565],[7.05,.385,2.95,.475],[8,.355,2.94,.36],[9,.31,2.91,.25],[10,.255,2.85,.17],[11,.2,2.78,.12],[12,.13,2.71,.1]],4)
 const dome=([d,w,y,h],n=40)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n),c=Math.cos(a);return [w*Math.sign(c)*Math.abs(c)**.82,y+h*Math.sin(a)**.9,at(d)]})
 // Body; under the glass the skin drops to the cockpit floor.
 const rows=spline(BODY,9).map(r=>{const line=outline(r),i=GLASS.findIndex(q=>q[0]>=r[0]);if(i<1||r[0]>6.2)return line;const w=GLASS[i][1]-.03;return line.map(([x,y,z])=>y>2.6&&Math.abs(x)<w?[x,2.36,z]:[x,y,z])})
 skin.push(sheet(rows,true),sheet(SPINE.map(r=>dome(r)),true),facet(outline(BODY.at(-1)).slice(0,-1).map(([x,y,z])=>[x,y,z]),true))

 // The intake "smile": a wide, curved, twin mouth hung below the nose.
 const smile=(d,half,yt,kt,yb,kb,slant=0)=>{
  const top=x=>yt+kt*x*x,low=x=>yb+kb*x*x,n=16,out=[]
  for(let i=0;i<=n;i++){const x=-half+2*half*i/n;out.push([x,top(x)])}
  for(let i=1;i<6;i++){const k=i/6,a=k*Math.PI;out.push([half+.05*Math.sin(a),top(half)+(low(half)-top(half))*(k-.06*Math.sin(2*a))])}
  for(let i=0;i<=n;i++){const x=half-2*half*i/n;out.push([x,low(x)])}
  for(let i=1;i<6;i++){const k=i/6,a=k*Math.PI;out.push([-half-.05*Math.sin(a),low(half)+(top(half)-low(half))*(k-.06*Math.sin(2*a))])}
  out.push(out[0]);return out.map(([x,y])=>[x,y,at(d+slant*(yt+.35-y))])
 }
 const LIP=smile(5.28,.93,1.6,.42,1.01,.42,.5),trunk=[LIP,smile(5.9,.97,1.62,.4,1.0,.38,.36),smile(6.8,1.05,1.7,.34,1.03,.28,.16),smile(7.8,1.12,1.8,.26,1.1,.18,0),smile(9.2,1.12,1.95,.15,1.2,.1,0),smile(10.4,1.04,2,.1,1.32,.1,0)]
 skin.push(sheet(trunk.slice(0,2).concat(trunk.slice(2)),true))
 const inside=[smile(5.29,.905,1.575,.42,1.035,.42,.5),smile(6.1,.9,1.58,.38,1.05,.36,.36),smile(7.5,.84,1.7,.3,1.15,.2,0)]
 mesh(sheet([LIP,inside[0]],true),light)
 mesh(plain([sheet(inside)]),dark);mesh(facet(inside[2].slice(0,-1)),black)
 {const s=new T.Shape([[5.5,1.03],[5.42,1.6],[7.5,1.72],[7.5,1.12]].map(([d,y])=>new T.Vector2(at(d),y)));mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}).rotateY(-Math.PI/2).translate(.025,0,0),light)}
 // diverter between intake and belly
 mesh(new T.BoxGeometry(.34,.16,1.7).translate(0,1.62,at(6.55)),dark)

 // Wing: 53 degrees, low on the body, slats and two flaperons a side.
 const controls={flaps:[],slats:[],canards:[],rudder:null}
 const WING=[[.85,6.48,13.56,.32],[1.5,7.35,13.5,.27],[3.3,9.74,13.27,.16],[5,12,13.05,.075],[5.27,12.36,13.02,.05]]
 const wy=x=>1.9-.012*(x-1),cutF=(r,c)=>1-c/(r[2]-r[1]),flapChord=u=>.98-.155*(u-1.2),slatChord=u=>.44-.03*(u-1.2)
 const slice=(u,a,b)=>{const r=mixRow(WING,u);return [...r.slice(0,4),a?slatChord(u)/(r[2]-r[1]):0,b?cutF(r,flapChord(u)):1]}
 for(const s of [-1,1]){
  const place=(x,d,h)=>[s*x,wy(x)+h,at(d)]
  skin.push(foil([WING[0],mixRow(WING,1.2)],place,s<0),foil([slice(1.2,1,1),slice(1.5,1,1),slice(3.3,1,1),slice(5,1,1)],place,s<0),foil([mixRow(WING,5),WING[4]],place,s<0))
  for(const [a,b] of [[1.215,3.01],[3.03,4.985]]){
   const A=slice(a,0,1),B=slice(b,0,1),pa=new T.Vector3(...place(a,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...place(b,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot)
   const cut=r=>[...r.slice(0,4),r[5]+.004,1];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s),side:s,outer:a>3};controls.flaps.push(pivot)
  }
  {const A=slice(1.215,1,0),B=slice(4.985,1,0),pa=new T.Vector3(...place(1.215,A[1]+slatChord(1.215),0)),pb=new T.Vector3(...place(4.985,B[1]+slatChord(4.985),0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);const cut=r=>[...r.slice(0,4),0,r[4]-.003];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s)};controls.slats.push(pivot)}
  // Tip pods: electronic support ahead, towed decoys behind.
  skin.push(lathe([[-1.62,0],[-1.58,.05],[-1.42,.1],[-1.05,.135],[1.3,.135],[1.55,.11],[1.6,.09]],20).translate(s*5.36,wy(5.36),at(12.85)));mesh(new T.CircleGeometry(.09,16).translate(s*5.36,wy(5.36),at(14.45)),dark)
  // Canard: low on the nose sides, ten degrees down, all of it moves.
  const hub=hinged(s*.55,2.48,4.55),down=10*deg,cp=(u,d,h)=>[s*(.55+u*Math.cos(down)+h*Math.sin(down)),2.48-u*Math.sin(down)+h*Math.cos(down),at(d)]
  moving(foil([[.0,3.62,5.02,.1],[1.32,5.24,5.72,.045],[1.45,5.5,5.76,.02]],cp,s<0),hub);hub.userData.axis=new T.Vector3(1,0,0);controls.canards.push(hub)
  mesh(new T.CylinderGeometry(.13,.15,.1,20).rotateZ(Math.PI/2).translate(s*.57,2.48,at(4.55)),light)
  // strake below the cockpit
  skin.push(facet([[s*.62,2.42,at(5.35)],[s*.82,2.4,at(6.2)],[s*.8,2.4,at(6.5)],[s*.68,2.42,at(6.45)]],s<0))
  // pylons
  for(const [x,d,l] of [[2.7,10.05,1.7],[4.2,11.75,1.25]]){
   const sh=new T.Shape([[-l*.62,.3],[-l*.4,.06],[l*.5,.06],[l*.62,.3]].map(([a,b])=>new T.Vector2(a,b)));skin.push(new T.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}).rotateY(-Math.PI/2).translate(s*x+.045,1.52,at(d)))
  }
 }
 // Fin with its rudder, fillet and the ram-air scoop at its foot.
 const FIN=[[-.12,9.35,14.6,.24],[.4,10.2,14.66,.2],[2.2,12.46,14.76,.09],[2.5,12.94,14.7,.055],[2.56,13.2,14.55,.02]],fp=(u,d,h)=>[h,2.72+u,at(d)],rc=u=>1.02-.2*u
 {const cut=u=>{const r=mixRow(FIN,u);return [...r.slice(0,4),0,1-rc(u)/(r[2]-r[1])]}
  skin.push(foil([FIN[0],mixRow(FIN,.22)],fp,true),foil([cut(.22),cut(1.2),cut(2.26)],fp,true),foil([mixRow(FIN,2.26),FIN[3],FIN[4]],fp,true))
  const tail=u=>{const r=cut(u);return [...r.slice(0,4),r[5]+.004,1]},A=cut(.235),B=cut(2.245),pa=new T.Vector3(...fp(.235,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...fp(2.245,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);moving(foil([tail(.235),tail(1.2),tail(2.245)],fp,true),pivot);pivot.userData.axis=pb.sub(pa).normalize();controls.rudder=pivot
  skin.push(sheet([[8.62,.17,2.92,.3],[9.3,.17,2.9,.32],[10.2,.13,2.85,.24]].map(r=>dome(r,16)),true));mesh(facet(dome([8.63,.14,2.94,.25],16),false),black)
  skin.push(lathe([[-.5,.03],[-.2,.055],[.32,.05],[.4,.0]],12).translate(0,2.72+2.36,at(14.55)))}
 // Housing of the brake parachute under the rudder.
 skin.push(lathe([[-1.7,.02],[-1.2,.14],[-.6,.19],[.35,.19],[.55,.17]],22).translate(0,2.72,at(14.75)));mesh(lathe([[.55,.17],[.6,.12],[.6,0]],22).translate(0,2.72,at(14.75)),light)

 // Two EJ200 nozzles: overlapping petals, wide open in reheat.
 const nozzles=[]
 for(const s of [-1,1]){
  const n=hinged(s*.47,2.12,14.25),P=15,ringOf=(r,z,lap,inner)=>Array.from({length:P*4+1},(_,i)=>{const a=i/(P*4)*Math.PI*2*(inner?-1:1),q=i%4,k=r+(q===0?lap:q===2?-lap*.3:0);return [Math.cos(a)*k,Math.sin(a)*k,z]})
  mesh(sheet([ringOf(.505,-.1,0),ringOf(.495,.12,0),ringOf(.47,.24,0)]),metal,n)
  const petals=new T.Group();petals.position.z=.24;n.add(petals)
  mesh(sheet([ringOf(.468,0,.008),ringOf(.45,.35,.012),ringOf(.415,.74,.012),ringOf(.385,1.04,.008)]),burnt,petals)
  mesh(sheet([ringOf(.385,1.04,.008),ringOf(.36,1.03,0)]),metal,petals)
  mesh(sheet([ringOf(.36,1.03,0,true),ringOf(.3,.5,.006,true),ringOf(.36,-.17,.006,true)]),burnt,petals)
  const glowing=new T.MeshBasicMaterial({color:0x090706});mesh(new T.CircleGeometry(.44,30).translate(0,0,.075),glowing,n)
  const holder=new T.Group();holder.position.z=.12;n.add(holder);const flameholder=std(0x2a2522,.6,.6)
  for(const r of [.13,.25])mesh(new T.TorusGeometry(r,.012,6,30),flameholder,holder);for(let i=0;i<9;i++){const a=i*Math.PI*2/9,o=mesh(new T.BoxGeometry(.33,.014,.03),flameholder,holder);o.position.set(Math.cos(a)*.2,Math.sin(a)*.2,0);o.rotation.z=a}
  nozzles.push({petals,glowing})
 }
 skin.push(sheet([[13.6,.3,2.12,.42],[14.3,.2,2.12,.4],[14.6,.06,2.12,.3],[14.95,.01,2.12,.12]].map(([d,w,y,h])=>Array.from({length:21},(_,i)=>{const a=Math.PI/2-i/20*Math.PI*2;return [w*Math.cos(a),y+h*Math.sin(a),at(d)]})),true))
 // rounded shrouds from body to nozzle
 for(const s of [-1,1])skin.push(sheet([[13.2,.5,.56],[13.9,.52,.54],[14.3,.512,.525]].map(([d,w,h])=>Array.from({length:31},(_,i)=>{const a=Math.PI/2-i/30*Math.PI*2;return [s*.47+w*Math.cos(a),2.12+h*Math.sin(a),at(d)]})),true))

 // Airbrake: a wide panel on the spine right behind the canopy, hinged ahead.
 const board=[6.75,7.2,7.75,8.3,8.72],lid=d=>{const i=Math.max(1,SPINE.findIndex(r=>r[0]>=d)),a=SPINE[i-1],b=SPINE[i],k=(d-a[0])/(b[0]-a[0]);return a.map((v,n)=>v+(b[n]-v)*k)}
 const across=(d,lift)=>{const r=lid(d);return span(-.88,.88,14).map(c=>{const a=Math.acos(c);return [r[1]*Math.sign(c)*Math.abs(c)**.82,r[2]+r[3]*Math.sin(a)**.9+lift,at(d)]})}
 const brake=new T.Group();brake.position.set(0,lid(6.75)[2]+lid(6.75)[3]*.95,at(6.75));jet.add(brake)
 moving(sheet(board.map(d=>across(d,.012)),true),brake)
 {const g=sheet(board.map(d=>across(d,-.022)));g.translate(0,-brake.position.y,-brake.position.z);mesh(g,light,brake);const edge=sheet([...[across(board.at(-1),.012),across(board.at(-1),-.022)]],true);edge.translate(0,-brake.position.y,-brake.position.z);mesh(edge,light,brake)
  for(const x of [-.16,0,.16])mesh(new T.BoxGeometry(.02,.03,1.6).translate(x,-.1,1),light,brake)}
 const well=mesh(sheet(board.map(d=>across(d,.004).map(([x,y,z])=>[x*.97,y,z])),true),black);well.visible=false;well.castShadow=false
 const ram=mesh(new T.CylinderGeometry(.028,.034,1,12).translate(0,.5,0),chrome);ram.visible=false

 // Cockpit under the glass: seat, pilot, coaming, head-up display.
 const cabin=group(jet),matt=std(0x202428,.05,.85),strap=std(0x4c5444,0,.9),helmet=std(0xb4b8b6,.1,.45),visor=std(0x14181c,.5,.15),stripe=std(0xd0b23a,.1,.6)
 {const put=(x,y,d,w,h,l,m,rx=0)=>{const o=box(cabin,m,x,y,at(d),w,h,l);o.rotation.x=rx;return o}
  put(0,2.42,4.6,.86,.06,3.2,matt);for(const s of [-1,1])put(s*.4,2.62,4.75,.1,.36,2.7,matt)
  put(0,2.84,3.72,.72,.12,.62,matt,.1);put(0,2.73,4.02,.74,.3,.1,matt)
  for(const s of [-1,0,1]){const o=put(s*.225,2.71,4.08,.19,.19,.01,new T.MeshBasicMaterial({color:s?0x123c30:0x12304a}))}
  put(0,2.98,3.8,.26,.012,.2,matt);const hud=box(cabin,new T.MeshStandardMaterial({color:0x9fd0b8,transparent:true,opacity:.22,roughness:.1,metalness:.3,depthWrite:false}),0,3.1,at(3.82),.3,.26,.012);hud.rotation.x=.5
  put(0,2.62,5.15,.46,.12,.5,strap);put(0,2.98,5.5,.44,.86,.14,matt,.28);put(0,3.38,5.62,.3,.22,.12,matt,.2);for(const s of [-1,1])put(s*.17,3.45,5.6,.04,.14,.13,stripe,.2)
  bulb(cabin,strap,0,2.92,at(5.18),.21,.27,.17);for(const s of [-1,1]){rod(cabin,strap,[s*.2,3.05,at(5.2)],[s*.27,2.8,at(4.85)],.055,.05);rod(cabin,strap,[s*.27,2.8,at(4.85)],[s*.13,2.74,at(4.55)],.045,.04);rod(cabin,strap,[s*.1,2.72,at(5.05)],[s*.14,2.72,at(4.45)],.075,.065)}
  bulb(cabin,helmet,0,3.3,at(5.18),.135,.15,.155);bulb(cabin,visor,0,3.29,at(5.1),.118,.085,.1);rod(cabin,matt,[0,3.22,at(5.06)],[0,3.05,at(5.0)],.03,.022)
  put(0,2.82,5.95,.84,.5,.72,matt);batch(cabin);mesh(facet(dome(SPINE[0],24)).translate(0,0,-.012),matt)}
 const glass=new T.MeshPhysicalMaterial({color:0x232c31,metalness:.15,roughness:.05,transparent:true,opacity:.62,depthWrite:false,envMapIntensity:1.6,side:T.FrontSide,specularIntensity:1});glass.name='Glass'
 const bubble=mesh(sheet(GLASS.map(r=>dome(r,48)),true),glass);bubble.castShadow=false;bubble.renderOrder=3
 const arch=(d,t,w=.05)=>{const i=Math.max(1,GLASS.findIndex(r=>r[0]>=d)),a=GLASS[i-1],b=GLASS[i]||a,k=clamp((d-a[0])/(b[0]-a[0]||1)),r=a.map((v,n)=>v+(b[n]-v)*k);return sheet([-w/2,w/2].map(o=>dome([d+o,r[1]+t,r[2],r[3]+t],40)),true)}
 mesh(plain([arch(3.72,.009,.07),arch(6.27,.008,.07)]),light)
 for(const s of [-1,1])mesh(sheet(GLASS.map(([d,w,y])=>[[s*(w+.05),y-.035,at(d)],[s*(w+.012),y+.045,at(d)]]),s>0),light)
 // PIRATE infrared ball left of the windscreen, and the probe door on the right.
 const eye=std(0x15191d,.7,.12);bulb(jet,light,-.26,2.8,at(2.75),.1,.1,.2);bulb(jet,eye,-.26,2.855,at(2.62),.074,.074,.074)
 skin.push(new T.CapsuleGeometry(.075,1.25,4,10).rotateX(Math.PI/2).scale(1,.6,1).translate(.44,2.71,at(3.15)))

 // Aerials, probes, lights, wicks, gun port.
 const bits=group(jet)
 rod(bits,chrome,[0,2.25,at(-.16)],[0,2.25,at(.05)],.008,.02,10)
 for(const s of [-1,1]){rod(bits,chrome,[s*.27,2.14,at(1.15)],[s*.36,2.1,at(1.02)],.012,.006,8);rod(bits,chrome,[s*.36,2.35,at(1.75)],[s*.45,2.35,at(1.6)],.012,.006,8)}
 for(const [d,y,h,l] of [[8.4,1.24,-.16,.24],[11.6,1.3,-.14,.2]])box(bits,light,0,y+h/2,at(d),.02,Math.abs(h),l)
 for(const s of [-1,1])for(const x of [1.8,2.7,3.7,4.6])rod(bits,dark,[s*x,wy(x),at(mixRow(WING,x)[2])],[s*x,wy(x),at(mixRow(WING,x)[2]+.12)],.004,.002,5)
 const port=mesh(new T.CylinderGeometry(.05,.05,.3,14).rotateX(Math.PI/2).translate(.93,2.2,at(6.95)),black)
 batch(bits)
 const lamps=std(0xbfcf9a,0,.6,{emissive:0xb7d67a,emissiveIntensity:.12})
 for(const s of [-1,1])for(const [d,y,l] of [[3.95,2.12,.5],[11.1,2.52,.7]])decal(lamps,[y+.03,y-.03].map(v=>span(d,d+l,4).map(q=>[s*(flank(q,v)+.006),v,at(q)])))

 // Markings.
 const M=markings(),side=(m,d0,d1,y0,y1)=>{for(const s of [-1,1]){const ds=span(d0,d1,8);decal(m,span(y1,y0,4).map(y=>(s>0?ds.slice().reverse():ds).map(d=>[s*(flank(d,y)+.007),y,at(d)])))}}
 side(M.serial,12.5,13.3,2.3,2.43);side(M.roundel,3.02,3.5,2.02,2.5)
 for(const s of [-1,1]){
  const on=(u,d)=>{const r=mixRow(FIN,u);return [s*(r[3]/2*tall(clamp((d-r[1])/(r[2]-r[1])))+.006),2.72+u,at(d)]},put=(m,d0,d1,u0,u1)=>decal(m,span(u1,u0,4).map(u=>(s>0?span(d1,d0,6):span(d0,d1,6)).map(d=>on(u,d))))
  put(s<0?M.horseL:M.horseR,12.15,12.98,.82,2.06)
  // the wing's number and the aircraft's own, on the intake side
  {const ds=span(5.98,6.86,6);decal(M.code,span(1.9,1.5,3).map(y=>(s>0?ds.slice().reverse():ds).map(d=>[s*(.97+(d-5.9)*.089+.05*Math.sin(Math.PI*clamp((2-y)/.66))+.012),y,at(d)])))}
  // upper wing roundels
  const c=[11.4,3.35],R=.46;decal(M.roundel,span(-R,R,6).map(a=>span(-R,R,6).map(b=>{const x=c[1]+b,d=c[0]+a,r=mixRow(WING,x);return [s*x,wy(x)+r[3]/2*tall(clamp((d-r[1])/(r[2]-r[1])))+.007,at(d)]})))
 }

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
 {const hub=hinged(0,1.3,6.05),r=.3,ax=-1.3+r
  rod(hub,white,[0,.1,0],[0,-.52,.02],.075,.07);rod(hub,chrome,[0,-.5,.02],[0,-.72,.05],.045);rod(hub,white,[0,-.2,.02],[0,.02,.7],.03);rod(hub,white,[0,-.42,.04],[0,-.6,.2],.022);rod(hub,white,[0,-.6,.2],[0,-.78,.08],.022)
  for(const s of [-1,1]){rod(hub,white,[0,-.7,.05],[s*.13,-.78,.06],.036);rod(hub,white,[s*.13,-.78,.06],[s*.13,ax,.08],.032)}
  rod(hub,chrome,[-.16,ax,.08],[.16,ax,.08],.03);pipe(hub,hose,[[.07,0,-.03],[.09,-.35,-.05],[.08,-.7,0],[.15,ax,.03]],.009,16,6)
  const lamp=bulb(hub,new T.MeshBasicMaterial({color:0xfff2cf}),0,-.38,-.09,.07,.07,.03),w=wheel(hub,r,.2,ax);w.position.z=.08
  const doors=[];for(const s of [-1,1]){const d=hinged(s*.25,1.02,6.85);moving(plate(.26,1.0).translate(s*.25,1.02,at(6.85)),d);d.userData={closed:-s*1.55,open:s*.1};doors.push(d)}
  legs.push({hub,wheel:w,doors,nose:true,fold:-1.5,lamp})}
 for(const s of [-1,1]){
  const hub=hinged(s*1.36,1.62,10.25),r=.39,ax=-1.62+r
  rod(hub,white,[0,.08,0],[s*.42,-.72,0],.085,.075);rod(hub,chrome,[s*.41,-.7,0],[s*.52,-.95,0],.052);rod(hub,white,[s*.5,-.9,0],[s*.55,ax,.0],.06);rod(hub,white,[s*.2,-.35,0],[-s*.25,.05,-.5],.04);rod(hub,white,[s*.2,-.35,0],[-s*.1,.08,.55],.034)
  rod(hub,white,[s*.36,-.6,.08],[s*.47,-.8,.26],.024);rod(hub,white,[s*.47,-.8,.26],[s*.54,-1.08,.09],.024);rod(hub,chrome,[s*.5,ax,0],[s*.78,ax,0],.05)
  for(const z of [-.07,.07])pipe(hub,hose,[[s*.05,0,z],[s*.3,-.5,z*1.4],[s*.5,-.95,z*1.3],[s*.56,ax+.1,z]],.01,16,6)
  const w=wheel(hub,r,.25,ax,s*.68),d=hinged(s*1.44,1.42,10.2);moving(plate(.78,1.15).translate(s*1.44,1.42,at(10.2)),d);d.userData={closed:-s*1.6,open:s*.42}
  const inner=hinged(s*.45,1.25,10.2);moving(plate(.5,1.3).translate(s*.45,1.25,at(10.2)),inner);inner.userData={closed:s*1.57,open:s*.08}
  legs.push({hub,wheel:w,doors:[d,inner],side:s,fold:1.62})
 }
 mesh(rest(mergeGeometries(skin.map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q}))),coat)
 jet.userData={controls,legs,wells,brake,well,ram,nozzles,glass,lamps,cabin}
 return jet
}
// --- in the air -------------------------------------------------------------------
export function typhoonFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),materials=new Set(),{controls,legs,wells,brake,well,ram,nozzles,glass,lamps}=jet.userData
 root.add(jet)
 jet.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){materials.add(o.material);o.material.envMap=studio}})
 const chute=brakingChute(root,profile,canopy),fire=exhausts(jet,profile),spark=blob('#ffffff')
 const lamp=canopy&&!matchMedia('(pointer:coarse)').matches?new T.PointLight(0xffb27a,0,9,1.7):null
 if(lamp){lamp.position.set(0,2.3,at(16.4));jet.add(lamp)}
 const nav=[-1,1].map(s=>glow(jet,s*5.4,1.86,at(11.35),s<0?0xff2e1a:0x00ffa3,.32,spark,.9)),strobe=glow(jet,0,5.32,at(14.2),0xff2710,.34,spark)
 const hot=new T.Color(),cold=new T.Color(0x090706),lit=new T.Color(0xffa24a),tip=new T.Vector3(),foot=new T.Vector3(),up=new T.Vector3(0,1,0)
 let open=0,canard=0
 return {root,reflections(k){for(const m of materials)m.envMapIntensity=k*(m===glass?1.7:.74);lamps.emissiveIntensity=.12+1.1*clamp(1-k,0,1)},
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
   if(ram.visible){foot.set(0,3.02,at(7.35));tip.set(0,-.1,.95).applyEuler(brake.rotation).add(brake.position).sub(foot);ram.position.copy(foot);ram.scale.y=tip.length();ram.quaternion.setFromUnitVectors(up,tip.normalize())}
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
 for(const s of [-1,1]){for(const d of [8.7,12.1]){const m=arms('meteor');m.position.set(s*.62,1.17,at(d));jet.add(m)}
  const a=arms('asraam');a.position.set(s*4.2,1.46,at(11.7));jet.add(a);const p=arms('paveway');p.position.set(s*2.7,1.4,at(10.1));jet.add(p)}
 trolleys(jet,[['meteor',2,30],['asraam',2,50],['paveway',2,70],['brimstone',2,90],['storm',1,112],['tank',1,135]],arms)
}
