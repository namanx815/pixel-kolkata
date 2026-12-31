"""Exercise the static client with only synthetic API responses on localhost."""
import sys,json,pathlib,tempfile
from playwright.sync_api import sync_playwright
out=pathlib.Path(tempfile.gettempdir())
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    for width,height in [(390,844),(1280,820)]:
        ctx=browser.new_context(viewport=dict(width=width,height=height),has_touch=width<500,is_mobile=width<500,reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
        page=ctx.new_page()
        page.set_default_timeout(7000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        def route(r):
            url=r.request.url
            if not url.startswith('http://127.0.0.1:8794/'):return r.abort()
            if '/api/' not in url:return r.continue_()
            if '/api/air' in url:return r.fulfill(status=503,json={})
            if '/api/share' in url:return r.fulfill(status=503,json={})
            return r.fulfill(json=dict(items=[],canPost=True,online=2,total=20,ok=True))
        page.route('**/*',route)
        page.goto('http://127.0.0.1:8794/',wait_until='domcontentloaded')
        page.wait_for_timeout(2600)
        def snap(key):
            page.screenshot(path=str(out/f'pk-{width}-{key}.png'))
        def click(s):page.locator('#'+s).first.click()
        snap('welcome')
        print(width,'errors',errors,'loading',page.locator('#loading').is_visible(),flush=True)
        if errors:raise Exception(errors)
        click('gotIt')
        click('layers');snap('layers')
        click('labels');click('layers')
        click('cardLanguage')
        assert page.locator('html').get_attribute('lang')=='bn'
        click('query');page.locator('#categories button').nth(2).click()
        page.locator('#choice-0').wait_for();snap('results');click('choice-0')
        click('query');page.locator('#choice-0').wait_for()
        assert 'Recent' in page.locator('#searchTitle').inner_text()
        click('nearMe');page.locator('#permission[open]').wait_for();page.keyboard.press('Escape')
        click('layers');click('metro');page.locator('#metroPanel').wait_for();page.wait_for_timeout(800);snap('metro')
        click('official');assert page.locator('#timetableLinks a').count()==5
        page.keyboard.press('Escape');click('layers');click('metro')
        click('layers');click('traffic');page.locator('#trafficBox').wait_for();snap('traffic')
        click('addReport');page.mouse.click(width//2,height//2);page.locator('#reportForm[open]').wait_for()
        page.locator('#choices button').first.click();click('sendRoad')
        page.wait_for_function("document.querySelector('#notice').textContent.includes('Report received')")
        page.locator('#trafficBox .shut').click()
        click('more');click('memories');page.locator('#memoryBox').wait_for();page.locator('#memoryBox .shut').click()
        click('conditions');page.locator('#weatherMode').select_option('rain');page.locator('#weatherBox .shut').click()
        click('share');page.wait_for_timeout(260);print('share',page.evaluate('navigator.clipboard.readText()'),flush=True)
        page.goto('http://127.0.0.1:8794/#howrah-bridge');page.wait_for_timeout(1300);snap('bridge')
        click('more');click('about');snap('about');page.keyboard.press('Escape')
        page.evaluate("() => { HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext,{apply(t,o,a){return a[0]==='webgl2'?null:Reflect.apply(t,o,a)}}); }")
        click('more');click('modelButton');page.locator('#modelRetry').wait_for()
        assert 'WebGL' in page.locator('#modelNote').inner_text()
        print('Completed',width,errors,flush=True)
        assert not errors
        ctx.close()
    browser.close()
