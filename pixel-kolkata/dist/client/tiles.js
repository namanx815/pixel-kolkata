import {project,unproject} from './city.js';
const size=512,margin=64;
// Bound the backing store on large displays. Use even tile dimensions for exact seam alignment.
export const density=()=>Math.max(1,Math.min(2,devicePixelRatio||1,Math.sqrt(3400000/(innerWidth*innerHeight))));
export function cityTiles(places,ready,fail){
  const cache=new Map(),pending=new Set();
  const pool=[];
  const previews=new Map();
  let preview;
  function focus(p,at){
    if(!p?.note){preview=undefined;return}
    if(!previews.has(p.id)){
      const image=new Image();
      image.decoding='async';
      image.src='previews/'+p.id+'.webp';
      image.onload=ready;
      previews.set(p.id,image);
      if(previews.size>5)previews.delete(previews.keys().next().value);
    }
    preview={...at,z:p.z*.62,image:previews.get(p.id)};
  }
  let wants=[],last=[],next=[],fadeStart=0,style=true,flipping=false;
  const atlas=new Image();atlas.src='overview.webp';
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
  for(let i=0;i<Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-2));i++){
    const worker=new Worker(new URL('./tiles-worker.js',import.meta.url),{type:'module'});
    const slot={worker,busy:true};pool.push(slot);
    worker.onerror=e=>fail(e.message);
    worker.onmessage=({data:d})=>{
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
    const z=view.z<.31?0:Math.max(.3125,Math.min(12,1.25*2**(Math.round(Math.log2(view.z/1.25)*2)/2)));
    const q=Math.max(1,Math.min(2,Math.round(density()*4)/4));
    if(style!==art){flipping=true;fadeStart=0;style=art}
    const focusX=view.u*z/size,focusY=view.v*z/size;
    const keyRange=[art,z,q,Math.floor(focusX-cx*z/view.z/size),Math.floor(focusX+(innerWidth-cx)*z/view.z/size),
      Math.floor(focusY-cy*z/view.z/size),Math.floor(focusY+(innerHeight-cy)*z/view.z/size)].join('/');
    if(lastRequest===keyRange && next.length && next.every(t=>cache.has(t.key)||pending.has(t.key)))return;
    lastRequest=keyRange;
    const tiles=[];
    if(z)for(let i=Math.floor(focusX-cx*z/view.z/size);i<=Math.floor(focusX+(innerWidth-cx)*z/view.z/size);i++)
    for(let j=Math.floor(focusY-cy*z/view.z/size);j<=Math.floor(focusY+(innerHeight-cy)*z/view.z/size);j++){
      const key=[+art,z,i,j,q].join('/');
      tiles.push({key,i,j,z,art,size,margin,q,d:Math.hypot(i+.5-focusX,j+.5-focusY)});
    }
    tiles.sort((a,b)=>a.d-b.d);
    if(next.length&&next.every(a=>cache.has(a.key))&&next[0]?.art===style&&!flipping)last=next;
    next=tiles;wants=tiles;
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
    const complete=next.every(a=>cache.has(a.key));
    const fallback=!complete||view.z<.31||flipping||!next.length||next[0].z/view.z>1.25||next[0].z/view.z<.8||!next.some(a=>Math.floor(view.u*a.z/size)===a.i&&Math.floor(view.v*a.z/size)===a.j);
    const ratio=ctx.canvas.width/innerWidth;
    const floor=n=>Math.round(n*ratio)/ratio;
    if(atlas.naturalWidth&&(fallback||external)){
      ctx.save();
      const scale=Math.SQRT1_2*view.z;
      ctx.transform(scale,-scale/2,scale,scale/2,cx-view.u*view.z,cy-view.v*view.z);
      const [px,py]=unproject(view.u,view.v);
      const span=(innerWidth*.36+innerHeight*.72+240)/view.z;
      const x0=Math.max(0,Math.floor((px+12000-span)/5)),y0=Math.max(0,Math.floor((py+12000-span)/5));
      const w=Math.min(4800,Math.ceil((px+12000+span)/5))-x0,h=Math.min(4800,Math.ceil((py+12000+span)/5))-y0;
      ctx.imageSmoothingEnabled=true;
      if(w>0&&h>0)ctx.drawImage(atlas,x0,y0,w,h,x0*5-12000,y0*5-12000,w*5,h*5);
      ctx.restore();
    }
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='low';
    if(preview?.image.naturalWidth&&(fallback||external)&&view.z>preview.z*.32){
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
        const len=size*view.z/z;
        const x=cx-view.u*view.z+i*len,y=cy-view.v*view.z+j*len;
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
    if((!complete||flipping||external)&&last!==next)layer(last,1,false);
    layer(next,fade,true);
    if(update){motion.vehicles=[...cars.values()];motion.lights=lights;motion.deckIds=[...deckIds]}
    if(complete&&!flipping&&!external)last=next;
    return complete&&(view.z>=.31?next.length>0:!!atlas.naturalWidth);
  }
  return {request,draw,motion,focus,hasPreview:()=>!!preview?.image.naturalWidth};
}
