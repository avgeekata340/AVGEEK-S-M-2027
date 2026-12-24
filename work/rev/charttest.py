"""Test both sizes of the flight planner and verify a destination change without restarting."""
from playwright.sync_api import sync_playwright
import sys
mobile='phone' in sys.argv
tag='cep' if mobile else 'pc'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=844 if mobile else 1366,height=390 if mobile else 768),is_mobile=mobile,has_touch=mobile)
    page.set_default_timeout(140000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:400]))
    page.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
    page.add_init_script('window.queue=[];window.requestAnimationFrame=f=>queue.push(f);window.step=()=>queue.splice(0).forEach(fn=>fn(window.time=(window.time||0)+100))')
    page.goto('http://127.0.0.1:3000/')
    page.wait_for_function('window.ready||!document.querySelector("#home").hidden',polling=100)
    assert page.evaluate('!!window.ready'),errors
    def press(selector):
        rect=page.locator(selector).bounding_box()
        assert rect,(selector,errors)
        x,y=rect['x']+rect['width']/2,rect['y']+rect['height']/2
        assert 0<x<page.viewport_size['width'] and 0<y<page.viewport_size['height'],(selector,x,y)
        if mobile:page.touchscreen.tap(x,y)
        else:page.mouse.click(x,y)
    def capture(name):
        page.screenshot(path='demo-'+tag+'-'+name+'.jpg',quality=95)
        print(name,flush=True)
    def pins():
        assert page.evaluate("""()=>{const rects=[...document.querySelectorAll('.pin')].map(b=>b.getBoundingClientRect())
            return rects.every((a,i)=>rects.every((b,j)=>i===j||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))}""")
    def openmap():
        assert page.evaluate('document.querySelector("#mapDialog").open')
    capture('menu')
    openmap();pins()
    assert page.locator('#planStart').is_disabled()
    assert page.locator('[data-mode], #navTarget, #fieldRow').count()==0
    for a in ('LTAG','LTDB','LTAF'):
        press('[data-port="'+a+'"]')
        options=page.locator('#ends button')
        assert options.count()==(4 if a=='LTDB' else 2)
        for i in range(options.count()):
            key=options.nth(i).get_attribute('data-end')
            press('[data-end="'+key+'"]')
            assert options.nth(i).get_attribute('aria-pressed')=='true'
        press('#dismiss')
    press('[data-port="LTAG"]');press('[data-end="LTAG-23"]');capture('pistler');press('#dep')
    press('#unsetFrom');assert page.locator('#planStart').is_disabled()
    press('[data-port="LTAF"]');press('#dep')
    assert page.input_value('#field').startswith('LTAF-')
    press('[data-port="LTDB"]')
    press('[data-end="LTDB-03R"]')
    press('#arr');capture('rota');press('#mapZoom');pins();capture('bolge');press('#mapZoom')
    assert page.input_value('#destination')=='LTDB-03R'
    press('#mapPrefs');capture('ayar')
    page.eval_on_selector('#set-wind','e=>e.value=36');page.eval_on_selector('#prefSave','e=>e.scrollIntoView()');press('#prefSave')
    assert page.evaluate('JSON.parse(localStorage.getItem("avgeek.prefs.2")).wind')==36
    press('#planStart')
    page.evaluate('step()')
    assert page.inner_text('#alt')=='0' and page.inner_text('#ias')=='0'
    assert page.locator('#story').is_hidden()
    press('#mapLive');openmap()
    assert not page.locator('#dep').is_visible()
    press('[data-port="LTAG"]');press('#arr');page.evaluate('step()')
    assert 'LTAG' in page.inner_text('#toName')
    capture('navigasyon');press('#mapClose')
    press('#pause');press('#showMap')
    press('#unsetFrom');press('#planStart')
    page.evaluate('step()')
    assert int(page.inner_text('#alt'))>500 and int(page.inner_text('#ias'))>120
    if mobile:
        press('#mapLive')
        page.set_viewport_size(dict(width=390,height=844))
        page.wait_for_timeout(200);pins();capture('dikey')
    assert not errors,errors
    print('PASS',tag,flush=True)
    browser.close()
