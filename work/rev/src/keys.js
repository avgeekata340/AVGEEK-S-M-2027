import {layout} from './kol.js'
const specs=[
 ['up','Yukarı','KeyW'],['down','Aşağı','KeyS'],
 ['left','Sola dönüş','KeyA','ArrowLeft'],['right','Sağa dönüş','KeyD','ArrowRight'],
 ['rudderL','Sol ruder','KeyQ'],['rudderR','Sağ ruder','KeyE'],
 ['more','Gaz artır','ArrowUp'],['less','Gaz azalt','ArrowDown'],['full','Tam gaz','ShiftLeft','ShiftRight'],
 ['idle','Rölanti','KeyX'],['gear','İniş takımı','KeyG'],['speed','Hava freni','KeyB'],
 ['smoke','Gösteri dumanı','KeyT'],['flare','Flare','KeyF'],['chaff','Chaff','KeyC'],['lock','Önündeki hedefi kilitle','KeyL'],['fire','Seçili silahı ateşle','KeyK'],['chase','Füze ve bomba kamerası','KeyZ'],['chute','Fren paraşütü','KeyP'],['brake','Tekerlek freni','Space'],['probe','Yakıt borusu (Eurofighter, F-35)','KeyU'],['wing','Kol arkadaşına emir','KeyO'],['target','Varış haritası','KeyN'],
 ['view0','Takip','Digit1'],['view1','Kokpit','Digit2'],['view2','Spotter','Digit3'],['view3','Sinematik','Digit4'],
 ['map','Harita','KeyV'],['hide','Arayüz','KeyH'],['audio','Ses','KeyM'],['restart','Yeniden başlat','KeyR'],['pause','Duraklat','Escape']
]
const defaults=()=>Object.fromEntries(specs.map(([id,,key])=>[id,key]))
// Layout before V18. Players who never changed it move to the new one.
const former={up:'ArrowDown',down:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',more:'KeyW',less:'KeyS'}
const label=c=>({ArrowDown:'↓',ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',Space:'Boşluk',ShiftLeft:'Sol Shift',ShiftRight:'Sağ Shift',
 Escape:'Esc',Comma:',',Period:'.',Minus:'−',Equal:'+',Enter:'Enter',Backslash:'\\',BracketLeft:'[',BracketRight:']'})[c]||c.replace(/^(Key|Digit)/,'')
const supported=c=>/^(Key[A-Z]|Digit[0-9]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Numpad[0-9]|Space|Enter|Comma|Period|Equal|Minus|BracketLeft|BracketRight|Backslash)$/.test(c)
const storage='avgeek.keys.v1'
export function controls(el,clear,lift=false,tanker=false,airliner=false){
 if(airliner)for(const [id,name] of [['speed','Spoiler'],['smoke','Ters itki'],['flare','Trim · burun yukarı'],['chaff','Trim · burun aşağı'],['fire','Park freni']])specs.find(a=>a[0]===id)[1]=name
 const chute=specs.find(a=>a[0]==='chute')
 chute[1]=tanker?'Flap':lift?'VTOL · dikey iniş':'Fren paraşütü'
 let mapping=defaults(),draft,waiting=null
 try{
  const saved=JSON.parse(localStorage.getItem(storage))
  const candidate=Object.fromEntries(specs.map(([id])=>[id,saved?.[id]]))
  if(!candidate.map)candidate.map=['KeyV','KeyJ','KeyU','KeyY',...specs.map(v=>v[2])].find(k=>!Object.values(candidate).includes(k))
  if(!candidate.smoke)candidate.smoke=['KeyT','KeyL','KeyK','KeyU','KeyJ','KeyZ','KeyO','KeyF','KeyI','KeyY'].find(k=>!Object.values(candidate).includes(k))
  for(const [id,first] of [['flare','KeyF'],['chaff','KeyC'],['lock','KeyL'],['fire','KeyK'],['chase','KeyZ'],['probe','KeyU'],['wing','KeyO']])if(!candidate[id])candidate[id]=[first,'KeyZ','KeyL','KeyK','KeyI','KeyO','KeyJ','KeyU','KeyY','Digit5','Digit6','Digit7','Digit8','Digit9'].find(k=>!Object.values(candidate).includes(k))
  if(candidate.pause==='Escape'&&specs.every(([id])=>id==='pause'||supported(candidate[id]))&&new Set(Object.values(candidate)).size===specs.length&&!Object.entries(former).every(([id,k])=>candidate[id]===k))mapping=candidate
 }catch{}
 const dialog=el('keyDialog'),list=el('bindings'),status=el('keyStatus'),buttons=new Map()
 function action(code){
  const match=specs.find(([id])=>mapping[id]===code)
  if(match)return match[0]
  return specs.find(([id,,main,alt])=>alt===code&&mapping[id]===main)?.[0]
 }
 const key=id=>label(mapping[id])
 function sync(){
  for(const [id,title] of specs)if(['gear','speed','chute','smoke','flare','chaff','brake','probe','pause','audio','hide'].includes(id))el(id).title=title+' · '+key(id)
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
 {const h=document.createElement('p');h.textContent='Oyun kolu (PlayStation / Xbox)';h.className='wide';list.append(h);for(const [a,b] of layout){const q=document.createElement('div'),i=document.createElement('b');i.textContent=a;q.append(b,i);list.append(q)}}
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
