import {raptor as build,raptorFrame,raptorDisplay} from './f22.js'
import {typhoon as assemble,typhoonFrame,typhoonDisplay} from './typhoon.js'
// Anchors use the local axes of the exported airframe. Seat uses flight axes.
export const solo={
 registration:'88-0021',smokePorts:[[-510/104.5,206/104.5,3.604],[510/104.5,206/104.5,3.604]],
 engines:[{at:[682/104.5,196/104.5,0],yaw:0,radius:.405,length:5.39}],
 gun:{at:[-1,2.35,-3.2],rounds:510,rate:100},seat:[0,2.81,-3.63],sight:-.107,look:[112,71,67],stick:[.465,-.64,-.485]
}
export const phantom={
 phantom:true,registration:'77-0303',name:'F-4E Phantom II',variant:'2020 TERMINATOR    /    50. YIL',file:'phantom',wheels:[2.3,1.0],wing:{root:[1.4,-2.4,3.8,1.58],tip:[5.7,1.7,3.8,2.1]},
 smokePorts:[[-5.52,1.925,3.94],[5.52,1.925,3.94]],
 engines:[-1,1].map(k=>({at:[5.4,1.859,k*.83],yaw:0,pitch:-.0916,radius:.43,length:5.72,tight:true})),
 gun:{at:[0,1.05,-9],rounds:640,rate:100},seat:[0,2.92,-5.83],sight:-.107,look:[116,73,69],stick:[0,-.719,-.573]
}
// Built in code (f22.js): no model file to download.
export const raptor={
 raptor:true,nation:'ABD',registration:'09-191',name:'F-22A Raptor',variant:'ABD HAVA KUVVETLERİ    /    1ST FIGHTER WING',file:'f22',floor:'jet',wheels:[1.56,2.15],wing:{root:[1.6,-2.6,5.2,2.3],tip:[6.7,2.3,3.9,2.0]},
 build,frame:raptorFrame,display:raptorDisplay,smokePorts:[[-6.7,2,3.6],[6.7,2,3.6]],
 engines:[-1,1].map(k=>({at:[k*.9,2.08,7.55],yaw:-Math.PI/2,radius:.33,length:2.7,squash:.62,violet:true})),
 gun:{at:[1.35,2.85,-2.4],rounds:480,rate:100},seat:[0,3.45,-4.9],sight:-.107,look:[112,71,67],stick:[.465,-.64,-.485]
}
// Built in code as well (typhoon.js).
export const typhoon={
 typhoon:true,nation:'NATO',registration:'FGR4',name:'Eurofighter Typhoon',variant:'FGR4    /    DELTA KANAT · KANART',file:'typhoon',floor:'jet',wheels:[1.94,1.95],far:22,wing:{root:[1.25,-1.35,5.46,1.52],tip:[5.3,4,5.27,1.46]},
 build:assemble,frame:typhoonFrame,display:typhoonDisplay,smokePorts:[[-5.36,1.44,5.7],[5.36,1.44,5.7]],
 engines:[-1,1].map(k=>({at:[k*.49,2.37,6.88],yaw:-Math.PI/2,radius:.33,length:4.7,tight:true})),chute:[0,2.29,7.18],decoys:{flare:[2.09,1.2,4.7],chaff:[5.36,1.44,5.7]},
 gun:{at:[.86,1.74,-1.15],rounds:150,rate:28,weight:2.2,name:'27 mm Mauser BK-27'},seat:[0,3.14,-3.1],sight:-.107,look:[122,73,69],stick:[0,-.719,-.573]
}
import {lightning,lightningFrame} from './lightning.js'
export const f35={
 lightning:true,nation:'ABD',registration:'VMFA-242',name:'F-35B Lightning II',variant:'USMC    /    STOVL · DİKEY İNİŞ',file:'f35b',floor:'jet',far:22,
 build:lightning,frame:lightningFrame,wheels:[2.245,1.97],wing:{root:[1.84,-.6,4.58,2.06],tip:[5.32,2.18,3.71,2.11]},
 smokePorts:[[-5.32,2.11,3.3],[5.32,2.11,3.3]],engines:[{at:[0,1.86,5.9],yaw:-Math.PI/2,radius:.42,length:5.4,violet:true}],
 decoys:{flare:[1.29,1.61,4.4],chaff:[1.38,1.66,4.7]},gun:{at:[0,1,0],rounds:0,rate:55},seat:[0,2.78,-4.5],sight:-.107,look:[160,88,86],stick:[.465,-.64,-.485]
}
import {asena,kartal,a350,b777} from './asena.js'
export {asena,kartal,a350,b777}
import {hornet} from './hornet.js'
export {hornet}
import {kaan} from './kaan.js'
export {kaan}
// The number each aircraft has online, in Story Mode and in the hangar.
for(const [i,p] of [solo,phantom,raptor,typhoon,f35,asena,kartal,hornet,kaan,a350,b777].entries())p.kind=i
Object.assign(solo,{name:'F-16C SOLOTÜRK',variant:'GÖSTERİ EKİBİ    /    SOLOTÜRK',file:'jet',wheels:[1.3,1.2],wing:{root:[.95,-2.3,3.1,2.0],tip:[4.55,1.55,3.2,1.92]}})
