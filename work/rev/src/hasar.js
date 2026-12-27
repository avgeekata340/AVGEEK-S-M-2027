// Battle damage. A hit no longer ends the flight by itself: it takes something
// away, and what is left may still be enough to fly home.
import {items,gun} from './stores.js'
import {radarGuided} from './tedbir.js'
import {clamp} from './geo.js'
export const twinOf=f=>!!(f.phantom||f.raptor||f.typhoon)
export const fresh=()=>({hp:1,engine:0,side:0,fire:0,wing:0,control:0,leak:0,calm:0,rest:0})
// How much one hit takes: [least, most].
const power=id=>id===gun?[.13,.21]:items[id]?.type==='air'?radarGuided(items[id].name)?[.74,1.3]:[.55,1.08]:[1.4,2]
export function strike(h,id,twin,rand=Math.random){
 const [a,b]=power(id),d=a+(b-a)*rand(),said=[],p=id===gun?.42:1
 h.hp-=d;if(h.hp<=0)return said
 const roll=rand(),side=rand()<.5?-1:1
 if(roll<.45*p){
  if(!h.engine){h.engine=1;h.side=side;said.push(twin?(side<0?'Sol':'Sağ')+' motor vuruldu':'Motor hasarlı')}
  if(rand()<.7&&!h.fire){h.fire=1;h.calm=0;said.push('YANGIN · Gazı kıs')}
 }else if(roll<.72*p){h.wing=clamp(h.wing+side*(.45+.35*rand()),-1,1);said.push((side<0?'Sol':'Sağ')+' kanat hasarlı')}
 else if(roll<.9*p){h.control=clamp(h.control+.5+.3*rand());said.push('Kumanda ağırlaştı')}
 else if(roll<p){h.leak=clamp(h.leak+.6);said.push('Yakıt sızıyor')}
 return said
}
// How the aircraft flies with it. Everything is 1 or 0 for a sound aircraft.
export function handling(f){
 const h=f.harm;if(!h)return null
 return {thrust:1-h.engine*(twinOf(f)?.5:.52),burner:h.engine&&!twinOf(f)?0:1,agile:1-.42*h.control-.2*Math.abs(h.wing),g:1-.4*Math.abs(h.wing)-.15*h.control,bank:h.wing*.2,yaw:h.engine&&twinOf(f)?h.side*.16*clamp(f.spool):0}
}
// Fire eats the aircraft until the throttle has been back for a while; on the
// ground at rest the crew puts everything right.
export function progress(f,dt){
 const h=f.harm;if(!h)return ''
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
 if(Math.abs(h.wing)>.2)list.push((h.wing<0?'SOL':'SAĞ')+' KANAT');if(h.control>.2)list.push('KUMANDA AĞIR');if(h.leak)list.push('YAKIT SIZIYOR')
 return {percent:Math.max(1,Math.round(h.hp*100)),list,fire:!!h.fire}
}
// For the others in the sky: 32 trailing smoke, 64 on fire.
export const flags=h=>h?(h.hp<.92?32:0)|(h.fire?64:0):0
