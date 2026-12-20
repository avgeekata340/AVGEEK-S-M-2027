from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 w,h=map(int,os.getenv('SIZE','1240x730').split('x'))
 p=b.new_page(viewport={'width':w,'height':h})
 p.set_default_timeout(120000)
 p.on('pageerror',lambda e: print(str(e)[:400],flush=True))
 p.on('console',lambda m: print(m.type,m.text[:1100],flush=True) if m.type=='error' or m.text.startswith('05') else None)
 p.goto('http://127.0.0.1:3000/saha-test.html')
 p.wait_for_function('window.ready',polling=100)
 for name,args in {'air':(-42,188,-615,-29.7,181,-630,25,'air'),'apron':(-940,214,-42,-225,0,-1067,36),'jet':(-10,6.54,-104,0,2.2,-120,27),'chase':(0,6,-98,0,2.49,-121,34),'tower':(-343,32,-1146,-472,20,-1224,28)}.items():
  if len(sys.argv)>1 and name not in sys.argv[1:]:continue
  p.evaluate('a=>photo(...a)',args)
  p.screenshot(path='rig-'+name+'.jpg',quality=96)
  print(name,flush=True)
 b.close()
