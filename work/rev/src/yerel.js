// The accounts this browser remembers, and Story Mode without a server.
// Where the game has no server (GitHub Pages, the offline package, a host that is down)
// the account, its rank and whole matches against the computer live here instead.
const BOTS=['Doğan','Atmaca','Yıldırım','Bozkurt','Kartal','Şahin','Akbaba','Pençe']
export const UNITS=['Tank','Hava savunma','Radar'],WORTH=[8,30,20]
const STEPS=[0,300,900,1900,3400,5500,8200,11800,16000],rankOf=p=>STEPS.findLastIndex(s=>p>=s)
export const blank=()=>({points:0,wins:0,losses:0,kills:0,downs:0})
// --- the safe: kept twice, because phones empty one of them now and then -------------
const KEY='avgeek.kasa'
let safe={list:[],who:null,key:'',nick:''}
const base=()=>new Promise((ok,no)=>{const r=indexedDB.open('avgeek',1);r.onupgradeneeded=()=>r.result.createObjectStore('kasa');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function mirror(text){
 const db=await base();return new Promise((ok,no)=>{const s=db.transaction('kasa',text===undefined?'readonly':'readwrite').objectStore('kasa'),r=text===undefined?s.get(KEY):s.put(text,KEY);r.onsuccess=()=>{ok(r.result);db.close()};r.onerror=()=>no(r.error)})
}
export function save(){
 const text=JSON.stringify(safe);try{localStorage.setItem(KEY,text)}catch{}
 mirror(text).catch(()=>{})
}
const sound=s=>s&&Array.isArray(s.list)?{who:null,key:'',nick:'',...s}:null
export const opened=(async()=>{
 let found=null;try{found=sound(JSON.parse(localStorage.getItem(KEY)))}catch{}
 // Written by earlier versions of the game.
 if(!found)try{const w=JSON.parse(localStorage.getItem('avgeek.giris')),k=localStorage.getItem('avgeek.anahtar')||'';if(w?.name&&w?.pass||k)found={list:[],who:w?.pass?w:null,key:k,nick:w?.name||''}}catch{}
 if(!found)try{found=sound(JSON.parse(await Promise.race([mirror(),new Promise(ok=>setTimeout(ok,1500))])))}catch{}
 if(found){safe=found;save()}
 for(const k of ['avgeek.giris','avgeek.anahtar','avgeek.hesap'])try{localStorage.removeItem(k)}catch{}
})()
export const vault=()=>safe
// --- passwords are only kept as a salted digest ------------------------------------
const K=[],H0=[];{let n=2;const part=x=>(x-Math.floor(x))*4294967296|0;while(K.length<64){let prime=true;for(let i=2;i*i<=n;i++)if(n%i===0){prime=false;break}if(prime){if(H0.length<8)H0.push(part(Math.sqrt(n)));K.push(part(Math.cbrt(n)))}n++}}
export function sha(text){
 const b=[...new TextEncoder().encode(text)],bits=b.length*8,h=H0.slice(),w=new Int32Array(64);b.push(128);while(b.length%64!==56)b.push(0);for(let i=7;i>=0;i--)b.push(i>3?0:bits>>>i*8&255)
 for(let o=0;o<b.length;o+=64){
  for(let i=0;i<64;i++)if(i<16)w[i]=b[o+i*4]<<24|b[o+i*4+1]<<16|b[o+i*4+2]<<8|b[o+i*4+3];else{const x=w[i-15],y=w[i-2];w[i]=w[i-16]+w[i-7]+((x>>>7|x<<25)^(x>>>18|x<<14)^x>>>3)+((y>>>17|y<<15)^(y>>>19|y<<13)^y>>>10)|0}
  let [A,B,C,D,E,F,G,I]=h
  for(let i=0;i<64;i++){const t=I+((E>>>6|E<<26)^(E>>>11|E<<21)^(E>>>25|E<<7))+(E&F^~E&G)+K[i]+w[i]|0,u=((A>>>2|A<<30)^(A>>>13|A<<19)^(A>>>22|A<<10))+(A&B^A&C^B&C)|0;I=G;G=F;F=E;E=D+t|0;D=C;C=B;B=A;A=t+u|0}
  ;[A,B,C,D,E,F,G,I].forEach((v,i)=>{h[i]=h[i]+v|0})
 }
 return h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')
}
const digest=(text,salt)=>{let d=salt+text;for(let i=0;i<1500;i++)d=sha(d+salt);return d}
export const fold=n=>String(n||'').trim().normalize('NFKC').replace(/[İIı]/g,'i').toLowerCase()
const word=a=>typeof a==='string'?fold(a).replace(/[^\p{L}\d]+/gu,''):''
export const find=name=>safe.list.find(a=>a.handle===fold(name))
export const same=(a,pass)=>!!a?.hash&&a.hash===digest(pass,a.salt)
export function remember(profile,pass,answer,server){
 let a=find(profile.name);if(!a){a={handle:fold(profile.name),career:blank()};safe.list.push(a)}
 a.name=profile.name;a.id=profile.id;if(profile.career)a.career={...profile.career};a.server=server||!!a.server
 if(pass){a.salt=sha(Math.random()+':'+Date.now()+profile.name).slice(0,24);a.hash=digest(pass,a.salt)}
 if(answer)a.answer=digest(word(answer),a.salt),a.asked=a.salt
 safe.nick=a.name;save();return a
}
export const answers=(a,text)=>!!a?.answer&&a.answer===digest(word(text),a.asked)
export const profileOf=a=>({id:a.id,name:a.name,career:{...a.career},guard:!!a.answer,local:true})
export function create({name,pass,answer}){
 name=String(name||'').trim().normalize('NFKC')
 if(!/^[\p{L}\d_]{3,20}$/u.test(name)||String(pass).length<8||String(pass).length>128)throw Error('Nick 3–20 harf, rakam veya alt çizgi, şifre 8–128 karakter olmalı.')
 if(answer!==undefined&&word(answer).length<2)throw Error('Güvenlik cevabı en az 2 harf olmalı.')
 return remember({name,id:900000000+Math.floor(Math.random()*9e7)},pass,answer,false)
}
// --- a match against the computer, judged with the rules of the server -----------------
const SPOT='avgeek.yerelsavas'
let m=null;try{m=JSON.parse(sessionStorage.getItem(SPOT))}catch{}
const hold=()=>{try{m?sessionStorage.setItem(SPOT,JSON.stringify(m)):sessionStorage.removeItem(SPOT)}catch{}}
export const sideOf=seat=>(seat<8?seat>3:seat>15)?1:0
export const beaten=(seats,side)=>[seats.filter(s=>s.seat<8),seats.filter(s=>s.seat>7)].some(l=>{const own=l.filter(s=>sideOf(s.seat)===side);return own.length>0&&own.every(s=>s.gone)})
const worth=s=>s.seat>7?WORTH[s.data[0]]:10+10*(s.uid?0:s.data[1])
function settle(me,gain){
 const lost=[beaten(m.seats,0),beaten(m.seats,1)];if(m.status!==1||!lost[0]&&!lost[1])return
 m.status=2;m.won=lost[1]?1:0
 const s=m.seats.find(x=>x.uid===me.id),foes=m.seats.filter(x=>sideOf(x.seat)===1),mine=foes.filter(x=>x.gone&&x.killer===me.id)
 s.score=mine.reduce((n,x)=>n+worth(x),0)+(m.won?20+Math.floor(foes.reduce((n,x)=>n+worth(x),0)/2)+(s.gone?0:10):0)
 const c=me.career;c.points+=s.score;c[m.won?'wins':'losses']++;c.kills+=mine.filter(x=>x.seat<8).length;if(s.gone)c.downs++;gain(c)
}
const idOf=s=>s.uid||-s.seat-1
export const nameOf=s=>s.seat>7?UNITS[s.data[0]]+' '+(s.seat%8+1):BOTS[s.seat]
function view(me){
 if(!m)return null
 return {id:m.id,owner:me.id,status:m.status,won:m.won,host:true,home:m.home,away:m.away,air:m.air,t:Date.now()-m.at,...(m.status===2&&{career:{...me.career}}),
  seats:m.seats.map(s=>({seat:s.seat,uid:s.uid,id:idOf(s),name:s.uid?me.name:nameOf(s),r:s.uid?rankOf(me.career.points):s.seat>7?0:s.data[1],d:s.data,ready:s.ready,gone:s.gone?1:0,killer:s.killer,score:s.score,kills:m.seats.filter(x=>x.gone&&sideOf(x.seat)!==sideOf(s.seat)&&x.killer===idOf(s)).length}))}
}
export const fighting=(input,uid)=>!!m&&m.seats[0].uid===uid&&(input?.id===undefined||input.id===m.id)
export function solo(op,input,me,gain){
 if(m&&m.seats[0].uid!==me.id){m=null;hold()}
 if(op==='match'){
  const seats=[];for(const [list,first] of [[input.us,0],[input.them,4]])list.forEach((r,i)=>seats.push({seat:first+i,uid:!first&&!i?me.id:0,data:r.slice(1)}))
  const n=[8,16];for(const [side,...r] of input.yer||[])if(n[side]<8+side*8+8)seats.push({seat:n[side]++,uid:0,data:r})
  for(const s of seats)Object.assign(s,{ready:0,gone:0,killer:0,score:0})
  m={id:Date.now()%1e9+1e9,status:0,won:0,at:Date.now(),home:input.home,away:input.away,air:input.air?1:0,seats};hold();return {id:m.id}
 }
 if(op==='ready'||op==='go'){if(!m||m.id!==input.id)throw Error('Bu savaş artık yok.');const s=m.seats[0];s.ready=1;if(input.d&&m.status===0)s.data=input.d;if(m.status===0){m.status=1;m.at=Date.now()}hold();return {}}
 if(op==='quit'){if(m?.id===input.id){if(m.status===1){m.seats[0].gone=1;settle(me,gain);if(m.status===1){m.status=2;me.career.losses++;gain(me.career)}}m=null;hold()}return {}}
 if(op==='sync'){
  if(m?.status===1&&input.m===m.id)for(const [kind,d,from] of input.e||[])if(kind==='down'){
   const s=m.seats.find(s=>idOf(s)===(from??me.id));if(s&&!s.gone){s.gone=1;s.killer=m.seats.some(x=>idOf(x)===d[0])?d[0]:0;settle(me,gain)}hold()
  }
  return {id:me.id,players:[],group:[],invites:[],events:[],last:0,online:0,match:view(me)}
 }
 if(op==='top'){const l=safe.list.filter(a=>a.career.points>0).sort((a,b)=>b.career.points-a.career.points);return {list:l.slice(0,20).map(a=>({id:a.id,name:a.name,...a.career})),me:1+l.filter(a=>a.career.points>me.career.points).length}}
 if(op==='guard'){const a=find(me.name);if(word(input.answer).length<2)throw Error('Güvenlik cevabı en az 2 harf olmalı.');a.answer=digest(word(input.answer),a.salt);a.asked=a.salt;save();return {}}
 if(op==='invite'||op==='find')throw Error('Arkadaşınla oynamak için sunucu gerekir. Oyunu api klasörüyle birlikte siteden aç.')
 return {}
}
