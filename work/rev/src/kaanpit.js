// KAAN front office: one wide touch display right across the panel, a small standby screen
// under it, a side stick on the right and a throttle on the left. There is no HUD glass:
// the flight picture is projected by the pilot's helmet, on the line of flight.
import * as T from 'three'
import {instruments as symbols} from './hud.js'
import {group,box,mat,flat,rod,pipe,batch,paint,mesh,clamp,pi,rad} from './geo.js'
import {direction} from './airports.js'
import {kts,feet} from './flight.js'
import {items} from './stores.js'
import {pressable} from './dugme.js'

export function kaanPit(camera){
 const cabin=group(camera),shell=group(cabin)
 const graphite=mat(0x5a636b,.06,.8),rubber=mat(0x272c31,.05,.88),edge=mat(0x3c434a,.2,.6),key=mat(0x4a5157,.15,.6),metal=mat(0x7f848a,.6,.45),seam=mat(0x363d44,.05,.9)
 const face=(g,x,y,z,w,h,m)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)
 const rounded=(w,h,r)=>{const s=new T.Shape(),a=-w/2,b=-h/2;s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h);s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s}
 const plate=(g,w,h,r,d,m,x,y,z)=>mesh(g,new T.ExtrudeGeometry(rounded(w,h,r),{depth:d,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:2}),m,x,y,z)
 // Hood: low and smooth, with the ribbed deck the prototype shows behind its windscreen.
 for(const s of [-1,1]){
  pipe(shell,rubber,[[0,-.172,-1.0],[s*.26,-.178,-1.01],[s*.5,-.225,-.98],[s*.74,-.36,-.93],[s*1.08,-.56,-.86]],.036,48,10)
  pipe(shell,seam,[[0,-.139,-.99],[s*.26,-.145,-1.0],[s*.5,-.192,-.97],[s*.74,-.327,-.92],[s*1.08,-.525,-.85]],.005,48,6)
 }
 // The bow of the canopy, just ahead of the pilot's shoulders, and the sill it stands on.
 pipe(shell,edge,[-1,-.92,-.7,-.38,0,.38,.7,.92,1].map((q,i)=>[q*.6,[-.34,-.05,.24,.43,.5,.43,.24,-.05,-.34][i],-.66]),.017,72,10)
 for(let i=-6;i<=6;i++)box(shell,seam,i*.045,-.142-.0016*i*i*.5,-1.06,.006,.01,.12)
 // Panel, side walls and the two flat consoles.
 plate(cabin,1.16,.5,.05,.05,graphite,0,-.45,-1.06);box(shell,rubber,0,-.82,-1.12,1.6,.5,.05);box(shell,graphite,0,-1.12,-.6,1.2,.03,1.2)
 for(const s of [-1,1]){
  box(shell,graphite,s*.78,-.72,-.6,.05,.5,1.2);box(shell,rubber,s*.75,-.47,-.6,.05,.03,1.2);box(shell,rubber,s*.66,-.66,-1.09,.3,.55,.06)
  // An air outlet and a map light on each side wall.
  box(shell,edge,s*.752,-.6,-.86,.01,.09,.09);for(let j=0;j<3;j++)box(shell,seam,s*.745,-.625+.025*j,-.86,.012,.006,.075)
    box(shell,graphite,s*.55,-.84,-.55,.3,.06,.9);box(shell,edge,s*.4,-.806,-.55,.008,.012,.9)
  for(let j=0;j<3;j++)box(shell,seam,s*.55,-.808,-.3-.26*j,.27,.004,.006)
 }
 // The display itself: one sheet of glass, 20 by 8 inches.
 const W=1536,H=614,sheet=paint(W,H,()=>{});sheet.generateMipmaps=false;sheet.minFilter=T.LinearFilter;sheet.anisotropy=4
 plate(cabin,.93,.385,.016,.02,rubber,0,-.4,-.985)
 const wide=face(cabin,0,-.4,-.957,.9,.36,flat(0xffffff,{map:sheet,toneMapped:false}))
 const small=paint(384,288,()=>{});small.generateMipmaps=false;small.minFilter=T.LinearFilter
 plate(cabin,.2,.155,.01,.02,rubber,0,-.69,-.95);face(cabin,0,-.69,-.922,.18,.135,flat(0xffffff,{map:small,toneMapped:false}))
 const stick=group(cabin,.5,-.8,-.52);rod(stick,rubber,[0,0,0],[0,.13,-.012],.026,.022,16);box(stick,rubber,0,.145,-.018,.05,.045,.055);box(stick,key,-.012,.172,-.03,.014,.01,.014);box(stick,flat(0xb42318),.013,.171,-.012,.011,.008,.011)
 box(shell,rubber,.5,-.8,-.4,.11,.03,.22)
 const throttle=group(cabin,-.5,-.79,-.56);box(shell,rubber,-.5,-.806,-.56,.02,.008,.28);rod(throttle,metal,[0,0,0],[0,.07,0],.013,.012,12);box(throttle,rubber,0,.1,0,.075,.06,.1);box(throttle,key,-.02,.135,-.02,.02,.012,.02);box(throttle,key,.018,.135,.01,.02,.012,.02)
 const mobile=matchMedia('(pointer:coarse)').matches,res=mobile?512:896,layer=paint(res,res,()=>{})
 layer.minFilter=T.LinearFilter;layer.generateMipmaps=false
 const draw=symbols(layer.image),visor=face(cabin,0,0,-.994,.994,.994,flat(0xffffff,{map:layer,transparent:true,depthWrite:false,toneMapped:false}));visor.renderOrder=10
 batch(shell,false);cabin.traverse(o=>{o.castShadow=o.receiveShadow=false});cabin.visible=false
 // Touch keys along the lower edge of the display; each one works.
 const KEYS=[['TAKIM','gear'],['FREN','speed'],['PARAŞÜT','chute'],['FLARE','flare'],['CHAFF','chaff'],['SİLAH','arm'],['KİLİT','lock'],['HARİTA','map']]
 pressable(wide,(u,v)=>{if(v<.13){const k=KEYS[Math.floor(u*8)];if(k)return k[1]}return null})
 let painted=-1,last=-1
 const C={bg:'#050b10',grid:'#1d3a46',ink:'#d7eef2',cyan:'#5fd3e6',green:'#7df0a4',amber:'#ffb84d',red:'#ff6a55',mag:'#e07be0'}
 function sheetDraw(f){
  const c=sheet.image.getContext('2d');c.fillStyle=C.bg;c.fillRect(0,0,W,H)
  if(f.phase===0){sheet.needsUpdate=true;return}
  c.lineCap='round';c.textBaseline='alphabetic'
  const text=(t,x,y,col=C.ink,size=24,al='left')=>{c.fillStyle=col;c.font='700 '+size+'px monospace';c.textAlign=al;c.fillText(t,x,y)}
  const line=(col,w,...a)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let j=0;j<a.length;j+=2)j?c.lineTo(a[j],a[j+1]):c.moveTo(a[j],a[j+1]);c.stroke()}
  const ring=(col,x,y,r,w=2)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke()}
  const d=direction(f),heading=Math.round(f.heading)%360,miles=f.hasRoute?d.distance/1852:0,h3=String(heading).padStart(3,'0')
  for(const x of [360,1000])line(C.grid,2,x,0,x,534)
  // left: engines, fuel, gear and surfaces
  text('MOTOR',20,36,C.cyan);if(f.burner>.05)text('ART YAKICI',340,36,C.amber,22,'right')
  const rpm=Math.round(f.rpm+f.spool*48)
  for(const [i,x] of [[0,96],[1,264]]){
   c.lineWidth=14;c.strokeStyle='#16303a';c.beginPath();c.arc(x,140,62,.75*pi,2.25*pi);c.stroke()
   c.strokeStyle=f.burner>.05?C.amber:C.green;c.beginPath();c.arc(x,140,62,.75*pi,(.75+1.5*clamp(rpm/110,0,1))*pi);c.stroke()
   text(rpm+'%',x,150,C.ink,28,'center');text(i?'SAĞ':'SOL',x,196,C.cyan,18,'center')
  }
  text('YAKIT',20,256,C.cyan,20);text(Math.round(f.fuel||0)+' kg',340,256,C.ink,24,'right');c.fillStyle='#16303a';c.fillRect(20,268,320,14);c.fillStyle=f.fuel<900?C.red:C.green;c.fillRect(20,268,320*clamp((f.fuel||0)/(f.fuelMax||1)),14)
  // a plan of the aircraft: what moves or is damaged lights up
  c.save();c.translate(180,410);const plan=[[0,-92],[14,-50],[30,-38],[40,-6],[112,54],[112,66],[46,62],[78,92],[74,104],[44,100],[26,80],[0,86]],col=f.harm?C.amber:'#3f7f8d'
  c.strokeStyle=col;c.lineWidth=2.5;c.beginPath();plan.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));plan.slice().reverse().forEach(([x,y])=>c.lineTo(-x,y));c.closePath();c.stroke();c.restore()
  for(const [x,y] of [[180,352],[150,440],[210,440]]){c.fillStyle=f.gear>.98?C.green:f.gear<.02?'#20343c':C.amber;c.fillRect(x-8,y-8,16,16)}
  text(f.gear>.98?'TAKIM AÇIK':f.gear<.02?'TAKIM KAPALI':'TAKIM…',20,520,f.gear>.98?C.green:C.ink,20);text('FREN '+Math.round(f.speedBrakeAngle||0)+'°',340,520,f.speedBrakeAngle>2?C.amber:C.ink,20,'right')
  // centre: the moving picture of the world, heading up
  const cx=680,cy=330;c.save();c.beginPath();c.rect(364,0,632,534);c.clip()
  for(const r of [100,200,300])ring(C.grid,cx,cy,r)
  c.save();c.translate(cx,cy);c.rotate(-heading*rad);for(let a=0;a<36;a++){c.save();c.rotate(a*pi/18);line('#3f7f8d',2,0,-300,0,a%3?-290:-280);if(a%9===0)text('KDGB'[a/9],0,-252,C.ink,26,'center');else if(a%3===0)text(String(a*10),0,-256,'#6fa8b4',18,'center');c.restore()}c.restore()
  if(f.hasRoute){const reach=clamp(miles/60,0,1)*300,x=cx+Math.sin(d.delta)*reach,y=cy-Math.cos(d.delta)*reach;line(C.mag,3,cx,cy,x,y);line(C.mag,3,x,y-14,x+14,y,x,y+14,x-14,y,x,y-14);text(f.target.code,x+20,y+8,C.mag,22)}
  for(const o of f.contacts||[]){const dx=o.pos.x-f.pos.x,dz=o.pos.z-f.pos.z,r=Math.hypot(dx,dz)/1852/60*300;if(r>300)continue;const a=Math.atan2(dx,-dz)-heading*rad,x=cx+Math.sin(a)*r,y=cy-Math.cos(a)*r,col2=o.friend?C.green:C.red;line(col2,3,x-10,y+8,x,y-10,x+10,y+8,x-10,y+8)}
  line('#ffffff',3,cx,cy-20,cx+15,cy+15,cx,cy+6,cx-15,cy+15,cx,cy-20);c.restore()
  c.fillStyle='#0a1a22';c.fillRect(616,4,128,40);text(h3+'°',cx,36,'#ffffff',32,'center');text('60 NM',980,34,C.cyan,20,'right');text('DURUM',380,34,C.cyan,20)
  text(f.hasRoute?f.target.code+'  '+miles.toFixed(1)+' NM':'ROTA YOK',380,520,C.mag,24);text(f.training?'EĞİTİM':'VERİ BAĞI',980,520,C.green,20,'right')
  // right: attitude above, weapon bays below
  c.save();c.beginPath();c.rect(1016,48,504,226);c.clip();c.translate(1268,160);c.rotate(f.roll);c.translate(0,f.pitch*260);c.fillStyle='#14496b';c.fillRect(-700,-1200,1400,1200);c.fillStyle='#4f3c22';c.fillRect(-700,0,1400,1200);line('#fff',3,-500,0,500,0)
  for(let j=-8;j<=8;j++)if(j){line('#d0e8ec',2,-60,-j*45,60,-j*45);text(String(j*10),76,-j*45+7,'#d0e8ec',18)}c.restore()
  line('#ffe25a',4,1178,160,1228,160,1268,184,1308,160,1358,160);text(Math.round(f.ias*kts)+' kt',1024,36,C.ink,28);text(Math.round((f.pos.y+(f.fieldAlt||0))*feet)+' ft',1516,36,C.ink,28,'right');text('M '+f.mach.toFixed(2)+'   G '+f.nz.toFixed(1),1268,36,C.green,22,'center')
  line(C.grid,2,1000,290,W,290);text('SİLAH YUVASI',1020,322,C.cyan,20);text(f.bayOpen>.1||f.sideOpen>.1?'AÇIK':'KAPALI',1516,322,f.bayOpen>.1||f.sideOpen>.1?C.amber:C.green,20,'right')
  ;(f.load||[]).forEach((id,i)=>{const x=1036+70*i,o=items[id];c.strokeStyle=o?C.green:C.grid;c.lineWidth=2;c.strokeRect(x-24,340,58,104);if(o){c.save();c.translate(x+12,436);c.rotate(-pi/2);text(o.name.replace(/ Sidewinder| AMRAAM/,'').slice(0,9),0,0,C.ink,18);c.restore()}})
  text('FLARE '+(f.flares??60),1024,484,C.ink,22);text('CHAFF '+(f.chaff??60),1024,516,C.ink,22);text('TOP '+(f.rounds??0),1516,484,C.ink,22,'right');text('V/S '+Math.round((f.vertical||0)*feet*60),1516,516,C.ink,22,'right')
  // touch keys
  KEYS.forEach(([t,k],i)=>{const on=k==='gear'?f.gearDown:k==='speed'?f.speedbrake:k==='chute'?f.deployed:false;c.fillStyle=on?'#1d5a3c':'#0f232d';c.fillRect(i*192+6,542,180,66);c.strokeStyle=on?C.green:'#2f5f6d';c.lineWidth=2;c.strokeRect(i*192+6,542,180,66);text(t,i*192+96,584,on?C.green:C.ink,26,'center')})
  sheet.needsUpdate=true
 }
 function smallDraw(f){
  const c=small.image.getContext('2d');c.fillStyle='#04090c';c.fillRect(0,0,384,288)
  if(f.phase!==0){c.save();c.beginPath();c.arc(192,136,104,0,2*pi);c.clip();c.translate(192,136);c.rotate(f.roll);c.translate(0,f.pitch*170);c.fillStyle='#2f78a8';c.fillRect(-400,-800,800,800);c.fillStyle='#5a4326';c.fillRect(-400,0,800,800);c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(-300,0);c.lineTo(300,0);c.stroke();c.restore()
   c.strokeStyle='#ffe25a';c.lineWidth=4;c.beginPath();c.moveTo(130,136);c.lineTo(170,136);c.lineTo(192,154);c.lineTo(214,136);c.lineTo(254,136);c.stroke();c.fillStyle='#d7eef2';c.font='700 24px monospace';c.textAlign='left';c.fillText(Math.round(f.ias*kts),10,30);c.textAlign='right';c.fillText(Math.round(f.agl*feet),374,30);c.textAlign='center';c.fillText('YEDEK',192,276)}
  small.needsUpdate=true
 }
 return (f,show)=>{
  const fresh=!cabin.visible;cabin.visible=show;if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  stick.rotation.x=clamp(f.stick||0,-1,1)*.14;stick.rotation.z=-clamp(f.bank||0,-1,1)*.14;throttle.position.z=-.5-.13*clamp(f.power||0)
  visor.visible=Math.abs(cabin.quaternion.y)<.65
  if(visor.visible&&(fresh||f.time<painted||f.time-painted>=(mobile?.048:.024))){painted=f.time;draw(f,true,false,2*Math.atan(.5)/rad);layer.needsUpdate=true}
  if(!fresh&&f.time>=last&&f.time-last<(mobile?.14:.09))return
  last=f.time;sheetDraw(f);smallDraw(f)
 }
}
