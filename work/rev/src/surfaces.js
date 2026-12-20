import {Vector3,MathUtils} from 'three'
const id=s=>document.getElementById(s)
const labels=[
 ['brake','Hava freni',0,60],
 ['flap','Flaperon',0,20],
 ['lef','Ön kenar',-2,25],
 ['pitch','Yatay kuyruk',-20,20],
 ['roll','Yatış',-20,20],
 ['yaw','Yön dümeni',-25,25]
]
const zero=[0,0,0,0,0,0],land=[44,20,17,10,0,0]
const cycle=[[0,zero],[1.8,[0,20,17,10,0,0]],[3.7,land],[5.2,land],[7,zero],
 [8.8,[0,0,3,0,18,19]],[11.6,[0,0,3,0,-18,-19]],[13.3,[0,0,6,-14,0,0]],[14.9,zero],[16,zero]]
export function targets([brake,flap,lef,pitch,roll,yaw]){
 const a={RUDDER:yaw}
 for(const [side,k] of [['L',1],['R',-1]]){
  a['STAB_'+side]=MathUtils.clamp(-pitch+roll*k*.44,-25,25)
  a['FLAP_'+side]=MathUtils.clamp(flap+roll*k,-21,24)
  a['LEF_'+side]=-lef
  a['BRAKE_U_'+side]=-brake
  a['BRAKE_D_'+side]=brake
 }
 return a
}
export function surfaces({resize,detail}){
 let values=zero.slice(),joints=[],start=null
 const panel=id('panel'),test=id('test'),main=id('surfaces')
 const rows=labels.map(([name,text,min,max],i)=>{
  let row=document.createElement('label')
  row.innerHTML='<span>'+text+'</span><output>0°</output><input type="range" value="0" step="1">'
  const input=row.querySelector('input'),readout=row.querySelector('output')
  input.id='axis-'+name;input.min=min;input.max=max;input.setAttribute('aria-label',text)
  row.htmlFor=input.id;readout.htmlFor=input.id
  input.oninput=()=>{playing(false);values[i]=Number(input.value);display()}
  id('axes').appendChild(row)
  return {input,readout}
 })
 function playing(on){
  start=on?performance.now():null
  test.classList.toggle('on',on);test.setAttribute('aria-pressed',on)
  test.textContent=on?'Durdur':'Dene'
 }
 function display(){
  rows.forEach(({input,readout},i)=>{
   const v=Math.round(values[i]);input.value=v
   readout.textContent=v+'°';input.setAttribute('aria-valuetext',v+' derece')
  })
 }
 function assign(list){playing(false);values=list.slice();display()}
 function toggle(on=panel.hidden){
  panel.hidden=!on;main.setAttribute('aria-expanded',on)
  document.body.classList.toggle('controls',on)
  resize()
  if(on)detail('rear')
 }
 main.onclick=()=>toggle();id('fold').onclick=()=>toggle(false)
 id('neutral').onclick=()=>assign(zero);id('land').onclick=()=>assign(land)
 test.onclick=()=>playing(start==null)
 id('brakeView').onclick=()=>detail('brake')
 id('flapView').onclick=()=>detail('wing')
 id('rearView').onclick=()=>detail('rear')
 function bind(model){
  model.traverse(obj=>{
   let {control,axis}=obj.userData
   if(control&&axis)joints.push({obj,control,axis:new Vector3(...axis).normalize(),angle:0})
  })
  if(joints.length!==11)throw Error('Hareketli yüzeyler eksik')
  main.disabled=false
 }
 function update(now,dt){
  if(start!==null){
   const t=Math.max(0,(now-start)*.001)%cycle.at(-1)[0]
   for(let i=1;i<cycle.length;i++){
    const [u,b]=cycle[i]
    if(u<t)continue
    const [v,a]=cycle[i-1]
    const f=MathUtils.smoothstep(t,v,u)
    values=a.map((p,k)=>MathUtils.lerp(p,b[k],f));display();break
   }
  }
  const desired=targets(values)
  let changed=false
  for(const j of joints){
   let n=desired[j.control],d=n-j.angle
   if(Math.abs(d)<.00001)continue
   let rate=j.control.startsWith('BRAKE')?37:j.control.startsWith('LEF')?26:62
   j.angle+=MathUtils.clamp(d,-rate*dt,rate*dt)
   j.obj.quaternion.setFromAxisAngle(j.axis,MathUtils.degToRad(j.angle))
   changed=true
  }
  return changed
 }
 function keys(e){
  if(e.code==='KeyV')toggle()
  if(e.code==='Escape'&&!panel.hidden)toggle(false)
  if(e.code==='KeyB'||e.code==='KeyF'){
   const a=values.slice();let i=e.code==='KeyB'?0:1
   a[i]=a[i]>0?0:i===0?48:20;assign(a)
  }
 }
 return {bind,update,keys}
}
