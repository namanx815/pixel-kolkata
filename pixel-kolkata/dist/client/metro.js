import {project} from './city.js';
import {elevatedStops,streetData,coach} from './elevated.js';
import {buildService,trainAt,deckDistance,sample,measure} from './rail-service.js';

const panel=document.querySelector('#metroPanel'), menu=panel.querySelector('select');
let network, pending, filter='', bn=false, choose, pickLine, service=[];
const names=(s)=>bn&&s.bn?s.bn:s.name;
const label=(line)=>line?names(line)+(bn?' লাইন':' Line'):bn?'সব লাইন':'All lines';
const visible=line=>!filter||filter===line.name;
export const metroFilter=()=>filter;
export const stationLift=(s,z)=>z>.55&&s.elevated?(streetData.surfaceSources[s.id]?1:12)*z:0;
export function stationList(){
  return network?Object.values(network.stops).filter(s=>!filter||s.lines.includes(filter)):[];
}
export function networkBounds(){
  const points=network.lines.filter(visible).flatMap(l=>l.xy);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
  return {u:(a+b)/2,v:(c+d)/2,width:b-a,height:d-c};
}
export async function loadNetwork(){
  if(network)return network;
  pending??=fetch('data/network.json').then(r=>r.json()).then(n=>{
    service=buildService(n,streetData.spans);
    for(const {line,runs} of service){
      line.xy=line.track.map(p=>project(...p));
      const distances=measure(line.track);
      line.path=new Path2D();line.tunnel=new Path2D();
      let prev;
      for(let i=1;i<line.track.length;i++){
        const d=(distances[i]+distances[i-1])/2;
        const path=runs.some(r=>d>=r.start&&d<=r.end)?line.path:line.tunnel;
        if(prev!==path)path.moveTo(...line.xy[i-1]);
        path.lineTo(...line.xy[i]);prev=path;
      }
      line.lifted=new Path2D();
      for(const r of runs)for(let i=0;i<r.ds.length;i++){
        const [u,v,h]=sample(r,r.ds[i]);
        if(!i)line.lifted.moveTo(u,v-h);else line.lifted.lineTo(u,v-h);
      }
    }
    for(const group of n.transfers)for(const id of group){
      const s=n.stops[id];
      s.transfer=group;
      s.routes=group.flatMap(key=>n.stops[key].lines);
    }
    for(const s of Object.values(n.stops)){
      const routes=s.routes||s.lines;
      Object.assign(s,{station:true,elevated:elevatedStops.has(s.id),custom:true,kind:'Metro · '+routes.join(' / '),z:elevatedStops.has(s.id)?3.3:1.9,
        colors:routes.map(name=>n.lines.find(l=>l.name===name).color)});
    }
    return network=n;
  }).catch(e=>{pending=null;throw e});
  return pending;
}
export function metroUI(enabled,bengali,target,lineName,selectStation,selectLine){
  document.body.classList.toggle('metro-mode',enabled);
  panel.hidden=!enabled;
  if(!enabled||!network){filter='';return}
  filter=network.lines.some(l=>l.name===lineName)?lineName:'';
  bn=bengali;choose=selectStation;pickLine=selectLine;
  const nav=panel.querySelector('#metroLines');
  nav.replaceChildren();
  for(const line of [null,...network.lines]){
    const btn=document.createElement('button'),name=line?.name||'';
    btn.textContent=line?names(line):label(line);
    btn.title=label(line);
    btn.setAttribute('aria-pressed',String(name===filter));
    if(line)btn.style.setProperty('--route',line.color);
    btn.onclick=()=>pickLine(name);
    nav.append(btn);
  }
  const selected=network.lines.find(l=>l.name===filter);
  const ids=selected?selected.stops:stationList().sort((a,b)=>names(a).localeCompare(names(b))).map(s=>s.id);
  const seen=new Set();
  menu.replaceChildren(new Option(bn?'স্টেশন বাছুন':'Choose station',''));
  for(const id of ids){
    const s=network.stops[id];
    if(seen.has(s.name))continue;
    seen.add(s.name);
    menu.add(new Option(names(s)+(s.transfer?' · '+(bn?'বদল':'interchange'):''),id));
  }
  menu.value=[...menu.options].find(o=>o.value===target?.id||target?.transfer?.includes(o.value))?.value||'';
  menu.onchange=()=>{if(menu.value)choose(network.stops[menu.value])};
  const status=panel.querySelector('#metroStatus');
  status.textContent=selected?names(network.stops[ids[0]])+' – '+names(network.stops[ids.at(-1)])+(bn?' · সিমুলেশন':' · Simulated') :
    bn?'৫ লাইন · ৫৫ স্টেশন · সিমুলেশন':'5 lines · 55 stations · Simulated';
  if(target?.station)status.textContent=(target.routes||target.lines).map(n=>label(network.lines.find(l=>l.name===n))).join(' / ');
  status.title=status.textContent;
  if(filter)nav.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
}
export function drawMetro(ctx,view,center,selected){
  if(!network)return;
  const [cx,cy]=center,z=view.z;
  const screen=(x,y)=>[cx+(x-view.u)*z,cy+(y-view.v)*z];
  const radius=z<.05?2.35:z<.13?3.8:5.5;
  const width=z<.05?2.2:z<.25?3.4:5;
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  if(z>1)ctx.globalAlpha=.32;
  ctx.translate(cx-view.u*z,cy-view.v*z);ctx.scale(z,z);
  for(const line of network.lines.filter(visible)){
    for(const [color,w] of [['#1c243db0',width+4],['#fff9e9',width+2.7],[line.color,width]]){
      ctx.strokeStyle=color;ctx.lineWidth=w/z;ctx.stroke(z>.55?line.lifted:line.path);
      ctx.lineCap='butt';ctx.setLineDash([8/z,5/z]);ctx.stroke(line.tunnel);ctx.setLineDash([]);ctx.lineCap='round';
    }
  }
  ctx.restore();
  ctx.save();
  if(!filter)for(const ids of network.transfers){
    if(ids.length!==2)continue;
    ctx.beginPath();
    for(const id of ids){const s=network.stops[id];ctx.lineTo(...screen(...project(s.x,s.y)))}
    ctx.strokeStyle='#243043';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
  }
  for(const s of stationList()){
    const [x,v]=screen(...project(s.x,s.y)),y=v-stationLift(s,z);
    if(x<-20||x>innerWidth+20||y<-20||y>innerHeight+20)continue;
    const r=radius+(s.transfer?1.7:0)+(s.id===selected?.id?2:0);
    if(z>.55&&!s.elevated)for(const [i,p] of s.platforms.entries()){
      if(filter&&s.lines[i]!==filter)continue;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...screen(...project(...p)));
      ctx.strokeStyle='#25384c';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.beginPath();ctx.arc(x,y,r+1,0,Math.PI*2);ctx.fillStyle='#fffef3';ctx.fill();
    ctx.lineWidth=1.4;ctx.strokeStyle='#20303b';ctx.stroke();
    for(let i=0;i<s.colors.length;i++){
      ctx.beginPath();ctx.arc(x,y,r*.72,Math.PI*2*i/s.colors.length,Math.PI*2*(i+1)/s.colors.length);
      ctx.lineWidth=Math.max(1.4,r*.49);ctx.strokeStyle=s.colors[i];ctx.stroke();
    }
  }
  ctx.restore();
}

// Sample the two bogies independently, so a carriage turns gradually even
// at a short bend. Only the part still outside a tunnel mouth is painted.
function carriage(c,run,d,lane,color,cab){
  const a=Math.max(0,d-8.8),b=Math.min(run.length,d+8.8);
  if(b-a<.15)return;
  const [x,y,z]=sample(run,a),[u,v,h]=sample(run,b);
  const length=Math.hypot(u-x,2*(v-y));
  if(length<.1)return;
  const dx=(u-x)/length,dy=2*(v-y)/length;
  const p=(t,w,height=0)=>[x+t*dx-w*dy,y+(t*dy+w*dx)*.5-height-z-t*(h-z)/length];
  coach(c,p,0,length,lane,.37,color,cab,Math.max(0,8.8-d));
}
const simStatus=document.querySelector('#metroStatus');
const windows=streetData.stops.map(([id,,x,y,a,length,width])=>{
  const [u,v]=project(x,y),[dx,dy]=project(Math.cos(a),Math.sin(a));
  const side=dx>0?width/2:-width/2,z=streetData.surfaceSources[id]?1:12;
  return {id,u,v,dx,dy,length,at:(t,h)=>[u+t*dx-2*dy*side,v+t*dy+dx*side*.5-z-h]};
});
// Lit compartments are visible through the near glazing as a train pulls
// under a roof. Leave the columns and station name plate in front.
function platformLights(g,cars,z,cx,cy,factor){
  g.save();g.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);
  g.fillStyle='#ffdc8ac4';
  for(const s of windows){
    if(Math.abs(s.dx)<.17||s.u*z+cx< -110*z||s.u*z+cx>innerWidth+110*z||
       s.v*z+cy< -70*z||s.v*z+cy>innerHeight+70*z)continue;
    for(const car of cars){
      const [u,v]=sample(car.run,Math.max(0,Math.min(car.run.length,car.d)));
      const x=u-s.u,y=2*(v-s.v),mid=x*s.dx+y*2*s.dy;
      if(Math.abs(2*x*s.dy-y*s.dx)>8||Math.abs(mid)>s.length/2+9)continue;
      for(let a=-s.length/2;a<s.length/2;a+=4.2){
        if(Math.abs(a+2-mid)>8.85||Math.abs(a+2)<14)continue;
        const b=Math.min(a+3.52,s.length/2);
        g.beginPath();g.moveTo(...s.at(a+.3,1.6));g.lineTo(...s.at(b,1.6));
        g.lineTo(...s.at(b,3.1));g.lineTo(...s.at(a+.3,3.1));g.fill();
      }
    }
  }
  g.restore();
}
export function drawTrains(c,t,z,cx,cy,factor,target,paused,glazing){
  if(!network||panel.hidden&&z<=.55)return;
  const mapMode=z<=.55;
  let soon=Infinity,boarding=false;
  const cars=[];
  c.save();
  c.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);
  c.lineJoin='round';c.lineCap='round';
  for(const route of service){
    if(!panel.hidden&&!visible(route.line))continue;
    // Start a shared station view with an approaching train. Keep its phase
    // fixed during subsequent panning, filtering, zooming or style changes.
    if(route.epoch===undefined){
      const stop=route.calls.find(q=>q.next.key===target?.id);
      route.epoch=stop?stop.time+stop.wait+stop.seconds-8-t:route.phase;
    }
    const clock=t+route.epoch;
    for(let i=0;i<route.count;i++){
      const train=trainAt(route,clock+i*route.headway);
      if(target?.station){
        if(train.at===target.id)boarding=true;
        else if(train.next===target.id&&!train.at)soon=Math.min(soon,train.remaining);
      }
      if(mapMode){
        if(!train.run||train.at||z<.05&&i%3)continue;
        const [u,v]=sample(train.run,deckDistance(train.run,train.d));
        if(u*z+cx<0||v*z+cy<0||u*z+cx>innerWidth||v*z+cy>innerHeight)continue;
        const radius=z<.06?1.55:2.8;
        c.beginPath();c.arc(u,v,radius/z,0,Math.PI*2);
        c.fillStyle='#fffbe7';c.fill();c.lineWidth=1.1/z;c.strokeStyle='#0b203b';c.stroke();
        continue;
      }
      for(const run of route.runs){
        if(train.d<run.start-28||train.d>run.end+28)continue;
        const mid=deckDistance(run,train.d);
        const [x,y]=sample(run,Math.max(0,Math.min(run.length,mid)));
        if(x*z+cx< -36*z||x*z+cx>innerWidth+36*z||y*z+cy< -36*z||y*z+cy>innerHeight+36*z)continue;
        for(let j=-1;j<=1;j++){
          const d=mid+18*j;
          if(d+8.8<=0||d-8.8>=run.length)continue;
          const [,v]=sample(run,Math.max(0,Math.min(run.length,d)));
          cars.push({run,d,v,lane:-train.sign*2.25,color:route.line.color,cab:j!==0});
        }
      }
    }
  }
  cars.sort((a,b)=>a.v-b.v);
  for(const car of cars)carriage(c,car.run,car.d,car.lane,car.color,car.cab);
  c.restore();
  if(cars.length&&glazing&&z>.95)platformLights(glazing,cars,z,cx,cy,factor);
  if(!panel.hidden&&target?.station){
    const location=streetData.surfaceSources[target.id]?(bn?'ভূমিস্তর':'Surface'):
      target.elevated?(bn?'উড়াল':'Elevated'):(bn?'পাতাল':'Underground');
    const eta=paused?(bn?'স্থির':'Paused'):boarding?(bn?'প্ল্যাটফর্মে':'At platform'):
      Number.isFinite(soon)?(bn?'আসছে '+Math.ceil(soon)+' সে':'Arrives in '+Math.ceil(soon)+'s'):(bn?'পথে':'In transit');
    const title=location+' · '+eta+(bn?' · সিমুলেশন':' · Simulated');
    if(simStatus.textContent!==title){simStatus.textContent=title;simStatus.title=title}
  }
  return cars.length;
}
