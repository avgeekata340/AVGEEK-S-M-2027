import * as T from 'three'
import {day} from './daylight.js'
import {paint,rng,tau,V,rod,group,box,batch,mat,ring} from './geo.js'

// Local jet coordinates are X aft and Z port. Fit each cartridge over
// the existing outboard rail. Its lip defines the emitter in flight axes.
export function canisters(jet,profile){
 const shell=group(jet)
 const body=mat(0x19232e,.48,.47),alloy=mat(0x949697,.74,.31)
 const black=mat(0x06070a,.03,.89),brass=mat(0xc29e56,.51,.46)
 for(const [x,y,aft] of profile.smokePorts){
  const z=-x
  const tube=(m,a,b,r,R=r)=>rod(shell,m,[aft+a,y,z],[aft+b,y,z],r,R,24)
  tube(body,-.554,-.425,.082,.117)
  tube(body,-.425,-.148,.117)
  tube(alloy,-.15,-.072,.106,.083)
  tube(black,-.071,-.015,.082,.064)
  for(const a of [-.409,-.203])tube(brass,a,a+.021,.119)
  for(const side of [-1,1]){
   const fin=box(shell,body,aft-.33,y,z+side*.151,.303,.021,.149)
   fin.rotation.y=side*.238
   box(shell,alloy,aft-.312,y+.014,z+side*.129,.082,.011,.018)
  }
  ring(shell,alloy,aft-.012,y,z,.064,.012,'x',24)
  tube(black,-.03,-.01,.058)
 }
 batch(shell,false)
}

// White display smoke. Store positions in the world so previous turns remain
// visible after rolling out. Each batch uses one draw call, even on phones.
export function displaySmoke(scene,profile,small=false){
 const rand=rng(2188),max=small?930:1650,lifetime=small?8:12
 const paintCloud=paint(128,128,c=>{
  for(let i=0;i<260;i++){
   const a=rand()*tau,d=Math.sqrt(rand())*41,x=64+d*Math.cos(a),y=64+d*Math.sin(a)
   const grad=c.createRadialGradient(x,y,0,x,y,10+rand()*13)
   grad.addColorStop(0,'rgba(255,255,255,.43)');grad.addColorStop(1,'rgba(230,233,240,0)')
   c.fillStyle=grad;c.fillRect(x-24,y-24,48,48)
  }
 },false)
 return combine(profile.smokePorts.map(port=>emitter(scene,port,paintCloud,max,lifetime,small)))
}
function combine(list){
 return {reset(){for(const obj of list)obj.reset()},update(f){for(const obj of list)obj.update(f)}}
}
function emitter(scene,port,paintCloud,max,lifetime,small){
 const g=new T.InstancedBufferGeometry()
 T.BufferGeometry.prototype.copy.call(g,new T.PlaneGeometry(1,1))
 const data=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
 data.array.fill(-200);g.setAttribute('puff',data)
 const timer={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{cloud:{value:paintCloud},daylight:day.uniforms.daylight,clock:timer,life:{value:lifetime}},
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`attribute vec4 puff; uniform float clock,life; varying vec2 v; varying float fade,light;
  void main(){
   float age=clock-puff.w;
   if(age<0.||age>=life){gl_Position=vec4(2.,2.,2.,1.);return;}
   float n=sin(puff.w*29.74+puff.x),m=cos(puff.w*35.2);
   float t=age/life;
   vec3 wind=vec3(.64+.14*n,.49+.13*m,.25+.23*sin(puff.w*3.))*age+vec3(n,m,0.)*min(.43,age*1.3);
   vec4 p=modelViewMatrix*vec4(puff.xyz+wind,1.);
   float width=1.1+min(age*13.,4.4)+age*(1.25+.49*m);
   float a=n*3.14+.21*age*m;
   vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
   p.xy+=q*width;
   v=uv;
   fade=(1.-smoothstep(.26,1.,t))*(.79-.45*sqrt(t))*smoothstep(.35,3.,-p.z);
   light=.889+.058*q.y+.026*m;
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`uniform sampler2D cloud;uniform float daylight;varying vec2 v;varying float fade,light;
   void main(){
    vec4 tex=texture2D(cloud,v);
    float a=tex.a*fade*(1.-smoothstep(.18,.5,length(v-.5)));
    gl_FragColor=vec4(vec3(light,light+.008,light+.013)*mix(.16,1.,daylight),a);
   }`
 })
 const obj=new T.Mesh(g,material)
 obj.visible=false;obj.frustumCulled=false;obj.renderOrder=2
 scene.add(obj)
 let head=0,count=0,prev=-1,recent=-100
 const anchor=V(...port),at=V(),last=V(),point=V()
 function reset(){
  head=count=0;prev=-1;recent=-100;obj.visible=false;g.instanceCount=0
 }
 function update(f){
  const time=timer.value=f.time
  if(f.smoke&&f.phase>=4&&!f.crash){
   at.copy(anchor).applyQuaternion(f.att).add(f.pos)
   const delta=prev<0?0:time-prev
   const distance=prev<0?0:at.distanceTo(last)
   if(prev<0||distance>.39||delta>.074){
    const n=Math.max(1,Math.min(100,Math.ceil(distance/(small?1.13:.91))))
    for(let i=1;i<=n;i++){
     const u=i/n
     point.lerpVectors(last,at,u)
     data.setXYZW(head,point.x,point.y,point.z,time-(1-u)*delta)
     head=(head+1)%max;count=Math.min(max,count+1)
    }
    g.instanceCount=count;data.needsUpdate=true
    prev=recent=time;last.copy(at)
   }
  }else prev=-1
  obj.visible=time-recent<lifetime
 }
 return {reset,update}
}
