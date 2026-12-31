import {airports,byKey,ways,sea} from './airports.js'
import {landing} from './uyari.js'
// The pilot's logbook and an airline of one's own. Both live in the browser;
// every landing writes a line, every contract flown well feeds the airline.
const key='avgeek.defter',kinds=['F-16C','F-4E','F-22A','Eurofighter','F-35B','KC-135R','E-7T','F/A-18E','MMU KAAN','A350-900','777-300ER']
const RANKS=[[0,'Yerel havayolu',450],[400,'Bölgesel havayolu',800],[1200,'Ulusal havayolu',1300],[3000,'Bayrak taşıyıcı',2200]]
const fresh=()=>({log:[],hours:0,flights:0,best:0,air:null})
function load(){try{const s=JSON.parse(localStorage.getItem(key));if(s&&Array.isArray(s.log))return {...fresh(),...s}}catch{}return fresh()}
const big=airports.filter(a=>a.kind==='civil'||!a.generic),field=c=>airports.find(a=>a.code===c)||(sea.code===c?sea:null)
const lira=n=>Math.round(n).toLocaleString('tr-TR')+' ₺',clockOf=s=>{const m=Math.round(s/60);return m<60?m+' dk':Math.floor(m/60)+' sa '+m%60+' dk'}
export const rankOf=air=>RANKS.reduce((a,r)=>air.rep>=r[0]?r:a)
/** Contracts waiting at a field; the same day shows the same board. */
export function offers(air,passenger,seed=Math.floor(Date.now()/3600000)){
 const at=field(air.base)||field('LTFM')||big[0],[,,reach]=rankOf(air),list=[]
 let q=(seed*9301+air.done*49297+at.x)%233280;const rnd=()=>(q=(Math.abs(q)*9301+49297)%233280)/233280
 const near=big.filter(a=>a!==at&&a.length>=2200).map(a=>[a,Math.hypot(a.x-at.x,a.z-at.z)/1000]).filter(([,d])=>d>60&&d<reach)
 while(list.length<5&&near.length){
  const [to,km]=near.splice(Math.floor(rnd()*near.length),1)[0],urgent=rnd()<.18
  const load=passenger?Math.round((120+rnd()*205)*Math.min(1,.55+air.fleet*.09)):Math.round(4+rnd()*26)/2
  list.push({from:at.code,to:to.code,km:Math.round(km),load,passenger,urgent,mark:urgent?80:60,
   pay:Math.round(km*(passenger?load*2.1:load*46)*(urgent?1.7:1)/100)*100+9000,text:passenger?load+' yolcu'+(urgent?', bağlantılı uçuş':''):load.toLocaleString('tr-TR')+' ton '+(urgent?'acil ilaç':'kargo')})
 }
 return list.sort((a,b)=>a.km-b.km)
}
const price=air=>1200000*(1+air.fleet*.6)
export function logbook({f,el,notify,fly}){
 let book=load(),noted=null,begun=0,job=null,tab='defter'
 const dialog=el('defter'),save=()=>{try{localStorage.setItem(key,JSON.stringify(book))}catch{}}
 const n=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
 const button=(text,run,cls)=>{const b=n('button',text,cls);b.type='button';b.onclick=run;return b}
 function begin(){noted=null;begun=f.time||0;if(job&&!job.armed)job=null;if(job)job.armed=false}
 // Called each frame of a free flight; writes once per landing.
 function tick(){
  const l=f.landing;if(!l||!l.told||l===noted||f.crash)return
  noted=l;const to=f.touchdown?.code,from=f.origin.code,g=landing(f);if(!to)return
  const a=field(from),b=field(to),air=f.mode==='landing'?0:Math.max(0,f.time-begun),km=a&&b?Math.round(Math.hypot(a.x-b.x,a.z-b.z)/1000):0
  begun=f.time
  const line={d:Date.now(),p:f.kind??0,a:f.mode==='landing'?null:from,b:to,t:Math.round(air),km,m:g.mark,w:g.why}
  book.log.unshift(line);book.log.length=Math.min(60,book.log.length);book.hours+=air;book.flights++;book.best=Math.max(book.best,g.mark)
  if(job&&to===job.to){
   const c=book.air,good=g.mark>=job.mark,pay=good?Math.round(job.pay*(.7+g.mark/250)):0,rep=good?Math.round(18+job.km/18+(g.mark-60)*.8+(job.urgent?20:0)):-25,was=rankOf(c)
   c.money+=pay;c.rep=Math.max(0,c.rep+rep);c.base=to;c.done++;line.pay=pay
   const now=rankOf(c)
   notify(good?'Sefer tamam · '+lira(pay)+' · İtibar +'+rep+(now!==was?' · '+c.name+' artık '+now[1]:''):'Sefer başarısız · iniş notu en az '+job.mark+' olmalıydı',6);job=null
  }
  save()
 }
 function tabs(){
  const bar=n('div',null,'sekme');for(const [id,t] of [['defter','Uçuş defteri'],['hava','Havayolum']]){const b=button(t,()=>{tab=id;draw()});b.setAttribute('aria-pressed',String(tab===id));bar.append(b)}return bar
 }
 const sum=rows=>{const d=n('div',null,'ozet');for(const [k,v] of rows){const s=n('span');s.append(n('small',k),n('b',v));d.append(s)}return d}
 function logPage(box){
  box.append(sum([['UÇUŞ',String(book.flights)],['SÜRE',clockOf(book.hours)],['EN İYİ İNİŞ',book.flights?String(book.best):'–']]))
  if(!book.log.length){box.append(n('p','Defter boş. Bir uçuşa çık, in; her iniş buraya kendiliğinden yazılır.'));return}
  const list=n('div',null,'satirlar')
  for(const l of book.log){
   const r=n('div',null,'satir'),left=n('div'),name=c=>field(c)?.name||c
   left.append(n('b',(l.a?name(l.a)+' → ':'Yaklaşma → ')+name(l.b)),n('small',new Date(l.d).toLocaleDateString('tr-TR',{day:'numeric',month:'short'})+' · '+kinds[l.p]+(l.t?' · '+clockOf(l.t):'')+(l.km>1?' · '+l.km+' km':'')+(l.pay?' · '+lira(l.pay):'')),n('small',l.w))
   const m=n('strong',String(l.m));m.className=l.m>=85?'iyi':l.m>=60?'orta':'kotu';r.append(left,m);list.append(r)
  }
  box.append(list)
 }
 function airPage(box){
  const c=book.air
  if(!c){
   box.append(n('p','Kendi havayolunu kur: sefer seç, uç, yumuşak in, para ve itibar kazan. İtibar büyüdükçe daha uzak şehirler açılır.'))
   const row=n('form',null,'kur'),input=n('input');input.maxLength=24;input.placeholder='Havayolunun adı';input.setAttribute('aria-label','Havayolunun adı');const go=n('button','Kur','white')
   row.append(input,go);row.onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(!name){input.focus();return}book.air={name,money:250000,rep:0,fleet:1,base:f.airliner?'LTFM':'LTAG',done:0};save();draw()};box.append(row);return
  }
  const r=rankOf(c),next=RANKS[RANKS.indexOf(r)+1]
  box.append(n('h3',c.name),n('p',r[1]+(next?' · sonraki: '+next[1]+' ('+c.rep+' / '+next[0]+' itibar)':' · en üst basamak')),
   sum([['KASA',lira(c.money)],['İTİBAR',String(c.rep)],['FİLO',c.fleet+' uçak'],['ÜS',field(c.base)?.name||c.base]]))
  const cost=price(c),buy=button('Yeni uçak al · '+lira(cost),()=>{c.money-=cost;c.fleet++;save();draw()});buy.disabled=c.money<cost||c.fleet>=6;if(c.fleet<6)box.append(buy)
  box.append(n('h3','Bekleyen seferler'))
  const list=n('div',null,'satirlar')
  for(const o of offers(c,!!f.airliner)){
   const row=n('div',null,'satir'),left=n('div');left.append(n('b',field(o.from).name+' → '+field(o.to).name),n('small',o.text+' · '+o.km+' km · iniş notu en az '+o.mark),n('small',lira(o.pay)))
   row.append(left,button('Uç',()=>{job={...o,armed:true};dialog.close();fly(o)},'white'));list.append(row)
  }
  box.append(list)
 }
 function draw(){const box=el('defterBody');box.replaceChildren(tabs());(tab==='defter'?logPage:airPage)(box)}
 el('openDefter').onclick=()=>{draw();dialog.showModal()};el('defterClose').onclick=()=>dialog.close()
 return {tick,begin,open(t){tab=t;draw();dialog.showModal()},get job(){return job},get book(){return book}}
}
/** The runway a contract starts from or ends on: the first one of the field. */
export const runwayAt=code=>ways.find(r=>r.code===code)?.key||byKey('LTFM-35L').key
