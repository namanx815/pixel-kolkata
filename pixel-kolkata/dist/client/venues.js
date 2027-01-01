// Retain the geographic rings. Drawing, hit tests and animated aircraft use one projection.
import {iso,trace,stadium} from './grounds.js';
import {bar,line,oval,poly} from './street-sculpture.js';
const res=await fetch('data/venues.json');
if(!res.ok)throw Error('Venue geometry unavailable');
const {airport,grounds,parks,areas}=await res.json();
const bounds=p=>{
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return {l,r,t,b};
};
const near=(a,d,pad=36)=>a.r>=d.l-pad&&a.l<=d.r+pad&&a.t<=d.b+pad&&a.b>=d.t-pad;
export const air=airport;
export const roofLights=grounds.find(g=>g.bowl).lamps.map(iso);
const site=airport.boundary.map(iso),extent=bounds(site);
const ink='#354557',cream='#fff7dc';
const strip=airport.strips,taxis=airport.taxis;
for(const item of [...strip,...taxis,...airport.aprons,...airport.terminals,...airport.bridges]){
  item.p=item.path.map(iso);item.bounds=bounds(item.p);
}
for(const g of grounds)g.box=bounds(g.ring.map(iso));
const gardens=parks.map(([id,kind,p,parent])=>{
  const pts=p.map(iso);return {id,kind,pts,parent,box:bounds(pts)};
});
const border=[[4450,-13900],[8800,-13900],[8800,-12000],[4450,-12000]].map(iso),northBox=bounds(border);
const north=airport.north.map(([id,k,p])=>{const pts=p.map(iso);return {k,pts,box:bounds(pts)}});
export const airways=new Set([...strip,...taxis].map(o=>o.id));
export const replaced=new Set(['w118514018','r2072813','r2425698',...airport.terminals.map(a=>a.id)]);
function fill(c,color){c.fillStyle=color;c.fill()}
function stroke(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function flat(c,p,color){trace(c,p);c.closePath();fill(c,color)}
function plane(c){c.transform(Math.SQRT1_2,-Math.SQRT1_2/2,Math.SQRT1_2,Math.SQRT1_2/2,0,0)}
function rim(c,p,width,col){trace(c,p);stroke(c,col,width)}
function paved(c,{path,width=45,ref},runway,scale){
  const w=runway?46:width;
  c.save();plane(c);c.lineCap='butt';
  rim(c,path,w+6,runway?'#939687':'#98977f');
  rim(c,path,w,runway?'#454f5e':'#646b73');
  if(runway)c.setLineDash([29,24]);
  rim(c,path,runway?2.3:1.35,runway?'#fff6d7':'#ffd162');c.setLineDash([]);
  if(runway&&ref){
    const ends=ref.split('/');if(path[0][1]<path.at(-1)[1])ends.reverse();
    for(let j=0;j<2;j++){
      const [x,y]=j?path.at(-1):path[0],[a,b]=j?path.at(-2):path[1];
      c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x)+Math.PI/2);
      for(let i=-6;i<6;i++)bar(c,i*3.18+.38,-48,1.95,39,cream);
      for(const side of [-1,1]){
        for(let i=0;i<4;i++)bar(c,side*13-2,-192-i*148,4,31,cream);
        bar(c,side*10-3,-321,6,42,cream);
      }
      if(scale>.4){
        bar(c,-14,-99,28,49,'#454f5e');
        c.font='bold 20px sans-serif';c.textAlign='center';c.fillStyle=cream;
        c.fillText(ends[j].slice(0,2),0,-58);c.fillText(ends[j].slice(2),0,-78);
      }
      c.restore();
    }
  }
  c.restore();
}
function terminal(c,o,s,art){
  const p=o.p,main=o.id==='w219243641',h=main?25:16;
  c.save();
  trace(c,p);fill(c,ink);
  const area=p.slice(1).reduce((a,v,i)=>a+p[i][0]*v[1]-p[i][1]*v[0],0);
  const walls=[];
  for(let i=1;i<p.length;i++){
    const [x,y]=p[i-1],[u,v]=p[i],dx=u-x,dy=v-y;
    if(area*dx>=0)continue;
    walls.push({x,y,u,v,dx,dy});
  }
  for(const {x,y,u,v,dx,dy} of walls.sort((a,b)=>a.y+a.v-b.y-b.v)){
    const w=Math.abs(dx);
    c.save();c.transform(dx/w,dy/w,0,1,x,y-h);
    bar(c,0,0,w,h,'#285570');
    for(let l=0;l<3;l++){
      bar(c,0,l*h/3,w,1.7,'#c8dbd7');bar(c,0,l*h/3+2,w,h/9,'#77b6c6');
      for(let k=1;k<w;k+=4.4)bar(c,k,l*h/3,.55,h/3,'#bacdc9');
    }
    for(let j=0;j<w;j+=13)bar(c,j,0,1.5,h,'#e6dfc7');
    bar(c,0,-.45,w,2.35,'#f9f0d9');bar(c,0,h-2,w,2,'#647179');c.restore();
  }
  trace(c,p,h);c.closePath();fill(c,main?'#c4d3d6':'#babfc3');stroke(c,'#536577',1.7);
  c.save();c.clip();
  // Continuous metal roof, ribbed bays and glazed light wells on the two wings.
  const {l,r,t,b}=o.bounds;
  if(art){
    for(let j=-22;j<42;j++){
      const dx=j*17;
      const x=l+dx;
      const light=j%3===0?'#e3e8dd':'#d0dcdf';
      poly(c,[x,t-h-32,x+16,t-h-32,x+91,b-h+36,x+75,b-h+36],light,'#96a8b2',.85);
      line(c,x+2,t-h-32,x+77,b-h+36,'#f3f3e8',.94);
      if(j%3===1)for(let y=t-h+6;y<b-h;y+=43){
        const off=x+(y-t+h+32)*75/(b-t+68);
        poly(c,[off+4,y,off+10,y,off+15,y+19,off+9,y+19],'#759eae','#f4f3df',1.14);
        line(c,off+6,y+1,off+11,y+18,'#c5e0df',1.22);
      }
    }
    trace(c,p,h);stroke(c,'#f3efdb',5);stroke(c,'#778c9c',1.5);
  }
  if(main&&s>.39){
    const [a,b]=iso([6120,-9274]);c.save();c.translate(a,b-h);
    c.rotate(.4);c.textAlign='center';c.fillStyle='#28526b';c.font='bold 15px sans-serif';c.fillText('C C U',0,0);c.restore();
  }
  c.restore();c.restore();
}
function controlTower(c){
  const [x,y]=iso(air.tower.path[0]);
  c.save();c.translate(x,y);oval(c,0,0,14,6,ink);
  bar(c,-6,-57,12,57,'#dae3df');bar(c,1,-57,5,57,'#8899a7');
  for(const yy of [-49,-52,-55])bar(c,-9,yy,18,1.3,ink);
  poly(c,[-10,-53,-16,-65,16,-65,10,-53],'#436080',ink,.8);
  for(let i=-12;i<=12;i+=4)line(c,i,-65,i*.7,-54,'#dfe6d6',.92);
  oval(c,0,-65,16,5,cream);bar(c,-.55,-80,1.1,15,ink);oval(c,0,-80,1.36,1.36,'#f7754a');c.restore();
}
function airfieldGround(c,d,art){
  if(near(d,northBox)){
    c.save();flat(c,border,'#e9d4b2');c.clip();
    for(const o of north)if(near(d,o.box,8)){
      if(o.k==='road')rim(c,o.pts,4.25,'#918982');
      else flat(c,o.pts,o.k==='b'?'#b59886':o.k==='water'?'#48aabc':'#95be67');
    }
    c.restore();
  }
  if(!near(d,extent,130))return;
  c.save();flat(c,site,'#9bb77e');stroke(c,'#5e8164',3);c.clip();
  for(const a of air.aprons)if(near(d,a.bounds)){flat(c,a.p,'#b4b1a3');stroke(c,'#efdda4',2)}
  for(const o of taxis)if(near(d,o.bounds))paved(c,o,false,d.s);
  for(const o of strip)if(near(d,o.bounds))paved(c,o,true,d.s);
  for(const {at,facing} of air.stands){
    const [x,y]=iso(at),[a,b]=iso(facing),r=Math.hypot(a-x,b-y);
    oval(c,x,y,24,12,'#d1ccb8');
    line(c,x,y,x-(a-x)*38/r,y-(b-y)*38/r,'#ffda65',1.3);
    if(art)oval(c,x,y,17,8,'#e4ddd0');
  }
  c.restore();
}
function terminalBuildings(c,d,objects,art){
  for(const t of air.terminals)if(near(d,t.bounds,48)){
    c.save();c.translate(12,8);flat(c,t.p,'#25395155');c.restore();flat(c,t.p,ink);
    objects.push({depth:t.bounds.b-2,draw:()=>terminal(c,t,d.s,art)});
  }
  for(const a of air.bridges)if(near(d,a.bounds)){
    const p=a.p;
    rim(c,p,5.5,'#515767');c.save();c.translate(0,-5);
    rim(c,p,5.3,'#536477');rim(c,p,3.4,'#e3e1cf');c.restore();
  }
}
function tower(c,d,objects){
  if(air.tower){
    const [x,y]=iso(air.tower.path[0]);
    if(x>d.l-24&&x<d.r+24&&y>d.t-5&&y<d.b+88)objects.push({depth:y,draw:()=>controlTower(c)});
  }
}
// Isolate the small, finely ribbed roofs from the much larger airfield
// so repeated zooms do not tessellate thousands of shapes on the UI thread.
// Detail tiles still render their own geometry at the requested scale.
const airBox=bounds([...border,...site]);
const terminalBox=bounds([...airport.terminals,...airport.bridges].flatMap(a=>a.p));
function raster(box,scale,paint){
  const l=Math.floor(box.l-48),t=Math.floor(box.t-48);
  const width=Math.ceil((box.r+48-l)*scale),height=Math.ceil((box.b+48-t)*scale);
  const canvas=new OffscreenCanvas(width,height);
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.setTransform(scale,0,0,scale,-l*scale,-t*scale);
  paint(c,{...box,s:scale});
  return {image:canvas.transferToImageBitmap(),l,t,w:width/scale,h:height/scale};
}
export function airportPreview(art){
  const field=raster(airBox,.44,(c,d)=>airfieldGround(c,d,art));
  const roofs=raster(terminalBox,2.5,(c,d)=>{
    const objects=[];
    terminalBuildings(c,d,objects,art);
    for(const o of objects)o.draw();
  });
  return {field,roofs,art};
}
export function airportVisible({u,v,z},[cx,cy]){
  return near({l:u-cx/z,t:v-cy/z,r:u+(innerWidth-cx)/z,b:v+(innerHeight-cy)/z},airBox,100);
}
export function paintAirport(c,{u,v,z},[cx,cy],preview){
  c.save();c.setTransform(c.canvas.width/innerWidth,0,0,c.canvas.height/innerHeight,0,0);
  c.translate(cx,cy);c.scale(z,z);c.translate(-u,-v);
  c.imageSmoothingEnabled=true;
  for(const part of [preview.field,preview.roofs]){
    const {image,l,t,w,h}=part;
    c.imageSmoothingQuality=z*w<image.width*.5?'medium':'low';
    c.drawImage(image,l,t,w,h);
  }
  if(air.tower)controlTower(c);
  c.restore();
}
// Keep mature trees along the edges of the green and off marked fairways.
const parcels=Object.entries(areas).map(([id,p])=>({id,p:p.map(iso),box:bounds(p.map(iso))}));
function pathGarden(c,land,s){
  const {p,id}=land;
  c.save();trace(c,p);c.closePath();c.clip();
  if(id==='w30990628'||id==='w31295382'){
    fill(c,'#86b45b');stroke(c,'#428044',22);stroke(c,'#7aa344',12);
  }else if(id==='w35875337'){
    fill(c,'#76a94b');stroke(c,'#327343',16);stroke(c,'#e5cb88',7);
    // Open park lawn with a cricket square, a worn boundary and paths at the edges.
    const [o,a,,b]=p;c.transform((a[0]-o[0])/100,(a[1]-o[1])/100,(b[0]-o[0])/155,(b[1]-o[1])/155,...o);
    for(let j=15;j<142;j+=15)bar(c,11,j,78,7.5,'#83b754');
    c.beginPath();c.ellipse(50,77,37,59,0,0,7);stroke(c,'#eee0a3',.85);
    bar(c,47,65,6,24,'#e8be79');bar(c,48,66,4,22,'#d8a96e');
    for(const y of [67,87])bar(c,46.6,y,6.8,.43,cream);
  }else if(id==='w118514018'){
    // This large "building" includes the sports grounds. Use the mapped
    // property as a clipping boundary for the illustrated club layout.
    fill(c,'#c6c393');stroke(c,'#427449',8);
    const [o,a,,b]=p;c.transform((a[0]-o[0])/77,(a[1]-o[1])/77,(b[0]-o[0])/160,(b[1]-o[1])/160,...o);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const x=7+i*21,y=8+j*37;
      bar(c,x,y,20,36,'#496747');bar(c,x+.5,y+.5,19,35,j?'#bc673b':'#b55c3a');
      c.strokeStyle=cream;c.lineWidth=.38;c.strokeRect(x+4,y+5,12,26);c.strokeRect(x+5.5,y+11,9,14);
      line(c,x+10,y+11,x+10,y+25,cream,.35);line(c,x+2,y+18,x+18,y+18,ink,.6);
    }
    bar(c,9,88,24,48,cream);bar(c,11,90,20,44,'#399cad');
    for(let j=0;j<5;j++)bar(c,13+4*j,90,.31,44,'#97f8ee');
    bar(c,38,88,26,58,'#b9856e');bar(c,38,85,25,55,'#f4ead2');
    for(let j=0;j<6;j++)bar(c,41,89+j*8,18,2,'#92adbb');
  }else{
    const formal=id==='w469883540';
    stroke(c,formal?'#417845':'#548845',formal?13:9);
    stroke(c,formal?'#f9d9a5':'#a7cb66',formal?7:4);
    if(s>.37){
      for(let j=1;j<p.length;j++){
        const [x,y]=p[j-1],[u,v]=p[j],n=Math.ceil(Math.hypot(u-x,v-y)/(formal?3.5:7));
        for(let k=0;k<n;k++){
          const a=x+(u-x)*k/n,b=y+(v-y)*k/n;
          oval(c,a,b,3.5,1.68,'#357742');
          oval(c,a-.3,b-.26,2.8,1.17,formal?['#ec6963','#fcc457','#e98299','#f8efae'][Math.floor(k/6)%4]:'#81ae49');
        }
      }
    }
  }
  c.restore();
}
function clubPark(c,o,art,s){
  const {pts:p,kind:k}=o;
  if(k==='walk'){
    rim(c,p,7.8,'#4e8d45');rim(c,p,5.7,'#e2b874');
    if(art&&s>.48)rim(c,p,3.6,'#fff1c4');return;
  }
  if(k==='hole'){
    rim(c,p,22,'#79b54e');rim(c,p,15,'#9dc963');return;
  }
  if(k==='pin'){
    const [x,y]=p[0];oval(c,x,y,1.34,.6,ink);
    line(c,x,y,x,y-5.5,ink,.48);poly(c,[x,y-5.5,x+3.8,y-4.7,x,y-3.5],'#e75145');return;
  }
  if(k==='cricket'){
    c.save();flat(c,p,'#609445');c.clip();
    for(let x=o.box.l;x<o.box.r;x+=14)bar(c,x,o.box.t,7,o.box.b-o.box.t,'#76aa53');
    trace(c,p);c.closePath();stroke(c,cream,2.6);
    const [x,y]=iso([-1672,2945]);c.translate(x,y);plane(c);
    bar(c,-2.4,-12,4.8,24,'#dfbe80');
    for(const v of [-10,10]){bar(c,-3,v,6,.35,cream);bar(c,-.6,v,.9,.6,ink)}
    c.restore();return;
  }
  if(k==='fountain'){
    const [x,y]=p[0];oval(c,x,y,6,3,cream);oval(c,x,y,5.2,2.6,'#329cae');
    for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y-8+Math.abs(j),x+j*2,y);stroke(c,'#e4fffa',.5)}
    return;
  }
  flat(c,p,({bunker:'#f7d89a',fairway:'#98c758',water_hazard:'#429eae',tee:'#95c654',green:'#bfd968',pool:'#49cce5'})[k]);
  stroke(c,k==='bunker'?'#be985d':k==='pool'?'#f1efdb':'#679740',1.4);
}
export function venuePass(c,d,objects,art,overview=false,skipAirport=false){
  if(!skipAirport){
    airfieldGround(c,d,art);
    if(near(d,extent,130)){
      terminalBuildings(c,d,objects,art);
      tower(c,d,objects);
    }
  }
  for(const g of parcels)if(near(d,g.box))pathGarden(c,g,d.s);
  for(const o of gardens)if(near(d,o.box,24))clubPark(c,o,art,d.s);
  for(const g of grounds)if(near(d,g.box,64)){
    flat(c,g.ring.map(iso),'#598954');
    objects.push({depth:g.box.b,draw:()=>stadium(c,g,d.s,art)});
  }
  if(overview)for(const o of objects)o.draw();
}
export function crossingDeck(c,road){
  const p=road.pts;
  c.save();c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  stroke(c,'#454e4a',6.2);stroke(c,'#f1c889',4.85);stroke(c,'#aa693a',2.8);
  c.setLineDash([.35,1.4]);stroke(c,'#ffdc9a',2.8);c.restore();
}
export function distantVenues(c,view,[cx,cy],art,width=innerWidth,height=innerHeight,skipAirport=false){
  const {z,u,v}=view;
  c.save();c.translate(cx,cy);c.scale(z,z);c.translate(-u,-v);
  venuePass(c,{s:z,l:u-cx/z,t:v-cy/z,r:u+(width-cx)/z,b:v+(height-cy)/z},[],art,true,skipAirport);
  c.restore();
}
