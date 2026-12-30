import {gl1} from './gl1.js'
import * as T from 'three'
import {rng,tau,pi,clamp,mix,paint} from './geo.js'
import {device} from './kademe.js'
import {day} from './daylight.js'
// Trees are modelled leaf by leaf once, photographed by the game itself from
// four heights, and drawn from those pictures with their own surface
// directions, so that sun, dusk and moonlight fall on them correctly.
export const kinds=8 // 0 oak, 1 beech, 2 Turkish pine, 3 spruce, 4 poplar, 5 cypress, 6 olive, 7 a clump of forest
const views=[4,30,58,86].map(d=>d*pi/180)
function model(kind,rand){
 const pos=[],nor=[],col=[],uv=[],bark=[]
 // A leaf spray: a small card with the direction of the crown surface there.
 function card(x,y,z,n,size,shade,tint,part,droop=0){
  const a=rand()*tau,b=(rand()-.5)*2.4,ux=Math.cos(a),uz=Math.sin(a),vy=Math.cos(b),vx=-Math.sin(b)*uz,vz=Math.sin(b)*ux,g=shade*(.82+.36*rand())
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+(ux*s+vx*t)*size,y+vy*t*size-droop*size*Math.abs(s),z+(uz*s+vz*t)*size])
  for(const i of [0,1,2,0,2,3]){pos.push(...p[i]);nor.push(...n);col.push(tint[0]*g,tint[1]*g,tint[2]*g);uv.push(part*.5+[0,1,1,0][i]*.5,[0,0,1,1][i])}
 }
 function trunk(x,z,x1,z1,y0,y1,r,tone){
  for(let i=0;i<7;i++){
   const a=i/7*tau,b=(i+1)/7*tau,q=(t,y,X,Z,R)=>[X+Math.cos(t)*R,y,Z+Math.sin(t)*R],p=[q(a,y0,x,z,r),q(b,y0,x,z,r),q(b,y1,x1,z1,r*.5),q(a,y1,x1,z1,r*.5)],n=[Math.cos(a),0,Math.sin(a)]
   for(const k of [0,2,1,0,3,2]){pos.push(...p[k]);nor.push(...n);col.push(...tone);uv.push(-1,-1)}
  }
 }
 // A crown lobe: sprays over an ellipsoid, darker inside and underneath.
 function lobe(cx,cy,cz,rx,ry,rz,count,size,tint,mid,part=0){
  for(let i=0;i<count;i++){
   const v=rand()*2-1,a=rand()*tau,s=Math.sqrt(1-v*v),q=.55+.45*Math.cbrt(rand()),n=[s*Math.cos(a),v,s*Math.sin(a)]
   const x=cx+n[0]*rx*q,y=cy+n[1]*ry*q,z=cz+n[2]*rz*q,l=1/Math.hypot(n[0]/rx,n[1]/ry,n[2]/rz),N=[n[0]/rx*l+(x-mid[0])*1.1,n[1]/ry*l+(y-mid[1])*1.1+.12,n[2]/rz*l+(z-mid[2])*1.1],L=Math.hypot(...N)||1
   card(x,y,z,N.map(k=>k/L),size*(.75+.5*rand()),mix(.46,1,clamp((q-.55)/.42))*mix(.7,1,clamp((v+.9)/1.3)),tint,part)
  }
 }
 const oak=[.088,.118,.040],beech=[.092,.140,.042],pine=[.080,.112,.046],spruce=[.046,.076,.042],poplar=[.112,.160,.056],cypress=[.040,.064,.034],olive=[.165,.185,.122],wood=[.13,.10,.075],red=[.20,.115,.07]
 function broad(ox,oz,h,tint,wide,n){
  trunk(ox,oz,ox+.02,oz,0,h*.5,.03*h,wood);const mid=[ox,h*.56,oz]
  lobe(ox,h*.6,oz,wide*.62,h*.3,wide*.62,n*1.6,.036*h,tint,mid)
  for(let i=0;i<8;i++){const a=i/8*tau+rand()*.6,d=wide*(.48+rand()*.18),y=h*(.36+rand()*.36);lobe(ox+Math.cos(a)*d,y,oz+Math.sin(a)*d,wide*(.33+rand()*.12),h*(.15+rand()*.06),wide*(.33+rand()*.12),n*.7,.031*h,tint.map(v=>v*(.88+.24*rand())),mid)}
  for(let i=0;i<4;i++){const a=rand()*tau,d=wide*.3*rand();lobe(ox+Math.cos(a)*d,h*(.8+rand()*.07),oz+Math.sin(a)*d,wide*.33,h*.12,wide*.33,n*.6,.031*h,tint.map(v=>v*(1+.15*rand())),mid)}
 }
 function calabrian(ox,oz,h,n){
  // Red pine of the coast: a bare reddish stem and loose, flat-topped plates.
  trunk(ox,oz,ox+.05*h,oz+.02*h,0,h*.86,.024*h,red);const mid=[ox+.03,h*.6,oz]
  for(let i=0;i<13;i++){const t=i/12,a=i*2.4,y=h*(.34+.58*t),d=h*(.22*(1-t)+.05)*(.8+rand()*.5),w=h*(.17-.05*t);lobe(ox+.03*h+Math.cos(a)*d,y,oz+Math.sin(a)*d,w,h*.062,w,n,.036*h,pine.map(v=>v*(.85+.4*rand())),mid,1)}
 }
 function fir(ox,oz,h,n,tint){
  trunk(ox,oz,ox,oz,0,h*.9,.018*h,wood)
  for(let i=0;i<n;i++){
   const t=rand()**.72,y=h*(.07+.92*(1-t)),tier=(y/h*11)%1,r=h*(.205*t+.008)*(.72+.45*tier),a=rand()*tau,q=.45+.55*Math.sqrt(rand()),c=Math.cos(a),s=Math.sin(a)
   card(ox+c*r*q,y-.03*h*q,oz+s*r*q,[c*.86,.5,s*.86],.028*h*(.7+.6*rand()),mix(.32,1,clamp((q-.45)/.5))*mix(.7,1.08,1-t),tint,1,.7)
  }
 }
 if(kind===0)broad(0,0,1,oak,.4,340);else if(kind===1)broad(0,0,1,beech,.33,380)
 else if(kind===2)calabrian(0,0,1,150);else if(kind===3)fir(0,0,1,2600,spruce)
 else if(kind===4){trunk(0,0,0,0,0,.6,.02,[.2,.19,.16]);for(let i=0;i<15;i++){const t=i/14,w=.1*Math.sin(Math.min(1,t*1.25+.16)*pi*.86)+.028,a=i*2.4;lobe(Math.cos(a)*.03,.13+t*.8,Math.sin(a)*.03,w,.085,w,170,.024,poplar.map(v=>v*(.85+.3*rand())),[0,.5,0])}}
 else if(kind===5){for(let i=0;i<16;i++){const t=i/15,w=.088*Math.sin(Math.min(1,t+.24)*pi*.8)+.016;lobe(0,.05+t*.89,0,w,.07,w,170,.02,cypress.map(v=>v*(.85+.3*rand())),[0,.4,0],1)}}
 else if(kind===6){trunk(-.05,0,-.16,.03,0,.45,.05,wood);trunk(.05,.02,.17,-.03,0,.42,.045,wood);for(let i=0;i<10;i++){const a=i/10*tau,d=i%2?.33:.16;lobe(Math.cos(a)*d,.5+rand()*.24,Math.sin(a)*d,.23,.17,.23,190,.034,olive.map(v=>v*(.85+.3*rand())),[0,.45,0])}}
 else for(let i=0;i<9;i++){const a=i*2.4,d=.05+.125*Math.sqrt(i),h=.52+rand()*.4,x=Math.cos(a)*d,z=Math.sin(a)*d;if(i%3===1)fir(x,z,h,620,spruce.map(v=>v*1.25));else broad(x,z,h*.86,i%2?beech:oak,h*.27,120)}
 const g=new T.BufferGeometry();for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
 return g
}
let shared=null
export function pictures(r,coarse){
 if(shared)return shared
 const cell=coarse?128:device.good?384:256,W=cell*kinds,H=cell*views.length,rand=rng(60112)
 const sprays=paint(256,128,c=>{
  c.fillStyle='#fff'
  for(let i=0;i<46;i++){const x=64+(rand()-.5)*96,y=64+(rand()-.5)*96;if(Math.hypot(x-64,y-64)>54)continue;c.beginPath();c.ellipse(x,y,11+rand()*6,5+rand()*3,rand()*tau,0,tau);c.fill()}
  c.strokeStyle='#fff';for(let i=0;i<120;i++){const x=192+(rand()-.5)*70,y=64+(rand()-.5)*70,a=rand()*tau;c.lineWidth=2.4+rand()*1.6;c.beginPath();c.moveTo(x-Math.cos(a)*18,y-Math.sin(a)*18);c.lineTo(x+Math.cos(a)*18,y+Math.sin(a)*18);c.stroke()}
 },false)
 const make=()=>new T.WebGLRenderTarget(W,H,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,samples:gl1.on?0:4,anisotropy:coarse?1:device.good?8:2})
 const look=make(),lean=make(),scene=new T.Scene(),cam=new T.OrthographicCamera(-.6,.6,.6,-.6,.01,8)
 const shader=new T.ShaderMaterial({uniforms:{leaf:{value:sprays},what:{value:0}},side:T.DoubleSide,vertexColors:true,
  vertexShader:'varying vec3 n,c;varying vec2 q;void main(){n=normal;c=color;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 n,c;varying vec2 q;uniform sampler2D leaf;uniform float what;void main(){if(q.x>-.5&&texture2D(leaf,q).a<.5)discard;gl_FragColor=vec4(what>.5?normalize(n)*.5+.5:sqrt(c),1.);}'})
 const kept=r.getRenderTarget(),colour=new T.Color(),alpha=r.getClearAlpha(),auto=r.autoClear,shadow=r.shadowMap.autoUpdate;r.getClearColor(colour);r.autoClear=false;r.shadowMap.autoUpdate=false
 const mesh=new T.Mesh(new T.BufferGeometry(),shader);mesh.frustumCulled=false;scene.add(mesh)
 // The empty part carries leaf colour with no cover, so edges never turn black.
 const under=new T.ShaderMaterial({uniforms:{what:shader.uniforms.what},depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float what;void main(){gl_FragColor=what>.5?vec4(.5,.86,.62,0.):vec4(.27,.335,.2,0.);}'}),floor=new T.Mesh(new T.PlaneGeometry(2,2),under),blank=new T.Scene();floor.frustumCulled=false;blank.add(floor)
 for(const t of [look,lean]){r.setRenderTarget(t);r.setClearColor(0,0);r.clear(true,true,false);shader.uniforms.what.value=t===lean?1:0;r.render(blank,cam)}
 for(let k=0;k<kinds;k++){
  const g=model(k,rng(400+k*37));mesh.geometry=g
  for(const [j,e] of views.entries()){
   cam.position.set(0,.5+Math.sin(e)*4,Math.cos(e)*4);cam.up.set(0,1,0);cam.lookAt(0,.5,0);cam.updateMatrixWorld()
   for(const t of [look,lean]){t.viewport.set(k*cell,j*cell,cell,cell);r.setRenderTarget(t);shader.uniforms.what.value=t===lean?1:0;r.render(scene,cam)}
  }
  g.dispose()
 }
 for(const t of [look,lean])t.viewport.set(0,0,W,H)
 r.setRenderTarget(null);for(const t of [look,lean]){r.setRenderTarget(t);t.texture.needsUpdate}
 r.setRenderTarget(kept);r.setClearColor(colour,alpha);r.autoClear=auto;r.shadowMap.autoUpdate=shadow;shader.dispose();sprays.dispose()
 return shared={look:look.texture,lean:lean.texture}
}
// Everything a tree needs to stand in the picture. The shader using this sets
// foot (metres, scene space), high, wide, kind, tint, luck (0…1) and calls stand().
export const standCode=`
 uniform vec3 cameraEye;varying vec2 leafUV;varying vec3 leafTint,leafSide;varying float leafRow,leafLuck,leafUp;varying vec3 leafAt;
 void stand(vec3 foot,float high,float wide,float kind,vec3 tint,float luck,vec2 corner){
  vec3 mid=foot+vec3(0.,high*.5,0.),d=cameraPosition-mid;float far=length(d);d/=far;
  vec3 side=normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)),up=cross(d,side);
  vec3 p=mid+(side*corner.x*wide+up*corner.y)*high*1.2;
  float e=asin(clamp(d.y,-1.,1.))*57.29578;
  leafRow=clamp(e<4.?0.:(e-4.)/27.33,0.,3.);
  leafUV=vec2((kind+(luck>.5?corner.x+.5:.5-corner.x))/${kinds}.,corner.y+.5);leafTint=tint;leafSide=vec3(luck>.5?side.x:-side.x,0.,luck>.5?side.z:-side.z);leafLuck=luck;leafUp=corner.y+.5;leafAt=p;
  vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
  #ifdef USE_FOG
   vFogDepth=-mvPosition.z;
  #endif
 }`
export function treeMaterial(pics,vertex,uniforms,coarse,extra={}){
 const m=new T.ShaderMaterial({fog:true,alphaToCoverage:!coarse,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...uniforms,look:{value:pics.look},lean:{value:pics.lean},sunDir:day.uniforms.sunDir,sunLight:day.uniforms.sunLight,skyLight:day.uniforms.skyLight,landLight:day.uniforms.landLight,cloudMap:day.uniforms.cloudMap,cloudShift:day.uniforms.cloudShift},...extra,
  vertexShader:'#include <common>\n#include <fog_pars_vertex>\n'+vertex,
  fragmentShader:`#include <common>
  #include <fog_pars_fragment>
  uniform sampler2D look,lean;uniform vec3 sunDir,sunLight,skyLight,landLight;varying vec2 leafUV;varying vec3 leafTint,leafSide;varying float leafRow,leafLuck,leafUp;varying vec3 leafAt;
  void main(){
   // Between two pictures a fixed grain decides, so there is no double image.
   float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),row=floor(leafRow+grain);
   vec2 uv=vec2(leafUV.x,(min(row,3.)+clamp(leafUV.y,.004,.996))/4.);
   vec4 c=textureGrad(look,uv,dFdx(leafUV)*vec2(1.,.25),dFdy(leafUV)*vec2(1.,.25));
   // Keep the crown as full in the small pictures as in the large one.
   vec2 texel=leafUV*vec2(textureSize(look,0))*vec2(1.,.25);float small=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))+1e-6));
   float a=c.a*(1.+small*.3);
   #ifdef ALPHA_TO_COVERAGE
    a=clamp((a-.5)/max(fwidth(a),.001)+.5,0.,1.);if(a<.02)discard;
   #else
    if(a<.5)discard;a=1.;
   #endif
   vec3 n=textureGrad(lean,uv,dFdx(leafUV)*vec2(1.,.25),dFdy(leafUV)*vec2(1.,.25)).xyz*2.-1.;
   // The picture's own axes, turned to where the tree is seen from.
   vec3 back=vec3(-leafSide.z,0.,leafSide.x);if(leafLuck<=.5)back=-back;
   n=normalize(leafSide*n.x+vec3(0.,n.y,0.)+back*n.z+1e-4);
   vec3 eye=normalize(cameraPosition-leafAt);
   vec3 albedo=c.rgb*c.rgb*leafTint;
   float sun=dot(n,sunDir),lit=clamp(sun*.75+.25,0.,1.);lit*=lit;
   // Leaves glow when the sun is behind them.
   float through=pow(max(0.,-dot(eye,sunDir)),3.)*.55*(.4+.6*max(0.,-sun+.5));
   vec3 light=sunLight*(lit+through*vec3(1.25,1.35,.5))+mix(landLight,skyLight,n.y*.5+.5)*(.55+.45*leafUp);
   gl_FragColor=vec4(albedo*light*${(1/pi).toFixed(5)},a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`})
 return m
}
