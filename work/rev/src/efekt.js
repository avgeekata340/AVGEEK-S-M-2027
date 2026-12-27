// Short sounds: gun, missile motor, explosions near and far, flares, hits.
// Synthesised like the engine, on their own channel, and they arrive as late
// and as dull as their distance asks for.
import {clamp} from './geo.js'
export function effects(audio){
 let bus,noise,ctx,gunNodes=null,inside=false
 function ready(){
  const c=audio.context;if(!c||audio.muted||c.state!=='running')return null
  if(ctx!==c){
   ctx=c;bus=c.createGain();bus.gain.value=.8
   const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.18
   bus.connect(comp);comp.connect(c.destination)
   noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate);const d=noise.getChannelData(0);let b=0
   for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.03*w)/1.03;d[i]=w*.55+b*2.6}
  }
  return c
 }
 // One burst of filtered noise.
 function burst(at,{from,to,time,amp,q=.7,type='lowpass',rise=.003,rate=1}){
  const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=noise;s.playbackRate.value=rate;fl.type=type;fl.Q.value=q
  fl.frequency.setValueAtTime(from,at);fl.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+time)
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),at+rise);g.gain.exponentialRampToValueAtTime(.0001,at+time)
  s.connect(fl);fl.connect(g);g.connect(bus);s.start(at,Math.random()*(3-Math.min(2.9,time*rate)));s.stop(at+time+.05)
 }
 function thump(at,f0,f1,time,amp){
  const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+time)
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+time);o.connect(g);g.connect(bus);o.start(at);o.stop(at+time+.03)
 }
 const reach=d=>({level:clamp(1/(1+(d/420)**1.25),0,1)*(inside?.62:1),dull:1/(1+d/900)*(inside?.5:1),at:ctx.currentTime+Math.min(4,d/341)*(d>120?1:0)+.002})
 return {
  set inside(v){inside=v},
  // size 1 is a missile warhead, 3 a large bomb or an aircraft hitting the ground.
  boom(d=0,size=1){
   if(!ready())return;const {level,dull,at}=reach(d);if(level<.012)return
   const s=Math.sqrt(size)
   burst(at,{from:5200*dull,to:120,time:.35*s,amp:1.5*level})
   burst(at+.01,{from:620*dull+90,to:38,time:1.7*s,amp:1.9*level,rise:.012,rate:.7})
   burst(at+.12,{from:260*dull+60,to:30,time:3.4*s,amp:.75*level,rise:.2,rate:.5})
   thump(at,92,26,.75*s,1.5*level)
  },
  // The motor lights and tears away; `own` is heard from the aircraft that carried it.
  launch(d=0,own=false){
   if(!ready())return;const {level,dull,at}=reach(d);if(level<.02)return
   if(own)thump(at,150,60,.12,.7)
   burst(at+(own?.3:0),{from:3400*dull,to:520,time:own?1.9:1.3,amp:.85*level,rise:.05,type:'bandpass',q:.4})
   burst(at+(own?.3:0),{from:420,to:70,time:own?2.3:1.6,amp:1*level,rise:.03,rate:.8})
  },
  release(){if(ready()){const at=ctx.currentTime;thump(at,170,55,.16,.9);burst(at,{from:1900,to:240,time:.14,amp:.5})}},
  pop(kind){if(ready()){const at=ctx.currentTime;for(let i=0;i<(kind==='flare'?4:2);i++){burst(at+i*.12,{from:kind==='flare'?1500:2600,to:260,time:.13,amp:.6});if(kind==='flare')burst(at+i*.12+.03,{from:5200,to:1500,time:.75,amp:.16,rise:.04,type:'bandpass',q:.6});else burst(at+i*.12,{from:7000,to:3800,time:.4,amp:.2,type:'highpass',q:.3})}}},
  // Splinters and shells on our own skin.
  hit(hard=1){if(ready()){const at=ctx.currentTime;burst(at,{from:3800,to:300,time:.16,amp:1.2*hard});thump(at,210,48,.3,1.1*hard);for(let i=0;i<3;i++)burst(at+.04+i*.05*Math.random(),{from:4600+1500*Math.random(),to:2400,time:.09,amp:.45*hard,type:'bandpass',q:7})}},
  tick(){if(ready())burst(ctx.currentTime,{from:5200,to:2600,time:.05,amp:.32,type:'bandpass',q:5})},
  // Rotary cannon: one long tearing note at the firing rate, for as long as it is held.
  gun(on,rate=100){
   if(!on){if(gunNodes){const {g,all}=gunNodes,at=ctx.currentTime;g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,.035);for(const n of all)n.stop(at+.3);burst(at,{from:900,to:90,time:.5,amp:.4});gunNodes=null}return}
   if(gunNodes||!ready())return
   const at=ctx.currentTime,g=ctx.createGain(),saw=ctx.createOscillator(),n=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),am=ctx.createGain()
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(inside?.62:.9,at+.05)
   saw.type='sawtooth';saw.frequency.setValueAtTime(rate*.55,at);saw.frequency.linearRampToValueAtTime(rate,at+(rate>60?.28:.02))
   n.buffer=noise;n.loop=true;fl.type='bandpass';fl.frequency.value=rate>60?900:520;fl.Q.value=.45;low.type='lowpass';low.frequency.value=rate>60?1500:900
   am.gain.value=.35;saw.connect(am.gain);n.connect(fl);fl.connect(am);am.connect(g);saw.connect(low);const sg=ctx.createGain();sg.gain.value=.3;low.connect(sg);sg.connect(g);g.connect(bus)
   saw.start(at);n.start(at);gunNodes={g,all:[saw,n]}
  },
  // Somebody else's burst.
  distant(d,time=.5,rate=100){if(!ready())return;const {level,dull,at}=reach(d);if(level<.03)return;burst(at,{from:900*dull+120,to:300,time,amp:.7*level,rise:.03,rate:.9});const n=Math.min(14,Math.round(time*rate/4));for(let i=0;i<n;i++)thump(at+i*time/n,130,70,.05,.3*level)}
 }
}
