"""Run against a local preview only. All observations used here are synthetic."""
from time import time
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8794/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True,
        args=['--enable-unsafe-swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    page = browser.new_page(viewport={'width':1100,'height':760},service_workers='block')
    page.set_default_timeout(53000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/api/**',lambda r:r.fulfill(json={'items':[],'total':0,'online':0}))

    def flights(route):
        index = len(requests)
        requests.append(route.request.url)
        now = round(time()*1000)
        local = dict(lat=22.56+9100/110740,lon=88.38+6100/102840,observed=now,
                     feet=7500,ground=False,track=15,callsign='TEST12',nm=0.9,bearing=115)
        remote = dict(local,lat=23.0,callsign='OVER',nm=21,bearing=0)
        expired = dict(local,callsign='OLD',observed=now-92000)
        if index == 2:
            route.fulfill(status=429,json={'error':'quota','retry':600})
        else:
            route.fulfill(json={'source':'ADSB.lol','radiusNM':100,'time':now,'retry':50,
                                 'tracks':[] if index else [local,remote,expired]})

    page.route('**/api/flights',flights)
    page.goto(base)
    page.wait_for_selector('#map[aria-busy=false]')
    assert page.locator('#markers .tag:visible').count() <= 1
    assert not requests
    page.goto(base+'#kolkata-airport')
    page.wait_for_function("document.querySelector('#flightCount').textContent==='2 nearby'")
    page.wait_for_selector('#map[aria-busy=false]')
    page.click('#flightSummary')
    assert page.locator('#flightRows li').count()==2
    assert '1 on the city map' in page.inner_text('#flightCoverage')
    assert 'OLD' not in page.inner_text('#flightRows')
    assert page.evaluate("""async()=>{
        const {feed}=await import('./flight-feed.js'),{drawAir}=await import('./air-traffic.js');
        const {project}=await import('./city.js');
        const {x,y}=feed.mapped[0], [u,v]=project(6100,-9100);
        const buf=document.createElement('canvas');buf.width=1100;buf.height=760;
        const c=buf.getContext('2d');
        drawAir(c,0,1,550-u,380-v,1,false,true,false,true);
        return Math.abs(x-6100)<.1&&Math.abs(y+9100)<.1&&c.getImageData(550,380,1,1).data[3]>0;
    }""")
    page.click('#simFlights')
    assert page.is_hidden('#flightBoard') and ',sim' in page.url
    page.click('#airField')
    page.wait_for_timeout(1800)
    page.reload()
    page.wait_for_selector('#simFlights[aria-pressed=true]')
    assert len(requests)==1 and not page.is_visible('#placeInfo')
    page.click('#liveFlights')
    page.wait_for_function("document.querySelector('#flightCount').textContent==='No signals'")
    assert page.evaluate("async()=>!(await import('./flight-feed.js')).feed.mapped.length")
    page.reload()
    page.wait_for_function("document.querySelector('#flightCount').textContent==='Rate limited'")
    assert len(requests)==3
    assert page.locator('#liveFlights').get_attribute('aria-pressed')=='true'
    page.set_viewport_size({'width':360,'height':780})
    page.evaluate("document.querySelector('#language').click()")
    page.click('#flightSummary')
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    assert page.locator('#liveFlights').inner_text()=='লাইভ'
    assert not errors, errors
    browser.close()
    print('PASS  Opening labels, projection, freshness, regional bounds, SIM restore, offline/empty states and Bengali phone controls')
