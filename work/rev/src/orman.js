import * as T from 'three'
import {V,clamp,flat} from './geo.js'
import {airports} from './airports.js'
import {device} from './kademe.js'
import {pictures,treeMaterial,standCode} from './agac.js'
// Woodland drawn entirely by the graphics card: every tree's place, kind and
// height follow from the ground cover and the height field in the shader, so
// that tens of thousands cost the processor nothing.
const B=12
export const keepOut=5 // render layer of roads and houses: no tree grows there
export function forest(scene,r,t,prefs,coarse,{step,row,cover,shift,size}){
 const pics=pictures(r,coarse)
 // Heights around the aircraft, on the points of the ground mesh itself.
 const HN=coarse?96:224,heights=new T.DataTexture(new Float32Array(HN*HN),HN,HN,T.RedFormat,T.FloatType);heights.magFilter=heights.minFilter=T.NearestFilter
 const MN=coarse?1024:2048,MS=coarse?9000:15000,mask=new T.WebGLRenderTarget(MN,MN,{depthBuffer:false,format:T.RGBAFormat,generateMipmaps:false}),above=new T.OrthographicCamera(-MS/2,MS/2,MS/2,-MS/2,1,20000);above.layers.set(keepOut);above.up.set(0,0,-1)
 const white=flat(0xffffff,{side:T.DoubleSide,fog:false,toneMapped:false})
 const u={heights:{value:heights},corner0:{value:new T.Vector2()},grid:{value:step},biomes:{value:cover.map},shiftFine:shift,win:{value:cover.win},keep:{value:mask.texture},keepAt:{value:new T.Vector3(0,0,MS)},anchor:{value:new T.Vector2()},
  ports:{value:[0,1,2,3].map(()=>new T.Vector4(9e6,9e6,1,0))},portSize:{value:[0,1,2,3].map(()=>new T.Vector4())},ringFar:{value:[1,1,1,1]},wide:{value:1}}
 const place=`
 attribute vec2 cell,edge;attribute vec4 spot;attribute vec2 tag;
 uniform sampler2D heights,biomes,keep;uniform vec2 corner0,shiftFine,anchor;uniform vec3 keepAt;uniform float grid,win,wide;uniform vec4 ports[4],portSize[4];uniform float ringFar[4];
 // Ground of a stadium, mosque or shopping centre is marked in the height table.
 bool barred=false;
 float heightAt(vec2 p){
  vec2 q=(p-corner0)/grid;ivec2 i=clamp(ivec2(floor(q)),ivec2(0),ivec2(${HN-2}));vec2 f=q-vec2(i);
  float a=texelFetch(heights,i,0).r,b=texelFetch(heights,i+ivec2(1,0),0).r,c=texelFetch(heights,i+ivec2(0,1),0).r,d=texelFetch(heights,i+ivec2(1,1),0).r;
  barred=min(min(a,b),min(c,d))<-9000.;vec4 all4=vec4(a,b,c,d);all4+=20000.*vec4(lessThan(all4,vec4(-9000.)));a=all4.x;b=all4.y;c=all4.z;d=all4.w;
  return f.x+f.y<=1.?a*(1.-f.x-f.y)+b*f.x+c*f.y:d*(f.x+f.y-1.)+b*(1.-f.y)+c*(1.-f.x);
 }
 vec4 rnd(vec2 k){vec4 p=fract(vec4(k.xyx,k.y)*vec4(.1031,.1030,.0973,.1099));p+=dot(p,p.wzxy+33.33);return fract((p.xxyz+p.yzzw)*p.zywx);}
 // foot, height; false when nothing grows here.
 bool grow(out vec3 foot,out float high,out float wideBy,out float kind,out vec3 tint,out float luck){
  float gap=spot.z;int ring=int(spot.w+.5);vec4 h=rnd(mod(tag+cell,4096.)+float(ring)*131.),k=rnd(mod(tag+cell,4096.).yx+57.+float(ring)*17.);
  vec2 p=spot.xy+(cell+.5+(h.xy-.5)*.86)*gap;luck=h.z;
  vec2 w=p+anchor;
  vec4 land=textureLod(biomes,vec2(p.x,-p.y)/win+shiftFine,0.);
  float dense=smoothstep(.12,.62,land.g)*(1.-smoothstep(.12,.4,land.b))*(1.-.8*smoothstep(.45,.8,land.r));
  // Clearings and edges that do not follow the squares of the survey.
  float open=.5+.25*sin(w.x*.0091+2.*sin(w.y*.0057))+.25*sin(w.y*.0113+2.*sin(w.x*.0049));
  dense*=mix(smoothstep(.12,.5,open+dense*.5),1.,dense*dense);
  if(h.w>dense*.97)return false;
  float d=length(p-cameraPosition.xz),far=ringFar[ring],near=ring==0?0.:ringFar[ring-1];
  float grown=(1.-smoothstep(far*.86,far,d))*smoothstep(near*.8,near*.97,d+1.);if(grown<.05)return false;
  vec2 m=(p-keepAt.xy)/keepAt.z+.5;if(m.x>0.&&m.y>0.&&m.x<1.&&m.y<1.&&textureLod(keep,vec2(m.x,1.-m.y),0.).r>.12)return false;
  for(int i=0;i<4;i++){vec2 q=p-ports[i].xy;float a=abs(-ports[i].w*q.x+ports[i].z*q.y),b=abs(ports[i].z*q.x+ports[i].w*q.y);if(a<portSize[i].x&&b<portSize[i].y||a<portSize[i].z&&b<portSize[i].w)return false;}
  float y=heightAt(p);if(barred||y>2250.||y<1.)return false;
  // Which woods grow where: wet beech and spruce along the Black Sea, red
  // pine and maquis on the southern and western coasts, oak scrub and black
  // pine on the plateau, fir and spruce high up.
  float north=1.-smoothstep(-455000.,-395000.,w.y),shore=(1.-smoothstep(500.,1000.,y))*max(smoothstep(-60000.,10000.,w.y),1.-smoothstep(-600000.,-480000.,w.x))*(1.-north),alp=smoothstep(1150.,1550.,y);
  float pick=k.x;
  if(pick<north*.7)kind=y>900.?(k.y<.72?3.:1.):(k.y<.62?1.:k.y<.85?0.:3.);
  else if(k.z<shore)kind=k.y<.58?2.:k.y<.8?6.:0.;
  else if(k.z<alp)kind=k.y<.72?3.:2.;
  else kind=k.y<.42?2.:k.y<.9?0.:3.;
  high=(kind==3.?15.:kind==2.?12.5:kind==1.?16.:kind==6.?4.6:9.)*(.62+.72*k.w);
  high*=mix(.55,1.,smoothstep(.15,.7,land.g));
  wideBy=1.;
  if(ring>0){float s=pow(gap/10.,.55);wideBy=min(1.5,s);high*=ring==1?1.05:1.12;}
  if(ring>1){kind=7.;high=clamp(gap*.92,15.,34.)*(.8+.4*k.w);wideBy=1.35;}
  // Stands of one age and light differ from the next.
  float stand1=sin(w.x*.0037+3.*sin(w.y*.0021))*sin(w.y*.0043+2.*sin(w.x*.0017));
  high*=grown;tint=(1.+.16*stand1)*mix(vec3(.74,.8,.72),vec3(1.28,1.18,1.02),h.z)*mix(vec3(1.),vec3(1.06,.96,.82),(1.-north)*.6);
  // Woods seen from afar are half shade between the crowns.
  tint*=ring>1?.56:ring>0?.8:1.;
  foot=vec3(p.x,y-.25,p.y);return true;
 }`
 const quad=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],cell=[],edge=[],idx=[]
 for(let j=0;j<B;j++)for(let i=0;i<B;i++){const n=cell.length/2;for(const q of quad){cell.push(i,j);edge.push(...q)}idx.push(n,n+1,n+2,n,n+2,n+3)}
 const most=coarse?260:device.good?1500:900,g=new T.InstancedBufferGeometry(),spots=new Float32Array(most*4),tags=new Float32Array(most*2)
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(cell.length/2*3),3));g.setAttribute('cell',new T.Float32BufferAttribute(cell,2));g.setAttribute('edge',new T.Float32BufferAttribute(edge,2));g.setIndex(idx)
 const A=new T.InstancedBufferAttribute(spots,4).setUsage(T.DynamicDrawUsage),C=new T.InstancedBufferAttribute(tags,2).setUsage(T.DynamicDrawUsage);g.setAttribute('spot',A);g.setAttribute('tag',C)
 const m=treeMaterial(pics,place+standCode+`
 void main(){
  vec3 foot,tint;float high,wideBy,kind,luck;
  if(!grow(foot,high,wideBy,kind,tint,luck)){gl_Position=vec4(2.,2.,2.,1.);return;}
  stand(foot,high,wideBy,kind,tint,luck,edge);
 }`,u,coarse)
 const trees=new T.Mesh(g,m);trees.frustumCulled=false;scene.add(trees)
 // Soft shade on the ground, stretched away from the sun.
 const gs=new T.InstancedBufferGeometry();gs.index=g.index;for(const k in g.attributes)gs.setAttribute(k,g.attributes[k])
 const shadeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,uniforms:{...u,shadeDir:{value:new T.Vector2(1,1)},dark:{value:.5}},
  vertexShader:'#include <common>\n'+place+`varying vec2 q;uniform vec2 shadeDir;varying float fade;
  void main(){vec3 foot,tint;float high,wideBy,kind,luck;q=edge*2.;
   if(!grow(foot,high,wideBy,kind,tint,luck)||kind>6.5){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec2 along=shadeDir*high*.62;float L=length(along)+1e-4;vec2 a=along/L,s=vec2(-a.y,a.x);
   vec2 p=foot.xz+along*(.5+edge.x*1.1)*1.25+a*edge.x*high*.3+s*edge.y*high*wideBy*.78;
   gl_Position=projectionMatrix*viewMatrix*vec4(p.x,heightAt(p)+.3,p.y,1.);fade=1.-smoothstep(500.,2600.,length(p-cameraPosition.xz));}`,
  fragmentShader:'varying vec2 q;varying float fade;uniform float dark;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(.02,.025,.015,dark*fade*(1.-smoothstep(.25,1.,r)));}'})
 const shades=new T.Mesh(gs,shadeMat);shades.frustumCulled=false;shades.renderOrder=-2100;scene.add(shades)
 const levels=coarse?[[10,[260],0],[10,[420],0],[10,[380,1300],0],[9.5,[480,1700],1],[9,[560,2000,4600],1],[8.5,[640,2400,6000],1]]:[[10,[380,1400],0],[10,[480,1900],0],[9.5,[560,2200,5200],0],[9,[700,2800,8000],1],[8.4,[850,3300,10500],1],[8,[1000,3900,12500],1]]
 let hx=NaN,hz=NaN,ax=NaN,az=NaN,maskAt=V(1e9,0,0),maskTime=-9,built=-1,near=[]
 const ball=new T.Sphere(),frustum=new T.Frustum(),pv=new T.Matrix4()
 function field(p){
  // The height table moves in steps of eight points.
  const i=Math.floor(p.x/step/8)*8-HN/2,j=Math.floor(p.z/step/8)*8-HN/2
  if(i===hx&&j===hz&&ax===-scene.position.x&&az===-scene.position.z)return
  hx=i;hz=j;ax=-scene.position.x;az=-scene.position.z
  const d=heights.image.data;for(let k=0;k<HN;k++)row(i,j+k,HN,d,k*HN)
  for(const [x,z,rad] of t.landmark?.yards||[]){const R=rad+step*.72,a=Math.max(0,Math.ceil((x-R)/step)-i),b=Math.min(HN-1,Math.floor((x+R)/step)-i),c=Math.max(0,Math.ceil((z-R)/step)-j),e=Math.min(HN-1,Math.floor((z+R)/step)-j);for(let k=c;k<=e;k++)for(let l=a;l<=b;l++){const q=k*HN+l;if(d[q]>-9000&&((i+l)*step-x)**2+((j+k)*step-z)**2<R*R)d[q]-=20000}}
  heights.needsUpdate=true;u.corner0.value.set(i*step-ax,j*step-az);u.anchor.value.set(ax,az)
 }
 function clear(p,time,cells){
  if(maskAt.distanceTo(p)<MS*.09&&(cells===built||time-maskTime<1.5))return
  maskAt.copy(p);maskTime=time;built=cells
  above.position.set(p.x-ax,12000,p.z-az);above.lookAt(p.x-ax,0,p.z-az);above.updateMatrixWorld()
  u.keepAt.value.set(p.x-ax,p.z-az,MS)
  const kept=r.getRenderTarget(),fog=scene.fog,back=scene.background,over=scene.overrideMaterial,env=scene.environment,shadow=r.shadowMap.enabled,c=new T.Color(),alpha=r.getClearAlpha();r.getClearColor(c)
  let top=scene;while(top.parent)top=top.parent
  const o2=top.overrideMaterial;top.overrideMaterial=white;r.shadowMap.enabled=false;r.setClearColor(0,1);r.setRenderTarget(mask)
  try{r.render(top,above)}finally{top.overrideMaterial=o2;r.shadowMap.enabled=shadow;r.setRenderTarget(kept);r.setClearColor(c,alpha)}
 }
 return {pics,uniforms:u,place,trees,shades,
  update(cam,time,cells,shadeDir,light){
   const p=cam.position,y=t.ground(p.x,p.z),up=p.y-y
   const [gap,rings,shaded]=levels[clamp(prefs.level??3,0,5)],zoom=clamp(42/cam.fov,1,2.2),k=(.75+.25*prefs.range)*zoom*(device.good?1.22:1)
   trees.visible=up<rings.at(-1)*k*1.1;shades.visible=trees.visible&&!!shaded&&light>.15&&up<2000
   if(!trees.visible)return
   field(p);clear(p,time,cells)
   near=airports.filter(a=>Math.abs(a.x-p.x)<22000&&Math.abs(a.z-p.z)<22000).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,4)
   for(let i=0;i<4;i++){const a=near[i];if(!a){u.ports.value[i].set(9e6,9e6,1,0);continue}u.ports.value[i].set(a.x-ax,a.z-az,a.dx,a.dz);u.portSize.value[i].set(a.clear[0]+350,a.length/2+a.clear[1]+350,a.half+450,a.length/2+1050)}
   shadeMat.uniforms.shadeDir.value.copy(shadeDir);shadeMat.uniforms.dark.value=.5*light
   cam.updateMatrixWorld();pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert());frustum.setFromProjectionMatrix(pv)
   // Blocks in view that hold any wood at all.
   // No tree stands beyond the table of heights: under a long lens it would float.
   const reach=(HN/2-9)*step
   let n=0
   for(let q=0;q<rings.length&&n<most;q++){
    const s=gap*(1.62**(q*1.55)),w=s*B,far=Math.min(reach,rings[q]*k),inner=q?Math.min(reach,rings[q-1]*k)*.8:0;u.ringFar.value[q]=far
    const i0=Math.floor((p.x-far)/w),i1=Math.floor((p.x+far)/w),j0=Math.floor((p.z-far)/w),j1=Math.floor((p.z+far)/w)
    for(let j=j0;j<=j1&&n<most;j++)for(let i=i0;i<=i1&&n<most;i++){
     const x=(i+.5)*w,z=(j+.5)*w,d=Math.hypot(x-p.x,z-p.z);if(d-w*.71>far||d+w*.71<inner)continue
     ball.center.set(x-ax,0,z-az);ball.center.y=heightNear(x,z);ball.radius=w*.75+45
     if(!frustum.intersectsSphere(ball)||!woody(x,z,w))continue
     spots[n*4]=i*w-ax;spots[n*4+1]=j*w-az;spots[n*4+2]=s;spots[n*4+3]=q;tags[n*2]=((i*B)%4096+4096)%4096;tags[n*2+1]=((j*B)%4096+4096)%4096;n++
    }
   }
   for(let q=rings.length;q<4;q++)u.ringFar.value[q]=0
   A.clearUpdateRanges();C.clearUpdateRanges();A.addUpdateRange(0,n*4);C.addUpdateRange(0,n*2);A.needsUpdate=C.needsUpdate=true
   g.instanceCount=gs.instanceCount=n;trees.visible=n>0;shades.visible&&=n>0
  }}
 function heightNear(x,z){const i=clamp(Math.round(x/step)-hx,0,HN-1),j=clamp(Math.round(z/step)-hz,0,HN-1);const y=heights.image.data[j*HN+i];return y<-9000?y+20000:y}
 function woody(x,z,w){const h=w*.4;return !!(((t.coverAt(x,z)|t.coverAt(x-h,z-h)|t.coverAt(x+h,z-h)|t.coverAt(x-h,z+h)|t.coverAt(x+h,z+h))>>2)&3)}
}
