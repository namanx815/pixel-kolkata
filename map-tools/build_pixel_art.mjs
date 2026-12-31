// Run against the local, isolated client preview with Puppeteer installed in the audit tools.
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {writeFile} from 'node:fs/promises';
const require=createRequire(resolve(process.argv[2],'package.json'));
const browser=await require('puppeteer-core').launch({channel:'chrome',headless:true});
const dir=resolve('pixel-kolkata/dist/client');
try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:8794/places.json');
  const save=async (path,data)=>writeFile(join(dir,path),Buffer.from(data.split(',')[1],'base64'));
  // Optional OSM IDs support targeted preview updates without rebuilding the atlases.
  const selected=new Set(process.argv.slice(3));
  const full=!selected.size;
  if(full||selected.delete('--locator')){
    const mini=await page.evaluate(async()=>{
      const atlas=new Image();atlas.src='overview.webp';await atlas.decode();
      const c=document.createElement('canvas');c.width=c.height=300;
      const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(atlas,0,0,300,300);
      return c.toDataURL('image/webp',.86);
    });
    await save('locator.webp',mini);

  }
  for(const sheet of full?['landmarks','heritage']:[]){
    const data=await page.evaluate(async sheet=>{
      const img=new Image();img.src=sheet+'.png';await img.decode();
      const c=document.createElement('canvas');c.width=Math.ceil(img.width/2);c.height=Math.ceil(img.height/2);
      const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);
      const frame=g.getImageData(0,0,c.width,c.height),p=frame.data;
      // Stone, brick, ochre, river, foliage and ink sampled from the map renderer.
      const colors='253347 354458 495a6a 65747b 798691 a2a9a8 c4c6bf dcd7c9 fff8de f8efd6 f2dfbd e4c899 c2a782 a58b73 887260 684e46 493b40 7c443d a75b4a c57253 de9566 f0b45c ffd162 143c43 287975 559b91 88c6bd b9dad4 264831 416335 628447 82a853 b7c778 385878 4c7d97 8caabf b4c5d2 e4e9e5 736074 a3878a d6b09b f8d3ae'.split(' ').map(h=>[0,2,4].map(k=>parseInt(h.slice(k,k+2),16)));
      const lut=new Map();
      for(let i=0;i<p.length;i+=4){
        if(p[i+3]<110){p[i+3]=0;continue}
        const key=(p[i]>>3)*1024+(p[i+1]>>3)*32+(p[i+2]>>3);
        if(!lut.has(key)){
          let d=Infinity,best;
          for(const rgb of colors){
            const diff=(p[i]-rgb[0])**2+1.2*(p[i+1]-rgb[1])**2+(p[i+2]-rgb[2])**2;
            if(diff<d){d=diff;best=rgb}
          }
          lut.set(key,best);
        }
        p.set(lut.get(key),i);p[i+3]=255;
      }
      g.putImageData(frame,0,0);return c.toDataURL('image/webp',1);
    },sheet);
    await save(sheet+'.webp',data);console.log(sheet,data.length);
  }
  const places=await page.evaluate(async()=>{window.engine=await import('./city.js');return window.places=await (await fetch('./places.json')).json()});
  for(const id of selected)if(!places.some(p=>p.id===id))throw Error('Unknown landmark '+id);
  for(const p of places){
    if(!full&&!selected.has(p.id))continue;
    const out=await page.evaluate(async p=>{
      const [u,y]=engine.project(p.x,p.y),drawing=engine.art[p.id];
      const v=y-(p.lift??(drawing?drawing[4]*(drawing[5]-.45):p.id==='r17304258'?18:10));
      const map=await engine.renderCity({u,v,z:p.z*.62},1100,970,places,true,1);
      function encode(w,h,quality,scale=1){
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const span=Math.min(map.width/w,map.height/h)*scale;
        c.getContext('2d').drawImage(map,(map.width-span*w)/2,(map.height-span*h)/2,span*w,span*h,0,0,w,h);
        return c.toDataURL('image/webp',quality);
      }
      return [encode(1100,970,.76),encode(144,144,.9,.64),encode(352,310,.78)];
    },p);
    await save('previews/'+p.id+'.webp',out[0]);await save('thumbs/'+p.id+'.webp',out[1]);
    if(p===places[0])await save('start.webp',out[2]);
    console.log(p.name);
  }
}finally{await browser.close()}
