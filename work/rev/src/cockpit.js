import {pressable,key as knob} from './dugme.js'
import {tankerPit} from './tankerpit.js'
import {kaanPit} from './kaanpit.js'
import {hornetPit} from './hornetpit.js'
import {lightningPit} from './lightningpit.js'
import {interior} from './interior.js'
import {raptorPit} from './raptorpit.js'
import {typhoonPit} from './typhoonpit.js'
import {instruments as symbols} from './hud.js'
import {solo} from './aircraft.js'
import * as T from 'three'
import {group,box,mat,flat,mesh,rod,pipe,batch,paint,ring,pi,rad} from './geo.js'
import {direction} from './airports.js'
import {kts,feet} from './flight.js'

// Forward instrument stack in camera coordinates. HUD subtends the same angle as the 2D symbology.
export function cockpit(camera,profile=solo){
 if(profile.heavy)return tankerPit(camera,profile)
 if(profile.lightning)return lightningPit(camera)
 if(profile.kaan)return kaanPit(camera)
 if(profile.hornet)return hornetPit(camera)
 if(profile.typhoon)return typhoonPit(camera)
 if(profile.raptor)return raptorPit(camera)
 const cabin=group(camera),shell=group(cabin)
 const graphite=mat(0x15191d,.16,.77),rubber=mat(0x080b0d,.11,.8),edge=mat(0x343a40,.26,.57)
 const key=mat(0x292c2f,.22,.74),metal=mat(0x6a6e70,.58,.49),glass=mat(0xa0bfb9,.15,.44,{transparent:true,opacity:.069,depthWrite:false})
 const green=flat(0x9ad987),amber=flat(0xffb739)
 const face=(g,x,y,z,w,h,m)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)
 function screw(x,y,z){
  rod(shell,metal,[x,y,z-.004],[x,y,z],.0057,.0054,8)
  box(shell,rubber,x,y,z+.0001,.008,.0017,.001).rotation.z=Math.sin(x*416+y*725)
 }
 // Combiner, support arms, bolts, sill, instrument coaming.
 const outline=[[-.312,-.174],[-.312,.353],[-.263,.423],[.263,.423],[.312,.353],[.312,-.174]]
 const lens=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
 mesh(cabin,new T.ShapeGeometry(lens),glass,0,0,-1.005)
 for(let i=1;i<outline.length;i++)rod(shell,edge,[...outline[i-1],-1],[...outline[i],-1],.0036,.0036,8)
 // Recess the instrument tub behind the coaming, without a vertical
 // canopy bow across the pilot's forward view.
 box(shell,graphite,0,-.626,-1.099,1.53,.716,.21)
 for(const side of [-1,1]){
  const sill=box(shell,rubber,side*.94,-.664,-1.067,.65,.55,.18)
  sill.rotation.z=-side*.60
  const rail=box(shell,graphite,side*1.115,-.584,-.937,.85,.07,.16)
  rail.rotation.z=-side*.55
  const pad=box(shell,edge,side*.415,-.747,-.961,.37,.247,.085)
  pad.rotation.x=-.17
  for(let j=0;j<5;j++){
   const x=side*(.279+.066*j)
   rod(shell,rubber,[x,-.678,-.92],[x,-.678,-.895],.021,.019,10)
   rod(shell,metal,[x,-.678,-.89],[x,-.658,-.865],.004,.005,8)
   for(let row=0;row<2;row++)box(shell,key,x,-.74-.049*row,-.90,.048,.034,.022)
  }
 }
 box(shell,rubber,0,-.642,-.944,.421,.222,.073)
 for(const side of [-1,1]){
  const x=.105*side
  rod(shell,graphite,[x,-.632,-.902],[x,-.632,-.873],.088,.085,36)
  ring(shell,edge,x,-.632,-.869,.081,.004)
  for(let i=0;i<24;i++){
   const q=i*pi/12
   box(shell,metal,x+.069*Math.sin(q),-.632+.069*Math.cos(q),-.866,.002,i%3?.007:.014,.002).rotation.z=-q
  }
  box(shell,metal,x+side*.017,-.609,-.86,.004,.069,.002).rotation.z=-side*.68
 }
 box(shell,rubber,0,-.22,-1.016,.59,.102,.09)
 for(const s of [-1,1]){
  pipe(shell,graphite,[[s*.225,-.199,-1.04],[s*.406,-.213,-1.05],[s*.62,-.254,-1.021],[s*.75,-.34,-1],[s*1.07,-.53,-.94]],.056)
  pipe(shell,rubber,[[s*.215,-.15,-1],[s*.387,-.16,-1],[s*.61,-.214,-1],[s*.724,-.291,-1],[s*1.07,-.495,-.95]],.015)
  pipe(shell,edge,[[s*.288,-.22,-.97],[s*.334,-.129,-1.016],[s*.327,.16,-1.02]],.016)
  rod(shell,graphite,[s*.317,-.166,-1],[s*.317,.19,-1],.017,.009)
  rod(shell,rubber,[s*.28,-.198,-.986],[s*.417,-.207,-1],.027)
  for(let i=0;i<3;i++)screw(s*.318,-.114+i*.14,-.986)
  for(let i=0;i<10;i++)box(shell,rubber,s*(.389+i*.013),-.197-i*.0023,-.97,.007,.021,.014)
 }
 const ink=paint(1024,512,(c,w,h)=>{
  c.fillStyle='#191c1c';c.fillRect(0,0,w,h)
  c.textAlign='center'
  const rows=[['COM 1','COM 2','IFF','LIST','A–A','A–G'],['T-ILS','ALOW','STPT','CRUS','TIME','MARK'],['FIX','A-CAL','M-SEL','RCL','0','ENTR']]
  rows.forEach((arr,j)=>arr.forEach((s,i)=>{
   const x=94+167*i,y=98+139*j
   c.fillStyle='#0d1010';c.fillRect(x-69,y-53,140,114)
   c.fillStyle='#555959';c.fillRect(x-63,y-49,127,102)
   c.fillStyle='#303434';c.fillRect(x-61,y-43,125,96)
   c.fillStyle='#e2e1cd';c.font='bold 29px sans-serif';c.fillText(s,x,y+(j?0:10))
   if(j){c.font='bold 36px monospace';c.fillText(j===1?i+1:i<3?i+7:i===3?'↶':i===4?'0':'↵',x,y+37)}
  }))
  c.font='25px monospace';c.fillStyle='#c9ccc4';c.fillText('BRT       DEPR       DCS       SEQ       FLIR',512,485)
 })
 box(shell,graphite,0,-.278,-.971,.428,.213,.064)
 const input=flat(0xffffff,{map:ink})
 const engines=[]
 if(profile.phantom){
  // Twin engine gauges flanked by the windscreen standards.
  for(const side of [-1,1]){
   rod(shell,graphite,[side*.61,-.21,-1],[side*.4,.61,-1.04],.033,.022)
   rod(shell,edge,[side*.58,-.21,-1],[side*.37,.61,-1.04],.008,.008)
   const x=side*.092
   const rpm=paint(256,256,c=>{
    c.fillStyle='#121516';c.fillRect(0,0,256,256);c.translate(128,128)
    c.strokeStyle='#999';c.lineWidth=6;c.beginPath();c.arc(0,0,122,0,7);c.stroke()
    c.fillStyle='#eee';c.font='bold 20px monospace';c.textAlign='center'
    c.fillText(side<0?'SOL':'SAĞ',0,-36);c.fillText('DEVİR',0,48)
    for(let k=0;k<=40;k++){
     c.save();c.rotate(-2.35+4.7*k/40);c.fillStyle=k>37?'#f33':'white';c.fillRect(-2,-112,4,k%4?10:21);c.restore()
    }
   })
   face(shell,x,-.268,-.929,.166,.166,flat(0xffffff,{map:rpm}))
   const hand=group(cabin,x,-.268,-.921)
   box(hand,flat(0xf9f4d3),0,.027,0,.004,.072,.003);engines.push(hand)
   rod(shell,metal,[x,-.268,-.918],[x,-.268,-.91],.008)
  }
 }else{
 face(shell,0,-.268,-.936,.356,.17,input)
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  const u=(94+167*i)/1024,v=1-(98+139*j)/512
  const x=(u-.5)*.356,y=-.268+(v-.5)*.17
  box(shell,key,x,y,-.930,.045,.033,.012)
  const plane=face(shell,x,y,-.923,.044,.032,input)
  const uv=plane.geometry.attributes.uv
  for(let n=0;n<4;n++)uv.setXY(n,u+(uv.getX(n)-.5)*.122,v+(uv.getY(n)-.5)*.185)
 }
 }
 const dials=flat(0xffffff,{map:paint(1024,512,c=>{
  for(let i=0;i<2;i++){
   c.save();c.translate(256+i*512,256);c.fillStyle='#0b1011';c.beginPath();c.arc(0,0,256,0,7);c.fill()
   c.fillStyle='#e4e4d2';c.textAlign='center';c.textBaseline='middle'
   c.font='bold 28px monospace';c.fillText(i?'ALT':'KNOTS',0,-70)
   for(let k=0;k<50;k++){
    const a=k*pi/25;c.save();c.rotate(a);c.fillRect(-2,-247,4,k%5?15:29);c.restore()
    if(!(k%5))c.fillText((k/5)*(i?1:10),186*Math.sin(a),-186*Math.cos(a))
   }
   c.fillStyle='#4c544f';c.fillRect(-76,61,152,41)
   c.fillStyle='#f6f6dd';c.fillText(i?'1013':'× 10',0,83);c.restore()
  }
 })})
 const small=[]
 for(const s of [-1,1]){
  const g=face(shell,.105*s,-.632,-.862,.143,.143,dials).geometry,uv=g.attributes.uv
  for(let i=0;i<4;i++)uv.setX(i,(uv.getX(i)+(s>0?1:0))*.5)
  const hand=group(cabin,.105*s,-.632,-.857)
  box(hand,flat(0xe7e9dd),0,.026,0,.003,.062,.003)
  rod(shell,edge,[.105*s,-.632,-.857],[.105*s,-.632,-.852],.009)
  small.push(hand)
 }
 const flightHands=[]
 if(profile.phantom){
  const trim=mat(0x303a3e,.32,.54),light=flat(0xeae5cc)
  const arch=[[-.61,-.21,-.99],[-.46,.406,-1],[-.344,.57,-.96],[0,.637,-.93],[.344,.57,-.96],[.46,.406,-1],[.61,-.21,-.99]]
  pipe(shell,graphite,arch,.042,42,12)
  pipe(shell,metal,arch.map(([x,y,z])=>[x*.965,y*.955,z+.018]),.009,42,8)
  for(const side of [-1,1]){
   pipe(shell,rubber,[[side*.99,-.38,-.55],[side*.88,.19,-.52],[side*.619,.648,-.4],[side*.33,.82,-.34],[0,.87,-.335]],.049,27,10)
   for(let j=0;j<7;j++)screw(side*(.58-.025*j),-.115+.094*j,-.957)
   const hood=box(shell,trim,side*.34,.477,-.934,.174,.088,.042)
   hood.rotation.z=-side*.31
   box(shell,metal,side*.34,.477,-.909,.15,.061,.01).rotation.z=-side*.31
  }
  box(shell,trim,-.405,-.4,-.939,.384,.382,.063)
  const labels=['HIZ  KT','İRTİFA  FT','G','DİKEY  HIZ']
  for(let j=0;j<4;j++){
   const x=-.494+.179*(j%2),y=-.31-.179*Math.floor(j/2)
   const dial=paint(384,384,c=>{
    c.fillStyle='#121416';c.fillRect(0,0,384,384);c.translate(192,192)
    c.fillStyle='#ebe9da';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText(labels[j],0,61)
    c.font='bold 24px monospace'
    for(let i=0;i<=40;i++){
     const a=-2.45+i*.1225
     c.save();c.rotate(a);c.fillStyle=i>=37?'#ff775e':'#eceadf';c.fillRect(-2,-168,4,i%5?13:30);c.restore()
     if(i%5===0)c.fillText(String((i/5)*[100,5,1,5][j]-(j===3?20:0)),110*Math.sin(a),-110*Math.cos(a)+8)
    }
    c.fillStyle='#b5beaa';c.font='17px monospace'
    c.fillText(['','×1000','','×1000 FT/MIN'][j],0,83)
   })
   face(shell,x,y,-.9,.172,.172,flat(0xffffff,{map:dial}))
   ring(shell,rubber,x,y,-.892,.081,.006)
   ring(shell,metal,x,y,-.886,.078,.0018)
   const hand=group(cabin,x,y,-.88)
   box(hand,light,0,.025,0,.0036,.08,.002)
   rod(shell,metal,[x,y,-.878],[x,y,-.87],.009)
   flightHands.push(hand)
  }
  const idPlate=paint(512,80,c=>{
   c.fillStyle='#060808';c.fillRect(0,0,512,80);c.fillStyle='#e2dcc4';c.font='bold 44px monospace';c.textAlign='center';c.fillText('F-4E   77-0303',256,56)
  })
  face(shell,0,-.154,-.95,.283,.043,flat(0xffffff,{map:idPlate}))
 }
 const instruments=[]
 for(const s of [-1,1]){
  for(let k=0;k<3;k++){
   const x=.194*s,y=-.218-.058*k
   rod(shell,edge,[x,y,-.949],[x,y,-.923],.019,.018,16)
   box(shell,metal,x,y,-.922,.004,.015,.001).rotation.z=s*(.6+k)
  }
  const x=.405*s,y=-.398
  if(!profile.phantom||s===1){
  box(shell,rubber,x,y,-.959,.361,.363,.081)
  box(shell,edge,x,y,-.921,.338,.337,.011)
  box(shell,graphite,x,y,-.912,.327,.327,.012)
  for(const k of [-1,1])for(const j of [-1,1])screw(x+k*.153,y+j*.152,-.9)
  for(let b=-2;b<=2;b++)for(const k of [-1,1]){
   box(shell,key,x+k*.146,y+b*.046,-.901,.029,.031,.015)
   box(shell,key,x+b*.046,y+k*.146,-.901,.03,.026,.015)
   box(shell,metal,x+b*.046,y+k*.146,-.893,.011,.002,.001)
  }
  const tex=paint(384,384,()=>{});tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  pressable(face(cabin,x,y,-.903,.25,.25,flat(0xffffff,{map:tex,toneMapped:false})),()=>x<0?'arm':'map')
  instruments.push(tex)
  }else instruments.push(null)
  const panel=box(shell,graphite,s*.68,-.43,-.983,.19,.31,.086)
  panel.rotation.y=-s*.16
  for(let j=0;j<3;j++){
   const y=-.339-.083*j
   rod(shell,rubber,[s*.648,y,-.938],[s*.648,y,-.92],.039,.039,26)
   ring(shell,metal,s*.648,y,-.916,.037,.0019)
   for(let i=0;i<12;i++){
    const q=i*pi/6
    box(shell,metal,s*.648+.03*Math.sin(q),y+.03*Math.cos(q),-.913,.002,.006,.001).rotation.z=-q
   }
   for(let i=0;i<3;i++)box(shell,i===0?green:rubber,s*.731,y-.014+i*.016,-.927,.039,.008,.003)
  }
 }
 const ded=paint(480,208,()=>{});ded.generateMipmaps=false;ded.minFilter=T.LinearFilter
 box(shell,rubber,0,-.444,-.956,.38,.122,.083)
 face(cabin,0,-.444,-.91,.323,.11,flat(0xffffff,{map:ded,toneMapped:false}))
 const needles=[]
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const g=group(cabin,s*.648,-.339-.083*i,-.91)
  box(g,flat(0xe6e6d2),0,.012,0,.0025,.032,.002)
  needles.push(g)
 }
 const speed=box(cabin,amber,-.36,-.127,-.988,.034,.011,.009)
 knob(cabin,.36,-.127,-.975,.09,.05,'gear');knob(cabin,-.36,-.127,-.975,.09,.05,'speed')
 const gear=box(cabin,green,.36,-.127,-.988,.034,.011,.009)
 const controls=interior(cabin,shell,{graphite,rubber,edge,key,metal},profile)
 // The HUD image occupies a fixed angular area on the glass, even at 3.4x.
 const mobile=matchMedia('(pointer:coarse)').matches
 const res=mobile?512:896,layer=paint(res,res,()=>{})
 layer.minFilter=T.LinearFilter;layer.generateMipmaps=false
 const draw=symbols(layer.image)
 const lensHUD=face(cabin,0,0,-.994,.994,.994,flat(0xffffff,{map:layer,transparent:true,depthWrite:false,toneMapped:false}))
 lensHUD.renderOrder=10
 let painted=-1
 batch(shell,false)
 cabin.traverse(o=>{o.castShadow=o.receiveShadow=false})
 cabin.visible=false
 let last=-1
 function update(f,show){
  const fresh=!cabin.visible
  cabin.visible=show
  if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  controls(f)
  if(profile.phantom){
   const values=[f.ias*kts/800,f.agl*feet/40000,f.nz/8,.5+f.vertical*feet*60/40000]
   flightHands.forEach((hand,j)=>hand.rotation.z=2.45-4.9*T.MathUtils.clamp(values[j],0,1))
  }
  for(const needle of engines)needle.rotation.z=2.35-4.7*(f.rpm+48*f.spool)/100
  small[0].rotation.z=-f.ias*kts*.002*pi;small[1].rotation.z=-f.pos.y*feet*.002*pi
  lensHUD.visible=Math.abs(cabin.quaternion.y)<.65
  if(lensHUD.visible&&(fresh||f.time<painted||f.time-painted>=(mobile?.048:.024))){
   painted=f.time;draw(f,true,false,2*Math.atan(.5)/rad);layer.needsUpdate=true
  }
  speed.visible=f.speedBrakeAngle>2;gear.visible=f.phase!==0&&f.gear>.98
  const vals=[f.ias/340,f.nz/9,f.agl/5000,f.spool/.8,f.mach/2,f.burner]
  needles.forEach((o,i)=>o.rotation.z=2.2-4.4*vals[i])
  if(!fresh&&f.time>=last&&f.time-last<.08)return
  last=f.time
  const d=direction(f)
  for(let i=0;i<3;i++){
   if(profile.phantom&&i===0)continue
   const tex=i===2?ded:instruments[i],c=tex.image.getContext('2d')
   c.fillStyle='#061310';c.fillRect(0,0,480,384);c.fillStyle=c.strokeStyle='#91e09d';c.font='bold 22px monospace'
   c.lineWidth=2.6
   if(f.phase===0){tex.needsUpdate=true;continue}
   const text=(t,x,y)=>c.fillText(t,x,y)
   const line=(...a)=>{c.beginPath();for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);c.stroke()}
   if(i===0){
    text('HSD     NORM     HDG',33,33)
    for(let j=1;j<4;j++){c.beginPath();c.arc(191,202,j*46,0,2*pi);c.stroke()}
    line(191,186,191,224);line(172,204,210,204)
    if(f.hasRoute){c.save();c.translate(191,202);c.rotate(d.delta);line(0,-22,0,-118,-10,-106,0,-118,10,-106);c.restore()}
    if(f.hasRoute)text(f.target.code+'    '+(d.distance/1852).toFixed(1)+' NM',42,368)
   }else if(i===1){
    text('FLT     G '+f.nz.toFixed(1)+'   '+Math.round(f.heading)+'°',25,36)
    c.save();c.beginPath();c.arc(192,190,128,0,2*pi);c.clip();c.translate(192,190);c.rotate(f.roll);c.translate(0,f.pitch*180)
    c.fillStyle='#193d59';c.fillRect(-380,-700,760,700);c.fillStyle='#58452e';c.fillRect(-380,0,760,700)
    for(let j=-6;j<=6;j++)line(j?-36:-154,j*34,j?36:154,j*34)
    c.restore();c.strokeStyle='#fff';line(130,191,176,191,191,207,206,191,253,191)
    text(Math.round(f.ias*kts)+' KT   '+Math.round(f.agl*feet)+' FT',43,366)
   }else{
    c.font='30px monospace'
    text('HDG  '+Math.round(f.heading)+'°    NAV  '+(f.hasRoute?f.target.number:'--'),8,41)
    text(f.hasRoute?'STPT  '+f.target.code+'      '+Math.round(d.bearing)+'°':'STPT   ----       ---°',8,89)
    text((profile.phantom?'2xRPM ':'RPM   ')+Math.round(f.rpm+f.spool*48)+'%     M '+f.mach.toFixed(2),8,139)
    text('SPD BRK  '+Math.round(f.speedBrakeAngle)+'°   '+(f.gearDown?'LDG':'UP'),8,187)
   }
   tex.needsUpdate=true
  }
 }
 return update
}
