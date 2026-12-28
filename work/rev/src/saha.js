// The training range: a gunnery range on dry steppe, the kind every air force has.
// Bombing circles laid out in white stone, a mock airfield with wooden aircraft, a village
// of steel containers, earth banks, an observation tower and hills far around. Flat, y = 0.
import * as T from 'three'
import {V,box,rod,group,mat,mesh,batch,paint,rng} from './geo.js'
import {vehicle,burntSkin,seq} from './zirhli.js'
// What stands where; north is −z, the flight begins above 0,0 going north.
export const CIRCLES=[[0,-3600,150],[-3300,-7600,110]],FIELD={x:2500,z:-6900,long:2400,wide:45},TOWN={x:-2300,z:-5300}
const SITE={x:0,z:-7000,size:18000}
export function range(root,touch){
 const r=rng(41),at=(x,z)=>[(x-SITE.x)/SITE.size+.5,(z-SITE.z)/SITE.size+.5]
 // --- the ground: soil and dry grass, read at three sizes so that no tile shows ---------
 const soil=paint(1024,1024,c=>{
  c.fillStyle='#9a8a63';c.fillRect(0,0,1024,1024);const dot=(n,cols,lo,hi,a)=>{for(let i=0;i<n;i++){const x=r()*1024,y=r()*1024,q=lo+r()*(hi-lo);c.globalAlpha=a*(.4+r()*.6);c.fillStyle=cols[i%cols.length];for(const u of [-1024,0,1024])for(const v of [-1024,0,1024])if(x+u>-q*2&&x+u<1024+q*2&&y+v>-q*2&&y+v<1024+q*2){c.beginPath();c.ellipse(x+u,y+v,q*(.7+r()*.6),q*(.5+r()*.5),r()*3,0,7);c.fill()}}c.globalAlpha=1}
  dot(90,['#b5a274','#7f7550','#a08a5c'],40,120,.13);dot(700,['#79764a','#8b8152','#b7a77a'],6,22,.2);dot(5200,['#5f6139','#716f43','#c4b588','#6a5a3d'],1,3.4,.5)
 });soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.anisotropy=8
 // --- tracks, worn places and craters, drawn on one plan of the whole site --------------
 const plan=paint(touch?1024:2048,touch?1024:2048,c=>{
  const N=c.canvas.width,k=N/SITE.size,go=(x,z)=>at(x,z).map(v=>v*N);c.lineCap=c.lineJoin='round'
  const road=(pts,w,col)=>{c.strokeStyle=col;c.lineWidth=w*k;c.beginPath();pts.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](...go(x,z)));c.stroke()}
  const smear=(x,z,q,col)=>{const [a,b]=go(x,z),g=c.createRadialGradient(a,b,0,a,b,q*k);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(a-q*k,b-q*k,2*q*k,2*q*k)}
  for(const [x,z,q] of CIRCLES){smear(x,z,q*1.9,'#c6b58cb0');smear(x,z,q*.5,'#6e604899')}
  smear(TOWN.x,TOWN.z,420,'#bba981a0');smear(FIELD.x,FIELD.z,900,'#b3a27970');smear(0,-10200,1500,'#8a7a5880');smear(0,-9000,700,'#77694c70')
  const main=[[600,1500],[640,-1500],[560,-3300],[900,-4700],[1500,-5600],[2300,-5700]],west=[[560,-3300],[-900,-3900],[-1700,-4800],[-2300,-5300],[-3000,-6500],[-3300,-7600]],north=[[900,-4700],[600,-6600],[0,-8300],[0,-12500],[-2600,-14200]]
  for(const p of [main,west,north]){road(p,26,'#c9b98f80');road(p,13,'#cdbd94e0')}
  for(let i=0;i<26;i++){const x=-1500+r()*3000,z=-9000-r()*2600;road([[x,z],[x+200*(r()-.5),z-300-300*r()]],5,'#6b5d4390')}
  for(let i=0;i<190;i++){const near=i%3,[x,z,q]=near<2?[...CIRCLES[near]]:[0,-10200,900],a=r()*6.3,d=q*(.1+1.5*r()*r());const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;smear(X,Z,16+r()*12,'#d8c9a0c0');smear(X,Z,9,'#4a3f2ee0')}
 })
 const uniforms={site:{value:plan},where:{value:new T.Vector3(SITE.x,SITE.z,SITE.size)}}
 const land=new T.MeshStandardMaterial({map:soil,roughness:1,metalness:0});land.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='varying vec2 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xz;')
  s.fragmentShader='varying vec2 vAt;uniform sampler2D site;uniform vec3 where;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 fine=texture2D(map,vAt/34.).rgb,mid=texture2D(map,vAt.yx/310.+.37).rgb,wide=texture2D(map,vAt/4300.+.11).rgb;
   float far=smoothstep(250.,2600.,vViewPosition.z),dry=smoothstep(.2,.33,wide.g+.35*(mid.g-.26)),bush=smoothstep(.27,.2,texture2D(map,vAt/1150.+.63).g);
   vec3 earth=mix(fine,mid,.35+.4*far)*(.8+1.*mid.g)*mix(vec3(.74,.86,.6),vec3(1.24,1.17,1.05),dry);earth=mix(earth,earth*vec3(.6,.76,.5),bush*.75);
   vec2 q=(vAt-where.xy)/where.z+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 s=texture2D(site,vec2(q.x,1.-q.y));earth=mix(earth,s.rgb*(.7+.75*fine.g),s.a);}
   diffuseColor.rgb*=earth;`)
 }
 const floor=mesh(root,new T.PlaneGeometry(144000,144000),land);floor.rotation.x=-Math.PI/2;floor.castShadow=false;floor.renderOrder=-3
 // Flat things on it are painted straight over the ground, so nothing flickers from afar.
 const flatOn=(m,order=-2)=>Object.assign(m,{depthTest:false,depthWrite:false}),lay=(g,m,x,z,turn=0)=>{const o=new T.Mesh(g,m);o.rotation.set(-Math.PI/2,0,turn);o.position.set(x,.02,z);o.renderOrder=-2;o.receiveShadow=true;root.add(o);return o}
 const chalk=flatOn(new T.MeshStandardMaterial({color:0xe9e4d4,roughness:1}))
 for(const [x,z,q] of CIRCLES){for(const [a,w] of [[q,5],[q*.5,4],[q*.2,3.2]])lay(new T.RingGeometry(a-w,a,72),chalk,x,z);for(const t of [0,Math.PI/2])lay(new T.PlaneGeometry(q*2.7,3),chalk,x,z,t)
  lay(new T.PlaneGeometry(4,q*1.1),chalk,x,z+q*2.1);lay(new T.PlaneGeometry(4,60),chalk,x-16,z+q*1.75,-.6);lay(new T.PlaneGeometry(4,60),chalk,x+16,z+q*1.75,.6)}
 // --- the mock airfield ------------------------------------------------------------------
 const tar=paint(128,2048,c=>{
  c.fillStyle='#55534c';c.fillRect(0,0,128,2048);for(let i=0;i<5200;i++){c.fillStyle=i%2?'#7a756818':'#2e2d2a22';c.fillRect(r()*128,r()*2048,2+r()*12,1+r()*16)}
  c.fillStyle='#d9d4c3';c.fillRect(3,0,2,2048);c.fillRect(123,0,2,2048);for(let i=0;i<34;i++)c.fillRect(62.5,120+i*54,3,30);for(const y of [16,1992])for(let i=0;i<8;i++)c.fillRect(12+i*13.4+(i>3?3:0),y,7,40)
  c.fillStyle='#8f8160';for(const [x,y,q] of [[40,610,9],[86,1180,12],[52,1560,7]]){c.beginPath();c.ellipse(x,y,q*1.6,q,0,0,7);c.fill()}
 });tar.anisotropy=8
 lay(new T.PlaneGeometry(FIELD.wide,FIELD.long),flatOn(new T.MeshStandardMaterial({map:tar,roughness:.95})),FIELD.x,FIELD.z);const slab=flatOn(new T.MeshStandardMaterial({color:0x8a8678,roughness:1}))
 lay(new T.PlaneGeometry(18,1700),slab,FIELD.x-140,FIELD.z);for(const z of [-840,0,840])lay(new T.PlaneGeometry(125,18),slab,FIELD.x-75,FIELD.z+z);lay(new T.PlaneGeometry(150,420),slab,FIELD.x-225,FIELD.z)
 const still=group(root),wood=mat(0x8b8672,0,.95),grey=mat(0x7c8385,.05,.9),olive=mat(0x5a5f43,0,.95),steel=mat(0x565852,.3,.7),dark=mat(0x23241f,0,.95),earth=mat(0x9c8c66,0,1),red=mat(0xa33a2b,0,.8),white=mat(0xe4e0d3,0,.8),glass=mat(0x22343b,.3,.2)
 // Wooden aircraft: the outline is all a pilot needs to see.
 const jet=new T.Shape([[0,-8],[.8,-5.6],[.95,-1.6],[4.9,2.6],[4.9,3.6],[1,3.3],[1,5.2],[2.7,7],[2.7,7.7],[-2.7,7.7],[-2.7,7],[-1,5.2],[-1,3.3],[-4.9,3.6],[-4.9,2.6],[-.95,-1.6],[-.8,-5.6]].map(([x,z])=>new T.Vector2(x,-z))),wing=new T.ExtrudeGeometry(jet,{depth:.35,bevelEnabled:false}).rotateX(-Math.PI/2);seq(wing)
 for(let i=0;i<7;i++){const g=group(still,FIELD.x-(i<5?235:0),0,i<5?FIELD.z-150+i*75:FIELD.z+(i-5.5)*900);g.rotation.y=i<5?Math.PI/2:0;mesh(g,wing,i%2?grey:wood,0,1.5,0);rod(g,i%2?grey:wood,[0,1.75,-6.2],[0,1.75,6.6],.62,.72,12);const f=box(g,i%2?grey:wood,0,3.2,5.6,.16,2.6,2.6);f.rotation.x=.5;for(const [x,z] of [[0,-4.4],[-1.6,1.8],[1.6,1.8]])rod(g,dark,[x,0,z],[x,1.5,z],.1,.1,6)}
 // Shelters of earth-covered concrete.
 for(let i=0;i<4;i++){const g=group(still,FIELD.x-420,0,FIELD.z-420+i*280),arch=new T.CylinderGeometry(11,12.5,34,20,1,true,-Math.PI/2,Math.PI);arch.rotateX(-Math.PI/2);arch.scale(1,.72,1);g.rotation.y=Math.PI/2;const a=mesh(g,arch,i%2?olive:earth);a.material=a.material.clone();a.material.side=T.DoubleSide;const w=new T.CircleGeometry(11.4,20,0,Math.PI);w.scale(1,.72,1);mesh(g,w,dark,0,0,15.5);mesh(g,w,earth,0,0,-16).rotation.y=Math.PI}
 // --- the container village ----------------------------------------------------------------
 const ribs=paint(256,64,c=>{c.fillStyle='#fff';c.fillRect(0,0,256,64);for(let i=0;i<32;i++){c.fillStyle='#00000030';c.fillRect(i*8,3,3,58);c.fillStyle='#ffffff'}c.fillStyle='#0004';c.fillRect(0,0,256,3);c.fillRect(0,61,256,3);for(let i=0;i<60;i++){c.fillStyle='#6b3a1c30';c.fillRect(r()*256,r()*64,1+r()*3,4+r()*22)}})
 const crate=new T.InstancedMesh(new T.BoxGeometry(12.2,2.6,2.44),new T.MeshStandardMaterial({map:ribs,roughness:.8,metalness:.15}),96),m4=new T.Matrix4(),spin=new T.Quaternion(),one=V(1,1,1),up=V(0,1,0),cols=[0x8a4b2f,0x46626f,0x7c7a6c,0x5c6544,0x9c8b62,0x6d3a33].map(c=>new T.Color(c));let n=0
 for(let a=-3;a<4;a++)for(let b=-2;b<3;b++){if((a+b*3)%5===0)continue;const x=TOWN.x+a*46+r()*8,z=TOWN.z+b*42+r()*6,turn=r()<.5?0:Math.PI/2;for(let h=0,top=1+(r()*3.2|0);h<top&&n<96;h++){spin.setFromAxisAngle(up,turn+(r()-.5)*.03);m4.compose(V(x,1.3+h*2.6,z),spin,one);crate.setMatrixAt(n,m4);crate.setColorAt(n++,cols[r()*6|0])}}
 crate.count=n;crate.castShadow=crate.receiveShadow=true;root.add(crate)
 // --- earth banks, tower, poles, wrecks -----------------------------------------------------
 const bank=(x,z,len,turn,h=3.4)=>{const P=8,L=Math.max(6,Math.round(len/9)),g=new T.PlaneGeometry(h*5,len,P,L).rotateX(-Math.PI/2),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)/(h*2.5),v=Math.abs(a.getZ(i))/(len/2);a.setY(i,h*Math.cos(u*Math.PI/2)**1.5*Math.min(1,(1-v)*len/2/(h*2.2))**.8*(.86+.28*r())-.12)}g.computeVertexNormals();const o=mesh(still,g,earth,x,0,z);o.rotation.y=turn}
 for(const [x,z,q] of CIRCLES){bank(x,z-q*1.7,q*2,Math.PI/2,5);bank(x-q*1.7,z,q*1.4,0,4)}for(let i=0;i<6;i++){bank(-560+i*220,-3080,34,Math.PI/2+.1*(r()-.5));}for(const s of [-1,1])bank(TOWN.x+s*190,TOWN.z,200,0,3)
 const post=group(still,780,0,-3000);for(const x of [-2.4,2.4])for(const z of [-2.4,2.4])rod(post,steel,[x*1.3,0,z*1.3],[x,14,z],.16,.13,8);for(let y=2.5;y<14;y+=3.6)for(const s of [-1,1]){rod(post,steel,[-2.9,y,s*2.8],[2.7,y+3.2,s*2.6],.07,.07,6);rod(post,steel,[s*2.8,y,-2.9],[s*2.6,y+3.2,2.7],.07,.07,6)}
 box(post,white,0,14.2,0,7.4,.4,7.4);box(post,white,0,15.1,0,5.8,1.5,5.8);box(post,glass,0,16.5,0,5.7,1.4,5.7);box(post,red,0,17.4,0,6.6,.45,6.6);rod(post,white,[0,17.5,0],[0,24,0],.07,.04,6);box(post,red,.95,23.3,0,1.8,1.1,.05)
 for(const [x,z] of [[806,-2960],[826,-2990],[812,-3030]]){box(still,white,x,1.7,z,9,3.4,5);box(still,red,x,3.6,z,9.6,.35,5.6)}
 for(let i=0;i<16;i++){const x=690+(i>9?(i-9)*70:0),z=1300-i*330;rod(still,wood,[x,0,z],[x,9,z],.16,.11,6);box(still,wood,x,8.4,z,2.4,.14,.14)}
 for(const [x,z] of [[-250,-2700],[250,-2700],[-250,-4500],[250,-4500]]){box(still,red,x,2.2,z,6,4.4,.3);box(still,white,x,2.2,z+.05,3,4.4,.3)}
 batch(still);root.add(still)
 for(const [k,x,z,a] of [[0,34,-3570,1],[3,-40,-3650,2.4],[0,-3310,-7590,.4],[3,-3260,-7640,4]]){const o=vehicle(k,1);o.getObjectByName('near').visible=false;o.position.set(x,-.25,z);o.rotation.y=a;o.traverse(q=>{if(q.isMesh)q.material=burntSkin()});root.add(o)}
 // --- low scrub: something for the eye to measure speed and height by ------------------------
 const many=touch?700:2600,ball=new T.IcosahedronGeometry(1,0),nor=ball.attributes.position.clone();ball.setAttribute('normal',nor);const scrub=new T.InstancedMesh(ball,new T.MeshStandardMaterial({color:0xffffff,roughness:1}),many),greens=[0x5c6138,0x6f6d42,0x4c5531,0x857a4d].map(c=>new T.Color(c))
 for(let i=0;i<many;i++){const x=-4200+r()*8400,z=1200-r()*13500,q=.5+1.3*r()*r();spin.setFromAxisAngle(up,r()*6);m4.compose(V(x,q*.3,z),spin,V(q*(1+r()*.6),q*.75,q*(1+r()*.6)));scrub.setMatrixAt(i,m4);scrub.setColorAt(i,greens[r()*4|0])}
 scrub.receiveShadow=true;root.add(scrub)
 // --- the hills far around --------------------------------------------------------------------
 const U=120,W=7,pos=[],col=[],idx=[],low=new T.Color(0x8d8060),high=new T.Color(0x6f6a5a),c=new T.Color();for(let i=0;i<=U;i++)for(let j=0;j<=W;j++){const a=i%U/U*Math.PI*2,s=j/W,ridge=Math.max(.36,.5+.26*Math.sin(a*5+1)+.2*Math.sin(a*11+s*4)+.14*Math.sin(a*23+2+s*7)+.08*Math.sin(a*47)),h=Math.max(-30,1500*ridge*Math.sin(Math.min(1,s*1.15)*Math.PI*.62)**1.6*(1+.25*Math.sin(a*31+s*13))-20),d=40000+s*17000+1800*Math.sin(a*9);pos.push(Math.cos(a)*d,h,Math.sin(a)*d);c.copy(low).lerp(high,Math.min(1,h/1100));col.push(c.r,c.g,c.b)}
 for(let i=0;i<U;i++)for(let j=0;j<W;j++){const p=i*(W+1)+j,q=p+W+1;idx.push(p,p+1,q,q,p+1,q+1)}
 const hills=new T.BufferGeometry();hills.setAttribute('position',new T.Float32BufferAttribute(pos,3));hills.setAttribute('color',new T.Float32BufferAttribute(col,3));hills.setIndex(idx);hills.computeVertexNormals();const h=mesh(root,hills,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));h.castShadow=false;h.frustumCulled=false
}
// Who drives and stands on the range: rows as in gorev.js.
export const CAST=[
 // Two companies that keep firing at each other.
 ...[-2,-1,0,1,2].map((k,i)=>[0,0,k*105-40,-8900-50*(i%2),0]),...[-2.5,-1.5,-.5,.5,1.5,2.5].map((k,i)=>[1,0,k*100+30,-10900-60*(i%2),180]),
 // A row of target tanks behind their banks, two of them driving up and down.
 ...[0,1,2,3,4].map(i=>[1,0,-560+i*220,-3110,180]),
 // A supply column on the road, there and back.
 [1,3,638,-1550,357.5,1650,9,true],[1,3,640,-1500,357.5,1650,9,true],[1,3,642,-1450,357.5,1650,9,true],
 // The village, the airfield's fuel and the air defence behind it all.
 [1,4,TOWN.x-70,TOWN.z-110,20],[1,4,TOWN.x+75,TOWN.z+120,80],[1,4,CIRCLES[1][0],CIRCLES[1][1]+26,45],
 [1,3,FIELD.x-300,FIELD.z+40,90],[1,2,-2600,-14300,180],[1,1,-2150,-14150,175],[1,1,-3050,-14150,185]
]
