import {aircraftFinish} from './finish.js'
// Eurofighter Typhoon FGR4 in one plain grey, built in code. Scene axes:
// nose -Z, right +X, up +Y, wheels on the ground at y=0. Stations are metres aft
// of the nose tip: 15.96 m long, 10.95 m across the wing tips, 5.28 m to the fin top.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,clamp,group,glow,blob,flashes,batch,pipe,bulb,rod,box} from './geo.js'
import {sheet,facet,spline,lathe,blade,store,trolleys} from './f22.js'
import {brakingChute} from './braking-chute.js'
import {exhausts} from './plume.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const LONG=.97,NOSE_Z=-7.6,at=d=>NOSE_Z+d*LONG,SIT=.72,deg=Math.PI/180,smooth=T.MathUtils.smoothstep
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
  const P=s=>(d,x)=>[d*k,(s*x+5.8)*k],Q=(d,y)=>[d*k,(11.6+5.07-y)*k]
  const seam=(M,pts,w=.007,close=false)=>{c.beginPath();pts.forEach((p,i)=>{const [a,b]=M(...p);i?c.lineTo(a,b):c.moveTo(a,b)});if(close)c.closePath();c.strokeStyle='#474747';c.lineWidth=Math.max(1,w*k);c.stroke()}
  const bolts=(M,a,b,step=.085)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step);c.fillStyle='#5a5a5a';for(let i=0;i<=n;i++){const [x,y]=M(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);c.beginPath();c.arc(x,y,Math.max(.8,.005*k),0,7);c.fill()}}
  const hatch=(M,d,x,l,w)=>{const q=.03,e=(a,b)=>[[d+a,x+b],[d+l-a,x+b],[d+l-a,x+w-b],[d+a,x+w-b]],o=e(0,0),n=e(q,q);seam(M,o,.006,true);for(let i=0;i<4;i++)bolts(M,n[i],n[(i+1)%4])}
  for(const s of [-1,1]){const M=P(s)
   seam(M,[[2.22,0],[2.22,1]],.012)
   for(const d of [6.6,7.9,9.3,10.7,12.1,13.3])seam(M,[[d,0],[d,.95]])
   seam(M,[[2.6,.34],[6.3,.62],[9.2,.72],[13.9,.6]]);bolts(M,[6.5,.67],[13.6,.64],.11)
   for(const [d,x,l,w] of [[2.5,.05,.4,.2],[9.5,.42,.9,.22],[10.95,.42,.9,.22],[12.3,.3,.8,.24]])hatch(M,d,x,l,w)
   // wing: two spars, five ribs, tank covers
   for(const [a,b] of [[[7.75,1.05],[11.95,4.4]],[[9.75,1.05],[12.05,3.1]]])seam(M,[a,b],.006)
   for(const x of [1.75,2.45,3.02,3.65,4.35]){const l=5.9+(x-.85)*1.36+.85;seam(M,[[l,x],[12.35,x]],.006);bolts(M,[l+.05,x+.04],[12.25,x+.04],.12)}
   for(const [d,x,l,w] of [[9.05,1.95,.62,.3],[10.2,2.55,.6,.3],[11.05,3.2,.5,.28]])hatch(M,d,x,l,w)
   seam(M,[[3.05,.9],[4.1,1.5]],.005)}
  seam(Q,[[2.22,1.6],[2.22,2.95]],.012)
  for(const d of [3.4,5,6.6,7.9,9.3,10.7,12.1,13.3])seam(Q,[[d,1.0],[d,2.95]])
  seam(Q,[[2.33,2.2],[6,2.1],[14,2.35]]);seam(Q,[[5,1.62],[13.4,1.6]])
  for(const [d,y,l,h] of [[2.5,2.34,.6,.2],[2.55,1.88,.6,.2],[3.55,1.84,.9,.24],[5.2,2.6,.9,.24],[6.75,2.45,.95,.28],[7.15,1.25,.7,.24],[8.05,2.5,1,.28],[9.45,2.45,1,.28],[10.85,2.45,1,.26],[12.25,2.45,.9,.24]])hatch(Q,d,y,l,h)
  for(const [a,b] of [[[12.5,3.75],[14.0,3.75]],[[13.3,4.35],[14.35,4.35]]]){seam(Q,[a,b],.006);bolts(Q,[a[0]+.05,a[1]+.04],[b[0],b[1]+.04],.12)}
 },false)
 return grain
}
// Wheel bays: [inner x, outer x, from, to] in stations. The skin is really open there.
const NOSEBAY=[-1,.25,5.3,6.82],MAINBAY=[.3,1.06,9.35,10.39],SLOT=[1,1.88,9.63,10.07],cutout=b=>`vec4(${b.map(v=>v.toFixed(2)).join()})`
function dressed(open={value:0}){
 const m=new T.MeshStandardMaterial({color:0x939ba3,metalness:.08,roughness:.58,side:T.DoubleSide,shadowSide:T.BackSide});m.name='TyphoonSkin'
 m.onBeforeCompile=s=>{
  s.uniforms.uJoints={value:joints()};s.uniforms.uOpen=open
  s.vertexShader='attribute vec3 rest;attribute vec3 facing;varying vec3 vRest,vFacing;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRest=rest;vFacing=facing;')
  s.fragmentShader=`uniform sampler2D uJoints;uniform float uOpen;varying vec3 vRest,vFacing;
   float beyond(vec4 b){float x=abs(vRest.x),m=(b.z+b.w)*.5;return max(max(b.x-x,x-b.y),abs(vRest.z-m)-(b.w-b.z)*.5*uOpen);}
   void bays(){if(uOpen<.002)return;float y=vRest.y;
    float e=y<1.7?beyond(${cutout(NOSEBAY)}):1.;if(y<1.96)e=min(e,beyond(${cutout(MAINBAY)}));if(y<2.06)e=min(e,beyond(${cutout(SLOT)}));if(e<0.)discard;}
   float jointAt(){float k=smoothstep(.56,.76,abs(normalize(vFacing).x));vec2 a=vec2(vRest.z/16.4,1.-(vRest.x+5.8)/16.4),b=vec2(vRest.z/16.4,1.-(16.95-vRest.y)/16.4);
    return mix(texture2D(uJoints,a).r,texture2D(uJoints,b).r,k)*1.992;}\n`+s.fragmentShader
   .replace('#include <map_fragment>','bays();float cut=jointAt();diffuseColor.rgb*=mix(1.,cut,.3*(1.-.6*smoothstep(10.,45.,length(vViewPosition))));')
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
 for(let i=0;i<p.count;i++)a.set([p.getX(i),p.getY(i),(p.getZ(i)-NOSE_Z)/LONG],i*3)
 for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
 g.setAttribute('rest',new T.BufferAttribute(a,3));g.setAttribute('facing',new T.BufferAttribute(new Float32Array(n.array),3));return g
}
const plain=list=>mergeGeometries(list.map(g=>{const q=g.index?g.toNonIndexed():g.clone();for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q}))
// --- shapes ---------------------------------------------------------------------
// Fuselage sections: [d, half width, top, widest at, bottom, squareness across, up]
const BODY=[[0,.003,2.453,2.45,2.447,1,1],[.012,.02,2.47,2.45,2.43,1,1],[.05,.04,2.492,2.452,2.418,1,1],[.25,.1,2.578,2.475,2.38,1,1],[.5,.18,2.68,2.51,2.322,1,1],[1,.298,2.855,2.57,2.25,1,1],
 [1.5,.385,3,2.625,2.212,1,1],[2,.446,3.115,2.668,2.2,1,1],[2.4,.488,3.2,2.69,2.2,.99,.99],[2.8,.533,3.36,2.7,2.202,.95,.97],[3.2,.572,3.455,2.7,2.206,.91,.95],[4.2,.655,3.53,2.68,2.225,.88,.93],[4.64,.69,3.505,2.66,2.235,.87,.93],[5.2,.735,3.45,2.64,2.2,.86,.93],
 [5.7,.77,3.395,2.61,2.1,.86,.94],[6.2,.805,3.355,2.58,1.95,.86,.95],[7.2,.86,3.285,2.55,1.76,.87,.96],[8.2,.9,3.235,2.53,1.67,.88,.97],[9.2,.945,3.2,2.52,1.645,.88,.97],[10.6,1,3.155,2.5,1.645,.88,.97],
 [12,1.035,3.09,2.48,1.665,.87,.97],[13.2,1.035,2.985,2.44,1.715,.86,.96],[14.05,.995,2.885,2.4,1.78,.85,.95]]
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
 if(kind!=='tank'&&kind!=='litening'&&kind!=='brimstone')return store(kind)
 const g=new T.Group(),grey=new T.MeshStandardMaterial({color:0xb9bfc2,metalness:.2,roughness:.55}),dark=new T.MeshStandardMaterial({color:0x34393e,metalness:.3,roughness:.6})
 const add=(geo,m=grey)=>{const o=new T.Mesh(geo,m);o.castShadow=true;g.add(o);return o},fins=(a,m=grey,turn=.785)=>{for(let i=0;i<4;i++)add(blade(...a,i*Math.PI/2+turn),m)}
 if(kind==='brimstone'){
  add(new T.BoxGeometry(.16,.14,1.2),grey).position.y=.05
  for(const [x,y] of [[0,-.14],[-.17,0],[.17,0]]){
   const missile=store(kind);missile.position.set(x,y,0);g.add(missile)
  }
 }else if(kind==='litening'){
  add(new T.BoxGeometry(.16,.24,1.1),grey).position.set(0,.26,.1);add(lathe([[-.62,.2],[.95,.2],[1.15,.15],[1.17,0]],22));const ball=add(new T.SphereGeometry(.2,24,16),dark);ball.position.z=-.68;add(new T.CylinderGeometry(.205,.205,.1,22).rotateX(Math.PI/2),dark).position.z=-.6;const eye=add(new T.CylinderGeometry(.095,.095,.03,20).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x7a2f3a,metalness:.9,roughness:.08}));eye.position.set(0,-.03,-.875)
 }else if(kind==='tank'){
  add(lathe([[-2.55,0],[-2.4,.09],[-2.05,.2],[-1.5,.29],[-.7,.33],[1,.32],[1.8,.24],[2.35,.12],[2.6,0]],24),new T.MeshStandardMaterial({color:0x8d959c,roughness:.6,metalness:.1}));fins([.1,.3,1.7,2.3,2.05,2.35],grey,0)
 }
 return g
}
export const kindOf=o=>/Meteor/.test(o.name)?'meteor':/ASRAAM/.test(o.name)?'asraam':/AMRAAM/.test(o.name)?'amraam':/Paveway/.test(o.name)?'paveway':/Brimstone/.test(o.name)?'brimstone':/Storm/.test(o.name)?'storm':/tank/i.test(o.name)?'tank':/Sidewinder/.test(o.name)?'sidewinder':'paveway'

// The wheels come out of the F-16's own model file; fetched on first use, so that
// the profile can be read outside a browser too.
let wheelSet=null
const wheels=()=>wheelSet||=import('./models.js').then(m=>m.model('teker')).then(data=>new GLTFLoader().parseAsync(data,'')).then(({scene})=>{
 scene.updateMatrixWorld(true);const set={WHEEL_MAIN:[],WHEEL_NOSE:[]}
 for(const root of scene.children)root.traverse(o=>{if(!o.isMesh)return;const name=o.name.startsWith('WHEEL_MAIN')||o.parent.name==='WHEEL_MAIN'?'WHEEL_MAIN':'WHEEL_NOSE',g=o.geometry.clone();for(const k of ['position','normal']){const a=g.attributes[k],f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)f.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);g.setAttribute(k,new T.BufferAttribute(f,3))}g.applyMatrix4(o.matrixWorld);set[name].push({geometry:g,material:o.material})})
 return set
},error=>{wheelSet=null;throw error})
// Join what never moves on its own, leaving the named parts free.
function batchStill(hub,...free){const g=new T.Group();for(const o of [...hub.children])if(!free.includes(o))g.add(o);hub.add(g);batch(g);return g}

export function typhoon(){
 const jet=new T.Group();jet.name='Typhoon'
 const bayOpen={value:0},coat=dressed(bayOpen),leafCoat=dressed(),std=(color,metalness,roughness,extra)=>new T.MeshStandardMaterial({color,metalness,roughness,...extra})
 const dark=std(0x1d2023,.2,.8,{side:T.DoubleSide}),black=std(0x0a0b0c,0,1,{side:T.DoubleSide}),metal=std(0x9a968f,.75,.42,{side:T.DoubleSide}),burnt=std(0x3b3a3b,.7,.5,{side:T.DoubleSide}),petalMetal=std(0x77716a,.62,.5,{side:T.DoubleSide}),white=std(0xd3d6d4,.2,.55),chrome=std(0xc9ced2,.85,.3),tyre=std(0x17181a,0,.92),hose=std(0x1d1e20,.1,.7),light=std(0x9aa1a6,.1,.65)
 const mesh=(geo,m,parent=jet)=>{const o=new T.Mesh(geo,m);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o}
 const hinged=(x,y,d,parent=jet)=>{const g=new T.Group();g.position.set(x,y,at(d));parent.add(g);return g}
 const skin=[] // everything painted that never moves
 // On a hinge: rest first, then into the hinge's own axes.
 const moving=(geo,pivot,m=coat)=>{const g=rest(geo);g.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z);return mesh(g,m,pivot)}
 const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

 // Canopy and the spine that carries its line aft; one formula for both.
 const GLASS=spline([[2.215,.1,3.195,3.16],[2.29,.17,3.222,3.165],[2.47,.26,3.318,3.18],[2.94,.385,3.545,3.215],[3.4,.45,3.76,3.245],[3.71,.478,3.878,3.265],[4.12,.497,3.975,3.29],[4.54,.5,4.012,3.315],[5.05,.487,3.98,3.36],[5.57,.455,3.872,3.44],[5.9,.425,3.798,3.55],[6.2,.4,3.732,3.732]],6)
   .map(([d,w,top,sill])=>{const y=deck(d,w)-.04;return [d,w,y,top-y,Math.min(top,Math.max(sill,y+.045))]})
 const SPINE=spline([[6.2,.4,3.18,.552,.45],[6.8,.4,3.16,.465,.5],[7.6,.4,3.12,.4,.6],[8.6,.395,3.08,.35,.7],[9.7,.38,3.04,.31,.75],[10.8,.36,3,.283,.75],[12,.31,2.94,.28,.75],[13.2,.23,2.89,.275,.75],[14,.15,2.83,.24,.75]],4)
 const dome=([d,w,y,h],n=40)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1-i/n),c=Math.cos(a);return [w*Math.sign(c)*Math.abs(c)**.82,y+h*Math.sin(a)**.9,at(d)]})
 // The part of a canopy section above the sill (glass), or below it on one side (frame).
  const edgeOf=([,,,h,sill],y)=>Math.asin(clamp((sill-y)/h)**(1/.9)),ring=([d,w,y,h],a)=>{const c=Math.cos(a);return [w*Math.sign(c)*Math.abs(c)**.82,y+h*Math.max(0,Math.sin(a))**.9,at(d)]}
  const pane=(q,n=48,t=0)=>{const e=edgeOf(q,q[2]),g=[q[0],q[1]+t,q[2],q[3]+t];return span(Math.PI-e,e,n).map(a=>ring(g,a))}
  // Canopy, shoulders and spine are one surface: the body section blended into the dome above it.
 const domeAt=d=>{const list=d<6.2?GLASS:SPINE;if(d<=2.215||d>14)return null;const i=Math.max(1,list.findIndex(q=>q[0]>=d)),a=list[i-1],b=list[i],k=clamp((d-a[0])/(b[0]-a[0]||1));return a.map((v,n)=>v+(b[n]-v)*k)}
 const crest=(q,d,x)=>{const [,w,y,h,e]=q,u=Math.abs(x)/w;return u>=1?y-(u-1)*w*2:y+h*(1-u**2.44)**(d<6.2?.45:e)}
 const over=(d,x,y=deck(d,x),q=domeAt(d))=>{if(!q)return y;const z=crest(q,d,x),k=.06+.1*smooth(d,3,7),m=Math.max(k-Math.abs(y-z),0)/k;return Math.max(y,z)+m*m*k*.25}
 // Points are spread evenly along the section, so the surface has no ripples; the opening
 // follows the sill exactly, so its edge is one clean curve.
 const rows=[...spline(BODY,7).filter(q=>Math.abs(q[0]-2.215)>.02),row(2.213),row(2.218)].sort((a,b)=>a[0]-b[0]).map(r=>{
  const d=r[0],q=domeAt(d),z=at(d),open=q&&d<6.2&&q[1]>.08?ring(q,edgeOf(q,q[2]))[0]:0,fine=[]
  for(let i=0;i<=160;i++){const a=Math.PI/2*i/160,x=open+(r[1]-open)*Math.sin(a);fine.push([x,i===160?r[3]:over(d,x,deck(d,x),q)])}
  if(open)fine[0][1]=q[4]
  const long=[0];for(let i=1;i<fine.length;i++)long.push(long[i-1]+Math.hypot(fine[i][0]-fine[i-1][0],fine[i][1]-fine[i-1][1]))
  const half=[[0,open?2.36:fine[0][1]],[open,open?2.36:fine[0][1]]];let k=1
  for(let i=0;i<=40;i++){const t=long.at(-1)*i/40;while(k<160&&long[k]<t)k++;const u=clamp((t-long[k-1])/(long[k]-long[k-1]||1));half.push(fine[k].map((v,n)=>fine[k-1][n]+(v-fine[k-1][n])*u))}
  for(let i=1;i<=22;i++){const a=Math.PI/2*i/22;half.push([r[1]*Math.cos(a)**r[5],r[3]-(r[3]-r[4])*Math.sin(a)**r[6]])}
  half.at(-1)[0]=0
  if(d>4&&d<7.6)for(const p of half)if(p[1]<r[3])p[1]=Math.max(p[1],Math.min(r[3],2.19+.16*p[0]*p[0]))
  return [...half.map(([x,y])=>[x,y,z]),...half.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])]
 })
 skin.push(sheet(rows,true),facet(outline(BODY.at(-1)).slice(0,-1).map(([x,y,z])=>[x,y,z]),true))

 // The intake "smile": a wide, curved, twin mouth hung below the nose.
 // Tight corners and flat sides at the mouth, relaxing into the belly.
 const corner=d=>.08+.14*smooth(d,5.2,7.6),smile=(d,half,yt,kt,yb,kb,slant=0)=>{
  const R=corner(d),B=.05*smooth(d,5.2,7.6),round=x=>{const t=clamp((Math.abs(x)-(half-R))/R);return R*(1-Math.sqrt(1-t*t))},soft=x=>{const t=clamp((Math.abs(x)-(half-.07))/.07);return .07*(1-Math.sqrt(1-t*t))},top=x=>yt+kt*x*x-soft(x),low=x=>yb+kb*x*x+round(x),n=36,wide=u=>half*Math.sin(u*Math.PI/2),out=[]
  for(let i=0;i<=n;i++){const x=wide(2*i/n-1);out.push([x,top(x),0])}
  for(let i=1;i<14;i++){const k=i/14,a=k*Math.PI;out.push([half+B*Math.sin(a),top(half)+(low(half)-top(half))*(k-.06*Math.sin(2*a)),1])}
  for(let i=0;i<=n;i++){const x=wide(1-2*i/n);out.push([x,low(x),2])}
  for(let i=1;i<14;i++){const k=i/14,a=k*Math.PI;out.push([-half-B*Math.sin(a),low(half)+(top(half)-low(half))*(k-.06*Math.sin(2*a)),1])}
  out.push(out[0]);const flare=.17*(1-smooth(d,4.3,5.2))+.05*(1-smooth(d,5.2,7.6)),yu=top(half),yl=low(half);return out.map(([x,y,part])=>[x*(1+flare*clamp((yu-y)/(yu-yl))),y,at(typeof slant==='function'?slant(top(half)-y,part):d+slant*(yt+.35-y))])
 }
 // The ramp leads at 4.15 m, the cheeks start at 4.5 and run down to the lower lip at 4.87.
 const mouth=(o=0)=>(u,part)=>o+(part===0?4.28:part===2?5.02:4.28+.36*smooth(u,0,.1)+.38*clamp((u-.06)/.42)**1.3)
 const TRUNK=[[5.2,.815,2.15,.12,1.535,.18,.08],[6.3,.91,2.24,.1,1.545,.16,.04],[7.6,.985,2.32,.06,1.56,.13,0],[9.2,1.045,2.34,.03,1.575,.1,0],[10.4,1.06,2.3,.02,1.6,.08,0],[11.6,.985,2.25,0,1.66,.06,0],[12.7,.85,2.2,0,1.8,.05,0]]
 const LIP=smile(4.28,.745,2.12,.13,1.53,.2,mouth()),trunk=[LIP,...TRUNK.map(r=>smile(...r))]
 skin.push(sheet(trunk,true))
 const inside=[smile(4.28,.722,2.098,.13,1.552,.2,mouth(.012)),smile(5.25,.78,2.12,.12,1.558,.18,.08),smile(6,.85,2.14,.1,1.57,.16,0)]
 mesh(facet(inside[2].slice(0,-1)),black)
 mesh(sheet([LIP,inside[0]],true),light)
 {const duct=dark.clone();duct.onBeforeCompile=q=>{q.vertexShader='varying vec3 vAt;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');q.fragmentShader='varying vec3 vAt;\n'+q.fragmentShader.replace('#include <map_fragment>',`diffuseColor.rgb=mix(vec3(.34,.36,.38),diffuseColor.rgb,smoothstep(${at(4.6).toFixed(3)},${at(5.5).toFixed(3)},vAt.z));if(abs(vAt.x)<.26&&vAt.z>${at(5.29).toFixed(3)})discard;`)};duct.customProgramCacheKey=()=>'typhoon-duct';mesh(plain([sheet(inside)]),duct)}mesh(facet(inside[2].slice(0,-1)),black)
 // Two ducts: a thin wall in the middle, its swept front edge just inside the mouth.
 {const wall=new T.Shape([[4.99,1.54],[4.42,2.115],[5.32,2.13],[5.32,1.55]].map(([d,y])=>new T.Vector2(at(d),y)))
  mesh(new T.ExtrudeGeometry(wall,{depth:.04,bevelEnabled:false}).rotateY(-Math.PI/2).translate(.02,0,0),dark)
  rod(jet,light,[0,1.54,at(4.985)],[0,2.115,at(4.415)],.022,.022,12)}
 // Wedge that keeps the slow air under the belly out of the ducts.
 {const wedge=new T.Shape([[0,4.62],[.58,5.3],[.58,6.2],[-.58,6.2],[-.58,5.3]].map(([x,d])=>new T.Vector2(x,-at(d))))
  mesh(new T.ExtrudeGeometry(wedge,{depth:.42,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,2.13,0),dark)}

 // Wing: 53 degrees, low on the body, slats and two flaperons a side.
 const controls={flaps:[],slats:[],canards:[],rudder:null}
 const WING=[[.7,5.697,13.49,.46],[.95,6.037,13.479,.37],[1.5,6.786,13.452,.29],[3.3,9.235,13.366,.185],[5,11.549,13.284,.1],[5.27,11.916,13.271,.065]] // 51.2 m² over 10.95 m, 53 degrees
 const wy=x=>2.075+.011*(x-1),cutF=(r,c)=>1-c/(r[2]-r[1]),flapChord=u=>.975-.115*(u-1.2),slatChord=u=>.72-.055*(u-1.2)
 const slice=(u,a,b)=>{const r=mixRow(WING,u);return [...r.slice(0,4),a?slatChord(u)/(r[2]-r[1]):0,b?cutF(r,flapChord(u)):1]}
 for(const s of [-1,1]){
  const place=(x,d,h)=>[s*x,wy(x)+h,at(d)]
  skin.push(foil([WING[0],WING[1],mixRow(WING,1.2)],place,s<0),foil([slice(1.2,1,1),slice(1.5,1,1),slice(3.3,1,1),slice(5,1,1)],place,s<0),foil([mixRow(WING,5),WING.at(-1)],place,s<0))
  for(const [a,b] of [[1.215,3.32],[3.34,4.985]]){
   const A=slice(a,0,1),B=slice(b,0,1),pa=new T.Vector3(...place(a,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...place(b,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot)
   const cut=r=>[...r.slice(0,4),r[5]+.004,1];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s),side:s,outer:a>3.2};controls.flaps.push(pivot)
  }
  {const A=slice(1.215,1,0),B=slice(4.985,1,0),pa=new T.Vector3(...place(1.215,A[1]+slatChord(1.215),0)),pb=new T.Vector3(...place(4.985,B[1]+slatChord(4.985),0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);const cut=r=>[...r.slice(0,4),0,r[4]-.003];moving(foil([cut(A),cut(B)],place,s<0),pivot);pivot.userData={axis:pb.sub(pa).normalize().multiplyScalar(s)};controls.slats.push(pivot)}
  // Tip pods: electronic support ahead, towed decoys behind.
  {const tilt=g=>g.scale(1,1,.822).rotateX(-1.6*deg).translate(s*5.36,wy(5.36)+.012,at(12.54))
   skin.push(tilt(lathe([[-1.5,0],[-1.44,.05],[-1.25,.095],[-.9,.128],[1.0,.13],[1.3,.105],[1.36,.085]],20)));mesh(tilt(new T.CircleGeometry(.09,16).translate(0,0,1.36)),dark);mesh(tilt(new T.SphereGeometry(.052,14,10).translate(0,0,-1.46)),dark)}
  // Canard: low on the nose sides, ten degrees down, all of it moves.
  const hub=hinged(s*.5,2.69,3.3),down=13.5*deg,cp=(u,d,h)=>[s*(.5+u*Math.cos(down)+h*Math.sin(down)),2.69-u*Math.sin(down)+h*Math.cos(down),at(d)]
  moving(foil([[0,2.37,3.897,.11],[1.35,3.8,4.426,.05],[1.43,3.9,4.452,.034],[1.472,4.06,4.45,.013]],cp,s<0),hub);hub.userData.axis=new T.Vector3(1,0,0);controls.canards.push(hub)
  // strake below the cockpit
  skin.push(foil([[0,4.6,5.67,.045],[.1,4.95,5.67,.036],[.17,5.27,5.65,.026],[.2,5.45,5.62,.012]],(u,d,h)=>[s*(.68+u),2.79-.12*u+h,at(d)],s<0))
  // pylons
  for(const [x,d,l] of [[2.82,9.6,2.14],[4.6,11.42,1.32]]){
   const sh=new T.Shape([[-l*.62,.3],[-l*.4,.06],[l*.5,.06],[l*.62,.3]].map(([a,b])=>new T.Vector2(a,b)));skin.push(new T.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}).rotateY(-Math.PI/2).translate(s*x+.045,wy(x)-.35,at(d)))
  }
 }
 // Wing-root fairings: a rounded nose beside the intake, widest over the gear bay, running out behind the flaps.
 {const LENS=spline([[5.72,.985,.02,.02,.02],[5.76,.985,.075,.075,.075],[5.95,.985,.125,.12,.12],[6.5,.97,.19,.17,.16],[7.7,.95,.3,.26,.2],[9.2,.95,.43,.34,.24],[10.5,.95,.53,.36,.25],[11.9,.95,.53,.34,.25],[12.8,.93,.44,.27,.25],[13.5,.92,.345,.19,.23],[13.95,1.05,.17,.13,.16],[14.25,1.045,.09,.06,.08],[14.4,1.04,.015,.01,.01]],4)
  for(const s of [-1,1])skin.push(sheet(LENS.map(([d,c,w,up,dn])=>{const soft=1-.45*smooth(d,6.2,7.6),y0=2.1;return Array.from({length:37},(_,i)=>{const a=Math.PI/2-i/36*Math.PI*2,x=Math.cos(a),y=Math.sin(a),q=(1-x*x)**(.5+(1-soft)*1.1);return [s*(c+w*x),y0+(y>0?up:-dn)*q,at(d)]})}),s>0))}
 // Fin with its rudder, fillet and the ram-air scoop at its foot.
 const FIN=[[-.15,11.8,15.02,.36],[.45,12.08,15.29,.31],[2.45,14.95,16.27,.17],[2.62,15.2,16.35,.145],[2.73,15.37,16.4,.115],[2.8,15.52,16.42,.085],[2.85,15.72,16.38,.04]],fp=(u,d,h)=>[h,3.15+u,at(d)],rc=u=>.93-.13*u
 {const cut=u=>{const r=mixRow(FIN,u);return [...r.slice(0,4),0,1-rc(u)/(r[2]-r[1])]}
  skin.push(foil([FIN[0],mixRow(FIN,.22)],fp,true),foil([cut(.22),cut(1.3),cut(2.45)],fp,true),foil([mixRow(FIN,2.45),...FIN.slice(3)],fp,true))
  const tail=u=>{const r=cut(u);return [...r.slice(0,4),r[5]+.004,1]},A=cut(.235),B=cut(2.435),pa=new T.Vector3(...fp(.235,A[1]+(A[2]-A[1])*A[5],0)),pb=new T.Vector3(...fp(2.435,B[1]+(B[2]-B[1])*B[5],0)),pivot=new T.Group();pivot.position.copy(pa);jet.add(pivot);moving(foil([tail(.235),tail(1.3),tail(2.435)],fp,true),pivot);pivot.userData.axis=pb.sub(pa).normalize();controls.rudder=pivot
  skin.push(sheet([[11.5,.15,3.1,.5],[12.1,.165,3.08,.52],[13,.155,3.04,.52],[13.8,.12,3,.52],[14.25,.05,3,.46]].map(r=>dome(r,16)),true));mesh(facet(dome([11.51,.125,3.31,.265],16),false),black)}
 // Housing of the brake parachute under the rudder.
 skin.push(lathe([[-1.7,.02],[-1.1,.12],[-.4,.155],[.55,.145],[.95,.1]],22).translate(0,3.01,at(14.1)));mesh(lathe([[.95,.1],[1.07,.045],[1.08,0]],22).translate(0,3.01,at(14.1)),light)

 // Two EJ200 nozzles: overlapping petals, wide open in reheat.
 const nozzles=[]
 for(const s of [-1,1]){
  const n=hinged(s*.49,2.37,14.1),P=15,ringOf=(r,z,lap,inner)=>Array.from({length:P*4+1},(_,i)=>{const a=i/(P*4)*Math.PI*2*(inner?-1:1),q=i%4,k=r+(q===0?lap:q===2?-lap*.3:0);return [Math.cos(a)*k,Math.sin(a)*k,z]})
  // A short bare ring behind the grey skin; the petals grow out of it without a step or a gap.
  mesh(sheet([ringOf(.5,.2,0),ringOf(.496,.38,0),ringOf(.482,.56,0),ringOf(.462,.57,0),ringOf(.455,.3,0)]),metal,n)
  n.scale.set(.94,.94,1);const petals=new T.Group();petals.position.z=.62;n.add(petals)
  mesh(sheet([ringOf(.47,-.14,.004),ringOf(.474,0,.006),ringOf(.44,.18,.013),ringOf(.412,.36,.013),ringOf(.385,.52,.009)]),petalMetal,petals)
  mesh(sheet([ringOf(.385,.52,.009),ringOf(.363,.51,0)]),metal,petals)
  mesh(sheet([ringOf(.363,.51,0,true),ringOf(.32,.2,.006,true),ringOf(.36,-.56,.006,true)]),burnt,petals)
  const glowing=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(0x030303)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});mesh(new T.CircleGeometry(.44,30).translate(0,0,.075),glowing,n)
  const holder=new T.Group();holder.position.z=.12;n.add(holder);const flameholder=std(0x2a2522,.6,.6)
  // Cone, rings and spokes of the flame holder in front of the dark pipe, drawn as one piece.
  for(const r of [.15,.27,.385])mesh(new T.TorusGeometry(r,.011,6,34),flameholder,holder)
  for(let i=0;i<12;i++){const a=i*Math.PI/6,o=mesh(new T.BoxGeometry(.32,.013,.035),flameholder,holder);o.position.set(Math.cos(a)*.24,Math.sin(a)*.24,-.01);o.rotation.set(.5,0,a)}
  mesh(lathe([[-.02,.135],[.06,.118],[.15,.07],[.21,.02],[.215,0]],20),flameholder,holder);for(const o of holder.children)o.castShadow=false;batch(holder)
  // Every petal is hinged at its root: only the free end opens and closes.
  const leaves=[];petals.traverse(o=>{if(o.isMesh)leaves.push([o.geometry.attributes.position,o.geometry.attributes.position.array.slice()])})
  const open=k=>{for(const [at,home] of leaves){const a=at.array;for(let i=0;i<a.length;i+=3){const q=1+(k-1)*Math.max(0,Math.min(1,home[i+2]/.52));a[i]=home[i]*q;a[i+1]=home[i+1]*q}at.needsUpdate=true}}
  nozzles.push({petals,glowing,open})
 }
 skin.push(sheet([[13.6,.36,2.37,.46],[14.08,.14,2.38,.42],[14.3,.03,2.39,.36],[14.95,.008,2.4,.14]].map(([d,w,y,h])=>Array.from({length:21},(_,i)=>{const a=Math.PI/2-i/20*Math.PI*2;return [w*Math.cos(a),y+h*Math.sin(a),at(d)]})),true))
 // rounded shrouds from body to nozzle
 for(const s of [-1,1])skin.push(sheet([[13,.5,.53],[13.7,.5,.515],[14.2,.49,.5],[14.4,.478,.484]].map(([d,w,h])=>Array.from({length:31},(_,i)=>{const a=Math.PI/2-i/30*Math.PI*2;return [s*.49+w*Math.cos(a),2.37+h*Math.sin(a),at(d)]})),true))

 // Airbrake: a wide panel on the spine right behind the canopy, hinged ahead.
 const board=[6.75,7.2,7.75,8.3,8.7],half=d=>domeAt(d)[1]*.86
 const across=(d,lift)=>span(-1,1,18).map(c=>[c*half(d),over(d,c*half(d))+lift,at(d)])
 const brake=new T.Group();brake.position.set(0,over(6.75,0)-.02,at(6.75));jet.add(brake)
 moving(sheet(board.map(d=>across(d,.012)),true),brake)
 {const g=sheet(board.map(d=>across(d,-.022)));g.translate(0,-brake.position.y,-brake.position.z);mesh(g,light,brake);const edge=sheet([...[across(board.at(-1),.012),across(board.at(-1),-.022)]],true);edge.translate(0,-brake.position.y,-brake.position.z);mesh(edge,light,brake)
  for(const x of [-.16,0,.16])pipe(brake,light,board.map((d,i)=>[x,over(d,x)-.05-brake.position.y,at(d+(i?i===4?-.08:0:.08))-brake.position.z]),.013,16,6)}
 const well=mesh(sheet(board.map(d=>across(d,.004).map(([x,y,z])=>[x*.97,y,z])),true),black);well.visible=false;well.castShadow=false
 const ram=mesh(new T.CylinderGeometry(.028,.034,1,12).translate(0,.5,0),chrome);ram.visible=false

 // Cockpit under the glass: seat, pilot, coaming, head-up display.
 const trim=std(0x939ba3,.08,.6),cabin=group(jet,0,.37,-.7),matt=std(0x202428,.05,.85),strap=std(0x4c5444,0,.9),helmet=std(0xb4b8b6,.1,.45),visor=std(0x14181c,.5,.15),stripe=std(0xd0b23a,.1,.6)
 {const put=(x,y,d,w,h,l,m,rx=0)=>{const o=box(cabin,m,x,y,at(d),w,h,l);o.rotation.x=rx;return o}
  put(0,2.42,4.9,.7,.06,2.5,matt);for(const s of [-1,1])put(s*.35,2.64,5.05,.08,.32,2.1,matt)
  put(0,2.85,3.78,.52,.1,.5,matt,.1);put(0,2.73,4.02,.6,.28,.1,matt)
  for(const s of [-1,0,1]){const o=put(s*.19,2.71,4.08,.165,.165,.01,new T.MeshBasicMaterial({color:s?0x123c30:0x12304a}))}
  put(0,2.98,3.8,.26,.012,.2,matt);const hud=box(cabin,new T.MeshStandardMaterial({color:0x9fd0b8,transparent:true,opacity:.22,roughness:.1,metalness:.3,depthWrite:false}),0,3.1,at(3.82),.3,.26,.012);hud.rotation.x=.5
  put(0,2.62,5.15,.46,.12,.5,strap);put(0,2.98,5.5,.44,.86,.14,matt,.28);put(0,3.38,5.62,.3,.22,.12,matt,.2);for(const s of [-1,1])put(s*.17,3.45,5.6,.04,.14,.13,stripe,.2)
  bulb(cabin,strap,0,2.92,at(5.18),.21,.27,.17);for(const s of [-1,1]){rod(cabin,strap,[s*.2,3.05,at(5.2)],[s*.27,2.8,at(4.85)],.055,.05);rod(cabin,strap,[s*.27,2.8,at(4.85)],[s*.13,2.74,at(4.55)],.045,.04);rod(cabin,strap,[s*.1,2.72,at(5.05)],[s*.14,2.72,at(4.45)],.075,.065)}
  bulb(cabin,helmet,0,3.3,at(5.18),.135,.15,.155);bulb(cabin,visor,0,3.29,at(5.1),.118,.085,.1);rod(cabin,matt,[0,3.22,at(5.06)],[0,3.05,at(5.0)],.03,.022)
  put(0,2.82,6.05,.74,.44,.62,matt);batch(cabin);mesh(facet(dome(SPINE[0],24)).translate(0,0,-.012),matt)}
 const glass=new T.MeshPhysicalMaterial({color:0x16181b,metalness:.1,roughness:.13,transparent:true,opacity:.7,depthWrite:false,envMapIntensity:1.6,side:T.FrontSide,specularIntensity:1});glass.name='Glass'
 // Dark lining on the walls of the opening.
 {const lining=matt.clone();lining.side=T.DoubleSide;const wall=GLASS.filter(q=>q[1]>.08&&q[0]<6.16);for(const s of [-1,1])mesh(sheet(wall.map(q=>{const x=ring(q,edgeOf(q,q[2]))[0]-.007;return [[s*x,q[4]-.006,at(q[0])],[s*x,2.38,at(q[0])]]})),lining)}
 const bubble=mesh(sheet(GLASS.map(q=>pane(q)),true),glass);bubble.castShadow=false;bubble.renderOrder=3
 const arch=(d,t,w=.05)=>{const i=Math.max(1,GLASS.findIndex(r=>r[0]>=d)),a=GLASS[i-1],b=GLASS[i]||a,k=clamp((d-a[0])/(b[0]-a[0]||1)),q=a.map((v,n)=>v+(b[n]-v)*k);return sheet([-w/2,w/2].map(o=>pane([d+o,...q.slice(1)],40,t)),true)}
  mesh(plain([arch(3.67,.008,.075)]),trim)
  // One seal runs round the front of the windscreen from sill to sill.
  {const rim=k=>GLASS.filter((_,i)=>i%4===0||i===GLASS.length-1).map(q=>pane(q,48,.004).at(k)),left=rim(0),right=rim(-1);pipe(jet,trim,[...left.reverse(),[0,left.at(-1)[1]+.004,at(2.203)],...right],.011,150,8)}
 // PIRATE infrared ball left of the windscreen, and the probe door on the right.
 const eye=std(0x15191d,.7,.12);bulb(jet,trim,-.19,deck(2.12,.19)-.01,at(2.12),.07,.07,.19);bulb(jet,eye,-.19,deck(2,.19)+.035,at(1.99),.052,.052,.052)

 // Aerials, probes, lights, wicks, gun port.
 const bits=group(jet)
 for(const s of [-1,1])for(const [d,y] of [[1.75,2.3],[1.95,2.72]]){const x=flank(d,y);rod(bits,chrome,[s*(x-.01),y,at(d)],[s*(x+.07),y,at(d-.03)],.012,.009,8);rod(bits,chrome,[s*(x+.07),y,at(d-.03)],[s*(x+.075),y,at(d-.17)],.01,.006,8)}
 for(const [d,y,h,l] of [[8.4,1.58,-.16,.24],[11.6,1.68,-.14,.2]])box(bits,light,0,y+h/2,at(d),.02,Math.abs(h),l)
 for(const s of [-1,1])for(const x of [1.8,2.7,3.7,4.6])rod(bits,dark,[s*x,wy(x),at(mixRow(WING,x)[2])],[s*x,wy(x),at(mixRow(WING,x)[2]+.12)],.004,.002,5)
 // blades under the intake and on the spine, upper identification bump, vents
 for(const [y,d,h,l] of [[1.5,7.25,.15,.2],[1.62,11.1,.13,.2]])skin.push(facet([[.012,y+.05,at(d-l)],[.012,y+.05,at(d+l*.5)],[.012,y-h,at(d+l*.75)],[.012,y-h,at(d+l*.2)]],false),facet([[-.012,y+.05,at(d-l)],[-.012,y+.05,at(d+l*.5)],[-.012,y-h,at(d+l*.75)],[-.012,y-h,at(d+l*.2)]],true))
 skin.push(new T.SphereGeometry(1,20,10).scale(.09,.05,.3).translate(0,over(10.2,0),at(10.2)))
 for(const s of [-1,1]){
  // flaperon actuator fairings below the wing, decoy dispensers at the root
  for(const [x,d,l] of [[2.09,11.45,2.7],[3.78,12.2,1.65]])skin.push(lathe([[-.5,.004],[-.4,.035],[-.2,.07],[0,.085],[.25,.075],[.42,.03],[.5,.004]],14).scale(.85,1,l).translate(s*x,wy(x)-.105,at(d)))
  box(bits,dark,s*1.12,1.845,at(11.9),.2,.02,.5)
  // mirror-smooth sensor windows of the tip pods

 }
 const port=mesh(new T.CylinderGeometry(.05,.05,.3,14).rotateX(Math.PI/2).translate(flank(6.7,2.46)-.01,2.46,at(6.7)),black)
 batch(bits)
 // Exhaust of the auxiliary power unit in the left wing root.
 mesh(new T.CircleGeometry(.075,18).rotateY(-Math.PI/2).translate(-flank(8.9,2.56)-.01,2.56,at(8.9)),black)

 // Undercarriage: the F-16's own wheels, main legs folding inwards into the belly,
 // nose leg aft between the ducts. Bays are real boxes with frames and plumbing.
 const legs=[],links=[],liner=std(0xa9aeab,.1,.72,{side:T.DoubleSide}),deep=std(0x5f6564,.1,.8,{side:T.DoubleSide}),primer=std(0xd6d9d6,.25,.5)
 const wheel=(parent,name,r,x,y,z,turn=0)=>{const g=group(parent,x,y,z),hold=group(g);hold.rotation.y=turn;hold.scale.setScalar(r);wheels().then(set=>{for(const o of set[name])mesh(o.geometry,o.material,hold)}).catch(()=>{});return g}
 const low=(rows,d,x)=>{const i=Math.max(1,rows.findIndex(q=>q[0]>=d)),a=rows[i-1],b=rows[i],k=clamp((d-a[0])/(b[0]-a[0])),q=a.map((v,n)=>v+(b[n]-v)*k),R=corner(d),t=clamp((Math.abs(x)-(q[1]-R))/R);return Math.abs(x)>q[1]+.02?9:q[2]+q[3]*x*x+R*(1-Math.sqrt(1-t*t))}
 const lower=TRUNK.map(r=>[r[0],r[1],r[4],r[5]])
 const keel=(d,x)=>{const q=row(d),c=clamp(Math.abs(x)/q[1])**(1/q[5]),body=q[3]-(q[3]-q[4])*Math.sqrt(Math.max(0,1-c*c))**q[6];return Math.min(body,d<11.6?low(lower,d,x):9)}
 const under=(d,x)=>Math.abs(x)>1.03?wy(Math.abs(x))-.125:Math.min(keel(d,x),1.95)
 const wells=group(jet)
 // An open-bottomed box whose rim follows the skin, with frames, hoses and bottles.
 const bay=(x0,x1,d0,d1,top,frames=6)=>{
  const X=span(x0,x1,8),D=span(d0,d1,8),y=(d,x)=>under(d,x)+.012
  for(const x of [x0,x1])mesh(sheet([D.map(d=>[x,y(d,x),at(d)]),D.map(d=>[x,top,at(d)])]),liner,wells)
  for(const d of [d0,d1])mesh(sheet([X.map(x=>[x,y(d,x),at(d)]),X.map(x=>[x,top,at(d)])]),liner,wells)
  mesh(sheet([d0,d1].map(d=>X.map(x=>[x,top,at(d)]))),deep,wells)
  for(let i=1;i<frames;i++){const d=d0+(d1-d0)*i/frames;for(const [x,s] of [[x0,1],[x1,-1]]){const b=y(d,x)+.02;box(wells,primer,x+s*.012,(b+top)/2,at(d),.024,top-b,.018)}box(wells,primer,(x0+x1)/2,top-.014,at(d),Math.abs(x1-x0),.028,.018)}
  // sealing strip round the rim
  for(const x of [x0,x1])pipe(wells,hose,D.map(d=>[x,y(d,x)+.004,at(d)]),.009,16,5)
  for(const d of [d0,d1])pipe(wells,hose,X.map(x=>[x,y(d,x)+.004,at(d)]),.009,16,5)
 }
 bay(-.25,.25,5.3,6.82,2.12,7)
 mesh(plain([sheet([[-.265,.265].map(x=>[x,1.545,at(5.28)]),[-.265,.265].map(x=>[x,2.13,at(5.28)])]),...[-.262,.262].map(x=>sheet([[5.28,6.1].map(d=>[x,1.56,at(d)]),[5.28,6.1].map(d=>[x,2.14,at(d)])]))]),black)
 for(const x of [-.215,-.19,.205])pipe(wells,x>0?hose:chrome,[[x,1.66,at(5.35)],[x,1.8,at(5.78)],[x*1.02,1.78,at(6.28)],[x,1.7,at(6.78)]],.009,20,6)
 rod(wells,primer,[.17,2.02,at(5.58)],[.17,2.02,at(6)],.045);box(wells,dark,-.17,2.02,at(5.88),.12,.12,.26)
 for(const s of [-1,1]){
  const a=s*.3,b=s*1.06;bay(Math.min(a,b),Math.max(a,b),9.35,10.39,2.17,5)
  const c=s*1.06,e=s*1.88;bay(Math.min(c,e),Math.max(c,e),9.63,10.07,2.15,5)
  for(const z of [9.43,9.49,10.31])pipe(wells,z>10?hose:chrome,[[s*.33,1.8,at(z)],[s*.46,2.08,at(z)],[s*.86,2.1,at(z)],[s*1.03,1.9,at(z)]],.01,20,6)
  rod(wells,primer,[s*.4,2.08,at(9.56)],[s*.4,2.08,at(10.11)],.055);rod(wells,chrome,[s*.4,2.08,at(9.51)],[s*.4,2.08,at(9.56)],.03);box(wells,dark,s*.62,2.12,at(10.23),.24,.08,.16)
 }
 // A door cut from the skin itself: outside in the airframe's grey, lined and ribbed within.
 const leaf=(pivot,inner,outer,d0,d1,ribs=3)=>{
  const X=span(inner,outer,7),D=span(d0,d1,6),lift=(h,f=0)=>D.map((d,i)=>X.map((x,j)=>[x+(j===7?-f:j?0:f)*Math.sign(outer-inner),under(d,x)+h,at(d+(i===6?-Math.abs(f):i?0:Math.abs(f)))])),flip=outer>inner
  const skinside=lift(-.004),back=lift(.03,.012)
  moving(sheet(skinside,!flip),pivot,leafCoat);const part=(g,m)=>mesh(g.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z),m,pivot)
  part(sheet(back,flip),liner);part(sheet([skinside[0],back[0]]),liner);part(sheet([skinside.at(-1),back.at(-1)]),liner);part(sheet([skinside.map(q=>q.at(-1)),back.map(q=>q.at(-1))]),liner);part(sheet([skinside.map(q=>q[0]),back.map(q=>q[0])]),liner)
  const inn=group(pivot,-pivot.position.x,-pivot.position.y,-pivot.position.z)
  for(let i=0;i<ribs;i++){const d=d0+(d1-d0)*(i+.5)/ribs;pipe(inn,primer,X.slice(1,-1).map(x=>[x,under(d,x)+.04,at(d)]),.014,10,5);rod(inn,chrome,[inner,under(d,inner)+.03,at(d-.04)],[inner,under(d,inner)+.03,at(d+.04)],.02)}
  for(const k of [.35,.72]){const x=inner+(outer-inner)*k;pipe(inn,primer,D.map(d=>[x,under(Math.min(d1-.04,Math.max(d0+.04,d)),x)+.036,at(Math.min(d1-.04,Math.max(d0+.04,d)))]),.01,12,5)}
  batch(inn)
 }
 // A telescopic strut between a fixed anchor and a point on something that swings.
 const link=(from,pivot,local,r=.026)=>{const g=group(jet,...from);bulb(g,primer,0,0,0,r*1.7);const sleeve=group(g);rod(sleeve,primer,[0,0,0],[0,.55,0],r,r*.92,14);rod(sleeve,chrome,[0,.53,0],[0,.57,0],r*1.12,r*1.12,14);const ram=mesh(new T.CylinderGeometry(r*.58,r*.58,1,12),chrome,g);links.push({g,pivot,local:new T.Vector3(...local),sleeve,ram})}
 {const hub=hinged(0,1.2+SIT,5.455),r=.235,ax=-1.2+r
  // trunnion, oleo with collars, polished piston, torque links and a two-sided fork
  rod(hub,primer,[-.2,0,0],[.2,0,0],.045,.045,18);rod(hub,primer,[0,.1,0],[0,-.5,.02],.072,.066,22);for(const [y,q] of [[-.06,.084],[-.3,.08],[-.47,.082]])rod(hub,chrome,[0,y,0],[0,y-.028,0],q,q,22);rod(hub,chrome,[0,-.5,.02],[0,-.68,.03],.045,.045,18)
  for(const x of [-.05,.05]){rod(hub,primer,[x,-.44,.07],[x,-.56,.2],.016);rod(hub,primer,[x,-.56,.2],[x,-.69,.08],.016)}rod(hub,chrome,[-.07,-.56,.2],[.07,-.56,.2],.02)
  rod(hub,primer,[0,-.64,.03],[0,-.72,.04],.075,.07,18)
  for(const s of [-1,1]){rod(hub,primer,[s*.03,-.69,.04],[s*.135,-.74,.05],.036);rod(hub,primer,[s*.135,-.73,.05],[s*.135,ax,.08],.032,.028);rod(hub,primer,[s*.105,ax,.08],[s*.165,ax,.08],.05,.05,16);rod(hub,chrome,[s*.16,ax,.08],[s*.178,ax,.08],.03)}
  rod(hub,chrome,[-.14,ax,.08],[.14,ax,.08],.026)
  // steering motor and its rams, hydraulic lines clipped to the leg
  rod(hub,dark,[-.12,-.36,.02],[.12,-.36,.02],.045,.045,14);for(const s of [-1,1])rod(hub,chrome,[s*.12,-.36,.02],[s*.07,-.5,.05],.014)
  for(const s of [-1,1])pipe(hub,hose,[[s*.07,.02,-.03],[s*.088,-.25,-.04],[s*.085,-.5,-.02],[s*.11,-.68,-.01],[s*.155,-.85,.04],[s*.15,ax,.05]],.008,22,6)
  // landing and taxi lamps
  rod(hub,primer,[-.11,-.24,-.075],[.11,-.24,-.075],.014);const lamp=new T.MeshBasicMaterial({color:0xfff2cf});const bright=group(hub);for(const s of [-1,1]){rod(hub,dark,[s*.085,-.24,-.05],[s*.085,-.24,-.12],.05,.056,18);bulb(bright,lamp,s*.085,-.24,-.121,.05,.05,.014)}
  const w=wheel(hub,'WHEEL_NOSE',r,0,ax,.08)
  batchStill(hub,w,bright)
  const doors=[];for(const s of [-1,1]){const d=hinged(s*.25,under(5.98,.25)+.02,6.06);leaf(d,s*.25,s*.006,5.32,6.8,4);d.userData={closed:0,open:s*1.72,from:0,to:.24};doors.push(d);link([s*.2,1.84,at(5.73)],d,[-s*.14,-.02,at(5.73)-at(6.06)],.015)}
  link([0,2.02,at(6.66)],hub,[0,-.42,.05],.03)
  legs.push({hub,wheel:w,doors,nose:true,fold:1.45,lamp:bright})}
 for(const s of [-1,1]){
  const hub=hinged(s*1.7,1.36+SIT,9.85),r=.355,ax=-1.62+.39,drop=(1.36-r)/1.23
  rod(hub,primer,[0,0,-.2],[0,0,.2],.06,.06,20);rod(hub,primer,[0,.05,0],[0,-.72,0],.084,.076,24);for(const [y,q] of [[-.09,.098],[-.4,.092],[-.69,.094]])rod(hub,chrome,[0,y,0],[0,y-.034,0],q,q,24);rod(hub,chrome,[0,-.72,0],[0,-1.0,0],.054,.054,20)
  rod(hub,primer,[0,-.97,0],[0,ax-.05,0],.07,.062,20);rod(hub,primer,[0,ax,0],[s*.1,ax,0],.056,.05,18);rod(hub,chrome,[s*.08,ax,0],[s*.24,ax,0],.036,.036,16)
  for(const z of [-.045,.045]){rod(hub,primer,[0,-.62,.07+Math.abs(z)*.2],[z,-.83,.26],.02);rod(hub,primer,[z,-.83,.26],[0,-1.06,.07],.02)}rod(hub,chrome,[-.065,-.83,.26],[.065,-.83,.26],.024)
  for(const z of [-.09,.09])pipe(hub,hose,[[-s*.04,.02,z],[-s*.07,-.35,z*1.05],[-s*.07,-.72,z*1.1],[-s*.085,-.95,z],[-s*.03,ax+.08,z*1.1],[s*.05,ax+.1,z*.9]],.0095,24,6)
  for(const y of [-.2,-.55])box(hub,dark,-s*.075,y,0,.03,.03,.22)
  const w=wheel(hub,'WHEEL_MAIN',r,s*.235,ax*drop,0,s>0?Math.PI:0)
  batchStill(hub,w).scale.y=drop // the real leg is short: 5.28 m to the fin top
  // the leg carries its own door on the outer side; it closes the slot under the wing
  {const g=group(hub);g.scale.y=drop;const h=(y,z,o)=>[s*(.128+o),y,z],Y=span(.0,-.8,6),Z=span(-.2,.2,5),out=Y.map(y=>Z.map(z=>h(y,z,.012-.3*z*z))),back=Y.map((y,i)=>Z.map((z,j)=>h(y+(i===6?.012:i?0:-.012),z*.95,-.014-.3*z*z)))
   mesh(sheet(out,s>0),trim,g);mesh(sheet(back,s<0),liner,g);for(const [p,q] of [[out[0],back[0]],[out.at(-1),back.at(-1)],[out.map(v=>v[0]),back.map(v=>v[0])],[out.map(v=>v.at(-1)),back.map(v=>v.at(-1))]])mesh(sheet([p,q]),liner,g)
   for(const y of [-.12,-.4,-.68]){box(g,primer,s*.108,y,0,.02,.022,.34);rod(g,chrome,[s*.07,y,0],[s*.11,y,0],.018)}batch(g)}
  const d=hinged(s*.3,under(9.87,.3)+.015,9.87);leaf(d,s*.305,s*1.02,9.37,10.37,4);d.userData={closed:0,open:-s*1.5,from:.04,to:.3}
  link([s*.46,2.06,at(9.47)],d,[s*.36,.05,at(9.47)-at(9.87)],.02)
  link([s*1.1,2.1,at(9.85)],hub,[-s*.05,-.44*drop,0],.036)
  legs.push({hub,wheel:w,doors:[d],side:s,fold:1.52})
 }
 batch(wells)
 mesh(rest(mergeGeometries(skin.map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q}))),coat)
 jet.position.y=-SIT
 tyre.name='Tread';chrome.name='Krom piston';burnt.name='Titanium';metal.name='Titanium'
 jet.userData={controls,legs,links,bayOpen,wells,brake,well,ram,nozzles,glass,cabin}
 return jet
}
// --- in the air -------------------------------------------------------------------
export function typhoonFrame(scene,jet,studio,profile,mobileData,canopy){
 const root=group(scene),materials=new Set(),{controls,legs,links,bayOpen,wells,brake,well,ram,nozzles,glass}=jet.userData
 root.add(jet)
 jet.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){materials.add(o.material);o.material.envMap=studio}})
 aircraftFinish(materials)
 const chute=brakingChute(root,profile,canopy),fire=exhausts(jet,profile),spark=blob('#ffffff')
 const lamp=canopy&&!matchMedia('(pointer:coarse)').matches?new T.PointLight(0xffb27a,0,9,1.7):null
 if(lamp){lamp.position.set(0,2.4,at(16.4));jet.add(lamp)}
 const nav=[-1,1].map(s=>glow(jet,s*5.38,2.13,at(11.22),s<0?0xff2e1a:0x00ffa3,.32,spark,.9)),strobe=glow(jet,0,5.98,at(16.3),0xff2710,.34,spark)
 const hot=new T.Color(),cold=new T.Color(0x090706),lit=new T.Color(0xffa24a),tip=new T.Vector3(),foot=new T.Vector3(),up=new T.Vector3(0,1,0)
 let open=0,wide=0,canard=0
 return {root,reflections(k){for(const m of materials)m.envMapIntensity=k*(m===glass?1.7:.74)},
  update(f,dt,inside){
   root.position.copy(f.pos);root.quaternion.copy(f.att);root.visible=!inside
   root.position.y+=1.9*clamp(Math.sin(f.pitch),0,1)*clamp(1-f.agl/1.3,0,1)-f.touch*.05
   chute(f);if(inside)return
   // Doors first, the nose pair a beat ahead; then the legs swing and lock.
   const door=smooth(f.gear,.0,.3);bayOpen.value=smooth(f.gear,.0,.1);wells.visible=f.gear>.002
   for(const leg of legs){
    const g=leg.nose?smooth(f.gear,.26,.91):smooth(f.gear,.27,.97)
    leg.hub.visible=wells.visible
    // Negative X folds the downward leg aft (+Z), clear of the inlet.
    if(leg.nose){leg.hub.rotation.x=-(1-g)*leg.fold;leg.hub.rotation.y=clamp(f.yaw+.65*f.bank,-1,1)*.4*(1-smooth(f.ias,5,37))*g;leg.wheel.rotation.x=-(f.noseSpin||0);leg.lamp.visible=f.phase!==0&&g>.98}
    else{leg.hub.rotation.z=-leg.side*(1-g)*leg.fold;leg.wheel.rotation.x=-(f.spin||0)}
    for(const d of leg.doors){const k=smooth(f.gear,d.userData.from,d.userData.to);d.visible=wells.visible;d.rotation.z=d.userData.closed*(1-k)+d.userData.open*k}
   }
   for(const l of links){
    l.g.visible=wells.visible;if(!l.g.visible)continue
    tip.copy(l.local).applyQuaternion(l.pivot.quaternion).add(l.pivot.position).sub(l.g.position);const n=tip.length()
    l.ram.position.copy(tip).multiplyScalar(.5);l.ram.scale.y=n;l.sleeve.scale.y=Math.min(1,n*.9/.55);l.sleeve.quaternion.setFromUnitVectors(up,tip.normalize());l.ram.quaternion.copy(l.sleeve.quaternion)
   }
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
   if(ram.visible){foot.set(0,3.25,at(7.35));tip.set(0,-.1,.95).applyEuler(brake.rotation).add(brake.position).sub(foot);ram.position.copy(foot);ram.scale.y=tip.length();ram.quaternion.setFromUnitVectors(up,tip.normalize())}
   // petals: open at idle, closed at full dry power, wide in reheat
   const target=f.burner>.03?1.07+.05*f.burner:1.02-.16*clamp(f.spool||0);open+=dt?(target-open)*(1-Math.exp(-dt*4)):target-open
   hot.copy(cold).lerp(lit,clamp((f.burner||0)*1.2+Math.max(0,(f.spool||0)-.75)*.4))
   if(Math.abs(open-wide)>.003){wide=open;for(const n of nozzles)n.open(open)}
   for(const n of nozzles){n.glowing.uniforms.c.value.copy(hot)}
   fire.update(f.time,f.burner,f.speed??f.ias,f.agl)
   if(lamp)lamp.intensity=(f.burner||0)*(.6+.05*Math.sin(f.time*47))
   for(const l of nav)l.visible=f.phase!==0
   strobe.visible=f.phase!==0&&flashes(f.time)
  }}
}
export function typhoonDisplay(jet){
 const {brake,well,ram}=jet.userData
 // Semi-recessed Meteors, ASRAAMs outboard, Paveway IVs between them.
 for(const s of [-1,1]){for(const [d,y] of [[7.1,1.5],[11.9,1.63]]){const m=arms('meteor');m.position.set(s*.86,y,at(d));jet.add(m)}
  const a=arms('asraam');a.position.set(s*4.6,1.67,at(11.4));jet.add(a);const p=arms('paveway');p.position.set(s*2.82,1.6,at(9.5));jet.add(p)}
 const pod=arms('litening');pod.position.set(0,1.3,at(8.9));jet.add(pod)
 trolleys(jet,[['meteor',2,30],['asraam',2,50],['paveway',2,70],['brimstone',2,90],['storm',1,112],['tank',1,135]],arms);jet.children.at(-1).position.y=SIT
}
