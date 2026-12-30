from playwright.sync_api import sync_playwright
import base64
from pathlib import Path
import sys
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome",headless=True)
    page = browser.new_page(viewport={"width":1380, "height":855})
    page.on("pageerror",lambda msg:print("ERROR",msg,flush=True))
    page.on("console",lambda msg:print(msg.text[:160],flush=True) if msg.type=="error" else None)
    page.goto("http://127.0.0.1:8792/places.json")
    out = Path('dist/client/thumbs')
    out.mkdir(exist_ok=True)
    page.evaluate("""async () => {
        window.mapKit = await import('/city.js');
        window.places = await (await fetch('/places.json')).json();
    }""")
    for index,place in enumerate(page.evaluate("places")):
        raw=page.evaluate("""async i => {
           const p=places[i];
           let [u,v]=mapKit.project(p.x,p.y);
           const z=[1.12,.58,.62,.85,1.85,1.75,1.32,1.28,1.13,1.1,1.85,1.7,.7,1.28,.9,2.15,1.3,1.2,1.75,1.8,.9][i];
           const art=mapKit.art[p.id];
           if(art)v-=art[4]*(art[3]/art[2])*(art[5]-.43);
           const canvas=await mapKit.renderCity({u,v,z},356,230,places,true,1.15);
           return canvas.toDataURL('image/webp',.94).split(',')[1];
        }""",index)
        (out/(place["id"]+".webp")).write_bytes(base64.b64decode(raw))
        print(place['name'],len(raw),flush=True)
    browser.close()
