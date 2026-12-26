import * as T from 'three'
import {group,mesh,mat,box,rod,paint,blob,batch,pi} from './geo.js'
import {routes,strips,localPoint} from './airports.js'
import {taxiRoute} from './taxi.js'
import {day} from './daylight.js'

// Furniture of the taxiways: blue edge lights, the yellow and red boards at
// every holding point and lettered boards along the lanes. Everything is in the
// field's own frame: x across, -z along the runway.
const post=mat(0x8a8f93,.4,.5),frame=mat(0x23272a,.2,.7)
const made=new Map()
function face(text,ground,ink){
 const k=text+ground
 let m=made.get(k)
 if(m)return m
 const map=paint(256,128,(c,w,h)=>{
  c.fillStyle=ground;c.fillRect(0,0,w,h);c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(7,7,w-14,h-14)
  c.fillStyle=ink;c.font='700 76px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2+4,w-34)
 })
 m=new T.MeshBasicMaterial({map});made.set(k,m);return m
}
export function taxiway(root,a,plans){
 const own=routes.filter(r=>r.code===a.code),runways=strips.filter(s=>s.code===a.code)
 const local=(x,z)=>{const p=localPoint(a,{x,z});return [p.cross,-p.along]}
 const paths=own.map(r=>taxiRoute(r).path.map(p=>local(p.x,p.z)))
 for(const [kind,pts] of plans||[])if(kind==='t'&&Math.hypot(pts[0][0]-a.x,pts[0][1]-a.z)<3200)paths.push(pts.map(([x,z])=>local(x,z)))
 const onRunway=(x,z)=>runways.some(s=>Math.abs(x-s.offset)<s.width/2+4&&Math.abs(z+s.shift)<s.length/2+40)
 // Blue lights down both edges, one per spot even where lanes meet.
 const taken=new Set(),points=[]
 for(const path of paths){
  let carry=0
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i],L=Math.hypot(X-x,Z-z)
   for(;carry<L;carry+=28){
    const u=carry/L,px=x+(X-x)*u,pz=z+(Z-z)*u,nx=-(Z-z)/L,nz=(X-x)/L
    for(const k of [-13.4,13.4]){
     const lx=px+nx*k,lz=pz+nz*k,id=Math.round(lx/11)+':'+Math.round(lz/11)
     if(taken.has(id)||onRunway(lx,lz)||Math.abs(lx)>2400)continue
     // Not on another lane's pavement.
     if(paths.some(q=>q!==path&&q.some(([qx,qz])=>(qx-lx)**2+(qz-lz)**2<110)))continue
     taken.add(id);points.push(lx,.34,lz)
    }
   }
   carry-=L
  }
 }
 if(points.length){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  root.add(new T.Points(g,new T.ShaderMaterial({uniforms:{sprite:{value:blob('#ffffff',10)},night:day.uniforms.night},transparent:true,depthWrite:false,
   vertexShader:'uniform float night;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(330./max(1.,-p.z),1.,9.)*(1.+1.2*night)*(1.-smoothstep(1400.+2600.*night,2400.+3600.*night,-p.z));}',
   fragmentShader:'uniform sampler2D sprite;uniform float night;void main(){float a=texture2D(sprite,gl_PointCoord).a;gl_FragColor=vec4(mix(vec3(.05,.16,.62),vec3(.2,.42,1.6),night),a);}'})))
 }
 const boards=group(root)
 function sign(x,z,turn,text,ground,ink,w=3.4){
  const g=group(boards,x,0,z);g.rotation.y=turn
  for(const s of [-w*.32,w*.32])rod(g,post,[s,0,0],[s,.7,0],.09,.09,6)
  box(g,frame,0,1.55,-.09,w+.2,1.9,.14)
  mesh(g,new T.PlaneGeometry(w,1.7),face(text,ground,ink),0,1.55,0)
 }
 own.forEach((r,n)=>{
  const {knots}=taxiRoute(r),q=knots.at(-2),lane=knots.at(-3)
  const s=Math.sign(lane[0]-q[0])||1,x=q[0]+s*65,z=-q[1],letter='ABCDEFGHJK'[n%10]
  // Read from the lane side, on the way to the runway.
  sign(x,z+17,s*pi/2,r.ends?.join?.('-')||r.number,'#b31217','#ffffff',4.2)
  sign(x,z-17,s*pi/2,letter+' '+r.number,'#f2c200','#141414')
  sign(lane[0]+s*19,-lane[1]+(r.sign||1)*40,(r.sign>0?pi:0),letter,'#f2c200','#141414',2.4)
 })
 batch(boards,false)
}
