// The same account, group, weapon and progress checks against both backends.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,cpSync,rmSync,existsSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const root=new URL('../../',import.meta.url).pathname
async function suite(base){
 const call=async(op,body={},cookie='',extra={})=>{
  const res=await fetch(base+'api/oyun.php?op='+op,{method:'POST',headers:{'X-Avgeek':'story',cookie,...extra},body:JSON.stringify(body)})
  return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0],raw:res.headers.get('set-cookie')}
 }
 const pass=randomBytes(12).toString('hex'),names=['Taha','Işık_1','Göktürk']
 // The very first visitors arrive together, before any table exists.
 await Promise.all(Array.from({length:8},(_,i)=>call('register',{name:'ilk_'+i,pass}).then(r=>assert.equal(r.status,200))))
 const [a,b,c]=await Promise.all(names.map(name=>call('register',{name,pass})))
 for(const r of [a,b,c]){assert.equal(r.status,200);assert.match(r.raw,/HttpOnly; SameSite=Lax/);assert.ok(!JSON.stringify(r.data).includes('secret'))}
 assert.equal((await call('register',{name:'TAHA',pass})).status,409)
 assert.equal((await call('register',{name:'ışIK_1',pass})).status,409)
 assert.equal((await call('register',{name:'a b',pass})).status,400)
 assert.equal((await call('register',{name:'Kisa',pass:'1234'})).status,400)
 assert.equal((await call('login',{name:'taha',pass:'yanlis-sifre'})).status,401)
 assert.equal((await call('login',{name:'Yokboyle',pass})).status,401)
 assert.equal((await call('login',{name:'taha',pass})).data.name,'Taha')
 assert.equal((await fetch(base+'api/oyun.php?op=me',{method:'POST',body:'{}'})).status,403)
 assert.equal((await call('me',{},'','')).data,null)
 for(const op of ['sync','invite','answer','leave','complete'])assert.equal((await call(op)).status,401,op)
 const pair=await Promise.all(['Aslı','ASLI'].map(name=>call('register',{name,pass})))
 assert.deepEqual(pair.map(r=>r.status).sort(),[200,409])
 // A host or browser that drops cookies: the key in the body is enough.
 const back=await call('login',{name:'taha',pass});assert.match(back.data.key,/^[0-9a-f]{64}$/)
 assert.equal((await call('me',{k:back.data.key})).data.name,'Taha');assert.equal((await call('sync',{k:back.data.key,mode:'off'})).status,200)
 assert.equal((await call('me',{k:'0'.repeat(64)})).data,null)
 assert.match((await call('login',{name:'Yokboyle',pass})).data.error,/hesap yok/)
 // Everyone sees everyone who chose the open sky, nobody else.
 const s=(x,y=900)=>[1000,x,y,0,0,0,0,1,0,0,-150,0,0,0,0,0]
 const sync=(who,o)=>call('sync',{after:0,...o},who.cookie).then(r=>(assert.equal(r.status,200),r.data))
 await sync(a,{mode:'all',s:s(10)});await sync(c,{mode:'off',s:s(5)})
 let v=await sync(b,{mode:'all',s:s(20)})
 assert.deepEqual(v.players.map(p=>[p.name,p.s[1]]),[['Taha',10]]);assert.equal(v.online,2)
 assert.equal((await sync(c,{mode:'off'})).players.length,0)
 assert.equal((await sync(a,{mode:'all',s:[1,'x']})).id,a.data.id)
 assert.equal((await sync(b,{mode:'all'})).players[0].s,null)
 // Groups: a request, an answer, and a sky of their own.
 assert.equal((await call('invite',{name:'Yokboyle'},a.cookie)).status,404)
 assert.equal((await call('invite',{name:'taha'},a.cookie)).status,400)
 assert.equal((await call('invite',{name:'Aslı'},a.cookie)).status,409)
 assert.equal((await call('invite',{name:'IŞIK_1'},a.cookie)).data.name,'Işık_1')
 v=await sync(b,{mode:'all',s:s(20)});assert.equal(v.invites[0].name,'Taha')
 assert.equal((await call('answer',{id:v.invites[0].id,yes:true},c.cookie)).status,410)
 assert.equal((await call('answer',{id:v.invites[0].id,yes:true},b.cookie)).status,200)
 assert.equal((await call('invite',{name:'Işık_1'},a.cookie)).status,409)
 await sync(a,{mode:'group',s:s(10),armed:true});await sync(c,{mode:'all',s:s(9),armed:true})
 v=await sync(b,{mode:'group',s:s(20),armed:false})
 assert.deepEqual(v.players.map(p=>p.name),['Taha']);assert.equal(v.group.length,2)
 assert.equal((await sync(c,{mode:'all',s:s(9),armed:true})).players.length,0)
 assert.equal((await sync(c,{mode:'group',s:s(9)})).players.length,0)
 // An unarmed pilot can neither fire nor be named as a target.
 const blast=id=>[['blast',[3,1,2,3,id]]]
 await sync(b,{mode:'group',s:s(20),e:blast(a.data.id)})
 assert.equal((await sync(a,{mode:'group',s:s(10),armed:true})).events.length,0)
 await sync(a,{mode:'group',s:s(10),armed:true,e:blast(b.data.id)})
 v=await sync(b,{mode:'group',s:s(20),armed:true});assert.equal(v.events[0].d[4],0)
 await sync(a,{mode:'group',s:s(10),armed:true,e:[...blast(b.data.id),['hack',[1]],['shot',[1]]]})
 v=await sync(b,{mode:'group',s:s(20),armed:true,after:v.last})
 assert.equal(v.events.length,1);assert.equal(v.events[0].d[4],b.data.id);assert.equal(v.events[0].name,'Taha')
 assert.equal((await sync(b,{mode:'group',s:s(20),armed:true,after:v.last})).events.length,0)
 await sync(c,{mode:'all',s:s(9),armed:true});assert.equal((await sync(c,{mode:'all',armed:true})).events.length,0)
 await call('leave',{},b.cookie);assert.equal((await sync(a,{mode:'group',s:s(10)})).players.length,0)
 // Story progress belongs to the same account.
 assert.equal((await call('complete',{mission:1},a.cookie)).status,409)
 await Promise.all([0,0].map(mission=>call('complete',{mission},a.cookie)))
 assert.equal((await call('me',{},a.cookie)).data.level,1)
 await call('logout',{},a.cookie);assert.equal((await call('me',{},a.cookie)).data,null)
 assert.equal((await sync(b,{mode:'all'})).players.some(p=>p.name==='Taha'),false)
 const t=performance.now();await Promise.all(Array.from({length:60},(_,i)=>sync(i%2?b:c,{mode:'all',s:s(i)})))
 return (performance.now()-t)/60
}
const wait=async url=>{for(let i=0;i<60;i++){try{await fetch(url);return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('Sunucu açılmadı')}
const node=spawn(process.execPath,[root+'story-server.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',STORY_DB:':memory:'}})
try{const [d]=await once(node.stdout,'data');console.log('Node /Game/: hesap, grup, davet, silah ve ilerleme geçti ·',(await suite('http://127.0.0.1:'+Number(d)+'/Game/')).toFixed(1),'ms/istek')}finally{node.kill()}
// A shared-hosting layout: public_html/Game with the database outside the public folder.
const box=mkdtempSync(join(tmpdir(),'avgeek-'))
mkdirSync(box+'/public_html/Game',{recursive:true});cpSync(root+'api',box+'/public_html/Game/api',{recursive:true})
const php=spawn('php',['-S','127.0.0.1:3177','-t',box+'/public_html'],{env:{...process.env,PHP_CLI_SERVER_WORKERS:'8'},stdio:'ignore',detached:true})
try{
 await wait('http://127.0.0.1:3177/Game/api/oyun.php')
 const ms=await suite('http://127.0.0.1:3177/Game/')
 assert.ok(existsSync(box+'/avgeek-veri/oyun.sqlite'));assert.ok(!existsSync(box+'/public_html/Game/api/veri'))
 console.log('PHP /Game/: hesap, grup, davet, silah ve ilerleme geçti ·',ms.toFixed(1),'ms/istek')
}finally{process.kill(-php.pid);rmSync(box,{recursive:true,force:true})}
