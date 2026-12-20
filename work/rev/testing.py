from playwright.sync_api import sync_playwright
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':960,'height':620})
 page.on('pageerror',lambda e:print('ERROR',e,e.stack,flush=True))
 page.on('console',lambda m:print(m.type,m.text[:2500],flush=True))
 page.set_default_timeout(90000)
 page.goto('http://127.0.0.1:3000/model.html')
 page.wait_for_function('window.ready===true')
 def snap(label):
  page.wait_for_timeout(900)
  for j in range(2):page.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>ok(1)))')
  page.screenshot(path=label+'.jpg',quality=94)
  print(label,'ok',flush=True)
 for i in [1,2,3,4,5,6]:
  page.keyboard.press(str(i))
  snap('angle'+str(i))
  assert page.locator('nav button').nth(i-1).get_attribute('aria-pressed')=='true'
 page.keyboard.press('1')
 page.set_viewport_size({'width':390,'height':844})
 snap('mobile')
 page.locator('#help').click();assert page.locator('dialog').is_visible()
 page.locator('#close').click();assert not page.locator('dialog').is_visible()
 page.set_viewport_size({'width':1280,'height':790})
 page.keyboard.press('a')
 assert page.locator('#ab').get_attribute('aria-pressed')=='true'
 snap('heat')
 page.keyboard.press('a')
 page.locator('#orbit').click()
 assert page.locator('#orbit').get_attribute('aria-pressed')=='true'
 page.locator('#orbit').click()
 page.mouse.move(265,340);page.mouse.down();page.mouse.move(360,412,steps=4);page.mouse.up()
 assert not page.locator('.active').count()
 page.mouse.dblclick(300,401)
 assert page.locator('.active').text_content()=='Genel'
 print('PASS',flush=True);b.close()
