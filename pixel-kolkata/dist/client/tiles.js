import {airportVisible,paintAirport,distantVenues} from './venues.js';
import {visibleTiles,tileBox,prepareDraw} from './deep-zoom.bundle.js';
import {project,unproject} from './city.js';
const size=512,margin=64,detailZoom=.31;
// Bound the backing store on large displays. Use even tile dimensions for exact seam alignment.
export const density=()=>Math.min(1,1440/innerWidth,1080/innerHeight);
export function cityTiles(places,ready,fail){
  const cache=new Map(),pending=new Set();
  const pool=[];
  let airport,buildingPreview=false,previewFailed=false;
  function prepareAirport(){
    if(previewFailed||buildingPreview||airport?.art===style)return;
    buildingPreview=true;
    if(pool[0].ready)pool[0].worker.postMessage({airport:true,art:style});
  }
  const previews=new Map(),recent=new Set();
  window.addEventListener('offline-cache-ready',()=>navigator.serviceWorker.controller?.postMessage([...recent]));
  const starter=new Image();starter.src='start.webp';starter.onload=ready;
  let preview;
  function focus(p,at){
    if(!p?.note){preview=undefined;return}
    if(!previews.has(p.id)){
      const image=new Image();
      image.decoding='async';
      if(p===places[0]){
        image.fetchPriority='low';
        image.src='start.webp';
      }else image.src='previews/'+p.id+'.webp';
      image.onload=ready;
      previews.set(p.id,image);
      if(previews.size>5)previews.delete(previews.keys().next().value);
    }
    preview={...at,v:at.previewV??at.v,z:p.z*.62,image:previews.get(p.id),home:p===places[0]};
  }
  let wants=[],last=[],next=[],fadeStart=0,style=true,flipping=false,coverage,lastCoverage;
  const atlas=new Image();
  atlas.decoding='async';
  atlas.onerror=()=>fail('City overview unavailable');
  atlas.onload=()=>atlas.decode().catch(()=>{}).then(ready);
  const roadMask=document.createElement('canvas'),mask=roadMask.getContext('2d');
  const motion={roads:roadMask,vehicles:[],lights:[],deckIds:[]};
  const extra={};
  const keySet=new Set();
  let previousDraw='',version=0,lastRequest='';
  const schedule=()=>{
    for(const slot of pool){
      if(slot.busy)continue;
      const item=wants.find(a=>!pending.has(a.key)&&!cache.has(a.key));
      if(!item)break;
      pending.add(item.key);slot.busy=true;slot.worker.postMessage(item);
    }
  };
  for(let i=0;i<Math.min(innerWidth<=680?2:3,Math.max(1,(navigator.hardwareConcurrency||4)-2));i++){
    const worker=new Worker(new URL('./tiles-worker.js',import.meta.url),{type:'module'});
    const slot={worker,busy:true};pool.push(slot);
    worker.onerror=e=>fail(e.message);
    worker.onmessage=({data:d})=>{
      if(d.airport){
        buildingPreview=false;
        if(d.failed){previewFailed=true;return}
        airport?.field.image.close();airport?.roofs.image.close();
        airport=d.preview;
        if(airport.art!==style)prepareAirport();
        else if(!next.length||next.some(t=>!cache.has(t.key)))ready();
        return;
      }
      if(d.geometry){recent.add('/'+d.geometry);return}
      slot.busy=false;
      if(d.ready){
        slot.ready=true;
        worker.postMessage({places});
        if(slot===pool[0]&&buildingPreview)worker.postMessage({airport:true,art:style});
        schedule();return;
      }
      pending.delete(d.key);
      if(d.error){fail(d.error);wants=wants.filter(a=>a.key!==d.key)}
      else cache.set(d.key,d);
      schedule();
      // A response for an abandoned view can stay cached without causing a
      // repaint or rebuilding the current view's traffic masks.
      if(keySet.has(d.key)){version++;ready()}
    };
  }
  function request(view,center,art){
    const [cx,cy]=center;
    const range=view.z<detailZoom?null:visibleTiles(view,center);
    const z=range?.z||0;
    const q=1;
    if(!atlas.src&&(!z||view.z<.6||last.length&&last[0].z!==z))atlas.src='overview.webp';
    if(style!==art){flipping=true;fadeStart=0;style=art}
    if(airportVisible(view,center)){
      prepareAirport();
      // Decode the background before the first outward wheel gesture.
      if(!atlas.src)atlas.src='overview.webp';
    }
    const focusX=view.u*z/size,focusY=view.v*z/size;
    const keyRange=[art,z,q,range?.left,range?.right,range?.up,range?.down].join('/');
    if(lastRequest===keyRange && next.length && next.every(t=>cache.has(t.key)||pending.has(t.key)))return;
    lastRequest=keyRange;
    const tiles=[];
    if(range)for(let i=range.left;i<=range.right;i++)
    for(let j=range.up;j<=range.down;j++){
      const key=[+art,z,i,j,q].join('/');
      tiles.push({level:range.level,key,i,j,z,art,size,margin,q,d:Math.hypot(i+.5-focusX,j+.5-focusY)});
    }
    tiles.sort((a,b)=>a.d-b.d);
    if(next.length&&next.every(a=>cache.has(a.key))&&next[0]?.art===style&&!flipping){
      last=next;lastCoverage=coverage;
    }
    next=tiles;wants=tiles;
    coverage=range;
    keySet.clear();
    for(const tile of [...last,...next])keySet.add(tile.key);
    for(const [key,item] of cache){
      if(cache.size<=Math.max(10,Math.ceil((innerWidth<680?27:54)/(q*q*.74+.26))))break;
      if(!keySet.has(key)){item.bitmap.close();item.roads?.close();item.rail?.close();item.decks?.close();cache.delete(key)}
    }
    schedule();
  }
  function overview(ctx,view,center,w0,h0){
    const [cx,cy]=center;
    if(atlas.naturalWidth){
      ctx.save();
      const scale=Math.SQRT1_2*view.z;
      ctx.transform(scale,-scale/2,scale,scale/2,cx-view.u*view.z,cy-view.v*view.z);
      const [px,py]=unproject(view.u,view.v);
      const span=(Math.max(cx,w0-cx)*.71+Math.max(cy,h0-cy)*1.42+32)/view.z;
      const x0=Math.max(0,Math.floor((px+12000-span)/5)),y0=Math.max(0,Math.floor((py+12000-span)/5));
      const w=Math.min(4800,Math.ceil((px+12000+span)/5))-x0,h=Math.min(4800,Math.ceil((py+12000+span)/5))-y0;
      ctx.imageSmoothingEnabled=false;
      if(w>0&&h>0)ctx.drawImage(atlas,x0,y0,w,h,x0*5-12000,y0*5-12000,w*5,h*5);
      ctx.restore();
    }
    // A camera can cross the detail boundary between tile requests. The
    // overview bitmap predates the airport. Paint venue vectors below any
    // ready tiles and above that bitmap on every exposed fallback frame.
    distantVenues(ctx,view,center,style,w0,h0,airport?.art===style);
  }
  // Reproject one overscanned background while a new level streams in. At
  // rest the overview uses its exact scale, and detail comes from the tiles.
  let backdrop;
  function drawFallback(ctx,view,center,moving,d){
    const [cx,cy]=center,{u,v,z}=view;
    const patch=airport?.art===style&&airportVisible(view,center);
    // The surrounding atlas only has one sample per five metres. Keep a
    // stable projection of that background across the whole terminal-to-field
    // sweep. The airfield and roofs are reprojected independently below.
    const baseZoom=patch?Math.min(z,Math.max(.16,Math.min(.25,innerWidth/4650))):z;
    const pad=128, w=ctx.canvas.width+2*pad,h=ctx.canvas.height+2*pad;
    const scale=z/backdrop?.z;
    const x=cx+(backdrop?.u-u)*z-backdrop?.cx*scale;
    const y=cy+(backdrop?.v-v)*z-backdrop?.cy*scale;
    const valid=backdrop&&backdrop.style===style&&backdrop.atlas===atlas.naturalWidth&&backdrop.patch===patch&&
      backdrop.canvas.width===w&&backdrop.canvas.height===h&&backdrop.d===d;
    const sharp=Math.abs(baseZoom/backdrop?.z-1)<.0001;
    const maxScale=patch?12:airportVisible(view,center)?1.35:2.25;
    if(valid&&(sharp||moving&&scale>=.65&&scale<=maxScale)&&x<=0&&y<=0&&x+w*scale/d>=innerWidth&&y+h*scale/d>=innerHeight){
      ctx.drawImage(backdrop.canvas,x,y,w*scale/d,h*scale/d);
      return;
    }
    const canvas=backdrop?.canvas||document.createElement('canvas');
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const g=canvas.getContext('2d');
    g.resetTransform();g.clearRect(0,0,w,h);g.scale(d,d);
    backdrop={canvas,style,patch,atlas:atlas.naturalWidth,u,v,z:baseZoom,d,cx:cx+pad/d,cy:cy+pad/d};
    overview(g,backdrop,[backdrop.cx,backdrop.cy],w/d,h/d);
    const k=z/baseZoom;
    ctx.drawImage(canvas,cx-backdrop.cx*k,cy-backdrop.cy*k,w*k/d,h*k/d);
  }
  function draw(ctx,view,center,external){
    const [cx,cy]=center;
    prepareDraw(view,center);
    const complete=next.every(a=>cache.has(a.key));
    const tiled=view.z>=detailZoom;
    // An opaque cached grid can cover missing tiles at a different level.
    // Check its projected edges before doing any work on the overview.
    function covers(range){
      if(!tiled||!range)return false;
      const {level,left,right,up,down}=range;
      const [x,y,len]=tileBox(level,left,up);
      return x<=0&&y<=0&&x+len*(right-left+1)>=innerWidth&&y+len*(down-up+1)>=innerHeight;
    }
    const currentCovered=complete&&!flipping&&covers(coverage);
    const usePrevious=flipping||last.length>0&&last[0].art===style&&last[0].z>=view.z*.4;
    const previousCovered=!currentCovered&&usePrevious&&covers(lastCoverage);
    const underlay=!currentCovered&&!previousCovered;
    const ratio=ctx.canvas.width/innerWidth;
    const floor=n=>Math.round(n*ratio)/ratio;
    const showPreview=underlay&&preview&&view.z>preview.z*.32&&
      (preview.home?starter.naturalWidth:tiled&&preview.image.naturalWidth);
    const pw=showPreview?(preview.home?1100:preview.image.naturalWidth)*view.z/preview.z:0;
    const ph=showPreview?(preview.home?970:preview.image.naturalHeight)*view.z/preview.z:0;
    const px=showPreview?cx+(preview.u-view.u)*view.z-pw/2:0;
    const py=showPreview?cy+(preview.v-view.v)*view.z-ph/2:0;
    const previewCovered=showPreview&&px<=0&&py<=0&&px+pw>=innerWidth&&py+ph>=innerHeight;
    // Prepare the broad map once beneath the first terminal frame. The
    // first zoom-out should only need cached imagery, even on a cold visit.
    const inAirport=airport?.art===style&&airportVisible(view,center);
    const warm=inAirport&&!external&&atlas.naturalWidth&&(!backdrop?.patch||!backdrop.atlas);
    if(warm||underlay&&!previewCovered){
      drawFallback(ctx,view,center,external||!complete,ratio);
      if(inAirport)paintAirport(ctx,view,center,airport);
    }
    ctx.imageSmoothingEnabled=false;
    ctx.imageSmoothingQuality='low';
    if(showPreview)ctx.drawImage(preview.home?starter:preview.image,px,py,pw,ph);
    let fade=1;
    if(flipping){
      if(!complete)fade=0;
      else{
        if(!fadeStart)fadeStart=performance.now();
        fade=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-fadeStart)/330);
        if(fade===1)flipping=false;else ready();
      }
    }
    const signature=[view.u,view.v,view.z,cx,cy,version,!!flipping,next[0]?.key,next.length].join('_');
    const update=complete&&!external&&!flipping&&previousDraw!==signature;
    const cars=new Map(),lights=[],deckIds=new Set();
    if(update){
      previousDraw=signature;
      if(roadMask.width!==innerWidth||roadMask.height!==innerHeight){roadMask.width=innerWidth;roadMask.height=innerHeight}
      mask.clearRect(0,0,innerWidth,innerHeight);mask.imageSmoothingEnabled=false;
      motion.rail=motion.decks=null;
    }
    function layer(tiles,alpha,active){
      if(!alpha||!tiled)return;
      ctx.globalAlpha=alpha;
      for(const tile of tiles){
        const entry=cache.get(tile.key);
        if(!entry)continue;
        const {i,j,z,bitmap,roads,vehicles}=entry;
        const [x,y,len]=tileBox(tile.level,i,j);
        if(x>innerWidth||y>innerHeight||x+len<0||y+len<0)continue;
        const box=[floor(x),floor(y),floor(x+len)-floor(x),floor(y+len)-floor(y)];
        ctx.drawImage(bitmap,...box);
        if(!active||!update||flipping)continue;
        if(roads)mask.drawImage(roads,...box);
        for(const kind of ['rail','decks'])if(entry[kind]){
          const m=extra[kind]??=document.createElement('canvas').getContext('2d');
          if(!motion[kind]){
            motion[kind]=m.canvas;
            if(m.canvas.width!==innerWidth||m.canvas.height!==innerHeight){
              m.canvas.width=innerWidth;m.canvas.height=innerHeight;
            }
            m.clearRect(0,0,innerWidth,innerHeight);
          }
          m.drawImage(entry[kind],...box);
        }
        for(const key of entry.deckIds||[])deckIds.add(key);
        for(const car of vehicles)cars.set(car.seed+'_'+car.x,car);
        lights.push(...entry.lights);
      }
      ctx.globalAlpha=1;
    }
    if(tiled&&!currentCovered){
      if(usePrevious&&last!==next)layer(last,1,false);
      if(!complete&&!flipping&&next.length)layer([...cache.values()].filter(t=>t.art===style&&t.z===next[0].z&&!keySet.has(t.key)),1,false);
    }
    layer(next,fade,true);
    if(update){motion.vehicles=[...cars.values()];motion.lights=lights;motion.deckIds=[...deckIds]}
    if(complete&&!flipping&&!external&&next.length){last=next;lastCoverage=coverage}
    return complete&&(view.z>=detailZoom?next.length>0:!!atlas.naturalWidth);
  }
  return {request,draw,motion,focus,hasPreview:()=>!!preview?.image.naturalWidth||!!(preview?.home&&starter.naturalWidth)};
}
