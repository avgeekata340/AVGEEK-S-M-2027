// Fire and smoke as one cloud. A puff starts hot, cools through orange and dull
// red and goes on as smoke, so flame never ends in a hard bright rim.
import * as T from 'three'
// Four cauliflower shapes in one small picture, drawn once.
let sheet=null
function puffs(){
 if(sheet)return sheet
 const S=128,data=new Uint8Array(4*S*S*4),rand=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(77)
 for(let v=0;v<4;v++){
  const balls=[[0,0,.52]];for(let i=0;i<26;i++){const a=rand()*6.283,r=.22+.38*rand();balls.push([Math.cos(a)*r,Math.sin(a)*r,.13+.2*rand()*(1.15-r)])}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
   const X=(x+.5)/S*2-1,Y=(y+.5)/S*2-1;let h=0,light=0
   for(const [cx,cy,r] of balls){const dx=X-cx,dy=Y-cy,k=1-(dx*dx+dy*dy)/(r*r);if(k>0){const z=Math.sqrt(k);if(z*r+.25*r>h){h=z*r+.25*r;light=.55*z-.45*dy/r+.1}}}
   const edge=Math.max(0,1-Math.hypot(X,Y)**6),k=4*((v>>1)*S*2*S+y*2*S+(v&1)*S+x)
   data[k]=255*Math.min(1,h*2.1)**1.25*edge;data[k+1]=255*Math.min(1,Math.max(0,light));data[k+3]=255
  }
 }
 sheet=new T.DataTexture(data,S*2,S*2);sheet.minFilter=T.LinearMipmapLinearFilter;sheet.magFilter=T.LinearFilter;sheet.generateMipmaps=true;sheet.needsUpdate=true;return sheet
}
export function billow(scene,N=1400){
 const g=new T.BufferGeometry(),data={position:[3],size:[1],tint:[4],look:[3]}
 for(const [name,d] of Object.entries(data)){d[1]=new Float32Array(N*d[0]);g.setAttribute(name,new T.BufferAttribute(d[1],d[0]).setUsage(T.DynamicDrawUsage))}
 const at=data.position[1],size=data.size[1],tint=data.tint[1],look=data.look[1]
 const uniforms={uScale:{value:500},uMap:{value:puffs()}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,premultipliedAlpha:true,
  vertexShader:`attribute float size;attribute vec4 tint;attribute vec3 look;varying vec4 v;varying vec3 w;varying float soft;uniform float uScale;
   void main(){v=tint;w=look;vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(.5,-mv.z);soft=smoothstep(size*.25,size*1.2+2.,d);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*uScale/d,1.,900.);if(v.a*soft<.004)gl_Position=vec4(9.,9.,9.,1.);}`,
  fragmentShader:`uniform sampler2D uMap;varying vec4 v;varying vec3 w;varying float soft;
   void main(){
    vec2 p=gl_PointCoord-.5;float c=cos(w.y),s=sin(w.y);p=mat2(c,-s,s,c)*p*.98+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;
    vec2 t=texture2D(uMap,(p+vec2(mod(w.z,2.),floor(w.z*.5)))*.5).rg;float a=v.a*soft*t.r;if(a<.004)discard;
    float h=w.x*(.55+.75*t.g);vec3 fire=mix(vec3(.42,.045,.01),vec3(1.,.36,.05),smoothstep(.12,.5,h));fire=mix(fire,vec3(1.,.83,.5),smoothstep(.5,1.02,h));
    float e=smoothstep(.04,.3,h);vec3 smoke=v.rgb*(.62+.62*t.g);
    gl_FragColor=vec4(mix(smoke,fire*1.12,e)*a,a*mix(1.,.72,e));}`})
 const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=5;points.visible=false;scene.add(points)
 const buffer=new T.Vector2()
 points.onBeforeRender=(renderer,_,camera)=>{renderer.getDrawingBufferSize(buffer);uniforms.uScale.value=camera.projectionMatrix.elements[5]*buffer.y*.5}
 const pool=Array.from({length:N},(_,i)=>({pos:new T.Vector3(),vel:new T.Vector3(),age:1,life:0,spin:Math.random()*6.3,turn:0,kind:i%4}))
 let next=0
 // heat 1 is white hot · cool: how fast it loses that · floor: lowest ground under it
 return {
  add(pos,vel,o){const p=pool[next++%N];p.pos.copy(pos);p.vel.copy(vel);p.heat=0;p.cool=1;p.drag=1;p.fall=0;p.trail=null;p.floor=-1e9;p.alpha=.6;p.g=.12;p.warm=.03;p.puff=0;p.fresh=0;p.turn=(Math.random()-.5)*1.4;Object.assign(p,o);p.age=0;return p},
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
    const shade=p.g*(.3+.7*light);tint[i*4]=shade+p.warm*light;tint[i*4+1]=shade+p.warm*.72*light;tint[i*4+2]=shade+p.warm*.45*light
    tint[i*4+3]=p.alpha*Math.min(1,(1-k)*2.2)*Math.min(1,.55+p.age*9)
    look[i*3]=p.heat*Math.exp(-p.cool*p.age);look[i*3+1]=p.spin;look[i*3+2]=p.kind
    if(p.trail){p.puff+=dt;while(p.puff>.035){p.puff-=.035;p.trail(p)}}
   }
   points.visible=live>0
   if(live)for(const name in data)g.attributes[name].needsUpdate=true
  },
  clear(){for(const p of pool)p.life=0}}
}
