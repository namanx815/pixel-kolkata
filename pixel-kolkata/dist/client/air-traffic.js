// Simulation follows mapped paths in metres. Observations use their actual ground position.
import {feed} from './flight-feed.js';
import {air,roofLights} from './venues.js';
import {iso} from './grounds.js';
import {oval,poly,bar,line} from './street-sculpture.js';
const colors=['#1b5295','#d14b33','#137975','#623c8d','#b73943'];
function route(pts){
  let distance=0;
  const legs=[];
  for(let j=1;j<pts.length;j++){
    const [x,y]=pts[j-1],a=pts[j][0]-x,b=pts[j][1]-y,len=Math.hypot(a,b);
    if(!len)continue;
    legs.push({x,y,dx:a/len,dy:b/len,start:distance});distance+=len;
  }
  return {distance,sample(d){
    const {x,y,dx,dy,start}=legs.findLast(l=>l.start<=d)||legs[0];
    return [x+dx*(d-start),y+dy*(d-start),dx,dy];
  }};
}
const strings=[];
function bulbs(p,spacing,offset,color,size){
  const path=route(p);
  for(let d=0;d<=path.distance;d+=spacing){
    const [x,y,dx,dy]=path.sample(d);
    strings.push([...iso([x-offset*dy,y+offset*dx]),color,size]);
  }
}
for(const {path,width} of air.taxis){
  for(const sign of [1,-1])bulbs(path,45,sign*width/2,'#62a9ff',1.08);
  bulbs(path,32,0,'#5ef2af',.93);
}
for(const {path} of air.strips){
  for(const sign of [1,-1])bulbs(path,49,sign*22,'#fff1c9',1.55);
  bulbs(path,52,0,'#fffcea',.98);
}
for(const id of ['w27124169','w981283309','w1252353122']){
  const p=air.strips.find(a=>a.id===id).path;
  for(const reverse of id==='w27124169'?[false,true]:[false]){
    const [x,y]=reverse?p.at(-1):p[0],[u,v]=reverse?p.at(-2):p[1];
    const len=Math.hypot(u-x,v-y),a=(u-x)/len,b=(v-y)/len;
    for(let j=-3;j<=3;j++)strings.push([...iso([x-7*j*b,y+7*j*a]),reverse?'#ff6857':'#5bff91',1.9]);
    for(let j=1;j<=9;j++)strings.push([...iso([x-24*j*a,y-24*j*b]),'#fff6d0',1.33]);
  }
}
const taxi=route(air.taxis.find(t=>t.id==='w52154859').path);
const runway=route(air.strips.find(t=>t.id==='w27124169').path);
const parked=air.stands.map(({at:[x,y],facing:[u,v],ref},j)=>{
  const len=Math.hypot(u-x,v-y);
  return [x,y,(u-x)/len,(v-y)/len,ref,j];
});
const lamps=new Map();
let runwayGlow,fieldLights;
// At airfield scale the entire lighting grid fits in one small world-aligned
// texture. Pan and zoom that texture instead of repainting every individual lamp.
function fieldTexture(){
  if(fieldLights)return fieldLights;
  const scale=.3;
  let l=Infinity,r=-Infinity,top=Infinity,b=-Infinity;
  for(const [x,y] of strings){l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);b=Math.max(b,y)}
  l-=80;top-=80;r+=80;b+=80;
  const buf=document.createElement('canvas');
  buf.width=Math.ceil((r-l)*scale);buf.height=Math.ceil((b-top)*scale);
  const g=buf.getContext('2d');
  for(const [x,y,col,r] of strings)glow(g,(x-l)*scale,(y-top)*scale,col,r*3.4);
  for(const [a,b] of parked){
    const [x,y]=iso([a,b]);glow(g,(x-l)*scale,(y-top)*scale,'#ffdb9d',30*scale);
  }
  return fieldLights={buf,l,top,scale};
}
function glow(c,x,y,tone,size){
  if(!lamps.has(tone)){
    const buf=document.createElement('canvas');buf.width=buf.height=32;
    const g=buf.getContext('2d'),gradient=g.createRadialGradient(16,16,1,16,16,16);
    gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.19,tone);
    gradient.addColorStop(.3,tone+'9c');gradient.addColorStop(1,tone+'00');
    g.fillStyle=gradient;g.fillRect(0,0,32,32);lamps.set(tone,buf);
  }
  c.drawImage(lamps.get(tone),x-size,y-size,2*size,2*size);
}
function jet(c,x,y,dx,dy,z,color,t,night,alt){
  const unit=Math.min(10,Math.max(.52,z)),ax=(dx+dy)*Math.SQRT1_2,ay=(dy-dx)*Math.SQRT1_2;
  c.save();c.translate(x+2*unit+alt*.32,y+2*unit+alt*1.16);oval(c,0,0,17*unit,6*unit,'#1f263d55');c.restore();
  c.save();c.translate(x,y);c.transform(ax*unit,ay*unit*.58,-ay*unit,ax*unit*.58,0,0);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    poly(c,[4,1,-6,17,-8,17,-4,4,-8,1],'#e6eae4','#293950',.63);
    bar(c,-8,15,2.38,1.9,color);
    poly(c,[-11,1,-16,6,-18,6,-16,1],color,'#253143',.49);
    oval(c,-.94,6,3.1,1.27,'#273957');oval(c,-.8,5.7,2.88,.97,color);
    if(night)oval(c,-6.9,17,.83,.83,side===1?'#74fcaf':'#ff7156');c.restore();
  }
  poly(c,[-18,0,-10,-2,11.8,-2.24,16,-1.17,17.5,0,16,1.17,11.8,2.24,-10,2], '#fff6e7','#142539',.69);
  bar(c,-7,-1.84,17,.54,color);
  for(let j=-8;j<10;j+=1.64)bar(c,j,.68,.72,.71,'#224157');
  poly(c,[12,-1.8,14,-.9,14,1,12,1.8,12.64,0],'#223952',null);
  poly(c,[-10,0,-17,-1.6,-19,-.8,-16,1],color,'#27394c',.4);
  if(night&&t%1.5<.2)oval(c,-1,0,.85,.85,'#fa533e');
  c.restore();
  const tailX=x-14*ax*unit,tailY=y-14*ay*.58*unit;
  poly(c,[tailX-3*ax*unit,tailY,tailX-5*ax*unit,tailY-6*unit,tailX-2*ax*unit,tailY-6*unit,tailX+3*ax*unit,tailY],color,'#19304a',.6);
}
// A stand has one permanent heading. Reuse a small sprite at normal zoom,
// preserving beacon phase. Draw full vector outlines for tight close-ups.
const standSprites=new Map();
function parkedJet(c,x,y,dx,dy,z,color,t,night,index){
  const blink=night&&t%1.5<.2;
  const key=index*3+(night?blink?2:1:0);
  let sprite=standSprites.get(key);
  if(!sprite){
    const buf=new OffscreenCanvas(144,144);
    jet(buf.getContext('2d',{willReadFrequently:true}),72,72,dx,dy,3,color,blink?0:1,night,0);
    sprite=buf.transferToImageBitmap();
    standSprites.set(key,sprite);
  }
  const r=Math.max(.52,z)*24;
  c.drawImage(sprite,x-r,y-r,2*r,2*r);
}
export function drawAir(c,t,z,cx,cy,factor,night,flights,labels,moving=false){
  const observed=flights&&!feed.simulated;
  if(z<.06&&!observed)return;
  const visible=(x,y,m)=>x>-m&&x<innerWidth+m&&y>-m&&y<innerHeight+m;
  c.save();c.setTransform(1/factor,0,0,1/factor,0,0);
  if(night&&z>.35){
    for(const [u,v] of roofLights){
      const x=u*z+cx,y=(v-31.5)*z+cy;
      if(visible(x,y,25))glow(c,x,y,'#d8faff',Math.min(19,z*3.8));
    }
  }
  const [u,v]=iso([6650,-10440]);
  const airfield=z>=.06&&visible(cx+z*u,cy+z*v,3400*z);
  if(!airfield&&!observed){c.restore();return}
  if(airfield&&night&&(z<=.48||moving&&z<=.66)){
    const {buf,l,top,scale}=fieldTexture();
    c.drawImage(buf,cx+l*z,cy+top*z,buf.width*z/scale,buf.height*z/scale);
  }else if(airfield&&night){
    const key=[z,cx,cy,factor,c.canvas.width,c.canvas.height].join('/');
    const ratio=runwayGlow?z/runwayGlow.z:0;
    const left=runwayGlow?cx-runwayGlow.cx*ratio:0,top=runwayGlow?cy-runwayGlow.cy*ratio:0;
    const reuse=runwayGlow?.factor===factor&&(moving||Math.abs(ratio-1)<.0001)&&ratio>.76&&ratio<1.32&&left<=0&&top<=0&&
      left+runwayGlow.buf.width*factor*ratio>=innerWidth&&top+runwayGlow.buf.height*factor*ratio>=innerHeight;
    if(!reuse&&runwayGlow?.key!==key){
      const buf=runwayGlow?.buf||document.createElement('canvas');
      const margin=96;
      if(buf.width!==c.canvas.width+2*margin||buf.height!==c.canvas.height+2*margin){
        buf.width=c.canvas.width+2*margin;buf.height=c.canvas.height+2*margin;
      }
      const g=buf.getContext('2d');
      g.resetTransform();g.clearRect(0,0,buf.width,buf.height);
      g.setTransform(1/factor,0,0,1/factor,margin,margin);
      for(const [u,v,col,r] of strings){
        const x=cx+z*u,y=cy+z*v;
        if(visible(x,y,margin*factor+16))glow(g,x,y,col,Math.min(11,r*(2.4+z*1.9),r*z*19));
      }
      for(const [a,b] of parked){
        const [i,j]=iso([a,b]);const x=cx+z*i,y=cy+z*j;
        if(visible(x,y,margin*factor+130))glow(g,x,y,'#ffdb9d',Math.min(124,30*z));
      }
      // The world origin is inside the padded buffer. Project it back to
      // screen space once, including when a reused texture changes scale.
      runwayGlow={key,buf,z,factor,cx:cx+margin*factor,cy:cy+margin*factor};
    }
    const scale=z/runwayGlow.z;
    c.drawImage(runwayGlow.buf,cx-runwayGlow.cx*scale,cy-runwayGlow.cy*scale,
      runwayGlow.buf.width*factor*scale,runwayGlow.buf.height*factor*scale);
  }
  if(flights){
    const positions=[];
    const plane=(a,b,dx,dy,name,k,alt=0,stand=false)=>{
      const [i,j]=iso([a,b]),x=cx+z*i,y=cy+z*j-alt*z;
      if(!visible(x,y,170))return;
      const color=colors[k%colors.length];
      if(dx===null||z<.06){
        oval(c,x,y,4.5,4.5,'#fff5cd');oval(c,x,y,3,3,color);
      }else if(stand&&z<=2.5){
        parkedJet(c,x,y,dx,dy,z,color,t+k*.13,night,k);
      }else jet(c,x,y,dx,dy,z,color,t+k*.13,night,alt*z);
      if(labels&&z>=.14)positions.push({x,y,color,name});
    };
    if(observed){
      const now=Date.now();
      for(const a of feed.mapped){
        if(now-a.observed>90000)continue;
        const angle=a.track*Math.PI/180;
        plane(a.x,a.y,a.track==null?null:Math.sin(angle),-Math.cos(angle),a.callsign,a.ground?2:0);
      }
    }else{
      const roll=(t+24)%87;
      if(roll<71){
        const d=roll*roll*.77;
        plane(...runway.sample(d),'PK 102',1,Math.max(0,d-2120)*.12);
      }
      const n=(t+10)%(taxi.distance/10+8);
      if(n*10<taxi.distance)plane(...taxi.sample(n*10),'PK 205',2);
      for(const [x,y,dx,dy,ref,k] of parked){
        if(z<.34&&k%2||z<.16&&k%4)continue;
        plane(x,y,dx,dy,'PK '+(310+Number.parseInt(ref)),k,0,true);
      }
    }
    if(positions.length){
      // Resolve callouts after all jets have been projected so nearby wings
      // never cover text. Moving aircraft have priority over parked aircraft.
      const limit=innerWidth<=680?3:9;
      const boxes=[],unit=Math.min(10,Math.max(.52,z));
      const reserved=document.getElementById('label-w219243641')?.getBoundingClientRect();
      c.font='700 11px system-ui';c.textAlign='center';
      for(const p of positions){
        if(boxes.length>=limit)break;
        const {x,y,name,color}=p,top=y-Math.max(22,14*unit+13);
        if(!name||x<39||x>innerWidth-39||top<(innerWidth<=680?268:84)||top>innerHeight-72)continue;
        if(reserved&&x+35>reserved.left&&x-35<reserved.right&&top+12>reserved.top&&top-12<reserved.bottom)continue;
        if(boxes.some(([a,b])=>Math.abs(x-a)<76&&Math.abs(top-b)<Math.min(48,23+z*9)))continue;
        if(positions.some(q=>q!==p&&Math.abs(x-q.x)<33+16*unit&&Math.abs(top-q.y)<10+10*unit))continue;
        boxes.push([x,top]);
        c.fillStyle='#12252de8';c.beginPath();c.roundRect(x-33,top-10,66,19,9);c.fill();
        oval(c,x-23,top-.5,4,4,'#fff9de');oval(c,x-23,top-.5,3,3,color);
        c.fillStyle='#fff8dc';c.fillText(name,x+4,top+3.5,49);
      }
    }
  }
  c.restore();
}
