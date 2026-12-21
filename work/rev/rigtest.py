from playwright.sync_api import sync_playwright
import sys,os,subprocess
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 w,h=map(int,os.getenv('SIZE','1240x730').split('x'))
 p=b.new_page(viewport={'width':w,'height':h})
 p.set_default_timeout(120000)
 p.on('pageerror',lambda e: print(str(e)[:400],flush=True))
 p.on('console',lambda m: print(m.type,m.text[:1100],flush=True) if m.type=='error' or m.text.startswith('05') else None)
 js=subprocess.check_output(['../node_modules/.bin/esbuild','src/rig-test.js','--bundle'])
 p.route('**/saha-test.js',lambda route:route.fulfill(body=js,content_type='application/javascript'))
 p.goto('http://127.0.0.1:3000/saha-test.html')
 p.wait_for_function('window.ready',polling=100)
 for name,args in {'incirlik':('LTAG-05R',3590,1340,1150,38,'field'),'sahajet':('LTAG-05R',16,4,-11,28,'jet'),'frenler':('LTAG-05R',4,.65,-2,32,'brake'),'cukurova':('LTDB-03L',3560,1540,-1670,38,'field'),'adana':('LTAF-05R',2960,1200,1060,41,'field'),'seyhan':('LTAF-05R',2550,820,1600,39,'city')}.items():
  if len(sys.argv)>1 and name not in sys.argv[1:]:continue
  p.evaluate('a=>regional(...a)',args)
  p.screenshot(path='demo-'+name+'.jpg',quality=96)
  print(name,flush=True)
 b.close()
