"""Render fast, georeferenced fly-to previews using the same map engine and projection."""
import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'pixel-kolkata'/'dist'/'client'/'previews'
root.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page()
    page.goto('http://127.0.0.1:8794/places.json',wait_until='domcontentloaded')
    ids=page.evaluate("""async()=>{
        window.city=await import('./city.js');
        window.places=await (await fetch('places.json')).json();
        return places.map(p=>p.id)
    }""")
    for i,key in enumerate(ids):
        if len(sys.argv)>1 and key not in sys.argv[1:]:continue
        encoded=page.evaluate("""async i=>{
          const p=places[i];
          const [u,y]=city.project(p.x,p.y);
          const drawing=city.art[p.id];
          const v=y-(p.lift??(drawing?drawing[4]*(drawing[5]-.45):p.id==='r17304258'?18:10));
          const image=await city.renderCity({u,v,z:p.z*.62},1100,970,places,true,1);
          const blob=await image.convertToBlob({type:'image/webp',quality:.88});
          return new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})
        }""",i)
        (root/(key+'.webp')).write_bytes(base64.b64decode(encoded))
        print(key,len(encoded),flush=True)
    browser.close()
