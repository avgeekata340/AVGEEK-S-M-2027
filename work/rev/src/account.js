// AVGEEK Games account: one nick and password for Story Mode and multiplayer.
// The address is relative, so the game works at any folder of the site.
export async function request(op,data={}){
 let response
 try{response=await fetch('api/oyun.php?op='+op,{method:'POST',headers:{'Content-Type':'application/json','X-Avgeek':'story'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})}catch{}
 if(!response?.headers.get('content-type')?.includes('application/json'))throw Error('Oyun sunucusuna ulaşılamadı. Serbest Uçuş tek başına çalışır.')
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{code:response.status})
 if(op==='login'||op==='register')remember(true)
 if(op==='logout')remember(false)
 return result
}
function remember(on){try{on?localStorage.setItem('avgeek.hesap','1'):localStorage.removeItem('avgeek.hesap')}catch{}}
export const known=()=>{try{return localStorage.getItem('avgeek.hesap')==='1'}catch{return false}}
