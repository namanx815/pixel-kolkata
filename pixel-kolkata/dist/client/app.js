import {buildings,facilities,heightOf} from './structures.js';
import {loadNetwork,stationList,metroUI,metroFilter,drawMetro,networkBounds,stationLift} from './metro.js';
import {cityTiles,density} from './tiles.js';
import {project, unproject, data, art} from './city.js';
import {icon} from './ui.js';
import {installLive} from './live.js';
import {crossings} from './crossings.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#map');
const ctx = canvas.getContext('2d');
const places = await (await fetch('./places.json')).json();
const slug = name => name.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const featured = new Map(places.map(place => [slug(place.name),place]));
const on = id => $(id).getAttribute('aria-pressed')==='true';
const flip = id => $(id).setAttribute('aria-pressed',String(!on(id)));
const mobile = () => innerWidth<=680;
const fitZoom = () => Math.max(.004,Math.min((innerWidth-32)/33942,
  (innerHeight-(mobile()?110:84)-(on('#places')?(mobile()?152:182):48))/16971));
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const nameOf = p => bengali && p.bn ? p.bn : p.name;
let bengali=false;
let target=places[0];
let view, metroData, directory, queryTimer, noticeTimer, redrawTimer;
let animation=0;
let live,queued=0,flying=false;
function queueFrame(){if(!queued)queued=requestAnimationFrame(()=>{queued=0;paint()})}
const tiles=cityTiles(places,queueFrame,message=>{console.error(message);$('#loading').hidden=true;notify('Map tile unavailable. Pan to try again.')});
let labelIndex=[],nameCells=new Map();
const facilityInfo={hospital:['H','#087a77','Hospital'],clinic:['+','#087a77','Clinic'],mall:['M','#714ca1','Mall'],fuel:['','#bd521a','Petrol pump']};
const localPlaces=facilities.map(([id,kind,name,x,y,bn])=>({id,kind,name:name||facilityInfo[kind][2],bn,x,y,
  custom:true,secondary:true,facility:true,z:kind==='fuel'?8:kind==='mall'?3.35:3.85}));
const bridges=crossings.places.filter(([id])=>id!=='w204283631').map(([id,name,bn,x,y,alias,kind])=>({
  id,name,bn,x,y,alias,kind,custom:true,secondary:true,crossing:true,z:crossings.roads[id].style?1.08:2.75
}));
const byId=new Map([...localPlaces,...bridges].map(p=>[p.id,p]));
const networkReady=loadNetwork().then(n=>metroData=n).catch(()=>null);
const indexReady=data('search').then(rows=>{
  directory=rows;
  labelIndex=rows.filter(([name,kind])=>name.length<30 &&
    ['neighbourhood','suburb','street','university','museum','stadium','mall','attraction'].includes(kind))
    .map(([name,kind,x,y,id,bn])=>({name,kind,x,y,id,bn,z:2.3,custom:true,secondary:true}));
  const named=new Set(bridges.map(p=>p.name));
  for(const p of [...bridges,...localPlaces,...labelIndex.filter(p=>!byId.has(p.id)&&!named.has(p.name))]){
    const key=Math.floor(p.x/1000)+':'+Math.floor(p.y/1000);
    if(!nameCells.has(key))nameCells.set(key,[]);
    nameCells.get(key).push(p);
  }
  if(view)labels();
}).catch(()=>{});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pointers = new Map();

function notify(message) {
  const notice = $('#notice');
  notice.textContent=message;
  notice.hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>notice.hidden=true,3200);
}
function viewport() {
  const top=on('#metro')?(mobile()?171:142):mobile()?111:80;
  const bottom=on('#metro')?125:on('#places') ? (mobile()?145:72) : 34;
  return [innerWidth/2,(innerHeight+top-bottom)/2];
}
function placeView(p) {
  const [u,v]=project(p.x,p.y);
  if(p.crossing&&crossings.roads[p.id].style)return {u,v:v-32,z:Math.max(.32,Math.min(1.25,(innerWidth-48)/920))};
  const z=Math.min(10,p.z*(mobile()&&p.id?Math.min(.84,innerWidth/550):Math.min(1.2,Math.max(.8,innerWidth/1320))),p.id==='w325369042'?innerWidth/690:Infinity);
  if(p.station&&p.elevated&&mobile())return {u,v:v-10,z:Math.min(z,(innerWidth-30)/255)};
  const bounds=buildings[p.id]?.viewBounds;
  if(p.facility && bounds){
    const [left,top,right,bottom]=bounds,h=heightOf(p.id,0);
    const fit=Math.min(z,(innerWidth-(mobile()?46:182))/(right-left),Math.max(135,innerHeight-(mobile()?340:245))/(bottom-top+h));
    return {u:(left+right)/2,v:(top+bottom-h)/2,z:Math.max(fitZoom(),fit)};
  }
  const drawing=on('#illustrations') && art[p.id];
  const lift=buildings[p.id]?heightOf(p.id,0)*.56:drawing ? drawing[4]*(drawing[5]-.45) : p.id==='r17304258'?18:10;
  return {u,v:v-lift,z};
}
function screen(u,v) {
  const [cx,cy]=viewport();
  return [cx+(u-view.u)*view.z,cy+(v-view.v)*view.z];
}
function resize(){
  const d=density();
  canvas.width=Math.round(innerWidth*d);
  canvas.height=Math.round(innerHeight*d);
  ctx.setTransform(canvas.width/innerWidth,0,0,canvas.height/innerHeight,0,0);
  if (view) {
    if(view.whole)view.z=fitZoom();
    paint();
    refresh();
  }
}

function updateMetro(line=metroFilter()){
  metroUI(on('#metro'),bengali,target,line,p=>go(p),fitLine);
}
function fitLine(name){
  target=null;
  updateMetro(name);
  const {u,v,width,height}=networkBounds();
  const z=Math.max(fitZoom(),Math.min((innerWidth-(mobile()?59:192))/width,(innerHeight-(mobile()?334:247))/height));
  go(null,true,{u,v,z});
}
function paintMetro(){
  if(metroData&&on('#metro'))drawMetro(ctx,view,viewport(),target);
}

function labels(){
  const container=$('#markers');
  container.hidden=flying;
  if(flying)return;
  const keep=new Set();
  const boxes=[];
  if (on('#labels')) {
    const candidates=target?[target]:[];
    if(on('#labels')) {
      if(on('#metro')&&metroData) {
        const stops=stationList().filter(s=>s.id!==target?.id);
        const termini=new Set(metroData.lines.flatMap(l=>[l.stops[0],l.stops.at(-1)]));
        for(const s of stops.filter(s=>s.transfer))candidates.push(s);
        for(const s of stops)if(!s.transfer && (view.z>.085 || termini.has(s.id)))candidates.push(s);
      }else for(const place of places)if(place!==target)candidates.push(place);
      if(view.z>.09&&!on('#metro')){
        const [cx,cy]=unproject(view.u,view.v);
        const reach=(innerWidth*.36+innerHeight*.72)/view.z;
        const nearby=[];
        for(let i=Math.floor((cx-reach)/1000);i<=Math.floor((cx+reach)/1000);i++)
          for(let j=Math.floor((cy-reach)/1000);j<=Math.floor((cy+reach)/1000);j++){
            const rows=nameCells.get(i+':'+j);
            if(rows)nearby.push(...rows);
          }
        for(const p of nearby) {
          if(Math.abs(p.x-cx)>reach || Math.abs(p.y-cy)>reach || p.id===target?.id || featured.has(slug(p.name))) continue;
          if(p.facility && view.z<(p.kind==='fuel'||p.kind==='clinic'?1.25:.72))continue;
          if(p.crossing?view.z<.34:(view.z<.7)!==['suburb','neighbourhood'].includes(p.kind)) continue;
          candidates.push(p);
        }
      }
    }
    for(const p of candidates){
      const active=p===target;
      if(p.secondary && !active && boxes.length>=(mobile()?3:6))continue;
      const [x,y0]=screen(...project(p.x,p.y));
      const special=on('#illustrations')&&art[p.id];
      const offset=p.crossing?Math.max(21,view.z*(crossings.roads[p.id].style?65:18)):p.station?(p.elevated?Math.max(15,view.z*24+5):15):p.facility?Math.min(innerHeight*.29,Math.max(21,view.z*(buildings[p.id]?heightOf(p.id,0)+5:5))):special ? Math.max(24,special[4]*(special[3]/special[2])*special[5]*view.z+7) :
        (p.id==='r17304258'?view.z*48:p.id==='w325369042'?Math.max(18,view.z*42):Math.max(13,view.z*13));
      const y=y0-offset;
      const title=nameOf(p);
      const half=title.length*4.15+(p.facility||p.station?32:23);
      if(!active&& (x<half+(mobile()?10:80) || x>innerWidth-half-40 || y<(mobile()?200:x+half>innerWidth-304?170:120) || y>innerHeight-(on('#metro')?125:on('#places')?90:36)))continue;
      if(x<-half || x>innerWidth+half || y<0 || y>innerHeight+40)continue;
      if(boxes.some(([a,b,w])=>Math.abs(x-a)<w+half+(p.secondary?65:14) && Math.abs(y-b)<(p.secondary?98:48)))continue;
      if(!active&&p.secondary&&target&&Math.abs(x-innerWidth/2)<220&&Math.abs(y-innerHeight/2)<180)continue;
      boxes.push([x,y,half]);
      const key=p.id || 'selection';
      keep.add(key);
      let node=document.getElementById('label-'+key);
      if (!node){
        node=document.createElement('button');
        node.id='label-'+key;
        container.append(node);
      }
      node.onclick=()=>go(p);
      node.className='tag'+(active?' active':p.secondary?' secondary':'')+(p.station?' station':p.facility?' facility':'');
      if(p.station){
        node.style.setProperty('--route',p.colors.length>1?'linear-gradient(90deg,'+p.colors[0]+' 50%,'+p.colors[1]+' 50%)':p.colors[0]);
        node.title=p.kind;
      }else if(p.facility){
        const [mark,color,category]=facilityInfo[p.kind];
        node.dataset.mark=mark;node.dataset.kind=p.kind;node.style.setProperty('--mark',color);node.title=category+' · '+p.name;
      }
      if(node.dataset.title!==title || node.dataset.active!==String(active)){
        node.textContent=title;node.dataset.title=title;
        if(active)node.insertAdjacentHTML('afterbegin',icon('pin'));
        node.dataset.active=String(active);
      }
      node.style.left=Math.round(x)+'px';
      node.style.top=Math.round(y)+'px';
    }
  }
  for(const node of [...container.children]) if(!keep.has(node.id.slice(6)))node.remove();
}

function paint() {
  ctx.clearRect(0,0,innerWidth,innerHeight);
  const ready=view&&tiles.draw(ctx,view,viewport(),flying||canvas.getAttribute('aria-busy')==='pan');
  if(tiles.hasPreview())$('#loading').hidden=true;
  if(ready&&!flying&&canvas.getAttribute('aria-busy')!=='pan'){
    $('#loading').hidden=true;canvas.setAttribute('aria-busy','false');
  }
  paintMetro();
  labels();
  live?.paint();
  $('#minus').disabled=view.z<=fitZoom()+.0001;
  $('#plus').disabled=view.z>=12;
}
function refresh(){
  if(!view)return;
  canvas.setAttribute('aria-busy','true');
  tiles.request(view,viewport(),on('#illustrations'));
  queueFrame();
}
function constrain(){
  const [x,y]=unproject(view.u,view.v);
  [view.u,view.v]=project(clamp(x,-11995,11995),clamp(y,-11995,11995));
  view.z=clamp(view.z,fitZoom(),12);
  if (view.z<=fitZoom()+.0001) view={u:0,v:0,z:fitZoom(),whole:true};
}
function hashView(){
  const [x,y]=unproject(view.u,view.v);
  const params=[(22.56-y/110740).toFixed(6),(88.38+x/102840).toFixed(6),view.z.toFixed(4)];
  if(places.includes(target))params.push(slug(target.name));
  else if(target?.id)params.push(target.id);
  else if(target?.custom && !target.private)params.push('pin',target.x.toFixed(2),target.y.toFixed(2));
  if(on('#metro')){params.push('metro');if(metroFilter())params.push('line-'+metroFilter())}
  if(!on('#illustrations'))params.push('plain');
  if(!on('#labels'))params.push('hidden');
  if(bengali)params.push('bn');
  return params.join(',');
}
function remember(value=hashView()) {
  history.replaceState(null,'','#'+value);
}
let panRequest=0;
function changed(delay=80){
  animation++;
  flying=false;
  view.whole=false;
  canvas.setAttribute('aria-busy','pan');
  constrain();
  if(performance.now()-panRequest>95){panRequest=performance.now();tiles.request(view,viewport(),on('#illustrations'))}
  queueFrame();
  clearTimeout(redrawTimer);
  if(target){
    const [x,y]=screen(...project(target.x,target.y));
    if(x<-40||x>innerWidth+40||y<0||y>innerHeight){target=null;markSelected();updateMetro()}
  }
  redrawTimer=setTimeout(()=>{refresh();remember();},delay);
}
function markSelected(reveal=false){
  const card=$('#placeInfo');
  card.hidden=!target?.note;
  if(target?.note){
    $('#placeTitle').textContent=nameOf(target);
    $('#placeKind').textContent=bengali?target.categoryBn:target.category;
    $('#placeNote').textContent=bengali?target.noteBn:target.note;
    $('#learn').href=target.source;
    $('#learn').textContent=bengali?'আরও পড়ুন':'Read more';
    $('#placeNo').textContent=String(cards.indexOf(target)+1).padStart(2,'0');
  }
  for(const button of $('#strip').children) {
    const active=button.dataset.id===target?.id;
    button.setAttribute('aria-current',String(active));
    if(active && reveal) button.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'nearest',inline:'nearest'});
  }
}
async function go(place,record=true,customView=null) {
  if(place?.station){
    $('#metro').setAttribute('aria-pressed','true');
    if(!place.lines.includes(metroFilter()))updateMetro('');
  }
  closeSearch();
  hideSettings();
  clearTimeout(redrawTimer);
  target=place;
  updateMetro();
  markSelected(true);
  const next=customView||(place?placeView(place):{u:0,v:0,z:fitZoom(),whole:true});
  const id=++animation;
  tiles.focus(place,next);
  const previous=view&&{...view};
  const distance=previous?Math.hypot(previous.u-next.u,previous.v-next.v):0;
  const travel=previous&&!reduced.matches&&(distance>2||Math.abs(previous.z-next.z)>.001);
  flying=!!travel;
  canvas.setAttribute('aria-busy','true');
  tiles.request(next,viewport(),on('#illustrations'));
  if(travel){
    const start=performance.now(),duration=Math.min(1180,530+Math.log1p(distance/160)*138);
    const away=Math.max(0,Math.log(Math.max(1,distance*Math.sqrt(previous.z*next.z)/innerWidth*1.35)));
    await new Promise(resolve=>{
      function step(now){
        if(id!==animation)return resolve();
        const r=clamp((now-start)/duration,0,1),f=r*r*(3-2*r);
        const z=Math.exp(Math.log(previous.z)*(1-f)+Math.log(next.z)*f-away*4*f*(1-f));
        view={u:previous.u+(next.u-previous.u)*f,v:previous.v+(next.v-previous.v)*f,z:Math.max(fitZoom(),z)};
        paint();
        if(r<1)requestAnimationFrame(step);else resolve();
      }
      requestAnimationFrame(step);
    });
  }
  if(id!==animation)return;
  flying=false;view=next;
  if(record){
    if (on('#metro')||bengali||!on('#illustrations')||!on('#labels')||(place&&!places.includes(place))) remember();
    else remember(place?slug(place.name):'city');
  }
  canvas.setAttribute('aria-busy','true');
  await refresh();
  live?.recenter();
}
async function jumpHash(){
  const text=location.hash.slice(1);
  if (text==='city')return go(null,false);
  const parts=text.split(',');
  if (parts.length>=3 && parts.slice(0,3).every(a=>a!==''&&Number.isFinite(+a))) {
    const [lat,lon,z]=parts.map(Number);
    const [u,v]=project((lon-88.38)*102840,(22.56-lat)*110740);
    view={u,v,z};
    target=featured.get(parts[3])||null;
    $('#illustrations').setAttribute('aria-pressed',String(!parts.includes('plain')));
    $('#labels').setAttribute('aria-pressed',String(!parts.includes('hidden')));
    if(parts.includes('bn')!==bengali)$('#language').click();
    if(parts[3]==='pin' && Number.isFinite(+parts[4]) && Number.isFinite(+parts[5])) {
      target=coords(22.56-Number(parts[5])/110740,88.38+Number(parts[4])/102840);
    } else if(/^[nwr]\d+$/.test(parts[3])){
      await indexReady;
      const row=directory?.find(p=>p[4]===parts[3]);
      if(row){
        const [name,kind,x,y,id,bn]=row;
        target={name,kind,x,y,id,bn,z:2.3,custom:true};
      }
    }
    target=byId.get(parts[3])||target;
    $('#metro').setAttribute('aria-pressed',String(parts.includes('metro')));
    if(on('#metro')){
      metroData=await networkReady||await loadNetwork();
      target=metroData.stops[parts[3]]||target;
    }
    updateMetro(parts.find(k=>k.startsWith('line-'))?.slice(5)||'');
    constrain();
    tiles.focus(target,target?placeView(target):view);updateStyle();markSelected(true);
    remember();return refresh();
  }
  return go(featured.get(text)||places[0],false);
}

function zoom(factor,x,y){
  const [cx,cy]=viewport();
  const next=clamp(view.z*factor,fitZoom(),12);
  view.u+=((x??cx)-cx)*(1/view.z-1/next);
  view.v+=((y??cy)-cy)*(1/view.z-1/next);
  view.z=next;
  changed();
}
canvas.onwheel=e=>{
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?16:1);
  zoom(Math.exp(-clamp(d,-240,240)*.0028),e.clientX,e.clientY);
};
function gesture(){
  const [a,b]=pointers.values();
  if(!b)return {...a,d:0};
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
}
let stationTap;
canvas.onpointerdown=e=>{
  stationTap=undefined;
  if(e.button!==0)return;
  if(live?.picking())return;
  if(on('#metro')&&!pointers.size)stationTap=[e.clientX,e.clientY];
  if(flying){flying=false;refresh()}
  animation++;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  if(stationTap && Math.hypot(e.clientX-stationTap[0],e.clientY-stationTap[1])>5)stationTap=undefined;
  const before=gesture();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const after=gesture();
  view.u-=(after.x-before.x)/view.z;
  view.v-=(after.y-before.y)/view.z;
  if(before.d>0) zoom(after.d/before.d,after.x,after.y);
  else changed(45);
};
canvas.onpointerup=e=>{
  if(!stationTap||!on('#metro')||live?.picking())return;
  stationTap=undefined;
  let closest,radius=e.pointerType==='touch'?16:10;
  for(const s of stationList()){
    const [x,y]=screen(...project(s.x,s.y)),d=Math.hypot(x-e.clientX,y-stationLift(s,view.z)-e.clientY);
    if(d<radius){radius=d;closest=s}
  }
  if(closest)go(closest);
};
canvas.onlostpointercapture=e=>{
  pointers.delete(e.pointerId);
  if(!pointers.size)canvas.classList.remove('dragging');
};
canvas.ondblclick=e=>zoom(2,e.clientX,e.clientY);
$('#brand').onclick=()=>go(places[0]);
$('#overview').onclick=()=>go(null);
$('#plus').onclick=()=>zoom(1.6);
$('#minus').onclick=()=>zoom(1/1.6);
$('#labels').onclick=()=>{flip('#labels');labels();remember();};
$('#places').onclick=()=>{
  flip('#places');
  $('#dock').hidden=!on('#places');
  document.body.classList.toggle('no-dock',!on('#places'));
  markSelected(true);
  resize();
};
let beforeMetro;
$('#metro').onclick=async()=>{
  flip('#metro');
  try {
    if(on('#metro')){
      beforeMetro={target,view:{...view}};
      metroData=await networkReady||await loadNetwork();
      if(on('#metro'))fitLine('');
    }else{
      if(beforeMetro && (!target||target.station)){
        const back=beforeMetro;beforeMetro=null;
        return go(back.target,true,back.view);
      }
      if(target?.station)target=null;
      updateMetro('');markSelected();refresh();remember();
    }
  } catch {
    $('#metro').setAttribute('aria-pressed','false');
    notify('Metro data could not load. Try again.');
  }
};
$('#share').onclick=async()=>{
  const url=new URL(location.href);
  url.hash=places.includes(target)&&!on('#metro')&&on('#illustrations')&&on('#labels')&&!bengali&&location.hash==='#'+slug(target.name)?slug(target.name):hashView();
  try{
    await navigator.clipboard.writeText(url.href);
    notify('Map link copied');
  } catch {
    $('#copy input').value=url.href;
    $('#copy').showModal();
    $('#copy input').select();
  }
};
function hideSettings(){
  $('#settings').hidden=true;
  $('#more').setAttribute('aria-expanded','false');
}
$('#more').onclick=()=>{
  const settings=$('#settings');
  settings.hidden=!settings.hidden;
  $('#more').setAttribute('aria-expanded',String(!settings.hidden));
};
$('#about').onclick=()=>{hideSettings();$('#details').showModal();};
document.querySelectorAll('.dismiss').forEach(el=>el.onclick=()=>el.closest('dialog').close());
$('#fullscreen').onclick=async()=>{
  hideSettings();
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify('Full screen is unavailable in this browser.');}
};
function updateStyle(){
  $('#artLabel').textContent=on('#illustrations')?(bengali?'এআই চিত্র':'AI Art'):(bengali?'মূল মানচিত্র':'Base Map');
  $('#illustrations').title=on('#illustrations')?'Switch to Base Map (L)':'Switch to AI Art (L)';
}
$('#illustrations').onclick=()=>{flip('#illustrations');updateStyle();hideSettings();refresh();remember()};
$('#dismissInfo').onclick=()=>$('#placeInfo').hidden=true;
$('#spot').onclick=()=>live.feedback();
$('#searchOpen').onclick=()=>{ $('#finder').classList.toggle('expanded');if($('#finder').classList.contains('expanded'))input.focus();else closeSearch() };
$('#compass').onclick=()=>go(null);
$('#language').onclick=()=>{
  bengali=!bengali;
  $('#language span').textContent=bengali?'English':'বাংলা';
  ['জায়গা','নাম','মেট্রো','শেয়ার'].forEach((label,i)=>{
    $(['#places','#labels','#metro','#share'][i]+' span').textContent=bengali?label:['Places','Labels','Metro','Share'][i];
  });
  $('#query').placeholder=bengali?'জায়গা বা রাস্তা খুঁজুন':'Search places, streets, coordinates';
  cards.forEach((p,i)=>$('#strip').children[i].querySelector('span').textContent=nameOf(p));
  hideSettings();
  markSelected();updateStyle();updateMetro();labels();
  remember();
};

function coords(lat,lon){
  const x=(lon-88.38)*102840,y=(22.56-lat)*110740;
  if(Math.abs(x)>12000||Math.abs(y)>12000)return null;
  return {x,y,z:2.7,name:lat.toFixed(5)+', '+lon.toFixed(5),custom:true};
}
$('#locate').onclick=()=>{
  if(!navigator.geolocation)return notify('Location is unavailable.');
  navigator.geolocation.getCurrentPosition(result=>{
    const p=coords(result.coords.latitude,result.coords.longitude);
    if(p)go({...p,name:'Your location',private:true},false);
    else notify('Your location is outside this map of Kolkata.');
  },()=>notify('Could not access your location.'),{timeout:8000});
};

const strip=$('#strip');
const cards=[...places];

for(const place of cards){
  const card=document.createElement('button');
  card.className='card';
  card.dataset.id=place.id;
  card.title=place.name+' · '+place.bn;
  card.innerHTML='<em>'+String(cards.indexOf(place)+1).padStart(2,'0')+'</em><span></span>';
  card.lastChild.textContent=place.name;
  card.onclick=()=>go(place);
  strip.append(card);
}
function scrollByCards(sign) {
  strip.scrollBy({left:sign*Math.max(158,strip.clientWidth*.72),behavior:reduced.matches?'instant':'smooth'});
}
$('#previous').onclick=()=>scrollByCards(-1);
$('#next').onclick=()=>scrollByCards(1);
strip.onscroll=()=>{
  $('#previous').disabled=strip.scrollLeft<2;
  $('#next').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
};
strip.onwheel=e=>{
  if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
    e.preventDefault();
    strip.scrollLeft+=e.deltaY;
  }
};
strip.onscroll();

const input=$('#query'), results=$('#results');
let choices=[],cursor=0;
function closeSearch(){
  clearTimeout(queryTimer);
  input.blur();$('#finder').classList.remove('expanded');
  input.value='';
  $('#clear').hidden=true;
  $('#search kbd').hidden=false;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  results.hidden=true;
}
function currentResult(){
  [...results.children].forEach((n,i)=>n.setAttribute('aria-selected',String(i===cursor)));
  input.setAttribute('aria-activedescendant','choice-'+cursor);
  results.children[cursor]?.scrollIntoView({block:'nearest'});
}
const normalized=value=>value.toLowerCase().replace(/['’.]/g,'').trim();
async function find(){
  const q=normalized(input.value);
  const numbers=input.value.trim().match(/^(-?\d+\.?\d*)\s*[, ]\s*(-?\d+\.?\d*)$/);
  let empty='No matches in this map. Try another name.';
  choices=[];
  if(numbers){
    const result=coords(+numbers[1],+numbers[2]);
    if(result)choices.push(result);
    empty='These coordinates are outside the map.';
  } else {
    const list=places.filter(p=>normalized(p.name+' '+p.bn).includes(q));
    if(q){
      if((q==='rabindra setu'||q==='রবীন্দ্র সেতু')&&!list.includes(featured.get('howrah-bridge')))list.push(featured.get('howrah-bridge'));
      try{
        directory??=await data('search');
        if(normalized(input.value)!==q||document.activeElement!==input)return;
        const seen=new Set(list.map(p=>normalized(p.name)));
        const matches=[];
        for(const p of bridges){
          const key=normalized(p.name);
          if(!normalized(p.name+' '+p.bn+' '+p.alias+' '+p.kind).includes(q))continue;
          seen.add(key);
          matches.push({...p,rank:key===q?-2:key.startsWith(q)?-.5:.8});
        }
        const network=metroData||await networkReady;
        if(normalized(input.value)!==q||document.activeElement!==input)return;
        for(const s of Object.values(network?.stops||{})){
          const routeKey=normalized(s.name+' '+s.alias+' '+s.bn+' '+s.kind+' metro station মেট্রো');
          if(!routeKey.includes(q)&&!q.split(/\s+/).every(t=>routeKey.includes(t)))continue;
          const key=s.name+s.kind;
          if(seen.has(key))continue;
          seen.add(key);
          matches.push({...s,rank:normalized(s.name)===q?-1:normalized(s.name).startsWith(q)?0:1});
        }
        for(const p of localPlaces){
          const key=normalized(p.name);
          if(!normalized(p.name+' '+p.bn+' '+p.kind+' '+facilityInfo[p.kind][2]).includes(q))continue;
          matches.push({...p,rank:(key===q?0:key.startsWith(q)?1:2)+(buildings[p.id]?0:.2)});
        }
        for (const [name,kind,x,y,id,bn,alt] of directory) {
          if(byId.has(id)||network?.stops[id]||network?.excluded.includes(id))continue;
          const plain=normalized(name);
          if (seen.has(plain)||!normalized(name+' '+bn+' '+alt).includes(q)) continue;
          seen.add(plain);
          matches.push({name,kind,x,y,id,bn,z:kind==='street'?2.5:2,custom:true,
            rank:plain===q?0:plain.startsWith(q)?1:2});
        }
        matches.sort((a,b)=>a.rank-b.rank||a.name.length-b.name.length);
        list.push(...matches);
      } catch{empty='Search could not load. Try again.';}
    }
    choices=list.slice(0,10);
  }
  cursor=0;
  results.replaceChildren();
  for(const [index,p] of choices.entries()){
    const button=document.createElement('button');
    button.id='choice-'+index;
    button.setAttribute('role','option');
    button.innerHTML=icon('pin')+'<span></span>';
    button.lastChild.textContent=nameOf(p);
    const hint=document.createElement('small');
    hint.textContent=p.facility?facilityInfo[p.kind][2]+' · '+(22.56-p.y/110740).toFixed(4)+', '+(88.38+p.x/102840).toFixed(4):p.kind?.replaceAll('_',' ') || (bengali?p.name:p.bn) || 'Coordinates';
    button.lastChild.append(hint);
    button.onclick=()=>go(p);
    results.append(button);
  }
  if(!choices.length){
    const msg=document.createElement('p');
    msg.textContent=empty;
    results.append(msg);
  }
  results.hidden=false;
  input.setAttribute('aria-expanded','true');
  currentResult();
}
input.onfocus=()=>{$('#finder').classList.add('expanded');hideSettings();find()};
input.oninput=()=>{
  results.replaceChildren();
  results.hidden=true;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  $('#clear').hidden=!input.value;
  $('#search kbd').hidden=!!input.value;
  clearTimeout(queryTimer);
  choices=[];
  queryTimer=setTimeout(find,75);
};
$('#clear').onclick=()=>{closeSearch();input.focus();};
input.onkeydown=e=>{
  if(e.key==='Escape')closeSearch();
  if(choices.length && ['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();
    cursor=(cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
    currentResult();
  }
};
$('#search').onsubmit=async e=>{
  e.preventDefault();
  clearTimeout(queryTimer);
  if(!choices.length)await find();
  if(choices[cursor])go(choices[cursor]);
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#finder,#searchOpen')) closeSearch();
  if(!e.target.closest('#more,#settings')) hideSettings();
});
document.onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,textarea,select,[contenteditable]')||$('dialog[open]'))return;
  const action={'/':'#query',p:'#places',n:'#labels',m:'#metro',l:'#illustrations',f:'#fullscreen','0':'#overview','+':'#plus','=':'#plus','-':'#minus'}[e.key.toLowerCase()];
  if(action){
    e.preventDefault();
    if(action==='#query'){$('#finder').classList.add('expanded');input.focus();}else $(action).click();
  }
  if(e.key==='Escape'){hideSettings();closeSearch();}
  if(e.key.startsWith('Arrow')){
    e.preventDefault();
    view.u+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*115/view.z;
    view.v+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*115/view.z;
    changed();
  }
};
window.addEventListener('hashchange',jumpHash);
window.addEventListener('resize',resize);
resize();
jumpHash();
live=installLive({screen,viewport,go,notify,view:()=>view,selected:()=>target,frame:()=>tiles.motion});
