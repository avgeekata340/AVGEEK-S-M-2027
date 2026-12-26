// The Raptor's surface: one colour sheet, one gloss sheet and one relief sheet,
// drawn together. Top projection above (x across, d aft of the nose), side
// projection below (d aft, y up). Every feature drawn is counted.
import * as T from 'three'
import {paint,rng} from './geo.js'

export const TOP=1024,SIDE=384,WIDE=15,LONG=20
const W=1024,H=TOP+SIDE

let sheets=null
export const surfaceMaps=()=>sheets??=draw()
function draw(){
 const grey=v=>'rgb('+v+','+v+','+v+')'
 // gloss values are lifted: the whole coating is matte, patches differ only a little
 const matte=v=>grey(Math.round(158+v*.3))
 const fine=matchMedia('(pointer:coarse)').matches?1.5:3.5,thin=fine>2?.5:.8
 const sheets=[fine,fine/3,fine].map(k=>{const el=document.createElement('canvas');el.width=W*k;el.height=H*k;const c=el.getContext('2d');c.scale(k,k);return {el,c}})
 const [color,gloss,relief]=sheets.map(s=>s.c)
 const rand=rng(2209)
 const count={},tick=k=>count[k]=(count[k]||0)+1
 const fill=(c,tone)=>{c.fillStyle=tone;c.fillRect(0,0,W,H)}
 // one flat grey, satin, level
 fill(color,'#525558');fill(gloss,matte(110));fill(relief,'#808080')
 const X=x=>(x/WIDE+.5)*W,Z=d=>d/LONG*TOP
 const top=([x,d])=>[X(x),Z(d)]
 const flank=([d,y])=>[d/LONG*W,TOP+SIDE*(1-Math.min(1,Math.max(0,(y-.6)/4.8)))]
 const trace=(c,pts,close=true)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));if(close)c.closePath()}
 const area=(c,pts,style)=>{trace(c,pts);c.fillStyle=style;c.fill()}
 const stroke=(c,pts,style,w,close=false)=>{trace(c,pts,close);c.strokeStyle=style;c.lineWidth=w;c.stroke()}
 // A coating patch: its own shade and, above all, its own gloss.
 function patch(pts,tone,rough,view=top,soft=true){
  const p=pts.map(view);tick('boya yaması')
  for(const [c,style] of [[color,tone],[gloss,matte(rough)]]){
   if(soft){c.globalAlpha=.4;stroke(c,p,style,7,true);c.globalAlpha=1}
   area(c,p,style)
  }
 }
 // A raised strip of edge treatment, outlined by its joint.
 function band(pts,view=top){
  const p=pts.map(view);tick('kenar bandı')
  area(color,p,'#5a5d61');stroke(color,p,'rgba(40,43,48,.5)',1.2*thin,true)
  area(gloss,p,matte(138));area(relief,p,grey(140));stroke(relief,p,grey(92),1.4*thin,true)
 }
 function seam(pts,view=top,w=1.2){
  const p=pts.map(view)
  stroke(color,p,'rgba(24,26,30,.07)',w*3);stroke(color,p,'rgba(16,18,22,.66)',w*thin);stroke(relief,p,grey(52),w*thin*1.5);stroke(gloss,p,matte(168),w*1.8)
 }
 // Fasteners along a joint.
 function rivets(pts,step=.14,view=top){
  tick('perçin sırası')
  for(let i=1;i<pts.length;i++){
   const [a,b]=[view(pts[i-1]),view(pts[i])],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.floor(len/(step*52*(thin<.6?.62:1))))
   for(let k=0;k<=n;k++){
    const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n
    color.fillStyle='rgba(20,22,26,.42)';color.beginPath();color.arc(x,y,.85*thin,0,7);color.fill()
    relief.fillStyle=grey(100);relief.beginPath();relief.arc(x,y,1.1*thin,0,7);relief.fill()
   }
  }
 }
 // A tooth-edged joint across the body, as real hatches are cut.
 const saw=(x0,x1,d,n,amp=.14)=>{tick('testere derz');seam(Array.from({length:n*2+1},(_,i)=>[x0+(x1-x0)*i/(n*2),d+(i%2?amp:0)]))}
 // Access panel: its joint, corner fasteners, sometimes a toothed end.
 function hatch(x,d,w,h,teeth=false,tone,view=top){
  tick('servis kapağı')
  const l=x-w/2,r=x+w/2,a=d-h/2,b=d+h/2
  const pts=teeth?[[l,a],[x-w/6,a+h*.14*(view===top?1:-1)],[x,a],[x+w/6,a+h*.14*(view===top?1:-1)],[r,a],[r,b],[x+w/6,b-h*.14*(view===top?1:-1)],[x,b],[x-w/6,b-h*.14*(view===top?1:-1)],[l,b]]:[[l,a],[r,a],[r,b],[l,b]]
  if(tone){area(color,pts.map(view),tone);area(gloss,pts.map(view),matte(92))}
  seam([...pts,pts[0]],view,1)
  for(const p of [[l+w*.12,a+h*.2],[r-w*.12,a+h*.2],[l+w*.12,b-h*.2],[r-w*.12,b-h*.2]]){
   const [px,py]=view(p);color.fillStyle='rgba(34,37,42,.6)';color.beginPath();color.arc(px,py,1.3*thin,0,7);color.fill();relief.fillStyle=grey(72);relief.beginPath();relief.arc(px,py,1.6*thin,0,7);relief.fill()
  }
 }
 // Louvred outlet or mesh grille.
 function vent(x,d,w,h,slats,view=top,turn=0){
  tick('havalandırma ızgarası')
  const [cx,cy]=view([x,d]),[ax]=view([x+w,d]),[,by]=view([x,d+h]),pw=Math.abs(ax-cx),ph=Math.abs(by-cy)
  for(const [c,back,bar] of [[color,'#292c30','#606367'],[relief,grey(70),grey(160)],[gloss,grey(190),grey(120)]]){
   c.save();c.translate(cx,cy);c.rotate(turn);c.fillStyle=back;c.fillRect(-pw/2,-ph/2,pw,ph);c.fillStyle=bar
   for(let i=0;i<slats;i++)c.fillRect(-pw/2,-ph/2+(i+.35)*ph/slats,pw,ph/slats*.32)
   c.strokeStyle=c===color?'#2c3036':c===relief?grey(150):grey(140);c.lineWidth=1.3;c.strokeRect(-pw/2,-ph/2,pw,ph);c.restore()
  }
 }
 // Round fitting: cap, ground point, jacking point.
 function cap(x,d,radius,view=top){
  tick('yuvarlak kapak')
  const [px,py]=view([x,d])
  color.fillStyle='#484b4f';color.beginPath();color.arc(px,py,radius,0,7);color.fill();color.strokeStyle='rgba(30,33,38,.75)';color.lineWidth=1.2*thin;color.stroke()
  color.beginPath();color.moveTo(px-radius*.6,py);color.lineTo(px+radius*.6,py);color.stroke()
  relief.fillStyle=grey(100);relief.beginPath();relief.arc(px,py,radius,0,7);relief.fill();relief.strokeStyle=grey(50);relief.lineWidth=1.4*thin;relief.stroke()
  gloss.fillStyle=matte(80);gloss.beginPath();gloss.arc(px,py,radius,0,7);gloss.fill()
 }
 function note(text,x,d,size=8,turn=0,view=top,tone='rgba(172,178,186,.82)'){
  tick('uyarı yazısı')
  const [px,py]=view([x,d]);color.save();color.translate(px,py);color.rotate(turn);color.fillStyle=tone;color.font='700 '+(size*(thin<.6?.5:.66))+'px Arial';color.textAlign='center';color.textBaseline='middle';color.fillText(text,0,0);color.restore()
 }
 // Air and fluid staining carried aft from an outlet.
 function streak(x,d,length,width=.07,alpha=.2){
  tick('akıntı izi')
  const [a,b]=top([x,d]),[,e]=top([x,d+length]),g=color.createLinearGradient(0,b,0,e),wide=width*W/WIDE
  g.addColorStop(0,'rgba(36,36,38,'+alpha+')');g.addColorStop(1,'rgba(36,36,38,0)')
  color.fillStyle=g;color.beginPath();color.moveTo(a-wide/2,b);color.lineTo(a+wide/2,b);color.lineTo(a+wide*.15,e);color.lineTo(a-wide*.15,e);color.fill()
 }
 const sides=f=>{for(const s of [-1,1])f(s)}
 const M=(s,pts)=>pts.map(([x,d])=>[s*x,d])

 // --- coating: the large patches and the pale frames seen in photographs
 patch([[0,0],[.55,1.5],[.7,2.7],[.35,2.95],[0,2.7],[-.35,2.95],[-.7,2.7],[-.55,1.5]],'#4f5255',132,top,false)
 sides(s=>{
  patch(M(s,[[.62,6.6],[1.25,7.4],[1.9,8.7],[1.5,9.9],[.85,8.6]]),'#4c4f53',84)
  patch(M(s,[[.5,3.4],[1.05,4.8],[.9,6.4],[.55,5.2]]),'#505357',92)
  // the dark field across each wing
  patch(M(s,[[2.45,9.6],[3.7,10.6],[4.1,11.3],[5.75,12.55],[5.8,13.15],[4.9,13.15],[4.3,13.6],[3.1,13.8],[2.45,12.9],[2.75,11.6]]),'#4a4d51',86)
  patch(M(s,[[2.2,13.35],[3.1,14.3],[2.2,14.9]]),'#4f5256',128)
  patch(M(s,[[.32,10.2],[1.22,11.3],[1.5,13.4],[.98,14.7],[.34,13]]),'#4c4f53',80)
  patch(M(s,[[1.72,14.6],[2.3,15.2],[2.25,17],[1.76,16.4]]),'#4e5155',100)
  patch(M(s,[[2.75,15.35],[3.85,16.35],[3.8,16.95],[3.05,18.0],[2.75,17.5]]),'#494c50',88)
  patch(M(s,[[.5,13.9],[1.45,14.5],[1.45,16.4],[.45,16.4]]),'#4b4d50',130)
  // chine, leading edge, tip, trailing edge, stabilator frames
  band(M(s,[[0,0],[.34,.7],[.8,3],[1.1,5.9],[1.3,7],[2,8.2],[1.82,8.35],[1.14,7.15],[.94,5.9],[.68,3.05],[.26,.85]]))
  band(M(s,[[2.05,7.85],[6.45,11.9],[6.8,12.25],[6.8,12.65],[6.4,12.45],[5.55,11.7],[5.35,11.8],[2.05,8.75]]))
  band(M(s,[[6.8,13.7],[6.45,14.05],[2.6,15.15],[2.6,14.45],[3.4,14.25],[3.45,13.95],[5.3,13.45],[5.4,13.75],[6.8,13.3]]))
  band(M(s,[[2.3,14.15],[2.95,14.75],[4.45,16.1],[4.45,16.45],[2.95,15.2],[2.3,14.65]]))
  band(M(s,[[4.45,17.15],[2.95,18.9],[2.3,18.35],[2.3,17.85],[2.95,18.35],[4.45,16.7]]))
 })
 patch([[0,6.9],[.5,8],[.38,9.4],[0,10.1],[-.38,9.4],[-.5,8]],'#4d5054',96)

 // --- joints: the long ones along the body and wings
 saw(-.6,.6,2.7,3);saw(-.85,.85,7.25,4);saw(-1.6,1.6,10.2,6);saw(-1.7,1.7,12.6,6);saw(-1.45,1.45,15.15,5);saw(-1.45,1.45,16.35,6,.2)
 sides(s=>{
  for(const line of [[[2.15,8],[6.78,12.2]],[[2.4,9.25],[6.5,12.9]],[[2.3,13.6],[6.7,13.2]],[[3.4,13.5],[3.4,14.75]],[[5.3,13.3],[5.3,14.2]],
   [[1.3,7],[1.6,14.8]],[[2.4,14.4],[4.3,16.1]],[[.27,8.2],[.27,15.2]],[[.5,9.4],[.5,14.4]],[[1.25,9.1],[1.25,15.2]],[[2.05,9],[2.05,14.6]],
   [[3,9.7],[3,13.6]],[[4.2,10.7],[4.2,13.45]],[[5.3,11.65],[5.3,13.3]],[[3,15.1],[3,18.3]],[[2.55,14.9],[4.1,16.4]],[[2.6,18],[4.25,16.9]],[[.62,3.2],[.3,.9]]]){seam(M(s,line));tick('panel derzi')}
  saw(s*2.3,s*4.6,12.4,3);saw(s*2.2,s*5.9,11.7,5,.1);saw(s*.55,s*1.2,9.9,2,.1)
  for(const line of [[[2.2,8.1],[6.6,12.15]],[[2.45,13.75],[6.6,13.35]],[[.34,8.4],[.34,15]],[[1.32,9.3],[1.6,14.6]],[[2.12,9.2],[2.12,14.4]],[[3.08,9.9],[3.08,13.5]],[[4.28,10.9],[4.28,13.35]],[[2.4,15.2],[2.4,18.1]]])rivets(M(s,line))
 })

 // --- the upper body behind the canopy
 patch([[-.2,8.75],[0,8.55],[.2,8.75],[.14,9.75],[-.14,9.75]],'#606367',120,top,false)
 seam([[-.2,8.75],[0,8.55],[.2,8.75],[.14,9.75],[-.14,9.75],[-.2,8.75]])
 sides(s=>{seam(M(s,[[.06,9.85],[.34,10.5]]),top,2.4);tick('yakıt ikmal çizgisi')})
 note('FUEL RECEPTACLE',0,10.05,7)
 sides(s=>{
  // the two pale doors at the roots of the fins
  hatch(s*1.02,12.05,.34,.95,false,'#6f7276')
  vent(s*1.16,8.55,.3,.62,9,top,s*-.5)
  vent(s*.86,13.55,.34,.5,7)
  vent(s*.86,14.35,.34,.26,4)
  hatch(s*.62,11.15,.36,.7,true)
  hatch(s*.9,10.55,.3,.45)
  hatch(s*.38,12,.18,.55,true)
  hatch(s*.95,15.6,.5,.55,true)
  hatch(s*.4,15.75,.2,.4)
  hatch(s*1.75,11.3,.3,.9,true)
  hatch(s*1.8,13.3,.34,.5)
  hatch(s*.16,11,.14,.36)
  cap(s*1.45,10.6,3.4);cap(s*1.6,12.9,2.6);cap(s*.72,9.6,2.6);cap(s*.3,14.7,2.2)
  streak(s*.86,13.8,2.2,.3,.16);streak(s*1.16,8.9,1.5,.22,.13);streak(s*1.02,12.55,1.6,.2,.1)
  note('NO STEP',s*5,13.62,8);note('NO STEP',s*3.6,14.62,8);note('NO STEP',s*3.3,18.25,7,-s*.7);note('NO STEP',s*3.7,11.05,8,s*.73)
  note('NO STEP',s*.98,12.95,7,s*1.5708);note('NO HANDHOLD',s*3.35,16.9,6,s*1.5708)
  note('LIFT HERE',s*1.45,10.85,6);note('GND',s*.72,9.82,5);note('HYD',s*1.8,13.68,5);note('ENG ACCESS',s*.95,16,6)
  color.setLineDash([7,5]);stroke(color,M(s,[[1.75,9.9],[1.75,13.6],[2.5,14.2]]).map(top),'rgba(160,166,174,.55)',1.3);color.setLineDash([]);tick('yürüme sınırı')
  // wing: actuator covers, drains and fasteners
  for(const [x,d,w,h] of [[2.75,10.6,.34,.5],[3.55,11.45,.3,.42],[4.55,12.2,.26,.36],[2.7,12.95,.4,.3],[3.9,12.85,.34,.28],[5.6,12.7,.2,.24],[2.75,13.95,.3,.34]])hatch(s*x,d,w,h,w>.32)
  for(const [x,d] of [[2.5,10],[3.2,11.9],[4,11.8],[4.9,12.75],[5.9,12.55],[2.6,12.1],[3.55,13.25]])cap(s*x,d,2)
  for(const x of [2.9,3.9,5,6])streak(s*x,13.35+(x<3?.3:0),.55,.05,.18)
  // stabilator
  hatch(s*2.75,16.4,.28,.6);cap(s*2.55,16,2.2);cap(s*3.6,16.75,1.8)
 })
 // single ones: gun door on the right, APU outlet on the left
 hatch(1.78,8.75,.26,.8,true,'#484b4f');note('GUN',1.78,9.3,6);streak(1.78,9.15,1.4,.18,.24)
 vent(-1.85,10.7,.3,.4,6);streak(-1.85,10.9,1.8,.26,.28);note('APU EXHAUST',-1.85,10.38,5)
 hatch(0,11.6,.34,.55,true);vent(0,14.3,.2,.34,5);cap(0,8.35,2.4)
 // nose: air-data and antenna plates
 sides(s=>{hatch(s*.3,1.9,.16,.34);hatch(s*.45,4.1,.2,.55,true);cap(s*.18,1.2,1.6);cap(s*.5,2.9,1.8)})
 hatch(0,1.35,.26,.5,true)

 // --- national insignia in light grey, upper left wing
 function star(cx,cy,r){
  tick('ulusal işaret')
  color.strokeStyle='#959ba3';color.lineWidth=r*.16;color.strokeRect(cx-r*2.05,cy-r*.45,r*4.1,r*.9)
  color.fillStyle='#383c43';color.beginPath();color.arc(cx,cy,r*1.02,0,7);color.fill();color.stroke()
  color.fillStyle='#a3a8af';color.beginPath()
  for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.37:r*.92;i?color.lineTo(cx+q*Math.cos(a),cy+q*Math.sin(a)):color.moveTo(cx+q*Math.cos(a),cy+q*Math.sin(a))}
  color.closePath();color.fill()
 }
 star(X(-4.45),Z(11.95),22)

 // --- side projection: fins, intake walls, nose and body flanks
 patch([[12.35,2.5],[15.9,2.5],[15.4,4.6],[14.55,4.62]],'#4c4f53',92,flank)
 patch([[12.7,2.7],[13.45,2.75],[14.35,3.3],[15.1,4.25],[14.75,4.55],[14.05,4.2],[13.7,3.55],[12.85,3.15]],'#424549',80,flank)
 band([[11.75,2.3],[14.4,4.92],[14.8,4.92],[12.35,2.3]],flank)
 band([[16.45,2.3],[15.6,4.92],[15.3,4.92],[15.9,2.3]],flank)
 band([[14.4,4.92],[15.6,4.92],[15.52,4.66],[14.46,4.66]],flank)
 for(const line of [[[12.9,2.45],[14.9,4.55]],[[15.25,2.55],[15.05,4.55]],[[12.6,2.75],[15.8,2.75]],[[13.6,3.6],[15.6,3.6]],[[14.4,4.3],[15.45,4.3]]]){seam(line,flank);rivets(line,.16,flank)}
 hatch(13.3,2.62,.5,.2,false,undefined,flank);hatch(14.3,2.95,.4,.3,false,undefined,flank);hatch(15.45,3.1,.24,.6,false,undefined,flank)
 cap(12.7,2.6,2,flank);cap(15.6,2.55,2,flank)
 patch([[6.3,1.55],[8.6,1.55],[9.9,2.15],[7.4,2.2]],'#4d5054',90,flank)
 patch([[10.4,1.5],[13.6,1.7],[12.6,2.3],[10.9,2.2]],'#4f5256',100,flank)
 patch([[2.4,2.0],[5.4,1.75],[5.9,2.45],[3.4,2.55]],'#505256',104,flank)
 for(const d of [3.1,5.4,7.6,10.4,13.2]){seam(d>12?[[d,1.4],[d+.42,2.2]]:[[d,1.4],[d+.5,2.3],[d,3.1]],flank);rivets(d>12?[[d+.08,1.4],[d+.5,2.2]]:[[d+.08,1.4],[d+.58,2.3],[d+.08,3.1]],.15,flank)}
 for(const line of [[[1.2,2.3],[5.8,2.3]],[[7,1.75],[13.8,1.75]],[[9.2,2.05],[15.4,2.05]],[[11.4,2.4],[16.6,2.3]]])seam(line,flank)
 for(const [d,y,w,h,t] of [[2.0,2.55,.5,.22,0],[4.0,1.95,.7,.3,1],[6.6,1.75,.6,.26,1],[8.0,2.0,.5,.28,0],[9.7,1.65,.8,.24,1],[11.2,1.9,.55,.3,0],[12.3,1.6,.7,.2,1],[14.0,1.95,.6,.26,1],[15.3,1.85,.5,.22,0],[10.4,2.25,.4,.2,0]])hatch(d,y,w,h,!!t,undefined,flank)
 for(const [d,y] of [[2.9,1.9],[8.9,1.6],[10.9,1.55],[13.1,2.2],[14.7,2.25],[16.1,2.15]])cap(d,y,2,flank)
 vent(9.0,2.3,.55,.16,4,flank);vent(13.5,2.25,.42,.14,3,flank)
 // formation of the side insignia
 {const [cx,cy]=flank([8.55,2.0]);star(cx,cy,10)}

 // skin mottling so no patch is a dead flat tone
 for(let i=0;i<1400;i++){
  const x=rand()*W,y=rand()*H,r=4+rand()*22,light=rand()<.5
  for(const [c,tone,alpha] of [[color,light?'106,110,116':'34,37,42',.085],[gloss,light?'170,170,170':'50,50,50',.12]]){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+tone+','+alpha+')');g.addColorStop(1,'rgba('+tone+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
 }
 const [map,roughnessMap,bumpMap]=sheets.map(({el},i)=>{const t=new T.CanvasTexture(el);if(!i)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})
 // The body in the wing's manner: dark fields, pale strips with a row of fasteners
 // down each edge, fine joints and access panels held at the corners.
 const strip=(pts,view=top,step=.14)=>{ // pts: left edge out, right edge back
  band(pts,view);const h=pts.length/2,inset=(a,b)=>a.map((v,k)=>v+(b[k]-v)*.16)
  const l=pts.slice(0,h),r=pts.slice(h).reverse()
  rivets(l.map((q,k)=>inset(q,r[k])),step,view);rivets(r.map((q,k)=>inset(q,l[k])),step,view)
 }
 sides(s=>{
  for(const f of [[[.16,8.3],[.56,8.5],[.56,10.05],[.16,10.2]],[[.16,10.5],[.56,10.4],[.56,12.4],[.16,12.5]],[[.72,8.9],[1.36,9.3],[1.36,11],[.72,10.9]],[[.72,11.2],[1.36,11.3],[1.36,13.3],[.72,13.2]],[[.72,13.6],[1.36,13.7],[1.36,15.8],[.72,15.8]]])patch(M(s,f),'#4a4d51',88)
  // shoulder strip, hump strip and the frames between them
  strip(M(s,[[1.46,8.5],[1.5,11],[1.46,14],[1.4,16.5],[1.58,16.5],[1.66,14],[1.7,11],[1.66,8.7]]))
  strip(M(s,[[.6,8.2],[.6,11],[.62,15.4],[.7,15.4],[.68,11],[.68,8.4]]),top,.2)
  hatch(s*1.04,9.9,.34,.5);hatch(s*.36,9.3,.26,.5);hatch(s*1.04,12.3,.36,.6,true);hatch(s*.36,11.5,.26,.6);hatch(s*1.04,14.6,.36,.55);hatch(s*1.5,7.7,.28,.42)
  cap(s*.86,11.4,2);cap(s*1.22,13.5,2);cap(s*.36,13.2,2)
  note('NO STEP',s*1.04,10.35,6);note('NO STEP',s*1.04,13.05,6)
 })
 strip([[-1.44,10.98],[0,10.7],[1.44,10.98],[1.44,11.14],[0,10.86],[-1.44,11.14]])
 strip([[-1.44,13.38],[0,13.1],[1.44,13.38],[1.44,13.54],[0,13.26],[-1.44,13.54]])
 strip([[-.6,7.9],[0,7.72],[.6,7.9],[.6,8.06],[0,7.9],[-.6,8.06]])
 // Flanks: a pale strip under the chine and corner-fastened panels.
 strip([[1.6,2.2],[4.6,2.16],[9.6,2.08],[15.6,2.02],[15.6,1.93],[9.6,1.98],[4.6,2.06],[1.6,2.12]],flank,.16)
 for(const [d,y,w,h] of [[3.5,1.88,.5,.24],[6.2,1.8,.44,.24],[10.7,1.76,.46,.2],[13.4,1.76,.5,.2]])hatch(d,y,w,h,false,undefined,flank)
 // Belly: kept in the empty corner of the sheet ahead of the right wing.
 const below=([x,d])=>top([5+x*.55,d*.42+.1])
 area(color,[[-2.3,-.1],[2.3,-.1],[2.3,17],[-2.3,17]].map(below),'#505357')
 for(const s of [-1,1]){
  strip(M(s,[[1.05,3.2],[1.05,16.2],[1.17,16.2],[1.17,3.2]]),below,.22)
  for(const [x,d,w,h] of [[.45,4.6,.4,.7],[.45,6.6,.4,.7],[1.5,9.2,.34,.7],[1.5,11,.34,.7],[.5,13.6,.42,.7],[1.5,14.2,.34,.6],[.5,15.3,.42,.7]])hatch(s*x,d,w,h,false,undefined,below)
 }
 for(const d of [3.4,5.5,7.6,13,14.6])strip([[-1.05,d],[1.05,d],[1.05,d+.16],[-1.05,d+.16]],below,.22)
 // Age: sheets that differ by a hair, hand marks where crews walk, and fine
 // dirt drawn along the airflow (down the sheet above, across it below).
 for(let i=0;i<150;i++){
  const w=14+rand()*46,h=18+rand()*60,x=rand()*W,y=rand()*TOP,up=rand()<.5
  color.fillStyle=up?'rgba(128,132,138,.045)':'rgba(24,26,30,.055)';color.fillRect(x,y,w,h);gloss.fillStyle=up?'rgba(120,120,120,.10)':'rgba(230,230,230,.08)';gloss.fillRect(x,y,w,h)
 }
 for(let i=0;i<2600;i++){
  const side=rand()<.25,x=rand()*W,y=side?TOP+rand()*SIDE:rand()*TOP,len=10+rand()*rand()*70,up=rand()<.42
  const g=side?color.createLinearGradient(x,0,x+len,0):color.createLinearGradient(0,y,0,y+len),t=up?'150,154,160':'16,17,20'
  g.addColorStop(0,'rgba('+t+','+(.05+rand()*.10)+')');g.addColorStop(1,'rgba('+t+',0)');color.fillStyle=g
  const w=.3+rand()*1.1;side?color.fillRect(x,y,len,w):color.fillRect(x,y,w,len)
 }
 for(let i=0;i<900;i++){const x=rand()*W,y=rand()*H;color.fillStyle=rand()<.35?'rgba(170,174,180,.20)':'rgba(18,20,24,.22)';color.beginPath();color.arc(x,y,.25+rand()*.45,0,7);color.fill()}
 return {map,roughnessMap,bumpMap,count}
}
