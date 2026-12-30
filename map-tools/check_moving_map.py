"""Local browser smoke test. All API calls stay on the test page."""
from pathlib import Path
import sys,tempfile,time
from playwright.sync_api import sync_playwright
out=Path(tempfile.mkdtemp(prefix='pk-transit-'))
print(out,flush=True)
dest={'bengal':'22.580193,88.401433,3.3000,n7976140066,metro',
      'tunnel':'22.570737,88.398970,3.5000,metro,line-Green',
      'esplanade':'22.5646,88.3519,1.9000,n11703282685,metro',
      'maa':'22.540450,88.381935,2.8000,w549861282',
      'setu':'22.557336,88.327657,1.1200,w22828588',
      'north':'22.652532,88.354135,1.2000,w118249573',
      'howrah':'howrah-bridge','gate':'biswa-bangla-gate',
      'airport':'22.639265,88.429767,2.2000,n13088491871,metro,line-Yellow',
      'network':'22.550922,88.368372,0.0197,metro'}
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    mobile='mobile' in sys.argv
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1200,'height':800},
                          device_scale_factor=2 if mobile else 1,reduced_motion='reduce' if 'still' in sys.argv else 'no-preference')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.route('**/api/**',lambda r:r.fulfill(json={'items':[],'total':0,'online':0}))
    base='http://127.0.0.1:8794/'
    for key in sys.argv[1:]:
        if key not in dest:continue
        start=time.perf_counter()
        page.goto(base+'#'+dest[key],wait_until='domcontentloaded')
        if 'night' in sys.argv:
            page.locator('#weatherMode').evaluate("el=>{el.value='night';el.dispatchEvent(new Event('change'))}")
        page.wait_for_timeout(240)
        try:
            page.wait_for_selector('#map[aria-busy=false]',timeout=45000)
        except Exception:
            print(errors[:4],flush=True)
            raise
        page.wait_for_timeout(240)
        def snap(suffix):
            page.screenshot(path=out/(key+suffix+'.png'))
            print(key,suffix,page.locator('#metroStatus').text_content(),page.url.split('#')[-1],round(time.perf_counter()-start,2),flush=True)
        snap('')
        if 'station' in sys.argv and key=='network':
            page.locator('#metroStops').select_option('n7976140066')
            page.wait_for_function("location.hash.includes('n7976140066')&&document.querySelector('#map').getAttribute('aria-busy')==='false'",timeout=45000)
            page.wait_for_timeout(350)
            if mobile:assert float(page.url.split(',')[2])<1.6
            snap('station')
            page.locator('#language').evaluate('(el)=>el.click()')
            page.wait_for_timeout(250)
            assert 'সিমুলেশন' in page.locator('#metroStatus').text_content()
            page.reload(wait_until='domcontentloaded')
            page.wait_for_selector('#map[aria-busy=false]',timeout=45000)
            page.wait_for_function("document.querySelector('#metroStatus').textContent.includes('সিমুলেশন')")
            print('Bengali station deep link restored',flush=True)
        if 'still' in sys.argv and key=='bengal':
            assert 'Paused' in page.locator('#metroStatus').text_content()
            still=page.evaluate("document.querySelector('#motion').toDataURL()")
            page.wait_for_timeout(280)
            assert still==page.evaluate("document.querySelector('#motion').toDataURL()")
        if 'wait' in sys.argv and key=='bengal':
            page.wait_for_timeout(800)
            snap('moving')
            page.wait_for_function("document.querySelector('#metroStatus').textContent.includes('At platform')",timeout=35000)
            snap('dwell')
            page.wait_for_function("!document.querySelector('#metroStatus').textContent.includes('At platform')",timeout=24000)
            page.wait_for_timeout(6000)
            snap('depart')
        if 'find' in sys.argv and key=='maa':
            for query,match in [('Maa Flyover','Maa Flyover'),('AJC Bose','Acharya Jagadish Chandra Bose Flyover'),('Second Hooghly','Vidyasagar Setu'),('Nivedita Setu','Nivedita Setu')]:
                page.keyboard.press('/')
                page.locator('#query').fill(query)
                page.wait_for_selector('#choice-0')
                assert match in page.locator('#choice-0').text_content(),page.locator('#results').text_content()
                page.keyboard.press('Escape')
            print('Flyover names and bridge aliases resolve',flush=True)
        if 'styles' in sys.argv:
            page.locator('#illustrations').evaluate('(el)=>el.click()')
            page.wait_for_timeout(550)
            page.wait_for_selector('#map[aria-busy=false]')
            page.wait_for_timeout(340)
            snap('plain')
        if errors:print(errors[:4],flush=True)
    browser.close()
    assert not errors,errors[:3]
