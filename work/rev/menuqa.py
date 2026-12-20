from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:100]))
 p.on('response',lambda r:errors.append(str(r.status)+r.url[:90]) if r.status>=400 else None)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
 p.evaluate('document.fonts.ready')
 for w,h in [(1366,768),(390,844),(320,644),(1600,1000),(844,390)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(90)
  print(w,p.evaluate('[document.body.scrollWidth,document.body.scrollHeight,document.getElementById("image").clientHeight]'),flush=True)
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.screenshot(path='hangar-'+str(w)+'.jpg',quality=94)
 p.set_viewport_size({'width':1366,'height':768})
 p.click('#prev');assert p.locator('#count').inner_text()=='05'
 p.keyboard.press('ArrowRight');assert p.locator('#count').inner_text()=='01'
 p.click('#next');assert p.locator('#count').inner_text()=='02'
 p.locator('#thumbs button').nth(3).click();assert p.locator('#count').inner_text()=='04'
 p.click('#open');assert p.locator('#detail').is_visible()
 p.keyboard.press('Escape')
 p.click('#files');assert p.locator('#downloads').is_visible()
 p.click('#downloads button')
 assert not errors,errors
 print('PASS')
