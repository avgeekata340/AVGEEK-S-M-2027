import {surfaces} from './finish.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,mesh,mat,flat,glow,mix,box,rod,bulb,paint,blob,batch,rng,tau,pi,clamp} from './geo.js'
import {airports,strips,worldPoint,fieldsNear,airside} from './airports.js'
import {fieldMargin} from './land.js'
import {day} from './daylight.js'
import {cell,origin,west,north,surveyed} from './region.js'
import {boxes} from './engel.js'
import lines from './chartlines.json'
import lanes from './lanes.json'
import groves from './groves.json'
import schools from './schools.json'
// Houses, mosques, greenhouses, roads and trees of one 5 km cell. Cells are
// built ahead of the aircraft in small steps and released behind it.
const widths=[17,14,11,8,6.5,6,4.6,4.5],rail=6,dirt=7
// Pieces that make a box into a home, in unit sizes.
function joined(...parts){
 return mergeGeometries(parts.map(([w,h,d,x,y,z,tilt=0])=>new T.BoxGeometry(w,h,d).rotateX(tilt).translate(x,y,z)))
}
const hash=(i,j)=>(Math.imul(i+9001,73856093)^Math.imul(j+9001,19349663))>>>0
const margin=(x,z,m)=>fieldsNear(x,z).some(a=>Math.abs(x-a.x)<5200&&Math.abs(z-a.z)<5200&&fieldMargin(x,z,a)<m)
// Nothing of the town inside the fence: houses and mosques keep a little way out.
const near=(x,z,m)=>margin(x,z,m)||airside(x,z,m>-100?60:0)
// No tree anywhere on or around an airport.
const bare=(x,z)=>margin(x,z,350)||airside(x,z,450)
export const campuses=schools.filter(([x,z],i)=>Math.abs(x)<60000&&Math.abs(z)<50000&&!near(x,z,-125)&&!schools.slice(0,i).some(([u,v])=>Math.hypot(x-u,z-v)<130))
function adana(t){
 const homes=new Map(),ways=new Map(),woods=new Map(),yards=new Map(),taken=new Map()
 const id=(x,z)=>Math.floor((z-north)/cell)*78+Math.floor((x-west)/cell),put=(m,x,z,v)=>{const k=id(x,z);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)}
 const block=(x,z)=>Math.floor(x/130)*1000+Math.floor(z/130)
 for(const [x,z] of campuses)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)taken.set(block(x+130*i,z+130*j),(taken.get(block(x+130*i,z+130*j))||[]).concat([[x,z]]))
 for(let i=0;i<t.town.length;i+=3){
  const x=t.town[i],z=t.town[i+1]
  if(Math.abs(x)>=60000||Math.abs(z)>=50000||taken.get(block(x,z))?.some(([u,v])=>Math.abs(x-u)<62&&Math.abs(z-v)<60)||Math.hypot(x-11880,z+2250)<120)continue
  put(homes,x,z,[x,z,t.town[i+2]===2])
  if(i%12===0&&(i%24===0||((x-11156)**2+(z+1815)**2>8300**2&&x>-41000)))put(yards,x+11,z+9,[x+11,z+9])
 }
 for(const [x,z] of groves)if(Math.abs(x)<60000&&Math.abs(z)<50000)put(woods,x,z,[x,z])
 for(const [k,type] of ['motorway','trunk','primary','secondary','rural','avenue','','lane'].entries()){
  if(!type)continue
  for(const path of (lines[type]||lanes[type]).split('M').slice(1)){
   const p=path.trim().split(/\s+/).map(v=>v.split(',').map(Number))
   let run=null,last=NaN
   for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2500))
    for(let j=0;j<n;j++){
     const q=[a+(c-a)*j/n,b+(d-b)*j/n],e=[a+(c-a)*(j+1)/n,b+(d-b)*(j+1)/n],x=(q[0]+e[0])/2,z=(q[1]+e[1])/2
     if(Math.abs(x)>=60000||Math.abs(z)>=50000){last=NaN;continue}
     const w=id(x,z)
     if(w!==last){run=[k,[q]];put(ways,x,z,run);last=w}
     run[1].push(e)
    }
   }
  }
 }
 return {homes,ways,woods,yards}
}
function facadeMap(){
 const rand=rng(34819)
 const m=paint(1152,256,(c,W,h)=>{
  const w=384
  c.fillStyle='#dbd7c9';c.fillRect(0,0,w,h)
  for(let j=0;j<3000;j++){c.fillStyle='rgba(65,47,36,.08)';c.fillRect(rand()*w,rand()*h,3,2)}
  c.fillStyle='#8a857c';c.fillRect(0,3,w,6)
  for(let i=0;i<2;i++){
   let x=24+i*191;c.fillStyle='#9a9289';c.fillRect(x+4,58,140,118)
   c.fillStyle='#58534c';c.fillRect(x,49,136,113)
   c.fillStyle='#e2e4db';c.fillRect(x+6,54,128,109)
   for(let k=0;k<2;k++){
    let g=c.createLinearGradient(0,62,0,160);g.addColorStop(0,'#22282a');g.addColorStop(.35,'#516571');g.addColorStop(1,k?'#7e8383':'#39444b')
    c.fillStyle=g;c.fillRect(x+11+k*61,60,56,96)
    c.fillStyle='#dddacc42';c.fillRect(x+11+k*61,60,9,96)
   }
   c.fillStyle='#f0eadd';c.fillRect(x-4,161,146,7)
  }
  const sky=(x,y,ww,hh)=>{const g=c.createLinearGradient(0,y,0,y+hh);g.addColorStop(0,'#1d262c');g.addColorStop(.45,'#56707f');g.addColorStop(1,'#333d44');c.fillStyle=g;c.fillRect(x,y,ww,hh)}
  // A newer block: ribbon windows in dark frames and a coloured stripe.
  c.fillStyle='#e4e2dc';c.fillRect(w,0,w,h)
  c.fillStyle='#b9b4aa';c.fillRect(w,0,w,14);c.fillStyle='#34383b';c.fillRect(w+14,52,300,112);sky(w+20,58,288,100)
  c.fillStyle='#34383b';for(let k=1;k<6;k++)c.fillRect(w+20+k*48,58,5,100)
  c.fillStyle='#c9a46e';c.fillRect(w+328,0,40,h);c.fillStyle='#9d7d4f';for(let y=0;y<h;y+=16)c.fillRect(w+328,y,40,3)
  c.fillStyle='#f6f4ee';c.fillRect(w+8,164,312,9)
  // An older house: tall windows with shutters and stone lintels.
  const o=2*w
  c.fillStyle='#e6dccb';c.fillRect(o,0,w,h)
  for(let j=0;j<1800;j++){c.fillStyle='rgba(90,66,48,.09)';c.fillRect(o+rand()*w,rand()*h,4,3)}
  c.fillStyle='#b7a890';c.fillRect(o,4,w,7)
  for(let i=0;i<3;i++){
   const x=o+30+i*124
   c.fillStyle='#cfc2a8';c.fillRect(x-4,40,74,13);c.fillRect(x-2,176,70,10)
   c.fillStyle='#4a3a2c';c.fillRect(x,54,66,122);sky(x+6,60,54,110);c.fillStyle='#e9e4d6';c.fillRect(x+31,60,4,110);c.fillRect(x+6,100,54,4)
   const wood=['#3f6b52','#7b4a32','#3d5a78'][i]
   c.fillStyle=wood;c.fillRect(x-22,56,19,118);c.fillRect(x+69,56,19,118)
   c.fillStyle='rgba(0,0,0,.28)';for(let y=62;y<170;y+=10){c.fillRect(x-22,y,19,3);c.fillRect(x+69,y,19,3)}
  }
 })
 m.wrapS=m.wrapT=T.RepeatWrapping;return m
}
// Unit footprint, wall top at 0, ridge along x at 1.
function hip(){
 const p=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.24,1,0],[.24,1,0]],f=[[0,4,1],[1,4,5],[1,5,2],[2,5,3],[3,5,4],[3,4,0]]
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f.flat().flatMap(i=>p[i]),3));g.computeVertexNormals();return g
}
// Four joined tunnels: ridges run along x, gutters between them.
function vault(){
 const pos=[],uv=[],spans=4,n=4,quad=(a,b,c,d,v)=>{pos.push(...a,...b,...c,...a,...c,...d);uv.push(0,v,1,v,1,v,0,v,1,v,0,v)}
 const ring=[[.5,0,.1]]
 for(let k=0;k<spans;k++)for(let i=0;i<=n;i++){const a=pi*i/n;if(k&&!i)continue;ring.push([.5-(k+(1-Math.cos(a))/2)/spans,.6+.4*Math.sin(a),.35+.6*Math.sin(a)])}
 ring.push([-.5,0,.1])
 for(let i=0;i<ring.length-1;i++){const [z,y,v]=ring[i],[Z,Y]=ring[i+1];quad([-.5,y,z],[.5,y,z],[.5,Y,Z],[-.5,Y,Z],v)
  if(!i||i===ring.length-2)continue
  for(const s of [-.5,.5]){const p=[[s,0,z],[s,y,z],[s,Y,Z],[s,0,Z]];if(s>0)p.reverse();quad(...p,.2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
function mosque(light){
 // One metre is one unit for a 20 m hall. Instances scale the whole building.
 const g=group(new T.Group()),stone=mat(0xe3dccb,.02,.82),lead=mat(0x5d6f74,.35,.58)
 box(g,stone,0,2.6,0,20,7.2,20);box(g,stone,0,7.4,0,15,2.6,15);rod(g,stone,[0,8.6,0],[0,10.4,0],7.1,7.1,12)
 bulb(g,lead,0,10.3,0,7,6,7)
 for(const x of [-7.6,7.6])for(const z of [-7.6,7.6])bulb(g,lead,x,6,z,2.4,2.2,2.4)
 box(g,stone,0,1.7,12.6,18,5.4,5.4);for(const x of [-6,0,6])bulb(g,lead,x,4.4,12.6,2.6,2,2.4)
 rod(g,stone,[11.4,-1,9],[11.4,6,9],1.5,1.4,8);rod(g,stone,[11.4,6,9],[11.4,31,9],1.02,.86,8)
 for(const y of [20,27])rod(g,stone,[11.4,y,9],[11.4,y+1,9],1,1.75,8)
 rod(g,lead,[11.4,31,9],[11.4,38,9],1.1,.05,8)
 surfaces({masonry:[stone],alloy:[lead]})
 // Coarse domes are enough for thousands of instances.
 g.traverse(o=>{if(o.geometry?.type==='SphereGeometry')o.geometry=new T.SphereGeometry(1,light?7:12,light?3:6,0,tau,0,pi/2)})
 return batch(g,false).children.map(o=>[o.geometry,o.material])
}
export function settlements(scene,t,prefs){
 const mobile=matchMedia('(pointer:coarse)').matches,town=adana(t),active=new Map(),queue=[]
 delete t.town
 const walls=mat(0xffffff,.03,.86,{map:facadeMap()}),roofs=mat(0xffffff,.04,.9),tile=mat(0xffffff,.03,.88),gear=mat(0x958b79,.17,.71)
 // Windows keep their size. Repeats follow the real width and floor height.
 walls.onBeforeCompile=s=>{
  Object.assign(s.uniforms,day.uniforms)
  const own='varying vec2 pane;varying float homeId,up,facing,style,trade;\n'
  s.vertexShader=own+s.vertexShader
  // Three facades share the atlas; many blocks keep shops on the ground floor.
  s.fragmentShader=own+'uniform float night;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec4 wallTone=textureGrad(map,vec2((fract(vMapUv.x)*.99+.005+style)/3.,fract(vMapUv.y)),dFdx(vMapUv)*vec2(.333,1.),dFdy(vMapUv)*vec2(.333,1.));
   if(trade>0.&&up<3.3&&facing<.5){
    float bay=fract(vMapUv.x*2.);
    vec3 glass=mix(vec3(.018,.028,.042),vec3(.1,.14,.17),smoothstep(.4,2.6,up));
    vec3 board=trade<.25?vec3(.45,.02,.02):trade<.5?vec3(.02,.1,.36):trade<.75?vec3(.02,.22,.08):vec3(.7,.26,.01);
    wallTone.rgb=up>2.45?mix(board,vec3(.8),step(.3,bay)*step(bay,.7)*step(2.72,up)*step(up,3.02)*step(.5,fract(vMapUv.x*23.))):(bay<.06||bay>.94||up<.3)?vec3(.16,.14,.12):glass;
   }
   diffuseColor*=wallTone;
   // Separate painted plaster from blue glazing, including street shopfronts.
   float paneMask=smoothstep(.005,.038,wallTone.b-wallTone.r)*(1.-facing);
   `).replace('#include <normal_fragment_begin>',`
    roughnessFactor=mix(roughnessFactor,.17,paneMask);
    #include <normal_fragment_begin>`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(trade>0.&&up>.3&&up<2.45&&facing<.5)totalEmissiveRadiance+=night*vec3(.55,.4,.22);
   if(night>.01){
    vec2 w=vec2(pane.x*2.,pane.y),i=floor(w),q=fract(w);
    float r=fract(sin(dot(i+homeId,vec2(12.9898,78.233)))*43758.5453),aa=max(fwidth(w.x),fwidth(w.y));
    float lit=step(.60,r)*step(.17,q.x)*step(q.x,.86)*step(.36,q.y)*step(q.y,.79);
    lit=mix(lit,.105,smoothstep(.25,.9,aa));
    totalEmissiveRadiance+=night*lit*mix(vec3(1.,.66,.31),vec3(.85,.93,1.),step(.93,r))*(.55+.5*fract(r*31.));
   }`)
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   float breadth=length(instanceMatrix[abs(normal.x)>.5?2:0].xyz);
   vMapUv=uv*vec2(max(1.,floor(breadth/6.4+.5)),max(1.,floor((length(instanceMatrix[1].xyz)-2.)/3.15+.5)));
   up=(position.y+.5)*length(instanceMatrix[1].xyz)-2.;facing=step(.5,abs(normal.y));
   float pick=fract(instanceMatrix[3].x*.0317+instanceMatrix[3].z*.0193);
   style=floor(pick*3.);if(length(instanceMatrix[1].xyz)<10.&&style==1.)style=2.;
   float sells=fract(pick*7.77);trade=length(instanceMatrix[1].xyz)>10.5&&sells<.62?sells/.62+.001:0.;
   pane=vMapUv;homeId=floor(fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071)*97.)+2.*abs(normal.x)+normal.z;if(abs(normal.y)>.5)homeId=-1e5,pane=vec2(0.);`)
 }
 const plastic=mat(0xffffff,.02,.42),shade=flat(0x161410,{transparent:true,opacity:.36,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})
 const balcony=joined([1,.24,1,0,0,.5]),rail=joined([.98,.86,.07,0,.62,.97])
 const iron=mat(0x4a4f55,.68,.45)
 const heater=joined([1.7,.08,1.5,0,.55,.2,.62]),tank=new T.CylinderGeometry(.34,.34,1.8,6,1,true).rotateZ(pi/2).translate(0,1.12,-.42)
 const stack=joined([.62,1.7,.62,0,.85,0]),dish=new T.CylinderGeometry(.55,.55,.07,6).rotateX(1.05).translate(0,.75,0)
 const doorway=joined([1.5,2.3,.16,0,1.15,0],[2.3,.14,1.1,0,2.55,.5]),signboard=joined([1,.72,.16,0,0,0],[1,.1,1.1,0,-.55,.5])
 const sill=mat(0xd8d2c4,0,.8),panel=new T.MeshStandardMaterial({color:0x1d2c44,metalness:.55,roughness:.3}),zinc=new T.MeshStandardMaterial({color:0xc9ced1,metalness:.5,roughness:.4}),brick=mat(0x8a4a36,0,.8),wood=mat(0x4a3426,0,.8),paintwork=mat(0xffffff,0,.8)
 const shops=[0xc0272d,0x1d5fa8,0x1f7a46,0xe4771d,0x7b2f6b,0xf0c020].map(c=>new T.Color(c))
 // Balconies, doors, shop fronts, chimneys and rooftop fittings of the homes
 // of one cell. Only drawn from close by.
 function fit(root,houses,pitched,level,rand){
  // Phones skip the small pieces: the facade shader already draws the shops.
  if(mobile)return []
  const meshes=[],share=1
  function add(geo,material,list,colors){
   if(!list.length)return
   const m=layer(root,geo,material,list.length,!!colors),a=m.instanceMatrix.array
   for(const [k,[x,y,z,w,h,d,c,s,tint]] of list.entries()){set(a,k,x,y,z,w,h,d,c,s);if(colors)tint.toArray(m.instanceColor.array,k*3)}
   meshes.push(m)
  }
  // A point given in the home's own axes: along the front, and out from it.
  const at=(x,v,c,s,u,out)=>[x+u*c-out*s,v+u*s+out*c]
  const balconies=[],rails=[],doors=[],signs=[],solar=[],tanks=[],chimneys=[],dishes=[]
  // Share the balcony budget over the whole cell.
  let wanted=0
  for(const [,,w,,h,kind] of houses){const floors=Math.round((h-.6)/3.15);if(kind!==2&&floors>=3&&w>9)wanted+=(Math.min(9,floors)-1)*1.5*(w>17?2:1)}
  const some=Math.min(1,22000*share/(wanted||1))
  for(const [x,v,w,d,h,kind,,y,c,s] of houses){
   if(kind===2)continue
   const floors=Math.max(1,Math.round((h-.6)/3.15))
   if(rand()<share){const [px,pz]=at(x,v,c,s,(rand()-.5)*w*.4,d/2+.06);doors.push([px,y-.1,pz,1,1,1,c,s])}
   if(floors<3)continue
   if(w>9&&rand()<some){
    const sides=rand()<.5?[-1,1]:[1],columns=w>17?[-.25,.25]:[(rand()<.5?-1:1)*.2],wide=Math.min(6.5,w*(w>17?.3:.46))
    for(const side of sides)for(const q of columns){
     const [px,pz]=at(x,v,c,s,w*q,side*d/2)
     for(let f=1;f<floors&&f<9;f++){const item=[px,y+f*3.15+.05,pz,wide,1,1.3,side*c,side*s];balconies.push(item);rails.push(item)}
    }
   }
   if(floors>=4&&rand()<.34*share){const [px,pz]=at(x,v,c,s,0,d/2+.08);signs.push([px,y+3.1,pz,w*.86,1,1,c,s,shops[Math.floor(rand()*6)]])}
  }
  for(const [x,v,w,d,h,,,y,c,s] of level){
   const top=y+h+.86
   if(h<40&&rand()<.7*share){const [px,pz]=at(x,v,c,s,-w*.22,-d*.16);solar.push([px,top,pz,1,1,1,1,0]);tanks.push([px,top,pz,1,1,1,1,0])
    if(w>13){const [qx,qz]=at(x,v,c,s,w*.02,-d*.16);solar.push([qx,top,qz,1,1,1,1,0]);tanks.push([qx,top,qz,1,1,1,1,0])}}
   if(rand()<.4*share){const [px,pz]=at(x,v,c,s,w*(rand()-.5)*.6,d*.3);dishes.push([px,top,pz,1,1,1,c,s])}
  }
  for(const [x,v,w,d,h,,,y,c,s] of pitched){
   if(rand()<.75*share){const [px,pz]=at(x,v,c,s,w*.2*(rand()<.5?-1:1),d*.14);chimneys.push([px,y+h+.2,pz,1,1,1,c,s])}
   if(rand()<.18*share){const [px,pz]=at(x,v,c,s,w*.1,-d*.2);solar.push([px,y+h+.9,pz,1,1,1,1,0]);tanks.push([px,y+h+.9,pz,1,1,1,1,0])}
  }
  add(balcony,sill,balconies);add(rail,iron,rails);add(doorway,wood,doors);add(signboard,paintwork,signs,true);add(heater,panel,solar);add(tank,zinc,tanks);add(stack,brick,chimneys);add(dish,zinc,dishes)
  return meshes
 }
 const cube=new T.BoxGeometry(),gable=hip(),arch=vault(),sheet=new T.PlaneGeometry().rotateX(-pi/2),shrine=mosque(mobile)

 cube.setIndex(Array.from(cube.index.array).filter((v,i)=>i<18||i>=24));cube.clearGroups()
 const glaze=[0xeadac6,0xd3c9ab,0xf1e8d7,0xd1a581,0xbfc1bc,0xced4ce,0xe8d3a6,0xf4f1ea].map(c=>new T.Color(c)),slab=[0xeee4d6,0xb16f57,0xafafa5,0xbbac97,0xc9c9c9].map(c=>new T.Color(c)),clay=[0x9c4a34,0xa85a3e,0x8c4030,0xb06c4e,0x7d4a3a].map(c=>new T.Color(c)),metal=[0xb9c2c6,0x8fa3ad,0xc7c3b8,0x9fb0a4,0xd2d4d2].map(c=>new T.Color(c))
 surfaces({masonry:[roofs,brick,sill],cladding:[tile],alloy:[gear,zinc,iron],plaster:[paintwork,wood],glass:[panel]})
 const earth=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const soils=[0x987950,0xb49f78,0x8f884d,0xada07b,0x7a8145].map(c=>new T.Color(c)),pavings=[0x6d6c69,0x7c7a75,0x5f5f5e,0x8a867e].map(c=>new T.Color(c))
 const asphalt=new T.MeshLambertMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,map:t.aerial_asphalt_01})
 asphalt.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    float u=abs(vMapUv.x);
    vec3 base=texture2D(map,vMapUv*vec2(.63,.087)).rgb;
    float aa=fwidth(u);
    float border=1.-smoothstep(.015,.029+aa,abs(u-.84));
    float divider=(1.-smoothstep(.011,.022+aa,u))*step(.64,fract(vMapUv.y*.099));
    diffuseColor.rgb=mix(vec3(.094,.094,.088)+base*.24,vec3(.248,.227,.19),smoothstep(.91,1.,u));
    diffuseColor.rgb+=vec3(.43)*(divider+border)*(1.-smoothstep(.02,.32,aa));`)
 }
 const plain=(color,k)=>new T.MeshLambertMaterial({color,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:k})
 const paving=[asphalt,plain(0x787574,-5),plain(0x6a5d50,-5),plain(0xb59c76,-4)]
 const canopy=foliage(),leafShade=flat(0x171507,{map:blob('#ffffff',18),transparent:true,opacity:.57,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),leaf=new T.PlaneGeometry(1,1)
 // The far corners of each footprint slide along the shadow direction.
 const slant=s=>{Object.assign(s.uniforms,day.uniforms);s.vertexShader='uniform vec2 shadeDir;\n'+s.vertexShader.replace('#include <project_vertex>','vec4 foot=instanceMatrix*vec4(position.x,0.,position.z,1.);vec2 rel=(instanceMatrix*vec4(position.x,0.,position.z,0.)).xz;foot.xz+=shadeDir*instanceMatrix[1].y*step(0.,dot(rel,shadeDir));vec4 mvPosition=modelViewMatrix*foot;gl_Position=projectionMatrix*mvPosition;')}
 shade.onBeforeCompile=slant
 // Hoops every few metres, and gutters darker than the film.
 plastic.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 film;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n film=vec2(position.x*length(instanceMatrix[0].xyz)/3.,uv.y);')
  s.fragmentShader='varying vec2 film;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float aa=fwidth(film.x);diffuseColor.rgb*=.62+.38*smoothstep(.1,.8,film.y);diffuseColor.rgb*=1.-.3*(1.-smoothstep(.05,.09+aa,abs(fract(film.x)-.5)))*(1.-smoothstep(.2,.7,aa));')
 }
 plastic.defines={...plastic.defines,USE_UV:''}
 const film=[0xd8ddd6,0xc6d2cc,0xe2e2d8,0xb7c8c0,0xcfd2c2].map(c=>new T.Color(c))
 const sodium=new T.ShaderMaterial({uniforms:{night:day.uniforms.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 c;uniform float night;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float d=max(1.,-p.z);
   gl_PointSize=clamp(3.+3600./d,2.7,46.);float h=fract(position.x*.173+position.z*.311);
   c=mix(vec3(1.,.58,.22),vec3(.95,.93,.82),step(.8,h))*night*(.8+.75*exp(-d*.00035))*(1.-smoothstep(21000.,29000.,d));}`,
  fragmentShader:`varying vec3 c;void main(){float a=1.-min(1.,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c,a*a*.42+smoothstep(.62,.95,a));}`})
 // Column-major transform for a footprint turned about the vertical axis.
 function set(a,i,x,y,z,w,h,d,c,s){
  i*=16;a[i]=w*c;a[i+2]=w*s;a[i+5]=h;a[i+8]=-d*s;a[i+10]=d*c;a[i+12]=x;a[i+13]=y;a[i+14]=z;a[i+15]=1
 }
 function layer(root,geo,material,n,colors){
  const m=new T.InstancedMesh(geo,material,n)
  if(colors)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
  if(material.transparent)m.renderOrder=-2000 // the ground's own shade lies under the clouds
  m.frustumCulled=true;m.boundingSphere=root.userData.sphere;root.add(m);return m
 }
 function* build(z){
  const {i,j}=z,o=origin(i,j),ox=(i+.5)*cell,oz=(j+.5)*cell,rand=rng(hash(i,j)),root=z.root=group(scene,ox,0,oz)
  z.main=[];root.visible=false
  root.userData.sphere=new T.Sphere(new T.Vector3(0,t.meshHeight(ox,oz),0),cell*.71+900)
  if(!o)return
  // Local offset of a surveyed point, mirrored where the land repeats.
  const X=x=>(x-o.X)*o.fx,Z=v=>(v-o.Z)*o.fz,open=(x,v)=>!near(x+ox,v+oz,-60)&&!t.occupied(x+ox,v+oz)
  const lots=[],metres=cell/65536
  const strips=[]
  if(o.core)for(const [k,p] of town.ways.get(o.id)||[])strips.push([k,p.map(([x,v])=>[X(x),Z(v)])])
  else{
   const b=new Uint8Array(t.ways(o.id)||0),v=new DataView(b.buffer)
   for(let q=0;q<b.length;){
    const k=b[q],n=b[q+1],p=[];q+=2
    for(let e=0;e<n;e++,q+=4)p.push([(v.getUint16(q,true)*cell/65535-2500)*o.fx,(v.getUint16(q+2,true)*cell/65535-2500)*o.fz])
    strips.push([k,p])
   }
  }
  // Ground taken by main roads, in 20 m squares.
  const road=new Set(),spot=(x,v)=>(Math.floor(x/20)+500)*1000+Math.floor(v/20)+500
  for(const [k,p] of strips){
   if(k>4)continue
   for(let e=1;e<p.length;e++){
    const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,d=Math.hypot(dx,dz)||1
    for(let q=0;q<=d;q+=9)for(const side of [-9,0,9])road.add(spot(x+dx*q/d-dz/d*side,v+dz*q/d+dx/d*side))
   }
  }
  if(o.core){
   for(const [x,v,factory] of town.homes.get(o.id)||[]){
    const metro=Math.min(Math.hypot(x-11156,v+1815),Math.hypot(x+50768,v-19104),Math.hypot(x+27144,v-5939)*2),urban=metro<6900
    const w=(factory?26:urban?15:9)+rand()*9,h=factory?9+rand()*6:urban?6+Math.floor(rand()**2*14)*3.15:4+rand()*5
    // In the city two blocks stand wall to wall.
    if(urban&&!factory){const depth=11+rand()*4,a=w*(.7+rand()*.2),b=w*1.5-a
     lots.push([X(x)-a/2,Z(v),a,depth,h,0,0],[X(x)+b/2,Z(v),b,depth,Math.max(6,h+(rand()<.5?-3.15:3.15)),0,0])}
    else lots.push([X(x),Z(v),w,w*(.63+rand()*.41),h,factory?2:0,0])
   }
  }
  if(o.far){
   // Towns stand in blocks, buildings wall to wall along their streets; the
   // villages around them keep their separate houses.
   const step=36,most=mobile?2100:6400,pieces=mobile?1:2,pu=128,pv=52,dist=600
   let wanted=0
   for(let v=-cell/2+100;v<cell/2;v+=200)for(let x=-cell/2+100;x<cell/2;x+=200){
    const [town,,water]=t.country(x+ox,v+oz)
    if(town>=38&&water<=90)wanted+=town>110?Math.min(.95,town/190)*40000/(pu*pv)*2*pieces:Math.min(.82,town/230)*(200/step)**2
   }
   const share=Math.min(1,most/(wanted||1))
   yield
   // Each district has its own street grid.
   for(let a=Math.floor((ox-cell/2)/dist);a<=Math.floor((ox+cell/2)/dist);a++){
    for(let b=Math.floor((oz-cell/2)/dist);b<=Math.floor((oz+cell/2)/dist);b++){
     const turn=(Math.imul(a*7+b*131,2654435761)>>>26)/64*pi/2,c=Math.cos(turn),sn=Math.sin(turn),cx=(a+.5)*dist,cz=(b+.5)*dist
     for(let i=-4;i<=4;i++)for(let j=-8;j<=8;j++){
      const wx=cx+i*pu*c-j*pv*sn,wz=cz+i*pu*sn+j*pv*c,x=wx-ox,v=wz-oz
      if(Math.abs(wx-cx)>dist/2-30||Math.abs(wz-cz)>dist/2-30||x<-cell/2||x>=cell/2||v<-cell/2||v>=cell/2)continue
      const [town,,water]=t.country(wx,wz)
      if(town<=110||water>90||rand()>Math.min(.95,town/190)*share)continue
      const floors=town>165?4+Math.floor(rand()**2*6):2+Math.floor(rand()*2.4),long=pu-14
      for(const side of [-1,1]){
       let from=-long/2
       for(let q=0;q<pieces;q++){
        const len=q===pieces-1?long/2-from:long*(.36+rand()*.28),depth=11.5+rand()*2.5,mid=from+len/2,off=side*(pv/2-13)
        from+=len
        const px=x+mid*c-off*sn,pz=v+mid*sn+off*c
        if([-.45,0,.45].some(u=>road.has(spot(px+len*u*c,pz+len*u*sn))))continue
        lots.push([px,pz,len,depth,Math.max(2,floors+Math.floor(rand()*3)-1)*3.15+.6,town>110&&rand()<.012?2:0,turn])
       }
      }
     }
    }
    yield
   }
   for(let v=-cell/2+step/2;v<cell/2;v+=step){
    for(let x=-cell/2+step/2;x<cell/2;x+=step){
     const [town,,water]=t.country(x+ox,v+oz)
     if(town<38||town>110||water>90||rand()>Math.min(.82,town/230)*share)continue
     const q=Math.floor((x+ox)/330)*7+Math.floor((v+oz)/330)*13,angle=(Math.imul(q,2654435761)>>>26)/64*pi/2
     const r=rand(),w=8+rand()*9,floors=town>90?1+Math.floor(r*r*4):1+(r>.7)
     const px=x+(rand()-.5)*13,pz=v+(rand()-.5)*13
     if(!road.has(spot(px,pz)))lots.push([px,pz,w,w*(.62+rand()*.4),floors*3.15+.6,0,angle+(rand()<.5?pi/2:0)])
    }
    yield
   }
  }
  const b=t.homes(o.id)
  if(b?.byteLength){
   const n=b.byteLength/8,px=new Uint16Array(b,0,n),pz=new Uint16Array(b,2*n,n),w=new Uint8Array(b,4*n,n),d=new Uint8Array(b,5*n,n),f=new Uint8Array(b,6*n,n),a=new Uint8Array(b,7*n,n)
   const keep=mobile&&n>2600?2600/n:1
   for(let k=0;k<n;k++){
    if(k*keep%1+keep<1-1e-9&&k>800)continue
    const kind=f[k]>>5,floors=f[k]&31
    lots.push([(px[k]*metres-2500)*o.fx,(pz[k]*metres-2500)*o.fz,Math.max(6,w[k]),Math.max(5.5,d[k]),kind===3?3.6:kind===2?6.5+rand()*4:floors*3.15+.6,kind,a[k]/252*pi*o.fx*o.fz])
   }
  }
  yield
  const m=t.mosques(o.id),halls=[]
  if(m?.byteLength||o.far){
   const v=new DataView(m||new ArrayBuffer(0)),n=v.byteLength/6
   // One mosque for each neighbourhood where nothing is surveyed.
   if(o.far)for(let q=-2;q<3;q++)for(let w=-2;w<3;w++){
    const x=q*950+(rand()-.5)*500,y=w*950+(rand()-.5)*500,town=t.country(x+ox,y+oz)[0]
    if(town>60&&rand()<town/260&&open(x,y))halls.push([x,y,.6+rand()*.55])
   }
   for(let k=0;k<n;k++){
    const x=(v.getUint16(k*6,true)*metres-2500)*o.fx,q=(v.getUint16(k*6+2,true)*metres-2500)*o.fz,s=clamp(v.getUint8(k*6+4)/24,.55,1.9)
    if(open(x,q)&&Math.hypot(x+ox-11880,q+oz+2250)>150)halls.push([x,q,s])
   }
  }
  // A long block has to be clear at both ends, too.
  const free=l=>open(l[0],l[1])&&(l[2]<26||[-.5,.5].every(u=>open(l[0]+l[2]*u*Math.cos(l[6]),l[1]+l[2]*u*Math.sin(l[6]))))&&!halls.some(([x,v,s])=>Math.hypot(l[0]-x,l[1]-v)<14*s+l[2]*.4)
  const list=lots.filter(free),houses=list.filter(l=>l[5]!==3),glass=list.filter(l=>l[5]===3)
  for(const l of list)l.push(t.meshHeight(l[0]+ox,l[1]+oz),Math.cos(l[6]),Math.sin(l[6]))
  yield
  if(houses.length){
   const pitched=houses.filter(l=>l[4]<8.5&&l[2]<26&&l[5]===0),level=houses.filter(l=>!(l[4]<8.5&&l[2]<26&&l[5]===0)),tall=level.filter(l=>l[5]!==2)
   const W=layer(root,cube,walls,houses.length,true),A=W.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of houses.entries()){set(A,k,x,y+h*.5-1,v,w,h+2,d,c,s);glaze[Math.floor(rand()*8)].toArray(W.instanceColor.array,k*3)}
   z.wall=W
   if(level.length){
    const R=layer(root,cube,roofs,level.length,true),a=R.instanceMatrix.array
    for(const [k,[x,v,w,d,h,q,,y,c,s]] of level.entries()){set(a,k,x,y+h+.42,v,w+1.1,.92,d+1.1,c,s);(q===2?metal:slab)[Math.floor(rand()*5)].toArray(R.instanceColor.array,k*3)}
    z.roof=R
   }
   if(pitched.length){
    const R=layer(root,gable,tile,pitched.length,true),a=R.instanceMatrix.array
    for(const [k,[x,v,w,d,h,,,y,c,s]] of pitched.entries()){
     const turn=d>w;set(a,k,x,y+h-.05,v,(turn?d:w)+1.3,1.3+Math.min(w,d)*.17,(turn?w:d)+1.3,turn?-s:c,turn?c:s);clay[Math.floor(rand()*5)].toArray(R.instanceColor.array,k*3)
    }
    z.pitch=R
   }
   if(tall.length){
    const G=layer(root,cube,gear,tall.length),a=G.instanceMatrix.array
    for(const [k,[x,v,w,d,h,,,y,c,s]] of tall.entries())set(a,k,x+w*.13*c,y+h+1.92,v+w*.13*s,w*.34,2.8,d*.32,c,s)
    z.gear=G
   }
   yield
   const S=layer(root,sheet,shade,houses.length),a=S.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of houses.entries())set(a,k,x,y+.19,v,w,h,d,c,s)
   z.shade=S
   yield
   z.fittings=fit(root,houses,pitched,level,rand)
   // A short driveway and an irregular garden fit each rural home.
   const pts=[],col=[],idx=[]
   for(const [x,v,w,d,h] of houses){
    const street=o.far&&h>=9
    if(!street&&(w>=18||h>=9)||pts.length>(mobile?90000:190000))continue
    const n=pts.length/3,c=street?pavings[Math.floor(rand()*4)]:soils[Math.floor(rand()*5)],ext=street?9+rand()*9:4+rand()*8
    for(const [p,q] of [[-1,-.7],[-.69,-1],[1,-.83],[1.1,.82],[.43,1.3],[-.31,1.12],[-1,.8]]){
     const e=x+p*(w*.53+ext*rand()+1),k=v+q*(d*.62+ext*rand()+2),g=.8+.32*rand()
     pts.push(e,t.meshHeight(e+ox,k+oz)+.12,k);col.push(c.r*g,c.g*g,c.b*g)
    }
    for(let q=1;q<6;q++)idx.push(n,n+q+1,n+q)
   }
   if(pts.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
    z.yards=new T.Mesh(g,earth);root.add(z.yards)
   }
  }
  if(glass.length){
   const G=layer(root,arch,plastic,glass.length,true),a=G.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of glass.entries()){const turn=d>w;set(a,k,x,y-.3,v,turn?d:w,h+1.4,turn?w:d,turn?-s:c,turn?c:s);film[Math.floor(rand()*5)].toArray(G.instanceColor.array,k*3)}
   z.glass=G
  }
  // What can be flown into, in metres from the middle of the cell.
  z.solid=()=>boxes([...houses.map(([x,v,w,d,h,,,y,c,s])=>[x,v,w,d,y,h+(h<8.5?1.2:.4),c,s]),...glass.map(([x,v,w,d,h,,,y,c,s])=>[x,v,w,d,y,h,c,s]),
   ...halls.flatMap(([x,q,s])=>{const y=t.meshHeight(x+ox,q+oz),k=.55*s+.45,c=Math.cos(-.32),e=Math.sin(-.32);return [[x,q,20*s,20*s,y,8*k,c,e],[x,q,13*s,13*s,y,16*k,c,e],[x+(11.4*c-9*e)*s,q+(11.4*e+9*c)*s,2.6*s,2.6*s,y,37*k,c,e]]})])
  yield
  // Halls face the qibla, a little east of south.
  if(halls.length)z.mosque=shrine.map(([g,material])=>{
   const M=layer(root,g,material,halls.length),a=M.instanceMatrix.array
   for(const [k,[x,q,s]] of halls.entries())set(a,k,x,t.meshHeight(x+ox,q+oz),q,s,.55*s+.45,s,Math.cos(-.32),Math.sin(-.32))
   return M
  })
  yield
  // Roads. Cut at every ground triangle so that ribbons follow the slope.
  const buffers=paving.map(()=>({p:[],uv:[],idx:[]})),step=t.step;let work=0
  for(const [k,p] of strips){
   if(k<4&&p.length>1)z.main.push(p.map(([x,v])=>[x+ox,v+oz]))
   const out=buffers[k<5?0:k===5?1:k===rail?2:3],half=widths[k]/2
   if(mobile&&k===5&&strips.length>900&&work%2){work++;continue}
   for(let e=1;e<p.length;e++){
    const ax=p[e-1][0]+ox,az=p[e-1][1]+oz,dx=p[e][0]+ox-ax,dz=p[e][1]+oz-az,d=Math.hypot(dx,dz)
    if(d<.5)continue
    const cuts=[0,1]
    for(const [s,f] of [[ax,dx],[az,dz],[ax+az,dx+dz]]){
     if(Math.abs(f)<.01)continue
     const lo=Math.min(s,s+f)/step,hi=Math.max(s,s+f)/step
     for(let q=Math.ceil(lo);q<=hi;q++)cuts.push((q*step-s)/f)
    }
    cuts.sort((a,b)=>a-b)
    let from=0
    for(const to of cuts){
     if((to-from)*d<7&&to<1||to<=from)continue
     const mx=ax+dx*(from+to)/2,mz=az+dz*(from+to)/2
     if(!near(mx,mz,-210)){
      const n=out.p.length/3
      for(const [u,extra] of [[from,-.6],[to,.6]])for(const s of [-1,1]){
       const x=ax+dx*u+dx/d*extra-s*dz/d*half,v=az+dz*u+dz/d*extra+s*dx/d*half
       out.p.push(x-ox,t.meshHeight(x,v)+(k<5?.42:.34),v-oz);out.uv.push(s,u*d+extra)
      }
      out.idx.push(n,n+1,n+2,n+1,n+3,n+2)
     }
     from=to
    }
    if(++work%700===0)yield
   }
  }
  z.roads=buffers.map((a,k)=>{
   if(!a.idx.length)return null
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));g.setIndex(a.idx);g.computeVertexNormals()
   const m=new T.Mesh(g,paving[k]);root.add(m);return m
  })
  const posts=[],heads=new Set()
  for(const [k,p] of strips){
   if(k>5||mobile&&k===5&&posts.length>2400)continue
   const gap=k<2?54:k<4?62:k===4?95:88;let left=gap*.5
   for(let e=1;e<p.length;e++){
    const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,d=Math.hypot(dx,dz)
    for(;left<d;left+=gap){
     const a=x+dx*left/d-dz/d*widths[k]*.55,b=v+dz*left/d+dx/d*widths[k]*.55,id=Math.floor(a/24)*4096+Math.floor(b/24)
     // Country roads are dark; only settled ground has lamps.
     const c=o.core?(k<6?3:0):t.coverAt(o.X+a*o.fx,o.Z+b*o.fz)&3
     if(heads.has(id)||posts.length>21000||k>1&&c<1||near(a+ox,b+oz,-190)||o.core&&k===4&&(e+Math.round(left))%3)continue
     heads.add(id);posts.push(a,t.meshHeight(a+ox,b+oz)+(k<3?10:7),b)
    }
    left-=d
   }
  }
  if(posts.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(posts,3));g.boundingSphere=root.userData.sphere
   z.lamps=new T.Points(g,sodium);z.lamps.visible=false;z.lamps.renderOrder=-2000;root.add(z.lamps)
  }
  yield
  // Trees: mapped groves in Adana, elsewhere drawn from the woodland cover.
  const trees=[],tree=(x,v,h,pine=false,kind)=>{if(Math.abs(x)<2600&&Math.abs(v)<2600&&!bare(x+ox,v+oz))trees.push([x,v,h,pine,kind])}
  // Olives along the Aegean and Mediterranean shores, poplars inland.
  const shore=ox<-640000||(ox<-480000&&oz>-200000)||oz>20000
  if(o.core){
   for(const [x,v] of town.yards.get(o.id)||[])tree(X(x),Z(v),5+rand()*8)
   for(const [x,v] of town.woods.get(o.id)||[]){const a=rand()*pi;for(let k=0;k<14;k++)tree(X(x)+7*k*Math.cos(a)+rand()*21,Z(v)+7*k*Math.sin(a)+rand()*17,5+rand()*14)}
  }else{
   for(let k=0;k<houses.length&&trees.length<900;k+=3)if(houses[k][2]<20)tree(houses[k][0]+houses[k][2]*.6+5,houses[k][1]+7,4+rand()*7)
  }
  const wood=o.core?(mobile?120:340):mobile?420:1700
  for(let k=0;k<wood;k++){
   const x=(rand()-.5)*cell,v=(rand()-.5)*cell,c=t.coverAt(o.X+x*o.fx,o.Z+v*o.fz),w=c>>2&3
   if((c>>4&3)>1||(c&3)>1||rand()>[.015,.17,.5,.86][w])continue
   const y=t.meshHeight(x+ox,v+oz),pine=y>650||w===3
   if(y>2300)continue
   for(let q=0;q<(w===3?3:1);q++)tree(x+(rand()-.5)*46*q,v+(rand()-.5)*46*q,w===1?2.5+rand()*4:6+rand()*11,pine)
  }
  // Poplars in rows along the field edges of the plateau.
  if(!o.core&&t.meshHeight(ox,oz)>450)for(let k=0;k<(mobile?4:14);k++){
   const x=(rand()-.5)*cell*.9,v=(rand()-.5)*cell*.9,a=rand()*pi,c=t.coverAt(o.X+x*o.fx,o.Z+v*o.fz)
   if((c&3)||(c>>4&3)>1||(c>>2&3)>1)continue
   for(let q=0,n=8+rand()*18;q<n;q++)tree(x+q*6.5*Math.cos(a),v+q*6.5*Math.sin(a),12+rand()*7,false,2)
  }
  if(trees.length){
   const C=layer(root,leaf,canopy,trees.length,true),a=C.instanceMatrix.array,S=layer(root,leaf,leafShade,trees.length),q=S.instanceMatrix.array,c=Math.cos(.59),s=Math.sin(.59)
   for(let [k,[x,v,h,pine,kind]] of trees.entries()){
    const y=t.meshHeight(x+ox,v+oz),n=rand()
    kind??=pine?1:y<420&&shore&&rand()<.45?3:y>600&&rand()<.3?2:0
    if(kind===3)h=Math.min(h,4+n*3)
    const w=h*(kind===1?.5+rand()*.22:kind===2?.3+rand()*.1:kind===3?1.05+rand()*.35:.66+rand()*.4)
    set(a,k,x,y+h*.475,v,w,h,1,1,0);a[k*16+1]=kind
    if(kind===3)C.instanceColor.setXYZ(k,.155+n*.09,.215+n*.1,.135+n*.08)
    else if(kind===2)C.instanceColor.setXYZ(k,.12+n*.14,.23+n*.17,.035+n*.05)
    else if(pine)C.instanceColor.setXYZ(k,.05+n*.075,.115+n*.1,.042+n*.045);else C.instanceColor.setXYZ(k,.062+n*.184,.139+n*.19,.036+n*.061)
    const e=k*16,W=h*2.96,D=w*1.75
    q[e]=W*c;q[e+2]=W*s;q[e+4]=D*s;q[e+6]=-D*c;q[e+9]=1;q[e+12]=x+h*.8;q[e+13]=y+.23;q[e+14]=v+h*.53;q[e+15]=1
   }
   z.trees=C;z.leafShade=S
  }
 }
 function release(z){
  scene.remove(z.root)
  z.root?.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh||o.isPoints)o.geometry.dispose()})
 }
 const reach=()=>mobile?3000+9000*prefs.range:prefs.fast?2400+17500*.54*prefs.range+3600:Math.min(29000,2000+17500*prefs.range+3600)
 function plan(p,d){
  const ci=Math.floor(p.x/cell),cj=Math.floor(p.z/cell),n=Math.ceil(d/cell)+1
  queue.length=0
  for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){
   const q=Math.hypot((i+.5)*cell-p.x,(j+.5)*cell-p.z),id=i+':'+j
   if(q>d)continue
   let z=active.get(id)
   if(!z){z={i,j,x:(i+.5)*cell,z:(j+.5)*cell,main:[]};active.set(id,z);z.job=build(z)}
   if(z.job)queue.push([q,z])
  }
  queue.sort((a,b)=>a[0]-b[0])
  for(const [id,z] of active)if(Math.hypot(z.x-p.x,z.z-p.z)>d+7500){release(z);active.delete(id)}
 }
 function run(z){if(z.job?.next().done)z.job=null;return !z.job}
 let next=null
 function prime(p){
  plan(p,Math.min(15000,reach()))
  for(const [,z] of queue)while(!run(z));
  next=null
 }
 t.solids?.test((x,y,h)=>{
  const z=active.get(Math.floor(x/cell)+':'+Math.floor(h/cell));if(!z?.solid)return false
  z.block??=z.solid();return z.block(x-z.x,y,h-z.z)
 })
 const margins=verges(scene,t,mobile,leaf),drive=traffic(scene,t,active)
 function update(cam,time){
  const p=cam.position
  if(!next||Math.hypot(p.x-next.x,p.z-next.z)>700){next=p.clone();plan(p,reach())}
  const until=performance.now()+(mobile?3.5:5)
  while(queue.length&&performance.now()<until)if(run(queue[0][1]))queue.shift()
  const scale=(prefs.fast?.54:1)*prefs.range*Math.min(2.5,35/cam.fov),r=2200+Math.min(2,42/cam.fov)*(prefs.fast?4300:8200)*prefs.range,road=6200+(prefs.fast?8200:17700)*prefs.range
  for(const z of active.values()){
   const flat=Math.hypot(p.x-z.x,p.z-z.z),y=p.y-z.root?.userData.sphere?.center.y,d=Math.hypot(flat,y)
   if(!z.root||z.job){if(z.root)z.root.visible=false;continue}
   z.root.visible=flat<Math.max(road,2000+17500*scale)
   const on=(m,limit)=>{if(m)m.visible=d<limit}
   on(z.wall,3400+17500*scale);on(z.roof,3500+9300*scale);on(z.pitch,3500+9300*scale);on(z.gear,3300+2850*scale);on(z.shade,3200+8900*scale)
   // Only the cell under the aircraft and its near edges carry the small pieces.
   if(z.fittings){const close=flat<3000&&y<1100,part=flat<2000?1:.45;for(const m of z.fittings){m.visible=close;m.count=Math.ceil(m.instanceMatrix.count*part)}}
   on(z.yards,3900+5800*scale);on(z.glass,3500+17500*scale);if(z.mosque)for(const m of z.mosque)on(m,3500+12000*scale)
   if(z.lamps)z.lamps.visible=day.night>.03
   on(z.trees,r+1800);on(z.leafShade,Math.min(r,prefs.fast?3150:6700)+1500)
   if(z.roads)z.roads.forEach((m,k)=>{if(m)m.visible=flat<(k?Math.min(road,9900):road)})
   // Homes are stored largest first or shuffled, so distant districts draw a prefix.
   const part=d>(mobile?7000:12500)?.34:d>(mobile?3800:6500)?.6:1
   for(const m of [z.wall,z.roof,z.pitch,z.shade,z.gear])if(m)m.count=m.instanceMatrix.count>240?Math.ceil(m.instanceMatrix.count*part):m.instanceMatrix.count
   if(mobile&&z.shade)z.shade.visible&&=d<3200
   if(mobile&&z.gear)z.gear.visible&&=d<2600
  }
  // Unlit cut-outs follow the daylight by hand.
  const k=day.uniforms.daylight.value;canopy.color.setRGB(k,k,mix(k*1.5,k,day.light));shade.opacity=.36*day.light;leafShade.opacity=.57*day.light
  margins(p);drive(time,cam)
 }
 return {prime,update,get size(){return active.size}}
}
// Four silhouettes side by side: broadleaf, pine, poplar and olive. Light
// falls from the upper left; the instance colour tints the grey.
function foliage(){
 const rand=rng(38271)
 const atlas=paint(1024,256,c=>{
  const leaf=(x,y,r,v)=>{c.fillStyle='rgb('+v+','+v+','+v+')';c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  const shade=(dx,dy)=>clamp(Math.floor(135-dy*.72-dx*.42+rand()*52),38,235)
  const trunk=(x,top,w)=>{c.fillStyle='#62533c';c.beginPath();c.moveTo(x-w,256);c.lineTo(x-w*.45,top);c.lineTo(x+w*.45,top);c.lineTo(x+w,256);c.fill()}
  // Broadleaf: a crown of overlapping clumps.
  trunk(128,100,9)
  for(const [ox,oy,r] of [[0,-42,60],[-52,-8,48],[52,-4,50],[-24,34,44],[30,36,46],[0,4,62]]){
   for(let i=0;i<330;i++){const a=rand()*tau,q=Math.sqrt(rand())*r,x=ox+q*Math.cos(a),y=oy+q*Math.sin(a)*.86;leaf(128+x,104+y,2+rand()*6,shade(x+(x-ox),y+(y-oy)))}
  }
  // Pine: tiers that widen downwards.
  trunk(384,40,7)
  for(let k=0;k<8;k++){
   const top=10+k*25,half=20+k*13
   for(let i=0;i<300;i++){const x=(rand()*2-1)*half,y=top+rand()*20+Math.abs(x)*.28;leaf(384+x,y,1.5+rand()*5,shade(x*1.4,(y-top-12)*4))}
  }
  // Poplar: a tall flame.
  trunk(640,190,8)
  for(let i=0;i<1900;i++){const y=rand()*226+8,half=Math.sin(Math.min(1,y/250)*pi)*84+10,x=(rand()*2-1)*half*(.75+.25*rand());leaf(640+x,y,2+rand()*7,shade(x*1.3,(y-120)*.55))}
  // Olive: low, wide and open, on a split trunk.
  trunk(880,150,11);trunk(920,160,8)
  for(const [ox,oy,r] of [[-48,8,50],[44,0,54],[-6,-32,50],[0,30,44]]){
   for(let i=0;i<300;i++){const a=rand()*tau,q=Math.sqrt(rand())*r,x=ox+q*Math.cos(a),y=oy+q*Math.sin(a)*.72;leaf(896+x,120+y,1.6+rand()*4.6,shade(x+(x-ox)*.6,(y-oy)*2)+18)}
  }
 })
 const canopy=flat(0xffffff,{map:atlas,alphaTest:.37})
 canopy.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vMapUv.x=(uv.x*.97+.015+instanceMatrix[0].y)*.25;`).replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
   gl_Position=projectionMatrix*mvPosition;`)
 }
 return canopy
}
// Blade clusters beside each runway and the tree rows around each field.
function verges(scene,t,mobile,shape){
 const rand=rng(9137),d=new T.Object3D()
 const grass=paint(128,64,c=>{
  for(let i=0;i<175;i++){
   const x=rand()*128,h=rand()**2*61
   c.fillStyle=rand()>.5?'#a4a063':'#68733c';c.beginPath();c.moveTo(x,64);c.lineTo(x-5+rand()*10,62-h);c.lineTo(x+2,64);c.fill()
  }
 })
 const verge=flat(0xffffff,{map:grass,alphaTest:.35,side:T.DoubleSide}),canopy=foliage()
 const planted=new Map()
 function plant(a){
  const root=group(scene,a.x,a.h,a.z)
  const own=strips.filter(s=>s.code===a.code)
  for(const strip of own){
   const count=mobile?1800:4300,m=new T.InstancedMesh(shape,verge,count);let n=0
   for(let i=0;i<count;i++){
    const lateral=(i%2?1:-1)*(strip.width/2+6.1+rand()**2*34),p=worldPoint(strip,lateral,(rand()-.5)*strip.length)
    if(t.paved(p))continue
    const h=.085+rand()*.23
    d.position.set(p.x-a.x,h*.4,p.z-a.z);d.rotation.set(0,rand()*pi,0);d.scale.set(.5+rand()*1.48,h,1);d.updateMatrix();m.setMatrixAt(n++,d.matrix)
   }
   m.count=n;m.userData.low=true;m.frustumCulled=false;root.add(m)
  }
  planted.set(a.code,{a,root})
 }
 return p=>{
  const k=day.uniforms.daylight.value;canopy.color.setRGB(k,k,k);verge.color.setRGB(k,k,k)
  for(const a of fieldsNear(p.x,p.z))if(!planted.has(a.code)&&(p.x-a.x)**2+(p.z-a.z)**2<11000**2){plant(a);break}
  for(const {a,root} of planted.values()){
   const q=(p.x-a.x)**2+(p.z-a.z)**2
   root.visible=q<11000**2
   for(const m of root.children)if(m.userData.low)m.visible=p.y-a.h<175&&q<3300**2
  }
 }
}
// Vehicles follow whichever main roads are loaded near the camera.
function traffic(scene,t,active){
 const white=mat(0xe8e6dc),rubber=mat(0x191a1b),wind=mat(0x31404d,.53,.25),grey=mat(0x9a9d98,.55,.39),rand=rng(5813),beamMap=blob('#ffffff',10)
 const palettes=[0x762e24,0x223744,0x868885,0xd9d8cd,0xd3c799].map(c=>mat(c)),vehicles=[]
 for(let j=0;j<6;j++){
  const car=group(scene),truck=j===0,paint=palettes[j%5]
  box(car,paint,0,.78,0,truck?2.48:1.84,.78,truck?10.2:4.61)
  if(truck){
   box(car,white,0,2.43,1.17,2.48,2.62,7.72);box(car,paint,0,1.94,-4,2.45,1.99,2.01)
   box(car,wind,0,2.35,-4,2.49,.73,2.08)
   for(let s of [-1,1])for(let i=0;i<8;i++)box(car,grey,s*1.25,2.42,-2.58+i*1.05,.05,2.55,.042)
  }else{
   box(car,wind,0,1.37,.25,1.68,.6,2.56)
   box(car,paint,0,1.69,.28,1.7,.12,2.31)
   box(car,paint,0,1.41,.51,1.71,.62,.11)
  }
  for(let k of [-1,1]){
   for(let z of truck?[-3.8,2.67,3.88]:[-1.58,1.58]){
    let x=truck?1.25:.92
    rod(car,rubber,[(x-.23)*k,.39,z],[(x+.08)*k,.39,z],.405,.405,12)
   }
   box(car,white,k*.64,.78,truck?-5.13:-2.31,.36,.18,.059)
  }
  batch(car,false)
  const lamps=group(car);for(const k of [-1,1]){glow(lamps,k*.64,.8,truck?-5.3:-2.45,0xfff0cf,truck?1.5:1.3,beamMap);glow(lamps,k*.64,.8,truck?5.3:2.45,0xff2a18,.8,beamMap)}
  for(let k=0;k<12;k++){const v=k?car.clone():car;if(k)scene.add(v);v.visible=false;vehicles.push({v,lamps:v.children.at(-1),line:null,s:0,speed:truck?20:25+rand()*9,wait:rand()*2})}
 }
 let last=0
 function assign(o,p){
  const zones=[...active.values()].filter(z=>z.main.length&&Math.hypot(z.x-p.x,z.z-p.z)<7600)
  if(!zones.length)return
  const line=zones[Math.floor(rand()*zones.length)].main,pick=line[Math.floor(rand()*line.length)],pts=[]
  let s=0
  for(const [i,q] of pick.entries()){if(i)s+=Math.hypot(q[0]-pick[i-1][0],q[1]-pick[i-1][1]);pts.push([...q,s])}
  if(s<250)return
  o.line=pts;o.length=s;o.dir=rand()>.5?1:-1;o.s=rand()*s;o.k=1
 }
 return (time,cam)=>{
  const dt=clamp(time-last,0,.5);last=time
  const p=cam.position,limit=Math.min(7000,38000/cam.fov)
  for(const o of vehicles){
   if(!o.line){o.v.visible=false;o.wait-=dt+.01;if(o.wait<0){assign(o,p);o.wait=.4+rand()}continue}
   o.s+=o.speed*o.dir*dt
   if(o.s<=0||o.s>=o.length){o.line=null;continue}
   let k=1;while(k<o.line.length-1&&o.line[k][2]<o.s)k++
   const a=o.line[k-1],b=o.line[k],l=b[2]-a[2]||1,u=(o.s-a[2])/l,dx=(b[0]-a[0])/l*o.dir,dz=(b[1]-a[1])/l*o.dir
   const x=a[0]+(b[0]-a[0])*u-dz*3.1,z=a[1]+(b[1]-a[1])*u+dx*3.1,d=Math.hypot(p.x-x,p.z-z,p.y-(o.v.position.y||0))
   if(Math.hypot(p.x-x,p.z-z)>9500){o.line=null;continue}
   o.v.visible=d<limit&&!near(x,z,-190)
   if(!o.v.visible)continue
   o.lamps.visible=day.night>.25
   o.v.position.set(x,t.meshHeight(x,z)+.44,z);o.v.rotation.y=Math.atan2(-dx,-dz)
  }
 }
}
