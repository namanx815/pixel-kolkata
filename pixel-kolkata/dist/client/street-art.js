import {streetData} from './elevated.js';
import {crossings} from './crossings.js';

const awnings=['#ae4736','#2a6783','#308573','#d48128','#9c4752','#30798c'];
const cloth=['#f5ddab','#dc5433','#36858a','#875f91','#c99b26','#e7dcca'];
const pipe='#48404b';
function ln(c,x,y,u,v,color,w=.18){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function poly(c,pts,color,edge='#453941',w=.15){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fillStyle=color;c.fill();
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function patch(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(c,x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fillStyle=color;c.fill()}
function person(c,x,y,seed,size=1){
  c.save();c.translate(x,y);c.scale(size,size);
  oval(c,.45,.1,.92,.31,'#34243563');
  patch(c,-.31,-1.02,.26,1.09,'#32303e');patch(c,.1,-1.02,.26,1.12,'#363041');
  patch(c,-.48,-1.83,.91,1.23,'#362c36');
  patch(c,-.37,-1.73,.64,1,cloth[seed%6]);
  if(seed%3===1)poly(c,[-.22,-1.4,.22,-1.35,.62,-.15,-.54,-.15],cloth[seed%6],null);
  patch(c,-.3,-2.23,.59,.58,'#9b6548');patch(c,-.34,-2.41,.65,.33,'#322934');
  c.restore();
}
function bike(c,x,y,seed){
  c.save();c.translate(x,y);
  oval(c,.35,.23,1.42,.33,'#30243750');
  for(const i of [-.93,.93]){
    oval(c,i,-.45,.5,.55,'#272736');oval(c,i,-.45,.27,.31,'#c9c1b0');
  }
  ln(c,-.96,-.42,.1,-1,'#45434b',.32);ln(c,.92,-.4,.46,-1.54,pipe,.22);
  patch(c,-.9,-1.29,1.44,.6,awnings[seed%6]);patch(c,-.8,-1.43,.96,.26,pipe);
  patch(c,.42,-1.65,.44,.35,'#ffdd86');c.restore();
}
function stall(c,x,y,seed){
  c.save();c.translate(x,y);
  const color=awnings[seed%6];
  poly(c,[-2,0,1.4,.45,3.5,-.3,.2,-1.5],'#372b3e64',null);
  patch(c,-1.95,-1.42,3.8,1.49,'#53352c');
  patch(c,-1.77,-1.18,3.45,.87,'#c69556');
  for(const i of [-1.68,1.59]){
    patch(c,i,-3.91,.16,3.6,'#342d37');oval(c,i,-.05,.38,.42,'#2a2731');
  }
  for(let j=0;j<10;j++)patch(c,-1.68+(j%5)*.68,-1.52-(j>4?.39:0),.52,.45,['#e6612c','#6d9e35','#eabe36'][j%3]);
  poly(c,[-2.66,-3.66,-.9,-4.65,2.45,-4.15,1.27,-3.15],color);
  for(let j=0;j<4;j++)ln(c,-.65+j*.87,-4.55+j*.115,-2.31+j*.98,-3.59+j*.127,'#ffeab1',.31);
  ln(c,-2.64,-3.54,1.25,-3,'#623936',.26);
  person(c,2.05,.16,seed+1);c.restore();
}

// Facade coordinates are measured along a real visible edge. No business
// names or addresses are inferred from the decorative storefronts.
export function frontage(c,face,o,s,main,mapped){
  let {x,y,endX:a,endY:b}=face;
  if(a<x){[a,x]=[x,a];[b,y]=[y,b]}
  const w=a-x,h=o.lift,seed=o.seed;
  if(w<2.4||s<.93)return;
  c.save();c.transform(1,(b-y)/w,0,1,x,y);
  const shops=main && h>=3.2 && w>4.6 && (mapped || (seed%5===0 && w<41));
  if(shops){
    const n=Math.min(5,Math.max(1,Math.floor(w/6.8))),span=(w-.4)/n;
    for(let j=0;j<n;j++){
      const x=.2+j*span,col=awnings[(seed+j*11)%6],shut=(seed+j)%7===1;
      patch(c,x,-3.3,span-.25,3.3,'#392f39');
      if(shut){
        patch(c,x+.18,-2.46,span-.6,2.41,'#868585');
        for(let i=0;i<7;i++)patch(c,x+.21,-2.32+i*.33,span-.67,.11,'#4a4750');
      }else{
        patch(c,x+.23,-2.42,span-.68,2.28,'#243240');
        for(let i=0;i<5;i++)for(let k=0;k<2;k++){
          patch(c,x+.48+i*(span-1)/5,-1.93+k*.86,(span-1)*.15,.58,cloth[(seed+i+k+j)%6]);
        }
        patch(c,x+.16,-.95,span*.51,.92,'#9c6846');
      }
      patch(c,x+.07,-3.85,span-.39,1.16,col);
      patch(c,x+.1,-3.84,span-.46,.13,'#ffebbb');
      if(s>2){
        c.font='bold .94px sans-serif';c.textAlign='center';c.fillStyle='#fff0c6';
        const word=mapped?.[1]==='pharmacy'?'PHARMACY':mapped?.[1]==='confectionery'?'মিষ্টি':['চা','STORES','মিষ্টি','BAZAR','TEA','বাজার'][(seed+j)%6];
        c.fillText(word,x+(span-.2)*.5,-2.92,span-.6);
      }
      if(!shut){
        poly(c,[x,-2.66,x+span-.3,-2.66,x+span-.02,-1.81,x-.2,-1.81],col);
        for(let k=0;k<8;k+=2)patch(c,x-.05+k*span/8,-2.5,span/9,.65,'#ffedbc');
        patch(c,x-.17,-1.85,span+.09,.18,'#433640');
        if(s>1.5 && (seed+j)%2===0)person(c,x+span*.69,.23,seed+j,.79);
      }
    }
  }else{
    if(main && w>4.4){
      const a=.28+((seed%4)+1)*.11*(w-2.4);
      patch(c,a,-2.75,1.82,2.75,'#4b3837');patch(c,a+.16,-2.51,1.39,2.51,'#87654a');
      patch(c,a+.18,-2.53,1.38,.43,'#333b47');patch(c,a-.18,-.14,2.17,.19,'#e0ceab');
    }
    if(w>5&&h>6&&seed%4===2){
      for(let j=1;j<Math.round(h/3.5);j++){
        const z=-j*h/Math.round(h/3.5);
        patch(c,.2,z-.19,w-.4,.36,'#50404a');patch(c,.22,z-.3,w-.44,.19,'#fae1c4');
        patch(c,.22,z-1.34,w-.44,.13,'#483e41');
        if(s>1.65)for(let a=.4;a<w-.2;a+=.61)patch(c,a,z-1.3,.095,1.05,'#624e49');
      }
    }
  }
  if(s>1.28){
    patch(c,w-.4,-h,.22,h,'#594c4b99');
    for(let i=0;i<Math.min(15,w);i++){
      const q=(seed*(i+1)%97)/97;
      patch(c,q*w,-h,Math.max(.12,q*.59),.3+((seed+i*41)%19)*.09,'#67504130');
    }
  }
  c.restore();
}

export function terrace(c,o,s,hash){
  const {left,right,top,bottom,lift,seed}=o;
  if(s<.96)return;
  const w=right-left,d=bottom-top;
  const x=left+w*.49,y=(top+bottom)/2-lift;
  if(w<5||d<2.5)return;
  // Clip to the roof path established by the parent, including recesses.
  c.lineWidth=1.65;c.strokeStyle='#70564d9c';c.stroke();
  c.lineWidth=.81;c.strokeStyle='#fff3d4';c.stroke();
  if(w*d>480 && s>1.2){
    const n=Math.min(16,Math.floor(w*d/540));
    for(let i=0;i<n;i++){
      const a=left+(w-5)*hash(seed+81,i)+2.5,b=top-lift+(d-4)*hash(seed+713,i)+2;
      if(i%3===0){
        poly(c,[a-2.6,b,a+.1,b-1.4,a+3,b,a,b+1.43],'#67545250',null);
        patch(c,a-1.8,b-1.5,3.4,1.78,'#736762');
        patch(c,a-1.8,b-1.5,1.55,1.78,'#b69e82');
        poly(c,[a-1.8,b-1.5,a-.1,b-2.35,a+1.62,b-1.5,a-.1,b-.67],'#ddd2ba');
        oval(c,a,b-1.54,.68,.36,'#59626a');
      }else{
        ln(c,a-1.48,b-.74,a+1.48,b+.74,'#8e775b70',.34);
        for(let j=0;j<9;j++){
          const size=hash(seed+j*12,i);
          patch(c,a-1.6+hash(seed+j,i)*2.7,b-.8+hash(seed+j+8,i)*1.56,.44+size,.3,'#70634c38');
        }
      }
    }
  }
  const count=Math.min(120,Math.round(w*d/4));
  if(s>1.28)for(let i=0;i<count;i++){
    const a=hash(seed+4,i),b=hash(seed+51,i),k=hash(seed+17,i);
    patch(c,left+a*w,top-lift+d*b,.2+k*.57,.18+k*.16,k>.35?'#4f3e392b':'#fff8d988');
  }
  if(seed%9===0&&w>8&&d>4.2){
    for(let i=0;i<5;i++){
      const u=x-2.6+i*.99,v=y-1.2+.14*i;
      patch(c,u,v,.78,.98+i%2*.36,cloth[(seed+i)%6]);
    }
    ln(c,x-3,y-1.3,x+2.9,y-.47,'#493945',.13);
    ln(c,x-3,y-1.3,x-3,y+.42,pipe,.14);
    ln(c,x+2.9,y-.47,x+2.9,y+1.17,pipe,.14);
  }
  if(seed%7!==0){
    const tx=x+(seed%3-1)*Math.min(3,w*.16),ty=y+.6;
    oval(c,tx+.82,ty+.33,1.36,.59,'#4a404565');
    patch(c,tx-.8,ty-1.84,1.6,1.93,'#30313c');
    oval(c,tx,ty,.8,.32,'#272832');oval(c,tx,ty-1.82,.8,.38,'#5b6270');
    oval(c,tx,ty-2.06,.43,.19,'#30323b');
    for(let k=0;k<3;k++)ln(c,tx-.69,ty-.34-k*.49,tx+.54,ty-.26-k*.49,'#767584',.1);
    ln(c,tx-.43,ty-1.62,tx-.43,ty-.11,'#a3a4a9',.1);
  }
  if(seed%3===1&&w>12){
    patch(c,x+3,y-1.7,.17,2.7,pipe);
    oval(c,x+3.23,y-1.45,.94,.5,'#9e9789');oval(c,x+3.21,y-1.62,.88,.42,'#f3eedf');
    ln(c,x+3.21,y-1.6,x+3.66,y-2.17,pipe,.1);
  }
}
export function streetside(c,area,objects,ground,hash,roads,layers){
  const {l,r,t,b,s}=area;
  if(s<.84)return;
  const clear=(x,y)=>ground(x,y)===233;
  function add(x,y,draw){
    if(x>=l&&x<=r&&y>=t&&y<=b&&clear(x,y))objects.push({depth:y,draw});
  }
  for(const [id,,x,y] of streetData.shops){
    const u=(x+y)*Math.SQRT1_2,v=(y-x)*Math.SQRT1_2/2,seed=Number(id.slice(1));
    if(u<l||u>r||v<t||v>b||!clear(u+2,v)||!clear(u-2,v))continue;
    add(u,v,()=>stall(c,u,v,seed));
  }
  for(const [kind,width] of roads)for(const f of layers[kind]){
    if(crossings.roads[f.id]||f.id==='w325369042')continue;
    const p=f.pts,seed=Number(f.id.slice(1));
    for(let k=2;k<p.length;k+=2){
      const x=p[k-2],y=p[k-1],dx=p[k]-x,dy=p[k+1]-y,len=Math.hypot(dx,dy);
      if(len<4||Math.min(x,p[k])>r+30||Math.max(x,p[k])<l-30||Math.min(y,p[k+1])>b+30||Math.max(y,p[k+1])<t-30)continue;
      const at=(pos,side)=>[x+(dx*pos-dy*side)/len,y+(dy*pos+dx*side)/len];
      const interval=kind==='path'?14:10;
      for(let j=hash(seed,k)*interval;j<len;j+=interval){
        const h=(seed+Math.floor(j)*137+k*71)>>>0;
        const side=h%2?1:-1;
        const [u,v]=at(j,side*(width*.5+3+hash(seed,h)*2));
        if(u<l||u>r||v<t||v>b||!clear(u,v))continue;
        if(h%8===0 && clear(u+2,v)&&clear(u-2,v))add(u,v,()=>stall(c,u,v,h));
        else if(h%4===1)add(u,v,()=>bike(c,u,v,h));
        else add(u,v,()=>{person(c,u,v,h);if(h%3===0)person(c,u+.94,v-.76,h+1,.9)});
      }
      if(kind==='path'||len<27||seed%3===0)continue;
      for(let j=3;j+23<len;j+=23){
        const [u,v]=at(j,width*.5+2.94),[a,b]=at(j+23,width*.5+2.94);
        if(!clear(u,v)||!clear(a,b))continue;
        objects.push({depth:(v+b)/2,draw:()=>{
          for(const [x,y] of [[u,v],[a,b]]){
            ln(c,x,y,x,y-7.7,'#3b3940',.54);ln(c,x+.11,y,x+.11,y-7.7,'#9b8c74',.22);
            ln(c,x-1.2,y-7.2,x+1.2,y-7.2,'#443943',.34);
          }
          for(const off of [-.91,0,.91]){
            c.beginPath();c.moveTo(u+off,v-7.18);c.quadraticCurveTo((u+a)/2+off,(v+b)/2-4.38,a+off,b-7.18);
            c.lineWidth=.115;c.strokeStyle='#39343d';c.stroke();
          }
        }});
      }
    }
  }
}
