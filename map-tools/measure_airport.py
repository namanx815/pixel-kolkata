"""Report count, median, 95th percentile and frames taking over 35 ms.
Run alone against the static preview on 8794. Headless results vary by machine.
"""
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8794/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True,
        args=['--enable-unsafe-swiftshader','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    page = browser.new_page(viewport={'width':1100,'height':760},service_workers='block')
    page.set_default_timeout(53000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/api/**',lambda r:r.fulfill(json={'items':[],'total':0,'online':0}))

    # Count full overview repaints during a sweep. Count only the background,
    # independently of the foreground roof and light layers.
    page.add_init_script("""
      window.atlasPaints=0;
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(image.src?.endsWith('overview.webp'))window.atlasPaints++;
        return draw.call(this,image,...args);
      };
    """)
    page.goto(base+'#22.656436,88.444906,0.2450,flights,sim,wx-night')
    page.wait_for_selector('#map[aria-busy=false]',timeout=50000)
    page.wait_for_timeout(1200)
    print(page.evaluate("""async ()=>{
      const c=document.querySelector('#map');
      const frame=()=>new Promise(requestAnimationFrame);
      const node=document.querySelector('#sky');
      const pts=[],pan=[],zoom=[];
      const down={pointerId:17,button:0,clientX:550,clientY:384};
      const original=c.setPointerCapture;c.setPointerCapture=()=>{};
      const report=arr=>{arr.sort((a,b)=>a-b);return [arr.length, ...[.5,.95].map(r=>+arr[Math.floor(r*arr.length)].toFixed(1)),arr.filter(n=>n>35).length]};
      c.onpointerdown(down);
      let t=await frame();
      for(let j=0;j<75;j++){
        c.onpointermove({...down,clientX:550+Math.sin(j*.12)*70,clientY:384+Math.cos(j*.12)*45});
        let now=await frame();if(j>4)pan.push(now-t);t=now;
        if(c.getAttribute('aria-busy')==='pan')pts.push(getComputedStyle(node).display!=='none'&&getComputedStyle(node).visibility!=='hidden');
      }
      c.dispatchEvent(new PointerEvent('lostpointercapture',down));c.setPointerCapture=original;
      for(let j=0;j<75;j++){
        if(j%15===0)c.dispatchEvent(new WheelEvent('wheel',{...down,deltaY:j%30===0?-209:209}));
        let now=await frame();zoom.push(now-t);t=now;
      }
      return {pan:report(pan),zoom:report(zoom),panVisible:pts.filter(Boolean).length,panSamples:pts.length, dpr:devicePixelRatio};
    }"""))
    # Also cover the entire terminal-to-airfield trip. The shorter sweep above
    # exercises only one detail threshold and can miss repeated reprojections.
    page.goto(base+'#22.642328,88.439480,1.4600,kolkata-airport,flights,sim,wx-night')
    page.wait_for_function("document.querySelector('#airTerminal').getAttribute('aria-pressed')==='true'")
    page.wait_for_selector('#map[aria-busy=false]')
    for direction in [1,-1,1,-1]:
        result=page.evaluate("""async dir=>{
          const c=document.getElementById('map'),frames=[];
          const frame=()=>new Promise(requestAnimationFrame);
          let t=await frame();
          const before=window.atlasPaints;
          for(let j=0;j<36;j++){
            if(j<24&&j%6===0)c.dispatchEvent(new WheelEvent('wheel',{clientX:550,clientY:384,deltaY:dir*160}));
            const tt=await frame();
            frames.push(tt-t);t=tt;
          }
          frames.sort((a,b)=>a-b);
          return {direction:dir===1?'out':'in',median:frames[18],p95:frames[34],
            peak:frames.at(-1),atlasPaints:window.atlasPaints-before};
        }""",direction)
        page.wait_for_selector('#map[aria-busy=false]')
        z=float(page.url.split(',')[2])
        print(result,'final zoom',z,flush=True)
        assert abs(z-(.2433 if direction==1 else 1.46))<.001
    assert not errors, errors
    browser.close()
