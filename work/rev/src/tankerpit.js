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
const SEAT=.53,WH='#f2f4ee',GR='#6df08c',AM='#ffbe4a',RD='#ff5442',CY='#7fdcf0',MG='#ff8df2'
export function tankerPit(camera){
 const cabin=group(camera),deck=group(cabin,SEAT,0,0),mobile=matchMedia('(pointer:coarse)').matches
 const face=(g,x,y,z,w,h,m)=>{const o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=o.receiveShadow=false;return o}
 // The room comes from Blender with the light of the sky already in its pictures
 // (tankerpit.py). Only what shows live values is drawn here.
 const look={A:new T.MeshBasicMaterial({color:0,fog:false}),B:new T.MeshBasicMaterial({color:0,fog:false})},metal=mat(0x9a9d9e,.8,.34),part={}
 const loader=new T.TextureLoader()
 for(const k of ['A','B'])loader.load(asset('tankerpit'+k+'.webp'),m=>{m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;look[k].map=m;look[k].needsUpdate=true})
 model('tankerpit').then(d=>{release('tankerpit');return new GLTFLoader().parseAsync(d,'')}).then(({scene:g})=>{
  g.traverse(o=>{if(o.isMesh){o.material=o.material.name==='Steel'?metal:o.material.name==='PitA'?look.A:look.B;o.castShadow=o.receiveShadow=false;o.frustumCulled=false}})
  for(const o of [...g.children]){part[o.name]=o;o.userData.at=o.position.clone();deck.add(o)}
  for(const n of 'LR')part['Wheel'+n]=part['Yoke'+n].getObjectByName('Wheel'+n)
 }).catch(()=>{})
 const P=group(deck,0,-.268,-.865);P.rotation.x=-.15
 const tex=(w,h)=>{const t=paint(w,h,()=>{});t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t},lit=t=>flat(0xffffff,{map:t,toneMapped:false,fog:false})
 const Q=mobile?320:512,adi=tex(Q,Q),hsi=tex(Q,Q),dials=tex(mobile?576:1008,mobile?384:672),power=tex(mobile?448:768,mobile?448:768),fuel=tex(mobile?384:576,mobile?160:240),cdu=tex(256,320)
 const M={adi:lit(adi),hsi:lit(hsi),dials:lit(dials),power:lit(power),fuel:lit(fuel),cdu:lit(cdu)}
 // one round instrument cut out of the shared picture
 const faces=[],dial=(r,x,y,k,cx,cy,cr,cw,ch)=>{const g=new T.CircleGeometry(r,32),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(cx+(u.getX(i)-.5)*2*cr)/cw,1-(cy-(u.getY(i)-.5)*2*cr)/ch);g.translate(x,y,.0006);(faces[k]??=[]).push(g)}
 for(const s of [-1,1]){const x=s*SEAT;face(P,x,-.093,.0006,.165,.165,M.adi);face(P,x,-.297,.0006,.165,.165,M.hsi)
  for(const [i,[u,v,r]] of [[-.163,-.063,.052],[.163,-.063,.052],[-.163,-.187,.047],[.163,-.187,.047],[-.163,-.3,.041],[.163,-.3,.041]].entries())dial(r,x+u,v,0,(i%3+.5)*96,((i/3|0)+.5)*96,46,288,192)
 }
 for(let r=0;r<4;r++)for(let i=0;i<4;i++)dial(.0365,(i-1.5)*.09,-.072-.083*r,1,(i+.5)*80,(r+.5)*80,38,320,320)
 for(const [k,m] of [M.dials,M.power].entries()){const o=mesh(P,mergeGeometries(faces[k]),m);o.castShadow=o.receiveShadow=false}
 face(P,0,-.421,.0008,.36,.082,M.fuel)
 // four fire handles over their engines, three greens, two master cautions
 const fire=[0,1,2,3].map(i=>{const m=flat(0x7e1a14,{fog:false});face(P,(i-1.5)*.09,-.008,.0025,.058,.0175,m);return m})
 const greens=[0,1,2].map(i=>{const m=flat(0x0f2a16,{fog:false}),o=mesh(P,new T.CircleGeometry(.0064,14),m,.216+.016*i,-.085,.002);o.castShadow=o.receiveShadow=false;return m})
 const caution=[-1,1].map(s=>{const m=flat(0x2c2008,{fog:false});face(P,s*.53+.03,.012,.0072,.024,.012,m);return m})
 const slope=group(deck,0,-.775,-.7);slope.rotation.x=-.9;for(const s of [-1,1])face(slope,s*.092,.056,.0112,.105,.078,M.cdu)
 const radio=flat(0x7dff9a,{fog:false});for(let i=0;i<8;i++){const o=face(deck,(i%2?.093:-.093),-.7286,-.212+.077*(i>>1),.05,.012,radio);o.rotation.x=-pi/2}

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
 const slow=[drawDials,drawHSI,drawPower,drawFuel,drawCDU],still=new T.Color(0x0f2a16),glowing=new T.Color(0x46ff70),moving=new T.Color(0xff4030)
 let last=-1,turn=0,wind=0
 cabin.visible=false
 return function(f,show){
  const fresh=!cabin.visible;cabin.visible=show;if(!show)return
  cabin.quaternion.copy(camera.userData.head).invert()
  const p=clamp(f.stick||0,-1,1),b=clamp(f.bank||0,-1,1)
  // Daylight comes in through the windows; at night the red-white panel floods remain.
  const n=dusk.value;look.A.color.setRGB(.9-.83*n,.9-.835*n,.9-.85*n);look.B.color.setRGB(1-.8*n,1-.83*n,1-.87*n);metal.color.setScalar(.55-.42*n)
  const g=.94-.3*n;for(const k in M)M[k].color.setScalar(g)
  if(part.YokeL){
   for(const s of 'LR'){part['Yoke'+s].rotation.x=p*.17;part['Wheel'+s].rotation.z=-b*1.1}
   for(let i=0;i<4;i++)part['Thr'+(i+1)].rotation.x=.42-.95*clamp(f.power+jitter[i]*.6)
   part.FlapLever.rotation.x=-.5+(f.lever||0)/50;part.BrakeLever.rotation.x=-.5+.9*clamp((f.speedBrakeAngle||0)/56)
   const q=f.gearDown?-.228:-.115,o=part.GearLever;o.position.set(o.userData.at.x,o.userData.at.y+q*Math.cos(.15),o.userData.at.z-q*Math.sin(.15))
   wind+=((f.flap||0)*.05+p*2-wind)*.05;part.TrimL.rotation.x=part.TrimR.rotation.x=wind*3
  }
  for(const m of greens)m.color.copy(f.phase===0?still:f.gear>.98?glowing:f.gear>.01?moving:still)
  const h=f.harm;for(const [i,m] of fire.entries())m.color.setHex(h?.fire&&i===(h.side<0?1:2)?0xff3018:0x8a1c14).multiplyScalar(1-.6*n)
  const warn=f.phase!==0&&(h||f.stall>.2||!f.onGround&&!f.gearDown&&f.agl<150);for(const m of caution)m.color.setHex(warn?0xffb020:0x2c2008)
  if(fresh){drawADI(f);for(const v of slow)v(f);last=f.time;return}
  if(f.time>=last&&f.time-last<(mobile?.06:.035))return
  last=f.time;turn++;if(turn%2)drawADI(f);else slow[(turn>>1)%8===7?3:(turn>>1)%8===3?4:(turn>>1)%3](f)
 }
}
