// The radar warning display and the orders to the wingman.
import {V,clamp} from './geo.js'
import {orders} from './ikmal.js'
// As in the real thing: the nose is up, the nearer to the middle the more dangerous.
// Aircraft by their number, air defence and radars by letter, a missile as M.
const SIGN=['16','F4','22','EF','35','KC','E7','18']
export function warner({f,el,multi,crew,threats,audio}){
 const box=el('rwr'),g=box.getContext('2d'),known=new Map();let due=0,time=0,calm=0
 const beep=(freq,length,late=0,level=.05)=>{
  if(audio.muted||!audio.context||audio.context.state!=='running')return
  const c=audio.context,o=c.createOscillator(),v=c.createGain(),t=c.currentTime+late;o.type='square';o.frequency.value=freq;v.gain.setValueAtTime(level,t);v.gain.exponentialRampToValueAtTime(.0005,t+length);o.connect(v).connect(c.destination);o.start(t);o.stop(t+length+.02)}
 function list(){
  const out=[],me=multi.id
  for(const o of multi.pilots){
   if(!o.foe||o.over||o.ground&&!o.site)continue
   const d=o.pos.distanceTo(f.pos)
   if(o.site){if(o.at===1&&d<42000||o.at===2&&d<60000)out.push({id:o.id,sign:o.at===1?'10':'S',pos:o.pos,near:clamp(d/(o.at===1?42000:60000)),lock:o.eye===me&&o.track>0,rank:o.at===1?2:0})}
   else if(d<60000){const b=crew()?.get(o.id);out.push({id:o.id,sign:SIGN[o.kind]||'U',pos:o.pos,near:clamp(d/60000),lock:!!b&&b.target?.id===me&&b.lock>.15,rank:1})}
  }
  for(const [i,m] of threats().entries())out.push({id:'m'+i,sign:'M',pos:m.pos,near:.12+.3*clamp(m.pos.distanceTo(f.pos)/20000),lock:true,rank:9,missile:true})
  return out.sort((a,b)=>b.rank+(b.lock?3:0)-b.near-a.rank-(a.lock?3:0)+a.near).slice(0,14)
 }
 function draw(l){
  const n=box.width,c=n/2,R=c-3,k=n/132,blink=Math.floor(time*5)%2===0;g.clearRect(0,0,n,n)
  g.fillStyle='#070909d8';g.beginPath();g.arc(c,c,R,0,7);g.fill();g.strokeStyle='#ffffff55';g.lineWidth=1.2*k;g.stroke()
  g.strokeStyle='#ffffff2e';g.beginPath();g.arc(c,c,R*.5,0,7);g.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%3?.93:.86;g.beginPath();g.moveTo(c+Math.sin(a)*R*r,c-Math.cos(a)*R*r);g.lineTo(c+Math.sin(a)*R,c-Math.cos(a)*R);g.stroke()}
  g.strokeStyle='#ffffff88';g.beginPath();g.moveTo(c-4*k,c);g.lineTo(c+4*k,c);g.moveTo(c,c-4*k);g.lineTo(c,c+4*k);g.stroke()
  g.textAlign='center';g.textBaseline='middle';g.font='700 '+11*k+'px Mono,monospace'
  // Signs close together are pushed apart around the ring so each stays readable.
  const at=l.map(o=>{const a=Math.atan2(o.pos.x-f.pos.x,-(o.pos.z-f.pos.z))-f.heading*Math.PI/180,r=R*(.24+.58*Math.sqrt(o.near));return [c+Math.sin(a)*r,c-Math.cos(a)*r]}),gap=17*k
  for(let n=0;n<8;n++)for(let i=0;i<at.length;i++)for(let j=0;j<i;j++){const p=at[i],q=at[j];let x=p[0]-q[0],y=p[1]-q[1],d=Math.hypot(x,y);if(d>=gap)continue;if(d<1)x=i%2?1:-1,y=.4,d=1.08;const m=(gap-d)/2/d;p[0]+=x*m;p[1]+=y*m;q[0]-=x*m;q[1]-=y*m}
  for(const p of at){const x=p[0]-c,y=p[1]-c,d=Math.hypot(x,y),m=R-9*k;if(d>m)p[0]=c+x*m/d,p[1]=c+y*m/d}
  for(const [i,o] of l.entries()){
   const [x,y]=at[i]
   if(o.missile&&!blink){continue}
   g.fillStyle=g.strokeStyle=o.missile?'#ff5a4d':'#fff';g.fillText(o.sign,x,y+.5*k);g.lineWidth=1.3*k
   if(o.lock&&(o.missile||blink||o.rank<2)){g.beginPath();g.arc(x,y,10*k,0,7);g.stroke()}
   if(i===0&&!o.missile){g.beginPath();g.moveTo(x,y-13*k);g.lineTo(x+13*k,y);g.lineTo(x,y+13*k);g.lineTo(x-13*k,y);g.closePath();g.stroke()}
  }
 }
 return {update(dt,show){
  time+=dt;due-=dt;if(due>0)return;due=.1
  const l=show&&!f.crash?list():[];calm=l.length?0:calm+.1;const hide=!show||!!f.crash||calm>4;if(box.hidden!==hide)box.hidden=hide;if(hide){known.clear();return}
  for(const o of l){const s=known.get(o.id);if(s===undefined&&!o.missile)beep(1900,.05),beep(2300,.05,.08);else if(o.lock&&s===false)for(let i=0;i<3;i++)beep(2700,.06,i*.1,.06);known.set(o.id,o.lock)}
  draw(l)
 },reset(){known.clear();calm=9;box.hidden=true}}
}
// Friends flown by the computer listen to the player: attack, cover, come back.
const WORD={attack:['Saldır','Saldırıyorum.'],cover:['Beni koru','Yanındayım, seni koruyorum.'],back:['Dön','Koluna dönüyorum.']},NEXT={attack:'cover',cover:'back',back:'attack'}
export function wingman({f,el,multi,crew,notify,audio,prefs}){
 const button=el('wing');let due=0
 const mine=()=>[...(crew()?.values()||[])].filter(b=>b.side===multi.side&&!b.route)
 function give(order,quiet){
  const l=mine();if(!l.length)return
  for(const [i,b] of l.entries()){b.lead=f;b.slot=i;b.order=order;b.pick=0;b.prey=undefined}
  if(!quiet){notify((l.length>1?'Kol · ':l[0].name+' · ')+WORD[order][1]);orders('Lider, '+WORD[order][1],audio,prefs)}
  show(l)
 }
 const show=l=>{const o=l[0]?.order,text='Kol: '+(o?WORD[o][0]:'Serbest')+(l.length>1?' · '+l.length:'');if(button.textContent!==text)button.textContent=text}
 const press=()=>{const l=mine();if(l.length&&!f.crash)give(NEXT[l[0].order]||'cover')}
 button.onclick=press
 return {press,give,update(dt,shown,locked){
  due-=dt;if(due>0)return;due=.25;const l=shown&&!f.crash?mine():[];if(button.hidden!==!l.length)button.hidden=!l.length;if(!l.length)return
  // On the attack the player's locked target comes first.
  for(const b of l)if(b.order==='attack'){const id=locked();if(id&&b.prey!==id){b.prey=id;b.pick=0}}
  show(l)}}
}
