// Reheat of the F119's flat nozzles: a ray-marched jet with shock cells, fine
// filaments and a ragged mixing layer, and the glowing liner it leaves from.
import * as T from 'three'

// Smooth value noise, shared by both engines and by every Raptor in the air.
let grain=null
function noise(){
 if(grain)return grain
 let seed=60713
 grain=new T.Data3DTexture(Uint8Array.from({length:32**3},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24)),32,32,32)
 grain.format=T.RedFormat;grain.minFilter=grain.magFilter=T.LinearFilter
 grain.wrapS=grain.wrapT=grain.wrapR=T.RepeatWrapping;grain.needsUpdate=true
 return grain
}
// The jet, in the nozzle's own axes: x across, y up, z aft from the flap hinge.
// LIP is where the pointed flaps end.
const LIP=1.02,FAR=5.3,SETTLE=1.5
export function flame(parent){
 const mobile=matchMedia('(pointer:coarse)').matches,eye=new T.Vector3()
 const uniforms={uEye:{value:eye},uNoise:{value:noise()},uBurn:{value:0},uTime:{value:0},uLen:{value:3},uBend:{value:new T.Vector4()},uTall:{value:.38},uWide:{value:.66}}
 const material=new T.ShaderMaterial({
  defines:{STEPS:mobile?22:40,LIP:LIP.toFixed(2),SETTLE:SETTLE.toFixed(2)},uniforms,transparent:true,depthWrite:false,side:T.BackSide,toneMapped:false,
  vertexShader:`varying vec3 point;varying float depthB;
   void main(){point=position;depthB=projectionMatrix[3][2];gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 point;varying float depthB;
   uniform vec3 uEye;uniform highp sampler3D uNoise;uniform float uBurn,uTime,uLen,uTall,uWide;uniform vec4 uBend; // slope at the lips, slope of the airstream, of this box, drift to the side
   float grain(vec3 p){return texture(uNoise,p/32.).r;}
   void main(){
    vec3 ray=normalize(point-uEye);float range=length(point-uEye);
    vec3 safe=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))*max(abs(ray),vec3(1e-5));
    // the box, then the elliptical tube that holds all the light
    vec3 a=(vec3(-1.1,-.95,.4)-uEye)/safe,b=(vec3(1.1,.95,${FAR.toFixed(1)})-uEye)/safe,lo=min(a,b),hi=max(a,b);
    hi.z=min(hi.z,(((ray.z>0.?1.08*uLen+LIP:.4)-uEye.z)/safe.z));lo.z=max(lo.z,((ray.z>0.?.4:1.08*uLen+LIP)-uEye.z)/safe.z);
    float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));
    vec2 k=vec2(1./uWide,1./uTall),e=uEye.xy*k,r2=ray.xy*k;
    float A=max(1e-6,dot(r2,r2)),B=dot(e,r2),D=B*B-A*(dot(e,e)-1.);
    if(D<=0.)discard;
    D=sqrt(D);t0=max(t0,(-B-D)/A);t1=min(t1,(-B+D)/A);
    if(t1<=t0)discard;
    float ds=(t1-t0)/float(STEPS),jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float seen=0.,mass=0.,T_=uTime,soft=ds*.55;vec3 sum=vec3(0.);
    for(int i=0;i<STEPS;i++){
     float t=t0+(float(i)+jit)*ds;vec3 p=uEye+ray*t;
     float s=p.z-${LIP.toFixed(2)},u=max(0.,s)/uLen;           // distance past the lip, and as a share of the jet
     if(u>1.08)continue;
     // slow swirl of the tail, faster eddies in the rim
     float turnd=1.-exp(-s/SETTLE);
     float mid=p.z<LIP?p.z*uBend.x:LIP*uBend.x+(uBend.x-uBend.y)*SETTLE*turnd+uBend.y*s;
     vec2 q=p.xy-vec2(uBend.w*u*u,mid-p.z*uBend.z);
     q-=.05*u*u*vec2(sin(p.z*3.1-T_*11.),cos(p.z*3.7-T_*9.));
     // empty air around the jet costs nothing
     if(abs(q.x)>.86-.3*min(u,1.)||abs(q.y)>.24+.26*min(1.,s+.3))continue;
     float eddy=grain(vec3(q.x*9.,q.y*9.,p.z*3.4-T_*21.)),fine=grain(vec3(q.x*30.+7.,q.y*34.,p.z*2.6-T_*34.));
     float churn=(eddy-.5)*.9+(fine-.5)*.45;
     // flat at the lips, rounding out and thinning as it mixes
     float grow=smoothstep(-.25,.5,s);
     float w=mix(.52,.47,grow)*(1.-.62*smoothstep(.15,1.,u)),h=mix(.13,.25,grow)*(1.-.5*smoothstep(.3,1.,u));
     float sharp=mix(4.,2.,smoothstep(0.,.45,u));
     float r=pow(pow(abs(q.x)/w,sharp)+pow(abs(q.y)/h,sharp),1./sharp)+churn*(.1+.75*u);
     float fade=(1.-smoothstep(.3,1.02,u+.25*churn*u))*smoothstep(.5,1.08,p.z);
     // shock cells: crossed oblique waves, a bright disk where they meet and its wake
     float cell=s*1.62+.09*s*s+.12+churn*.06,f=fract(cell)-.5,strong=smoothstep(-.35,.1,s)*exp(-.62*max(0.,s))*(1.-smoothstep(.45,.85,u));
     float wide=sqrt(.01+soft*soft*3.),wave=exp(-pow((r-2.*abs(f)*.95)/wide,2.))*.1/wide;
     float disk=exp(-pow(r/.36,2.))*mix(exp(-pow(f/sqrt(.0036+soft*soft),2.))*.06/sqrt(.0036+soft*soft),exp(-max(f,0.)/.12),smoothstep(-soft*.5,soft*.5+.01,f));
     float rim=exp(-pow((r-.9)/.2,2.)),body=1.-smoothstep(.55,1.05,r),core=exp(-3.2*r*r),halo=exp(-1.5*r*r);
     float threads=.62+.76*fine;                               // filaments drawn out along the jet
     float hot=exp(-2.6*u);
     vec3 c=mix(vec3(.30,.20,.85),vec3(.72,.34,.92),hot)*body*.36*threads;
     c+=mix(vec3(.62,.42,1.),vec3(1.35,.70,.62),hot)*core*.62*(.8+.4*eddy);
     c+=vec3(.30,.30,.95)*rim*.36*threads*(1.-.6*u);
     c+=vec3(1.35,.80,1.0)*wave*strong*1.35+vec3(8.4,6.4,5.6)*disk*strong;
     c+=vec3(.05,.04,.10)*halo;
     c*=fade*ds;
     sum+=c;float weight=c.r+c.g+c.b;seen+=t*weight;mass+=weight;
    }
    vec3 light=1.-exp(-sum*(.7+.75*uBurn));
    float alpha=max(light.r,max(light.g,light.b));
    if(alpha<.004)discard;
    float ahead=seen/max(mass,1e-6)-range;                     // depth of the light itself, not of the box
    gl_FragDepth=clamp(gl_FragCoord.z-.5*depthB*gl_FragCoord.w*ahead/max(.01,range+ahead),0.,1.);
    gl_FragColor=vec4(light/alpha,alpha*.94*smoothstep(0.,.25,uBurn));
   }`})
 const o=new T.Mesh(new T.BoxGeometry(2.2,1.9,FAR-.4).translate(0,0,(FAR+.4)/2),material)
 o.renderOrder=4;o.frustumCulled=false;o.visible=false;parent.add(o)
 o.onBeforeRender=(renderer,scene,camera)=>o.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
 const fall=z=>z<LIP?0:1-Math.exp(-(z-LIP)/SETTLE)
 // lips, stream: slopes of the jet as it leaves and of the air it runs into; drift: sideways.
 return (burner,time,lips=0,stream=0,drift=0)=>{
  const way=z=>z<LIP?z*lips:LIP*lips+(lips-stream)*SETTLE*fall(z)+stream*(z-LIP),mean=way(3.4)/3.4
  let off=0;for(const z of [.6,LIP,1.6,2.4,4.6])off=Math.max(off,Math.abs(way(z)-z*mean))
  parent.rotation.x=-Math.atan(mean);uniforms.uBend.value.set(lips,stream,mean,drift);uniforms.uTall.value=.38+off;uniforms.uWide.value=.66+Math.abs(drift)
  o.visible=burner>.01
  uniforms.uLen.value=2.1+1.5*burner+.05*Math.sin(time*41)+.04*Math.sin(time*67);uniforms.uBurn.value=burner;uniforms.uTime.value=time%64
 }
}
// Everything seen inside the nozzle. The vertex colour says how deep a point
// lies: 1 at the closed end, near 0 at the lips.
export function liner(){
 const uniforms={uBurn:{value:0},uTime:{value:0},uNoise:{value:noise()}}
 const m=new T.ShaderMaterial({uniforms,vertexColors:true,side:T.DoubleSide,toneMapped:false,
  vertexShader:`varying float deep;varying vec3 at;
   void main(){deep=color.r;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float deep;varying vec3 at;uniform float uBurn,uTime;uniform highp sampler3D uNoise;
   void main(){
    float soot=texture(uNoise,vec3(at.x*8.,at.y*8.,at.z*1.6)/8.).r;
    // lengthwise ribs, cross joints and rows of cooling holes
    float edge=fwidth(at.x*22.)+.02,rib=smoothstep(.5+edge,.5-edge,abs(fract(at.x*22.)-.5)*2.+.12);
    float joint=1.-smoothstep(.0,.06+fwidth(at.z*7.),abs(fract(at.z*7.)-.5));
    vec2 hole=fract(vec2(at.x*22.+.5,at.z*21.))-.5;float dot_=1.-smoothstep(.12,.26+fwidth(at.z*21.),length(hole));
    float metal=(.62+.38*rib)*(1.-.45*joint)*(1.-.5*dot_)*(.72+.5*soot);
    vec3 cold=vec3(.115,.11,.105)*metal*(1.-.72*deep);
    float flick=.94+.06*sin(uTime*43.+at.x*9.)+.12*(texture(uNoise,vec3(at.x*5.,uTime*9.,at.z*4.)/8.).r-.5);
    vec3 heat=mix(vec3(.10,.05,.17),vec3(.56,.24,.52),smoothstep(.05,.6,deep));
    heat=mix(heat,vec3(.98,.56,.42),smoothstep(.55,.95,deep));
    heat=mix(heat,vec3(1.,.9,.8),smoothstep(.9,1.,deep)*.8);
    heat*=(.80+.17*metal+.10*dot_*deep)*(.86+.28*soot)*flick;
    gl_FragColor=vec4(mix(cold,heat,smoothstep(0.,.5,uBurn)),1.);
   }`})
 m.name='Liner'
 return {material:m,update(burner,time){uniforms.uBurn.value=burner;uniforms.uTime.value=time%64}}
}
