// Condensation over the wings and vortex cores off the tips. In hard turns the
// pressure above a wing drops far enough for the moisture in the air to show.
import * as T from 'three'
import {clamp,blob} from './geo.js'

// Rubber burning off as the tyres spin up on touchdown.
// wheels: [half track, z of the main wheels]
export function tyreSmoke(scene,body,wheels){
 const map=blob('#ffffff'),pool=Array.from({length:matchMedia('(pointer:coarse)').matches?90:170},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map,color:0xd9dbdd,transparent:true,depthWrite:false,opacity:0}))
  s.visible=false;scene.add(s);return {s,v:new T.Vector3(),age:9,life:1,size:1,dense:0}
 })
 let wade=0,next=0,contact=0,burst=0,due=0,side=1
 // The scene itself shifts with the floating origin, so places stay in its own axes.
 const at=new T.Vector3()
 function puff(f,dense){
  const p=pool[next++%pool.length];side=-side
  at.set(side*wheels[0]+(Math.random()-.5)*.35,.2,wheels[1]+Math.random()*.6).applyMatrix4(body.matrix)
  p.s.position.copy(at);p.v.copy(f.vel).multiplyScalar(.16+.1*Math.random())
  p.v.x+=(Math.random()-.5)*2.5;p.v.z+=(Math.random()-.5)*2.5;p.v.y=1+Math.random()*1.6
  p.age=0;p.life=1.1+Math.random()*.9;p.size=.5+Math.random()*.5;p.dense=dense;p.wash=0;p.s.visible=true
 }
 const big=wheels[0]>2?1.9:1
 function spray(f,wash){
  const p=pool[next++%pool.length];side=-side
  at.set(side*wheels[0]+(Math.random()-.5)*wheels[0]*.35,.12,wheels[1]+.6+Math.random()*2).applyMatrix4(body.matrix)
  p.s.position.copy(at);const keep=.3+.3*Math.random(),out=(Math.random()-.35)*5*wash*side,h=f.heading*Math.PI/180
  p.v.copy(f.vel).multiplyScalar(keep);p.v.x+=Math.cos(h)*out;p.v.z+=Math.sin(h)*out;p.v.y=(1.6+3.6*Math.random())*(.35+wash)
  p.age=0;p.life=.7+Math.random()*.7;p.size=(.6+.8*Math.random())*big;p.dense=.24+.2*wash;p.wash=(1+wash)*big;p.s.visible=true
 }
 return {update(f,dt,light=1){
  if(f.contactId<contact)contact=f.contactId
  if(f.contactId>contact){contact=f.contactId;burst=f.time+.35+.4*clamp(f.touch)}
  if(dt&&f.onGround&&!f.crash){
   // a thick burst on contact, then a thin wisp under hard braking
   const rate=f.time<burst?52:f.brake>.6&&f.speed>38?9:0
   due+=rate*dt
   // On wet tarmac the wheels throw the water up behind them in a long white fan.
   const wash=(f.wet||0)*clamp((f.speed-9)/45);if(wash>.02){wade+=(35+(pool.length-56)*.95)*wash*dt;body.updateMatrix();while(wade>=1){wade--;spray(f,wash)}}
   while(due>=1){due--;body.updateMatrix();puff(f,f.time<burst?.5:.22)}
  }
  for(const p of pool){
   if(!p.s.visible)continue
   p.age+=dt
   if(p.age>=p.life){p.s.visible=false;continue}
   const k=p.age/p.life
   p.s.position.addScaledVector(p.v,dt);p.v.multiplyScalar(Math.exp(-2.2*dt));if(p.wash)p.v.y-=5.5*dt
   const size=p.size+(p.wash?2.3*p.wash:3.4)*k;p.s.scale.set(size,size,1)
   p.s.material.opacity=p.dense*(1-k)*Math.min(1,k*9);p.s.material.color.setScalar((p.wash?.1:.25)+(p.wash?.68:.62)*light)
  }
 }}
}
// wing: {root:[x,leading z,trailing z,y], tip:[x,leading z,trailing z,y]}
// Any hard manoeuvre makes it: a pull, a push over, or a sharp roll either way.
// The cloud sits on the side of the wing where the pressure is low.
export function vapor(scene,body,wing,prefs={}){
 const uniforms={uTime:{value:0},uPower:{value:new T.Vector2()},uSide:{value:1},uLight:{value:1}}
 const noise=`float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float fbm(vec2 p){return .5*n(p)+.27*n(p*2.1+3.7)+.15*n(p*4.3+9.1)+.08*n(p*8.7+1.3);}`
 const cloud=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec2 st;attribute float layer,rise,hand;varying vec2 v;varying float k,power;
   uniform float uTime,uSide;uniform vec2 uPower;
   void main(){v=st;k=layer;power=hand<0.?uPower.x:uPower.y;vec3 p=position;
    float lift=rise*(.45+.55*power)+layer*(.05+.34*st.y*st.y*power);
    p.y+=uSide*(lift+sin(st.y*8.-uTime*27.+st.x*6.+layer)*.045*st.y*(1.+layer*.4));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float uTime,uLight;varying vec2 v;varying float k,power;${noise}
   void main(){
    // torn, streaming cloud: fine across the wing, drawn out along the flow
    vec2 q=vec2(v.x*8.+k*3.7,v.y*2.6-uTime*8.5);
    float warp=n(q*.7+vec2(uTime*2.3,k));
    float puff=fbm(q+vec2(warp*1.3,warp*.8));
    float front=.03+.1*n(vec2(v.x*13.+k,uTime*5.));
    float edge=smoothstep(front,front+.13,v.y)*(1.-smoothstep(.42+.2*power,1.,v.y+.22*(puff-.5)));
    edge*=smoothstep(0.,.05,v.x)*(1.-smoothstep(.86,1.,v.x));
    float a=edge*smoothstep(.55-.45*power,.8,puff+.12*power)*min(1.,power*1.25)*(.66-.06*k);
    if(a<.008)discard;
    float shade=.8+.2*smoothstep(.3,.75,puff);
    gl_FragColor=vec4(vec3(.95,.965,.985)*shade*uLight,a);
   }`})
 const group=new T.Group();group.visible=false;scene.add(group)
 const {root,tip}=wing,N=16,M=14
 for(const s of [-1,1]){
  const pos=[],st=[],lay=[],up=[],hand=[],idx=[]
  for(let layer=0;layer<5;layer++){
   const base=pos.length/3
   for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const u=i/N,c=j/M,le=root[1]+(tip[1]-root[1])*u,te=root[2]+(tip[2]-root[2])*u
    // From the root forward it covers the shoulder as well, where the flow is fastest.
    const inner=root[0]*.55,x=inner+(tip[0]-inner)*u
    pos.push(s*x,root[3]+(tip[3]-root[3])*u,le+(te+1.9-.8*u-le)*c)
    up.push(.1+.09*layer+(.42-.24*u)*Math.sin(Math.PI*Math.min(1,c*1.25))+(u<.2?(.2-u)*1.6:0));hand.push(s)
    st.push(u,c);lay.push(layer)
   }
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=base+i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,a+1,b,b+1)}
  }
  const g=new T.BufferGeometry(),put=(n,d,k)=>g.setAttribute(n,new T.Float32BufferAttribute(d,k))
  put('position',pos,3);put('st',st,2);put('layer',lay,1);put('rise',up,1);put('hand',hand,1);g.setIndex(idx)
  const m=new T.Mesh(g,cloud);m.renderOrder=4;m.frustumCulled=false;group.add(m)
 }
 // Cloud torn off the wings and left behind in the air.
 const MAX=240,at=new Float32Array(MAX*3),info=new Float32Array(MAX*3),pool=Array.from({length:MAX},()=>({p:new T.Vector3(),v:new T.Vector3(),age:1,life:0,size:1,dense:0,seed:0}))
 const pg=new T.BufferGeometry()
 pg.setAttribute('position',new T.BufferAttribute(at,3).setUsage(T.DynamicDrawUsage));pg.setAttribute('info',new T.BufferAttribute(info,3).setUsage(T.DynamicDrawUsage))
 const pu={uScale:{value:500},uLight:uniforms.uLight}
 const shed=new T.Points(pg,new T.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 info;varying float a,s;uniform float uScale;
   void main(){a=info.y;s=info.z;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(info.x*uScale/max(1.,-mv.z),260.);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform float uLight;varying float a,s;${noise}
   void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.,m=fbm(c*3.+s*17.);float k=a*(1.-smoothstep(.15,.95,d+.5*(m-.45)))*(.45+m);if(k<.006)discard;
    gl_FragColor=vec4(vec3(.95,.965,.985)*(.84+.16*m)*uLight,k);}`}))
 shed.frustumCulled=false;shed.renderOrder=4;shed.visible=false;scene.add(shed)
 const buffer=new T.Vector2()
 shed.onBeforeRender=(r,_,c)=>{r.getDrawingBufferSize(buffer);pu.uScale.value=c.projectionMatrix.elements[5]*buffer.y*.5}
 let next=0,due=0
 // Tip vortices: a ribbon left behind in the air at each wing tip.
 const COUNT=64,LIFE=1.5
 const ribbon=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute float fade,side;varying float a;varying float x;void main(){a=fade;x=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uLight;varying float a,x;void main(){float k=a*(1.-x*x);if(k<.004)discard;gl_FragColor=vec4(vec3(.95,.965,1.)*uLight,k);}`})
 const trails=[-1,1].map(s=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*6),3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('fade',new T.BufferAttribute(new Float32Array(COUNT*2),1).setUsage(T.DynamicDrawUsage))
  g.setAttribute('side',new T.BufferAttribute(Float32Array.from({length:COUNT*2},(_,i)=>i%2*2-1),1))
  const idx=[];for(let i=0;i<COUNT-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(idx)
  const m=new T.Mesh(g,ribbon);m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m)
  return {mesh:m,hand:s,at:new T.Vector3(s*(tip[0]+.05),tip[3],tip[2]-.2),points:[],last:-9}
 })
 // The cloud that stands around the body while it passes through the speed of sound:
 // a thin skirt opening from the canopy back to the fin, with a sharp, flat rear edge.
 const skirt={value:0},hood=new T.Mesh(new T.LatheGeometry([[.95,-2.2],[1.5,-1.2],[2.35,0],[3.3,1.15],[4.15,2.05],[4.75,2.6]].map(q=>new T.Vector2(...q)),72).rotateX(Math.PI/2),new T.ShaderMaterial({uniforms:{...uniforms,uSkirt:skirt},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;varying float vRim;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vRim=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
  fragmentShader:noise+`uniform float uTime,uSkirt,uLight;varying vec2 vUv;varying float vRim;void main(){
   float a=vUv.x*6.2832,m=fbm(vec2(cos(a)*3.+uTime*.7,sin(a)*3.+vUv.y*2.-uTime*5.)),streak=fbm(vec2(a*5.,vUv.y*1.5-uTime*7.));
   float k=uSkirt*smoothstep(.02,.5,vUv.y)*(1.-smoothstep(.74,1.,vUv.y+.5*(m-.5)+.18*(streak-.5)))*smoothstep(.2,.85,m*.75+streak*.5)*(.55+.9*m)*mix(.8,1.,vRim);
   if(k<.006)discard;gl_FragColor=vec4(vec3(.95,.965,1.)*uLight,min(k*.95,.86));}`}))
 hood.position.set(0,2.2,.6);hood.renderOrder=4;hood.frustumCulled=false
 const shell=new T.Group();shell.name='Ses hızı buharı';shell.add(hood);shell.visible=false;scene.add(shell)
 const side=new T.Vector3(),now=new T.Vector3(),along=new T.Vector3(),view=new T.Vector3(),power=[0,0]
 return {get power(){return Math.max(...power)},update(f,dt,inside,light=1,cam=null){
  const air=f.onGround||f.crash?0:clamp((f.ias-75)/55)*clamp((11500-f.pos.y)/3500)
  const pull=Math.max(clamp((f.nz-2.3)/3),clamp((f.aoa-.2)/.13)),push=clamp((.1-f.nz)/1.7),rolling=clamp((Math.abs(f.rollRate)-.95)/1.5)*.8
  for(const k of [0,1]){
   const s=k?1:-1,down=f.rollRate*s>0 // the wing going down meets the air at the higher angle
   const want=air*Math.min(1,Math.max(pull,push)+rolling*(down?1:.6))
   power[k]+=(want-power[k])*(1-Math.exp(-dt*(want>power[k]?11:3.4)))
  }
  const top=Math.max(...power);if(top>.03)uniforms.uSide.value+=((push>pull?-1:1)-uniforms.uSide.value)*(1-Math.exp(-dt*14))
  uniforms.uTime.value=f.time%64;uniforms.uPower.value.set(...power);uniforms.uLight.value=.25+.75*light
  group.visible=top>.02&&!inside;group.position.copy(body.position);group.quaternion.copy(body.quaternion)
  // humid air only: strongest just under Mach 1, gone again a little above it
  {const m=f.mach||0,want=f.typhoon&&!f.onGround&&!f.crash?clamp((m-.955)/.03)*clamp((1.075-m)/.045)*clamp((9000-f.pos.y)/3000):0
   skirt.value+=(want-skirt.value)*(1-Math.exp(-dt*5));shell.visible=skirt.value>.02&&!inside;shell.position.copy(body.position);shell.quaternion.copy(body.quaternion);hood.scale.set(1,1,.8+.25*clamp((m-.95)/.1))}
  body.updateMatrixWorld()
  if(dt&&!inside&&top>.12){
   due+=dt*(prefs.level<2?45:prefs.fast?85:150)*top
   while(due>=1){
    due--;const p=pool[next++%MAX],s=Math.random()*(power[0]+power[1])<power[0]?-1:1,u=Math.random()**1.3,k=power[s<0?0:1]
    p.p.set(s*(root[0]*.7+(tip[0]-root[0]*.7)*u),root[3]+uniforms.uSide.value*(.3+Math.random()*.45),root[2]+(tip[2]-root[2])*u-1.2+Math.random()*2.2).applyMatrix4(body.matrixWorld)
    p.p.addScaledVector(f.vel,-Math.random()*dt)
    p.v.copy(f.vel).multiplyScalar(.5+.25*Math.random());p.age=0;p.life=.16+.3*Math.random()*(.5+k);p.size=1.1+1.3*Math.random();p.dense=.42*k;p.seed=Math.random()
   }
  }else due=0
  let live=0
  for(let i=0;i<MAX;i++){
   const p=pool[i];p.age+=dt
   if(p.age>=p.life||inside){info[i*3+1]=0;continue}
   live++;const k=p.age/p.life;p.v.multiplyScalar(Math.exp(-5*dt));p.p.addScaledVector(p.v,dt)
   at[i*3]=p.p.x;at[i*3+1]=p.p.y;at[i*3+2]=p.p.z;info[i*3]=p.size*(1+1.9*k);info[i*3+1]=p.dense*(1-k)*Math.min(1,k*8+.2);info[i*3+2]=p.seed
  }
  shed.visible=live>0;if(live)pg.attributes.position.needsUpdate=pg.attributes.info.needsUpdate=true
  for(const t of trails){
   const p=t.points,strength=Math.max(power[t.hand<0?0:1],top*.6)
   if(p.length&&p[0].p.distanceTo(body.position)>600)p.length=0
   if(dt&&strength>.1&&!inside&&(f.time-t.last>=LIFE/COUNT||f.time<t.last)){
    now.copy(t.at).applyMatrix4(body.matrixWorld);t.last=f.time
    p.unshift({p:now.clone(),born:f.time,power:strength});if(p.length>COUNT-1)p.pop()
   }
   while(p.length&&(f.time-p.at(-1).born>LIFE||f.time<p.at(-1).born))p.pop()
   t.mesh.visible=p.length>1&&!inside
   if(!t.mesh.visible)continue
   const pos=t.mesh.geometry.attributes.position,fade=t.mesh.geometry.attributes.fade
   now.copy(t.at).applyMatrix4(body.matrixWorld)
   for(let i=0;i<COUNT;i++){
    // the newest point always sits on the wing tip itself
    const q=i?p[Math.min(i-1,p.length-1)]:{p:now,born:f.time,power:strength},r=p[Math.min(i,p.length-1)],age=clamp((f.time-q.born)/LIFE),w=.07+.42*age
    along.subVectors(q.p,r.p);if(along.lengthSq()<1e-6)along.copy(f.vel)
    if(cam)view.copy(cam.position).sub(q.p);else view.set(0,1,0)
    side.crossVectors(along,view);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize()
    pos.setXYZ(i*2,q.p.x-side.x*w,q.p.y-side.y*w,q.p.z-side.z*w);pos.setXYZ(i*2+1,q.p.x+side.x*w,q.p.y+side.y*w,q.p.z+side.z*w)
    const a=i<=p.length?.85*q.power*(1-age)**1.4:0
    fade.setX(i*2,a);fade.setX(i*2+1,a)
   }
   pos.needsUpdate=fade.needsUpdate=true
  }
 }}
}
