// Fire and smoke as one cloud. A puff starts hot, cools through orange and dull
// red and goes on as smoke, so flame never ends in a hard bright rim.
import * as T from 'three'
import {day} from './daylight.js'
// Four torn, lumpy shapes in one small picture, drawn once: how thick the puff
// is, how bright its folds are, and which way its surface leans.
let sheet=null
function puffs(){
 if(sheet)return sheet
 const S=128,data=new Uint8Array(4*S*S*4),G=64,grid=new Float32Array(G*G);let n=77;const rand=()=>(n=(n*16807)%2147483647)/2147483647
 for(let i=0;i<G*G;i++)grid[i]=rand()
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const g=(a,b)=>grid[(b&63)*G+(a&63)];return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v}
 // Folded noise has round lumps with narrow creases, as boiling smoke has.
 const folds=(x,y)=>{let s=0,a=.5;for(let o=0;o<5;o++){s+=a*(1-Math.abs(noise(x,y)*2-1));x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return s}
 const h=new Float32Array(S*S),k=new Float32Array(S*S)
 for(let v=0;v<4;v++){
  const ox=v*13.7+2,oy=v*7.9+5
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const X=(x+.5)/S*2-1,Y=(y+.5)/S*2-1,bx=noise(X*1.7+ox,Y*1.7+oy)-.5,by=noise(X*1.7+ox+9,Y*1.7+oy+4)-.5,f=folds(X*1.5+ox+bx,Y*1.5+oy+by),r=Math.hypot(X+bx*.5,Y+by*.5)
   const rim=Math.max(0,1-Math.hypot(X,Y)**5);k[y*S+x]=f;h[y*S+x]=Math.max(0,Math.min(1,(1.02-r*1.12)*1.05+(f-.62)*1.15))*rim
  }
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const i=y*S+x,l=(a,b)=>{const j=Math.max(0,Math.min(S-1,b))*S+Math.max(0,Math.min(S-1,a));return h[j]*.7+k[j]*.6},X=(x+.5)/S*2-1,Y=(y+.5)/S*2-1
   const nx=Math.max(-1,Math.min(1,(l(x-2,y)-l(x+2,y))*2.6+X*.45)),ny=Math.max(-1,Math.min(1,(l(x,y-2)-l(x,y+2))*2.6+Y*.45)),o=4*((v>>1)*S*2*S+y*2*S+(v&1)*S+x)
   data[o]=255*h[i];data[o+1]=255*Math.max(0,Math.min(1,(k[i]-.3)*1.5));data[o+2]=127.5+127.5*nx;data[o+3]=127.5+127.5*ny
  }
 }
 sheet=new T.DataTexture(data,S*2,S*2);sheet.minFilter=T.LinearMipmapLinearFilter;sheet.magFilter=T.LinearFilter;sheet.generateMipmaps=true;sheet.needsUpdate=true;return sheet
}
export function billow(scene,N=1400){
 const g=new T.BufferGeometry(),data={position:[3],size:[1],tint:[4],look:[3]}
 for(const [name,d] of Object.entries(data)){d[1]=new Float32Array(N*d[0]);g.setAttribute(name,new T.BufferAttribute(d[1],d[0]).setUsage(T.DynamicDrawUsage))}
 const at=data.position[1],size=data.size[1],tint=data.tint[1],look=data.look[1]
 const uniforms={uScale:{value:500},uMap:{value:puffs()},uSun:{value:new T.Vector3(0,1,0)},uTint:{value:day.beams.color},uGlow:{value:1}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,premultipliedAlpha:true,
  vertexShader:`attribute float size;attribute vec4 tint;attribute vec3 look;varying vec4 v;varying vec3 w;varying float soft;uniform float uScale;
   void main(){v=tint;w=look;vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(.5,-mv.z);soft=smoothstep(size*.25,size*1.2+2.,d);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*uScale/d,1.,900.);if(v.a*soft<.004)gl_Position=vec4(9.,9.,9.,1.);}`,
  fragmentShader:`uniform sampler2D uMap;uniform vec3 uSun,uTint;uniform float uGlow;varying vec4 v;varying vec3 w;varying float soft;
   void main(){
    vec2 p=gl_PointCoord-.5;float c=cos(w.y),s=sin(w.y);p=mat2(c,-s,s,c)*p*.98+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;
    vec4 t=texture2D(uMap,(p+vec2(mod(floor(w.z),2.),floor(mod(w.z,4.)*.5)))*.5);
    // With age it is torn from its thin places inwards.
    float worn=w.z<4.?0.:floor(w.z*.25)/64.;float th=.05+.5*worn,a=v.a*soft*smoothstep(th,th+.5,t.r);if(a<.004)discard;
    float h=w.x*(.42+.8*t.g)*(.75+.35*t.r);vec3 fire=mix(vec3(.42,.045,.01),vec3(1.,.36,.05),smoothstep(.12,.5,h));fire=mix(fire,vec3(1.,.83,.5),smoothstep(.5,1.02,h));
    float e=smoothstep(.04,.3,h);
    // Every puff is a heap of balls: bright towards the sun, blue-grey on the far
    // side, and glowing at its thin edge when the sun stands behind it.
    vec2 q=(t.ba*2.-1.)*mat2(c,-s,s,c);vec3 n=normalize(vec3(q.x,-q.y,sqrt(max(.05,1.-dot(q,q)))));
    float sun=smoothstep(-.35,.95,dot(n,uSun)),rim=pow(max(0.,-uSun.z),3.)*(.3+.75*(1.-t.r));
    vec3 smoke=v.rgb*(mix(vec3(.56,.62,.72),vec3(.72),.5-.5*uGlow)+(uTint*(.72*sun+rim))*uGlow+.16*t.g);
    gl_FragColor=vec4(mix(smoke,fire*1.12,e)*a,a*mix(1.,.72,e));}`})
 const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=5;points.visible=false;scene.add(points)
 const buffer=new T.Vector2()
 points.onBeforeRender=(renderer,_,camera)=>{renderer.getDrawingBufferSize(buffer);uniforms.uScale.value=camera.projectionMatrix.elements[5]*buffer.y*.5;uniforms.uSun.value.copy(day.uniforms.sunDir.value).transformDirection(camera.matrixWorldInverse);uniforms.uGlow.value=day.light}
 const pool=Array.from({length:N},(_,i)=>({pos:new T.Vector3(),vel:new T.Vector3(),age:1,life:0,spin:Math.random()*6.3,turn:0,kind:i%4}))
 let next=0
 // heat 1 is white hot · cool: how fast it loses that · floor: lowest ground under it
 return {
  add(pos,vel,o){const p=pool[next++%N];p.pos.copy(pos);p.vel.copy(vel);p.heat=0;p.cool=1;p.drag=1;p.fall=0;p.trail=null;p.rgb=null;p.lit=0;p.floor=-1e9;p.alpha=.6;p.g=.12;p.warm=.03;p.puff=0;p.fresh=0;p.turn=(Math.random()-.5)*1.4;Object.assign(p,o);p.age=0;return p},
  update(dt,light){
   let live=0
   for(let i=0;i<N;i++){
    const p=pool[i]
    if(p.age>=p.life){size[i]=0;tint[i*4+3]=0;continue}
    if(p.fresh)p.age+=dt;live++
    const k=Math.min(1,p.age/p.life),grow=p.from+(p.to-p.from)*(1-(1-k)**2.2)
    if(p.fresh){p.vel.multiplyScalar(Math.exp(-p.drag*dt));p.vel.y-=p.fall*dt;p.pos.addScaledVector(p.vel,dt);p.spin+=p.turn*dt*(1-k)}
    p.fresh=1
    at[i*3]=p.pos.x;at[i*3+1]=Math.max(p.pos.y,p.floor+grow*.3);at[i*3+2]=p.pos.z;size[i]=grow
    const shade=p.g*(.3+.7*light);if(p.rgb){const l=.2+.8*light+p.lit*Math.exp(-p.age*2.2)*(1-light);tint[i*4]=p.rgb[0]*l;tint[i*4+1]=p.rgb[1]*(l-.2*p.lit*(1-light)*Math.exp(-p.age*2.2));tint[i*4+2]=p.rgb[2]*(l-.45*p.lit*(1-light)*Math.exp(-p.age*2.2))}else{tint[i*4]=shade+p.warm*light;tint[i*4+1]=shade+p.warm*.72*light;tint[i*4+2]=shade+p.warm*.45*light}
    tint[i*4+3]=p.alpha*Math.min(1,(1-k)*2.2)*Math.min(1,.55+p.age*9)
    look[i*3]=p.heat*Math.exp(-p.cool*p.age);look[i*3+1]=p.spin;look[i*3+2]=p.kind+4*Math.floor(k*63)
    if(p.trail){p.puff+=dt;while(p.puff>.02){p.puff-=.02;p.trail(p,p.puff)}}
   }
   points.visible=live>0
   if(live)for(const name in data)g.attributes[name].needsUpdate=true
  },
  clear(){for(const p of pool)p.life=0}}
}
