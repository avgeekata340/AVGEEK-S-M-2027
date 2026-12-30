// The six wide displays of the A350 flight deck: flight and navigation side by side in
// front of each pilot, engines and warnings over the flight plan and the system page in
// the middle, the moving map with the flight papers outside. Drawn in Airbus colours.
import * as T from 'three'
import {clamp,mesh,rad,flat,pi} from './geo.js'
import {airports,direction} from './airports.js'
import {kts,feet} from './flight.js'
const WH='#f0f3f2',GR='#4ce06a',AM='#ffa53a',RD='#ff4034',CY='#5fd6ff',MG='#f58cf5',YE='#ffe94a',DM='#8b979f'
export function airbus({P,deck,face,tex,lit,M,mobile}){
 const w=mobile?512:868,h=Math.round(w*240/372),main=tex(w,h),map=tex(mobile?384:744,mobile?248:480),ecam=tex(w,h),mfd=tex(w,h),stand=tex(128,128),bar=tex(mobile?320:512,mobile?22:35)
 for(const [k,t] of Object.entries({main,map,ecam,mfd,stand,bar}))M['ab'+k]=lit(t)
 const cut=(o,a,b)=>{const q=o.geometry.attributes.uv;for(let i=0;i<4;i++)q.setX(i,a+q.getX(i)*b)}
 // The same places as in airbuspit.py: six displays edge to edge, the outer ones turned in.
 const W=.345,H=.2226,Y=-.165,IN=.44
 for(const s of [-1,1]){
  // The horizon is always on the outer half, in front of the pilot.
  const a=face(P,s*IN-W/4,Y,.0006,W/2,H,M.abmain),b=face(P,s*IN+W/4,Y,.0006,W/2,H,M.abmain);cut(a,s<0?0:.5,.5);cut(b,s<0?.5:0,.5)
  const g=new T.Group();g.position.set(s*.628,-.268,-.865);g.rotation.set(-.15,-s*.244,0,'YXZ');deck.add(g);face(g,s*.188,Y,.0006,W,H,M.abmap)
  face(P,s*.236,Y-.2,.0006,.068,.068,M.abstand)
 }
 face(P,0,Y,.0006,W,H,M.abecam);face(P,0,Y-.253,.0006,W,H,M.abmfd)
 const unit=new T.Group();unit.position.set(0,-.2125,-.7635);deck.add(unit)
 for(const [i,x] of [-.119,-.045,.045,.119].entries())cut(face(unit,x,.0265,.0014,.066,.0205,M.abbar),i/4,1/4)
 const lamp=i=>{const m=flat(0x12301a,{fog:false});face(unit,(i-2.5)*.036,-.0395,.0068,.015,.0032,m);return m},lamps={loc:lamp(0),ap:lamp(1),thr:lamp(3),alt:lamp(4)};lamp(2);lamp(5)
 // pressure windows and the two radio screens
 const small=(w,h,draw)=>{const t=tex(w,h),c=t.image.getContext('2d');c.fillStyle='#060809';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';draw(c);t.needsUpdate=true;return lit(t)}
 const qnh=M.abqnh=small(64,32,c=>{c.fillStyle='#ffb35c';c.font='600 24px sans-serif';c.fillText('1013',32,17)})
 const rmp=M.abrmp=small(192,116,c=>{for(const [i,[n,a,b]] of [['VHF1','118.100','121.900'],['VHF2','121.500','127.250'],['VHF3','VERİ','']].entries()){const y=20+38*i;c.font='600 15px sans-serif';c.fillStyle=DM;c.fillText(n,96,y);c.font='600 18px sans-serif';c.fillStyle=GR;c.fillText(a,38,y);c.fillStyle=CY;c.fillText(b,154,y)}})
 for(const s of [-1,1]){face(unit,s*.232-.045,.0265,.0014,.036,.0185,qnh);const o=face(deck,s*.163,-.7815,-.345,.12,.072,rmp);o.rotation.x=-pi/2}
 const deg3=v=>String(Math.round(v+359)%360+1).padStart(3,'0'),two=v=>String(Math.floor(v)).padStart(2,'0')
 const dark=(c,t,x=372,y=240)=>{c.fillStyle='#050709';c.fillRect(0,0,x,y);t.needsUpdate=true}
 const height=f=>Math.max(0,(f.pos.y+(f.fieldAlt||0))*feet)
 function flightMode(f){return f.onGround?(f.power>.5?['TOGA','SRS','RWY']:['','','']):f.autopilot?['HIZ','ALT','NAV']:['EL İLE',f.vertical>2?'CLB':f.vertical<-2?'DES':'ALT','HDG']}
 // Left half: attitude between the speed and height tapes. Right half: the navigation picture.
 function fly(f,{start,text,line}){const c=start(main,372);dark(c,main);if(!f.phase)return
  const X=88,Y=116,kt=f.ias*kts,alt=height(f)
  c.save();c.beginPath();c.roundRect(42,58,92,116,12);c.clip();c.translate(X,Y);c.rotate(-f.roll);c.translate(0,f.pitch/rad*2.9);c.fillStyle='#2f8fe0';c.fillRect(-300,-500,600,500);c.fillStyle='#8a5a2c';c.fillRect(-300,0,600,500);line(c,WH,1.6,-300,0,300,0)
  for(let j=-12;j<=12;j++)if(j){const q=j%4===0?20:j%2===0?11:5;line(c,WH,1.1,-q,-j*7.25,q,-j*7.25);if(!(j%4)){text(c,String(Math.abs(j*2.5)),q+3,-j*7.25+3,WH,8);text(c,String(Math.abs(j*2.5)),-q-3,-j*7.25+3,WH,8,'right')}}c.restore()
  c.save();c.translate(X,Y);for(const a of [-45,-30,-20,-10,0,10,20,30,45]){const s=Math.sin(a*rad),q=-Math.cos(a*rad);line(c,WH,a%30?1:1.8,s*52,q*52,s*57,q*57)}c.rotate(-f.roll);c.strokeStyle=YE;c.lineWidth=1.8;c.beginPath();c.moveTo(0,-51);c.lineTo(-4.5,-43);c.lineTo(4.5,-43);c.closePath();c.stroke();c.restore()
  for(const s of [-1,1]){line(c,YE,5,X+s*40,Y,X+s*22,Y,X+s*22,Y+6);line(c,'#101010',2.4,X+s*39,Y,X+s*22,Y,X+s*22,Y+5)}c.fillStyle='#101010';c.strokeStyle=YE;c.lineWidth=1.6;c.fillRect(X-2.5,Y-2.5,5,5);c.strokeRect(X-2.5,Y-2.5,5,5)
  const d=f.hasRoute?direction(f):null;if(d&&!f.onGround){const e=clamp(d.delta/rad/8,-1,1)*30;line(c,GR,2,X+e,Y-28,X+e,Y+28)}
  const tape=(x,q,v,step,px,label,right,big)=>{c.fillStyle='#4b545b';c.fillRect(x,46,q,140);c.save();c.beginPath();c.rect(x,46,q,140);c.clip();const a=Math.floor(v/step)-6;for(let i=a;i<a+13;i++){if(i<0)continue;const y=Y-(i*step-v)*px;line(c,WH,1.1,right?x:x+q,y,right?x+4:x+q-4,y);if(!(i%big))text(c,label(i*step),right?x+6:x+q-6,y+3,WH,8.5,right?'left':'right')}c.restore();line(c,WH,1.2,right?x:x+q,46,right?x:x+q,186)}
  tape(8,28,kt,10,1.15,v=>String(v).padStart(3,'0'),false,2);tape(140,22,alt,100,.13,v=>String(v/100).padStart(3,'0'),true,5)
  line(c,YE,2.4,6,Y,14,Y);c.fillStyle=YE;c.beginPath();c.moveTo(35,Y);c.lineTo(41,Y-4);c.lineTo(41,Y+4);c.fill()
  // slowest safe speed: the amber and red strip beside the tape
  if(!f.onGround){const v=(71-17*(f.flap||0)/50)*kts,y=clamp(Y+(kt-v)*1.15,46,186);line(c,AM,2.6,38,clamp(y-16,46,186),38,y);if(y<186)line(c,RD,3.4,38,y,38,186)}
  c.fillStyle='#000';c.strokeStyle=YE;c.lineWidth=1.3;c.fillRect(141,Y-9,34,18);c.strokeRect(141,Y-9,34,18);text(c,String(Math.round(alt/20)*20),173,Y+4.5,GR,11.5,'right',700)
  const vs=clamp(f.vertical*196.85/3000,-1,1);c.fillStyle='#4b545b';c.beginPath();c.moveTo(177,64);c.lineTo(183,64);c.lineTo(186,90);c.lineTo(186,142);c.lineTo(183,168);c.lineTo(177,168);c.fill();line(c,GR,2,186,Y,177,Y-vs*46);if(Math.abs(f.vertical)>1)text(c,two(Math.min(99,Math.abs(f.vertical*1.9685))),181,vs>0?60:179,GR,8,'center')
  const mode=flightMode(f);for(const [i,t] of mode.entries())text(c,t,22+40*i,12,GR,9.5,'center');text(c,f.autopilot?'AP1':'',150,12,WH,9.5,'center');text(c,f.phase>4?'A/THR':'',150,24,f.autopilot?WH:DM,8.5,'center');for(const x of [42,82,126])line(c,'#7d878d',.8,x,4,x,28)
  text(c,'M .'+String(Math.round(f.mach*100)).padStart(2,'0'),8,200,GR,10);text(c,'QNH 1013',146,200,CY,8.5,'left');if(f.agl<760)text(c,String(Math.round(f.agl*feet)),X,169,f.agl<120?AM:GR,12,'center',700)
  c.fillStyle='#4b545b';c.fillRect(42,190,92,18);c.save();c.beginPath();c.rect(42,190,92,18);c.clip();for(let a=Math.floor(f.heading/5)-6;a<f.heading/5+6;a++){const x=X+(a*5-f.heading)*2.2;line(c,WH,1,x,190,x,a%2?193:196);if(!(a%2))text(c,String(((a*5+360)%360)/10),x,205,WH,a%6?7.5:10,'center')}c.restore();line(c,YE,2,X,186,X,196)
  // slats and flaps, gear and trim in the strip under the horizon
  const k=(f.lever||0)/10-(f.lever?1:0);for(let i=0;i<5;i++){c.fillStyle=i<=k&&f.lever?GR:'#39434a';c.fillRect(12+13*i,222,8,3)}text(c,'FLAP '+(f.flapName?f.flapName():0),12,218,Math.abs((f.lever||0)-(f.flap||0))>1?CY:GR,9)
  for(let i=0;i<3;i++){c.fillStyle=f.gear>.98?GR:f.gear<.02?'#39434a':RD;c.beginPath();const x=112+13*i,y=i===1?216:221;c.moveTo(x-4,y-3);c.lineTo(x+4,y-3);c.lineTo(x,y+4);c.fill()}text(c,'TAKIM',125,234,f.gear>.98?GR:DM,7.5,'center')
  line(c,'#26303a',2,186,0,186,240);nav(c,f,{text,line})}
 function nav(c,f,{text,line}){
  const d=f.hasRoute?direction(f):null,far=d?Math.max(10,[10,20,40,80,160,320].find(v=>v>d.distance/1852)||640):40,R=150,px=R/far
  c.save();c.beginPath();c.rect(187,0,185,240);c.clip();c.translate(279,204)
  c.strokeStyle='#8f9aa1';c.lineWidth=.8;c.setLineDash([4,4]);c.beginPath();c.arc(0,0,R/2,-pi,0);c.stroke();c.setLineDash([]);text(c,String(far/2),-R/2+3,-8,CY,8);c.strokeStyle=WH;c.lineWidth=1.2;c.beginPath();c.arc(0,0,R,-pi*.86,-pi*.14);c.stroke()
  c.save();c.rotate(-f.heading*rad);for(let a=0;a<360;a+=5){const off=Math.abs((a-f.heading+540)%360-180);if(off>66)continue;c.save();c.rotate(a*rad);line(c,WH,a%10?.9:1.4,0,-R,0,a%10?-R-3:-R-6);if(!(a%10))text(c,String(a/10),0,-R-9,WH,a%30?7.5:10,'center');c.restore()}
  // airports around, as on the real picture: a magenta star and the code
  for(const a of airports){const x=(a.x-f.pos.x)/1852*px,y=(a.z-f.pos.z)/1852*px;if(x*x+y*y>R*R)continue;c.save();c.translate(x,y);c.rotate(f.heading*rad);line(c,MG,1,-3,0,3,0);line(c,MG,1,0,-3,0,3);line(c,MG,1,-2.2,-2.2,2.2,2.2);line(c,MG,1,-2.2,2.2,2.2,-2.2);if(f.target?.code!==a.code)text(c,a.code,5,3,MG,7);c.restore()}
  if(d){c.rotate(d.bearing*rad);const y=-d.distance/1852*px;line(c,GR,1.8,0,-8,0,Math.max(y,-R));if(y>-R){c.translate(0,y);c.rotate(-(d.bearing-f.heading)*rad);c.strokeStyle=WH;c.lineWidth=1.4;c.beginPath();c.moveTo(0,-5);c.lineTo(5,0);c.lineTo(0,5);c.lineTo(-5,0);c.closePath();c.stroke();text(c,f.target.code,8,3,WH,10)}}c.restore()
  line(c,YE,2,0,-R+2,0,-R-8);line(c,YE,2.4,0,-9,0,10);line(c,YE,2.4,-9,-1,9,-1);line(c,YE,2,-4,8,4,8);c.restore()
  text(c,'GS',192,12,WH,8);text(c,String(Math.round((f.speed||0)*kts)),206,12,GR,10.5);text(c,'TAS',232,12,WH,8);text(c,String(Math.round(Math.max(f.ias,f.speed||0)*kts)),250,12,GR,10.5)
  if(d){text(c,f.target.code,366,12,WH,10,'right');text(c,(d.distance/1852).toFixed(d.distance<185200?1:0)+' NM',366,24,GR,9.5,'right');const s=d.distance/Math.max(50,f.speed);text(c,two(s/3600)+':'+two(s/60%60),366,36,GR,9.5,'right')}
  const wind=Math.hypot(f.windX||0,f.windZ||0)*kts;text(c,wind>1?deg3(Math.atan2(f.windX,-f.windZ)/rad+180)+'°/'+Math.round(wind):'---°/--',192,24,GR,9)}
 function values(f){const h=f.harm;return [0,1].map(i=>{const lost=h?.engine&&i===(h.side<0?0:1),k=f.phase<5?0:clamp(f.spool/.8+(i?-.004:.004)*Math.min(1,f.spool*5)),on=lost?0:f.phase<3?0:f.phase<5?(f.rpm||0)/60:1
  return {thr:on*(lost?0:4+96*k**1.2),n1:on*(lost?9:19+72*k),egt:on*(390+430*k),n2:on*(56+40*k),n3:on*(62+36*k),ff:on*(420+7600*k**1.25),lost}})}
 // Engine and warning display: two thrust dials, exhaust temperature, fan speed; memos on the right.
 function engine(f,{start,text,line}){const c=start(ecam,372);dark(c,ecam);if(!f.phase)return;const e=values(f),h=f.harm,left=f.burns===false?1:clamp(f.fuel/f.fuelMax)
  for(const i of [0,1]){const x=48+92*i,v=e[i]
   const gauge=(y,k,t,red,R)=>{const a=(130+280*clamp(k,0,1.02))*rad;c.fillStyle='#1b2126';c.beginPath();c.moveTo(x,y);c.arc(x,y,R,130*rad,a);c.fill();c.strokeStyle=WH;c.lineWidth=1.6;c.beginPath();c.arc(x,y,R,130*rad,390*rad);c.stroke();c.strokeStyle=RD;c.lineWidth=2.4;c.beginPath();c.arc(x,y,R,392*rad,410*rad);c.stroke();line(c,k>red?AM:GR,2.6,x+Math.cos(a)*R*.3,y+Math.sin(a)*R*.3,x+Math.cos(a)*(R+4),y+Math.sin(a)*(R+4));text(c,t,x+R*.96,y+R*.62,k>red?AM:GR,14,'right',700)}
   gauge(42,v.thr/103,v.thr.toFixed(1),.985,30);gauge(116,v.egt/900,v.egt.toFixed(0),.95,24);text(c,v.n1.toFixed(1),x+12,166,v.lost?AM:GR,13,'right',700);text(c,v.n2.toFixed(1),x+12,184,GR,12,'right');text(c,v.n3.toFixed(1),x+12,202,GR,12,'right');text(c,String(Math.round(v.ff/20)*20),x+12,220,GR,12,'right')}
  for(const [t,u,y] of [['İTKİ','%',44],['EGT','°C',118],['N1','%',166],['N2','%',184],['N3','%',202],['YAKIT','KG/S',220]]){text(c,t,94,y,WH,9,'center');if(y<140)text(c,u,94,y+11,CY,8,'center')}
  text(c,f.onGround?'TOGA':f.vertical>3?'CLB':'CRZ',186,14,CY,11,'center');line(c,'#5d686f',1,196,22,196,232);line(c,'#5d686f',1,204,60,366,60)
  text(c,'TOPLAM YAKIT',206,18,WH,9);text(c,String(Math.round(f.fuelMax*left/100)*100),330,20,left<.1?AM:GR,14,'right',700);text(c,'KG',336,20,CY,9)
  text(c,'AĞIRLIK',206,40,WH,9);text(c,String(Math.round((152000+f.fuelMax*left)/100)*100),330,42,GR,13,'right',700);text(c,'KG',336,42,CY,9)
  const list=[];if(h?.fire)list.push(['MOTOR '+(h.side<0?1:2)+' YANGIN',RD],[' GAZ KOLU ........ RÖLANTİ',CY],[' YAKIT ........... KES',CY]);if(h?.engine)list.push(['MOTOR '+(h.side<0?1:2)+' ARIZA',AM]);if(h?.hyd)list.push(['HİDROLİK YEŞİL ALÇAK',AM]);if(f.stall>.2)list.push(['TUTUNMA KAYBI',RD],[' BURNU İNDİR, GAZ VER',CY]);if(left<.1)list.push(['YAKIT AZ',AM])
  if(!f.onGround&&!f.gearDown&&f.agl<300&&f.vertical<0)list.push(['İNİŞ TAKIMI KAPALI',RD])
  if(!list.length){if(f.onGround){list.push(['KALKIŞ KONTROLÜ',WH],[' FLAPLAR '+((f.lever||0)>=20?'........ AÇIK':'........ [AÇ]'),(f.lever||0)>=20?GR:CY],[' HIZ FRENİ '+((f.speedBrakeAngle||0)<3?'...... KAPALI':'...... [KAPAT]'),(f.speedBrakeAngle||0)<3?GR:CY],[' FREN '+(f.brake>.5?'........... BASILI':'........... SERBEST'),GR],[' KABİN .......... HAZIR',GR])}else{if(f.gear>.02)list.push(['TAKIM '+(f.gear>.98?'AÇIK':'HAREKETTE'),GR]);if(f.lever)list.push(['FLAP '+f.flapName(),GR]);list.push(['KEMER İKAZI AÇIK',GR],['SİSTEMLER NORMAL',GR])}}
  for(const [i,[t,col]] of list.slice(0,8).entries())text(c,t,206,78+18*i,col,10.5)}
 // Lower middle: the flight plan page and the wheel page with doors, brakes and spoilers.
 function plan(f,{start,text,line}){const c=start(mfd,372);dark(c,mfd);if(!f.phase)return;const d=f.hasRoute?direction(f):null,s=d?d.distance/Math.max(60,f.speed):0
  c.fillStyle='#1d262d';c.fillRect(0,0,184,16);text(c,'AKTİF / UÇUŞ PLANI',6,12,WH,9.5);text(c,f.registration||'TC-LGA',178,12,CY,9,'right')
  const row=(i,a,t,v,col=GR)=>{const y=40+27*i;text(c,a,12,y,col,12,'left',700);text(c,t,110,y,col,10.5,'right');text(c,v,176,y,col,10.5,'right');line(c,'#2b363e',.8,8,y+9,178,y+9)}
  text(c,'NOKTA',12,27,DM,8);text(c,'SÜRE',110,27,DM,8,'right');text(c,'MESAFE',176,27,DM,8,'right')
  row(0,f.origin.code+' '+f.origin.number,'--:--','0 NM');row(1,'(TIRMANIŞ)','','FL'+String(Math.round(height(f)/1000)*10).padStart(3,'0'),WH);if(d){row(2,'(ALÇALMA)','',(Math.max(0,d.distance/1852-30)).toFixed(0)+' NM',WH);row(3,f.target.code+' '+f.target.number,two(s/3600)+':'+two(s/60%60),(d.distance/1852).toFixed(0)+' NM');row(4,'YÖN',deg3(d.bearing)+'°','SAPMA '+Math.round(d.delta/rad)+'°',CY)}else row(2,'VARIŞ SEÇİLMEDİ','','',AM)
  text(c,'KULE '+(f.tower||'---.---'),12,216,CY,11);text(c,'TRANSPONDER 1923',12,232,GR,9.5)
  line(c,'#26303a',2,188,0,188,240);text(c,'TEKERLER',280,14,WH,11,'center');const g=f.gear??1,col=g>.98?GR:g<.02?DM:AM
  for(const [x,y,n] of [[280,64,'BURUN'],[228,128,'SOL'],[332,128,'SAĞ']]){c.strokeStyle=col;c.lineWidth=1.6;c.strokeRect(x-15,y-13,30,26);if(g>.02)for(const u of [-1,1])for(const v of n==='BURUN'?[0]:[-1,1]){c.fillStyle=col;c.beginPath();c.roundRect(x+u*8-4,y+v*6.5-5,8,10,2.4);c.fill()}text(c,g>.98?'AÇIK':g<.02?'KAPALI':'HAREKET',x,y-18,col,8.5,'center');if(n!=='BURUN')text(c,(f.onGround?120+Math.round((f.brake||0)*Math.min(240,f.speed*3)):45)+' °C',x,y+26,GR,9.5,'center')}
  text(c,'HIZ KESİCİLER',280,172,WH,8.5,'center');for(let i=0;i<14;i++){const x=280+(i<7?-14-11*(6-i):14+11*(i-7)),up=(f.speedBrakeAngle||0)/60;line(c,GR,2,x-3.5,190,x+3.5,190);if(up>.05)line(c,GR,1.6,x,189,x,189-11*up)}
  text(c,'OTO FREN',204,216,WH,9);text(c,f.onGround&&f.brake>.4?'ÇALIŞIYOR':'ORTA',362,216,GR,10,'right');text(c,'HİDROLİK',204,232,WH,9);text(c,f.harm?.hyd?'2100 PSI':'5000 PSI',362,232,f.harm?.hyd?AM:GR,10,'right')}
 // Outside: a north-up map of the airports around with the own track, and the flight papers.
 function outside(f,{start,text,line}){const c=start(map,372);c.fillStyle='#10171d';c.fillRect(0,0,372,240);map.needsUpdate=true;if(!f.phase)return
  const d=f.hasRoute?direction(f):null;c.save();c.beginPath();c.rect(0,18,232,222);c.clip();const far=d?clamp(d.distance/1852*1.3,30,420):90,px=105/far,X=116,Y=130
  c.strokeStyle='#24323c';c.lineWidth=1;for(let i=1;i<4;i++){c.beginPath();c.arc(X,Y,35*i,0,7);c.stroke()}
  for(const a of airports){const x=X+(a.x-f.pos.x)/1852*px,y=Y+(a.z-f.pos.z)/1852*px;if(x<0||x>232||y<18||y>240)continue;const goal=f.target?.code===a.code&&f.hasRoute;c.fillStyle=goal?GR:'#7fa6bd';c.beginPath();c.arc(x,y,goal?3.4:2,0,7);c.fill();text(c,a.code,x+4,y-3,goal?GR:'#9db7c6',goal?10:7.5)}
  if(d)line(c,GR,1.6,X,Y,X+Math.sin(d.bearing*rad)*d.distance/1852*px,Y-Math.cos(d.bearing*rad)*d.distance/1852*px)
  c.translate(X,Y);c.rotate(f.heading*rad);c.fillStyle=YE;c.beginPath();c.moveTo(0,-9);c.lineTo(2,-2);c.lineTo(9,2);c.lineTo(2,2);c.lineTo(3.5,7);c.lineTo(-3.5,7);c.lineTo(-2,2);c.lineTo(-9,2);c.lineTo(-2,-2);c.fill();c.restore()
  c.fillStyle='#1c2830';c.fillRect(0,0,372,18);text(c,'HARİTA',8,13,WH,10);text(c,(far/3).toFixed(0)+' NM',226,13,CY,9,'right');text(c,'UÇUŞ DOSYASI',242,13,WH,10);line(c,'#2d3c47',1.4,233,0,233,240)
  const t=f.time||0;for(const [i,[a,v]] of [['UÇUŞ','TURKISH 1923'],['UÇAK','A350-900'],['TESCİL','TC-LGA'],['KALKIŞ',f.origin.code+' · '+f.origin.number],['VARIŞ',f.hasRoute?f.target.code+' · '+f.target.number:'---'],['UÇUŞ SÜRESİ',two(t/3600)+':'+two(t/60%60)+':'+two(t%60)],['EN YÜKSEK',Math.round((f.maxAgl||0)*feet/100)*100+' FT'],['EN HIZLI',Math.round(f.peakSpeed||0)+' KT']].entries()){text(c,a,242,34+26*i,DM,7.5);text(c,v,242,46+26*i,WH,11)}}
 function little(f,{start,text,line}){
  let c=start(stand,128);dark(c,stand,128,128);const on=f.phase
  if(on){c.save();c.translate(64,64);c.rotate(-f.roll);c.translate(0,f.pitch/rad*2.1);c.fillStyle='#2f8fe0';c.fillRect(-200,-300,400,300);c.fillStyle='#8a5a2c';c.fillRect(-200,0,400,300);line(c,WH,1.6,-200,0,200,0);for(const j of [-2,-1,1,2])line(c,WH,1.2,-14,-j*21,14,-j*21);c.restore();line(c,YE,3,34,64,54,64);line(c,YE,3,74,64,94,64);c.fillStyle='#000b';c.fillRect(0,50,30,24);c.fillRect(88,50,40,24);text(c,String(Math.round(f.ias*kts)),27,67,WH,14,'right');text(c,String(Math.round(height(f)/20)*20),125,67,GR,13,'right')}
  c=start(bar,256);c.fillStyle='#0a0805';c.fillRect(0,0,256,18);bar.needsUpdate=true;const d=f.hasRoute?direction(f):null
  if(on)for(const [i,t] of [String(Math.round(f.ias*kts)),d?deg3(d.bearing):deg3(f.heading),String(Math.max(0,Math.round(height(f)/100)*100)),(f.vertical<0?'-':'+')+Math.abs(Math.round(f.vertical*1.9685)*100)].entries())text(c,t,56+64*i,15.2,'#ffd27a',16,'right',700)
  const set=(m,v)=>m.color.setHex(v&&on?0x59ff86:0x12301a);set(lamps.ap,f.autopilot);set(lamps.thr,f.phase>4);set(lamps.loc,f.autopilot&&f.hasRoute);set(lamps.alt,f.autopilot)}
 return {fly,nav:engine,engine:plan,net:outside,small:little}
}
