import {project} from './city.js';
let routes,started=false;
function prepare({trams}){
  routes=[];
  for(const {points,way} of trams){
    let d=0;const rail=new Path2D(),nodes=[];
    for(const [i,p] of points.entries()){
      const [x,y]=project(...p);
      if(i){
        d+=Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]);rail.lineTo(x,y);
      }else rail.moveTo(x,y);
      nodes.push({x,y,d});
    }
    const xs=nodes.map(p=>p.x),ys=nodes.map(p=>p.y);
    routes.push({rail,nodes,d,way,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)});
  }
}
export function drawTrams(g,t,z,cx,cy,factor){
  if(!started){
    started=true;
    fetch('./data/extras.json').then(r=>r.json()).then(prepare).catch(()=>{started=false});
  }
  if(!routes)return;
  g.save();g.setTransform(z/factor,0,0,z/factor,cx/factor,cy/factor);
  for(const route of routes){
    const {l,r,t:top,b,d,way,rail,nodes}=route;
    if(r*z+cx<0||l*z+cx>innerWidth||b*z+cy<0||top*z+cy>innerHeight)continue;
    for(const [stroke,width] of [['#353949',1.45],['#acaaa1',.87]]){
      g.strokeStyle=stroke;g.lineWidth=width;g.stroke(rail);
    }
    if(d<120)continue;
    const at=12+Math.abs((t*5+way)%(2*(d-24))-(d-24));
    const i=nodes.findIndex(p=>p.d>=at);if(i<1)continue;
    const a=nodes[i-1],p=nodes[i],k=(at-a.d)/(p.d-a.d);
    g.save();g.translate(a.x+(p.x-a.x)*k,a.y+(p.y-a.y)*k);
    g.scale(1,.5);g.rotate(Math.atan2(2*(p.y-a.y),p.x-a.x));
    g.fillStyle='#253347';g.fillRect(-10,-1.7,20,3.4);
    for(const x of [-9.8,.2]){
      g.fillStyle=way%2?'#a14436':'#166b63';g.fillRect(x,-1.5,9.6,3);
      g.fillStyle='#f3dfab';g.fillRect(x+.12,-1.23,9.3,2.46);
      for(let j=0;j<6;j++){
        g.fillStyle='#36495b';g.fillRect(x+.5+1.5*j,-1.39,1,.52);g.fillRect(x+.5+1.5*j,.87,1,.52);
      }
      g.fillStyle='#826953';g.fillRect(x+2,-.34,5,.68);
    }
    g.restore();
  }
  g.restore();
}
