"""Browser checks against a local static preview on port 8794. No public data."""
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8794/'
out = Path(__file__).resolve().parents[1] / 'render-check'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True,
        args=['--enable-unsafe-swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    page = browser.new_page(viewport={'width':1240,'height':820},service_workers='block')
    page.set_default_timeout(49000)
    page.route('**/api/**', lambda r:r.fulfill(json={'items':[],'total':0,'online':0}))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:180]))

    # Check that a real module worker accepts the first preview request.
    page.add_init_script("""
      window.airportPreviews = [];
      window.Worker = class extends Worker {
        constructor(...args){
          super(...args);
          this.addEventListener('message',({data})=>{
            if(data.airport)window.airportPreviews.push(!!data.preview);
          });
        }
      };
    """)

    def view(name):
        page.wait_for_timeout(1450)
        page.wait_for_selector('#map[aria-busy=false]')
        page.wait_for_timeout(400)
        assert not page.is_visible('#mapFailure') and not errors, errors
        if page.is_visible('#placeArt'):
            page.wait_for_function("document.querySelector('#placeArt').naturalWidth>0")
        page.screenshot(path=out/(name+'.png'))

    page.goto(base+'#kolkata-airport')
    view('ccu-night-final')
    page.wait_for_function("window.airportPreviews.length>0")
    assert page.evaluate("window.airportPreviews.every(Boolean)")
    assert page.locator('#flights').get_attribute('aria-pressed')=='true'
    count = page.evaluate("""async()=>{
      const {renderCity,project}=await import('./city.js');
      const {airways,air}=await import('./venues.js');
      const paths=new Set([...air.taxis,...air.strips].flatMap(o=>o.path.slice(1).map((_,k)=>Number(o.id.slice(1))+2*(k+1)*539)));
      const [u,v]=project(6100,-9100);
      const result=await renderCity({u,v,z:1},1100,850,[],true,1);
      if(result.vehicles.some(car=>paths.has(car.seed)))throw Error('Airside car route');
      return [airways.size,result.vehicles.length];
    }""")
    assert min(count)>0
    print('Aviation ways excluded and road segments retained',count,flush=True)
    page.click('#airField')
    view('ccu-airfield-final')
    assert 'flights' in page.url
    page.reload()
    view('ccu-airfield-reload')
    assert page.locator('#airField').get_attribute('aria-pressed')=='true'
    page.click('#airTerminal')
    view('ccu-terminal-return')
    page.click('#airClose')
    assert not page.is_visible('#airPanel')
    page.click('#layers')
    page.click('#flights')
    view('ccu-flight-toggle')
    assert page.is_visible('#airPanel')
    page.set_viewport_size({'width':390,'height':844})
    page.reload()
    view('ccu-mobile-final')
    assert page.evaluate('document.documentElement.scrollWidth')==390
    page.click('#airField')
    view('ccu-airfield-mobile-final')
    page.evaluate("location.hash='salt-lake-stadium'")
    view('stadium-mobile-final')
    assert not page.is_visible('#airPanel')
    page.set_viewport_size({'width':1240,'height':820})
    page.evaluate("location.hash='city'")
    view('city-night-final')
    assert page.locator('.waymark').count() and page.is_visible('#locator')
    page.locator('#locator').click(position={'x':73,'y':62})
    view('locator-final')
    assert '#city' not in page.url
    page.evaluate("location.hash='deshapriya-park'")
    view('dks-final')
    assert not errors, errors
    browser.close()
    print('Terminal, airfield, shared flights, mobile, stadium, locator and club passed.')
