// The outer stand and field are independent OSM rings. The track, roof and
// grandstands are inferred between them, with height in projected metres.
import {line,bar,poly,oval} from './street-sculpture.js';
const ink='#354352',chalk='#fff9d9',steel='#577285';
export function iso([x,y]){return [(x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2/2]}
export function trace(c,p,h=0){
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y-h);
}
function fill(c,col){c.fillStyle=col;c.fill()}
function stroke(c,col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function ribbon(c,p,q,col){
  trace(c,p);for(let j=q.length-1;j>=0;j--)c.lineTo(...q[j]);c.closePath();fill(c,col);
}
function field(c,points,art){
  // Pick the long axis from the shortest-side midpoint on a rotated rectangle.
  const [o,a,,b]=points.map(iso),length=(p)=>Math.hypot(p[0]-o[0],2*(p[1]-o[1]));
  const [w,h]=length(a)<length(b)?[a,b]:[b,a];
  c.save();c.transform((w[0]-o[0])/70,(w[1]-o[1])/70,(h[0]-o[0])/108,(h[1]-o[1])/108,...o);
  bar(c,-2,-2,74,112,'#276943');
  for(let i=0;i<12;i++)bar(c,0,i*9,70,9,i%2?'#579f47':'#6bb34d');
  c.lineWidth=.48;c.strokeStyle=chalk;c.strokeRect(1,1,68,106);
  line(c,1,54,69,54,chalk,.48);
  c.beginPath();c.arc(35,54,9.15,0,7);c.stroke();
  for(const y of [12,54,96])oval(c,35,y,.48,.48,chalk);
  for(const y of [1,107]){
    const d=y===1?1:-1;
    c.strokeRect(14.8,y,40.4,16.5*d);c.strokeRect(25.8,y,18.4,5.5*d);
    c.beginPath();c.arc(35,y+11*d,9.15,d===1?.66:3.8,d===1?2.48:5.62);c.stroke();
    bar(c,31.2,y,7.6,-2*d,'#f6fff498');c.strokeRect(31.2,y,7.6,-2*d);
  }
  c.restore();
}
function mast(c,x,y,h,w){
  for(const side of [-1,1])line(c,x+1.1*side,y,x+.54*side,y-h,steel,1);
  for(let j=0;j<7;j++)line(c,x-1,y-j*h/7,x+1,y-(j+1)*h/7,steel,.5);
  bar(c,x-w/2,y-h-3,w,5,ink);
  for(let i=1;i<w;i+=1.7)for(let j=0;j<2;j++)bar(c,x-w/2+i,y-h-2.45+j*2,1.26,1.48,'#ffffdf');
}
export function stadium(c,g,s,art){
  const outline=g.ring.map(iso),[x,y]=iso(g.center);
  const ring=(r,h)=>outline.map(([a,b])=>[x+(a-x)*r,y+(b-y)*r-h]);
  c.save();
  if(!g.bowl){
    trace(c,outline);fill(c,'#739e59');stroke(c,'#e7d1a7',3.3);
    field(c,g.field,art);
    const [o,a,,b]=g.field.map(iso);
    const [w,h]=Math.hypot(a[0]-o[0],2*(a[1]-o[1]))<Math.hypot(b[0]-o[0],2*(b[1]-o[1]))?[a,b]:[b,a];
    const at=(u,v)=>[o[0]+(w[0]-o[0])*u+(h[0]-o[0])*v,o[1]+(w[1]-o[1])*u+(h[1]-o[1])*v];
    c.save();trace(c,outline);c.clip();
    for(const [u,d] of [[-.074,-1],[1.074,1]]){
      for(let j=0;j<11;j++){
        const f=u+d*j*.016;
        const [a,b]=at(f,.02),[k,l]=at(f,.98);
        line(c,a,b-j*.44,k,l-j*.44,g.colors[Math.floor(j/3)%2],1.92);
      }
      for(let j=0;j<=6;j++){
        const [a,b]=at(u,.04+j*.153),[k,l]=at(u+d*.18,.04+j*.153);
        line(c,a,b,k,l-4.5,chalk,1.14);
        if(d===1)line(c,k,l-4.5,k,l-12,ink,.72);
      }
      if(d===1){
        const roof=[at(1.07,.04),at(1.29,.04),at(1.29,.96),at(1.07,.96)];
        trace(c,roof,12);c.closePath();fill(c,'#d9e1df');stroke(c,ink,.56);
        for(let j=0;j<27;j++){
          const v=.05+j*.034;
          const [x,y]=at(1.07,v),[a,b]=at(1.29,v);
          line(c,x,y-12,a,b-12,j%4?'#aabcc5':g.colors[0],.68);
        }
      }
      if(art)for(const v of [.02,.98])mast(c,...at(u+.19*d,v),21,7);
    }
    c.restore();c.restore();return;
  }
  const outer=ring(1,0);
  trace(c,outer);fill(c,'#28455b');stroke(c,'#a9ae99',8);
  // Rear wall, continuous stands, eight-lane track and independently aligned pitch.
  ribbon(c,ring(1,0),ring(1,25),'#455366');
  trace(c,ring(.98,24));fill(c,'#485b6c');
  trace(c,ring(.67,0));fill(c,'#b74c37');
  for(let j=0;j<=8;j++){trace(c,ring(.563+j*.0108,0));stroke(c,'#ffcf9d',.32)}
  trace(c,ring(.56,0));fill(c,'#378348');
  field(c,g.field,art);
  const tiers=[[.653,.75,1,7.8,'#789ac3'],[.75,.863,8.8,15.7,'#5091bb'],[.863,.985,16.7,24,'#6087ad']];
  for(const [lo,hi,h0,h1,col] of tiers){
    const from=ring(lo,h0),to=ring(hi,h1);
    ribbon(c,from,to,col);
    for(let i=0;i<8;i++){
      trace(c,ring(lo+(hi-lo)*i/8,h0+(h1-h0)*i/8));stroke(c,i%2?'#bfd6df':'#416085',.62);
    }
    for(let j=0;j<from.length-1;j++){
      line(c,...from[j],...to[j],j%4===0?'#f3d79c':'#dce7e8',j%4===0?1.32:.69);
      if(j%2===0&&art){const [u,v]=to[j];bar(c,u-1.3,v,2.8,1.75,ink)}
    }
    trace(c,to);stroke(c,'#eef3e6',1.27);
  }
  const top=ring(1,26),foot=ring(1,0);
  for(let i=1;i<top.length;i++){
    const [a,b]=top[i-1],[d,e]=top[i];
    if((b+e)/2<y-26)continue;
    poly(c,[a,b,d,e,d,e+26,a,b+26],d>a?'#9aaba8':'#b7bab1',ink,.44);
    for(const h of [4,12,20]){
      line(c,a,b+h,d,e+h,'#506775',3.6);line(c,a,b+h-2,d,e+h-2,chalk,1);
    }
    line(c,a,b,...foot[i-1],'#ebe3c7',1.74);
    if(i%3===0)line(c,a,b+24,a+(d-a)*.62,b+24+(e-b)*.62,'#283948',3.6);
  }
  // Segmented silver canopy with an open oval centre and pale blue fascia.
  const rim=ring(1.025,29),lip=ring(.826,31.5);
  ribbon(c,ring(1.025,25),rim,'#67758b');
  for(let j=1;j<rim.length;j++){
    poly(c,[...rim[j-1],...rim[j],...lip[j],...lip[j-1]],j%4===0?'#b4c9ce':j%2?'#e7e8db':'#d1dedd','#788b96',.35);
    line(c,...lip[j],...rim[j],chalk,.68);
  }
  trace(c,lip);stroke(c,steel,1.55);trace(c,rim);stroke(c,'#edf0dc',1.45);
  if(art)for(const point of g.lamps){
    const [a,b]=iso(point);bar(c,a-1.8,b-32.3,3.6,1.52,'#fff6c8');
  }
  c.restore();
}
