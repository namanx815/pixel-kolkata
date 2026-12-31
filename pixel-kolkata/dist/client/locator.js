// North-up locator. Use the same origin, camera centre and inverse as the tile engine.
import {unproject,project} from './city.js';
import {air} from './venues.js';
const button=document.querySelector('#locator'),canvas=button.querySelector('canvas');
const c=canvas.getContext('2d'),atlas=new Image();
const at=([x,y])=>[(x+12000)/80,(y+13920)/80];
let background;
export function locator(view,center,go){
  if(button.offsetWidth===0)return;
  if(!atlas.src){
    atlas.onload=()=>locator(view,center,go);
    atlas.src='locator.webp';
  }
  if(!atlas.naturalWidth)return;
  if(!background){
    background=document.createElement('canvas');background.width=300;background.height=324;
    const b=background.getContext('2d');b.fillStyle='#142d37';b.fillRect(0,0,300,324);
    b.imageSmoothingQuality='high';b.drawImage(atlas,0,24,300,300);
    b.beginPath();for(const a of air.boundary)b.lineTo(...at(a));b.fillStyle='#80a26e';b.fill();
    for(const r of air.strips){b.beginPath();for(const p of r.path)b.lineTo(...at(p));b.strokeStyle='#48606b';b.lineWidth=1.8;b.stroke()}
  }
  c.drawImage(background,0,0);c.fillStyle='#061f2869';c.fillRect(0,0,300,324);
  const [cx,cy]=center,{u,v,z}=view;
  c.beginPath();
  for(const [x,y] of [[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]]){
    c.lineTo(...at(unproject(u+(x-cx)/z,v+(y-cy)/z)));
  }
  c.closePath();c.fillStyle='#ffe67a40';c.fill();c.lineWidth=4;c.strokeStyle='#ffcf58';c.stroke();
  const [x,y]=at(unproject(u,v));c.beginPath();c.arc(x,y,6,0,7);c.fillStyle='#ffd450';c.fill();c.strokeStyle='#142b32';c.lineWidth=2;c.stroke();
  button.onclick=e=>{
    if(!e.detail)return go(null);
    const rect=canvas.getBoundingClientRect();
    const px=Math.max(-11990,Math.min(11990,(e.clientX-rect.left)/rect.width*24000-12000));
    const py=Math.max(px>4450&&px<8800?-13890:-11990,Math.min(11990,(e.clientY-rect.top)/rect.height*25920-13920));
    const [u,v]=project(px,py);
    go(null,true,{u,v,z:Math.max(.52,view.z)});
  };
}
