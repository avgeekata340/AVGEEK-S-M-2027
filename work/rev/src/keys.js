const specs=[
 ['up','Burnu kaldır','ArrowDown'],['down','Burnu indir','ArrowUp'],
 ['left','Sola yat','ArrowLeft','KeyA'],['right','Sağa yat','ArrowRight','KeyD'],
 ['rudderL','Sol yön dümeni','KeyQ'],['rudderR','Sağ yön dümeni','KeyE'],
 ['more','Gaz artır','KeyW'],['less','Gaz azalt','KeyS'],['full','Tam gaz','ShiftLeft','ShiftRight'],
 ['idle','Rölanti','KeyX'],['gear','İniş takımı','KeyG'],['speed','Hava freni','KeyB'],
 ['chute','Fren paraşütü','KeyP'],['brake','Tekerlek freni','Space'],['target','Hedef pist','KeyN'],
 ['view0','Takip','Digit1'],['view1','Kokpit','Digit2'],['view2','Spotter','Digit3'],['view3','Sinematik','Digit4'],
 ['map','Harita','KeyV'],['hide','Arayüz','KeyH'],['audio','Ses','KeyM'],['restart','Yeniden başlat','KeyR'],['pause','Duraklat','Escape']
]
const defaults=()=>Object.fromEntries(specs.map(([id,,key])=>[id,key]))
const label=c=>({ArrowDown:'↓',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',Space:'Boşluk',ShiftLeft:'Sol Shift',ShiftRight:'Sağ Shift',
 Escape:'Esc',Comma:',',Period:'.',Minus:'−',Equal:'+',Enter:'Enter',Backslash:'\\',BracketLeft:'[',BracketRight:']'})[c]||c.replace(/^(Key|Digit)/,'')
const supported=c=>/^(Key[A-Z]|Digit[0-9]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Numpad[0-9]|Space|Enter|Comma|Period|Equal|Minus|BracketLeft|BracketRight|Backslash)$/.test(c)
const storage='avgeek.keys.v1'
export function controls(el,clear){
 let mapping=defaults(),draft,waiting=null
 try{
  const saved=JSON.parse(localStorage.getItem(storage))
  const candidate=Object.fromEntries(specs.map(([id])=>[id,saved?.[id]]))
  if(!candidate.map)candidate.map=['KeyV','KeyJ','KeyU','KeyY',...specs.map(v=>v[2])].find(k=>!Object.values(candidate).includes(k))
  if(candidate.pause==='Escape'&&specs.every(([id])=>id==='pause'||supported(candidate[id]))&&new Set(Object.values(candidate)).size===specs.length)mapping=candidate
 }catch{}
 const dialog=el('keyDialog'),list=el('bindings'),status=el('keyStatus'),buttons=new Map()
 function action(code){
  const match=specs.find(([id])=>mapping[id]===code)
  if(match)return match[0]
  return specs.find(([id,,main,alt])=>alt===code&&mapping[id]===main)?.[0]
 }
 const key=id=>label(mapping[id])
 function sync(){
  const layout=[['more','less'],['full','idle'],['up','down'],['left','right','rudderL','rudderR'],['gear','speed'],['chute','brake'],['view0','view1','view2','view3','pause']]
  el('guide').querySelectorAll('kbd').forEach((kbd,i)=>kbd.textContent=layout[i].map(key).join(' / '))
  for(const [id,title] of specs)if(['gear','speed','chute','brake','pause','audio','hide'].includes(id))el(id).title=title+' · '+key(id)
 }
 function paint(){
  for(const [id,b] of buttons){
   b.textContent=waiting===id?'Tuşa bas…':label(draft[id])
   b.setAttribute('aria-pressed',String(waiting===id))
  }
 }
 function cancelListen(){waiting=null;status.textContent='Bir tuş seç, ardından klavyede yeni tuşa bas.';paint()}
 for(const [id,title] of specs){
  const row=document.createElement('div'),b=document.createElement('button')
  b.type='button';b.setAttribute('aria-label',title+' tuşu');b.dataset.key=id
  if(id==='pause')b.disabled=true
  b.onclick=()=>{if(waiting===id)return cancelListen()
   waiting=id;status.textContent=title+' için tuşa bas. Esc ile vazgeç.';paint()}
  buttons.set(id,b);row.append(title,b);list.append(row)
 }
 el('settings').onclick=()=>{
  clear();draft={...mapping};cancelListen();dialog.showModal();list.scrollTop=0
 }
 el('keyCancel').onclick=()=>dialog.close()
 el('keyDefaults').onclick=()=>{draft=defaults();cancelListen();status.textContent='Varsayılan tuşlar seçildi. Kaydet ile uygula.'}
 el('keySave').onclick=()=>{
  mapping={...draft};sync();clear()
  try{localStorage.setItem(storage,JSON.stringify(mapping));el('keyNote').hidden=true}
  catch{el('keyNote').hidden=false}
  dialog.close()
 }
 dialog.onclose=()=>{waiting=null;clear();el('settings').focus()}
 dialog.addEventListener('keydown',e=>{
  if(!waiting)return
  e.preventDefault();e.stopPropagation()
  if(e.repeat)return
  if(e.code==='Escape')return cancelListen()
  if(!supported(e.code)||e.ctrlKey||e.altKey||e.metaKey){
   status.textContent='Harf, rakam, yön tuşu, Shift veya Boşluk seç.';return
  }
  const conflict=specs.find(([id])=>id!==waiting&&draft[id]===e.code)
  if(conflict){
   draft[conflict[0]]=draft[waiting]
   status.textContent=conflict[1]+' ile tuşlar yer değiştirdi. Kaydet ile uygula.'
  }else status.textContent=label(e.code)+' atandı. Kaydet ile uygula.'
  draft[waiting]=e.code;waiting=null;paint()
 })
 sync()
 return {action,key,get editing(){return dialog.open}}
}
