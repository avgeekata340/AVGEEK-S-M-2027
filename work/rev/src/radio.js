import clips from './telsiz.json'
import {controller} from './traffic-control.js'

export function radio(profile,engine,source,el,prefs){
 const box=el('comms'),tag=el('speaker'),copy=el('words')
 const registration=profile.registration
 const digits=registration.replace(/[^0-9]/g,'')
 const file=fetch(source).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 let buffer=null,amp=null,decoding=false,current=null,queue=[],sources=[]
 let lock=false,last=-1,remaining=0,waitUntil=0
 function decode(){
  const ctx=engine.context
  if(!ctx||decoding)return
  decoding=true;waitUntil=performance.now()+2800
  amp=ctx.createGain();amp.connect(ctx.destination)
  file.then(bytes=>bytes&&ctx.decodeAudioData(bytes)).then(data=>{buffer=data})
   .catch(()=>{box.dataset.silent='true'})
 }
 function stop(){
  for(const src of sources){try{src.stop()}catch{}src.disconnect()}
  sources=[];current=null;box.hidden=true;engine.talking=false;remaining=0
 }
 function transmit(stage,r,lines,clear){
  if(clear){
   queue=[]
   if(stage!=='airborne'&&!(stage==='final'&&current?.stage==='inbound'))stop()
  }
  for(const line of lines){
   const [role,...tokens]=line.split(' '),pilot=role==='p',prefix=pilot?'pilot_':'kule_'
   const sounds=[],text=[]
   for(const token of tokens){
    const name=token==='tower'?r.code.toLowerCase():token==='runway'?r.number:token
    if(token==='id'){
     if(registration==='88-0021')sounds.push(clips[prefix+'id'])
     else for(const n of digits)sounds.push(clips[prefix+'d'+n])
     text.push(registration)
    }else{
     const c=clips[prefix+name]
     if(!c)continue
     sounds.push(c)
     text.push(token==='tower'?r.name+' Kule':token==='runway'?'pist '+r.number:c[2].replace(/\.$/,''))
    }
   }
   const body=text.map((v,i)=>{
    if(tokens[i]==='tower'||tokens[i]==='id')return v
    return v[0][i?'toLocaleLowerCase':'toLocaleUpperCase']('tr-TR')+v.slice(1)
   }).join(', ')+'.'
   queue.push({stage,who:pilot?'PİLOT':r.name.toLocaleUpperCase('tr-TR')+' KULE',pilot,body,sounds})
  }
 }
 const logic=controller(transmit)
 function play(item){
  current=item;box.hidden=false
  tag.textContent=item.who;copy.textContent=item.body;box.classList.toggle('pilot',item.pilot)
  const ctx=engine.context
  const startAt=ctx?.currentTime||0
  let delay=.025
  for(const [start,duration] of item.sounds){
   if(ctx&&buffer){
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.connect(amp);src.start(startAt+delay,start,duration)
    sources.push(src)
   }
   delay+=duration+.016
  }
  remaining=delay+.36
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
   if(!buffer&&decoding&&performance.now()<waitUntil)return
   play(queue.shift())
  }
  if(amp)amp.gain.setTargetAtTime(engine.muted?0:prefs.radio,engine.context.currentTime,.012)
  engine.talking=!!(current&&buffer&&prefs.radio>0&&!engine.muted)
 }
 function pause(){
  if(current&&remaining>.8)queue.unshift(current)
  stop();lock=true
 }
 function resume(){decode();last=performance.now()/1000;lock=false}
 function reset(f,restored=false){stop();queue=[];logic.reset(f,restored);last=-1}
 return {reset,tick,pause,resume}
}
