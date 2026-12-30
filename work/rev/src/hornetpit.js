import {key as knob} from './dugme.js'
// F/A-18E front office, after the real one: a wide HUD, the touch screen under it, one
// large display either side, the square colour display between the knees, the engine
// and fuel panel on the left, standby instruments on the right, a stick in the middle.
import * as T from 'three'
import {instruments as symbols} from './hud.js'
import {group,box,mat,flat,rod,pipe,batch,paint,mesh,clamp,pi,rad} from './geo.js'
import {direction} from './airports.js'
import {kts,feet} from './flight.js'

export function hornetPit(camera){
 const cabin=group(camera),shell=group(cabin)
 const graphite=mat(0x6d747a,.05,.8),rubber=mat(0x23272b,.05,.86),edge=mat(0x858c92,.1,.6),key=mat(0x8f959a,.1,.6),metal=mat(0x7f848a,.6,.45)
 const glass=mat(0xc4cfae,.15,.4,{transparent:true,opacity:.05,depthWrite:false})
 const face=(g,x,y,z,w,h,m)=>mesh(g,new T.PlaneGeometry(w,h),m,x,y,z)
 const slab=(pts,z,depth,m)=>mesh(cabin,new T.ExtrudeGeometry(new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y))),{depth,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2}),m,0,0,z)
 const rounded=(w,h,r,x=0,y=0)=>{
  const s=new T.Shape(),a=x-w/2,b=y-h/2
  s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h)
  s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s
 }

 // HUD: one broad combiner in a thin frame on two short posts.
 const frame=rounded(.66,.56,.07,0,.12)
 mesh(cabin,new T.ShapeGeometry(frame),glass,0,0,-1.005)
 pipe(shell,edge,frame.getPoints(10).map(p=>[p.x,p.y,-1]),.0042,90,8)
 for(const s of [-1,1])pipe(shell,graphite,[[s*.3,-.2,-.98],[s*.345,-.15,-1],[s*.335,.02,-1.01]],.014,20,8)

 // Glareshield: a smooth hood that falls away to both canopy sills.
 for(const s of [-1,1]){
  pipe(shell,rubber,[[0,-.19,-1.02],[s*.3,-.192,-1.03],[s*.55,-.235,-1],[s*.8,-.36,-.96],[s*1.12,-.55,-.9]],.04,48,10)
  pipe(shell,edge,[[0,-.152,-1.0],[s*.3,-.153,-1.01],[s*.55,-.196,-.98],[s*.8,-.322,-.94],[s*1.12,-.51,-.88]],.008,48,8)
 }
 // The main panel with its cut-away lower corners, over a dark footwell.
 slab([[-.58,-.21],[.58,-.21],[.55,-.55],[.34,-.66],[.13,-.66],[.13,-.84],[-.13,-.84],[-.13,-.66],[-.34,-.66],[-.55,-.55]],-1.075,.07,graphite)
 box(shell,rubber,0,-.74,-1.16,1.5,.62,.05)
 for(const s of [-1,1]){
  const sill=box(shell,rubber,s*.93,-.66,-1.06,.62,.5,.16);sill.rotation.z=-s*.6
  const rail=box(shell,graphite,s*1.1,-.58,-.93,.8,.06,.15);rail.rotation.z=-s*.55
 }

 // Screens: a canvas each, set in a bezel ringed with buttons.
 const screen=(x,y,z,w,h,px,py,turn,buttons)=>{
  const g=group(cabin,x,y,z);g.rotation.y=turn
  const bezel=mesh(g,new T.ExtrudeGeometry(rounded(w+.042,h+.042,.014),{depth:.022,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),rubber,0,0,-.03)
  bezel.castShadow=false
  if(buttons)for(let i=0;i<5;i++){
   const u=(i-2)/5*w*.95
   for(const s of [-1,1]){box(g,key,u,s*(h/2+.011),0,w*.11,.011,.008);box(g,key,s*(w/2+.011),u*h/w,0,.011,h*.11,.008)}
  }
  const tex=paint(px,py,()=>{});tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  face(g,0,0,.001,w,h,flat(0xffffff,{map:tex,toneMapped:false}))
  return tex
 }
 const tsd=screen(0,-.62,-.965,.262,.262,512,512,0,true)
 const left=screen(-.315,-.40,-.968,.242,.242,384,384,.14,true)
 const right=screen(.315,-.40,-.968,.242,.242,384,384,-.14,true)
 const low=screen(-.3,-.625,-.955,.16,.147,384,352,.12,false)
 const ufd=screen(0,-.318,-.95,.262,.2,512,390,0,false)
 // Standby horizon, airspeed and altimeter stay round, as in the aircraft.
 const spare=screen(.3,-.625,-.955,.16,.147,384,352,-.12,false)
 for(const s of [-1,1])for(let i=0;i<3;i++){rod(shell,key,[s*(.145+.0),-.27-.045*i,-.955],[s*.145,-.27-.045*i,-.935],.011,.01,14)}

 // Landing gear handle, its green lamps and the speed-brake lamp.
 rod(shell,metal,[-.52,-.55,-.95],[-.49,-.5,-.88],.011,.009,10)
 rod(shell,key,[-.513,-.497,-.877],[-.467,-.503,-.877],.02,.02,18)
 knob(cabin,-.5,-.53,-.86,.13,.17,'gear');knob(cabin,.5,-.235,-.93,.08,.05,'speed');knob(cabin,0,-.262,-.94,.24,.106,'map')
 const gearLamp=[-.535,-.505,-.475].map(x=>box(cabin,flat(0x6fe06a),x,-.59,-.93,.017,.012,.006))
 const brakeLamp=box(cabin,flat(0xffb739),.5,-.235,-.945,.034,.012,.006)

 // Glass cockpit: no dials, knobs or toggle rows. Flat consoles carry lit
 // push keys, with the side stick on the right and two throttles on the left.
 const lamps=[0x9fe8a8,0x7fd4e0,0xe9e6d8].map(c=>flat(c,{toneMapped:false})),cap=mat(0x2b3035,.2,.55)
 for(const s of [-1,1]){
  box(shell,graphite,s*.55,-.82,-.55,.3,.06,.86)
  box(shell,edge,s*.4,-.787,-.55,.008,.012,.86)
  for(let j=0;j<7;j++)for(let i=0;i<3;i++){
   const x=s*(.47+.055*i),z=-.9+.052*j
   if(s<0&&j>1&&j<5&&i<2)continue
   box(shell,cap,x,-.785,z,.04,.012,.038);box(shell,lamps[(i+j)%3],x,-.778,z,.018,.001,.004)
  }
 }
 const stick=group(cabin,0,-.98,-.62)
 rod(stick,metal,[0,-.05,0],[0,.13,-.01],.02,.017,14);rod(stick,rubber,[0,.12,-.01],[0,.235,-.03],.029,.025,18);box(stick,rubber,0,.25,-.034,.06,.042,.06)
 box(stick,key,-.02,.276,-.04,.014,.012,.016);box(stick,flat(0xb42318),.016,.274,-.028,.012,.008,.012);box(stick,key,.002,.19,-.064,.016,.04,.01)
 const throttle=group(cabin,-.5,-.775,-.56)
 for(const s of [-1,1]){
  box(shell,rubber,-.5+s*.033,-.788,-.56,.012,.008,.26)
  rod(throttle,metal,[s*.033,0,0],[s*.033,.07,0],.01,.01,12)
  box(throttle,rubber,s*.033,.098,0,.054,.062,.085);box(throttle,key,s*.033,.133,-.012,.022,.012,.028)
 }
 const controls=f=>{
  stick.rotation.x=clamp(f.stick||0,-1,1)*.18;stick.rotation.z=-clamp(f.bank||0,-1,1)*.18
  throttle.position.z=-.5-.13*clamp(f.power||0)
 }
 // The HUD image occupies a fixed angular area on the glass, even at 3.4x.
 const mobile=matchMedia('(pointer:coarse)').matches
 const res=mobile?512:896,layer=paint(res,res,()=>{})
 layer.minFilter=T.LinearFilter;layer.generateMipmaps=false
 const draw=symbols(layer.image)
 const lensHUD=face(cabin,0,0,-.994,.994,.994,flat(0xffffff,{map:layer,transparent:true,depthWrite:false,toneMapped:false}))
 lensHUD.renderOrder=10
 batch(shell,false)
 cabin.traverse(o=>{o.castShadow=o.receiveShadow=false})
 cabin.visible=false
 let painted=-1,last=-1

 function panel(tex,f,drawing){
  const c=tex.image.getContext('2d'),w=tex.image.width,h=tex.image.height
  c.fillStyle='#04100f';c.fillRect(0,0,w,h)
  if(f.phase!==0){
   c.lineWidth=2.4;c.lineCap='round';c.textAlign='left';c.textBaseline='alphabetic'
   const text=(t,x,y,col='#8ef0a0',size=22,align='left')=>{c.fillStyle=col;c.font='700 '+size+'px monospace';c.textAlign=align;c.fillText(t,x,y)}
   const line=(col,...a)=>{c.strokeStyle=col;c.beginPath();for(let j=0;j<a.length;j+=2)j?c.lineTo(a[j],a[j+1]):c.moveTo(a[j],a[j+1]);c.stroke()}
   const circle=(col,x,y,r)=>{c.strokeStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke()}
   drawing(c,w,h,text,line,circle)
  }
  tex.needsUpdate=true
 }
 function update(f,show){
  const fresh=!cabin.visible
  cabin.visible=show
  if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  controls(f)
  lensHUD.visible=Math.abs(cabin.quaternion.y)<.65
  if(lensHUD.visible&&(fresh||f.time<painted||f.time-painted>=(mobile?.048:.024))){
   painted=f.time;draw(f,true,false,2*Math.atan(.5)/rad);layer.needsUpdate=true
  }
  brakeLamp.visible=f.speedBrakeAngle>2
  for(const l of gearLamp)l.visible=f.phase!==0&&f.gear>.98
  if(!fresh&&f.time>=last&&f.time-last<.1)return
  last=f.time
  const d=direction(f),heading=Math.round(f.heading)%360,knots=Math.round(f.ias*kts),height=Math.round(f.agl*feet)
  const rpm=Math.round(f.rpm+f.spool*48),miles=f.hasRoute?d.distance/1852:0,code=f.hasRoute?f.target.code:'----'
  // Tactical situation: range rings round the ownship, the steerpoint on its bearing.
  panel(tsd,f,(c,w,h,text,line,circle)=>{
   const cx=256,cy=318
   for(const r of [78,156,234])circle('#2f7f86',cx,cy,r)
   c.save();c.translate(cx,cy);c.rotate(-heading*rad)
   for(let a=0;a<36;a++){
    c.save();c.rotate(a*pi/18);line('#62c8c8',0,-234,0,a%3?-224:-214)
    if(a%9===0)text('NESW'[a/9],0,-190,'#d9f4f0',24,'center');c.restore()
   }
   c.restore()
   if(f.hasRoute){
    const reach=clamp(miles/45,0,1)*234,x=cx+Math.sin(d.delta)*reach,y=cy-Math.cos(d.delta)*reach
    line('#e7e24a',cx,cy,x,y);line('#e7e24a',x,y-13,x+13,y,x,y+13,x-13,y,x,y-13)
    text(code,x+16,y+6,'#e7e24a',20)
   }
   line('#ffffff',cx,cy-20,cx+14,cy+14,cx,cy+5,cx-14,cy+14,cx,cy-20)
   text('SA',20,34,'#d9f4f0');text(String(heading).padStart(3,'0')+'°',256,34,'#ffffff',30,'center');text('45 NM',492,34,'#62c8c8',20,'right')
   text(code,20,492,'#e7e24a');text(f.hasRoute?miles.toFixed(1)+' NM':'',492,492,'#e7e24a',22,'right')
  })
  // Defence: the threat scope and what is left to answer with.
  panel(left,f,(c,w,h,text,line,circle)=>{
   for(const r of [52,104])circle('#3f9a55',192,196,r)
   for(let a=0;a<12;a++){const q=a*pi/6;line('#3f9a55',192+Math.sin(q)*104,196-Math.cos(q)*104,192+Math.sin(q)*116,196-Math.cos(q)*116)}
   line('#ffffff',192,180,192,212);line('#ffffff',176,196,208,196)
   text('RWR',16,30,'#d9f4f0');text('EW  ON',368,30,'#8ef0a0',20,'right')
   text('FLARE '+(f.flares??60),192,362,'#8ef0a0',24,'center')
  })
  // Attack: attitude, speed and height for the shot.
  panel(right,f,(c,w,h,text,line)=>{
   c.save();c.beginPath();c.rect(44,54,296,262);c.clip();c.translate(192,185);c.rotate(f.roll);c.translate(0,f.pitch*190)
   c.fillStyle='#10395a';c.fillRect(-500,-900,1000,900);c.fillStyle='#4a3b22';c.fillRect(-500,0,1000,900)
   line('#ffffff',-300,0,300,0)
   for(let j=-8;j<=8;j++)if(j){line('#d0e8d0',-48,-j*33,48,-j*33);text(String(j*10),62,-j*33+7,'#d0e8d0',18)}
   c.restore()
   line('#f2e34c',122,185,166,185,192,204,218,185,262,185)
   text('ADI',16,30,'#d9f4f0');text('G '+f.nz.toFixed(1),368,30,'#8ef0a0',22,'right')
   text(knots+' KT',16,362,'#8ef0a0',24);text(height+' FT',368,362,'#8ef0a0',24,'right');text('M '+f.mach.toFixed(2),192,340,'#8ef0a0',20,'center')
  })
  // Systems: both engines, nozzle angle, gear, flaps and brake.
  panel(low,f,(c,w,h,text,line)=>{
   text('ENG',16,30,'#d9f4f0')
   for(const [i,x] of [[0,70],[1,160]]){
    const v=clamp(rpm/110,0,1)
    c.strokeStyle='#5a6a6a';c.strokeRect(x,50,44,190);c.fillStyle=f.burner>.05?'#e9a441':'#4fd06a';c.fillRect(x+4,236-182*v,36,182*v)
    text(rpm+'%',x+22,266,'#d9f4f0',22,'center');text(i?'R':'L',x+22,292,'#8ef0a0',20,'center')
   }
   if(f.burner>.05)text('A/B',140,30,'#e9a441')
   text('FUEL',236,80,'#62c8c8',20);text(Math.round((f.fuel||0)*2.2046/100)*100+'',368,80,'#ffffff',22,'right')
   text('GEAR',236,128,'#62c8c8',20);text(f.gearDown?'DOWN':'UP',368,128,f.gearDown?'#8ef0a0':'#ffffff',22,'right')
   text('FLAP',236,176,'#62c8c8',20);text(Math.round(f.flap||0)+'°',368,176,'#ffffff',22,'right')
   text('BRK',236,224,'#62c8c8',20);text(Math.round(f.speedBrakeAngle||0)+'°',368,224,'#ffffff',22,'right')
  })
  // Up-front touch screen: radio, steering and the autopilot's own keys.
  panel(ufd,f,(c,w,h,text,line)=>{
   c.strokeStyle='#3f7f58';c.lineWidth=2;for(let j=0;j<3;j++)for(let i=0;i<4;i++)c.strokeRect(8+126*i,176+70*j,118,62)
   ;['A/P','HDG','ALT','SPD','STPT','TCN','ILS','D/L','COM1','COM2','IFF','EMCON'].forEach((t,i)=>text(t,67+126*(i%4),216+70*Math.floor(i/4),t==='A/P'&&f.autopilot?'#ffffff':'#8ef0a0',26,'center'))
   text('STPT '+code,14,44,'#e8f4d8',32);text(f.hasRoute?String(Math.round(d.bearing)%360).padStart(3,'0')+'° / '+miles.toFixed(1):'--- / ---',498,44,'#ffffff',32,'right')
   text('HDG '+String(heading).padStart(3,'0'),14,96,'#8ef0a0',32);text(knots+' KT',498,96,'#8ef0a0',32,'right');text('BARO '+Math.round(f.pos.y*feet)+' FT',14,148,'#8ef0a0',32);text('AG 105',498,148,'#62c8c8',28,'right')
  })
  panel(spare,f,(c,w,h,text,line,circle)=>{
   c.save();c.beginPath();c.arc(192,120,104,0,2*pi);c.clip();c.translate(192,120);c.rotate(f.roll);c.translate(0,f.pitch*150);c.fillStyle='#2f78a8';c.fillRect(-400,-700,800,700);c.fillStyle='#5a4326';c.fillRect(-400,0,800,700);line('#ffffff',-260,0,260,0);c.restore()
   circle('#8a9094',192,120,106);line('#f2e34c',130,120,168,120,192,136,216,120,254,120)
   for(const [x,v,t,k] of [[70,knots/850,'KT',knots],[314,height/50000,'FT',height]]){circle('#8a9094',x,290,48);const q=v*5.4-2.7;line('#ffffff',x,290,x+38*Math.sin(q),290-38*Math.cos(q));text(t,x,272,'#c9d2d4',16,'center');text(String(k),x,326,'#ffffff',16,'center')}
   text('AOA '+Math.round((f.aoa||0)/rad),192,300,'#8ef0a0',22,'center')
  })
 }
 return update
}
