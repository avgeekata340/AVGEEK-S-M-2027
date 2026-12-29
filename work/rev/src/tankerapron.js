// The tanker ramp of Incirlik for the menu: the aircraft is far too big for the hangar,
// so it stands outside, with its sisters of the Asena squadron parked beside it.
import * as T from 'three'
import {asset} from './world.js'
import {group,mat,mesh,box,rod,paint,rng,batch} from './geo.js'
const FOG=0xb9c9d6
export function tankerApron(jet,touch,redraw,profile){
 const root=new T.Group(),random=rng(41)
 // sky with thin cloud and the Taurus mountains to the north
 const sky=paint(2048,1024,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h*.5);g.addColorStop(0,'#2f69ad');g.addColorStop(.55,'#6d9fd0');g.addColorStop(1,'#c3d3df');c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<900;i++){const y=h*(.16+.3*random()**.7),r=(18+70*random())*(1.25-y/h),x=w*(random()*.12+Math.floor(random()*9)/9);g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.085)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.save();c.translate(0,y);c.scale(1,.34);c.translate(0,-y);c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
  for(const [top,col] of [[20,'#a3b6c7'],[12,'#8ea2b1'],[6,'#7f8f8c']]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=4){const t=x/w*Math.PI*2;c.lineTo(x,h*.5+2-top*(.55+.25*Math.sin(3*t+top)+.14*Math.sin(11*t+top*2)+.06*Math.sin(37*t)+.03*Math.sin(83*t)))}c.lineTo(w,h);c.fill()}
  c.fillStyle='#8d9a86';c.fillRect(0,h*.5+2,w,h/2)
 })
 const dome=new T.Mesh(new T.SphereGeometry(800,48,24),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,toneMapped:false}));root.add(dome)
 // concrete slabs with joints, oil marks and the yellow lead-in lines
 const load=(file,rx,ry)=>{const t=new T.TextureLoader().load(asset(file),redraw);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 const plane=(w,d,m,x,y,z)=>{const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);const o=mesh(root,g,m,x,y,z);o.castShadow=false;return o}
 plane(1600,1600,mat(0xffffff,0,1,{map:load('grass_ground.webp',160,160)}),0,-.06,0)
 const slab=mat(0xffffff,.02,.92,{map:load('cracked_concrete_02.webp',70,32)});slab.color.setRGB(1.75,1.95,2.25);plane(420,190,slab,0,0,18)
 const S=touch?1024:2048,marks=paint(S,S/2,(c,w,h)=>{
  c.scale(w/420,h/190);c.clearRect(0,0,420,190);c.translate(210,77)
  c.strokeStyle='rgba(40,42,44,.5)';c.lineWidth=.16;for(let x=-210;x<=210;x+=7.5){c.beginPath();c.moveTo(x,-80);c.lineTo(x,115);c.stroke()}for(let y=-75;y<115;y+=7.5){c.beginPath();c.moveTo(-210,y);c.lineTo(210,y);c.stroke()}
  for(let i=0;i<90;i++){c.fillStyle=`rgba(30,30,30,${.03+.05*random()})`;c.beginPath();c.ellipse(-190+380*random(),-60+160*random(),.6+3*random(),.4+1.5*random(),random()*3,0,7);c.fill()}
  c.strokeStyle='#d9a920';c.lineWidth=.42;c.beginPath();c.moveTo(-210,-46);c.lineTo(210,-46);c.stroke()
  for(let i=-2;i<=2;i++){const x=i*54;c.beginPath();c.moveTo(x+26,-46);c.quadraticCurveTo(x,-46,x,-22);c.lineTo(x,9);c.stroke();c.beginPath();c.moveTo(x-3,9);c.lineTo(x+3,9);c.stroke()
   c.save();c.strokeStyle='#b8322a';c.lineWidth=.3;c.strokeRect(x-24.5,-28,49,56);c.restore();c.save();c.fillStyle='#e6c23a';c.font='bold 5px sans-serif';c.textAlign='center';c.fillText((profile.awacs?'K':'T')+(i+3),x+8,-32);c.restore()}
 });marks.anisotropy=16
 plane(420,190,mat(0xffffff,.02,.9,{map:marks,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),0,.012,18).receiveShadow=true
 // the sisters: the same aircraft, one stand further each time
 for(const i of touch?[-1,1]:[-2,-1,1,2]){const o=jet.clone(true);o.traverse(m=>{if(m.isMesh){m.castShadow=!/^L[VH]\d$/.test(m.material.name);m.receiveShadow=true}});o.position.set(i*54,2.9,profile.hang.z);const b=o.getObjectByName('Boom');if(b)b.rotation.x=-6.5*Math.PI/180;root.add(o)}
 // ramp furniture: hangars with their doors, floodlight masts, ground power, fire bottles, fence
 const stuff=group(root),wall=mat(0xb7b3a6,.05,.85),roof=mat(0x7f8a8e,.35,.6),door=mat(0x8d979a,.3,.6),dark=mat(0x2a2d30,.2,.7),yellow=mat(0xd8a81e,.1,.6),red=mat(0xb02a20,.1,.5),steel=mat(0x9a9d9e,.6,.45),glass=mat(0x33444f,.5,.2)
 for(let i=-2;i<=2;i++){const x=i*62,z=128
  box(stuff,wall,x,6,z,54,12,36)
  const arc=new T.Shape();arc.moveTo(-28,0);for(let k=0;k<=24;k++){const a=-1+k/12;arc.lineTo(28*a,6.2*Math.sqrt(1-.92*a*a)-1)}arc.lineTo(28,0);const g=new T.ExtrudeGeometry(arc,{depth:37.4,bevelEnabled:false});g.translate(0,0,-18.7);mesh(stuff,g,roof,x,12,z)
  for(let k=0;k<6;k++)box(stuff,door,x-20+8*k,5,z-18.15,7.8,10,.3);for(let k=0;k<6;k++)box(stuff,glass,x-20+8*k,8,z-18.33,5,1.2,.08)
  box(stuff,dark,x,10.6,z-18.2,50,.5,.5)}
 for(const x of [-135,-81,-27,27,81,135]){rod(stuff,steel,[x,0,58],[x,19,58],.32,.16,10);box(stuff,dark,x,19.2,58,4.2,.3,.4);for(let k=0;k<4;k++)box(stuff,glass,x-1.6+1.07*k,18.8,57.7,.8,.6,.4)}
 for(const x of [-54,0,54]){const u=x-13.5,z=-13 // power unit, chocks and a fire extinguisher on wheels
  box(stuff,yellow,u,1,z,1.9,1.3,3.1);box(stuff,dark,u,.95,z-1.58,1.5,.9,.05);box(stuff,dark,u+.97,1.1,z,.04,.8,2.2);for(const a of [-1,1])for(const b of [-1,1]){const g=new T.CylinderGeometry(.33,.33,.24,18);g.rotateZ(Math.PI/2);mesh(stuff,g,dark,u+a*.85,.33,z+b*1.05)}
  rod(stuff,red,[x+16,.35,-9],[x+16,1.55,-9],.26,.26,16);rod(stuff,dark,[x+16,1.55,-9],[x+16,1.72,-9],.1,.07,10)
  for(const s of [-1,1])for(const b of [-1.35,1.35])box(stuff,yellow,x+s*3.4,.11,b,1.5,.22,.26)
  for(const [a,b] of [[-20,14],[20,14],[-20,1],[20,1],[0,-24]]){const g=new T.ConeGeometry(.2,.62,14);mesh(stuff,g,mat(0xe0641c,0,.7),x+a,.33,b)}}
 for(let x=-270;x<270;x+=6)rod(stuff,steel,[x,0,152],[x,2.6,152],.04,.04,5)
 batch(stuff)
 // a belt of trees behind the hangars
 const n=touch?90:240,trees=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat(0x4a5c33,0,1),n),m=new T.Matrix4(),tint=new T.Color()
 {const p=trees.geometry.attributes.position;for(let i=0;i<p.count;i++){const k=.78+.34*Math.abs(Math.sin(p.getX(i)*9+p.getY(i)*7)*Math.cos(p.getZ(i)*8));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}trees.geometry.computeVertexNormals()}
 for(let i=0;i<n;i++){const h=3+4*random();m.makeScale(h*.62,h,h*.62).setPosition(-330+660*random(),h*.75,165+50*random());trees.setMatrixAt(i,m);trees.setColorAt(i,tint.setScalar(.75+.5*random()))}root.add(trees)
 return {root,dome,fog:new T.Fog(FOG,230,900)}
}
