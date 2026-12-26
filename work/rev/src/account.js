// AVGEEK Games account: one nick and password for Story Mode and multiplayer.
// The address is relative, so the game works at any folder of the site.
export async function request(op,data={},last=false){
 let response
 try{response=await fetch('api/oyun.php?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Avgeek':'story'},credentials:'same-origin',keepalive:last,body:JSON.stringify(key()?{...data,k:key()}:data),signal:AbortSignal.timeout?.(12000)})}catch{}
 if(!response)throw Error('Oyun sunucusuna ulaşılamadı. İnternetini kontrol et.')
 if(!response.headers.get('content-type')?.includes('application/json'))throw Object.assign(Error(response.status===404||response.status===405||response.ok?'Sunucuda api/oyun.php çalışmıyor. api klasörünü oyunun yanına yükle.':'Sunucu isteği geri çevirdi (HTTP '+response.status+'). Biraz sonra tekrar dene.'),{code:0,busy:true})
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{code:response.status})
 if(op==='login'||op==='register')remember(result.key)
 if(op==='logout'||op==='me'&&!result)remember('')
 return result
}
let held=''
const key=()=>{try{return held||=localStorage.getItem('avgeek.anahtar')||''}catch{return held}}
function remember(k){
 held=k||''
 try{for(const [n,v] of [['avgeek.hesap',k?'1':''],['avgeek.anahtar',held]])v?localStorage.setItem(n,v):localStorage.removeItem(n)}catch{}
}
export const known=()=>{try{return localStorage.getItem('avgeek.hesap')==='1'}catch{return false}}
