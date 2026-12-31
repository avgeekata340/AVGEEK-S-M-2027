// Node 24. Keep the account database outside the web root.
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomInt,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {createReadStream,statSync,mkdirSync} from 'node:fs'
import {dirname,join,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {homedir} from 'node:os'
const root=dirname(fileURLToPath(import.meta.url))
const file=process.env.STORY_DB||join(homedir(),'.avgeek','story.sqlite')
process.umask(0o077)
mkdirSync(dirname(file),{recursive:true})
const db=new DatabaseSync(file)
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS pilots(id INTEGER PRIMARY KEY,handle TEXT UNIQUE NOT NULL,name TEXT NOT NULL,salt TEXT NOT NULL,secret BLOB NOT NULL,level INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS career(uid INTEGER PRIMARY KEY,points INTEGER DEFAULT 0,wins INTEGER DEFAULT 0,losses INTEGER DEFAULT 0,kills INTEGER DEFAULT 0,downs INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS guard(uid INTEGER PRIMARY KEY,salt TEXT NOT NULL,secret BLOB NOT NULL,fails INTEGER DEFAULT 0,at INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER NOT NULL,expires INTEGER NOT NULL);`)
// Live pilots, groups and weapon events only matter for seconds, so they stay in memory.
const live=new Map(),invites=new Map(),events=[]
let serial=0
const LONG=15552000
const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e13)?a:null
const fold=s=>s.toLocaleLowerCase('tr').replaceAll('ı','i')
const members=(g,t)=>[...live.values()].filter(p=>g&&p.grp===g&&t-p.seen<600000)
// --- Story Mode: matches of up to four against four. The same rules are in api/oyun.php.
// Seats 0–3 are our side, 4–7 the opponents. A seat without an account is a bot, −(seat+1).
// Seats 8–15 and 16–23 are what the two sides have on the ground: [kind,x,z,heading].
const UNITS=['Tank','Hava savunma','Radar'],WORTH=[8,30,20],sideOf=seat=>(seat<8?seat>3:seat>15)?1:0
const BOTS=['Doğan','Atmaca','Yıldırım','Bozkurt','Kartal','Şahin','Akbaba','Pençe'],STEPS=[0,300,900,1900,3400,5500,8200,11800,16000]
const matches=new Map(),rankOf=points=>STEPS.filter(p=>points>=p).length-1,worth=rank=>10+10*rank
const career=uid=>{const c=sql('SELECT points,wins,losses,kills,downs FROM career WHERE uid=?').get(uid);return c?{...c}:{points:0,wins:0,losses:0,kills:0,downs:0}}
const seatId=s=>s.uid||-s.seat-1,seatRank=s=>s.uid?rankOf(career(s.uid).points):s.seat>7?0:s.data[1],price=s=>s.seat>7?WORTH[s.data[0]]:worth(s.uid?seatRank(s):s.data[1])
// A side is beaten once all its aircraft, or everything it had on the ground, is gone.
const beaten=(m,side)=>[false,true].some(land=>{const l=m.seats.filter(s=>s.seat>7===land&&sideOf(s.seat)===side);return l.length>0&&l.every(s=>s.gone)})
// The newest match this pilot has a place in and has not left.
const fight=(uid,t)=>{const m=[...matches.values()].reverse().find(m=>m.seats.some(s=>s.uid===uid));return m&&m.status<3&&t-m.at<(m.status===1?7200000:300000)&&m.seats.some(s=>s.uid===uid&&s.ready<2)?m:undefined}
function settle(m,abandoned=false){
 const over=beaten(m,1)
 if(!over&&!beaten(m,0)&&!abandoned||m.status!==1)return
 m.won=over&&!abandoned?1:0;m.status=2;m.at=Date.now()
 for(const s of m.seats)if(s.uid){
  const side=sideOf(s.seat),won=abandoned?0:side?1-m.won:m.won,foes=m.seats.filter(x=>sideOf(x.seat)!==side),all=foes.filter(x=>x.gone&&x.killer===s.uid),shot=all.filter(x=>x.seat<8)
  s.score=all.reduce((n,x)=>n+price(x),0)+(won?20+Math.floor(foes.reduce((n,x)=>n+price(x),0)/2)+(s.gone?0:10):0)
  sql('INSERT INTO career(uid,points,wins,losses,kills,downs) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET points=points+excluded.points,wins=wins+excluded.wins,losses=losses+excluded.losses,kills=kills+excluded.kills,downs=downs+excluded.downs').run(s.uid,s.score,won,1-won,shot.length,s.gone?1:0)
 }
}
const fall=(m,s,killer)=>{if(!s.gone){s.gone=Date.now();s.killer=killer;settle(m)}}
const launch=m=>{if(m.status===0&&!m.seats.some(s=>s.uid&&!s.ready)){m.status=1;m.at=Date.now()}}
function quit(m,uid){
 const s=m.seats.find(s=>s.uid===uid)
 if(m.status===0){if(m.owner===uid)m.status=3;else{m.seats=m.seats.filter(x=>x!==s);launch(m)}return}
 s.ready=2;s.able=0;if(m.status!==1)return
 fall(m,s,0);if(!m.seats.some(x=>x.uid&&x.ready===1&&Date.now()-(live.get(x.uid)?.seen||0)<45000))settle(m,true)
}
// aircraft, rank (1 for a friend: "my own aircraft"), short missile, how many, long missile, how many, ground weapon, how many
function gear(raw){
 const s=(numbers(raw,6)||numbers(raw,8))?.map(Math.trunc);if(!s)return null
 const [plane,rank,a,n,b,k,g=-1,c=0]=s;return plane<0||plane>4&&plane!==7&&plane!==8||rank<0||rank>8||[a,b,g].some(v=>v<-1||v>99)||n<0||k<0||c<0||n+k+c>6?null:s
}
const setup=new Map()
function arrange(uid,input){
 const t=Date.now(),me=live.get(uid),seats=[],met=new Set(),no=(code,text)=>{throw Object.assign(Error(text),{code})}
 for(const k of ['home','away'])if(typeof input[k]!=='string'||!/^[A-Z0-9]{2,6}-\d\d[LRC]?$/.test(input[k]))no(400,'Havalimanı geçersiz.')
 const tries=(setup.get(uid)||[]).filter(v=>t-v<60000);if(tries.length>=(Number(process.env.AVGEEK_DENEME)||20))no(429,'Çok sık savaş kurdun. Bir dakika bekle.');setup.set(uid,[...tries,t])
 const land=[],next=[8,16]
 if(input.yer!==undefined&&(!Array.isArray(input.yer)||input.yer.length>16))no(400,'Kara birliği geçersiz.')
 for(const raw of input.yer||[]){
  const [side,kind,x,z,to]=numbers(raw,5)?.map(Math.trunc)||[-1]
  if(![0,1].includes(side)||kind<0||kind>2||Math.abs(x)>9e6||Math.abs(z)>9e6||to<0||to>360||next[side]>15+side*8)no(400,'Kara birliği geçersiz.')
  land.push({seat:next[side]++,uid:0,data:[kind,x,z,to],ready:0,able:0,gone:0,killer:0,score:0})
 }
 for(const [side,first] of [['us',0],['them',4]]){
  const list=input[side];if(!Array.isArray(list)||list.length<(first&&land.some(s=>sideOf(s.seat))?0:1)||list.length>4)no(400,'Her takımda 1 ile 4 arası pilot olmalı.')
  for(const [i,raw] of list.entries()){
   const who=Array.isArray(raw)&&Number.isInteger(raw[0])?raw[0]:-1,s=who>=0&&gear(raw.slice(1))
   if(!s||!first&&!i&&who!==uid)no(400,'Senaryo geçersiz.')
   if(who&&who!==uid){
    const p=live.get(who),busy=fight(who,t)
    if(!p||t-p.seen>presenceMs)no(409,(p?p.name:'Arkadaşın')+' şu an oyunda değil.')
    if(busy?.status===1&&t-busy.at<3600000)no(409,p.name+' şu an başka bir savaşta.')
   }
   if(met.has(who))no(400,'Aynı pilot iki kez seçilmiş.');if(who)met.add(who)
   seats.push({seat:first+i,uid:who,data:s,ready:0,able:0,gone:0,killer:0,score:0})
  }
 }
 seats.push(...land)
 const old=fight(uid,t);if(old&&old.status<2)quit(old,uid)
 const m={id:++serial,owner:uid,status:0,won:0,host:uid,at:t,home:input.home,away:input.away,air:input.air?1:0,bots:null,botsat:0,seats};matches.set(m.id,m);return {id:m.id}
}
const nameOf=s=>s.uid?sql('SELECT name FROM pilots WHERE id=?').get(s.uid).name:s.seat>7?UNITS[s.data[0]]+' '+(s.seat%8+1):BOTS[s.seat]
const presenceMs=45000
function sync(uid,name,input){
 const t=Date.now(),old=live.get(uid),m=fight(uid,t),war=input.mode==='match'&&m?.status===1&&input.m===m.id,mode=war?'match':['all','group'].includes(input.mode)?input.mode:'off'
 const me={uid,name,seen:t,mode,grp:old&&t-old.seen<600000?old.grp:0,armed:war||input.armed&&mode!=='off'?1:0,state:mode==='off'?null:numbers(input.s,16)}
 live.set(uid,me)
 // Room 0 is the open sky, −1 nobody, anything else one group.
 const roomOf=p=>p.mode==='all'?0:p.mode==='group'&&p.grp?p.grp:-1,room=war?5000000000+m.id:roomOf(me)
 const players=war||room<0?[]:[...live.values()].filter(p=>p!==me&&t-p.seen<presenceMs&&roomOf(p)===room).slice(0,60).map(p=>({id:p.uid,name:p.name,armed:p.armed,r:rankOf(career(p.uid).points),age:t-p.seen,s:p.state}))
 let host=false
 if(war){
  // Someone else flies the bots once the pilot who did is paused or gone.
  m.seats.find(s=>s.uid===uid).able=input.h?t:0
  const fit=m.seats.filter(s=>s.uid&&s.able>t-7000);if(fit.length&&!fit.some(s=>s.uid===m.host))m.host=fit[0].uid
  host=m.host===uid
  if(host&&Array.isArray(input.b)){m.bots=input.b.slice(0,8).filter(b=>numbers(b,19));m.botsat=t}
  for(const s of m.seats)if(s.uid&&s.uid!==uid&&!s.gone){
   const p=live.get(s.uid);if(!p||t-p.seen>45000){fall(m,s,0);continue}
   players.push({id:s.uid,name:p.name,armed:1,r:seatRank(s),side:s.seat<4?0:1,age:t-p.seen,s:p.mode==='match'?p.state:null})
  }
  if(!host&&m.bots)for(const b of m.bots){const s=m.seats.find(s=>s.seat===b[0]&&!s.uid&&!s.gone);if(s)players.push({id:-s.seat-1,name:BOTS[s.seat],armed:1,r:s.data[1],side:s.seat<4?0:1,age:t-m.botsat,s:b.slice(1,17),x:b.slice(17)})}
 }
 while(events.length&&t-events[0].at>12000)events.shift()
 if(room>=0&&Array.isArray(input.e)){
  let recent=events.filter(e=>e.from===uid&&t-e.at<10000).length
  for(const e of input.e.slice(0,war?24:8)){
   const kind=Array.isArray(e)?e[0]:'',sizes={shot:8,blast:5,down:5,cm:7},size=Object.hasOwn(sizes,kind)?sizes[kind]:0
   if(kind==='chat'){
    const say=Array.isArray(e[1])&&typeof e[1][0]==='string'?e[1][0].replace(/[\p{C}\s]+/gu,' ').trim():''
    if(say&&recent++<=40)events.push({id:++serial,room,from:uid,by:uid,name,kind,d:[[...say].slice(0,120).join('')],at:t})
    continue
   }
   const d=size&&numbers(e[1],size)
   // Weapons need both pilots armed; flares and chaff are seen by everybody.
   if(!d||(!me.armed&&kind!=='cm')||recent++>(war?200:40))continue
   // The pilot who flies the bots speaks for them.
   const bot=war&&e[2]!==undefined?m.seats.find(s=>host&&!s.uid&&seatId(s)===e[2]):null,from=bot?e[2]:uid;if(war&&e[2]!==undefined&&!bot)continue
   // Weapons only exist between two pilots who both switched them on.
   const at=kind==='shot'?7:kind==='blast'?4:-1
   if(at>0&&!players.some(p=>p.id===d[at]&&p.armed&&p.s)&&!(war&&m.seats.some(s=>seatId(s)===d[at]&&!s.gone)))d[at]=0
   events.push({id:++serial,room,from,by:uid,name:bot?nameOf(bot):name,kind,d,at:t})
   if(war&&kind==='down')fall(m,m.seats.find(s=>seatId(s)===from),m.seats.some(s=>seatId(s)===d[0])?d[0]:0)
  }
 }
 const after=Number.isInteger(input.after)?input.after:-1
 return {id:uid,players,last:serial,events:after<0||room<0?[]:events.filter(e=>e.id>after&&e.room===room&&e.by!==uid&&!(host&&e.from<0)).slice(0,60).map(({from,name,kind,d})=>({from,name,kind,d})),
  group:members(me.grp,t).slice(0,12).map(p=>({id:p.uid,name:p.name,r:rankOf(career(p.uid).points),on:t-p.seen<presenceMs,fly:!!p.state&&p.mode==='group'})),
  invites:[...invites.values()].filter(i=>i.target===uid&&t-i.at<60000).slice(0,3).map(i=>({id:i.id,name:i.name})),
  online:[...live.values()].filter(p=>p.mode==='all'&&t-p.seen<presenceMs).length,
  match:m?{id:m.id,owner:m.owner,status:m.status,won:m.won,host,home:m.home,away:m.away,air:m.air,t:t-m.at,...(m.status===2&&{career:career(uid)}),
   seats:m.seats.map(s=>({seat:s.seat,uid:s.uid,id:seatId(s),name:nameOf(s),r:seatRank(s),d:s.data,ready:s.ready,gone:s.gone?1:0,killer:s.killer,kills:m.seats.filter(x=>x.gone&&sideOf(x.seat)!==sideOf(s.seat)&&x.killer===seatId(s)).length,score:s.score}))}:null}
}
const sql=s=>db.prepare(s)
const derive=promisify(scrypt),token=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const limits=new Map(),cost={N:32768,r:8,p:2,maxmem:67108864}
// The answer to the security question: case, spaces and signs do not matter.
const answerOf=raw=>{const s=typeof raw==='string'&&raw.length<=120?fold(raw.normalize('NFKC')).replace(/[^\p{L}\d]+/gu,''):'';return s.length>1&&s.length<=60?s:''}
const guarded=uid=>!!sql('SELECT uid FROM guard WHERE uid=?').get(uid)
async function guard(uid,word){const salt=token(),key=await derive(word,salt,64,cost);sql('INSERT OR IGNORE INTO guard(uid,salt,secret) VALUES(?,?,?)').run(uid,salt,key)}
setInterval(()=>{limits.clear();for(const [k,i] of invites)if(Date.now()-i.at>120000)invites.delete(k);for(const [k,m] of matches)if(Date.now()-m.at>86400000)matches.delete(k);for(const [k,p] of live)if(Date.now()-p.seen>600000)live.delete(k);sql('DELETE FROM sessions WHERE expires < ?').run(Date.now())},60000).unref()
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.wav':'audio/wav','.zip':'application/zip','.svg':'image/svg+xml','.txt':'text/plain'}
// The rank a browser remembers for an account this server has lost, within what those fights could have given.
function restored(raw){
 const c=numbers(raw,5)?.map(Math.trunc);if(!c||c.some(v=>v<0))return null
 const [p,w,l,k,d]=c;return [Math.min(p,20000,w*830+k*90),Math.min(w,3000),Math.min(l,3000),Math.min(k,9000),Math.min(d,3000)]
}
const server=http.createServer(async(req,res)=>{
 const send=(n,o)=>{res.writeHead(n,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))}
 const fail=(n,error)=>send(n,{error})
 try{
  // The game works from the root and from a subfolder such as /Game/.
  const url=new URL(req.url,'http://localhost'),full=decodeURIComponent(url.pathname),base=full.match(/^\/(?:game|games\/avgeek-sim-2027)(?=\/|$)/i)?.[0]||''
  if(base&&full===base){res.writeHead(301,{Location:base+'/'});return res.end()}
  let path=full.slice(base.length)
  if(path.startsWith('/api/'))res.setHeader('Cache-Control','private, no-store')
  if(path==='/api/oyun.php')path='/api/story/'+(url.searchParams.get('op')||'')
  res.setHeader('X-Content-Type-Options','nosniff')
  if(!path.startsWith('/api/story/')){
   const rel=path==='/'?'index.html':path.slice(1)
   if(!['GET','HEAD'].includes(req.method)||! /^(?:(?:konya|apron|inceleme)\/)?[\w.-]+\.(html|js|css|jpg|png|webp|wav|bin|hdr|exr|glb|json|zip|svg|txt)$/.test(rel))return fail(404,'Bulunamadı')
   const src=join(root,rel)
   let size
   try{size=statSync(src).size}catch{return fail(404,'Bulunamadı')}
   res.writeHead(200,{'Content-Type':mime[extname(src)]||'application/octet-stream','Content-Length':size,'Cache-Control':'no-cache'})
   if(req.method==='HEAD')return res.end()
   return createReadStream(src).on('error',()=>res.destroy()).pipe(res)
  }
  if(req.method==='GET'&&path==='/api/story/durum')return send(200,{surum:4,veritabani:'node',kayitli_oyuncu:sql('SELECT COUNT(*) AS n FROM pilots').get().n})
  if(req.method!=='POST'||req.headers['x-avgeek']!=='story'||req.headers['sec-fetch-site']==='cross-site')return fail(403,'İstek kabul edilmedi.')
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>12000)return fail(413,'İstek çok uzun.')}
  let input
  try{input=JSON.parse(raw)}catch{return fail(400,'Geçersiz istek.')}
  const op=path.slice(11),sid=digest(typeof input?.k==='string'?/^[0-9a-f]{64}$/.test(input.k)?input.k:'':(req.headers.cookie||'').match(/(?:^|; *)avgstory=([0-9a-f]{64})\b/)?.[1]||'')
  const cookie=(s,ttl)=>res.setHeader('Set-Cookie','avgstory='+s+'; Path='+base+'/api/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)?'':'; Secure'))
  const profile=(id,extra)=>send(200,{...sql('SELECT id,name FROM pilots WHERE id=?').get(id),career:career(id),guard:guarded(id),...extra})
  if(op==='register'||op==='login'||op==='reset'){
   const ip=req.socket.remoteAddress,n=(limits.get(ip)||0)+1
   limits.set(ip,n)
   if(n>(Number(process.env.AVGEEK_DENEME)||30))return fail(429,'Bir dakika bekleyip tekrar dene.')
   const name=String(input.name||'').trim().normalize('NFKC'),pass=input.pass
   if(!/^[\p{L}\d_]{3,20}$/u.test(name)||typeof pass!=='string'||pass.length<8||pass.length>128)return fail(400,'Nick 3–20 harf, rakam veya alt çizgi, şifre 8–128 karakter olmalı.')
   const handle=fold(name)
   const existing=sql('SELECT * FROM pilots WHERE handle=?').get(handle)
   const word=answerOf(input.answer)
   if(op!=='login'&&input.answer!==undefined&&!word)return fail(400,'Güvenlik cevabı en az 2 harf olmalı.')
   if(op==='reset'){
    const wrong='Nick veya güvenlik cevabı yanlış.',g=existing&&sql('SELECT * FROM guard WHERE uid=?').get(existing.id)
    if(!g){await derive(word||'-',token(),64,cost);return fail(401,wrong)}
    // Five wrong answers close this way in for an hour. Counted before the check, so parallel tries gain nothing.
    sql('UPDATE guard SET fails=0 WHERE uid=? AND at<?').run(g.uid,Date.now()-3600000)
    if(!sql('UPDATE guard SET fails=fails+1,at=? WHERE uid=? AND fails<5').run(Date.now(),g.uid).changes)return fail(429,'Çok fazla yanlış cevap. Bir saat sonra tekrar dene.')
    if(!word||!timingSafeEqual(await derive(word,g.salt,64,cost),g.secret))return fail(401,wrong)
    const salt=token(),key=await derive(pass,salt,64,cost)
    sql('UPDATE pilots SET salt=?,secret=? WHERE id=?').run(salt,key,g.uid);sql('UPDATE guard SET fails=0 WHERE uid=?').run(g.uid);sql('DELETE FROM sessions WHERE uid=?').run(g.uid)
    const value=token();sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(value),g.uid,Date.now()+LONG*1000)
    cookie(value,LONG);return profile(g.uid,{key:value})
   }
   const salt=op==='login'&&existing?existing.salt:token()
   const key=await derive(pass,salt,64,{N:32768,r:8,p:2,maxmem:67108864})
   let uid
   if(op==='register'){
    const result=sql('INSERT OR IGNORE INTO pilots(handle,name,salt,secret) VALUES(?,?,?,?)').run(handle,name,salt,key)
    if(!result.changes)return fail(409,'Bu nick alınmış. Senin hesabınsa Giriş yap düğmesine bas.')
    uid=Number(result.lastInsertRowid);if(word)await guard(uid,word)
    const c=restored(input.career);if(c)sql('INSERT OR IGNORE INTO career(uid,points,wins,losses,kills,downs) VALUES(?,?,?,?,?,?)').run(uid,...c)
   }else{
    if(!existing)return fail(401,'Bu nickte hesap yok. Önce Kaydol düğmesine bas.')
    if(!timingSafeEqual(key,existing.secret))return fail(401,'Şifre yanlış.')
    uid=existing.id
   }
   const value=token()
   sql('DELETE FROM sessions WHERE token=?').run(sid)
   sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(value),uid,Date.now()+LONG*1000)
   cookie(value,LONG);return profile(uid,{key:value})
  }
  const session=sql('SELECT uid FROM sessions WHERE token=? AND expires>?').get(sid,Date.now())
  if(op==='logout'){if(session)live.delete(session.uid);sql('DELETE FROM sessions WHERE token=?').run(sid);cookie('',0);return send(200,{})}
  if(!session&&op==='me')return send(200,null)
  if(!session)return fail(401,'AVGEEK Games hesabınla giriş yap.')
  if(op==='sync')return send(200,sync(session.uid,sql('SELECT name FROM pilots WHERE id=?').get(session.uid).name,input))
  if(op==='guard'){
   const word=answerOf(input.answer);if(!word)return fail(400,'Güvenlik cevabı en az 2 harf olmalı.')
   if(guarded(session.uid))return fail(409,'Güvenlik cevabın zaten kayıtlı.')
   await guard(session.uid,word);return send(200,{})
  }
  if(op==='top')return send(200,{list:sql('SELECT c.uid AS id,a.name,c.points,c.wins,c.kills FROM career c JOIN pilots a ON a.id=c.uid WHERE c.points>0 ORDER BY c.points DESC,c.uid LIMIT 20').all(),me:1+sql('SELECT COUNT(*) AS n FROM career WHERE points>?').get(career(session.uid).points).n})
  if(op==='find'){
   const to=sql('SELECT id,name FROM pilots WHERE handle=?').get(fold(String(input.name||'').trim().normalize('NFKC')));if(!to)return fail(404,'Bu nickte bir oyuncu yok.')
   if(to.id===session.uid)return fail(400,'Bu senin nickin. Arkadaşınınkini yaz.')
   return send(200,{id:to.id,name:to.name,on:Date.now()-(live.get(to.id)?.seen||0)<presenceMs})
  }
  if(op==='invite'){
   const t=Date.now(),me=live.get(session.uid),to=sql('SELECT id,name FROM pilots WHERE handle=?').get(fold(String(input.name||'').trim().normalize('NFKC')))
   if(!to)return fail(404,'Bu nickte bir oyuncu yok.')
   if(to.id===session.uid)return fail(400,'Kendine istek atamazsın.')
   const him=live.get(to.id)
   if(!him||t-him.seen>presenceMs)return fail(409,to.name+' şu an oyunda değil.')
   if(!me)return fail(409,'Önce çok oyunculuya gir.')
   if(me.grp&&him.grp===me.grp)return fail(409,to.name+' zaten grubunda.')
   if(members(me.grp,t).length>=8)return fail(409,'Grup dolu. En fazla 8 kişi.')
   if([...invites.values()].filter(i=>i.sender===session.uid&&t-i.at<60000).length>=10)return fail(429,'Çok fazla istek attın. Bir dakika bekle.')
   me.grp||=randomInt(1,2000000000)
   for(const [k,i] of invites)if(i.sender===session.uid&&i.target===to.id)invites.delete(k)
   const id=++serial;invites.set(id,{id,sender:session.uid,name:me.name,target:to.id,grp:me.grp,at:t})
   return send(200,{name:to.name})
  }
  if(op==='answer'){
   const i=invites.get(input.id),me=live.get(session.uid)
   if(!i||i.target!==session.uid||Date.now()-i.at>90000||!me)return fail(410,'İsteğin süresi dolmuş.')
   invites.delete(i.id)
   if(input.yes){if(members(i.grp,Date.now()).length>=8)return fail(409,'Grup dolu.');me.grp=i.grp}
   return send(200,{})
  }
  if(op==='leave'){const me=live.get(session.uid);if(me)me.grp=0;return send(200,{})}
  // Story Mode: 'match' arranges one, 'ready' takes the seat, 'go' does not wait for the rest, 'quit' leaves.
  if(op==='match'){try{return send(200,arrange(session.uid,input))}catch(e){if(!e.code)throw e;return fail(e.code,e.message)}}
  if(['ready','go','quit'].includes(op)){
   const m=fight(session.uid,Date.now());if(!m||m.id!==input.id)return op==='quit'?send(200,{}):fail(410,'Bu savaş artık yok.')
   if(op==='quit'){quit(m,session.uid);return send(200,{})}
   if(op==='ready'){const s=m.seats.find(s=>s.uid===session.uid),d=m.status===0&&input.d!==undefined?gear(input.d):null;if(d)s.data=d;s.ready||=1}
   else{if(m.owner!==session.uid)return fail(403,'Savaşı kuran başlatır.');m.seats=m.seats.filter(s=>!s.uid||s.ready||s.uid===session.uid)}
   launch(m);return send(200,{})
  }
  if(op!=='me')return fail(404,'Bulunamadı')
  // Whoever keeps playing is never asked for the password again.
  sql('UPDATE sessions SET expires=? WHERE token=?').run(Date.now()+LONG*1000,sid)
  profile(session.uid)
 }catch{if(!res.headersSent)fail(500,'Hesap servisi yanıt veremedi.');else res.destroy()}
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log(server.address().port))
