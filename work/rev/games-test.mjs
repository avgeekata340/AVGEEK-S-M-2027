// The same account, group, weapon and progress checks against both backends.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {STEPS} from './src/ranks.js'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync,mkdtempSync,cpSync,rmSync,existsSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
process.env.AVGEEK_DENEME='80'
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
 // Security question: the way back in, and nobody else's.
 assert.equal((await call('register',{name:'Unutkan',pass,answer:'x'})).status,400)
 const lost=await call('register',{name:'Unutkan',pass,answer:' Çelik İşler '});assert.equal(lost.status,200);assert.equal(lost.data.guard,true);assert.equal(a.data.guard,false)
 assert.equal((await call('reset',{name:'unutkan',pass:'yeni-sifre-1',answer:'Yılmaz'})).status,401)
 assert.equal((await call('reset',{name:'taha',pass:'yeni-sifre-1',answer:'Yılmaz'})).status,401)
 assert.equal((await call('reset',{name:'UNUTKAN',pass:'kisa',answer:'çelik işler'})).status,400)
 const again=await call('reset',{name:'UNUTKAN',pass:'yeni-sifre-1',answer:'ÇELİKişler'});assert.equal(again.status,200);assert.equal(again.data.name,'Unutkan')
 assert.equal((await call('me',{k:lost.data.key})).data,null,'eski oturum kapanır')
 assert.equal((await call('login',{name:'unutkan',pass})).status,401);assert.equal((await call('login',{name:'unutkan',pass:'yeni-sifre-1'})).status,200)
 const tries=await Promise.all(Array.from({length:8},()=>call('reset',{name:'unutkan',pass:'yeni-sifre-2',answer:'yanlis'})));assert.equal(tries.filter(r=>r.status===401).length,5)
 assert.equal((await call('reset',{name:'unutkan',pass:'yeni-sifre-2',answer:'çelik işler'})).status,429)
 assert.equal((await call('guard',{k:again.data.key,answer:'başka'})).status,409);assert.deepEqual((await call('top',{k:again.data.key})).data,{list:[],me:1})
 for(const op of ['sync','invite','answer','leave','match','ready','go','quit'])assert.equal((await call(op)).status,401,op)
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
 // Story Mode: the same account, a scenario, an invitation, bots flown by one pilot, points and ranks.
 {
  const bot=(plane,rank)=>[0,plane,rank,4,2,6,4],plan=(us,them,o={})=>({home:'LTAG-23',away:'LTDB-03L',us,them,...o}),start=(o,who=a)=>call('match',o,who.cookie)
  const mine=[a.data.id,2,0,4,2,6,4],pal=[b.data.id,0,0,4,2,6,4],fighter=(who,m,o={})=>sync(who,{mode:'match',m,h:1,s:s(10),...o})
  assert.deepEqual((await call('me',{},a.cookie)).data.career,{points:0,wins:0,losses:0,kills:0,downs:0})
  assert.equal((await call('match',plan([mine],[bot(1,0)]))).status,401)
  for(const bad of [plan([],[bot(1,0)]),plan([mine],[]),plan([mine],Array(5).fill(bot(1,0))),plan([bot(0,1)],[bot(1,0)]),plan([mine],[mine]),plan([mine],[bot(5,0)]),plan([mine],[],{yer:[[0,0,1,2,3]]}),plan([mine],[bot(1,0)],{yer:[[1,3,1,2,3]]}),plan([mine],[bot(1,0)],{yer:Array(9).fill([1,0,1,2,3])}),plan([mine],[[...bot(1,0),9,1]]),plan([mine],[bot(1,9)]),plan([mine],[[0,1,0,4,4,6,4]]),plan([mine],[bot(1,0)],{home:'x'}),plan([mine,mine],[bot(1,0)])])assert.equal((await start(bad)).status,400,JSON.stringify(bad))
  {const far=await call('register',{name:'Uyuyan',pass});assert.equal((await start(plan([mine,[far.data.id,0,0,4,2,6,4]],[bot(1,0)]))).status,409)} // not in the game
  {const r=await call('find',{name:'ışık_1'},a.cookie);assert.deepEqual([r.data.id,r.data.name,r.data.on],[b.data.id,'Işık_1',true]);assert.equal((await call('find',{name:'Yokboyle'},a.cookie)).status,404)}
  // Alone against two: a kill each, the last one ends it.
  let id=(await start(plan([mine],[bot(1,2),bot(4,4)]))).data.id,v=await sync(a,{mode:'off'})
  assert.equal(v.match.status,0);assert.equal(v.match.seats.length,3);await call('ready',{id},a.cookie)
  v=await fighter(a,id);assert.equal(v.match.status,1);assert.ok(v.match.host)
  const fly=(seat,x)=>[seat,...s(x),2,4]
  await fighter(a,id,{b:[fly(4,1),fly(5,2)],e:[['down',[a.data.id,4,1,2,3],-5]]})
  v=await fighter(a,id);assert.equal(v.match.seats[1].gone,1);assert.equal(v.match.seats[0].kills,1);assert.equal(v.events.length,0)
  v=await fighter(a,id,{e:[['down',[a.data.id,4,1,2,3],-6],['down',[a.data.id,4,1,2,3],-6]]})
  assert.equal(v.match.status,2);assert.equal(v.match.won,1);assert.equal(v.match.seats[0].score,30+50+20+40+10);assert.equal(v.match.career.points,150)
  assert.deepEqual((await call('me',{},a.cookie)).data.career,{points:150,wins:1,losses:0,kills:2,downs:0})
  // Together: the friend has to agree, then both see the bots; ranks travel with the names.
  assert.equal((await call('invite',{name:'Işık_1'},a.cookie)).status,200);v=await sync(b,{mode:'off'});await call('answer',{id:v.invites[0].id,yes:true},b.cookie)
  assert.equal((await sync(b,{mode:'group'})).group.find(p=>p.name==='Taha').r,0)
  id=(await start(plan([mine,pal,bot(0,3)],[bot(1,0)]))).data.id;await call('ready',{id},a.cookie)
  v=await sync(b,{mode:'group'});assert.equal(v.match.id,id);assert.equal(v.match.status,0);assert.equal((await call('go',{id},b.cookie)).status,403)
  await call('ready',{id},b.cookie);await fighter(a,id,{b:[fly(2,7),fly(4,8)],e:[['shot',[4,1,2,3,4,5,6,b.data.id],-5]]})
  v=await fighter(b,id);assert.deepEqual(v.players.map(p=>[p.id,p.name,p.side,p.r]),[[a.data.id,'Taha',0,0],[-3,'Yıldırım',0,3],[-5,'Kartal',1,0]])
  assert.equal(v.match.host,false);assert.deepEqual(v.players[2].x,[2,4]);v=await fighter(b,id,{after:0,e:[['down',[a.data.id,4,1,2,3],-5]]})
  assert.deepEqual(v.events.filter(e=>e.kind==='shot').map(e=>[e.from,e.name,e.d[7]]).at(-1),[-5,'Kartal',b.data.id]);assert.equal(v.match.status,1) // only the host speaks for a bot
  assert.equal((await sync(c,{mode:'match',m:id,h:1})).players.length,0)
  // The one who flew the bots pauses: the other takes them over.
  await fighter(a,id,{h:0});assert.equal((await fighter(b,id)).match.host,true);assert.equal((await fighter(a,id)).match.host,false)
  await fighter(b,id,{e:[['down',[-5,4,1,2,3]]]});v=await fighter(a,id);assert.equal(v.players.some(p=>p.id===b.data.id),false);assert.equal(v.match.status,1)
  await call('quit',{id},b.cookie);v=await fighter(a,id);assert.ok(v.match.host);v=await fighter(a,id,{e:[['down',[0,4,1,2,3]]]});assert.equal(v.match.status,1) // the friendly bot fights on
  v=await fighter(a,id,{e:[['down',[-5,4,1,2,3],-3]]});assert.equal(v.match.status,2);assert.equal(v.match.won,0);assert.equal(v.match.seats.find(s=>s.seat===4).kills,2)
  assert.deepEqual((await call('me',{},b.cookie)).data.career,{points:0,wins:0,losses:1,kills:0,downs:1})
  // Not waiting for a friend, declining, and walking out.
  id=(await start(plan([mine,pal],[bot(1,0)]))).data.id;await call('ready',{id},a.cookie);await call('go',{id},a.cookie)
  v=await fighter(a,id);assert.equal(v.match.status,1);assert.equal(v.match.seats.length,2);await call('quit',{id},a.cookie);assert.equal((await sync(a,{mode:'group'})).match,null)
  assert.equal((await call('me',{},a.cookie)).data.career.losses,2)
  id=(await start(plan([mine,pal],[bot(1,0)]))).data.id;await call('quit',{id},a.cookie);assert.equal((await sync(b,{mode:'group'})).match,null)
  // A friend on the other side, with an aircraft of their own choice and no group at all.
  await call('leave',{},b.cookie);const was=(await call('me',{},b.cookie)).data.career
  id=(await start(plan([mine],[[b.data.id,0,1,4,2,6,4]]))).data.id;await call('ready',{id},a.cookie)
  v=await sync(b,{mode:'off'});assert.equal(v.match.seats[1].d[1],1);await call('ready',{id,d:[4,1,4,2,6,2,16,2]},b.cookie)
  v=await fighter(a,id);assert.equal(v.match.status,1);assert.deepEqual(v.match.seats[1].d,[4,1,4,2,6,2,16,2]);await fighter(b,id)
  assert.equal((await fighter(a,id)).players[0].side,1);await fighter(a,id,{e:[['down',[b.data.id,4,1,2,3]]]});v=await fighter(b,id)
  assert.equal(v.match.won,0);assert.equal(v.match.status,2);assert.deepEqual([v.match.career.wins,v.match.career.kills,v.match.seats[1].kills],[was.wins+1,was.kills+1,1])
  // Forces on the ground: the side that loses all of them is beaten, although its aircraft still fly.
  const land=[[0,0,100,200,90],[1,0,-300,400,270],[1,1,-350,450,0]],before=(await call('me',{},a.cookie)).data.career
  id=(await start(plan([[...mine,16,0]],[bot(1,0)],{yer:land}))).data.id;await call('ready',{id},a.cookie);v=await fighter(a,id)
  assert.deepEqual(v.match.seats.filter(s=>s.seat>7).map(s=>[s.seat,s.id,s.name,s.d]),[[8,-9,'Tank 1',[0,100,200,90]],[16,-17,'Tank 1',[0,-300,400,270]],[17,-18,'Hava savunma 2',[1,-350,450,0]]])
  v=await fighter(a,id,{e:[['shot',[4,1,2,3,4,5,6,a.data.id],-18],['down',[-9,4,1,2,3],-17]]});v=await fighter(a,id);assert.equal(v.match.status,1)
  v=await fighter(a,id,{e:[['down',[a.data.id,4,1,2,3],-18]]});assert.deepEqual([v.match.status,v.match.won,v.match.seats[0].score],[2,1,30+20+24+10]);assert.equal(v.match.career.kills,before.kills)
  id=(await start(plan([mine],[],{yer:land.slice(1)}))).data.id;assert.ok(id);await call('quit',{id},a.cookie)
  // An account the server had lost comes back with its rank, within reason.
  const old=await call('register',{name:'Kayıp',pass,career:[900,4,2,9,3]});assert.deepEqual(old.data.career,{points:900,wins:4,losses:2,kills:9,downs:3})
  assert.equal((await call('register',{name:'Uçuk',pass,career:[9e9,1,0,1,0]})).data.career.points,920)
 }
 await call('logout',{},a.cookie);assert.equal((await call('me',{},a.cookie)).data,null)
 assert.equal((await sync(b,{mode:'all'})).players.some(p=>p.name==='Taha'),false)
 const t=performance.now();await Promise.all(Array.from({length:60},(_,i)=>sync(i%2?b:c,{mode:'all',s:s(i)})))
 return (performance.now()-t)/60
}
const wait=async url=>{for(let i=0;i<60;i++){try{await fetch(url);return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('Sunucu açılmadı')}
const node=spawn(process.execPath,[root+'story-server.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',STORY_DB:':memory:'}})
try{const [d]=await once(node.stdout,'data');console.log('Node /Game/: hesap, grup, davet, silah, senaryo, bot ve rütbe geçti ·',(await suite('http://127.0.0.1:'+Number(d)+'/Game/')).toFixed(1),'ms/istek')}finally{node.kill()}
// A shared-hosting layout: public_html/Game with the database outside the public folder.
// The ladder is written down in four places and has to be the same in each.
for(const file of ['story-server.mjs','api/oyun.php','work/rev/src/yerel.js'])assert.deepEqual(readFileSync(root+file,'utf8').match(/STEPS ?= ?\[([^\]]+)\]/)[1].split(',').map(Number),STEPS,file)
const box=mkdtempSync(join(tmpdir(),'avgeek-'))
mkdirSync(box+'/public_html/Game',{recursive:true});cpSync(root+'api',box+'/public_html/Game/api',{recursive:true})
const php=spawn('php',['-S','127.0.0.1:3177','-t',box+'/public_html'],{env:{...process.env,PHP_CLI_SERVER_WORKERS:'8'},stdio:'ignore',detached:true})
try{
 await wait('http://127.0.0.1:3177/Game/api/oyun.php')
 const ms=await suite('http://127.0.0.1:3177/Game/')
 assert.ok(existsSync(box+'/avgeek-veri/oyun.sqlite'));assert.ok(!existsSync(box+'/public_html/Game/api/veri'))
 console.log('PHP /Game/: hesap, grup, davet, silah, senaryo, bot ve rütbe geçti ·',ms.toFixed(1),'ms/istek')
}finally{process.kill(-php.pid);rmSync(box,{recursive:true,force:true})}
