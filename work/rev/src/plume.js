import * as T from 'three'
// Merkez çizgisi +X. Püskürtme hacmi metre cinsinden, orijin egzoz ağzı.
export function makePlume(parent,anchor,angle=0){
 const joint=new T.Group()
 joint.position.copy(anchor)
 joint.rotation.y=angle
 parent.add(joint)
 // Filtered volume samples replace repeated lattice hashes in the ray marcher.
 const mobile=matchMedia('(pointer:coarse)').matches
 let seed=8831
 const values=Uint8Array.from({length:32**3},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24))
 const volume=new T.Data3DTexture(values,32,32,32)
 volume.format=T.RedFormat;volume.minFilter=volume.magFilter=T.LinearFilter
 volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;volume.needsUpdate=true
 const uniforms={uTime:{value:0},uStage:{value:0},uNoise:{value:volume}}
 const material=new T.ShaderMaterial({
  defines:{RAY_STEPS:mobile?16:32},
  depthTest:true,depthWrite:false,side:T.FrontSide,transparent:true,
  toneMapped:false,blending:T.NormalBlending,uniforms,
  vertexShader:`varying vec3 point;
  varying vec3 eye;
  void main(){
   point=position;
   eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec3 point;
  varying vec3 eye;
  uniform float uTime,uStage;
  uniform highp sampler3D uNoise;
  float hash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise(vec3 p){
    return texture(uNoise,(p+.5)/32.).r;
  }
  void main(){
    vec3 ray=normalize(point-eye);
    vec3 ends=(mix(vec3(-.07,-.91,-.91),vec3(6.75,.91,.91),step(vec3(0.),ray))-point)/(ray+vec3(.000001));
    float ds=min(ends.x,min(ends.y,ends.z))/float(RAY_STEPS);
    float t=uTime;
    float stroke=1.03+5.31*pow(uStage,.86)+.029*sin(t*26.);
    vec3 sum=vec3(0.);
    float off=.34+.32*hash(gl_FragCoord.xyz);
    for(int i=0;i<RAY_STEPS;i++){
      vec3 p=point+((float(i)+off)*ds)*ray;
      float x=max(0.,p.x);
      float d=x/stroke;
      if(d>=1.05||length(p.yz)>.79)continue;
      // The centreline is almost stationary at the lip, then mixes
      // progressively with the surrounding air.
      vec2 yz=p.yz-.034*d*d*vec2(sin(x*4.1-t*13.6),sin(x*4.6-t*11.5));
      float eddy=noise(vec3(x*1.93-t*6.8,yz*8.7));
      float n=noise(vec3(x*3.6-t*14.7,yz*24.));
      float turb=(eddy-.5)*.94+(n-.5)*.52;
      float phase=x*(6.24+1.33*(1.-uStage))+.34*d+1.45;
      float cells=cos(phase);
      float radius=(1.+.136*smoothstep(.02,.98,uStage))*(.364+.021*sin(phase)*exp(-2.*d))*(1.-.28*smoothstep(.26,.96,d));
      float r=length(yz)/radius+turb*(.044+.32*d);
      float fade=1.-smoothstep(.205,1.01,d+.12*turb*d);
      float rim=1.-smoothstep(.78-d*.41,1.079+.57*d,r);
      float shock=exp(-14.*pow(abs(r-.65*abs(sin(phase*.5))),2.))*exp(-1.93*d);
      float core=exp(-2.48*r*r)*(1.-smoothstep(.18,.88,d));
      float mist=exp(-1.49*r*r);
      vec3 body=vec3(.364,.237,.632)*rim*(.93+.045*cells+.36*turb);
      vec3 center=vec3(.98,.81,1.32)*core*(1.03+.08*cells+.27*turb);
      vec3 band=vec3(.31,.229,.47)*shock;
      vec3 haze=vec3(.139,.083,.24)*mist;
      sum+=ds*(body+center+band+haze)*fade*(1.-.14*d);
    }
    // Slightly desaturated lilac afterglow and filmic highlight compression.
    vec3 radiance=1.-exp(-sum*vec3(1.09,1.,1.32)*(1.64+1.19*uStage));
    float alpha=max(.00001,radiance.b);
    gl_FragColor=vec4((radiance/alpha)*vec3(.94,.919,1.),alpha*.86*smoothstep(.0,.112,uStage));
  }`})
 const proxy=new T.Mesh(new T.BoxGeometry(6.82,1.82,1.82).translate(3.34,0,0),material)
 joint.add(proxy)
 const lamp=new T.PointLight(0xb59af6,0,1.84,1.62)
 // Avoid recompiling all scene materials when the flame ignites.
 if(!mobile)parent.add(lamp)
 lamp.position.copy(anchor);lamp.position.x-=.037
 joint.visible=false
 function update(time,stage){
  let k=T.MathUtils.clamp(stage,0,1)
  uniforms.uTime.value=time%256
  uniforms.uStage.value=k
  lamp.intensity=(.22+.025*Math.sin(time*64)+.61*k)*k
  joint.visible=k>.003
 }
 return {obj:joint,update}
}
