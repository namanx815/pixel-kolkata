import {drawAir} from './air-traffic.js';
import {clockDial} from './street-sculpture.js';
import {car, project, unproject} from './city.js';
import {icon} from './ui.js';
import {drawTrains} from './metro.js';
import {bridgeTraffic} from './crossings.js';

const $ = selector => document.querySelector(selector);
const time = new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const uuid = () => crypto.randomUUID();
export let visitor=uuid();
try{
  visitor=localStorage.getItem('pixel-guest')||visitor;
  localStorage.setItem('pixel-guest',visitor);
}catch{}
async function request(url, method='GET', body) {
  const response = await fetch('/api/'+url,{
    method,signal:AbortSignal.timeout(10000),
    headers:{'X-Pixel-Visitor':visitor,...(body?{'Content-Type':'application/json'}:{})},
    body:body ? JSON.stringify(body) : undefined
  });
  const payload=await response.json().catch(()=>{throw Error('Service unavailable. Try again when connected.')});
  if(!response.ok)throw new Error(payload.error || 'Request failed');
  return payload;
}

function countVisitors(){
  let device=uuid();
  try{
    device=localStorage.getItem('kolkata-device')||device;
    localStorage.setItem('kolkata-device',device);
  }catch{}
  const badge=$('#presence');
  async function update(){
    if(document.hidden)return;
    try{
      const {online,total}=await request('visit','POST',{device});
      badge.textContent=online+' here now · '+total.toLocaleString('en-IN')+(total===1?' visitor':' visitors');
      badge.hidden=false;
      badge.title='Distinct visitors since launch · Active within 90 seconds';
    }catch{badge.hidden=true;}
  }
  update();
  setInterval(update,35000);
  document.addEventListener('visibilitychange',update);
}

// Solar declination and equation of time, used when a station supplies no sunset.
function kolkataLight(now){
  const date=new Date(now*1000);
  const day=(now-Date.UTC(date.getUTCFullYear(),0,1)/1000)/86400;
  const a=2*Math.PI*(day-.5)/365;
  const {sin,cos,acos,tan,PI}=Math;
  const delta=.006918-.399912*cos(a)+.070257*sin(a)-.006758*cos(2*a)+.000907*sin(2*a)-.002697*cos(3*a)+.00148*sin(3*a);
  const correction=229.18*(.000075+.001868*cos(a)-.032077*sin(a)-.014615*cos(2*a)-.040849*sin(2*a));
  const latitude=22.56*PI/180;
  const halfDay=720/PI*acos(cos(90.833*PI/180)/cos(latitude)/cos(delta)-tan(latitude)*tan(delta));
  const afterNoon=((now/60+88.38*4+correction)%1440)-720;
  return {night:Math.abs(afterNoon)>halfDay,dusk:Math.abs(afterNoon-halfDay)<30,
    sunrise:(now-60*(afterNoon+halfDay))*1000,sunset:(now+60*(halfDay-afterNoon))*1000};
}

function weather(){
  const mode=$('#weatherMode');
  const tint=$('#tint');
  let reading,checked=false;
  const state={dark:false,rain:0};
  const descriptions = code => {
    if(code===0)return 'Clear';
    if(code<=2)return 'Partly cloudy';
    if(code===3)return 'Overcast';
    if(code<=48)return 'Fog';
    if(code<=57)return 'Drizzle';
    if(code<70)return 'Rain';
    if(code<80)return 'Snow';
    if(code<95)return 'Showers';
    return 'Thunderstorm';
  };
  function apply(){
    const now=Date.now()/1000;
    const c=reading?.current;
    const fresh=c && Math.abs(now-c.time)<7200;
    const solar=kolkataLight(now);
    const dim=fresh && c.is_day!=null?!c.is_day:solar.night;
    const code=fresh?c.weather_code:0;
    const dusk=fresh&&reading.daily?.sunset?.length?Math.abs(now-reading.daily.sunset[0])<1800:solar.dusk;
    const auto=mode.value==='auto';
    const wet=auto?(code>=51||fresh&&c.precipitation>0):mode.value==='rain';
    const fog=auto?[45,48].includes(code):mode.value==='fog';
    const haze=auto?fresh&&reading.haze:mode.value==='haze';
    const sunset=auto?dusk:mode.value==='sunset';
    const gray=auto?code===3:mode.value==='overcast';
    state.dark=auto?dim&&!sunset:mode.value==='night';
    state.rain=wet?(code>=80?1:.7):0;
    tint.style.background=state.dark?'linear-gradient(#1024519e,#0d214985)':sunset?
      'linear-gradient(#fc914636,#ffbf6138)':haze?'linear-gradient(#ebd39c94,#efdfc236)':fog?'linear-gradient(#e0eeeaba,#dbe4e441)':
      wet?'#21375856':gray?'#45608025':'transparent';
    $('#time').textContent=time.format(new Date()).toLowerCase();
    const temp=fresh?Math.round(c.temperature_2m)+'°':'';
    const desc=fresh?(reading.haze&&code===45?'Haze':descriptions(code)):'Kolkata';
    $('#forecast').textContent=auto?(temp+' '+desc).trim():mode.selectedOptions[0].text+' · preview';
    $('#conditions i').innerHTML=icon(wet?'rain':state.dark?'moon':gray||fog?'cloud':'sun');
    const wind=fresh&&Number.isFinite(c.wind_speed_10m)?' · Wind '+Math.round(c.wind_speed_10m)+' km/h':'';
    const rise=fresh&&reading.daily?.sunrise?.[0]?reading.daily.sunrise[0]*1000:solar.sunrise;
    const set=fresh&&reading.daily?.sunset?.[0]?reading.daily.sunset[0]*1000:solar.sunset;
    $('#wind').textContent=wind?wind.split(' · ')[1]:'';
    $('#sunHours').textContent='Sunrise '+time.format(rise)+'  ·  Sunset '+time.format(set);
    $('#sunDetail').textContent=$('#sunHours').textContent;
    document.documentElement.dataset.light=state.dark?'night':sunset?'dusk':'day';
    $('#tint').dataset.atmosphere=wet?'rain':haze?'haze':fog?'fog':'clear';
    $('#reading').textContent=fresh?
      temp+'C · '+desc+wind+' · '+time.format(c.time*1000)+' IST':
      checked?'Weather is unavailable. Following Kolkata daylight and retrying in 10 minutes.':'Checking current weather…';
    const credit=$('#weatherCredit');
    const airport=fresh&&reading.station==='VECC';
    credit.textContent=airport?'Kolkata airport · Aviation Weather Center':'Weather by Open-Meteo';
    credit.href=airport?'https://aviationweather.gov/data/metar/?id=VECC':'https://open-meteo.com/';
    credit.hidden=!fresh;
  }
  async function update(){
    try{
      reading=await request('weather');
    }catch{
      try{
        const url='https://api.open-meteo.com/v1/forecast?latitude=22.56&longitude=88.38&current=temperature_2m,weather_code,wind_speed_10m,is_day,precipitation,cloud_cover&daily=sunrise,sunset&forecast_days=1&timezone=Asia%2FKolkata&timeformat=unixtime';
        const r=await fetch(url,{signal:AbortSignal.timeout(6500)});
        if(r.ok)reading=await r.json();
      }catch{}
    }
    checked=true;
    apply();
  }
  async function airQuality(){
    try{
      const c=await request('air');
      if(!Number.isFinite(c.us_aqi)||Math.abs(Date.now()/1000-c.time)>10800)throw Error();
      const aqi=Math.round(c.us_aqi);
      $('#airShort').textContent='AQI '+aqi;
      $('#air').textContent='US AQI '+aqi+' · '+(aqi<=50?'Good':aqi<=100?'Moderate':aqi<=150?'Unhealthy for sensitive groups':aqi<=200?'Unhealthy':aqi<=300?'Very unhealthy':'Hazardous')+
        (Number.isFinite(c.pm2_5)?' · PM₂.₅ '+Math.round(c.pm2_5)+' µg/m³':'')+' · Model estimate at '+time.format(c.time*1000)+' IST';
    }catch{$('#airShort').textContent='';$('#air').textContent='Air quality unavailable. Try refreshing.'}
  }
  $('#retryWeather').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;b.textContent='Checking conditions…';
    try{await Promise.all([update(),airQuality()])}finally{b.disabled=false;b.textContent='Refresh weather and air'}
  };
  airQuality();setInterval(airQuality,1800000);
  mode.onchange=apply;
  apply();
  update();
  setInterval(update,600000);
  setInterval(apply,30000);
  return state;
}

import {drawTrams} from './trams.js';
// Simplified OSM arterial paths only. The cached strokes are decorative night
// illumination and never become traffic reports or new routing data.
let paths,loadingPaths,cityGlow;
function streetGlow(c,z,cx,cy,factor){
  if(z>=.31)return;
  if(!paths){
    loadingPaths??=fetch('data/arteries.json').then(r=>r.json()).then(data=>{
      paths=Object.values(data).map(points=>{
        const path=new Path2D();
        let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
        for(const p of points){
          const [x,y]=project(...p);
          path.lineTo(x,y);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        }
        return {path,l,r,t,b};
      });
    }).catch(()=>{paths=[]});
    return;
  }
  const cacheKey=[z,cx,cy,c.canvas.width,c.canvas.height].join('/');
  if(cityGlow?.key!==cacheKey){
    const canvas=document.createElement('canvas');canvas.width=c.canvas.width;canvas.height=c.canvas.height;
    const g=canvas.getContext('2d');
    g.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);g.lineJoin=g.lineCap='round';
    g.beginPath();
    for(const p of [[-12000,-12000],[12000,-12000],[12000,12000],[-12000,12000]])g.lineTo(...project(...p));
    g.closePath();g.clip();
    const visible=new Path2D();
    for(const {path,l,r,t,b} of paths){
      if(r*z+cx<-10||l*z+cx>innerWidth+10||b*z+cy<-10||t*z+cy>innerHeight+10)continue;
      visible.addPath(path);
    }
    g.strokeStyle='#ffb13b36';g.lineWidth=Math.min(25,2.4/z);g.stroke(visible);
    g.strokeStyle='#ffda81ac';g.lineWidth=Math.min(12,.88/z);g.stroke(visible);
    cityGlow={key:cacheKey,canvas};
  }
  c.drawImage(cityGlow.canvas,0,0);
}
function animate(map,state){
  const sky=$('#sky').getContext('2d');
  const vehicles=$('#motion').getContext('2d');
  let last=0;
  function airportFrame(t,z,cx,cy,factor,moving){
    drawAir(sky,t,z,cx,cy,factor,state.dark,$('#flights').getAttribute('aria-pressed')==='true',$('#labels').getAttribute('aria-pressed')==='true',moving);
  }
  function tick(ms){
    requestAnimationFrame(tick);
    if(document.hidden||$('#viewer').open||$('#map').getAttribute('aria-busy')!=='false'||ms-last<15)return;
    last=ms;
    const frame=map.frame();
    if(!frame||!map.view())return;
    const t=motion.matches?0:ms/1000;
    const factor=Math.max(1,innerWidth/1440,innerHeight/1080);
    const width=Math.ceil(innerWidth/factor),height=Math.ceil(innerHeight/factor);
    for(const layer of [sky,vehicles]){
      if(layer.canvas.width!==width||layer.canvas.height!==height){
        layer.canvas.width=width;
        layer.canvas.height=height;
      }
      layer.setTransform(1,0,0,1,0,0);
      layer.clearRect(0,0,width,height);
    }
    if($('#map').getAttribute('aria-busy')==='pan')return;
    const {z}=map.view();
    const [cx,cy]=map.screen(0,0);
    const roadsVisible=$('#traffic').getAttribute('aria-pressed')!=='true';
    if(z>.6&&roadsVisible){
      vehicles.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);
      for(const {x,y,dx,dy,len,size,seed} of frame.vehicles){
        const n=Math.max(1,Math.round(len/(size>10?24:size<6?51:31)));
        for(let i=0;i<n;i++){
          const side=(i+seed)%2===0?1:-1;
          const progress=(i/n+(seed%583)/583+t*(size<6?2.4:4+seed%6)/len)%1;
          const pos=side===1?progress:1-progress;
          const a=x+dx*pos-dy/len*side*size*.17;
          const b=y+dy*pos+dx/len*side*size*.17;
          const px=a*z+cx,py=b*z+cy;
          if(px<-20||py<-20||px>innerWidth+20||py>innerHeight+20)continue;
          car(vehicles,a,b,Math.atan2(side*dy/.5,side*dx),seed+i,size);
          if(state.dark) {
            vehicles.fillStyle='#fff1a7';
            vehicles.fillRect(a+dx/len*side*3,b,1.15,.75);
          }
        }
      }
    }
    if(roadsVisible&&z>.6)drawTrams(vehicles,t,z,cx,cy,factor);
    if(frame.roads){
      vehicles.setTransform(1,0,0,1,0,0);
      vehicles.globalCompositeOperation='destination-in';
      vehicles.drawImage(frame.roads,0,0,width,height);
      vehicles.globalCompositeOperation='source-over';
    }
    // Reuse the clear weather surface for isolated passes. Masking a train
    // must never erase moving traffic below the viaduct.
    function composite(mask){
      sky.setTransform(1,0,0,1,0,0);
      sky.globalCompositeOperation='destination-in';
      sky.drawImage(mask,0,0,width,height);
      sky.globalCompositeOperation='source-over';
      vehicles.drawImage(sky.canvas,0,0);
      sky.clearRect(0,0,width,height);
    }
    if(roadsVisible&&frame.decks&&z>.55){
      bridgeTraffic(sky,frame.deckIds,t,z,cx,cy,factor,state.dark);
      composite(frame.decks);
    }
    const drawn=drawTrains(z>.55?sky:vehicles,t,z,cx,cy,factor,map.selected(),motion.matches,vehicles);
    if(drawn&&z>.55){
      if(frame.rail)composite(frame.rail);
      else sky.clearRect(0,0,width,height);
    }
    if(state.dark){
      streetGlow(sky,z,cx,cy,factor);
      sky.fillStyle='#ffda8b';
      for(const [x,y,pole] of frame.lights){
        const px=(x*z+cx)/factor,py=(y*z+cy)/factor;
        if(px<0||py<0||px>width||py>height)continue;
        if(pole){
          const radius=Math.min(28,4+z*2.7);
          const glow=sky.createRadialGradient(px,py,0,px,py,radius);
          glow.addColorStop(0,'#ffcf61b0');glow.addColorStop(1,'#ffb64e00');
          sky.globalAlpha=.98;sky.fillStyle=glow;
          sky.fillRect(px-radius,py-radius,radius*2,radius*2);sky.fillStyle='#ffda8b';
        }
        sky.globalAlpha=.22;sky.fillRect(px-2,py-2,6,6);
        sky.globalAlpha=.92;sky.fillRect(px,py,2,2);
      }
      sky.globalAlpha=1;
    }
    const clock=map.clock;
    if(clock&&z>=1.5){
      const [px,py]=map.screen(...project(clock.x,clock.y));
      if(px>-9*z&&px<innerWidth+9*z&&py>0&&py-42*z<innerHeight){
        sky.save();sky.setTransform(z/factor,0,0,z/factor,px/factor,py/factor);
        if(state.dark){
          const halo=sky.createRadialGradient(-.58,-26.2,.7,-.58,-26.2,5.4);
          halo.addColorStop(0,'#ffbd51cf');halo.addColorStop(1,'#ffbe5500');
          sky.fillStyle=halo;sky.fillRect(-6,-32,12,12);
        }
        clockDial(sky,state.dark,(Math.floor(Date.now()/60000)+330)%720);sky.restore();
      }
    }
    airportFrame(t,z,cx,cy,factor,false);
    if(state.rain){
      sky.strokeStyle='#daeeff99';
      sky.lineWidth=1/factor;
      sky.beginPath();
      for(let i=0;i<innerWidth*innerHeight/720*state.rain;i++){
        const y=(i*79.3+t*(175+i%31*4))%(innerHeight+20);
        const x=(i*37.22-y*.19+innerWidth)%innerWidth;
        sky.moveTo(x/factor,y/factor);sky.lineTo((x-1.6)/factor,(y+6+i%5)/factor);
      }
      sky.stroke();
    }
  }
  requestAnimationFrame(tick);
  // Keep map-space airfield detail in sync even without a current road mask.
  // The camera paint drives this work, so it never runs twice per frame.
  return function duringMove(){
    if($('#map').getAttribute('aria-busy')==='false'||!map.view())return;
    const factor=Math.max(1,innerWidth/1440,innerHeight/1080);
    const width=Math.ceil(innerWidth/factor),height=Math.ceil(innerHeight/factor);
    if(sky.canvas.width!==width||sky.canvas.height!==height){
      sky.canvas.width=width;sky.canvas.height=height;
    }
    sky.resetTransform();sky.clearRect(0,0,width,height);
    airportFrame(motion.matches?0:performance.now()/1000,map.view().z,...map.screen(0,0),factor,true);
  };
}

function setupModels(map){
  const modal=$('#viewer'), container=$('#scene'), note=$('#modelNote');
  let viewer,sequence=0;
  async function openModel(name){
    const id=++sequence;
    if(!modal.open)modal.showModal();
    document.querySelectorAll('[data-model]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.model===name)));
    const progress=$('#modelProgress'),retry=$('#modelRetry');
    progress.hidden=false;progress.value=3;retry.hidden=true;
    retry.onclick=()=>openModel(name);
    note.textContent='Loading 3D model…';
    $('#modelActions').hidden=true;
    try{
      if(!viewer){
        const gl=document.createElement('canvas').getContext('webgl2');
        if(!gl)throw Error('WebGL unavailable');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      const {createViewer}=await import('./viewer.bundle.js');
      if(id!==sequence)return;
      if(!viewer){container.replaceChildren();viewer=createViewer(container)}
      progress.value=12;
      await viewer.show(name,value=>{if(id===sequence)progress.value=value},map.selected()?.id==='r5408972');
      if(id!==sequence)return;
      progress.hidden=true;
      note.textContent='Drag to orbit · Scroll or pinch to zoom';
      $('#modelActions').hidden=false;
    }catch(error){
      if(id!==sequence)return;
      const image=new Image();
      image.alt=name==='victoria'?'Victoria Memorial':'B.B.D. Bagh';
      image.src='models/'+name+'-3d.png';
      container.replaceChildren(image);
      viewer=null;
      progress.hidden=true;retry.hidden=false;
      note.textContent=(error.message==='WebGL unavailable'?'WebGL 2 is unavailable.':'The 3D model could not load.')+' Showing a static render.';
      image.onerror=()=>{note.textContent='The 3D view and render are unavailable. Please retry.'};
    }
  }
  $('#modelButton').onclick=()=>openModel(['r5408972','w52097620'].includes(map.selected()?.id)?'bbd-bagh':'victoria');
  $('#exitModel').onclick=()=>modal.close();
  $('#modelLight').onclick=()=>viewer?.toggleLight();
  for(const button of document.querySelectorAll('[data-model]'))button.onclick=()=>openModel(button.dataset.model);
  $('#resetModel').onclick=()=>viewer?.reset();
  $('#closer').onclick=()=>viewer?.zoom(1.35);
  $('#farther').onclick=()=>viewer?.zoom(1/1.35);
}

export function installLive(map){
  const pins=$('#pins'), composer=$('#composer'), posts=$('#posts'), feed=$('#feed');
  let entries=[],loading=false,draft=null,picking=false,trafficPoint='';
  countVisitors();
  const duringMove=animate(map,weather());
  setupModels(map);

  function paint(){
    duringMove();
    for(const pin of document.querySelectorAll('#pins button,#roadPins button')){
      const [x,y]=map.screen(...project(+pin.dataset.x,+pin.dataset.y));
      pin.style.left=x+'px';pin.style.top=y+'px';
    }
  }
  let reportSpot,reportVersion=0;
  async function loadTraffic(){
    const id=++reportVersion;
    const reports=$('#reports'), markers=$('#roadPins');
    try{
      const {items,canPost,own}=await request('traffic');
      $('#withdraw').hidden=!own;
      if(id!==reportVersion)return;
      $('#addReport').disabled=!canPost;
      reports.replaceChildren();
      markers.replaceChildren();
      if(!items.length)reports.innerHTML='<p>No road has enough matching reports yet.</p>';
      for(const item of items) {
        const line=document.createElement('div');
        line.className='bar';
        const jump=document.createElement('button');
        jump.textContent=item.condition;
        jump.onclick=()=>{
          map.go({x:item.x,y:item.y,z:1.45,name:item.condition,custom:true});
          if(innerWidth<680)close();
        };
        const age=document.createElement('small');
        age.textContent=item.votes+' reports · '+time.format(item.created);
        line.append(jump,age);
        reports.append(line);
        const pin=jump.cloneNode(true);
        pin.dataset.x=item.x;
        pin.dataset.y=item.y;
        pin.className=item.condition==='Moving freely'?'clear':item.condition==='Slow traffic'?'slow':'';
        pin.onclick=jump.onclick;
        markers.append(pin);
      }
      paint();
    }catch{reports.innerHTML='<p>Community reports are temporarily unavailable.</p>';markers.replaceChildren();}
  }
  setInterval(()=>{if(!document.hidden&&!$('#trafficBox').hidden)loadTraffic();},30000);
  $('#withdraw').onclick=async()=>{
    try{await request('traffic','DELETE');map.notify('Report withdrawn');loadTraffic()}
    catch{map.notify('Could not withdraw this report.')}
  };
  $('#addReport').onclick=()=>{
    picking='traffic';
    $('#trafficBox').hidden=true;
    $('#roadPins').hidden=true;
    $('#pick').firstChild.textContent='Tap a road to report traffic ';
    $('#pick').hidden=false;
    $('#map').classList.add('picking');
  };
  $('#reportForm').onclose=()=>{
    $('#trafficBox').hidden=false;
    $('#roadPins').hidden=false;
    loadTraffic();
  };
  const options=[...document.querySelectorAll('#choices button')];
  const send=$('#sendRoad');
  for(const choice of options)choice.onclick=()=>{
    options.forEach(b=>b.setAttribute('aria-pressed',String(b===choice)));
    send.disabled=false;
  };
  send.onclick=async()=>{
    send.disabled=true;
    const condition=options.find(b=>b.getAttribute('aria-pressed')==='true')?.textContent;
    options.forEach(b=>b.disabled=true);
    try{
      await request('traffic','POST',{...reportSpot,condition});
      $('#reportForm').close();
      map.notify('Report received. It expires in 30 minutes.');
    }catch(error){$('#roadError').textContent=error.message;send.disabled=false}
    finally{options.forEach(b=>b.disabled=false)}
  };
  function recenter(){
    if($('#trafficBox').hidden||!map.view())return;
    const {u,v,z}=map.view();
    const [x,y]=unproject(u,v);
    const lat=(22.56-y/110740).toFixed(5),lon=(88.38+x/102840).toFixed(5);
    const zoom=Math.round(Math.max(11,Math.min(16,14+Math.log2(z))));
    const point=new URLSearchParams({lat,lon,zoom});
    if(point.toString()===trafficPoint)return;
    trafficPoint=point.toString();
    $('#trafficLink').href='https://waze.com/ul?ll='+lat+','+lon+'&z='+zoom+'&utm_source=pixel_kolkata';
  }

  function stopPicking(){
    picking=false;
    $('#pick').hidden=true;
    $('#map').classList.remove('picking');
  }
  function close(){
    stopPicking();
    for(const button of ['#traffic','#memories'])$(button).setAttribute('aria-pressed','false');
    $('#conditions').setAttribute('aria-expanded','false');
    for(const popup of document.querySelectorAll('.popup'))popup.hidden=true;
    pins.hidden=true;
    $('#roadPins').hidden=true;
    queueMicrotask(map.remember);
    trafficPoint='';
  }
  function open(button,panel){
    const show=$(panel).hidden;
    close();
    if(!show)return;
    $(panel).hidden=false;
    $(button).setAttribute(button==='#conditions'?'aria-expanded':'aria-pressed','true');
    if(panel==='#trafficBox'){
      const layer=$('#motion'),context=layer.getContext('2d');
      context.resetTransform();context.clearRect(0,0,layer.width,layer.height);
      $('#roadPins').hidden=false;
      $('#reports').textContent='Checking road reports…';
      loadTraffic();recenter();
    }
    if(panel==='#memoryBox'){
      pins.hidden=false;
      if(!draft)load();
    }
  }
  $('#weatherMode').addEventListener('change',map.remember);
  function restore(parts){
    const mode=$('#weatherMode'),filter=parts.find(k=>k.startsWith('wx-'))?.slice(3);
    mode.value=[...mode.options].some(o=>o.value===filter)?filter:'auto';mode.onchange();
    close();
    if(parts.includes('traffic'))open('#traffic','#trafficBox');
    if(parts.includes('memories'))open('#memories','#memoryBox');
  }
  $('#conditions').onclick=()=>open('#conditions','#weatherBox');
  $('#memories').onclick=()=>open('#memories','#memoryBox');
  $('#traffic').onclick=()=>open('#traffic','#trafficBox');
  $('#syncTraffic').onclick=()=>{trafficPoint='';recenter();map.notify('Waze link updated for the current map centre')};
  $('#trafficLink').addEventListener('click',recenter);
  document.querySelectorAll('.shut').forEach(button=>button.onclick=close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#viewer').open)close();});

  function render(){
    posts.replaceChildren();
    pins.replaceChildren();
    if(!entries.length)posts.innerHTML='<p>No memories yet. Pick a spot and share the first one.</p>';
    for(const item of entries){
      const article=document.createElement('article');
      const title=document.createElement('button');
      title.textContent=item.place;
      title.onclick=()=>map.go({name:item.place,x:item.x,y:item.y,z:2.3,custom:true});
      const message=document.createElement('p');
      message.textContent=item.message;
      const footer=document.createElement('div');
      footer.className='bar';
      const date=document.createElement('small');
      date.textContent=(item.mine?'You · ':'')+new Date(item.created).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
      footer.append(date);
      if(item.mine){
        const remove=document.createElement('button');
        remove.className='remove';
        remove.textContent='Delete';
        remove.onclick=async()=>{
          if(!confirm('Delete this memory from the map?'))return;
          remove.disabled=true;
          try{
            await request('memories','DELETE',{id:item.id});
            entries=entries.filter(entry=>entry.id!==item.id);
            render();
          }catch{remove.disabled=false;map.notify('Could not delete. Please try again.');}
        };
        footer.append(remove);
      }else{
        const flag=document.createElement('button');flag.textContent='Report';
        flag.onclick=async()=>{
          if(!confirm('Hide this memory and send it for review?'))return;
          flag.disabled=true;
          try{
            await request('memories/report','POST',{id:item.id});
            entries=entries.filter(entry=>entry.id!==item.id);render();
            map.notify('Thank you. This memory is hidden for review.');
          }catch(err){flag.disabled=false;map.notify(err.message)}
        };
        footer.append(flag);
      }
      article.append(title,message,footer);
      posts.append(article);
      if(item.flagged)continue;
      const pin=document.createElement('button');
      pin.title=item.place;
      pin.setAttribute('aria-label','Read memory at '+item.place);
      pin.innerHTML=icon('heart');
      pin.dataset.x=item.x;pin.dataset.y=item.y;
      pin.onclick=()=>{
        article.scrollIntoView({block:'nearest'});
        title.focus({preventScroll:true});
      };
      pins.append(pin);
    }
    paint();
  }
  let version=0;
  async function load(append=false,quiet=false){
    if(loading&&quiet)return;
    const id=++version;
    loading=true;
    const last=entries.at(-1);
    if(!entries.length)posts.innerHTML='<p>Loading memories…</p>';
    try{
      const route=append&&last?'memories?before='+last.created+'&id='+last.id:'memories';
      const payload=await request(route);
      if(version!==id)return;
      const next=append?[...entries,...payload.items]:payload.items;
      $('#older').hidden=!payload.more;
      $('#addMemory').disabled=!payload.canPost;
      $('#addMemory').title=payload.canPost?'':'Posting is unavailable in this browser';
      if(quiet && entries.length && entries.map(m=>m.id+':'+m.flagged).join()===next.map(m=>m.id+':'+m.flagged).join())return;
      entries=next;
      render();
    }catch{
      if(!entries.length)posts.innerHTML='<p>Memories could not load. Reopen to retry.</p>';
    }finally{if(id===version)loading=false;}
  }
  setInterval(()=>{
    if(!document.hidden&&!$('#memoryBox').hidden&&!draft&&entries.length<=100)load(false,true);
  },30000);
  $('#older').onclick=()=>load(true);
  $('#addMemory').onclick=()=>{
    picking='memory';
    $('#pick').firstChild.textContent='Tap a spot on the map ';
    $('#pick').hidden=false;
    $('#memoryBox').hidden=true;
    pins.hidden=true;
    $('#map').classList.add('picking');
  };
  $('#cancelPick').onclick=()=>{
    if(picking==='feedback'){stopPicking();return}
    const traffic=picking==='traffic';
    stopPicking();
    $(traffic?'#trafficBox':'#memoryBox').hidden=false;
    $(traffic?'#roadPins':'#pins').hidden=false;
  };
  $('#map').addEventListener('click',e=>{
    if(!picking)return;
    const [cx,cy]=map.viewport();
    const {u,v,z}=map.view();
    const [x,y]=unproject(u+(e.clientX-cx)/z,v+(e.clientY-cy)/z).map(Math.round);
    if(Math.abs(x)>12000||Math.abs(y)>12000)return map.notify('Choose a spot inside the city.');
    if(picking==='feedback'){
      stopPicking();reportSpot={x,y};
      $('#spotNote').value='';$('#feedbackForm').showModal();$('#spotNote').focus();
      return;
    }
    if(picking==='traffic'){
      stopPicking();
      reportSpot={x,y};
      send.disabled=true;$('#roadError').textContent='';
      options.forEach(b=>b.setAttribute('aria-pressed','false'));
      $('#reportForm').showModal();
      return;
    }
    const p=map.selected();
    draft={x,y,id:uuid()};
    $('#placeName').value=p&&Math.hypot(p.x-x,p.y-y)<250?p.name.slice(0,80):'';
    stopPicking();
    feed.hidden=true;
    composer.hidden=false;
    $('#memoryBox').hidden=false;
    const marker=document.createElement('button');
    marker.dataset.x=x;marker.dataset.y=y;
    marker.innerHTML=icon('pin');
    marker.title='Selected spot';
    pins.replaceChildren(marker);
    pins.hidden=false;
    paint();
    ($('#placeName').value?$('#story'):$('#placeName')).focus();
  });
  function clear(){
    draft=null;
    composer.reset();
    composer.hidden=true;
    feed.hidden=false;
    render();
  }
  $('#discard').onclick=clear;
  composer.onsubmit=async e=>{
    e.preventDefault();
    if(!draft||$('#post').disabled)return;
    const place=$('#placeName').value.trim(),message=$('#story').value.trim();
    if(!place||!message)return map.notify('Enter a place name and memory.');
    $('#post').disabled=$('#discard').disabled=true;
    try{
      await request('memories','POST',{...draft,place,message});
      clear();
      await load();
      map.notify('Memory pinned');
    }catch(err){map.notify(err.message);}
    finally{$('#post').disabled=$('#discard').disabled=false;}
  };
  $('#sendFeedback').onsubmit=async e=>{
    e.preventDefault();$('#sendSpot').disabled=true;
    try{
      await request('feedback','POST',{...reportSpot,note:$('#spotNote').value});
      $('#feedbackForm').close();map.notify('Thanks for the map correction');
    }catch(err){$('#feedbackError').textContent=err.message}
    finally{$('#sendSpot').disabled=false}
  };
  function feedback(){
    close();picking='feedback';$('#feedbackError').textContent='';
    $('#pick').firstChild.textContent='Tap the spot that needs correcting ';
    $('#pick').hidden=false;$('#map').classList.add('picking');
  }
  return {paint,recenter,feedback,restore,picking:()=>picking};
}
