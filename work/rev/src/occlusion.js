import {gl1} from './gl1.js'
import * as T from 'three'
import {device} from './kademe.js'

// Paired horizons cancel the slope of flat surfaces. Distances are in metres,
// using the current camera projection, including the cockpit near plane.
export function ambientOcclusion(renderer,mobile=false,still=false){
 let target,failed=false
 const size=new T.Vector2()
 const u={frameRGB:{value:null},frameZ:{value:null},pixel:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},focal:{value:0},strength:{value:0},grade:{value:0},sunAt:{value:new T.Vector3()},sunBeam:{value:new T.Vector3()},
  nd:{value:0},slope:{value:new T.Vector2()},turnBack:{value:new T.Matrix4()},turnNow:{value:new T.Matrix4()},moved:{value:new T.Vector3()},shutter:{value:0},own:{value:0}}
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  uniforms:u,defines:{DIRECTIONS:mobile?3:5,BEAMS:mobile?10:device.good?26:16,TAPS:mobile?0:device.good?10:6},
  vertexShader:`varying vec2 screen;
   void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 screen;
   uniform sampler2D frameRGB,frameZ;
   uniform vec2 pixel,clipRange;
   uniform float focal,strength,grade;
   uniform vec3 sunAt,sunBeam,moved;uniform float nd,shutter,own;uniform vec2 slope;uniform mat4 turnBack,turnNow;
   // The dark glass: skies deepen as through a polariser, white keeps its
   // drawing, colours stay full, the corners fall off a little.
   vec3 glass(vec3 rgb){
    if(nd<=0.)return rgb;
    rgb=clamp(rgb,0.,1.); // lamps and fire go beyond white; the curves below do not
    float y=dot(rgb,vec3(.2126,.7152,.0722));
    vec3 c=rgb-.05*nd*rgb*rgb*rgb*rgb;                         // soft shoulder
    c=mix(c,c*c*(3.-2.*c),.24*nd);                             // film contrast
    float l=dot(c,vec3(.2126,.7152,.0722)),blue=smoothstep(.03,.3,rgb.b-rgb.r);
    c=mix(vec3(l),c,1.+nd*(.13+.12*blue));c*=1.-.1*nd*blue;
    vec2 q=screen-.5;c*=1.-nd*.34*smoothstep(.16,.62,dot(q,q)*1.25);
    return clamp(c,0.,1.);
   }
   // Display-referred finish after each material's own tone mapper. The curve
   // is anchored at black and white. Use luma to preserve saturated markings.
   vec3 gradeRGB(vec3 rgb){
    if(grade<=0.)return rgb;
    rgb=clamp(rgb,0.,1.);
    float y=dot(rgb,vec3(.2126,.7152,.0722));
    float spread=max(rgb.r,max(rgb.g,rgb.b))-min(rgb.r,min(rgb.g,rgb.b));
    float vivid=smoothstep(.18,.68,spread);
    float body=smoothstep(.04,.24,y)*(1.-smoothstep(.68,.99,y));
    float curve=.42*y*(1.-y)*(y-.45)*smoothstep(.03,.23,y);
    float cool=smoothstep(.025,.22,y)*(1.-smoothstep(.24,.56,y));
    float warm=smoothstep(.43,.79,y)*(1.-smoothstep(.8,1.,y));
    vec3 split=vec3(-.014,.001,.018)*cool+vec3(.014,.002,-.017)*warm;
    vec3 result=rgb+(curve+split)*(1.-.86*vivid);
    result+=(rgb-y)*body*mix(.075,-.012,vivid);
    return mix(rgb,clamp(result,0.,1.),grade);
   }
   // Crepuscular rays: walk from here towards the sun and count how much open
   // sky lies on the way. Clouds and hills leave dark lanes between the beams.
   vec3 beams(vec3 rgb){
    if(sunAt.z<=0.)return rgb;
    vec2 to=sunAt.xy-screen;float far=length(to*vec2(pixel.y/pixel.x,1.)),near=1.-smoothstep(.15,1.05,far);
    if(near<=0.)return rgb;
    float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.,all=0.;
    vec2 hop=to*min(1.,.62/max(far,.001))/float(BEAMS);
    for(int i=0;i<BEAMS;i++){
     vec2 p=screen+hop*(float(i)+jit);float w=1.-.6*float(i)/float(BEAMS);
     vec2 rim=smoothstep(vec2(-.02),vec2(.03),p)*(1.-smoothstep(vec2(.97),vec2(1.02),p));
     sum+=w*rim.x*rim.y*step(.99999,texture2D(frameZ,clamp(p,.001,.999)).r);all+=w;
    }
    vec3 add=sunBeam*sunAt.z*near*near*pow(sum/all,2.);
    return rgb+add*(1.-rgb)*(.25+.75*max(0.,1.-dot(rgb,vec3(.33))));
   }
   float distanceAt(vec2 pos){
    float d=texture2D(frameZ,pos).r;
    return clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
   }
   float horizon(vec2 offset,float z,float width,float reach){
    float dz=z-distanceAt(screen+offset);
    float angle=dz*inversesqrt(dz*dz+width*width);
    return angle*(1.-smoothstep(.48*reach,reach,abs(dz)));
   }
   // Half a turn of the shutter: what the camera swept over while it was open.
   // The aircraft it travels with stays sharp and leaves no ghost.
   vec3 sweep(vec3 rgb,float z){
    #if TAPS>0
    if(shutter<=0.||z<own)return rgb;
    vec3 d=(turnNow*vec4((screen*2.-1.)*slope,-1.,0.)).xyz;vec4 p=turnBack*vec4(d*z+moved,1.);if(p.w<=0.)return rgb;
    vec2 v=(screen-(p.xy/p.w*.5+.5))*shutter;float L=length(v*vec2(pixel.y/pixel.x,1.));
    if(L<pixel.y*.8)return rgb;v*=min(1.,.022/L);
    float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),n=1.;vec3 sum=rgb;
    for(int i=0;i<TAPS;i++){vec2 q=screen+v*((float(i)+jit)/float(TAPS)-.5);if(min(q.x,q.y)<0.||max(q.x,q.y)>1.)continue;float w=step(own,distanceAt(q));sum+=texture2D(frameRGB,q).rgb*w;n+=w;}
    return sum/n;
    #else
    return rgb;
    #endif
   }
   ${gl1.on?`// WebGL 1 cannot smooth edges inside a picture, so it is done here (FXAA).
   vec4 smoothed(){
    const vec3 L=vec3(.299,.587,.114);vec4 mid=texture2D(frameRGB,screen);
    // A single dark dot between bright neighbours is a pinhole at a seam.
    vec2 o=vec2(1.,0.);mid.rgb=max(mid.rgb,min(min(texture2D(frameRGB,screen+pixel*o.xy).rgb,texture2D(frameRGB,screen-pixel*o.xy).rgb),min(texture2D(frameRGB,screen+pixel*o.yx).rgb,texture2D(frameRGB,screen-pixel*o.yx).rgb)));
    float m=dot(mid.rgb,L),a=dot(texture2D(frameRGB,screen+pixel*vec2(-.5,-.5)).rgb,L),b=dot(texture2D(frameRGB,screen+pixel*vec2(.5,-.5)).rgb,L),c=dot(texture2D(frameRGB,screen+pixel*vec2(-.5,.5)).rgb,L),d=dot(texture2D(frameRGB,screen+pixel*vec2(.5,.5)).rgb,L);
    float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));if(hi-lo<max(.04,hi*.11))return mid;
    vec2 v=vec2(c+d-a-b,a+c-b-d);v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03125,.0078)),-8.,8.)*pixel;
    vec3 p=.5*(texture2D(frameRGB,screen-v/6.).rgb+texture2D(frameRGB,screen+v/6.).rgb),q=p*.5+.25*(texture2D(frameRGB,screen-v*.5).rgb+texture2D(frameRGB,screen+v*.5).rgb);
    float y=dot(q,L);return vec4(y<lo||y>hi?p:q,mid.a);
   }`:''}
   void main(){
    vec4 source=${gl1.on?'smoothed()':'texture2D(frameRGB,screen)'};
    float z=distanceAt(screen);
    source.rgb=sweep(source.rgb,z);
    if(strength<=0.||z>380.||z<.12){gl_FragColor=vec4(glass(gradeRGB(beams(source.rgb))),source.a);return;}
    float reach=clamp(.043*z,.055,3.2);
    float pixels=clamp(reach*focal/z,2.,36.);
    float shade=0.;
    for(int i=0;i<DIRECTIONS;i++){
     float phi=(float(i)+.23)*3.14159265/float(DIRECTIONS);
     vec2 dir=vec2(cos(phi),sin(phi));
     for(int j=0;j<2;j++){
      float radius=max(1.,pixels*(j==0?.135:.49));
      vec2 delta=floor(dir*radius+.5);
      vec2 offset=delta*pixel;
      float width=length(delta)*z/focal;
      float pair=horizon(offset,z,width,reach)+horizon(-offset,z,width,reach);
      shade+=max(0.,pair-.095)*(j==0?.64:.36);
     }
    }
    // Attenuate contacts on emissive surfaces, distant scenery and at screen edges.
    vec2 edge=min(screen,1.-screen)/pixel;
    float fade=smoothstep(0.,pixels*.55,min(edge.x,edge.y))*(1.-smoothstep(125.,380.,z));
    float bright=max(source.r,max(source.g,source.b));
    float ao=min(.32,.77*shade/float(DIRECTIONS))*strength*fade*(1.-smoothstep(.78,1.,bright));
    gl_FragColor=vec4(glass(gradeRGB(beams(source.rgb*(1.-ao)))),source.a);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function release(){
  target?.dispose();target=null;u.frameRGB.value=u.frameZ.value=null
 }
 const eye=new T.Vector4()
 // The camera's own exposure: the iris closes in glare and opens again, slowly.
 const base=1.02,was={at:new T.Vector3(),turn:new T.Matrix4(),time:0,seen:false},rot=new T.Matrix4(),look=new T.Vector3();let stop=0
 function filter(camera,nd,o,sun){
  u.nd.value=nd;u.shutter.value=0
  const e=camera.matrixWorld.elements,p=camera.position,dt=o?o.time-was.time:0;look.set(-e[8],-e[9],-e[10])
  // In stops: a bright day, the sun in the picture, white haze above the clouds.
  const day=o?.light??1,glare=sun*day,want=nd*(-.52*day-.85*glare-.16*day*Math.max(0,look.y)+.1*day*Math.max(0,-look.y)+.34*(1-day))
  stop=dt>0&&dt<1?stop+(want-stop)*(1-Math.exp(-dt*1.6)):want
  renderer.toneMappingExposure=base*2**stop
  rot.extractRotation(camera.matrixWorld)
  if(nd>0&&o?.sweep&&was.seen&&dt>.002&&dt<.2&&was.at.distanceTo(p)<260){
   u.moved.value.subVectors(p,was.at);u.turnBack.value.copy(was.turn);u.turnNow.value.copy(rot);u.own.value=o.own
   u.slope.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);u.shutter.value=Math.min(1,.0208/dt)*Math.min(1,nd*1.35)
  }
  was.at.copy(p);was.turn.copy(rot).invert().premultiply(camera.projectionMatrix);was.time=o?.time||0;was.seen=true
 }
 function render(scene,camera,amount,grade=0,rays=null,nd=0,o=null){
  camera.updateMatrixWorld()
  let sun=0
  if(nd&&rays){const e=camera.matrixWorld.elements,c=-(rays.dir.x*e[8]+rays.dir.y*e[9]+rays.dir.z*e[10]);sun=Math.min(1,Math.max(0,(c-.62)/.34))*Math.min(1,rays.power*2)}
  if(o)filter(camera,failed?0:nd,o,sun);else u.nd.value=u.shutter.value=0
  if((!amount&&!grade&&!nd)||failed){release();renderer.render(scene,camera);return}
  renderer.getDrawingBufferSize(size)
  // The hangar is drawn only when it moves, so WebGL 1 can afford four points per pixel there.
  if(gl1.on&&still&&!mobile&&size.x*size.y<2600000)size.multiplyScalar(2)
  const {x:w,y:h}=size
  if(!target||target.width!==w||target.height!==h){
   release()
   const samples=w*h>(mobile?1700000:device.good?9500000:3200000)?0:Math.min(4,renderer.capabilities.maxSamples)
   target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),samples,
    minFilter:gl1.on?T.LinearFilter:T.NearestFilter,magFilter:gl1.on?T.LinearFilter:T.NearestFilter,generateMipmaps:false})
   // Display-referred target: use Three's display output path to retain per-material
   // tone mapping (including SOLOTÜRK's AgX) and resolve MSAA before shading.
   target.isXRRenderTarget=true
   target.texture.colorSpace=renderer.outputColorSpace
   target.texture.internalFormat='RGBA8'
   renderer.setRenderTarget(target)
   const gl=renderer.getContext()
   failed=gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE
   renderer.setRenderTarget(null)
   if(failed){release();renderer.render(scene,camera);return}
   u.frameRGB.value=target.texture;u.frameZ.value=target.depthTexture
   u.pixel.value.set(1/w,1/h)
  }
  u.clipRange.value.set(camera.near,camera.far)
  u.focal.value=h*camera.projectionMatrix.elements[5]*.5
  u.strength.value=amount
  u.sunAt.value.z=0
  if(rays?.power>.01){
   eye.set(rays.dir.x,rays.dir.y,rays.dir.z,0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
   if(eye.w>.05){const x=eye.x/eye.w*.5+.5,y=eye.y/eye.w*.5+.5,off=Math.max(0,-x,x-1,-y,y-1);if(off<.45){u.sunAt.value.set(x,y,rays.power*(1-off/.45));u.sunBeam.value.copy(rays.color).multiplyScalar(.95*(1-.5*u.nd.value))}}
  }
  u.grade.value=grade
  renderer.setRenderTarget(target)
  try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
  renderer.render(quad,ortho)
 }
 return {render,dispose(){release();quad.geometry.dispose();material.dispose()}}
}
