import * as T from 'three'
import {V,pi,tau,rad,clamp,mix,group,grid,mesh,mat,flat,box,rod,bulb,ring,place,paint,blob,glow,rng,poly,batch} from './geo.js'
import {landscape} from './province.js'
import {base} from './base.js'
import {facilities,indicators} from './golova.js'
import {airports} from './airports.js'
import {numbers,taxiNetwork,gateLines} from './fieldpaint.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {elevations} from './land.js'
const suns=-.91,sun=V(Math.sin(suns),.272,-Math.cos(suns)).normalize()
const rand=rng(99554)
export const asset=n=>globalThis.packedFlight?.[n]||'konya/'+n
export async function textures(r){
 const t={},loader=new T.TextureLoader()
 const tasks=['sky','aerial_asphalt_01','asphalt_02','grass_ground','cracked_concrete_02'].map(async k=>{
  let m=t[k]=await loader.loadAsync(asset(k+'.webp'))
  m.wrapS=T.RepeatWrapping
  if(k!=='sky'){m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=(k==='aerial_asphalt_01'||k==='asphalt_02')?4:1}
 })
 const [hdr]=await Promise.all([new HDRLoader().loadAsync(asset('sky.hdr')),...tasks])
 t.env=hdr;t.ground=elevations()
 return t
}
function atmosphere(scene,r,tex,prefs){
 const sky=new T.Mesh(new T.SphereGeometry(58000,56,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{dome:{value:tex.sky},tm:{value:0},sun:{value:sun},h:{value:0},angle:{value:suns}},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
  uniform float tm,h,angle;uniform sampler2D dome; uniform vec3 sun;
  void main(){
   vec3 d=normalize(dir);float a=atan(d.x,-d.z)-angle;
   float p=asin(clamp(d.y,-1.,1.));
   float e=max(.002,p*1.28-.28*p*smoothstep(.28,1.52,p));
   vec2 uv=vec2(.6118+a/6.283185,.055+e*.594);
   float sh=min(1.,max(.0,p*4.));
   uv+=sh*vec2(tm*.00008+.002*sin(tm*.065+13.*e),.0025*sin(5.*a+tm*.052));
   // Unwrap the longitude gradient before mip selection at the seam.
   vec2 gx=dFdx(uv),gy=dFdy(uv);
   gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);
   vec3 c=pow(textureGrad(dome,uv,gx,gy).rgb,vec3(2.0833))*5.35;
   float l=dot(d,sun);float g=max(0.,l);
   float low=exp(-abs(p)*4.);
   c*=vec3(.78,.92,1.1)+vec3(.22,.084,-.094)*low;
   c+=low*vec3(.095,.058,.045);
   vec3 haze=vec3(.74,.803,.88);
   c=mix(haze,c,smoothstep(-.005,.05,p));
   c+=vec3(1.,.54,.22)*(.16*pow(g,13.)+.67*pow(g,105.)+1.1*pow(g,1400.)+13.*smoothstep(.999944,.999983,g));
   c=mix(c,vec3(.20,.185,.16),1.-smoothstep(-.23,-.03,d.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 // Draw the sky last among opaque geometry, after depth has rejected hidden pixels.
 sky.renderOrder=100
 
 tex.env.mapping=T.EquirectangularReflectionMapping
 scene.environment=tex.env;scene.environmentIntensity=.655
 scene.add(sky)
 const key=new T.DirectionalLight(0xffebd4,3.78)
 key.castShadow=true;key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.4,far:140})
 key.shadow.bias=-.00019;key.shadow.normalBias=.017;key.shadow.radius=2;key.shadow.autoUpdate=false
 scene.add(key,key.target,new T.HemisphereLight(0xe7edf4,0xbda897,.67))
 scene.fog=new T.FogExp2(0xd5e0e7,.000096)
 return (f,t,cam)=>{
  key.shadow.needsUpdate=r.shadowMap.enabled&&f.agl<48;sky.position.copy(cam.position);
  scene.fog.density=.000082/(prefs.range*(1+Math.max(0,cam.position.y)*.00019));sky.material.uniforms.tm.value=t;sky.material.uniforms.h.value=cam.position.y
  key.target.position.copy(f.pos);key.position.copy(f.pos).addScaledVector(sun,74)
 }
}

function terrain(scene,t){
 const mobile=matchMedia('(pointer:coarse)').matches
 const marks=numbers('05'),coastMarks=numbers('03')
 const matl=mobile?new T.MeshLambertMaterial({map:t.grass_ground}):new T.MeshStandardMaterial({roughness:.94,metalness:.012,map:t.grass_ground})
 matl.onBeforeCompile=s=>{
  for(const [k,v] of Object.entries({northSigns:marks,coastMarks,baseShadows:t.atlas[0],townShadows:t.atlas[1],terminalShadow:t.atlas[2],pave:t.aerial_asphalt_01,grit:t.asphalt_02,rock:t.cracked_concrete_02}))s.uniforms[k]={value:v}
  s.vertexShader='varying float heightM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n heightM=position.y;')
  s.fragmentShader=`varying float heightM;
  uniform sampler2D northSigns,coastMarks,terminalShadow,baseShadows,townShadows,pave,grit,rock;
  float dash(float d,float w,float a){a=max(.0002,a*.59);return clamp((w+a-abs(d))/(2.*a),0.,min(1.,w/a));}
  float hashPad(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
  `+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 xy=vMapUv;
  float x=xy.x,y=xy.y,X=abs(x),Y=min(y,3200.-y);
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
  // Canal-aligned parcels of different widths. Large texture only modulates the crop colour.
  vec2 farm=mat2(.943,.332,-.332,.943)*xy;
  farm+=vec2(180.*sin(.00063*y+.00018*x)+51.*sin(x*.0013),212.*sin(x*.00046)+128.*cos(y*.00052));
  float row=floor(farm.y/388.);
  float width=146.+518.*hashPad(vec2(29.,row));
  float portion=hashPad(vec2(row,114.));
  float laneY=mod(farm.y,388.);
  float border=portion>.48?min(abs(laneY-(120.+130.*portion)),min(388.-laneY,laneY)):min(388.-laneY,laneY);
  float subrow=portion>.48&&laneY>120.+130.*portion?row+.57:row;
  farm.x+=853.*hashPad(vec2(subrow,38.));
  float fieldX=floor(farm.x/width);
  float seed=hashPad(vec2(fieldX,subrow*37.9)),detail=texture2D(grit,xy*.009).r;
  float broadCrop=texture2D(map,xy*.000135).r;
  float canopy=smoothstep(.035,.94,.65*seed+.49*broadCrop+.1*mottle);
  float furrow=sin(mix(farm.x,farm.y,step(.37,seed))*.835)*(1.-smoothstep(2.,11.,max(df.x,df.y)));
  vec3 crop=mix(vec3(.44,.78,.54),vec3(1.08,1.01,.775),canopy);
  float berm=min(border,min(mod(farm.x,width),width-mod(farm.x,width)));
  float hedgerow=smoothstep(0.,6.+6.*seed,berm);
  vec3 ground=hay*crop*(.55+.049*furrow+.165*hedgerow+detail*.86+.5*broadCrop);
  float wild=smoothstep(.06,.23,broadCrop*.7+detail*.27+grass.r*.31);
  ground=mix(ground,hay*vec3(.68,.82,.59),wild*.61);
  float relief=smoothstep(85.,350.,heightM);
  vec3 rocky=mix(vec3(.048,.079,.038),vec3(.208,.179,.139),smoothstep(.06,.28,mottle+flake*.56));
  ground=mix(ground,rocky*(.55+2.36*detail+1.75*broad.r),relief);
  float sea=36500.+5200.*sin(x*.000063)+2350.*sin(x*.000131)+1220.*sin(x*.000326)+y;
  float seyhan=abs(x-(4350.-.19*y-870.*sin(.00063*y)-390.*sin(.00137*y)-.56*max(0.,-y-5600.)))-92.;
  float lake=length((xy-vec2(2270.,12100.))/vec2(.81,1.24))-3370.-530.*sin(x*.0013-y*.001)-260.*cos(-y*.0022-x*.0017);
  float shore=min(sea,min(lake,seyhan));
  float wet=1.-smoothstep(-2.,1.7,shore);
  vec3 deep=mix(vec3(.022,.102,.118),vec3(.016,.089,.161),smoothstep(0.,2080.,-sea));
  vec3 water=mix(deep,vec3(.067,.197,.191),exp(-.009*abs(shore)));
  ground=mix(ground,vec3(.46,.358,.199)*(.58+flake*2.),1.-smoothstep(5.,114.,abs(sea)));
  ground=mix(ground,water*(.843+gritFine*.77+.078*sin(y*.34+detail*23.)),wet);
  float hwy=abs(abs(y-(5340.+.109*x-1010.*sin(x*.00024)+800.*cos(x*.000089)))-8.2);
  ground=mix(ground,vec3(.066,.061,.057)+.38*vec3(dash(hwy-4.86,.15,df.y)),dash(hwy,6.,df.y));
  vec2 town=xy-vec2(2700.,1800.);
  float civic=max(1.-smoothstep(.7,1.,length(town/vec2(5100.,4060.))),1.-smoothstep(.75,1.,length((xy-vec2(-21700.,-4600.))/vec2(2020.,1840.))));
  town=xy.x>5700.?xy-vec2(7700.,2660.):xy.x< -15000.?xy-vec2(-21700.,-4600.):town;
  vec2 avenues=abs(mod(town,vec2(165.,155.))-vec2(82.5,77.5));
  float vergeTown=smoothstep(18.,44.,min(avenues.x,avenues.y))*smoothstep(.088,.207,broad.r+detail*.53);
  float green=1.-smoothstep(140.,420.,seyhan);
  civic*=1.-.91*green;
  ground=mix(ground,mix(vec3(.093,.088,.081),mix(vec3(.159,.135,.108)*(.51+3.28*detail),hay*vec3(.56,.78,.46),vergeTown),smoothstep(3.6,5.,min(avenues.x,avenues.y))),.8*civic*(1.-wet));
  // The same centres and true axes as the contact and steering code.
  int fieldId=-1;
  vec2 airport=vec2(99999.);
  float halfLength=0.,halfWidth=22.5;
  ${airports.map((a,i)=>`{
    vec2 delta=xy-vec2(${a.x.toFixed(4)},${(-a.z).toFixed(4)});
    vec2 uv=mat2(${(-a.dz).toFixed(9)},${a.dx.toFixed(9)},${(-a.dx).toFixed(9)},${(-a.dz).toFixed(9)})*delta;
    if(abs(uv.x)<867.&&abs(uv.y)<${(a.length/2+985).toFixed(2)}){airport=uv;fieldId=${i};halfLength=${(a.length/2).toFixed(1)};halfWidth=${(a.width/2).toFixed(1)};}
  }`).join('\n')}
  float blend=0.,shadow=1.;
  if(fieldId>=0){
  float northing=airport.y;
  bool north=true,west=airport.x<0.;
  xy=airport;
  x=abs(airport.x)-520.;X=abs(x);y=northing+halfLength;Y=halfLength-abs(northing);
  float verge=max(abs(airport.x)-690.,abs(northing)-halfLength-130.);
  ground=mix(ground,hay*vec3(.82,1.01,.83)*(.86+.044*sin(northing*.163)+.74*detail),1.-smoothstep(-30.,163.,verge));
  float rwy=max(X-halfWidth-5.2,-Y-58.);
  float main=max(X-halfWidth,-Y);
  float taxi,off,ext,apron,sub,road;
  ${taxiNetwork}
  if(fieldId==0){
   apron=max(abs(airport.x-231.)-128.,abs(northing+598.)-882.);
   sub=max(abs(airport.x-250.)-99.,abs(northing-862.)-497.);
   road=min(road,max(abs(airport.x-57.)-8.,abs(northing)-1412.));
   road=min(road,max(abs(northing+371.)-66.,abs(airport.x-31.)-69.));
   road=min(road,max(abs(northing+85.)-76.,abs(airport.x+43.)-65.));
  }
  float asphalt=min(rwy,min(min(apron,sub),min(taxi,ext)));
  asphalt=min(asphalt,road);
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
    if(apron<.1||sub<.1)asphaltCol=mix(asphaltCol,vec3(flake)*1.33,.61);
    if(rwy<0.&&main>0.&&ext>0.)asphaltCol*=.56;
    float hz=clamp(df.y,.0001,50.);
    float hx=clamp(df.x,.0001,12.);
    float white=0.,yellow=0.,red=0.;
    if(road<0.&&!north){
     asphaltCol*=.71;
     white=dash(x+472.,.135,hx)*dash(mod(y,14.)-7.,3.5,hz);
     if(abs(y-1225.)<30.&&x< -494.)white=dash(mod(y,3.2)-1.6,.074,hz);
    }
    if(main<.1){
      white=dash(X-halfWidth+.32,.23,hx);
      if(Y>(north?117.:80.))white=max(white,dash(x,.45,hx)*dash(mod(y+10.,60.)-30.,15.,hz));
      if(Y<46.&&X<halfWidth-.6&&X>.57)white=max(white,dash(Y-22.,15.,hz)*dash(mod(X,3.52)-1.98,.935,hx));
      if(north&&Y>=48.&&Y<=110.&&X<12.){
        float slot=(west?0.:1.)+(northing>0.?2.:0.);
        float u=(west?-x:x)*sign(-northing)/24.+.5;
        vec2 glyph=vec2((slot+u)*.25,(Y-48.)/62.);
        white=max(white,fieldId==2?texture2D(coastMarks,glyph).a:texture2D(northSigns,glyph).a);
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
    if(taxi<1.||ext<1.||apron<1.||sub<1.){
      float toEdge=abs(x+170.);
      yellow=max(dash(x+170.,.14,hx),dash(off,.15,hz)*step(-170.,x));
      yellow=max(yellow,dash(abs(toEdge-10.5)-.24,.08,hx)*step(11.,off));
      if(x<-22.&&x>-161.&&off<10.9)yellow=max(yellow,dash(abs(abs(x+82.)-.96)-.32,.1,hx));
      if(apron<0.||sub<0.){
        float slot=mod(y+9.,66.)-33.;
        yellow=max(yellow,dash(x+255.,.13,hx));
        if(x<-255.&&x>-378.)yellow=max(yellow,max(dash(slot,.13,hz),dash(x+367.,.13,hx)*step(abs(slot),4.2)));
        if(apron<0.)red=dash(x+398.,.19,hx);
        if(x<-269.&&x>-395.)white=max(white,dash(abs(slot)-30.,.14,hz));
      }
    }
    ${gateLines}
    vec3 paint=vec3(.64,.626,.568)*(.63+.92*flake+gritFine*1.2+fine*.83);
    asphaltCol=mix(asphaltCol,paint,white*.93);
    asphaltCol=mix(asphaltCol,vec3(.92,.555,.065),yellow*.91);
    asphaltCol=mix(asphaltCol,vec3(.55,.048,.023),red*.91);
    asphaltCol*=1.-joint*.49*nearGround*(1.-smoothstep(.55,3.7,max(df.x,df.y)));
    ground=mix(ground,asphaltCol,blend);
  }
  vec2 st=(airport+vec2(768.,2048.))/vec2(1536.,4096.);
  if(st.x>0.&&st.x<1.&&st.y>0.&&st.y<1.)shadow=fieldId==0?texture2D(baseShadows,st).r:fieldId==1?texture2D(townShadows,st).r:texture2D(terminalShadow,st).r;
  ground*=.4+.6*shadow;
  }
  #ifdef LAMBERT
    // Approximate the cool sky contribution of the desktop environment map.
    // Vary reflectance slowly at grazing angles, preserving tyre and joint contrast.
    float graze=1.-clamp(abs(vViewPosition.y)/max(range,.1),0.,1.);
    float skyWeight=blend*(.64+.36*graze*graze)*(.38+.62*shadow);
    diffuseColor.rgb=ground*vec3(1.22,1.37,1.61)+vec3(.061,.077,.112)*skyWeight;
  #else
    diffuseColor.rgb=ground;
  #endif
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(mix(.98,.74+gritFine*.57,blend),.36+.35*gritFine,wet);`)
 }
 const N=mobile?28:44,step=10000/N,tiles=[]
 for(let i=0;i<12;i++)for(let j=0;j<10;j++){
  const X=(i-6)*10000,Z=(j-5)*10000
  const geo=grid(N,N,(u,v)=>{
   const x=X+10000*v,z=Z+10000*u
   return [x,t.ground(x,z),z]
  },true,([x,y,z])=>[x,-z])
  const o=mesh(scene,geo,matl);o.castShadow=false
  tiles.push({X:X+5000,Z:Z+5000,o})
 }
 t.meshHeight=(x,z)=>{
  const X=Math.floor(x/step)*step,Z=Math.floor(z/step)*step,a=(x-X)/step,b=(z-Z)/step
  const h=t.ground
  return a+b<=1?h(X,Z)*(1-a-b)+h(X+step,Z)*a+h(X,Z+step)*b:
    h(X+step,Z+step)*(a+b-1)+h(X+step,Z)*(1-b)+h(X,Z+step)*(1-a)
 }
 return (cam,prefs)=>{
  const d=7450+Math.max(17500,24300*prefs.range+cam.position.y*4)
  for(const {X,Z,o} of tiles)o.visible=Math.hypot(cam.position.x-X,cam.position.z-Z)<d
 }
}
export function world(scene,r,t,prefs={range:1}){
 const sky=atmosphere(scene,r,t,prefs),papi=indicators(scene)
 t.atlas=[]
 const sites=airports.map((a,i)=>{
  const root=group(scene,a.x,a.h,a.z)
  root.rotation.y=-a.heading*rad
  let buildings,spin=()=>{}
  if(!i){
   const apron=group(root,520,0,1600)
   spin=base(apron,t);buildings=t.built
  }else buildings=group(root)
  const animate=facilities(root,a,buildings)
  t.atlas.push(groundShadows(r,buildings,root,a))
  return (time,cam)=>{
   animate(time,cam)
   if(root.visible)spin(time)
  }
 })
 const turf=terrain(scene,t),outside=landscape(scene,t,prefs)
 const root=group(scene),tex=blob('#ffffff')
 function shade(x,z,w,d,opacity){
  let o=mesh(root,new T.PlaneGeometry(w,d),flat(0x07090f,{map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),x,.009,z)
  o.rotation.x=-pi/2;return o
 }
 shade(0,0,8,18,.6)
 const wheels=[[-1.26,1.215],[1.26,1.215],[0,-2.727]].map(([x,z])=>shade(x,z,1.33,1.44,.9))
 return (f,t,cam)=>{
  sky(f,t,cam);papi(cam);for(const animate of sites)animate(t,cam)
  outside(t,f,cam);turf(cam,prefs)
  root.visible=f.agl<4
  root.position.copy(f.pos);root.position.y-=f.agl;root.rotation.y=-f.heading*rad
  root.children[0].material.opacity=.59*clamp(1-f.agl*.27)
  for(let w of wheels)w.material.opacity=.96*clamp(1-f.agl*2)
 }
}

// Orthographic shadow atlas in runway coordinates. The base is static.
function groundShadows(r,built,root,a){
 const n=matchMedia('(pointer:coarse)').matches?512:1024
 const atlas=new T.WebGLRenderTarget(n,n*3,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const stamp=new T.ShaderMaterial({uniforms:{offset:{value:V(768,0,-2048)},sunUV:{value:new T.Vector2(2.902, -2.257).rotateAround(new T.Vector2(),a.heading*rad)}},depthWrite:false,depthTest:false,side:T.DoubleSide,
 vertexShader:`uniform vec2 sunUV;uniform vec3 offset;void main(){
    vec3 wp=(modelMatrix*vec4(position,1.)).xyz+offset;
    vec2 st=(vec2(wp.x,-wp.z)+wp.y*sunUV)/vec2(1536.,4096.);
    gl_Position=vec4(st*2.-1.,0.,1.);
 }`,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'})
 const scene=new T.Scene();scene.background=new T.Color(0xffffff)
 built.updateWorldMatrix(true,true)
 built.traverse(m=>{
  if(!m.isMesh)return
  const p=new T.Mesh(m.geometry,stamp)
  p.frustumCulled=false;p.matrixAutoUpdate=false;p.matrix.copy(root.matrixWorld).invert().multiply(m.matrixWorld);scene.add(p)
 })
 r.setRenderTarget(atlas);r.render(scene,new T.OrthographicCamera());r.setRenderTarget(null)
 stamp.dispose()
 return atlas.texture
}
