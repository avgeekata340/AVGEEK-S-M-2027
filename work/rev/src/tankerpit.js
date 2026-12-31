import {key as knob} from './dugme.js'
// Flight deck of the KC-135R: two pilots side by side behind Boeing yokes, four
// throttles between them, round engine instruments for four CFM56 in the middle and
// two electronic displays in front of each pilot. The camera sits in the left seat.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,mat,flat,paint,mesh,clamp,pi,rad,dusk} from './geo.js'
import {asset} from './world.js'
import {model,release} from './models.js'
import {direction} from './airports.js'
import {kts,feet} from './flight.js'
import {airbus} from './airbuspit.js'
const SEAT=.53,WH='#f2f4ee',GR='#6df08c',AM='#ffbe4a',RD='#ff5442',CY='#7fdcf0',MG='#ff8df2'
// The E-7T has the flight deck of the 737 instead: six flat displays (kartalpit).
export function tankerPit(camera,profile={}){
 const bo=!!profile.triple,own=!!profile.airliner,ab=own&&!bo,ng=!!profile.awacs||own,room=bo?'b777pit':ab?'a350pit':ng?'kartalpit':'tankerpit'
 const cabin=group(camera),deck=group(cabin,SEAT,0,0),mobile=matchMedia('(pointer:coarse)').matches
 const face=(g,x,y,z,w,h,m)=>{const o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=o.receiveShadow=false;return o}
 // The room comes from Blender with the light of the sky already in its pictures
 // (tankerpit.py). Only what shows live values is drawn here.
 const look={A:new T.MeshBasicMaterial({color:0,fog:false}),B:new T.MeshBasicMaterial({color:0,fog:false})},metal=mat(0x9a9d9e,.8,.34),part={}
 const loader=new T.TextureLoader()
 // the pictures belong to one version of the room, so a browser must not keep the old ones
 const fresh=u=>own&&u.startsWith('konya/')?u+(bo?'?v=1':'?v=5'):u
 for(const k of ['A','B'])loader.load(fresh(asset(room+k+'.webp')),m=>{m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;look[k].map=m;look[k].needsUpdate=true})
 model(room).then(d=>{release(room);return new GLTFLoader().parseAsync(d,'')}).then(({scene:g})=>{
  g.traverse(o=>{if(o.isMesh){o.material=o.material.name==='Steel'?metal:o.material.name==='PitA'?look.A:look.B;o.castShadow=o.receiveShadow=false;o.frustumCulled=false}})
  for(const o of [...g.children]){part[o.name]=o;o.userData.at=o.position.clone();deck.add(o)}
  if(!ab)for(const n of 'LR')part['Wheel'+n]=part['Yoke'+n].getObjectByName('Wheel'+n)
 for(const [n,act] of [['GearLever','gear'],['FlapLever','chute'],['BrakeLever','speed']]){const o=part[n];if(!o)continue
   o.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(o),c=o.worldToLocal(b.getCenter(new T.Vector3())),s=b.getSize(new T.Vector3());knob(o,c.x,c.y,c.z+s.z/2+.004,Math.max(.09,s.x*1.3),Math.max(.1,s.y*1.3),act)}
 }).catch(()=>{})
 const P=group(deck,0,-.268,-.865);P.rotation.x=-.15
 const tex=(w,h)=>{const t=paint(w,h,()=>{});t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t},lit=t=>flat(0xffffff,{map:t,toneMapped:false,fog:false})
 const Q=mobile?320:512,adi=tex(Q,Q),hsi=tex(Q,Q),dials=tex(mobile?576:1008,mobile?384:672),power=tex(mobile?448:768,mobile?448:768),fuel=tex(mobile?384:576,mobile?160:240),cdu=tex(256,320)
 const M={adi:lit(adi),hsi:lit(hsi),dials:lit(dials),power:lit(power),fuel:lit(fuel),cdu:lit(cdu)}
 // one round instrument cut out of the shared picture
 const faces=[],dial=(r,x,y,k,cx,cy,cr,cw,ch)=>{const g=new T.CircleGeometry(r,32),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(cx+(u.getX(i)-.5)*2*cr)/cw,1-(cy-(u.getY(i)-.5)*2*cr)/ch);g.translate(x,y,.0006);(faces[k]??=[]).push(g)}
 if(!ng){
 for(const s of [-1,1]){const x=s*SEAT;face(P,x,-.093,.0006,.165,.165,M.adi);face(P,x,-.297,.0006,.165,.165,M.hsi)
  for(const [i,[u,v,r]] of [[-.163,-.063,.052],[.163,-.063,.052],[-.163,-.187,.047],[.163,-.187,.047],[-.163,-.3,.041],[.163,-.3,.041]].entries())dial(r,x+u,v,0,(i%3+.5)*96,((i/3|0)+.5)*96,46,288,192)
 }
 for(let r=0;r<4;r++)for(let i=0;i<4;i++)dial(.0365,(i-1.5)*.09,-.072-.083*r,1,(i+.5)*80,(r+.5)*80,38,320,320)
 for(const [k,m] of [M.dials,M.power].entries()){const o=mesh(P,mergeGeometries(faces[k]),m);o.castShadow=o.receiveShadow=false}
 face(P,0,-.421,.0008,.36,.082,M.fuel)
 }
 const six=ng&&(ab?airbus:modern)({P,deck,face,tex,lit,M,mobile,bo})
 // four fire handles over their engines, three greens, two master cautions
 const fire=(ng?[]:[0,1,2,3]).map(i=>{const m=flat(0x7e1a14,{fog:false});face(P,(i-1.5)*.09,-.008,.0025,.058,.0175,m);return m})
 const greens=[0,1,2].map(i=>{const m=flat(0x0f2a16,{fog:false}),o=mesh(P,new T.CircleGeometry(.0064,14),m,(bo?.152:ab?.204:.216)+.016*i,own?-.12:-.085,own?.0025:.002);o.castShadow=o.receiveShadow=false;return m})
 const caution=[-1,1].map(s=>{const m=flat(0x2c2008,{fog:false});bo?face(deck,s*.445,-.2168,-.7538,.038,.026,m):ab?face(deck,s*.405,-.2355,-.7535,.02,.02,m):ng?face(deck,s*.6,-.224,-.7505,.03,.022,m):face(P,s*.53+.03,.012,.0072,.024,.012,m);return m})
 const slope=group(deck,0,-.775,-.7);slope.rotation.x=-.9;if(!own)for(const s of [-1,1])face(slope,s*.092,.056,.0112,.105,.078,M.cdu)
 const radio=flat(0x7dff9a,{fog:false});for(let i=own?8:0;i<8;i++){const o=face(deck,(i%2?.093:-.093),-.7286,-.212+.077*(i>>1),.05,.012,radio);o.rotation.x=-pi/2}

 // --- pictures -----------------------------------------------------------------
 const start=(t,w)=>{const c=t.image.getContext('2d'),k=t.image.width/w;c.setTransform(k,0,0,k,0,0);c.lineCap='butt';return c}
 const text=(c,s,x,y,col=WH,size=16,align='left',weight=600)=>{c.fillStyle=col;c.font=weight+' '+size+'px sans-serif';c.textAlign=align;c.fillText(s,x,y)}
 const line=(c,col,w,...p)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
 // A black face with white marks; `k` 0…1 turns the needle over 280 degrees.
 function round(c,x,y,r,k,{marks=10,name='',value='',redAt=2,from=-140,sweep=280,labels=[]}={}){
  c.save();c.translate(x,y);c.fillStyle='#0b0c0d';c.beginPath();c.arc(0,0,r+2,0,7);c.fill()
  for(let i=0;i<=marks;i++){const a=(from+sweep*i/marks)*rad,s=Math.sin(a),q=-Math.cos(a);line(c,i/marks>=redAt?RD:WH,i%2?1:2,s*r*.97,q*r*.97,s*r*(i%2?.88:.82),q*r*(i%2?.88:.82));if(labels[i]!==undefined)text(c,labels[i],s*r*.66,q*r*.66+r*.09,WH,r*.27,'center')}
  text(c,name,0,-r*.24,'#b9c0ba',r*.22,'center');if(value!=='')text(c,value,0,r*.6,GR,r*.32,'center',700)
  c.rotate((from+sweep*clamp(k,-.02,1.03))*rad);c.fillStyle=WH;c.beginPath();c.moveTo(-r*.045,r*.2);c.lineTo(-r*.03,-r*.8);c.lineTo(0,-r*.9);c.lineTo(r*.03,-r*.8);c.lineTo(r*.045,r*.2);c.fill();c.fillStyle='#26292b';c.beginPath();c.arc(0,0,r*.12,0,7);c.fill();c.restore()
 }
 const alive=f=>f.phase!==0
 function drawADI(f){const c=start(adi,224),on=alive(f);c.fillStyle='#050607';c.fillRect(0,0,224,224);if(!on){adi.needsUpdate=true;return}
  c.save();c.beginPath();c.roundRect(34,24,156,164,14);c.clip();c.translate(112,106);c.rotate(-f.roll);c.translate(0,f.pitch/rad*3.4);c.fillStyle='#2272b8';c.fillRect(-300,-500,600,500);c.fillStyle='#7a5426';c.fillRect(-300,0,600,500);line(c,WH,2,-300,0,300,0)
  for(let j=-8;j<=8;j++)if(j){const w=j%2?14:30;line(c,WH,1.4,-w,-j*17,w,-j*17);if(!(j%2)){text(c,String(Math.abs(j*5)),w+4,-j*17+4,WH,11);text(c,String(Math.abs(j*5)),-w-4,-j*17+4,WH,11,'right')}}c.restore()
  c.save();c.translate(112,106);for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){const s=Math.sin(a*rad),q=-Math.cos(a*rad);line(c,WH,a%30?1.2:2,s*74,q*74,s*80,q*80)}c.rotate(-f.roll);c.fillStyle=WH;c.beginPath();c.moveTo(0,-73);c.lineTo(-6,-62);c.lineTo(6,-62);c.fill();c.restore()
  line(c,'#101214',7,66,106,94,106,94,114);line(c,'#101214',7,158,106,130,106,130,114);line(c,AM,3.4,66,106,94,106,94,114);line(c,AM,3.4,158,106,130,106,130,114);c.fillStyle=AM;c.fillRect(109,103,6,6)
  const d=f.hasRoute?direction(f):null;if(d&&!f.onGround){const e=clamp(d.delta/rad/8,-1,1)*40;line(c,MG,2.6,112+e,70,112+e,142)}
  text(c,Math.round(f.ias*kts)+'',6,18,GR,15);text(c,'KT',42,18,'#9fb0a8',10);text(c,f.agl<760?Math.round(f.agl*feet)+'':'',218,216,GR,17,'right');text(c,f.gear>.98&&f.agl<760?'RA':'',150,216,'#9fb0a8',10);text(c,'HDG '+String(Math.round(f.heading)%360||360).padStart(3,'0'),112,18,CY,14,'center');text(c,'M '+f.mach.toFixed(2),6,216,WH,13);adi.needsUpdate=true}
 function drawHSI(f){const c=start(hsi,224);c.fillStyle='#050607';c.fillRect(0,0,224,224);if(!alive(f)){hsi.needsUpdate=true;return}
  const d=f.hasRoute?direction(f):null;c.save();c.translate(112,118);line(c,WH,2,0,-88,0,-78);c.rotate(-f.heading*rad);c.strokeStyle='#8c9791';c.lineWidth=1;c.beginPath();c.arc(0,0,78,0,7);c.stroke()
  for(let a=0;a<360;a+=10){c.save();c.rotate(a*rad);line(c,WH,a%30?1:2,0,-78,0,a%30?-72:-68);if(a%30===0)text(c,{0:'K',90:'D',180:'G',270:'B'}[a]||String(a/10),0,-54,WH,13,'center');c.restore()}
  if(d){c.rotate(d.bearing*rad);line(c,MG,3,0,-66,0,-30);line(c,MG,3,-7,-56,0,-67,7,-56);line(c,MG,3,0,30,0,66)}c.restore()
  line(c,AM,2.4,112,106,112,132);line(c,AM,2.4,100,114,124,114);line(c,AM,2.4,107,130,117,130)
  text(c,d?f.target.code:'----',6,18,MG,14);text(c,d?(d.distance/1852).toFixed(1)+' NM':'---',218,18,MG,14,'right');text(c,'YS '+Math.round((f.speed||0)*kts),6,216,GR,13);text(c,d?'KERTERİZ '+String(d.bearing).padStart(3,'0'):'',218,216,GR,12,'right');hsi.needsUpdate=true}
 const clockNow=f=>f.time||0
 function drawDials(f){const c=start(dials,288),on=alive(f);c.fillStyle='#000';c.fillRect(0,0,288,192);const kt=f.ias*kts,alt=Math.max(0,(f.pos.y+(f.fieldAlt||0))*feet),vs=f.vertical*196.85,t=clockNow(f)
  round(c,48,48,46,kt/400,{marks:16,name:'KNOT',value:String(Math.round(kt)),redAt:.89,labels:[0,,,,1,,,,2,,,,3,,,,4]})
  round(c,144,48,46,(alt%1000)/1000,{marks:20,name:'İRTİFA',value:String(Math.round(alt/10)*10),from:0,sweep:360,labels:[0,,2,,4,,6,,8,,10,,12,,14,,16,,18].map((v,i)=>i%4?undefined:i/2)})
  round(c,240,48,46,on?clamp(f.agl*feet/2500):0,{marks:10,name:'RADYO',value:f.agl*feet<2500?String(Math.round(f.agl*feet)):'---',labels:[0,,5,,10,,15,,20,,25]})
  round(c,48,144,46,.5+clamp(vs/6000,-.5,.5),{marks:12,name:'DİKEY',value:String(Math.round(vs/100)*100),from:-230,sweep:280,labels:[6,,4,,2,,0,,2,,4,,6].map((v,i)=>i%2?undefined:v)})
  round(c,144,144,46,(f.flap||0)/50,{marks:5,name:'FLAP',value:String(Math.round(f.flap||0)),labels:[0,,20,30,40,50],from:-110,sweep:220})
  const s=Math.floor(t);round(c,240,144,46,t%60/60,{marks:12,name:'SÜRE',value:String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),from:0,sweep:360});dials.needsUpdate=true}
 const jitter=[.0,.006,-.005,.003]
 function drawPower(f){const c=start(power,320);c.fillStyle='#000';c.fillRect(0,0,320,320);const h=f.harm
  for(let i=0;i<4;i++){
   const lost=h?.engine&&i===(h.side<0?1:2),k=f.phase<5?0:clamp(f.spool/.8+jitter[i]*Math.min(1,f.spool*5)),turning=lost?0:f.phase<3?0:f.phase<5?(f.rpm||0)/60:1,x=40+80*i
   const n1=turning*(lost?.1:.22+.78*k)*100,egt=turning*(410+430*k)+20,n2=turning*(58+42*k),ff=turning*(.7+8.2*k**1.2)
   round(c,x,40,37,n1/110,{marks:11,name:'N1',value:n1.toFixed(0),redAt:.93});round(c,x,120,37,egt/1000,{marks:10,name:'EGT',value:egt.toFixed(0),redAt:.92});round(c,x,200,37,n2/110,{marks:11,name:'N2',value:n2.toFixed(0),redAt:.95});round(c,x,280,37,ff/10,{marks:10,name:'YAKIT',value:ff.toFixed(1)})
  }power.needsUpdate=true}
 function drawFuel(f){const c=start(fuel,360);c.fillStyle='#070908';c.fillRect(0,0,360,150);if(alive(f)){const left=f.burns===false?1:clamp(f.fuel/f.fuelMax),t=['ANA 1','ANA 2','ORTA','ANA 3','ANA 4','KUYRUK'],share=[.11,.13,.38,.13,.11,.14]
   t.forEach((n,i)=>{const x=8+i*42;c.fillStyle='#15201b';c.fillRect(x+5,24,28,74);c.fillStyle=left<.1?RD:left<.25?AM:GR;c.fillRect(x+5,98-74*left,28,74*left);text(c,n,x+19,16,'#b9c0ba',9.5,'center');text(c,(share[i]*f.fuelMax*left/1000).toFixed(1),x+19,114,WH,12,'center')})
   text(c,'TOPLAM',270,18,'#b9c0ba',11);text(c,(f.fuelMax*left/1000).toFixed(1)+' t',352,42,GR,24,'right',700);text(c,'VERİLEN',270,66,'#b9c0ba',11);text(c,((f.given||0)/1000).toFixed(1)+' t',352,90,CY,22,'right',700)
   text(c,f.boomNote||'KOL TOPLU',180,140,f.boomNote?AM:'#7f8b85',15,'center')}fuel.needsUpdate=true}
 function drawCDU(f){const c=start(cdu,256);c.fillStyle='#04100a';c.fillRect(0,0,256,320);if(alive(f)){const d=f.hasRoute?direction(f):null,r=(a,b,y)=>{text(c,a,10,y,'#7bbf90',21);text(c,b,246,y,GR,23,'right')};text(c,'UÇUŞ PLANI',128,32,CY,22,'center');r('KALKIŞ',f.origin.code,78);r('VARIŞ',f.hasRoute?f.target.code+' '+f.target.number:'---',118);r('MESAFE',d?(d.distance/1852).toFixed(0)+' NM':'---',158);r('SÜRE',d&&f.speed>30?Math.round(d.distance/f.speed/60)+' DK':'---',198);r('ÇAĞRI','ASENA 01',238);r('TELSİZ',f.tower||'243.000',278)}cdu.needsUpdate=true}
 const pens={start,text,line,round},slow=ng?[f=>six.nav(f,pens),f=>six.engine(f,pens),f=>six.net(f,pens),f=>six.small(f,pens),own?f=>six.small(f,pens):drawCDU]:[drawDials,drawHSI,drawPower,drawFuel,drawCDU],attitude=ng?f=>six.fly(f,pens):drawADI,still=new T.Color(0x0f2a16),glowing=new T.Color(0x46ff70),moving=new T.Color(0xff4030)
 const shade=bo?.34:ab?.35:1 // the real A350 deck is a dark blue-grey, the 777 brown and in the shade
 let last=-1,turn=0,wind=0
 cabin.visible=false
 return function(f,show){
  const fresh=!cabin.visible;cabin.visible=show;if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  const p=clamp(f.stick||0,-1,1),b=clamp(f.bank||0,-1,1)
  // Daylight comes in through the windows; at night the red-white panel floods remain.
  const n=dusk.value;look.A.color.setRGB(.9-.83*n,.9-.835*n,.9-.85*n).multiplyScalar(shade);look.B.color.setRGB(1-.8*n,1-.83*n,1-.87*n).multiplyScalar(shade+(1-shade)*.25);metal.color.setScalar(.55-.42*n)
  const g=.94-.3*n;for(const k in M)M[k].color.setScalar(g)
  if(part.GearLever){
   if(ab)for(const s of 'LR'){part['Stick'+s].rotation.x=p*.24;part['Stick'+s].rotation.z=-b*.24}
   else for(const s of 'LR'){part['Yoke'+s].rotation.x=p*.17;part['Wheel'+s].rotation.z=-b*1.1}
   for(let i=0;i<(ng?2:4);i++)part['Thr'+(i+1)].rotation.x=.42-.95*clamp(f.power+jitter[i]*.6)
   part.FlapLever.rotation.x=-.5+(f.lever||0)/50;part.BrakeLever.rotation.x=-.5+.9*clamp((f.speedBrakeAngle||0)/56)
   const q=f.gearDown?own?-.252:-.228:own?-.172:-.115,o=part.GearLever;o.position.set(o.userData.at.x,o.userData.at.y+q*Math.cos(.15),o.userData.at.z-q*Math.sin(.15))
   wind+=((f.flap||0)*.05+p*2-wind)*.05;if(part.TrimL)part.TrimL.rotation.x=part.TrimR.rotation.x=wind*3
  }
  for(const m of greens)m.color.copy(f.phase===0?still:f.gear>.98?glowing:f.gear>.01?moving:still)
  const h=f.harm;for(const [i,m] of fire.entries())m.color.setHex(h?.fire&&i===(h.side<0?1:2)?0xff3018:0x8a1c14).multiplyScalar(1-.6*n)
  const warn=f.phase!==0&&(h||f.stall>.2||!f.onGround&&!f.gearDown&&f.agl<150);for(const m of caution)m.color.setHex(warn?0xffb020:0x2c2008)
  if(fresh){attitude(f);for(const v of slow)v(f);last=f.time;return}
  if(f.time>=last&&f.time-last<(mobile?.06:.035))return
  last=f.time;turn++;if(turn%2)attitude(f);else slow[(turn>>1)%8===7?3:(turn>>1)%8===3?4:(turn>>1)%3](f)
 }
}

// The six displays of the 737: flight and navigation for each pilot, engines in the
// middle, and below them the picture of the radar on the back (veri.js). The 777 (`bo`) shows
// the same pictures on five displays in one row, wheels and brakes below, and three control units.
function modern({P,deck,face,tex,lit,M,mobile,bo}){
 const Q=mobile?320:512,pfd=tex(Q,Q),nav=tex(Q,Q),eng=tex(Q,Q),net=tex(Q,Q),small=tex(384,256),bar=tex(mobile?384:640,mobile?18:30)
 for(const [k,t] of Object.entries({pfd,nav,eng,net,small,bar}))M['ng'+k]=lit(t)
 let cdu=null
 if(bo){
  for(const s of [-1,1]){face(P,s*.555,-.15,.0006,.192,.192,M.ngpfd);face(P,s*.335,-.15,.0006,.192,.192,M.ngnav)}
  face(P,0,-.15,.0006,.192,.192,M.ngeng);const o=face(P,-.168,-.13,.0008,.07,.07,M.ngsmall),q=o.geometry.attributes.uv;for(let i=0;i<4;i++)q.setXY(i,q.getX(i)/3,.5+q.getY(i)/2)
  // places as in boeingpit.py: the sloping front of the centre stand, the pedestal, the autopilot panel
  const front=group(deck,0,-.6875,-.69);front.rotation.x=-.939;face(front,0,.05,.0006,.192,.192,M.ngnet)
  cdu=tex(256,200);M.ngcdu=lit(cdu);for(const s of [-1,1])face(front,s*.187,.096,.0106,.108,.084,M.ngcdu)
  const ped=group(deck,0,-.7868,0);ped.rotation.x=-pi/2;face(ped,0,-.049,.0065,.108,.084,M.ngcdu)
  const freq=tex(256,96),c=freq.image.getContext('2d');c.fillStyle='#060504';c.fillRect(0,0,256,96);c.font='600 52px sans-serif';c.textAlign='center';c.fillStyle='#ffb35c';c.fillText('118.100',128,66);M.ngfreq=lit(freq)
  for(const s of [-1,1])for(const u of [-1,1])face(ped,s*.172+u*.043,-.055,.0046,.066,.024,M.ngfreq)
  const g=group(deck,0,-.2125,-.7625);for(const [i,x] of [[1,-.145],[2,0],[4,.078],[3,.165]]){const o=face(g,x,.0265,.0012,.052,.0195,M.ngbar),q=o.geometry.attributes.uv;for(let n=0;n<4;n++)q.setX(n,(i+q.getX(n))/5)}
 }else{
 for(const s of [-1,1]){face(P,s*.735,-.142,.0006,.196,.196,M.ngpfd);face(P,s*.507,-.142,.0006,.196,.196,M.ngnav)}
 face(P,0,-.142,.0006,.196,.196,M.ngeng);face(P,0,-.372,.0006,.196,.196,M.ngnet)
 const part=(m,x,y,w,h,u,v,a,b)=>{const o=face(P,x,y,.0011,w,h,m),q=o.geometry.attributes.uv;for(let i=0;i<4;i++)q.setXY(i,(u+q.getX(i)*a)/384,1-(v+(1-q.getY(i))*b)/256)}
 const disc=(x,y,r,i,j)=>{const g=new T.CircleGeometry(r,30),q=g.attributes.uv;for(let n=0;n<q.count;n++)q.setXY(n,(64+128*i+(q.getX(n)-.5)*124)/384,1-(64+128*j-(q.getY(n)-.5)*124)/256);const o=mesh(P,g,M.ngsmall,x,y,.0009);o.castShadow=o.receiveShadow=false}
 part(M.ngsmall,-.225,-.09,.09,.09,0,0,128,128);disc(-.262,-.205,.029,1,0);disc(-.19,-.205,.029,2,0);disc(.292,-.205,.033,0,1);for(const s of [-1,1]){disc(s*.8,-.29,.03,1,1);disc(s*.8,-.38,.03,2,1)}
 const g=group(deck,0,-.224,-.752);for(let i=0;i<5;i++){const o=face(g,(i-2)*.128,.012,.0008,.062,.019,M.ngbar),q=o.geometry.attributes.uv;for(let n=0;n<4;n++)q.setX(n,(i+q.getX(n))/5)}
 }
 const deg3=v=>String(Math.round(v+359)%360+1).padStart(3,'0')
 const dark=(c,t)=>{c.fillStyle='#030405';c.fillRect(0,0,256,256);t.needsUpdate=true}
 // Attitude in the middle, speed tape left, height tape right, compass below.
 function fly(f,{start,text,line}){const c=start(pfd,256);dark(c,pfd);if(!f.phase)return
  c.save();c.beginPath();c.roundRect(58,40,124,140,10);c.clip();c.translate(120,110);c.rotate(-f.roll);c.translate(0,f.pitch/rad*3.1);c.fillStyle='#1c6fc0';c.fillRect(-300,-500,600,500);c.fillStyle='#7d5324';c.fillRect(-300,0,600,500);line(c,WH,2,-300,0,300,0)
  for(let j=-8;j<=8;j++)if(j){const w=j%2?11:26;line(c,WH,1.4,-w,-j*15.5,w,-j*15.5);if(!(j%2)){text(c,String(Math.abs(j*5)),w+3,-j*15.5+4,WH,10);text(c,String(Math.abs(j*5)),-w-3,-j*15.5+4,WH,10,'right')}}c.restore()
  c.save();c.translate(120,110);for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){const s=Math.sin(a*rad),q=-Math.cos(a*rad);line(c,WH,a%30?1.1:2,s*60,q*60,s*66,q*66)}c.rotate(-f.roll);c.fillStyle=WH;c.beginPath();c.moveTo(0,-59);c.lineTo(-5,-50);c.lineTo(5,-50);c.fill();c.restore()
  for(const s of [-1,1]){line(c,'#000',7,120+s*48,110,120+s*24,110,120+s*24,118);line(c,WH,3,120+s*48,110,120+s*24,110,120+s*24,118)}c.fillStyle=WH;c.fillRect(118,108,4,4)
  const d=f.hasRoute?direction(f):null;if(d&&!f.onGround){const e=clamp(d.delta/rad/8,-1,1)*38;line(c,MG,2.4,120+e,72,120+e,148)}
  const tape=(x,w,v,step,px,label,right)=>{c.fillStyle='#31363b';c.fillRect(x,30,w,160);c.save();c.beginPath();c.rect(x,30,w,160);c.clip();const a=Math.floor(v/step)-5;for(let i=a;i<a+12;i++){if(i<0)continue;const y=110-(i*step-v)*px;line(c,WH,1.3,right?x:x+w,y,right?x+6:x+w-6,y);if(!(i%2))text(c,label(i*step),right?x+w-3:x+w-9,y+4,WH,11,'right')}c.restore()}
  const kt=f.ias*kts,alt=Math.max(0,(f.pos.y+(f.fieldAlt||0))*feet)
  tape(12,38,kt,10,1.5,String);tape(190,44,alt,100,.17,v=>String(v),true)
  for(const [x,w,t] of [[8,42,String(Math.round(kt))],[192,50,String(Math.round(alt/20)*20)]]){c.fillStyle='#000';c.strokeStyle=WH;c.lineWidth=1.4;c.fillRect(x,99,w,22);c.strokeRect(x,99,w,22);text(c,t,x+w-4,116,WH,16,'right',700)}
  const vs=clamp(f.vertical*196.85/3000,-1,1);line(c,'#7e878d',1.2,241,60,241,160);line(c,WH,2.4,254,110,241,110-vs*50);if(Math.abs(f.vertical)>1)text(c,String(Math.abs(Math.round(f.vertical*1.9685))*100),253,vs>0?52:176,WH,10,'right')
  text(c,'M '+f.mach.toFixed(2).slice(1),12,206,WH,13);if(f.agl<760)text(c,String(Math.round(f.agl*feet)),120,174,f.agl<60?AM:WH,16,'center',700)
  text(c,f.onGround?'TO/GA':f.autopilot?'ALT':'EL İLE',62,18,GR,13,'center');text(c,d?'LNAV':'HDG',120,18,GR,13,'center');text(c,'CMD',182,18,f.autopilot?GR:'#39413c',13,'center');line(c,'#5b646a',1,92,6,92,24);line(c,'#5b646a',1,150,6,150,24)
  c.save();c.beginPath();c.rect(50,206,140,50);c.clip();c.translate(120,300);c.fillStyle='#31363b';c.beginPath();c.arc(0,0,88,0,7);c.fill();c.rotate(-f.heading*rad);for(let a=0;a<360;a+=10){c.save();c.rotate(a*rad);line(c,WH,a%30?1:1.8,0,-88,0,a%30?-83:-79);if(!(a%30))text(c,String(a/10),0,-67,WH,11,'center');c.restore()}c.restore();c.fillStyle=WH;c.beginPath();c.moveTo(120,214);c.lineTo(115,206);c.lineTo(125,206);c.fill();text(c,deg3(f.heading),236,250,GR,13,'right')}
 // Expanded compass with the route ahead.
 function draw(f,{start,text,line}){const c=start(nav,256);dark(c,nav);if(!f.phase)return
  const d=f.hasRoute?direction(f):null,far=d?Math.max(10,[10,20,40,80,160,320].find(v=>v>d.distance/1852)||640):40,px=170/far
  c.save();c.beginPath();c.rect(0,34,256,222);c.clip();c.translate(128,226)
  c.strokeStyle='#59636a';c.lineWidth=1;c.beginPath();c.arc(0,0,85,-pi,0);c.stroke();text(c,String(far/2),-88,-4,'#9aa5ab',10,'right');c.strokeStyle=WH;c.lineWidth=1.4;c.beginPath();c.arc(0,0,170,-pi,0);c.stroke()
  c.save();c.rotate(-f.heading*rad);for(let a=0;a<360;a+=5){c.save();c.rotate(a*rad);line(c,WH,a%10?1:1.6,0,-170,0,a%10?-165:-161);if(!(a%30))text(c,String(a/10),0,-146,WH,14,'center');c.restore()}
  if(d){c.rotate(d.bearing*rad);const y=-d.distance/1852*px;line(c,MG,2.4,0,-10,0,y);c.translate(0,y);c.rotate(-(d.bearing-f.heading)*rad);c.strokeStyle=CY;c.lineWidth=1.8;c.beginPath();c.arc(0,0,6,0,7);c.stroke();text(c,f.target.code,10,4,CY,12)}c.restore()
  line(c,'#d8dde0',1,0,-168,0,-14);c.strokeStyle=WH;c.lineWidth=2;c.beginPath();c.moveTo(0,-12);c.lineTo(-8,8);c.lineTo(8,8);c.closePath();c.stroke();c.restore()
  text(c,'GS '+Math.round((f.speed||0)*kts),6,16,WH,13);text(c,'KURS',98,16,GR,11,'right');text(c,deg3(f.heading),128,18,WH,18,'center',700);if(d){text(c,f.target.code,250,14,MG,13,'right');text(c,(d.distance/1852).toFixed(1)+' NM',250,30,WH,13,'right');const s=d.distance/Math.max(50,f.speed);text(c,String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0'),6,32,WH,13)}}
 function engine(f,{start,text,line}){const c=start(eng,256);dark(c,eng);if(!f.phase)return;const h=f.harm
  for(const i of [0,1]){const lost=h?.engine&&i===(h.side<0?0:1),k=f.phase<5?0:clamp(f.spool/.8+(i?-.004:.004)*Math.min(1,f.spool*5)),on=lost?0:f.phase<3?0:f.phase<5?(f.rpm||0)/60:1,x=46+76*i
   const gauge=(y,v,max,t,red)=>{c.strokeStyle='#8e989d';c.lineWidth=1.6;c.beginPath();c.arc(x,y,26,0,3.67);c.stroke();c.strokeStyle=RD;c.beginPath();c.arc(x,y,28,3.5,3.67);c.stroke();const a=3.5*clamp(v/max,0,1.04);c.fillStyle=v>red?AM:'#565f64';c.beginPath();c.moveTo(x,y);c.arc(x,y,25,0,a);c.fill();line(c,WH,2,x,y,x+25*Math.cos(a),y+25*Math.sin(a));c.strokeStyle=WH;c.lineWidth=1;c.strokeRect(x-4,y-24,36,17);text(c,t,x+29,y-10,v>red?AM:WH,14,'right',700)}
   const n1=on*(lost?.1:.2+.77*k)*100,egt=on*(400+440*k);gauge(50,n1,100,n1.toFixed(1),98);gauge(118,egt,950,egt.toFixed(0),925);text(c,(on*(58+41*k)).toFixed(1),x+22,172,WH,15,'right');text(c,(on*(.35+4.2*k**1.2)).toFixed(2),x+22,196,WH,15,'right')}
  text(c,'N1',84,82,CY,11,'center');text(c,'EGT',84,150,CY,11,'center');text(c,'N2',84,172,CY,11,'center');text(c,'YAKIT',84,196,CY,10,'center');text(c,f.onGround?'TO':'CRZ',84,16,GR,13,'center')
  const left=f.burns===false?1:clamp(f.fuel/f.fuelMax);line(c,'#59636a',1,160,8,160,248);text(c,'YAKIT  t',206,20,CY,11,'center');for(const [i,n,q] of [[0,'SOL',.19],[1,'ORTA',.62],[2,'SAĞ',.19]]){text(c,n,168,44+20*i,'#9aa5ab',11);text(c,(q*f.fuelMax*left/1000).toFixed(1),248,44+20*i,left<.1?AM:WH,14,'right')}text(c,'TOPLAM',168,108,'#9aa5ab',11);text(c,(f.fuelMax*left/1000).toFixed(1),248,110,left<.1?RD:GR,17,'right',700)
  const l=f.flapName?f.flapName():0;text(c,'FLAP',168,146,'#9aa5ab',11);text(c,String(l),248,147,Math.abs((f.lever||0)-(f.flap||0))>1?AM:GR,16,'right',700);text(c,'TAKIM',168,170,'#9aa5ab',11);text(c,f.gear>.98?'AÇIK':f.gear<.02?'KAPALI':'HAREKET',248,170,f.gear>.98?GR:f.gear<.02?WH:AM,13,'right')
  const w=[];if(h?.fire)w.push(['MOTOR YANGINI',RD]);if(h?.engine)w.push(['MOTOR '+(h.side<0?1:2),AM]);if(h?.hyd)w.push(['HİDROLİK',AM]);if(f.stall>.2)w.push(['TUTUNMA',RD]);if(left<.1)w.push(['YAKIT AZ',AM]);for(const [i,[t,col]] of w.slice(0,3).entries())text(c,t,206,198+18*i,col,13,'center',700);if(!w.length)text(c,'SİSTEMLER NORMAL',206,200,'#7d888d',9.5,'center')
  text(c,'YAĞ '+Math.round(f.phase<3?0:44+8*clamp(f.spool)),84,226,WH,12,'center')}
 // What the radar on the back sees: north of the nose is up, one ring is half the range.
 function net_(f,{start,text,line}){if(bo)return wheels(f,{start,text,line});const c=start(net,256);dark(c,net);if(!f.phase)return
  const p=f.net||{on:false,range:120,list:[]},R=104,X=128,Y=136;c.fillStyle='#04140c';c.beginPath();c.arc(X,Y,R,0,7);c.fill();for(const k of [.33,.66,1]){c.strokeStyle='#2a5a40';c.lineWidth=1;c.beginPath();c.arc(X,Y,R*k,0,7);c.stroke()}
  for(let i=0;i<12;i++){const a=(i*30-f.heading)*rad;line(c,'#2a5a40',1,X+Math.sin(a)*R*.94,Y-Math.cos(a)*R*.94,X+Math.sin(a)*R,Y-Math.cos(a)*R);if(!i)text(c,'K',X+Math.sin(a)*R*.86,Y-Math.cos(a)*R*.86+4,GR,12,'center')}
  if(p.on){const a=(f.time*36%360)*rad;for(let i=0;i<8;i++)line(c,'rgba(90,240,140,'+(.34-.04*i)+')',2,X,Y,X+Math.sin(a-i*.045)*R,Y-Math.cos(a-i*.045)*R)}
  for(const o of p.list){const a=(o.bearing-f.heading)*rad,r=Math.min(1,o.km/p.range)*R,x=X+Math.sin(a)*r,y=Y-Math.cos(a)*r,col=o.foe?RD:CY;c.strokeStyle=c.fillStyle=col;c.lineWidth=1.8;c.beginPath();if(o.foe){c.moveTo(x-5,y+4);c.lineTo(x,y-5);c.lineTo(x+5,y+4);c.closePath()}else c.arc(x,y,4.4,0,7);if(o.land)c.fill();else c.stroke();const t=(o.track-f.heading)*rad;if(!o.land)line(c,col,1.4,x,y,x+Math.sin(t)*13,y-Math.cos(t)*13);if(o.picked){c.strokeStyle=WH;c.strokeRect(x-9,y-9,18,18)}}
  c.fillStyle=WH;c.beginPath();c.moveTo(X,Y-6);c.lineTo(X-4,Y+5);c.lineTo(X+4,Y+5);c.fill()
  text(c,'MESA',6,14,CY,12);text(c,p.on?p.range+' km':'KAPALI',6,28,p.on?GR:AM,12);const n=p.list.filter(o=>o.foe).length;text(c,n?n+' DÜŞMAN':'TEMİZ',250,14,n?RD:GR,13,'right',700);text(c,'VERİ '+(p.on?'AÇIK':'YOK'),250,28,p.on?GR:'#7d888d',12,'right')}
// The gear page of the 777: six wheels a side with their brakes, doors, fuel and hydraulics.
 function wheels(f,{start,text,line}){let c=start(net,256);dark(c,net);if(!f.phase)return
  const g=f.gear??1,col=g>.98?GR:g<.02?'#6d787e':AM,hot=f.onGround?90+(f.brake||0)*Math.min(320,(f.speed||0)*4):45
  text(c,'TAKIM VE FREN',128,16,CY,13,'center');const wheel=(x,y,t)=>{c.strokeStyle=t===null?col:hot>300?AM:WH;c.lineWidth=1.5;c.beginPath();c.roundRect(x-9,y-11,18,22,4);c.stroke();if(t!==null&&g>.02)text(c,(t/100).toFixed(1),x,y+4,hot>300?AM:WH,9.5,'center')}
  for(const u of [-1,1]){wheel(128+u*11,44,null);for(let j=0;j<3;j++)for(const v of [-1,1])wheel(128+u*66+v*13,92+30*j,hot+((j*7+v*3+u*5)%11))}
  text(c,g>.98?'AÇIK':g<.02?'KAPALI':'HAREKET',128,74,col,12,'center',700);text(c,'FREN ISISI',128,118,'#9aa5ab',10,'center');text(c,'x100 °C',128,131,'#9aa5ab',9,'center')
  line(c,'#59636a',1,8,182,248,182);const h=f.harm;text(c,'HİDROLİK',12,202,CY,11);for(const [i,n] of ['SOL','ORTA','SAĞ'].entries()){const low=h?.hyd&&i!==1;text(c,n,100+54*i,202,'#9aa5ab',10,'center');text(c,low?'900':'3000',100+54*i,218,low?AM:GR,13,'center',700)}
  text(c,'OTO FREN',12,240,CY,11);text(c,f.onGround&&f.brake>.4?'ÇALIŞIYOR':'2',100,240,GR,12,'center');text(c,'SPOILER',150,240,CY,11);text(c,(f.speedBrakeAngle||0)>3?'AÇIK':f.speedbrake?'KURULU':'KAPALI',246,240,(f.speedBrakeAngle||0)>3||f.speedbrake?GR:WH,12,'right')
  c=start(cdu,256);c.fillStyle='#050607';c.fillRect(0,0,256,200);cdu.needsUpdate=true;const d=f.hasRoute?direction(f):null,row=(a,b,y,k=GR)=>{text(c,a,8,y,WH,15);text(c,b,248,y,k,16,'right')}
  text(c,'ROTA  1/2',128,20,CY,17,'center');row('KALKIŞ',f.origin.code+' '+f.origin.number,50);row('VARIŞ',f.hasRoute?f.target.code+' '+f.target.number:'-----',77,MG);row('MESAFE',d?(d.distance/1852).toFixed(0)+' NM':'---',104);row('SÜRE',d&&f.speed>30?Math.round(d.distance/f.speed/60)+' DK':'---',131);row('SEFER','TURKISH 1923',158);row('KULE','118.100',185)}
 function little(f,{start,text,line,round}){
  let c=start(small,384);c.fillStyle='#050607';c.fillRect(0,0,384,256);small.needsUpdate=true
  if(f.phase){c.save();c.beginPath();c.rect(0,0,128,128);c.clip();c.translate(64,64);c.rotate(-f.roll);c.translate(0,f.pitch/rad*2.1);c.fillStyle='#1c6fc0';c.fillRect(-200,-300,400,300);c.fillStyle='#7d5324';c.fillRect(-200,0,400,300);line(c,WH,1.6,-200,0,200,0);for(const j of [-2,-1,1,2])line(c,WH,1.2,-14,-j*21,14,-j*21);c.restore();line(c,AM,3,34,64,54,64);line(c,AM,3,74,64,94,64);c.fillStyle='#000b';c.fillRect(0,50,30,22);c.fillRect(92,50,36,22);text(c,String(Math.round(f.ias*kts)),27,66,WH,13,'right');text(c,String(Math.round(f.pos.y*feet/100)),124,66,WH,13,'right')}
  round(c,192,64,60,f.phase<3?0:.72-(f.harm?.hyd?.6:0),{marks:8,name:'HİDROLİK',labels:[0,,1,,2,,3,,4]});round(c,320,64,60,.5+.004*Math.sin(f.time||0),{marks:8,name:'KABİN',labels:[0,,2,,4,,6,,8]})
  const l=[0,20,30,40,50],v=f.flap||0;let k=0;while(k<3&&v>l[k+1])k++;const at=(k+clamp((v-l[k])/(l[k+1]-l[k])))/4;round(c,64,192,60,at,{marks:4,name:'FLAP',labels:[0,5,15,30,40],from:-110,sweep:220})
  const s=Math.floor(f.time||0);round(c,192,192,60,(f.time||0)%60/60,{marks:12,name:'SÜRE',value:String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),from:0,sweep:360});round(c,320,192,60,f.onGround&&f.brake?.7:.32,{marks:8,name:'FREN',labels:[0,,1,,2,,3,,4]})
  c=start(bar,320);c.fillStyle='#070605';c.fillRect(0,0,320,20);bar.needsUpdate=true;const d=f.hasRoute?direction(f):null
  for(const [i,t] of [d?deg3(d.bearing):deg3(f.heading),String(Math.round(f.ias*kts)),deg3(f.heading),String(Math.max(0,Math.round(f.pos.y*feet/100)*100)),(f.vertical<0?'-':'+')+Math.abs(Math.round(f.vertical*1.9685)*100)].entries())if(f.phase)text(c,t,60+64*i,16.5,bo?WH:'#ffb35c',17,'right',700)}
 return {fly,nav:draw,engine,net:net_,small:little}
}
