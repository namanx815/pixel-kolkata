import {distantVenues} from './venues.js';
import {visibleTiles,tileBox,prepareDraw} from './deep-zoom.bundle.js';
import {project,unproject} from './city.js';
const size=512,margin=64;
// Bound the backing store on large displays. Use even tile dimensions for exact seam alignment.
export const density=()=>Math.min(1,1440/innerWidth,1080/innerHeight);
export function cityTiles(places,ready,fail){
  const cache=new Map(),pending=new Set();
  const pool=[];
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
  let wants=[],last=[],next=[],fadeStart=0,style=true,flipping=false,coverage;
  const atlas=new Image();
  atlas.onerror=()=>fail('City overview unavailable');
  atlas.onload=()=>ready();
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
      if(d.geometry){recent.add('/'+d.geometry);return}
      slot.busy=false;
      if(d.ready){worker.postMessage({places});schedule();return}
      pending.delete(d.key);
      if(d.error){fail(d.error);wants=wants.filter(a=>a.key!==d.key)}
      else{cache.set(d.key,d);version++}
      schedule();ready();
    };
  }
  function request(view,center,art){
    const [cx,cy]=center;
    const range=view.z<.31?null:visibleTiles(view,center);
    const z=range?.z||0;
    const q=1;
    if(!atlas.src&&(!z||view.z<.6||last.length&&last[0].z!==z))atlas.src='overview.webp';
    if(style!==art){flipping=true;fadeStart=0;style=art}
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
    if(next.length&&next.every(a=>cache.has(a.key))&&next[0]?.art===style&&!flipping)last=next;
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
  function draw(ctx,view,center,external){
    const [cx,cy]=center;
    prepareDraw(view,center);
    const complete=next.every(a=>cache.has(a.key));
    const fallback=!complete||view.z<.31||flipping||!next.length||next[0].z/view.z>1.25||next[0].z/view.z<.8||!next.some(a=>Math.floor(view.u*a.z/size)===a.i&&Math.floor(view.v*a.z/size)===a.j);
    // During a warm drag the cached grid often covers the whole canvas.
    // Avoid repainting the overview and preview underneath opaque tiles.
    let underlay=fallback||external;
    if(underlay&&complete&&!flipping&&coverage&&view.z>=.31){
      const {level,left,right,up,down}=coverage;
      const [x,y,len]=tileBox(level,left,up);
      underlay=x>0||y>0||x+len*(right-left+1)<innerWidth||y+len*(down-up+1)<innerHeight;
    }
    const ratio=ctx.canvas.width/innerWidth;
    const floor=n=>Math.round(n*ratio)/ratio;
    if(atlas.naturalWidth&&underlay){
      ctx.save();
      const scale=Math.SQRT1_2*view.z;
      ctx.transform(scale,-scale/2,scale,scale/2,cx-view.u*view.z,cy-view.v*view.z);
      const [px,py]=unproject(view.u,view.v);
      const span=(innerWidth*.36+innerHeight*.72+240)/view.z;
      const x0=Math.max(0,Math.floor((px+12000-span)/5)),y0=Math.max(0,Math.floor((py+12000-span)/5));
      const w=Math.min(4800,Math.ceil((px+12000+span)/5))-x0,h=Math.min(4800,Math.ceil((py+12000+span)/5))-y0;
      ctx.imageSmoothingEnabled=false;
      if(w>0&&h>0)ctx.drawImage(atlas,x0,y0,w,h,x0*5-12000,y0*5-12000,w*5,h*5);
      ctx.restore();
    }
    ctx.imageSmoothingEnabled=false;
    ctx.imageSmoothingQuality='low';
    if(preview?.home&&starter.naturalWidth&&underlay&&view.z>preview.z*.32){
      const w=1100*view.z/preview.z,h=970*view.z/preview.z;
      ctx.drawImage(starter,cx+(preview.u-view.u)*view.z-w/2,cy+(preview.v-view.v)*view.z-h/2,w,h);
    }
    if(!preview?.home&&preview?.image.naturalWidth&&underlay&&view.z>=.31&&view.z>preview.z*.32){
      const w=preview.image.naturalWidth*view.z/preview.z,h=preview.image.naturalHeight*view.z/preview.z;
      const x=cx+(preview.u-view.u)*view.z,y=cy+(preview.v-view.v)*view.z;
      ctx.drawImage(preview.image,x-w/2,y-h/2,w,h);
    }
    let fade=1;
    if(flipping){
      if(!complete)fade=0;
      else{
        if(!fadeStart)fadeStart=performance.now();
        fade=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-fadeStart)/330);
        if(fade===1)flipping=false;else ready();
      }
    }
    const tiled=view.z>=.28;
    const signature=[view.u,view.v,view.z,cx,cy,version,!!flipping,next[0]?.key,next.length].join('_');
    const update=!external&&previousDraw!==signature;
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
    if(!complete||flipping||(external&&underlay)){
      if(last!==next)layer(last,1,false);
      if(!complete&&!flipping&&next.length)layer([...cache.values()].filter(t=>t.art===style&&t.z===next[0].z&&!keySet.has(t.key)),1,false);
    }
    layer(next,fade,true);
    if(!next.length&&view.z<.31)distantVenues(ctx,view,center,style);
    if(update){motion.vehicles=[...cars.values()];motion.lights=lights;motion.deckIds=[...deckIds]}
    if(complete&&!flipping&&!external)last=next;
    return complete&&(view.z>=.31?next.length>0:!!atlas.naturalWidth);
  }
  return {request,draw,motion,focus,hasPreview:()=>!!preview?.image.naturalWidth||!!(preview?.home&&starter.naturalWidth)};
}
