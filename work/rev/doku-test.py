# Most graphics cards allow 16 textures in one shader; beyond that the ground is not
# drawn at all. Pretends to be such a card and counts what every shader uses.
# python3 work/rev/doku-test.py   (after npm run build)
import functools,http.server,os,sys,threading
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
HOOK="""(()=>{window.over_=[];window.most_=0;window.names_={};
for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext]){if(!C)continue;const P=C.prototype,gp=P.getParameter,ga=P.getProgramParameter,seen=new WeakSet();
P.getParameter=function(k){const v=gp.call(this,k);return k===34930?Math.min(v,16):v};
P.getProgramParameter=function(p,k){const v=ga.call(this,p,k);if(k===35714&&v&&!seen.has(p)){seen.add(p);let n=0;const a=[];for(let i=0;i<ga.call(this,p,35718);i++){const u=this.getActiveUniform(p,i);if([35678,35680,35682,35679,36289,36292,36293,36298,36299,36300,36303,36306,36307,36308,36311].includes(u.type)){n+=u.size;a.push(u.name+(u.size>1?'*'+u.size:''))}}
 window.most_=Math.max(most_,n);if(n>13)over_.push([n,a.join(' ')]);if(n>16&&k===35714)return false}return v}}})()"""
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
class Web(http.server.ThreadingHTTPServer):
 def handle_error(self,*a):pass
web=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT));threading.Thread(target=web.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/index.html'%web.server_port
def run(a):
 name,phone,query=a
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  p=(b.new_context(viewport={'width':740,'height':360},has_touch=True,is_mobile=True) if phone else b.new_context(viewport={'width':640,'height':360})).new_page()
  p.set_default_timeout(60000);bad=[];p.on('console',lambda m:bad.append(m.text[:300]) if m.type=='error' and 'Shader' in m.text else None)
  p.add_init_script(HOOK+";sessionStorage.setItem('avgeek.savas','999999')")
  p.goto(URL+query,wait_until='commit');p.wait_for_function('window.ready===true||!!window.bootFail')
  # The highest picture setting, with sun shadows, in the rain.
  p.evaluate("()=>{document.querySelectorAll('dialog[open]:not(#mapDialog)').forEach(d=>d.close());const q=document.querySelector('#quality');q.value=q.options[q.options.length-1].value;q.onchange();[...document.querySelectorAll('#dayMood button')].find(b=>b.value==='yagmur').click();document.querySelector('.pin[data-port=LTFM]').click();document.querySelector('#dep').click();document.querySelector('[data-start=runway]').click();document.querySelector('#planStart').click()}")
  p.wait_for_timeout(7000);most,top=p.evaluate('[most_,over_.sort((a,b)=>b[0]-a[0])[0]]');b.close()
  print(name,'en cok',most,'doku',bad or '');
  if most>=14:print('  ',top[1])
  return most<=16 and not bad
with ThreadPoolExecutor(3) as x:ok=all(list(x.map(run,[('bilgisayar',0,''),('telefon',1,''),('webgl1',0,'?webgl=1')])))
print('doku tamam' if ok else 'DOKU SINIRI ASILDI');sys.exit(not ok)
