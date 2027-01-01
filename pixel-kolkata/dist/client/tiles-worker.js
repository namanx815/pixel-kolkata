import {airportPreview} from './venues.js';
import {renderCity} from './city.js';
let places;
self.onmessage=async({data:task})=>{
  if(task.places){places=task.places;return}
  if(task.airport){
    try{
      const preview=airportPreview(task.art);
      self.postMessage({airport:true,preview},[preview.field.image,preview.roofs.image]);
    }catch{
      // Keep direct vector drawing available on devices with small canvases.
      self.postMessage({airport:true,failed:true});
    }
    return;
  }
  const {key,i,j,z,art,size,margin,q=1}=task;
  try{
    const u=(i+.5)*size/z,v=(j+.5)*size/z;
    const side=size+2*margin;
    const image=await renderCity({u,v,z},side,side,places,art,1/q);
    const bitmap=await createImageBitmap(image,margin*q,margin*q,size*q,size*q);
    const transfer=[bitmap];
    let roads=null,decks=null,rail=null;
    if(image.rail){
      rail=await createImageBitmap(image.rail,margin,margin,size,size);
      transfer.push(rail);
    }
    // An illuminated head must survive the final depth pass. Otherwise its
    // night glow would show through a foreground roof or rail viaduct.
    const lights=image.lights.filter(([x,y])=>Math.floor(x*z/size)===i&&Math.floor(y*z/size)===j);
    const needMask=image.vehicles.length||image.decks?.length;
    if(needMask||lights.some(light=>light[2])){
      const ctx=q===1?image.getContext('2d'):new OffscreenCanvas(size,size).getContext('2d',{willReadFrequently:true});
      if(q!==1){ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,0,0,size,size)}
      const mask=ctx.getImageData(q===1?margin:0,q===1?margin:0,size,size);
      const p=mask.data;
      for(let k=lights.length-1;k>=0;k--){
        const [x,y,pole]=lights[k];
        if(!pole)continue;
        const px=Math.floor(x*z)-i*size,py=Math.floor(y*z)-j*size;
        let visible=false;
        for(let b=Math.max(0,py-1);b<=Math.min(size-1,py+1)&&!visible;b++){
          for(let a=Math.max(0,px-1);a<=Math.min(size-1,px+1);a++){
            const n=(b*size+a)*4;
            if(p[n]>219&&p[n+1]>192&&p[n+2]<158&&p[n]-p[n+2]>88){visible=true;break}
          }
        }
        if(!visible)lights.splice(k,1);
      }
      if(needMask){
        const deck=image.decks?.length?new ImageData(size,size):null;
        // Only the road and its painted centre line can receive moving vehicles.
        // Final surface pixels exclude all occluding roofs, walls, trees and art.
        for(let n=0;n<p.length;n+=4){
          const pavement=p[n]===119&&p[n+1]===121&&p[n+2]===133;
          const line=p[n]>=119&&p[n+1]>=121&&p[n+2]>=133&&p[n+2]<=171&&
            Math.abs((p[n]-119)*.8+121-p[n+1])<3&&Math.abs((p[n]-119)*.28+133-p[n+2])<3;
          const lane=p[n]===164&&p[n+1]===154&&p[n+2]===145;
          // Road asphalt is still eligible under the soft deck shadow. The
          // concrete, trains, roof and pier pixels remain fully occluding.
          const under=(Math.abs(p[n]-96)<=1&&Math.abs(p[n+1]-96)<=1&&Math.abs(p[n+2]-112)<=1)||
            (Math.abs(p[n]-81)<=1&&Math.abs(p[n+1]-80)<=1&&Math.abs(p[n+2]-98)<=1);
          const raised=p[n]>=88&&p[n]<=221&&Math.abs(p[n+1]-98-(p[n]-88)*115/133)<2&&
            Math.abs(p[n+2]-116-(p[n]-88)*57/133)<2;
          if(deck)deck.data[n+3]=raised?255:0;
          p[n+3]=pavement||line||lane||under?255:0;
        }
        if(deck){decks=await createImageBitmap(deck);transfer.push(decks)}
        roads=await createImageBitmap(mask);
        transfer.push(roads);
      }
    }
    self.postMessage({...task,bitmap,roads,decks,rail,deckIds:image.decks,vehicles:image.vehicles,lights},transfer);
  }catch(e){self.postMessage({key,error:String(e)})}
};

self.postMessage({ready:true});
