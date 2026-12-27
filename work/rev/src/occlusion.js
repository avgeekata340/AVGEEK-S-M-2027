import * as T from 'three'
import {device} from './kademe.js'

// Paired horizons cancel the slope of flat surfaces. Distances are in metres,
// using the current camera projection, including the cockpit near plane.
export function ambientOcclusion(renderer,mobile=false){
 let target,failed=false
 const size=new T.Vector2()
 const u={frameRGB:{value:null},frameZ:{value:null},pixel:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},focal:{value:0},strength:{value:0},grade:{value:0},sunAt:{value:new T.Vector3()},sunBeam:{value:new T.Vector3()}}
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
  uniforms:u,defines:{DIRECTIONS:mobile?3:5,BEAMS:mobile?10:device.good?26:16},
  vertexShader:`varying vec2 screen;
   void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 screen;
   uniform sampler2D frameRGB,frameZ;
   uniform vec2 pixel,clipRange;
   uniform float focal,strength,grade;
   uniform vec3 sunAt,sunBeam;
   // Display-referred finish after each material's own tone mapper. The curve
   // is anchored at black and white. Use luma to preserve saturated markings.
   vec3 gradeRGB(vec3 rgb){
    if(grade<=0.)return rgb;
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
   void main(){
    vec4 source=texture2D(frameRGB,screen);
    float z=distanceAt(screen);
    if(strength<=0.||z>380.||z<.12){gl_FragColor=vec4(gradeRGB(beams(source.rgb)),source.a);return;}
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
    gl_FragColor=vec4(gradeRGB(beams(source.rgb*(1.-ao))),source.a);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function release(){
  target?.dispose();target=null;u.frameRGB.value=u.frameZ.value=null
 }
 const eye=new T.Vector4()
 function render(scene,camera,amount,grade=0,rays=null){
  if((!amount&&!grade)||failed){release();renderer.render(scene,camera);return}
  renderer.getDrawingBufferSize(size)
  const {x:w,y:h}=size
  if(!target||target.width!==w||target.height!==h){
   release()
   const samples=w*h>(mobile?1700000:device.good?9500000:3200000)?0:Math.min(4,renderer.capabilities.maxSamples)
   target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),samples,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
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
   if(eye.w>.05){const x=eye.x/eye.w*.5+.5,y=eye.y/eye.w*.5+.5,off=Math.max(0,-x,x-1,-y,y-1);if(off<.45){u.sunAt.value.set(x,y,rays.power*(1-off/.45));u.sunBeam.value.copy(rays.color).multiplyScalar(.95)}}
  }
  u.grade.value=grade
  renderer.setRenderTarget(target)
  try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
  renderer.render(quad,ortho)
 }
 return {render,dispose(){release();quad.geometry.dispose();material.dispose()}}
}
