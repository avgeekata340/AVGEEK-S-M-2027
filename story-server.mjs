// Node 24. Keep the account database outside the web root.
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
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
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER NOT NULL,expires INTEGER NOT NULL);`)
const sql=s=>db.prepare(s)
const derive=promisify(scrypt),token=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const limits=new Map()
setInterval(()=>{limits.clear();sql('DELETE FROM sessions WHERE expires < ?').run(Date.now())},60000).unref()
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.wav':'audio/wav','.zip':'application/zip','.svg':'image/svg+xml','.txt':'text/plain'}
const server=http.createServer(async(req,res)=>{
 const send=(n,o)=>{res.writeHead(n,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))}
 const fail=(n,error)=>send(n,{error})
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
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
  if(req.method!=='POST'||req.headers['x-avgeek']!=='story'||req.headers['sec-fetch-site']==='cross-site')return fail(403,'İstek kabul edilmedi.')
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>2048)return fail(413,'İstek çok uzun.')}
  let input
  try{input=JSON.parse(raw)}catch{return fail(400,'Geçersiz istek.')}
  const op=path.slice(11),sid=digest((req.headers.cookie||'').match(/(?:^|; *)avgstory=([0-9a-f]{64})\b/)?.[1]||'')
  const cookie=(s,ttl)=>res.setHeader('Set-Cookie','avgstory='+s+'; Path=/api/story/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)?'':'; Secure'))
  const profile=id=>send(200,sql('SELECT name,level FROM pilots WHERE id=?').get(id))
  if(op==='register'||op==='login'){
   const ip=req.socket.remoteAddress,n=(limits.get(ip)||0)+1
   limits.set(ip,n)
   if(n>30)return fail(429,'Bir dakika bekleyip tekrar dene.')
   const name=String(input.name||'').trim().normalize('NFKC'),pass=input.pass
   if(!/^[\p{L}\d_]{3,20}$/u.test(name)||typeof pass!=='string'||pass.length<8||pass.length>128)return fail(400,'Ad 3–20 harf, rakam veya alt çizgi, şifre 8–128 karakter olmalı.')
   const handle=name.toLocaleLowerCase('tr').replaceAll('ı','i')
   const existing=sql('SELECT * FROM pilots WHERE handle=?').get(handle)
   const salt=op==='login'&&existing?existing.salt:token()
   const key=await derive(pass,salt,64,{N:32768,r:8,p:2,maxmem:67108864})
   let uid
   if(op==='register'){
    const result=sql('INSERT OR IGNORE INTO pilots(handle,name,salt,secret) VALUES(?,?,?,?)').run(handle,name,salt,key)
    if(!result.changes)return fail(409,'Bu kullanıcı adı alınmış.')
    uid=result.lastInsertRowid
   }else{
    if(!existing||!timingSafeEqual(key,existing.secret))return fail(401,'Kullanıcı adı veya şifre yanlış.')
    uid=existing.id
   }
   const value=token()
   sql('DELETE FROM sessions WHERE token=?').run(sid)
   sql('INSERT INTO sessions VALUES(?,?,?)').run(digest(value),uid,Date.now()+604800000)
   cookie(value,604800);return profile(uid)
  }
  if(op==='logout'){sql('DELETE FROM sessions WHERE token=?').run(sid);cookie('',0);return send(200,{})}
  const session=sql('SELECT uid FROM sessions WHERE token=? AND expires>?').get(sid,Date.now())
  if(!session&&op==='me')return send(200,null)
  if(!session)return fail(401,'Story Mode için giriş yap.')
  if(op==='complete'){
   const id=input.mission
   if(!Number.isInteger(id)||id<0||id>=25)return fail(400,'Görev geçersiz.')
   if(sql('SELECT level FROM pilots WHERE id=?').get(session.uid).level<id)return fail(409,'Önceki görevleri tamamla.')
   sql('UPDATE pilots SET level=level+1 WHERE id=? AND level=?').run(session.uid,id)
  }else if(op!=='me')return fail(404,'Bulunamadı')
  profile(session.uid)
 }catch{if(!res.headersSent)fail(500,'Hesap servisi yanıt veremedi.');else res.destroy()}
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log(server.address().port))
