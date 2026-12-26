// Condensation over the wings and vortex cores off the tips. In hard turns the
// pressure above a wing drops far enough for the moisture in the air to show.
import * as T from 'three'
import {clamp,blob} from './geo.js'

// Rubber burning off as the tyres spin up on touchdown.
// wheels: [half track, z of the main wheels]
export function tyreSmoke(scene,body,wheels){
 const map=blob('#ffffff'),pool=Array.from({length:56},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map,color:0xd9dbdd,transparent:true,depthWrite:false,opacity:0}))
  s.visible=false;scene.add(s);return {s,v:new T.Vector3(),age:9,life:1,size:1,dense:0}
 })
 let next=0,contact=0,burst=0,due=0,side=1
 const at=new T.Vector3()
 function puff(f,dense){
  const p=pool[next++%pool.length];side=-side
  at.set(side*wheels[0]+(Math.random()-.5)*.35,.2,wheels[1]+Math.random()*.6).applyMatrix4(body.matrixWorld)
  p.s.position.copy(at);p.v.copy(f.vel).multiplyScalar(.16+.1*Math.random())
  p.v.x+=(Math.random()-.5)*2.5;p.v.z+=(Math.random()-.5)*2.5;p.v.y=1+Math.random()*1.6
  p.age=0;p.life=1.1+Math.random()*.9;p.size=.5+Math.random()*.5;p.dense=dense;p.s.visible=true
 }
 return {update(f,dt,light=1){
  if(f.contactId<contact)contact=f.contactId
  if(f.contactId>contact){contact=f.contactId;burst=f.time+.35+.4*clamp(f.touch)}
  if(dt&&f.onGround&&!f.crash){
   // a thick burst on contact, then a thin wisp under hard braking
   const rate=f.time<burst?52:f.brake>.6&&f.speed>38?9:0
   due+=rate*dt
   while(due>=1){due--;body.updateMatrixWorld();puff(f,f.time<burst?.5:.22)}
  }
  for(const p of pool){
   if(!p.s.visible)continue
   p.age+=dt
   if(p.age>=p.life){p.s.visible=false;continue}
   const k=p.age/p.life
   p.s.position.addScaledVector(p.v,dt);p.v.multiplyScalar(Math.exp(-2.2*dt))
   const size=p.size+3.4*k;p.s.scale.set(size,size,1)
   p.s.material.opacity=p.dense*(1-k)*Math.min(1,k*9);p.s.material.color.setScalar(.25+.62*light)
  }
 }}
}
// wing: {root:[x,leading z,trailing z,y], tip:[x,leading z,trailing z,y]}
export function vapor(scene,body,wing){
 const uniforms={uTime:{value:0},uPower:{value:0},uLight:{value:1}}
 const cloud=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec2 st;attribute float layer;varying vec2 v;varying float k;
   uniform float uTime,uPower;
   void main(){v=st;k=layer;vec3 p=position;
    // the cloud billows upward as it streams back
    p.y+=layer*(.12+.5*st.y*uPower)+sin(st.y*9.-uTime*31.+st.x*7.)*.05*layer*st.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float uTime,uPower,uLight;varying vec2 v;varying float k;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){
    vec2 q=vec2(v.x*9.+k*3.7,v.y*3.2-uTime*11.);
    float puff=.55*n(q)+.3*n(q*2.3+5.)+.15*n(q*5.1);
    float edge=smoothstep(0.,.16,v.y)*(1.-smoothstep(.55,1.,v.y))*smoothstep(0.,.08,v.x)*(1.-smoothstep(.8,1.,v.x));
    float a=edge*smoothstep(.62-.4*uPower,.95,puff)*uPower*(.5-.12*k);
    if(a<.01)discard;
    gl_FragColor=vec4(vec3(.93,.95,.98)*uLight,a);
   }`})
 const group=new T.Group();group.visible=false;scene.add(group)
 const {root,tip}=wing,N=14,M=10
 for(const s of [-1,1])for(let layer=0;layer<3;layer++){
  const pos=[],st=[],lay=[],idx=[]
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
   const u=i/N,c=j/M,le=root[1]+(tip[1]-root[1])*u,te=root[2]+(tip[2]-root[2])*u
   pos.push(s*(root[0]+(tip[0]-root[0])*u),root[3]+(tip[3]-root[3])*u+.14+.1*layer+.18*Math.sin(Math.PI*Math.min(1,c*1.4)),le+(te+.9-le)*c)
   st.push(u,c);lay.push(layer)
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('st',new T.Float32BufferAttribute(st,2))
  g.setAttribute('layer',new T.Float32BufferAttribute(lay,1));g.setIndex(idx);g.computeBoundingSphere()
  const m=new T.Mesh(g,cloud);m.renderOrder=4;m.frustumCulled=false;group.add(m)
 }
 // Tip vortices: a short ribbon left behind in the air at each wing tip.
 const COUNT=36,LIFE=.9
 const ribbon=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute float fade;varying float a;void main(){a=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uLight;varying float a;void main(){gl_FragColor=vec4(vec3(.94,.96,1.)*uLight,a);}`})
 const trails=[-1,1].map(s=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*6),3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('fade',new T.BufferAttribute(new Float32Array(COUNT*2),1).setUsage(T.DynamicDrawUsage))
  const idx=[];for(let i=0;i<COUNT-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(idx)
  const m=new T.Mesh(g,ribbon);m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m)
  return {mesh:m,at:new T.Vector3(s*(tip[0]+.05),tip[3],tip[2]-.2),points:[]}
 })
 const side=new T.Vector3(),now=new T.Vector3()
 let power=0
 return {update(f,dt,inside,light=1){
  // Past a limit only: high load or high angle of attack, with air moving.
  const load=clamp((Math.abs(f.nz)-3)/2.6),angle=clamp((f.aoa-.21)/.13)*clamp((f.ias-70)/50)
  const want=f.onGround||f.crash?0:Math.max(load*clamp((f.ias-90)/50),angle)*clamp((11000-f.pos.y)/3500)
  power+=(want-power)*(1-Math.exp(-dt*(want>power?9:4)))
  uniforms.uTime.value=f.time%64;uniforms.uPower.value=power;uniforms.uLight.value=.25+.75*light
  group.visible=power>.02&&!inside;group.position.copy(body.position);group.quaternion.copy(body.quaternion)
  body.updateMatrixWorld()
  for(const t of trails){
   const p=t.points
   if(p.length&&p[0].p.distanceTo(body.position)>600)p.length=0
   if(dt&&power>.12&&!inside){
    now.copy(t.at).applyMatrix4(body.matrixWorld)
    p.unshift({p:now.clone(),born:f.time,power});if(p.length>COUNT)p.pop()
   }
   while(p.length&&(f.time-p.at(-1).born>LIFE||f.time<p.at(-1).born))p.pop()
   t.mesh.visible=p.length>1&&!inside
   if(!t.mesh.visible)continue
   const pos=t.mesh.geometry.attributes.position,fade=t.mesh.geometry.attributes.fade
   side.set(1,0,0).applyQuaternion(body.quaternion)
   for(let i=0;i<COUNT;i++){
    const q=p[Math.min(i,p.length-1)],age=clamp((f.time-q.born)/LIFE),w=.05+.3*age
    pos.setXYZ(i*2,q.p.x-side.x*w,q.p.y-side.y*w,q.p.z-side.z*w);pos.setXYZ(i*2+1,q.p.x+side.x*w,q.p.y+side.y*w,q.p.z+side.z*w)
    const a=i<p.length?.55*q.power*(1-age)*clamp(i/2):0
    fade.setX(i*2,a);fade.setX(i*2+1,a)
   }
   pos.needsUpdate=fade.needsUpdate=true
  }
 }}
}
