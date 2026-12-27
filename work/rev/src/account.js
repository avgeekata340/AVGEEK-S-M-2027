// AVGEEK Games account: one nick and password for Story Mode and multiplayer.
// The address is relative, so the game works at any folder of the site.
async function call(op,data,last){
 let response
 try{response=await fetch('api/oyun.php?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Avgeek':'story'},credentials:'same-origin',keepalive:last,body:JSON.stringify(key()?{...data,k:key()}:data),signal:AbortSignal.timeout?.(12000)})}catch{}
 if(!response)throw Error('Oyun sunucusuna ulaşılamadı. İnternetini kontrol et.')
 if(!response.headers.get('content-type')?.includes('application/json'))throw Object.assign(Error(response.status===404||response.status===405||response.ok?'Sunucuda api/oyun.php çalışmıyor. api klasörünü oyunun yanına yükle.':'Sunucu isteği geri çevirdi (HTTP '+response.status+'). Biraz sonra tekrar dene.'),{code:0,busy:true})
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{code:response.status})
 if(op==='login'||op==='register'||op==='reset')remember(result.key)
 return result
}
// A host that forgets a session, or even the whole account, must not throw the pilot out:
// the game signs in again by itself, and registers the same nick anew if it is gone.
let renewing=null,renewals=[]
function renew(){
 return renewing??=(async()=>{
  const who=saved();if(!who)return false
  const now=Date.now();renewals=renewals.filter(t=>now-t<60000);if(renewals.length>=8)return false
  renewals.push(now)
  try{await call('login',who);return true}catch(e){if(e.code!==401)throw e}
  try{await call('register',who);return true}catch(e){if(e.code!==409)throw e;save();return false}
 })().finally(()=>{renewing=null})
}
export async function request(op,data={},last=false){
 const signing=op==='login'||op==='register'||op==='reset'
 let result
 try{result=await call(op,data,last)}catch(e){
  if(e.code!==401||signing||op==='logout'||last||!await renew())throw e
  result=await call(op,data)
 }
 if(op==='me'&&!result&&await renew())result=await call('me',{})
 if(signing)save(data)
 if(op==='logout'){remember('');save()}
 if(op==='me'&&!result)remember('')
 return result
}
// Kept only in this browser, and removed by Çıkış yap.
function saved(){try{const w=JSON.parse(localStorage.getItem('avgeek.giris'));return w?.name&&w?.pass?w:null}catch{return null}}
function save(who){try{who?localStorage.setItem('avgeek.giris',JSON.stringify({name:who.name,pass:who.pass})):localStorage.removeItem('avgeek.giris')}catch{}}
let held=''
const key=()=>{try{return held||=localStorage.getItem('avgeek.anahtar')||''}catch{return held}}
function remember(k){
 held=k||''
 try{for(const [n,v] of [['avgeek.hesap',k?'1':''],['avgeek.anahtar',held]])v?localStorage.setItem(n,v):localStorage.removeItem(n)}catch{}
}
export const known=()=>{try{return localStorage.getItem('avgeek.hesap')==='1'}catch{return false}}
