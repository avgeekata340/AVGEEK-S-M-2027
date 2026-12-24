import * as T from 'three'
import {V,group,rod,box,mesh,mat,flat,paint,batch,blob,clamp,rng} from './geo.js'
import {items,gun,slots,inspect,valid} from './stores.js'
import {routes} from './airports.js'
import {taxiRoute} from './taxi.js'

function model(type){
 const g=new T.Group(),dark=mat(0x29343b),painted=mat(type==='tank'?0x515b62:type==='drop'?0x596453:0xa3b0b3)
 const trim=mat(0xf7bc4a),tube=(m,a,b,r,R=r)=>rod(g,m,[0,0,a],[0,0,b],r,R,16)
 const r=type==='tank'?.31:type==='ir'?.2:type==='air'?.095:.167
 const l=type==='tank'?1.99:type==='ir'?.76:type==='drop'?1:1.42
 tube(painted,-l*.65,l*.58,r)
 tube(painted,-l,-l*.65,r*.19,r)
 tube(dark,l*.58,l,r,r*.38)
 tube(trim,-l*.6,-l*.54,r+.004)
 if(type==='ir')tube(mat(0x1e87af,.8,.18),-l-.06,-l*.78,.083,.146)
 else if(type!=='tank')for(let i=0;i<4;i++){
  const fin=group(g);fin.rotation.z=i*Math.PI/2+.785
  box(fin,dark,r*.96,0,l*.78,r*1.78,.025,.36)
  if(type==='glide'||type==='dart')box(fin,painted,r,0,.09,r*1.66,.022,.67)
 }
 return batch(g,false)
}

export function payload(scene,root,f,el,notify,clear,startRange,checkpoint){
 const templates={},rack=group(root),mounts=slots.map(n=>{
  const a=Math.abs(n),y=a?1.43+a*.041:.39
  const m=group(rack,n*1.29,y,a?.32+a*.39:.38)
  box(m,mat(0x38434a),0,a?.23:.24,0,.11,a?.42:.32,1.12)
  return m
 })
 const apron=routes.map(r=>taxiRoute(r).path[0])
 const dialog=el('loadout'),arm=el('arm'),panel=el('weapons')
 const empty=()=>Array(7).fill(-1)
 let plan=empty(),draft=[],slot=0,sel=0,locked=false,ir=false,zoom=1,look=0,tilt=0,active=null
 const training=group(scene),fall=group(scene)
 const grid=paint(1024,1024,c=>{
  c.fillStyle='#655c46';c.fillRect(0,0,1024,1024)
  const rand=rng(13)
  for(let i=0;i<17000;i++){c.fillStyle=i%2?'#e9bb7c14':'#412a1919';c.fillRect(rand()*1024,rand()*1024,rand()*23,rand()*9)}
  c.strokeStyle='#d7c79477';c.lineWidth=2;c.strokeRect(0,0,1024,1024)
  for(let i=0;i<3;i++){c.beginPath();c.arc(512,512,50+i*63,0,7);c.strokeStyle=i===1?'#ed7e44':'#ecdbbd';c.lineWidth=13;c.stroke()}
 })
 grid.wrapS=grid.wrapT=T.RepeatWrapping;grid.repeat.set(240,240)
 mesh(training,new T.PlaneGeometry(144000,144000),flat(0xffffff,{map:grid})).rotation.x=-Math.PI/2
 training.visible=false
 const explosion=group(scene),rand=rng(77)
 const haze=blob('#ffffff'),glow=blob('#ffffff',21)
 const clouds=Array.from({length:52},(_,i)=>{
  const obj=new T.Sprite(new T.SpriteMaterial({map:i<26?glow:haze,transparent:true,depthWrite:false,toneMapped:false}))
  obj.renderOrder=i<26?2:1
  explosion.add(obj)
  return {obj,v:V(rand()-.5,rand()*.76,rand()-.5),size:rand()*.55+.48}
 })
 const ripple=mesh(explosion,new T.RingGeometry(.91,1,60),flat(0xffc57a,{transparent:true,depthWrite:false,side:T.DoubleSide}))
 ripple.rotation.x=-Math.PI/2;explosion.visible=false
 function setRack(){
  for(const [i,m] of mounts.entries()){
   m.visible=f.load[i]>=0
   if(m.children.length>1)m.remove(m.children[1])
   if(!m.visible)continue
   const type=items[f.load[i]].type
   templates[type]??=model(type);m.add(templates[type].clone())
  }
  f.loadBalance=inspect(f.load.map(id=>id===0||id===1?-1:id)).balance||0
  el('eye').hidden=!f.load.includes(1)
  el('ordnance').hidden=f.onGround
  el('arm').hidden=f.onGround
  armList()
 }
 function reset(restore=false){
  sel=-1
  if(restore&&valid(f.plan))plan=f.plan.slice()
  f.plan=plan.slice()
  if(!restore||!Array.isArray(f.load)||!f.load.every((v,i)=>v===-1||v===plan[i])||f.load.length!==7){f.load=plan.slice();f.rounds=6}
  ir=false;zoom=1;look=tilt=0;active=null;fall.clear();explosion.visible=false
  panel.hidden=true;training.visible=!!f.training
  el('eye').setAttribute('aria-pressed','false')
  el('mapLive').hidden=!!f.training
  el('fieldTag').hidden=!f.training
  setRack()
 }
 function atApron(){return f.onGround&&f.speed<.6&&apron.some(p=>Math.hypot(p.x-f.pos.x,p.z-f.pos.z)<130)}
 function open(inFlight){
  locked=inFlight
  if(locked&&!atApron()){notify('İkmal için apronda dur');return}
  clear();draft=plan.slice();slot=0
  el('practice').hidden=locked;el('equip').textContent=locked?'İkmal et':'Yükü kaydet'
  el('filterLoad').value='';el('categoryLoad').value='';draw();dialog.showModal()
 }
 const names=Array.from(new Set(items.map(a=>a.category)))
 for(const n of names)el('categoryLoad').add(new Option(n,n))
 function draw(){
  const {total,balance,error}=inspect(draft)
  el('stations').innerHTML=draft.map((id,i)=>'<button data-slot="'+i+'" aria-pressed="'+(i===slot)+'"><small>'+(i===3?'MERKEZ':(i<3?'SOL ':'SAĞ ')+Math.abs(slots[i]))+'</small>'+(items[id]?.name||'＋')+'</button>').join('')
  el('balance').textContent='Yük '+total+' / 14   ·   Denge '+(balance>0?'+':'')+balance+' / ±5'
  el('limit').textContent=error||'Uygun'
  el('limit').style.color=error?'#ff9b7d':'#82e4c1'
  el('equip').disabled=el('practice').disabled=!!error
  const q=el('filterLoad').value.toLocaleUpperCase('tr'),cat=el('categoryLoad').value
  el('catalog').innerHTML=items.map((o,i)=>((!cat||o.category===cat)&&(o.name+' '+o.category).toLocaleUpperCase('tr').includes(q))?
   '<button data-store="'+i+'" '+(i===gun?'disabled':'')+'><small>'+o.category+'</small>'+o.name+'<em>'+(o.type==='air'?'Çevrimdışı · pasif':i===gun?'Sabit · 6 seri':o.cost+' puan')+'</em></button>':'').join('')||'Eşleşme bulunamadı'
 }
 el('stations').onclick=e=>{const b=e.target.closest('button');if(b){slot=+b.dataset.slot;draw()}}
 el('catalog').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  draft[slot]=+b.dataset.store
  const next=[6,5,4,3,2,1,0].map(i=>slot>3?6-i:i).find(i=>draft[i]<0)
  if(next!==undefined)slot=next
  draw()
 }
 el('filterLoad').oninput=el('categoryLoad').onchange=draw
 el('unload').onclick=()=>{draft[slot]=-1;draw()}
 el('preset').onclick=()=>{draft=[8,13,0,1,0,13,8];draw()}
 el('clearLoad').onclick=()=>{draft=empty();draw()}
 el('cancelLoad').onclick=()=>dialog.close()
 function apply(){
  plan=draft.slice();dialog.close()
  el('chooseLoad').textContent='Yük · '+plan.filter(i=>i>=0).length
  if(locked){reset();checkpoint(f);notify('İkmal tamamlandı')}
 }
 el('equip').onclick=apply
 el('practice').onclick=()=>{apply();startRange()}
 el('chooseLoad').onclick=()=>open(false)
 el('refill').onclick=()=>open(true)
 const bomb=el('bomb')
 const isBomb=id=>['drop','glide'].includes(items[id]?.type)
 bomb.onclick=()=>{
  const choices=f.load.filter(isBomb)
  if(!choices.length)return
  if(!choices.includes(sel))sel=choices[0]
  armList();fire()
 }
 function armList(){
  const n=f.load.filter(isBomb).length
  bomb.textContent='Bomba · '+n
  bomb.disabled=!!active||!n
  const ids=[...new Set(f.load.filter(i=>items[i]?.usable)),gun]
  if(!ids.includes(sel)||sel===gun&&!f.rounds)sel=ids[0]
  const count=i=>i===gun?f.rounds:f.load.filter(id=>id===i).length
  el('ammoList').innerHTML=ids.map(i=>'<button data-id="'+i+'" aria-pressed="'+(i===sel)+'">'+items[i].name+' × '+count(i)+'</button>').join('')
  arm.textContent=(sel===gun?'Top':items[sel].type==='drop'?'Bırak':'Kullan')+' · '+count(sel)
  arm.disabled=!!active||!count(sel)
 }
 el('ammoList').onclick=e=>{const b=e.target.closest('button');if(b){sel=+b.dataset.id;armList();panel.hidden=true}}
 el('ordnance').onclick=()=>panel.hidden=!panel.hidden
 function fire(){
  if(f.onGround||active||dialog.open)return
  if(f.agl<90||f.agl>2600||Math.abs(f.roll)>1.2){notify('Oyun sınırı · 90–2600 m · Kanatları düzleştir');return}
  const id=sel,i=f.load.indexOf(id)
  const start=V(0,1.8,-4).applyQuaternion(f.att).add(f.pos)
  if(id===gun){
   if(f.rounds<=0)return
   f.rounds--
   mesh(fall,new T.SphereGeometry(.36,8,6),flat(0xffcc66))
  }else{
   if(i<0||!items[id].usable)return
   start.copy(mounts[i].position).applyQuaternion(f.att).add(f.pos)
   fall.add(mounts[i].children[1].clone());f.load[i]=-1
  }
  const end=start.clone().addScaledVector(f.vel,1.1);end.y=f.surface(end.x,end.z)+.6
  active={start,end,time:f.time,id,duration:id===gun?.54:items[id].type==='dart'?1.56:2.15,att:f.att.clone()}
  fall.position.copy(start);fall.visible=true;panel.hidden=true;setRack();checkpoint(f)
 }
 arm.onclick=fire
 function camera(on){ir=on&&f.load?.includes(1);el('eye').setAttribute('aria-pressed',String(!!ir))}
 el('eye').onclick=()=>camera(!ir)
 function update(cam){
  const ground=!!f.onGround
  el('ordnance').hidden=arm.hidden=ground
  bomb.hidden=ground||!f.plan?.some(isBomb)
  if(ground)panel.hidden=true
  el('refill').hidden=!atApron()||f.training
  const shot=active
  if(shot){
   const {start,end,time,id,duration,att}=shot
   const t=f.time-time,u=clamp(t/duration),s=items[id].scale
   fall.position.lerpVectors(start,end,u);fall.position.y=start.y+(end.y-start.y)*u*u
   fall.quaternion.copy(att);fall.rotateX(-u*1.23)
   if(t>=duration){
    fall.visible=false;explosion.visible=true;explosion.position.copy(end)
    const a=(t-duration)/2
    for(const [i,{obj,v,size}] of clouds.entries()){
     const flame=i<26
     obj.position.copy(v).multiplyScalar(s*41*Math.sqrt(a))
     obj.position.y+=a*(flame?5:19)
     obj.material.color.set(flame?(i%3?0xff7026:0xffe08b):0x524a47)
     obj.material.opacity=flame?clamp(1.35-a*2.8):.77*Math.sin(Math.PI*clamp(a))**.7
     obj.scale.setScalar(s*size*(flame?17:29)*(.65+a))
    }
    ripple.scale.setScalar(55*s*Math.sqrt(a));ripple.material.opacity=clamp(1-2*a)
    if(a>=1){active=null;fall.clear();explosion.visible=false;armList()}
   }
   if(!ir){
    const d=fall.position.clone()
    cam.position.copy(d).add(V(8+u*49,5+u*27,12+u*57))
    cam.up.set(0,1,0);cam.lookAt(d);cam.fov=44;cam.near=.3;cam.updateProjectionMatrix()
   }
  }
  if(ir){
   root.visible=false
   cam.position.copy(f.pos);cam.position.y+=.8
   cam.quaternion.copy(f.att);cam.rotateY(look);cam.rotateX(-1.25+tilt)
   cam.fov=48/zoom;cam.near=.25;cam.updateProjectionMatrix()
  }
  el('sim').style.filter=ir?'grayscale(1) invert(1) contrast(1.35)':''
  el('irView').hidden=!ir
  if(ir)el('irView').textContent='IR  /  '+zoom.toFixed(1)+'×'
  return ir||!!shot
 }
 return {reset,update,training,fire,camera,atApron,get ir(){return ir},
 orbit(dx,dy){look-=dx*.006/zoom;tilt=clamp(tilt-dy*.004/zoom,-.29,1.37)},
 closer(d){zoom=clamp(zoom*Math.exp(-d*.001),1,80)}}
}
