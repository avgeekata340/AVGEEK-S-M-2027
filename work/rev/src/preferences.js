const key='avgeek.prefs.2'
function readSettings(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function hangarAO(mobile){
 const value=readSettings().occlusion
 return Number.isFinite(value)&&value>=0&&value<=100?value/100:mobile?.55:.78
}
const gradeDefault=75
// Dark glass in front of the lens: calmer highlights, fuller colours and a
// film camera's shutter. Off at zero.
export function hangarGrade(){
 const value=readSettings().grading
 return (Number.isFinite(value)&&value>=0&&value<=100?value:gradeDefault)/100
}
export function preferences(el,mobile){
 const spec=[
  ['sharpness','Çözünürlük',80,120,100],['range','Görüş mesafesi',65,145,100],
  ['reflection','Yansıma',0,125,85],['occlusion','Ortam gölgesi (AO)',0,100,mobile?55:78],
  ['grading','Renk düzenleme',0,100,gradeDefault],['nd','ND filtre (gerçekçilik)',0,100,mobile?50:65],['shake','Kamera titreşimi',0,150,75],
  ['sensitivity','Kumanda hassasiyeti',55,150,100],['motor','Motor sesi',0,100,86],['wind','Rüzgâr sesi',0,100,88],['radio','Telsiz sesi',0,100,91]
 ]
 const state={},dlg=el('prefDialog')
 const stored=readSettings()
 const rows=spec.map(([id,label,lo,hi,base])=>{
  const l=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output')
  slider.type='range';slider.min=lo;slider.max=hi;slider.id='set-'+id
  state[id]=(Number.isFinite(stored[id])&&stored[id]>=lo&&stored[id]<=hi?stored[id]:base)/100
  slider.oninput=()=>out.textContent=slider.value+'%'
  l.append(label,slider,out);el('prefRows').append(l)
  return {id,slider,base}
 })
 // The graphics level scales how far the scenery reaches on top of the slider.
 let chosen=state.range;state.reach=1
 Object.defineProperty(state,'range',{get:()=>chosen*state.reach,set:v=>chosen=v})
 state.shadow=typeof stored.shadow==='boolean'?stored.shadow:!mobile
 function fill(reset){
  for(const {slider,id,base} of rows){slider.value=reset?base:Math.round((id==='range'?chosen:state[id])*100);slider.oninput()}
  el('set-shadow').checked=reset?!mobile:state.shadow
 }
 el('preferences').onclick=()=>{fill(false);dlg.showModal()}
 el('prefDefault').onclick=()=>fill(true)
 el('prefCancel').onclick=()=>dlg.close()
 el('prefSave').onclick=()=>{
  const obj={shadow:el('set-shadow').checked}
  state.shadow=obj.shadow
  for(const {slider,id} of rows){obj[id]=+slider.value;state[id]=obj[id]/100}
  try{localStorage.setItem(key,JSON.stringify(obj))}catch{el('prefNote').hidden=false}
  dlg.close()
  el('quality').onchange()
 }
 return state
}
