// Projected OSM rings stay in map metres, including each interior ring.
// Heights, bay counts, profile details and roof finishes are artistic estimates.
export const blocks={r5408972:19,r2900062:15.5};
const brick=['#ae4633','#812f2c','#e17951','#f6cf97','#8f5344','#482e38'];
const stone=['#e7c698','#ba9573','#ffefc6','#fff4cf','#beb1a1','#584f51'];
function trace(c,p,h=0,begin=true){
  if(begin)c.beginPath();
  c.moveTo(p[0],p[1]-h);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]-h);
  c.closePath();
}
function band(c,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function paint(c,color){c.fillStyle=color;c.fill()}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function outline(c,pts,fill,stroke,w=.23){
  trace(c,pts);paint(c,fill);
  if(stroke)band(c,stroke,w);
}
function figure(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  rect(c,-1.18,-.68,2.36,.68,'#f3c586');
  outline(c,[-.96,-.62,-.39,-2.6,-.68,-3.6,.54,-3.6,.76,-.66],'#e3c9a6','#603d38');
  rect(c,-.4,-4.35,.83,.8,'#ffedc1');rect(c,-.9,-3.62,1.53,.38,'#b79573');
  rect(c,-.94,-4.7,.16,4.05,'#705041');rect(c,-.92,-4.81,.23,.33,'#ffedc1');
  c.restore();
}
function pediment(c,w,h,p){
  const m=w/2;
  c.save();c.translate(m,0);
  rect(c,-18.4,-h,36.8,h-6,'#763334');
  for(let j=-2;j<=2;j++){
    rect(c,j*6.25-1.46,-h+2,2.92,9.4,'#392e36');
    rect(c,j*6.25-1.25,-h+2,1.8,8.5,'#355262');
  }
  for(let j=0;j<6;j++){
    const x=(j-2.5)*6.25;
    rect(c,x-1.04,-6.6,2.08,6.6,'#b65235');rect(c,x-1.2,-.82,2.4,.82,p[3]);
    rect(c,x-.88,-18.65,1.82,12.06,'#714336');rect(c,x-.78,-18.59,1.39,12.05,'#e9b77d');
    rect(c,x-.52,-18.4,.36,11.65,'#fff1bf');
    for(const y of [-18.75,-18.24,-7.4])rect(c,x-1.2,y,2.4,.48,'#ffe1a4');
    for(const side of [-1,1])rect(c,x+side*.94-.22,-18.07,.47,.6,p[3]);
  }
  rect(c,-19.3,-7,38.6,.61,p[3]);rect(c,-19.2,-6.38,38.4,.36,p[5]);
  rect(c,-19.3,-20,38.6,1.6,p[2]);rect(c,-20,-19.4,40,.6,p[3]);
  outline(c,[-20,-20,0,-26,20,-20],'#792f2b','#4b3431',.45);
  outline(c,[-18.2,-20.45,0,-25.7,18.2,-20.45],'#c05b3c','#ffe0a2',.73);
  c.beginPath();c.arc(0,-22.55,1.17,0,Math.PI*2);paint(c,'#80412c');band(c,p[3],.37);
  for(let i=1;i<=7;i++)for(const s of [-1,1])rect(c,s*i*1.56,-22.3+i*.18,.79,.62,p[3]);
  figure(c,0,-25.84,1.18);
  for(const x of [-21,21,-25,25])figure(c,x,-20.3,.72);
  c.restore();
}
function facade(c,x,y,X,Y,h,p,inside,scale){
  if(X<x){[x,X]=[X,x];[y,Y]=[Y,y]}
  const width=X-x;
  if(width<.12)return;
  const writers=p===brick,main=writers&&!inside&&width>180;
  const levels=writers?3:2,rise=h/levels,n=Math.max(1,Math.round(width/(writers?4.34:4.8)));
  const bay=width/n;
  c.save();c.transform(1,(Y-y)/width,0,1,x,y);
  rect(c,0,-h,width,h,inside||Y<y&&!main?p[1]:p[0]);
  rect(c,0,-.6,width,.6,p[5]);
  if(width>2.7&&scale>.54){
    for(let f=0;f<levels;f++){
      const base=-rise*f;
      rect(c,0,base-rise+.1,width,.58,p[5]);
      rect(c,0,base-rise,width,.39,p[3]);
      for(let b=0;b<n;b++){
        const a=(b+.5)*bay,rad=bay*(f||!writers?.244:.337),top=base-rise+1.04+rad;
        c.beginPath();c.moveTo(a-rad,base-.57);c.arc(a,top,rad,Math.PI,2*Math.PI);c.lineTo(a+rad,base-.57);
        paint(c,inside?'#47373c':'#302d36');band(c,writers?'#efaa6d':p[3],.21);
        if(scale>1){
          rect(c,a-rad+.15,top,rad*1.4,base-.87-top,inside?'#605157':'#364e59');
          rect(c,a-.09,top,.18,base-.68-top,p[2]);
          rect(c,a-rad,top,rad*2,.19,p[3]);
          rect(c,a-rad-.3,base-.7,rad*2+.6,.29,p[3]);
          rect(c,a-.24,top-rad-.18,.48,.48,p[3]);
          if(f||!writers){
            rect(c,b*bay,base-1.52,.42,1.1,p[3]);
            rect(c,b*bay,base-1.65,bay,.18,p[3]);
            for(let q=1;q<6;q++)rect(c,(b+q/6)*bay,base-1.51,.12,.81,p[2]);
          }
        }
        if(main&&b%4===0){
          rect(c,b*bay-.56,base-rise,1.12,rise-.41,'#d56440');
          rect(c,b*bay-.46,base-rise,.28,rise-.57,p[3]);
          rect(c,b*bay-.6,base-rise+.6,1.2,.43,p[3]);
        }
      }
    }
  }
  rect(c,0,-h-.54,width,.85,p[3]);rect(c,0,-h+.28,width,.26,p[5]);
  if(main){
    for(const sign of [-1,1])for(const distance of [42,80,96]){
      const x=width/2+sign*distance;
      rect(c,x-4,-h-2.36,8,2.35,p[0]);
      rect(c,x-4.42,-h-2.65,8.84,.55,p[3]);
      for(const offset of [-3.45,3.45]){
        rect(c,x+offset-.38,-h,.76,h-1.17,p[2]);
        rect(c,x+offset-.39,-h,.3,h-1.28,p[3]);
        rect(c,x+offset-.77,-h-1.29,1.54,1.13,p[3]);
      }
      figure(c,x,-h-2.68,.81);
    }
    pediment(c,width,h,p);
  }
  c.restore();
}
export function heritage(c,o,holes,scale){
  const p=o.id==='r5408972'?brick:stone,h=o.lift;
  c.save();c.lineJoin='round';
  const sides=[];
  let winding=0;
  for(let i=2;i<o.pts.length;i+=2){
    const [x,y,X,Y]=o.pts.slice(i-2,i+2);
    winding+=x*Y-X*y;
    sides.push([x,y,X,Y]);
  }
  sides.sort((a,b)=>a[1]+a[3]-b[1]-b[3]);
  for(const side of sides)if((side[2]-side[0])*winding<0)facade(c,...side,h,p,false,scale);
  trace(c,o.pts,h);paint(c,p[4]);band(c,p[5],.65);
  c.save();c.clip();
  // Red-tiled perimeter ridges and white parapets stop at the building line.
  for(const [color,w] of [[p[5],10],[p===brick?'#9e4934':'#d5c5ac',9],[p[2],2.7],[p[3],1.15]])band(c,color,w);
  if(scale>1){
    for(const [x,y,X,Y] of sides){
      const dx=X-x,dy=Y-y,n=Math.round(Math.hypot(dx,dy)/2.6);
      for(let j=0;j<n;j++)rect(c,x+dx*j/n-.3,y+dy*j/n-h-.26,.66,.54,p[5]);
    }
  }
  for(const ring of holes){
    c.save();trace(c,ring,h);paint(c,p===brick?'#a89578':'#679147');band(c,p[3],1.65);c.clip();
    if(p===stone){
      const xs=ring.filter((_,i)=>i%2===0),ys=ring.filter((_,i)=>i%2);
      const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2-h*.57;
      for(const m of [-.5,.5]){
        c.beginPath();c.moveTo(x-26,y-m*26);c.lineTo(x+26,y+m*26);band(c,'#e3cc9d',2.1);
      }
      c.beginPath();c.ellipse(x,y,5.2,2.6,0,0,7);paint(c,'#4bafbd');band(c,'#fff2cf',.8);
      rect(c,x-.27,y-3,.54,3,'#d6ffff');
    }
    // Only the rear, inward-looking arcades are visible through the roof cut.
    let area=0;
    for(let i=2;i<ring.length;i+=2)area+=ring[i-2]*ring[i+1]-ring[i]*ring[i-1];
    for(let i=2;i<ring.length;i+=2){
      if((ring[i]-ring[i-2])*area<=0)continue;
      facade(c,ring[i-2],ring[i-1],ring[i],ring[i+1],h,p,true,scale);
    }
    o.drawCourt?.();
    c.restore();trace(c,ring,h);band(c,p[5],.76);band(c,p[3],.34);
  }
  c.restore();
  // Redraw only the visible parapet and pediment above the near roof edge.
  if(p===brick){
    const face=sides.find(([x,y,X,Y])=>Math.abs(X-x)>180&&(X-x)*winding<0);
    if(face)facade(c,...face,h,p,false,scale);
  }
  c.restore();
}
