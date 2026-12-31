import {towers,drawTower} from './skyline.js';
// All dimensions are metres in the same 2:1 frame as city.js.
// OSM supplies ground rings and tagged heights. Architectural finishes and
// inset rooftop assemblies are illustrations, not additional surveyed footprints.
const response=await fetch('data/structures.json');
export const {buildings,places:facilities}=await response.json();
for(const [id,[type,height,levels]] of Object.entries(towers)){
  buildings[id]={use:'office',...buildings[id],height,levels,design:type};
}
const styles={
  hospital:['#fff5de','#acd3d0','#f6f7eb','#247e8b','#8adde1',17],
  clinic:['#fbf4d4','#95c6ba','#e1ede1','#277570','#bbe7d1',9],
  mall:['#eac39b','#b47861','#ffedce','#315b74','#76b3bd',21],
  fuel:['#f7d14d','#23578c','#fffae0','#2365a6','#85c6d5',5.7],
  school:['#f0b48b','#aa6a59','#f2dfbd','#785549','#b7dbd1',11],
  office:['#91bbc7','#598598','#d6e2df','#345871','#89cede',20],
  apartments:['#f8d9a3','#c59881','#ffebc9','#605368','#9fbebb',17],
  hotel:['#fee3b0','#b28a76','#fff0d5','#5f4440','#98cede',22],
  retail:['#ffcb91','#b97858','#ebdfc5','#186264','#9dd8d3',8],
  cinema:['#cb6b5b','#843c45','#eeb78e','#462c46','#dbb1a7',13],
  station:['#c5dbe2','#849eaf','#e0edf2','#315774','#9bd2e8',10],
  warehouse:['#d7cdb6','#aba091','#b7c9cf','#73767b','#ccdad6',8],
  industrial:['#dac2a1','#a58673','#9fb5bd','#5d626d','#ccdad6',10],
  museum:['#f6d7a3','#c49168','#ffeacc','#77463a','#b1ccca',13],
  building:['#e9c6a3','#b88970','#f7e8c5','#5e5461','#a2d4d7',10]
};
const variants={
  w637085324:['#86bbd4','#386789','#e6ece8','#173d58','#90dff4',29], // Quest
  w120180056:['#f0dabe','#b68a69','#fff3d9','#306577','#72b3c3',24], // South City
  w359501868:['#d4d4ca','#98999f','#dce5de','#26527b','#70b8d6',24], // Acropolis
  w143600756:['#fcf7db','#d0ceb8','#fff6e0','#327c70','#a0d9cc',21],
  w150612583:['#fff4e0','#a8c8c6','#f1f3e8','#167392','#8ec6d5',26]
};
const palette=(id,profile)=>variants[id]||styles[profile.use];
export function heightOf(id,mapped,profile=buildings[id]){
  if(towers[id])return towers[id][1];
  if(mapped||profile?.height)return Math.min(160,Math.abs(mapped||profile.height));
  if(profile?.parts?.length)return Math.min(...profile.parts.map(p=>p[1]));
  if(profile)return profile.within && profile.use==='hospital'?10:palette(id,profile)[5];
  return 6+Number(id.slice(1))%4*3.6;
}
const rt=Math.SQRT1_2;
function projected(x,y){return [(x+y)*rt,(y-x)*rt/2]}
function inset([x,y,a,w,d],along=1,across=1,shift=0){
  const c=Math.cos(a),s=Math.sin(a);
  return [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].flatMap(([u,v])=>{
    const dx=w*(u*along/2+shift),dy=v*d*across/2;
    return projected(x+c*dx-s*dy,y+s*dx+c*dy);
  });
}
function ring(c,p,z){
  c.moveTo(p[0],p[1]-z);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]-z);
  c.closePath();
}
function walls(p){
  let winding=0;
  const faces=[];
  for(let i=2;i<p.length;i+=2)winding+=p[i-2]*p[i+1]-p[i]*p[i-1];
  for(let i=2;i<p.length;i+=2){
    let x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y;
    if(dx*winding>=0 || Math.abs(dx)<.03)continue;
    if(dx<0){x+=dx;y+=dy;dx=-dx;dy=-dy}
    faces.push({x,y,dx,dy,depth:y+dy/2});
  }
  return faces.sort((a,b)=>a.depth-b.depth);
}
function face(c,f,low,high,colors,type,scale,id,levels,sign){
  const {x,y,dx,dy}=f, h=high-low;
  const [sun,shade,,deep,glass]=colors;
  const fill=(color,a,b,w,d)=>{c.fillStyle=color;c.fillRect(a,b,w,d)};
  c.save();
  c.transform(1,dy/dx,0,1,x,y-high);
  c.beginPath();c.rect(0,0,dx,h);c.clip();
  fill(dy>0?sun:shade,0,0,dx,h);
  if(type==='fuel'){
    fill(deep,0,.12,dx,h*.46);
    fill(sun,0,h*.62,dx,h*.25);
  }else if(scale>.66 && dx>1.5 && h>2.5){
    const rows=Math.min(45,levels||Math.max(1,Math.round(h/(type==='mall'?4.6:3.6))));
    const step=h/rows,n=Math.max(1,Math.floor(dx/(type==='mall'?4:2.9))),bay=dx/n;
    const hospital=type==='hospital'||type==='clinic';
    for(let j=0;j<rows;j++){
      const v=step*j,ground=j===rows-1,shop=type==='mall'||type==='retail'||type==='cinema';
      if(type==='office'||shop||hospital){
        const band=hospital?.46:ground?.75:.69;
        fill(deep,.17,v+step*.18,dx-.34,step*band);
        fill(glass,.2,v+step*.22,dx-.4,step*band*.45);
        if(hospital)fill('#e3ffff',0,v+step*.72,dx,.32);
        if(shop && ground)fill(id==='w637085324'?'#c5f5ff':'#ffbd5c',0,v,dx,.45);
      }
      for(let i=0;i<n;i++){
        const u=bay*i;
        if(shop||type==='office'||hospital){
          fill(dy>0?sun:shade,u,v,bay*(hospital?.21:.1),step);
          if(scale>1.4)fill('#ffffff77',u+.22,v+.55,.13,step*.55);
        }else{
          fill(deep,u+bay*.21,v+step*.25,bay*.54,step*.5);
          fill(glass,u+bay*.24,v+step*.28,bay*.44,step*.2);
          if(type==='apartments'){
            fill(shade,u+.15,v+step*.65,bay-.3,step*.28);
            fill('#ffefd3',u+.15,v+step*.65,bay-.3,.27);
          }
        }
      }
      fill('#43354444',0,v,dx,.24);
    }
    if(id==='w637085324'){
      c.strokeStyle='#e1f6f4';c.lineWidth=.38;c.beginPath();
      for(let x=-h;x<dx+h;x+=5)for(const sign of [-1,1]){c.moveTo(x,0);c.lineTo(x+sign*h*.66,h)}
      c.stroke();
    }
    if(type==='school'||type==='museum')fill('#a85c40',0,0,dx,.6);
    if(hospital && sign && dx>10){
      fill('#f4fffa',dx*.5-2,.5,4,4);fill('#007577',dx*.5-.53,1,1.06,3);fill('#007577',dx*.5-1.5,2,3,1);
    }
    if(sign && (type==='mall'||hospital) && dx>10){
      const w=Math.min(13,dx*.63),x=(dx-w)/2;
      fill('#183747',x,h-3.7,w,3.7);
      for(let j=0;j<5;j++)fill('#a7e4e0',x+w*(j+.1)/5,h-3.35,w*.15,2.9);
      fill(hospital?'#1c867e':'#d89254',x-.45,h-4.4,w+.9,.8);
      fill('#fff5ce',x-.45,h-4.4,w+.9,.22);
    }
  }
  fill('#31283852',0,h-.28,dx,.28);
  fill('#35344455',0,0,.19,h);
  c.restore();
}
function volume(c,p,base,z,colors,type,scale,id,levels,holes=[]){
  if(z<=base)return;
  const faces=walls(p);
  const primary=faces.reduce((best,f)=>!best||f.dx>best.dx?f:best,null);
  for(const f of faces)face(c,f,base,z,colors,type,scale,id,levels,f===primary&&!buildings[id]?.within);
  c.beginPath();ring(c,p,z);
  for(const hole of holes)ring(c,hole,z);
  c.fillStyle=colors[2];c.fill('evenodd');
  c.lineWidth=Math.max(.19,.68/scale);c.strokeStyle='#564e56';c.stroke();
  c.save();c.clip('evenodd');
  if(scale>.95 && (type==='mall'||type==='hospital'||type==='office'||type==='school'||type==='apartments')){
    const xs=p.filter((_,i)=>i%2===0),ys=p.filter((_,i)=>i%2===1);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys)-z,b=Math.max(...ys)-z;
    c.lineWidth=.17;c.strokeStyle='#75554138';c.beginPath();
    for(let i=l-(b-t)*2;i<r+(b-t)*2;i+=9){
      c.moveTo(i,t);c.lineTo(i+(b-t)*2,b);c.moveTo(i,t);c.lineTo(i-(b-t)*2,b);
    }
    c.stroke();
    c.beginPath();ring(c,p,z);for(const hole of holes)ring(c,hole,z);
    c.strokeStyle='#63536455';c.lineWidth=2;c.stroke();
  }
  c.strokeStyle='#ffffffd9';c.lineWidth=1.2;c.stroke();
  if(type==='industrial'||type==='warehouse'||type==='station'){
    c.strokeStyle='#69859599';c.lineWidth=.6;c.beginPath();
    const xs=p.filter((_,i)=>i%2===0),ys=p.filter((_,i)=>i%2===1);
    const y=Math.min(...ys)-z,h=Math.max(...ys)-z-y;
    for(let x=Math.min(...xs)-2*h;x<Math.max(...xs);x+=4){c.moveTo(x,y);c.lineTo(x+2*h,y+h)}
    c.stroke();
  }
  c.restore();
  for(const hole of holes){
    c.beginPath();ring(c,hole,z);c.fillStyle='#9b9e81';c.fill();
    c.save();c.clip();c.lineWidth=Math.min(14,z*.9);c.strokeStyle=colors[1];c.stroke();c.restore();
  }
}
export function drawStructure(c,o,scale,holes){
  const {profile:p,pts,id,lift}=o,kind=p.use;
  if(p.design&&scale>.64)return drawTower(c,o,scale,walls,ring);
  let colors=palette(id,p);
  const fit=holes.length?null:p.inset;
  if(kind==='fuel'){
    if(p.brand==='Indian Oil')colors=['#f68035','#dc5526','#fff1d5','#193967','#78bace'];
    if(fit){
      for(const t of [-.37,.37]){
        const [u,v]=inset(fit,0,0,t);
        c.fillStyle='#7d888c';c.fillRect(u-.48,v-lift,.96,lift);
        c.fillStyle='#f8f6df';c.fillRect(u-.42,v-lift,.44,lift);
        const pump=inset([fit[0],fit[1],fit[2],fit[3],Math.min(fit[4],1.45)],Math.min(.24,2.2/fit[3]),1,t);
        volume(c,pump,0,1.8,colors,'fuel',scale,id);
      }
    }
    volume(c,pts,Math.max(.5,lift-1.05),lift,colors,kind,scale,id,0,holes);
    return;
  }
  const tower=id==='w359501868'&&fit;
  const top=tower?Math.min(23,lift):p.upperIllustration?lift*.74:lift;
  volume(c,pts,0,top,colors,kind,scale,id,tower?5:p.levels,holes);
  if(p.upperIllustration){
    const r=[],coords=p.upperIllustration[1];
    for(let i=0;i<coords.length;i+=2)r.push(...projected(coords[i],coords[i+1]));
    volume(c,r,top,lift,colors,kind,scale,id,2);
  }else if(p.parts){
    for(const [,z,coords] of p.parts){
      const r=[];
      for(let i=0;i<coords.length;i+=2)r.push(...projected(coords[i],coords[i+1]));
      volume(c,r,top,z,colors,kind,scale,id);
    }
  }else if(tower){
    volume(c,inset(fit),top,lift,styles.office,'office',scale,id,15);
    volume(c,inset(fit,.5,.7),lift,lift+2,styles.station,'plant',scale,id);
  }else if(fit && scale>.7 && fit[3]>5 && fit[4]>3){
    if(kind==='mall'){
      const skylight=[...styles.office];skylight[2]='#9fd7df';
      volume(c,inset(fit,.9,.6),top,top+1.7,skylight,'station',scale,id);
      if(id==='w120180056')volume(c,inset(fit,.68,.31),top+1.7,top+3.2,skylight,'station',scale,id);
    }else if(kind==='hospital'||kind==='clinic'){
      const n=fit[3]>22?3:1;
      for(let i=0;i<n;i++){
        const unit=inset(fit,Math.min(.22,5/fit[3]),Math.min(.55,4/fit[4]),(i-(n-1)/2)*.3);
        volume(c,unit,top,top+1.5,styles.office,'plant',scale,id);
        const x=(unit[0]+unit[4])/2,y=(unit[1]+unit[5])/2-top-1.5;
        c.fillStyle='#628288';c.beginPath();c.ellipse(x,y,.82,.41,0,0,Math.PI*2);c.fill();
      }
    }
  }
}
