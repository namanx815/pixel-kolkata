// Each profile belongs to a specific OSM building ring. Envelope heights are display estimates.
// The 42 uses the façade engineer's measurement and OSM height. See data/design-sources.json.
import {bar,poly,line,oval} from './street-sculpture.js';
export const towers={
  w850238301:['fortyTwo',268,65],
  w359065507:['tata',59,18],
  w362952820:['royal',82,25],
  w193478074:['waterside',70,17],
  w193309444:['tech',76,20],
  w194273229:['benchmark',77,20],
  w238222423:['pinnacle',54,14],
  w358878921:['casadona',61,16],w358878924:['casadona',61,16],
  w754855417:['plaza',11,3],
  w425988279:['urbana',152.4,40],w425988281:['urbana',165,45],
  w425988283:['urbana',165,45],w425988284:['urbana',152.4,40],
  w425988289:['urbana',152.4,40],w425988287:['urbana',152.4,40],
  w425988286:['urbana',152.4,40]
};
const ink='#30384d',white='#fff7db',aqua='#b8e9e5',brass='#d59756';
const material={
  fortyTwo:['#f1e1cd','#a1a4aa','#416884','#88c5d9'],
  urbana:['#e5ece4','#92a4b4','#345476','#68a8c7'],
  royal:['#fff0d3','#c4a483','#454a59','#889da4'],
  waterside:['#e5ebe2','#789293','#155368','#55b1aa'],
  tata:['#ede2ce','#ac978b','#373a4b','#606675'],
  tech:['#ccdcdb','#618192','#245978','#67bdd0'],
  benchmark:['#d4dcde','#7e8b9d','#223d62','#456f9a'],
  pinnacle:['#d2ddd5','#7b8893','#284a61','#528c9a'],
  casadona:['#f2d8a7','#bc9768','#315373','#669cb5'],
  plaza:['#ccd9db','#a0b1b1','#32526e','#66a1b4']
};
// Clip upper-storey volumes against the real ring. The split is along the long building axis.
function segment(p,start,end){
  let a=0,b=0,longest=0;
  for(let i=2;i<p.length;i+=2){
    const x=p[i]-p[i-2],y=(p[i+1]-p[i-1])*2,len=Math.hypot(x,y);
    if(len>longest){longest=len;a=Math.abs(x)/len;b=y*Math.sign(x)/len}
  }
  let pairs=[];const dot=([x,y])=>x*a+2*y*b;
  for(let i=0;i<p.length-2;i+=2)pairs.push([p[i],p[i+1]]);
  const vals=pairs.map(dot),lo=Math.min(...vals),span=Math.max(...vals)-lo;
  for(const [at,side] of [[start,1],[end,-1]]){
    const res=[];let prev=pairs.at(-1);
    for(const cur of pairs){
      const q=side*(dot(cur)-lo-span*at),r=side*(dot(prev)-lo-span*at);
      if((q>=0)!==(r>=0)){
        const t=r/(r-q);res.push([prev[0]+(cur[0]-prev[0])*t,prev[1]+(cur[1]-prev[1])*t]);
      }
      if(q>=0)res.push(cur);prev=cur;
    }
    pairs=res;
  }
  return pairs.concat([pairs[0]]).flat();
}
function shrink(p,f){
  const u=p.filter((_,i)=>!(i%2)),v=p.filter((_,i)=>i%2);
  const center=[(Math.min(...u)+Math.max(...u))/2,(Math.min(...v)+Math.max(...v))/2];
  return p.map((x,i)=>center[i%2]+f*(x-center[i%2]));
}
function palace(c,w,h,rows,bright,major,s){
  const unit=h/rows,cols=Math.max(1,Math.round(w/3.35)),step=w/cols;
  const stone=bright?'#ffedc9':'#d3b593',edge=bright?'#ce9968':'#9b7659';
  for(let j=0;j<rows;j++){
    const y=j*unit;
    for(let k=0;k<cols;k++){
      const x=step*(k+.5),r=step*.235;
      bar(c,x-r-.18,y+.49,2*r+.36,unit*.68,edge);
      bar(c,x-r,y+.43,2*r,unit*.63,'#3c4250');
      if(j===0||j===rows-1)oval(c,x,y+.61,r,.51,'#3c4250');
      if(s>1.1){
        bar(c,x-r+.09,y+.58,r*1.3,unit*.4,'#70838c');
        bar(c,x-.07,y+.5,.14,unit*.66,stone);
        bar(c,x-r-.27,y+unit*.8,2*r+.54,.23,white);
      }
    }
    if(j%4===0||j===rows-1){
      bar(c,0,y,w,.42,edge);bar(c,0,y-.15,w,.24,white);
    }
  }
  for(let k=0;k<=cols;k+=3){
    const x=k*step;
    bar(c,x-.66,0,1.32,h,edge);bar(c,x-.52,0,.83,h,stone);bar(c,x-.49,0,.21,h,white);
    for(let j=0;j<rows;j+=4)bar(c,x-.8,j*unit+.4,1.6,.42,white);
  }
  if(major&&w>24&&h>45){
    const m=w/2;
    bar(c,m-9.1,h-17,18.2,17,edge);bar(c,m-8.52,h-16.5,17.04,16.49,stone);
    for(let j=-1;j<=1;j++){
      const x=m+j*5.34;
      oval(c,x,h-8.45,1.91,2.87,ink);bar(c,x-1.9,h-8.56,3.8,8.61,ink);
      bar(c,x-1.47,h-8,1.24,7.7,'#bd9454');bar(c,x+.2,h-8,1.24,7.7,'#eed58b');
    }
    for(let k=-2;k<2;k++){
      const x=m+2.65+k*5.3;
      bar(c,x-.64,h-13,1.28,12.6,white);bar(c,x-.93,h-14,1.86,1.06,white);
    }
    for(const y of [h-17,h-14.4,h-2.1])bar(c,m-9.46,y,18.92,.68,white);
  }
}
function glass(c,w,h,rows,type,bright,major,s,base){
  const [sun,shade,deep,pane]=material[type],frame=bright?sun:shade;
  const apartment=type==='fortyTwo'||type==='urbana',tata=type==='tata';
  const lobby=base?0:type==='fortyTwo'?11:tata?4.8:Math.min(6,h*.19);
  const floors=Math.max(1,rows-(lobby?type==='fortyTwo'?3:1:0)),unit=(h-lobby)/floors;
  const n=Math.max(1,Math.round(w/(tata?3.7:apartment?3.3:2.55))),step=w/n;
  bar(c,0,0,w,h,deep);
  if(h<3)return;
  for(let j=0;j<floors;j++){
    const y=j*unit;
    bar(c,0,y+.13,w,unit*(apartment?.58:.7),pane);
    if(tata){
      bar(c,0,y+.12,w,.73,frame);bar(c,0,y+.83,w,.29,'#1d2d42');
      bar(c,0,y+unit-.39,w,.39,frame);
    }else{
      const thin=type==='waterside'||type==='tech';
      bar(c,0,y,w,thin?.18:.35,frame);
      if(apartment){
        bar(c,0,y+.49*unit,w,unit*.22,'#213a51');
        bar(c,0,y+.73*unit,w,.22,bright?white:aqua);
      }
      if(j%5===0&&type==='benchmark')bar(c,0,y,w,1.47,frame);
      if(j%7===0&&type==='pinnacle')bar(c,0,y,w,.93,white);
      if(type==='waterside')bar(c,0,y+unit*.63,w,.19,'#aef4dd');
    }
    if(s>1.45)for(let k=0;k<n;k++){
      const lit=(k*5+j*7)%19;
      if(lit===1||lit===7)bar(c,k*step+.3,y+.32,step*.65,unit*.36,lit===1?'#c8f7ff45':'#1b304550');
    }
  }
  if(!tata&&w>4){
    poly(c,[0,0,w*.76,0,w*.31,h*.44,0,h*.6],'#fafffd22',null);
    poly(c,[w*.87,0,w,0,w*.42,h*.7,w*.25,h*.7],'#f7fffb16',null);
  }
  for(let j=0;j<=n;j++){
    const x=j*step;
    bar(c,x-.1,0,tata?.75:.19,h,tata?frame:'#243849a8');
    if(s>1.5)bar(c,x+.17,.13,.10,h-.12,bright?white:aqua);
  }
  if(type==='fortyTwo'||type==='urbana'){
    const points=type==='fortyTwo'?[.11,.29,.7,.88]:[.04,.22,.78,.96];
    for(const t of points){
      const x=w*t,b=Math.min(w*.061,type==='fortyTwo'?1.63:1.16);
      bar(c,x-b*.5,0,b+.34,h,'#435262');bar(c,x-b*.55,0,b,h,frame);bar(c,x-b*.55,0,b*.24,h,white);
    }
    if(type==='urbana'){
      bar(c,w*.424,0,w*.15,h,'#22638c');bar(c,w*.49,0,.28,h,aqua);
    }else{
      for(let j=14;j<floors;j+=16)bar(c,0,j*unit,w,1.18,sun);
    }
  }else if(type==='waterside'||type==='casadona'){
    const core=type==='waterside'?.71:.16,b=w*(type==='waterside'?.155:.23);
    bar(c,w*core,0,b,h,frame);bar(c,w*core,0,.53,h,white);
    for(let j=0;j<floors;j++)bar(c,w*core+b*.25,j*unit+.46,b*.56,unit*.46,deep);
    if(type==='casadona')for(let j=1;j<=4;j++)bar(c,w*.55+j*w*.068,0,.54,h,frame);
  }else if(type==='benchmark'){
    const x=w*.24,b=w*.16;
    for(const [u,k,col] of [[0,1,'#556273'],[.08,.82,frame],[.17,.49,sun],[.32,.18,white]])bar(c,x+u*b,0,b*k,h,col);
    bar(c,w*.72,0,w*.12,h,frame);
  }else if(type==='tech'&&major){
    for(let x=5;x<w;x+=9)bar(c,x,0,.58,h,sun);
    poly(c,[w*.33,h,w*.45,h-15,w*.71,h-15,w*.64,h],'#204a64');
    for(let k=0;k<6;k++)line(c,w*.33+k*w*.06,h,w*.45+k*w*.05,h-15,aqua,.24);
    poly(c,[w*.27,h-5,w*.44,h-8,w*.76,h-6,w*.68,h-4.42],'#d5e9e3');
    for(const x of [.38,.63])for(const d of [-1,1])line(c,w*x,h,w*x+d*2,h-5.46,white,.47);
  }else if(type==='pinnacle'){
    for(const x of [.06,.46,.54,.92])bar(c,w*x,0,w*.027,h,frame);
    bar(c,w*.48,0,w*.04,h,'#1e4752');
  }
  if(!bright)bar(c,0,0,w,h,'#1c243d32');
  bar(c,0,0,w,.5,sun);bar(c,0,0,.27,h,ink);bar(c,w-.26,0,.26,h,ink);
}
function mass(c,p,z0,z1,type,count,s,faces,roof){
  const list=faces(p),main=list.reduce((a,b)=>!a||b.dx>a.dx?b:a,null);
  for(const f of list){
    c.save();c.transform(1,f.dy/f.dx,0,1,f.x,f.y-z1);
    const w=f.dx,h=z1-z0;
    c.beginPath();c.rect(0,0,w,h);c.clip();
    bar(c,0,0,w,h,material[type][f.dy>0?0:1]);
    if(s>.62&&w>1.23){
      if(type==='royal')palace(c,w,h,count,f.dy>0,f===main,s);
      else glass(c,w,h,count,type,f.dy>0,f===main,s,z0);
    }
    c.restore();
  }
  c.beginPath();roof(c,p,z1);c.fillStyle=type==='royal'?'#d4bd99':'#acb9bd';c.fill();
  c.strokeStyle=ink;c.lineWidth=.46;c.stroke();
  c.save();c.clip();c.strokeStyle=white;c.lineWidth=1.57;c.stroke();c.restore();
}
export function drawTower(c,o,s,faces,roof){
  const [type,h,count]=towers[o.id],p=o.pts;
  const build=(shape,lo,hi,floors,style=type)=>mass(c,shape,lo,hi,style,floors,s,faces,roof);
  if(type==='waterside'){
    build(p,0,9,2,'plaza');
    for(const [l,r,z,n] of [[.51,.99,70,15],[.015,.475,49,11]]){
      const a=segment(p,l,r);
      build(a,9,z-3,n);build(shrink(a,.87),z-3,z,1,'plaza');
    }
  }else if(type==='royal'){
    build(p,0,h-15,count-4);
    for(const [l,r] of [[.81,.99],[.29,.71],[.01,.19]]){
      const a=segment(p,l,r);
      build(a,h-15,h-8,2);
      build(shrink(a,.94),h-8,h-4,1);
      if(l===.29)build(shrink(a,.75),h-4,h,1);
    }
  }else if(type==='fortyTwo'){
    build(p,0,h-12,count-2);build(shrink(p,.9),h-12,h-5,2);
    build(shrink(p,.68),h-5,h,1,'plaza');
  }else if(type==='tata'){
    build(p,0,h-3,count);build(shrink(p,.68),h-3,h,1,'plaza');
  }else if(type==='urbana'){
    build(p,0,h-5,count);build(shrink(p,.86),h-5,h-1.1,1,'plaza');
    build(shrink(p,.72),h-1.1,h,1,'plaza');
  }else if(type==='casadona'){
    build(p,0,h-8,count-2);
    build(segment(p,.1,.94),h-8,h-4,1);
    build(segment(p,.33,.87),h-4,h,1);
  }else{
    build(p,0,h-4,count-1);
    build(shrink(p,.82),h-4,h,1,'plaza');
  }
}
