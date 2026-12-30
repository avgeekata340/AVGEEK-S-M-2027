import {pressable} from './dugme.js'
import * as T from 'three'
import {group,mesh,box,rod,ring,paint,mat,flat,rad,clamp} from './geo.js'
import {feet,kts} from './flight.js'

// Screen-space helmet layer stays on the line of sight. The separate
// instrument panel stays aligned with the aircraft and fades out under DAS.
export function lightningPit(camera){
 const panel=group(camera),deck=group(panel,0,-.336,-.566)
 deck.rotation.x=-.28
 const rim=mat(0x20272b,.28,.58),caseMat=mat(0x10161a,.24,.65),knob=mat(0x3d4449,.27,.62)
 const screen=paint(1280,510,c=>c.clearRect(0,0,1280,510))
 screen.generateMipmaps=false;screen.minFilter=T.LinearFilter
 box(deck,rim,0,0,0,.804,.351,.064)
 box(deck,caseMat,0,0,.035,.772,.333,.012)
 pressable(mesh(deck,new T.PlaneGeometry(.741,.295),flat(0xffffff,{map:screen,toneMapped:false}),0,0,.043),(u,v)=>u<.28&&v<.32?'gear':u<.5?'arm':'map')
 box(deck,caseMat,0,.18,-.021,.846,.022,.138)
 for(const s of [-1,1]){
  rod(panel,rim,[s*.389,-.164,-.619],[s*.56,-.262,-.344],.023,.037)
  rod(panel,caseMat,[s*.56,-.262,-.344],[s*.576,-.33,.19],.041)
  for(const y of [-.113,.113]){
   rod(deck,knob,[s*.389,y,.028],[s*.389,y,.058],.012,.015,18)
   ring(deck,rim,s*.389,y,.056,.014,.002)
  }
  for(let i=0;i<7;i++)box(deck,knob,s*(.053+i*.046),.156,.045,.03,.008,.006)
 }
 const materials=new Set()
 panel.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;materials.add(o.material);o.material.transparent=true}})
 const ctx=screen.image.getContext('2d'),hud=document.getElementById('hud'),g=hud.getContext('2d')
 const aim=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),vector=new T.Vector3(),inv=new T.Quaternion()
 const deg=n=>String((Math.round(n)%360+360)%360).padStart(3,'0')
 const rounded=Math.round
 const line=(c,...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
 function display(f){
  const c=ctx
  c.fillStyle='#061116';c.fillRect(0,0,1280,510)
  c.textAlign='center';c.font='bold 23px monospace'
  c.strokeStyle='#34515a';c.lineWidth=2
  for(const x of [320,640,960])line(c,x,0,x,510)
  const text=(v,x,y,col='#b7e7e9')=>{c.fillStyle=col;c.fillText(v,x,y)}
  const arc=(x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
  for(const [i,title] of ['ENG   FUEL','FLIGHT','NAV','LIFT   SYS'].entries()){
   c.fillStyle='#143039';c.fillRect(i*320+3,2,314,45);text(title,i*320+160,32)
  }
  const green='#80efb5'
  text('N1  '+rounded(f.spool*125)+' %',160,119,green)
  c.strokeStyle='#244951';c.lineWidth=12;arc(160,198,96,.77*Math.PI,2.23*Math.PI)
  c.strokeStyle=green;arc(160,198,96,.77*Math.PI,(.77+1.46*clamp(f.spool/.8))*Math.PI)
  text(rounded(f.power*100)+' %',160,209);text(rounded(f.fuel)+' KG',160,348)
  text(f.gear>.99?'GEAR DN':f.gear<.01?'GEAR UP':'GEAR ...',160,407,green)
  c.save();c.beginPath();c.arc(480,227,122,0,Math.PI*2);c.clip()
  c.translate(480,227);c.rotate(f.roll);c.translate(0,f.pitch*180)
  c.fillStyle='#236188';c.fillRect(-200,-850,400,850);c.fillStyle='#78553b';c.fillRect(-200,0,400,850)
  c.strokeStyle='#deeff3';c.lineWidth=2
  for(let j=-15;j<=15;j++)line(c,j? -31:-145,j*31,j?31:145,j*31)
  c.restore();c.lineWidth=4;c.strokeStyle='#f8ce61';line(c,405,227,454,227,480,243,506,227,555,227)
  text(rounded(f.ias*kts)+' KT',480,401);text(rounded(f.agl*feet)+' FT',480,447)
  c.strokeStyle='#36646b';c.lineWidth=2
  for(let i=1;i<=3;i++)arc(800,230,i*39,0,Math.PI*2)
  c.save();c.translate(800,230);c.rotate(-f.heading*rad)
  for(let i=0;i<36;i++){line(c,0,-119,0,i%3?-126:-134);c.rotate(Math.PI/18)}
  text('N',0,-140);c.restore()
  c.strokeStyle='#8ce1eb';line(c,780,247,800,201,820,247,800,239,780,247)
  text('HDG '+deg(f.heading),800,393,green);text(f.hasRoute?f.target.number:'NAV',800,440)
  text(f.vtol?'STOVL':'CONV',1120,106,green)
  for(const [i,label,v] of [[0,'FAN',f.liftMode],[1,'FLAP',f.flap/20],[2,'PWR',f.power]]){
   text(label,1029,175+i*66);c.fillStyle='#243a43';c.fillRect(1082,157+i*66,161,16)
   c.fillStyle=green;c.fillRect(1082,157+i*66,161*clamp(v||0),16)
  }
  text('V/S '+rounded(f.vertical*feet*60),1120,397)
  screen.needsUpdate=true
 }
 let last=-1
 return (f,inside)=>{
  hud.hidden=!inside
  panel.visible=inside
  if(!inside)return
  panel.quaternion.copy(camera.userData.head).invert()
  const head=aim.set(0,0,-1).applyQuaternion(camera.userData.head)
  const alpha=1-T.MathUtils.smoothstep(-head.z,.75,.966)
  panel.visible=alpha<.999
  if(panel.visible){
   for(const m of materials){m.opacity=1-alpha;m.depthWrite=alpha<.01}
   if(last<0||f.time<last||f.time-last>.05){display(f);last=f.time}
  }
  const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2)
  if(hud.width!==rounded(w*d)||hud.height!==rounded(h*d)){
   hud.width=rounded(w*d);hud.height=rounded(h*d)
  }
  g.setTransform(d,0,0,d,w*d/2,h*d/2);g.clearRect(-w/2,-h/2,w,h)
  aim.set(0,0,-1).applyQuaternion(camera.quaternion)
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  up.set(0,1,0).applyQuaternion(camera.quaternion)
  const heading=Math.atan2(aim.x,-aim.z)/rad,pitch=Math.asin(clamp(aim.y,-1,1))
  const F=h*.5/Math.tan(camera.fov*.5*rad)
  const unit=clamp(Math.min(h/610,w/838),.7,1.35),side=Math.min(w*.295,245*unit)
  g.textAlign='center';g.textBaseline='middle';g.lineWidth=1.4*unit
  g.strokeStyle=g.fillStyle='#a1ffbf';g.shadowColor='#001912';g.shadowBlur=3
  const text=(v,x,y,size=15)=>{g.font='bold '+size*unit+'px monospace';g.strokeStyle='#14332d88';g.strokeText(v,x,y);g.fillText(v,x,y);g.strokeStyle='#a1ffbf'}
  const tapeY=-Math.min(h*.23,171*unit)
  for(let i=-5;i<=5;i++){
   const mark=5*Math.round(heading/5)+5*i,x=(mark-heading)*side/29
   line(g,x,tapeY,x,tapeY+(mark%10?5:10)*unit)
   if(!(mark%10))text(deg(mark),x,tapeY-11*unit,12)
  }
  text('⌃ '+deg(heading),0,tapeY+22*unit)
  const boxText=(x,v,label)=>{
   const b=43*unit
   g.fillStyle='#051d1c99';g.fillRect(x-b,-14*unit,2*b,28*unit);g.fillStyle='#a1ffbf'
   g.strokeRect(x-b,-14*unit,2*b,28*unit);text(v,x,0,19);text(label,x,-27*unit,12)
  }
  boxText(-side,rounded(f.ias*kts),'KT');boxText(side,rounded((f.pos.y+f.fieldAlt)*feet),'FT')
  text(f.nz.toFixed(1)+' G',-side,31*unit);text('M '+f.mach.toFixed(2),-side,51*unit,13)
  text('R '+rounded(Math.max(0,f.agl)*feet),side,31*unit);text(rounded(f.vertical*feet*60)+' FPM',side,51*unit,13)
  g.save();g.beginPath();g.rect(-side*.63,-h*.148,side*1.26,h*.302);g.clip()
  g.rotate(-Math.atan2(right.y,up.y))
  for(let j=-90;j<=90;j+=5){
   if(Math.abs(pitch-j*rad)>.5)continue
   const y=F*Math.tan(pitch-j*rad)
   g.setLineDash(j<0?[5,4]:[])
   for(const sign of [-1,1])line(g,sign*23*unit,y,sign*(j?53:99)*unit,y)
   if(j)text(j,76*unit,y,11)
  }
  g.restore()
  line(g,-10,0,-4,0,0,4,4,0,10,0)
  if(f.speed>1){
   vector.copy(f.vel).applyQuaternion(inv.copy(camera.quaternion).invert())
   if(vector.z<-.1){
    const x=-F*vector.x/vector.z,y=F*vector.y/vector.z
    if(Math.abs(x)<w*.43&&Math.abs(y)<h*.38){
     g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.stroke();line(g,x-16,y,x-6,y);line(g,x+6,y,x+16,y);line(g,x,y-6,x,y-12)
    }
   }
  }
  text('HDG '+deg(f.heading)+'   '+(f.vtol?'STOVL '+rounded(f.power*100)+'%':f.gear>.98?'LDG':'NAV')+(alpha>.5?'   DAS':''),0,Math.min(h*.188,122*unit),13)
 }
}
