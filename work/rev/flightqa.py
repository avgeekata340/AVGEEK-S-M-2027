from playwright.sync_api import sync_playwright
import sys,os
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 mobile='phone' in sys.argv
 w,h=(844,390) if mobile else (1200,700)
 p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile)
 p.set_default_timeout(150000)
 errors=[]
 def error(e):
  errors.append(str(e)[:600]);print(errors[-1],flush=True)
 p.on('pageerror',error)
 p.on('console',lambda m:error(m.text) if m.type=='error' else None)
 clock="""window.q=[];window.requestAnimationFrame=f=>q.push(f);
 window.frame=(delta=100)=>{window.t=(window.t||0)+delta;q.splice(0).forEach(f=>f(window.t))}"""
 p.add_init_script(clock)
 url=os.getenv('URL','http://127.0.0.1:3000/ucus.html')
 offline='offline' in sys.argv
 if offline:
  scratch=TemporaryDirectory()
  root=Path(__file__).resolve().parents[2]
  archive=root/'AVGEEK-Ucus.zip'
  if not archive.exists():archive=root/'output'/archive.name
  with ZipFile(archive) as z:
   assert z.testzip() is None
   page=Path(z.extract('AVGEEK-Ucus.html',scratch.name)).read_text(encoding='utf-8')
  p.context.set_offline(True)
  p.on('request',lambda r:error(r.url[:120]) if r.url.startswith(('https:','http:')) else None)
  # Managed Chrome blocks file://. Load exactly the extracted bytes in an isolated document.
  p.evaluate(clock)
  p.set_content(page,wait_until='domcontentloaded')
 else:
  p.goto(url,wait_until='domcontentloaded')
 p.wait_for_function('window.ready||!document.getElementById("home").hidden',polling=100)
 assert p.evaluate('!!window.ready'),errors
 print('ready',mobile,flush=True)
 # Capture the real menu before forcing the GPU buffer to resize three times.
 p.screenshot(path='demo-'+('tel-menu' if mobile else 'menu')+'.jpg',quality=94,timeout=120000)
 widths=p.evaluate("""()=>['fast','sharp','balanced'].map(q=>{
    const input=document.getElementById('quality')
    input.value=q
    input.dispatchEvent(new Event('change'))
    return document.getElementById('sim').width
 })""")
 assert widths[0]<=widths[2]<widths[1],widths
 print('quality widths',widths,flush=True)
 def shot(n):
  p.screenshot(path='demo-'+n+'.jpg',quality=94,timeout=120000)
  print(n,flush=True)
 if mobile:
  for s in ('[data-port=LTAG]','#dep'):
   r=p.locator(s).bounding_box()
   p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
  p.touchscreen.tap(*p.evaluate('()=>{let r=document.getElementById("planStart").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}'))
  p.evaluate('frame()')
  print(p.evaluate('document.querySelector("#ias").textContent'),flush=True)
  shot('tel')
  session=p.context.new_cdp_session(p)
  def finger(ctrl,kind,u,v):
   rect=p.query_selector(ctrl).bounding_box()
   pt={'x':rect['x']+rect['width']*u,'y':rect['y']+rect['height']*v}
   session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind=='touchEnd' else [pt]})
  finger('#throttle','touchStart',.5,.55)
  finger('#throttle','touchMove',.5,.02)
  finger('#throttle','touchEnd',.5,.02)
  assert int(p.input_value('#throttle'))>=95
  finger('#stick','touchStart',.5,.5)
  finger('#stick','touchMove',.87,.63)
  assert p.eval_on_selector('#nub','e=>e.style.transform') not in ['','translate(0px, 0px)']
  p.evaluate('frame(180)')
  finger('#stick','touchEnd',.87,.63)
  assert p.eval_on_selector('#nub','e=>e.style.transform')==''
  p.touchscreen.tap(*p.evaluate('()=>{let r=document.getElementById("pause").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}'))
  assert p.evaluate('!document.querySelector("#tray").hidden')
  print('touch throttle, stick and pause OK',flush=True)
 else:
  p.evaluate('for(const s of ["[data-port=LTDB]","#arr","#planStart"])document.querySelector(s).click();frame()')
  shot('ucus')
  p.keyboard.press('2');p.evaluate('frame()');shot('hud')
  for idx in (3,4):
   p.keyboard.press(str(idx))
   assert p.eval_on_selector('#cams','(e,i)=>e.children[i-1].getAttribute("aria-pressed")',idx)=='true'
  p.keyboard.press('Escape')
  assert p.evaluate('!document.querySelector("#tray").hidden')
  p.evaluate('for(const s of ["#showMap","[data-port=LTAG]","#dep","#planStart"])document.querySelector(s).click()')
  p.keyboard.press('Shift');p.evaluate('frame()')
  assert p.evaluate('document.getElementById("throttle").value==="100"')
  shot('pist')
 b.close()
 if offline:scratch.cleanup()
 assert not errors,errors
