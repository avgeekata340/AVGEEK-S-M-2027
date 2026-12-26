// Anchors use the local axes of the exported airframe. Seat uses flight axes.
export const solo={
 registration:'88-0021',smokePorts:[[-510/104.5,206/104.5,3.604],[510/104.5,206/104.5,3.604]],
 engines:[{at:[682/104.5,196/104.5,0],yaw:0,radius:.405,length:5.39}],
 seat:[0,2.81,-3.63],sight:-.107,look:[112,71,67],stick:[.465,-.64,-.485]
}
export const phantom={
 phantom:true,registration:'77-0303',name:'F-4E Phantom II',variant:'2020 TERMINATOR    /    50. YIL',file:'phantom',
 smokePorts:[[-5.52,1.925,3.94],[5.52,1.925,3.94]],
 engines:[-1,1].map(k=>({at:[5.64,1.859,k*.83],yaw:0,pitch:-.0916,radius:.43,length:5.72,tight:true})),
 seat:[0,3.12,-5.83],sight:-.107,look:[116,73,69],stick:[0,-.719,-.573]
}
Object.assign(solo,{name:'F-16C SOLOTÜRK',variant:'GÖSTERİ EKİBİ    /    SOLOTÜRK',file:'jet'})
