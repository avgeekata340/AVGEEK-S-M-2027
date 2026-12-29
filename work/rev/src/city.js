import {surfaces} from './finish.js'
import {greatMosques} from './cami.js'
import {fronts,frontUniforms,frontCode,shadeFront,flood} from './cephe.js'
import * as T from 'three'
import {keepOut} from './orman.js'
import {group,mesh,mat,flat,box,rod,bulb,paint,batch,pi,tau,clamp} from './geo.js'
import {day} from './daylight.js'
import {surveyed} from './region.js'
import {relief} from './engel.js'

// Real landmarks of the cities (work/maps/sehir.py): towers with their mapped
// outlines, stadiums, great mosques, shopping centres and suspension bridges.

const span=4000
// The long front of a shopping centre and the car park before it.
const inRing=(ring,p,q)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[d,w]=ring[j];if(b>q!==w>q&&p<(d-a)*(q-b)/(w-b)+a)hit=!hit}return hit}
// Which way round an outline runs: outside is (dz,-dx) times this.
const winding=ring=>Math.sign(ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+(x-ring[0][0])*(b-ring[0][1])-(a-ring[0][0])*(z-ring[0][1])},0))||1
export function forecourt(ring){
 // The longest front with open ground before it; an inner corner of an L is no entrance.
 const w=winding(ring);let score=0,best
 for(let i=0;i<ring.length-1;i++){
  const [a,b]=ring[i],[x,z]=ring[i+1],L=Math.hypot(x-a,z-b);if(L<1)continue
  const mx=(a+x)/2,mz=(b+z)/2,nx=w*(z-b)/L,nz=-w*(x-a)/L,wide=clamp(L*.8,30,110);let shut=0
  for(const v of [2,8,20,40])for(const u of [-.5,-.25,0,.25,.5])if(inRing(ring,mx+nx*v-nz*u*wide,mz+nz*v+nx*u*wide))shut++
  const s=L/(1+shut);if(s>score){score=s;best={best:L,mx,mz,nx,nz,wide,deep:44,shut}}
 }
 return best
}
// Circles that cover a shopping centre and its car park, without the ground around.
function covering(ring,fn){
 const inside=(p,q)=>inRing(ring,p,q)
 const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1]);for(let x=Math.min(...X);x<=Math.max(...X);x+=26)for(let z=Math.min(...Z);z<=Math.max(...Z);z+=26)if(inside(x,z))fn(x,z,24)
 for(let i=0;i<ring.length-1;i++){const [a,b]=ring[i],[d,w]=ring[i+1],n=Math.ceil(Math.hypot(d-a,w-b)/16);for(let k=0;k<n;k++)fn(a+(d-a)*k/n,b+(w-b)*k/n,15)}
 const f=forecourt(ring);for(let u=-f.wide/2;u<=f.wide/2;u+=20)for(const v of [12,34])fn(f.mx+f.nx*v-f.nz*u,f.mz+f.nz*v+f.nx*u,17)
}
// Ground taken by a landmark, so that streets of houses keep clear of it.
export function footprints(data){
 const grid=new Map(),size=300
 function add(x,z,r){
  for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++){
   const k=i+':'+j;(grid.get(k)||grid.set(k,[]).get(k)).push([x,z,r])
  }
 }
 const round=(ring,pad)=>{
  const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length
  add(x,z,Math.max(...ring.map(p=>Math.hypot(p[0]-x,p[1]-z)))+pad)
 }
 for(const [ring] of data.k)if(!surveyed(...ring[0]))round(ring,10)
 for(const [ring] of data.m)covering(ring,(x,z,r)=>add(x,z,r+8))
 for(const [x,z,,L] of data.s)add(x,z,L/2+25)
 for(const [x,z,,s] of data.c)if(!surveyed(x,z))add(x,z,s*.95)
 for(const [kind,x,z] of data.g)add(x,z,kind==='anitkabir'?190:30)
 return (x,z)=>grid.get(Math.floor(x/size)+':'+Math.floor(z/size))?.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||false
}

// The buildings themselves: no road may run through these.
export function bodies(data){
 const grid=new Map(),size=300,mosques=[[11967,-2375,-.27-Math.PI/2,0]]
 const add=(x,z,r,test)=>{for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++){const k=i+':'+j;(grid.get(k)||grid.set(k,[]).get(k)).push(test)}}
 const turned=(x,z,a,test)=>{const c=Math.cos(a),s=Math.sin(a);return (p,q,pad)=>test((p-x)*c+(q-z)*s,(q-z)*c-(p-x)*s,pad)}
 for(const [ring,,,mall] of [...data.k.filter(v=>!surveyed(...v[0][0])).map(v=>[v[0]]),...data.m.map(v=>[v[0],0,0,1])]){
  const own=mall?7:9
  const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length
  add(x,z,Math.max(...ring.map(p=>Math.hypot(p[0]-x,p[1]-z)))+own+8,(p,q,pad)=>{let hit=false;const R=(own+pad)**2;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[d,w]=ring[j],X=d-a,Z=w-b,u=Math.max(0,Math.min(1,((p-a)*X+(q-b)*Z)/(X*X+Z*Z||1)));if((a+X*u-p)**2+(b+Z*u-q)**2<R)return true;if(b>q!==w>q&&p<(d-a)*(q-b)/(w-b)+a)hit=!hit}return hit})
 }
 for(const [ring] of data.m){const f=forecourt(ring);add(f.mx,f.mz,f.wide/2+f.deep+8,(p,q,pad)=>{const u=(q-f.mz)*f.nx-(p-f.mx)*f.nz,v=(p-f.mx)*f.nx+(q-f.mz)*f.nz;return v>-1&&v<f.deep+pad&&Math.abs(u)<f.wide/2+3+pad})}
 for(const [x,z,a,L,W] of data.s)add(x,z,L/2+20,turned(x,z,a,(u,v,pad)=>(Math.abs(u)/(L/2+9+pad))**3.64+(Math.abs(v)/(W/2+9+pad))**3.64<1))
 for(const [x,z,a,s] of data.c)if(!surveyed(x,z))add(x,z,s*1.1+15,turned(x,z,a,(u,v,pad)=>u>-.42*s-pad&&u<.95*s+pad&&Math.abs(v)<.42*s+pad))
 for(const [x,z] of mosques)add(x,z,130,turned(x,z,-.27,(u,v,pad)=>Math.abs(u)<44+pad&&v>-92-pad&&v<44+pad))
 for(const [kind,x,z] of data.g)if(kind!=='anitkabir')add(x,z,40,(p,q,pad)=>Math.hypot(p-x,q-z)<14+pad)
 // Grounds of the great buildings, for the woods: nothing is ever planted there.
 const yards=new Map(),yard=(x,z,r)=>{for(let i=Math.floor((x-r-140)/size);i<=Math.floor((x+r+140)/size);i++)for(let j=Math.floor((z-r-140)/size);j<=Math.floor((z+r+140)/size);j++){const k=i+':'+j;(yards.get(k)||yards.set(k,[]).get(k)).push([x,z,r])}}
 for(const [x,z,,L,W] of data.s)yard(x,z,Math.hypot(L,W)/2+8)
 for(const [x,z,,s] of data.c)yard(x,z,s*1.3)
 for(const [x,z] of mosques)yard(x,z,100)
 for(const [ring] of data.m)covering(ring,yard)
 const hit=(x,z,pad=0)=>grid.get(Math.floor(x/size)+':'+Math.floor(z/size))?.some(f=>f(x,z,pad))||false
 // Is there anything at all along this line? Saves looking closely at most roads.
 hit.about=(a,b,c,d)=>{for(let i=Math.floor((Math.min(a,c)-12)/size);i<=Math.floor((Math.max(a,c)+12)/size);i++)for(let j=Math.floor((Math.min(b,d)-12)/size);j<=Math.floor((Math.max(b,d)+12)/size);j++)if(grid.has(i+':'+j))return true;return false}
 hit.front=forecourt;hit.fronts=data.m.map(([ring,,name])=>{const f=forecourt(ring);return f.shut&&[name,f.shut]})
 hit.yards=[...new Set([...yards.values()].flat())]
 hit.yard=(x,z,pad=0)=>yards.get(Math.floor(x/size)+':'+Math.floor(z/size))?.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+pad)**2)||false
 return hit
}

// Stadiums, great mosques and shopping centres stand on level ground: the earth
// is evened out below them and runs back into the hill around. Otherwise a slope
// comes up through the pitch.
export function levelled(raw,data,keep){
 // A triangle of the ground mesh must lie level as a whole, corners included.
 const reach=matchMedia('(pointer:coarse)').matches?320:190,size=400,cells=new Map(),pads=[],key=(i,j)=>i*65536+j
 const add=(x,z,r)=>{
  // Beside a runway the ground stays with the airfield; only the site itself is evened out.
  const tight=keep(x,z);let h=0;for(let k=0;k<8;k++)h+=raw(x+r*.55*Math.cos(k*.785),z+r*.55*Math.sin(k*.785))/8
  const flat=r+(tight?130:reach),far=flat+(tight?40:Math.max(110,r*.6)),o={x,z,h,flat,far};pads.push(o)
  for(let i=Math.floor((x-far)/size);i<=Math.floor((x+far)/size);i++)for(let j=Math.floor((z-far)/size);j<=Math.floor((z+far)/size);j++){const k=key(i,j);(cells.get(k)||cells.set(k,[]).get(k)).push(o)}
 }
 for(const [x,z,,L,W] of data.s)add(x,z,Math.hypot(L,W)/2)
 for(const [x,z,,s] of data.c)if(!surveyed(x,z))add(x,z,s*.95)
 for(const [ring] of data.m){const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;add(x,z,Math.min(220,Math.max(...ring.map(p=>Math.hypot(p[0]-x,p[1]-z)))))}
 // Neighbours whose grounds touch share one level.
 const lead=pads.map((_,i)=>i),find=i=>lead[i]===i?i:lead[i]=find(lead[i])
 for(const list of cells.values())for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){const p=list[a],q=list[b];if(Math.hypot(p.x-q.x,p.z-q.z)<p.flat+q.flat){p.n??=pads.indexOf(p);q.n??=pads.indexOf(q);lead[find(p.n)]=find(q.n)}}
 const sums=new Map();pads.forEach((p,i)=>{const s=sums.get(find(i))||[0,0];s[0]+=p.h*p.flat;s[1]+=p.flat;sums.set(find(i),s)});pads.forEach((p,i)=>{const s=sums.get(find(i));p.h=s[0]/s[1]})
 return (x,z)=>{
  const list=cells.get(key(Math.floor(x/size),Math.floor(z/size)));if(!list)return raw(x,z)
  let all=0,sum=0,most=0
  for(const o of list){
   const dx=x-o.x,dz=z-o.z,q=dx*dx+dz*dz;if(q>=o.far*o.far)continue
   if(q<=o.flat*o.flat)return o.h
   const d=Math.sqrt(q),u=(o.far-d)/(o.far-o.flat),w=u*u*(3-2*u),v=w**4*Math.max(.02,1.2-d/o.flat)
   all+=v;sum+=v*o.h;if(w>most)most=w
  }
  if(most<=0||all<=0)return raw(x,z)
  return most>=1?sum/all:raw(x,z)*(1-most)+sum/all*most
 }
}

// Curtain walls and tall blocks of flats, from the tiles modelled in Blender.
function facade(glass,shade=[1,1,1]){
 const mobile=matchMedia('(pointer:coarse)').matches
 const m=new T.MeshStandardMaterial({color:0xffffff,map:fronts().frontLook.value,vertexColors:true,roughness:.8,metalness:.02,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  frontUniforms(s)
  s.vertexShader='varying vec3 eyeW,outV;varying float upM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n eyeW=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;outV=mat3(modelMatrix)*normal;upM=uv.y*12.8;')
  s.fragmentShader='varying vec3 eyeW,outV;varying float upM;\n'+frontCode(!mobile,mobile?0:3)+shadeFront(s.fragmentShader.replace('#include <map_fragment>',`
   vec3 eyeN=normalize(eyeW),outW=normalize(outV);if(dot(outW,eyeN)<0.)outW=-outW;
   vec3 sideW=normalize(vec3(-outW.z,0.,outW.x)+vec3(1e-5,0.,0.)),eyeL=vec3(dot(eyeN,sideW),eyeN.y,dot(eyeN,outW)),sunL=vec3(dot(sunDir,sideW),sunDir.y,dot(sunDir,outW));
   vec2 q=vMapUv*vec2(2.,4.),gx=dFdx(q)*vec2(.1238,1.),gy=dFdy(q)*vec2(.1238,1.);
   float seedF=floor(dot(vColor.rgb,vec3(31.,57.,83.))+.37);
   Front front=frontAt(q,gx,gy,${glass?'6.':'(vColor.b>.95?4.:vColor.r<.9?1.:3.)'},seedF,upM,outW,eyeN,eyeL,sunL,${glass?'.42':'.18'},${glass?'.44':'.4'});
   ${glass?`front.glow*=mix(vec3(1.),vec3(${shade}),1.-night*.6);
   // Mechanical storeys behind louvres every eighteen floors.
   float level=mod(floor(q.y),18.);if(level>16.5){float slat=step(.35,fract(q.y*9.));front.wall=vec3(.2,.21,.22)*(.6+.5*slat);front.glow=vec3(0.);front.glass=0.;}`:''}
   diffuseColor.rgb*=front.wall;`).replace('#include <normal_fragment_begin>',`
   roughnessFactor=mix(roughnessFactor,.4,front.glass);
   #include <normal_fragment_begin>`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=front.glow+diffuseColor.rgb*(1.-front.glass)*streetWash(upM,q.x*6.4);`))
 }
 m.customProgramCacheKey=()=>glass?'office-front'+shade:'flats-front'
 return m
}
// Glows only at night: aviation lights and floodlights.
function lamp(color){
 const m=new T.MeshBasicMaterial({color})
 m.onBeforeCompile=s=>{s.uniforms.night=day.uniforms.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.35+1.6*night;')}
 return m
}
function pitchMap(){
 const m=paint(1024,680,(c,w,h)=>{
  c.fillStyle='#3f7d34';c.fillRect(0,0,w,h)
  for(let i=0;i<16;i+=2){c.fillStyle='#4a8d3d';c.fillRect(i*w/16,0,w/16,h)}
  c.strokeStyle='#eef2e8';c.lineWidth=4
  c.strokeRect(22,22,w-44,h-44);c.beginPath();c.moveTo(w/2,22);c.lineTo(w/2,h-22);c.stroke()
  c.beginPath();c.arc(w/2,h/2,86,0,tau);c.stroke()
  for(const s of [0,1]){const x=s?w-22-156:22;c.strokeRect(x,h/2-194,156,388);c.strokeRect(s?w-22-53:22,h/2-88,53,176)}
 })
 return m
}
// Seat colours of the home side.
const kit=[['RAMS',0xa3132c,0xf2a900],['Saracoğlu',0x0a2a66,0xffd200],['Chobani',0x0a2a66,0xffd200],['Tüpraş',0x151515,0xe8e8e8],['Papara',0x7a1733,0x3f9fd8],
 ['Gürsel Aksel',0xb3122b,0xf4c300],['Atatürk Olimpiyat',0x8a1d24,0x2f4f8f],['Başakşehir',0xe8681a,0x14315f],['Alsancak',0x14723a,0x1c1c1c],['Konya',0x0f6b3a,0xf0f0f0],['Bursa',0x12843c,0xf0f0f0],['Timsah',0x12843c,0xf0f0f0]]
const spare=[[0x9b1b23,0xeeeeee],[0x1b3f82,0xeeeeee],[0x1f6b3a,0xf2c200],[0xc1121f,0x14315f],[0x3a3f45,0xd97b29]]

export function city(scene,t,prefs){
 const data=t.city,mobile=matchMedia('(pointer:coarse)').matches,root=group(scene)
 const bins=new Map()
 function put(x,z,kind,item){
  const k=Math.floor(x/span)+':'+Math.floor(z/span)
  let b=bins.get(k);if(!b)bins.set(k,b={x:(Math.floor(x/span)+.5)*span,z:(Math.floor(z/span)+.5)*span,items:[],root:null})
  b.items.push([kind,item])
 }
 for(const v of data.k)if(!surveyed(...v[0][0]))put(...v[0][0],'tower',v)
 for(const v of data.m)put(...v[0][0],'mall',v)
 for(const v of data.s)put(v[0],v[1],'stadium',v)
 for(const v of data.c)if(!surveyed(v[0],v[1]))put(v[0],v[1],'mosque',v)
 for(const v of data.g)put(v[1],v[2],v[0],v)

 const office=facade(true),homes=facade(false),bronze=facade(true,[1.08,.9,.66]),teal=facade(true,[.72,1.02,1])
 const concrete=mat(0xc3beb2,.04,.86),white=mat(0xe9e9e4,.04,.66),stone=mat(0xe3dccb,.02,.82),lead=mat(0x5d6f74,.35,.55),dark=mat(0x2b2f33,.2,.7),steel=mat(0x9ea4a8,.55,.45),
  red=mat(0xb7232c,.08,.6),grass=mat(0x3f7d34,0,.95),track=mat(0xa34a35,0,.92),tan=mat(0xd6c39a,.03,.85),gold=mat(0xc9a44c,.6,.35),asphalt=mat(0x3f4246,.04,.92)
 // Glass of an entrance hall, bright inside after dark.
 const lobby=mat(0x26323b,.1,.2);lobby.onBeforeCompile=s=>{s.uniforms.night=day.uniforms.night;s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.8,.52)*.42*night;')};lobby.customProgramCacheKey=()=>'lobby-glass'
 const lit=lamp(0xfff2cf),warning=lamp(0xff3424),pitch=flood(new T.MeshStandardMaterial({map:pitchMap(),roughness:.95}),1.5,99,[1,.98,.94])
 const seats=new Map(),seat=c=>{let m=seats.get(c);if(m)return m
   // Rows of seats, and stairs between the blocks.
   m=new T.MeshStandardMaterial({color:c,roughness:.75,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 seatAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n seatAt=position;')
    s.fragmentShader='varying vec3 seatAt;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float far=fwidth(seatAt.y)*2.2,row=smoothstep(.55,.8,fract(seatAt.y*2.2));diffuseColor.rgb*=mix(1.-.45*row,.8,clamp(far*1.6,0.,1.));
     vec2 q=mod(seatAt.xz,14.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.5,.48),.6*(1.-smoothstep(.5,.9,min(q.x,14.-q.x))));}`)};m.customProgramCacheKey=()=>'stand-seats';flood(m,1.25,60,[1,.97,.9]);seats.set(c,m);return m}
 const skin=new T.MeshStandardMaterial({color:0xdfe2e4,roughness:.55,metalness:.2,side:T.DoubleSide})
 const gravel=new T.MeshStandardMaterial({color:0xa9a59b,roughness:.93,vertexColors:true}),panels=new T.MeshStandardMaterial({color:0xd3cfc6,roughness:.6,metalness:.08,vertexColors:true})
 surfaces({masonry:[concrete,stone,tan],plaster:[white,red,dark],alloy:[steel,gold,lead],cladding:[skin,panels]})
 flood(stone,.62,60);flood(lead,.55,70);flood(gold,.8,90);flood(tan,.5,50);flood(skin,.75,34,[.72,.84,1]);flood(white,.42,60,[.95,.95,1]);flood(track,1,30,[1,.98,.92]);flood(panels,.5,26,[1,.9,.76]);flood(asphalt,1.5,60);flood(gravel,.3,9);flood(dark,.12,30,[1,.85,.6]);flood(red,.5,30)
 const tints=[0xffffff,0xf3e6d0,0xd9e6f2,0xc9d2d8,0xe9d9c9,0xffffff].map(c=>new T.Color(c))

 // Walls and flat roof of an outline, joined into one mesh per material.
 function prism(acc,ring,base,h,tint,foot=6){
  let along=0
  const n=ring.length-1
  for(let i=0;i<n;i++){
   const [x,z]=ring[i],[X,Z]=ring[i+1],L=Math.hypot(X-x,Z-z),u=along/12.8,U=(along+L)/12.8,v=h/12.8
   const nx=(Z-z)/(L||1),nz=-(X-x)/(L||1)
   for(const [px,py,pz,a,b] of [[x,0,z,u,0],[X,0,Z,U,0],[X,h,Z,U,v],[x,0,z,u,0],[X,h,Z,U,v],[x,h,z,u,v]]){
    acc.p.push(px-acc.x,base+py-(py?0:foot),pz-acc.z);acc.n.push(nx,0,nz);acc.t.push(a,b);acc.c.push(tint.r,tint.g,tint.b);acc.f.push(acc.base)
   }
   along+=L
  }
  const flatRing=ring.slice(0,n).map(([x,z])=>new T.Vector2(x,z))
  // The roof lies a little below the edge of the wall, in gravel and concrete.
  const cap=acc.top,down=h>5?.9:0,g=.82+.3*(Math.abs(Math.sin(ring[0][0]*.37+ring[0][1]*.21)*917)%1)
  // Outlines run either way round; the roof must face the sky in both cases.
  for(const f of T.ShapeUtils.triangulateShape(flatRing,[]))for(const i of ((flatRing[f[1]].x-flatRing[f[0]].x)*(flatRing[f[2]].y-flatRing[f[0]].y)-(flatRing[f[1]].y-flatRing[f[0]].y)*(flatRing[f[2]].x-flatRing[f[0]].x)>0?[f[0],f[2],f[1]]:f)){
   cap.p.push(flatRing[i].x-acc.x,base+h-down,flatRing[i].y-acc.z);cap.n.push(0,1,0);cap.t.push(flatRing[i].x/9%64,flatRing[i].y/9%64);cap.c.push(g,g,g*.97);cap.f.push(acc.base)
  }
 }
 function solid(parent,acc,material){
  if(!acc.p.length)return
  const g=new T.BufferGeometry()
  for(const [name,list,size] of [['position',acc.p,3],['normal',acc.n,3],['uv',acc.t,2],['color',acc.c,3],['foot',acc.f,1]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
  const m=new T.Mesh(g,material);m.castShadow=true;parent.add(m)
 }
 // One mesh per material. Pieces are brought to the same layout first.
 function join(parts,shadows){
  const made=[],ground=o=>{while(o.parent&&o.parent!==parts)o=o.parent;return o.position.y}
  parts.traverse(o=>{if(!o.isMesh)return
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   g.setAttribute('foot',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(ground(o)),1))
   o.geometry=g;made.push(g)
  })
  const joined=batch(parts,shadows);made.forEach(g=>g.dispose());return joined
 }
 const middle=ring=>{const n=ring.length-1,q=ring.slice(0,n);return [q.reduce((s,p)=>s+p[0],0)/n,q.reduce((s,p)=>s+p[1],0)/n]}
 const scaled=(ring,[x,z],k)=>ring.map(([a,b])=>[x+(a-x)*k,z+(b-z)*k])

 // A smaller storey on the roof. It never hangs over the edge: outlines with an
 // inner corner have their middle outside, so the deepest point is tried as well.
 const upper=(ring,c,k)=>{
  const fits=q=>q.every((p,i)=>{const [a,b]=q[(i+1)%q.length];return inRing(ring,...p)&&inRing(ring,(p[0]+a)/2,(p[1]+b)/2)})
  for(const s of [1,.8]){const q=scaled(ring,c,k*s);if(fits(q)){q.at=c;return q}}
  const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1]),x0=Math.min(...X),z0=Math.min(...Z),w=Math.max(...X)-x0,d=Math.max(...Z)-z0;let deep=0,at=c
  for(let i=1;i<14;i++)for(let j=1;j<14;j++){const x=x0+w*i/14,z=z0+d*j/14;if(!inRing(ring,x,z))continue;let near=1e9;for(let n=0;n<ring.length-1;n++){const [a,b]=ring[n],[e,f]=ring[n+1],l=(e-a)**2+(f-b)**2||1,u=clamp(((x-a)*(e-a)+(z-b)*(f-b))/l,0,1);near=Math.min(near,Math.hypot(a+(e-a)*u-x,b+(f-b)*u-z))}if(near>deep){deep=near;at=[x,z]}}
  const r=deep*k,q=[[-r,-r],[r,-r],[r,r],[-r,r],[-r,-r]].map(([x,z])=>[at[0]+x*.9,at[1]+z*.9]);q.at=at;return q
 }
 // The outline moved outwards by whole metres, the same on every side.
 const grown=(ring,m)=>{const n=ring.length-1,area=ring.slice(0,n).reduce((s,[x,z],i)=>s+x*ring[i+1][1]-ring[i+1][0]*z,0),w=Math.sign(area)||1,out=[]
  for(let i=0;i<n;i++){const [a,b]=ring[(i+n-1)%n],[x,z]=ring[i],[d,e]=ring[i+1],p=Math.hypot(x-a,z-b)||1,q=Math.hypot(d-x,e-z)||1,ux=(z-b)/p+(e-z)/q,uz=-(x-a)/p-(d-x)/q,l=Math.max(.8,(ux*ux+uz*uz)/2);out.push([x+w*m*ux/l,z+w*m*uz/l])}
  out.push(out[0]);return out}
 function tower(acc,extra,[ring,h,style],n){
  const c=middle(ring),base=t.meshHeight(...c);for(const a of acc)a.base=base
  const tint=tints[n%tints.length],target=acc[style?1+n%3:0]
  prism(target,ring,base,h,tint)
  // A wider podium of shops under the office towers, and floor bands above.
  if(style&&h>70)prism(acc[1],grown(ring,5),base,10,tints[3])
  if(h>90)for(const q of [.34,.67,.985])prism(acc[5],grown(ring,.3),base+h*q,1.7,tints[1],0)
  // Paved square round the foot, and a parapet that closes the wall at the top.
  prism(acc[4],grown(ring,style?11:6),base,.16,tints[3],.5)
  prism(acc[5],grown(ring,.35),base+h-1.3,1.5,tints[1],0)
  // Homes carry balconies floor by floor on their two long sides, offices upright fins.
  let long=0,side=0;for(let i=0;i<ring.length-1;i++){const L=Math.hypot(ring[i+1][0]-ring[i][0],ring[i+1][1]-ring[i][1]);if(L>long){long=L;side=i}}
  const G=group(extra,c[0]-acc[0].x,base,c[1]-acc[0].z),A=ring[side],B=ring[side+1],turn=Math.atan2(B[1]-A[1],B[0]-A[0]);G.rotation.y=-turn
  const local=ring.map(([x,z])=>{const u=x-c[0],v=z-c[1];return [u*Math.cos(turn)+v*Math.sin(turn),v*Math.cos(turn)-u*Math.sin(turn)]}),X=local.map(p=>p[0]),Z=local.map(p=>p[1]),w=Math.max(...X),W=-Math.min(...X),d=Math.max(...Z),D=-Math.min(...Z),boxy=ring.length<7
  if(boxy&&!style&&h>24){const floors=Math.min(38,Math.floor(h/3.2)-1);for(let k=1;k<=floors;k++)for(const s of [-1,1]){const y=k*h/(floors+1),z=s>0?d:-D;for(const u of [-.48,.48]){box(G,white,(u>0?w:-W)*.55,y,z+s*.75,(w+W)*.24,.22,1.7);box(G,skin,(u>0?w:-W)*.55,y+.62,z+s*1.56,(w+W)*.24,.9,.08)}}}
  if(boxy&&style&&h>30){const n=Math.min(9,Math.max(3,Math.round((w+W)/7)));for(const s of [-1,1])for(let k=0;k<=n;k++)box(G,steel,-W+(w+W)*k/n,h/2+2,(s>0?d:-D)+s*.28,.34,h-4,.6)}
  // Way in, on the longest wall: glazed lobby under a canopy on two posts.
  const mid=[(local[side][0]+local[side+1][0])/2,local[side][1]],s0=winding(ring)*Math.sign((B[1]-A[1])*-Math.sin(turn)-(B[0]-A[0])*Math.cos(turn))||1,wide=Math.min(13,long*.45)
  box(G,lobby,mid[0],2.4,mid[1]+s0*.2,wide*.8,4.8,.6);box(G,white,mid[0],5.1,mid[1]+s0*2.5,wide,.45,5.2);for(const s of [-1,1])rod(G,steel,[mid[0]+s*wide*.43,0,mid[1]+s0*4.7],[mid[0]+s*wide*.43,5,mid[1]+s0*4.7],.16,.16,6)
  // Air handlers, tank and window-cleaning crane on the roof, towards the corners.
  for(let k=0,m=Math.min(4,local.length-1);k<m;k++){const p=local[Math.floor(k*(local.length-1)/m)];if([[-1.3,-1],[1.3,-1],[1.3,1],[-1.3,1]].every(([u,v])=>inRing(local,p[0]*.74+u,p[1]*.74+v)))box(G,k%2?steel:skin,p[0]*.74,h+.4,p[1]*.74,2.6,1.9,1.9)}
  if(h>70&&boxy){rod(G,steel,[w*.6,h-1,0],[w*.6,h+3,0],.35,.3,6);rod(G,steel,[w*.6,h+3,0],[w*1.08,h+3.6,0],.22,.16,5)}
  // Plant room, and for the tallest a narrower crown with a mast.
  const crown=upper(ring,c,.55);prism(target,crown,base+h,h>140?12:4,tint)
  const g=group(extra,crown.at[0]-acc[0].x,base+h,crown.at[1]-acc[0].z)
  if(h>140){rod(g,steel,[0,12,0],[0,12+h*.12,0],.9,.25,6);box(g,warning,0,13+h*.12,0,1.6,1.6,1.6)}
  else if(h>55)box(g,warning,0,5,0,1.3,1.3,1.3)
 }
 function mall(acc,extra,[ring,h,name]){
  const c=middle(ring),base=t.meshHeight(...c);for(const a of acc)a.base=base
  // Paved ground all round, shop windows at the street, cladding in two colours above.
  const far=ring.reduce((s,p)=>s+Math.hypot(p[0]-c[0],p[1]-c[1]),0)/ring.length,pick=Math.abs(Math.round(c[0]/37+c[1]/53)),hue=[[.86,.84,.8],[.62,.64,.66],[.8,.72,.6],[.9,.9,.9]][pick%4],accent=[red,dark,steel,tan][pick%4]
  prism(acc[4],grown(ring,6),base,.17,tints[3],.5)
  prism(acc[5],ring,base,h,new T.Color(...hue))
  prism(acc[1],grown(ring,.35),base+.3,4.1,tints[0],0)
  for(const [y,k] of [[4.5,.7],[h-1.1,.5],[h*.62,.3]])prism(acc[5],grown(ring,k),base+y,k>.4?.75:.35,tints[0],0)
  prism(acc[5],upper(ring,c,.55),base+h-.9,3.2,tints[3])
  prism(acc[3],upper(ring,c,.2),base+h+2.3,2.2,tints[0])
  const {best,mx,mz,nx,nz,wide:PW}=forecourt(ring)
  const g=group(extra,mx-acc[0].x+nx*1.2,base,mz-acc[0].z+nz*1.2);g.rotation.y=Math.atan2(nx,nz)
  // Pilasters along every wall, narrow windows between some of them.
  {const w=group(extra,-acc[0].x,base,-acc[0].z),round=winding(ring);for(let i=0;i<ring.length-1;i++){const [x,z]=ring[i],[X,Z]=ring[i+1],L=Math.hypot(X-x,Z-z),n=Math.floor(L/9);if(n<1)continue
   const a=-Math.atan2(Z-z,X-x);const ox=round*(Z-z)/L,oz=-round*(X-x)/L
   for(let k=0;k<=n;k++){const u=k/n,m=box(w,k%4?white:accent,x+(X-x)*u+ox*.2,h/2+2.4,z+(Z-z)*u+oz*.2,k%4?.45:1.1,h-5,.7);m.rotation.y=a
    if(k<n&&(k+pick)%3===0){const v=(k+.5)/n,s=box(w,dark,x+(X-x)*v+ox*.05,h*.68,z+(Z-z)*v+oz*.05,Math.min(6,L/n-2),h*.22,.5);s.rotation.y=a}}
  }}
  // Survey names are cut at 28 letters: the board carries the short, whole name.
  const title=(name.replace(/\s+((İş|Kültür|Yaşam)\s+)?(ve\s+)?Alışveriş.*$/i,' AVM').replace(/\s+AV$/,' AVM').replace(/( AVM)\b.*$/,'$1').trim()||name).toLocaleUpperCase('tr-TR')
  const sign=paint(512,96,(q,w,H)=>{q.fillStyle='#b7232c';q.fillRect(0,0,w,H);q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='700 54px Arial';q.fillText(title,w/2,H/2+2,w-40)})
  const wide=clamp(best*.32,14,34),board=new T.MeshBasicMaterial({map:sign});board.userData.own=true
  mesh(g,new T.PlaneGeometry(wide,wide*96/512),board,0,h+wide*.095+.4,.6);box(g,dark,0,h+wide*.095+.4,.2,wide+.8,wide*.19+.8,.5);for(const u of [-.4,0,.4])rod(g,steel,[u*wide,h-1,-.2],[u*wide,h+wide*.19,-.2],.18,.18,5)
  box(g,dark,0,3.2,0,Math.min(34,best*.45),6.4,.8);box(g,white,0,6.8,1.8,Math.min(40,best*.52),.6,4.4)
  // Car park in front: asphalt with bays, cars, islands and lamps.
  const PD=34
  box(g,concrete,0,.05,4,PW,.3,6)
  {
   box(g,asphalt,0,.02,7+PD/2,PW,.24,PD)
   for(const [z,s] of [[12,1],[23,-1],[34,1]]){const n=Math.floor(PW/2.7);for(let k=0;k<=n;k++)box(g,white,-PW/2+k*2.7,.15,z,.1,.03,4.6)
    for(let k=0;k<n;k++){const q=Math.abs(Math.sin(k*12.9898+z*7.3+c[0])*43758.5)%1;if(q<.55){const m=[white,dark,steel,skin,white,dark,skin,red][Math.floor(q*97)%8],x=-PW/2+(k+.5)*2.7;box(g,m,x,.75,z,1.75,.75,4.2);box(g,dark,x,1.35,z-.15*s,1.5,.55,2.2)}}}
   for(const u of [-.34,0,.34]){rod(g,steel,[u*PW,0,17.5],[u*PW,8,17.5],.12,.08,5);box(g,lit,u*PW,8,17.5,1.6,.16,.5)}
  }
  // Glazed front hall and long skylights.
  box(g,lobby,0,h*.42,.35,Math.min(26,best*.35),h*.7,.5);for(let k=-3;k<=3;k++)box(g,steel,k*Math.min(26,best*.35)/7,h*.42,.7,.18,h*.7,.2)
  // Air handlers stand on the roof, never beyond its edge.
  const inside=(x,z)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[q,w]=ring[j];if(b>z!==w>z&&x<(q-a)*(z-b)/(w-b)+a)hit=!hit}return hit}
  for(let i=0;i<44;i++){const u=(Math.floor(i/4)/10-.5)*best*.84,v=-7-(i%4+.5*(i*.37%1))*far*.42,co=Math.cos(g.rotation.y),si=Math.sin(g.rotation.y);if([[-3,-3],[3,-3],[3,3],[-3,3]].every(([a,b])=>inside(mx+nx*1.2+(u+a)*co+(v+b)*si,mz+nz*1.2-(u+a)*si+(v+b)*co))){box(g,i%3?steel:skin,u,h+.1,v,5,2,3);if(i%3===0)box(g,steel,u,h-.2,v-5,1,1,8)}}
 }
 // A ring between two superellipses, at two heights.
 function band(parent,material,a0,b0,y0,a1,b1,y1,from=0,to=1){
  const n=56,p=[],curve=(a,b,y,q)=>{const c=Math.cos(q*tau),s=Math.sin(q*tau);return [a*Math.sign(c)*Math.abs(c)**.55,y,b*Math.sign(s)*Math.abs(s)**.55]}
  for(let i=Math.round(from*n);i<Math.round(to*n);i++){
   const q=i/n,r=(i+1)/n,A=curve(a0,b0,y0,q),B=curve(a0,b0,y0,r),C=curve(a1,b1,y1,r),D=curve(a1,b1,y1,q)
   p.push(...A,...B,...C,...A,...C,...D)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
  return mesh(parent,g,material)
 }
 function stadium(extra,o,[x,z,angle,L,W,name]){
  const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z);g.rotation.y=-angle
  const found=kit.find(k=>name.includes(k[0])),[main,trim]=found?[found[1],found[2]]:spare[Math.abs(Math.round(x/97+z/53))%spare.length]
  const big=L>=150&&W>=110
  const plane=(m,w,d,y)=>{const q=mesh(g,new T.PlaneGeometry(w,d),m,0,y,0);q.rotation.x=-pi/2;q.castShadow=false}
  box(g,concrete,0,-2.4,0,L+14,5,W+14)
  plane(track,Math.min(L-20,122),Math.min(W-16,82),.16);plane(pitch,Math.min(105,L-30),Math.min(68,W-26),.3)
  if(big){
   const A=L/2,B=W/2,a=Math.min(64,A-22),b=Math.min(46,B-20),H=clamp((A-a)*.5,10,32)
   const ma=a+(A-a)*.52,mb=b+(B-b)*.52,H1=H*.46
   band(g,seat(main),a,b,1.4,ma,mb,H1);band(g,seat(trim),ma,mb,H1,ma+1.2,mb+1.2,H1+2.6);band(g,seat(main),ma+1.2,mb+1.2,H1+2.6,A-3,B-3,H)
   band(g,white,a,b,0,a,b,1.4)
   // Facade: a concrete base, the club band and a light skin with ribs.
   band(g,concrete,A,B,0,A,B,H*.3);band(g,seat(main),A,B,H*.3,A+1.5,B+1.5,H*.48);band(g,skin,A+1.5,B+1.5,H*.48,A+4,B+4,H+4)
   band(g,white,a+(A-a)*.22,b+(B-b)*.22,H+6.5,A+6,B+6,H+4)
   band(g,lit,a+(A-a)*.22,b+(B-b)*.22,H+6.2,a+(A-a)*.26,b+(B-b)*.26,H+6.2)
   for(let k=0;k<28;k++){
    const q=(k+.5)/28*tau,c=Math.cos(q),s=Math.sin(q),px=(A+3)*Math.sign(c)*Math.abs(c)**.55,pz=(B+3)*Math.sign(s)*Math.abs(s)**.55
    rod(g,steel,[px,0,pz],[px*1.02,H+10,pz*1.02],.55,.4,5);rod(g,steel,[px*1.02,H+10,pz*1.02],[px*.72,H+6.2,pz*.72],.2,.2,4)
   }
  }else{
   const d=Math.min(18,(W-72)/2+8)
   for(const s of [-1,1]){
    if(s>0&&W<95)continue
    for(let k=0;k<5;k++)box(g,k%4===1?seat(trim):seat(main),0,1+k*1.5,s*(39+k*d/6),Math.min(96,L-26),1.5,d/6+.4)
    box(g,white,0,11.5,s*(39+d*.55),Math.min(100,L-24),.5,d);for(const u of [-40,0,40])rod(g,steel,[u,0,s*(40+d)],[u,11.5,s*(40+d)],.3,.3,6)
   }
   for(const a of [-1,1])for(const b of [-1,1]){
    const px=a*Math.min(L/2-6,62),pz=b*Math.min(W/2-4,44)
    rod(g,steel,[px,0,pz],[px,30,pz],.6,.3,6);box(g,lit,px,31,pz,4.5,2.6,.6)
   }
  }
  for(const s of [-1,1]){const px=s*Math.min(52,(L-30)/2);for(const u of [-3.7,3.7])rod(g,white,[px,0,u],[px,2.5,u],.1,.1,5);rod(g,white,[px,2.5,-3.7],[px,2.5,3.7],.1,.1,5)}
 }
 const dome=new T.SphereGeometry(1,20,8,0,tau,0,pi/2)
 // Seen as part of the great set below; this copy only tells the aircraft what is solid.
 function mosque(extra,o,[x,z,angle,size]){
  const g=group(o.root,x-o.x,t.meshHeight(x,z),z-o.z);g.rotation.y=-angle;g.scale.setScalar(size/70)
  for(const [geometry,material] of t.shrines.uluk){const m=mesh(g,geometry,material);m.castShadow=m.receiveShadow=false;m.layers.set(keepOut);m.userData.shared=true}
 }
 const shapes={
  mosque,stadium,
  galata(extra,o,[,x,z]){
   const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z)
   rod(g,tan,[0,-4,0],[0,45,0],8.6,8.2,24);rod(g,stone,[0,45,0],[0,46.4,0],9.6,9.8,24);rod(g,tan,[0,46.4,0],[0,52,0],7.4,7.4,24)
   for(let k=0;k<14;k++){const q=k/14*tau;box(g,dark,Math.cos(q)*7.5,49,Math.sin(q)*7.5,1.2,3,1.2)}
   rod(g,lead,[0,52,0],[0,65,0],8.2,.2,24);rod(g,gold,[0,65,0],[0,68,0],.3,.05,5)
  },
  camlica(extra,o,[,x,z]){
   const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z)
   rod(g,white,[0,0,0],[0,221,0],13,7,20)
   for(const [y,r] of [[60,18],[150,21],[168,19],[186,16]]){const m=bulb(g,white,0,y,0,r,6,r*.7);m.rotation.y=.6;rod(g,dark,[0,y-1,0],[0,y+1,0],r*1.01,r*1.01,20)}
   rod(g,steel,[0,221,0],[0,300,0],4,2.4,10);rod(g,red,[0,300,0],[0,369,0],2,.4,8)
   for(const y of [221,300,369])box(g,warning,0,y,0,3,3,3)
  },
  atakule(extra,o,[,x,z]){
   const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z)
   rod(g,white,[0,0,0],[0,100,0],6,4.5,14);bulb(g,skin,0,108,0,15,9,15);rod(g,dark,[0,107,0],[0,109,0],15.2,15.2,24);rod(g,steel,[0,115,0],[0,135,0],1,.2,6)
   box(g,warning,0,136,0,1.5,1.5,1.5)
  },
  anitkabir(extra,o,[,x,z]){
   const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z)
   // Ceremonial square, the Hall of Honour in its colonnade, and the Lions' Road.
   box(g,tan,0,.6,0,150,1.2,100);box(g,concrete,0,.9,0,120,1.1,72)
   const hall=group(g,100,0,0)
   box(hall,tan,0,3,0,56,6,76);for(let i=-7;i<=7;i++)for(const s of [-1,1])box(hall,tan,s*24,13,i*4.8,2.6,14,2.4)
   for(let i=-4;i<=4;i++)for(const s of [-1,1])box(hall,tan,i*5.6,13,s*34,2.6,14,2.4)
   box(hall,dark,0,13,0,40,14,58);box(hall,tan,0,22.4,0,52,4.8,73)
   for(const s of [-1,1]){box(g,tan,0,5,s*58,150,8,9);for(let i=-9;i<=9;i++)box(g,dark,i*7.6,4.6,s*53.4,3,5,.3)}
   for(const [a,b] of [[-78,-58],[-78,58],[78,-58],[78,58],[-78,0]]){box(g,tan,a,6,b,13,12,13);rod(g,track,[a,12,b],[a,17,b],9,0,4)}
   box(g,concrete,-190,.7,0,200,.6,13);for(let i=0;i<12;i++)for(const s of [-1,1])box(g,stone,-270+i*15,1.8,s*9,2.6,1.8,1.4)
   rod(g,white,[-30,0,0],[-30,34,0],.5,.2,8);box(g,red,-25,31,0,10,6,.2)
  }
 }
 function build(b){
  const holder=b.root=group(root,b.x,0,b.z),extra=new T.Group()
  holder.add(extra)
  const acc=[0,1,2,3,4,5].map(()=>({x:b.x,z:b.z,p:[],n:[],t:[],c:[],f:[],base:0}));for(const a of acc)a.top=acc[4]
  let n=0
  for(const [kind,item] of b.items){
   if(kind==='tower')tower(acc,extra,item,n++)
   else if(kind==='mall')mall(acc,extra,item)
   else shapes[kind](extra,b,item)
  }
  solid(holder,acc[0],homes);solid(holder,acc[1],office);solid(holder,acc[2],bronze);solid(holder,acc[3],teal);solid(holder,acc[4],gravel);solid(holder,acc[5],panels)
  // One mesh per material.
  if(extra.children.length)join(extra,true)
  if(t.solids)t.solids.add(b.solid=relief(()=>b.root?[b.root]:[],{x:b.x,z:b.z,r:span/2+220,cell:4,surface:t.ground}))
 }
 function release(b){
  t.solids?.drop(b.solid);b.solid=null
  root.remove(b.root);b.root.traverse(o=>{if(!o.isMesh)return
   if(o.userData.shared)return
   o.geometry.dispose();if(o.material.userData.own){o.material.map.dispose();o.material.dispose()}
  });b.root=null
 }

 // Suspension bridges are few and seen from far away: built once, up front.
 function bridge([ax,az,bx,bz,main,top,deck,name]){
  const L=Math.hypot(bx-ax,bz-az),g=group(root,(ax+bx)/2,0,(az+bz)/2),parts=new T.Group()
  g.add(parts);g.rotation.y=-Math.atan2(bz-az,bx-ax)
  const half=Math.min(main/2,L*.4),paintwork=name.startsWith('1915')?red:name.startsWith('Yavuz')?concrete:steel
  const ground=u=>t.meshHeight((ax+bx)/2+(bx-ax)/L*u,(az+bz)/2+(bz-az)/L*u)
  box(parts,asphalt,0,deck,0,L,1.2,34);box(parts,paintwork,0,deck-2.4,0,L,3.6,28)
  for(const s of [-1,1]){box(parts,white,0,deck+1.4,s*16.6,L,1.2,.5);for(let u=-L/2+20;u<L/2;u+=42)box(parts,lit,u,deck+2.6,s*16.6,1.2,1.2,1.2)}
  // Earth ramps down to the streets at both ends, and piers under side spans.
  for(const s of [-1,1]){
   const end=s*L/2,drop=deck-ground(end)
   if(drop>4){const run=Math.min(420,drop*7),ramp=box(parts,asphalt,end+s*run/2,deck-drop/2,0,Math.hypot(run,drop),1.6,30);ramp.rotation.z=-s*Math.atan2(drop,run)}
   for(let u=half+90;u<L/2;u+=80)if(deck-ground(s*u)>5)box(parts,concrete,s*u,(deck+ground(s*u))/2-3,0,5,deck-ground(s*u),22)
  }
  for(const s of [-1,1]){
   const x=s*half
   for(const w of [-1,1])rod(parts,paintwork,[x,-6,w*23],[x,top,w*18],6,3.8,4)
   for(const y of [deck-6,deck+(top-deck)*.55,top-4])box(parts,paintwork,x,y,0,6,6,y<deck?44:38)
   box(parts,concrete,x,1,0,26,6,62);box(parts,warning,x,top+3,0,3,3,3)
   if(name.startsWith('1915'))for(let k=0;k<4;k++)box(parts,white,x,deck+(top-deck)*(.12+.23*k),0,9.4,(top-deck)*.09,42)
  }
  for(const w of [-1,1]){
   const z=w*17.5,sag=deck+5,cable=u=>sag+(top-sag)*(u/half)**2
   for(let u=-half;u<half-1;u+=half/14)rod(parts,paintwork,[u,cable(u),z],[u+half/14,cable(u+half/14),z],.9,.9,5)
   for(let u=-half+34;u<half;u+=34)rod(parts,steel,[u,deck,z],[u,cable(u),z],.18,.18,3)
   for(const s of [-1,1]){rod(parts,paintwork,[s*half,top,z],[s*L/2,deck+1,z],.9,.9,5);for(let u=half+40;u<L/2;u+=40){const q=(u-half)/(L/2-half);rod(parts,steel,[s*u,deck,z],[s*u,top+(deck+1-top)*q,z],.18,.18,3)}}
  }
  join(parts,false)
  // The deck and the towers are solid; there is room to fly under and between.
  const c=(bx-ax)/L,e=(bz-az)/L,cx=(ax+bx)/2,cz=(az+bz)/2
  t.solids?.test((x,y,z)=>{
   const u=(x-cx)*c+(z-cz)*e,v=Math.abs((z-cz)*c-(x-cx)*e);if(v>30||Math.abs(u)>L/2||y>top)return false
   return v<18&&y>deck-5&&y<deck+2||Math.abs(Math.abs(u)-half)<6&&v>14&&v<28
  })
 }
 let bridged=false
 const grand=greatMosques(root,t,data.c.filter(v=>!surveyed(v[0],v[1])),mobile)
 function update(p,all){
  if(!bridged){bridged=true;data.u.forEach(bridge)}
  const reach=mobile||prefs.fast?7500:8000+9000*prefs.range
  grand(p,reach+1500)
  let next,near=Infinity
  for(const b of bins.values()){
   const d=Math.hypot(b.x-p.x,b.z-p.z)
   if(b.root){if(d>reach+6000)release(b);else b.root.visible=d<reach+1500}
   else if(d<reach){if(all&&d<9000)build(b);else if(d<near){near=d;next=b}}
  }
  if(next)build(next)
  // No tree of the woods may grow through a landmark.
  for(const b of bins.values())if(b.root&&!b.kept){b.kept=true;b.root.traverse(m=>{if(m.isMesh)m.layers.enable(keepOut)});t.standing=(t.standing||0)+1}
  for(const b of bins.values())if(!b.root)b.kept=false
 }
 return update
}
