"""Sabit kalkış anını DPR 2 Chromium'da çiz. Ara fizik adımlarını çizmeden atla.
Kare süresi ölçümü değildir. Ölçülenler yalnızca gerçek son karedeki çağrı ve üçgen sayısıdır."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
tag=sys.argv[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':844,'height':390},device_scale_factor=2,is_mobile=True,has_touch=True)
 p.set_default_timeout(150000)
 errors=[]
 def err(e):
  errors.append(str(e)[:800]);print(errors[-1],flush=True)
 p.on('pageerror',err)
 p.on('console',lambda m:err(m.text) if m.type=='error' else None)
 p.add_init_script("""window.queue=[];window.requestAnimationFrame=f=>queue.push(f)
 window.frame=(skip)=>{window.skip=skip;window.t=(window.t||0)+200;queue.splice(0).forEach(f=>f(window.t))}
 const api=WebGL2RenderingContext.prototype
 window.n=window.tri=0
 for(let fn of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
  const orig=api[fn]
  api[fn]=function(...args){
   if(window.skip)return
   n++;if(args[0]===4)tri+=(fn.includes('Arrays')?args[2]:args[1])*(fn.endsWith('Instanced')?args.at(-1):1)/3
   return orig.apply(this,args)
  }
 }""")
 p.goto('http://127.0.0.1:3000/ucus.html')
 p.wait_for_function('window.ready||!document.getElementById("home").hidden',polling=100)
 assert p.evaluate('!!window.ready'),errors
 print('ready',flush=True)
 p.evaluate("""()=>{for(const s of ['[data-port=LTAG]','[data-end=LTAG-23L]','#dep','#planStart'])document.querySelector(s).click();frame(true)}""")
 p.keyboard.press('Shift')
 p.evaluate('for(let i=0;i<45;i++)frame(true);n=tri=0;frame(false)')
 print(p.evaluate("""()=>{const c=document.querySelector('#sim'),g=c.getContext('webgl2')
 return {draws:n,triangles:tri,width:c.width,height:c.height,msaa:g.getParameter(g.SAMPLES),ias:document.querySelector('#ias').textContent}}"""),flush=True)
 p.screenshot(path='demo-'+tag+'.jpg',quality=97,timeout=120000)
 print('shot',tag,flush=True)
 b.close()
 assert not errors,errors
