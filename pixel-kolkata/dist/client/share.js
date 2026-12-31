// Only draw public map layers. Never copy forms, guest text or location names.
export async function shareView(state,visitor){
  const c=document.createElement('canvas');c.width=800;c.height=450;
  const g=c.getContext('2d',{willReadFrequently:true});
  const k=Math.min(800/innerWidth,450/innerHeight),w=innerWidth*k,h=innerHeight*k;
  const x=(800-w)/2,y=(450-h)/2;
  g.fillStyle='#12232b';g.fillRect(0,0,800,450);
  g.save();g.translate(x,y);g.scale(k,k);
  const draw=id=>g.drawImage(document.getElementById(id),0,0,innerWidth,innerHeight);
  g.fillStyle='#97c6c5';g.fillRect(0,0,innerWidth,innerHeight);draw('map');draw('motion');
  const style=getComputedStyle(document.querySelector('#tint'));
  const colors=style.backgroundImage.match(/rgba?\([^)]+\)/g);
  if(colors){
    const gradient=g.createLinearGradient(0,0,0,innerHeight);
    gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors.at(-1));g.fillStyle=gradient;
  }else g.fillStyle=style.backgroundColor;
  g.fillRect(0,0,innerWidth,innerHeight);draw('sky');
  for(const b of document.querySelectorAll('#markers button,#pins button,#roadPins button')){
    if(!b.getClientRects().length)continue;
    const r=b.getBoundingClientRect(),label=b.dataset.title||'●';
    if(label==='Your location')continue;
    g.font='bold 16px DM, Bengali, sans-serif';
    const len=g.measureText(label).width+16,left=r.x+(r.width-len)/2;
    g.fillStyle='#12232b';g.fillRect(left,r.y,len,26);g.fillStyle='#ffda78';g.fillText(label,left+8,r.y+18);
  }
  g.restore();g.fillStyle='#12232b';g.fillRect(0,425,800,25);
  g.fillStyle='#ffda78';g.font='bold 14px sans-serif';g.fillText('Pixel Kolkata',12,442);
  g.fillStyle='#fff';g.textAlign='right';g.fillText('© OpenStreetMap contributors',788,442);
  const rgba=g.getImageData(0,0,800,450).data,indices=new Uint8Array(800*450);
  const scale=(v,n)=>Math.round(v*n/255);
  for(let i=0,j=0;i<rgba.length;i+=4,j++)indices[j]=(scale(rgba[i],7)<<5)|(scale(rgba[i+1],7)<<2)|scale(rgba[i+2],3);
  const response=await fetch('/api/share?v='+encodeURIComponent(state),{method:'POST',headers:{'X-Pixel-Visitor':visitor},body:indices,signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Preview unavailable');
  return new URL((await response.json()).path,location.origin).href;
}
