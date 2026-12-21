"""Exercise keyboard settings with live scene initialization on desktop."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1160,'height':720})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:300]))
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.set_default_timeout(130000)
 if 'source' in sys.argv:
  js=subprocess.check_output(['../node_modules/.bin/esbuild','src/fly.js','--bundle','--minify'])
  html=Path('src/fly.html').read_text()
  import re,base64
  html=re.sub(r'FONT\(([\w-]+)/(.*?)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode((Path('../node_modules/@fontsource')/m[1]/'files'/(m[1]+'-'+m[2]+'.woff2')).read_bytes()).decode()+')',html)
  p.route('**/ucus.html',lambda r:r.fulfill(body=html,content_type='text/html'))
  p.route('**/fly.js',lambda r:r.fulfill(body=js,content_type='application/javascript'))
 p.add_init_script('window.q=[];window.requestAnimationFrame=f=>q.push(f);window.frame=()=>q.splice(0).forEach(f=>f(window.t=(window.t||0)+100))')
 p.goto('http://127.0.0.1:3000/ucus.html')
 p.wait_for_function('window.ready||!document.querySelector("#home").hidden',polling=100)
 assert p.evaluate('!!window.ready'),errors
 def tap(selector): p.eval_on_selector(selector,'o=>o.click()')
 def assign(id,key):
  tap('[data-key="'+id+'"]')
  p.keyboard.press(key)
 tap('#mapPrefs');tap('#prefKeys')
 p.screenshot(path='demo-tuslar.jpg',quality=95)
 assign('full','g')
 assert p.inner_text('[data-key="gear"]')=='Sol Shift'
 tap('#keyCancel')
 tap('#mapPrefs');tap('#prefKeys')
 assert p.inner_text('[data-key="gear"]')=='G'
 assign('full','t');assign('gear','j')
 tap('#keySave')
 assert p.evaluate('JSON.parse(localStorage.getItem("avgeek.keys.v1")).full')=='KeyT'
 tap('[data-port=LTAG]');tap('#dep');tap('#planStart')
 p.keyboard.press('Shift');p.evaluate('frame()')
 assert p.input_value('#throttle')=='0'
 p.keyboard.press('t');p.evaluate('frame()')
 assert p.input_value('#throttle')=='100'
 p.keyboard.press('Escape')
 tap('#settings');tap('#keyDefaults');tap('#keySave')
 assert p.evaluate('JSON.parse(localStorage.getItem("avgeek.keys.v1")).full')=='ShiftLeft'
 print('OK: swap, cancel, save, actual keyboard throttle, reset',errors,flush=True)
 assert not errors
 b.close()
