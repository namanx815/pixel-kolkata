import {landscapeIndex} from './gardens.js';
import {sculpture,sculptureIds} from './street-sculpture.js';
// Geometry is in the worker's projected plane. Furniture and masonry are
// drawn before extracting occlusion masks so moving traffic stays behind them.
const iso=([x,y])=>[(x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2*.5];
const blue='#24609b',cream='#fff0ce',ink='#353442',gold='#e8b645';
const line=(c,x,y,X,Y,col,w)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();
};
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
const oval=(c,x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()};
let ready;
export function loadRealm(){
  return ready??=Promise.all(['public-realm','scenery'].map(file=>fetch('data/'+file+'.json').then(r=>r.json()))).then(([data,scenery])=>{
    const bins=new Map(),key=(x,y)=>Math.floor(x/256)+':'+Math.floor(y/256);
    function enter(item,l,r,t,b){
      for(let i=Math.floor(l/256);i<=Math.floor(r/256);i++)for(let j=Math.floor(t/256);j<=Math.floor(b/256);j++){
        const k=key(i*256,j*256);
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(item);
      }
    }
    landscapeIndex(scenery,enter);
    for(const [id,kind,x,y,...info] of data.items){
      const [u,v]=iso([x,y]);enter({id,kind,u,v,info},u,u,v,v);
    }
    for(const [id,category,x,y,label,bn] of data.stalls){
      const [u,v]=iso([x,y]);enter({id,kind:'kiosk',u,v,info:[category,label,bn]},u,u,v,v);
    }
    for(const [id,second,xy] of [...data.dividers,...data.islands.map(([id,p])=>[id,null,p])]){
      const pts=xy.map(iso),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
      enter({id,kind:'median',pts,exact:!second},Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys));
    }
    return {scenery,fronts:data.fronts,lit:new Set(data.lit),query({l,r,t,b}){
      const result=new Set();
      for(let i=Math.floor((l-18)/256);i<=Math.floor((r+18)/256);i++)
        for(let j=Math.floor((t-12)/256);j<=Math.floor((b+52)/256);j++)
          for(const a of bins.get(i+':'+j)||[])result.add(a);
      return [...result];
    }};
  }).catch(e=>{ready=null;throw e});
}
function stone(c,w,y,h,color){
  box(c,-w/2,y-h,w,h,ink);box(c,-w/2+.12,y-h+.12,w-.24,h-.19,color);
  box(c,-w/2+.13,y-h+.11,w*.34,h-.23,'#fff4cd7a');
  oval(c,0,y-h,w/2,w*.145,'#fff0cf');
}
function monument(c,k){
  if(k==='minar'||k==='lascar'||k==='obelisk'){
    const tall=k==='minar',h=tall?42:k==='lascar'?21:12;
    stone(c,tall?10:6,0,1.4,'#af9172');stone(c,tall?8:5,-1.3,2.7,'#dac5a9');
    c.beginPath();c.moveTo(-3,-3.8);c.lineTo(tall?-1.98:-.68,-h);c.lineTo(tall?1.98:.68,-h);c.lineTo(3,-3.8);c.closePath();
    c.fillStyle='#d3b795';c.fill();c.strokeStyle=ink;c.lineWidth=.27;c.stroke();
    line(c,-1.53,-4,-.44,-h,cream,1.24);
    if(tall){
      for(const y of [-35,-39]){
        stone(c,6.8,y,.76,'#b4845e');
        for(let j=-3;j<=3;j++)box(c,j-.11,y-1.79,.22,1.2,ink);
        line(c,-3.3,y-1.83,3.3,y-1.83,ink,.27);
      }
      oval(c,0,-42,2.31,2.63,'#ba714d');stone(c,5,-41.4,.58,cream);line(c,0,-44,0,-46,ink,.28);
    }else if(k==='lascar'){
      stone(c,4,-h+2,2,'#b38360');oval(c,0,-h-.62,1.51,1.43,cream);line(c,0,-h,0,-h-3.35,ink,.23);
    }
  }else if(k==='arch'){
    for(const x of [-4,4]){c.save();c.translate(x,0);stone(c,2.3,0,8.7,'#af9275');c.restore()}
    c.beginPath();c.arc(0,-6,3.94,Math.PI,2*Math.PI);c.strokeStyle=cream;c.lineWidth=1.53;c.stroke();
    stone(c,11,-9.3,.98,'#c19d74');
  }else if(k==='cenotaph'){
    for(let j=0;j<5;j++)stone(c,7-j,-2*j,2.1,'#b8a088');
    box(c,-1.24,-6.19,2.48,2.1,ink);oval(c,0,-7.3,.7,.85,'#6c7057');
  }else{
    stone(c,3.62,0,.54,'#b2997d');stone(c,2.41,-.52,1.85,'#a57e64');stone(c,2.88,-2.32,.39,'#cab796');
    box(c,-.52,-1.97,1.08,.66,ink);
    line(c,-.52,-2.68,-.07,-4.64,'#234644',.72);line(c,.48,-2.68,.24,-4.75,ink,.57);
    line(c,-.1,-4.05,-.1,-5.42,'#294945',1.14);oval(c,-.12,-5.95,.47,.58,'#395954');
    line(c,-.46,-5.33,-.85,-4.11,'#658073',.36);line(c,.36,-5.39,1.36,-5.95,ink,.32);
    line(c,-.31,-5.96,.02,-6.39,'#c6a365',.2);
  }
}
export function roadMarks(c,objects,area){
  if(area.s<.65)return;
  for(const a of objects){
    if(a.kind==='median'){
      const p=a.pts;
      if(a.exact&&p.length>3&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]){
        c.beginPath();for(const pt of p)c.lineTo(...pt);c.fillStyle='#87a557';c.fill();
      }
      c.save();c.lineCap='butt';
      for(const [color,w,dash] of [[ink,1.68,[]],[cream,1.13,[]],[blue,1.14,[2.4,2.4]]]){
        c.beginPath();for(const pt of p)c.lineTo(...pt);c.setLineDash(dash);c.lineWidth=w;c.strokeStyle=color;c.stroke();
      }
      c.restore();
    }else if(a.kind==='crossing'){
      const [,angle,w]=a.info,[x,y]=iso([Math.cos(angle),Math.sin(angle)]);
      const n=Math.hypot(x,y),u=x/n,v=y/n;
      for(let j=-2;j<=2;j++){
        const X=a.u+j*u,Y=a.v+j*v,r=w*.425;
        line(c,X+v*r,Y-u*r,X-v*r,Y+u*r,'#f6eed2',.53);
      }
    }
  }
}
function lamp(c,x,y,side,lights){
  const u=x+side*2.05,v=y-7.95;
  line(c,x,y,x+3.1,y+1.37,'#3a334147',.55);
  line(c,x,y,x,y-7.21,ink,.43);line(c,x-.07,y,x-.07,y-7.16,'#abc5bb',.16);
  box(c,x-.32,y-1.23,.64,1.25,blue);box(c,x-.31,y-1.1,.61,.33,cream);
  line(c,x,y-6.65,u,v-.19,ink,.28);line(c,x,y-7.15,u,v-.2,ink,.22);
  oval(c,u,v,.96,.34,ink);oval(c,u,v+.16,.68,.19,'#ffe68a');
  lights.push([u,v,1]);
}
export function furniture(c,area,objects,ground,realm,nearby,layers,lights){
  if(area.s<.7)return;
  const {l,r,t,b}=area;
  const lamps=nearby.filter(a=>a.kind==='street_lamp');
  const allowed=(x,y)=>[233,153,176,252,181,119,164,163].includes(ground(x,y));
  for(const a of nearby){
    let {u,v,kind:k,info}=a;
    if(a.land||k==='median'||k==='crossing'||u<l-9||u>r+9||v<t-10||v>b+50)continue;
    if(k==='traffic_signals'){
      const [,angle,w]=info,[x,y]=iso([Math.cos(angle),Math.sin(angle)]),d=(w*.5+.64)/Math.hypot(x,y);
      u+=y*d;v-=x*d;
    }
    if(k==='street_lamp'){
      if(allowed(u,v))objects.push({depth:v,draw:()=>lamp(c,u,v,1,lights)});
      continue;
    }
    if(['bus_stop','kiosk','bench','bollard','traffic_signals'].includes(k)&&!allowed(u,v))continue;
    if(k==='kiosk'&&![233,153,176].includes(ground(u,v)))continue;
    objects.push({depth:v,draw(){
      c.save();c.translate(u,v);
      oval(c,.64,.04,1.21,.41,'#44374754');
      if(k==='fountain'){
        oval(c,0,0,3.85,1.85,'#867358');oval(c,0,-.35,3.8,1.84,cream);oval(c,0,-.45,3.29,1.51,'#3fa8bb');
        for(const j of [-1,1]){
          c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(j,-4.65,j*2.31,-.63);
          c.strokeStyle='#d3ffff';c.lineWidth=.23;c.stroke();
        }
        line(c,0,-.4,0,-3.48,'#eaffff',.39);
      }else if(k==='bench'){
        for(const j of [-1,1])box(c,j,-.78,.19,.79,ink);
        box(c,-1.41,-.81,2.82,.43,'#845038');box(c,-1.41,-1.34,2.82,.34,'#b07549');
      }else if(k==='bollard'||k==='jersey_barrier'){
        box(c,-.26,-1.25,.52,1.25,ink);box(c,-.26,-1,.52,.32,gold);
      }else if(k==='bus_stop'||k==='traffic_signals'){
        box(c,-.16,-4,.32,4,ink);
        if(k==='bus_stop'){
          box(c,-.91,-4.65,1.82,1.91,blue);box(c,-.62,-4.36,1.25,1.07,cream);box(c,-.48,-4.21,.99,.45,blue);
        }else{
          box(c,-.53,-5.5,1.06,2.39,ink);
          ['#e86b51','#f5c460','#429782'].forEach((col,j)=>oval(c,0,-5.11+.78*j,.28,.28,col));
        }
      }else if(k==='kiosk'){
        box(c,-1.43,-2.92,2.86,2.94,'#634432');box(c,-1.22,-2.36,2.44,1.39,ink);
        box(c,-1.67,-1.19,3.34,.23,'#ddac6d');box(c,-1.78,-3.16,3.56,.65,'#b14336');
        for(let j=-1;j<=1;j++)box(c,j-.2,-3.1,.4,.56,cream);
      }else if(sculptureIds.has(a.id))sculpture(c,a.id);
      else monument(c,k);
      c.restore();
    }});
  }
  // A lit way supports lighting, not individual pole coordinates.
  for(const [kind,w] of [['street',9],['avenue',13],['lane',5]])for(const f of layers[kind]){
    if(!realm.lit.has(f.id))continue;
    const p=f.pts;let at=14;
    for(let i=2;i<p.length;i+=2){
      const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],len=Math.hypot(dx,dy);
      for(;at<len;at+=33){
        const x=p[i-2]+(dx*at-dy*(w/2+.94))/len,y=p[i-1]+(dy*at+dx*(w/2+.94))/len;
        if(x<l||x>r||y<t||y>b||![252,233,181].includes(ground(x,y))||lamps.some(a=>Math.hypot(a.u-x,a.v-y)<22))continue;
        objects.push({depth:y,draw:()=>lamp(c,x,y,dy>0?1:-1,lights)});
      }
      at-=len;
    }
  }
}
