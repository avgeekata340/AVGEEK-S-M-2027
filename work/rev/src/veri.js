// The radar of the E-7T and the data link. The player at the controls of the E-7T
// sees the sky of half the country: asks every contact who it is, sends fighters
// against the hostile ones and guides the lost ones home. Everybody else gets the
// picture of Barış 01 over the link, with a word on where the nearest enemy is.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {routes} from './airports.js'
import {wingmen} from './wingmen.js'
import {orders} from './ikmal.js'
const deg=Math.PI/180,FEET=3.28084,CYAN='#7fdcf0',RED='#ff6a5a',YELLOW='#ffd35a',WHITE='#e9eeee',GREEN='#6df08c'
// Fields worth heading for, and drawn on the picture.
const FIELDS=[...new Map(routes.filter(r=>!r.sea&&r.length>=1700).map(r=>[r.code,{code:r.code,name:r.name,x:r.arp.x,z:r.arp.z}])).values()]
const SQUAD=[[1,'Kartal 1'],[0,'Solo 1'],[3,'Tayfun 1'],[4,'Şimşek 1']]
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),course=(a,b)=>(Math.atan2(b.x-a.x,a.z-b.z)/deg+360)%360
const three=v=>String(Math.round(v+359)%360+1).padStart(3,'0')
export const digits=v=>three(v).split('').join(' ')
// How far the beam reaches a target over the curve of the earth, in metres.
export const horizon=(h,t)=>Math.min(370000,4120*(Math.sqrt(Math.max(0,h))+Math.sqrt(Math.max(0,t))))
export function datalink({f,el,scene,studio,touch,cam,multi,notify,comms,audio,prefs,linked}){
 const box=el('veri'),pic=el('veriPic'),g=pic.getContext('2d'),head=el('veriHead'),info=el('veriInfo'),next=el('veriNext'),act=el('veriAct'),open=el('veriOpen')
 const own=!!f.awacs,crowd=own?wingmen(scene,studio,touch):null,q=new T.Quaternion(),up=V(0,1,0)
 const tracks=[],squad=[];let plan=null,home=V(),serial=0,time=0,due=0,paint=0,picked=0,big=false,wanted=own,lit=false,calls=0,told=0,wave=0,stats=null,live=false
 const fresh=()=>({kills:0,leaks:0,named:0,civil:0,saved:0,lost:0,civilHit:0})
 const say=(text,clip)=>{notify('BARIŞ 01 · '+text);if(clip)comms.call(clip);else orders(text,audio,prefs)}
 function reset(){for(const o of [...tracks,...squad])crowd?.drop(o.id);tracks.length=squad.length=0;plan=null;picked=0;time=wave=calls=0;told=-60;stats=fresh();lit=live=false;f.net=null;big=false;box.classList.remove('big');box.hidden=open.hidden=next.hidden=act.hidden=true}
 // --- the sky of the E-7T ---------------------------------------------------------
 const track=o=>{const t={id:-1000-serial++%60,v:235,h:7000,named:false,asked:0,seen:0,fuel:1,...o};tracks.push(t);return t}
 // Something new comes in from far away and flies to a field near the station.
 function arrive(kind=Math.random()<.62?'foe':'civil',low=Math.random()<.25){
  const a=Math.random()*2*Math.PI,d=(plan?.near||105000)+45000*Math.random(),x=f.pos.x+Math.sin(a)*d,z=f.pos.z-Math.cos(a)*d
  const list=FIELDS.map(p=>({p,d:far(p,f.pos)})).filter(o=>o.d<95000&&far(o.p,{x,z})>60000).sort((a,b)=>a.d-b.d),to=(list[Math.floor(Math.random()*Math.min(4,list.length))]||{p:FIELDS.map(p=>({p,d:far(p,f.pos)})).sort((a,b)=>a.d-b.d)[0].p}).p
  return track({x,z,to,truth:kind,kind:kind==='civil'?6:serial%2,h:low&&kind==='foe'?900:kind==='civil'?9800:5200+2400*Math.random(),v:kind==='civil'?225:255,name:'İz '+(100+serial)})
 }
 function begin(p=null){
  reset();plan=p;live=true;home.copy(f.pos)
  const n=p?.squad??3;for(let i=0;i<n;i++){const [kind,name]=SQUAD[i%4],a=i*2*Math.PI/n;squad.push({id:-1070-i,kind,name,x:f.pos.x+Math.sin(a)*32000,z:f.pos.z-Math.cos(a)*32000,h:7600+300*i,v:230,a,state:'cap',shots:p?.shots??6,turn:0,wait:0,friend:true,named:true})}
  for(const o of p?.first||[])arrive(...[].concat(o));if(!p)arrive('foe',false),wave=45
  else wave=p.every||60
 }
 const bodies=()=>own?[...tracks,...squad.filter(s=>s.state!=='gone')]:[]
 // Turns no faster than an aircraft can.
 function steer(o,to,dt,rate=2.6){const want=course(o,to),now=o.course??want,d=((want-now+540)%360)-180;o.course=(now+clamp(d,-rate*dt,rate*dt)+360)%360;const v=o.v*dt;o.x+=Math.sin(o.course*deg)*v;o.z-=Math.cos(o.course*deg)*v}
 const mateFor=t=>squad.filter(s=>s.shots>0&&s.state==='cap').sort((a,b)=>far(a,t)-far(b,t))[0]
 function sky(dt){
  wave-=dt;const foes=tracks.filter(t=>t.truth==='foe').length
  if(plan){if(wave<=0&&(plan.left??1e9)>0){wave=plan.every||60;if(plan.left!==undefined)plan.left--;arrive(plan.mix?.[Math.floor(Math.random()*plan.mix.length)],Math.random()<(plan.low||.2))}}
  else if(wave<=0&&tracks.length<6){wave=55+45*Math.random();arrive()}
  for(const t of [...tracks]){
   if(t.truth==='lost'){ // a pilot without a compass: circles until told the way
    if(t.to)steer(t,t.to,dt);else{t.course=((t.course||0)+1.4*dt)%360;t.x+=Math.sin(t.course*deg)*t.v*dt;t.z-=Math.cos(t.course*deg)*t.v*dt}
    t.fuel-=dt/(plan?.fuel||420);if(t.to&&far(t,t.to)<9000){stats.saved++;say(t.name+' '+t.to.name+' meydanını gördü. Aferin.');gone(t);continue}
    if(t.fuel<=0){stats.lost++;say(t.name+' yakıtı bitti, pilot atladı.');gone(t);continue}
   }else{
    steer(t,t.hunt?f.pos:t.to,dt)
    if(t.truth==='foe'&&plan?.hunt&&!t.hunt&&far(t,f.pos)<70000){t.hunt=true;say('Dikkat, '+t.name+' sana dönüyor.','baris.warn')}
    if(t.hunt&&far(t,f.pos)<14000&&Math.abs(t.h-f.pos.y)<9000&&!stats.reached){stats.reached=true;say(t.name+' seni menziline aldı.')}
    if(!t.hunt&&far(t,t.to)<7000){if(t.truth==='foe'){stats.leaks++;say(t.name+' '+t.to.name+' üzerine ulaştı!')}else if(t.named)stats.civil++;gone(t);continue}
   }
   const see=lit&&far(t,f.pos)<horizon(f.pos.y,t.h);if(see&&!t.seen){t.seen=time;if(time-told>9){told=time;say('Yeni temas, '+digits(course(f.pos,t))+' derece, '+Math.round(far(t,f.pos)/1000)+' kilometre.','baris.contact')}}
   t.shown=see
   if(t.asked&&time-t.asked>3.2&&!t.named){t.named=true;stats.named++;say(t.name+(t.truth==='foe'?' cevap vermiyor. Düşman.':t.truth==='lost'?' bizden, yönünü kaybetmiş.':' yolcu uçağı. Zararsız.'))}
  }
  for(const s of squad){
   s.v=s.state==='go'?520:s.state==='home'?300:230
   const t=s.state==='go'&&tracks.find(t=>t.id===s.prey)
   if(s.state==='go'&&!t){s.state='cap';s.prey=0}
   if(t){
    const d=far(s,t),lead=Math.min(90,d/(s.v+t.v)),k=(t.course||0)*deg;steer(s,{x:t.x+Math.sin(k)*t.v*lead,z:t.z-Math.cos(k)*t.v*lead},dt,5);s.h+=clamp(t.h-s.h,-60*dt,60*dt)
    if(s.wait>0){if((s.wait-=dt)<=0){if(Math.random()<(plan?.skill??.8)){if(t.truth!=='foe')stats.civilHit++;else stats.kills++;say(s.name+(t.truth==='foe'?', hedef düştü. Eline sağlık.':' yolcu uçağını vurdu!'));gone(t);s.state='cap';s.prey=0}else say(s.name+' ıskaladı, tekrar deniyor.')}}
    else if(d<24000){
     // A fighter looks before it shoots: an airliner is left alone.
     if(t.truth!=='foe'&&d<9000){t.named=true;say(s.name+', bu yolcu uçağı. Geri dönüyorum.');stats.civilHit+=.5;s.state='cap';s.prey=0}
     else if(t.truth==='foe'){if(s.shots>0){s.shots--;s.wait=7;say(s.name+', Fox üç.')}else{s.state='home';say(s.name+' füzesi bitti, dönüyor.')}}
    }
   }else if(s.state==='home'){const p=FIELDS.reduce((a,b)=>far(b,s)<far(a,s)?b:a);steer(s,p,dt,4);if(far(s,p)<5000){s.state='gone';s.back=time+45}}
   else if(s.state==='gone'){if(time>s.back){s.state='cap';s.shots=6;say(s.name+' yakıt ve füze aldı, yeniden havada.')}}
   else{s.a+=dt*.012;steer(s,{x:f.pos.x+Math.sin(s.a)*32000,z:f.pos.z-Math.cos(s.a)*32000},dt,3)}
  }
 }
 const gone=t=>{crowd?.drop(t.id);const i=tracks.indexOf(t);if(i>=0)tracks.splice(i,1);if(picked===t.id)picked=0}
 // --- what is shown -----------------------------------------------------------------
 // One list for both sides of the link: bearing and distance from this aircraft.
 function list(){
  const out=[],row=(o,x,z,h,more)=>out.push({id:o.id,name:o.name,x,z,h,bearing:course(f.pos,{x,z}),km:Math.hypot(x-f.pos.x,z-f.pos.z)/1000,...more})
  if(own&&live){for(const t of tracks)if(t.shown)row(t,t.x,t.z,t.h,{track:t.course||0,foe:t.named&&t.truth==='foe',friend:t.named&&t.truth==='lost',plain:t.named&&t.truth==='civil',ask:!t.named,own:t})
   for(const s of squad)if(s.state!=='gone')row(s,s.x,s.z,s.h,{track:s.course||0,friend:true,own:s})}
  for(const o of multi.pilots)if(!o.over&&!o.burning&&(o.site?o.foe:!o.ground)&&o.pos.distanceTo(f.pos)<370000)row(o,o.pos.x,o.pos.z,o.pos.y,{track:Math.atan2(o.vel?.x||0,-(o.vel?.z||-1))/deg,foe:!!o.foe,friend:!o.foe,land:!!o.site})
  for(const o of out)o.picked=o.id===picked
  return out.sort((a,b)=>a.km-b.km)
 }
 const now=()=>f.net?.list||[],chosen=()=>now().find(o=>o.id===picked)
 function choose(id){picked=id;button()}
 next.onclick=()=>{const l=now().filter(o=>o.ask||o.foe||o.own?.truth==='lost'),all=l.length?l:now();if(all.length)choose(all[(all.findIndex(o=>o.id===picked)+1)%all.length].id)}
 function button(){
  const o=chosen(),t=o?.own,mine=own&&t
  const text=!o||!mine?'':o.ask?t.asked?'Soruluyor…':'Kimlik sor':t.truth==='lost'&&!t.to?'Eve yönlendir':o.foe?squad.some(s=>s.prey===t.id)?'Önleme yolda':'Önleme ver':o.friend&&t.state==='cap'&&t.shots<6?'İkmale gönder':''
  act.hidden=!text||!lit;if(act.textContent!==text)act.textContent=text;act.disabled=/…|yolda/.test(text)
 }
 act.onclick=()=>{const o=chosen(),t=o?.own;if(!t||!lit)return
  if(o.ask){if(!t.asked){t.asked=time;orders(t.name+', kimliğinizi bildirin.',audio,prefs);notify(t.name+' · Kimlik soruldu')}}
  else if(t.truth==='lost'){t.to=FIELDS.reduce((a,b)=>far(b,t)<far(a,t)?b:a);say(t.name+', '+digits(course(t,t.to))+' dereceye dön. '+t.to.name+' '+Math.round(far(t,t.to)/1000)+' kilometre.')}
  else if(o.foe){const s=mateFor(t);if(!s)return notify('Boşta füzeli uçak yok');s.state='go';s.prey=t.id;s.wait=0;say(s.name+', hedef '+digits(course(s,t))+' derecede, '+Math.round(far(s,t)/1000)+' kilometre.','baris.intercept')}
  else if(t.state==='cap'){t.state='home';say(t.name+', ikmale dön.')}
  button()}
 const size=v=>{big=v;box.classList.toggle('big',big);paint=0}
 function toggle(){if(!lit&&own)return notify(f.onGround?'Radar kalkıştan sonra açılır':'Radar açılıyor');if(own)size(!big);else{wanted=!wanted;if(wanted)notify('Veri bağı açık · Barış 01')}}
 open.onclick=toggle
 pic.onclick=e=>{if(!big){size(true);return}const r=pic.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;let best=null,d=.09;for(const o of now())if(o.at){const k=Math.hypot(o.at[0]-x,o.at[1]-y);if(k<d){d=k;best=o}}if(best)choose(best.id);else if(Math.hypot(x,y)>1.02)size(false)}
 el('veriClose').onclick=()=>size(false)
 const reach=()=>{const far=now().reduce((m,o)=>Math.max(m,o.ask||o.foe||o.friend&&own?o.km:0),0);return own?[80,160,240,370].find(v=>v>far*1.04)||370:[40,80,160].find(v=>v>far*1.04)||160}
 function draw(){
  const n=big?(touch?640:900):(touch?264:380);if(pic.width!==n)pic.width=pic.height=n
  const net=f.net,c=n/2,R=c*.95,u=n/(big?touch?430:560:190),w=(o,r=net.range)=>{const a=(o.bearing-f.heading)*deg,k=o.km/r;return [Math.sin(a)*k,-Math.cos(a)*k]}
  g.clearRect(0,0,n,n);g.fillStyle='#050908e0';g.beginPath();g.arc(c,c,R,0,7);g.fill();g.lineWidth=u;g.strokeStyle='#ffffff66';g.stroke();g.save();g.clip()
  g.strokeStyle='#ffffff24';for(const k of [.25,.5,.75]){g.beginPath();g.arc(c,c,R*k,0,7);g.stroke()}for(let i=0;i<12;i++){const a=(i*30-f.heading)*deg;g.beginPath();g.moveTo(c+Math.sin(a)*R*.12,c-Math.cos(a)*R*.12);g.lineTo(c+Math.sin(a)*R,c-Math.cos(a)*R);g.stroke()}
  g.textAlign='center';g.textBaseline='middle'
  // the fields below, so the picture can be read like a map
  g.fillStyle='#ffffff66';g.strokeStyle='#ffffff55';g.font='600 '+8.5*u+'px Mono,monospace'
  for(const p of FIELDS){const o={bearing:course(f.pos,p),km:far(p,f.pos)/1000};if(o.km>net.range)continue;const [x,y]=w(o);g.strokeRect(c+x*R-2*u,c+y*R-2*u,4*u,4*u);if(big)g.fillText(p.code,c+x*R,c+y*R+9*u)}
  // the beams of the antenna sweep both sides at once
  if(own){const a=(time*40%180)*deg;for(const s of [0,Math.PI]){const k=g.createConicGradient(a+s-Math.PI/2-.5,c,c);k.addColorStop(0,'rgba(109,240,140,0)');k.addColorStop(.078,'rgba(109,240,140,.26)');k.addColorStop(.08,'rgba(109,240,140,0)');g.fillStyle=k;g.beginPath();g.moveTo(c,c);g.arc(c,c,R,a+s-Math.PI/2-.5,a+s-Math.PI/2+.02);g.fill()}}
  for(const s of own?squad:[])if(s.state==='go'){const t=tracks.find(t=>t.id===s.prey);if(!t)continue;const [ax,ay]=w({bearing:course(f.pos,s),km:far(s,f.pos)/1000}),[bx,by]=w({bearing:course(f.pos,t),km:far(t,f.pos)/1000});g.strokeStyle='#7fdcf099';g.setLineDash([4*u,3*u]);g.beginPath();g.moveTo(c+ax*R,c+ay*R);g.lineTo(c+bx*R,c+by*R);g.stroke();g.setLineDash([])}
  for(const o of net.list){
   if(o.km>net.range)continue;const [x,y]=w(o),X=c+x*R,Y=c+y*R,s=(big?6.5:4.6)*u,col=o.foe?RED:o.ask?YELLOW:o.plain?WHITE:CYAN;o.at=[x*R/c,y*R/c];g.strokeStyle=g.fillStyle=col;g.lineWidth=1.6*u
   if(!o.land){const a=(o.track-f.heading)*deg;g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.sin(a)*s*2.6,Y-Math.cos(a)*s*2.6);g.stroke()}
   g.beginPath();if(o.foe){g.moveTo(X-s,Y+s*.7);g.lineTo(X,Y-s);g.lineTo(X+s,Y+s*.7);g.closePath()}else if(o.ask)g.rect(X-s*.75,Y-s*.75,s*1.5,s*1.5);else g.arc(X,Y,s*.85,0,7)
   if(o.land)g.fill();else{g.fillStyle='#050908';g.fill();g.stroke()}
   if(o.picked){g.strokeStyle='#fff';g.lineWidth=1.3*u;g.strokeRect(X-s*1.8,Y-s*1.8,s*3.6,s*3.6)}
   if(big){g.fillStyle=col;g.font='700 '+10*u+'px Mono,monospace';g.fillText(o.name,X,Y-s*2.5);g.font='600 '+8.5*u+'px Mono,monospace';g.fillText(o.land?'':Math.round(o.h*FEET/1000)+'.000 ft',X,Y+s*2.7)}
  }
  g.restore();g.fillStyle='#fff';g.beginPath();g.moveTo(c,c-6*u);g.lineTo(c-4*u,c+5*u);g.lineTo(c,c+2.5*u);g.lineTo(c+4*u,c+5*u);g.fill()
  g.font='700 '+10*u+'px Mono,monospace';for(const [k,a] of [['K',0],['D',90],['G',180],['B',270]]){const r=(a-f.heading)*deg;g.fillText(k,c+Math.sin(r)*R*.93,c-Math.cos(r)*R*.93)}
 }
 const put=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 function words(){
  const net=f.net,foes=net.list.filter(o=>o.foe).length,asks=net.list.filter(o=>o.ask).length,o=chosen()
  put(head,(own?'MESA RADARI':'VERİ BAĞI · BARIŞ 01')+' · '+net.range+' km')
  put(info,o?o.name+' · '+three(o.bearing)+'° · '+Math.round(o.km)+' km'+(o.land?'':' · '+Math.round(o.h*FEET/100)*100+' ft')+(o.own?.state?' · '+({cap:'devriyede',go:'önlemede',home:'dönüyor'})[o.own.state]+' · '+o.own.shots+' füze':''):foes||asks?(foes?foes+' düşman':'')+(foes&&asks?' · ':'')+(asks?asks+' bilinmeyen':''):'Gökyüzü temiz')
 }
 // The controller on Barış 01 talks to a fighter: nearest enemy, when it changes.
 function guide(l){
  const o=l.find(o=>o.foe&&!o.land);if(!o||o.km>130)return
  const key=o.id;if(key===calls&&time-told<48||time-told<14)return
  const first=calls!==key;calls=key;told=time;const rel=((o.bearing-f.heading+540)%360)-180,side=Math.abs(rel)<18?'tam önünde':Math.abs(rel)>150?'arkanda':rel>0?'sağında':'solunda'
  const text=(first?'Hedef ':'Aynı hedef ')+digits(o.bearing)+' derece, '+Math.round(o.km)+' kilometre, '+side+'.';notify('BARIŞ 01 · Hedef '+three(o.bearing)+'° · '+Math.round(o.km)+' km · '+side);orders('Barış 01. '+text,audio,prefs)
 }
 function update(dt,shown,free){
  // For the E-7T the sky fills once it is in the air; a mission brings its own plan.
  if(f.crash||f.onGround&&!live){if(box.hidden===false)box.hidden=true;open.hidden=next.hidden=act.hidden=true;f.net=null;lit=false;return}
  time+=dt
  if(own){
   if(!live&&free&&!f.onGround&&f.agl>300)begin()
   const can=!f.onGround&&f.phase>=5&&f.agl>250;if(can!==lit){lit=can;if(lit){say('Radar yayında, veri bağı açık.','baris.radar')}}
   if(live&&dt)sky(dt)
   for(const o of bodies()){const near=Math.hypot(o.x-f.pos.x,o.h-f.pos.y,o.z-f.pos.z)<16000;if(!near){if(o.out){o.out=false;crowd.drop(o.id)}continue}
    o.out=true;const c=(o.course||0)*deg;q.setFromAxisAngle(up,-c);crowd.report({id:o.id,name:o.name,armed:0,r:-1,age:0,live:true,s:[time,o.x,o.h,o.z,q.x,q.y,q.z,q.w,Math.sin(c)*o.v,0,-Math.cos(c)*o.v,0,0,0,4,o.kind]},performance.now())}
   crowd.update(performance.now(),dt,cam)
  }
  const link=own||linked()||multi.pilots.some(o=>o.kind===6&&!o.foe&&!o.ground)
  open.hidden=!shown||!link;if(!link){box.hidden=true;f.net=null;return}
  if((due-=dt)<=0){due=.25;const l=list();f.net={on:own?lit:true,range:80,list:own&&!lit?[]:l};f.net.range=reach();if(!own)guide(l);if(picked&&!l.some(o=>o.id===picked))picked=0;button()}
  const see=shown&&wanted&&(!own||lit);if(box.hidden===see)box.hidden=!see;next.hidden=!see||!own;if(!see){act.hidden=true}
  put(open,own?big?'Konsolu küçült':'Radar konsolu':wanted?'Veri bağını kapat':'Veri bağı');open.setAttribute('aria-pressed',String(own?big:wanted))
  if(see&&f.net&&(paint-=dt)<=0){paint=touch?.12:.06;draw();words()}
 }
 function lost(name,x,z){return track({truth:'lost',x,z,h:4200,v:190,kind:1,name,course:Math.random()*360})}
 reset()
 return {update,reset,begin,toggle,arrive,lost,choose,get stats(){return stats},get tracks(){return tracks},get squad(){return squad},get lit(){return lit},get big(){return big},press:()=>act.onclick()}
}
