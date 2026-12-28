// Vehicles of the ground forces at their real size, forward = −z, standing on y = 0.
// Leopard 2A4: hull 7.7 m, 3.7 m wide, 2.5 m high, seven road wheels, 120 mm gun.
// T-72: hull 6.9 m, 3.6 m wide, 2.2 m high, cast round turret, six large wheels, 125 mm gun.
// Air defence: MAZ-543 8×8, 13.1 m, with four 7.8 m tubes that stand upright; the radar has the same truck.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,box,rod,group,mat,mesh,batch,paint,rng} from './geo.js'
function cloth(base,spots,seed,dust){
 const map=paint(512,512,c=>{
  const r=rng(seed);c.fillStyle=base;c.fillRect(0,0,512,512)
  for(const [col,n,size] of spots)for(let i=0;i<n;i++){
   const x=r()*512,y=r()*512,w=size*(.6+r()),a=r()*3;c.fillStyle=col
   for(const ox of [-512,0,512])for(const oy of [-512,0,512]){c.beginPath();for(let k=0;k<=11;k++){const t=k/11*Math.PI*2,q=w*(.62+.38*Math.sin(t*3+a*5+i))*(1+.25*Math.sin(t*5+i*2));c[k?'lineTo':'moveTo'](x+ox+Math.cos(t+a)*q*1.7,y+oy+Math.sin(t+a)*q*.72)}c.fill()}
  }
  for(let i=0;i<5200;i++){c.fillStyle=i%2?dust+'16':'#0000000f';c.fillRect(r()*512,r()*512,1+r()*3,1+r()*9)}
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.13,.13);return map
}
export const seq=g=>{g.setIndex([...Array(g.attributes.position.count).keys()]);return g} // joins with the indexed boxes and rods
let kit=null
function paints(){
 if(kit)return kit
 const nato=cloth('#68704f',[['#54432f',9,62],['#2c2f27',6,38]],5,'#b9a77e'),sand=cloth('#a0936a',[['#6c7348',9,60],['#544c36',4,34]],9,'#d6c59a'),green=cloth('#646c47',[['#565d3d',8,70]],13,'#a89a74')
 const link=paint(64,64,c=>{c.fillStyle='#2b2925';c.fillRect(0,0,64,64);c.fillStyle='#12110f';for(let i=0;i<4;i++)c.fillRect(0,i*16,64,5);c.fillStyle='#5d5646';for(let i=0;i<4;i++)c.fillRect(8,i*16+9,48,2)});link.wrapS=link.wrapT=T.RepeatWrapping;link.repeat.set(1.6,1.6)
 const skin=map=>new T.MeshStandardMaterial({map,roughness:.88,metalness:.06})
 return kit={nato:skin(nato),sand:skin(sand),green:skin(green),track:new T.MeshStandardMaterial({map:link,color:0xd8d0c0,roughness:.95,metalness:.1}),rubber:mat(0x24221f,0,.95),steel:mat(0x4a4b43,.35,.62),dark:mat(0x0c0d0c,0,.9),glass:mat(0x17242b,.2,.18),lamp:mat(0xc9c2a8,.1,.4),wood:mat(0x5b4227,0,.95),char:mat(0x151310,0,1)}
}
// A side outline [z,y] pushed across the width; `lean` draws the top edge inwards.
function slab(p,m,outline,wide,x=0,lean=0){
 const s=new T.Shape(outline.map(([z,y])=>new T.Vector2(z,y))),g=new T.ExtrudeGeometry(s,{depth:wide,bevelEnabled:false,curveSegments:8});g.translate(0,0,-wide/2);g.rotateY(-Math.PI/2)
 if(lean){const a=g.attributes.position,ys=outline.map(o=>o[1]),lo=Math.min(...ys),hi=Math.max(...ys);for(let i=0;i<a.count;i++)a.setX(i,a.getX(i)*(1-lean*(a.getY(i)-lo)/(hi-lo)))}
 g.computeVertexNormals();return mesh(p,seq(g),m,x,0,0)
}
// A plan outline [x,z] raised from y0 to y1, narrower at the top.
function tower(p,m,plan,y0,y1,inset=.86,back=0){
 const n=plan.length,pos=[],mid=plan.reduce((s,q)=>[s[0]+q[0]/n,s[1]+q[1]/n],[0,0]),top=plan.map(([x,z])=>[mid[0]+(x-mid[0])*inset,mid[1]+(z-mid[1])*inset+back])
 const tri=(...v)=>v.forEach(q=>pos.push(...q))
 for(let i=0;i<n;i++){const j=(i+1)%n,a=[plan[i][0],y0,plan[i][1]],b=[plan[j][0],y0,plan[j][1]],c=[top[j][0],y1,top[j][1]],d=[top[i][0],y1,top[i][1]];tri(a,c,b);tri(a,d,c);tri([mid[0],y1,mid[1]+back],c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+1]*.6,pos[i+2]+pos[i+1]*.6);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return mesh(p,seq(g),m)
}
const facing=(plan)=>{let a=0;for(let i=0;i<plan.length;i++){const [x,z]=plan[i],[u,w]=plan[(i+1)%plan.length];a+=x*w-u*z}return a<0?plan.slice().reverse():plan}
function tracks(p,k,m,{x,wide,front,rear,wheels,r,top,high}){
 for(const s of [-1,1]){
  // The belt: a closed band round the wheels, one flat run at a time.
  const pts=[[front+.62,.04],[front+.12,.2],[front-.3,top*.52],[front-.3,top*.8],[front-.06,top-.03],[rear+.06,top-.03],[rear+.34,top*.8],[rear+.34,top*.5],[rear-.12,.2],[rear-.6,.04]]
  pts.forEach(([z,y],i)=>{const [u,v]=pts[(i+1)%pts.length],b=box(p,k.track,s*x,(y+v)/2,(z+u)/2,wide,.075,Math.hypot(u-z,v-y)+.05);b.rotation.x=-Math.atan2(v-y,u-z)})
  for(let i=0;i<wheels;i++){const z=front+.95+i*(rear-front-1.9)/(wheels-1);rod(p,k.rubber,[s*(x-wide*.4),r+.12,z],[s*(x+wide*.42),r+.12,z],r,r,18);rod(p,m,[s*(x+wide*.36),r+.12,z],[s*(x+wide*.47),r+.12,z],r*.8,r*.72,18);rod(p,k.steel,[s*(x+wide*.42),r+.12,z],[s*(x+wide*.55),r+.12,z],r*.3,r*.24,12)}
  for(const [z,q] of [[front+.05,.3],[rear-.02,.34]])rod(p,m,[s*(x-wide*.35),top*.62,z],[s*(x+wide*.44),top*.62,z],q,q*.86,16)
  if(high)for(let i=0;i<4;i++)rod(p,k.steel,[s*(x-wide*.3),top-.16,front+1.4+i*1.35],[s*(x+wide*.3),top-.16,front+1.4+i*1.35],.1,.1,8)
 }
}
function leopard(){
 const k=paints(),m=k.nato,root=new T.Group(),hull=group(root),t=group(root,0,1.72,-.15),gun=group(t,0,.36,-1.55)
 // Hull: belly, long sloped glacis, flat deck, upright stern.
 slab(hull,m,[[-3.72,1.12],[-3.05,.5],[3.3,.5],[3.72,.86],[3.72,1.7],[-1.75,1.7]],2.36)
 slab(hull,m,[[-3.6,1.22],[-1.75,1.72],[3.72,1.72],[3.72,1.16],[-3.45,1.1]],3.6)
 tracks(hull,k,m,{x:1.52,wide:.635,front:-3.55,rear:3.5,wheels:7,r:.35,top:1.06})
 for(const s of [-1,1]){
  slab(hull,m,[[-3.5,1.2],[-3.5,.72],[-1.1,.6],[-1.1,1.68],[-1.8,1.68]],.11,s*1.83)
  slab(hull,m,[[-1.06,1.68],[-1.06,.74],[3.6,.74],[3.6,1.68]],.05,s*1.84)
  for(let i=0;i<5;i++)box(hull,k.dark,s*1.87,1.18,-.55+i*.93,.012,.86,.018)
  rod(hull,k.lamp,[s*1.32,1.36,-3.5],[s*1.32,1.36,-3.58],.09,.09,12);box(hull,m,s*1.32,1.36,-3.42,.26,.24,.14);box(hull,k.dark,s*1.15,1.12,3.75,.5,.2,.05)
  for(const z of [1.95,3])rod(hull,k.steel,[s*.72,1.72,z],[s*.72,1.78,z],.44,.44,22),rod(hull,k.dark,[s*.72,1.78,z],[s*.72,1.785,z],.37,.37,22)
 }
 box(hull,k.dark,0,1.725,2.5,2.9,.012,1.9);box(hull,k.steel,.72,1.75,-1.62,.62,.06,.5);for(const x of [-.42,.42])rod(hull,k.steel,[x,1.06,-3.62],[x,1.06,-3.86],.06,.06,8);for(let i=0;i<5;i++)box(hull,k.track,-1+i*.5,1.05,-3.6,.36,.16,.14)
 // Turret: wide, flat-sided, upright face, long bustle.
 const plan=facing([[-1.2,-1.5],[1.2,-1.5],[1.42,-.5],[1.38,1.6],[1.1,2.62],[-1.1,2.62],[-1.38,1.6],[-1.42,-.5]])
 tower(t,m,plan,0,.76,.93,.03);rod(t,k.steel,[0,-.06,.1],[0,.02,.1],1.1,1.1,28)
 box(t,m,.78,.62,-1.05,.5,.3,.7);box(t,k.glass,.78,.62,-1.41,.34,.2,.02);rod(t,m,[.55,.74,.35],[.55,.92,.35],.36,.34,18);rod(t,m,[-.6,.74,.45],[-.6,.84,.45],.33,.33,18);rod(t,m,[.55,.9,-.42],[.55,1.16,-.42],.13,.15,12);box(t,k.glass,.55,1.06,-.56,.16,.12,.02)
 for(const s of [-1,1]){for(let i=0;i<4;i++)for(let j=0;j<2;j++)rod(t,k.steel,[s*1.38,.3+j*.17,.35+i*.2],[s*1.56,.42+j*.17,.28+i*.2],.045,.045,8);rod(t,k.steel,[s*1.02,.72,2.3],[s*1.06,2.6,2.42],.017,.008,5);box(t,m,s*1.44,.34,1.6,.16,.4,1.1)}
 for(let i=0;i<3;i++)box(t,m,-.8+i*.8,.32,2.76,.7,.38,.24)
 rod(t,k.steel,[-.6,1,.35],[-.6,1.02,-.75],.022,.018,8);box(t,k.steel,-.6,.98,.42,.09,.12,.5)
 // Gun, mantlet, thermal sleeve and fume extractor.
 box(gun,m,0,0,.08,.95,.5,.5);rod(gun,m,[0,0,-.1],[0,0,-1.1],.17,.13,18);rod(gun,k.green,[0,0,-1.1],[0,0,-5.05],.088,.078,16);rod(gun,m,[0,0,-2.35],[0,0,-3.15],.14,.14,18);for(const z of [-1.5,-2,-3.7,-4.4])rod(gun,k.steel,[0,0,z],[0,0,z-.05],.095,.095,14);rod(gun,k.steel,[0,0,-5],[0,0,-5.1],.1,.1,14);rod(gun,k.dark,[0,0,-5.1],[0,0,-5.106],.06,.06,12)
 return finish(root,hull,t,gun,5.1)
}
function t72(){
 const k=paints(),m=k.sand,root=new T.Group(),hull=group(root),t=group(root,0,1.34,-.05),gun=group(t,0,.32,-1.05)
 slab(hull,m,[[-3.42,.95],[-2.85,.46],[3.05,.46],[3.4,.8],[3.4,1.34],[-1.95,1.34]],2.2)
 slab(hull,m,[[-3.3,1.0],[-1.95,1.36],[3.4,1.36],[3.4,1.02],[-3.2,.94]],3.46)
 tracks(hull,k,m,{x:1.5,wide:.58,front:-3.3,rear:3.2,wheels:6,r:.375,top:.98,high:true})
 for(const s of [-1,1]){
  slab(hull,m,[[-3.2,1.02],[-3.1,.72],[2.9,.72],[3.2,1.02]],.04,s*1.79);for(let i=0;i<6;i++)box(hull,k.dark,s*1.815,.88,-2.4+i*.95,.012,.28,.016)
  for(let i=0;i<4;i++)box(hull,m,s*1.56,1.45,-.7+i*.98,.5,.17,.86);rod(hull,k.lamp,[s*1.05,1.24,-2.85],[s*1.05,1.24,-2.94],.09,.09,12)
  // Fuel drums and the log every one of them carries.
  rod(hull,m,[s*.12,1.42,3.72],[s*1.25,1.42,3.72],.3,.3,18)
 }
 rod(hull,k.wood,[-1.45,.98,3.55],[1.45,.98,3.55],.12,.12,10)
 for(let r=0;r<3;r++)for(let i=0;i<8;i++){const b=box(hull,m,-1.18+i*.337,1.09+r*.1,-2.98+r*.37,.31,.09,.34);b.rotation.x=.262}
 box(hull,k.dark,0,1.365,2.45,2.4,.012,1.5);for(let i=0;i<7;i++)box(hull,k.steel,0,1.375,1.85+i*.19,2.2,.02,.05);box(hull,k.dark,-1.74,1.2,1.7,.06,.2,.62)
 // Turret: a low cast bowl.
 const bowl=new T.LatheGeometry([[1.34,0],[1.36,.14],[1.27,.36],[1.02,.58],[.7,.7],[0,.76]].map(p=>new T.Vector2(...p)),30);bowl.scale(1,1,1.05);mesh(t,bowl,m)
 for(let i=0;i<11;i++){const a=(i-5)*.2,s=group(t);s.rotation.y=-a;for(let r=0;r<2;r++){if(Math.abs(a)<.15)continue;const b=box(s,m,0,.26+r*.2,-1.43+r*.17,.27,.19,.13);b.rotation.x=-.35-r*.3}}
 rod(t,m,[.52,.62,.2],[.52,.88,.2],.32,.3,18);rod(t,m,[-.55,.58,.2],[-.55,.74,.2],.3,.3,18);box(t,k.glass,.52,.82,-.1,.24,.1,.03);box(t,m,-.62,.62,-.72,.34,.3,.36);box(t,k.glass,-.62,.63,-.91,.24,.2,.02)
 rod(t,k.steel,[.52,1.05,.6],[.52,1.12,-.75],.024,.018,8);box(t,k.steel,.52,1.02,.5,.12,.16,.5);box(t,k.green,.75,1,.42,.24,.18,.32)
 for(const s of [-1,1])for(let i=0;i<4;i++)rod(t,k.steel,[s*(.62+i*.12),.36,-1.12+i*.13],[s*(.7+i*.14),.46,-1.36+i*.12],.045,.045,8)
 for(const a of [2.2,2.75,3.5,4.05]){const s=group(t);s.rotation.y=a;box(s,m,0,.3,-1.42,.72,.36,.3)}
 rod(t,k.steel,[-.7,.6,.9],[-.8,2.6,1.05],.016,.007,5);rod(t,m,[-.9,.46,1.42],[.6,.46,1.5],.13,.13,12)
 box(gun,m,0,0,.1,.62,.42,.5);rod(gun,m,[0,0,-.1],[0,0,-.7],.17,.12,16);rod(gun,k.green,[0,0,-.7],[0,0,-5.55],.095,.082,16);rod(gun,m,[0,0,-3.1],[0,0,-3.75],.14,.14,18);for(const z of [-1.6,-2.5,-4.4])rod(gun,k.steel,[0,0,z],[0,0,z-.05],.1,.1,14);rod(gun,k.dark,[0,0,-5.55],[0,0,-5.556],.063,.063,12)
 return finish(root,hull,t,gun,5.56)
}
function finish(root,hull,turret,gun,muzzle){
 // The gun lies inside the turret: taken out while the turret is joined.
 turret.remove(gun);batch(hull);batch(gun);batch(turret);turret.add(gun);root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 hull.name='hull';turret.name='turret';gun.name='gun';root.userData.muzzle=muzzle;return root
}
// The eight-wheeled truck both air-defence vehicles stand on: two narrow cabs with the radiator between them.
function truck(p,k,m){
 slab(p,k.steel,[[-6.1,.95],[-6.1,1.35],[6.5,1.35],[6.5,1.02]],1.15)
 for(const z of [-4.35,-2.15,2.35,4.55])for(const s of [-1,1]){rod(p,k.rubber,[s*.98,.76,z],[s*1.52,.76,z],.76,.76,24);rod(p,m,[s*1.44,.76,z],[s*1.54,.76,z],.4,.36,18);rod(p,k.dark,[s*1.5,.76,z],[s*1.57,.76,z],.15,.13,10)}
 for(const s of [-1,1]){
  const plan=facing([[s*.52,-6.35],[s*1.5,-6.2],[s*1.52,-4.3],[s*.52,-4.3]]);tower(p,m,plan,1.05,1.95,1);tower(p,m,plan,1.95,2.72,.86,.1)
  const g=box(p,k.glass,s*1.0,2.32,-6.2,.74,.5,.02);g.rotation.x=.2;box(p,k.glass,s*1.49,2.3,-5.55,.02,.46,.72);rod(p,k.lamp,[s*1.1,1.42,-6.28],[s*1.1,1.42,-6.36],.12,.12,14)
  slab(p,m,[[-3.6,1.5],[-3.6,1.62],[5.7,1.62],[5.7,1.5]],.62,s*1.2);box(p,m,s*1.22,1.12,.15,.56,.72,2.3)
 }
 box(p,m,0,1.55,-5.3,1.04,.95,1.8);box(p,k.dark,0,1.55,-6.215,.9,.7,.02);for(let i=0;i<6;i++)box(p,k.steel,0,1.27+i*.115,-6.23,.88,.03,.02)
}
function launcher(){
 const k=paints(),m=k.green,root=new T.Group(),hull=group(root),tubes=group(root,0,1.5,5.55)
 truck(hull,k,m);box(hull,m,0,2.35,-3.35,2.9,1.45,1.35);box(hull,k.dark,0,2.45,-4.04,2.3,.9,.02);box(hull,m,0,1.75,1.4,1.5,.5,7.4)
 // Four feet on the ground while the tubes stand.
 for(const z of [-1.1,5.7])for(const s of [-1,1]){rod(hull,k.steel,[s*1.3,1.2,z],[s*1.72,1.12,z],.11,.11,10);rod(hull,k.steel,[s*1.72,1.2,z],[s*1.72,.08,z],.09,.09,12);rod(hull,k.steel,[s*1.72,.1,z],[s*1.72,0,z],.3,.34,16)}
 for(const s of [-1,1])rod(hull,k.steel,[s*.45,1.8,2.4],[s*.45,4.6,5.1],.12,.09,12)
 // Tubes along +y: the container, its rings, the domed lid and the cradle.
 const spots=[[-.78,-.62],[.78,-.62],[-.78,.5],[.78,.5]]
 spots.forEach(([x,z],i)=>{
  const g=group(tubes,x,0,z);rod(g,m,[0,-1.2,0],[0,6.5,0],.5,.5,24);for(const y of [-1.1,.4,1.9,3.4,4.9,6.3])rod(g,m,[0,y,0],[0,y+.14,0],.56,.56,24)
  const lid=group(tubes,x,6.5,z);lid.name='lid'+i;const cap=new T.SphereGeometry(.5,20,8,0,Math.PI*2,0,Math.PI/2);cap.scale(1,.42,1);mesh(lid,cap,k.steel)
  const hole=rod(g,k.dark,[0,6.46,0],[0,6.505,0],.46,.46,20);hole.castShadow=false
 })
 box(tubes,k.steel,0,.6,-.06,.36,3.6,1.7);for(const y of [.2,2.6,5])box(tubes,k.steel,0,y,-.06,2.7,.12,1.75)
 const lids=spots.map((_,i)=>{const l=tubes.getObjectByName('lid'+i);tubes.remove(l);return l});batch(hull);batch(tubes);for(const l of lids){batch(l);tubes.add(l)}
 root.userData.spots=spots;return root
}
function radar(){
 const k=paints(),m=k.green,root=new T.Group(),hull=group(root),dish=group(root,0,3.35,1.4);dish.name='dish'
 truck(hull,k,m);box(hull,m,0,2.42,1.2,3,1.7,7.2);for(const s of [-1,1]){box(hull,k.dark,s*1.51,2.5,-1,.02,.7,1.1);for(let i=0;i<4;i++)box(hull,k.dark,s*1.51,2.4,.6+i*1.1,.015,1.4,.03)}box(hull,k.steel,0,3.3,-1.2,1.6,.16,1.4)
 rod(dish,k.steel,[0,0,0],[0,.5,0],.85,.8,24);const face=group(dish,0,.45,.1);face.rotation.x=.5;box(face,m,0,1.55,.1,2.8,3.1,.42);box(face,k.dark,0,1.55,-.125,2.55,2.85,.03)
 for(let i=0;i<9;i++){box(face,k.steel,-1.2+i*.3,1.55,-.145,.018,2.8,.012);box(face,k.steel,0,.25+i*.325,-.145,2.5,.018,.012)}for(const s of [-1,1])rod(face,k.steel,[s*1.15,.5,.35],[s*1,-.05,.95],.07,.07,8);box(face,m,0,.2,-.95,.5,.34,.6);rod(face,k.steel,[0,.2,-.9],[0,.35,-.1],.05,.05,8)
 batch(hull);dish.remove(face);batch(dish);const turn=face.rotation.clone(),at=face.position.clone();face.rotation.set(0,0,0);batch(face);face.rotation.copy(turn);face.position.copy(at);dish.add(face);return root
}
function tanker(){
 const k=paints(),m=k.green,root=new T.Group(),hull=group(root);truck(hull,k,m);rod(hull,m,[0,2.5,-3.2],[0,2.5,6.2],1.18,1.18,30);for(const z of [-2.6,-.5,1.6,3.7,5.8])rod(hull,k.steel,[0,2.5,z],[0,2.5,z+.1],1.21,1.21,30);box(hull,k.steel,0,3.72,1.5,.8,.1,7.4);for(const z of [-.8,2.8])rod(hull,k.steel,[0,3.7,z],[0,3.92,z],.34,.34,18);box(hull,k.lamp,0,2.5,6.24,1.2,.3,.02);batch(hull);return root
}
// Two or three steel boxes on each other: what is shot at on a training range.
function boxes(){
 const k=paints(),root=new T.Group(),hull=group(root),rust=mat(0x8a4a2c,.2,.8),blue=mat(0x3d5a6b,.2,.75),pale=mat(0xa7a496,.2,.7)
 for(const [m,x,y,z] of [[rust,-1.35,0,0],[blue,1.35,0,.5],[pale,-.1,2.62,.2]]){box(hull,m,x,y+1.31,z,2.44,2.55,12.1);for(const s of [-1,1])for(let i=0;i<21;i++)box(hull,m,x+s*1.235,y+1.31,z-5.7+i*.57,.05,2.3,.26);for(const e of [-1,1])box(hull,k.dark,x,y+1.31,z+e*6.06,.05,2.3,.03)}
 batch(hull);return root
}
// The same shape for a distance, in one or two draws: the colours sit in its corners.
const tone={nato:0x5c6445,sand:0x9b8e67,green:0x5f6743,track:0x2c2823},plainSkin=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:.05})
function distant(root){
 const k=paints(),out=new T.Group(),parts=[[],[]],turret=root.getObjectByName('turret');root.updateMatrixWorld(true);const back=turret?turret.matrixWorld.clone().invert():null
 root.traverse(o=>{
  if(!o.isMesh)return;let on=false;for(let q=o;q;q=q.parent)if(q===turret)on=true
  const g=o.geometry.clone().applyMatrix4(on?back.clone().multiply(o.matrixWorld):o.matrixWorld);for(const n of Object.keys(g.attributes))if(n!=='position'&&n!=='normal')g.deleteAttribute(n)
  const c=new T.Color(tone[Object.keys(k).find(n=>k[n]===o.material)]??o.material.color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));parts[on?1:0].push(g.index?g:seq(g))
 })
 parts.forEach((l,i)=>{if(!l.length)return;const m=new T.Mesh(mergeGeometries(l),plainSkin);if(i){m.position.copy(turret.position);m.name='farTurret'}out.add(m)});return out
}
const made={}
function dressed(o){const root=new T.Group(),near=new T.Group(),far=distant(o);near.name='near';far.name='far';near.add(...o.children);root.add(near,far);root.userData=o.userData;return root}
// kind 0 tank, 1 air defence, 2 radar, 3 fuel truck, 4 containers; side 0 ours, 1 theirs.
export function vehicle(kind,side){
 const key=kind?String(kind):'0/'+side,root=(made[key]||=dressed([side?t72:leopard,launcher,radar,tanker,boxes][kind]())).clone();return root
}
export const burntSkin=()=>paints().char
