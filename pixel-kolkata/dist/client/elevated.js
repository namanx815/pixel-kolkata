import {measure,profile} from './rail-service.js';
// The local frame is in metres. Horizontal and vertical offsets share
// the projection of the source map, even on diagonal or curved structures.
export const streetData=await (await fetch('data/streets.json')).json();
export const stationBuildings=new Set(streetData.stops.map(p=>p[8]).filter(Boolean));
export const elevatedStops=new Set(streetData.stops.map(p=>p[0]));
const R=Math.SQRT1_2;
const iso=(x,y)=>[(x+y)*R,(y-x)*R*.5];
const frame=(u,v,dx,dy)=>(t,w,h=0)=>[u+t*dx-w*dy,v+(t*dy+w*dx)*.5-h];
function line(c,pts,color,width){
  c.beginPath();for(const pt of pts)c.lineTo(...pt);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function fill(c,pts,color,edge='#363643',width=.22){
  c.beginPath();for(const pt of pts)c.lineTo(...pt);c.closePath();
  c.fillStyle=color;c.fill();if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function slab(c,p,a,b,y,w,z,h,top,side,end){
  const f=p(a,y)[1]>p(b,y)[1]?a:b,j=p(a,-w)[1]>p(a,w)[1]?-w:w;
  fill(c,[p(f,y-w,z),p(f,y+w,z),p(f,y+w,h),p(f,y-w,h)],end);
  fill(c,[p(a,y+j,z),p(b,y+j,z),p(b,y+j,h),p(a,y+j,h)],side);
  fill(c,[p(a,y-w,h),p(a,y+w,h),p(b,y+w,h),p(b,y-w,h)],top);
}
function pier(c,p,x,w,z){
  slab(c,p,x-1.35,x+1.35,0,1.45,0,z-2,'#d6c9b6','#9b9392','#726e76');
  slab(c,p,x-1.55,x+1.55,0,w*.86,z-2.8,z-1.25,'#ebdfc4','#b0a599','#7e7775');
  line(c,[p(x-1,0,0),p(x-1,0,z-3)],'#ded2b7',.28);
}
function track(c,p,len,z,detail){
  slab(c,p,-.22,len+.22,0,5.5,z-1.65,z,'#d2cabb','#978d86','#9d9186');
  for(const y of [-2.25,2.25]){
    line(c,[p(0,y,z+.01),p(len,y,z+.01)],'#817671',1.65);
    if(detail){
      for(let i=1;i<len;i+=1.7)line(c,[p(i,y-1.35,z+.1),p(i,y+1.35,z+.1)],'#524c4b',.28);
    }
    for(const k of [-.8,.8]){
      line(c,[p(-.3,y+k,z+.22),p(len+.3,y+k,z+.22)],'#343441',.42);
      line(c,[p(-.3,y+k,z+.32),p(len+.3,y+k,z+.32)],'#efe4d1',.17);
    }
  }
  for(const w of [-5.3,5.3]){
    line(c,[p(-.3,w,z+.52),p(len+.3,w,z+.52)],'#656168',.94);
    line(c,[p(-.3,w,z+.88),p(len+.3,w,z+.88)],'#faf0d6',.64);
  }
}
export function coach(c,p,a,b,y,z,color,front,cut=0){
  slab(c,p,a,b,y,1.9,z,z+3.65,'#eef3f4','#dedfe0','#c0cbd3');
  const side=p(a,2)[1]>p(a,-2)[1]?1:-1;
  const w=y+side*1.93;
  line(c,[p(a,w,z+.7),p(b,w,z+.7)],color,.72);
  for(let j=0;j<9;j++){
    const u=Math.max(a,a-cut+17.6*(j+.12)/9),v=Math.min(b,a-cut+17.6*(j+.88)/9);
    if(v<=u)continue;
    const door=j===1||j===7;
    fill(c,[p(u,w,z+(door?.45:1.26)),p(v,w,z+(door?.45:1.26)),p(v,w,z+2.93),p(u,w,z+2.93)],door?'#4871a0':'#24374b','#e6edf3',.09);
    line(c,[p(u,w,z+2.63),p(v,w,z+2.63)],'#849fb1',.26);
  }
  const end=p(a,0)[1]>p(b,0)[1]?a:b;
  fill(c,[p(end,y-1.7,z+1.25),p(end,y+1.7,z+1.25),p(end,y+1.7,z+3.1),p(end,y-1.7,z+3.1)],front?'#18334d':'#445061');
  if(front)for(const i of [-1.25,1.25])line(c,[p(end,y+i,z+.72),p(end,y+i,z+.97)],'#ffed99',.45);
  const unitA=Math.max(a,a+3-cut),unitB=Math.min(b,a+14.6-cut);
  if(unitA<unitB)slab(c,p,unitA,unitB,y,.86,z+3.65,z+3.96,'#b5c3c7','#6c7b82','#83969a');
}
function station(c,o,scale,ground){
  const {p,length:L,width:W,color,name,z}=o;
  const a=-L/2,b=L/2,w=W/2;
  // Platform edge, columns, twin rails, side glazing and a ribbed barrel roof.
  if(z>3)for(let x=a+7;x<b-1;x+=23)for(const y of [-w*.68,w*.68]){
    slab(c,p,x-1,x+1,y,1.05,0,z-1,'#d0c7ab','#aaa29a','#706c70');
  }
  slab(c,p,a,b,0,w,z-2.4,z,'#ddccae','#a69689','#897e78');
  const deck=(t,v,h)=>p(a+t,v,h);
  track(c,deck,L,z,scale>1.1);
  for(const side of [-1,1]){
    const y=side*w;
    line(c,[p(a,side*5.7,z+.2),p(b,side*5.7,z+.2)],'#ffce52',.75);
    fill(c,[p(a,y,z),p(b,y,z),p(b,y,z+5.8),p(a,y,z+5.8)],'#9bbdc4');
    for(let x=a;x<b;x+=4.2){
      const end=Math.min(b,x+3.85);
      fill(c,[p(x,y,z+1.2),p(end,y,z+1.2),p(end,y,z+4.85),p(x,y,z+4.85)],'#455e70','#24394f',.18);
      line(c,[p(x,y,z+3.75),p(end,y,z+3.75)],'#8fb5bf',1.05);
      line(c,[p(x,y,z),p(x,y,z+6.15)],'#f1e8cf',.48);
    }
    line(c,[p(a,y,z+.4),p(b,y,z+.4)],color,1.05);
  }
  for(const end of [a,b]){
    const frame=[];
    for(let j=0;j<=12;j++){
      const dy=w*(j/6-1);
      frame.push(p(end,dy,z+5.8+4*(1-(dy/w)**2)));
    }
    line(c,frame,'#40454a',1.25);
    line(c,[p(end,-w,z+5.85),p(end,w,z+5.85)],'#34404a',.6);
    for(let j=1;j<12;j++){
      const dy=w*(j/6-1);
      line(c,[p(end,dy,z+5.85),frame[j]],'#63717a',.26);
    }
  }
  const roof=(x,j)=>p(x,(w+.6)*(j/6-1),z+6.2+4*(1-(j/6-1)**2));
  const near=p(0,w)[1]>p(0,-w)[1]?1:-1;
  const shades=['#859fb0','#9eb7c5','#bdd3d9','#cce2e2','#e2edef','#f5f3e6','#e3e8dc','#d3e4e2','#c1d8de','#b2c6d0','#8fabbc','#7993a7'];
  for(let k=0;k<12;k++){
    const j=near===1?k:11-k;
    fill(c,[roof(a,j),roof(b,j),roof(b,j+1),roof(a,j+1)],shades[k],'#798992',.14);
  }
  for(let j=0;j<=12;j+=3)line(c,[roof(a,j),roof(b,j)],'#3f515c',.31);
  const panels=Math.ceil(L/7.5);
  for(let i=0;i<=panels;i++){
    const x=a+i*L/panels;
    const curve=Array.from({length:13},(_,j)=>roof(x,j));
    line(c,curve,'#435767',i%4===0?.56:.3);
    if(scale>1.25)line(c,curve.map(([x,y])=>[x+.27,y-.2]),'#fff9db',.16);
  }
  for(const t of [-.32,.28]){
    const x=L*t;
    slab(c,p,x-3.3,x+3.3,0,1.7,z+10.2,z+10.78,'#c1cdd1','#718590','#657985');
  }
  // Sheltered stair flights at opposite ends fit below the platform edge.
  if(z>3 && W>=16 && scale>.7)for(const sign of [-1,1]){
    const offset=sign*(L*.5-10),y=(w-.7)*near;
    const stair=(t,s,h)=>p(offset-sign*t,y+s,h);
    // Never place a decorative stair landing in a traffic lane or water.
    if(![-1.8,0,1.8].every(j=>[233,153,252].includes(ground(...stair(0,j,0)))))continue;
    for(let i=0;i<12;i++){
      slab(c,stair,i*1.32,i*1.32+1.4,0,1.68,i*.8,i*.8+.72,'#ded7c7','#8e8e89','#716b68');
    }
    for(const j of [-1.62,1.62]){
      line(c,[stair(0,j,1.5),stair(16,j,11.2)],'#54525a',.26);
      for(let i=0;i<=16;i+=4)line(c,[stair(i,j,i*.6+.45),stair(i,j,i*.6+1.55)],'#484754',.23);
    }
    fill(c,[stair(-1,-2,3.4),stair(-1,2,3.4),stair(15,2,12.5),stair(15,-2,12.5)],'#97aebd');
    for(let i=0;i<15;i+=2)line(c,[stair(i,-2,3.96+i*.568),stair(i,2,3.96+i*.568)],'#577187',.25);
  }
  // A station name board faces the viewer, independent of track bearing.
  const center=p(0,near*w,z+3);
  if(scale>1.2 && Math.abs(p(1,0)[0]-p(0,0)[0])>.5){
    c.save();c.translate(...center);
    const dx=p(1,0)[0]-p(0,0)[0],dy=p(1,0)[1]-p(0,0)[1];
    c.transform(1,Math.abs(dx)<.2?0:Math.max(-.65,Math.min(.65,dy/dx)),0,1,0,0);
    c.fillStyle='#222f45';c.fillRect(-13,-2.15,26,4.3);c.fillStyle='#fff0bc';
    c.textAlign='center';c.font='bold 2.4px sans-serif';c.fillText(name.toUpperCase(),0,.83,24);c.restore();
  }
}

// A height-aware envelope gives the animated layer a stencil. It follows
// the same painter order as buildings, track and glazed station facades.
function portal(c,p,scale){
  for(const side of [-1,1]){
    slab(c,p,0,5,side*5.9,.75,0,6.65,'#e8e2d2','#908b85','#bdb196');
    line(c,[p(-8,side*5.6,1),p(0,side*5.6,6.1)],'#71665e',.68);
  }
  fill(c,[p(0,-5.3,1),p(0,5.3,1),p(0,5.3,6.1),p(0,-5.3,6.1)],'#232939');
  slab(c,p,-.4,5.8,0,6.85,6.2,7.7,'#e4d6b8','#8c857e','#ada99f');
  if(scale>.8)for(let k=-6;k<6;k+=1.5)line(c,[p(-.5,k,6.36),p(-.5,k+.65,7.5)],'#ffc850',.52);
  for(const y of [-3.6,3.6])line(c,[p(-.54,y,5.2),p(-.54,y+.62,5.2)],'#ffc273',.48);
}
const spans=[],stops=[],portals=[];
for(const entry of streetData.stops){
  const [id,name,x,y,angle,length,width,color]=entry;
  const [u,v]=iso(x,y),[dx,dy]=iso(Math.cos(angle),Math.sin(angle));
  stops.push({id,name,u,v,p:frame(u,v,dx,2*dy),length,width,color,z:streetData.surfaceSources[id]?1:12});
}
for(const run of streetData.spans){
  const ds=measure(run.deck);
  run.length=ds.at(-1);
  for(let i=1;i<run.deck.length;i++){
    const [u,v]=iso(...run.deck[i-1]),[x,y]=iso(...run.deck[i]);
    const total=ds[i]-ds[i-1];
    if(total<.01)continue;
    const n=Math.ceil(total/22),len=total/n,dx=(x-u)/total,dy=(y-v)*2/total;
    for(let k=0;k<n;k++){
      const a=u+dx*k*len,b=v+dy*k*len/2,distance=ds[i-1]+k*len;
      const at=frame(a,b,dx,dy),z=profile(run,distance),slope=(profile(run,distance+len)-z)/len;
      const p=(t,w,h=0)=>at(t,w,h+slope*t);
      spans.push({u:a,v:b,p,at,len,dx,dy,distance,z,slope});
    }
    if(i===1&&run.portalIn)portals.push({u,v,p:frame(u,v,-dx,-dy)});
    if(i===run.deck.length-1&&run.portalOut)portals.push({u:x,v:y,p:frame(x,y,dx,dy)});
  }
}
// Tree anchors are chosen before the structures are drawn. Reserve the
// actual ground corridor too, especially at ramps and ground-level stops.
export function railClearance({l,r,t,b}){
  const candidates=spans.filter(s=>s.u>l-32&&s.u<r+32&&s.v>t-32&&s.v<b+32);
  const platforms=stops.filter(s=>s.u>l-110&&s.u<r+110&&s.v>t-110&&s.v<b+110);
  return (x,y)=>{
    for(const o of candidates){
      const dx=x-o.u,dy=2*(y-o.v);
      if(Math.abs(dx)>32||Math.abs(dy)>32)continue;
      const a=Math.max(0,Math.min(o.len,dx*o.dx+dy*o.dy));
      if((dx-a*o.dx)**2+(dy-a*o.dy)**2<64)return false;
    }
    for(const o of platforms){
      const dx=x-o.u,dy=2*(y-o.v);
      const [u,v]=o.p(1,0),ax=u-o.u,ay=2*(v-o.v);
      if(Math.abs(dx*ax+dy*ay)<o.length*.5+2&&Math.abs(dy*ax-dx*ay)<o.width*.5+2)return false;
    }
    return true;
  };
}
export function elevatedScene(c,area,objects,art,ground){
  const {l,r,t,b,s}=area;
  const visible=(o,w)=>o.u>=l-w&&o.u<=r+w&&o.v>=t-w&&o.v<=b+w;
  c.beginPath();
  for(const seg of spans)if(visible(seg,50)){
    c.moveTo(...seg.at(0,0,-seg.z*.5));c.lineTo(...seg.at(seg.len,0,-(seg.z+seg.len*seg.slope)*.5));
  }
  c.strokeStyle='#38344b5e';c.lineWidth=9;c.stroke();
  for(const seg of spans){
    if(!visible(seg,50))continue;
    const {p,at,len,distance,z,slope}=seg;
    const offset=(25-distance%25)%25;
    if(offset<len&&z+slope*offset>3.1)pier(c,at,offset,5.6,z+slope*offset);
    objects.push({kind:'rail',depth:seg.v+seg.dy*len*.25+2,draw:()=>track(c,p,len,z,s>1.65),
      stencil:m=>line(m,[p(-.25,0,z+2),p(len+.25,0,z+2)],'#fff',14)});
  }
  for(const o of portals)if(visible(o,35)){
    objects.push({kind:'portal',depth:o.v+9,draw:()=>portal(c,o.p,s)});
  }
  for(const o of stops)if(visible(o,135)){
    const h=o.length/2,w=o.width/2,p=o.p,z=o.z;
    fill(c,[p(-h,-w,-z*.65),p(h,-w,-z*.65),p(h,w,-z*.65),p(-h,w,-z*.65)],'#38344b5e',null);
    objects.push({kind:'station',depth:o.v+o.length*.25+8,draw:()=>station(c,o,s,ground),stencil:m=>{
      m.save();m.globalCompositeOperation='destination-out';
      const side=p(0,w)[1]>p(0,-w)[1]?w:-w;
      fill(m,[p(-h,side,z),p(h,side,z),p(h,side,z+6.3),p(-h,side,z+6.3)],'#fff',null);
      for(let j=0;j<12;j++){
        const roof=(a,k)=>p(a,(w+.6)*(k/6-1),z+6.2+4*(1-(k/6-1)**2));
        fill(m,[roof(-h,j),roof(h,j),roof(h,j+1),roof(-h,j+1)],'#fff','#fff',.6);
      }
      m.restore();
    }});
  }
}
