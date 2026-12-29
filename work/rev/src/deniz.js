import * as T from 'three'
import {clamp} from './geo.js'

// The sea: running waves with foam on their crests, the sky, clouds and sun in
// the water, a true mirror image of a low aircraft, and the spray and the white
// wake that its pressure and exhaust tear out of the surface.
export const seaUniforms={mirrorMap:{value:null},mirrorAt:{value:new T.Matrix4()},mirrorOn:{value:0},craft:{value:new T.Vector4(0,0,0,1)},churn:{value:new T.Vector4()}}
const waves=[[67,.35,.036],[41,.95,.046],[25,-.12,.058],[15.3,1.25,.068],[9.1,-.5,.08],[5.3,.7,.09],[3.1,1.6,.092],[1.8,-.3,.085]]
export const seaCode=(rich,cloudBase='1900.')=>`
uniform sampler2D mirrorMap;uniform mat4 mirrorAt;uniform float mirrorOn;uniform vec4 craft,churn;uniform vec3 sunDir,sunLight,skyLight;
// Slope of the surface (east, north) and height of the crests, in p metres.
vec3 seaSwell(vec2 p,float time,float px,float force){
 vec3 s=vec3(0.);float w1=patches(p/83.)*11.,w2=patches(p.yx/31.+9.)*10.,groups=(.5+patches(p/171.+3.))*force,h,fade;
 ${waves.slice(0,rich?8:5).map(([l,a,s],i)=>{const k=2*Math.PI/l,w=Math.sqrt(9.81*k);return `fade=1.-smoothstep(${(l*.16).toFixed(2)},${(l*.5).toFixed(2)},px);if(fade>0.){h=dot(p,vec2(${(k*Math.cos(a)).toFixed(5)},${(k*Math.sin(a)).toFixed(5)}))-time*${w.toFixed(4)}+${i%2?'w2':'w1'};s+=vec3(vec2(${Math.cos(a).toFixed(4)},${Math.sin(a).toFixed(4)})*cos(h),sin(h)*1.)*${s.toFixed(3)}*fade*groups;}`}).join('\n ')}
 return s;
}
vec3 seaSky(vec3 R,vec2 at){
 float y=max(R.y,.015);vec3 c=mix(skyLight*vec3(.5,.55,.6),skyLight*vec3(.15,.225,.36),smoothstep(0.,.5,y));
 vec2 above=at+R.xz*vec2(1.,-1.)/max(y,.12)*${cloudBase};
 float cloud=cloudiness(vec2(above.x,-above.y)+cloudShift.xy-sunDir.xz/max(.14,sunDir.y)*2100.);
 return mix(c,skyLight*.62+sunLight*.07,cloud*.75*smoothstep(.015,.16,y));
}`
// Runs where the ground's normal is known; 'wet' is the share of water.
export const seaShade=`
 if(wet>.02){
  float px=max(df.x,df.y),open1=mix(.3,1.,sea)*smoothstep(.2,.9,wet),afar=smoothstep(1500.,16000.,range);
  vec3 sw=seaSwell(plan,flow,px,open1);
  vec2 rip=(texture2D(map,plan*.061+flow*vec2(.012,.007)).rg+texture2D(map,plan.yx*.187-flow*vec2(.017,.012)).rg*.8-vec2(.153,.15)*1.8)*(1.-smoothstep(90.,900.,range));
  vec2 slopeW=sw.xy+rip*.55*(.4+.6*open1);
  vec2 rel=plan-craft.xy,head=craft.zw;float back=-dot(rel,head),side=dot(rel,vec2(head.y,-head.x)),white=0.;
  if(churn.x>.003){
   // Rings of pressure under the aircraft, torn water in two rows behind it.
   float r1=length(rel),ring=sin(r1*1.9-flow*17.)*exp(-r1*.06)*churn.x;slopeW+=rel/max(r1,1.)*ring*.32;
   float wide1=1.6+max(back,0.)*.075,tail=smoothstep(-3.,9.,back)*exp(-max(back,0.)/(60.+230.*churn.y))*churn.x;
   float rows=exp(-pow((abs(side)-wide1)/(.8+max(back,0.)*.03),2.))+.55*exp(-side*side/(wide1*wide1*.6));
   float torn=patches(rel*vec2(.7)+vec2(back*.0,flow*.9))*.4+patches(plan*2.3)*.34+patches(plan*6.1)*.26;
   white=clamp(tail*rows*1.25*smoothstep(.45,.78,torn+.16*tail),0.,.86);
   // A hover presses a bowl and drives foam outwards.
   white=max(white,churn.z*smoothstep(.35,.8,torn+.3*sin(r1*.8-flow*9.))*smoothstep(3.,8.,r1)*(1.-smoothstep(16.,30.,r1)));
  }
  vec3 Nw=normalize(vec3(-slopeW.x,1.,slopeW.y)),Vw=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
  float nv=max(dot(Nw,Vw),.02),F=.02+.98*pow(1.-nv,5.)*mix(1.,.62,afar);
  vec3 R=reflect(-Vw,Nw);R.y=abs(R.y);
  // Whitecaps where the crests steepen, and lines of surf along the shore.
  float crest=smoothstep(.17,.36,sw.z),spume=patches(plan*vec2(.5,.34)+sw.xy*3.)*.42+patches(plan*1.7)*.3+patches(plan*5.3)*.28*(1.-smoothstep(.1,.4,px))+.14*smoothstep(.1,.4,px);
  float caps=.85*crest*smoothstep(.5,.72,spume)*sea*(1.-smoothstep(500.,2600.,range))+.05*sea*smoothstep(.62,.7,patches(plan/7.+flow*.05)*patches(plan/43.)*1.7)*smoothstep(300.,900.,range)*(1.-smoothstep(2500.,9000.,range));
  float surf=smoothstep(.1,.45,wet)*(1.-smoothstep(.7,.995,wet))*sea*smoothstep(.25,.9,sin(wet*19.+flow*.75+spume*3.)*.5+.5)*(1.-smoothstep(1500.,7000.,range))*(.35+.65*spume);
  white=max(white,max(caps,surf));
  vec3 mirror1=seaSky(R,wide);float seen=F;
  if(mirrorOn>.01&&range<700.){
   vec3 P=vec3(plan.x,heightM,-plan.y);vec4 image=vec4(0.);
   for(int k=0;k<3;k++){vec4 q=mirrorAt*vec4(P+vec3(slopeW.x,0.,-slopeW.y)*(1.2+2.4*float(k)),1.);vec2 at=q.xy/q.w;if(q.w>0.&&at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)image+=texture2D(mirrorMap,at);}
   image/=3.;float a=clamp(image.a,0.,1.)*mirrorOn;mirror1=mix(mirror1,image.rgb/max(image.a,.001),a);seen=mix(F,max(F,.42),a);
   diffuseColor.rgb*=1.-.45*a;
  }
  // Light shines through the thin tops of the waves.
  diffuseColor.rgb+=wet*(1.-afar)*vec3(.0,.055,.05)*clamp(sw.z*3.,-.3,1.)*sea*daylight;
  vec3 H=normalize(Vw+sunDir);float tight=mix(760.,90.,smoothstep(30.,2600.,range)),glint=pow(max(dot(Nw,H),0.),tight)*(tight+8.)/25.*(1.-night*.5);
  float shadeC=1.-cloudShift.w*cloudiness(vec2(wide.x,-wide.y)+cloudShift.xy);
  totalEmissiveRadiance+=wet*(1.-white)*(mirror1*seen*(1.-.55*night)+sunLight*min(glint,24.)*(.03+F)*shadeC*.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.8),clamp(white,0.,1.)*wet);
  normal=normalize(mix(normal,normalize((viewMatrix*vec4(Nw,0.)).xyz),wet));
 }`

const LAYER=9
export function water({scene,r,t,cam,mobile}){
 const u=seaUniforms,eye=new T.PerspectiveCamera(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)
 let rt,lights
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
    gl_FragColor=vec4(vec3(.93,.96,.98)*(.78+.3*(.5-c.y)*m+.12*m)*uLight,k);}`}))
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
   const now=Math.floor(f.time*6);if(now!==checked){checked=now;wetAt=!f.training&&!f.aboard?.()&&(t.coverAt(f.pos.x,f.pos.z)>>4&3)>=2}
   const speed=Math.hypot(f.vel.x,f.vel.z),low=wetAt&&!f.onGround&&!f.crash?clamp((24-f.agl)/19):0
   const p=low*clamp((speed-55)/75),q=wetAt&&!f.onGround?clamp((30-f.agl)/22)*clamp((38-speed)/20):0
   power+=(p-power)*Math.min(1,dt*5);hover+=(q-hover)*Math.min(1,dt*3)
   const sx=speed>1?f.vel.x/speed:Math.sin(f.heading*Math.PI/180),sz=speed>1?f.vel.z/speed:-Math.cos(f.heading*Math.PI/180),h=power+hover>.01?t.meshHeight(f.pos.x,f.pos.z):0
   u.craft.value.set(f.pos.x+scene.position.x,-(f.pos.z+scene.position.z),sx,-sz);u.churn.value.set(Math.max(power,hover*.5),clamp(speed/250),hover,0)
   due+=dt*(power*(mobile?80:250)+hover*(mobile?50:150));let made=0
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
