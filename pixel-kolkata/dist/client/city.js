import {venuePass,replaced,airways,crossingDeck} from './venues.js';
import {marketDay,marketFront} from './bazaars.js';
import {parkGround,plantBeds,parkItems} from './gardens.js';
import {clockTower} from './street-sculpture.js';
import {blocks,heritage as heritageBlock} from './heritage-blocks.js';
import {loadRealm,roadMarks,furniture} from './public-realm.js';
import {buildings, heightOf, drawStructure} from './structures.js';
import {elevatedScene, stationBuildings, streetData, railClearance} from './elevated.js';
import {frontage,terrace,streetside,person} from './street-art.js';
import {crossings,roadScene} from './crossings.js';
import {traffic} from './vehicles.js';
// Map coordinates are metres east and south of the source origin.
export const project = (x, y) => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2 / 2];
export const unproject = (u, v) => [u * Math.SQRT1_2 - v * Math.SQRT2, u * Math.SQRT1_2 + v * Math.SQRT2];
const limit = 12000;
const cache = new Map();

export async function data(file) {
  const path='data/'+file+'.dat';
  let response;
  for(let attempt=0;attempt<2;attempt++){
    try{
      response=await fetch(path);
      if(response.status<500||attempt||!navigator.onLine)break;
    }catch(error){
      if(attempt||!navigator.onLine)throw error;
    }
    await new Promise(resume=>setTimeout(resume,180));
  }
  if(typeof document==='undefined'&&response.ok)self.postMessage({geometry:path});
  if (!response.ok) throw new Error('Map data unavailable: ' + file);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}

function cell(key) {
  if (!cache.has(key)) {
    const request = data(key).then(rows => rows.map(([kind, id, height, pts]) => {
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (let i = 0; i < pts.length; i += 2) {
        const [x, y] = project(pts[i], pts[i + 1]);
        pts[i] = x;
        pts[i + 1] = y;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      return {kind, id, height, pts, left, top, right, bottom};
    })).catch(error => { cache.delete(key); throw error; });
    cache.set(key,request);
  }
  return cache.get(key);
}

function surface(width, height) {
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(Math.ceil(width),Math.ceil(height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas;
}

function image(url) {
  const resource={};let ready;
  resource.decode=()=>ready??=fetch(url).then(r=>{
    if(!r.ok)throw Error('Image unavailable');
    return r.blob();
  }).then(blob=>createImageBitmap(blob)).then(bitmap=>resource.bitmap=bitmap)
    .catch(error=>{ready=null;throw error});
  return resource;
}

let overview;
const sprites = image('landmarks.webp');
const heritage = image('heritage.webp');
const courtyards = await (await fetch('data/courtyards.json')).json();
for (const rings of Object.values(courtyards)) {
  for (const ring of rings) {
    for (let i=0; i<ring.length; i+=2) [ring[i],ring[i+1]]=project(ring[i],ring[i+1]);
  }
}
export const art = {
  w36165294: [5, 0, 619, 602, 125, .76],
  w112025097: [663, 20, 582, 575, 74, .77],
  r3501020: [4, 666, 617, 555, 253, .70],
  w291865633: [88, 0, 523, 633, 137, .78, heritage],
  w356008793: [635, 0, 619, 630, 59, .78, heritage],
  w146081534: [28, 640, 575, 614, 60, .79, heritage],
};

function hash(x, y = 0) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function path(ctx, pts, lift = 0) {
  ctx.beginPath();
  for (let i=0; i<pts.length; i+=2) ctx.lineTo(pts[i], pts[i+1] - lift);
}

function stroke(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill();
}

function oval(ctx, x, y, w, h, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, 2*Math.PI);
  fill(ctx, color);
}

function treeSprite(seed) {
  const canvas = surface(32, 38);
  const ctx = canvas.getContext('2d');
  const palettes = [
    ['#224f45','#397349','#5b9c45','#8cbb4f','#b9d75b'],
    ['#23544b','#2b7757','#45a366','#74bc61','#a5d777'],
    ['#234846','#30634e','#408751','#60a951','#96c85a'],
    ['#425437','#758134','#a2ab32','#becd47','#e0db67'],
    ['#624140','#ac4937','#d86137','#f07d37','#ffb14b']
  ];
  if(seed%8===5){
    ctx.fillStyle='#74482f';ctx.fillRect(14,11,3,25);ctx.fillStyle='#b5894f';ctx.fillRect(14,12,1,24);
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25;
      for(let j=0;j<14;j++){
        const x=15+Math.cos(a)*j,y=11+Math.sin(a)*j*.58-4*Math.sin(j*.24);
        ctx.fillStyle=['#164737','#28664a','#387e4b','#6fa642'][i%4];
        ctx.fillRect(x|0,y|0,3,Math.ceil(1+4*Math.sin(j*.23)));
      }
    }
    return canvas;
  }
  const palette = palettes[seed%13===12 ? 4 : seed%4];
  const r = (n) => hash(seed*33+12,n);
  ctx.fillStyle = '#513c39';
  ctx.fillRect(14,19,4,17);
  ctx.fillStyle = '#966346';
  ctx.fillRect(15,24,1,11);
  for (let k=0; k<8; k++) {
    const x = Math.floor(16 + (k===7 ? -2 : 15*r(k)-8));
    const y = Math.floor(20 - k*1.8 + r(k+10)*3);
    const rad = 5 + Math.floor(r(49+k)*4);
    for(let j=-rad;j<=rad;j++) {
      const width = Math.round(Math.sqrt(rad*rad-j*j));
      for(let i=-width;i<=width;i++) {
        const light = -(i+j)/rad + r(i+40*j+100*k)*.64 + k*.09;
        let shade = i*i+j*j>(rad-1)*(rad-1) ? 0 : light>1.63?4:light>1?3:light>.15?2:1;
        if (shade===0 && k>1 && i<=0 && j<=0) shade=3;
        ctx.fillStyle=palette[shade];
        ctx.fillRect(x+i,y+j,1,1);
      }
    }
  }
  return canvas;
}
const trees = Array.from({length:39},(_,i)=>treeSprite(i));

const taggedPalette={
  white:['#fcf2da','#c4b9b6','#dfdbcc'], '#fffdd0':['#fff4c9','#d8bd95','#dccbb7'],
  cyan:['#99dad7','#76a3aa','#c2d3c9'],yellow:['#f6cf6c','#bd8354','#d5b091'],
  red:['#c4654f','#893f44','#b68575'],pink:['#f2b19c','#b47871','#c8968a'],
  brick:['#bd714a','#84453c','#bb8471'],blue:['#8fb9cc','#557d98','#91b4c3'],
  glass:['#89bec3','#3f6682','#99aeb5'],concrete:['#c7c2b5','#998e85','#bdb7a4']
};
const roofs = [
  ['#e3b48b','#aa7968','#d7c1a7'], ['#cf937d','#a7655c','#d1ae97'],
  ['#efd3a2','#b99372','#e1d4bd'], ['#d2bda0','#a78279','#d7cbb5'],
  ['#b1c9b3','#779c92','#dbe0cf'], ['#efd090','#b37e56','#d4bda0'],
  ['#dca6a0','#aa797b','#e8cac0'], ['#b6c9d1','#7b89a3','#dfdfda'],
  ['#e1dcd0','#a6a09c','#c4b9a9'], ['#c8c3d0','#8f849a','#dbd1c3'],
  ['#d8b693','#966d61','#bd917d'], ['#b0c8cb','#6e8a96','#c3c3bb']
];

function paintBuilding(ctx, obj, scale) {
  const {pts, top, bottom, left, right, lift, seed} = obj;
  if(blocks[obj.id]&&scale>.64)return heritageBlock(ctx,obj,courtyards[obj.id]||[],scale);
  if(obj.profile && scale>=.48){
    drawStructure(ctx,obj,scale,courtyards[obj.id]||[]);
    return;
  }
  const [shape,material,paint]=obj.roofInfo||[];
  const [light,dark,roof]=taggedPalette[paint]||taggedPalette[material]||roofs[seed % roofs.length];
  const line = Math.max(.26, .7/scale);
  if (scale < .48) {
    path(ctx,pts,lift*.5);
    fill(ctx,roof);
    stroke(ctx,dark,1.2);
    return;
  }
  const walls = [];
  let winding=0;
  for(let k=2;k<pts.length;k+=2)winding+=pts[k-2]*pts[k+1]-pts[k]*pts[k-1];
  for (let i=2; i<pts.length; i+=2) {
    const x = pts[i-2], y = pts[i-1], endX = pts[i], endY = pts[i+1];
    if (Math.abs(endX-x)>.1 && (endX-x)*winding<0) walls.push({x,y,endX,endY});
  }
  walls.sort((a,b)=>a.y+a.endY-b.y-b.endY);
  const main=walls.reduce((m,f)=>!m||Math.abs(f.endX-f.x)>Math.abs(m.endX-m.x)?f:m,null);
  for (const f of walls) {
    const {x,y,endX,endY}=f;
    const dx = endX-x, dy = endY-y;
    const bright = dx*dy>0;
    path(ctx,[x,y,endX,endY,endX,endY-lift,x,y-lift,x,y]);
    fill(ctx,bright ? light : dark);
    stroke(ctx,'#5f5160',line);
    if (scale<.65 || Math.abs(dx)<2.4) continue;
    const stories = Math.min(22,Math.max(1,Math.round(lift/3.55)));
    const n = Math.min(75,Math.floor(Math.abs(dx)/2.7));
    ctx.save();
    ctx.transform(dx,dy,0,1,x,y-lift);
    const h = lift/stories;
    for (let j=0;j<stories;j++) {
      ctx.fillStyle = bright?'#fff6df7a':'#442d362b';
      ctx.fillRect(0,j*h,1,.28);
      for (let k=0;k<n;k++) {
        const u = (k+.25)/n, v=j*h+h*.28;
        ctx.fillStyle = bright?'#46536b':'#44415a';
        ctx.fillRect(u,v,.49/n,h*.48);
        if (scale>1) {
          ctx.fillStyle = bright?'#8daaba':'#7c879f';
          ctx.fillRect(u,v+h*.08,.38/n,h*.19);
          ctx.fillStyle = bright?'#fff0b9':'#edb798';
          ctx.fillRect(u-.08/n,v+h*.48,.65/n,.25);
        }
      }
    }
    ctx.restore();
    frontage(ctx,f,obj,scale,f===main,obj.front);
  }
  const holes=courtyards[obj.id]||[];
  path(ctx,pts,lift);
  for(const ring of holes){
    ctx.moveTo(ring[0],ring[1]-lift);
    for(let i=2;i<ring.length;i+=2)ctx.lineTo(ring[i],ring[i+1]-lift);
    ctx.closePath();
  }
  ctx.fillStyle=roof;
  ctx.fill('evenodd');
  stroke(ctx,'#746068',line);
  for(const ring of holes){
    path(ctx,ring,lift);
    fill(ctx,obj.id==='r2072813'||obj.id==='r3501020'?'#80ac50':'#b9a88c');
    ctx.save();
    ctx.clip();
    stroke(ctx,'#735769',Math.min(20,lift*.85));
    stroke(ctx,'#e0b98b',2.5);
    ctx.restore();
  }
  if (holes.length || scale<.7) return;
  path(ctx,pts,lift);
  ctx.save();
  ctx.clip();
  stroke(ctx,'#fff2d6',line*3);
  stroke(ctx,'#836d72',line);
  const x=(left+right)/2, y=(bottom+top)/2-lift;
  const w=Math.min(6,(right-left)*.25), d=w*.45;
  if(shape==='dome'){
    oval(ctx,x,y,w*1.33,w*.74,'#725950');oval(ctx,x,y-w*.36,w,w*.89,light);
    oval(ctx,x-w*.29,y-w*.66,w*.42,w*.32,'#fff4d9');ctx.restore();return;
  }
  if(['pyramidal','hipped','gabled','skillion'].includes(shape)){
    const ridge=y-(bottom-top)*.21;
    path(ctx,[left,bottom-lift,x,ridge,right,top-lift,right,bottom-lift]);
    fill(ctx,'#93584a');stroke(ctx,'#efd4aa',.43);
    path(ctx,[left,bottom-lift,x,ridge,right,top-lift,left,top-lift]);
    fill(ctx,'#cf835c');stroke(ctx,'#fff0c1',.4);
    ctx.restore();return;
  }
  // Scatter small service housings, roof tiles and solar panels.
  const area=(right-left)*(bottom-top);
  for(let i=0;i<Math.min(120,area/80);i++){
    const ax=left+(right-left)*hash(seed,i+1),ay=top+(bottom-top)*hash(seed+61,i)-lift;
    const style=hash(seed+83,i);
    if(style<.68) {
      ctx.fillStyle=style>.37?'#a2735b28':'#ffffef5c';
      ctx.fillRect(ax,ay,1.8+style*5,.55);
    } else if(style<.84 && area>350) {
      path(ctx,[ax,ay,ax+3,ay-1.5,ax+6,ay,ax+3,ay+1.5]);
      fill(ctx,'#867373');
      path(ctx,[ax,ay-1.4,ax+3,ay-2.9,ax+6,ay-1.4,ax+3,ay+.1]);
      fill(ctx,style>.76?'#f1ca9a':'#7d9fba');
      stroke(ctx,'#887272',.4);
    } else if (style>.965) {
      ctx.fillStyle='#4f4950';
      ctx.fillRect(ax-1.3,ay-2,2.6,2.3);
      oval(ctx,ax,ay-2,1.3,.65,'#7c7775');
    }
  }
  if (w>1.6 && seed%3!==1) {
    const stair=w*.64;
    path(ctx,[x-stair,y,x,y-d*.64,x+stair,y,x,y+d*.64]);
    fill(ctx,'#bca294');
    ctx.save();ctx.translate(0,-1.84);
    path(ctx,[x-stair,y,x,y-d*.64,x+stair,y,x,y+d*.64]);
    fill(ctx,seed%7===0?'#6799ae':'#e8d6b9');
    stroke(ctx,'#9f8071',line*.8);
    ctx.restore();
  }
  path(ctx,pts,lift);terrace(ctx,obj,scale,hash);
  ctx.restore();
}

export const car=traffic;

// Ring and crossing arches share OSM relation 17304258 and way 1257433858.
// Their heights and ornamental detailing are illustrative.
function gateway(ctx,x,y,illustrated){
  const beams=[[9417,-2104],[9483,-2087],[9399,-2036],[9468,-2021]].map(p=>project(...p)).sort((a,b)=>a[1]-b[1]);
  const drawArch=([ax,ay])=>{
    ctx.beginPath();ctx.moveTo(ax,ay);
    ctx.bezierCurveTo(ax+(x-ax)*.47,ay-28,x-(x-ax)*.24,y-45,x,y-45);
    stroke(ctx,'#574f57',3.2);stroke(ctx,'#ede3cf',2.35);stroke(ctx,'#fffbdf',.8);
  };
  beams.slice(0,2).forEach(drawArch);
  for(let j=0;j<6;j++){
    ctx.beginPath();ctx.ellipse(x,y-23-j,29,14.5,0,0,2*Math.PI);
    stroke(ctx,j===0?'#544754':j===5?'#faf0d9':illustrated?'#49929e':'#7d98a3',5.5);
  }
  if(illustrated)for(let i=0;i<66;i++){
    const a=i*Math.PI/33,px=x+31.5*Math.cos(a),py=y-28+15.75*Math.sin(a);
    path(ctx,[px,py,px,py+4]);stroke(ctx,'#c7e1d6',.45);
  }
  beams.slice(2).forEach(drawArch);
}
function colonnade(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  const corner=(i,j,h)=>[i+j,(j-i)*.5-h];
  function slab(z,dx,dy,color){
    path(ctx,[...corner(-dx,-dy,z),...corner(dx,-dy,z),...corner(dx,dy,z),...corner(-dx,dy,z),...corner(-dx,-dy,z)]);
    fill(ctx,color);stroke(ctx,'#877968',.36);
  }
  slab(0,12,5,'#b8a386');slab(.65,11,4.8,'#dacbb3');slab(1.15,10.6,4.4,'#fff3d5');
  for(const row of [-3.5,3.5])for(const n of [-9.5,-7,-4.5,-2,2,4.5,7,9.5]){
    const [u,v]=corner(n,row,1);
    ctx.fillStyle='#a8947f';ctx.fillRect(u-.75,v-9,1.55,9);
    ctx.fillStyle='#fff5d9';ctx.fillRect(u-.75,v-9,.93,9);
    ctx.fillStyle='#ffefd3';ctx.fillRect(u-1,v-9,2,.6);ctx.fillRect(u-1,v-.5,2,.6);
  }
  for(const z of [10,10.55,11.1,11.6])slab(z,10.8,4.7,z===11.6?'#fff8de':'#dcc9ad');
  ctx.restore();
}
function ferry(ctx,x,y,size) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  for(const offset of [-1,1]) {
    path(ctx,[8,4,26,13+offset*7,47,20+offset*11]);
    stroke(ctx,'#aedfd9',1.6);
  }
  path(ctx,[-17,-5,-16,-9,-9,-10,19,3,15,10,10,10,-13,0]);
  fill(ctx,'#31475b');stroke(ctx,'#30506b',1.4);
  path(ctx,[-17,-9,-12,-12,19,1,13,7,-16,-6]);
  fill(ctx,'#ef9c4b');
  path(ctx,[-10,-10,12,0,12,4,-10,-5]);
  fill(ctx,'#f7edbd');
  for(let i=0;i<6;i++){
    ctx.fillStyle='#3c586f';ctx.fillRect(-9+i*3.6,-9+i*1.6,2.3,2.4);
  }
  path(ctx,[-13,-11,-7,-14,17,-3,12,1]);
  fill(ctx,'#fff8de');stroke(ctx,'#31475b',.8);
  path(ctx,[-10,-13,-9,-17,-3,-15,-3,-10]);fill(ctx,'#127d81');stroke(ctx,'#31475b',.7);
  ctx.fillStyle='#fbd279';ctx.fillRect(-8,-15,3,2);
  for(let i=0;i<4;i++){
    ctx.beginPath();ctx.arc(-11+i*6,-5+i*2.65,1.3,0,Math.PI*2);
    ctx.strokeStyle='#283447';ctx.lineWidth=.75;ctx.stroke();
  }
  ctx.restore();
}

function paintOverview(ctx,scale) {
  ctx.save();
  ctx.transform(Math.SQRT1_2,-Math.SQRT1_2/2,Math.SQRT1_2,Math.SQRT1_2/2,0,0);
  ctx.fillStyle='#101924';
  ctx.fillRect(-limit, -limit+6/scale,24000,24000);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(overview.bitmap||overview,-limit,-limit,24000,24000);
  ctx.restore();
}

export async function renderCity(view,width,height,places,illustrated,pixel=1.45) {
  const {u,v,z}=view;
  const canvas=surface(width/pixel,height/pixel);
  canvas.vehicles=[];
  canvas.lights=[];
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const s=z/pixel, w=canvas.width/s, h=canvas.height/s;
  const l=u-w/2, t=v-h/2, r=l+w, b=t+h;
  ctx.setTransform(s,0,0,s,-l*s,-t*s);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  if(z<.27){
    overview??=image('overview.webp');
    await overview.decode();
    paintOverview(ctx,s);
    venuePass(ctx,{l,r,t,b,s},[],illustrated,true);
    return canvas;
  }
  const [x,y]=unproject(u,v);
  const radius=w*.354+h*.708+540;
  const region=radius<=1350&&Math.max(Math.abs(x),Math.abs(y))<14000;
  const keys=[region?'regions/'+Math.round(x/4000)+'_'+Math.round(y/4000):'wide'];
  for(let i=Math.max(-6,Math.floor((x-radius)/2000));i<=Math.min(5,Math.floor((x+radius)/2000));i++)
    for(let j=Math.max(-6,Math.floor((y-radius)/2000));j<=Math.min(5,Math.floor((y+radius)/2000));j++) keys.push(i+'_'+j);
  const [chunks,realm]=await Promise.all([Promise.all(keys.map(cell)),illustrated&&s>=.65?loadRealm():null]);
  if(cache.size>42) for(const key of cache.keys()) if(!keys.includes(key)) cache.delete(key);
  const layers={b:[],lane:[],path:[],street:[],avenue:[],rail:[],canal:[],water:[],green:[],pitch:[]};
  for (const chunk of chunks) for(const item of chunk){
    if(airways.has(item.id))continue;
    const pad=buildings[item.id]?.design?135:80;
    if(item.left>r+pad||item.right<l-pad||item.bottom<t-pad||item.top>b+306) continue;
    layers[item.kind].push(item);
  }
  const area={l,r,t,b,s};
  const nearby=realm?.query(area)||[];
  const objects=[],footprints=new Map();
  const corners=[[-limit,-limit],[4450,-limit],[4450,-13900],[8800,-13900],[8800,-limit],[limit,-limit],[limit,limit],[-limit,limit]];
  path(ctx,corners.flatMap(p=>project(...p)));
  ctx.closePath();
  ctx.clip();
  fill(ctx,'#e9d4b2');

  // Land, water, quays and paths form a mask for the ground detail pass.
  // A mapped campus envelope surrounds two independent building footprints.
  for(const o of layers.b)if(buildings[o.id]?.design==='plaza'){
    path(ctx,o.pts);fill(ctx,'#afc87e');stroke(ctx,'#f6daac',2.2);
    ctx.save();ctx.clip();stroke(ctx,'#619451',7);stroke(ctx,'#e5de9b',2.4);ctx.restore();
  }
  for (const kind of ['green','pitch','water','canal']) {
    if(kind==='water')venuePass(ctx,area,objects,illustrated);
    if(kind==='pitch'&&realm)plantBeds(ctx,nearby,area,objects);
    for(const f of layers[kind]) {
    path(ctx,f.pts);
    if(kind==='canal'){stroke(ctx,'#4ca6b9',8);continue;}
    if(kind==='water'){
      stroke(ctx,'#9d9a75',5);
      stroke(ctx,'#f2d897',3);
      fill(ctx,'#3fa8bb');
      ctx.save();
      ctx.clip();
      stroke(ctx,'#86d6c4',9);
      stroke(ctx,'#d5f1c8',2);
      ctx.restore();
    } else {
      fill(ctx,kind==='green'?'#99c965':'#b0d573');
      stroke(ctx,'#90b657',1.3);
      if(realm)parkGround(ctx,f,realm.scenery,s);
    }
  }
  }
  for(const f of layers.rail) {
    path(ctx,f.pts);
    stroke(ctx,'#967f75',3);
    stroke(ctx,'#fbddb4',1.3);
    ctx.setLineDash([1,2]);stroke(ctx,'#6a6268',3);ctx.setLineDash([]);
  }
  const roads=[['path',2.8],['lane',5],['street',9],['avenue',13]];
  for (const pass of [0,1,2]) for(const [kind,size] of roads) for(const f of layers[kind]){
    if (crossings.roads[f.id]) continue;
    path(ctx,f.pts);
    if(pass===0)stroke(ctx,kind==='path'?'#a3aa64':'#b59c8b',size+(kind==='path'?1.4:5));
    if(pass===1)stroke(ctx,'#fce5b8',size+(kind==='path'?0:3.8));
    if(pass===2 && kind!=='path')stroke(ctx,kind==='lane'?'#a49a91':'#777985',size);
  }
  for (const f of layers.avenue.concat(layers.street)) {
    if(crossings.roads[f.id])continue;
    path(ctx,f.pts);
    ctx.setLineDash([4,5]);stroke(ctx,'#ffe6ab',.75);ctx.setLineDash([]);
  }

  for(const f of layers.path)if(f.id==='w23104342'||f.id==='w1201618663')crossingDeck(ctx,f);
  roadMarks(ctx,nearby,area);
  roadScene(ctx,area,layers,canvas);
  const courtIds=new Set(['w363681624','w363681626','w363681645','w363681653']);
  const courtHouses=[];
  for(const obj of layers.b) {
    if(replaced.has(obj.id)||['r17304258','w1257433858'].includes(obj.id)||stationBuildings.has(obj.id))continue;
    if(illustrated&&art[obj.id]){
      footprints.set(obj.id,obj);
      path(ctx,obj.pts);
      fill(ctx,obj.id==='w291865633'?'#eed7b6':'#bea584');
      if(obj.id==='w291865633'){
        ctx.save();ctx.clip();
        stroke(ctx,'#8c4938',12);stroke(ctx,'#ffd28c',9);stroke(ctx,'#bb6040',2);
        ctx.restore();
      }
      ctx.save();ctx.translate(7,7);path(ctx,obj.pts);fill(ctx,'#342c4242');ctx.restore();
      continue;
    }
    const seed=Number(obj.id.slice(1));
    const profile=buildings[obj.id];
    if(profile?.drawWith||profile?.design==='plaza')continue;
    const lift=blocks[obj.id]||(courtIds.has(obj.id)?6:0)||(profile||obj.height?heightOf(obj.id,obj.height,profile):
      Math.min(6+seed%4*3.6,(obj.right-obj.left)<10?5.6:(obj.right-obj.left)<18?9.4:18));
    path(ctx,obj.pts);
    fill(ctx,profile?.use==='fuel'?'#d6cebf':'#b3a18e');
    ctx.save();
    if(lift>38){
      const width=Math.min(lift*.46,122);
      const p=obj.pts;
      let winding=0;
      for(let i=2;i<p.length;i+=2)winding+=p[i-2]*p[i+1]-p[i]*p[i-1];
      ctx.beginPath();
      for(let i=2;i<p.length;i+=2){
        if(winding*(p[i+1]-p[i-1]-p[i]+p[i-2])<=0)continue;
        ctx.moveTo(p[i-2],p[i-1]);ctx.lineTo(p[i],p[i+1]);ctx.lineTo(p[i]+width,p[i+1]+width);ctx.lineTo(p[i-2]+width,p[i-1]+width);ctx.closePath();
      }
      ctx.fillStyle='#43395238';ctx.fill();
    }else{ctx.translate(lift*.46,lift*.46);path(ctx,obj.pts);fill(ctx,'#43395254')}
    ctx.restore();
    const building={...obj,seed,lift,profile,roofInfo:realm?.scenery.roofs[obj.id],market:realm?.scenery.facades[obj.id],front:realm?.fronts[obj.id],depth:(obj.top+obj.bottom)/2};
    if(courtIds.has(obj.id))courtHouses.push(building);
    else {
      if(obj.id==='r5408972')building.drawCourt=()=>{for(const house of courtHouses)paintBuilding(ctx,house,s)};
      objects.push(building);
    }
    if(z>.52 && seed%2)canvas.lights.push([(obj.left+obj.right)/2,obj.bottom-lift*.4]);
  }

  for(const p of places)if(p.id==='w377331085'){
    const [x,y]=project(p.x,p.y);
    oval(ctx,x+5.5,y+2.8,9.2,2.96,'#37294344');
    oval(ctx,x,y,6.4,4.62,'#334858');oval(ctx,x,y,6.07,4.29,'#efdfb7');
    oval(ctx,x,y,5.67,3.95,'#78a352');
    for(let j=0;j<32;j++){
      const a=Math.PI*j/16;
      const px=x+5.91*Math.cos(a),py=y+4.17*Math.sin(a);
      ctx.fillStyle=j%2?'#2c708f':'#fff3c2';ctx.fillRect(px-.44,py-.38,.93,.56);
      oval(ctx,x+5.55*Math.cos(a),y+3.94*Math.sin(a),.42,.35,j%2?'#ffc44d':'#f26e36');
    }
  }
  const mask=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const ground=(px,py)=>{
    const ax=Math.floor((px-l)*s),ay=Math.floor((py-t)*s);
    if(ax<0||ax>=canvas.width||ay<0||ay>=canvas.height)return -1;
    const i=(ay*canvas.width+ax)*4,red=mask[i],green=mask[i+1],blue=mask[i+2];
    // Structural highlights and anti-aliased cables can share one channel
    // with bare earth. A planting site must match the entire terrain colour.
    if(red===134&&(green!==180||blue!==91)||red===233&&(green!==212||blue!==178)||red===153&&(green!==201||blue!==101)||
       red===166&&(green!==200||blue!==94)||red===222&&(green<162||green>184||blue<111||blue>142)||
       red===176&&(green!==213||blue!==115)||red===63&&(green!==168||blue!==187))return -1;
    return red;
  };
  const vendors=marketDay(ctx,nearby,objects,ground,s);
  const outsideRail=railClearance(area);
  const step = z < .55?14:7;
  for(let i=Math.floor(l/step);i<=r/step;i++) for(let j=Math.floor(t/step);j<=b/step;j++) {
    const px=(i+hash(i,j))*step, py=(j+hash(j,i+8123))*step;
    if(vendors.some(([x,y])=>Math.abs(px-x)<5&&Math.abs(py-y)<6))continue;
    const red=ground(px,py);
    const chance=hash(i+73,j+78);
    if(red===63){
      if(chance>.52)continue;
      ctx.fillStyle=chance<.16?'#8cdbd9':'#278fa9';
      ctx.fillRect(px,py,1.4+chance*11,.64);
      if(chance<.08)ctx.fillRect(px+1,py-1,3,.5);
      continue;
    }
    if(red!==153&&red!==233&&red!==166&&red!==176&&!(red===134&&ground(px+.5,py+.5)===134))continue;
    const grass=red!==233;
    if (illustrated&&s>.4) {
      ctx.fillStyle=grass?(chance>.4?'#83b958':'#c5dd70'):(chance>.5?'#e0caa4':'#f2dfc0');
      ctx.fillRect(px-1,py,1.5+chance*2,.88);
      ctx.fillRect(px+2,py-1,1,.7);
      if(grass&&chance<.12) {
        ctx.fillStyle=chance<.04?'#ef8c59':'#ffe895';
        ctx.fillRect(px,py,1.7,1.6);
      }
    }
    const density=red===153 ? .26+.17*Math.sin(px*.067+Math.sin(py*.054)*2) : red===233?.145:red===166?.096:red===134?.145:.015;
    if(chance>density*(illustrated?1:.35)||!outsideRail(px,py)) continue;
    const size=(7+hash(i+2,j)*10)*(red===233?.83:1);
    oval(ctx,px+size*.24,py,size*.54,size*.23,'#28422d47');
    objects.push({kind:'tree',depth:py,x:px,size,style:Math.floor(hash(i,j+762)*trees.length)});
  }
  if(illustrated&&s>.4 && layers.water.some(f=>f.id==='r18133767')){
    for(let i=Math.floor(l/120);i<r/120;i++) for(let j=Math.floor(t/95);j<b/95;j++){
      const px=(i+hash(i,j))*120,py=(j+hash(j,i))*95;
      if(hash(i+7,j)>.46 || ground(px,py)!==63 || ground(px+28,py+12)!==63 || ground(px-28,py-12)!==63)continue;
      ferry(ctx,px,py,.68+hash(i+15,j)*.65);
    }
  }
  if(illustrated&&z>.62) for(const [kind,size] of roads) for(const road of layers[kind]){
    if(crossings.roads[road.id])continue;
    const p=road.pts;
    for(let k=2;k<p.length;k+=2){
      const dx=p[k]-p[k-2],dy=p[k+1]-p[k-1],len=Math.hypot(dx,dy);
      if(len<3||Math.min(p[k-2],p[k])>r+15||Math.max(p[k-2],p[k])<l-15||Math.min(p[k-1],p[k+1])>b+15||Math.max(p[k-1],p[k+1])<t-15)continue;
      const seed=Number(road.id.slice(1))+k*539;
      if((kind==='avenue'||kind==='street'||(kind==='lane'&&seed%4===0))&&len>16 && road.id!=='w325369042'){
        canvas.vehicles.push({x:p[k-2],y:p[k-1],dx,dy,len,size,seed});
        continue;
      }
      const interval=kind==='path'?12:kind==='lane'?65:21;
      for(let d=hash(seed)*interval;d<len;d+=interval) {
        const px=p[k-2]+dx*d/len,py=p[k-1]+dy*d/len;
        if(px<l||px>r||py<t||py>b) continue;
        const side=hash(seed,Math.floor(d))>.5?1:-1;
        if (kind==='path'||hash(seed+4,Math.floor(d))<.25) {
          const tx=px-dy/len*side*(size*.5+.7),ty=py+dx/len*side*(size*.5+.7);
          if(![233,252].includes(ground(tx,ty))||vendors.some(([x,y])=>Math.abs(tx-x)<4&&Math.abs(ty-y)<3))continue;
          objects.push({depth:ty,draw:()=>person(ctx,tx,ty,seed+Math.floor(d),.87)});
        }
      }
    }
  }
  if(realm)parkItems(ctx,nearby,objects,ground,trees,hash);
  if(realm)furniture(ctx,area,objects,ground,realm,nearby,layers,canvas.lights);
  if(illustrated)streetside(ctx,area,objects,ground,hash,roads,layers);
  elevatedScene(ctx,area,objects,illustrated,ground);
  const specials=[];
  for(const place of places){
    const [px,py]=project(place.x,place.y);
    if(px<l-400||px>r+400||py<t-300||py>b+350) continue;
    if(place.id==='w377331085'){
      specials.push({depth:py+1,draw:()=>clockTower(ctx,px,py,illustrated)});
    }
    if(place.id==='r17304258'||place.id==='w469676019'){
      const gate=place.id==='r17304258';
      specials.push({kind:gate?'gate':'columns',px,py,depth:py+(gate?22:7)});
    }
    const foot=footprints.get(place.id);
    if(!illustrated||!foot)continue;
    // Use the actual projected footprint, including the stadium's outer stand.
    const [sx,sy,sw,sh,,,sheet=sprites]=art[place.id];
    const span=(foot.right-foot.left)*(place.id==='w291865633'?.56:1), height=span*sh/sw;
    const base=place.id==='w291865633'?(foot.top+foot.bottom)/2+span*.17:foot.bottom;
    specials.push({kind:'landmark',depth:base-.5,px:(foot.left+foot.right)/2,py:base,sx,sy,sw,sh,span,height,sheet,foot});
  }
  await Promise.all([...new Set(specials.map(item=>item.sheet).filter(Boolean))].map(img=>img.decode()));
  objects.push(...specials);
  ctx.imageSmoothingEnabled=false;
  objects.sort((a,b)=>a.depth-b.depth);
  let rail;
  if(objects.some(o=>o.kind==='rail')){
    canvas.rail=surface(width,height);
    rail=canvas.rail.getContext('2d');
    rail.setTransform(z,0,0,z,-l*z,-t*z);
    rail.lineCap='round';
  }
  for(const o of objects) {
    if(rail){
      if(o.stencil)o.stencil(rail);
      else if(o.kind==='b'||o.kind==='tree'){
        rail.save();rail.globalCompositeOperation='destination-out';
        if(o.kind==='tree')rail.drawImage(trees[o.style],o.x-o.size/2,o.depth-o.size*1.12,o.size,o.size*1.18);
        else{
          const p=o.pts;
          path(rail,p,o.lift);rail.fill();
          for(let j=2;j<p.length;j+=2){
            path(rail,[p[j-2],p[j-1],p[j],p[j+1],p[j],p[j+1]-o.lift,p[j-2],p[j-1]-o.lift]);
            rail.fill();
          }
        }
        rail.restore();
      }
    }
    if(o.draw)o.draw();
    else if(o.kind==='b'){
      paintBuilding(ctx,o,illustrated?s:Math.min(s,.64));
      if(o.market&&s>1)marketFront(ctx,o);
    }
    else if(o.kind==='gate')gateway(ctx,o.px,o.py,illustrated);
    else if(o.kind==='columns')colonnade(ctx,o.px,o.py);
    else if(o.kind==='tree') ctx.drawImage(trees[o.style],o.x-o.size/2,o.depth-o.size*1.12,o.size,o.size*1.18);
    else {
      // Clip extruded art to the near edge of the building. This also keeps
      // foreground pavements intact when an atlas sprite has a broad plinth.
      ctx.save();
      ctx.beginPath();
      const pts=o.foot.pts;
      for(let i=2;i<pts.length;i+=2){
        const ax=pts[i-2],bx=pts[i],ay=pts[i-1],by=pts[i+1],top=o.py-o.height-1;
        ctx.moveTo(Math.min(ax,bx),top);ctx.lineTo(Math.max(ax,bx),top);
        ctx.lineTo(Math.max(ax,bx),ax<bx?by:ay);ctx.lineTo(Math.min(ax,bx),ax<bx?ay:by);ctx.closePath();
      }
      ctx.clip();
      ctx.drawImage(o.sheet.bitmap,o.sx/2,o.sy/2,o.sw/2,o.sh/2,o.px-o.span/2,o.py-o.height,o.span,o.height);
      ctx.restore();
    }
  }
  return canvas;
}
