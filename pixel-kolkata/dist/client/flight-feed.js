// Observed positions only. Keep regional overflights in the list even when they
// lie outside the illustrated map. A missing signal never becomes a demo jet.
export const feed={simulated:false, mapped:[]};
const $=id=>document.getElementById(id);
const lifetime=90000;
let active=false,bn=false,reading,request,timer,expires,next=0,error='';
const tr=(en,local)=>bn?local:en;
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',timeStyle:'medium',hour12:false});

function locate(track){
  const x=(track.lon-88.38)*102840,y=(22.56-track.lat)*110740;
  if(Math.abs(x)>12000||y>12000||y<(x>4450&&x<8800?-13900:-12000))return [];
  return [{...track,x,y}];
}

function update(){
  clearTimeout(expires);
  const now=Date.now(),live=!feed.simulated;
  const valid=reading&&now-reading.time<=lifetime;
  const tracks=valid?reading.tracks.filter(t=>now-t.observed<=lifetime):[];
  feed.mapped=active&&live?tracks.flatMap(locate):[];
  if(!active)return;
  $('liveFlights').setAttribute('aria-pressed',String(live));
  $('simFlights').setAttribute('aria-pressed',String(!live));
  $('flightSummary').hidden=!live;
  $('simCaption').hidden=live;
  if(!live){
    $('flightSummary').setAttribute('aria-expanded','false');
    $('flightBoard').hidden=true;
    return;
  }
  if(valid){
    const earliest=tracks.reduce((time,t)=>Math.min(time,t.observed),reading.time);
    expires=setTimeout(update,Math.max(1,earliest+lifetime+1-now));
  }
  const status=error==='quota'?tr('Rate limited','সীমা শেষ'):error?tr('Unavailable','তথ্য নেই'):
    !valid?tr('Checking…','খোঁজ চলছে…'):tracks.length?tr(tracks.length+' nearby','কাছাকাছি '+tracks.length):tr('No signals','সংকেত নেই');
  $('flightCount').textContent=status;
  $('flightUpdated').textContent=valid?clock.format(reading.time)+' IST':tr('CCU airspace','কলকাতার আকাশ');
  $('flightCoverage').textContent=error?
    tr('Feed paused. Retrying automatically.','তথ্য আসছে না। আবার চেষ্টা করা হবে।'):
    !valid?tr('Waiting for signals…','সংকেতের অপেক্ষায়…'):
    tr(feed.mapped.length+' on the city map. Includes overflights. Ground coverage varies.',
       'মানচিত্রে '+feed.mapped.length+'টি। উপর দিয়ে যাওয়া বিমানও আছে। মাটির সংকেত সীমিত।');
  const list=document.createDocumentFragment();
  for(const t of tracks){
    const row=document.createElement('li');
    const direction=tr(['N','NE','E','SE','S','SW','W','NW'],['উ','উপূ','পূ','দপূ','দ','দপ','প','উপ'])[Math.round(t.bearing/45)%8];
    const altitude=t.ground?tr('Ground','মাটিতে'):t.feet==null?'—':t.feet.toLocaleString('en-US')+' ft';
    for(const value of [t.callsign||'—',t.nm+' NM '+direction,altitude]){
      const cell=document.createElement('span');cell.textContent=value;row.append(cell);
    }
    list.append(row);
  }
  $('flightRows').replaceChildren(list);
}

async function poll(){
  clearTimeout(timer);
  if(!active||feed.simulated||document.hidden||request)return;
  if(next>Date.now()){timer=setTimeout(poll,next-Date.now());return}
  const current=request=new AbortController();
  const timeout=setTimeout(()=>current.abort(),11000);
  try{
    const response=await fetch('/api/flights',{credentials:'omit',cache:'no-store',signal:current.signal});
    const result=await response.json();
    if(current!==request)return;
    next=Date.now()+1000*Math.max(1,Math.min(86400,Number(result.retry)||60));
    if(!response.ok){
      error=response.status===429?'quota':'unavailable';
    }else{
      if(result.source!=='ADSB.lol'||!Number.isFinite(result.time)||!Array.isArray(result.tracks)||
        Date.now()-result.time>lifetime||result.time>Date.now()+15000)throw Error('Invalid snapshot');
      error='';reading=result;
    }
  }catch{
    if(current!==request)return;
    error='unavailable';next=Date.now()+60000;
  }finally{
    clearTimeout(timeout);
    if(current===request){
      request=null;
      update();poll();
    }
  }
}

export function setFlights(enabled,simulated=feed.simulated){
  active=enabled;
  feed.simulated=enabled&&simulated;
  if(!active||feed.simulated||document.hidden){
    clearTimeout(timer);
    request?.abort();request=null;
    $('flightBoard').hidden=true;
    $('flightSummary').setAttribute('aria-expanded','false');
  }
  update();poll();
}
export function flightLanguage(bengali){
  bn=bengali;
  $('liveFlights').textContent=tr('Live','লাইভ');
  $('simFlights').textContent=tr('Simulated','কাল্পনিক');
  $('simCaption').textContent=tr('Fictional flights','কাল্পনিক উড়ান');
  $('flightRadius').textContent=tr('Within 100 NM of CCU','CCU থেকে ১০০ নটিক্যাল মাইল');
  $('airClose').title=tr('Close flights','উড়ান বন্ধ করুন');
  $('airClose').setAttribute('aria-label',$('airClose').title);
  $('airPanel').setAttribute('aria-label',tr('Kolkata Airport flights','কলকাতা বিমানবন্দরের উড়ান'));
  update();
}
export function initFlights(changed){
  $('flightSummary').onclick=()=>{
    const board=$('flightBoard');
    board.hidden=!board.hidden;
    $('flightSummary').setAttribute('aria-expanded',String(!board.hidden));
  };
  for(const simulated of [true,false]){
    $(simulated?'simFlights':'liveFlights').onclick=()=>{
      if(simulated===feed.simulated)return;
      setFlights(true,simulated);changed();
    };
  }
  $('airPanel').addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!$('flightBoard').hidden){
      $('flightSummary').click();$('flightSummary').focus();event.stopPropagation();
    }
  });
  document.addEventListener('visibilitychange',()=>setFlights(active));
}
