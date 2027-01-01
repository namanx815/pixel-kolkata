import {flightResponse} from './flights.js';
import {roadPoint,allowed,summaries,personal,cleanPost,prune} from './trust.js';
import {shareRoute} from './share.js';
let air,lastPrune=0;
async function airQuality(){
  if(!air||air.expires<Date.now()){
    const response=await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=22.56&longitude=88.38&current=us_aqi,pm2_5&timeformat=unixtime&domains=cams_global',{signal:AbortSignal.timeout(5500)});
    if(!response.ok)return json({error:'Air quality unavailable.'},503);
    const {current}=await response.json();
    if(!Number.isFinite(current?.us_aqi)||!Number.isFinite(current.time)||Math.abs(current.time-Date.now()/1000)>10800)return json({error:'No current estimate.'},503);
    air={current,expires:Date.now()+1800000};
  }
  return json(air.current);
}
// The hosting gateway authenticates visitors before forwarding these requests.
function json(value, status = 200) {
  return Response.json(value, {status, headers: {'cache-control': 'private, no-store'}});
}

async function pseudonym(id) {
  const bytes = new TextEncoder().encode('pixel-kolkata:' + id);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2,'0')).join('');
}

async function readBody(request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  let text = '';
  const decoder = new TextDecoder();
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    text += decoder.decode(value, {stream:true});
    if (text.length > 4096) {
      await reader.cancel();
      return null;
    }
  }
  try { return JSON.parse(text + decoder.decode()); } catch { return null; }
}

const weatherURL = 'https://api.open-meteo.com/v1/forecast?latitude=22.56&longitude=88.38&current=temperature_2m,weather_code,wind_speed_10m,is_day,precipitation,cloud_cover&daily=sunrise,sunset&timezone=Asia%2FKolkata&forecast_days=1&timeformat=unixtime';
let forecast;
const airportURL='https://aviationweather.gov/api/data/metar?ids=VECC&format=json';
async function currentWeather() {
  try {
    const response=await fetch(weatherURL,{signal:AbortSignal.timeout(4800)});
    if (response.ok) {
      const body=await response.json();
      if(Number.isFinite(body.current?.temperature_2m) && Math.abs(Date.now()/1000-body.current.time)<7200) return body;
    }
  } catch {}
  const response=await fetch(airportURL,{
    headers:{'User-Agent':'PixelKolkataWeather/1.0 (https://pixel-kolkata.inquisitiveash16384.chatgpt.site)'},
    signal:AbortSignal.timeout(4000)
  });
  if(!response.ok) return null;
  const [obs]=await response.json();
  if(obs?.icaoId!=='VECC'|| !Number.isFinite(obs.temp)|| !Number.isFinite(obs.obsTime) ||
     Math.abs(Date.now()/1000-obs.obsTime)>7200)return null;
  const wx=obs.wxString||'';
  const haze=/HZ|FU|DU/.test(wx);
  const code=wx.includes('TS')?95:wx.includes('RA')?63:wx.includes('DZ')?53:
    /FG|BR/.test(wx)||haze?45:obs.cover==='OVC'?3:/BKN|SCT|FEW/.test(obs.cover)?2:0;
  return {station:'VECC',haze,current:{
    temperature_2m:obs.temp,time:obs.obsTime,weather_code:code,
    wind_speed_10m:Number.isFinite(obs.wspd)?obs.wspd*1.852:null
  }};
}
async function weather() {
  if (!forecast || forecast.time < Date.now()-600000) {
    const body=await currentWeather();
    if(!body)return json({error:'No recent weather reading'},503);
    forecast={time:Date.now(), body};
  }
  return Response.json(forecast.body,{headers:{'cache-control':'public, max-age=300'}});
}

const validId = value => typeof value==='string' && /^[a-f0-9-]{36}$/i.test(value);

async function api(request, db, url) {
  const path=url.pathname;
  const method=request.method;
  const account=request.headers.get('oai-authenticated-user-id');
  const token=request.headers.get('X-Pixel-Visitor');
  const signedIn=account||(token&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token)?'guest:'+token:'');
  if(path==='/api/air'&&method==='GET')return airQuality();
  if (path==='/api/weather' && method==='GET') return weather();
  if (method!=='GET' && request.headers.get('sec-fetch-site')==='cross-site') {
    return json({error:'Open this map before making changes.'},403);
  }
  const now=Date.now();
  if(path==='/api/visit' && method==='POST') {
    const input=await readBody(request);
    if(!signedIn && !validId(input?.device))return json({error:'Missing visitor ID'},400);
    const key=await pseudonym(signedIn || 'device:'+input.device);
    const [,stats]=await db.batch([
      db.prepare('INSERT INTO visitors (visitor,last_seen) VALUES(?,?) ON CONFLICT(visitor) DO UPDATE SET last_seen=max(excluded.last_seen, visitors.last_seen)').bind(key,now),
      db.prepare('SELECT COUNT(*) AS total, (SELECT COUNT(*) FROM visitors WHERE last_seen>?) AS online FROM visitors').bind(now-90000)
    ]);
    return json({...stats.results[0],canPost:!!signedIn});
  }
  const author=signedIn ? await pseudonym(signedIn) : '';
  if(path.startsWith('/api/view/')||path.startsWith('/api/preview/'))return shareRoute(request,url,db,now);
  async function accept(scope,max,ms){
    if(!author||!await allowed(db,author,scope,max,now,ms))return false;
    const ip=request.headers.get('cf-connecting-ip');
    if(!ip)return true;
    const bucket=await pseudonym('rate:'+Math.floor(now/86400000)+':'+ip);
    return allowed(db,bucket,'network-'+scope,Math.max(12,max*5),now,ms);
  }
  const slow=()=>json({error:'Too many submissions. Please wait before trying again.'},429);
  if(path==='/api/share'&&method==='POST'){
    if(!await accept('share',12,3600000))return slow();
    return shareRoute(request,url,db,now);
  }
  if(path==='/api/feedback' && method==='POST'){
    const body=await readBody(request);
    if(!author||!body||typeof body.note!=='string'||!body.note.trim()||body.note.length>450||
       ![body.x,body.y].every(v=>Number.isInteger(v)&&Math.abs(v)<=12000))return json({error:'Enter a location and a short description.'},400);
    const result=await db.prepare('INSERT INTO feedback (author,x,y,note,created) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM feedback WHERE author=? AND created>?)<8')
      .bind(author,body.x,body.y,body.note.trim(),now,author,now-3600000).run();
    return result.meta.changes?json({ok:true},201):json({error:'Please wait before reporting another spot.'},429);
  }
  if(path==='/api/traffic'){
    const since=now-30*60*1000;
    if(method==='GET')return json(await summaries(db,author,since));
    if(!author)return json({error:'A guest browser ID is required.'},401);
    if(method==='DELETE'){
      await db.prepare('DELETE FROM traffic WHERE author=?').bind(author).run();
      return json({ok:true});
    }
    if(method!=='POST')return json({error:'Unsupported method'},405);
    const report=await readBody(request);
    if(!['Slow traffic','Standstill','Road closed','Moving freely'].includes(report?.condition) ||
      ![report.x,report.y].every(v=>Number.isInteger(v)&&Math.abs(v)<=12000)){
      return json({error:'Invalid road condition or location.'},400);
    }
    if(!await roadPoint(report.x,report.y))return json({error:'Choose a mapped road inside Greater Kolkata.'},400);
    if(!await accept('road',2,600000))return slow();
    await db.batch([
      db.prepare('DELETE FROM traffic WHERE created<=?').bind(since),
      db.prepare('INSERT OR REPLACE INTO traffic(author,condition,x,y,created) VALUES(?,?,?,?,?)')
        .bind(author,report.condition,report.x,report.y,now)
    ]);
    return json({ok:true},201);
  }
  if(path==='/api/memories/report'&&method==='POST'){
    const body=await readBody(request);
    if(!author||!validId(body?.id))return json({error:'Invalid report.'},400);
    if(!await accept('flag',5,3600000))return slow();
    await db.prepare('INSERT OR IGNORE INTO memory_flags(memory_id,reporter,created) SELECT id,?,? FROM memories WHERE id=? AND author<>?')
      .bind(author,now,body.id,author).run();
    return json({ok:true});
  }
  if(path!=='/api/memories')return json({error:'Unknown route'},404);
  if(method==='GET'){
    const before=Number(url.searchParams.get('before') || Number.MAX_SAFE_INTEGER);
    const key=url.searchParams.get('id') || '';
    if(!Number.isSafeInteger(before) || (key && !validId(key)))return json({error:'Invalid page'},400);
    const result=await db.prepare(
      `SELECT id,place,message,x,y,created,mine,flagged FROM (
         SELECT id,place,message,x,y,created,author=? AS mine,
           EXISTS(SELECT 1 FROM memory_flags WHERE memory_id=memories.id) AS flagged
         FROM memories WHERE (created,id)<(?,?)
       ) WHERE mine=1 OR flagged=0 ORDER BY created DESC,id DESC LIMIT 101`
    ).bind(author,before,key).all();
    const items=result.results.slice(0,100).map(cleanPost);
    return json({items,more:result.results.length>100,canPost:!!author});
  }
  if(!author)return json({error:'Enable guest storage to add a memory.'},401);
  const body=await readBody(request);
  if(!validId(body?.id))return json({error:'Invalid memory ID.'},400);
  if(method==='DELETE'){
    await db.prepare('DELETE FROM memories WHERE id=? AND author=?').bind(body.id,author).run();
    return json({ok:true});
  }
  if(method!=='POST')return json({error:'Unsupported method'},405);
  const {x,y,id}=body;
  const clean=v=>typeof v==='string'?v.trim():'';
  const message=clean(body.message), place=clean(body.place);
  if(!message||!place||message.length>360||place.length>80||
     ![x,y].every(v=>Number.isInteger(v)&&Math.abs(v)<=12000)){
    return json({error:'Check your pin, place name and memory.'},400);
  }
  if(personal(place+' '+message))return json({error:'Remove phone numbers, addresses, handles and links before posting.'},400);
  if(!await accept('memory',6,600000))return slow();
  const result=await db.prepare('INSERT INTO memories(id,author,message,place,x,y,created) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM memories WHERE author=? AND created>?)<6 ON CONFLICT(id) DO NOTHING')
    .bind(id,author,message,place,x,y,now,author,now-600000).run();
  if(!result.meta.changes&&!(await db.prepare('SELECT id FROM memories WHERE id=? AND author=?').bind(id,author).first()))return json({error:'Please wait before adding another memory.'},429);
  return json({ok:true},201);
}

export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/')) {
      if(env.ASSETS)return env.ASSETS.fetch(request);
      return new Response('Not found',{status:404});
    }
    if(url.pathname==='/api/flights'){
      if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
      return flightResponse(env);
    }
    if(ctx?.waitUntil&&Date.now()-lastPrune>3600000){
      lastPrune=Date.now();ctx.waitUntil(prune(env.DB,lastPrune).catch(()=>{lastPrune=0}));
    }
    try {return await api(request,env.DB,url);}
    catch(error) {
      console.error(url.pathname, error.name, error.message);
      return json({error:'Could not reach this service. Please try again.'},503);
    }
  }
};
