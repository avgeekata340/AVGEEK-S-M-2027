// Countermeasures: flares draw off heat seekers, chaff draws off radar missiles.
import * as T from 'three'
import {billow} from './alev.js'

export const radarGuided=name=>/AIM-120|AIM-7|GÖK(?:DOĞAN|HAN|BORA)|Meteor|48N6|SİPER/.test(name)
export const carried=profile=>profile.phantom?{flare:60,chaff:90}:profile.typhoon?{flare:64,chaff:80}:{flare:60,chaff:60}

// One cloud of points is one draw call, however many sparks are in it.
export function cloud(scene,fire,N=fire?420:320,most=fire?900:220){
 const at=new Float32Array(N*3),size=new Float32Array(N),tint=new Float32Array(N*4)
 const g=new T.BufferGeometry(),attr=(name,data,n)=>g.setAttribute(name,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage))
 attr('position',at,3);attr('size',size,1);attr('tint',tint,4)
 const uniforms={uScale:{value:500},uTime:{value:0}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending,
  vertexShader:`attribute float size;attribute vec4 tint;varying vec4 v;uniform float uScale;
   void main(){v=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*uScale/max(.5,-mv.z),1.,${most.toFixed(1)});}`,
  fragmentShader:fire?`varying vec4 v;uniform float uTime;
   // Burning magnesium: a blinding pellet, a glare that thins out and a few unsteady rays.
   void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p);if(d>1.)discard;float w=atan(p.y,p.x),k=fract(v.b*91.7)*6.283;
    float core=exp(-d*d*260.),glare=.6*exp(-d*13.)+.13*exp(-d*4.2);
    float rays=exp(-d*6.5)*(pow(abs(cos(w*2.+k)),46.)*.5+pow(abs(cos(w*3.5+k*2.+sin(uTime*19.)*.12)),22.)*.22);
    float edge=(1.-d)*(1.-d);vec3 c=vec3(1.,.97,.9)*core*2.2+mix(v.rgb,vec3(1.,.9,.72),exp(-d*16.))*(glare+rays)*edge;
    gl_FragColor=vec4(c*v.a,1.);}`:`varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=v.a*(1.-smoothstep(.2,1.,d));if(a<.01)discard;gl_FragColor=vec4(v.rgb,a);}`})
 if(fire){m.blending=T.CustomBlending;m.blendSrc=m.blendDst=T.OneFactor}
 const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=5;scene.add(points)
 const buffer=new T.Vector2()
 points.onBeforeRender=(renderer,_,camera)=>{renderer.getDrawingBufferSize(buffer);uniforms.uScale.value=camera.projectionMatrix.elements[5]*buffer.y*.5}
 const pool=Array.from({length:N},()=>({pos:new T.Vector3(),vel:new T.Vector3(),age:1,life:0}))
 let next=0
 return {
  add(pos,vel,o){const p=pool[next++%N];p.pos.copy(pos);p.vel.copy(vel);p.flare=false;p.glint=false;p.trail=null;p.puff=0;Object.assign(p,o);p.age=0;return p},
  update(dt,light){
   let live=0;uniforms.uTime.value+=dt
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
    if(p.flare){// lights with a flash, burns unsteadily, dies down red
     const lit=Math.min(1,p.age*14),dying=Math.min(1,(1-k)*4),shake=.86+.14*Math.sin(p.age*83+i)*Math.sin(p.age*37+i*2)+.1*(Math.random()-.5)
     size[i]*=lit*(1+.7*Math.exp(-p.age*16))*(.35+.65*dying)*shake;tint[i*4+1]*=.45+.55*dying;tint[i*4+2]*=dying
    }
    // The trail is laid along the way flown, so it is a ribbon and not a row of dots.
    if(p.trail){const v=p.vel.length();p.puff+=v*dt;while(p.puff>p.gap){p.puff-=p.gap;p.trail(p.puff/Math.max(1,v),p)}}
   }
   points.visible=live>0
   if(live)for(const name of ['position','size','tint'])g.attributes[name].needsUpdate=true
  }}
}

export function countermeasures(scene,body,f,profile,{notify,say,share,dropped,fx,glow,touch=false}){
 const max=carried(profile),fire=cloud(scene,true),foil=cloud(scene,false),haze=billow(scene,touch?800:2400),queue=[],burning=[]
 const v=new T.Vector3(),w=new T.Vector3(),at=new T.Vector3()
 const refill=()=>{f.flares=max.flare;f.chaff=max.chaff}
 refill();f.flareAt=f.chaffAt=-99
 function spawn(kind,pos,vel){
  if(kind==='flare'){
   // A cartridge: it falls behind at once, tumbles, drips sparks and leaves dense white smoke.
   const spark=fire.add(pos,vel,{life:4.1+.5*Math.random(),drag:.5,fall:5.4,from:15,to:12,rgb:[1,.56+.06*Math.random(),.2+.03*Math.random()],alpha:1,flare:true,gap:touch?3.4:1.3})
   const spin=Math.random()*6.3,rate=9+7*Math.random()
   spark.trail=(late,p)=>{
    const k=p.age*rate+spin;w.set(Math.cos(k)*1.6+(Math.random()-.5)*2.2,Math.sin(k)*1.6+(Math.random()-.5)*2.2,(Math.random()-.5)*2.2).addScaledVector(p.vel,.05)
    at.copy(p.pos).addScaledVector(p.vel,-late)
    haze.add(at,w,{life:2.1+1.5*Math.random(),drag:1.3,fall:-.5,from:(touch?4.4:2.9)+.8*Math.random(),to:7.5+4*Math.random(),rgb:[.98,.98,1],lit:.95,heat:.5,cool:60,alpha:.5})
    if(Math.random()<(touch?.03:.07)){w.set((Math.random()-.5)*13,(Math.random()-.5)*13,(Math.random()-.5)*13).addScaledVector(p.vel,.75);fire.add(at,w,{life:.35+.5*Math.random(),drag:1.2,fall:9.8,from:2.6,to:.8,rgb:[1,.5,.14],alpha:.75})}
   }
   burning.push(spark)
   // The charge that throws it out.
   for(let i=0;i<5;i++){w.set((Math.random()-.5)*7,(Math.random()-.5)*7,(Math.random()-.5)*7).addScaledVector(vel,.9);haze.add(pos,w,{life:.7+.5*Math.random(),drag:2.6,fall:-.3,from:.5,to:2.6,g:.42,heat:1.1,cool:42,alpha:.42})}
   return spark
  }
  let head=null
  for(let i=0;i<46;i++){
   w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(26).add(vel)
   const p=foil.add(pos,w,{life:1.3+Math.random()*1.4,drag:.09,fall:1.5,from:.28,to:.5,rgb:[1,1,1],alpha:1,glint:true,trail:null});head??=p
  }
  for(let i=0;i<4;i++){w.set((Math.random()-.5)*6,(Math.random()-.5)*6,(Math.random()-.5)*6).addScaledVector(vel,.93);haze.add(pos,w,{life:1.5+Math.random(),drag:.5,fall:.6,from:1,to:6,rgb:[.7,.72,.75],alpha:.2})}
  return head
 }
 // Ejected down and outward from the belly, one side after the other.
 function eject(kind,side){
  // The aircraft root and particles share scene coordinates. matrixWorld would
  // apply the moving terrain origin twice, also corrupting replay and network positions.
  body.updateMatrix()
  // The Typhoon: flares from the flaperon fairings, chaff from the wing-tip pods.
  const pos=(profile.decoys?new T.Vector3(...profile.decoys[kind]).multiply(w.set(side,1,1)):new T.Vector3(side*1.25,profile.phantom?1.5:1.6,2.4)).applyMatrix4(body.matrix)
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
   fire.update(dt,light);foil.update(dt,light);haze.update(dt,light)
   // The nearest burning one lights the belly it came from.
   let best=null,least=70;for(let i=burning.length-1;i>=0;i--){const s=burning[i];if(!s.flare||s.age>=s.life){burning.splice(i,1);continue}const d=s.pos.distanceTo(f.pos);if(d<least){least=d;best=s}}
   if(best&&!touch)glow?.(best.pos,.028*(1-least/70)*Math.min(1,best.age*9)*(1.4-light*.7))
  },
  // A saved flight carries on with what it had; an old save without counts gets a full set.
  resume(){queue.length=0;f.flareAt=f.chaffAt=-99;if(!Number.isInteger(f.flares)||f.flares<1&&f.onGround)f.flares=max.flare;if(!Number.isInteger(f.chaff)||f.chaff<1&&f.onGround)f.chaff=max.chaff},
  reset(){refill();queue.length=0;f.flareAt=f.chaffAt=-99}}
}
