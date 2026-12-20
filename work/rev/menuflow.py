from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1150,'height':730})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:200]))
 p.on('response',lambda r:errors.append(str(r.status)+r.url[:150]) if r.status>=400 else None)
 p.set_default_timeout(90000)
 url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
 if url=='bundle':
  from zipfile import ZipFile
  from urllib.parse import urlparse
  import mimetypes
  z=ZipFile('../../output/Hangar.zip')
  url='http://127.0.0.1:3000/index.html'
  def local(r):
   f=urlparse(r.request.url).path.lstrip('/')
   if f not in z.namelist():
    errors.append(f[:80]);return r.abort()
   return r.fulfill(status=200,body=z.read(f),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
  p.route('**/*',local)
 p.add_init_script("""if(location.pathname.endsWith('/model.html')){
   window.requestAnimationFrame=()=>0
 }""")
 p.goto(url)
 assert p.get_by_role('heading',name='F-16C SOLOTÜRK').is_visible()
 p.click('.secondary')
 p.wait_for_function('window.ready===true',polling=200)
 p.wait_for_function('!document.getElementById("panel").hidden',polling=200)
 print("Ready",p.url[:140],p.locator('#surfaces').get_attribute('aria-expanded'),flush=True)
 p.evaluate('document.querySelector("header a").click()')
 p.wait_for_selector('#compare')
 p.click('#compare')
 p.wait_for_selector('#holder')
 p.click('header a')
 p.wait_for_selector('.primary')
 assert p.locator('.primary').get_attribute('href')=='model.html'
 print('errors',errors)
 assert not errors
 print('FLOW PASS')
 b.close()
