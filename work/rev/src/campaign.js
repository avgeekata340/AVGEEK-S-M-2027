import * as T from 'three'
import {V,group,mat,flat,rod,box,bulb,mesh,clamp} from './geo.js'
import {items} from './stores.js'
import {rank,missions as baseMissions,tasks} from './episodes.js'

async function request(op,data={}){
 let response
 try{response=await fetch('/api/story/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-Avgeek':'story'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})}catch{}
 if(!response?.headers.get('content-type')?.includes('application/json'))throw Error('Story Mode için oyun sunucusu gerekli. Serbest Uçuş çevrimdışı da çalışır.')
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{code:response.status})
 return result
}

export function campaign(scene,f,el,audio,prefs,notify,prepare,launch,finish,free){
 const missions=f.phantom?baseMissions.map(m=>{
  const air=[2,3,7,items.findIndex(o=>o.name==='AIM-4 Falcon')][m.id%4]
  return {...m,air,plan:m.plan.map(id=>id===m.air?air:id)}
 }):baseMissions
 const dialog=el('career'),form=el('access'),report=el('debrief'),contact=el('contact')
 const set=(id,t)=>{if(el(id).textContent!==t)el(id).textContent=t}
 const samples={W:[.05,4.42],order:[5.08,4.8],P:[10.5,2.05],R:[13.3,2.1],E:[16.35,2.24],S:[19.48,2.32],G:[22.6,3.65],
  first:[26.72,4.12],second:[31.55,4.4],atlas:[36.3,3.97],deniz:[40.55,3.9],B:[44.8,3.8],H:[49,3.85],M:[53.3,3.9],D:[57.55,3.88],depart:[61.8,4.04]}
 let bytes,buffer,source,volume,serial=0
 function loadRadio(){
  bytes??=fetch('konya/story.wav').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 }
 function stopVoice(){
  serial++
  if(source){source.stop();source.disconnect();source=null}
  if(globalThis.speechSynthesis?.speaking)speechSynthesis.cancel()
 }
 async function voice(key,text,who){
  stopVoice()
  const ticket=serial
  await Promise.resolve()
  const ctx=audio.context
  if(ctx&&samples[key]){
   try{
    loadRadio()
    buffer??=bytes.then(b=>b&&ctx.decodeAudioData(b))
    const data=await buffer
    if(ticket!==serial||audio.muted||!prefs.radio)return
    if(data){
     if(!volume){volume=ctx.createGain();volume.connect(ctx.destination)}
     volume.gain.value=clamp(prefs.radio)*.83
     source=ctx.createBufferSource();source.buffer=data;source.connect(volume)
     source.start(0,...samples[key]);return
    }
   }catch{}
  }
  if(ticket!==serial||audio.muted||!prefs.radio||!globalThis.speechSynthesis)return
  const native=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('tr'))
  if(native.length){
   const line=new SpeechSynthesisUtterance(text)
   line.lang='tr-TR';line.voice=native[who==='Pilot'?1:0]||native[0]
   line.volume=clamp(prefs.radio);speechSynthesis.speak(line)
  }
 }
 let pilot=null,chosen=0,mission=null,load=null,part=0,hp=3,since=0,phase=0,selected=false,done=false,hitAt=null
 let incoming=null,nextAttack=0,radioUntil=0,progress=0,last=0,saving=false,won=false
 const title=()=>rank(pilot.level)+' '+pilot.name
 function select(i){
  chosen=i
  const m=missions[i]
  for(const b of el('assignments').children)b.setAttribute('aria-pressed',String(+b.dataset.index===i))
  set('sector','GÖREV '+String(i+1).padStart(2,'0')+'   /   '+m.zone)
  set('episode',m.name);set('brief',m.brief)
  el('objectives').innerHTML=[...m.steps].map(c=>'<li>'+tasks[c]+'</li>').join('')
  set('kit',[...new Set(m.plan.filter(i=>i>=0))].map(i=>m.plan.filter(x=>x===i).length+' × '+items[i].name).join('  ·  '))
 }
 function desk(){
  form.hidden=!!pilot;el('desk').hidden=el('signOut').hidden=!pilot
  if(!pilot)return
  set('pilotName',title());el('careerProgress').value=pilot.level
  set('promotion',pilot.level+' / 25 görev  ·  '+(pilot.level>=20?(pilot.level===25?'Hikâye tamamlandı':'Son rütbe'):'Terfiye '+(5-pilot.level%5)+' görev'))
  el('assignments').innerHTML=missions.map((m,i)=>'<button data-index="'+i+'" '+(i>pilot.level?'disabled':'')+'>'+String(i+1).padStart(2,'0')+'　'+m.name+'<small>'+(i<pilot.level?'✓':i===pilot.level?'→':rank(i))+'</small></button>').join('')
  loadRadio();select(Math.min(24,pilot.level))
  el('assignments').children[chosen].scrollIntoView({block:'nearest'})
 }
 async function enter(){
  if(report.open)report.close()
  if(!dialog.open)dialog.showModal()
  if(location.protocol==='file:'){
   form.hidden=true;el('desk').hidden=el('signOut').hidden=true
   set('accountError','Story Mode için hesap sunucusu gerekir. Sunucu paketini veya web sürümünü aç.')
   return
  }
  set('accountError','');pilot=null;desk()
  try{pilot=await request('me');desk()}catch(e){if(e.code!==401)set('accountError',e.message)}
 }
 el('openCareer').onclick=el('missionList').onclick=enter
 el('backFree').onclick=()=>{dialog.close();if(mission)free()}
 dialog.oncancel=()=>{if(mission)free()}
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  const buttons=form.querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true);set('accountError','')
  try{pilot=await request(e.submitter?.value||'login',data);form.reset();desk()}
  catch(e){set('accountError',e.message)}
  finally{buttons.forEach(b=>b.disabled=false)}
 }
 el('signOut').onclick=async()=>{
  try{await request('logout');pilot=null;desk();if(mission){dialog.close();free()}}
  catch(e){set('accountError',e.message)}
 }
 el('assignments').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)select(+b.dataset.index)}
 el('prepare').onclick=()=>prepare(missions[chosen],plan=>{
  dialog.close();report.close();mission=missions[chosen];load=plan.slice();launch()
 })
 report.oncancel=e=>e.preventDefault()
 el('leave').onclick=()=>{report.close();free()}
 el('again').onclick=()=>{report.close();launch()}
 el('advance').onclick=()=>{if(won&&!done)save();else enter()}

 const actors=group(scene),jet=group(actors),site=group(actors),gate=group(actors),flare=group(actors)
 const grey=mat(0x526478),gold=flat(0xffaf47),white=mat(0xd4dddc),dark=mat(0x162534)
 rod(jet,grey,[0,0,-9],[0,0,8],1,1.35,12)
 rod(jet,white,[0,0,-13],[0,0,-9],.08,1,12)
 bulb(jet,dark,0,.85,-5,1,1,3)
 for(const side of [-1,1]){
  const wing=box(jet,grey,side*6,0,.8,13,.55,4.5);wing.rotation.y=-side*.42
  box(jet,gold,side*12,.15,3.5,.9,.6,2.9)
  box(jet,white,side*2.5,0,7,5,.38,2)
  box(jet,grey,side*2,1.5,6,.4,3.5,2.8).rotation.z=-side*.3
 }
 jet.scale.setScalar(2.3)
 const other=jet.clone(),second=el('secondContact')
 actors.add(other)
 let response=0,band=0
 box(site,dark,0,3,0,34,6,30);box(site,grey,0,9,0,14,8,12)
 rod(site,white,[0,12,0],[0,32,0],1.1,.5)
 bulb(site,gold,0,32,0,3)
 for(let j=-1;j<=1;j+=2)box(site,gold,j*11,6,0,2,1,28)
 mesh(gate,new T.TorusGeometry(158,3,8,60),flat(0x67ffda))
 rod(flare,gold,[0,0,0],[0,55,0],2,1);bulb(flare,gold,0,55,0,6)
 const bolt=group(scene)
 bulb(bolt,flat(0xff5a2b),0,0,0,2.5,2.5,9)
 rod(bolt,gold,[0,0,0],[0,0,50],1.6,.1)
 const point=V(),screen=V(),base=V(),right=V(),forward=V(),delta=V()
 let actor=null,kind='',attack=false,elapsed=0
 actors.visible=bolt.visible=false
 function silence(){stopVoice();radioUntil=0;el('comms').hidden=true}
 function say(who,text,key=kind){
  set('speaker',who);set('words',text);el('comms').hidden=false;radioUntil=f.time+Math.max(4,samples[key]?.[1]||0)
  if(audio.muted||!prefs.radio)return
  voice(key,text,who)
 }
 function resetHud(){
  for(const id of ['missionHud','contact','missionList','defend','missiles','focusEnemy'])el(id).hidden=true
  second.hidden=true;actors.visible=bolt.visible=false;document.body.classList.remove('campaign')
 }
 function clear(){if(mission)silence();mission=null;resetHud()}
 function spawn(){
  controls.camera(false);el('weapons').hidden=true
  kind=mission.steps[part];since=f.time;phase=0;selected=false;hitAt=null;progress=0;incoming=null
  attack=kind==='A'||kind==='G'
  contact.setAttribute('aria-pressed','false')
  second.hidden=kind!=='I';other.visible=kind==='I'
  response=(mission.id+part)%2;band=Math.round(f.pos.y)
  actor='WAEID'.includes(kind)?jet:kind==='P'?gate:'SM'.includes(kind)?flare:site
  for(const a of [jet,gate,site,flare])a.visible=a===actor&&!'BH'.includes(kind)
  actors.visible=true;bolt.visible=false;el('defend').hidden=true
  forward.copy(f.vel);forward.y=0;forward.normalize();right.set(-forward.z,0,forward.x)
  base.copy(f.pos).addScaledVector(forward,actor===jet?720:actor===gate?1500:2700)
  if(actor===jet)base.addScaledVector(right,120)
  if(actor===site||actor===flare)base.y=f.surface(base.x,base.z)
  if(actor===gate)gate.rotation.y=Math.atan2(-forward.x,-forward.z)
  point.copy(base);actor.position.copy(base)
  nextAttack=kind==='G'||kind==='D'?4:17
  set('stageName',(part+1)+'/'+mission.steps.length+' · '+mission.name)
  set('stageGoal',tasks[kind])
  set('health','Gövde '+hp+'/3')
  if('WA'.includes(kind))say('İncirlik','Kimliği belirsiz hava aracı yaklaşıyor. Telsiz uyarısı gönderin.','W')
  else if(kind==='I')say('İncirlik',(response?'Deniz dört':'Atlas iki')+' yardım istiyor. Çağrı kodunu doğrula.',response?'deniz':'atlas')
  else say('İncirlik',tasks[kind]+'.')
 }
 function begin(){
  document.body.classList.add('campaign')
  part=0;hp=3;last=0;done=false;won=false
  f.pos.set(7000+(mission.id%5)*5200,1050,mission.id<5?6300:15500+(mission.id%4)*1800)
  f.frame.identity();f.vel.set(0,0,-148);f.speed=148;f.aoa=.05;f.orient();f.hasRoute=false
  f.agl=f.pos.y-f.surface(f.pos.x,f.pos.z);f.gearDown=false;f.gear=0;f.power=f.spool=.42
  el('missionHud').hidden=el('missionList').hidden=false;set('location',title());el('mapLive').hidden=true
  spawn()
 }
 function choose(){
  if(!mission||!hp||hitAt!==null)return
  selected=true;contact.setAttribute('aria-pressed','true')
  if(kind==='I'){identify(0);return}
  if('PEBHD'.includes(kind))return
  if('RSGAM'.includes(kind))controls.focus(point)
  if(attack)controls.menu(kind==='A')
  else el('weapons').hidden=true
 }
 let controls
 function identify(code){
  if(kind!=='I'||hitAt!==null)return
  if(code!==response){end(false,'Yanlış çağrı kodu. Telsizde istenen uçağı seç.');return}
  completeStage('Yardım çağrısı doğrulandı')
 }
 second.onclick=()=>identify(1)
 contact.onclick=el('focusEnemy').onclick=choose
 el('defend').onclick=()=>{if(incoming){incoming.avoided=true;el('defend').hidden=true;notify('Kaçış manevrası')}}
 function allowed(id){
  if(!hp||!attack||hitAt!==null)return 'Bu aşamada ateş izni yok'
  if(!selected)return 'Önce işaretli teması seç'
  if(kind==='A'&&phase<3)return 'Kule emrini bekle'
  const required=kind==='A'?mission.air:mission.bomb
  if(id!==required)return 'Görev yükü · '+items[required].name
  return ''
 }
 function completeStage(message){
  hitAt=f.time;second.hidden=true;actors.visible=bolt.visible=false;contact.hidden=el('defend').hidden=true
  incoming=null;set('stageGoal',message);el('weapons').hidden=true
 }
 async function save(){
  if(saving)return
  saving=true
  for(const id of ['advance','again','leave'])el(id).disabled=true
  try{
   const old=rank(pilot.level)
   pilot=await request('complete',{mission:mission.id});done=true
   set('reportText',(old!==rank(pilot.level)?'Terfi ettin! ':'')+title()+' · '+pilot.level+'/25 görev tamamlandı.')
   set('advance','Görevler')
  }catch(e){set('reportText',e.message+' İlerleme kaydedilemedi.');set('advance','Kaydı tekrar dene')}
  finally{saving=false;for(const id of ['advance','again','leave'])el(id).disabled=false}
 }
 function end(success,reason){
  won=success;finish();silence();actors.visible=bolt.visible=false
  set('outcome',success?'GÖREV TAMAMLANDI':'GÖREV BAŞARISIZ')
  set('reportName',mission.name);set('reportText',reason);set('advance','Görevler')
  report.showModal();if(success)save()
 }
 function tick(){
  if(!mission)return
  if(hp===0&&f.time<nextAttack&&!f.crash){
   f.vel.y-=65*(f.time-last);last=f.time;f.shake=.6;f.rollRate=1.4
   return
  }
  if(hp===0){end(false,'Uçak vuruldu. Gövde bütünlüğü tükendi.');return}
  if(f.crash||f.onGround){end(false,f.crash||'Görev tamamlanmadan iniş yaptın.');return}
  const dt=f.time-last;last=f.time;elapsed=f.time-since
  if(f.time>=radioUntil)el('comms').hidden=true
  if(volume)volume.gain.value=audio.muted?0:clamp(prefs.radio)*.83
  if(audio.muted&&globalThis.speechSynthesis?.speaking)speechSynthesis.cancel()
  if(hitAt!==null){
   if(f.time-hitAt>2.4){if(++part===mission.steps.length)end(true,'Kaydediliyor…');else spawn()}
   return
  }
  if(actor===jet){
   point.copy(base).addScaledVector(forward,elapsed*144).addScaledVector(right,Math.sin(elapsed*.48)*65)
   point.y+=Math.sin(elapsed*.64)*28
   if(kind==='W'&&phase===3)point.addScaledVector(right,(elapsed-13)*175)
   jet.rotation.y=Math.atan2(-forward.x,-forward.z)-(kind==='W'&&phase===3?1:0)
   jet.rotation.z=.22*Math.cos(elapsed*.48)
   jet.position.copy(point)
   if(kind==='I'){other.position.copy(point).addScaledVector(right,-260);other.rotation.copy(jet.rotation)}
  }
  if(selected&&'RSGAM'.includes(kind))controls.track(point)
  delta.subVectors(point,f.pos)
  if('WA'.includes(kind)){
   if(!phase&&elapsed>=4.6){phase=1;say('Pilot','Türk hava sahasına yaklaşıyorsunuz. Lütfen bölgeden ayrılın.','first')}
   if(phase===1&&elapsed>=9){phase=2;say('Pilot','İkinci uyarı. Rotanızı değiştirin ve hava sahasından ayrılın.','second')}
   if(phase===2&&elapsed>=13.6){
    phase=3
    if(kind==='W')say('İncirlik','Temas rotasını değiştirdi. Bölgeden ayrılıyor.','depart')
    else say('İncirlik','Uyarılara yanıt yok. Saldırı dronu doğrulandı. Müdahale izni verildi.','order')
   }
   if(kind==='W'&&elapsed>17&&selected)completeStage('Temas ayrıldı')
   else set('stageGoal',!selected?'Hava aracını seç':phase<3?'Otomatik uyarı · '+phase+'/2':kind==='W'?'Ayrılış doğrulanıyor':'İzin verildi · '+items[mission.air].name)
  }else if(kind==='I'){
   set('stageGoal','Yardım isteyen · '+(response?'Deniz 4':'Atlas 2'))
  }else if(kind==='H'||kind==='B'){
   const inBand=kind==='B'?f.smoke:Math.abs(f.pos.y-band)<100
   progress=inBand?progress+dt:0
   const need=kind==='B'?5:8
   set('stageGoal',(kind==='B'?'Duman aç':band+' m ±100')+' · '+Math.floor(progress)+'/'+need+' sn')
   if(progress>=need)completeStage('Doğrulandı')
  }else if(kind==='D'){
   set('stageGoal','Kaçın · '+progress+'/2 dalga')
  }else if(kind==='P'){
   set('stageGoal','Kapı · '+Math.round(delta.length())+' m')
   if(delta.length()<160)completeStage('Kapı geçildi')
   else if(delta.dot(forward)<-180){end(false,'Devriye kapısı kaçırıldı.');return}
  }else if(kind==='E'){
   if(delta.length()<1450)progress+=dt
   set('stageGoal','Refakat · '+Math.floor(progress)+'/15 sn')
   if(progress>=15)completeStage('Refakat tamam')
  }else if('RSM'.includes(kind)){
   if(selected&&controls.ir&&(kind!=='M'||controls.thermal))progress+=dt
   set('stageGoal',kind==='M'&&!controls.thermal?'IR görünümünü aç':selected&&controls.ir?'Görüntü kaydı · '+Math.floor(progress)+'/5 sn':'İşareti seç ve kamerayı açık tut')
   if(progress>=5)completeStage('Görüntü merkeze ulaştı')
  }else set('stageGoal',selected?'Yükler · '+items[mission.bomb].name:'Robot istasyonunu seç')
  if(hitAt!==null)return
  if((attack||kind==='D')&&elapsed>=nextAttack&&!incoming){
   incoming={from:point.clone(),time:f.time,avoided:false}
   el('defend').hidden=false
  }
  if(incoming){
   const u=clamp((f.time-incoming.time)/3.5)
   bolt.visible=true;bolt.position.lerpVectors(incoming.from,f.pos,u);bolt.lookAt(f.pos)
   if(Math.abs(f.roll)>.48)incoming.avoided=true
   if(incoming.avoided)bolt.position.addScaledVector(right,240*u)
   set('health',incoming.avoided?'Tehlike savuşturuldu':(kind==='A'?'Füze':'Yer ateşi')+' · Kaçın '+(3.5*(1-u)).toFixed(1))
   if(u>=1){
    if(kind==='D'){
     if(!incoming.avoided){end(false,'Savunma dalgasında isabet aldın.');return}
     if(++progress===2){completeStage('İki dalga savuşturuldu');return}
    }
    if(!incoming.avoided){hp--;f.shake=1;notify('İsabet · Gövde '+hp+'/3')}
    incoming=null;bolt.visible=false;el('defend').hidden=true;nextAttack=elapsed+6-Math.floor(mission.id/5)
    set('health','Gövde '+hp+'/3')
    if(!hp){nextAttack=f.time+2.2;controls.camera(false);el('weapons').hidden=true;set('stageGoal','Kontrol kaybedildi');return}
   }
  }
  if(elapsed>60)end(false,'Görev süresi doldu.')
 }
 function draw(cam){
  if(!mission||!actors.visible)return
  cam.updateMatrixWorld()
  screen.copy(point).project(cam)
  const behind=screen.z>1||screen.z< -1
  contact.hidden='PEBHD'.includes(kind)||(selected&&controls.ir)
  contact.style.left=clamp(behind?-.82:screen.x,-.76,.76)*46+50+'%'
  if(kind==='I')contact.style.left='69%'
  contact.style.top=clamp(-screen.y*50+57,41,69)+'%'
  contact.textContent=kind==='I'?'Atlas 2':behind?'↶ Temas':kind==='S'?'İşaret':actor===jet?'Hava aracı':'İstasyon'
 }
 return {get active(){return !!mission},get load(){return load},get point(){return point},connect(c){controls=c},
 begin,clear,tick,draw,allowed,silence,end,impact(){if(attack&&hitAt===null)completeStage('Temas devre dışı')}}
}
