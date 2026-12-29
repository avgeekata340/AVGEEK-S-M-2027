import {surfaces} from './finish.js'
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
 for(const [ring] of data.m)round(ring,15)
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
 for(const [ring] of [...data.k.filter(v=>!surveyed(...v[0][0])),...data.m]){
  const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length
  add(x,z,Math.max(...ring.map(p=>Math.hypot(p[0]-x,p[1]-z))),(p,q)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[d,w]=ring[j];if(b>q!==w>q&&p<(d-a)*(q-b)/(w-b)+a)hit=!hit}return hit})
 }
 for(const [x,z,a,L,W] of data.s)add(x,z,L/2+20,turned(x,z,a,(u,v,pad)=>(Math.abs(u)/(L/2+9+pad))**3.64+(Math.abs(v)/(W/2+9+pad))**3.64<1))
 for(const [x,z,a,s] of data.c)if(!surveyed(x,z))add(x,z,s*1.1+15,turned(x,z,a,(u,v,pad)=>u>-.42*s-pad&&u<.95*s+pad&&Math.abs(v)<.42*s+pad))
 for(const [x,z] of mosques)add(x,z,130,turned(x,z,-.27,(u,v,pad)=>Math.abs(u)<44+pad&&v>-92-pad&&v<44+pad))
 for(const [kind,x,z] of data.g)if(kind!=='anitkabir')add(x,z,40,(p,q,pad)=>Math.hypot(p-x,q-z)<14+pad)
 // Grounds of the great buildings, for the woods: nothing is ever planted there.
 const yards=new Map(),yard=(x,z,r)=>{for(let i=Math.floor((x-r-140)/size);i<=Math.floor((x+r+140)/size);i++)for(let j=Math.floor((z-r-140)/size);j<=Math.floor((z+r+140)/size);j++){const k=i+':'+j;(yards.get(k)||yards.set(k,[]).get(k)).push([x,z,r])}}
 for(const [x,z,,L,W] of data.s)yard(x,z,Math.hypot(L,W)/2+8)
 for(const [x,z,,s] of data.c)yard(x,z,s*1.1)
 for(const [x,z] of mosques)yard(x,z,100)
 for(const [ring] of data.m){const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;yard(x,z,Math.max(...ring.map(p=>Math.hypot(p[0]-x,p[1]-z))))}
 const hit=(x,z,pad=0)=>grid.get(Math.floor(x/size)+':'+Math.floor(z/size))?.some(f=>f(x,z,pad))||false
 // Is there anything at all along this line? Saves looking closely at most roads.
 hit.about=(a,b,c,d)=>{for(let i=Math.floor((Math.min(a,c)-12)/size);i<=Math.floor((Math.max(a,c)+12)/size);i++)for(let j=Math.floor((Math.min(b,d)-12)/size);j<=Math.floor((Math.max(b,d)+12)/size);j++)if(grid.has(i+':'+j))return true;return false}
 hit.yard=(x,z,pad=0)=>yards.get(Math.floor(x/size)+':'+Math.floor(z/size))?.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+pad)**2)||false
 return hit
}

// Stadiums, great mosques and shopping centres stand on level ground: the earth
// is evened out below them and runs back into the hill around. Otherwise a slope
// comes up through the pitch.
export function levelled(raw,data,keep){
 const size=400,cells=new Map(),pads=[],key=(i,j)=>i*65536+j
 const add=(x,z,r)=>{
  // Beside a runway the ground stays with the airfield; only the site itself is evened out.
  const tight=keep(x,z);let h=0;for(let k=0;k<8;k++)h+=raw(x+r*.55*Math.cos(k*.785),z+r*.55*Math.sin(k*.785))/8
  const flat=r+(tight?70:95),far=flat+(tight?40:Math.max(110,r*.6)),o={x,z,h,flat,far};pads.push(o)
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
   float seedF=floor(dot(vColor.rgb,vec3(31.,57.,83.)));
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
 flood(stone,.62,60);flood(lead,.55,70);flood(gold,.8,90);flood(tan,.5,50);flood(skin,.75,34,[.72,.84,1]);flood(white,.42,60,[.95,.95,1]);flood(track,1,30,[1,.98,.92])
 const tints=[0xffffff,0xf3e6d0,0xd9e6f2,0xc9d2d8,0xe9d9c9,0xffffff].map(c=>new T.Color(c))

 // Walls and flat roof of an outline, joined into one mesh per material.
 function prism(acc,ring,base,h,tint,foot=6){
  let along=0
  const n=ring.length-1
  for(let i=0;i<n;i++){
   const [x,z]=ring[i],[X,Z]=ring[i+1],L=Math.hypot(X-x,Z-z),u=along/12.8,U=(along+L)/12.8,v=h/12.8
   const nx=(Z-z)/(L||1),nz=-(X-x)/(L||1)
   for(const [px,py,pz,a,b] of [[x,0,z,u,0],[X,0,Z,U,0],[X,h,Z,U,v],[x,0,z,u,0],[X,h,Z,U,v],[x,h,z,u,v]]){
    acc.p.push(px-acc.x,base+py-(py?0:foot),pz-acc.z);acc.n.push(nx,0,nz);acc.t.push(a,b);acc.c.push(tint.r,tint.g,tint.b)
   }
   along+=L
  }
  const flatRing=ring.slice(0,n).map(([x,z])=>new T.Vector2(x,z))
  // The roof lies a little below the edge of the wall, in gravel and concrete.
  const cap=acc.top,down=h>5?.9:0,g=.82+.3*(Math.abs(Math.sin(ring[0][0]*.37+ring[0][1]*.21)*917)%1)
  // Outlines run either way round; the roof must face the sky in both cases.
  for(const f of T.ShapeUtils.triangulateShape(flatRing,[]))for(const i of ((flatRing[f[1]].x-flatRing[f[0]].x)*(flatRing[f[2]].y-flatRing[f[0]].y)-(flatRing[f[1]].y-flatRing[f[0]].y)*(flatRing[f[2]].x-flatRing[f[0]].x)>0?[f[0],f[2],f[1]]:f)){
   cap.p.push(flatRing[i].x-acc.x,base+h-down,flatRing[i].y-acc.z);cap.n.push(0,1,0);cap.t.push(flatRing[i].x/9%64,flatRing[i].y/9%64);cap.c.push(g,g,g*.97)
  }
 }
 function solid(parent,acc,material){
  if(!acc.p.length)return
  const g=new T.BufferGeometry()
  for(const [name,list,size] of [['position',acc.p,3],['normal',acc.n,3],['uv',acc.t,2],['color',acc.c,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
  const m=new T.Mesh(g,material);m.castShadow=true;parent.add(m)
 }
 // One mesh per material. Pieces are brought to the same layout first.
 function join(parts,shadows){
  const made=[]
  parts.traverse(o=>{if(!o.isMesh)return
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   o.geometry=g;made.push(g)
  })
  const joined=batch(parts,shadows);made.forEach(g=>g.dispose());return joined
 }
 const middle=ring=>{const n=ring.length-1,q=ring.slice(0,n);return [q.reduce((s,p)=>s+p[0],0)/n,q.reduce((s,p)=>s+p[1],0)/n]}
 const scaled=(ring,[x,z],k)=>ring.map(([a,b])=>[x+(a-x)*k,z+(b-z)*k])

 function tower(acc,extra,[ring,h,style],n){
  const c=middle(ring),base=t.meshHeight(...c),tint=tints[n%tints.length],target=acc[style?1+n%3:0]
  prism(target,ring,base,h,tint)
  // A wider podium of shops under the office towers, and floor bands above.
  if(style&&h>70)prism(acc[1],scaled(ring,c,1.3),base,10,tints[3])
  if(h>90)for(const q of [.34,.67,.985])prism(acc[5],scaled(ring,c,1.015),base+h*q,1.7,tints[1],0)
  // Plant room, and for the tallest a narrower crown with a mast.
  prism(target,scaled(ring,c,.55),base+h,h>140?12:4,tint)
  const g=group(extra,c[0]-acc[0].x,base+h,c[1]-acc[0].z)
  if(h>140){rod(g,steel,[0,12,0],[0,12+h*.12,0],.9,.25,6);box(g,warning,0,13+h*.12,0,1.6,1.6,1.6)}
  else if(h>55)box(g,warning,0,5,0,1.3,1.3,1.3)
 }
 function mall(acc,extra,[ring,h,name]){
  const c=middle(ring),base=t.meshHeight(...c)
  prism(acc[5],ring,base,h,tints[1])
  prism(acc[5],scaled(ring,c,.55),base+h-.9,3.2,tints[3])
  prism(acc[3],scaled(ring,c,.2),base+h+2.3,2.2,tints[0])
  let best=0,edge
  for(let i=0;i<ring.length-1;i++){const L=Math.hypot(ring[i+1][0]-ring[i][0],ring[i+1][1]-ring[i][1]);if(L>best){best=L;edge=i}}
  const [a,b]=[ring[edge],ring[edge+1]],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
  let nx=(b[1]-a[1])/best,nz=-(b[0]-a[0])/best
  if((mx-c[0])*nx+(mz-c[1])*nz<0){nx=-nx;nz=-nz}
  const g=group(extra,mx-acc[0].x+nx*1.2,base,mz-acc[0].z+nz*1.2);g.rotation.y=Math.atan2(nx,nz)
  const sign=paint(512,96,(q,w,H)=>{q.fillStyle='#b7232c';q.fillRect(0,0,w,H);q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='700 54px Arial';q.fillText(name.toLocaleUpperCase('tr-TR'),w/2,H/2+2,w-24)})
  const wide=clamp(best*.6,16,60),board=new T.MeshBasicMaterial({map:sign});board.userData.own=true
  mesh(g,new T.PlaneGeometry(wide,wide*96/512),board,0,h-wide*.1-1,.2)
  box(g,dark,0,3.2,0,Math.min(34,best*.45),6.4,.8);box(g,white,0,6.8,1.8,Math.min(40,best*.52),.6,4.4)
  // Air handlers stand on the roof, never beyond its edge.
  const inside=(x,z)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[q,w]=ring[j];if(b>z!==w>z&&x<(q-a)*(z-b)/(w-b)+a)hit=!hit}return hit}
  for(let i=0;i<5;i++){const u=((i*.37)%1-.5)*best*.5,v=-8-i*5,co=Math.cos(g.rotation.y),si=Math.sin(g.rotation.y);if([[-3,-3],[3,-3],[3,3],[-3,3]].every(([a,b])=>inside(mx+nx*1.2+(u+a)*co+(v+b)*si,mz+nz*1.2-(u+a)*si+(v+b)*co)))box(g,steel,u,h+.1,v,5,2,4)}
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
 function mosque(extra,o,[x,z,angle,size]){
  const g=group(extra,x-o.x,t.meshHeight(x,z),z-o.z);g.rotation.y=-angle
  const w=size*.72,h=size*.3,r=w*.3
  const cap=(px,py,pz,rr,rh)=>{const m=mesh(g,dome,lead,px,py,pz);m.scale.set(rr,rh,rr)}
  box(g,stone,0,h/2-1,0,w,h+2,w);box(g,stone,0,h+size*.05,0,w*.72,size*.1,w*.72)
  rod(g,stone,[0,h+size*.1,0],[0,h+size*.19,0],r*1.02,r*1.02,20);cap(0,h+size*.19,0,r,r*.86)
  rod(g,gold,[0,h+size*.19+r*.86,0],[0,h+size*.27+r*.86,0],.5,.08,6)
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){cap(a*w*.34,h+size*.06,b*w*.34,w*.17,w*.14);for(let k=-2;k<=2;k++)box(g,dark,a*(w/2+.05)+(a?0:k*w*.16),h*.55,b*(w/2+.05)+(b?0:k*w*.16),a?.2:w*.05,h*.42,b?.2:w*.05)}
  for(const a of [-1,1])for(const b of [-1,1])cap(a*w*.38,h,b*w*.38,w*.1,w*.1)
  // Courtyard with its arcade.
  for(const s of [-1,1]){box(g,stone,w/2+w*.36,size*.07,s*w*.46,w*.72,size*.14,w*.08);for(let k=0;k<5;k++)cap(w*.58+k*w*.13,size*.14,s*w*.46,w*.045,w*.04)}
  box(g,stone,w*1.22,size*.07,0,w*.08,size*.14,w)
  rod(g,stone,[w*.86,0,0],[w*.86,size*.08,0],size*.06,size*.06,10);cap(w*.86,size*.11,0,size*.07,size*.04)
  const posts=size>46?[[-1,-1],[-1,1],[1,-1],[1,1]]:[[1,-1],[1,1]]
  for(const [a,b] of posts){
   const px=a>0?w*(size>52?1.2:.54):-w*.54,pz=b*w*.54,H=size*(a>0&&size>52?1.15:1.45)
   rod(g,stone,[px,-1,pz],[px,H,pz],size*.028,size*.022,10)
   for(const k of size>46?[.55,.72,.87]:[.66,.85])rod(g,stone,[px,H*k,pz],[px,H*k+size*.022,pz],size*.024,size*.046,10)
   rod(g,lead,[px,H,pz],[px,H+size*.22,pz],size*.028,.06,10)
  }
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
  const acc=[0,1,2,3,4,5].map(()=>({x:b.x,z:b.z,p:[],n:[],t:[],c:[]}));for(const a of acc)a.top=acc[4]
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
 function update(p,all){
  if(!bridged){bridged=true;data.u.forEach(bridge)}
  const reach=mobile||prefs.fast?7500:8000+9000*prefs.range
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
