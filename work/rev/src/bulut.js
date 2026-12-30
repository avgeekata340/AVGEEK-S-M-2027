import {gl1} from './gl1.js'
import * as T from 'three'
import {V,clamp} from './geo.js'
import {weather,billows} from './gurultu.js'
import {skyCode} from './gok.js'
import {day} from './daylight.js'
import {device} from './kademe.js'
// Real clouds: a layer of air with thicker and thinner places, walked through
// ray by ray on a small picture and added up over some frames. They can be
// flown through, under and over, and they shade the ground.
export const sheet=48000,cover=.3
export function noises(coarse){
 const map=new T.DataTexture(weather(256),256,256);map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 const n=coarse?48:64,solid=new T.Data3DTexture(billows(n),n,n,n);solid.format=T.RGFormat;solid.wrapS=solid.wrapT=solid.wrapR=T.RepeatWrapping;solid.magFilter=T.LinearFilter;solid.minFilter=T.LinearMipmapLinearFilter;solid.generateMipmaps=true;solid.unpackAlignment=1;solid.needsUpdate=true
 return {map,solid}
}
// Share of the sky taken at a place, for the ground shader and the light on
// the aircraft alike.
export const coverCode=`float cloudiness(vec2 p){
  float a=texture2D(cloudMap,p/${sheet.toFixed(1)}).r,b=texture2D(cloudMap,p.yx/${(sheet/4).toFixed(1)}+.37).a;
  return smoothstep(${(1-cover-.1).toFixed(3)},${(1-cover+.32).toFixed(3)},a+(b-.5)*.34);}`
export function cloudscape(scene,r,sky,noise,prefs,coarse){
 const u={...sky.u,cloudMap:{value:noise.map},solid:{value:noise.solid},eye:{value:V()},frame:{value:new T.Matrix4()},slope:{value:new T.Vector2()},floorTop:{value:new T.Vector2(1700,3700)},shine:{value:V()},above:{value:V()},below:{value:V()},toLight:{value:V(0,1,0)},seed:{value:0},veil:{value:V()},reach:{value:62000}}
 const march=new T.ShaderMaterial({uniforms:u,glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,defines:{STEPS:40,TAPS:3},
  vertexShader:'out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp sampler3D;
  #define texture2D texture
  layout(location=0) out vec4 colour;layout(location=1) out vec4 deep;
  in vec2 q;uniform mat4 frame;uniform vec2 slope,floorTop;uniform vec3 eye,shine,above,below,toLight,veil,floor;uniform float seed,reach;uniform vec4 storm,flash;float gloom;vec3 soft;
  uniform sampler2D cloudMap;uniform sampler3D solid;
  ${skyCode}
  const float R=6371000.;float soft2=.5,puff=1.;
  // Inside the walk the map is read without automatic blurring: neighbouring
  // rays stand at different depths, and the guess would come out in squares.
  ${coverCode.replace(/texture2D\((cloudMap,.*?)\)\.(r|a)(?=,b|;)/g,'textureLod($1,0.).$2')}
  // Both crossings with the sphere h metres above sea level.
  vec2 shell(float y,float up,float h){
   float b=(R+y)*up,c=(y-h)*(2.*R+y+h),k=b*b-c;if(k<0.)return vec2(-1.);
   k=sqrt(k);float s=b>0.?-b-k:-b+k,o=c/s;return vec2(min(s,o),max(s,o));
  }
  float thick(vec3 p,float h,float fine){
   // The flat map is bent by the billows, so that no cloud stands like a curtain.
   vec3 w=p/vec3(4000.,3600.,4000.);vec2 n=textureLod(solid,w+soft,0.).rg;vec2 at=p.xz+(n-.5)*vec2(760.,-620.)*smoothstep(0.,.25,h);
   float cov=cloudiness(at),swell=0.;
   // A thunderstorm fills the layer to the top and shuts out the light.
   if(storm.w>0.){swell=storm.w*(1.-smoothstep(.5,1.,length(p.xz-eye.xz-storm.xy)/storm.z+(textureLod(cloudMap,p.xz/9000.,0.).a-.5)*.7));cov=max(cov,swell);}
   gloom=swell;if(cov<.01)return 0.;
   // Only wide clouds grow into towers; a small one stays a low tuft.
   float wide=smoothstep(.6,.93,textureLod(cloudMap,at/${sheet.toFixed(1)},3.).r);
   float tall=mix(.3+.68*textureLod(cloudMap,at/${(sheet/2).toFixed(1)}+.13,0.).g*wide*(.3+.7*cov),1.,swell);
   float shape=smoothstep(0.,.09,h)*(1.-smoothstep(tall*.52,tall*1.04,h));
   float want=cov*shape;if(want<.02)return 0.;
   if(fine>0.)puff=.62;
   // The reading point wanders inside one cell of the noise grid from frame to
   // frame, which rounds off the seams between the cells at no cost.
   float a=n.x*.6+textureLod(solid,w*2.7+.4+soft,0.).r*.4;
   float d=clamp((a-(1.-want)*.86)/(.12+.42*want),0.,1.);
   if(fine>0.&&d>0.&&d<.95){// Two turned grids whose repeats never line up; the flat base stays smooth.
    vec3 v=vec3(p.x*.8-p.z*.6,p.y,p.x*.6+p.z*.8),q=vec3(p.x*.36+p.z*.93,p.y*1.1+p.x*.21,p.z*.36-p.x*.93);
    float e=textureLod(solid,v/1130.+soft,0.).g*.7+mix(.52,textureLod(solid,q/410.+soft,0.).g,fine)*.3,bite;
    #if STEPS>30
    // Close by, the lumps carry smaller lumps.
    if(fine>.35){float s=textureLod(solid,q.zxy/151.+soft*.5,0.).g;e+=(s-.5)*.34*smoothstep(.35,.9,fine);}
    #endif
    puff=e;bite=(1.-e)*.72*mix(.2,1.,smoothstep(.03,.3,h));d=clamp((d-bite)/(1.-bite),0.,1.);}
   return min(1.,d*2.5)*(.5+.5*h);
  }
  float lobe(float c,float g){return (1.-g*g)/pow(max(1e-4,1.+g*g-2.*g*c),1.5);}
  void main(){
   colour=vec4(0.);deep=vec4(reach,0.,0.,1.);
   vec3 d=normalize((frame*vec4(q*slope,-1.,0.)).xyz);
   float y=eye.y,lo=floorTop.x,hi=floorTop.y;
   vec2 a=shell(y,d.y,lo),b=shell(y,d.y,hi);float t0,t1;
   if(y<lo){if(d.y<-sqrt(2.*max(0.,y-100.)/R)-.002)return;t0=a.y;t1=b.y;}
   else if(y<hi){t0=0.;t1=a.x>0.?a.x:b.y;}
   else{if(b.x<0.)return;t0=b.x;t1=a.x>0.?a.x:b.y;}
   if(t0>reach||t1<=t0)return;
   t1=min(t1,reach);
   // The golden ratio spreads the shifts of successive frames evenly.
   float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed*.61803399);
   // Each shift has its own dice, or the clouds would look combed.
   vec3 dice=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.103,.0973));dice+=dot(dice,dice.yzx+33.33);dice=fract((dice.xxy+dice.yzz)*dice.zyx+seed*vec3(.8191725,.6710436,.5497005));
   soft2=dice.z;soft=(dice-.5)*${(1.5/(coarse?48:64)).toFixed(5)};
   float grow=clamp(pow((t1+500.)/(t0+500.),1./float(STEPS))-1.,.04,.16);
   // The walk may begin behind the eye: cutting that off would undo the shift
   // of the steps and draw them on the clouds as rings.
   float t=t0+(t0+500.)*grow*(jit-1.),T=1.,sum=0.,at=0.;vec3 L=vec3(0.);
   float mu=dot(d,toLight),front=mix(lobe(mu,.62),lobe(mu,-.18),.42),sharp=lobe(mu,.9)*.06;
   for(int i=0;i<STEPS;i++){
    // Strides grow with distance, so that every cloud gets steps of its own size.
    float dt=(t+500.)*grow,s=t+dt*.5;t+=dt;if(s<t0)continue;if(s>t1||T<.025)break;
    vec3 p=vec3(eye.x+d.x*s,0.,eye.z+d.z*s);float alt=y+d.y*s+s*s*(1.-d.y*d.y)/(2.*R),h=(alt-lo)/(hi-lo);p.y=alt;
    if(h<0.||h>1.)continue;
    float den=thick(p,h,1.-smoothstep(3500.,11000.,s)+.001);
    if(den<.004)continue;
    // Bumps catch the light, the creases between them stay grey.
    float crease=mix(.34,1.16,smoothstep(.28,.78,puff));crease=mix(crease,1.,T<.3?.6:0.);
    float ext=den*.034,tr=exp(-ext*dt),od=0.,dl=mix(110.,62.,smoothstep(.02,.4,toLight.y))*(.75+.5*soft2),sl=0.;
    for(int k=0;k<TAPS;k++){sl+=dl;vec3 w=p+toLight*sl;float hh=(w.y-lo)/(hi-lo);if(hh>1.)break;// The nearest reading knows the puffs, so each one shades its neighbour.
    od+=thick(w,hh,k==0?1.:0.)*dl;dl*=2.5;}
    od*=.03;float dark=1.-.8*gloom;
    // Light that goes straight through, and light that has wandered inside.
    float direct=exp(-od)*(front*.72+sharp)+exp(-od*.3)*.4+exp(-od*.07)*.12;
    float dim=1.-.42*exp(-den*9.)*(1.-smoothstep(-.2,.7,mu));
    vec3 S=(shine*direct*dim*crease+mix(below,above,.32+.68*h)*(.6+.4*exp(-od*.2))*(.45+.55*crease))*dark;
    if(flash.w>0.){vec3 v=vec3(p.x-eye.x,p.y,p.z-eye.z)-flash.xyz;S+=vec3(.7,.76,1.)*flash.w*(1.5*exp(-dot(v,v)/7.8e6)+.25*exp(-dot(v,v)/6e7));}
    float w=T*(1.-tr);L+=S*w;sum+=w;at+=w*s;T*=tr;
   }
   if(sum<.004)return;
   float dist=at/sum,A=clamp(1.-T,0.,1.);
   if(T<.03)A=1.;
   // Haze between here and the cloud takes the colour of the sky behind it.
   float fogged=1.-exp(-dist*2.4e-5-pow(dist/54000.,4.));
   vec3 back=clearSky(normalize(vec3(d.x,max(d.y,.012),d.z)))+floor;
   L=mix(L/sum,back,fogged);
   A*=1.-smoothstep(reach*.72,reach*.98,dist);
   colour=vec4(L*A,A);deep=vec4(dist,0.,0.,1.);
  }`})
 // New samples are laid over the picture of the last frame.
 const w={now:{value:null},nowDeep:{value:null},old:{value:null},oldDeep:{value:null},px:{value:new T.Vector2()},frame:u.frame,slope:u.slope,back:{value:new T.Matrix4()},shift:{value:V()},keep:{value:0}}
 const blend=new T.ShaderMaterial({uniforms:w,glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
  vertexShader:'out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`layout(location=0) out vec4 colour;layout(location=1) out vec4 deep;
  in vec2 q;uniform sampler2D now,nowDeep,old,oldDeep;uniform vec2 px,slope;uniform mat4 frame,back;uniform vec3 shift;uniform float keep;
  void main(){
   vec2 uv=q*.5+.5;vec4 c=texture(now,uv),sq=c*c,mean=c;float z=texture(nowDeep,uv).r,zz=z*c.a,ww=c.a;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){if(i==0&&j==0)continue;vec2 o=uv+vec2(i,j)*px;vec4 s=texture(now,o);sq+=s*s;mean+=s;zz+=texture(nowDeep,o).r*s.a;ww+=s.a;}
   mean/=9.;vec4 loose=3.*sqrt(max(sq/9.-mean*mean,0.))+.05;z=ww>.01?zz/ww:z;
   vec3 d=normalize((frame*vec4(q*slope,-1.,0.)).xyz);
   vec4 p=back*vec4(d*z+shift,1.);vec2 was=p.xy/p.w*.5+.5;
   float ok=keep*step(0.,p.w)*step(0.,min(was.x,was.y))*step(max(was.x,was.y),1.);
   vec4 h=clamp(texture(old,was),mean-loose*1.35,mean+loose*1.35);
   // Every spot counts its own samples: what has just come into view settles in a
   // few frames instead of keeping its first rough guess for a quarter second.
   vec2 od=texture(oldDeep,was).rg;float n=ok>0.?od.g:0.;ok*=min(1.,n/(n+1.)/.955);
   vec4 fresh=mix(mean,c,.45*smoothstep(1.,7.,n)*smoothstep(.25,.9,mean.a));
   colour=mix(fresh,h,ok);deep=vec4(mix(z,od.r,ok*.6),min(n+1.,40.),0.,1.);
  }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),march);quad.frustumCulled=false
 const flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const s={sky:{value:null},deep:{value:null},clip:{value:new T.Vector2()},slope:u.slope,px:w.px}
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:s,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 q;uniform sampler2D sky,deep;uniform vec2 clip,slope,px;
  void main(){
   vec2 uv=q*.5+.5;vec4 c=texture2D(sky,uv)*.4+.15*(texture2D(sky,uv+px*vec2(.6,.2))+texture2D(sky,uv+px*vec2(-.2,.6))+texture2D(sky,uv-px*vec2(.6,.2))+texture2D(sky,uv-px*vec2(-.2,.6)));
   if(c.a<.004)discard;
   float z=${gl1.on&&!gl1.mrt?'clip.y*.6':'max(texture2D(deep,uv).r/length(vec3(q*slope,1.)),clip.x*1.01)'};
   gl_FragDepth=clamp((clip.y*(z-clip.x))/(z*(clip.y-clip.x)),0.,.9999999);
   gl_FragColor=vec4(c.rgb/c.a,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a);
  }`}))
 veil.frustumCulled=false;veil.renderOrder=-1000;scene.add(veil)
 let raw=null,pair=null,turn=0,laid=0,fresh=true,failed=false,level=-1
 const seen={at:V(),frame:new T.Matrix4(),fov:0},size=new T.Vector2(),proj=new T.Matrix4(),inv=new T.Matrix4()
 const target=(a,b,filter)=>new T.WebGLRenderTarget(a,b,{count:2,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:filter,magFilter:filter})
 function release(){raw?.dispose();pair?.forEach(t=>t.dispose());raw=pair=null}
 const drift=new T.Vector2(),table=[[.2,16,1],[.25,20,2],[.3,26,2],[.4,36,3],[.5,46,4],[.62,60,5]],strong=[[.25,20,2],[.3,26,2],[.38,34,3],[.5,46,4],[.62,60,5],[.75,76,6]],phone=[[.2,14,1],[.24,16,1],[.28,20,2],[.32,24,2],[.4,32,3],[.5,40,3]]
 let base=1700
 return {veil,uniforms:u,drift,
  // Clouds ride on the land: about 1.6 km above the plain or the plateau.
  update(cam,time,ground,lamp,lampCol,night,snap){
   veil.visible=!failed
   if(failed)return
   if(r.extensions&&!r.extensions.has('EXT_color_buffer_float')&&!r.extensions.has('EXT_color_buffer_half_float')){failed=true;veil.visible=false;return}
   const [part,steps,taps]=(coarse?phone:device.good?strong:table)[clamp(prefs.level??3,0,5)]
   if(level!==prefs.level){level=prefs.level;march.defines.STEPS=steps;march.defines.TAPS=taps;march.needsUpdate=true;fresh=true}
   r.getDrawingBufferSize(size)
   const W=Math.max(64,Math.round(size.x*part)),H=Math.max(48,Math.round(size.y*part))
   if(!raw||raw.width!==W||raw.height!==H){release();raw=target(W,H,T.LinearFilter);pair=[target(W,H,T.LinearFilter),target(W,H,T.LinearFilter)];fresh=true}
   const want=1450+Math.max(0,ground)*.92;base=snap?want:base+(want-base)*.004
   u.floorTop.value.set(base,base+2150)
   drift.set(time*5.5%sheet,time*2.1%sheet)
   const p=cam.position,wrap=v=>((v%sheet)+sheet)%sheet
   u.eye.value.set(wrap(p.x+drift.x),p.y,wrap(p.z+drift.y))
   cam.updateMatrixWorld();u.frame.value.extractRotation(cam.matrixWorld);const e=cam.projectionMatrix.elements;u.slope.value.set(1/e[0],1/e[5])
   const g=sky.state,z=g.zenith,f=u.floor.value
   u.toLight.value.copy(lamp);u.shine.value.copy(lampCol).multiplyScalar(.4*(1-.3*night))
   u.above.value.set(z[0]*1.15+g.fog[0]*.36+f.x*2,z[1]*1.15+g.fog[1]*.36+f.y*2,z[2]*1.15+g.fog[2]*.36+f.z*2);u.below.value.copy(u.above.value).multiplyScalar(.44).addScaledVector(lampCol,.026*Math.max(0,lamp.y))
   u.seed.value=turn%64
   w.px.value.set(1/W,1/H)
   const far=seen.at.distanceTo(p),cut=fresh||snap||far>900||Math.abs(seen.fov-cam.fov)>6
   if(cut)laid=0;w.keep.value=Math.min(.955,laid/(laid+1))*(1-.75*clamp(u.flash?.value.w*2||0));laid++;w.shift.value.subVectors(p,seen.at);w.back.value.copy(seen.frame)
   const kept=r.getRenderTarget(),clear=r.autoClear,shadow=r.shadowMap.autoUpdate;r.autoClear=true;r.shadowMap.autoUpdate=false
   const [a,b]=turn%2?[pair[0],pair[1]]:[pair[1],pair[0]]
   try{
    quad.material=march;r.setRenderTarget(raw);r.render(quad,flatCam)
    if(turn===0){const gl=r.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){failed=true;veil.visible=false}}
    w.now.value=raw.textures[0];w.nowDeep.value=raw.textures[1];w.old.value=a.textures[0];w.oldDeep.value=a.textures[1]
    if(!failed){quad.material=blend;r.setRenderTarget(b);r.render(quad,flatCam)}
   }finally{r.setRenderTarget(kept);r.autoClear=clear;r.shadowMap.autoUpdate=shadow}
   s.sky.value=b.textures[0];s.deep.value=b.textures[1];s.clip.value.set(cam.near,cam.far)
   seen.at.copy(p);seen.fov=cam.fov;inv.copy(u.frame.value).invert();proj.copy(cam.projectionMatrix);seen.frame.multiplyMatrices(proj,inv);turn++;fresh=false
  }}
}
// The same share of sky, read on the processor for the light on the aircraft.
export function shadeAt(noise,x,z){
 const d=noise.map.image.data,get=(u,v,c)=>{const i=((Math.floor(u*256)%256)+256)%256,j=((Math.floor(v*256)%256)+256)%256;return d[(j*256+i)*4+c]/255}
 const a=get(x/sheet,z/sheet,0),b=get(z/(sheet/4)+.37,x/(sheet/4)+.37,3),t=clamp((a+(b-.5)*.34-(1-cover-.1))/.42);return t*t*(3-2*t)
}
