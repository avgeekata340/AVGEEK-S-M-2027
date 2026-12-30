// Battle damage. A hit no longer ends the flight by itself: it takes something
// away, and what is left may still be enough to fly home.
import {items,gun} from './stores.js'
import {radarGuided} from './tedbir.js'
import {clamp} from './geo.js'
export const twinOf=f=>!!(f.phantom||f.raptor||f.typhoon||f.heavy||f.hornet||f.kaan)
export const fresh=()=>({hp:1,engine:0,side:0,fire:0,wing:0,control:0,leak:0,torn:0,hyd:0,press:1,calm:0,rest:0})
// How much one hit takes: [least, most].
const power=id=>id===gun?[.13,.21]:items[id]?.type==='air'?radarGuided(items[id].name)?[.74,1.3]:[.55,1.08]:[1.4,2]
// `at`: where the warhead went off, seen from the aircraft (x right, y up, z back).
// What lies nearest suffers, and a burst a few metres off takes less.
export function strike(h,id,twin,rand=Math.random,at=null){
 const [a,b]=power(id),off=at?Math.hypot(...at):0,d=(a+(b-a)*rand())*(at&&id!==gun?clamp(1.1-off*.035,.62,1.05):1),said=[],p=id===gun?.42:1
 h.hp-=d;if(h.hp<=0)return said
 const side=at&&Math.abs(at[0])>.4?Math.sign(at[0]):rand()<.5?-1:1
 let roll=rand()
 if(at&&id!==gun){
  const [x,y,z]=at.map(v=>v/Math.max(1,off)),w=[.16+1.1*Math.max(0,z),.14+1.9*Math.abs(x)**1.5,.12+.9*Math.max(0,-z),.1+.6*Math.max(0,-y)],sum=w[0]+w[1]+w[2]+w[3]
  let q=roll*sum,k=0;while(k<3&&q>w[k])q-=w[k++];roll=[0,.45,.72,.9][k]+.01
 }
 if(roll<.45*p){
  if(!h.engine){h.engine=1;h.side=side;said.push(twin?(side<0?'Sol':'Sağ')+' motor vuruldu':'Motor hasarlı')}
  if(rand()<.7&&!h.fire){h.fire=1;h.calm=0;said.push('YANGIN · Gazı kıs')}
 }else if(roll<.72*p){h.wing=clamp(h.wing+side*(.45+.35*rand()),-1,1);
  const name=side<0?'Sol':'Sağ'
  if(id!==gun&&!h.torn&&h.wing*side>.5){h.torn=side;said.push(name+' kanadın ucu koptu')}else said.push(name+' kanat hasarlı')
  // The lines to the ailerons run through the wing.
  if(id!==gun&&!h.hyd&&(h.torn||rand()<.5)){h.hyd=1;said.push('Hidrolik arızası')}
 }
 else if(roll<.9*p){if(id!==gun&&!h.hyd&&rand()<.6){h.hyd=1;said.push('Hidrolik arızası')}h.control=clamp(h.control+.5+.3*rand());said.push('Kumanda ağırlaştı')}
 else if(roll<p){h.leak=clamp(h.leak+.6);said.push('Yakıt sızıyor')}
 return said
}
// How the aircraft flies with it. Everything is 1 or 0 for a sound aircraft.
export function handling(f){
 const h=f.harm;if(!h)return null
 return {thrust:1-h.engine*(f.tanker?.25:twinOf(f)?.5:.52),burner:h.engine&&!twinOf(f)?0:1,agile:Math.max(.34,1-.42*h.control-.2*Math.abs(h.wing)-.42*(1-h.press)),g:1-.4*Math.abs(h.wing)-.15*h.control,bank:(h.wing*.2+h.torn*.1)*(.08+1.1*(h.skew||0)),shake:Math.abs(h.torn)*(h.skew||0),slow:h.hyd?.3+.7*h.press:1,yaw:h.torn*.08*(.08+1.1*(h.skew||0))+(h.engine&&twinOf(f)?h.side*(f.heavy?.1:.16)*clamp(f.spool):0)}
}
// Fire eats the aircraft until the throttle has been back for a while; on the
// ground at rest the crew puts everything right.
export function progress(f,dt){
 const h=f.harm;if(!h)return ''
 // The pressure bleeds away; what stays comes from the emergency pump.
 if(h.hyd)h.press=Math.max(.2,h.press-dt/55)
 // A torn wing is still well balanced at first; the open edge peels further and
 // the aircraft pulls to that side more and more.
 if(h.torn||h.wing)h.skew=Math.min(1,(h.skew||0)+dt/45)
 if(h.fire){
  h.hp-=dt*(.008+.01*f.spool);h.calm=f.power<.42?h.calm+dt:Math.max(0,h.calm-dt*2)
  if(h.calm>6){h.fire=0;return 'Yangın söndü'}
  if(h.hp<=0)return 'yandi'
 }
 if(f.onGround&&f.speed<.6){h.rest+=dt;if(h.rest>4){f.harm=null;return 'Uçak onarıldı'}}else h.rest=0
 return ''
}
export function summary(f){
 const h=f.harm;if(!h)return null
 const list=[];if(h.fire)list.push('YANGIN · GAZI KIS');if(h.engine)list.push(twinOf(f)?(h.side<0?'SOL':'SAĞ')+' MOTOR YOK':'MOTOR ZAYIF')
 if(h.torn)list.push((h.torn<0?'SOL':'SAĞ')+' KANAT UCU YOK');else if(Math.abs(h.wing)>.2)list.push((h.wing<0?'SOL':'SAĞ')+' KANAT');if(h.hyd)list.push('HİDROLİK %'+Math.round(h.press*100));if(h.control>.2)list.push('KUMANDA AĞIR');if(h.leak)list.push('YAKIT SIZIYOR')
 return {percent:Math.max(1,Math.round(h.hp*100)),list,fire:!!h.fire}
}
// For the others in the sky: 32 trailing smoke, 64 on fire.
export const flags=h=>h?(h.hp<.92?32:0)|(h.fire?64:0):0
