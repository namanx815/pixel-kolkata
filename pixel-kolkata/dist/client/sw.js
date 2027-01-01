const cacheName='pixel-kolkata-shell-20270101-v12';
const shell=['./','index.html','first-map.js','boot.js','app.js','ui.js','city.js','trams.js','metro.js','live.js',
  'crossings.js','structures.js','rail-service.js','tiles.js','deep-zoom.bundle.js','heritage-blocks.js','public-realm.js','data/public-realm.json','tiles-worker.js','vehicles.js','elevated.js',
  'street-art.js','street-sculpture.js','gardens.js','skyline.js','bazaars.js','grounds.js','venues.js','air-traffic.js','flight-feed.js','venue-ui.css','data/venues.json','data/arteries.json','locator.js','locator.webp','data/scenery.json','places.json','style.css','hud.css','access.css','live.css','dmsans.woff2','jersey.woff2',
  'bengali.woff2','data/courtyards.json','data/structures.json','data/streets.json','data/crossings.json',
  'data/network.json','data/extras.json','start.webp','thumbs/w36165294.webp','share.js'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(shell.map(path=>new Request(path,{cache:'reload',credentials:'omit'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('pixel-kolkata-shell-')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
  for(const c of await self.clients.matchAll())c.postMessage('cache-current');
})()));
const staticAsset=/^\/(?:data\/(?:regions\/)?[\w.-]+\.(?:json|dat)|(?:thumbs|previews)\/[nwr]\d+\.webp|[\w.-]+\.(?:webp|js|woff2|css|json|html))$/;
async function cached(request){
  const cache=await caches.open(cacheName),hit=await cache.match(request);
  const path=new URL(request.url).pathname;
  if(hit&&path!=='/'&&path!=='/index.html')return hit;
  try{
    const response=await fetch(request);
    if(response.ok&&!response.redirected&&response.type==='basic'&&!/no-store|private/i.test(response.headers.get('cache-control')||'')){
      await cache.put(request,response.clone()).catch(()=>{});
    }
    if(!response.ok&&hit)return hit;
    return response;
  }catch{return hit||Response.error()}
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||url.search||url.pathname.startsWith('/api/'))return;
  if(url.pathname==='/'||staticAsset.test(url.pathname))event.respondWith(cached(request));
});
self.addEventListener('message',event=>{
  if(!Array.isArray(event.data))return;
  const urls=event.data.slice(-80).filter(s=>typeof s==='string'&&staticAsset.test(s));
  event.waitUntil(Promise.allSettled(urls.map(path=>cached(new Request(new URL(path,location.origin),{credentials:'omit'})))));
});
