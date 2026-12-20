import * as T from 'three'
import {V,pi,tau,rad,clamp,mix,group,grid,mesh,mat,flat,box,rod,bulb,ring,place,paint,blob,glow,rng,poly,batch} from './geo.js'
import {landscape} from './landscape.js'
import {base} from './base.js'
import {golova} from './golova.js'
import {plateau} from './airports.js'
import {numbers,valley,localFrame,taxiNetwork,gateLines} from './fieldpaint.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {elevations,SIZE} from './land.js'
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
function atmosphere(scene,r,tex){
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
   vec3 c=pow(texture2D(dome,uv).rgb,vec3(2.0833))*5.35;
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
  key.shadow.needsUpdate=f.agl<48||f.time<.05;sky.position.copy(cam.position);
  scene.fog.density=.000106/(1+Math.max(0,cam.position.y)*.00024);sky.material.uniforms.tm.value=t;sky.material.uniforms.h.value=cam.position.y
  key.target.position.copy(f.pos);key.position.copy(f.pos).addScaledVector(sun,74)
 }
}

function strip(scene,t){
 let map=blob('#ffffff',9),lamps=group(scene),metal=mat(0x4c4f50),amber=mat(0xf4a334)
 let pts=[],c=[]
 const light=(x,y,z,color)=>{
  pts.push(x,y,z);c.push(...new T.Color(color).multiplyScalar(1.8).toArray())
 }
 for(let s of [-1,1])for(let i=0;i<=80;i++){
  let x=23.22*s,z=-i*40
  rod(lamps,metal,[x,0,z],[x,.186,z],.094,.038,7)
  rod(lamps,amber,[x,.162,z],[x,.24,z],.082,.064,7)
  light(x,.288,z,i>67?0xffac39:0xffefca)
  if(i%2)if(s===1)light(0,.045,z,i>68?0xff3e18:0xffead4)
  light(-170+s*12,.28,z,0x388bff)
 }
 for(let i=-11;i<=11;i++){light(i*2,.16,-2,0x24ff8b);light(i*2,.16,-3198,0xff3313)}
 for(let i=1;i<=24;i++)for(let j=-2;j<=2;j++)light(j*1.35,.65,i*30,0xffd6a1)
 batch(lamps,false)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 let points=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{sprite:{value:map}},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 col;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(1.7+596./(-p.z),1.5,27.);col=color;}`,
  fragmentShader:`uniform sampler2D sprite;varying vec3 col;void main(){float a=texture2D(sprite,gl_PointCoord).a;gl_FragColor=vec4(col,(a*.21+pow(a,6.)*.85));}`
 }))
 points.frustumCulled=false;scene.add(points)
}
function terrain(scene,t){
 const number=paint(1024,1024,(c,w,h)=>{
  c.font='800 630px sans-serif';c.textAlign='center';c.fillStyle='white';c.scale(1,1.73)
  c.fillText('36',512,529,929)
 })
 const reverse=paint(1024,1024,c=>{
  c.font='800 630px sans-serif';c.textAlign='center';c.fillStyle='white';c.scale(1,1.73);c.fillText('18',512,529,929)
 })
 const mobile=matchMedia('(pointer:coarse)').matches
 const marks=numbers()
 const matl=mobile?new T.MeshLambertMaterial({map:t.grass_ground}):new T.MeshStandardMaterial({roughness:.94,metalness:.012,map:t.grass_ground})
 matl.onBeforeCompile=s=>{
  for(const [k,v] of Object.entries({northSigns:marks,terminalShadow:t.northShadows,baseShadows:t.shadows,pave:t.aerial_asphalt_01,grit:t.asphalt_02,rock:t.cracked_concrete_02,ident:number,ident2:reverse}))s.uniforms[k]={value:v}
  s.vertexShader='varying float heightM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n heightM=position.y;')
  s.fragmentShader=`varying float heightM;
  uniform sampler2D northSigns,terminalShadow,baseShadows,pave,grit,rock,ident,ident2;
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
  float fence=max(abs(y-1600.)-1910.,max(x-168.,-x-622.));
  float mask=1.-smoothstep(-32.,124.,fence+118.*(mottle-.12));
  float seed=texture2D(grit,xy/104.).g;
  float lane=sin(x*.631+seed*.354+sin(y*.006))*smoothstep(32.,48.,X)*(1.-smoothstep(2.,8.,df.x));
  hay*=.79+seed*1.3+.042*lane*mask+smoothstep(.25,.44,broad.r)*.51;
  hay*=1.-.37*dash(X-29.72,1.34+.85*seed,df.x)*mask;
  hay*=1.-.14*dash(X-64.,.4,df.x)*mask;
  hay*=1.-.38*dash(X-81.,1.9,df.x)*mask;
  vec2 faruv=mat2(.79,.613,-.613,.79)*xy;
  float broadBand=texture2D(map,faruv*.00077).g;
  float local=texture2D(rock,faruv*.017).g;
  float streak=texture2D(grit,faruv*vec2(.00179,.0067)).r;
  float aridity=texture2D(map,xy*.000158+vec2(.3,.15)).r;
  float scrub=smoothstep(.095,.261,.56*broadBand+.8*streak+.18*local);
  vec3 steppe=hay*mix(vec3(1.15,1.,.77),vec3(.39,.68,.53),scrub);
  float sand=smoothstep(.04,.30,aridity+.1*mottle+.06*sin(.00085*x-.00079*y))*smoothstep(1350.,5600.,length(xy));
  vec3 dust=vec3(.47,.302,.158)*(.54+flake*.8+streak*1.33+local*.38+seed);
  steppe=mix(steppe,dust,clamp(sand+.28*max(0.,sin(.00052*x)),0.,.9));
  float alps=smoothstep(105.,740.,heightM+130.*streak);
  vec3 mountain=vec3(.164,.131,.109)*(.26+1.8*local+2.3*broadBand+1.66*seed+2.13*flake);
  float seamRock=texture2D(rock,vec2(faruv.x*.0061,faruv.y*.005+heightM*.017)).r;
  float ridge=texture2D(pave,vec2(faruv.x*.004,faruv.y*.003+heightM*.008)).g;
  mountain*=.45+1.87*seamRock+2.31*ridge;
  float cut=texture2D(map,faruv*.0022).g;
  steppe*=.69+cut*1.85+ridge*.58;
  vec3 ground=mix(mix(steppe,hay,mask),mountain,alps);
  ground=mix(ground,dust*.83,1.-smoothstep(-40.,-20.,heightM));
  ${valley}
  // The two carriageways follow the same curve as the moving cars.
  float lateral=x-(1030.-226.*sin(y*.00071)-85.*sin(y*.00177));
  float shoulder=abs(abs(lateral)-8.2);
  ground=mix(ground,dust*.77,dash(lateral,17.2,df.x));
  vec3 highwayCol=vec3(.086,.078,.068)*(.67+1.8*gritFine+local);
  float spacing=dash(mod(y,12.)-6.,2.28,df.y);
  float edge=dash(shoulder-4.9,.173,df.x)+dash(shoulder,.155,df.x)*spacing;
  highwayCol=mix(highwayCol,vec3(.79,.781,.70),clamp(edge,0.,1.));
  ground=mix(ground,highwayCol,dash(shoulder,5.8,df.x));
  float suburb=max(abs(x-1490.)-224.,abs(y-860.)-257.);
  if(suburb<0.){
    vec2 blocks=abs(mod(xy-vec2(1266.,540.)+vec2(56.,64.),vec2(112.,128.))-vec2(56.,64.));
    ground=mix(ground,dust*.62,.29);
    if(min(blocks.x,blocks.y)<5.6)ground=highwayCol;
  }
  if(x>790.&&x<1650.&&abs(y-924.)<5.4)ground=vec3(.117,.11,.096);
  ${localFrame}
  float rwy=max(X-28.,-Y-58.);
  float main=max(X-22.8,-Y);
  float taxi=max(abs(x+170.)-12.,abs(y-1600.)-1580.);
  float conn=abs(y-1600.)-1560.;
  float off=min(abs(conn),min(abs(abs(y-1600.)-960.),min(abs(y-1600.),abs(abs(y-1600.)-500.))));
  float ext=max(abs(x+96.)-74.,off-11.);
  float apron=max(abs(y-905.)-785.,abs(x+314.)-146.);
  float sub=max(abs(y-2450.)-414.,abs(x+290.)-121.);
  float road=min(max(abs(x+472.)-5.1,abs(y-1520.)-1430.),max(abs(y-1224.)-6.1,abs(x+514.)-100.));
  road=min(road,max(abs(y-1500.)-44.,abs(x+537.)-78.));
  road=min(road,max(abs(x+493.)-32.,abs(y-1225.)-42.));
  road=min(road,max(abs(y-2200.)-6.,abs(x+478.)-106.));
  road=min(road,max(abs(x+563.)-15.,abs(y-2195.)-19.));
  float clear=abs(x+170.)-12.;
  float fork=length(max(vec2(0.),vec2(29.-abs(x+170.),29.-off)));
  if(x>-170.&&off<29.&&x< -141.)taxi=min(taxi,17.-fork);
  ${taxiNetwork}
  float asphalt=min(rwy,min(min(apron,sub),min(taxi,ext)));
  asphalt=min(asphalt,road);
  float blend=1.-smoothstep(-.13,.37+.62*seed,asphalt);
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
      white=dash(X-22.3,.23,hx);
      if(Y>(north?117.:80.))white=max(white,dash(x,.45,hx)*dash(mod(y+10.,60.)-30.,15.,hz));
      if(Y<46.&&X<21.7&&X>.57)white=max(white,dash(Y-22.,15.,hz)*dash(mod(X,3.52)-1.98,.935,hx));
      if(north&&Y>=48.&&Y<=110.&&X<12.){
        float slot=(west?0.:1.)+(northing>0.?2.:0.);
        float u=(west?-x:x)*sign(-northing)/24.+.5;
        white=max(white,texture2D(northSigns,vec2((slot+u)*.25,(Y-48.)/62.)).a);
      }else if(!north&&Y<79.&&Y>42.&&X<10.){
        vec2 p=(vec2(x,y<1600.?Y-60.:60.-Y))/vec2(19.,31.)+.5;
        white=max(white,y<1600.?texture2D(ident,p).a:texture2D(ident2,vec2(1.-p.x,p.y)).a);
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
  vec2 st=(vec2(x,y)+vec2(768.,336.))/vec2(1024.,4096.);
  float shadow=(st.x>0.&&st.x<1.&&st.y>0.&&st.y<1.)?texture2D(baseShadows,st).r:1.;
  if(north){
   vec2 uv2=(xy+vec2(1032.,-10452.))/vec2(1024.,4096.);
   shadow=(uv2.x>0.&&uv2.x<1.&&uv2.y>0.&&uv2.y<1.)?texture2D(terminalShadow,uv2).r:1.;
  }
  ground*=.36+.64*shadow;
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
  roughnessFactor=mix(.98,.74+gritFine*.57,blend);`)
 }
 const N=matchMedia('(pointer:coarse)').matches?216:360,dist=a=>a*(6200+Math.pow(Math.abs(a),4.2)*38500)
 const geo=grid(N,N,(a,b)=>{
  let x=dist(2*b-1),z=dist(2*a-1)-1600
  return [x,t.ground(x,z),z]
 },true,([x,y,z])=>[x,-z])
 // Sample the same triangles used by the renderer. Distant slopes span hundreds
 // of metres per triangle, so sampling continuous noise can leave trees floating.
 const pos=geo.attributes.position
 function segment(value){
  let lo=0,hi=N
  while(hi-lo>1){const m=(lo+hi)>>1;if(pos.getX(m)<value)lo=m;else hi=m}
  return [lo,clamp((value-pos.getX(lo))/(pos.getX(hi)-pos.getX(lo)))]
 }
 t.meshHeight=(x,z)=>{
  const [i,a]=segment(x),[j,b]=segment(z+1600),k=j*(N+1)+i,l=k+N+1
  return a+b<=1?pos.getY(k)*(1-a-b)+pos.getY(k+1)*a+pos.getY(l)*b:
                pos.getY(l+1)*(a+b-1)+pos.getY(k+1)*(1-b)+pos.getY(l)*(1-a)
 }
 const plane=mesh(scene,geo,matl);plane.castShadow=false
 const tufts=grid(2,1,(a,b)=>[(b-.5)*.052*(1-a),a*.34,.1*a*a])
 let grassMat=mat(0xb0995b,.015,1,{side:T.DoubleSide})
 const patches=Array.from({length:32},()=>[]),dummy=new T.Object3D()
 for(let i=0;i<18600;i++){
  let x=(rand()<.5?-1:1)*(28.06+rand()**2*65),z=-rand()*3200
  if(x<0&&[40,640,1100,1600,2100,2560,3160].some(v=>Math.abs(z+v)<11.1))x=-x
  dummy.position.set(x,0,z);dummy.scale.setScalar(.28+rand()*.91);dummy.rotation.y=rand()*tau
  dummy.updateMatrix();patches[Math.floor(-z/100)].push([dummy.matrix.clone(),new T.Color().setScalar(.18+rand()*.7)])
 }
 const grass=patches.map(rows=>{
  const blades=new T.InstancedMesh(tufts,grassMat,rows.length)
  rows.forEach(([matrix,color],i)=>{blades.setMatrixAt(i,matrix);blades.setColorAt(i,color)})
  scene.add(blades);return blades
 })
 return cam=>{
  const allowed=Math.abs(cam.position.x)<270&&cam.position.y<114
  for(let i=0;i<grass.length;i++)grass[i].visible=allowed&&Math.abs(cam.position.z+100*i+50)<170
 }
}
export function world(scene,r,t){
 const sky=atmosphere(scene,r,t);strip(scene,t)
 const tick=base(scene,t),north=golova(scene,t)
 t.shadows=groundShadows(r,t.built,V(768,0,-336))
 t.northShadows=groundShadows(r,t.northBuilt,V(1032,-plateau,10452))
 const turf=terrain(scene,t),outside=landscape(scene,t)
 const root=group(scene),tex=blob('#ffffff')
 function shade(x,z,w,d,opacity){
  let o=mesh(root,new T.PlaneGeometry(w,d),flat(0x07090f,{map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),x,.009,z)
  o.rotation.x=-pi/2;return o
 }
 shade(0,0,8,18,.6)
 let wheels=[[-1.26,1.215],[1.26,1.215],[0,-2.727]].map(([x,z])=>shade(x,z,1.33,1.44,.9))
 return (f,t,cam)=>{
  sky(f,t,cam);tick(t,f);outside(t,f,cam);turf(cam);north(t,cam)
  root.visible=f.agl<4
  root.position.copy(f.pos);root.position.y-=f.agl;root.rotation.y=-f.heading*rad
  root.children[0].material.opacity=.59*clamp(1-f.agl*.27)
  for(let w of wheels)w.material.opacity=.96*clamp(1-f.agl*2)
 }
}

// Orthographic shadow atlas in runway coordinates. The base is static.
function groundShadows(r,built,offset){
 const n=matchMedia('(pointer:coarse)').matches?512:1024
 const atlas=new T.WebGLRenderTarget(n,n*4,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const stamp=new T.ShaderMaterial({uniforms:{offset:{value:offset}},depthWrite:false,depthTest:false,side:T.DoubleSide,
 vertexShader:`uniform vec3 offset;void main(){
    vec3 wp=(modelMatrix*vec4(position,1.)).xyz+offset;
    vec2 st=(vec2(wp.x,-wp.z)+wp.y*vec2(2.902,-2.257))/vec2(1024.,4096.);
    gl_Position=vec4(st*2.-1.,0.,1.);
 }`,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'})
 const scene=new T.Scene();scene.background=new T.Color(0xffffff)
 built.updateWorldMatrix(true,true)
 built.traverse(m=>{
  if(!m.isMesh)return
  const p=new T.Mesh(m.geometry,stamp)
  p.frustumCulled=false;p.matrixAutoUpdate=false;p.matrix.copy(m.matrixWorld);scene.add(p)
 })
 r.setRenderTarget(atlas);r.render(scene,new T.OrthographicCamera());r.setRenderTarget(null)
 stamp.dispose()
 return atlas.texture
}
