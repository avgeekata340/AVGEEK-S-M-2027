// AVGEEK Games account: one nick and password for Story Mode and multiplayer.
// The address is relative, so the game works at any folder of the site.
// Online identity comes from the server. A local flight never creates a server account.
import {vault,save,opened,find,same,remember,answers,profileOf,create,solo,fighting,blank} from './yerel.js'
const guestKey='avgeek.story.guest'
let checking=null,sessionPass=null
function guest(){
 const p={id:999999999,name:'Misafir',local:true,guest:true,guard:true,career:blank()}
 try{const c=JSON.parse(sessionStorage.getItem(guestKey));if(c)p.career=c;sessionStorage.setItem(guestKey,JSON.stringify(p.career))}catch{}
 here=null;return now=p
}
async function call(op,data={},last=false,cookieOnly=false){
 if(now?.guest)throw Error('Çevrimiçi işlemler için misafir oturumundan çıkıp giriş yap.')
 let response;const key=!cookieOnly&&vault().key
 try{response=await fetch((location.pathname.toLowerCase()==='/game'?location.pathname+'/':'')+'api/oyun.php?op='+op,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Avgeek':'story'},credentials:'same-origin',keepalive:last,body:JSON.stringify(key?{...data,k:key}:data),signal:globalThis.AbortSignal?.timeout?.(op==='me'?4000:op==='sync'?6000:12000)})}catch{}
 if(!response)throw Error('Oyun sunucusuna ulaşılamadı. İnternetini kontrol et.')
 if(response.status===403)throw Error('Oyun sunucusu erişimi reddetti (403). Yeniden kaydolma, mevcut hesabını kullan.')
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
 const s=vault();s.key=server?p.key||'':'';s.who={name:p.name};sessionPass=data.pass;if(server)here=null
 const a=remember(p,data.pass,data.answer,server);navigator.storage?.persist?.().catch(()=>{});now=server?p:profileOf(a);return now
}
async function restoreCookie(saved){
 const prior=saved&&find(saved.name)
 if(!vault().key||!prior?.server)return null
 const p=await call('me',{},false,true)
 if(!p||p.id!==prior.id||p.name!==prior.name||vault().who!==saved)return null
 vault().key=p.key||'';save()
 return p
}
function renew(){
 return renewing??=(async()=>{
  const saved=vault().who;if(!saved||now?.guest)return false
  const restored=await restoreCookie(saved)
  if(restored){here=null;now=restored;remember(restored,null,null,true);return true}
  if(!sessionPass)return false
  const who={name:saved.name,pass:sessionPass}
  const t=Date.now();renewals=renewals.filter(v=>t-v<60000);if(renewals.length>=8)return false
  renewals.push(t)
  try{
   const p=await call('login',who)
   if(vault().who!==saved||now&&!now.local&&now.id!==p.id)return false
   signed(p,who,true);return true
  }catch(e){if(e.code!==401)throw e;return false}
 })().finally(()=>{renewing=null})
}
async function sign(op,data,onlineOnly){
 const own=find(data.name),mine=()=>same(own,data.pass)
 try{return signed(await call(op,data),data,true)}catch(e){
  // The wrong one of the two buttons: the account exists and the password fits.
  if(op==='register'&&e.code===409)try{return signed(await call('login',data),data,true)}catch(x){throw x.code===401?Error('Bu nick alınmış. Senin hesabınsa şifreyi kontrol et, değilse başka bir nick seç.'):x}
  if(op==='login'&&e.code===401&&own?.server&&mine())throw Error('Sunucu daha önce kullandığın giriş bilgilerini doğrulayamadı. Kaydın bu cihazda duruyor. Yeniden kaydolma.')
  if(op==='login'&&missing(e)){
   if(own&&!own.server&&mine()&&!onlineOnly){here=own;return signed(profileOf(own),data,false)}
   throw Error(own?'Kayıt bu cihazda var. Sunucu hesabı bulamadı. Yeniden kayıt açmadan sunucu bağlantısını kontrol et.':'Bu oyun sunucusunda bu nick bulunamadı. Oyun hesabının nickini kontrol et.')
  }
  if(!absent(e))throw e
  if(onlineOnly||op!=='login'){if(e.message.includes('(403)'))throw e;throw Error('Oyun sunucusuna ulaşılamadı. Hesap değişmedi. Tek kişilik oyun için Story Mode’da misafir olarak devam edebilirsin.')}
 }
 if(op==='login'&&!own)throw Error('Sunucuya ulaşılamıyor. Tekrar kaydolma. Bağlantı gelince giriş yap veya misafir olarak oyna.')
 if(op==='login'&&!mine()||op==='register'&&own&&!mine())throw Error(op==='login'?'Şifre yanlış.':'Bu nick bu cihazda kayıtlı, şifresi farklı.')
 if(op==='reset'&&!answers(own,data.answer))throw Error('Nick veya güvenlik cevabı yanlış.')
 here=own||create(data);return signed(profileOf(here),data,false)
}
async function who(){
 try{if(sessionStorage.getItem(guestKey))return guest()}catch{}
 const saved=vault().who
 if(saved?.pass){sessionPass=saved.pass;delete saved.pass;save()}
 try{
  let p=await call('me')
  if(!p&&saved&&vault().key){
   await new Promise(done=>setTimeout(done,500))
   if(vault().who!==saved)return now
   p=await call('me')
  }
  if(!p&&sessionPass&&await renew())p=await call('me');else if(!p&&!sessionPass)p=await restoreCookie(saved)
  if(p){here=null;if(find(p.name)||vault().who)remember(p,null,null,true);return now=p}
  // Keep the last session key until explicit logout or a successful new sign-in.
  if(!saved||find(saved.name)?.server)return null
 }catch(e){if(!absent(e)&&e.code!==429)throw e}
 // Nobody to ask: the account of this device.
 const own=saved&&find(saved.name);if(!own)return null
 here=own;return now=profileOf(own)
}
const gained=c=>{if(now?.guest){now.career={...c};try{sessionStorage.setItem(guestKey,JSON.stringify(c))}catch{}return}const a=here||now&&find(now.name);if(a){a.career={...c};save()}if(now)now.career={...c}}
const mine=()=>({id:now.id,name:now.name,career:{...(now.career||blank())}})
export async function request(op,data={},last=false,onlineOnly=false){
 await opened
 if(op==='login'||op==='register'||op==='reset')return sign(op,data,onlineOnly)
 if(op==='me')return checking??=who().finally(()=>{checking=null})
 if(op==='guest')return guest()
 if(now?.guest&&op==='logout'){try{sessionStorage.removeItem(guestKey)}catch{}now=null;return {}}
 if(now?.guest&&op==='reconnect')throw Error('Misafir oturumundan çıkıp giriş yap.')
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
  sessionPass=null;Object.assign(vault(),{who:null,key:''});here=now=null;save();return {}
 }
 if(now&&(here||now.guest||fighting(data,now.id)&&(op==='sync'||['ready','go','quit'].includes(op)))){
  if(op==='match'&&[...data.us,...data.them].some(s=>s[0]&&s[0]!==now.id))throw Error('Arkadaşla oynamak için çevrimiçi giriş yap.')
  return solo(op,data,mine(),gained)
 }
 let r
 try{r=await call(op,data,last)}catch(e){
  // The server has gone: a match without friends is played here.
  if(op==='match'&&absent(e)&&now&&[...data.us,...data.them].every(s=>!s[0]||s[0]===now.id))return solo(op,data,mine(),gained)
  if(e.code!==401||last)throw e
  // A rejected session can be transient. Never replace the token by silently
  // logging in again during flight. Only retry an explicit rejection.
  const user=now,key=vault().key
  if(!user||user.local||!['sync','match','ready','go','quit','find','invite','answer'].includes(op))throw e
  const delays=op==='sync'?[350]:[350,950,1800]
  for(const delay of delays){
   await new Promise(done=>setTimeout(done,delay+Math.random()*200))
   if(now!==user||vault().key!==key)throw e
   try{r=await call(op,data);break}catch(retry){if(retry.code!==401)throw retry}
  }
  if(!r)throw Object.assign(Error('Sunucu oturumu doğrulayamadı. Yeniden kayıt açmadan bağlantıyı kontrol et.'),{code:401})
 }
 if(op==='sync'&&r.match?.career)gained(r.match.career)
 return r
}
export const lastNick=()=>vault().nick||''
export {opened}
