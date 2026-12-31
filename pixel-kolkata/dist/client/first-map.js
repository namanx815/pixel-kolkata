// Let visitors pan and zoom the georeferenced first tile while the detailed
// renderer and place index load. Handoff uses offsets in projected metres.
(()=>{
  if(location.hash)return;
  const map=document.querySelector('#map'),ctx=map.getContext('2d'),image=new Image();
  const mobile=innerWidth<=680,initial=3.25*(mobile?Math.min(.84,innerWidth/550):Math.min(1.2,Math.max(.8,innerWidth/1320)));
  const state={z:initial,u:0,v:0},events=new AbortController(),points=new Map();
  let ready=false;
  function draw(){
    if(!ready||events.signal.aborted)return;
    const {u,v,z}=state;
    const w=1100*z/(3.25*.62),h=970*z/(3.25*.62);
    ctx.clearRect(0,0,map.width,map.height);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,(map.width-w)/2-u*z,(map.height-h)/2+(mobile?-17:4)-v*z,w,h);
  }
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal,passive:false});
  const zoom=k=>{state.z=Math.max(initial*.7,Math.min(initial*2.5,state.z*k));draw()};
  const gesture=()=>{
    const [a,b]=points.values();
    return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[...a,0];
  };
  image.onload=()=>{
    if(events.signal.aborted)return;
    ready=true;map.width=innerWidth;map.height=innerHeight;draw();
    listen(map,'pointerdown',e=>{map.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])});
    listen(map,'pointermove',e=>{
      if(!points.has(e.pointerId))return;
      const [x,y,d]=gesture();
      points.set(e.pointerId,[e.clientX,e.clientY]);
      const [nx,ny,nd]=gesture();
      state.u=Math.max(-115,Math.min(115,state.u+(x-nx)/state.z));
      state.v=Math.max(-100,Math.min(100,state.v+(y-ny)/state.z));
      zoom(d?nd/d:1);
    });
    listen(map,'lostpointercapture',e=>points.delete(e.pointerId));
    listen(map,'wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0028))});
    for(const id of ['plus','minus'])listen(document.getElementById(id),'click',()=>zoom(id==='plus'?1.6:1/1.6));
    document.querySelector('#loading').hidden=true;
    performance.mark('map-interactive');
  };
  window.takeFirstMap=()=>{
    events.abort();
    if(ready&&(state.u||state.v||state.z!==initial))return state;
  };
  image.src='start.webp';
})();
