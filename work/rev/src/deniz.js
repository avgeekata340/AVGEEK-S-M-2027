import {deckAt} from './airports.js'
import * as T from 'three'
import {clamp} from './geo.js'

// The sea: running waves with foam on their crests, the sky, clouds and sun in
// the water, a true mirror image of a low aircraft, and the spray and the white
// wake that its pressure and exhaust tear out of the surface.
export const seaUniforms={mirrorMap:{value:null},mirrorAt:{value:new T.Matrix4()},mirrorOn:{value:0},craft:{value:new T.Vector4(0,0,0,1)},churn:{value:new T.Vector4()}}
// Three sheets of real wind waves, drawn anew every frame: each holds dozens of
// wave trains whose sizes, headings and speeds follow the spectrum of the sea.
// Red and green: slope (east, north). Blue: height in metres. Alpha: the squared
// slope, so that far water still knows how rough it is when the waves melt away.
// The sizes divide the 100 km step of the map anchor, so nothing ever jumps.
const sheets=[{size:250,low:3,high:30,rough:.082,long:62},{size:100000/1880,low:5,high:33,rough:.108},{size:100000/8700,low:6,high:42,rough:.112}]
for(let i=0;i<3;i++)seaUniforms['swell'+i]={value:null}
export const seaCode=(rich,cloudBase='1900.')=>`
uniform sampler2D mirrorMap,swell0,swell1,swell2;uniform mat4 mirrorAt;uniform float mirrorOn;uniform vec4 craft,churn;uniform vec3 sunDir,sunLight,skyLight;
vec3 seaSky(vec3 R,vec2 at){
 float y=max(R.y,.015);vec3 c=mix(skyLight*vec3(.46,.52,.58),skyLight*vec3(.12,.195,.34),smoothstep(0.,.55,y));
 vec2 above=at+R.xz*vec2(1.,-1.)/max(y,.12)*${cloudBase};
 float cloud=cloudiness(vec2(above.x,-above.y)+cloudShift.xy-sunDir.xz/max(.14,sunDir.y)*2100.);
 return mix(c,skyLight*.55+sunLight*.06,cloud*.6*smoothstep(.015,.2,y));
}`
// Runs where the ground's normal is known; 'wet' is the share of water.
export const seaShade=(rich)=>`
 if(wet>.02){
  vec3 Vw=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);vec2 lean=vec2(Vw.x,-Vw.z)/max(Vw.y,.16);
  // Wind falls in gusts: rough dark fields beside smooth bright lanes.
  float gust=mix(.68,1.22,smoothstep(.25,.75,patches(plan/410.+flow*.006)*.6+patches(plan.yx/1370.+4.)*.4)),open1=mix(.38,1.,sea)*smoothstep(.15,.9,wet)*gust;
  vec2 ps=plan;
  ${rich?'if(range<900.){ps+=lean*texture2D(swell0,ps/250.).b*open1;ps+=lean*(texture2D(swell0,ps/250.).b*.5+texture2D(swell1,ps*.0188).b)*open1;}':''}
  vec4 s0=texture2D(swell0,ps/250.),s1=texture2D(swell1,ps*.0188),s2=${rich?'texture2D(swell2,ps*.087)':'vec4(0.,0.,0.,.0125)'};
  // Far away the sheets would show their repeats; there only the roughness stays.
  float calm=1.-smoothstep(1800.,7000.,range);s0.rgb*=calm;s1.rgb*=calm;
  vec2 slopeW=(s0.rg+s1.rg+s2.rg)*open1;
  if(soak.y>.02&&range<140.)slopeW+=rings(ps*1.5)*soak.y*.5*(1.-smoothstep(30.,140.,range));
  // What is too fine for a pixel stays as roughness.
  float rest=(max(s0.a-dot(s0.rg,s0.rg),0.)+max(s1.a-dot(s1.rg,s1.rg),0.)+max(s2.a-dot(s2.rg,s2.rg),0.))*open1*open1+.0016+.004*soak.y,sig=sqrt(rest);
  float high=(s0.b*1.5+s1.b*2.6)*open1,froth=patches(ps*1.3+s2.rg*3.)*.5+patches(ps*4.7+s2.rg*4.)*.3+patches(ps*.31)*.2;
  vec2 rel=plan-craft.xy,head=craft.zw;float back=-dot(rel,head),side=dot(rel,vec2(head.y,-head.x)),white=0.;
  if(churn.x>.003){
   // Torn water behind a low aircraft: a ragged, fading streak.
   float wide1=1.4+max(back,0.)*.06,tail=smoothstep(-2.,14.,back)*exp(-max(back,0.)/(45.+150.*churn.y))*churn.x;
   float rows=exp(-pow((abs(side)-wide1+(froth-.5)*2.4)/(.9+max(back,0.)*.035),2.))+.4*exp(-side*side/(wide1*wide1*.7));
   float lace=patches(ps*vec2(9.7)+s2.rg*5.)*.55+patches(ps*21.)*.45;lace=mix(lace,.5,smoothstep(.03,.14,max(df.x,df.y)));white=clamp(tail*rows*(.75*smoothstep(.47,.72,froth+.1*tail+.12*high)*(.35+.9*lace)+.16*lace),0.,.62);rest+=.03*tail*rows;
   float r1=length(rel);
   white=max(white,churn.z*smoothstep(.42,.75,froth+.12*sin(r1*.55-flow*7.+froth*5.))*smoothstep(3.,8.,r1)*(1.-smoothstep(13.,30.,r1))*.8);
  }
  vec3 Nw=normalize(vec3(-slopeW.x,1.,slopeW.y));
  float nv=max(dot(Nw,Vw),.03),F=.02+.98*pow(1.-nv,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
  // Of all the unseen facets, those that lean towards the eye are seen most.
  vec3 R=reflect(-Vw,normalize(Nw+vec3(Vw.x,0.,Vw.z)*sig*.9*(1.-nv)));R.y=abs(R.y)+.05*sig;R=normalize(R);
  // Foam only on the steepest crests of the gusts, thinning out behind them.
  float caps=sea*smoothstep(.95,1.75,high*gust)*smoothstep(.46,.66,froth)*.75*(1.-smoothstep(700.,3500.,range));
  float surf=smoothstep(.1,.45,wet)*(1.-smoothstep(.7,.995,wet))*sea*smoothstep(.35,.95,sin(wet*17.+flow*.6+froth*4.)*.5+.5)*(1.-smoothstep(1200.,5000.,range))*smoothstep(.35,.62,mix(froth,patches(plan/19.+flow*.04)*.8+.1,smoothstep(200.,900.,range)))*.7;
  white=max(white,max(caps,surf));
  // Heavy drops throw up small white crowns.
  if(soak.y>.02&&range<90.){vec2 c1=ps*2.2,i1=floor(c1);float r1=speck(i1+floor(soak.z*7.+speck(i1)*9.));white=max(white,step(.9,r1)*(1.-smoothstep(.1,.2,length(fract(c1)-.5)))*soak.y*.5*(1.-smoothstep(25.,90.,range)));}
  vec3 mirror1=seaSky(R,wide);float seen=F;
  if(soak.w>.01){mirror1=mix(mirror1,vec3(dot(mirror1,vec3(.3,.5,.2)))*vec3(.8,.92,1.),.85*soak.w)*(1.-.3*soak.w);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.25,.5,.25)))*vec3(.72,1.02,1.1),.75*soak.w*wet);}
  // Deep water is dark; light glows green only through the thin tops of waves.
  float deep1=smoothstep(.55,1.,wet);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.62,vec3(.010,.042,.062),.5*sea),deep1);
  diffuseColor.rgb+=wet*vec3(.0,.022,.02)*clamp(high*.8,0.,1.)*sea*daylight*(1.-smoothstep(300.,2500.,range));
  if(mirrorOn>.01&&range<700.){
   vec3 P=vec3(plan.x,heightM,-plan.y);vec4 image=vec4(0.);
   for(int k=0;k<${rich?5:3};k++){float far1=.8+1.5*float(k);vec4 q=mirrorAt*vec4(P+vec3(slopeW.x,-.1*float(k),-slopeW.y)*far1*.62,1.);vec2 at=q.xy/q.w;if(q.w>0.&&at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)image+=texture2D(mirrorMap,at);}
   image/=${rich?'5.':'3.'};float a=clamp(image.a,0.,1.)*mirrorOn;mirror1=mix(mirror1,image.rgb/max(image.a,.001),a);seen=mix(F,max(F,.5),a);
   diffuseColor.rgb*=1.-.6*a;
  }
  // The sun in thousands of facets: sharp sparks close by, a broad path far off.
  vec3 H=normalize(Vw+sunDir);float nh=max(dot(Nw,H),.05),n2=nh*nh,spark=max(rest,.0035);
  float glint=exp(-(1.-n2)/(n2*spark))/(3.1416*spark*n2*n2)*(.02+.98*pow(1.-max(dot(H,Vw),0.),5.))/(4.*max(nv,.12));
  float shadeC=1.-cloudShift.w*cloudiness(vec2(wide.x,-wide.y)+cloudShift.xy);
  totalEmissiveRadiance+=wet*(1.-white)*(mirror1*seen*(1.-.55*night)+sunLight*min(glint*max(sunDir.y,.05)*1.1,9.)*shadeC*(1.-.5*night));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.71,.72),clamp(white,0.,1.)*wet);
  normal=normalize(mix(normal,normalize((viewMatrix*vec4(Nw,0.)).xyz),wet));
 }`

// Draws the sheets. The phases are worked out here, so they stay exact for hours.
function swells(r,mobile){
 let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 const count=mobile?26:44,wind=.45,n=mobile?128:256
 const scene=new T.Scene(),cam=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad)
 const list=sheets.slice(0,mobile?2:3).map((s,i)=>{
  const waves=[],used=new Set();let sum=0,guard=0
  while(waves.length<count&&guard++<4000){
   const k=s.low*Math.pow(s.high/s.low,(waves.length+rnd())/count),turn=(rnd()+rnd()+rnd()-1.5)*(i?1.5:.85),x=Math.round(k*Math.cos(wind+turn)),y=Math.round(k*Math.sin(wind+turn)),key=x+','+y
   if(!x&&!y||used.has(key))continue
   used.add(key);const q=Math.hypot(x,y),l=s.size/q,a=(.6+.8*rnd())*(s.long?Math.exp(-.6*(l/s.long)**4)*Math.min(1.25,(l/12)**.25):1)
   waves.push({x,y,q,a,w:Math.sqrt(9.81*2*Math.PI/l),p:rnd()*6.283});sum+=a*a/2
  }
  const scale=s.rough/Math.sqrt(sum),rt=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:false,anisotropy:mobile?2:8})
  seaUniforms['swell'+i].value=rt.texture
  const wave=waves.map(o=>new T.Vector4(o.x*2*Math.PI,o.y*2*Math.PI,0,o.a*scale)),m=new T.ShaderMaterial({uniforms:{wave:{value:wave}},depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending,
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
   // Crests are narrower than troughs, as in wind waves.
   fragmentShader:`precision highp float;varying vec2 q;uniform vec4 wave[${waves.length}];void main(){vec2 s=vec2(0.);float h=0.;
    for(int i=0;i<${waves.length};i++){vec4 w=wave[i];float a=dot(w.xy,q)-w.z,sn=sin(a),k=length(w.xy),e=exp(.55*(sn-.28));s+=w.xy/k*cos(a)*e*w.w;h+=(e-1.)/.55*w.w/k;}
    gl_FragColor=vec4(s,h*${s.size.toFixed(4)},dot(s,s));}`})
  return {waves,wave,m,rt}
 })
 return time=>{
  const was=r.getRenderTarget(),auto=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false
  for(const s of list){s.waves.forEach((o,i)=>{s.wave[i].z=(time*o.w+o.p)%(2*Math.PI)});quad.material=s.m;r.setRenderTarget(s.rt);r.render(scene,cam)}
  r.setRenderTarget(was);r.shadowMap.autoUpdate=auto
 }
}

const LAYER=9
export function water({scene,r,t,cam,mobile}){
 const u=seaUniforms,eye=new T.PerspectiveCamera(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
 const roll=swells(r,mobile);let rt,lights,drawn=false,near=true,looked=-9,odd=0
 // Is there water within sight? Checked now and then, not in every frame.
 function shore(p){for(const d of [0,400,1500,4000,9000,18000])for(let i=0;i<(d?8:1);i++)if((t.coverAt(p.x+Math.cos(i*.785)*d,p.z+Math.sin(i*.785)*d)>>4&3)>=1)return true;return false}
 const pos=new T.Vector3(),look=new T.Vector3(),turn=new T.Quaternion(),clear=new T.Color(),size=new T.Vector2()
 // Spray: soft puffs of mist and a few heavy drops.
 const MAX=mobile?150:460,at=new Float32Array(MAX*3),info=new Float32Array(MAX*3),pool=Array.from({length:MAX},()=>({p:new T.Vector3(),v:new T.Vector3(),age:1,life:0,size:1,dense:0,seed:0,floor:0}))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));g.setAttribute('info',new T.BufferAttribute(info,3).setUsage(T.DynamicDrawUsage))
 const pu={uScale:{value:500},uLight:{value:1}}
 const mist=new T.Points(g,new T.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 info;varying float a,s;uniform float uScale;void main(){a=info.y;s=info.z;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(info.x*uScale/max(1.,-mv.z),320.);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform float uLight;varying float a,s;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
   void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.,m=n(c*4.+s*17.)*.6+n(c*11.+s*31.)*.4,k=a*(1.-smoothstep(.1,.95,d+.7*(m-.4)))*(.35+1.1*m);if(k<.006)discard;
    gl_FragColor=vec4(vec3(.90,.94,.97)*(.74+.34*(.5-c.y)*m+.14*m)*uLight,k*.8);}`}))
 mist.frustumCulled=false;mist.renderOrder=4;mist.visible=false;scene.add(mist)
 mist.onBeforeRender=(q,_,c)=>{q.getDrawingBufferSize(size);pu.uScale.value=c.projectionMatrix.elements[5]*size.y*.5}
 let next=0,due=0,power=0,hover=0,wetAt=false,checked=-1
 const rnd=()=>Math.random()-.5
 function throwUp(f,h,sx,sz,ring){
  const o=pool[next++%MAX],drop=Math.random()<.22
  if(ring){const a=Math.random()*6.283,d=5+Math.random()*9;o.p.set(f.pos.x+Math.cos(a)*d,h+.2,f.pos.z+Math.sin(a)*d);o.v.set(Math.cos(a)*(9+Math.random()*9),2+Math.random()*4,Math.sin(a)*(9+Math.random()*9))}
  else{
   const back=5+Math.random()*24,s=Math.random()<.5?-1:1,w=.6+back*.085+Math.random()*1.4
   o.p.set(f.pos.x-sx*back-sz*s*w,h+.1,f.pos.z-sz*back+sx*s*w)
   const push=.12+.16*Math.random(),out=s*(2+4*Math.random())
   o.v.set(f.vel.x*push-sz*out,(drop?10:7)+Math.random()*10*power,f.vel.z*push+sx*out)
  }
  o.age=0;o.life=drop?1.8:1.6+Math.random()*1.5;o.size=drop?.4:1.3+Math.random()*1.7;o.grow=drop?.5:4.8+4*Math.random();o.dense=drop?.85:.5+.25*Math.random();o.seed=Math.random();o.floor=h
 }
 return {
  update(f,dt,light){
   if(Math.abs(f.time-looked)>2){looked=f.time;near=!f.training&&shore(f.pos)}
   if(!drawn||near&&(!mobile||++odd%2)){drawn=true;roll(f.time)}
   const now=Math.floor(f.time*6);if(now!==checked){checked=now;wetAt=!f.training&&deckAt(f.pos)===null&&(t.coverAt(f.pos.x,f.pos.z)>>4&3)>=2}
   const speed=Math.hypot(f.vel.x,f.vel.z),low=wetAt&&!f.onGround&&!f.crash?clamp((24-f.agl)/19):0
   const p=low*clamp((speed-55)/75),q=wetAt&&!f.onGround?clamp((30-f.agl)/22)*clamp((38-speed)/20):0
   power+=(p-power)*Math.min(1,dt*5);hover+=(q-hover)*Math.min(1,dt*3)
   const sx=speed>1?f.vel.x/speed:Math.sin(f.heading*Math.PI/180),sz=speed>1?f.vel.z/speed:-Math.cos(f.heading*Math.PI/180),h=power+hover>.01?t.meshHeight(f.pos.x,f.pos.z):0
   u.craft.value.set(f.pos.x+scene.position.x,-(f.pos.z+scene.position.z),sx,-sz);u.churn.value.set(Math.max(power,hover*.5),clamp(speed/250),hover,0)
   due+=dt*(power*(mobile?80:300)+hover*(mobile?50:150));let made=0
   while(due>=1){due--;if(made++<14)throwUp(f,h,sx,sz,hover>power)}
   let alive=0;pu.uLight.value=.05+.95*light
   for(const [i,o] of pool.entries()){
    if(o.age<o.life){o.age+=dt;o.v.y-=(o.grow<1?9.8:5.2)*dt;const k=Math.exp(-(o.grow<1?.35:1.25)*dt);o.v.x*=k;o.v.z*=k;o.p.addScaledVector(o.v,dt);if(o.p.y<o.floor){o.p.y=o.floor;o.v.y=0;if(o.grow<1)o.age=o.life}}
    const on=o.age<o.life;if(on)alive++
    const k=on?o.age/o.life:1;at[i*3]=o.p.x;at[i*3+1]=o.p.y;at[i*3+2]=o.p.z;info[i*3]=o.size+o.grow*k;info[i*3+1]=on?o.dense*Math.min(1,k*8)*(1-k):0;info[i*3+2]=o.seed
   }
   mist.visible=alive>0;if(alive){g.attributes.position.needsUpdate=true;g.attributes.info.needsUpdate=true}
  },
  // The aircraft (and a ship nearby) seen from below the surface.
  mirror(f,list,seen){
   const high=f.agl,near1=wetAt&&seen&&!f.training?clamp((190-high)/90):0
   u.mirrorOn.value=near1;if(near1<=0)return
   if(!rt){rt=new T.WebGLRenderTarget(mobile?384:1024,mobile?216:576,{type:T.HalfFloatType,generateMipmaps:false});u.mirrorMap.value=rt.texture}
   if(!lights){lights=[];scene.traverse(o=>{if(o.isLight)lights.push(o)});for(const o of lights)o.layers.enable(LAYER)}
   for(const o of list)o?.traverse(m=>{if(m.isMesh)m.layers.enable(LAYER)})
   scene.updateMatrixWorld();cam.updateMatrixWorld()
   const level=t.meshHeight(f.pos.x,f.pos.z)+scene.position.y
   pos.setFromMatrixPosition(cam.matrixWorld);if(pos.y<=level+.3){u.mirrorOn.value=0;return}
   cam.getWorldQuaternion(turn);look.set(0,0,-1).applyQuaternion(turn).add(pos);look.y=2*level-look.y
   eye.up.set(0,1,0).applyQuaternion(turn);eye.up.y=-eye.up.y;eye.up.negate();eye.position.set(pos.x,2*level-pos.y,pos.z);eye.lookAt(look)
   eye.projectionMatrix.copy(cam.projectionMatrix);eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse);eye.updateMatrixWorld();eye.layers.set(LAYER)
   u.mirrorAt.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
   const was=r.getRenderTarget(),back=scene.background,auto=r.shadowMap.autoUpdate,alpha=r.getClearAlpha(),tone=r.toneMapping,fog=scene.fog;r.getClearColor(clear)
   scene.background=null;r.shadowMap.autoUpdate=false;r.toneMapping=T.NoToneMapping;r.setClearColor(0,0);r.setRenderTarget(rt);r.clear();r.render(scene,eye)
   r.setRenderTarget(was);r.setClearColor(clear,alpha);scene.background=back;r.shadowMap.autoUpdate=auto;r.toneMapping=tone;scene.fog=fog
  }
 }
}
