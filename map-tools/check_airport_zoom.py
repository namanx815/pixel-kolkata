"""Regression check for both terminal roofs even when detail tiles are delayed."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True,
        args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'])
    page = browser.new_page(viewport={'width':1100,'height':760},service_workers='block')
    page.goto('http://127.0.0.1:8794/places.json')
    probe = r"""async (withPreview) => {
  // Hold new tile requests while the camera crosses the overview threshold.
  const {cityTiles}=await import('./tiles.js'),{project}=await import('./city.js');
  const {distantVenues,airportPreview}=await import('./venues.js');
  const Original=window.Worker;
  let builds=0;
  window.Worker=class {
    constructor(){
      // Reject any preview request sent before the module's ready message.
      if(withPreview)queueMicrotask(()=>{
        this.ready=true;
        this.onmessage({data:{ready:true}});
      });
    }
    postMessage(task){
      if(!task.airport||!this.ready)return;
      builds++;
      queueMicrotask(()=>this.onmessage({data:{airport:true,preview:airportPreview(task.art)}}));
    }
  };
  const tiles=cityTiles([],()=>{},message=>{throw Error(message)});
  window.Worker=Original;
  const center=[innerWidth/2,innerHeight/2];
  function canvas(){
    const el=document.createElement('canvas');
    el.width=innerWidth;el.height=innerHeight;
    return el.getContext('2d',{willReadFrequently:true});
  }
  const actual=canvas(), expected=canvas();
  const [u,v]=project(6100,-9100);
  const cam={u,v:v-25,z:.2};
  tiles.request(cam,center,true);
  for(let n=0;!tiles.draw(actual,cam,center,false);n++){
    if(n>200)throw Error('atlas did not load');
    await new Promise(r=>setTimeout(r,30));
  }
  const failures=[];
  let checked=0;
  for(const art of [true,false])for(const [x,y,h] of [[6100,-9100,25],[6158,-9485,16]]){
    const [u,v]=project(x,y);
    for(const [zoom,requested] of [[.23,.19],[.29,.42],[.24,.35],[.31,.28],[.32,.32],[.48,.48],[.9,.9],[1.75,1.75],[3.3,3.3],[.18,.55]]){
      const view={u,v:v-h,z:zoom};
      tiles.request({...view,z:requested},center,art);
      await Promise.resolve();
      for(const c of [actual,expected])c.clearRect(0,0,innerWidth,innerHeight);
      tiles.draw(actual,view,center,true);
      distantVenues(expected,view,center,art);
      const read=c=>c.getImageData(center[0]-5,center[1]-5,10,10).data;
      const a=read(actual),b=read(expected);
      let diff=0;
      for(let i=0;i<a.length;i++)diff+=Math.abs(a[i]-b[i]);
      if(diff/a.length>7)failures.push([x,zoom,requested,Math.round(diff/a.length)]);
      checked++;
    }
  }
  return {checked,builds,failures:failures.length,examples:failures.slice(0,4)};
}"""
    for preview in (False, True):
        result = page.evaluate(probe, preview)
        print(result, flush=True)
        assert result['checked'] == 40 and result['failures'] == 0, result
        assert result['builds'] == (2 if preview else 0), result
    lights = page.evaluate(r"""async () => {
      const {air}=await import('./venues.js'), {iso}=await import('./grounds.js');
      const {drawAir}=await import('./air-traffic.js');
      const [u,v]=iso(air.stands[0].at);
      const canvas=document.createElement('canvas');
      const c=canvas.getContext('2d',{willReadFrequently:true});
      const results=[];
      for(const factor of [1,1.5]){
        canvas.width=Math.ceil(innerWidth/factor);canvas.height=Math.ceil(innerHeight/factor);
        for(const [z,dx,dy,moving] of [[1.46,0,0,false],[1.46,20,7,true],
              [1.52,-30,17,true],[.88,0,0,true],[.245,0,0,false]]){
          const x=innerWidth/2+dx,y=innerHeight/2+dy;
          c.clearRect(0,0,canvas.width,canvas.height);
          drawAir(c,0,z,x-u*z,y-v*z,factor,true,false,false,moving);
          const [r,g,b,a]=c.getImageData(Math.floor(x/factor),Math.floor(y/factor),1,1).data;
          results.push([z,factor,r,a]);
        }
      }
      return results;
    }""")
    assert all(r>190 and alpha>140 for _,_,r,alpha in lights), lights
    print('PASS  Light centres match projected stands across',len(lights),'camera states')
    browser.close()
