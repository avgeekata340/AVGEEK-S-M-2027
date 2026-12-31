import {taxiRoute,groundControls} from './taxi.js'
import {Quaternion} from 'three'
import {byKey,stripAt,worldPoint,onFinal,finalFor,localPoint,sea,deck,deckAt,deckSlope,WIRES} from './airports.js'
import {V,clamp,mix,rad,approach,up} from './geo.js'
import {handling} from './hasar.js'
import {rise,tailLimit,noseLimit} from './taban.js'
const g=9.80665, mass=11200, area=27.87, front=V(0,0,-1),ax=V(1,0,0),az=V(0,0,1)
const FLAP={0:999,20:250,30:220,40:205,50:190}
export const kts=1.943844,feet=3.28084
export class Flight {
 constructor(surface=()=>0){ this.surface=surface;this.reset() }
 reset(mode='runway',key='LTAG-23',destination=null){
  const r=this.origin=byKey(key)
  const facing=new Quaternion().setFromAxisAngle(up,-r.heading*rad)
  this.rise=0;this.tookOff=-99;this.liftMode=0;this.vtol=this.exiting=false
  this.parking=false;this.touchdown=null;this.smoke=false;this.training=false;this.loadBalance=0;this.rounds=0;this.harm=null;this.stall=0;this.landing=null
  // Fuel in kilograms, wind in metres per second at a few hundred feet. Both stay
  // out of the way until a free flight switches them on.
  this.windX=this.windZ=0;this.safe=false;this.burns=false
  this.fuelMax=this.fuel=this.triple?145500:this.airliner?110000:this.tanker?90000:this.heavy?26000:this.kaan?8600:this.hornet?6530:this.lightning?6050:this.phantom?5600:this.raptor?8200:this.typhoon?5000:3200
  const final=mode==='landing'
  // At sea: on board, hook (0 up, 1 down), the wire it has caught, launch in hand.
  this.sea=!!r.sea&&!final;this.hook=0;this.wire=null;this.boost=false;this.tilt=0
  this.mode=mode
  this.hold=false;this.slot=mode==='apron'&&this.choose?.(r)||0
  this.taxi=mode==='apron'?taxiRoute(r,this.slot):null
  this.autoTaxi=false;this.phase=this.taxi?0:5;this.rpm=this.taxi?0:60
  this.linedUp=false;this.progress=0;this.deviation=0
  if(this.taxi){
   const [a,b]=this.taxi.path
   facing.setFromAxisAngle(up,-Math.atan2(b.x-a.x,a.z-b.z))
  }
  this.target=destination?byKey(destination):r
  this.hasRoute=!!destination||final
  this.fieldAlt=this.surface.msl||0
  this.impact=0;this.touchSpeed=0;this.travel=0;this.peak=1;this.runout=0;this.travelAtTouch=0;this.minG=1;this.peakSpeed=0;this.maxAgl=0
  this.door=0;this.flap=0;this.reverse=false;this.sleeve=0;this.trimSet=0;this.speedBrakeAngle=0;this.gearTravel=0;this.wheelOmega=0;this.contactTime=null;this.detachAt=null
  const start=this.taxi?this.taxi.path[0]:final?onFinal(r):worldPoint(r,0,-r.length/2+65)
  const y0=r.h+(final?finalFor(r):0)
  // Thin air on the plateau: same indicated speed, so a faster true speed and more throttle.
  const air=h=>Math.max(.12,1-(h+130)*.00002256)**4.256,thin=air(r.h)/air(40),fast=1/Math.sqrt(thin)
  const trim=.8*(((1250+75060*(.179/.8)**1.36)/thin**.77-1250)/75060)**(1/1.36)
  Object.assign(this,{pos:V(start.x,y0,start.z),vel:final?V(77*fast*r.dx,-4.05*fast,77*fast*r.dz):V(),
   frame:facing,att:new Quaternion(),aoa:0,nz:1,rollRate:0,stick:0,bank:0,yaw:0,
   gear:1,gearDown:true,power:final?trim:0,spool:final?trim:0,burner:0,speedbrake:false,brake:0,
   heading:0,speed:final?77.1*fast:0,ias:final?77:0,thrust:0,time:0,onGround:!final,
   hasFlown:final,chute:0,cord:0,released:false,deployed:false,touch:0,shake:0,spin:0,noseSpin:0,
   crash:'',vertical:final?-4.05*fast:0,pitch:0,roll:0,mach:0,agl:final?y0-this.surface(start.x,start.z):0,contactId:0})
  // The tanker sets its flaps by hand: lever 0, 20, 30, 40 or 50.
  this.lever=this.heavy?final?50:20:0;this.raise=final;if(this.heavy&&!final)this.flap=20
  if(final&&this.heavy){this.frame.multiply(new Quaternion().setFromAxisAngle(ax,-Math.atan2(4.05,77)));this.aoa=.06;this.flap=50;this.power=.3;this.spool=.24}
  else if(final){this.frame.multiply(new Quaternion().setFromAxisAngle(ax,-Math.atan2(4.05,77)));this.aoa=.193;this.flap=20}
  this.orient()
 }
 // Over to another stand of the same apron, before the engine is running.
 seat(k){
  this.slot=k;this.taxi=taxiRoute(this.origin,k);const [a,b]=this.taxi.path
  this.frame.setFromAxisAngle(up,-Math.atan2(b.x-a.x,a.z-b.z));this.pos.set(a.x,this.surface(a.x,a.z),a.z);this.vel.set(0,0,0);this.orient()
 }
 // One button for the flap lever: down notch by notch, and from the last one up again.
 // The 737 marks the same five notches 0, 5, 15, 30 and 40.
 flapName(v=this.lever){return this.triple?{0:0,20:5,30:15,40:20,50:30}[v]:this.airliner?{0:0,20:1,30:2,40:3,50:'FULL'}[v]:this.awacs?{0:0,20:5,30:15,40:30,50:40}[v]:v}
 toggleFlap(){
  const n=[0,20,30,40,50],i=n.indexOf(this.lever);if(i<=0)this.raise=false;if(i===4)this.raise=true
  const to=n[clamp(i+(this.raise?-1:1),0,4)]
  if(to>this.lever&&!this.onGround&&this.ias*kts>FLAP[to])return 'Flap '+this.flapName(to)+' için '+FLAP[to]+' kt altına in'
  this.lever=to;return to?'Flap '+this.flapName(to):'Flaplar toplandı'
 }
 toggleChute(){
  if(this.heavy)return this.toggleFlap()
  if(this.lightning)return 'F-35B · VTOL kullan'
  if(this.hornet)return 'F/A-18E · Fren paraşütü yok, kancası var'
  if(this.deployed){this.deployed=false;this.released=true;this.detachAt=this.time;return 'Paraşüt ayrıldı'}
  if(this.power>.79)return 'Paraşüt kilitli · Yüksek gaz'
  if(!this.onGround || this.speed<9 || this.released)return this.released?'Paraşüt kullanıldı':'Paraşüt kilitli'
  this.deployed=true;return 'Fren paraşütü açılıyor'
 }
 toggleLift(){
  if(!this.lightning||this.crash)return ''
  if(this.phase<5||this.parking||this.autoTaxi)return 'Önce motoru çalıştır ve park frenini bırak'
  if(this.vtol){
   if(this.onGround){this.vtol=false;this.power=0;return 'VTOL kapalı'}
   this.exiting=!this.exiting;this.power=.5
   return this.exiting?'İleri uçuşa geçiliyor':'Askıda tutma'
  }
  if(this.ias*kts>190||Math.abs(this.roll)>.35||Math.abs(this.pitch)>.35)return 'VTOL · 190 kt altına in ve uçağı düzle'
  this.gearDown=true;this.speedbrake=false;this.vtol=true
  this.power=this.onGround?0:.5
  return 'VTOL · %50 askıda · gazı azaltarak in'
 }
 // The airliner: thrust reversers for the runway and a trim wheel.
 toggleReverse(){
  if(this.reverse){this.reverse=false;this.power=0;return 'Ters itki kapandı'}
  if(!this.onGround)return 'Ters itki yalnız tekerler yerdeyken açılır'
  if(this.phase<5||this.parking)return 'Önce motoru çalıştır ve park frenini bırak'
  if(this.ias*1.94384<40)return 'Ters itki 40 knotun üstünde açılır'
  this.reverse=true;this.autoTaxi=false;this.power=.75;return 'Ters itki açık'
 }
 trimBy(n){this.trimSet=Math.max(-8,Math.min(8,(this.trimSet||0)+n));const v=this.trimSet;return v?'Trim '+(Math.abs(v)/2).toFixed(1).replace('.',',')+'° burun '+(v>0?'yukarı':'aşağı'):'Trim ortada'}
 toggleSpoiler(){this.speedbrake=!this.speedbrake;return this.speedbrake?this.onGround?'Spoiler kuruldu, inişte açılır':'Spoiler açık':'Spoiler kapandı'}
 toggleGear(){
  if(this.vtol)return 'VTOL · takım açık tutuluyor'
  if(this.onGround)return 'İniş takımı yerde kilitli'
  if(!this.gearDown && this.ias*kts>(this.heavy?270:300))return 'İniş takımı kilitli · '+(this.heavy?270:300)+' kt'
  this.gearDown=!this.gearDown;return this.gearDown?'İniş takımı açılıyor':'İniş takımı toplanıyor'
 }
 orient(){
  this.att.copy(this.frame).multiply(new Quaternion().setFromAxisAngle(ax,this.aoa))
  let nose=front.clone().applyQuaternion(this.att),right=ax.clone().applyQuaternion(this.att)
  this.heading=(Math.atan2(nose.x,-nose.z)/rad+360)%360
  this.pitch=Math.asin(clamp(nose.y,-1,1))
  this.roll=Math.atan2(-right.y,up.clone().applyQuaternion(this.att).y)
  this.rise=rise(this)
 }
 // On the flight deck. A launch from rest at full power is helped along to
 // flying speed; a hook that meets one of the four wires stops the aircraft.
 board(force,v,dt){
  if(!this.taxi&&v<22&&this.power>.92&&(this.phantom||this.lightning||this.hornet)){
   const p=localPoint(deck,this.pos)
   if(p.along<0&&Math.abs(p.cross)<3.5&&Math.cos((this.heading-deck.heading)*rad)>.99)this.boost=true
  }
  if(this.power<.6||this.contactId)this.boost=false
  if(this.boost)force=Math.max(force,mass*(this.lightning?20.5:23.5)*clamp((this.spool-.3)*2.2,0,1))
  const s=localPoint(sea,this.pos).along-7
  if(this.wire===null&&this.hook>.85&&v>10){const i=WIRES.findIndex(w=>s>=w&&s-v*dt*1.5<w);if(i>=0){this.wire=i;this.caught=v;this.shake=.6}}
  if(this.wire!==null){this.power=Math.min(this.power,.2);force=Math.max(-mass*Math.min(38,this.caught**2/150)*(v>3?1:.4),-mass*v/dt)}
  return force
 }
 // Still over the deck? On the ramp the nose follows its slope, and past the
 // edge the aircraft is in the air with whatever climb the ramp has given it.
 aboard(){
  const on=deckAt(this.pos)!==null,slope=on?deckSlope(this.pos):this.tilt
  if(slope||this.tilt){
   this.orient();const v=this.vel.length()
   this.frame.setFromAxisAngle(up,-this.heading*rad).multiply(new Quaternion().setFromAxisAngle(ax,slope))
   this.vel.copy(front).applyQuaternion(this.frame).multiplyScalar(v);this.tilt=on?slope:0
  }
  if(on)return true
  this.onGround=this.sea=this.boost=false;this.hasFlown=true;this.tookOff=this.time
  return false
 }
 // The tail hook comes down by itself once the approach to the ship is certain.
 lower(dt){
  let want=false
  if((this.phantom||this.lightning||this.hornet)&&this.gearDown&&!this.vtol&&!this.crash){
   if(this.onGround)want=this.sea&&!!this.contactId&&(this.wire!==null||this.speed>12)
   else if(Math.abs(this.pos.x-sea.x)<3600&&Math.abs(this.pos.z-sea.z)<3600&&this.agl<420){
    const p=localPoint(deck,this.pos);want=p.along<-60&&p.along>-3300&&Math.abs(p.cross)<60+.12*-p.along&&this.vel.x*deck.dx+this.vel.z*deck.dz>this.speed*.9&&this.vel.y<4||this.hook>.5&&p.along<=101&&Math.abs(p.cross)<40
   }
  }
  this.hook=clamp(this.hook+dt*(want?.62:-.5))
 }
 step(dt,u={}){
  if(this.crash)return
  this.time+=dt
  if(this.script)return this.script(dt) // carried along a programme (gosteri.js)
  if(this.parking){this.autoTaxi=false;this.power=0;u={...u,gas:0,brake:true}}
  u=groundControls(this,dt,u)
  let v=this.vel.length(),ground=this.onGround
  const density=Math.pow(Math.max(.12,1-Math.max(0,this.pos.y+this.fieldAlt)*.00002256),4.256)
  // The aircraft flies in moving air: weaker near the ground, stronger high up.
  const breeze=clamp(.6+this.agl/950,.6,2.6),wx=this.windX*breeze,wz=this.windZ*breeze
  // On the ground the wheels hold it, and a headwind already counts as airspeed.
  const air=ground&&(wx||wz)?Math.max(0,v+(wx*Math.sin(-this.heading*rad)+wz*Math.cos(this.heading*rad))*clamp((v-6)/12)):v
  this.ias=air*Math.sqrt(density)
  this.mach=air/Math.sqrt(1.4*287*Math.max(216,288-.0065*(this.pos.y+this.fieldAlt)))
  const m=this.mach, qS=.5*1.225*density*air*air*area
  this.power=clamp(this.power+(u.gas||0)*dt*.48)
  if(this.deployed)this.power=Math.min(.3,this.power)
  const dry=this.burns&&this.fuel<=0
  if(this.lightning){
   if(dry){this.vtol=false;this.exiting=false}
   this.liftMode=clamp(this.liftMode+(this.vtol?1:-1)*dt/3.6)
  }
  // Big fans answer slowly; their full power is all there is.
  const want=this.heavy?this.power*.8:Math.min(this.power,.8)
  this.spool=approach(this.spool,dry?0:want,this.heavy?(want>this.spool?.42+.5*this.spool:.8):this.power>this.spool?1.05:1.56,dt)
  this.burner=approach(this.burner,this.spool>.765?clamp((this.power-.8)*5):0,4.5,dt)
  if(this.vtol||this.liftMode>0||this.heavy)this.burner=0
  this.thrust=(1250+75060*(this.spool/.8)**1.36+54690*this.burner)*density**.77*(1-.13*Math.sin(Math.min(1.5,m*2))+.20*m*m)
  if(this.phantom)this.thrust*=1-.08*clamp((this.spool-.23)*2)
  // Two F119s: it climbs and cruises harder than either of the others.
  if(this.raptor)this.thrust*=1.24
  if(this.lightning)this.thrust*=1.17
  if(this.hornet)this.thrust*=1.1 // two F414s
  if(this.kaan)this.thrust*=1.2 // two F110s
  if(this.typhoon)this.thrust*=1.16 // two EJ200s in a light airframe
  if(this.heavy)this.thrust*=this.awacs?.72:.68 // big fans for a heavy aircraft
  if(this.airliner){
   if(this.reverse&&(!this.onGround||this.ias*1.94384<26)){this.reverse=false;this.power=0}
   this.sleeve=approach(this.sleeve||0,this.reverse?1:0,1.6,dt);if(this.sleeve>.03)this.thrust*=1-1.38*this.sleeve
  }
  if(this.phase<5||dry)this.thrust=0
  // Afterburner drinks about twice as much for every newton as dry power does.
  else if(this.heavy){if(this.burns)this.fuel=Math.max(0,this.fuel-dt*(.35+this.thrust*1.1e-4)*(this.awacs?.4:this.airliner?.5:1))}
  else if(this.burns)this.fuel=Math.max(0,this.fuel-dt*(.1+this.thrust*(1.9e-5+2.2e-5*this.burner))*(this.phantom?1.6:this.raptor?1.9:this.typhoon?1.3:this.hornet?1.7:this.kaan?1.75:1))
  // Whatever has been shot away.
  const hurt=handling(this)
  if(hurt){this.thrust*=hurt.thrust;this.burner*=hurt.burner;u={...u,pitch:(u.pitch||0)*hurt.agile,roll:clamp((u.roll||0)*hurt.agile+(ground?0:hurt.bank),-1,1),yaw:clamp((u.yaw||0)+(ground?0:hurt.yaw),-1,1)}}
  // Clean and in the air the controls answer at once; on approach they stay gentle.
  const heavy=this.heavy,agile=!heavy&&!ground&&this.gear<=.45
  this.stick=approach(this.stick,u.pitch||0,heavy?2.6:agile?10:6,dt)
  // How far the stick itself is held, before the control law scales it.
  this.pull=approach(this.pull||0,u.pull||0,6,dt)
  this.bank=approach(this.bank,clamp((u.roll||0)+(ground?0:this.loadBalance*.003),-1,1),heavy?3:agile?12:6,dt)
  this.yaw=approach(this.yaw,u.yaw||0,5,dt)
  this.brake=approach(this.brake,u.brake?1:0,9,dt)
  this.gear=clamp(this.gear+dt*(this.gearDown?.31:-.31)*(hurt?hurt.slow:1))
  if(heavy){
   // Faster than the flaps may go: they come up a notch by themselves.
   if(!ground)while(this.lever&&this.ias*kts>FLAP[this.lever]+22)this.lever=this.lever===20?0:this.lever-10
   this.flap+=clamp(this.lever-this.flap,-3.4*dt,3.4*dt)
  }else this.flap=approach(this.flap,this.gearDown?20*clamp((270-this.ias*kts)/50):0,1.95,dt)
  // Gear extension limits the boards until the nose has settled on rollout.
  const limit=this.gearDown&&!(ground&&this.power<.1&&Math.abs(this.pitch)<.045)?43:60
  const command=heavy?ground&&this.contactId&&(this.power<.2||this.reverse)&&v>4?56:this.airliner&&this.speedbrake&&!ground?34:0:this.speedbrake?limit*(hurt?hurt.slow:1):0
  this.speedBrakeAngle+=clamp(command-this.speedBrakeAngle,-54*dt,42*dt)
  this.cord=clamp(this.cord+dt*(this.deployed?1.5:-4))
  this.chute=approach(this.chute,this.deployed?clamp((this.cord-.68)*3.125)*clamp((v-2)/16):0,4.2,dt)
  this.touch*=Math.exp(-dt*4.1)
  this.shake*=Math.exp(-dt*5.4)
  // Broken air over the open edge of a torn wing.
  if(hurt?.shake&&!ground)this.shake=Math.max(this.shake,.1*hurt.shake*clamp(this.ias/170,.3,1.4))
  let rotation=(this.yaw+.68*this.bank)*clamp(v/5)*(.43/(1+v*.064))*(this.sea&&v<7?2.6:1)
  if(ground){
   this.frame.premultiply(new Quaternion().setFromAxisAngle(up,-rotation*dt))
   this.vel.copy(front).applyQuaternion(this.frame).multiplyScalar(v)
  }else{
   this.rollRate=approach(this.rollRate,this.bank*rad*(this.airliner?27:heavy?52:this.gear>.45?81:this.phantom?190:this.lightning?232:this.hornet?225:this.kaan?238:this.raptor?245:this.typhoon?243:240)*clamp(this.ias/120,.32,1),heavy?1.7:this.gear>.45?6.4:12,dt)
   this.frame.multiply(new Quaternion().setFromAxisAngle(az,-this.rollRate*dt)).normalize()
  }
  let fwd=front.clone().applyQuaternion(this.frame),right=ax.clone().applyQuaternion(this.frame),lift=up.clone().applyQuaternion(this.frame)
  const slope=(heavy?4.9:4.3)/(1+.35*clamp((m-.85)*3)), zero=.082+(heavy?.0142:.0085)*this.flap
  const trim=clamp(lift.y,-1,1)
  const gLimit=(heavy?this.flap>5?2:2.5:this.gear>.5?3.9:9-.94*clamp((m-1)*2))*(hurt?hurt.g:1)
  // Off the ground the aircraft goes on up by itself until it climbs properly.
  const away=!ground&&!this.vtol&&this.time-this.tookOff<8&&this.power>.55&&this.stick>-.1?clamp((.105-this.vel.y/Math.max(30,v))*7,0,heavy?.24:.42):0
  const cmd=clamp(trim+away+(this.trimSet||0)*.03+this.stick*(this.stick>0?(gLimit-1)*(this.gear>=.5?1:this.lightning?1.57:this.hornet?1.3:this.kaan?1.55:this.raptor?1.75:this.typhoon?1.45:1):heavy?1.6:4),heavy?-1:-3,gLimit)
  let target=clamp((cmd*mass*g-qS*zero)/Math.max(100,qS*slope+this.thrust),heavy?-.1:-.18,heavy?.27:.422)
  // Thrust vectoring: a hard pull below corner speed snaps the F-22's nose
  // far past what the others can hold, and it keeps flying there.
  const reach=this.lightning?.53:this.hornet?.55:this.kaan?.58:this.raptor?.66:this.typhoon?.57:0 // the canards give the Typhoon most of that
  const snap=reach&&!ground&&!this.gearDown?clamp((this.pull-.75)/.25)*clamp((230-this.ias)/90):0
  target+=snap*Math.max(0,reach-target)*clamp((this.ias-55)/35)
  if(ground)target=Math.max(0,this.stick)*Math.min(.221,tailLimit(this.kind)-(this.tilt||0)*.2)*clamp((this.ias-46)/19)
  // Too slow: first the airframe shakes, then the wing lets go, the nose drops
  // and one wing goes with it. Speed brings it back.
  const least=heavy?71-17*this.flap/50:(66-7*this.flap/20)*(this.raptor?.66:this.lightning?.82:this.hornet?.83:this.kaan?.8:this.typhoon?.86:1)
  const slow=!ground&&!this.vtol&&this.liftMode<=0&&this.ias<least&&(this.nz>.35||this.stall>.45)
  this.stall=clamp(this.stall+dt*(slow?.42+1.1*clamp((least-this.ias)/22):this.ias>least+4||ground?-1.1:-.3))
  const drop=clamp((this.stall-.5)*2.4)
  if(drop){target=mix(target,Math.min(target,.1),drop);this.rollRate+=dt*drop*1.5*Math.sin(this.time*1.7+this.pos.x*.001)}
  this.aoa=approach(this.aoa,target,heavy?(ground?1.1:2.1):ground?(this.contactId?1.85:2.3):this.lightning?(agile?8.9:6):this.raptor?(agile?9.5:6.6):agile?(this.phantom?6.2:this.hornet?8.2:this.kaan?9:this.typhoon?8.8:7.6):4.8,dt)
  // Near the ground the nose never comes up so far that the tail would touch.
  if(!ground&&!this.vtol&&this.gearDown&&this.agl<14&&this.pos.y>0){
   // Just past the bow the tail is still over the end of the ramp.
   const behind=deckAt(this.pos.clone().addScaledVector(fwd,-3.5))??deckAt(this.pos.clone().addScaledVector(fwd,-8.5)),over=behind===null?this.agl:Math.min(this.agl,Math.max(0,this.pos.y-behind))
   this.aoa=Math.min(this.aoa,Math.max(0,noseLimit(this.kind,behind===null?over:over-.16)-Math.asin(clamp(this.vel.y/Math.max(20,v),-.3,.3))))
  }
  let cl=zero+slope*this.aoa
  if(this.aoa>.32)cl-=(this.aoa-.32)*(this.raptor?1.1:this.typhoon?1.9:this.hornet?1.8:this.kaan?1.5:3.6)
  if(drop)cl*=1-.42*drop
  const normal=qS*cl+this.thrust*Math.sin(this.aoa)
  const cd=heavy?.018+.045*clamp((this.ias-188)/50)+.022*this.gear+.0011*this.flap+.046*cl*cl+.42*clamp((m-.85)*4)**1.5+(.105*Math.sin(rad*this.speedBrakeAngle)**1.6):.019+.047*this.gear+.082*cl*cl+.033*clamp((m-.82)*4)+.01*clamp(m-1)+(.132*Math.sin(rad*this.speedBrakeAngle)**1.6)
  this.peak=Math.max(this.peak,this.nz);this.minG=Math.min(this.minG,this.nz);this.peakSpeed=Math.max(this.peakSpeed,this.ias*kts);this.maxAgl=Math.max(this.maxAgl,this.agl)
  let drag=qS*(cd+this.chute*this.chute*18/area)
  let force=this.thrust*Math.cos(this.aoa)-drag
  this.nz=approach(this.nz,ground?1:normal/mass/g,9,dt)
  // Assisted STOVL controller. Ground-relative demand compensates the map wind.
  if(this.vtol){
   const k=this.liftMode, heading=(this.heading+this.yaw*32*dt)*rad
   this.frame.setFromAxisAngle(up,-heading);this.rollRate=0
   this.aoa=approach(this.aoa,0,4,dt)
   const climb=this.power>.53?(this.power-.53)*20:this.power<.47?-(.47-this.power)*12:0
   const target=clamp(climb,-Math.max(.86,this.agl*.52),10)
   const forward=this.exiting?104:-this.stick*34,lateral=this.bank*23
   const move=(v,q)=>v+clamp((q-v)*1.85,-(2+7*k),2+7*k)*dt
   if(ground&&k===1&&climb>0&&this.spool>.49){
    this.onGround=false;this.hasFlown=true;this.vel.set(-wx,.3,-wz)
   }else if(!ground){
    this.vel.x=move(this.vel.x,forward*Math.sin(heading)+lateral*Math.cos(heading)-wx)
    this.vel.z=move(this.vel.z,-forward*Math.cos(heading)+lateral*Math.sin(heading)-wz)
    this.vel.y+=clamp((target-this.vel.y)*2.45,-4,6)*dt
    if(this.exiting&&this.ias>92){
     this.vtol=this.exiting=false;this.power=.8;this.aoa=.13
    }
   }else this.vel.multiplyScalar(Math.exp(-dt*2.8))
  }else if(ground){
   const field=!stripAt(this.pos,5)
   const soft=field&&!(this.taxi&&this.deviation<16)&&!this.paved?.(this.pos)
   let roll=soft ? .14 : .018
   force-=Math.min(mass*g*(roll+this.brake*(.44-.13*(this.wet||0))*(this.harm?.hyd?.35+.65*this.harm.press:1)*clamp(1-Math.max(0,normal)/(mass*g),.36,1)),Math.max(0,mass*v/dt+force))
   if(this.sea)force=this.board(force,v,dt)
   this.vel.addScaledVector(fwd,force*dt/mass)
   if(normal>mass*g*1.015 && this.aoa>(this.airliner?.02:.042) && !this.deployed && !this.tilt){this.onGround=false;this.hasFlown=true;this.tookOff=this.time;this.pos.y+=this.rise;this.vel.y=Math.max(0,this.vel.y)+.24;this.vel.x-=wx;this.vel.z-=wz}
   if(this.taxi&&v>24){this.taxi=null;this.autoTaxi=false} // a run-up: from here on it is a take-off
   if(field && v>62)this.crash='Pist dışına çıktın'
  }else{
   this.vel.addScaledVector(fwd,force*dt/mass).addScaledVector(lift,normal*dt/mass).addScaledVector(right,this.yaw*clamp(this.ias/100)*4.5*dt)
   this.vel.y-=g*dt
   if(this.stall)this.shake=Math.max(this.shake,.2*clamp(this.stall*2)*(1-.35*drop))
   this.shake=Math.max(this.shake,.14*clamp((this.aoa-.279)/.13)+.045*this.speedBrakeAngle/60)
   let dir=this.vel.clone().normalize()
   if(this.vel.lengthSq()>1)this.frame.premultiply(new Quaternion().setFromUnitVectors(fwd,dir)).normalize()
  }
  this.pos.addScaledVector(this.vel,dt)
  if(!ground){this.pos.x+=wx*dt;this.pos.z+=wz*dt}
  this.travel+=v*dt
  if(this.contactId)this.runout=this.travel-this.travelAtTouch
  if(this.pos.y>17800)this.crash='İrtifa sınırına ulaştın' 
  this.speed=this.vel.length()
  const terrain=this.surface(this.pos.x,this.pos.z)
  this.agl=this.pos.y-terrain
  if(ground){
   if(this.sea&&!this.aboard()){ground=false;this.agl=this.pos.y-terrain}
   else{this.pos.y=terrain;this.agl=0}
  }
  if(!ground&&(this.agl<=0||this.agl<2.5&&this.vel.y<0&&!this.vtol&&this.gear>=.97&&this.agl<=rise(this,0))){
   let rate=-this.vel.y
   this.vel.x+=wx;this.vel.z+=wz // from here on the ground counts, not the air
   this.impact=rate;this.contactTime=this.time;this.touchSpeed=this.ias*kts;this.travelAtTouch=this.travel;this.touchPoint=this.pos.clone()
   const hit=stripAt(this.pos)
   this.touchdown=hit?byKey(hit.code+'-'+hit.ends[this.vel.x*hit.dx+this.vel.z*hit.dz<0?1:0]):null
   this.sea=!!hit?.sea
   if(hit?.sea&&this.agl<-2.3)this.crash='Gemiye çarptın'
   else if(!hit&&terrain<.7&&Math.abs(this.pos.x-sea.x)<4000&&Math.abs(this.pos.z-sea.z)<4000)this.crash='Denize düştün'
   else if(this.gear<.97)this.crash='İniş takımı kapalı'
   else if(!hit)this.crash='Pist dışına iniş'
   else if(rate>(hit.sea?9.2:heavy?5.6:7.4)||Math.abs(this.roll)>(heavy?.17:.24)||this.pitch<-.09||this.pitch>.32)this.crash='Sert iniş'
   else if(Math.abs(-hit.dz*this.vel.x+hit.dx*this.vel.z)>10)this.crash='Pist eksenine hizalanamadın'
   this.pos.y=terrain;this.agl=0;this.vel.y=0
   if(this.vtol){this.power=0;this.exiting=false}
   this.onGround=true;this.contactId++;this.touch=clamp(rate/4,.23,1.3);this.shake=clamp(rate/5,.19,1)
   this.aoa=clamp(this.pitch,0,tailLimit(this.kind))
   this.frame.setFromAxisAngle(up,-this.heading*rad);this.rollRate=0
  }
  this.lower(dt)
  this.vertical=approach(this.vertical,this.vel.y,6,dt)
  const mainRadius=this.triple?.665:this.airliner?.7:heavy?.62:this.lightning?.41:this.phantom?.394:this.raptor?.45:this.hornet?.38:this.kaan?.48:this.typhoon?.355:.338
  const noseRadius=this.triple?.546:this.airliner?.525:heavy?.48:this.lightning?.3:this.phantom?.286:this.raptor?.31:this.hornet?.28:this.kaan?.28:this.typhoon?.235:.338*23.64/35.35
  this.wheelOmega=approach(this.wheelOmega,ground?v/mainRadius:0,ground?25:(this.gearDown?.5:4),dt)
  // Integrate front phase before wrapping. Multiplying the wrapped main
  // phase by the radius ratio produced a half-turn jump each revolution.
  this.spin=(this.spin+this.wheelOmega*dt)%(2*Math.PI)
  this.noseSpin=(this.noseSpin+this.wheelOmega*dt*(mainRadius/noseRadius))%(2*Math.PI)
  this.orient()
 }
}
