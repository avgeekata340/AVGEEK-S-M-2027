import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const proc=spawn(process.execPath,[new URL('../../story-server.mjs',import.meta.url).pathname],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',STORY_DB:':memory:'}})
try{
 const [data]=await once(proc.stdout,'data')
 const api='http://127.0.0.1:'+Number(data)+'/api/story/'
 async function post(op,body={},session=''){
  const res=await fetch(api+op,{method:'POST',headers:{'X-Avgeek':'story',cookie:session},body:JSON.stringify(body)})
  return {status:res.status,profile:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]}
 }
 const user={name:'Taha',pass:randomBytes(16).toString('hex')}
 const first=await post('register',user)
 assert.equal(first.profile.name,'Taha')
 assert.equal(first.profile.level,0)
 assert.equal((await post('register',{...user,name:'TAHA'})).status,409)
 assert.equal((await post('login',{...user,pass:'wrong-password'})).status,401)
 assert.equal((await post('complete',{mission:0})).status,401)
 assert.equal((await post('complete',{mission:1},first.cookie)).status,409)
 await Promise.all([0,0].map(mission=>post('complete',{mission},first.cookie)))
 assert.equal((await post('me',{},first.cookie)).profile.level,1)
 await post('logout',{},first.cookie)
 assert.equal((await post('me',{},first.cookie)).profile,null)
 assert.equal((await post('login',user)).profile.level,1)
 const pair=await Promise.all(['Aslı','ASLI'].map(name=>post('register',{...user,name})))
 assert.deepEqual(pair.map(r=>r.status).sort(),[200,409])
 console.log('Kayıt, giriş, eşzamanlı ad çakışması, oturum, çıkış ve ilerleme testleri geçti.')
}finally{proc.kill()}
