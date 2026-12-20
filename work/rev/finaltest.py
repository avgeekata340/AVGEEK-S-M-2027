"""Chromium smoke test. Exercise the real viewer under deterministic test timing."""
from playwright.sync_api import sync_playwright
import os,sys
mode=sys.argv[1] if len(sys.argv)>1 else 'app'
W,H=map(int,os.getenv('SIZE','1180x716').split('x'))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=browser.new_page(viewport={'width':W,'height':H})
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m: print(m.type,m.text[:400],flush=True) if m.type=='error' else None)
 p.on('request',lambda r:requests.append(r.url[:160]) if r.url.startswith('http') else None)
 p.set_default_timeout(135000)
 p.add_init_script("""{
 let pending=[],stamp=0;const native=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>{pending.push(f);return pending.length}
 window.go=(delay=200)=>{stamp=Math.max(stamp+delay,performance.now()+delay);const q=pending;pending=[];q.forEach(f=>f(stamp));return stamp}
 }""")
 p.goto('http://127.0.0.1:3000/'+('AVGEEK-88-0021.html' if mode=='testend' else ''))
 p.wait_for_function('window.ready===true',polling=100)
 print('Loaded',mode,requests,flush=True)
 if mode=='testend':
  assert len(requests)==1
  p.context.set_offline(True)
 def click(key):
  p.evaluate("(id)=>document.getElementById(id).click()",key)
 def shot(key,n=1,delay=2200):
  p.evaluate('([n,delay])=>{go(delay);for(let i=1;i<n;i++)go(225)}',[n,delay])
  p.wait_for_timeout(475)
  p.screenshot(path=mode+'-'+key+'.jpg',quality=95)
  print(key,'OK',flush=True)
 def pressed(key,state='true'):assert p.locator('#'+key).get_attribute('aria-pressed')==state
 if mode=='app':
  shot('matte')
  click('chute');pressed('chute');shot('chute')
  click('detailChute');shot('canopy')
  click('ab');pressed('ab');pressed('chute','false');shot('purple',4)
  p.evaluate("()=>{const a=document.getElementById('stage');a.value=34;a.dispatchEvent(new Event('input'))}")
  shot('low',4)
  assert p.locator('#intensity').text_content()=='%34'
  p.keyboard.press('p');pressed('ab','false');pressed('chute');p.keyboard.press('p');pressed('chute','false')
 if mode=='mobile':
  click('surfaces');click('land');shot('axes',6)
  assert len(p.locator('#axes input').all())==6
  click('fold');click('chute');shot('chute')
  click('help');assert p.locator('dialog').is_visible()
  click('close')
 if mode=='testend':
  shot('main');click('field');shot('studio');click('field');p.keyboard.press('v');click('land');click('brakeView');shot('brakes',6)
  assert p.locator('#axis-brake').input_value()=='44'
  click('flapView');shot('flap')
  click('test');pressed('test');shot('sweep',3)
  click('neutral');pressed('test','false')
  assert p.locator('#axis-flap').input_value()=='0'
  click('fold');p.keyboard.press('p');pressed('chute');shot('deployed')
  click('help');assert p.locator('dialog').is_visible()
  assert p.locator('dialog a').count()==0
  click('close')
 if errors:raise RuntimeError(errors)
 print('PASS',mode,flush=True);browser.close()
