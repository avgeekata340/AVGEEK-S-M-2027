// The insides of the Raptor's weapon bays: painted frames and stringers, wiring,
// hydraulic lines, and the trapeze launcher that carries the Sidewinder.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const plain=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');return q}
// Light reaches a corner less than the mouth: the shade is painted on, so it
// costs nothing to draw and looks the same on every device.
function shade(g,light){
 const q=plain(g),P=q.attributes.position,c=new Float32Array(P.count*3)
 for(let i=0;i<P.count;i++)c.fill(light(P.getX(i),P.getY(i),P.getZ(i)),i*3,i*3+3)
 q.setAttribute('color',new T.BufferAttribute(c,3));return q
}
const box=(w,h,l,x,y,z)=>new T.BoxGeometry(w,h,l).translate(x,y,z)
// A wall between two edges, fine enough to carry the shading.
function wall(a,b,c,d,n=14,m=4){
 const pos=[],idx=[],mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)pos.push(...mix(mix(a,b,i/n),mix(d,c,i/n),j/m))
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const line=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.1),pts.length*5,r,6)
// A side bay seen from outside: s is the side, rows the skin around its mouth.
export function recess(s,rows,{at,N,M,TOP,LOW}){
 const x0=1.37,a=rows[0][0][2],b=rows[N][0][2],long=b-a,out=[]
 const skinAt=(i,j)=>rows[i][j][0]*s-.03
 const light=(x,y,z)=>{
  const deep=T.MathUtils.clamp((x*s-x0)/.5,0,1),end=Math.min(z-a,b-z),lid=Math.min(TOP-y,y-LOW)
  return .16+.84*(.2+.8*deep**.8)*(.55+.45*T.MathUtils.smoothstep(end,-.02,.4))*(.6+.4*T.MathUtils.smoothstep(lid,-.01,.16))
 }
 const paint=g=>out.push(['paint',shade(g,light)]),part=(kind,g)=>out.push([kind,plain(g)])
 paint(wall([s*x0,TOP,a],[s*x0,TOP,b],[s*x0,LOW,b],[s*x0,LOW,a],18,5))
 for(const [j,y] of [[0,TOP],[M,LOW]])for(let i=0;i<N;i++)paint(wall([s*x0,y,rows[i][0][2]],[s*x0,y,rows[i+1][0][2]],[s*skinAt(i+1,j),y,rows[i+1][0][2]],[s*skinAt(i,j),y,rows[i][0][2]],1,4))
 for(const [i,z] of [[0,a],[N,b]])for(let j=0;j<M;j++){const y=TOP+(LOW-TOP)*j/M,v=TOP+(LOW-TOP)*(j+1)/M;paint(wall([s*x0,y,z],[s*skinAt(i,j),y,z],[s*skinAt(i,j+1),v,z],[s*x0,v,z],4,1))}
 // frames across the roof, back and floor, with lightening holes in the back
 for(let k=1;k<8;k++){
  const z=a+long*k/8,near=skinAt(Math.round(N*k/8),0)
  paint(box(.045,TOP-LOW,.03,s*(x0+.022),(TOP+LOW)/2,z));paint(box((near-x0)*.92,.035,.026,s*(x0+(near-x0)*.46),TOP-.018,z));paint(box((near-x0)*.9,.03,.026,s*(x0+(near-x0)*.45),LOW+.015,z))
 }
 for(const y of [TOP-.13,LOW+.12])paint(box(.03,.03,long*.985,s*(x0+.02),y,(a+b)/2))
 for(let k=0;k<8;k++){const g=new T.CylinderGeometry(.05,.05,.008,18).rotateZ(Math.PI/2).translate(s*(x0+.006),1.875,a+long*(k+.5)/8);part('dark',g)}
 // wiring looms, clamped to the frames, and two hydraulic lines
 const loom=(y,x,r,kind,wave)=>part(kind,line(Array.from({length:17},(_,i)=>[s*(x+wave*Math.sin(i*1.9)),y+wave*Math.cos(i*2.3),a+.04+(long-.08)*i/16]),r))
 loom(TOP-.055,x0+.075,.014,'dark',.006);loom(TOP-.06,x0+.115,.009,'loom',.007);loom(LOW+.055,x0+.07,.009,'chrome',.002);loom(LOW+.05,x0+.1,.007,'chrome',.002)
 for(const t of [.14,.63]){part('dark',box(.07,.1,.2,s*(x0+.05),1.98,a+long*t));part('chrome',box(.012,.07,.15,s*(x0+.09),1.98,a+long*t))}
 // launcher: rail, two swinging arms and their jack, and the plume shield aft
 const railZ=(a+b)/2-.06,rail=1.592
 part('rail',box(.05,.1,2.18,s*rail,1.86,railZ));part('dark',box(.022,.05,2.1,s*(rail+.032),1.86,railZ))
 part('rail',new T.ConeGeometry(.045,.16,4).rotateX(-Math.PI/2).rotateZ(Math.PI/4).translate(s*rail,1.86,railZ-1.16))
 for(const t of [-.62,.55]){
  for(const u of [-.05,.05]){const g=box(.24,.03,.05,0,0,0);g.rotateZ(s*.5*Math.sign(u));g.translate(s*(x0+.12),1.86+u*1.6,railZ+t);part('rail',g)}
  part('chrome',new T.CylinderGeometry(.022,.022,.22,12).rotateX(Math.PI/2).translate(s*(x0+.05),1.86,railZ+t))
 }
 part('chrome',line([[s*(x0+.05),1.8,railZ-.35],[s*(rail-.03),1.84,railZ+.35]],.016))
 {const g=box(.3,.34,.012,0,0,0);g.rotateY(-s*.55);g.translate(s*1.6,1.87,b-.12);part('chrome',g)}
 return out
}
export function baywork(jet,parts,{lining2,dark,chrome,mesh}){
 const paint=lining2.clone();paint.vertexColors=true;paint.name='BayPaint'
 const rail=new T.MeshStandardMaterial({color:0x6d7276,metalness:.5,roughness:.45}),loom=new T.MeshStandardMaterial({color:0x7a5a2c,roughness:.7})
 const kinds={paint,dark,chrome,rail,loom}
 for(const kind of Object.keys(kinds)){const list=parts.filter(p=>p[0]===kind).map(p=>p[1]);if(list.length)mesh(mergeGeometries(list),kinds[kind]).castShadow=false}
}
// The long belly bay gets the same treatment: light fades towards its roof.
export function belly({at,FROM=8.3,TO=12.7}){
 const a=at(FROM),b=at(TO),W=.92,TOP=2,LOW=1.43,out=[],long=b-a
 const light=(x,y,z)=>{const up=T.MathUtils.clamp((TOP-y)/(TOP-LOW),0,1),end=Math.min(z-a,b-z),side=W-Math.abs(x);return .14+.86*(.3+.7*up)*(.6+.4*T.MathUtils.smoothstep(end,-.02,.5))*(.7+.3*T.MathUtils.smoothstep(side,-.01,.2))}
 const paint=g=>out.push(['paint',shade(g,light)]),part=(kind,g)=>out.push([kind,plain(g)])
 paint(wall([-W,TOP,a],[W,TOP,a],[W,TOP,b],[-W,TOP,b],8,16))
 for(const s of [-1,1])paint(wall([s*W,LOW,a],[s*W,LOW,b],[s*W,TOP,b],[s*W,TOP,a],16,4))
 for(const z of [a,b])paint(wall([-W,LOW,z],[W,LOW,z],[W,TOP,z],[-W,TOP,z],8,4))
 for(let k=1;k<12;k++){const z=a+long*k/12;paint(box(W*2,.045,.03,0,TOP-.022,z));for(const s of [-1,1])paint(box(.035,TOP-LOW,.03,s*(W-.017),(TOP+LOW)/2,z))}
 paint(box(.05,.16,long*.99,0,TOP-.08,(a+b)/2))
 for(const s of [-1,1]){
  for(const y of [1.62,1.82])paint(box(.03,.026,long*.985,s*(W-.02),y,(a+b)/2))
  // ejector racks above the AMRAAM stations
  for(const x of [.23,.69]){part('rail',box(.09,.06,1.7,s*x,1.9,at(10.6)));for(const t of [-.45,.45])part('chrome',new T.CylinderGeometry(.016,.016,.09,10).translate(s*x,1.865,at(10.6)+t))}
  const run=(x,y,r,kind,wave)=>part(kind,line(Array.from({length:19},(_,i)=>[s*(x+wave*Math.sin(i*1.7)),y+wave*Math.cos(i*2.1),a+.05+(long-.1)*i/18]),r))
  run(.86,1.95,.015,'dark',.006);run(.82,1.955,.009,'loom',.006);run(.872,1.72,.009,'chrome',.002);run(.873,1.7,.007,'chrome',.002);run(.46,1.955,.011,'dark',.005)
  for(const t of [.12,.45,.8]){part('dark',box(.1,.14,.26,s*.85,1.55,a+long*t));part('chrome',box(.02,.1,.2,s*.795,1.55,a+long*t))}
 }
 return out
}
