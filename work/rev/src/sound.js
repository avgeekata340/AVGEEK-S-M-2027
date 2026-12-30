import {clamp} from './geo.js'
// All sound is synthesised. Jet broadband roar, two spool harmonics and
// airflow have independent envelopes. No external recording or autoplay.
export function engineSound(prefs={motor:1,wind:1},twin=false,fan=false){
 let second,secondWhine
 let ctx,master,noise,hit,rumble,low,air,flame,bearing,turbine,whine,tyres,hiss,patter,lastTouch=0,muted=false
 function start(){
  if(ctx){ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return
  ctx=new AudioContext()
  master=ctx.createGain();master.gain.value=0
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-12;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.21
  master.connect(comp);comp.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  let data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  function source(kind,f,q=1){
   let osc=kind==='noise'?ctx.createBufferSource():ctx.createOscillator()
   const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   if(kind==='noise'){osc.buffer=noise;osc.loop=true;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q}
   else{osc.type=kind;osc.frequency.value=f;filter.type='lowpass';filter.frequency.value=6600}
   gain.gain.value=0
   osc.connect(filter);filter.connect(gain);gain.connect(master)
   osc.start(0,Math.random()*2.65)
   return (v,p)=>{
    const at=ctx.currentTime
    gain.gain.setTargetAtTime(v*(f===1900||f===3600||f===2600?prefs.wind:f===80?1:prefs.motor),at,.065)
    ;(kind==='noise'?filter:osc).frequency.setTargetAtTime(Math.max(8,p),at,.072)
   }
  }
  rumble=source('noise',120,.5);low=source('noise',43,.93);air=source('noise',1900,.53)
  flame=source('noise',312,.31);bearing=source('sine',100);turbine=source('sine',670);whine=source('sine',1421);tyres=source('noise',80,.45);hiss=source('noise',3600,1.3);patter=source('noise',2600,.42)
  if(twin){second=source('noise',227,.84);secondWhine=source('triangle',642)}
  hit=()=>{
   for(let [q,f,time,amp] of [[.4,76,.6,2.7],[2.6,1320,.32,.66],[.8,376,.15,1.14]]){
    const pulse=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    pulse.buffer=noise;filter.type='bandpass';filter.Q.value=q
    let at=ctx.currentTime
    filter.frequency.setValueAtTime(f,at);filter.frequency.exponentialRampToValueAtTime(f*.55,at+time)
    gain.gain.setValueAtTime(amp,at);gain.gain.exponentialRampToValueAtTime(.0001,at+time)
    pulse.connect(filter);filter.connect(gain);gain.connect(master)
    pulse.start();pulse.stop(at+time+.04)
   }
  }
 }
 // The pilot's breath in the mask: short strained pulls while the aircraft turns
 // hard, a few deep ones afterwards.
 let effort=0,due=0,out=false
 function puff(f,to,time,amp,q){
  const s=ctx.createBufferSource(),w=ctx.createBiquadFilter(),m=ctx.createBiquadFilter(),g=ctx.createGain(),at=ctx.currentTime+.01
  s.buffer=noise;s.loop=true;w.type='bandpass';w.Q.value=q;w.frequency.setValueAtTime(f,at);w.frequency.linearRampToValueAtTime(to,at+time)
  m.type='peaking';m.frequency.value=2350;m.Q.value=2.4;m.gain.value=9
  g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(amp,at+time*.3);g.gain.setValueAtTime(amp,at+time*.62);g.gain.linearRampToValueAtTime(.0001,at+time)
  s.connect(w);w.connect(m);m.connect(g);g.connect(master);s.start(at,Math.random()*3);s.stop(at+time+.05)
 }
 function breathe(f,mode){
  const now=ctx.currentTime,load=f.onGround?0:clamp((Math.abs(f.nz-1)-3.6)/3.4),dt=Math.min(.1,Math.max(0,now-(breathe.at||now)));breathe.at=now
  effort+=(load-effort)*(1-Math.exp(-dt*(load>effort?1.3:.22)))
  if(effort<.14||muted||now<due||mode===2)return
  const hard=load>.25,level=(mode===1?.5:.24)*(.45+.55*effort)
  if(out){puff(hard?1250:980,hard?820:560,hard?.42:.8,level*.9,.9);due=now+(hard?1.25:1.35);out=false}
  else{puff(hard?1500:1150,hard?2350:1750,hard?.3:.62,level,1.25);due=now+(hard?.62:.8);out=true}
 }
 function quiet(){if(ctx)master.gain.setTargetAtTime(0,ctx.currentTime,.026)}
 function update(f,mode,range,toward){
  if(!ctx)return
  const c=mode===1,ext=mode===2,vol=ext?clamp(150/Math.max(45,range),.008,1.4):1
  const dop=ext?clamp(341/(341-toward),.58,1.64):1
  const spool=f.spool/.8,burn=f.burner,wind=clamp(f.ias/290),flow=.032+spool*.33
  const trem=1+.046*Math.sin(f.time*15)+burn*.089*Math.cos(f.time*41)
  master.gain.setTargetAtTime(muted?0:vol*(controls.talking?.27:.64),ctx.currentTime,.039)
  if(twin){
   second((c?.28:.62)*spool*trem,(64+spool*117)*dop)
   secondWhine((c?.009:.021)*spool,(319+spool*501+Math.sin(f.time*3)*3)*dop)
  }
  rumble((c?.48:1)*(.052+spool*.62+burn*.71)*trem,(101+spool*130)*dop*(twin?.78:1))
  low((c?.6:1)*(.125+flow+burn*.96)*trem,(49+spool*34)*dop)
  air((c?.13:.19)*wind**1.5,(610+wind*1330)*dop)
  flame((c?.18:.56)*burn**.8*trem,(307+burn*195)*dop)
  if(fan){
   // Four large fans: a deep roar, the blade tone above it, and a buzz near full power.
   turbine((c?.008:.02)*(.4+spool),(300+620*spool)*dop);whine((c?.003:.0085)*(.5+spool),(1350+2050*spool+4*Math.sin(f.time*2.3))*dop);bearing(.014*clamp((spool-.55)*2.6)+.004,(92+61*spool)*dop)
  }else{bearing(.011+.029*spool,(73+89*spool)*dop);turbine((c?.004:.011)*(1+spool),(407+468*spool)*dop)
  whine(.0036*(1+spool)*(.6+Math.cos(f.time*3)*.13),(1195+spool*689)*dop)}
  tyres(f.onGround?.38*clamp(f.speed/65):0,54+Math.min(f.speed,120))
  hiss((c?.024:.098)*(.34+spool+burn)+f.chute*.15,2570*dop)
  patter((c?.16:.085)*(f.rain||0)*(1+.5*wind),2500+500*Math.sin(f.time*.7))
  if(f.contactId>lastTouch)hit()
  lastTouch=f.contactId;breathe(f,mode)
 }
 // Thunder: a sharp crack when close, a long roll when far away.
 function thunder(d){
  if(!ctx||muted)return
  const near=clamp(1-d/9000),out=.5*(1-d/30000)**2+.12
  for(const [f,q,delay,time,amp] of [[900,.5,0,.35,near*near*1.6],[160,.5,.03,1.3,.5+near],[70,.6,.2,3.6,1.3],[46,.8,.9,5.2,1.1],[95,.7,1.7,3.2,.55]]){
   const s=ctx.createBufferSource(),w=ctx.createBiquadFilter(),g=ctx.createGain(),at=ctx.currentTime+delay*(1.4-near)
   s.buffer=noise;s.loop=true;w.type='bandpass';w.Q.value=q;w.frequency.setValueAtTime(f,at);w.frequency.exponentialRampToValueAtTime(f*.5,at+time)
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp*out),at+.05+.12*(1-near));g.gain.exponentialRampToValueAtTime(.0001,at+time)
   s.connect(w);w.connect(g);g.connect(master);s.start(at,Math.random()*2);s.stop(at+time+.05)
  }
 }
 const controls={start,quiet,update,thunder,talking:false,get context(){return ctx},get muted(){return muted},toggle(){muted=!muted;if(muted)quiet();else start();return muted}}
 return controls
}
