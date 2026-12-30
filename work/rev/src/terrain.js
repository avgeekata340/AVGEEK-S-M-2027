import * as T from 'three'
import {fields} from './countryside.js'
import {airports,strips} from './airports.js'
import {pavement} from './fieldpaint.js'
import {coverage} from './coverage.js'
import {settlements} from './settle.js'
import {rad} from './geo.js'
import {forest} from './orman.js'
import {day} from './daylight.js'
import {coverCode} from './bulut.js'
import {device} from './kademe.js'
import {seaUniforms,seaCode,seaShade} from './deniz.js'
const size=10000
export function terrain(scene,r,t,prefs){
 const mobile=matchMedia('(pointer:coarse)').matches
 // Desktop with reflections and sun shadows needs 18 fragment samplers.
 // On 16-unit GPUs keep the nearest airport shadow and two sea bands (15).
 const compact=r.capabilities.maxTextures<18
 const paintFields=pavement(t),cover=coverage(r,t,mobile)
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
 const u={shadeField:{value:-1},beam:{value:new T.Vector4()},aim:{value:new T.Vector4()},anchor:{value:new T.Vector2()},eye:{value:new T.Vector2()},flow:{value:0},
  fieldPos:{value:[0,1,2].map(()=>new T.Vector4())},fieldDim:{value:[0,1,2].map(()=>new T.Vector4())},
  fieldEnds:{value:[0,1,2].map(()=>new T.Vector4())},fieldWest:{value:[22.5,22.5,22.5]},
  biomes:{value:cover.fine.map},biomesFar:{value:cover.far.map},shiftFine:{value:new T.Vector2()},shiftFar:{value:new T.Vector2()},
  lanes:{value:null},signs:{value:null},shade0:{value:white},shade1:{value:white},shade2:{value:white},
  pave:{value:t.aerial_asphalt_01},grit:{value:t.asphalt_02},rock:{value:t.cracked_concrete_02}}
 const carve=mobile?1:device.good?3:2
 const matl=mobile?new T.MeshLambertMaterial({map:t.grass_ground}):new T.MeshStandardMaterial({roughness:.94,metalness:.012,map:t.grass_ground})
 matl.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u,day.uniforms,seaUniforms)
  s.vertexShader='varying float heightM,steep;varying vec2 plan,lean;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n heightM=position.y;steep=normal.y;lean=vec2(normal.x,-normal.z);vec4 planar=modelMatrix*vec4(position,1.);plan=vec2(planar.x,-planar.z);')
  s.fragmentShader=`varying float heightM,steep;varying vec2 plan,lean;
  uniform vec2 anchor,eye,shiftFine,shiftFar;uniform float flow,daylight,night;uniform vec4 beam,aim;uniform vec4 fieldPos[3],fieldDim[3],fieldEnds[3];uniform float fieldWest[3];
  uniform sampler2D cloudMap;uniform vec4 cloudShift,soak,tread;uniform float snowCover;uniform vec2 cloudLean,treadBy;
  ${coverCode}
  uniform sampler2D lanes,biomes,biomesFar,signs,shade0,pave,grit,rock;
  ${compact?'uniform int shadeField;':'uniform sampler2D shade1,shade2;'}
  float dash(float d,float w,float a){a=max(.0002,a*.59);return clamp((w+a-abs(d))/(2.*a),0.,min(1.,w/a));}
  float speck(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  // Rings of raindrops: every cell has its own drop and its own moment.
  vec2 rings(vec2 p){
   vec2 s=vec2(0.);
   for(int k=0;k<2;k++){vec2 q=p+float(k)*vec2(.5,.37),i=floor(q),f=fract(q)-.5;float r=speck(i+float(k)*17.),t=fract(soak.z*1.7+r*7.);f-=(vec2(r,fract(r*13.7))-.5)*.5;
    float d=length(f)+1e-4,w=d-t*.42;s+=f/d*sin(w*52.)*exp(-w*w*420.)*(1.-t);}
   return s;}
  float patches(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);}
  // Gullies cut by running water. Around each point of a loose grid the ridges
  // run straight down the slope; blended together they fork and join.
  vec3 gully(vec2 p,vec2 across){
   vec2 i=floor(p),f=p-i,g=vec2(0.);float sum=0.,all=0.;
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 o=vec2(float(x),float(y)),d=f-o-.2-.6*vec2(speck(i+o),speck(i+o+57.3));
    float w=exp(-2.8*dot(d,d)),m=6.2832*dot(d,across);sum+=cos(m)*w;g-=sin(m)*w*across;all+=w;
   }
   return vec3(sum,g)/all;
  }
  ${seaCode(!mobile)}
  float hashPad(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
  `+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 xy=plan;
  float x=xy.x,y=xy.y,X=abs(x),Y=0.;
  float range=length(vViewPosition);
  vec2 df=fwidth(xy);
  float nearGround=1.-smoothstep(175.,1480.,range);
  vec3 grass=texture2D(map,xy*.088).rgb;
  float gritFine=texture2D(grit,xy*.266).g;
  vec3 broad=texture2D(map,xy*.00475).rgb;
  float flake=texture2D(rock,xy*.079).g;
  float mottle=texture2D(rock,xy*.0067).r;
  vec3 hay=vec3(.266,.197,.091)*(.18+3.1*grass.g+3.15*broad.r+2.2*mottle);
  hay=mix(hay,hay*vec3(.29,.64,.27),smoothstep(.1,.29,grass.g*.3+broad.g*.6+mottle*.38));
  vec4 land=mix(texture2D(biomes,xy/${cover.fine.win.toFixed(1)}+shiftFine),texture2D(biomesFar,xy/${cover.far.win.toFixed(1)}+shiftFar),smoothstep(46000.,55000.,length(xy-eye)));
  ${fields.replaceAll('CARVE',carve).replaceAll('BIOME',cover.fine.win.toFixed(1)).replaceAll('TEXEL',(60/cover.fine.win).toFixed(7))}
  // Soft roll-off for dry land. Water and the optional snow coat use their own lighting.
  float landLuma=dot(ground,vec3(.2126,.7152,.0722));
  float peakLand=max(0.,landLuma-.32);
  ground*=mix((.32+peakLand/(1.+peakLand*6.))/max(.32,landLuma),1.,wet);
  // The same centres and true axes as the contact and steering code.
  int fieldId=-1;
  vec2 airport=vec2(99999.);
  vec4 dim=vec4(0.),ends=vec4(0.);
  float thin=22.5;
  for(int i=0;i<3;i++){
    vec4 f=fieldPos[i];
    vec2 delta=xy-f.xy;
    vec2 uv=vec2(-f.w*delta.x-f.z*delta.y,f.z*delta.x-f.w*delta.y);
    if(abs(uv.x)<max(867.,fieldDim[i].w+170.)&&abs(uv.y)<fieldDim[i].x+985.&&abs(uv.x)<abs(airport.x)){airport=uv;fieldId=i;dim=fieldDim[i];ends=fieldEnds[i];thin=fieldWest[i];}
  }
  float blend=0.,shadow=1.,fenced=0.,tar=0.,pool=0.,froth1=0.;
  if(fieldId>=0){
  bool pair=dim.y>0.,west=pair&&airport.x<0.,east=pair&&!west;
  // Parallel runways need not be equally long or start side by side.
  float halfLength=east?ends.z:ends.x,northing=airport.y-(east?ends.w:ends.y),halfWidth=east?dim.z:thin;
  xy=airport;
  x=airport.x;
  if(pair)x+=west?dim.y:-dim.y;
  X=abs(x);y=northing+halfLength;Y=halfLength-abs(northing);
  // Mown grass out to the fence: no crops, ponds or town lights inside.
  float verge=max(abs(airport.x)-dim.w,abs(airport.y)-dim.x-600.);
  fenced=1.-smoothstep(-30.,163.,verge);
  ground=mix(ground,hay*vec3(.82,1.01,.83)*(.86+.044*sin(northing*.163)+.74*detail),1.-smoothstep(-30.,163.,verge));
  wet*=smoothstep(-30.,163.,verge);
  float rwy=max(X-halfWidth-5.2,-Y-58.);
  float main=max(X-halfWidth,-Y);
  vec2 localUV=(airport+vec2(768.,2048.))/vec2(1536.,4096.);
  vec3 markings=texture2D(lanes,vec2((localUV.x+float(fieldId))/3.,localUV.y)).rgb;
  markings*=1.-step(.5,max(abs(localUV.x-.5),abs(localUV.y-.5)));
  float apron=.5-markings.r;
  float asphalt=min(rwy,apron*3.);
  blend=1.-smoothstep(-.13,.37+.62*seed,asphalt);
  ground*=1.-.36*exp(-max(0.,asphalt)*.61);
  if(blend>0.){
  vec3 grain=texture2D(pave,xy*.124).rgb;
  float longrun=texture2D(grit,vec2(x*.15,y*.007)).r;
  float fine=texture2D(pave,xy*1.8).r;
  float rub=texture2D(grit,vec2(x*1.83,y*.0113)).g;
  float mf=texture2D(pave,vec2(x*.769,y*.0039)).g;
  float rut=texture2D(grit,vec2(x*.79,y*.0034)).g;
    float chip=texture2D(pave,xy*.017).r;
    vec3 asphaltCol=grain*vec3(.755,.697,.633)*(.29+1.37*gritFine+1.6*chip+1.35*longrun+.67*fine);
    vec2 span=vec2(4.55,6.);
    vec2 cells=(xy+vec2(2.275,0.))/span;
    vec2 gap=abs(fract(cells+.5)-.5)*span;
    float seam=min(gap.x,gap.y);
    float joint=max(dash(gap.x,.012,df.x),dash(gap.y,.012,df.y));
    float variation=mix(hashPad(floor(cells)),.5,smoothstep(1.,5.,max(df.x,df.y)));
    asphaltCol*=.93+.14*variation;
    if(apron<.1&&main>0.)asphaltCol=mix(asphaltCol,vec3(flake)*1.33,.61);
    if(rwy<0.&&main>0.&&apron>0.)asphaltCol*=.56;
    float hz=clamp(df.y,.0001,50.);
    float hx=clamp(df.x,.0001,12.);
    float white=0.,yellow=0.,red=0.;
    if(main<.1){
      white=dash(X-halfWidth+.32,.23,hx);
      if(Y>117.)white=max(white,dash(x,.45,hx)*dash(mod(y+10.,60.)-30.,15.,hz));
      if(Y<46.&&X<halfWidth-.6&&X>.57)white=max(white,dash(Y-22.,15.,hz)*dash(mod(X,3.52)-1.98,.935,hx));
      if(Y>=48.&&Y<=110.&&X<12.){
        float slot=(west?0.:1.)+(northing>0.?2.:0.);
        float u=x*sign(-northing)/24.+.5;
        vec2 glyph=vec2((slot+u)*.25,(Y-48.)/62.);
        white=max(white,texture2D(signs,vec2(glyph.x,(float(2-fieldId)+glyph.y)/3.)).a);
      }
      white=max(white,dash(Y-321.,22.5,hz)*dash(X-11.5,3.,hx));
      if(Y<920.&&Y>120.&&abs(Y-300.)>55.){
       float placard=dash(mod(Y+75.,150.)-75.,11.7,hz);
       if(X>8.2&&X<(Y<250.?15.55:Y<648.?13.05:10.55))white=max(white,placard*dash(mod(X-8.2,2.5)-1.15,.87,hx));
      }
      float edge=1.-smoothstep(2.,6.7,X);
      float groove=1.-smoothstep(.25,2.64,abs(X-1.8));
      float zone=.25+.75*smoothstep(60.,380.,Y)*(1.-smoothstep(580.,1290.,Y));
      float rubber=clamp((groove*.69+edge*.5)*(.36+zone*.68)*(.88-mf*2.8+rub*.9-rut*.9),0.,.77);
      asphaltCol*=1.-rubber;
      asphaltCol*=.92+.52*longrun;
      white*=1.-rubber*.73;
    }
    if(main>0.){
      yellow=mix(smoothstep(.45,.80,markings.g),markings.g,smoothstep(30.,140.,range));
      red=smoothstep(.29,.74,markings.b);
    }
    // Compress unusually bright asphalt samples before adding runway paint.
    float roadLuma=dot(asphaltCol,vec3(.2126,.7152,.0722));
    float shoulder=max(0.,roadLuma-.13);
    asphaltCol*=(.13+shoulder/(1.+shoulder*12.))/max(.13,roadLuma);
    vec3 paint=vec3(.64,.626,.568)*(.63+.92*flake+gritFine*1.2+fine*.83);
    asphaltCol=mix(asphaltCol,paint,white*.93);
    asphaltCol=mix(asphaltCol,vec3(.92,.555,.065),yellow*.91);
    asphaltCol=mix(asphaltCol,vec3(.55,.048,.023),red*.91);
    asphaltCol*=1.-joint*.49*nearGround*(1.-smoothstep(.55,3.7,max(df.x,df.y)));
    ground=mix(ground,asphaltCol,blend);wet*=1.-blend;
    if(soak.x>.01){
     // Rain gathers in the hollows of the tarmac; the wheels push it out of their way.
     tar=blend*soak.x;float hollow=patches(plan/9.)*.5+patches(plan.yx/3.1+7.)*.32+patches(plan/31.)*.34;
     pool=smoothstep(.61,.73,hollow+.1*soak.x*soak.x)*tar;
     vec2 rel=plan-tread.xy;float back=-dot(rel,tread.zw),side=abs(dot(rel,vec2(tread.w,-tread.z)));
     if(treadBy.y>.01&&back>-1.&&back<170.){
      float rut=1.-smoothstep(.28,.5,abs(side-treadBy.x)),fade1=exp(-max(back,0.)/75.)*treadBy.y*smoothstep(-1.,1.5,back);
      pool*=1.-.9*rut*fade1;froth1=rut*fade1*(.45+.4*patches(plan*2.7)+.3*patches(plan.yx*9.))*tar*.7;
     }
     ground*=1.-.42*tar-.2*pool;ground=mix(ground,vec3(.4,.42,.44),froth1*.4);
    }
  }
  vec2 st=(airport+vec2(768.,2048.))/vec2(1536.,4096.);
  if(st.x>0.&&st.x<1.&&st.y>0.&&st.y<1.)shadow=${compact?'fieldId==shadeField?texture2D(shade0,st).r:1.':'fieldId==0?texture2D(shade0,st).r:fieldId==1?texture2D(shade1,st).r:texture2D(shade2,st).r'};
  ground*=mix(1.,.4+.6*shadow,daylight);
  }
  // Keep cleared runways, taxi lines and open water readable in winter.
  if(snowCover>.0){
   float coat=(1.-wet)*mix(.86,.018,blend)*smoothstep(.36,.95,steep);
   ground=mix(ground,vec3(.66,.731,.79)*(.75+.31*flake+.24*mottle),coat*snowCover);
  }
  // The clouds overhead throw their shade across the land.
  if(cloudShift.w>.01){vec2 at=vec2(wide.x,-wide.y)+cloudShift.xy-cloudLean*heightM*cloudShift.z;ground*=1.-cloudShift.w*cloudiness(at);}
  // Open water mirrors the night sky, so it lies darker than the land around it.
  ground*=1.-.86*night*wet;
  #ifdef LAMBERT
    // Approximate the cool sky contribution of the desktop environment map.
    // Vary reflectance slowly at grazing angles, preserving tyre and joint contrast.
    float graze=1.-clamp(abs(vViewPosition.y)/max(range,.1),0.,1.);
    float skyWeight=max(blend*(.64+.36*graze*graze)*(.38+.62*shadow),0.);
    diffuseColor.rgb=ground*vec3(1.22,1.37,1.61)+vec3(.061,.077,.112)*skyWeight*daylight;
  #else
    diffuseColor.rgb=ground;
  #endif
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(mix(.98,clamp(.74+gritFine*.57,.74,1.),blend),.27+.22*gritFine+.2*smoothstep(4000.,30000.,range),wet);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  #ifndef LAMBERT
   reflectedLight.indirectSpecular*=1.-.95*wet;reflectedLight.directSpecular*=1.-.9*wet;
  #endif`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
${seaShade(!mobile&&!compact)}
  if(tar>.01){
   // Standing water mirrors the sky; the damp tarmac between shines only at a low angle.
   vec3 Vr=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);float close1=1.-smoothstep(18.,60.,range);
   vec2 stir=soak.y*close1*rings(plan*2.4)*.35*(1.-smoothstep(.06,.25,max(df.x,df.y)));vec3 Nr=normalize(vec3(-stir.x,1.,stir.y));
   float nr=max(dot(Nr,Vr),.02),fr=.02+.98*pow(1.-nr,5.);vec3 Rr=reflect(-Vr,Nr);Rr.y=abs(Rr.y)+.03;vec3 glass1=seaSky(normalize(Rr),wide);
   glass1=mix(glass1,vec3(dot(glass1,vec3(.3,.5,.2)))*vec3(.88,.95,1.04),.75*soak.w)*(1.-.5*soak.w);
   totalEmissiveRadiance+=glass1*(pool*min(1.,fr*1.15+.08)+(tar-pool)*fr*.34)*(1.-froth1);
  }
  if(night>.01){
   // Distant towns shine beyond the last street lamp, and landing lights reach the runway.
   float blocks=speck(floor(wide/90.))*.55+speck(floor(wide/310.))*.45;
   totalEmissiveRadiance+=night*vec3(1.,.62,.27)*smoothstep(.42,.95,land.r)*(1.-wet)*(1.-fenced)*(.03+.082*smoothstep(7000.,19000.,range)*smoothstep(.35,.95,blocks));
   if(beam.w>0.){
    vec2 v=plan-beam.xy;float along=dot(v,aim.xy),off=abs(dot(v,vec2(-aim.y,aim.x)));
    float reach=smoothstep(4.,30.,along)*(1.-smoothstep(90.,430.,along)),spread=1.-smoothstep(.10,.34,off/max(8.,along));
    totalEmissiveRadiance+=ground*vec3(1.,.93,.8)*beam.w*night*reach*spread*.62;
   }
  }`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  if(eroded>.01)normal=normalize(normal+(viewMatrix*vec4(-carved.y*eroded,0.,carved.z*eroded,0.)).xyz);
  `)
 }
 const N=mobile?34:76,step=size/N,far=mobile?2:4,h=t.ground,tiles=new Map(),caches=new Map()
 // Shared height rows for the mesh, the roads and everything that stands on it.
 function lattice(i,j){
  const id=i+':'+j
  let a=caches.get(id)
  if(a){caches.delete(id);caches.set(id,a);return a}
  a=new Float32Array((N+1)*(N+1))
  for(let v=0,k=0;v<=N;v++)for(let u=0;u<=N;u++)a[k++]=h(i*size+u*step,j*size+v*step)
  caches.set(id,a)
  if(caches.size>260)caches.delete(caches.keys().next().value)
  return a
 }
 let li=NaN,lj=NaN,la=null
 t.step=step
 t.meshHeight=(x,z)=>{
  const i=Math.floor(x/size),j=Math.floor(z/size)
  if(i!==li||j!==lj){li=i;lj=j;la=lattice(i,j)}
  const u=(x-i*size)/step,v=(z-j*size)/step,U=Math.min(N-1,Math.floor(u)),W=Math.min(N-1,Math.floor(v)),a=u-U,b=v-W,k=W*(N+1)+U
  return a+b<=1?la[k]*(1-a-b)+la[k+1]*a+la[k+N+1]*b:la[k+N+2]*(a+b-1)+la[k+1]*(1-b)+la[k+N+1]*(1-a)
 }
 const indexes=new Map()
 function shape(n){
  if(indexes.has(n))return indexes.get(n)
  const m=n+3,idx=[]
  for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){
   const corner=(i===0||i===m-2)&&(j===0||j===m-2)
   if(corner)continue
   const a=j*m+i;idx.push(a,a+m,a+1,a+m,a+m+1,a+1)
  }
  const o=new T.BufferAttribute(new Uint16Array(idx),1);indexes.set(n,o);return o
 }
 // One extra ring folds down as a skirt and hides the change of detail.
 function tile(i,j,k){
  const n=N/k,m=n+3,s=step*k,g=new T.BufferGeometry(),pos=new Float32Array(m*m*3),nor=new Float32Array(m*m*3),uv=new Float32Array(m*m*2)
  const a=lattice(i,j),at=(u,v)=>u>=0&&v>=0&&u<=n&&v<=n?a[v*k*(N+1)+u*k]:h(i*size+u*s,j*size+v*s)
  let low=1e9,high=-1e9
  for(let y=0,q=0;y<m;y++)for(let x=0;x<m;x++,q++){
   const u=Math.max(0,Math.min(n,x-1)),v=Math.max(0,Math.min(n,y-1)),skirt=x!==u+1||y!==v+1,e=at(u,v)
   pos[q*3]=u*s-size/2;pos[q*3+1]=e-(skirt?18+s*.35:0);pos[q*3+2]=v*s-size/2
   const p=at(u-1,v)-at(u+1,v),w=at(u,v-1)-at(u,v+1),l=1/Math.hypot(p,2*s,w)
   nor[q*3]=p*l;nor[q*3+1]=2*s*l;nor[q*3+2]=w*l
   low=Math.min(low,e);high=Math.max(high,e)
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(shape(n))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,(low+high)/2,0),Math.hypot(size*.72,(high-low)/2+400))
  const o=new T.Mesh(g,matl);o.position.set((i+.5)*size,0,(j+.5)*size);o.receiveShadow=true;o.matrixAutoUpdate=false;o.updateMatrix()
  scene.add(o);return o
 }
 const reach=cam=>7450+Math.max(17500,Math.min(72000,24300*prefs.range+cam.position.y*4))
 function tiling(p,d,budget){
  const ci=Math.floor(p.x/size),cj=Math.floor(p.z/size),n=Math.ceil(d/size)+1,jobs=[]
  for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){
   const q=Math.hypot((i+.5)*size-p.x,(j+.5)*size-p.z)
   if(q>=d)continue
   const id=i+':'+j,old=tiles.get(id),k=q<(old?.k===1?31000:27000)?1:far
   if(!old||old.k!==k)jobs.push([q+(old?20000:0),i,j,k,id])
  }
  jobs.sort((a,b)=>a[0]-b[0])
  for(const [,i,j,k,id] of jobs.slice(0,budget)){
   const old=tiles.get(id)
   if(old){scene.remove(old.o);old.o.geometry.dispose()}
   tiles.set(id,{i,j,k,o:tile(i,j,k)})
  }
  for(const [id,a] of tiles){
   const q=Math.hypot((a.i+.5)*size-p.x,(a.j+.5)*size-p.z)
   a.o.visible=q<d
   if(q>d+14000){scene.remove(a.o);a.o.geometry.dispose();tiles.delete(id)}
  }
 }
 let shown=[]
 // Textures repeat over whole 100 km steps, so changing the anchor is seamless.
 const hold=new T.Vector2()
 const off=(a,p)=>Math.hypot(a.x-p.x,a.z-p.z)
 function place(p){
  const ax=Math.abs(p.x-hold.x)>56000?Math.round(p.x/1e5)*1e5:hold.x,az=Math.abs(p.z-hold.y)>56000?Math.round(p.z/1e5)*1e5:hold.y
  const moved=ax!==hold.x||az!==hold.y
  hold.set(ax,az)
  scene.position.set(-ax,0,-az);u.anchor.value.set(ax,-az);u.eye.value.set(p.x-ax,az-p.z)
  const part=v=>v-Math.floor(v)
  u.shiftFine.value.set(part(ax/cover.fine.win),part(-az/cover.fine.win));u.shiftFar.value.set(part(ax/cover.far.win),part(-az/cover.far.win))
  // Up to three fields are painted: repaint when another comes close.
  const want=airports.filter(a=>Math.abs(a.x-p.x)<30000&&Math.abs(a.z-p.z)<30000).sort((a,b)=>off(a,p)-off(b,p)).slice(0,3)
  const repaint=want.some(a=>!shown.includes(a)&&(!shown.length||off(a,p)<14000))
  if(repaint){
   u.lanes.value?.dispose();u.signs.value?.dispose()
   shown=want;[u.lanes.value,u.signs.value]=paintFields(shown)
  }
  if(compact){
   const closest=want[0]
   u.shadeField.value=shown.indexOf(closest)
   u.shade0.value=t.atlas.get(closest?.code)||white
  }else shown.forEach((a,i)=>u['shade'+i].value=t.atlas.get(a.code)||white)
  if(!repaint&&!moved)return
  for(let i=0;i<3;i++){
   const a=shown[i]
   if(!a){u.fieldPos.value[i].set(9e6,9e6,0,1);continue}
   const own=strips.filter(s=>s.code===a.code),w=own[0],e=own.at(-1)
   u.fieldPos.value[i].set(a.x-ax,az-a.z,a.dx,a.dz)
   u.fieldDim.value[i].set(Math.max(...own.map(s=>s.length/2+Math.abs(s.shift))),own.length>1?Math.abs(e.offset-w.offset)/2:0,e.width/2,a.half)
   u.fieldEnds.value[i].set(w.length/2,w.shift,e.length/2,e.shift);u.fieldWest.value[i]=w.width/2
  }
 }
 const towns=settlements(scene,t,prefs,r)
 // One row of ground heights by whole mesh points, across tile borders.
 function row(i,j,n,out,o){
  const J=Math.floor(j/N),v=(j-J*N)*(N+1)
  for(let k=0;k<n;){const I=Math.floor((i+k)/N),u=i+k-I*N,c=Math.min(n-k,N-u);out.set(lattice(I,J).subarray(v+u,v+u+c),o+k);k+=c}
 }
 const woods=forest(scene,r,t,prefs,mobile,{step,row,cover:cover.fine,shift:u.shiftFine,size})
 // Everything within sight, before a flight starts at another airport.
 function prime(p){
  place(p);cover.update(p,1e4);tiling(p,7450+Math.max(17500,24300*prefs.range),1e4);towns.prime(p)
 }
 return {prime,update(cam,time,f){
  const on=f?.gearDown&&f.phase!==0&&f.agl<240?Math.max(0,1-f.agl/240)*f.gear:0,k=Math.hypot(f?.vel.x||0,f?.vel.z||0)
  const a=(f?.heading||0)*rad;u.beam.value.set((f?.pos.x||0)-hold.x,hold.y-(f?.pos.z||0),0,on);u.aim.value.set(Math.sin(a),Math.cos(a),0,0)
  u.flow.value=time%4000
  place(cam.position);cover.update(cam.position);tiling(cam.position,reach(cam),2);towns.update(cam,time);woods.update(cam,time,towns.ready+(t.standing||0)*1e4,day.uniforms.shadeDir.value,day.light)
 }}
}
