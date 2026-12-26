import * as T from 'three'
import {box,bulb,group,rod,pipe,flat,mat,paint,batch,mesh,ring,pi} from './geo.js'

// Fixed pedestal details are batched by finish, moving grips stay independent.
export function interior(cabin,shell,{graphite,rubber,edge,key,metal},profile){
 const red=mat(0xb42318,.22,.41),ivory=mat(0xcacabe,.24,.52),guard=mat(0xc8a23b,.15,.52)
 const legend=flat(0xffffff,{map:paint(1024,2048,c=>{
  c.fillStyle='#161b1e';c.fillRect(0,0,1024,2048)
  c.textAlign='center';c.strokeStyle='#a5aa9f';c.lineWidth=2
  const rows=[
   ['FLIGHT CONTROL','TEST','FLCS','TRIM','RESET'],['FUEL QTY','NORM','EXT','WING','AFT'],
   ['MANUAL TRIM','ROLL','PITCH','RUD','DISC'],['EXT LIGHTING','POS','TAIL','FUSE','FORM'],
   ['AUDIO 1','COMM 1','COMM 2','MSL','TF'],
   ['AVIONICS POWER','MMC','ST STA','MFD','UFC'],['AIR COND','TEMP','SOURCE','DUMP','RAM'],
   ['HUD CONTROL','SCALES','FPM','DED','BRT'],['LIGHTING','CONSOLE','INST','FLOOD','TEST'],
   ['SENSOR POWER','LEFT','RIGHT','FCR','RALT']]
  if(profile.phantom){
   rows[0]=['MOTORLAR','SOL','SAĞ','MARŞ','TEST']
   rows[1]=['YAKIT','SOL','SAĞ','GÖVDE','HARİCİ']
   rows[3]=['DIŞ AYDINLATMA','POZ','İNİŞ','TAKSİ','KANAT']
   rows[5]=['ELEKTRİK','AKÜ','SOL','SAĞ','AC']
   rows[7]=['GÖSTERGELER','IŞIK','TEST','PANEL','HUD']
   rows[8]=['KOKPİT','SOL','SAĞ','KONSOL','GECE']
  }
  rows.forEach(([name,...knobs],i)=>{
   c.save();c.translate(i<5?0:512,(i%5)*409.6)
   c.fillStyle='#c3c8bb';c.font='bold 26px monospace';c.fillText(name,256,45)
   c.strokeRect(12,13,488,385)
   for(let j=0;j<4;j++){
    const x=j*121+75
    c.font='bold 21px monospace';c.fillText(knobs[j],x,96)
    c.font='18px monospace';c.fillText('OFF',x,350)
    for(let k=-4;k<=4;k++){
     c.save();c.translate(x,217);c.rotate(k*.53);c.fillRect(-1.5,-73,3,12);c.restore()
    }
   }
   c.restore()
  })
 })})
 box(shell,rubber,0,-1.05,-.27,1.96,.135,1.84)
 box(shell,graphite,0,-.82,.27,.73,.487,.49)
 for(const s of [-1,1]){
  const x=.727*s
  box(shell,graphite,x,-.853,-.209,.606,.392,1.52)
  box(shell,rubber,s*.94,-.535,-.2,.14,.489,1.65)
  box(shell,edge,s*.907,-.296,-.19,.091,.04,1.61)
  rod(shell,graphite,[s*.902,-.265,-1.03],[s*.902,-.265,.72],.028)
  pipe(shell,edge,[[s*.72,-.31,-.94],[s*.842,-.3,-.65],[s*.856,-.265,-.26],[s*.856,-.265,.56]],.016)
  for(let j=0;j<14;j++)rod(shell,metal,[s*.89,-.278,-.89+j*.104],[s*.89,-.27,-.89+j*.104],.007,.006,6)
  const g=new T.PlaneGeometry(.342,1.445),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+(s>0?1:0))*.5)
  mesh(shell,g,legend,s*.694,-.651,-.17).rotation.x=-pi/2
  for(let j=0;j<5;j++)for(let k=0;k<4;k++){
   const a=s*.694+(k-1.5)*.081,z=-.738+.289*j
   const toggle=(j+k+s)%3!==0
   rod(shell,metal,[a,-.654,z],[a,-.635,z],.025,.021,8)
   if(toggle){
    const tip=[a,-.58,z+((j+k)%2?-.022:.022)]
    rod(shell,key,[a,-.639,z],tip,.008,.005,7)
    bulb(shell,j===4&&k===2?red:ivory,...tip,.007,.012,.008)
   }else{
    rod(shell,rubber,[a,-.635,z],[a,-.59,z],.032,.028,12)
    box(shell,ivory,a,-.589,z,.005,.004,.048).rotation.y=.5*j-k
   }
  }
  // Rudder pedals and heel runners.
  const foot=s*.187
  rod(shell,metal,[foot,-.976,-.59],[foot,-.817,-.787],.023)
  box(shell,edge,foot,-.872,-.768,.196,.226,.027).rotation.x=-.34
  for(let i=0;i<7;i++)box(shell,rubber,foot,-.94+.023*i,-.727-.008*i,.17,.008,.014)
  box(shell,rubber,s*.403,-.798,-.37,.08,.369,1.33)
 }
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)pipe(shell,rubber,[[s*.889,-.317-i*.016,-.9],[s*.863,-.366-i*.016,-.71],[s*.868,-.46-i*.016,-.37],[s*.858,-.49-i*.016,.35]],.007)
  for(let i=0;i<7;i++)box(shell,edge,.867*s,-.395,-.796+i*.175,.018,.158,.018)
 }
 const stick=group(cabin,...profile.stick),throttle=group(cabin,-.469,-.638,-.41)
 const [sx,sy,sz]=profile.stick
 box(shell,edge,sx,sy-.035,sz,.178,.078,.29)
 for(let i=0;i<6;i++)rod(shell,rubber,[sx,sy+i*.014,sz],[sx,sy+i*.014+.016,sz],.084-i*.007,.071-i*.007,16)
 pipe(stick,rubber,[[0,.03,0],[-.019,.115,.009],[-.018,.19,.024],[.005,.292,-.002],[.009,.368,-.018]],.047,18,12)
 bulb(stick,graphite,0,.12,0,.077,.03,.072)
 for(let i=0;i<4;i++)bulb(stick,key,-.015+i*.005,.154+.034*i,-.014,.046,.025,.039)
 bulb(stick,rubber,.006,.338,-.016,.082,.095,.074)
 bulb(stick,key,-.026,.357,.019,.085,.071,.052)
 rod(stick,edge,[-.025,.355,.034],[-.057,.375,.069],.055,.049,16)
 const switchHat=(x,y,z,r,color)=>{
  const end=[x-.015,y+.008,z+.023]
  rod(stick,rubber,[x,y,z],end,r*1.22,r,16)
  bulb(stick,color,...end,r,r,.012)
  if(color!==red)for(const a of [-1,1])box(stick,metal,end[0]-.004,end[1],end[2]+.011,.006,r*1.6,.004).rotation.z=a*pi/4
 }
 switchHat(-.064,.374,.059,.027,key)
 switchHat(.014,.379,.046,.022,red)
 switchHat(-.069,.317,.041,.021,edge)
 switchHat(-.006,.316,.049,.018,key)
 rod(stick,red,[.013,.311,-.078],[.003,.26,-.066],.019,.013)
 rod(stick,metal,[-.061,.215,.014],[-.066,.177,.027],.009)
 // Left quadrant, detent gate and thumbwheel.
 box(shell,rubber,-.443,-.633,-.41,.163,.101,.56)
 for(const s of [-1,1])box(shell,metal,-.443+s*.057,-.574,-.41,.008,.018,.526)
 box(throttle,edge,0,.138,0,.064,.278,.088)
 rod(throttle,rubber,[-.082,.26,0],[.099,.26,0],.074,.063,20)
 rod(throttle,key,[.096,.26,0],[.114,.26,0],.06,.055)
 rod(throttle,red,[.108,.29,0],[.129,.29,0],.016)
 for(let i=0;i<7;i++)ring(throttle,edge,-.074+i*.019,.26,0,.07-i*.001,.003,'x',18)
 box(throttle,guard,.075,.194,.031,.051,.017,.06)
 if(profile.raptor){
  // the second engine's throttle lever
  box(throttle,edge,-.134,.132,0,.054,.25,.078)
  rod(throttle,rubber,[-.207,.26,0],[-.093,.26,0],.064,.073,24)
 }
 if(profile.phantom){
  box(shell,graphite,0,-.852,-.56,.222,.27,.323)
  for(const s of [-1,1]){
   box(shell,edge,.157*s,-.763,-.79,.165,.037,.198).rotation.x=.34
   for(let j=0;j<5;j++)box(shell,metal,.157*s,-.734-j*.009,-.85+j*.027,.137,.01,.009)
   for(let i=0;i<6;i++)box(shell,i%2?guard:rubber,s*.395,-.46,-.58+i*.04,.031,.028,.041)
  }
  box(throttle,edge,-.134,.132,0,.054,.25,.078)
  rod(throttle,rubber,[-.207,.26,0],[-.093,.26,0],.064,.073,24)
  for(let j=0;j<5;j++)ring(throttle,key,-.197+j*.02,.26,0,.067,.003,'x',20)
  ring(throttle,guard,-.09,.26,0,.071,.006,'x',24)
 }
 batch(stick,false);batch(throttle,false)
 return f=>{
  stick.rotation.x=f.stick*.112;stick.rotation.z=-f.bank*.1
  throttle.rotation.x=.55-f.power*.91
 }
}
