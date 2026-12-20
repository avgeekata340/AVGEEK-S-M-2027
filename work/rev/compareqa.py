from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1270,'height':830})
 p.goto('http://127.0.0.1:3000/karsilastirma.html')
 p.evaluate("()=>document.fonts.ready")
 p.screenshot(path="match.jpg",quality=95)
 p.locator('#slider').press('Home')
 assert p.locator('#holder').evaluate("n=>n.style.getPropertyValue('--cut')")=='0%'
 for i in range(1,p.locator('nav button').count()):
  p.locator('nav button').nth(i).click()
  p.evaluate("()=>Promise.all([...document.querySelectorAll('img')].map(el=>el.decode()))")
  print(p.locator('nav button').nth(i).inner_text(),'PASS')
 p.set_viewport_size({'width':375,'height':812})
 assert p.evaluate("document.documentElement.scrollWidth<=375")
 print('PASS')
 b.close()
