// Original artwork. Local units are metres, vertical offsets grow upwards.
const ink='#42303c',black='#23313d',cream='#fff1c0',gold='#ebae43',stone='#d59757',bronze='#33534d';
export function bar(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
export function oval(c,x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
}
export function line(c,x,y,X,Y,color,w=.16){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
export function poly(c,pts,col,edge=ink,w=.13){
  c.beginPath();for(let n=0;n<pts.length;n+=2)c.lineTo(pts[n],pts[n+1]);
  c.closePath();c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
export function clockDial(c,night=false,minutes=610){
  c.save();c.translate(-.58,-26.2);c.transform(1,.055,0,.94,0,0);
  for(const [r,color] of [[2.22,ink],[2.07,gold],[1.92,black],[1.80,night?'#fff9b9':'#fff6da']])oval(c,0,0,r,r,color);
  for(let n=0;n<12;n++){
    c.rotate(Math.PI/6);
    bar(c,-.084,-1.71,.168,.35,ink);
    bar(c,-.19,-1.72,.38,.072,black);
    bar(c,-.026,-1.26,.052,.53,'#95765d');
  }
  for(const [v,r,w] of [[minutes/720,1.07,.19],[minutes/60,1.48,.13]]){
    c.save();c.rotate(v*Math.PI*2);line(c,0,.24,0,-r,black,w);c.restore();
  }
  oval(c,0,0,.21,.21,ink);oval(c,0,0,.115,.115,gold);c.restore();
}
export function clockTower(c,u,v,art){
  c.save();c.translate(u,v);c.lineJoin='round';
  const band=(y,width,h,col)=>{
    const x=-width*.5;
    if(y===-1||y===-2.1)poly(c,[x,y-1.52,x+1.38,y-5.34,-x,y-4.85,-x-1.32,y-1.1],cream);
    poly(c,[x,y-1.52,x,y+h-1.52,-x-1.32,y+h-1.1,-x-1.32,y-1.1],col);
    poly(c,[-x-1.32,y-1.1,-x-1.32,y+h-1.1,-x,y+h-4.85,-x,y-4.85],'#945134');
  };
  bar(c,-4.94,-1.44,8.64,2.43,'#815e55');
  bar(c,-4.94,-1.29,8.57,1.63,'#e3b372');
  for(let x=-4.6;x<3.72;x+=.88)bar(c,x,-1.04,.38,1.46,ink);
  band(-1,10.1,1.25,'#ac7051');band(-2.1,9.4,1.12,'#eee0c0');
  band(-22.44,7.42,20.5,'#cb8744');
  if(art){
    for(let i=0;i<5;i++){
      const x=-3.05+i*1.05;
      for(const y of [-21.7,-14.9,-8.1]){
        const h=y===-8.1?4.18:5.93;
        poly(c,[x-.35,y+h,x-.35,y+.63,x,y,x+.35,y+.63,x+.35,y+h],i===2?'#433540':'#745135',cream,.12);
        bar(c,x-.15,y+.78,.18,h-.9,'#322e38');
        bar(c,x+.09,y+1,.07,h-1.24,'#dfaa57');
      }
    }
    for(const x of [-3.66,-2.60,-1.56,-.52,.54,1.56,2.21]){
      bar(c,x,-23.6,.24,20.27,'#8b4e37');bar(c,x,-23.6,.135,20.04,cream);
    }
    for(const y of [-15,-8.25,-2.9])band(y,7.9,.61,'#ffdb80');
    for(const x of [2.91,3.33])line(c,x,-24.85-(x-2.91)*2.6,x,-5.34-(x-2.91)*2.6,gold,.14);
  }
  if(art){
    for(const y of [-22.9,-15.3,-8.54,-3.22]){
      line(c,-4,y-1.44,2.64,y-1.1,cream,.19);
      for(let x=-3.9;x<2.57;x+=.5)bar(c,x,y-1.17+.05*x,.25,.49,gold);
    }
    for(const x of [-3.87,2.04]){
      bar(c,x,-23.81,.49,20.21,'#874726');
      bar(c,x,-23.81,.29,20.21,'#fbe19b');
      for(const y of [-22,-15,-8])bar(c,x-.12,y,.66,.5,'#fff1c0');
    }
  }
  band(-22.8,8.66,.73,cream);band(-27.63,7.72,4.92,'#e8b759');
  if(art){
    bar(c,-3.44,-28.69,5.76,4.87,'#5d3c37');
    for(let i=0;i<5;i++)for(const x of [-3.26,2.04])oval(c,x,-28.1+i*.91,.13,.2,gold);
    oval(c,3.12,-28.52,.5,2.08,ink);oval(c,3.12,-28.52,.35,1.76,cream);
    line(c,3.12,-28.52,3.13,-29.67,black,.12);line(c,3.12,-28.52,3.37,-28.22,ink,.13);
  }
  clockDial(c);
  band(-28.2,8.63,.72,gold);
  const peak=(x,y,w,h)=>{
    poly(c,[x-w,y,x,y-h,x+w,y],black);
    poly(c,[x-w,y,x,y-h,x-.14*w,y],'#53737c',null);
    line(c,x-w,y,x,y-h,cream,.115);line(c,x+w,y,x,y-h,gold,.13);
    line(c,x,y-h,x,y-h-.63,ink,.12);oval(c,x,y-h-.6,.15,.17,gold);
  };
  poly(c,[-4.29,-29.72,-2.65,-33.11,1.94,-32.84,3.02,-29.24],'#264757');
  poly(c,[3.02,-29.24,1.94,-32.84,2.79,-35.46,4.3,-33.08],'#192d39');
  for(let j=0;j<6;j++)line(c,-4.19+j*1.35,-29.79+j*.09,-2.48+j*.85,-33.16+j*.05,gold,.10);
  for(const x of [-3.95,2.86]){bar(c,x-.24,-31.48,.5,2.02,cream);peak(x,-31.4,.46,1.84)}
  band(-32,5.89,.55,gold);band(-34.14,5.1,2.22,'#d4933c');
  for(let j=0;j<4;j++){bar(c,-2.26+j*.91,-35.28,.51,1.72,black);bar(c,-2.38+j*.91,-35.19,.12,1.64,cream)}
  band(-34.33,5.61,.46,cream);
  peak(-.32,-35.18,2.43,5.39);
  for(const q of [-.91,.29])line(c,q,-35.29,-.32,-40.38,gold,.096);
  for(const x of [-2.41,1.64])peak(x,-35.05,.36,1.34);
  line(c,-2.49,-35.25,1.99,-35.14,cream,.22);
  c.restore();
}
function plinth(c,w,h){
  bar(c,-w/2,-h,w,h,'#604d48');bar(c,-w/2+.13,-h,w*.73,h-.12,'#bf966b');
  bar(c,-w/2-.17,-h,w+.34,.31,cream);bar(c,-w/2-.16,-.36,w+.32,.36,'#8a7466');
  bar(c,-w*.23,-h*.69,w*.46,h*.37,black);bar(c,-w*.15,-h*.57,w*.3,.075,gold);
}
function figure(c,x,y,robe,bow=false){
  c.save();c.translate(x,y);
  for(const d of [-1,1])line(c,.13*d,-1.14,.46*d,0,black,.24);
  poly(c,[-.5,-.61,-.33,-2.17,.22,-2.31,.61,-.46],robe);
  line(c,-.28,-2,.04,-.65,'#82917c',.12);
  oval(c,bow?-.28:-.04,-2.58,.31,.39,black);oval(c,bow?-.4:-.15,-2.71,.19,.22,robe);
  line(c,-.28,-2.05,-.82,-1.4,bronze,.23);line(c,.23,-2.08,.74,-1.27,black,.23);
  c.restore();
}
export const sculptureIds=new Set(['n11127999742','n11127999743','n10134807817','n11809258769','w1579993571','n9819158419','n6083926871','w469678553']);
export function sculpture(c,id){
  if(id==='n11127999742'||id==='n11127999743'){
    oval(c,0,0,3.7,1.58,'#456d41');oval(c,0,-.19,3.55,1.44,'#96be4f');
    for(let k=0;k<20;k++){
      const angle=k*Math.PI/10,x=3.25*Math.cos(angle),y=1.21*Math.sin(angle);
      oval(c,x,y-.21,.32,.21,'#34623d');
      oval(c,x,y-.37,.18,.14,k%3?gold:'#dc5545');
      if(k>9)continue;
      const px=3.6*Math.cos(angle),py=1.56*Math.sin(angle);
      bar(c,px-.07,py-.71,.14,.83,ink);oval(c,px,py-.71,.11,.13,gold);
      c.beginPath();c.moveTo(px,py-.6);
      c.quadraticCurveTo(3.66*Math.cos(angle+.157),1.56*Math.sin(angle+.157),3.6*Math.cos(angle+.314),1.56*Math.sin(angle+.314)-.6);
      c.strokeStyle=ink;c.lineWidth=.074;c.stroke();
    }
    plinth(c,2.2,.82);
    oval(c,0,-1.99,.84,1.24,'#9da5ac');oval(c,-.19,-1.94,.61,1.11,'#f6eed7');
    oval(c,0,-2.96,.98,.8,cream);
    for(const q of [-1,1]){
      oval(c,q*.44,-3.01,.39,.41,'#bb986a');oval(c,q*.44,-3.04,.28,.31,cream);oval(c,q*.44,-3.02,.175,.18,black);
      for(let i=0;i<3;i++)oval(c,q*(.25+i*.12),-1.4-.36*i,.10,.13,'#937961');
    }
    poly(c,[-.15,-2.77,.15,-2.77,0,-2.45],gold);
  }else if(id==='w469678553'){
    plinth(c,8,2.34);
    for(const [z,w,h] of [[2,5.8,9.5],[11.5,6.8,1.4],[12.9,5.2,5.35]]){
      bar(c,-w/2,-z-h,w,h,'#9e6246');bar(c,-w/2,-z-h,w*.69,h,'#dbac77');
      bar(c,-w/2-.24,-z-h,w+.48,.42,cream);
    }
    for(const x of [-2,-.94,.15,1.28,2.23]){
      bar(c,x-.3,-16.98,.66,3.5,ink);oval(c,x,-17,.33,.57,ink);
      line(c,x-.5,-10.7,x-.5,-2.57,'#f1d5a0',.23);
    }
    for(const q of [-1,1]){
      poly(c,[q*2.1,-7,q*4.1,-7.9,q*3.36,-5.3,q*2.08,-4.93],stone);
      for(let j=0;j<2;j++){const x=q*(2.69-j*.57);bar(c,x-.2,-20.86,.43,3.1,cream);oval(c,x,-20.8,.36,.58,stone)}
    }
    for(let k=0;k<6;k++)oval(c,-2.4+k*.95,-3,.56,.26,'#518792');
    oval(c,0,-18.68,2.1,2.69,'#d29a6d');oval(c,-.59,-19.54,1.23,1.64,'#f1d7a8');
    bar(c,-2.41,-18.68,4.8,.45,cream);line(c,0,-21.1,0,-22.57,black,.17);
  }else if(id==='n6083926871'){
    plinth(c,6.3,1.25);c.save();c.translate(0,-1.25);plinth(c,3.61,5.49);c.restore();
    bar(c,-1.52,-7.46,3.04,.74,'#af957b');bar(c,-1.73,-7.56,3.46,.28,cream);
    oval(c,0,-5.67,.59,.62,bronze);oval(c,0,-5.67,.35,.38,'#c09370');
    for(const s of [-1,1]){figure(c,2.29*s,-1.26,bronze,true);line(c,s*2.97,-3.07,s*3.15,-.92,ink,.15)}
  }else if(id==='n9819158419'){
    plinth(c,5.4,1.73);bar(c,-1.49,-5.3,3,3.45,black);oval(c,0,-5.16,1.47,.78,bronze);
    for(const s of [-1,1]){bar(c,s*1.52-.15,-5.95,.32,4.13,bronze);oval(c,s*1.5,-6,.22,.38,bronze)}
    poly(c,[-1.52,-1.7,-.55,-4.64,.39,-4.67,1.47,-1.75],'#507970');oval(c,0,-4.92,.49,.6,black);bar(c,-.39,-5.63,.8,.32,'#ae9965');
    line(c,-1,-4.39,1,-2.33,'#acc3a1',.16);
  }else if(id==='n11809258769'){
    plinth(c,5.8,1.94);figure(c,-.92,-1.94,bronze);figure(c,.88,-1.94,'#516964');
    for(const x of [-1,.78])oval(c,x,-4.21,.32,.26,'#667770');
  }else{
    plinth(c,3.45,2.59);
    const flag=id==='w1579993571';
    figure(c,0,-2.58,bronze,!flag);
    if(flag){
      line(c,-.34,-3.96,1.03,-7.86,black,.16);
      poly(c,[1,-7.81,2.11,-7.55,3.15,-7.92,2.78,-6.36,1.86,-6.09,.55,-6.44],bronze);
      line(c,-.75,-3.98,-.9,-5.72,black,.24);oval(c,-.9,-5.76,.18,.21,bronze);
    }else{
      line(c,-.84,-5.76,-1.23,-2.61,black,.135);
      line(c,-.28,-4.34,-.96,-4.89,'#698375',.27);
      line(c,-.55,-4.44,.49,-3.42,'#98a78d',.17);
    }
  }
}
