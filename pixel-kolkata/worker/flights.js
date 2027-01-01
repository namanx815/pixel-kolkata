// Public observations only. No viewer coordinates, cookies or credentials are
// forwarded. Only request the fixed region when the airport layer is open.
const centre = [22.6547,88.4467];
const radiusNM = 100;
const endpoint = 'https://api.adsb.lol/v2/point/'+centre.join('/')+'/'+radiusNM;
const refreshMs = 45000;
const maxAgeMs = 90000;
let recent, pending;

function number(x,lo,hi){
  return Number.isFinite(x)&&x>=lo&&x<=hi;
}
export function observations(body,now){
  if(!Array.isArray(body?.ac)||!Number.isFinite(body?.now))throw Error('Invalid aircraft snapshot');
  const time=Math.round(body.now<1e11?body.now*1000:body.now);
  if(time>now+15000||time<now-maxAgeMs)throw Error('Expired aircraft snapshot');
  const tracks=[];
  const used=new Set();
  for(const a of body.ac){
    if(!a||!number(a.lat,-90,90)||!number(a.lon,-180,180)||!number(a.seen_pos,0,90))continue;
    const observed=time-Math.round(a.seen_pos*1000);
    if(now-observed>maxAgeMs)continue;
    const lat=+a.lat.toFixed(5),lon=+a.lon.toFixed(5);
    const north=(lat-centre[0])*60;
    const east=(lon-centre[1])*60*Math.cos((lat+centre[0])*Math.PI/360);
    const nm=Math.hypot(north,east);
    if(nm>radiusNM+.2)continue;
    const id=typeof a.hex==='string'?a.hex:lat+','+lon;
    if(used.has(id))continue;
    used.add(id);
    const callsign=typeof a.flight==='string'?a.flight.trim().toUpperCase():'';
    const ground=a.alt_baro==='ground';
    const track=number(a.track,0,360)?a.track:number(a.true_heading,0,360)?a.true_heading:null;
    tracks.push({lat,lon,observed,ground,track,
      callsign:/^[A-Z0-9-]{2,8}$/.test(callsign)?callsign:'',
      feet:ground?0:number(a.alt_baro,-1000,65000)?Math.round(a.alt_baro):null,
      nm:+nm.toFixed(1),bearing:Math.round(Math.atan2(east,north)*180/Math.PI+360)%360});
  }
  tracks.sort((a,b)=>a.nm-b.nm);
  return {source:'ADSB.lol',radiusNM,time,tracks:tracks.slice(0,250)};
}

async function load(key,fetcher){
  const headers={accept:'application/json'};
  if(key)headers['x-api-key']=key;
  try{
    const response=await fetcher(endpoint,{headers,signal:AbortSignal.timeout(8000),redirect:'error'});
    if(response.status===429){
      const raw=response.headers.get('retry-after');
      const seconds=Number(raw)||(Date.parse(raw)-Date.now())/1000||900;
      return {status:429,body:{error:'quota'},until:Date.now()+Math.min(86400,Math.max(60,seconds))*1000};
    }
    if(!response.ok)throw Error('Flight service unavailable');
    const body=observations(await response.json(),Date.now());
    return {body,status:200,until:Date.now()+refreshMs};
  }catch{
    return {status:503,body:{error:'unavailable'},until:Date.now()+60000};
  }
}

export async function flightResponse(env={},fetcher=fetch){
  if(!recent||recent.until<=Date.now()){
    pending??=load(env.ADSB_LOL_API_KEY,fetcher).finally(()=>{pending=undefined});
    recent=await pending;
  }
  const now=Date.now(),seconds=Math.max(1,Math.ceil((recent.until-now)/1000));
  const {status,body}=recent;
  const headers={'cache-control':'no-store'};
  if(status!==200)headers['retry-after']=String(seconds);
  if(status===200&&now-body.time>maxAgeMs)return Response.json({error:'expired',retry:seconds},{status:503,headers});
  const tracks=body.tracks?.filter(t=>now-t.observed<=maxAgeMs);
  return Response.json({...body,tracks,retry:seconds},{status,headers});
}
