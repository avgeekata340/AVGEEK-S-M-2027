// Air combat: seeker lock, guided flight, the camera that follows a weapon,
// and the warning a pilot gets once the aircraft notices an incoming missile.
import * as T from 'three'
import {V,clamp} from './geo.js'
import {items} from './stores.js'
import {radarGuided} from './tedbir.js'
import {billow} from './alev.js'
import {display} from './ordnance-art.js'

// max: published longest range in km · cone: degrees off the nose the seeker can hold ·
// mach: top speed · g: hardest turn · fool: how often a well-timed decoy works.
const SPEC=[
 [/AIM-9L/,{max:18,cone:28,mach:2.5,g:30,burn:5,fool:.5}],[/AIM-9M/,{max:18,cone:30,mach:2.5,g:32,burn:5,fool:.36}],
 [/AIM-9X/,{max:35,cone:80,mach:2.6,g:50,burn:5,fool:.22}],[/BOZDOĞAN/,{max:25,cone:75,mach:2.7,g:48,burn:5,fool:.22}],
 [/AIM-4 /,{max:10,cone:24,mach:2.4,g:20,burn:3,fool:.6}],[/AIM-7/,{max:70,cone:50,mach:3,g:25,burn:9,fool:.45}],
 [/AIM-120B/,{max:75,cone:60,mach:3.4,g:34,burn:8,fool:.3}],[/AIM-120C/,{max:105,cone:60,mach:3.6,g:38,burn:9,fool:.22}],
 [/GÖKHAN|GÖKBORA/,{max:150,cone:60,mach:4,g:38,burn:26,fool:.18}],[/ÇAKIR/,{max:150,mach:.85}],[/KUZGUN/,{max:40,mach:.8}],[/AKBABA/,{max:120,mach:2.4}],
 [/GÖKDOĞAN/,{max:65,cone:60,mach:3.4,g:36,burn:8,fool:.24}],
 [/AGM-65/,{max:25,mach:.95}],[/AGM-88E/,{max:110,mach:2}],[/AGM-88/,{max:148,mach:2.4}],[/AGM-154/,{max:130,mach:.8}],[/SLAM/,{max:270,mach:.8}],[/AGM-84/,{max:124,mach:.85}],
 [/JASSM-ER/,{max:925,mach:.8}],[/JASSM/,{max:370,mach:.8}],[/SOM/,{max:250,mach:.85}],[/MALD/,{max:900,mach:.9}],
 [/Meteor/,{max:200,cone:70,mach:4,g:40,burn:24,fool:.17}],[/ASRAAM/,{max:25,cone:90,mach:3,g:50,burn:5,fool:.2}],[/Brimstone/,{max:60,mach:1.3}],[/Storm Shadow/,{max:250,mach:.8}],
 // Air defence: thrown out of the tube upright, lit some way up, then very fast.
 [/48N6|SİPER/,{max:60,cone:180,mach:4.6,g:24,burn:7,fool:.3,cold:1.05}],
 [/AGM-12/,{max:19,mach:1.7}],[/AGM-45/,{max:40,mach:2}],[/AGM-78/,{max:90,mach:2.4}],[/AGM-142/,{max:78,mach:.85}]
]
export const specOf=id=>SPEC.find(([r])=>r.test((items[id]?.name||'')+' '))?.[1]||{max:20,cone:30,mach:2,g:25,burn:5,fool:.35}
// Chance that a salvo draws this missile off. The first one, let go in time and
// in a hard turn, is worth most: a seeker that has seen one is harder to fool again.
export function lureChance(m,left,nz){
 const timing=left<1?.4:left<5?1:left<7?.75:.3,effort=clamp((Math.abs(nz)-2)/4.5),before=m.salvos||0
 m.salvos=before+1
 return clamp(m.spec.fool*timing*(.6+.4*effort)*.45**before,0,.7)
}
// Chance that a hard break alone defeats a missile that has already arrived.
export const breakChance=g=>Math.max(.03,.2-.0032*g)
const infrared=id=>items[id]?.type==='air'&&!radarGuided(items[id].name)
const thin=y=>.36+.64*clamp(y/11500)
// How far a shot carries right now: thin air and a closing target stretch it,
// low altitude and a fleeing target cut it short.
export function envelope(id,from,to){
 const s=specOf(id),line=V().subVectors(from.pos,to.pos).normalize(),v=to.vel?.length()||0
 if(items[id].type!=='air')return {min:900,max:s.max*1000*(.5+.5*clamp((from.pos.y-to.pos.y)/6000))}
 const aspect=v>40?to.vel.dot(line)/v:0
 return {min:infrared(id)?350:900,max:s.max*1000*thin((from.pos.y+to.pos.y)/2)*(.7+.3*aspect)*(.88+.12*clamp(from.vel.length()/330))}
}
// One guided weapon. Works on whatever it is given to chase: {pos, vel}.
const r=V(),vr=V(),turn=V(),head=V(),before=V(),step=V()
export function launch(id,pos,vel,target){
 const spec=specOf(id),air=items[id].type==='air'
 return {id,spec,air,pos:pos.clone(),vel:vel.clone(),target,age:0,past:0,near:1e9,start:vel.length(),top:Math.max(air?vel.length()+260:0,spec.mach*(air?305:300)),
  reach:air?spec.max*1000*thin((pos.y+target.pos.y)/2)/1.05:1e9}
}
export function guide(m,dt,ground,t=m.target){
 const s=m.spec;m.age+=dt
 r.subVectors(t.pos,m.pos);const range=r.length()||1;before.copy(r)
 let speed=m.vel.length()
 const lit=s.cold||.32
 if(m.age<lit)m.vel.y-=9.8*dt
 else{
  const burn=s.burn||4
  if(m.age<lit+burn)speed+=(m.top-m.start)/burn*dt;else speed*=Math.exp(-speed*dt/m.reach)
  head.copy(m.vel).normalize();r.divideScalar(range);vr.copy(t.vel).sub(m.vel)
  const most=(s.g||14)*9.81*(m.air?clamp((speed/620)**2,s.cold&&m.age<lit+3?.45:.1,1):1),closing=-vr.dot(r)
  if(head.dot(r)<.9||closing<60)turn.copy(r).addScaledVector(head,-head.dot(r)).setLength(most) // swing round first
  else{turn.copy(r).cross(vr).divideScalar(range).cross(r).multiplyScalar(4.2*closing);turn.addScaledVector(head,-turn.dot(head));if(turn.length()>most)turn.setLength(most)}
  m.vel.addScaledVector(turn,dt).setLength(Math.max(60,speed-(m.air?.11*turn.length()*dt:0)))
 }
 m.pos.addScaledVector(m.vel,dt)
 // Closest point of this step, so a fast pass is never stepped over.
 r.copy(t.pos).addScaledVector(t.vel,dt).sub(m.pos);step.subVectors(r,before)
 const k=clamp(-before.dot(step)/(step.lengthSq()||1)),miss=before.addScaledVector(step,k).length()
 m.near=Math.min(m.near,miss);m.speed=speed
 if(m.age>.5&&miss<13)return 'hit'
 if(m.age>.4&&m.pos.y<ground(m.pos.x,m.pos.z))return 'ground'
 m.past=step.dot(r)>0&&m.age>1.5?m.past+dt:0
 if(m.past>1.4||m.air&&m.age>s.burn+.5+(s.cold||0)&&speed<290||m.age>(m.air?100:420))return 'miss'
 return null
}
// What each aircraft carries to notice a missile: an all-round launch detector on
// the Raptor, a modern radar warner on the F-16, an old one on the F-4.
const WARNER=f=>f.raptor||f.lightning||f.kaan?{radar:90000,ir:60000,delay:.4}:f.typhoon||f.hornet?{radar:55000,ir:30000,delay:.45}:f.phantom?{radar:9000,ir:3000,delay:1.5}:{radar:20000,ir:6000,delay:.8}
const PLANE=['F-16','F-4','F-22','Typhoon','F-35']
const near=k=>(k<1000?Math.round(k/10)*10+' m':(k/1000).toFixed(1).replace('.',',')+' km')
const clockOf=(f,pos)=>{r.subVectors(pos,f.pos).applyQuaternion(new T.Quaternion().copy(f.att).invert());const h=Math.round(Math.atan2(r.x,-r.z)*6/Math.PI);return (h+12)%12||12}

export function airCombat({scene,cam,f,el,audio,notify,say,rivals,impact,sensor,weapon,choose,spark,ready,fx}){
 const coarse=!!globalThis.matchMedia?.('(pointer:coarse)').matches,smoke=billow(scene,coarse?900:3000),mine=[],foreign=[],drift=V()
 const box=el('lockBox'),note=el('lockNote'),danger=el('danger'),set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 // --- sounds -----------------------------------------------------------
 function beep(freq,length=.06,level=.16,kind='square',late=0){
  const c=audio.context;if(!c||audio.muted||c.state!=='running')return
  const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+late
  o.type=kind;o.frequency.value=freq;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level*.5,at+.004);g.gain.setValueAtTime(level*.5,at+length);g.gain.linearRampToValueAtTime(0,at+length+.012)
  o.connect(g);g.connect(c.destination);o.start(at);o.stop(at+length+.03)
 }
 // --- lock ---------------------------------------------------------------
 let lock=null,due=0
 const lost=text=>{if(lock){lock=null;beep(420,.18,.14,'sawtooth');if(text)notify(text)}}
 const airborne=()=>[...rivals.pilots].filter(o=>!o.ground)
 function best(target){
  const own=[...new Set(f.load||[])].filter(i=>items[i]?.type==='air')
  const d=f.pos.distanceTo(target.pos),fit=own.map(i=>({i,e:envelope(i,f,target).max})).sort((a,b)=>a.e-b.e)
  return (fit.find(v=>v.e>d*1.1)||fit.at(-1))?.i??-1
 }
 function onPilot(o){
  if(!rivals.armed){notify('Silahlar kapalı · Çok oyunculu menüsünden açılır');return true}
  if(!o.armed){notify(o.name+' silahlarını kapatmış · Kilitlenmez');return true}
  if(o.ground){if(items[weapon()]?.type==='air'||weapon()<0)choose(['glide','drop','dart']);lock={target:o,ground:true,t:0,out:0};return true}
  if(items[weapon()]?.type!=='air'){const i=best(o);if(i<0){notify('Havada füze yok · Apronda yükle');return true}choose(i)}
  if(lock?.target===o){lost('Kilit bırakıldı');return true}
  lock={target:o,t:0,out:0};return true
 }
 const p=V(),far=V()
 const project=(pos)=>{p.copy(pos);if(cam.parent)p.add(cam.parent.position);p.project(cam);return p}
 function tap(x,y,coarse){
  if(f.onGround||f.crash)return false
  let pick=null,least=coarse?62:42
  for(const o of rivals.pilots){
   if(o.friend)continue
   project(o.pos);if(p.z>1)continue
   const d=Math.hypot((p.x+1)*innerWidth/2-x,(1-p.y)*innerHeight/2-y);if(d<least&&o.pos.distanceTo(f.pos)<90000){least=d;pick=o}
  }
  if(pick)return onPilot(pick)
  if(sensor.enabled||!['glide','drop','dart'].includes(items[weapon()]?.type))return false
  // The ground under the finger: march along the sight line, then refine.
  far.set(2*x/innerWidth-1,1-2*y/innerHeight,.5).unproject(cam);if(cam.parent)far.sub(cam.parent.position);far.sub(cam.position).normalize()
  if(far.y>-.004)return false
  let a=0,b=0;const at=k=>p.copy(cam.position).addScaledVector(far,k),under=k=>{at(k);return p.y<f.surface(p.x,p.z)}
  for(b=60;b<30000&&!under(b);b*=1.06)a=b
  if(b>=30000)return false
  for(let i=0;i<14;i++){const m=(a+b)/2;if(under(m))b=m;else a=m}
  at(b);const pos=p.clone();pos.y=f.surface(pos.x,pos.z)
  lock={target:{pos,vel:V(),name:'Yer hedefi'},ground:true,t:0,out:0};return true
 }
 // The nearest opponent ahead, for the key and for a fire button pressed without a target.
 function nearest(){
  let pick=null,score=-1;head.set(0,0,-1).applyQuaternion(f.att)
  for(const o of airborne()){if(!o.armed||o.friend)continue;r.subVectors(o.pos,f.pos);const d=r.length(),c=r.dot(head)/d;if(c<.35||d>90000)continue;const k=c+1-d/90000;if(k>score){score=k;pick=o}}
  return pick
 }
 function state(){
  if(!lock)return null
  const id=weapon(),t=lock.target,d=f.pos.distanceTo(t.pos),type=items[id]?.type
  const e=type==='air'||type==='dart'?envelope(id,f,t):null
  return {locked:lock.t>=1,target:t,ground:!!lock.ground,range:d,env:e,inRange:!e||d<=e.max&&d>=e.min,close:!!e&&d<e.min}
 }
 const quick=()=>(f.raptor||f.lightning||f.kaan?.7:f.typhoon||f.hornet?.75:f.phantom?1.5:1)
 function seek(dt){
  if(!lock){box.hidden=true;return}
  const id=weapon(),t=lock.target,type=items[id]?.type
  if(f.onGround||f.crash||t.id&&(!rivals.pilots.includes(t)||!rivals.armed)){lost(t.id?'Hedef kayboldu':'');box.hidden=true;return}
  if(lock.ground?!['glide','drop','dart'].includes(type):type!=='air'){lock=null;box.hidden=true;return}
  const d=f.pos.distanceTo(t.pos),spec=specOf(id)
  if(!lock.ground){
   head.set(0,0,-1).applyQuaternion(f.att);const off=Math.acos(clamp(r.subVectors(t.pos,f.pos).divideScalar(d||1).dot(head),-1,1))*180/Math.PI
   const seen=off<spec.cone&&d<envelope(id,f,t).max*1.5
   lock.out=seen?0:lock.out+dt
   if(seen)lock.t=Math.min(1,lock.t+dt/((infrared(id)?1:1.6)*quick()));else if(lock.t<1)lock.t=Math.max(0,lock.t-dt)
   if(lock.t>=1&&lock.out>1.1){lost('Kilit koptu');box.hidden=true;return}
  }else lock.t=Math.min(1,lock.t+dt/.7)
  const s=state(),solid=s.locked
  if(solid&&!lock.told){lock.told=true;if(!lock.ground)say('w.lock');beep(1650,.3,.2)}
  due-=dt
  if(due<=0){if(!solid){due=.34-.24*lock.t;if(lock.out===0)beep(880+420*lock.t,.05)}else{due=s.inRange?.42:1.1;if(!lock.ground)beep(1650,s.inRange?.13:.05,.11)}}
  // the box itself
  project(t.pos);let x=(p.x+1)/2*innerWidth,y=(1-p.y)/2*innerHeight;const back=p.z>1
  if(back){x=innerWidth-x;y=innerHeight*.9}
  const side=back||x<30||y<60||x>innerWidth-30||y>innerHeight-40;x=clamp(x,30,innerWidth-30);y=clamp(y,side?Math.min(240,innerHeight*.42):60,innerHeight-40)
  box.hidden=false;box.className=(solid?'on':'seek')+(solid&&s.inRange?' go':'')+(side?' side':'')+(lock.ground?' land':'')
  const size=(solid?46:46+70*(1-lock.t));box.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';box.style.setProperty('--s',size.toFixed(0)+'px')
  set(note,(lock.ground&&!t.id?'':t.name+' · ')+near(d)+(!solid?lock.out>0?' · Burnunu hedefe çevir':' · Kilitleniyor':!s.env?' · KİLİT':s.inRange?' · MENZİLDE':s.close?' · ÇOK YAKIN':' · Menzil '+near(s.env.max)))
 }
 // --- missiles in the air ---------------------------------------------------
 function body(id){
  const g=new T.Group(),visual=display(items[id]);g.add(visual);const flame=spark(visual);g.add(flame);g.userData.flame=flame;scene.add(g);return g
 }
 function place(m){
  m.o.position.copy(m.pos);m.o.quaternion.setFromUnitVectors(head.set(0,0,-1),r.copy(m.vel).normalize())
  const cold=m.spec.cold||.32,lit=m.age>cold&&m.age<cold+(m.spec.burn||400);m.o.userData.flame.visible=lit;m.o.userData.flame.scale.setScalar((view?.w===m?.75:1.9)*(1+.2*Math.sin(m.age*61)))
  if(lit)m.trail=(m.trail||0)+m.vel.length()*m.lastDt
  if(lit&&m.spec.cold)m.o.userData.flame.scale.multiplyScalar(2.6)
  const speed=Math.max(1,m.vel.length()),gap=m.spec.cold?Math.max(5,speed*.011):Math.max(coarse?9:3.2,speed*(coarse?.016:.0065))
  // The motor lights: a flash and a ball of smoke that stays where the missile left.
  if(lit&&!m.burst){m.burst=true;const n=coarse?7:18;for(let i=0;i<n;i++){drift.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(11).addScaledVector(m.vel,.55*Math.random());p.copy(m.pos).addScaledVector(m.vel,-(3+4*Math.random())/speed);smoke.add(p,drift,{life:1.4+1.4*Math.random(),drag:2.2,fall:-.2,from:1.1,to:5.5,rgb:[.84,.84,.86],heat:1.3,cool:9,alpha:.42})}}
  while(lit&&m.trail>gap){m.trail-=gap;drift.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.4);p.copy(m.pos).addScaledVector(m.vel,-(m.trail+3)/Math.max(1,m.vel.length()));if(m.spec.cold)smoke.add(p,drift,{life:8,drag:.5,fall:-.1,from:7,to:26,rgb:[.88,.88,.9],heat:.8,cool:7,alpha:.55});else smoke.add(p,drift,{life:3+1.6*Math.random(),drag:.6,fall:-.15,from:1.8+speed*.003,to:8+4*Math.random(),rgb:[.98,.98,1],lit:.5,heat:.6,cool:60,alpha:.46})}
 }
 function fire(id,pos,vel){
  const s=state(),t=lock.target,m=launch(id,pos,vel,t)
  m.victim=t.id?t:null;m.aim=t.id||0;m.o=body(id);m.lastDt=0;mine.push(m);fx?.release();fx?.launch(0,true)
  if(rivals.armed)rivals.report('shot',[id,pos.x,pos.y,pos.z,vel.x,vel.y,vel.z,m.victim?m.victim.id:0])
  if(m.air)notify(items[id].name+' · '+t.name+' · '+near(s.range))
  return m
 }
 function incoming(id,at,vel,who,meta){
  const m=launch(id,at,vel,who);Object.assign(m,{o:body(id),lastDt:0,from:meta.from,name:meta.name,plane:meta.land||PLANE[meta.kind]||'',toMe:who===f,bot:meta.bot,aim:meta.aim,seen:false,noticed:0,said:{}});foreign.push(m);fx?.launch(at.distanceTo(cam.position))
  // The gas that throws it out of its tube.
  if(m.spec.cold)for(let i=0;i<46;i++){const a=Math.random()*6.3,v=2+13*Math.random();drift.set(Math.cos(a)*v,1+5*Math.random(),Math.sin(a)*v);p.copy(at);p.y-=6*Math.random();smoke.add(p,drift,{life:4.5+3*Math.random(),drag:1.5,fall:-.4,from:2.2,to:13,rgb:[.8,.78,.74],alpha:.5})}
  // The report took a moment to get here; let the missile make up for it.
  for(let i=0;i<30;i++)guide(m,.02,()=>-1e9)
 }
 const gone={}
 function blast(id,from,at){
  let i=-1,least=1e12;for(const [n,m] of foreign.entries())if(m.from===from&&m.id===id&&!m.over){const d=at?m.pos.distanceToSquared(at):0;if(d<least){least=d;i=n}}
  if(i<0)return
  gone[from+'/'+id]={lured:foreign[i].lured,at:f.time};scene.remove(foreign[i].o);foreign.splice(i,1)
 }
 // Why a missile that reached this aircraft did no harm, or null if it did.
 let hard=-99
 function verdict(from,id){
  const g=gone[from+'/'+id]
  if(g?.lured)return 'Füze '+(infrared(id)?'flare’e':'chaff’a')+' gitti, kurtuldun'
  if(f.time-hard<1.6&&Math.random()<breakChance(specOf(id).g||30))return 'Sert manevra · Füze ıskaladı'
  return null
 }
 // A salvo has just left this aircraft. Good timing and a hard turn make it work.
 function decoy(kind,target){
  let any=false
  for(const m of foreign){
   if(!m.toMe||m.lured||!m.air||infrared(m.id)!==(kind==='flare'))continue
   const left=m.pos.distanceTo(f.pos)/Math.max(200,m.vel.length())
   if(Math.random()<lureChance(m,left,f.nz)){m.lured=any=true;m.target=target;say('w.clear')}
  }
  return any
 }
 // The pilot I fired at got away with a decoy.
 function lured(kind,target,from){
  for(const m of foreign)if(m.bot&&m.aim===from&&infrared(m.id)===(kind==='flare')){m.lured=true;m.target=target}
  for(const m of mine)if(m.victim?.id===from&&infrared(m.id)===(kind==='flare')&&!m.lured){m.lured=true;m.target=target;notify('Füze '+(kind==='flare'?'flare’e':'chaff’a')+' gitti')}}
 const waiting=[]
 function finish(m,result){
  const hit=result==='hit'&&!m.lured
  impact({end:m.pos.clone(),id:m.id,time:f.time,duration:0});m.done=f.time;m.o.visible=false
  if(rivals.armed)rivals.report('blast',[m.id,m.pos.x,m.pos.y,m.pos.z,hit&&m.victim?m.victim.id:0])
  if(m.air&&!m.lured)hit&&m.victim?waiting.push({id:m.victim.id,name:m.victim.name,left:6,who:m.victim,was:!!m.victim.hurt}):notify('Füze ıskaladı')
 }
 function down(id){const i=waiting.findIndex(w=>w.id===id);if(i>=0)waiting.splice(i,1)}
 // --- warning ----------------------------------------------------------------
 let alarm=0
 function warn(dt){
  if(Math.abs(f.nz)>5.4)hard=f.time
  const kit=WARNER(f);let worst=null
  for(const m of foreign){
   if(!m.toMe||m.lured)continue
   const d=m.pos.distanceTo(f.pos)
   if(!m.seen){if(d<(infrared(m.id)?kit.ir:kit.radar))m.noticed+=dt;if(m.noticed>=kit.delay){m.seen=true;alarm=0}}
   if(m.seen&&(!worst||d<worst.d))worst={m,d}
  }
  f.warned=!!worst;danger.hidden=!worst;if(!worst)return
  const {m,d}=worst,left=d/Math.max(200,r.subVectors(m.vel,f.vel).length()),hour=clockOf(f,m.pos),heat=infrared(m.id)
  set(el('dangerName'),items[m.id].name+' · '+m.plane);set(el('dangerFrom'),m.name+' · saat '+hour+' · '+near(d))
  set(el('dangerDo'),(heat?'FLARE AT':'CHAFF AT')+(left<4?' · SERT '+(hour<=6&&hour!==12?'SAĞA':'SOLA'):''))
  el('dangerDot').setAttribute('transform','rotate('+(hour%12*30)+' 24 24)')
  alarm-=dt;if(alarm<=0){const fast=clamp(1-left/14);alarm=.62-.42*fast;beep(1180,.07,.2);beep(1560,.07,.2,'square',.09)}
  // Voice: what it is, then what to do about it, then which way to break.
  const talk=(key,line)=>{if(!m.said[key]&&(m.quiet||0)<=0){m.said[key]=true;m.quiet=1.15;say(line);return true}}
  m.quiet=(m.quiet||0)-dt
  talk('a','w.missile')||talk('b','w.at.'+hour)||(left<8&&talk('c',heat?'w.flare2':'w.chaff2'))||(left<4.2&&talk('d',hour<=6&&hour!==12?'w.right':'w.left'))
 }
 // --- camera on the weapon ------------------------------------------------------
 let view=null,az=0,tilt=.62,zoom=1
 const button=el('chase'),bar=el('chaseBar'),eye=V(),look=V(),along=V(0,0,-1),level=new T.Matrix4(),upward=V(0,1,0)
 let extra=()=>null // a bomb or unguided shot handled elsewhere
 const latest=()=>{const own=mine.filter(m=>!m.done);return own.at(-1)||extra()}
 function chase(on=!view){view=null;if(on&&f&&!f.onGround){const w=latest();if(w){view={w,end:0};az=0;tilt=w.o?.42:.78;zoom=1;along.copy(w.vel||f.vel).normalize()}else notify('Havada füze veya bomba yok')}}
 function film(dt){
  const w=latest(),air=!!w;button.hidden=!air&&!view||f.onGround
  set(button,view?'Kameradan çık':w?.o?'Füze kamerası':'Bomba kamerası');button.setAttribute('aria-pressed',String(!!view));bar.hidden=!view
  document.body.classList.toggle('filming',!!view)
  if(!view||f.crash){view=null;return false}
  const o=view.w,over=o.done!==undefined&&o.done!==false
  if(over){view.end+=dt;if(view.end>3.6){view=null;return false}}
  else{look.copy(o.pos);if(o.vel?.lengthSq()>1)along.lerp(r.copy(o.vel).normalize(),1-Math.exp(-dt*4)).normalize()}
  // From behind and above; after the hit it draws back to show the blast.
  const away=(over?(o.o?110:260)+(o.o?90:220)*clamp(view.end/2.5):o.o?11:17)*zoom,yaw=Math.atan2(along.x,-along.z)+az
  eye.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(away).add(look)
  eye.y=Math.max(eye.y,f.surface(eye.x,eye.z)+2)
  cam.position.copy(eye);cam.quaternion.setFromRotationMatrix(level.lookAt(eye,look,upward));cam.fov=52;cam.near=.4;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const goal=o.target?o.pos.distanceTo(o.target.pos):0
  const slim=innerWidth<620||innerHeight<520;set(el('chaseText'),over?'İsabet noktası':slim?items[o.id].name.split(' ')[0]+(goal?' · '+near(goal):''):items[o.id].name+(goal?' · Hedefe '+near(goal):'')+(o.speed?' · '+Math.round(o.speed*3.6)+' km/sa':''))
  return true
 }
 button.onclick=()=>chase();el('chasePlus').onclick=()=>closer(-420);el('chaseMinus').onclick=()=>closer(420)
 const closer=d=>zoom=clamp(zoom*Math.exp(d*.001),.3,22)
 // --- per frame -------------------------------------------------------------------
 const ghost={pos:V(),vel:V()}
 function fly(dt,light=1){
  const n=Math.max(1,Math.ceil(dt/.017)),h=dt/n
  for(const [list,own] of [[mine,true],[foreign,false]])for(let i=list.length-1;i>=0;i--){
   const m=list[i]
   if(m.done!==undefined){if(f.time-m.done>4){scene.remove(m.o);list.splice(i,1)}continue}
   if(m.over){m.over-=dt;if(m.over<=0){scene.remove(m.o);list.splice(i,1)}continue}
   let result=null;m.lastDt=dt
   // On a slow device a frame holds many steps: the target moves through them too.
   ghost.vel.copy(m.target.vel)
   for(let k=0;k<n&&!result;k++){ghost.pos.copy(m.target.pos).addScaledVector(ghost.vel,-h*(n-k));result=guide(m,h,f.surface,ghost)}
   place(m)
   if(result){if(own)finish(m,result);else if(m.bot)rivals.speak({id:m.from,name:m.name},'blast',[m.id,m.pos.x,m.pos.y,m.pos.z,result==='hit'&&!m.lured?m.aim:0]);else{m.over=result==='hit'?3:.2;m.o.visible=false}} // the shooter's report settles it
  }
  for(let i=waiting.length-1;i>=0;i--){const w=waiting[i];w.left-=dt
   if(!w.was&&w.who.hurt){notify(w.name+' yara aldı · Duman çıkarıyor');waiting.splice(i,1)}else if(w.left<=0){if(!w.was)notify(w.name+' füzeden kurtuldu');waiting.splice(i,1)}}
  smoke.update(dt,light)
 }
 function update(dt){warn(dt);const filming=film(dt);seek(dt);return filming}
 function reset(){for(const m of [...mine,...foreign])scene.remove(m.o);mine.length=foreign.length=waiting.length=0;lock=view=null;document.body.classList.remove('filming');box.hidden=danger.hidden=bar.hidden=button.hidden=true}
 return {fly,update,tap,state,fire,incoming,blast,verdict,decoy,lured,down,reset,chase,closer,orbit(dx,dy){az-=dx*.006;tilt=clamp(tilt+dy*.005,-.3,1.5)},
  lockNearest(){let o=nearest();const land=(!o||['glide','drop','dart'].includes(items[weapon()]?.type))&&rivals.pilots.filter(p=>p.site&&p.foe&&p.pos.distanceTo(f.pos)<60000).sort((a,b)=>a.pos.distanceTo(f.pos)-b.pos.distanceTo(f.pos));if(land?.length)o=land.find(p=>p!==lock?.target)||land[0];if(o)onPilot(o);else notify('Önünde hedef yok');return !!o},
  get weapon(){return items[weapon()]?.type||''},get target(){return lock},get ground(){return lock?.ground&&lock.t>=1?lock.target.pos:null},get filming(){return !!view},set extra(fn){extra=fn},
  get threats(){return foreign.filter(m=>m.toMe&&m.seen&&!m.lured&&!m.over).map(m=>({id:m,pos:m.pos,vel:m.vel,name:items[m.id].name,plane:m.plane,by:m.name}))},get own(){return mine},get all(){return [...mine,...foreign].filter(m=>m.pos&&!m.over)},
  // Missiles on their way to one pilot, for those the computer flies.
  to:id=>[...mine,...foreign].filter(m=>m.aim===id&&m.done===undefined&&!m.over&&!m.lured)}
}
