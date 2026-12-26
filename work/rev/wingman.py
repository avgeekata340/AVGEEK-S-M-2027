# Bakes konya/filo-jet.glb and konya/filo-phantom.glb: light copies drawn for other players.
import base64,subprocess,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
root=os.path.abspath('../..')
subprocess.run(['../node_modules/.bin/esbuild','src/wingman-build.js','--bundle','--outfile='+root+'/konya/.filo.js','--log-level=warning'],check=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/filo':self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<!doctype html><meta charset=utf-8><script src="/konya/.filo.js"></script>')
  else:super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page();p.set_default_timeout(200000);p.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:%d/filo'%srv.server_port);p.wait_for_function('window.ready')
 for n in ('jet','phantom'):
  o=p.evaluate('n=>bake(n)',n);d=base64.b64decode(o['data']);open(root+'/konya/filo-%s.glb'%n,'wb').write(d);print(n,len(d)//1000,'KB',o['report'])
 b.close()
srv.shutdown();os.remove(root+'/konya/.filo.js')
