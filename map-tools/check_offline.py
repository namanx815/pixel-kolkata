"""Repeat an actual offline navigation in a disposable guest profile."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    chrome=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    context=chrome.new_context(viewport=dict(width=800,height=750),reduced_motion='reduce')
    page=context.new_page()
    page.set_default_timeout(35000)
    page.on('pageerror',lambda e:print('Page error',str(e),flush=True))
    page.on('console',lambda msg:print(msg.text[:130],flush=True) if msg.type=='error' and 'Failed to load' not in msg.text else None)
    page.goto('http://127.0.0.1:8794/#22.560000,88.380000,2.8000,metro,line-Blue,bn,hidden,plain,wx-night')
    page.wait_for_selector('#map[aria-busy=false]')
    assert page.locator('html').get_attribute('lang')=='bn'
    assert page.locator('#labels').get_attribute('aria-pressed')=='false'
    assert page.locator('#metroLines [aria-pressed=true]').count()==1
    assert page.locator('#weatherMode').input_value()=='night'
    print('Shared view restored',page.url,flush=True)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    page.wait_for_timeout(1900)
    paths=page.evaluate("async()=>{const c=await caches.open((await caches.keys())[0]);return (await c.keys()).map(k=>new URL(k.url).pathname)}")
    print('Cached assets',len(paths),[x for x in paths if x.endswith('.dat')],flush=True)
    assert not any('/api/' in path for path in paths)
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#map[aria-busy=false]')
    assert not page.locator('#mapFailure').is_visible()
    print('Offline map reopened with worker geometry and no cached API responses',flush=True)
    context.set_offline(False)
    page.locator('#more').click()
    assert not any('viewer.bundle' in path for path in paths)
    page.locator('#modelButton').click()
    page.wait_for_function("!document.querySelector('#modelActions').hidden||!document.querySelector('#modelRetry').hidden")
    print('Viewer',page.locator('#modelNote').inner_text(),flush=True)
    assert page.locator('#scene canvas').count()==1 and page.locator('#modelActions').is_visible()
    chrome.close()
