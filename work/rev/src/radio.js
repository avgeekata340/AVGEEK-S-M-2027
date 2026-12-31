import clips from './telsiz.json'
import {controller,station} from './traffic-control.js'
import {decode,resolve} from './voice.js'
const RATE=11025
// Every tower and sector has its own voice from the same two speakers.
const pitch={LTAG:1,LTAF:1.06,LTDB:.955,LTFG:1.04,LTAN:.975,adana:1,konya:.95,antalya:1.05,ankara:.98}
const voiceOf=u=>pitch[u]??[1,1.05,.96,1.03,.98][(u.charCodeAt(u.length-1)+u.charCodeAt(u.length-2||0))%5]
// Who is speaking, in the order of the aircraft: key of the recordings and the name on screen.
export const CALLSIGNS=[['solo','SOLOTÜRK 21'],['fantom','FANTOM 303'],['raptor','RAPTOR 191'],['typhoon','TAYFUN 47'],['lightning','ŞİMŞEK 242'],['asena','ASENA 01'],['baris','BARIŞ 01'],['hornet','HORNET 105'],['kaan','MMU KAAN'],['turkish','TURKISH 1923'],['turkish','TURKISH 1923']]
export const unitName=u=>station(u).name
export const unitFrequency=u=>{const f=station(u).f;return f+'0'.repeat(3-f.split('.')[1].length)}
export function radio(profile,engine,source,el,prefs){
 const box=el('comms'),tag=el('speaker'),copy=el('words'),dial=el('dial')
 const [callsign,title]=CALLSIGNS[profile.kind]
 const file=fetch(source).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&new Uint8Array(b)).catch(()=>null)
 let bytes=null,amp=null,decoding=false,current=null,queue=[],crew=null,sources=[],inside=[]
 let lock=false,last=-1,remaining=0,waitUntil=0,tuned='',cache=new Map()
 function load(){
  const ctx=engine.context
  if(!ctx||decoding)return
  decoding=true;waitUntil=performance.now()+2800
  amp=ctx.createGain();amp.connect(ctx.destination)
  file.then(data=>{bytes=data;if(!data)box.dataset.silent='true'})
 }
 function sound(key){
  let b=cache.get(key)
  if(!b){b=engine.context.createBuffer(1,clips[key][1],RATE);decode(bytes,clips[key],b.getChannelData(0));cache.set(key,b)}
  return b
 }
 const quiet=list=>{for(const s of list.splice(0)){try{s.stop()}catch{}s.disconnect()}}
 function stop(){quiet(sources);current=null;box.hidden=true;engine.talking=false;remaining=0}
 function show(u){tuned=u;dial.textContent=unitName(u)+' · '+unitFrequency(u);dial.hidden=false}
 function transmit(stage,r,lines,clear,first){
  if(stage==='crew'){
   if(first||!inside.length)speak(lines[0].slice(2).split(' '),r)
   return
  }
  if(clear){
   // A frequency change that was already agreed still takes effect.
   const change=queue.filter(q=>q.tune).at(-1)
   queue=[]
   if(change)show(change.tune)
   if(stage!=='airborne'&&!(stage==='final'&&current?.stage==='inbound'))stop()
  }
  let unit=tuned
  for(const line of lines){
   const [role,...tokens]=line.split(' ')
   if(role==='tune'){queue.push({stage,tune:tokens[0]});unit=tokens[0];continue}
   const keys=tokens.map(t=>resolve(t,role,r,callsign)).filter(k=>clips[k]),pilot=role==='p'
   const body=keys.map(k=>clips[k][2]).join(' ').replace(/[,.]$/,'')+'.'
   queue.push({stage,pilot,keys,body:body[0].toLocaleUpperCase('tr-TR')+body.slice(1)})
  }
 }
 const logic=controller(transmit)
 function chain(keys,at,rate,list,gain){
  const ctx=engine.context
  for(const key of keys){
   const src=ctx.createBufferSource(),b=sound(key)
   src.buffer=b;src.playbackRate.value=rate;src.connect(gain);src.start(at);list.push(src)
   at+=b.duration/rate-.03
  }
  return at
 }
 // Selector click and squelch tail around each transmission.
 function burst(at,length,level,tone){
  const ctx=engine.context,b=ctx.createBuffer(1,Math.ceil(length*RATE),RATE),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*level*(tone?Math.exp(-i/60):1-i/d.length)
  const src=ctx.createBufferSource();src.buffer=b;src.connect(amp);src.start(at);sources.push(src)
 }
 function speak(tokens,r){
  const ctx=engine.context
  if(!ctx||!bytes||lock)return
  quiet(inside);crew=ctx.currentTime
  chain(tokens.map(t=>resolve(t,'c',r,callsign)).filter(k=>clips[k]),ctx.currentTime+.02,1,inside,amp)
  const own=inside
  if(own.length)own.at(-1).onended=()=>{if(inside===own)inside=[]}
 }
 function play(item){
  const ctx=engine.context
  if(item.tune){
   show(item.tune);dial.classList.remove('turn');void dial.offsetWidth;dial.classList.add('turn')
   if(ctx&&bytes)for(const t of [.05,.17,.3])burst(ctx.currentTime+t,.03,.5,true)
   current=item;remaining=.75;return
  }
  current=item;box.hidden=false
  tag.textContent=item.pilot?title:unitName(tuned).toLocaleUpperCase('tr-TR')
  copy.textContent=item.body;box.classList.toggle('pilot',item.pilot)
  let length=item.body.length*.062
  if(ctx&&bytes){
   const at=ctx.currentTime+.03
   burst(at,.05,.12)
   const end=chain(item.keys,at+.05,item.pilot?1:voiceOf(tuned),sources,amp)
   burst(end+.02,.11,.16);length=end-ctx.currentTime+.13
  }
  remaining=length+(item.pilot?.5:.34)
 }
 function tick(f){
  if(lock)return
  const now=performance.now()/1000
  if(f.crash){pause();return}
  if(current)remaining-=Math.max(0,now-last)
  last=now
  if(current&&remaining<=0)stop()
  logic.update(f)
  if(!current&&queue.length){
   if(!bytes&&decoding&&performance.now()<waitUntil)return
   play(queue.shift())
  }
  if(amp)amp.gain.setTargetAtTime(engine.muted?0:prefs.radio,engine.context.currentTime,.012)
  engine.talking=!!((current||inside.length)&&bytes&&prefs.radio>0&&!engine.muted)
 }
 function pause(){
  if(current&&remaining>.8)queue.unshift(current)
  stop();quiet(inside);inside=[];lock=true
 }
 function resume(){load();last=performance.now()/1000;lock=false}
 function reset(f,restored=false){
  stop();quiet(inside);inside=[];queue=[];logic.reset(f,restored);last=-1
  dial.hidden=!!f.training;if(!f.training)show(logic.unit)
 }
 // Short calls from the cockpit: countermeasures, weapons, warnings.
 function call(key){load();speak([key],null)}
 return {reset,tick,pause,resume,call}
}
