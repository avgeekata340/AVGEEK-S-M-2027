"""Real browser controls, rendering the approach, touchdown and rollout milestones."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1220,'height':710})
 p.set_default_timeout(125000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:300]))
 p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
 p.add_init_script("""window.q=[];window.requestAnimationFrame=f=>q.push(f);
 window.frame=(draw=true)=>{window.skip=!draw;window.time=(window.time||0)+200;q.splice(0).forEach(f=>f(time))}
 window.step=n=>{for(let i=0;i<n-1;i++)frame(false);frame(true)}
 const api=WebGL2RenderingContext.prototype
 for(let fn of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
   const draw=api[fn]
   api[fn]=function(...args){if(!window.skip)return draw.apply(this,args)}
 }""")
 p.goto('http://127.0.0.1:3000/ucus.html')
 p.wait_for_function('window.ready||!document.querySelector("#home").hidden',polling=100)
 assert p.evaluate('!!window.ready'),errors
 def shot(key):
  p.screenshot(path='demo-'+key+'.jpg',quality=95,timeout=130000)
  print(key,flush=True)
 p.evaluate("""for(const s of ['[data-port=LTDB]','[data-end=LTDB-03L]','#arr','#planStart'])document.querySelector(s).click()""")
 assert p.input_value('#destination')=='LTDB-03L' and not p.input_value('#field')
 p.evaluate('step(2)')
 assert int(p.inner_text('#alt'))>600
 p.keyboard.press('2');p.evaluate('step(254)');shot('ova-hud')
 p.keyboard.press('3');p.evaluate('step(50)');shot('ova-spotter')
 p.keyboard.press('1');p.evaluate('step(9)')
 assert p.inner_text('#alt')=='0'
 p.keyboard.press('x');p.keyboard.press('p');p.keyboard.down('Space')
 p.evaluate('step(10)');assert p.get_attribute('#chute','aria-pressed')=='true'
 shot('ova-parasut')
 p.evaluate('step(86)');p.keyboard.up('Space')
 print(p.inner_text('#title'),p.inner_text('#data'),errors,flush=True)
 assert p.inner_text('#title')=='İniş tamamlandı' and '03L' in p.inner_text('#data')
 assert not errors,errors
 b.close()
