// Public road ways are shared by the map workers and the moving traffic pass.
// Interpolate along real metres, independent of camera zoom or foreshortening.
import {traffic} from './vehicles.js';
export const crossings=await (await fetch('data/crossings.json')).json();
const roads=crossings.roads, root=Math.SQRT1_2;
const asphalt='#586274';
function getRoad(id){
  const r=roads[id];
  if(r.segs)return r;
  const pts=r.xy,segs=[];
  let length=0;
  for(let i=2;i<pts.length;i+=2){
    const a=pts[i-2],b=pts[i-1],x=pts[i]-a,y=pts[i+1]-b;
    const len=Math.hypot(x,y);
    if(len<.01)continue;
    segs.push({u:(a+b)*root,v:(b-a)*root*.5,dx:(x+y)*root/len,dy:(y-x)*root/len,start:length,len});
    length+=len;
  }
  r.id=id;r.length=length;r.segs=segs;
  r.height=r.level>1?10.4:7.6;
  return r;
}
function section(r,d){
  let a=0,b=r.segs.length;
  while(a+1<b){const i=(a+b)>>1;if(r.segs[i].start<=d)a=i;else b=i}
  return r.segs[a];
}
function lift(r,d){
  const [a,b]=r.approach;
  const q=Math.max(0,Math.min(1,(d+a)/75,(r.length-d+b)/75));
  return r.height*q*(2-q);
}
function point(r,d,side=0,h=0,ground=false){
  const {u,v,dx,dy,start}=section(r,d),t=d-start;
  return [u+dx*t-dy*side,v+(dy*t+dx*side)*.5-(ground?0:lift(r,d))-h];
}
function stroke(c,points,color,w){
  c.beginPath();for(const q of points)c.lineTo(...q);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function fill(c,points,color){
  c.beginPath();for(const q of points)c.lineTo(...q);c.closePath();c.fillStyle=color;c.fill();
}
function member(c,a,b,w,color){
  stroke(c,[a,b],'#35465a',w+.75);stroke(c,[a,b],color,w);
}
function pier(c,r,d){
  const h=lift(r,d);
  if(h<2.9)return;
  const [x,y]=point(r,d,0,0,true),w=Math.min(2.5,r.width*.23);
  fill(c,[[x-w,y],[x,y+1.1],[x+w,y],[x+w,y-h+2],[x-w,y-h+2]],'#756d6e');
  fill(c,[[x-w,y],[x,y+1.1],[x,y-h+1.9],[x-w,y-h+2]],'#b6aa96');
  const cap=r.width*.42;
  member(c,point(r,d,-cap,-2),point(r,d,cap,-2),1.85,'#a69987');
  stroke(c,[[x-w+.25,y-.15],[x-w+.25,y-h+2.3]],'#e0cfaf',.32);
}
function structure(c,r,far){
  const {style,center,length:L,width}=r;
  if(!style)return;
  const w=width/2,sign=section(r,center).dx<0?-1:1;
  const side=(far?-1:1)*sign*w;
  const p=(d,h,y=side)=>point(r,d,y,h);
  if(style==='truss'||style==='girder'){
    const long=style==='truss',bays=long?30:45,step=L/bays;
    const height=i=>long?i<2||i>bays-2?67-9*Math.abs(i<2?i-2:i-bays+2):21+46*(Math.max(0,1-Math.min(i-2,bays-2-i)/9)**1.5):9+3*Math.sin(Math.PI*(i%5)/5);
    for(let i=0;i<bays;i++){
      const a=i*step,b=a+step,h=height(i),k=height(i+1);
      member(c,p(a,0),p(a,h),long?1.35:1.05,'#bac8cc');
      member(c,p(a,i%2?h:1),p(b,i%2?1:k),long?1.35:1,'#a0b4bc');
      member(c,p(a,h),p(b,k),long?2.55:1.35,'#e2e0cb');
      if(!far&&long&&i%2===0)member(c,p(a,h),p(a,h,-side),1.15,'#d6d8cc');
      if(long&&(i===2||i===bays-2))member(c,p(a,-7),p(a,h),4.1,'#abb8bf');
    }
    member(c,p(L,0),p(L,height(bays)),1.2,'#b6c1bf');
    return;
  }
  // Paired one-way decks each carry one external plane of stays.
  // The centre of the mapped river crossing anchors the HRBC span lengths.
  if(far!==(section(r,center).dx<0))return;
  const cable=style==='cable';
  const towers=cable?[-228.5,228.5]:[-330,-220,-110,0,110,220,330];
  for(const off of towers){
    const d=center+off,top=cable?92:18;
    const tower=(v,h)=>point(r,v,cable?w+1:-w,h);
    member(c,tower(d,-7),tower(d,top),cable?5:2.5,'#bbcacb');
    stroke(c,[tower(d-.9,0),tower(d-.9,top)],'#f8ebc9',cable?1.05:.6);
    if(cable){
      member(c,tower(d-5,-5.6),tower(d+5,-5.6),4.5,'#a7b4b8');
      member(c,tower(d-2,top),tower(d+2,top),1.25,'#f1e3c0');
    }
    for(const sign of [-1,1]){
      const span=cable?(sign*off>0?183:222):52;
      const n=cable?14:5;
      for(let j=1;j<=n;j++){
        const foot=d+sign*span*(.12+.88*j/n);
        if(foot<0||foot>L)continue;
        const a=tower(d,top*(.63+.37*j/n)),b=tower(foot,.85);
        stroke(c,[a,b],'#40566a',cable?1.05:.75);
        stroke(c,[a,b],'#f7e9c2',cable?.53:.33);
      }
    }
  }
}
function renderDeck(c,r,area){
  const {length:L,width,lanes}=r,w=width/2;
  const at=(d,y,h)=>point(r,d,y,h);
  const samples=[];
  for(const seg of r.segs){
    const count=Math.ceil(seg.len/16);
    for(let i=0;i<count;i++)samples.push(seg.start+seg.len*i/count);
  }
  samples.push(L);
  // One strip each for the soffit and asphalt, continuous round curves.
  const ribbon=(a,b,h,color)=>fill(c,[...samples.map(d=>at(d,a,h)),...samples.map(d=>at(d,b,h)).reverse()],color);
  structure(c,r,true);
  for(const sign of [-1,1]){
    const y=sign*(w+.42);
    const edge=samples.map(d=>at(d,y,0));
    const bottom=samples.map(d=>at(d,y,-Math.min(1.8,lift(r,d)))).reverse();
    fill(c,[...edge,...bottom],sign===1?'#827a75':'#615f64');
    stroke(c,bottom,'#625c5a',.45);
  }
  ribbon(-w-.3,w+.3,0,asphalt);
  if(area.s>.52){
    c.setLineDash([3.65,4.5]);
    for(let i=1;i<lanes;i++)stroke(c,samples.map(d=>at(d,width*(i/lanes-.5),.05)),'#ddd5ad',.31);
    c.setLineDash([]);
  }
  for(const sign of [-1,1]){
    const y=sign*w;
    stroke(c,samples.map(d=>at(d,y,.15)),'#374656',1.13);
    stroke(c,samples.map(d=>at(d,y,.64)),'#eae5ce',.81);
    if(area.s>.85&&L>22){
      c.setLineDash([2.6,2.6]);
      stroke(c,samples.map(d=>at(d,y,.58)),'#3984ab',.79);
      c.setLineDash([]);
      stroke(c,samples.map(d=>at(d,y,1.25)),'#414a54',.24);
      for(let d=1;d<L;d+=5.2)stroke(c,[at(d,y,.65),at(d,y,1.3)],'#344752',.25);
    }
  }
  if(area.s>.72&&L>45&&width>=6)for(let d=19;d<L-4;d+=37){
    const side=r.dir||1,y=w*side;
    const base=at(d,y,.8),head=at(d,y,6.3),arm=at(d,y-side*1.85,6.65);
    stroke(c,[base,head,arm],'#35414f',.38);
    stroke(c,[head,arm],'#ffedb2',.41);
  }
  structure(c,r,false);
}
export function roadScene(c,area,layers,canvas){
  const visible=[];
  for(const kind of ['lane','street','avenue'])for(const f of layers[kind])if(roads[f.id])visible.push(getRoad(f.id));
  visible.sort((a,b)=>a.level-b.level||a.width-b.width||a.id.localeCompare(b.id));
  canvas.decks=visible.map(r=>r.id);
  c.save();
  for(const r of visible){
    if(r.length<10)continue;
    const shadow=r.segs.map(s=>point(r,s.start,0,-lift(r,s.start)*.47,true));
    shadow.push(point(r,r.length,0,-lift(r,r.length)*.47,true));
    stroke(c,shadow,'#38344b5e',r.width*.77);
    const spacing=r.style==='girder'?95:r.style==='extradosed'?110:31;
    for(let d=spacing/2;d<r.length;d+=spacing){
      if(r.style==='cable'&&Math.abs(d-r.center)<319||r.style==='truss')continue;
      pier(c,r,d);
    }
  }
  for(const r of visible)renderDeck(c,r,area);
  c.restore();
}
export function bridgeTraffic(c,ids,t,z,cx,cy,factor,dark){
  c.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);
  for(const id of ids){
    const r=getRoad(id),seed=Number(id.slice(1));
    if(r.length<14||r.width<4)continue;
    const count=Math.max(1,Math.round(r.length/37));
    for(let lane=0;lane<r.lanes;lane++){
      const sign=r.dir||(lane<r.lanes/2?1:-1);
      const y=r.width*((lane+.5)/r.lanes-.5);
      const speed=7+((seed+lane*3)%5);
      for(let j=0;j<count;j++){
        const progress=((j+(seed%97)/97+lane*.37)/count+t*speed/r.length)%1;
        const d=(sign===1?progress:1-progress)*r.length;
        const [x,v]=point(r,d,y),X=x*z+cx,Y=v*z+cy;
        if(X< -45||Y< -45||X>innerWidth+45||Y>innerHeight+45)continue;
        const seg=section(r,d);
        traffic(c,x,v,Math.atan2(sign*seg.dy,sign*seg.dx),seed+lane*229+j,Math.max(r.width,11),true);
        if(dark){
          c.fillStyle='#ffeaaf';c.fillRect(x+seg.dx*sign*2.2,v+seg.dy*sign*1.1,.85,.47);
        }
      }
    }
  }
}
