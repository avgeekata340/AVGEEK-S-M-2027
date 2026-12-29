// AVGEEK Games account: one nick and password for Story Mode and multiplayer.
// The address is relative, so the game works at any folder of the site.
// The browser remembers every account used here (yerel.js). A server that forgets one gets
// it back, rank included; without a server the account simply works on this device.
import {vault,save,opened,find,same,remember,answers,profileOf,create,solo,fighting,blank} from './yerel.js'
async function call(op,data={},last=false){
 let response;const key=vault().key
 try{response=await fetch((location.pathname.toLowerCase()==='/game'?location.pathname+'/':'')+'api/oyun.php?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Avgeek':'story'},credentials:'same-origin',keepalive:last,body:JSON.stringify(key?{...data,k:key}:data),signal:globalThis.AbortSignal?.timeout?.(12000)})}catch{}
 if(!response)throw Error('Oyun sunucusuna ulaşılamadı. İnternetini kontrol et.')
 if(!response.headers.get('content-type')?.includes('application/json'))throw Object.assign(Error('Bu adreste oyun sunucusu yok.'),{code:0})
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{code:response.status})
 return result
}
// No answer, not our server, or a server that cannot keep anything.
const absent=e=>!e.code||e.code>=500
let here=null,now=null,renewing=null,renewals=[]
const missing=e=>e.code===401&&/hesap yok/.test(e.message)
function signed(p,data,server){
 const s=vault();if(p.key)s.key=p.key;s.who={name:data.name,pass:data.pass};if(server)here=null
 const a=remember(p,data.pass,data.answer,server);navigator.storage?.persist?.().catch(()=>{});now=server?p:profileOf(a);return now
}
// What the server needs to open a forgotten account again, with the rank it had.
const again=who=>{const c=find(who.name)?.career;return c?.points||c?.losses?{...who,career:[c.points,c.wins,c.losses,c.kills,c.downs]}:who}
// A host that forgets a session, or even the whole account, must not throw the pilot out.
function renew(){
 return renewing??=(async()=>{
  const who=vault().who;if(!who)return false
  const t=Date.now();renewals=renewals.filter(v=>t-v<60000);if(renewals.length>=8)return false
  renewals.push(t)
  try{signed(await call('login',who),who,true);return true}catch(e){if(e.code!==401)throw e;if(!missing(e)){if(find(who.name)?.server!==false){vault().who=null;save()}return false}}
  try{signed(await call('register',again(who)),who,true);return true}catch(e){if(e.code!==409)throw e;return false}
 })().finally(()=>{renewing=null})
}
async function sign(op,data,onlineOnly){
 const own=find(data.name),mine=()=>same(own,data.pass)
 try{return signed(await call(op,data),data,true)}catch(e){
  // The wrong one of the two buttons: the account exists and the password fits.
  if(op==='register'&&e.code===409)try{return signed(await call('login',data),data,true)}catch(x){throw x.code===401?Error('Bu nick alınmış. Senin hesabınsa şifreyi kontrol et, değilse başka bir nick seç.'):x}
  if(op==='login'&&missing(e)&&mine())return signed(await call('register',again(data)),data,true)
  if(!absent(e))throw e
  if(onlineOnly)throw Error('Çok oyunculu sunucuya bağlanılamadı. Çevrimiçi giriş için yeniden dene.')
 }
 if(op==='login'&&!own)throw Error('Bu cihazda bu nickte hesap yok. Kaydol düğmesine bas.')
 if(op==='login'&&!mine()||op==='register'&&own&&!mine())throw Error(op==='login'?'Şifre yanlış.':'Bu nick bu cihazda kayıtlı, şifresi farklı.')
 if(op==='reset'&&!answers(own,data.answer))throw Error('Nick veya güvenlik cevabı yanlış.')
 here=own||create(data);return signed(profileOf(here),data,false)
}
async function who(){
 try{
  let p=await call('me');if(!p&&await renew())p=await call('me')
  if(p){here=null;if(find(p.name)||vault().who)remember(p,null,null,true);return now=p}
  if(vault().key){vault().key='';save()}
 }catch(e){if(!absent(e)&&e.code!==429)throw e}
 // Nobody to ask: the account of this device.
 const own=vault().who&&find(vault().who.name)||vault().who&&create(vault().who);if(!own)return null
 here=own;return now=profileOf(own)
}
const gained=c=>{const a=here||now&&find(now.name);if(a){a.career={...c};save()}if(now)now.career={...c}}
const mine=()=>({id:now.id,name:now.name,career:{...(now.career||blank())}})
export async function request(op,data={},last=false,onlineOnly=false){
 await opened
 if(op==='login'||op==='register'||op==='reset')return sign(op,data,onlineOnly)
 if(op==='me')return who()
 if(op==='reconnect'){
  if(!here)return now
  const local=here
  // Restore the existing session first after a temporary outage.
  const profile=await call('me')
  if(here!==local)return now
  if(profile&&profile.name===local.name){
   here=null;remember(profile,null,null,true);return now=profile
  }
  if(await renew()&&now&&!now.local)return now
  if(here===local)throw Error('Çevrimiçi giriş gerekli. Çıkış yapıp yeniden giriş yap.')
  return now
 }
 if(op==='logout'){
  if(!here)try{await call('logout')}catch(e){if(!absent(e)&&e.code!==401)throw e}
  Object.assign(vault(),{who:null,key:''});here=now=null;save();return {}
 }
 if(now&&(here||fighting(data)&&(op==='sync'?!data.mode||data.mode==='match':['ready','go','quit'].includes(op))))return solo(op,data,mine(),gained)
 let r
 try{r=await call(op,data,last)}catch(e){
  // The server has gone: a match without friends is played here.
  if(op==='match'&&absent(e)&&now&&[...data.us,...data.them].every(s=>!s[0]||s[0]===now.id))return solo(op,data,mine(),gained)
  if(e.code!==401||last||!await renew())throw e
  r=await call(op,data)
 }
 if(op==='sync'&&r.match?.career)gained(r.match.career)
 return r
}
export const lastNick=()=>vault().nick||''
export {opened}
