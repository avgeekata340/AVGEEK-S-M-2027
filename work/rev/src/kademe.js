import {gl1} from './gl1.js'
// Phones, ordinary computers and strong computers each have settings of their
// own. The graphics card's name decides where to start; the measured frame
// rate then trims the resolution so that flying stays smooth.
export const device={kind:'bilgisayar',good:false,phone:false,start:'balanced',label:'Bilgisayar'}
export function recognise(r,touch){
 let name=''
 try{const gl=r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');name=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
 const is=q=>q.test(name),memory=navigator.deviceMemory||8
 device.phone=touch
 if(touch){
  device.kind='telefon';device.label='Telefon'
  device.start=is(/Adreno \(TM\) [3-5]\d\d|Mali-(T|4|G3|G5[12])|PowerVR/i)||memory<=3?'low':is(/Apple|Adreno \(TM\) [78]\d\d|Mali-G7[1-9]\d|Immortalis|Xclipse/i)?'balanced':'fast'
 }else{
  const strong=is(/RTX|Titan|Quadro|GTX (9[78]0|1[06][678]0|1080)|RX ?(5[67]|[6-9]\d)\d\d|Radeon Pro|Arc.{0,8}[AB]\d{3}|Apple M\d+ (Pro|Max|Ultra)/i),huge=is(/RTX.{0,12}[3-9]0[789]0|RTX.{0,12}4060 Ti|RX ?(6[89]|7[89]|90)\d\d|Apple M\d+ (Max|Ultra)/i)&&!is(/Laptop/i)
  device.good=strong;device.kind=strong?'iyi':'bilgisayar';device.label=strong?'İyi bilgisayar':'Bilgisayar'
  device.start=huge?'ultra':strong?'sharp':is(/SwiftShader|llvmpipe|Basic Render/i)?'low':is(/HD Graphics|UHD|GeForce (MX|GT )|Mali|Adreno/i)?'fast':'balanced'
 }
 // Without WebGL 2 each picture costs more calls: begin one step lower.
 if(gl1.on){device.good=false;if(device.kind==='iyi')device.kind='bilgisayar';device.start=device.start==='low'?'low':'fast'}
 return device
}
// Six levels each: [largest pixel ratio, pixel budget, density, scenery reach].
export const profiles={
 telefon:{min:[1,250000,.5,.55],low:[1.2,420000,.72,.72],fast:[1.45,640000,1,.9],balanced:[2.28,1580000,1.34,1],sharp:[3.25,2960000,1.85,1],ultra:[3.6,4300000,2.4,1.2]},
 bilgisayar:{min:[.62,560000,.62,.55],low:[.8,950000,.8,.75],fast:[1,1450000,1,.9],balanced:[1.6,2700000,1.2,1],sharp:[2.2,4600000,1.6,1],ultra:[3,7400000,2.1,1.2]},
 iyi:{min:[.8,950000,.8,.7],low:[1,1600000,1,.85],fast:[1.3,2600000,1.2,1],balanced:[2,4200000,1.5,1.1],sharp:[2.6,6600000,1.9,1.2],ultra:[3.4,9400000,2.4,1.35]}
}
// Resolution follows the frame rate. A drop that brings nothing (a screen or
// battery limit, or a busy processor) is taken back, not repeated.
export function pace(){
 let slow=0,quick=0,before=0,falls=0,rest=0,roof=1
 const s={scale:1,reset(){s.scale=1;slow=quick=before=falls=rest=0;roof=1},
  step(fps,level){
   if(rest>0){rest--;return false}
   const floor=[.55,.55,.58,.62,.7,.78][level]??.6,low=device.phone?44:50,was=s.scale
   slow=fps<low?slow+1:0;quick=fps>56?quick+1:0
   if(slow>=2){
    slow=0
    if(falls>=2&&fps<before*1.08){s.scale=1;roof=1;falls=0;before=0;rest=90;return s.scale!==was}
    if(!falls)before=fps
    if(s.scale>floor){roof=s.scale-.04;s.scale=Math.max(floor,s.scale-(fps<low*.7?.16:.09));falls++;rest=1}
   }else if(quick>=6){quick=0;falls=0;s.scale=Math.min(1,Math.max(s.scale,Math.min(roof,s.scale+.05)));if(s.scale===was)roof=Math.min(1,roof+.01)}
   return Math.abs(s.scale-was)>.001
  }}
 return s
}
