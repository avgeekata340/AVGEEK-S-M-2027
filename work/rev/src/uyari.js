// What the aircraft says to its pilot, as in a real cockpit, and the mark for
// each landing. The voice clips are made by betty.py.
import {clamp} from './geo.js'
import {localPoint} from './airports.js'
// Seconds a warning waits before it is said again; 0 = said once.
const AGAIN={pull:1.5,sink:2.6,speed:4.5,gear:7,fire:9,bank:6}
// The mark for a landing: softness, place on the runway, wings level, bounces.
export function landing(f){
 const l=f.landing;if(!l)return null
 if(l.sea)return aboard(l,f)
 const soft=clamp((l.rate-1.9)*13,0,45),side=clamp((Math.abs(l.cross)-1.5)*2.2,0,20),tilt=clamp((Math.abs(l.roll)*57.3-2)*2,0,10),jump=Math.min(24,l.bounces*12)
 const place=l.vtol?0:l.along<90?clamp((90-l.along)*.25,0,15):clamp((l.along-650)*.022,0,20),wheels=l.harm?6:0
 const mark=Math.max(5,Math.round(100-soft-side-tilt-jump-place-wheels))
 const words=[l.rate<1.2?'pamuk gibi':l.rate<2.2?'yumuşak':l.rate<3.8?'biraz sert':'sert']
 if(jump)words.push(l.bounces>1?l.bounces+' kez sekti':'bir kez sekti')
 words.push(Math.abs(l.cross)<2.5?'tam ortada':'orta çizginin '+Math.round(Math.abs(l.cross))+' m '+(l.cross>0?'sağında':'solunda'))
 if(!l.vtol)words.push(l.along<90?'pist başına çok yakın':l.along>1000?'geç teker koydun':'doğru yerde')
 return {mark,name:mark>=95?'Kusursuz':mark>=85?'Çok iyi':mark>=70?'İyi':mark>=50?'Orta':'Zayıf',why:words.join(', ')}
}
// On the ship the wire decides: the third is the one to catch.
function aboard(l,f){
 const wire=f.wire,soft=clamp((l.rate-4)*9,0,30),side=clamp((Math.abs(l.cross)-1)*3,0,24),tilt=clamp((Math.abs(l.roll)*57.3-2)*2,0,10)
 const mark=Math.max(5,Math.round(100-soft-side-tilt-Math.min(24,l.bounces*12)-(l.vtol?0:wire===null?25:[14,5,0,8][wire])-(l.harm?6:0)))
 const words=[l.vtol?'dikey iniş':wire===null?'halat kaçtı':(wire+1)+'. halat',Math.abs(l.cross)<1.5?'tam ortada':'çizginin '+Math.round(Math.abs(l.cross))+' m '+(l.cross>0?'sağında':'solunda'),l.rate<2.5?'yumuşak':l.rate<5?'tam gemi inişi':'sert']
 return {mark,name:mark>=95?'Kusursuz':mark>=85?'Çok iyi':mark>=70?'İyi':mark>=50?'Orta':'Zayıf',why:words.join(', ')}
}
export function cockpit({f,el,comms,notify}){
 const sign=el('uyari');let last={},low=false,bingo=0,hurt=0,touched=0,air=0,shown='',hold=0,probe=0,danger=false
 function reset(){last={};low=false;bingo=hurt=touched=air=hold=0;danger=false;f.landing=null;put('')}
 function put(t){if(t!==shown){shown=t;sign.textContent=t;sign.hidden=!t}}
 function say(key,force){
  const t=f.time;if(!force&&last[key]!==undefined&&t-last[key]<(AGAIN[key]||1e9))return false
  last[key]=t;comms.call('b.'+key);return true
 }
 // Would a firm pull still miss the ground? Looks along the flight path.
 function closing(){
  const v=f.vel.length();if(v<45||f.vtol)return false
  const landing=f.gearDown&&f.ias<125&&f.vel.y>-11;if(landing)return false
  const here=f.pos.y-f.agl,dive=Math.max(0,-f.vel.y)/v
  const need=1.15+v*Math.asin(clamp(dive))/56 // reaction, then the time to level out
  for(const k of [.4,.7,1]){const t=need*k;if(f.pos.y+f.vel.y*t*(k<1?1:.62)-f.surface(f.pos.x+f.vel.x*t,f.pos.z+f.vel.z*t)<9&&f.vel.y<-4)return true}
  // Rising ground ahead.
  const t=3.1,ahead=f.surface(f.pos.x+f.vel.x*t,f.pos.z+f.vel.z*t);return ahead-here>45&&f.pos.y+f.vel.y*t<ahead+4
 }
 function touch(){
  const hit=f.touchdown;if(!hit||f.crash)return
  if(f.landing&&f.time-f.landing.at<9){f.landing.bounces++;f.landing.rate=Math.max(f.landing.rate,f.impact);f.landing.told=false;return}
  const p=localPoint(hit,f.touchPoint)
  f.landing={sea:!!hit.sea,at:f.time,rate:f.impact,cross:p.cross,along:p.along+hit.length/2,roll:f.roll,bounces:0,vtol:!!f.lightning&&f.touchSpeed<60,harm:!!f.harm,told:false}
 }
 function update(dt){
  if(f.crash){put('');return}
  if(f.contactId!==touched){if(f.contactId>touched)touch();touched=f.contactId}
  if(f.landing&&!f.landing.told&&f.onGround&&f.time-f.landing.at>2.2){f.landing.told=true;const g=landing(f);notify('İniş notu '+g.mark+' · '+g.name+' · '+g.why)}
  if(f.onGround){low=false;air=0;danger=false;put('');return}
  air+=dt;if(air<3)return
  // --- ground
  probe-=dt;if(probe<=0){probe=.1;danger=closing()}
  if(danger){hold=.7;say('pull')}else hold=Math.max(0,hold-dt)
  if(f.agl>290)low=true
  else if(low&&f.agl<152&&f.vel.y<-2&&!f.gearDown&&!danger){low=false;say('altitude',true)}
  if(!danger){
   if(f.gearDown&&!f.vtol&&f.agl<140&&f.vel.y<-6.3)say('sink')
   else if(!f.gearDown&&!f.vtol&&f.agl<330&&f.ias<98&&f.vel.y<-1&&f.power<.55)say('gear')
   else if(f.stall>.3&&!f.vtol)say('speed')
   else if(f.gearDown&&f.agl<120&&Math.abs(f.roll)>.62&&!f.vtol)say('bank')
  }
  // --- fuel
  if(f.burns){const left=f.fuel/f.fuelMax,n=left<.1?2:left<.25?1:0;if(n>bingo)say(n===2?'fuel':'bingo',true);bingo=n}
  // --- damage
  const h=f.harm;if(!h)hurt=0;else{
   const n=(h.fire?8:0)+(h.engine?4:0)+(h.control>.2||h.hyd?2:0)+1,more=n&~hurt
   if(h.fire)say('fire',!!(more&8));else if(more)say(more&4?'warning':more&2?'hyd':'caution',true)
   hurt=n
  }
  put(hold>0?'PULL UP':f.stall>.3&&!f.vtol?'HIZ DÜŞÜK · BURNU İNDİR':'')
 }
 return {update,reset,say,get danger(){return danger}}
}
