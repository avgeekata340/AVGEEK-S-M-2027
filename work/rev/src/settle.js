import {surfaces} from './finish.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fronts,frontUniforms,frontCode,shadeFront,flood} from './cephe.js'
import {group,mesh,mat,flat,glow,mix,box,rod,bulb,paint,blob,batch,rng,tau,pi,clamp} from './geo.js'
import {airports,strips,worldPoint,fieldsNear,airside} from './airports.js'
import {fieldMargin} from './land.js'
import {day} from './daylight.js'
import {cell,origin,west,north,surveyed} from './region.js'
import {boxes} from './engel.js'
import {pictures,treeMaterial,standCode} from './agac.js'
import {keepOut} from './orman.js'
import {device} from './kademe.js'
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
  if(Math.abs(x)>=60000||Math.abs(z)>=50000||taken.get(block(x,z))?.some(([u,v])=>Math.abs(x-u)<62&&Math.abs(z-v)<60)||Math.hypot(x-11967,z+2375)<120)continue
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
export function settlements(scene,t,prefs,r){
 const mobile=matchMedia('(pointer:coarse)').matches,town=adana(t),active=new Map(),queue=[]
 delete t.town
 const walls=mat(0xffffff,.03,.86,{map:fronts().frontLook.value}),roofs=mat(0xffffff,.04,.9),tile=mat(0xffffff,.03,.88),gear=mat(0x958b79,.17,.71)
 // Windows keep their size. Repeats follow the real width and floor height.
 const rich=!mobile&&prefs.level>1
 walls.onBeforeCompile=s=>{
  frontUniforms(s)
  const own='varying vec2 pane;varying float up,facing,runs;varying vec3 eyeW;flat varying float homeId,parts,tallM,works;flat varying vec3 outW,sideW;\n'
  s.vertexShader=own+s.vertexShader
  // Six fronts share the strip. A long row is divided into houses, each with
  // its own front, colour and shops, so that no two streets look alike.
  s.fragmentShader=own+frontCode(rich,mobile?0:prefs.fast?2:4)+'#define lot lotA\n'+shadeFront(s.fragmentShader.replace('#include <map_fragment>',`
   float house=min(floor(runs),parts-1.),own1=lot(homeId+house*7.3),own2=lot(homeId*1.7+house*3.1+5.),own3=lot(homeId*.6+house*11.7+9.);
   float style=works>.5?5.:tallM<10.?(own1<.55?2.:own1<.8?0.:3.):own1<.2?0.:own1<.38?1.:own1<.5?2.:own1<.8?3.:4.;
   float trade=works<.5&&tallM>10.5&&own2<.62?own2/.62+.001:0.;bool shop=trade>0.&&vMapUv.y<1.&&facing<.5;
   vec3 eyeN=normalize(eyeW),eyeL=vec3(dot(eyeN,sideW),eyeN.y,dot(eyeN,outW)),sunL=vec3(dot(sunDir,sideW),sunDir.y,dot(sunDir,outW));
   vec2 gx=dFdx(vMapUv)*vec2(.1238,1.),gy=dFdy(vMapUv)*vec2(.1238,1.);
   float seedF=homeId+house*5.;
   Front front=frontAt(vMapUv,gx,gy,shop?7.:style,seedF,up,outW,eyeN,eyeL,sunL,shop?.09:style>3.5?.2:.13,shop?.8:.4);
   vec3 wallTone=front.wall;float solid1=1.-front.glass;
   // Turkish plaster: cream, sand, salmon, pistachio, sky blue, white, rose, grey.
   vec3 wash=own3<.2?vec3(1.):own3<.34?vec3(1.02,.93,.75):own3<.46?vec3(1.,.8,.66):own3<.56?vec3(.86,.93,.76):own3<.66?vec3(.8,.89,.98):own3<.78?vec3(1.05,.98,.86):own3<.88?vec3(.98,.84,.8):vec3(.8,.79,.77);
   float bright=max(wallTone.r,max(wallTone.g,wallTone.b)),dull=min(wallTone.r,min(wallTone.g,wallTone.b));
   float plaster=smoothstep(.3,.55,dull)*solid1,far1=smoothstep(.05,.22,max(length(gx),length(gy)));
   // Shutters and washing change colour from house to house.
   if(works<.5&&(style==2.||style==3.)&&!shop&&solid1>.5&&bright-dull>.45*bright){float c=lot(seedF+floor(vMapUv.y)*step(2.5,style)*3.);wallTone=c<.3?wallTone:c<.55?wallTone.brg:c<.8?wallTone.ggr*.9:vec3(dot(wallTone,vec3(.5)));}
   if(works<.5&&!shop)wallTone*=mix(vec3(1.),wash,plaster);
   if(works<.5&&facing<.5){
    // Streaks below sills and long dry stains, different on every front.
    float run1=lot(floor(vMapUv.x*23.)+homeId*3.+house),fall1=lot(floor(vMapUv.x*7.)+homeId+house*2.),fy=fract(vMapUv.y);
    wallTone*=1.-plaster*(1.-far1)*(.13*step(.6,run1)*smoothstep(.0,.3,fy)*(1.-smoothstep(.3,.36,fy))+.12*step(.72,fall1)*smoothstep(tallM*.35,tallM,up));
   }
   // Rain marks under the eaves, splashes at the foot, and the joint between houses.
   float aaR=fwidth(runs)+1e-4,joint=parts>1.5&&facing<.5?1.-smoothstep(.006,.012+aaR,min(fract(runs),1.-fract(runs))):0.;
   wallTone*=(1.-.5*joint*step(.5,runs)*step(runs,parts-.5))*mix(.72,1.,smoothstep(0.,1.7,up))*mix(1.,.86,smoothstep(tallM-1.3,tallM,up));
   float board1=0.;
   if(shop){
    float sy=fract(vMapUv.y),sx=fract(vMapUv.x);board1=step(.775,sy)*step(sy,.958)*step(.02,sx)*step(sx,.98);
    vec3 board=trade<.25?vec3(.45,.02,.02):trade<.5?vec3(.02,.1,.36):trade<.75?vec3(.02,.22,.08):vec3(.7,.26,.01);
    float letters=step(.24,sx)*step(sx,.76)*step(.82,sy)*step(sy,.91)*step(.42,fract(sx*22.))*step(.18,lot(floor(sx*22.)+homeId));
    wallTone=mix(wallTone,mix(board,vec3(.85),letters*(1.-far1)),board1);
   }
   if(facing>.5){wallTone=vec3(.5);front.glow=vec3(0.);front.glass=0.;front.lit=1.;}
   diffuseColor.rgb*=wallTone;
   `).replace('#include <normal_fragment_begin>',`
    roughnessFactor=mix(roughnessFactor,.4,front.glass);
    #include <normal_fragment_begin>`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=front.glow+diffuseColor.rgb*(1.-front.glass)*(streetWash(up,vMapUv.x*6.4+homeId)+night*board1*1.3);
    // Shop light falls on the reveals and the pavement side of the wall.
    if(shop)totalEmissiveRadiance+=night*diffuseColor.rgb*(1.-front.glass)*vec3(1.,.8,.55)*.28;`))
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   float breadth=length(abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz),row=length(instanceMatrix[0].xyz);
   tallM=length(instanceMatrix[1].xyz)-2.;works=step(.5,floor(instanceMatrix[0].y*1.e4+.5));
   parts=row>27.&&works<.5?floor(row/17.+.5):1.;runs=(position.x+.5)*parts;
   float bays=max(1.,floor(breadth/6.4+.5));if(abs(normal.x)<.5)bays=max(1.,floor(bays/parts+.5))*parts;
   vMapUv=(abs(normal.x)<.5?vec2(position.x+.5,(position.y+.5)*(tallM+2.)/tallM-2./tallM):vec2(uv.x,(position.y+.5)*(tallM+2.)/tallM-2./tallM))*vec2(bays,max(1.,floor(tallM/3.15+.5)));
   up=(position.y+.5)*(tallM+2.)-2.;facing=step(.5,abs(normal.y));
   mat3 turnM=mat3(instanceMatrix);outW=normalize(turnM*(normal/max(vec3(dot(turnM[0],turnM[0]),dot(turnM[1],turnM[1]),dot(turnM[2],turnM[2])),vec3(1e-4))));
   sideW=normalize(turnM*(abs(normal.x)>.5?vec3(0.,0.,-normal.x):vec3(1.,0.,0.)));
   eyeW=cameraPosition-(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   pane=vMapUv;homeId=floor(fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071)*97.);if(abs(normal.y)>.5)pane=vec2(0.);`)
 }
 // Roofs: rims, stains, heaters and pipes on the flat ones, courses of tiles
 // on the others, house by house like the walls below.
 const roofCode=pitched=>s=>{
  const own='varying vec3 roofM;varying float runs,flatTop;flat varying float parts,homeId;flat varying vec2 roofD;\nfloat lot(float a){return fract(sin(a*12.9898+4.1)*43758.5453);}\nfloat soot(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(lot(i.x+i.y*57.),lot(i.x+1.+i.y*57.),f.x),mix(lot(i.x+(i.y+1.)*57.),lot(i.x+1.+(i.y+1.)*57.),f.x),f.y);}\n'
  s.vertexShader=own+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 roofS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   ${pitched?'if(position.y>.5)transformed.x=sign(position.x)*max(.02,.5-.46*roofS.z/max(roofS.x,.1));':''}
   roofM=transformed*roofS;roofD=roofS.xz;flatTop=step(.5,normal.y);
   parts=roofS.x>28.?floor((roofS.x-1.)/17.+.5):1.;runs=(transformed.x+.5)*parts;homeId=floor(fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071)*97.);`)
  s.fragmentShader=own+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float house=min(floor(runs),parts-1.),own1=lot(homeId+house*7.3+2.),own2=lot(homeId*1.7+house*5.1+8.),aa=max(fwidth(roofM.x),fwidth(roofM.z));
   float seam=parts>1.5?1.-smoothstep(.01,.02+fwidth(runs),min(fract(runs),1.-fract(runs))):0.;
   ${pitched?`
   diffuseColor.rgb*=mix(vec3(.78,.74,.72),vec3(1.22,1.1,1.02),own1);
   float course=abs(fract(roofM.z*1.25)-.5)*2.,rib=abs(fract(roofM.x*2.1)-.5)*2.,near=1.-smoothstep(.12,.5,aa);
   diffuseColor.rgb*=1.-near*(.26*(1.-smoothstep(0.,.35,course))+.16*(1.-smoothstep(0.,.5,rib)));
   // Round ridge tiles, moss on the old ones, and a gutter along the eaves.
   float crown=smoothstep(roofD.y*.5-.45,roofD.y*.5,abs(roofM.z));
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.3+.02,(1.-smoothstep(.14,.24+aa,abs(roofM.z)))*(1.-smoothstep(.3,1.,aa)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.105,.07),.42*smoothstep(.62,.95,soot(vec2(roofM.x*1.1+homeId,roofM.z*.32))*.6+soot(vec2(roofM.x*3.3,roofM.z*.9+homeId))*.4+own2*.22-.05));
   diffuseColor.rgb*=1.-.55*step(.6,crown)*(1.-smoothstep(.4,1.4,aa));
   diffuseColor.rgb*=.86+.28*lot(floor(roofM.x/1.9)+floor(roofM.z/1.6)*17.+homeId)*(1.-smoothstep(1.,3.,aa));
   `:`
   vec3 felt=own1<.3?vec3(.3,.29,.275):own1<.5?vec3(.4,.38,.35):own1<.66?vec3(.36,.19,.14):own1<.82?vec3(.5,.49,.47):vec3(.2,.21,.225);
   vec2 rim=roofD*.5-abs(roofM.xz);float edge=min(rim.x,rim.y),part1=min(fract(runs),1.-fract(runs))*roofD.x/parts;if(parts>1.5)edge=min(edge,part1);
   if(flatTop>.5){
    vec3 top=felt*(.8+.4*lot(floor(roofM.x/3.)+floor(roofM.z/3.)*13.+homeId)*(1.-smoothstep(1.5,6.,aa))+.0);
    // Rain dries last in the low places and leaves its dirt there; patched seams.
    float damp=sin(roofM.x*.61+homeId)*sin(roofM.z*.83+homeId*1.7)+.5*sin(roofM.x*1.7+roofM.z*1.3);top*=1.-.28*smoothstep(.2,1.1,damp);
    top*=1.-.3*(1.-smoothstep(.02,.06+aa,abs(fract(roofM.z*.5+.5)-.5)*2.))*(1.-smoothstep(.1,.5,aa));
    // Panels, tanks and vents on a loose grid, with their shade beside them.
    vec2 q=vec2(roofM.x,roofM.z)/vec2(5.2,4.4),i=floor(q),f=(fract(q)-.5)*vec2(5.2,4.4);float pick=lot(i.x*3.+i.y*19.+homeId+house*2.);
    float clear1=step(1.8,edge)*(1.-smoothstep(1.,4.,aa));
    if(pick<.2){vec2 b=abs(f)-vec2(1.5,.75);vec2 s=abs(f-vec2(.5,.5))-vec2(1.5,.75);top=mix(top,top*.45,clear1*step(max(s.x,s.y),0.));top=mix(top,vec3(.035,.06,.12),clear1*step(max(b.x,b.y),0.));}
    else if(pick<.36){top=mix(top,top*.45,clear1*step(length(f-vec2(.5,.45)),.8));top=mix(top,vec3(.78),clear1*step(length(f),.75));}
    else if(pick<.44){vec2 b=abs(f)-vec2(1.3,1.6);vec2 s=abs(f-vec2(.8,.7))-vec2(1.3,1.6);top=mix(top,top*.4,clear1*step(max(s.x,s.y),0.));top=mix(top,vec3(.66,.63,.57),clear1*step(max(b.x,b.y),0.));}
    diffuseColor.rgb=mix(diffuseColor.rgb*.85,top,smoothstep(.3,.36+aa,edge));
    diffuseColor.rgb*=mix(1.,.62,smoothstep(.3,.4,edge)*(1.-smoothstep(.4,1.1+aa,edge)));
   }`}
   diffuseColor.rgb*=1.-.45*seam;`)
 }
 roofs.onBeforeCompile=roofCode(false);tile.onBeforeCompile=roofCode(true);roofs.customProgramCacheKey=()=>'flat-roofs';tile.customProgramCacheKey=()=>'tiled-roofs'
 const plastic=mat(0xffffff,.02,.42),shade=flat(0x161410,{transparent:true,opacity:.36,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})
 const balcony=joined([1,.24,1,0,0,.5]),rail=joined([.98,.86,.07,0,.62,.97])
 const iron=mat(0x4a4f55,.68,.45)
 const heater=joined([1.7,.08,1.5,0,.55,.2,.62]),tank=new T.CylinderGeometry(.34,.34,1.8,6,1,true).rotateZ(pi/2).translate(0,1.12,-.42)
 const stack=joined([.62,1.7,.62,0,.85,0]),dish=new T.CylinderGeometry(.55,.55,.07,6).rotateX(1.05).translate(0,.75,0)
 const doorway=joined([1.5,2.3,.16,0,1.15,0],[2.3,.14,1.1,0,2.55,.5]),signboard=joined([1,.72,.16,0,0,0],[1,.1,1.1,0,-.55,.5])
 const sill=mat(0xd8d2c4,0,.8),panel=new T.MeshStandardMaterial({color:0x1d2c44,metalness:.55,roughness:.3}),zinc=new T.MeshStandardMaterial({color:0xc9ced1,metalness:.5,roughness:.4}),brick=mat(0x8a4a36,0,.8),wood=mat(0x4a3426,0,.8),paintwork=mat(0xffffff,0,.8)
 const shops=[0xc0272d,0x1d5fa8,0x1f7a46,0xe4771d,0x2f3437,0xd9b23a].map(c=>new T.Color(c))
 // Balconies, doors, shop fronts, chimneys and rooftop fittings of the homes
 // of one cell. Only drawn from close by.
 function* fit(root,houses,pitched,level,rand){
  // Phones skip the small pieces: the facade shader already draws the shops.
  if(mobile)return []
  const meshes=[],share=1
  function* add(geo,material,list,colors,all){
   if(!list.length)return
   if(late())yield
   if(!all&&list.length>400){
    // Squares of about a kilometre: only those around the aircraft are drawn.
    const parts=Array.from({length:25},()=>[])
    for(const q of list)parts[clamp(Math.floor((q[0]/cell+.5)*5),0,4)*5+clamp(Math.floor((q[2]/cell+.5)*5),0,4)].push(q)
    for(const [n,part] of parts.entries())if(part.length){
     yield* add(geo,material,part,colors,true)
     const m=meshes.at(-1),x=(Math.floor(n/5)-2)*cell/5,z=(n%5-2)*cell/5
     m.boundingSphere=new T.Sphere(new T.Vector3(x,root.userData.sphere.center.y,z),cell*.142+260);m.userData.at=[x+root.position.x,z+root.position.z]
    }
    return
   }
   const m=layer(root,geo,material,list.length,!!colors),a=m.instanceMatrix.array
   for(const [k,[x,y,z,w,h,d,c,s,tint]] of list.entries()){if(!(k&511)&&k&&late())yield;set(a,k,x,y,z,w,h,d,c,s);if(colors)tint.toArray(m.instanceColor.array,k*3)}
   meshes.push(m)
  }
  // A point given in the home's own axes: along the front, and out from it.
  const at=(x,v,c,s,u,out)=>[x+u*c-out*s,v+u*s+out*c]
  const balconies=[],rails=[],doors=[],signs=[],solar=[],tanks=[],chimneys=[],dishes=[]
  // Share the balcony budget over the whole cell.
  let wanted=0
  for(const [,,w,,h,kind] of houses){const floors=Math.round((h-.6)/3.15);if(kind!==2&&floors>=3&&w>9)wanted+=(Math.min(9,floors)-1)*1.5*(w>17?2:1)}
  const some=Math.min(1,22000*share/(wanted||1))
  let count=0
  for(const [x,v,w,d,h,kind,,y,c,s] of houses){
   if(!(++count&127)&&late())yield
   if(kind===2)continue
   if(kind===4){const [px,pz]=at(x,v,c,s,0,d/2+.1);signs.push([px,y+4.6,pz,w*.8,1.9,1,c,s,shops[Math.floor(rand()*6)]]);continue}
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
   if(floors>=4&&rand()<.34*share){const [px,pz]=at(x,v,c,s,0,d/2+.08);const n=Math.max(1,Math.round(w/8.5));for(let k=0;k<n;k++){if(rand()<.3)continue;const [sx,sz]=at(x,v,c,s,((k+.5)/n-.5)*w*.92,d/2+.08);signs.push([sx,y+3.1,sz,(.55+.35*rand())*w/n,1,1,c,s,shops[Math.floor(rand()*6)]])}}
  }
  for(const [x,v,w,d,h,,,y,c,s] of level){
   if(!(++count&127)&&late())yield
   const top=y+h+.86
   if(h<40&&rand()<.7*share){const [px,pz]=at(x,v,c,s,-w*.22,-d*.16);solar.push([px,top,pz,1,1,1,1,0]);tanks.push([px,top,pz,1,1,1,1,0])
    if(w>13){const [qx,qz]=at(x,v,c,s,w*.02,-d*.16);solar.push([qx,top,qz,1,1,1,1,0]);tanks.push([qx,top,qz,1,1,1,1,0])}}
   if(rand()<.4*share){const [px,pz]=at(x,v,c,s,w*(rand()-.5)*.6,d*.3);dishes.push([px,top,pz,1,1,1,c,s])}
  }
  for(const [x,v,w,d,h,,,y,c,s] of pitched){
   // Chimneys and heaters stand on the slope itself: its height a fifth of the way down from the ridge.
   const turn=d>w,long=turn?d:w,deep=turn?w:d,rise=1.3+deep*.17,sit=(u,o)=>[...(turn?at(x,v,c,s,deep*o,long*u):at(x,v,c,s,long*u,deep*o)),y+h-.05+rise*(1-2*Math.abs(o)*deep/(deep+1.3))]
   for(let k=0,n=Math.max(1,Math.min(5,Math.round(long/11)));k<n;k++)if(rand()<.8*share){const [px,pz,py]=sit(((k+.5)/n-.5)*.62,rand()<.5?-.13:.13);chimneys.push([px,py-.55,pz,1,1,1,c,s])}
   if(rand()<.3*share){const [px,pz,py]=sit(.1,-.2);solar.push([px,py+.1,pz,1,1,1,1,0]);tanks.push([px,py+.1,pz,1,1,1,1,0])}
   if(rand()<.25*share){const [px,pz,py]=sit(-.18,.2);dishes.push([px,py,pz,1,1,1,c,s])}
  }
  for(const a of [[balcony,sill,balconies],[rail,iron,rails],[doorway,wood,doors],[signboard,paintwork,signs,true],[heater,panel,solar],[tank,zinc,tanks],[stack,brick,chimneys],[dish,zinc,dishes]])yield* add(...a)
  return meshes
 }
 const cube=new T.BoxGeometry(),gable=hip(),arch=vault(),sheet=new T.PlaneGeometry().rotateX(-pi/2)

 cube.setIndex(Array.from(cube.index.array).filter((v,i)=>i<18||i>=24));cube.clearGroups()
 const glaze=[0xeadac6,0xd3c9ab,0xf1e8d7,0xd1a581,0xbfc1bc,0xced4ce,0xe8d3a6,0xf4f1ea].map(c=>new T.Color(c)),slab=[0xc4bcb0,0x9a7565,0xa3a39b,0xa89d8c,0xb4b4b2].map(c=>new T.Color(c)),clay=[0x7d4433,0x86503d,0x6f3b2f,0x8c604c,0x69443a].map(c=>new T.Color(c)),metal=[0xb9c2c6,0x8fa3ad,0xc7c3b8,0x9fb0a4,0xd2d4d2].map(c=>new T.Color(c))
 surfaces({masonry:[roofs,brick,sill],cladding:[tile],alloy:[gear,zinc,iron],plaster:[paintwork,wood],glass:[panel]})
 const motorcar=(()=>{
  // Body and cabin without undersides, twenty triangles; white takes the paint.
  const parts=[[4.3,.72,1.76,0,.6,0,1],[2.5,.52,1.56,-.15,1.2,0,.07]].map(([w,h,d,x,y,z,g])=>{
   const b=new T.BoxGeometry(w,h,d).translate(x,y,z),p=b.attributes.position,c=new Float32Array(p.count*3).fill(g)
   if(g<1){for(let i=0;i<p.count;i++)if(p.getY(i)>1.3)p.setX(i,p.getX(i)*.78);c.fill(1,24,36)}
   b.setAttribute('color',new T.BufferAttribute(c,3));const q=[...b.index.array];q.splice(18,6);b.setIndex(q);return b})
  return mergeGeometries(parts)
 })(),carPaint=mat(0xffffff,.25,.32,{vertexColors:true}),coats=[0xf2f2f0,0xf2f2f0,0xe6e6e2,0xb9bcbf,0x8b9094,0x3a3d41,0x1c1d1f,0x7e1f1f,0x23406a,0x54616b].map(c=>new T.Color(c))
 const earth=new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const soils=[0x84734c,0x978a62,0x71703f,0x8d8460,0x5c6838].map(c=>new T.Color(c))
 const asphalt=new T.MeshLambertMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,map:t.aerial_asphalt_01})
 // Grass, paving, a school yard, a playing court.
 const ground=[[0x5f6a40,0x6b7046,0x586338,0x77754c],[0x75736d,0x7d7a72,0x858075],[0x8f8b82,0x7f8a72],[0x4d7a56,0x9c5a44,0x4f6f8f]].map(l=>l.map(c=>new T.Color(c)))
 // At night every street lamp lays a warm pool on the road below it.
 // 'lit' holds metres along the road, and is negative where there are no lamps.
 const pools=(s,even)=>{
  s.uniforms.night=day.uniforms.night
  s.vertexShader='attribute float lit;varying float lamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lamp=lit;')
  s.fragmentShader='uniform float night;varying float lamp;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(night>.01&&lamp>0.){
    float c=abs(fract(lamp/58.)-.5)*58.,wash=mix(${even?'.44+.2':'.12+1.1'}*smoothstep(27.,2.,c),.5,smoothstep(14.,58.,fwidth(lamp)));
    totalEmissiveRadiance+=night*wash*vec3(.34,.185,.066)*(.55+1.6*diffuseColor.r);
   }`)
 }
 // Carriageways: patched asphalt, worn wheel tracks, manholes, lanes by width,
 // zebra crossings and stop lines before a junction. Lengths are in metres.
 const carriage=major=>s=>{
  pools(s,major)
  s.vertexShader='attribute vec2 wide;varying vec2 wideV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wideV=wide;')
  s.fragmentShader=`varying vec2 wideV;
   float bit(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float line(float d,float w,float a){return clamp((w+a-abs(d))/(2.*a),0.,1.)*min(1.,w*2./a);}
   `+s.fragmentShader.replace('#include <map_fragment>',`
    float m=vMapUv.x,y=vMapUv.y,w=wideV.x,j=wideV.y,u=abs(m),ax=max(fwidth(m),.01),ay=max(fwidth(y),.01),near1=1.-smoothstep(.12,.7,max(ax,ay));
    vec3 grain=texture2D(map,vec2(m*.16,y*.087)).rgb;float rough1=texture2D(map,vec2(m*.031,y*.011)+.37).g;
    vec3 tar=vec3(${major?'.094,.094,.09':'.125,.121,.115'})+grain*.24+(rough1-.3)*.09;
    // Wheel tracks are polished, oil drips between them.
    float lane=w>7.?3.6:max(2.6,w*.92),q=abs(mod(u,lane)-lane*.5);tar*=1.-.12*line(q-.85,.3,ax+.12)+.0;tar*=1.-.1*line(q,.25,ax+.15);
    // Repairs in darker, newer asphalt, and manhole covers.
    vec2 pc=floor(vec2((m+w)/2.4,y/9.)),pf=vec2(fract((m+w)/2.4)*2.4,fract(y/9.)*9.);float luck=bit(pc);
    if(luck<.16){vec2 e=abs(pf-vec2(1.2,3.+2.*bit(pc+3.)))-vec2(.75+.4*bit(pc+5.),1.+2.*bit(pc+9.));tar*=1.-.3*near1*step(max(e.x,e.y),0.);}
    vec2 mc=vec2(floor(y/37.),3.),md=vec2(m-(bit(mc)-.5)*w,fract(y/37.)*37.-18.);tar=mix(tar,vec3(.075)*(1.+.5*step(.5,fract(length(md)*9.))),near1*(1.-smoothstep(.33,.36+ax,length(md))));
    // The gutter gathers dust.
    tar=mix(tar,vec3(.215,.195,.16),.75*smoothstep(w-.7,w,u));
    float clear1=smoothstep(8.6,8.8,j),paint1=0.,worn=.72+.5*(grain.g-.2);
    if(w>7.){
     paint1=line(u-.28,.08,ax)+line(u-(w-.8),.09,ax)+line(u-3.95,.07,ax)*step(fract(y/12.),.42);
    }else if(w>3.1){
     paint1=(line(m,.07,ax)*(w>5.?1.:step(fract(y/9.),.5))+(w>3.6?line(u-(w-.45),.06,ax):0.))*clear1;
    }
    if(j<19.9&&w<7.){
     float walk1=line(j-6.7,1.5,ay)*step(u,w-.35);paint1=max(paint1,walk1*mix(step(fract(m+.25),.5),.5,smoothstep(.2,.7,ax)));
     if(w>3.1)paint1=max(paint1,line(j-9.2,.2,ay)*step(0.,m)*step(u,w-.4));
    }
    diffuseColor.rgb=mix(tar,vec3(.56,.55,.52),clamp(paint1,0.,1.)*worn*(1.-smoothstep(.5,2.6,ax)));`)
 }
 // Pavements: a light kerb beside the gutter, then concrete slabs with joints,
 // tactile strips and patches of moss and dust.
 const kerbed=s=>{
  pools(s)
  s.vertexShader='attribute vec2 wide;varying vec2 wideV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wideV=wide;')
  s.fragmentShader='varying vec2 wideV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    float m=vMapUv.x,y=vMapUv.y,u=abs(m)-wideV.x,ax=max(fwidth(m),.01),near1=1.-smoothstep(.06,.4,max(ax,fwidth(y)));
    vec3 grain=texture2D(map,vec2(m*.3,y*.3)).rgb,dirt1=texture2D(map,vec2(m*.05,y*.021)).rgb;
    vec2 slab=abs(fract(vec2(u*2.5,y*2.5+.5*step(.5,fract(u*1.25))))-.5)*2.;float joint=smoothstep(.86,.95,max(slab.x,slab.y));
    vec3 pav=mix(vec3(.30,.285,.262),vec3(.33,.225,.19),step(.62,fract(sin(floor(y/140.)*7.7)*91.)))*(.7+.9*grain.g+.5*dirt1.g);
    pav*=1.-.34*joint*near1;
    float tact=step(abs(u-1.15),.2);pav=mix(pav,vec3(.40,.33,.16)*(.8+.5*grain.g),tact*near1*.45);
    pav=mix(pav,vec3(.46,.45,.43)*(.8+.5*grain.g)*(1.-.3*step(.97,fract(y))*near1),step(u,.24));
    diffuseColor.rgb=pav*(1.-.4*smoothstep(.1,0.,u+.02));`)
 }
 const plain=(color,k)=>new T.MeshLambertMaterial({color,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:k})
 const lane1=(code,k,name)=>{const m=plain(0xffffff,k);m.map=t.aerial_asphalt_01;m.onBeforeCompile=code;m.customProgramCacheKey=()=>name;return m}
 asphalt.onBeforeCompile=carriage(true);asphalt.customProgramCacheKey=()=>'main-road'
 const paving=[asphalt,lane1(carriage(false),-5,'side-street'),plain(0x6a5d50,-5),plain(0xb59c76,-4),lane1(kerbed,-3,'pavement')]
 const canopy=treesOf(r,mobile),leafShade=flat(0x171507,{map:blob('#ffffff',18),transparent:true,opacity:.57,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),leaf=new T.PlaneGeometry(1,1)
 // The exact shadow of a box on flat ground: a point is dark when the line
 // from it towards the sun meets the footprint before the roof is passed.
 const slant=s=>{
  Object.assign(s.uniforms,day.uniforms)
  s.vertexShader='uniform vec2 shadeDir;varying vec2 spotM;flat varying vec2 halfM,castM;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec2 ax=instanceMatrix[0].xz,az=instanceMatrix[2].xz;float wide=length(ax),deep=length(az);halfM=vec2(wide,deep)*.5;
   castM=vec2(dot(shadeDir,ax/wide),dot(shadeDir,az/deep))*instanceMatrix[1].y;
   vec2 lo=min(vec2(0.),castM)-halfM-.6,hi=max(vec2(0.),castM)+halfM+.6;spotM=mix(lo,hi,position.xz+.5);
   vec4 foot=vec4(instanceMatrix[3].xyz,1.);foot.xz+=ax/wide*spotM.x+az/deep*spotM.y;
   vec4 mvPosition=modelViewMatrix*foot;gl_Position=projectionMatrix*mvPosition;`)
  s.fragmentShader='varying vec2 spotM;flat varying vec2 halfM,castM;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 far2=castM+vec2(castM.x<0.?-1e-3:1e-3,castM.y<0.?-1e-3:1e-3),A=(spotM-halfM)/far2,B=(spotM+halfM)/far2,lo=min(A,B),hi=max(A,B);
   float near=max(max(lo.x,lo.y),0.),run=min(min(hi.x,hi.y),1.)-near;
   diffuseColor.a*=smoothstep(0.,.5+1.2*near,run*length(far2));`)
 }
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
 let until=Infinity
 const late=()=>performance.now()>until
 function layer(root,geo,material,n,colors){
  // Every place is written by the caller, so none is filled in beforehand.
  const m=new T.InstancedMesh(geo,material,0);m.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(n*16),16);m.count=n
  if(colors)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
  if(material.transparent)m.renderOrder=-2000 // the ground's own shade lies under the clouds
  m.frustumCulled=true;m.boundingSphere=root.userData.sphere;root.add(m);return m
 }
 // Vertex normals like those of three.js, in slices.
 function* normals(g){
  const p=g.attributes.position.array,q=g.index.array,n=new Float32Array(p.length)
  for(let i=0;i<q.length;i+=3){
   const a=q[i]*3,b=q[i+1]*3,c=q[i+2]*3,ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2],vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,w=ux*vy-uy*vx
   n[a]+=x;n[a+1]+=y;n[a+2]+=w;n[b]+=x;n[b+1]+=y;n[b+2]+=w;n[c]+=x;n[c+1]+=y;n[c+2]+=w
   if(!(i%3072)&&late())yield
  }
  for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}
  g.setAttribute('normal',new T.BufferAttribute(n,3))
 }
 function* build(z){
  const {i,j}=z,o=origin(i,j),ox=(i+.5)*cell,oz=(j+.5)*cell,rand=rng(hash(i,j)),root=z.root=group(scene,ox,0,oz)
  z.main=[];root.visible=false
  root.userData.sphere=new T.Sphere(new T.Vector3(0,t.meshHeight(ox,oz),0),cell*.71+900)
  if(!o)return
  // Local offset of a surveyed point, mirrored where the land repeats.
  const X=x=>(x-o.X)*o.fx,Z=v=>(v-o.Z)*o.fz,open=(x,v)=>!near(x+ox,v+oz,-60)&&!t.occupied(x+ox,v+oz)
  const lots=[],parks=[],gardens=[],lawns=[],metres=cell/65536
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
   if(late())yield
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
   const step=36,most=mobile?3800:prefs.fast?7000:device.good?(prefs.level>3?20000:15000):prefs.level>3?12000:9500,pieces=mobile||prefs.fast?1:device.good?3:2,dist=600,each=pieces*2.2+.6
   let wanted=0
   for(let v=-cell/2+100;v<cell/2;v+=200)for(let x=-cell/2+100;x<cell/2;x+=200){
    const [town,,water]=t.country(x+ox,v+oz)
    if(town>=38&&water<=90)wanted+=town>110?Math.min(.95,town/190)*5.1*each:Math.min(.82,town/230)*(200/step)**2
   }
   const share=Math.min(1,most/(wanted||1))
   yield
   // Each district has its own street grid.
   const full=new Set(),fine=(x,v)=>(Math.floor(x/9)+500)*2000+Math.floor(v/9)+500
   for(let a=Math.floor((ox-cell/2)/dist);a<=Math.floor((ox+cell/2)/dist);a++){
    for(let b=Math.floor((oz-cell/2)/dist);b<=Math.floor((oz+cell/2)/dist);b++){
     const turn=(Math.imul(a*7+b*131,2654435761)>>>26)/64*pi/2,c=Math.cos(turn),sn=Math.sin(turn),cx=(a+.5)*dist,cz=(b+.5)*dist
     // What the district is made of: an old centre of closed rows, apartment
     // houses in their gardens, or new estates of tall blocks on lawns.
     const chance=k=>(Math.imul(a*73+b*179+k*37,2654435761)>>>8&65535)/65536,inner=t.country(cx,cz)[0]>165,q0=chance(1)
     const style=q0<(inner?.46:.14)?0:q0<(inner?.82:.7)?1:2,pu=100+44*chance(2),pv=(style===2?62:52)+8*chance(3),I=Math.ceil(dist/2/pu),J=Math.ceil(dist/2/pv)
     for(let i=-I;i<=I;i++)for(let j=-J;j<=J;j++){
      const wx=cx+i*pu*c-j*pv*sn,wz=cz+i*pu*sn+j*pv*c,x=wx-ox,v=wz-oz
      if(Math.abs(wx-cx)>dist/2-30||Math.abs(wz-cz)>dist/2-30||x<-cell/2||x>=cell/2||v<-cell/2||v>=cell/2)continue
      const [town,,water]=t.country(wx,wz)
      if(town<=110||water>90)continue
      if(rand()>Math.min(.95,town/190)*share){if(rand()<.55)parks.push([x,v,turn]);continue}
      const floors=town>165?4+Math.floor(rand()**2*6):2+Math.floor(rand()*2.4),long=pu-11,deep=pv-11,at=(p,q)=>[x+p*c-q*sn,v+p*sn+q*c]
      // Streets on two sides of the block.
      for(const [p,q,P,Q] of [[-pu/2,-pv/2,pu/2,-pv/2],[-pu/2,-pv/2,-pu/2,pv/2]])strips.push([5,[at(p,q),at(P,Q)]])
      const put=(p,q,w,d,h,kind=0)=>{
       const [px,pz]=at(p,q);if([-.45,0,.45].some(u=>road.has(spot(px+w*u*c,pz+w*u*sn))))return
       for(let u=-w/2;u<=w/2;u+=7)for(let e=-d/2;e<=d/2+3;e+=6)full.add(fine(px+u*c-e*sn,pz+u*sn+e*c))
       lots.push([px,pz,w,d,h,kind,turn])
      },tall=n=>Math.max(2,n)*3.15+.6,z=rand()
      if(z<.075){
       // A small park, as every quarter has.
       parks.push([x,v,turn]);lawns.push([x,v,turn,long,2.6,1],[x,v,turn,2.6,deep,1],[x,v,turn,13,13,1]) // crossing paths and a small square
      }else if(z<.11){
       // School: a long house along one side, the yard and its playing court.
       put(0,-deep/2+7,Math.min(62,long*.7),14,tall(4));lawns.push([...at(0,8),turn,long,deep-16,2],[...at(-long*.2,9),turn,26,14,3])
       for(let k=0;k<5;k++)gardens.push(at((k-2)*long*.22,deep/2-2))
      }else if(z<.145){
       // Supermarket with its car park.
       put(-long*.16,0,Math.min(46,long*.5),Math.min(28,deep*.62),5.6,4);lawns.push([...at(long*.3,0),turn,long*.36,deep*.86,1])
       gardens.push(at(long/2-2,-deep/2+3),at(long/2-2,deep/2-3))
      }else if(style===0){
       // Closed rows: house by house, now and then a gap, trees in the court.
       for(const side of [-1,1]){
        let from=-long/2
        for(let q=0;q<pieces;q++){
         const len=q===pieces-1?long/2-from:long/pieces*(.75+rand()*.5),depth=11+rand()*2.5
         if(rand()>.08)put(from+len/2,side*(pv/2-10.5),len,depth,tall(floors+Math.floor(rand()*4)-1));else gardens.push(at(from+len/2,side*(pv/2-12)))
         from+=len
        }
       }
       for(let k=0;k<3;k++)gardens.push(at((rand()-.5)*long*.9,(rand()-.5)*5))
      }else if(style===1){
       // Apartment houses in their gardens: two fifths of the plot is built on,
       // and the space between them grows with their height.
       // Of the ground left over about half is grass, the rest paved or bare.
       const n=Math.max(2,Math.floor(long/(pieces===1?40:pieces===2?27:24)))
       for(const side of pieces===1?[0]:[-1,1])for(let k=0;k<n;k++){
        const p=((k+.5)/n-.5)*long,f=floors+Math.floor(rand()*3)-1,w=Math.min(long/n-5-Math.max(0,f-5)*.6,pieces===1?30:22),off=(side||(k&1?1:-1))*(deep/2-9)
        if(rand()<.06){gardens.push(at(p,off),at(p+5,off*.5));continue}
        put(p,off,w,12+rand()*4,tall(f));gardens.push(at(p+long/n/2,off*(rand()*1.1)))
        if(rand()<.6)gardens.push(at(p,(rand()-.5)*6))
       }
      }else{
       // An estate: a few tall blocks, lawns, paths, a car park.
       lawns.push([...at(0,0),turn,long,3.2,1]) // the path between the blocks
       const n=pieces===1?2:3+(rand()<.4),f=(town>165?9:7)+Math.floor(rand()*6)
       for(let k=0;k<n;k++){put(((k+.5)/n-.5)*long,(k&1?1:-1)*(deep/2-14),20+rand()*5,16+rand()*3,tall(f+Math.floor(rand()*2)));for(let q=0;q<3;q++)gardens.push(at(((k+rand())/n-.5)*long,(k&1?-1:1)*deep*(.1+rand()*.36)))}
      }
     }
    }
    yield
   }
   // Avenues between the districts, bending a little, with traffic on them.
   for(const flip of [0,1])for(let a=Math.floor(((flip?oz:ox)-cell/2)/dist)+1;a*dist<(flip?oz:ox)+cell/2;a++){
    let run=null
    for(let b=0;b<=cell;b+=50){
     const along=(flip?ox:oz)-cell/2+b,off=a*dist+16*Math.sin(along/210+a)+8*Math.sin(along/77),wx=flip?along:off,wz=flip?off:along,[town,,water]=t.country(wx,wz)
     if(town>96&&water<70&&!t.occupied(wx,wz)){if(!run)strips.push([3,run=[]]);run.push([wx-ox,wz-oz]);for(let k=0;k<6;k++)for(const q of [-9,0,9])full.add(fine(wx-ox+(flip?k*9:q),wz-oz+(flip?q:k*9)))}else run=null
    }
   }
   yield
   // Between the districts stand single apartment houses in gardens, as they
   // do in every Turkish town; nothing there is left as bare ground.
   const gap=mobile?48:prefs.fast?46:37,free=[]
   for(let v=-cell/2+gap/2;v<cell/2;v+=gap){
    if(late())yield
    for(let x=-cell/2+gap/2;x<cell/2;x+=gap){
     const [town,,water]=t.country(x+ox,v+oz)
     if(town<=110||water>90)continue
     const px=x+(rand()-.5)*13,pz=v+(rand()-.5)*13
     if(road.has(spot(px,pz)))continue
     if([[0,0],[-13,0],[13,0],[0,-13],[0,13],[-10,-10],[10,10],[-10,10],[10,-10]].some(([a,b])=>full.has(fine(px+a,pz+b)))){if(!full.has(fine(px,pz))&&rand()<.4)gardens.push([px,pz]);continue}
     free.push([px,pz,town])
    }
   }
   {
    const some=Math.min(.86,most*(mobile?.36:.42)/(free.length+1));let n=0
    for(const [px,pz,town] of free){
     if(!(++n&255)&&late())yield
     const a=Math.floor((px+ox)/dist),b=Math.floor((pz+oz)/dist),turn=(Math.imul(a*7+b*131,2654435761)>>>26)/64*pi/2,w=13+rand()*9,d=12+rand()*5
     if(rand()<some){lots.push([px,pz,w,d,(town>165?4+Math.floor(rand()*4):3+Math.floor(rand()*3))*3.15+.6,0,turn+(rand()<.5?pi/2:0)]);if(rand()<.7)gardens.push([px+w*.5+5,pz+d*.5+4])}
     else gardens.push([px,pz],[px+9,pz-7])
    }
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
   // Far districts draw the first part of the list, so it is shuffled.
   for(let k=lots.length-1;k>0;k--){const q=Math.floor(rand()*(k+1)),l=lots[k];lots[k]=lots[q];lots[q]=l}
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
  if(!o.core&&!o.far){
   // The survey holds only part of the houses of a town. Streets it left empty
   // get theirs: facing the street, in a garden, as high as the quarter is dense.
   const taken=new Set(),at=(x,v)=>(Math.floor(x/8)+500)*2000+Math.floor(v/8)+500,most=mobile?1200:prefs.fast?2200:device.good?7500:5000
   let marks=0
   for(const [x,v,w,d,,,a] of lots){if(!(++marks&31)&&late())yield;const c=Math.cos(a),s=Math.sin(a);for(let p=-w/2-4;p<=w/2+4;p+=6)for(let q=-d/2-4;q<=d/2+4;q+=6)taken.add(at(x+p*c-q*s,v+p*s+q*c))}
   for(const [k,p] of strips){for(let e=1;e<p.length;e++){if(late())yield;const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,d=Math.hypot(dx,dz)||1,h=widths[k]/2+1;for(let q=0;q<=d;q+=6)for(const s of [-h,0,h])taken.add(at(x+dx*q/d-dz/d*s,v+dz*q/d+dx/d*s))}}
   let count=0
   for(const [k,p] of strips){
    if(k<3||k>5||count>most)continue
    for(let e=1;e<p.length;e++){
     if(late())yield
     const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,L=Math.hypot(dx,dz)||1,c=dx/L,s=dz/L,turn=Math.atan2(dz,dx)
     if(L<17)continue
     for(const side of [-1,1])for(let q=L<40?1:9;q<L-7;){
      const town=t.country(x+c*q+ox,v+s*q+oz)[0],w=town>110?15+rand()*8:9+rand()*5,d=town>110?12+rand()*4:8+rand()*4
      q+=w/2;const off=side*(widths[k]/2+4+d/2),px=x+c*q-s*off,pz=v+s*q+c*off;q+=w/2+6+rand()*(town>150?7:16)
      if(town<60||rand()>town/150||count>most)continue
      let clear=true;for(let a=-w/2;a<=w/2&&clear;a+=5)for(let b=-d/2;b<=d/2;b+=5)if(taken.has(at(px+a*c-b*s,pz+a*s+b*c))){clear=false;break}
      if(!clear)continue
      for(let a=-w/2-2;a<=w/2+2;a+=6)for(let b=-d/2-2;b<=d/2+2;b+=6)taken.add(at(px+a*c-b*s,pz+a*s+b*c))
      count++;lots.push([px,pz,w,d,(town>165?4+Math.floor(rand()**2*6):town>110?3+Math.floor(rand()*3):1+Math.floor(rand()*1.6))*3.15+.6,0,turn])
      gardens.push([px+c*(w/2+4),pz+s*(w/2+4)]);if(rand()<.6)gardens.push([px-s*side*(d/2+6),pz+c*side*(d/2+6)])
     }
    }
   }
   // Then the inside of the blocks, square with the nearest street.
   const lie=new Map(),area=(x,v)=>Math.floor(x/70)*4096+Math.floor(v/70)
   for(const [k,p] of strips)if(k<6)for(let e=1;e<p.length;e++){if(!(++marks&63)&&late())yield;const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,d=Math.hypot(dx,dz)||1;for(let q=0;q<=d;q+=35)lie.set(area(x+dx*q/d,v+dz*q/d),Math.atan2(dz,dx))}
   const gap=mobile?46:31;let last=0
   for(let v=-cell/2+gap/2;v<cell/2;v+=gap){
    if(late())yield
    for(let x=-cell/2+gap/2;x<cell/2;x+=gap){
     if(!(++marks&15)&&late())yield
     const town=t.country(x+ox,v+oz)[0];if(town<90)continue
     const id=area(x,v),turn=lie.get(id)??lie.get(id+1)??lie.get(id-1)??lie.get(id+4096)??lie.get(id-4096);if(turn===undefined)continue
     if(count>most||rand()>town/190){gardens.push([x,v]);continue}
     const c=Math.cos(turn),s=Math.sin(turn),w=town>120?15+rand()*7:10+rand()*4,d=11+rand()*4,px=x+(rand()-.5)*8,pz=v+(rand()-.5)*8
     let clear=true;for(let a=-w/2-1;a<=w/2+1&&clear;a+=5)for(let b=-d/2-1;b<=d/2+1;b+=5)if(taken.has(at(px+a*c-b*s,pz+a*s+b*c))){clear=false;break}
     if(!clear){if(!taken.has(at(px,pz)))gardens.push([px,pz]);continue}
     count++;lots.push([px,pz,w,d,(town>165?4+Math.floor(rand()**2*6):town>110?3+Math.floor(rand()*3):1+Math.floor(rand()*1.6))*3.15+.6,0,turn])
     if(rand()<.7)gardens.push([px+c*(w/2+4),pz+s*(w/2+4)])
    }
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
    if(open(x,q)&&Math.hypot(x+ox-11967,q+oz+2375)>150)halls.push([x,q,s])
   }
  }
  // A surveyed mosque stands beside its road, never on it.
  for(let k=halls.length-1;k>=0;k--){
   const hall=halls[k];let bad=true
   for(let turn=0;turn<5&&bad;turn++){
    bad=false
    for(const [c,p] of strips){if(c===rail)continue;for(let e=1;e<p.length;e++){
     const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,u=clamp(((hall[0]-x)*dx+(hall[1]-v)*dz)/(dx*dx+dz*dz||1)),a=hall[0]-x-dx*u,b=hall[1]-v-dz*u,d=Math.hypot(a,b),need=16*hall[2]+widths[c]/2+1
     if(d<need){bad=true;const l=Math.hypot(dx,dz)||1,g=(need-d+1)/(d||1);if(d>.5){hall[0]+=a*g;hall[1]+=b*g}else{hall[0]-=dz/l*need;hall[1]+=dx/l*need}}
    }}
    if(late())yield
   }
   if(bad&&hall[2]>.62){hall[2]=Math.max(.5,hall[2]*.62);k++;continue}
   if(bad||!open(hall[0],hall[1]))halls.splice(k,1)
  }
  {
   {
   }
  }
  // A long block has to be clear at both ends, too.
  const free=l=>open(l[0],l[1])&&!t.landmark?.yard(l[0]+ox,l[1]+oz,6+Math.hypot(l[2],l[3])/2)&&(l[2]<26||[-.5,.5].every(u=>open(l[0]+l[2]*u*Math.cos(l[6]),l[1]+l[2]*u*Math.sin(l[6]))))&&!halls.some(([x,v,s])=>Math.hypot(l[0]-x,l[1]-v)<14*s+l[2]*.4)
  const list=[];let looked=0
  for(const l of lots){
   if(!(++looked&31)&&late())yield
   if(free(l)){l.push(t.meshHeight(l[0]+ox,l[1]+oz),Math.cos(l[6]),Math.sin(l[6]));list.push(l)}
  }
  const houses=list.filter(l=>l[5]!==3),glass=list.filter(l=>l[5]===3)
  yield
  if(houses.length){
   // Red tiles on most houses of the north and west; flat roofs with heaters
   // in the south and east.
   const red=oz<-300000?.78:oz<-120000?(ox>250000?.35:.6):ox<-450000?.62:ox>150000?.12:.3
   for(const l of houses)l.red=l[5]===0&&(l[4]<8.5&&l[2]<26||l[4]<23&&l[3]<17&&(Math.abs(Math.sin(l[0]*12.9+l[1]*7.7))*917)%1<red)
   const pitched=houses.filter(l=>l.red),level=houses.filter(l=>!l.red),tall=level.filter(l=>l[5]!==2)
   const W=layer(root,cube,walls,houses.length,true),A=W.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of houses.entries()){if(!(k&255)&&late())yield;set(A,k,x,y+h*.5-1,v,w,h+2,d,c,s);if(houses[k][5]===2)A[k*16+1]=1e-4;glaze[Math.floor(rand()*8)].toArray(W.instanceColor.array,k*3)}
   z.wall=W
   if(level.length){
    const R=layer(root,cube,roofs,level.length,true),a=R.instanceMatrix.array
    for(const [k,[x,v,w,d,h,q,,y,c,s]] of level.entries()){if(!(k&255)&&late())yield;set(a,k,x,y+h+.42,v,w+1.1,.92,d+1.1,c,s);(q===2?metal:slab)[Math.floor(rand()*5)].toArray(R.instanceColor.array,k*3)}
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
    // A stair head for every house of a row, as large as a stair and no larger.
    const heads=[];for(const [x,v,w,d,h,,,y,c,s] of tall){const n=w>28?Math.floor((w-1)/17+.5):1;for(let k=0;k<n;k++){const u=((k+.5)/n-.5)*w+w/n*.13;heads.push([x+u*c,y+h+1.7,v+u*s,Math.min(5.4,w/n*.36),2.4,Math.min(4.6,d*.36),c,s])}}
    const G=layer(root,cube,gear,heads.length),a=G.instanceMatrix.array
    for(const [k,q] of heads.entries())set(a,k,...q)
    z.gear=G
   }
   yield
   const S=layer(root,sheet,shade,houses.length),a=S.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of houses.entries()){if(!(k&511)&&late())yield;set(a,k,x,y+.19,v,w,h,d,c,s)}
   z.shade=S
   yield
   const small=yield* fit(root,houses,pitched,level,rand);z.fittings=small;if(late())yield
   // A short driveway and an irregular garden fit each rural home.
   const pts=[],col=[],idx=[]
   for(const [x,v,w,d,h] of houses){
    if(!(++looked&63)&&late())yield
    // Town streets are paved by the ground itself.
    if(w>=18||h>=9||pts.length>(mobile?90000:190000))continue
    const n=pts.length/3,c=soils[Math.floor(rand()*5)],ext=4+rand()*8
    for(const [p,q] of [[-1,-.7],[-.69,-1],[1,-.83],[1.1,.82],[.43,1.3],[-.31,1.12],[-1,.8]]){
     // Trodden earth by the walls that thins out into the grass.
     const a=p*(w*.53+ext*rand()*.5+1),b=q*(d*.62+ext*rand()*.5+2),g=.8+.32*rand()
     for(const [far,seen] of [[1,.62],[1.55+.5*rand(),0]]){const e=x+a*far,k=v+b*far;pts.push(e,t.meshHeight(e+ox,k+oz)+.12,k);col.push(c.r*g,c.g*g,c.b*g,seen)}
    }
    for(let q=1;q<6;q++)idx.push(n,n+q*2+2,n+q*2)
    for(let q=0;q<7;q++){const i=n+q*2,j=n+(q+1)%7*2;idx.push(i,j+1,i+1,i,j,j+1)}
   }
   if(pts.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);if(late())yield;yield* normals(g)
    z.yards=new T.Mesh(g,earth);z.yards.renderOrder=-2001;root.add(z.yards)
   }
  }
  // Every apartment house stands on its own paved forecourt; small houses keep
  // their garden up to the wall.
  if(!mobile)for(const [x,v,w,d,h,kind,a] of houses)if(h>9&&kind<2)lawns.push([x,v,a,w+6.5,d+6.5,1])
  if(lawns.length){
   // Lawns, school yards and car parks, laid over the ground in squares.
   const pts=[],col=[],idx=[],most=mobile?16000:prefs.fast?40000:120000,grid=mobile||prefs.fast?34:17
   for(const [x,v,turn,w,d,kind] of lawns){
    if(pts.length/3>most)break
    if(late())yield
    if(!open(x,v)||t.landmark?.yard(x+ox,v+oz,Math.hypot(w,d)/2))continue
    const nx=Math.max(1,Math.round(w/(w*d>1500?grid:26))),nz=Math.max(1,Math.round(d/(w*d>1500?grid:26))),n=pts.length/3,c=Math.cos(turn),s=Math.sin(turn),base=ground[kind][Math.floor(rand()*ground[kind].length)],up=kind===3?.2:.13
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=(i/nx-.5)*w,q=(j/nz-.5)*d,e=x+p*c-q*s,k=v+p*s+q*c,g=kind?1:.8+.36*rand();pts.push(e,t.meshHeight(e+ox,k+oz)+up,k);col.push(base.r*g,base.g*g,base.b*g*(kind?1:.9+.2*rand()),kind?.95:.86)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=n+j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
   }
   if(pts.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);if(late())yield;yield* normals(g)
    z.lawns=new T.Mesh(g,earth);z.lawns.renderOrder=-2002;root.add(z.lawns)
   }
  }
  if(glass.length){
   const G=layer(root,arch,plastic,glass.length,true),a=G.instanceMatrix.array
   for(const [k,[x,v,w,d,h,,,y,c,s]] of glass.entries()){const turn=d>w;set(a,k,x,y-.3,v,turn?d:w,h+1.4,turn?w:d,turn?-s:c,turn?c:s);film[Math.floor(rand()*5)].toArray(G.instanceColor.array,k*3)}
   z.glass=G
  }
  // What can be flown into, in metres from the middle of the cell.
  z.solid=()=>boxes([...houses.map(([x,v,w,d,h,,,y,c,s])=>[x,v,w,d,y,h+(h<8.5?1.2:.4),c,s]),...glass.map(([x,v,w,d,h,,,y,c,s])=>[x,v,w,d,y,h,c,s]),
   ...halls.flatMap(([x,q,s])=>{const y=t.meshHeight(x+ox,q+oz),k=.55*s+.45,c=Math.cos(-.32),e=Math.sin(-.32);return [[x,q,20*s,20*s,y,8*k,c,e],[x,q,13*s,13*s,y,16*k,c,e],[x+(9.6*c-11.4*e)*s,q+(9.6*e+11.4*c)*s,2.6*s,2.6*s,y,36*k,c,e]]})])
  yield
  // Halls face the qibla, a little east of south.
  if(halls.length)[z.mosque,z.minster]=[t.shrines.semtk,mobile?t.shrines.semtk:t.shrines.semt].map(kit=>kit.map(([g,material])=>{
   const M=layer(root,g,material,halls.length),a=M.instanceMatrix.array
   for(const [k,[x,q,s]] of halls.entries())set(a,k,x,t.meshHeight(x+ox,q+oz),q,s,.55*s+.45,s,Math.cos(-.32),Math.sin(-.32))
   return M
  }))
  yield
  // Roads. Cut at every ground triangle so that ribbons follow the slope.
  // A lane only stands where somebody lives: no empty street grids in the fields.
  const homes=new Set(),lived=(x,v)=>{const i=Math.floor(x/110),j=Math.floor(v/110);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(homes.has((i+a)*4096+j+b))return true;return false}
  for(const l of lots)homes.add(Math.floor(l[0]/110)*4096+Math.floor(l[1]/110))
  const buffers=paving.map(()=>({p:[],uv:[],lit:[],wide:[],idx:[]})),step=t.step;let work=0
  // Roads end where a mosque, stadium or shopping centre stands.
  const posts=[],masts=[],heads=new Set(),loose=[]
  const ways=[],meet=new Map(),spotOf=(x,v)=>Math.round(x)*8192+Math.round(v)
  for(const [k,p] of strips){
   if(!t.landmark){ways.push([k,p]);continue}
   const pad=widths[k]/2+(k<6?4:1.5),hit=(x,v)=>t.landmark(x+ox,v+oz,pad);let run=[],door=null
   let torn=false
   const close=end=>{if(run.length>1){ways.push([k,run]);if(torn||end)loose.push([ways.length-1,torn,end])}run=[];torn=end}
   // From where the road meets the building to where it leaves it again: the way
   // round the nearer side, as the streets around a real stadium run.
   const round=(P,Q)=>{
    const dx=Q[0]-P[0],dz=Q[1]-P[1],d=Math.hypot(dx,dz);if(d<4||d>420)return null
    const n=Math.max(4,Math.ceil(d/9));let best=null
    for(const s of [-1,1]){
     const off=[0];let far=0
     for(let i=1;i<n;i++){let q=0;const x=P[0]+dx*i/n,v=P[1]+dz*i/n;while(q<190&&hit(x-dz/d*q*s,v+dx/d*q*s))q+=3;off.push(q);far=Math.max(far,q)}
     off.push(0);if(far>=190)continue
     // Round off the corners, never towards the building.
     for(let r=0;r<3;r++)for(let i=1;i<n;i++)off[i]=Math.max(off[i],(off[i-1]+off[i+1])/2)
     if(!best||far<best.far)best={far,path:off.slice(1,-1).map((q,i)=>[P[0]+dx*(i+1)/n-dz/d*q*s,P[1]+dz*(i+1)/n+dx/d*q*s])}
    }
    if(!best)return null
    // The whole way must be free, between its corners too; else the road is cut.
    const line=[P,...best.path,Q],free=(x,v)=>!t.landmark(x+ox,v+oz,pad-1.5)
    for(let e=1;e<line.length;e++){const [a,b]=line[e-1],[x,v]=line[e],m=Math.max(1,Math.ceil(Math.hypot(x-a,v-b)/3));for(let i=e>1?0:1;i<=m;i++)if(!free(a+(x-a)*i/m,b+(v-b)*i/m)&&(e>1||i<m)&&(e<line.length-1||i<m))return null}
    return best.path
   }
   for(let e=0;e<p.length;e++){
    const [x,v]=p[e]
    if(!e){if(hit(x,v))door=[];else run.push([x,v]);continue}
    const [a,b]=p[e-1],d=Math.hypot(x-a,v-b)
    if(!door&&!t.landmark.about(a+ox,b+oz,x+ox,v+oz)){run.push([x,v]);continue}
    for(let q=1,n=Math.max(1,Math.ceil(d/4)),was=[a,b];q<=n;q++){
     const at=[a+(x-a)*q/n,b+(v-b)*q/n],now=hit(...at)
     if(!door&&now)door=was
     else if(door&&!now){
      const way=k<6&&door.length&&run.length?round(door,at):null
      if(way){if(run.at(-1)!==door&&q>1)run.push(door);run.push(...way,at)}
      else{if(door.length&&q>1&&run.length)run.push(door);close(true);run.push(at)}
      door=null
     }
     was=at
    }
    if(!door)run.push([x,v])
   }
   if(door&&door.length&&run.length)run.push(door)
   close(!!door);if(late())yield
  }
  // A street that a building cut short is taken back to its last junction, so
  // that none ends blind in front of a wall.
  {
   const spots=new Map(),tile14=(x,v)=>Math.floor(x/14)*8192+Math.floor(v/14),near30=new Map()
   for(const l of list){const id=Math.floor(l[0]/36)*4096+Math.floor(l[1]/36);(near30.get(id)||near30.set(id,[]).get(id)).push(l)}
   for(const [i,[k,p]] of ways.entries())if(k<6){if(!(i&63)&&late())yield;for(let e=1;e<p.length;e++){const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,n=Math.ceil(Math.hypot(dx,dz)/12)||1;for(let q=0;q<=n;q++){const id=tile14(x+dx*q/n,v+dz*q/n),w=spots.get(id);if(w===undefined)spots.set(id,i);else if(w!==i)spots.set(id,-1)}}}
   const joined=([x,v],i)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const w=spots.get(tile14(x+a*11,v+b*11));if(w!==undefined&&w!==i)return true}return false}
   const home=([x,v])=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(near30.get((Math.floor(x/36)+a)*4096+Math.floor(v/36)+b)?.some(l=>Math.hypot(l[0]-x,l[1]-v)<26+Math.max(l[2],l[3])/2))return true;return false}
   const cut=new Set(loose.map(l=>l[0]))
   for(const [i,[k,p]] of ways.entries()){
    if(!(i&63)&&late())yield
    if(k!==5&&!(cut.has(i)&&k>2&&k<6))continue
    // Long stretches lose their blind end piece by piece.
    const fine=[];for(let e=0;e<p.length;e++){if(e){const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,n=Math.ceil(Math.hypot(dx,dz)/24);for(let q=1;q<n;q++)fine.push([x+dx*q/n,v+dz*q/n,1])}fine.push(p[e])}
    const edge=q=>Math.abs(q[0])>cell/2-30||Math.abs(q[1])>cell/2-30,stay=q=>edge(q)||joined(q,i)||!cut.has(i)&&home(q)
    let a=0,b=fine.length-1;while(a<=b&&!stay(fine[a]))a++;while(b>=a&&!stay(fine[b]))b--
    // A piece that touches no other street at all is no street.
    if(!joined(fine[0],i)&&!joined(fine.at(-1),i)&&!edge(fine[0])&&!edge(fine.at(-1))&&!fine.some(q=>joined(q,i)))b=a-1
    if(a||b<fine.length-1)ways[i][1]=b<=a?[]:fine.slice(a,b+1).filter((q,e,l)=>!q[2]||!e||e===l.length-1).map(q=>[q[0],q[1]])
   }
  }
  if(!mobile)for(const [k,p] of ways)if(k<6)for(const [i,[x,v]] of p.entries()){const s=spotOf(x,v);meet.set(s,(meet.get(s)||0)+(i&&i<p.length-1?2:1))}
  const crossing=([x,v])=>(meet.get(spotOf(x,v))||0)>2
  for(const [k,p] of ways){
   if(k<4&&p.length>1)z.main.push(p.map(([x,v])=>[x+ox,v+oz]))
   const out=buffers[k<5?0:k===5?1:k===rail?2:3],half=widths[k]/2,walk=!mobile&&!prefs.fast&&(k===3||k===4||k===5)
   if(mobile&&k===5&&strips.length>900&&work%2){work++;continue}
   let gone=1,mast=29,flip=1
   for(let e=1;e<p.length;e++){
    const ax=p[e-1][0]+ox,az=p[e-1][1]+oz,dx=p[e][0]+ox-ax,dz=p[e][1]+oz-az,d=Math.hypot(dx,dz)
    if(d<.5||(k===5||k===7)&&!lived(ax-ox+dx/2,az-oz+dz/2))continue
    const lamps=k<6&&(o.core||(t.coverAt(o.X+(ax-ox+dx/2)*o.fx,o.Z+(az-oz+dz/2)*o.fz)&3)>0||k<2),start=gone;gone+=d
    if(k<6)for(;mast<gone;mast+=58){
     flip=-flip;if(!lamps||posts.length>63000)continue
     // The arm hangs over the lane, the foot stands on the pavement.
     const u=mast-start,x=ax+dx/d*u,v=az+dz/d*u
     for(const s of k<2?[-1,1]:[flip]){
      const a=x-s*dz/d*(half+.75),b=v+s*dx/d*(half+.75),id=Math.floor(a/20)*4096+Math.floor(b/20)
      if(near(a,b,-190)||heads.has(id)||t.landmark?.(a,b,1))continue
      heads.add(id);const y=t.meshHeight(a,b),q=k<4?2.4:1.7,X=s*dz/d,Z=-s*dx/d
      posts.push(a+X*q-ox,y+(k<4?9.3:7.2),b+Z*q-oz);masts.push(a,y,b,X,Z,k<4?1:.775)
     }
    }
    const cuts=[0,1]
    for(const [s,f] of [[ax,dx],[az,dz],[ax+az,dx+dz]]){
     if(Math.abs(f)<.01)continue
     const lo=Math.min(s,s+f)/step,hi=Math.max(s,s+f)/step
     for(let q=Math.ceil(lo);q<=hi;q++)cuts.push((q*step-s)/f)
    }
    const M=!mobile&&k<6&&crossing(p[e-1]),N=!mobile&&k<6&&crossing(p[e]),jam=u=>Math.min(20,M?u*d:20,N?(1-u)*d:20),bend=[]
    if(M||N)for(const u of [d>40?20/d:.5,d>40?1-20/d:.5]){cuts.push(u);bend.push(u)}
    cuts.sort((a,b)=>a-b)
    let from=0
    for(const to of cuts){
     if((to-from)*d<7&&to<1&&!bend.includes(to)||to<=from)continue
     const mx=ax+dx*(from+to)/2,mz=az+dz*(from+to)/2
     if(!near(mx,mz,-210)){
      const n=out.p.length/3
      for(const [u,extra] of [[from,-.6],[to,.6]])for(const s of [-1,1]){
       const x=ax+dx*u+dx/d*extra-s*dz/d*half,v=az+dz*u+dz/d*extra+s*dx/d*half
       out.p.push(x-ox,t.meshHeight(x,v)+(k<5?.42:.34),v-oz);out.uv.push(k<6?s*half:s,u*d+extra);out.lit.push(lamps?start+u*d:-9);out.wide.push(half,jam(u))
      }
      out.idx.push(n,n+1,n+2,n+1,n+3,n+2)
      // Pavements lie below the carriageways, so that crossings stay clear.
      if(walk&&lamps){
       const W=buffers[4],n=W.p.length/3,wide=half+(k===5?1.9:2.4)
       for(const [u,extra] of [[from,-.6],[to,.6]])for(const s of [-1,1]){
        const x=ax+dx*u+dx/d*extra-s*dz/d*wide,v=az+dz*u+dz/d*extra+s*dx/d*wide
        W.p.push(x-ox,t.meshHeight(x,v)+.32,v-oz);W.uv.push(s*wide,u*d+extra);W.lit.push(start+u*d);W.wide.push(half,wide)
       }
       W.idx.push(n,n+1,n+2,n+1,n+3,n+2)
      }
     }
     from=to
    }
    if(!(++work&31)&&late())yield
   }
  }
  const lanes=[]
  for(const [k,a] of buffers.entries()){
   if(!a.idx.length){lanes.push(null);continue}
   if(late())yield
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));if(k<2||k===4){g.setAttribute('lit',new T.Float32BufferAttribute(a.lit,1));g.setAttribute('wide',new T.Float32BufferAttribute(a.wide,2))};g.setIndex(a.idx);yield* normals(g)
   const m=new T.Mesh(g,paving[k]);root.add(m);lanes.push(m)
  }
  z.roads=lanes
  z.masts=masts
  if(posts.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(posts,3));g.boundingSphere=root.userData.sphere
   z.lamps=new T.Points(g,sodium);z.lamps.visible=false;z.lamps.renderOrder=-2000;root.add(z.lamps)
  }
  yield
  // Trees: mapped groves in Adana, elsewhere drawn from the woodland cover.
  const trees=[],tree=(x,v,h,pine=false,kind)=>{if(Math.abs(x)<2600&&Math.abs(v)<2600&&!bare(x+ox,v+oz)&&!t.occupied(x+ox,v+oz)&&!t.landmark?.yard(x+ox,v+oz,8))trees.push([x,v,h,pine,kind])}
  // Olives along the Aegean and Mediterranean shores, poplars inland.
  const shore=ox<-640000||(ox<-480000&&oz>-200000)||oz>20000
  if(o.core){
   for(const [x,v] of town.yards.get(o.id)||[])tree(X(x),Z(v),5+rand()*8)
   for(const [x,v] of town.woods.get(o.id)||[]){const a=rand()*pi;for(let k=0;k<14;k++)tree(X(x)+7*k*Math.cos(a)+rand()*21,Z(v)+7*k*Math.sin(a)+rand()*17,5+rand()*14)}
  }else{
   for(let k=0;k<houses.length&&trees.length<900;k+=3){if(late())yield;if(houses[k][2]<20)tree(houses[k][0]+houses[k][2]*.6+5,houses[k][1]+7,4+rand()*7)}
  }
  if(!o.core){
   // Squares and gardens of the town, and trees along its streets.
   const green=Math.min(1,(mobile?1100:prefs.fast?2600:prefs.level>3||device.good?17000:12000)/(gardens.length*2.5+1))
   for(const [x,v] of gardens){if(rand()>green)continue;if(late())yield;for(let k=0,n=1+Math.floor(rand()*4);k<n;k++)tree(x+(rand()-.5)*13,v+(rand()-.5)*13,4.5+rand()*7,false,rand()<.14?5:rand()<.16?1:0)}
   // Rows of street trees, every other house or so.
   if(!mobile){
    const line=prefs.fast?2200:7500;let set=0
    for(const [k,p] of strips){
     if(k!==5&&k!==3||set>line)continue
     if(late())yield
     const green=(Math.abs(Math.sin(p[0][0]*.031+p[0][1]*.017)*431)%1)<.62;if(!green)continue
     for(let e=1;e<p.length;e++){const [x,v]=p[e-1],dx=p[e][0]-x,dz=p[e][1]-v,d=Math.hypot(dx,dz)||1,off=widths[k]*.5+1.8
      for(let q=6;q<d-5;q+=11+rand()*9)for(const m of [-1,1])if(rand()<.62){tree(x+dx*q/d-dz/d*off*m,v+dz*q/d+dx/d*off*m,4.5+rand()*4.5,false,rand()<.1?1:0);set++}}
    }
   }
   const most=mobile?900:prefs.fast?2200:device.good?9000:prefs.level>3?6000:4200,cut=Math.min(1,(most+(mobile?700:3000)-trees.length)/(parks.length*(mobile?7:20)+1))
   for(const [x,v,a] of parks){if(late())yield;if(rand()>cut)continue;const c=Math.cos(a),s=Math.sin(a);for(let k=0;k<(mobile?7:20);k++){const p=(rand()-.5)*104,q=(rand()-.5)*34;tree(x+p*c-q*s,v+p*s+q*c,5+rand()*8,false,rand()<.16?5:rand()<.2?1:0)}}
  }
  z.streets=ways.filter(([k])=>k>2&&k<6&&k!==4||k===4&&!o.far).map(([k,p])=>[k,p,!o.far&&o])
  // Poplars in rows along the field edges of the plateau.
  if(!o.core&&t.meshHeight(ox,oz)>450)for(let k=0;k<(mobile?4:14);k++){
   const x=(rand()-.5)*cell*.9,v=(rand()-.5)*cell*.9,a=rand()*pi,c=t.coverAt(o.X+x*o.fx,o.Z+v*o.fz)
   if((c&3)||(c>>4&3)>1||(c>>2&3)>1)continue
   for(let q=0,n=8+rand()*18;q<n;q++)tree(x+q*6.5*Math.cos(a),v+q*6.5*Math.sin(a),12+rand()*7,false,2)
  }
  if(trees.length){
   const C=layer(root,leaf,canopy,trees.length,true),a=C.instanceMatrix.array,S=layer(root,leaf,leafShade,trees.length),q=S.instanceMatrix.array,c=Math.cos(.59),s=Math.sin(.59)
   for(let [k,[x,v,h,pine,kind]] of trees.entries()){
    if(!(k&127)&&k&&late())yield
    const y=t.meshHeight(x+ox,v+oz),n=rand()
    kind??=pine?1:y<420&&shore&&rand()<.45?3:y>600&&rand()<.3?2:0
    if(kind===3)h=Math.min(h,4+n*3)
    const w=h*(kind===1?.5+rand()*.22:kind===2?.3+rand()*.1:kind===3?1.05+rand()*.35:.66+rand()*.4)
    set(a,k,x,y-.2,v,.88+rand()*.3,h,1,1,0);a[k*16+1]=kind===3?6:kind===2?4:kind===1?(shore?2:3):rand()<.12?5:rand()<.5?0:1
    C.instanceColor.setXYZ(k,.78+n*.44,.82+n*.32,.74+n*.24)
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
 let ready=0
 function run(z){if(z.job?.next().done){z.job=null;ready++;for(const m of [z.wall,z.glass,...z.mosque||[],...z.minster||[],...z.roads||[]])m?.layers.enable(keepOut)}return !z.job}
 let next=null
 function prime(p){
  plan(p,Math.min(15000,reach()))
  until=Infinity
  for(const [,z] of queue)while(!run(z));
  next=null
 }
 t.solids?.test((x,y,h)=>{
  const z=active.get(Math.floor(x/cell)+':'+Math.floor(h/cell));if(!z?.solid)return false
  z.block??=z.solid();return z.block(x-z.x,y,h-z.z)
 })
 const margins=verges(scene,t,mobile,leaf),drive=traffic(scene,t,active),kerbs=kerb(scene,t,active,motorcar,carPaint,coats,leaf,canopy,mobile,prefs)
 function update(cam,time){
  const p=cam.position
  if(!next||Math.hypot(p.x-next.x,p.z-next.z)>700){next=p.clone();plan(p,reach())}
  until=performance.now()+(mobile?2.5:3.5)
  while(queue.length&&!late())if(run(queue[0][1]))queue.shift()
  const scale=(prefs.fast?.54:1)*prefs.range*Math.min(2.5,35/cam.fov),r=2200+Math.min(2,42/cam.fov)*(prefs.fast?4300:8200)*prefs.range,road=6200+(prefs.fast?8200:17700)*prefs.range
  for(const z of active.values()){
   const flat=Math.hypot(p.x-z.x,p.z-z.z),y=p.y-z.root?.userData.sphere?.center.y,d=Math.hypot(flat,y)
   if(!z.root||z.job){if(z.root)z.root.visible=false;continue}
   z.root.visible=flat<Math.max(road,2000+17500*scale)
   const on=(m,limit)=>{if(m)m.visible=d<limit}
   on(z.wall,3400+17500*scale);on(z.roof,3500+9300*scale);on(z.pitch,3500+9300*scale);on(z.gear,3300+2850*scale);on(z.shade,3200+8900*scale)
   // Only the cell under the aircraft and its near edges carry the small pieces.
   if(z.fittings){const close=flat<(prefs.fast?4300:5200)&&y<1100,sharp=Math.min(2.2,35/cam.fov)*(prefs.fast?.62:prefs.level>3?1.15:.9),near=device.good||prefs.level>3?1:prefs.fast?.5:.8,part=.6*(device.good||prefs.level>4?1:prefs.level>3?.75:prefs.fast?.3:.5);for(const m of z.fittings){const a=m.userData.at,away=a?Math.hypot(p.x-a[0],p.z-a[1]):0;m.visible=close&&away<1350*sharp;m.count=Math.ceil(m.instanceMatrix.count*(a&&away<800?near:part))}}
   on(z.yards,3900+5800*scale);on(z.lawns,4200+9500*scale);on(z.glass,3500+17500*scale);if(z.mosque){const close=!mobile&&flat<4600&&d<4800;for(const m of z.mosque)m.visible=!close&&d<3500+12000*scale;for(const m of z.minster)m.visible=close}
   if(z.lamps)z.lamps.visible=day.night>.03
   on(z.trees,r+1800);on(z.leafShade,Math.min(r,prefs.fast?3150:6700)+1500)
   if(z.roads)z.roads.forEach((m,k)=>{if(m)m.visible=flat<(k===4?5200:k?Math.min(road,9900):road)})
   // Homes are stored largest first or shuffled, so distant districts draw a prefix.
   const part=d>(mobile?7000:12500)?.34:d>(mobile?3800:6500)?.6:1
   for(const m of [z.wall,z.roof,z.pitch,z.shade,z.gear])if(m)m.count=m.instanceMatrix.count>240?Math.ceil(m.instanceMatrix.count*part):m.instanceMatrix.count
   if(mobile&&z.shade)z.shade.visible&&=d<3200
   if(mobile&&z.gear)z.gear.visible&&=d<2600
  }
  // Unlit cut-outs follow the daylight by hand.
  const k=day.uniforms.daylight.value;shade.opacity=.5*day.light;leafShade.opacity=.57*day.light
  margins(p);drive(time,cam);kerbs(cam)
 }
 return {prime,update,get size(){return active.size},get ready(){return ready}}
}
// Single trees of gardens, streets and field edges, from the same pictures
// as the woods.
const treesOf=(r,mobile)=>treeMaterial(pictures(r,mobile),standCode+`
 void main(){
  vec4 at=modelMatrix*vec4(instanceMatrix[3].xyz,1.);
  stand(at.xyz,instanceMatrix[1].y,instanceMatrix[0].x,instanceMatrix[0].y,instanceColor,fract(instanceMatrix[3].x*.373+instanceMatrix[3].z*.731),position.xy);
 }`,{},mobile)
// Blade clusters beside each runway and the tree rows around each field.
function verges(scene,t,mobile,shape){
 const rand=rng(9137),d=new T.Object3D()
 const grass=paint(128,64,c=>{
  for(let i=0;i<175;i++){
   const x=rand()*128,h=rand()**2*61
   c.fillStyle=rand()>.5?'#a4a063':'#68733c';c.beginPath();c.moveTo(x,64);c.lineTo(x-5+rand()*10,62-h);c.lineTo(x+2,64);c.fill()
  }
 })
 const verge=flat(0xffffff,{map:grass,alphaTest:.35,side:T.DoubleSide})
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
  const k=day.uniforms.daylight.value;verge.color.setRGB(k,k,k)
  for(const a of fieldsNear(p.x,p.z))if(!planted.has(a.code)&&(p.x-a.x)**2+(p.z-a.z)**2<11000**2){plant(a);break}
  for(const {a,root} of planted.values()){
   const q=(p.x-a.x)**2+(p.z-a.z)**2
   root.visible=q<11000**2
   for(const m of root.children)if(m.userData.low)m.visible=p.y-a.h<175&&q<3300**2
  }
 }
}
// A street lamp as on Turkish roads: concrete foot, tapered galvanised mast, a
// bent arm over the lane and a flat lantern. The arm points along +x.
function streetLamp(mobile){
 const p=[],n=[],c=[],put=(g,col)=>{const q=g.index?g.toNonIndexed():g;p.push(...q.attributes.position.array);n.push(...q.attributes.normal.array);for(let i=0;i<q.attributes.position.count;i++)c.push(...col)}
 const steel=[.36,.37,.375],sides=mobile?4:7
 const bar=(a,b,r0,r1,col)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r1,r0,d.length(),sides,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);put(g,col)}
 put(new T.BoxGeometry(.5,.55,.5).translate(0,.1,0),[.42,.41,.39])
 bar([0,.3,0],[0,8.3,0],.11,.065,steel);bar([0,8.3,0],[.35,9.05,0],.065,.055,steel);bar([.35,9.05,0],[1.1,9.4,0],.055,.05,steel);bar([1.1,9.4,0],[2.05,9.48,0],.05,.045,steel)
 put(new T.BoxGeometry(.95,.13,.34).translate(2.45,9.49,0),[.22,.225,.23]);put(new T.BoxGeometry(.72,.05,.25).translate(2.5,9.41,0),[1,.93,.78])
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}
// Parked cars and street trees of the few streets close below. Where one
// stands follows from its place, so it is there again on the next pass.
function kerb(scene,t,active,car,paintwork,coats,leaf,canopy,mobile,prefs){
 const max=mobile?1400:7000,cars=new T.InstancedMesh(car,paintwork,mobile?1:max),trees=new T.InstancedMesh(leaf,canopy,mobile?1400:3600)
 for(const m of [cars,trees]){m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false;m.count=0;scene.add(m)}
 // One street lamp, copied to every road of the country.
 const lampMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.45});lampMat.onBeforeCompile=s=>{
  s.uniforms.night=day.uniforms.night
  s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=step(.95,vColor.r)*(night*vec3(5.,3.3,1.6)+.05);')}
 const lamps=new T.InstancedMesh(streetLamp(mobile),lampMat,mobile?150:900);lamps.instanceMatrix.setUsage(T.DynamicDrawUsage);lamps.frustumCulled=false;lamps.count=0;scene.add(lamps)
 const spotAt=new T.Vector3(1e9,0,0);let spots=-1
 const plantLamps=(p,high)=>{
  const far=(mobile?420:prefs.level>3?1500:950)*Math.min(1.8,42/cam0.fov);lamps.visible=high<far*.8;if(!lamps.visible)return
  let built=0;for(const z of active.values())if(z.masts&&Math.hypot(z.x-p.x,z.z-p.z)<cell*.71+far)built+=z.masts.length
  if(spotAt.distanceTo(p)<far*.1&&built===spots)return
  spotAt.copy(p);spots=built
  const ox=Math.round(p.x/500)*500,oz=Math.round(p.z/500)*500,a=lamps.instanceMatrix.array,near1=[];lamps.position.set(ox,0,oz)
  for(const z of active.values())if(z.masts&&Math.hypot(z.x-p.x,z.z-p.z)<cell*.71+far)for(let i=0,l=z.masts;i<l.length;i+=6){const q=(l[i]-p.x)**2+(l[i+2]-p.z)**2;if(q<far*far)near1.push([q,l,i])}
  if(near1.length>lamps.instanceMatrix.count)near1.sort((u,v)=>u[0]-v[0]).length=lamps.instanceMatrix.count
  for(const [n,[,l,i]] of near1.entries()){const e=n*16,s=l[i+5];a.fill(0,e,e+16);a[e]=s*l[i+3];a[e+2]=s*l[i+4];a[e+5]=s;a[e+8]=-s*l[i+4];a[e+10]=s*l[i+3];a[e+12]=l[i]-ox;a[e+13]=l[i+1]-.1;a[e+14]=l[i+2]-oz;a[e+15]=1}
  lamps.count=near1.length;lamps.instanceMatrix.needsUpdate=true
 }
 let cam0=null
 const at=new T.Vector3(1e9,0,0);let level=-1,seen=-1
 const lot=(a,b)=>{const q=Math.sin(a*12.9898+b*78.233)*43758.5453;return q-Math.floor(q)}
 return cam=>{
  cam0=cam;plantLamps(cam.position,cam.position.y-t.meshHeight(cam.position.x,cam.position.z))
  const p=cam.position,high=p.y-t.meshHeight(p.x,p.z),reach=(mobile?520:device.good?1100+300*(prefs.level-3):prefs.level>4?1150:prefs.level>3?900:650)*Math.min(1.6,42/cam.fov),on=high<reach*.75&&prefs.level>(mobile?2:1)
  cars.visible=on&&!mobile&&prefs.level>2;trees.visible=on
  if(!on)return
  let built=0;for(const z of active.values())if(z.streets&&Math.hypot(z.x-p.x,z.z-p.z)<cell*.71+reach)built++
  if(at.distanceTo(p)<reach*.16&&level===prefs.level&&seen===built)return
  at.copy(p);level=prefs.level;seen=built
  const ox=Math.round(p.x/500)*500,oz=Math.round(p.z/500)*500,A=cars.instanceMatrix.array,B=trees.instanceMatrix.array;let n=0,m=0
  cars.position.set(ox,0,oz);trees.position.set(ox,0,oz)
  const put=(a,i,x,y,z,s,c,e)=>{i*=16;a[i]=s*c;a[i+1]=0;a[i+2]=s*e;a[i+3]=0;a[i+4]=0;a[i+5]=s;a[i+6]=0;a[i+7]=0;a[i+8]=-s*e;a[i+9]=0;a[i+10]=s*c;a[i+11]=0;a[i+12]=x-ox;a[i+13]=y;a[i+14]=z-oz;a[i+15]=1}
  for(const z of active.values()){
   if(!z.streets||Math.hypot(z.x-p.x,z.z-p.z)>cell*.71+reach)continue
   for(const [k,line,o] of z.streets)for(let e=1;e<line.length;e++){
    const x=line[e-1][0]+z.x,v=line[e-1][1]+z.z,dx=line[e][0]+z.x-x,dz=line[e][1]+z.z-v,d=Math.hypot(dx,dz);if(d<4)continue
    const u=clamp(((p.x-x)*dx+(p.z-v)*dz)/(d*d));if(Math.hypot(x+dx*u-p.x,v+dz*u-p.z)>reach)continue
    if(o&&(t.coverAt(x+dx/2,v+dz/2)&3)<2||near(x,v,-60))continue
    const c=dx/d,s=dz/d,half=widths[k]/2
    for(let q=4,i=0;q<d-3;q+=5.7,i++){
     const X=x+c*q,Z=v+s*q;if(Math.abs(X-p.x)>reach||Math.abs(Z-p.z)>reach||t.landmark?.yard(X,Z,-6))continue
     for(const side of [-1,1]){
      const r=lot(X*.01+side*3.1,Z*.01)
      if(k!==3&&r<.5&&cars.visible&&n<max){const f=r<.25?1:-1,a=X-s*side*(half-.85),b=Z+c*side*(half-.85);put(A,n,a,t.meshHeight(a,b)+.36,b,.92+.14*lot(r,7),c*f,s*f);coats[Math.floor(lot(r,3)*coats.length)].toArray(cars.instanceColor.array,n*3);n++}
      if(i%(k===3?3:4)===0&&r>(k===3?.3:.55)&&m<trees.instanceMatrix.count){const a=X-s*side*(half+1.9),b=Z+c*side*(half+1.9);put(B,m,a,t.meshHeight(a,b)-.1,b,4.6+5*lot(r,11),1,0);B[m*16]=.9+.3*lot(r,5);B[m*16+1]=lot(r,2)<.55?0:lot(r,2)<.85?1:5;trees.instanceColor.setXYZ(m,.8+.4*lot(r,9),.84+.3*lot(r,9),.76+.2*lot(r,9));m++}
     }
    }
   }
  }
  cars.count=n;trees.count=m
  for(const [M,c] of [[cars,n],[trees,m]])for(const b of [M.instanceMatrix,M.instanceColor]){b.clearUpdateRanges();b.addUpdateRange(0,c*b.itemSize);b.needsUpdate=true}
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
