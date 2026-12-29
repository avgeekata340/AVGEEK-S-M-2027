// "Kendi senaryon": the player sets every part of the scene, from a lone tanker to a war.
import {PLACES} from './seferler.js'
import {RANKS} from './ranks.js'
const n=(from,to,step,start,show)=>({from,to,step,start,show:show||String})
const pick=(names,start=0)=>({from:0,to:names.length-1,step:1,start,show:i=>names[i],turn:true})
const areas=Object.keys(PLACES),tr=(v,k)=>v.toFixed(k).replace('.',',')
const hour=v=>String(Math.floor(v)).padStart(2,'0')+':'+(v%1?'30':'00')
export const GROUPS=[
 ['Uçuş',{air:['Başlangıç',pick(['Pistte','Havada','TCG Anadolu’da','Gemiye inişte'],1)],area:['Yer',pick(areas.map(a=>PLACES[a][2]))],hour:['Saat',{...n(0,23.5,.5,11.5,hour),turn:true}],height:['İrtifa',n(300,12000,300,3000,v=>v.toLocaleString('tr')+' m')],fuel:['Yakıt',n(5,100,5,60,v=>'%'+v)],wind:['Rüzgâr',n(0,60,5,0,v=>v?v+' kt':'Yok')]}],
 ['Yakıt ikmali',{tanker:['Tanker',pick(['Yok','Var'],1)],mates:['Kanattaki kol arkadaşı',n(0,4,1,1)],mate:['Arkadaşın uçağı',pick(['Eurofighter','F-35B'])]}],
 ['Hava',{ours:['Bizim savaş uçağı',n(0,12,1,0)],foes:['Düşman uçağı',n(0,24,1,0)],skill:['Düşman pilotu',pick(RANKS,1)]}],
 ['Yer',{leopard:['Bizim tank',n(0,30,1,0)],tank:['Düşman tankı',n(0,40,1,0)],sam:['Hava savunma',n(0,12,1,0)],radar:['Radar',n(0,8,1,0)],truck:['Yakıt tankeri (araç)',n(0,20,1,0)],store:['Konteyner',n(0,20,1,0)]}],
 ['Kurallar',{harm:['Vurulunca',pick(['Hasar yok','Hasar alırsın'],1)],limit:['Süre',n(0,60,1,0,v=>v?v+' dk':'Sınırsız')]}]
]
const FIELDS=Object.assign({},...GROUPS.map(g=>g[1]))
const blank=()=>Object.fromEntries(Object.entries(FIELDS).map(([k,[,d]])=>[k,d.start]))
const none={tanker:0,mates:0,ours:0,foes:0,leopard:0,tank:0,sam:0,radar:0,truck:0,store:0}
export const READY=[['Sadece yakıt',{...none,tanker:1,mates:1,fuel:40}],['Hava savaşı',{...none,ours:2,foes:4,fuel:100}],['Tank savaşı',{...none,leopard:8,tank:12,height:1500}],['Büyük savaş',{tanker:1,mates:2,ours:4,foes:8,leopard:12,tank:16,sam:3,radar:2,truck:4,store:4,fuel:80}],['Boş gökyüzü',none]]
const KEY='avgeek.senaryo'
export function recall(){
 const s=blank();try{const o=JSON.parse(localStorage.getItem(KEY))||{};for(const k in s){const d=FIELDS[k][1];if(Number.isFinite(o[k])&&o[k]>=d.from&&o[k]<=d.to)s[k]=o[k]}}catch{}
 return s
}
export const area=s=>areas[s.area]
// The panel with a − and a + for each value; holding a button runs through them.
export function builder(start){
 const s=recall(),box=document.createElement('div'),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},shown=[],heavy=make('p','heavy')
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{};paint()}
 const paint=()=>{for(const fn of shown)fn();const load=s.ours*2+s.foes*2+s.mates*2+(s.leopard+s.tank+s.sam+s.radar+s.truck+s.store)*.5;heavy.textContent=load>40?'Çok kalabalık. Telefonda ya da zayıf bilgisayarda yavaşlayabilir.':''}
 const ready=make('div','ready');for(const [name,v] of READY){const b=make('button','',name);b.type='button';b.onclick=()=>{Object.assign(s,v);keep()};ready.append(b)}
 box.className='kur';box.append(ready)
 for(const [title,fields] of GROUPS){
  const g=make('section');g.append(make('h3','',title))
  for(const [k,[label,d]] of Object.entries(fields)){
   const row=make('div','adim'),value=make('output'),move=by=>{let v=s[k]+by*d.step;if(d.turn)v=v>d.to?d.from:v<d.from?d.to:v;s[k]=Math.min(d.to,Math.max(d.from,v));keep()}
   const knob=(sign,text)=>{
    const b=make('button','',text);b.type='button';b.setAttribute('aria-label',label+(sign<0?' azalt':' artır'));let timer=0;const stop=()=>{clearTimeout(timer);timer=0}
    b.onpointerdown=e=>{if(e.button)return;let wait=380;const run=()=>{move(sign);timer=setTimeout(run,wait);wait=Math.max(45,wait*.72)};run()}
    b.onpointerup=b.onpointerleave=b.onpointercancel=stop;b.onclick=e=>{if(!e.detail)move(sign)};b.oncontextmenu=e=>e.preventDefault();return b}
   row.append(make('span','',label),knob(-1,'−'),value,knob(1,'+'));g.append(row);shown.push(()=>{const t=d.show(s[k]);if(value.textContent!==t)value.textContent=t})
  }
  box.append(g)
 }
 const go=make('button','basla','Senaryoyu başlat');go.type='button';go.onclick=()=>start({...s});box.append(heavy,go);paint();return box
}
