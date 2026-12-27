// Game controllers: PlayStation, Xbox and others with the standard layout.
// In flight the sticks and triggers fly the aircraft; in menus the cross or the
// left stick moves the focus, the lower button presses, the right one goes back.
const root=document
const curve=v=>{const a=Math.abs(v);return a<.09?0:Math.sign(v)*((a-.09)/.91)**1.45}
const usable='button,select,input:not([type=hidden]),a[href],summary,[tabindex="0"]'
export const layout=[['Sol çubuk','Uçuş'],['Sağ çubuk','Kamera'],['R2 / L2','Gaz artır / azalt, yerde L2 fren'],['L1 / R1','Ruder'],['✕ / A','Seçili silahı ateşle'],['○ / B','Hedefi kilitle'],['□ / X','Flare'],['△ / Y','Chaff'],['Yön yukarı','İniş takımı'],['Yön aşağı','Hava freni'],['Yön sol','Görünüm'],['Yön sağ','Füze kamerası'],['L3','Fren paraşütü'],['R3','Gösteri dumanı'],['Share','Harita'],['Options','Duraklat']]
export function gamepad({notify}){
 const stick={x:0,y:0,yaw:0,gas:0,brake:0},held=new Set();let flight=null,was=[],awake=0,frame=0,repeat=0,going=''
 const shown=e=>{const b=e.getBoundingClientRect();return b.width>3&&b.height>3&&!e.disabled&&getComputedStyle(e).visibility!=='hidden'}
 function options(){
  const open=[...root.querySelectorAll('dialog[open]')],top=open.at(-1)||root.body
  return [top,[...top.querySelectorAll(usable)].filter(e=>{
   if(!shown(e))return false
   const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
   // Out of sight in a list is fine, covered by another panel is not.
   if(x<0||y<0||x>=innerWidth||y>=innerHeight)return !!open.length
   const hit=root.elementFromPoint(x,y);return !hit||e.contains(hit)||hit.contains(e)&&top.contains(hit)||!!hit.closest('label')?.contains(e)
  })]
 }
 function turn(dx,dy){
  const [,list]=options(),now=root.activeElement;if(!list.length)return
  if(!list.includes(now)){(list.find(e=>e.matches('.gold,.primary,[autofocus],#start,#planStart'))||list[0]).focus();return}
  if(dx&&now.matches('select')){const n=now.selectedIndex+dx;if(now.options[n]&&!now.options[n].disabled){now.selectedIndex=n;now.dispatchEvent(new Event('change',{bubbles:true}))}return}
  if(dx&&now.matches('input[type=range]')){dx>0?now.stepUp():now.stepDown();now.dispatchEvent(new Event('input',{bubbles:true}));now.dispatchEvent(new Event('change',{bubbles:true}));return}
  const a=now.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;let best=null,least=1e9
  for(const e of list){
   if(e===now)continue
   const b=e.getBoundingClientRect(),u=b.x+b.width/2-x,v=b.y+b.height/2-y,ahead=u*dx+v*dy
   const aside=dx?Math.max(0,Math.max(b.top-a.bottom,a.top-b.bottom)):Math.max(0,Math.max(b.left-a.right,a.left-b.right)),s=ahead+aside*3+Math.abs(dx?v:u)*.25
   if(ahead>3&&s<least){least=s;best=e}
  }
  best?.focus();best?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function back(){
  const top=[...root.querySelectorAll('dialog[open]')].at(-1)
  if(top){const b=[...top.querySelectorAll('button')].find(e=>shown(e)&&/^(vazgeç|kapat|geri|iptal|×|✕)/i.test(e.textContent.trim()||e.getAttribute('aria-label')||''));if(b)b.click();else top.dispatchEvent(new Event('cancel',{cancelable:true}))&&top.close()}
 }
 function poll(now){
  frame=requestAnimationFrame(poll)
  let pad=null;for(const p of navigator.getGamepads())if(p?.connected&&(!pad||p.mapping==='standard'))pad=p
  held.clear();stick.x=stick.y=stick.yaw=stick.gas=stick.brake=0
  if(!pad){was=[];return}
  const on=pad.buttons.map(b=>b.pressed||b.value>.5),tap=i=>on[i]&&!was[i],[ax=0,ay=0,bx=0,by=0]=pad.axes
  if(on.some(Boolean)||Math.abs(ax)+Math.abs(ay)>.6){awake=now;root.body.classList.add('pad')}
  if(flight?.flying()){
   if(flight.skip()){if([0,1,9].some(tap))flight.skip(true)}
   else{
    stick.x=curve(ax);stick.y=curve(ay);const up=pad.buttons[7]?.value||0,low=pad.buttons[6]?.value||0
    stick.gas=(up>.06?up:0)-(low>.06?low:0);stick.yaw=(on[5]?1:0)-(on[4]?1:0);stick.brake=low>.3&&flight.slow()?1:0
    if(on[0])held.add('fire')
    const dx=curve(bx),dy=curve(by);if(dx||dy)flight.orbit(-dx*9,-dy*7)
    for(const [i,id] of [[0,'fire'],[1,'lock'],[2,'flare'],[3,'chaff'],[12,'gear'],[13,'speed'],[14,'view'],[15,'chase'],[10,'chute'],[11,'smoke'],[8,'map'],[9,'pause']])if(tap(i))flight.act(id)
   }
  }else{
   const dx=on[15]||ax>.6?1:on[14]||ax<-.6?-1:0,dy=dx?0:on[13]||ay>.6?1:on[12]||ay<-.6?-1:0,way=dx+','+dy
   if(!dx&&!dy)going='';else if(way!==going||now>repeat){repeat=now+(way!==going?380:130);going=way;turn(dx,dy)}
   if(tap(0)){const e=root.activeElement,[,list]=options();if(list.includes(e))e.click();else turn(0,1)}
   if(tap(1))back()
   if(tap(8)&&root.querySelector('#mapDialog')?.open)flight?.act('map')
   if(tap(9)&&!root.querySelector('dialog[open]'))flight?.resume()
   if(Math.abs(by)>.2){const top=[...root.querySelectorAll('dialog[open]')].at(-1);if(top)top.scrollTop+=by*14}
  }
  was=on
 }
 const wake=()=>{if(!frame)poll(performance.now())}
 addEventListener('gamepadconnected',()=>{wake();notify?.('Oyun kolu bağlandı')})
 addEventListener('pointerdown',()=>root.body.classList.remove('pad'));addEventListener('keydown',e=>{if(e.isTrusted)root.body.classList.remove('pad')})
 // Some browsers show a controller only after its first press, without telling.
 const look=setInterval(()=>{if(frame)clearInterval(look);else if([...navigator.getGamepads?.()||[]].some(Boolean))wake()},1500)
 return {stick,held,fly(o){flight=o},set notify(n){notify=n},get awake(){return awake}}
}
