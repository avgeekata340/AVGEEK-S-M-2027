import {pressable} from './dugme.js'
// Eurofighter front office. Everything is glass: three very large displays side by
// side, two slim ones on the wings of the panel, one between the knees and one along
// each console. The only keys sit in the autopilot strip right below the HUD.
import * as T from 'three'
import {instruments as symbols} from './hud.js'
import {group,box,mat,flat,rod,pipe,batch,paint,mesh,grid,clamp,pi,rad} from './geo.js'
import {direction,airports} from './airports.js'
import {asset} from './world.js'
import {TW,TE,TN,TS} from './turkey.js'
import {items,gun} from './stores.js'
import {kts,feet} from './flight.js'

export function typhoonPit(camera){
 const cabin=group(camera),shell=group(cabin),mobile=matchMedia('(pointer:coarse)').matches
 const black=mat(0x0b0d0f,.05,.92),dark=mat(0x15181b,.12,.78),grey=mat(0x2a2f34,.18,.66),edge=mat(0x3d434a,.35,.5),steel=mat(0x858b91,.7,.38),leather=mat(0x101214,.02,.7)
 for(const m of [black,dark,grey])m.side=T.DoubleSide
 const face=(g,x,y,z,w,h,m)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)
 const rounded=(w,h,r,R=r)=>{
  const s=new T.Shape(),a=-w/2,b=-h/2
  s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-R);s.quadraticCurveTo(a+w,b+h,a+w-R,b+h)
  s.lineTo(a+R,b+h);s.quadraticCurveTo(a,b+h,a,b+h-R);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s
 }
 const slab=(shape,o)=>{const g=new T.ExtrudeGeometry(shape,o);g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g}
 const lip=x=>-.172-.36*Math.abs(x)**2.1,wall=x=>-1.005+.21*x*x

 // --- 1. the panel: one smooth curved surface that carries the glass
 mesh(shell,grid(14,40,(v,u)=>{const x=(u-.5)*2.3,t=lip(x)-.02;return [x,t+(-1.12-t)*v,wall(x)+.05*Math.max(0,v-.55)]}),dark)
 // Hood: matt, softly rounded lip, falling away to the canopy rails.
 mesh(shell,grid(10,48,(v,u)=>{const x=(u-.5)*2.4,a=v*Math.PI*.5;return [x,lip(x)+.028*Math.sin(a*2)+.03*v,wall(x)+.085-.5*v**1.25]}),black)
 pipe(shell,leather,Array.from({length:41},(_,i)=>{const x=(i/20-1)*1.2;return [x,lip(x),wall(x)+.078]}),.021,120,12)
 for(const s of [-1,1]){
  // rails and side walls, with a slim lit strip instead of switches
  pipe(shell,edge,[[s*1.12,-.62,-.9],[s*.8,-.45,-.62],[s*.62,-.37,-.2],[s*.58,-.35,.4]],.022,50,10)
  mesh(shell,grid(8,20,(v,u)=>{const z=-.92+1.3*u,k=clamp((z+.9)/.7),x=1.12-.5*k**.7;return [s*(x-.12*v*v),-.62+.25*k**.8-.52*v,z]}),dark)
  // windscreen arch
  pipe(shell,grey,Array.from({length:17},(_,i)=>{const a=i/16*pi/2;return [s*.7*Math.cos(a)**.8,-.42+.98*Math.sin(a)**.9,-.72-.05*Math.sin(a)]}),.017,40,10)
 }

 // Glass: a flush black tile with the picture right up to a hairline frame.
 const screen=(x,y,w,h,px,{z=wall(x)+.016,turn=-Math.atan(.42*x),tilt=0,parent=cabin}={})=>{
  const g=group(parent,x,y,z);g.rotation.set(tilt,turn,0,'YXZ');const py=Math.round(px*h/w)
  const tile=mesh(g,new T.ExtrudeGeometry(rounded(w+.022,h+.022,.012),{depth:.012,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),black,0,0,-.0165);tile.castShadow=false
  pipe(g,edge,rounded(w+.024,h+.024,.013).getPoints(6).map(p=>[p.x,p.y,-.001]),.0013,120,5)
  const tex=paint(px,py,()=>{});tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  face(g,0,0,.0012,w,h,flat(0xffffff,{map:tex,toneMapped:false}))
  // a faint sheen so that it reads as glass
  face(g,0,0,.0025,w,h,new T.MeshStandardMaterial({color:0x0a0f12,metalness:.2,roughness:.12,transparent:true,opacity:.07,depthWrite:false}))
  return tex
 }
 const Q=mobile?512:768
 const left=screen(-.392,-.487,.352,.352,Q),centre=screen(0,-.463,.372,.372,Q),right=screen(.392,-.487,.352,.352,Q)
 const slimL=screen(-.735,-.6,.2,.3,320),slimR=screen(.735,-.6,.2,.3,320)
 const knee=screen(0,-.79,.27,.19,448,{z:-.9,tilt:-.42})
 const deckL=screen(-.62,-.86,.2,.5,256,{z:-.5,turn:0,tilt:-pi/2+.06}),deckR=screen(.62,-.86,.2,.5,256,{z:-.5,turn:0,tilt:-pi/2+.06})
 for(const s of [-1,1])box(shell,grey,s*.62,-.9,-.5,.27,.06,.66)

 // --- 2. the wide HUD and, right below it, the only keys of the cockpit
 const glass=mat(0xbfd0b4,.15,.3,{transparent:true,opacity:.045,depthWrite:false}),frame=rounded(.76,.56,.05,.13)
 mesh(cabin,new T.ShapeGeometry(frame,16),glass,0,.115,-1.005)
 pipe(shell,dark,frame.getPoints(14).map(p=>[p.x,p.y+.115,-1]),.0085,140,10)
 pipe(shell,edge,frame.getPoints(14).map(p=>[p.x*.985,p.y*.98+.115,-.994]),.0022,140,6)
 for(const s of [-1,1])pipe(shell,dark,[[s*.27,-.215,-.95],[s*.355,-.185,-.965],[s*.383,-.09,-.99],[s*.384,.06,-1]],.021,30,12)
 // projector housing
 mesh(shell,slab(rounded(.56,.1,.022,.04),{depth:.2,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:3}),black,0,-.212,-1.13)
 mesh(shell,new T.SphereGeometry(.12,28,14,0,2*pi,0,pi/2).scale(1.5,.32,1),mat(0x0a1014,.6,.12),0,-.165,-1.06)
 const KEYS=[['A/P','HDG','NAV','ALT','SPD','APP'],['A/T','TRK','V/S','BARO','RAD','IFF']],caps=[]
 const strip=group(cabin,0,-.212,-.884)
 KEYS.forEach((r,j)=>r.forEach((name,i)=>{
  const x=(i-2.5)*.079,y=.0195-.039*j,cap=mesh(shell,slab(rounded(.066,.03,.006),{depth:.006,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),grey,x,-.212+y,-.894);cap.castShadow=false
  caps.push([name,x,y])
 }))
 const legend=paint(1024,190,()=>{}),W0=.496,H0=.092;legend.generateMipmaps=false;legend.minFilter=T.LinearFilter
 face(strip,0,0,.0025,W0,H0,flat(0xffffff,{map:legend,transparent:true,depthWrite:false,toneMapped:false}))
 const WORK={'A/P':'assist','A/T':'assist',NAV:'map',HDG:'map',TRK:'map',SPD:'speed',APP:'gear',RAD:'lock',IFF:'lock'}
 pressable(strip.children.at(-1),(u,v)=>{const x=(u-.5)*W0,y=(v-.5)*H0,c=caps.find(c=>Math.abs(c[1]-x)<.037&&Math.abs(c[2]-y)<.018);return c&&WORK[c[0]]||null})
 let litKeys=''
 function keys(f){
  const on=f.phase===0?[]:['BARO','IFF',f.autoTaxi&&'A/P',f.autoTaxi&&'A/T',f.hasRoute&&'NAV',f.agl<760&&'RAD',f.gearDown&&!f.onGround&&'APP'].filter(Boolean),state=on.join()+(f.phase===0)
  if(state===litKeys)return;litKeys=state
  const c=legend.image.getContext('2d');c.clearRect(0,0,1024,190);c.textAlign='center';c.textBaseline='middle';c.font='700 34px "Barlow Condensed",Arial'
  for(const [n,x,y] of caps){const px=(x/W0+.5)*1024,py=(.5-y/H0)*190,lit=on.includes(n);if(lit){c.fillStyle='rgba(60,255,130,.2)';c.beginPath();c.roundRect(px-66,py-29,132,58,10);c.fill();c.fillStyle='#4dff8e';c.fillRect(px-30,py+20,60,5)}c.fillStyle=f.phase===0?'#59605f':lit?'#9dffbd':'#e6ece8';c.fillText(n,px,py-(lit?4:0))}
  legend.needsUpdate=true
 }

 // Centre stick and the twin throttle grip.
 const stick=group(cabin,0,-1.0,-.5)
 mesh(stick,new T.LatheGeometry([[.085,0],[.08,.012],[.055,.035],[.046,.06],[.036,.072],[.03,.09]].map(p=>new T.Vector2(...p)),28),leather)
 rod(stick,steel,[0,.08,0],[0,.17,-.012],.017,.015,16)
 {const grip=group(stick,0,.17,-.014);grip.rotation.x=.16;mesh(grip,new T.LatheGeometry([[0,0],[.024,0],[.029,.02],[.026,.05],[.028,.085],[.034,.118],[.037,.142],[.03,.162],[0,.168]].map(p=>new T.Vector2(...p)),26).scale(1,1,1.18),leather)
  mesh(grip,new T.SphereGeometry(.03,22,14).scale(1.25,.62,1.25),leather,0,.156,-.008);rod(grip,dark,[0,.1,-.034],[0,.075,-.05],.009,.007,10)}
 const throttle=group(cabin,-.42,-.81,-.55)
 for(const s of [-1,1]){rod(throttle,steel,[s*.026,-.06,0],[s*.026,.03,0],.009,.009,12);mesh(throttle,new T.CapsuleGeometry(.024,.05,8,18).rotateX(pi/2).scale(1,1.1,1),leather,s*.026,.05,0)}
 box(shell,grey,-.42,-.885,-.55,.13,.04,.42)

 const res=mobile?512:896,layer=paint(res,res,()=>{});layer.minFilter=T.LinearFilter;layer.generateMipmaps=false
 const draw=symbols(layer.image),lensHUD=face(cabin,0,0,-.994,.994,.994,flat(0xffffff,{map:layer,transparent:true,depthWrite:false,toneMapped:false}));lensHUD.renderOrder=10
 batch(shell,false);cabin.traverse(o=>{o.castShadow=o.receiveShadow=false});cabin.visible=false

 // --- 3. what the glass shows
 const land=new Image();land.src=asset('turkiye.webp')
 const mono='"IBM Plex Mono",monospace',CY='#5fe3e8',GR='#62f08d',AM='#ffc24a',WH='#f2f7f6',RD='#ff5a4d',DIM='#3a5558'
 function panel(tex,f,size,drawing){
  const c=tex.image.getContext('2d'),w=tex.image.width,h=tex.image.height,k=w/size;c.setTransform(1,0,0,1,0,0);c.fillStyle='#020607';c.fillRect(0,0,w,h)
  if(f.phase!==0){
   c.setTransform(k,0,0,k,0,0);c.lineCap='round';c.lineJoin='round'
   const text=(t,x,y,col=WH,s=18,align='left',weight=600)=>{c.fillStyle=col;c.font=weight+' '+s+'px '+mono;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(t,x,y)}
   const line=(col,wd,...a)=>{c.strokeStyle=col;c.lineWidth=wd;c.beginPath();for(let j=0;j<a.length;j+=2)j?c.lineTo(a[j],a[j+1]):c.moveTo(a[j],a[j+1]);c.stroke()}
   const arc=(col,wd,x,y,r,a=0,b=2*pi)=>{c.strokeStyle=col;c.lineWidth=wd;c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
   drawing(c,size,h/k,text,line,arc)
  }
  tex.needsUpdate=true
 }
 // The aircraft from above, nose up, 100 units long.
 const shape=new Path2D('M0,-50 L2.5,-38 L3.5,-30 L11,-22 L11,-20 L4,-22 L5.5,-10 L32,24 L32,29 L6,34 L5,44 L-5,44 L-6,34 L-32,29 L-32,24 L-5.5,-10 L-4,-22 L-11,-20 L-11,-22 L-3.5,-30 L-2.5,-38 Z')
 const others=f=>(f.others||[]).filter(o=>o.pos).map(o=>{const x=o.pos.x-f.pos.x,z=o.pos.z-f.pos.z;return {o,range:Math.hypot(x,z)/1852,off:Math.atan2(x,-z)-f.heading*rad,foe:f.side===undefined||o.side!==f.side}})
 const views=[
  // Centre: the moving map of the real country, heading up.
  f=>panel(centre,f,600,(c,w,h,text,line,arc)=>{
   const cx=300,cy=372,reach=60,scale=262/reach,hd=f.heading*rad,d=f.hasRoute?direction(f):null
   c.save();c.beginPath();c.rect(0,0,w,h);c.clip();c.translate(cx,cy);c.rotate(-hd)
   c.fillStyle='#0c2a3c';c.fillRect(-900,-900,1800,1800)
   if(land.complete&&land.naturalWidth){const m=scale/1852;c.globalAlpha=.62;c.drawImage(land,(TW-f.pos.x)*m,(TN-f.pos.z)*m,(TE-TW)*m,(TS-TN)*m);c.globalAlpha=1}
   c.fillStyle='rgba(2,12,16,.3)';c.fillRect(-900,-900,1800,1800)
   for(const a of airports){const x=(a.x-f.pos.x)/1852*scale,y=(a.z-f.pos.z)/1852*scale;if(Math.hypot(x,y)>430)continue;c.save();c.translate(x,y);arc(CY,2.4,0,0,6);c.rotate(hd);text(a.code,10,5,CY,14);c.restore()}
   c.restore()
   for(const r of [87,175,262])arc('rgba(190,240,240,.42)',1.5,cx,cy,r)
   for(let a=0;a<36;a++){const q=a*pi/18-hd,s=Math.sin(q),k=-Math.cos(q);line('rgba(230,250,250,.8)',a%3?1.4:2.6,cx+s*262,cy+k*262,cx+s*(a%3?254:248),cy+k*(a%3?254:248));if(a%3===0)text(a%9?String(a):'NESW'[a/9],cx+s*234,cy+k*234+6,a%9?WH:AM,17,'center')}
   if(d){const m=clamp(d.distance/1852/reach,0,1.05)*262,x=cx+Math.sin(d.delta)*m,y=cy-Math.cos(d.delta)*m;c.setLineDash([9,7]);line('#ff7bf2',2.6,cx,cy,x,y);c.setLineDash([]);line('#ff7bf2',3,x,y-11,x+11,y,x,y+11,x-11,y,x,y-11);text(f.target.code,x+16,y+6,'#ff7bf2',17)}
   for(const t of others(f)){if(t.range>reach)continue;const x=cx+Math.sin(t.off)*t.range*scale,y=cy-Math.cos(t.off)*t.range*scale;c.fillStyle=t.foe?RD:GR;c.beginPath();t.foe?(c.moveTo(x,y-10),c.lineTo(x+9,y+7),c.lineTo(x-9,y+7)):c.arc(x,y,7,0,2*pi);c.fill()}
   c.save();c.translate(cx,cy);c.scale(.52,.52);c.fillStyle='#fff';c.strokeStyle='#04161a';c.lineWidth=5;c.stroke(shape);c.fill(shape);c.restore()
   c.fillStyle='rgba(2,10,13,.82)';c.fillRect(0,0,w,54);c.fillRect(0,h-50,w,50)
   text('PA',18,37,CY,24);text(String(Math.round(f.heading)%360||360).padStart(3,'0')+'°',300,39,WH,32,'center',700);text(reach+' NM',582,37,CY,20,'right')
   text(d?f.target.code+'  '+(d.distance/1852).toFixed(1)+' NM':'ROTA YOK',18,h-17,'#ff9df6',21);text(d?'ETA '+(f.ias>40?Math.max(0,d.distance/Math.max(f.speed??f.ias,1)/60).toFixed(1)+' dk':'--'):'',582,h-17,WH,20,'right')
  }),
  // Left: the radar picture.
  f=>panel(left,f,600,(c,w,h,text,line,arc)=>{
   const cx=300,cy=520,R=430,half=60*rad,range=80,turn=a=>[cx+Math.sin(a),cy-Math.cos(a)]
   const g=c.createRadialGradient(cx,cy,20,cx,cy,R);g.addColorStop(0,'rgba(20,110,70,.38)');g.addColorStop(1,'rgba(8,50,40,.16)');c.fillStyle=g;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,R,-pi/2-half,-pi/2+half);c.closePath();c.fill()
   for(const k of [.25,.5,.75,1]){arc(k===1?GR:'#2b7d57',k===1?2.4:1.5,cx,cy,R*k,-pi/2-half,-pi/2+half);text(String(range*k),cx+Math.sin(half)*R*k+8,cy-Math.cos(half)*R*k+8,'#58b98a',15)}
   for(const a of [-60,-30,0,30,60]){const s=Math.sin(a*rad),k=Math.cos(a*rad);line(Math.abs(a)===60?GR:'#2b7d57',Math.abs(a)===60?2.4:1.3,cx,cy,cx+s*R,cy-k*R)}
   const sweep=Math.sin(f.time*1.5)*half;for(let i=0;i<9;i++){const a=sweep-Math.sign(Math.cos(f.time*1.5))*i*.022;c.globalAlpha=.55*(1-i/9);line('#8dffb9',4,cx,cy,cx+Math.sin(a)*R,cy-Math.cos(a)*R)}c.globalAlpha=1
   let n=0;for(const t of others(f)){const a=Math.atan2(Math.sin(t.off),Math.cos(t.off));if(Math.abs(a)>half||t.range>range)continue;n++;const x=cx+Math.sin(a)*R*t.range/range,y=cy-Math.cos(a)*R*t.range/range;c.strokeStyle=c.fillStyle=t.foe?RD:GR;c.lineWidth=3;c.strokeRect(x-11,y-11,22,22);c.fillRect(x-3,y-3,6,6);text(t.range.toFixed(0)+' NM',x+17,y+6,t.foe?RD:GR,16)}
   // horizon line across the scan
   c.save();c.translate(cx,300);c.rotate(f.roll);line(CY,2.4,-150,f.pitch*260,-44,f.pitch*260);line(CY,2.4,44,f.pitch*260,150,f.pitch*260);c.restore();line(WH,3,cx-24,300,cx-8,300,cx,310,cx+8,300,cx+24,300)
   text('RADAR',18,37,CY,24);text(n?n+' HEDEF':'TARAMA',582,37,n?RD:GR,21,'right');text('A/A  TWS',18,66,'#8fb8ac',17)
   text('CAPTOR',18,h-17,'#8fb8ac',17);text(range+' NM',582,h-17,CY,20,'right')
  }),
  // Right: engines on top, the aircraft with its stores below.
  f=>panel(right,f,600,(c,w,h,text,line,arc)=>{
   const rpm=clamp((f.rpm+f.spool*48)/110),hot=f.burner>.05
   text('MOTOR / SİLAH',18,37,CY,24);text(hot?'ART YAKICI':'',582,37,AM,21,'right')
   for(const [i,x] of [[0,120],[1,300]]){
    const a0=.75*pi,a1=2.25*pi,v=clamp(rpm*(1-.006*i));arc('#16302f',15,x,148,66,a0,a1);arc(hot?AM:GR,15,x,148,66,a0,a0+(a1-a0)*Math.max(.01,v))
    text(Math.round(v*110)+'%',x,156,WH,27,'center',700);text(i?'SAĞ':'SOL',x,196,'#8fb8ac',16,'center')
   }
   const row=(t,v,y,col=WH)=>{text(t,412,y,'#8fb8ac',17);text(v,582,y,col,20,'right')}
   row('EGT',Math.round(320+rpm*430+f.burner*180)+'°',104);row('NOZUL',Math.round(hot?88:64-26*f.spool)+'%',136);row('FREN',Math.round(f.speedBrakeAngle||0)+'°',168,f.speedBrakeAngle>2?AM:WH);row('TAKIM',f.gear>.98&&f.gearDown?'KİLİTLİ':f.gear<.02?'YUKARI':'HAREKET',200,f.gear>.98&&f.gearDown?GR:f.gear<.02?WH:AM)
   line(DIM,1.6,18,232,582,232)
   c.save();c.translate(300,404);c.scale(3.35,3.35);c.fillStyle='#0c1c20';c.strokeStyle='#8fd6da';c.lineWidth=.7;c.fill(shape);c.stroke(shape);c.restore()
   const at=[[-92,424],[-58,436],[-16,452],[0,398],[16,452],[58,436],[92,424]],load=f.load||f.plan||[],count=new Map()
   load.forEach((n,i)=>{const it=items[n];if(!it)return;count.set(it.name,(count.get(it.name)||0)+1);if(!at[i])return;const [x,y]=at[i];c.fillStyle=it.type==='air'?GR:it.type==='tank'?'#9aa7ad':AM;c.beginPath();c.roundRect(x-4,y-22,8,40,4);c.fill()})
   let y=268;for(const [name,n] of [...count].slice(0,8)){text(n+'×',18,y,AM,17);text(name.replace(/AIM-120C /,'').slice(0,17),50,y,WH,16);y+=25}
   if(!count.size)text('YÜK YOK',18,268,'#8fb8ac',18)
   text('27 mm',582,268,'#8fb8ac',17,'right');text(String(f.rounds??150),582,298,GR,27,'right',700)
   text('FLARE '+(f.flares??60),18,h-17,GR,20);text('CHAFF '+(f.chaff??60),582,h-17,GR,20,'right')
  }),
  // Wings of the panel: digital flight data right, warnings and state left.
  f=>panel(slimR,f,320,(c,w,h,text,line)=>{
   c.save();c.beginPath();c.roundRect(20,20,280,210,10);c.clip();c.translate(160,125);c.rotate(f.roll);c.translate(0,f.pitch*170);c.fillStyle='#1c6aa8';c.fillRect(-500,-900,1000,900);c.fillStyle='#6d4a22';c.fillRect(-500,0,1000,900);line(WH,2.5,-400,0,400,0);for(let j=-6;j<=6;j++)if(j){line(WH,1.6,-26,-j*29.7,26,-j*29.7);text(String(Math.abs(j*10)),34,-j*29.7+5,WH,13)}c.restore()
   line('#ffe14a',4,96,125,134,125,146,136);line('#ffe14a',4,224,125,186,125,174,136)
   const r=(t,v,y)=>{text(t,20,y,'#8fb8ac',22);text(v,300,y,WH,32,'right',700)};r('KT',String(Math.round(f.ias*kts)),282);r('FT',String(Math.round(f.pos.y*feet)),328);r('HDG',String(Math.round(f.heading)%360||360).padStart(3,'0'),374);r('M',f.mach.toFixed(2),420);r('G',f.nz.toFixed(1),h-14)
  }),
  f=>panel(slimL,f,320,(c,w,h,text)=>{
   const cells=[['TAKIM',f.gearDown,f.gear>.98?GR:AM],['HAVA FRENİ',f.speedBrakeAngle>2,AM],['PARAŞÜT',f.deployed,AM],['TEKER FRENİ',f.brake>.2,GR],['ART YAKICI',f.burner>.05,AM],['ALÇAK',f.phase!==0&&!f.onGround&&!f.gearDown&&f.agl<150,RD],['STALL',!f.onGround&&f.aoa/rad>22,RD],['FÜZE',!!f.warned,RD]]
   text('UYARI',20,34,CY,22);cells.forEach(([t,on,col],i)=>{const y=52+i*51;c.fillStyle=on?col:'#0b1719';c.beginPath();c.roundRect(20,y,280,42,6);c.fill();text(t,160,y+29,on?'#04100c':'#4d6669',21,'center',700)})
  }),
  f=>panel(knee,f,448,(c,w,h,text,line)=>{
   text('TELSİZ',18,36,CY,22);text(f.tower||'GUARD 243.000',430,36,GR,20,'right');line(DIM,1.5,18,52,430,52)
   text('ROTA',18,92,'#8fb8ac',20);text(f.hasRoute?f.target.code+' / '+f.target.number:'----',430,92,'#ff9df6',24,'right');const d=f.hasRoute?direction(f):null
   text('KERTERİZ',18,136,'#8fb8ac',20);text(d?String(d.bearing).padStart(3,'0')+'°':'---',430,136,WH,24,'right');text('MESAFE',18,180,'#8fb8ac',20);text(d?(d.distance/1852).toFixed(1)+' NM':'---',430,180,WH,24,'right')
   text('RAD ALT',18,224,'#8fb8ac',20);text(Math.round(f.agl*feet)+' FT',430,224,GR,24,'right');text('EUROFIGHTER',224,284,DIM,18,'center')
  }),
  f=>panel(deckL,f,256,(c,w,h,text)=>{
   text('GAZ',20,40,CY,24);c.fillStyle='#0b1719';c.fillRect(40,64,176,480);const k=clamp(f.power||0);c.fillStyle=f.burner>.05?AM:GR;c.fillRect(40,544-480*k,176,480*k);text(Math.round(k*100)+'%',128,590,WH,34,'center',700)
  }),
  f=>panel(deckR,f,256,(c,w,h,text)=>{
   text('SİSTEM',20,40,CY,24);['HİDROLİK','ELEKTRİK','OKSİJEN','KABİN','IFF','DATALINK','DASS'].forEach((t,i)=>{text(t,20,104+i*70,'#8fb8ac',22);text('OK',236,104+i*70,GR,24,'right',700)})
  })]
 let painted=-1,last=-1,turn=0
 return function(f,show){
  const fresh=!cabin.visible;cabin.visible=show;if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  stick.rotation.x=clamp(f.stick||0,-1,1)*.16;stick.rotation.z=-clamp(f.bank||0,-1,1)*.16;throttle.position.z=-.47-.15*clamp(f.power||0)
  lensHUD.visible=Math.abs(cabin.quaternion.y)<.65
  if(lensHUD.visible&&(fresh||f.time<painted||f.time-painted>=(mobile?.048:.024))){painted=f.time;draw(f,true,false,2*Math.atan(.5)/rad);layer.needsUpdate=true}
  keys(f)
  // One display per beat keeps the cost of eight screens flat.
  if(fresh){for(const v of views)v(f);last=f.time;return}
  if(f.time>=last&&f.time-last<(mobile?.05:.03))return
  last=f.time;turn++;views[turn%3](f);if(turn%6===0)views[3+turn/6%5](f)
 }
}
