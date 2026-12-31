/**
 * Local-only mobile audit. Install lighthouse@12.8.2 in a scratch directory
 * with npm install --prefix <tools> --ignore-scripts lighthouse@12.8.2
 * Run node map-tools/audit_mobile.mjs <tools> <client directory or local URL> [port]
 * Set CHROME_PATH if Chrome is not installed in the usual location on Windows.
 * Use a static preview and never point this script at a production database.
 */
import {readFile, mkdtemp, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join, resolve, sep, extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';

const [tools, target, port='8796'] = process.argv.slice(2);
if (!tools || !target) throw Error('Specify a Lighthouse tools directory and local preview.');
const require = createRequire(resolve(tools, 'package.json'));
const {default: lighthouse} = await import(pathToFileURL(require.resolve('lighthouse')).href);
const puppeteer = require('puppeteer-core');
const chrome = process.env.CHROME_PATH ||
  join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe');
const results = await mkdtemp(join(tmpdir(), 'pixel-audit-'));
const types = {'.json':'application/json','.html':'text/html','.css':'text/css','.js':'text/javascript',
  '.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
let server, browser;
async function preview() {
  if (/^https?:/.test(target)) {
    const url = new URL(target);
    if (!['127.0.0.1','localhost'].includes(url.hostname)) throw Error('Only loopback previews are allowed.');
    return url.href;
  }
  const root = resolve(target);
  const url = 'http://127.0.0.1:'+Number(port)+'/';
  server=createServer(async(req,res)=>{
    try {
      const route = decodeURIComponent(new URL(req.url,url).pathname);
      if(route.startsWith('/api/')){
        res.writeHead(200,{'Content-Type':'application/json'});
        res.end(JSON.stringify({online:0,total:0,items:[]}));
        return;
      }
      const file = resolve(root,'.'+(route==='/'?'/index.html':route));
      if (!file.startsWith(root+sep)) throw Error('Outside root');
      let data = await readFile(file);
      const type = types[extname(file)] || 'application/octet-stream';
      res.setHeader('Content-Type',type);
      res.setHeader('Cache-Control','public,max-age=60');
      if (/^(application\/json|text\/|image\/svg)/.test(type) && req.headers['accept-encoding']?.includes('gzip')) {
        data = gzipSync(data);
        res.setHeader('Content-Encoding','gzip');
      }
      res.setHeader('Content-Length',data.byteLength);
      res.end(data);
    } catch { res.writeHead(404);res.end(); }
  });
  await new Promise((done,fail)=>server.once('error',fail).listen(Number(port),'127.0.0.1',done));
  return url;
}
async function localPage(url){
  const context=await browser.createBrowserContext();
  const page=await context.newPage();
  const origin=new URL(url).origin;
  // Avoid the CDP Fetch interceptor for the file-backed server. On Chrome it
  // can strand simultaneous module imports in multiple dedicated workers.
  if(server)return page;
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if (r.isInterceptResolutionHandled()) return;
    const u=new URL(r.url());
    if (u.protocol==='blob:' || u.protocol==='data:' || u.protocol==='about:')return r.continue();
    if (u.origin!==origin)return r.abort();
    if (!u.pathname.startsWith('/api/'))return r.continue();
    const visit={online:0,total:0,items:[]};
    return r.respond({status:200,contentType:'application/json',body:JSON.stringify(visit)});
  });
  return page;
}
try {
  const url=await preview();
  const check=await fetch(url,{redirect:'error'});
  if (!check.ok) throw Error('Local preview failed '+check.status);
  await check.arrayBuffer();
  console.log('Reports',results);
  browser=await puppeteer.launch({headless:true,executablePath:chrome,args:[
    '--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'
  ]});
  const page=await localPage(url);
  const {lhr}=await lighthouse(url,{onlyCategories:['performance','accessibility'],formFactor:'mobile',
    throttlingMethod:'simulate',logLevel:'error',maxWaitForLoad:55000},undefined,page);
  await writeFile(join(results,'lighthouse.json'),JSON.stringify(lhr));
  const vitals=['first-contentful-paint','largest-contentful-paint','interactive','total-blocking-time',
    'cumulative-layout-shift','speed-index','total-byte-weight'];
  const report={lighthouse:lhr.lighthouseVersion,chrome:await browser.version(),
    scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(100*v.score)])),
    metrics:Object.fromEntries(vitals.map(k=>[k,lhr.audits[k]?.displayValue])),
    throttle:lhr.configSettings.throttling,
    failedA11y:lhr.categories.accessibility.auditRefs.filter(a=>lhr.audits[a.id].score===0).map(a=>a.id),
    warnings:lhr.runWarnings,error:lhr.runtimeError};
  console.log(JSON.stringify(report));
  await page.browserContext().close();

  const map=await localPage(url);
  await map.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
  map.on('pageerror',e=>console.error('Page error',e.message.slice(0,100)));
  const cdp=await map.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600*1024/8,
    uploadThroughput:750*1024/8,connectionType:'cellular4g'});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await map.evaluateOnNewDocument(()=>{
    window.mapMilestones={};
    function record(){
      const c=document.querySelector('#map'),status=document.querySelector('#loading');
      if(c && status?.hidden)window.mapMilestones.previewMs ??= Math.round(performance.now());
      if(c?.getAttribute('aria-busy')==='false')window.mapMilestones.detailMs ??= Math.round(performance.now());
      if(!window.mapMilestones.detailMs)requestAnimationFrame(record);
    }
    requestAnimationFrame(record);
  });
  await map.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await map.waitForFunction(()=>window.mapMilestones.detailMs,{timeout:90000}).catch(()=>{});
  console.log('Tile diagnostics',await map.evaluate(()=>({busy:document.querySelector('#map').getAttribute('aria-busy'),failure:!document.querySelector('#mapFailure').hidden})));
  const milestones=await map.evaluate(()=>({...window.mapMilestones,marks:performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)]).slice(0,20)}));
  console.log('Map 4G with 4x CPU slowdown',JSON.stringify(milestones));
  if (milestones.detailMs) {
    await map.evaluate(()=>document.activeElement?.blur());
    report.pan=await map.evaluate(async()=>{
      const times=[],frames=100;
      for(let i=0;i<=frames;i++){
        const stamp=await new Promise(requestAnimationFrame);
        times.push(stamp);
        document.body.dispatchEvent(new KeyboardEvent('keydown',{key:i%2?'ArrowLeft':'ArrowRight',bubbles:true}));
      }
      const ms=times.slice(1).map((n,i)=>n-times[i]).sort((a,b)=>a-b);
      return {frames,fps:Math.round(10000*frames/(times.at(-1)-times[0]))/10,
        medianMs:+ms[50].toFixed(1),p95Ms:+ms[94].toFixed(1),heapMB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)};
    });
    console.log('Warm alternating pan',JSON.stringify(report.pan));
    // Sample the same document without new input. This helps distinguish
    // a capped browser frame clock from a slowdown while moving the map.
    await new Promise(done=>setTimeout(done,750));
    report.idleFps=await map.evaluate(async()=>{
      const frame=()=>new Promise(requestAnimationFrame);
      const start=await frame();
      let end=start;
      for(let i=0;i<60;i++)end=await frame();
      return Math.round(600000/(end-start))/10;
    });
    console.log('Idle animation frame rate',report.idleFps);
  }
  report.map=milestones;
  const first=milestones.marks.find(([key])=>key==='map-interactive')?.[1];
  const metadataBytes=server?(await readFile(resolve(target,'data/map.json'))).length:null;
  report.budget={
    interactive:{targetMs:3000,actualMs:first,pass:first<3000},
    pan:{targetFps:60,actualFps:report.pan?.fps,pass:report.pan?.fps>=60},
    metadata:{limit:10240,bytes:metadataBytes,pass:metadataBytes!==null&&metadataBytes<=10240}
  };
  console.log('Mobile performance budget',JSON.stringify(report.budget));
  await writeFile(join(results,'summary.json'),JSON.stringify(report,null,2));
  if (report.error || !milestones.detailMs) process.exitCode=1;
} finally {
  if(browser)await browser.close();
  if(server)server.close();
}
