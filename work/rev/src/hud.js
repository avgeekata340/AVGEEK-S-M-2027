import {kts,feet} from './flight.js'
import {rad,clamp} from './geo.js'
import {direction} from './airports.js'
// The combiner is referenced to the pilot's sight line, 0.107 rad above camera centre.
export function instruments(canvas){
 const g=canvas.getContext('2d')
 const line=(...a)=>{g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
 const txt=(s,x,y,size=15)=>{g.font=size+'px Mono,monospace';g.fillText(s,x,y)}
 const ring=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()}
 function bezel(x,y,w,h){
  g.fillStyle='#09121382';g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);g.fillStyle='#8aff88'
 }
 function draw(f,inside,hide=false){
  const w=canvas.width,h=canvas.height
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h)
  const focal=h*.5/Math.tan(32*rad),u=Math.min(h/820,w/500)
  g.translate(w/2,h/2);g.scale(u,u)
  g.textAlign='center';g.textBaseline='middle'
  const head=String(Math.round(f.heading)%360||360).padStart(3,'0')
  if(!inside){
   if(hide||f.onGround||w/h<.88)return
   const {delta,distance,remaining}=direction(f)
   if(remaining!==null)return
   const offset=clamp(delta*133,-146,146),y= -h*.5/u+108
   g.shadowColor='#000';g.shadowBlur=4;g.lineWidth=1.45;g.strokeStyle='#fff';g.fillStyle='#fff'
   g.translate(0,y)
   line(-144,0,144,0);line(-3,-4,0,0,3,-4)
   for(let i=-5;i<=5;i++)line(i*28,2,i*28,i%2?6:9)
   g.translate(offset,0)
   g.fillStyle='#fff';g.beginPath();g.moveTo(-5,-3);g.lineTo(0,-10);g.lineTo(5,-3);g.fill()
   txt(f.target.number+'   '+(distance/1000).toFixed(1)+' km',0,-22,12)
   g.shadowBlur=0
   return
  }
  const F=focal/u,cy=-F*Math.tan(.107),Y=F*Math.tan(f.aoa-.107)
  g.save()
  g.beginPath();g.roundRect(-207,-276,414,390,18);g.clip()
  g.fillStyle='#80ff7d';g.strokeStyle='#80ff7d';g.lineWidth=1.55
  g.shadowColor='#0f3012';g.shadowBlur=3.2
  g.save();g.translate(0,cy);g.rotate(f.roll)
  for(let i=-175;i<=180;i+=5){
   const p=f.pitch-i*rad
   if(Math.abs(p)>.42||cy+F*Math.tan(p)<-189)continue
   let y=F*Math.tan(p)
   if(i===0){line(-193,y,-29,y);line(29,y,193,y);continue}
   for(let sign of [-1,1]){
    if(i<0)g.setLineDash([7,4])
    line(sign*25,y,sign*62,y,sign*62,y+Math.sign(i)*6)
    g.setLineDash([]);txt(String(Math.abs(i)),sign*81,y,12)
   }
  }
  g.restore()
  line(-17,cy,-8,cy,0,cy+5,8,cy,17,cy)
  const fy=clamp(Y,-222,90)
  ring(0,fy,7);line(-21,fy,-7,fy);line(7,fy,21,fy);line(0,fy-7,0,fy-16)
  const level=Math.round((f.pos.y+f.fieldAlt)*feet)
  const speed=Math.round(f.ias*kts)
  for(let side of [-1,1]){
   const value=side<0?speed:level,step=side<0?10:100
   for(let i=-6;i<=6;i++){
    const mark=Math.floor(value/step)+i,y=cy+(value/step-mark)*15.9
    if(mark<0||Math.abs(y-cy)<13)continue
    line(side*116,y,side*(mark%5?123:129),y)
    if(mark%5===0)txt(side===1?(mark/10).toFixed(1):mark*step,side*155,y,13)
   }
  }
  bezel(-189,cy-13,66,26);txt(speed,-156,cy,19)
  bezel(123,cy-13,70,26);txt(level,158,cy,18)
  txt('KTS',-155,cy-114,12);txt('FT',160,cy-114,12)
  txt(f.nz.toFixed(1)+' G',-153,cy+117,16)
  txt('M '+f.mach.toFixed(2),-152,cy+140,14)
  txt('R '+Math.round(Math.max(0,f.agl)*feet),146,cy+118,15)
  txt('α '+(f.aoa/rad).toFixed(1),144,cy+141,14)
  g.save();g.translate(0,-239)
  for(let i=-4;i<=4;i++){
   let deg=Math.round(f.heading/5)*5+i*5,x=(deg-f.heading)*7
   line(x,0,x,deg%10?5:9)
   if(deg%10===0)txt(String((deg+360)%360/10||36).padStart(2,'0'),x,-10,13)
  }
  line(-5,17,0,10,5,17);txt(head,0,28,14)
  g.restore()
  const d=direction(f)
  bezel(91,-218,108,23)
  txt(f.target.number+' '+(d.remaining===null?(d.distance/1852).toFixed(1)+' NM':Math.round(d.remaining)+' M'),145,-206,13)
  if(f.gearDown)txt(f.gear<.99?'GEAR':'LDG',-152,cy+163,14)
  if(f.speedbrake)txt('SPD BRK',144,cy+163,13)
  if(f.agl<60&&!f.gearDown&&f.vel.y<0)txt('GEAR',0,45,18)
  g.restore()
 }
 return draw
}
