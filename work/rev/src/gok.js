import * as T from 'three'
import {V,rad,tau,clamp,mix,rng} from './geo.js'
import {W,H,survey,sunlight,ray,haze} from './atmosfer.js'
import {stars,galaxy} from './yildiz.js'
// The sky without a photograph: air, sun, moon and stars are calculated.
const half=T.DataUtils.toHalfFloat
export const skyCode=`
 uniform sampler2D airMap,hazeMap;uniform vec3 sun;uniform float gain;
 vec2 skySpot(vec3 d){
  float e=asin(clamp(d.y,-1.,1.))/1.5707963,flat2=max(1e-5,dot(d.xz,d.xz)*max(1e-5,dot(sun.xz,sun.xz)));
  float az=acos(clamp(dot(d.xz,sun.xz)*inversesqrt(flat2),-1.,1.));
  return vec2(sqrt(az/3.14159265),.5+.5*sign(e)*sqrt(abs(e)));
 }
 float hazePhase(float c){return .0448*(1.+c*c)/pow(max(1e-4,1.6241-1.58*c),1.5);}
 // The film shoulder would bleach the glow of a low sun; hold it back in hue.
 vec3 clearSky(vec3 d){vec2 q=skySpot(d);float c=dot(d,sun);vec3 v=(texture2D(airMap,q).rgb+texture2D(hazeMap,q).rgb*hazePhase(c))*gain;return v/(1.+.62*max(0.,max(v.r,max(v.g,v.b))-.5));}
`
// What the renderer's film curve makes of a colour; fog is mixed after it.
export function film(c,out,exposure=1.02){
 const e=exposure/.6,r=c[0]*e,g=c[1]*e,b=c[2]*e,q=[.59719*r+.35458*g+.04823*b,.076*r+.90834*g+.01566*b,.0284*r+.13383*g+.83777*b].map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081))
 return out.setRGB(clamp(1.60475*q[0]-.53108*q[1]-.07367*q[2]),clamp(-.10208*q[0]+1.10813*q[1]-.00605*q[2]),clamp(-.00327*q[0]-.07276*q[1]+1.07602*q[2]))
}
// The face of the moon: the dark seas and bright ray craters at their true
// longitudes and latitudes.
function lunar(n){
 const rand=rng(2402),d=new Uint8Array(n*n*4)
 const seas=[[-18,33,19],[-8,38,10],[18,28,11],[31,9,12],[25,18,7],[59,17,7.5],[51,-8,10],[34,-15,6.5],[-17,-21,11],[-39,-24,7],[-56,18,17],[-47,4,13],[-45,40,10],[-62,30,8],[0,57,6],[-24,57,6],[24,56,6],[-23,-10,8],[4,13,5],[-32,-8,9]]
 const rays=[[-11,-43,2.2,24],[-20,10,2.4,12],[-38,8,1.4,8],[-47,24,1.6,9],[61,-9,1.6,7],[16,-11,1.2,5]],pits=Array.from({length:150},()=>[(rand()-.5)*170,-15-rand()*70+(rand()<.3?85:0),.7+rand()**2*3.4])
 const vec=(lon,lat)=>[Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad),Math.cos(lat*rad)*Math.cos(lon*rad)],near=a=>Math.cos(Math.min(179,a)*rad),S=seas.map(([a,b,r])=>[...vec(a,b),r,near(r*1.42+3.9)]),Q=rays.map(([a,b,r,l])=>[...vec(a,b),r,l,near(l*1.6)]),P=pits.map(([a,b,r])=>[...vec(a,b),r,near(r*1.3)])
 const g=Array.from({length:1024},rand),noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,at=(i,j)=>g[((j&31)*32+(i&31))];return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/n*2-1,y=(j+.5)/n*2-1,q=x*x+y*y,z=Math.sqrt(Math.max(0,1-q)),k=(j*n+i)*4;let v=.86+.1*(noise(x*17+40,y*17+40)-.5)+.08*(noise(x*41+9,y*41+9)-.5),dark=0
  const wob=(noise(x*9+20,y*9+20)-.5)*9+(noise(x*23+3,y*23+3)-.5)*5
  for(const s of S){const c=x*s[0]+y*s[1]+z*s[2];if(c<s[4])continue;const a=Math.acos(Math.min(1,c))/rad+wob*.55;dark=Math.max(dark,1-clamp((a-s[3]*.8)/(s[3]*.62)))}
  v-=dark*(.36+.08*(noise(x*13+60,y*13)-.5))
  for(const s of P){const c=x*s[0]+y*s[1]+z*s[2];if(c<s[4])continue;const a=Math.acos(Math.min(1,c))/rad/s[3];if(a<1.3)v+=a<.8?-.07:.08*(1.3-a)}
  for(const s of Q){const c=x*s[0]+y*s[1]+z*s[2];if(c<s[5])continue;const a=Math.acos(clamp(c,-1,1))/rad;if(a<s[4]*1.6){const t=Math.atan2(y-s[1],x-s[0]);v+=(a<s[3]?.16:.13*Math.max(0,1-a/(s[4]*1.6))*(.35+.65*Math.max(0,Math.sin(t*7+s[4]))**2))}}
  d[k]=d[k+1]=d[k+2]=255*clamp(v);d[k+3]=255
 }
 const m=new T.DataTexture(d,n,n);m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.needsUpdate=true;return m
}
const table=()=>{const t=new T.DataTexture(new Uint16Array(W*H*4),W,H,T.RGBAFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;return t}
export function heavens(scene,r,noise,coarse){
 const u={airMap:{value:table()},hazeMap:{value:table()},sun:{value:V(0,1,0)},gain:{value:1},moon:{value:V(0,1,0)},mist:{value:V()},moonUp:{value:V(0,1,0)},moonMap:{value:lunar(coarse?192:384)},moonlight:{value:0},
  disc:{value:V()},night:{value:0},floor:{value:V()},spin:{value:new T.Matrix3()},map2:{value:noise},drift:{value:new T.Vector2()},high:{value:1},glowUp:{value:V()},pixel:{value:1},sunCol:{value:V()},eyeY:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(92000,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;
  uniform vec3 mist,moon,moonUp,disc,floor,glowUp,sunCol;uniform sampler2D moonMap,map2;uniform float moonlight,night,high,eyeY;uniform mat3 spin;uniform vec2 drift;
  ${skyCode}
// Four readings that make a curve through the texels: no corners when it is magnified.
  vec4 veil(vec2 p){vec2 f=fract(p*256.),c=(f*(f-1.)+.5)/256.,a=p-c,b=p+c;return .25*(texture2D(map2,a)+texture2D(map2,b)+texture2D(map2,vec2(a.x,b.y))+texture2D(map2,vec2(b.x,a.y)));}
  void main(){
   vec3 d=normalize(dir);
   // Beyond the last piece of land the haze simply goes on downwards.
   // The table itself turns dark there, so the last bright row is kept.
   float dip=sqrt(2.*eyeY/6371000.);
   vec3 c=clearSky(normalize(vec3(d.x,max(d.y,.014-.004*smoothstep(0.,-dip-.01,d.y)),d.z)));
   c=mix(c,mist,.9*(1.-smoothstep(-dip,.012,d.y)));
   float l=dot(d,sun);
   // Night air: a faint glow, brighter low down, and the lights of towns.
   float low=exp(-max(0.,d.y)*5.);
   vec3 dark=floor*(.62+.75*low)+glowUp*exp(-max(0.,d.y)*9.)*(1.-.4*low);
   if(night>.01&&d.y>-.03){
    vec3 v=d*spin;float b=dot(v,vec3(${galaxy.pole.map(x=>x.toFixed(5))})),along=dot(v,vec3(${galaxy.middle.map(x=>x.toFixed(5))}));
    vec2 q=vec2(atan(v.y,v.x)*.32,v.z*.55);
    float patchy=texture2D(map2,q).a*.6+texture2D(map2,q*2.7+.3).a*.4,core=.5+.5*along;
    float band=exp(-b*b*(26.-15.*core*core))*(.45+1.1*core*core)*(.35+1.3*patchy);
    band*=1.-.72*exp(-pow((b+.03*(patchy-.5))*24.,2.))*smoothstep(-.2,.6,along)*smoothstep(.3,.62,texture2D(map2,q*1.6+.61).a);
    dark+=band*vec3(.021,.0205,.0235)*night*(1.-.45*moonlight)*smoothstep(0.,.22,d.y);
   }
   c+=dark;
   // The moon: a lit ball, so its phase follows from where the sun is.
   float m=dot(d,moon);
   if(m>.9){
    vec3 side=normalize(cross(moonUp,moon)),top=cross(moon,side);
    vec2 p=vec2(-dot(d,side),dot(d,top))/${(.40*rad).toFixed(6)};float q=dot(p,p),aa=fwidth(q)+.02;
    c+=vec3(.62,.7,.9)*moonlight*(.02*pow(max(0.,m),220.)+.10*pow(max(0.,m),3200.))*night;
    if(q<1.1){
     vec3 n=-side*p.x+top*p.y-moon*sqrt(max(0.,1.-q));
     float seen=smoothstep(-.02,.16,dot(n,sun)),face=texture2D(moonMap,p*.5+.5).r;
     float inside=1.-smoothstep(1.-aa,1.,q);
     vec3 tint=mix(vec3(1.,.62,.36),vec3(1.,.97,.9),smoothstep(.02,.32,moon.y));
     c=mix(c,c*(1.-.9*night)+tint*face*face*(.012*night+seen*mix(.34,1.12,night)),inside*smoothstep(-.02,.01,d.y));
    }
   }
   // Fine high ice cloud, lit from below long after the ground is dark.
   if(d.y>.012&&high>.01&&eyeY<10800.){
    float far=(11000.-eyeY)/(d.y+.035);vec2 q=(d.xz*far+drift)/64000.;
    // Bent by two sizes of swirl first, so no streak ends in a corner.
    vec2 bend=(veil(q*.9+.4).rb-.5)*.075+(veil(vec2(q.y,-q.x)*2.7+.13).br-.5)*.011;q+=bend;
    vec4 w=veil(q*1.35),w2=veil(q*3.9+.21);
    // Combed by the wind: long thin fibres inside soft-edged veils.
    vec2 comb=vec2(q.x*.82+q.y*.57,q.y*.82-q.x*.57);
    float fibre=veil(comb*vec2(1.7,8.)).a*.7+w2.a*.3;
    float ice=pow(smoothstep(.36,1.42,w.b*.8+w2.b*.3+(fibre-.5)*.26),1.7)*(.62+.6*fibre)*smoothstep(.02,.2,d.y)*high;
    vec3 shine=sunCol*(.17+.55*min(1.,hazePhase(l)*4.))+clearSky(vec3(d.x,abs(d.y)*.4+.05,d.z))*.9+floor*2.;
    c=mix(c,shine,min(.42,ice*.62));
   }
   // Sun with a darker rim, flattened a little when it touches the horizon.
   float away=acos(clamp(l,-1.,1.))/${(.29*rad).toFixed(6)};
   if(away<4.){float rim=sqrt(max(0.,1.-min(1.,away*away)));c+=disc*(.35+.65*rim)*(1.-smoothstep(.94,1.03,away));}
   c+=disc*(.0042*pow(max(0.,l),1500.)+.0005*pow(max(0.,l),120.));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}))
 dome.renderOrder=100;dome.frustumCulled=false
 const {at,look}=stars(rng(77),coarse?1300:3200),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('look',new T.BufferAttribute(look,4))
 const lights=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 look;uniform mat3 spin;uniform float night,pixel,moonlight;varying vec3 c;
  void main(){
   vec3 d=spin*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(d*91000.,1.);
   float flux=pow(10.,-.4*(look.a-1.)),air=smoothstep(.0,.3,d.y),seen=night*night*mix(.12,1.,air)*(1.-.45*moonlight*smoothstep(3.,5.5,look.a));
   // A brighter star is mostly a larger spot, as on film.
   float size=clamp(1.5+1.55*pow(flux,.36),1.7,5.6)*pixel;gl_PointSize=size;
   c=look.rgb*mix(vec3(1.25,.8,.5),vec3(1.),air)*seen*clamp(.3+1.25*pow(flux,.45),0.,2.2);
   if(seen<.01||d.y<-.02)gl_Position=vec4(2.,2.,2.,1.);
  }`,
  fragmentShader:'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(smoothstep(1.,.15,r)),1.);}'}))
 lights.frustumCulled=false;lights.renderOrder=-3000
 const root=new T.Group();root.add(dome,lights);scene.add(root)
 // Reflections come from the same tables, with some white of the clouds.
 const EW=coarse?64:128,EH=EW/2,env=new T.DataTexture(new Uint16Array(EW*EH*4),EW,EH,T.RGBAFormat,T.HalfFloatType);env.mapping=T.EquirectangularReflectionMapping;env.magFilter=env.minFilter=T.LinearFilter
 scene.environment=env
 const air=new Float32Array(W*H*4),mie=new Float32Array(W*H*4),out=new Float32Array(6),light=[0,0,0]
 const state={gain:1,fog:[0,0,0],zenith:[0,0,0],sunlight:[0,0,0],shine:1,horizon:[0,0,0]}
 let job=null,due=null,drawn=null,mirrored=null
 // One brightness for the whole sky decides how far the eye opens.
 function measure(h,s){
  let sum=0;const take=(el,az,w)=>{ray(h,Math.sin(el),az,s,out);const c=Math.sin(el)*s+Math.cos(el)*Math.sqrt(Math.max(0,1-s*s))*Math.cos(az),p=haze(c);const v=[0,1,2].map(k=>(out[k]+out[k+3]*p)*3.7);sum+=w*(v[0]*.21+v[1]*.71+v[2]*.08);return v}
  const z=take(1.45,1.57,.55),a=take(.035,1.57,.18),b=take(.035,2.7,.12),c=take(.09,.35,.15);return {sum,z,a,b,c}
 }
 const day0=measure(300,.86).sum
 function finish(q){
  const {h,s}=q,m=measure(h,s),gain=2.15*Math.min(34,Math.max(1,(day0/Math.max(1e-9,m.sum)))**.68),A=u.airMap.value.image.data,M=u.hazeMap.value.image.data
  for(let i=0;i<A.length;i++){const e=i%4===3;A[i]=e?half(1):half(Math.min(900,air[i]*3.7));M[i]=e?half(1):half(Math.min(900,mie[i]*3.7))}
  u.airMap.value.needsUpdate=u.hazeMap.value.needsUpdate=true
  state.gain=gain;state.shine=Math.min(2.1,(day0/Math.max(1e-9,m.sum))**.34);state.fog=m.a.map((v,k)=>(v*.62+m.b[k]*.38)*gain);state.zenith=m.z.map(v=>v*gain);drawn=q
 }
 function reflect(){
  // Equirectangular picture of the sky above and the land below.
  const s=u.sun.value,A=air,M=mie,d=env.image.data,az0=Math.atan2(s.z,s.x),g=state.gain,fl=u.floor.value.toArray(),lum=state.sunlight[0]*.3+state.sunlight[1]*.6+state.sunlight[2]*.1
  for(let j=0;j<EH;j++){
   const el=((j+.5)/EH-.5)*Math.PI,up=Math.sin(el),e=Math.max(.02,el)/(Math.PI/2),row=clamp((.5+.5*Math.sqrt(e))*H-.5,0,H-1.01),r0=Math.floor(row),f=row-r0
   for(let i=0;i<EW;i++){
    const a=((i+.5)/EW-.5)*tau,rel=Math.abs(((a-az0+Math.PI*3)%tau)-Math.PI),col=clamp(Math.sqrt(rel/Math.PI)*W-.5,0,W-1.01),c0=Math.floor(col),w=col-c0,q=(r0*W+c0)*4,k=(j*EW+i)*4,cosA=Math.cos(el)*Math.sqrt(Math.max(0,1-s.y*s.y))*Math.cos(rel)+up*s.y,p=haze(cosA)*.6
    for(let c=0;c<3;c++){
     const get=(t,o)=>t[q+o+c]*(1-w)+t[q+o+c+4]*w,v=((get(A,0)+get(M,0)*p)*(1-f)+(get(A,W*4)+get(M,W*4)*p)*f)*3.7*g+fl[c]
     const cloud=(state.sunlight[c]*.2+state.zenith[c]*.5)*Math.min(1,Math.max(0,el)*3),land=[.17,.16,.115][c]*(state.sunlight[c]*Math.max(.05,s.y)/Math.PI+state.zenith[c]*.9)+fl[c]*.4
     d[k+c]=half(Math.min(400,up<0?mix(v,land,clamp(-el*7)):v*.76+cloud*.24))
    }
    d[k+3]=half(1)
   }
  }
  env.needsUpdate=true;env.needsPMREMUpdate=true;mirrored={s:s.y,az:az0,n:u.night.value}
 }
 return {u,state,root,at:sunlight,
  update(cam,s,night){
   u.sun.value.copy(s);u.night.value=night;u.eyeY.value=Math.max(0,cam.position.y);u.pixel.value=Math.max(.8,r.getPixelRatio?.()||1)*clamp(42/cam.fov,.8,1.7)
   const h=clamp(cam.position.y,20,16000),want={h,s:s.y}
   // Flying up or a moving sun ask for a new table; it grows over some frames.
   const stale=q=>!q||Math.abs(q.s-want.s)>(want.s<.3?.0016:.004)||Math.abs(q.h-want.h)>120+want.h*.06
   const jump=!drawn||Math.abs(drawn.s-want.s)>.03||Math.abs(drawn.h-want.h)>1800
   if(jump){for(const _ of survey(h,s.y,air,mie));job=null;finish(want)}
   else if(!job&&stale(drawn)){due=want;job=survey(h,s.y,air,mie)}
   if(job)for(let k=0;k<(coarse?2:4);k++)if(job.next().done){job=null;finish(due);break}
   u.gain.value=jump?state.gain:u.gain.value+(state.gain-u.gain.value)*.12
   sunlight(h,s.y,light);for(let k=0;k<3;k++)state.sunlight[k]=light[k]*3.7*state.shine
   sunlight(3200,s.y,light);{const g=light[0]*.3+light[1]*.6+light[2]*.1;u.sunCol.value.set(...light.map(v=>mix(v,g,.16))).multiplyScalar(3.7*state.shine)}
   u.mist.value.set(...state.fog)
   u.disc.value.set(...state.sunlight).multiplyScalar(20)
   root.position.copy(cam.position)
   const az=Math.atan2(s.z,s.x)
   if(!mirrored||jump||Math.abs(mirrored.s-s.y)>.035||Math.abs(Math.sin(mirrored.az-az))>.12||Math.abs(mirrored.n-night)>.12)reflect()
  }}
}
