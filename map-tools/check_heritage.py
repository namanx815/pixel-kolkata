"""Read-only desktop and mobile browser smoke checks. Serve dist/client on 8794."""
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(__file__).resolve().parents[1]/'render-check'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    page=browser.new_page(viewport={'width':1120,'height':760},service_workers='block')
    page.route('**/api/**',lambda r:r.fulfill(json={'items':[],'total':0,'online':0}))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:120]))
    page.on('console',lambda e:errors.append(e.text[:120]) if e.type=='error' and 'Failed to load resource' not in e.text else None)
    page.set_default_timeout(40000)
    def ready():
        page.wait_for_selector('#map[aria-busy=false]')
        assert not page.is_visible('#mapFailure') and not errors,errors[:3]
    def snap(name):
        ready()
        page.screenshot(path=str(out/(name+'.png')))
    page.goto('http://127.0.0.1:8794/#writers-building')
    ready()
    page.eval_on_selector('#weatherMode',"""el=>{el.value='day';el.dispatchEvent(new Event('change'))}""")
    page.wait_for_timeout(450)
    snap('writers-building')
    print(page.evaluate("""async()=>{
      const osd=await import('./deep-zoom.bundle.js');
      for(const z of [.31,.75,1,2.38,3.8,6,12]){
        const v={u:-3275,v:560,z},center=[560,384];
        const r=osd.visibleTiles(v,center);
        const [x,y,len]=osd.tileBox(r.level,r.left,r.up);
        const [X,Y]=osd.tileBox(r.level,r.right,r.down);
        if(!(x<=.01&&y<=.01&&X+len>=1119.99&&Y+len>=759.99&&len>0))throw Error(JSON.stringify([r,x,y,X,Y,len]));
        const u=v.u+(320-center[0])/z,w=v.v+(230-center[1])/z;
        osd.adjust(v,center,0,0,4,320,230);
        if(Math.hypot(v.u+(320-center[0])/4-u,v.v+(230-center[1])/4-w)>.0001)throw Error('Anchor drift '+z+' '+JSON.stringify(v));
        osd.adjust(v,center,16,28,4,336,258);
        if(Math.hypot(v.u+(336-center[0])/4-u,v.v+(258-center[1])/4-w)>.0001)throw Error('Pan drift');
      }
      return ['OpenSeadragon',osd.engineVersion,'7 scales, cursor and pan anchors verified']
    }"""),flush=True)
    page.mouse.move(600,392)
    page.mouse.wheel(0,-185)
    page.wait_for_timeout(770)
    ready()
    print('wheel',page.url,flush=True)
    for term in ('Sharma Tea','Pappu Chaiwala','Shaheed Minar'):
        page.fill('#query',term)
        page.locator('#choice-0').wait_for()
        print(term,page.inner_text('#choice-0')[:72],flush=True)
        page.click('#choice-0')
        page.wait_for_timeout(1400)
        snap(term.lower().replace(' ','-'))
        print(page.url,flush=True)
    page.set_viewport_size(dict(width=390,height=844))
    page.evaluate("location.hash='writers-building'")
    page.wait_for_timeout(1500)
    snap('writers-mobile')
    browser.close()
