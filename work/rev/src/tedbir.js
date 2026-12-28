// Countermeasures: flares draw off heat seekers, chaff draws off radar missiles.
import * as T from 'three'

export const radarGuided=name=>/AIM-120|AIM-7|GÖKDOĞAN|Meteor|48N6|SİPER/.test(name)
export const carried=profile=>profile.phantom?{flare:60,chaff:90}:profile.typhoon?{flare:64,chaff:80}:{flare:60,chaff:60}

// One cloud of points is one draw call, however many sparks are in it.
export function cloud(scene,fire,N=fire?260:700,most=220){
 const at=new Float32Array(N*3),size=new Float32Array(N),tint=new Float32Array(N*4)
 const g=new T.BufferGeometry(),attr=(name,data,n)=>g.setAttribute(name,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage))
 attr('position',at,3);attr('size',size,1);attr('tint',tint,4)
 const uniforms={uScale:{value:500}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending,
  vertexShader:`attribute float size;attribute vec4 tint;varying vec4 v;uniform float uScale;
   void main(){v=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*uScale/max(.5,-mv.z),1.,${most.toFixed(1)});}`,
  fragmentShader:`varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=v.a*(1.-smoothstep(.2,1.,d));if(a<.01)discard;
   gl_FragColor=vec4(${fire?'mix(vec3(1.),v.rgb,smoothstep(.05,.5,d))':'v.rgb'},a);}`})
 const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=5;scene.add(points)
 const buffer=new T.Vector2()
 points.onBeforeRender=(renderer,_,camera)=>{renderer.getDrawingBufferSize(buffer);uniforms.uScale.value=camera.projectionMatrix.elements[5]*buffer.y*.5}
 const pool=Array.from({length:N},()=>({pos:new T.Vector3(),vel:new T.Vector3(),age:1,life:0}))
 let next=0
 return {
  add(pos,vel,o){const p=pool[next++%N];p.pos.copy(pos);p.vel.copy(vel);Object.assign(p,o);p.age=0;return p},
  update(dt,light){
   let live=0
   for(const [i,p] of pool.entries()){
    if(p.age>=p.life){size[i]=0;tint[i*4+3]=0;continue}
    p.age+=dt;live++
    const k=Math.min(1,p.age/p.life)
    p.vel.multiplyScalar(Math.exp(-p.drag*dt));p.vel.y-=p.fall*dt;p.pos.addScaledVector(p.vel,dt)
    at[i*3]=p.pos.x;at[i*3+1]=p.pos.y;at[i*3+2]=p.pos.z
    size[i]=p.from+(p.to-p.from)*k
    const shade=fire?1:.3+.7*light,twinkle=p.glint?(Math.random()<.45?.15:1):1
    tint[i*4]=p.rgb[0]*shade;tint[i*4+1]=p.rgb[1]*shade;tint[i*4+2]=p.rgb[2]*shade
    tint[i*4+3]=p.alpha*twinkle*Math.min(1,(1-k)*2.5)
    if(p.trail){p.puff+=dt;while(p.puff>.035){p.puff-=.035;p.trail()}}
   }
   points.visible=live>0
   if(live)for(const name of ['position','size','tint'])g.attributes[name].needsUpdate=true
  }}
}

export function countermeasures(scene,body,f,profile,{notify,say,share,dropped,fx}){
 const max=carried(profile),fire=cloud(scene,true),haze=cloud(scene,false),queue=[]
 const v=new T.Vector3(),w=new T.Vector3()
 const refill=()=>{f.flares=max.flare;f.chaff=max.chaff}
 refill();f.flareAt=f.chaffAt=-99
 function spawn(kind,pos,vel){
  if(kind==='flare'){
   const spark=fire.add(pos,vel,{life:3.8,drag:.075,fall:4.6,from:3.4,to:1.6,rgb:[1,.62,.22],alpha:1,puff:0})
   spark.trail=()=>{
    w.set((Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2)
    haze.add(spark.pos,w,{life:1.8,drag:1,fall:-.6,from:.9,to:4.6,rgb:[.9,.9,.92],alpha:.46,trail:null})
   }
   // a wide soft halo travels with the burning pellet
   fire.add(pos,vel,{life:3.4,drag:.075,fall:4.6,from:8,to:4,rgb:[1,.42,.1],alpha:.3,trail:null})
   return spark
  }
  let head=null
  for(let i=0;i<46;i++){
   w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(26).add(vel)
   const p=haze.add(pos,w,{life:1.3+Math.random()*1.4,drag:.09,fall:1.5,from:.28,to:.5,rgb:[1,1,1],alpha:1,glint:true,trail:null});head??=p
  }
  w.copy(vel).multiplyScalar(.96);haze.add(pos,w,{life:2,drag:.09,fall:1,from:1.5,to:9,rgb:[.82,.84,.86],alpha:.34,glint:false,trail:null})
  return head
 }
 // Ejected down and outward from the belly, one side after the other.
 function eject(kind,side){
  body.updateMatrixWorld()
  // The Typhoon: flares from the flaperon fairings, chaff from the wing-tip pods.
  const pos=(profile.decoys?new T.Vector3(...profile.decoys[kind]).multiply(w.set(side,1,1)):new T.Vector3(side*1.25,profile.phantom?1.5:1.6,2.4)).applyMatrix4(body.matrixWorld)
  v.set(side*(kind==='flare'?11:6),kind==='flare'?-5:-3,3).applyQuaternion(body.quaternion)
  const vel=f.vel.clone().add(v)
  return {pos,vel,spark:spawn(kind,pos,vel)}
 }
 function drop(kind){
  if(f.onGround||f.crash){notify('Yerde karşı tedbir atılmaz');return false}
  const key=kind==='flare'?'flares':'chaff'
  if(f[key]<=0){notify((kind==='flare'?'Flare':'Chaff')+' bitti · apronda ikmal edilir');say('w.empty');return false}
  const n=Math.min(f[key],kind==='flare'?4:2);f[key]-=n
  f[kind+'At']=f.time
  for(let i=0;i<n;i++)queue.push({kind,at:f.time+i*.12,side:i%2?1:-1,first:i===0})
  say('w.'+kind);fx?.pop(kind)
  return true
 }
 return {drop,
  // another pilot's salvo, as reported over the network
  remote(kind,pos,vel){
   let head=null
   for(const side of [-1,1]){w.set(side*11,-5,0);const s=spawn(kind,pos,vel.clone().add(w));head??=s}
   return head
  },
  update(dt,light=1){
   // Parked and stopped, the ground crew reload the dispensers.
   if(f.onGround&&f.speed<.6&&(f.flares<max.flare||f.chaff<max.chaff)){refill();notify('Karşı tedbirler ikmal edildi')}
   if(queue.length&&queue[0].at>f.time+2)queue.length=0
   while(queue.length&&queue[0].at<=f.time){
    const q=queue.shift(),out=eject(q.kind,q.side)
    if(q.first){share(q.kind,out.pos,out.vel,!!dropped(q.kind,out.spark))}
   }
   fire.update(dt,light);haze.update(dt,light)
  },
  // A saved flight carries on with what it had; an old save without counts gets a full set.
  resume(){queue.length=0;f.flareAt=f.chaffAt=-99;if(!Number.isInteger(f.flares)||f.flares<1&&f.onGround)f.flares=max.flare;if(!Number.isInteger(f.chaff)||f.chaff<1&&f.onGround)f.chaff=max.chaff},
  reset(){refill();queue.length=0;f.flareAt=f.chaffAt=-99}}
}
