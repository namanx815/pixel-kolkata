// Mapped markets, not a live inventory. One illustrated market day per site.
import {bar,oval,line,poly} from './street-sculpture.js';
const dark='#382a35',twine='#d39852',cream='#fff2cf';
const colours=['#ce4133','#5e932e','#ffad26','#ac4172','#329347','#fff1c8','#884d88'];
const fabric=['#b33730','#007a7f','#d78320','#27668f','#934578'];
function basket(c,x,y,i){
  const k=i%7;
  oval(c,x,y+.06,.73,.38,dark);oval(c,x,y-.13,.71,.36,twine);
  oval(c,x,y-.21,.62,.31,'#865436');
  for(let n=0;n<8;n++){
    const u=x+Math.cos(n*2.4)*.43,v=y+Math.sin(n*2.4)*.17-.38-(n>4?.2:0);
    oval(c,u,v,k===2?.23:.18,k===4?.32:.17,colours[k]);
    bar(c,u-.11,v-.1,.085,.084,k===1||k===4?'#c6db54':'#ffe4a2');
  }
  line(c,x-.63,y-.12,x+.64,y-.12,'#fed48b',.075);
}
function person(c,x,y,k,seller){
  const col=fabric[k%5],skin=['#99593d','#bc754c','#83482c'][k%3];
  oval(c,x+.17,y,.42,.15,'#39233566');
  for(const q of [-1,1])bar(c,x+.13*q-.067,y-.84,.146,.86,dark);
  poly(c,[x-.22,y-1.45,x+.19,y-1.45,x+.32,y-.38,x-.29,y-.46],seller?cream:col,dark,.065);
  line(c,x+.18,y-1.39,x-.23,y-.61,seller?col:cream,.11);
  for(const q of [-1,1])line(c,x+.21*q,y-1.31,x+.43*q,y-.84,skin,.135);
  oval(c,x,y-1.65,.23,.275,skin);oval(c,x-.02,y-1.88,.25,.131,dark);
  if(seller)bar(c,x-.24,y-1.87,.47,.13,k%2?'#df5e39':cream);
  else{bar(c,x+.27,y-.86,.41,.53,twine);bar(c,x+.31,y-.91,.31,.14,'#95af3b')}
}
function counter(c,k,flowers=false){
  bar(c,-2.44,-.97,4.88,1.02,dark);bar(c,-2.35,-.82,4.69,.72,'#976141');
  for(let x=-2.14;x<2.34;x+=.46)bar(c,x,-.86,.31,.69,twine);
  poly(c,[-2.46,-.97,-1.88,-1.77,2.71,-1.77,2.4,-.97],'#b88745');
  bar(c,-2.5,-1.05,4.98,.19,cream);
  if(flowers){
    for(let j=0;j<9;j++)for(let n=0;n<7;n++)oval(c,-2.08+j*.52+Math.sin(n)*.12,-2.39+n*.26,.18,.2,['#f59516','#ffda40','#f2e8cc','#e75637'][j%4]);
  }else{
    for(let j=0;j<3;j++)basket(c,-1.4+1.51*j,-1.18,k+j);
    basket(c,2.42,-.03,k+3);basket(c,-2.43,-.02,k+4);
  }
}
function sack(c,x,y,k){
  oval(c,x,y+.16,.62,.28,'#40272d80');
  poly(c,[x-.56,y,x-.62,y-.66,x-.31,y-1.35,x+.4,y-1.37,x+.64,y-.61,x+.5,y+.02],k%2?'#d4a461':'#b59562',dark,.08);
  for(let j=-1;j<2;j++)line(c,x+j*.25,y-1.05,x+j*.32,y-.2,'#866039',.048);
  oval(c,x,y-1.3,.48,.21,'#573d33');
  for(let n=0;n<5;n++)oval(c,x-.38+n*.18,y-1.31-(n%2)*.13,.155,.14,k%2?'#c66149':'#ebc482');
}
function stall(c,x,y,k,front=false,flowers=false){
  c.save();c.translate(x,y);
  if(!front){
    oval(c,.48,0,3.6,1.41,'#5a392f66');
    bar(c,-2.35,-3.38,4.69,2.63,'#533536');
    for(const a of [-2.37,2.28])bar(c,a,-3.1,.15,3.11,twine);
  }
  person(c,-.49+(k%3)*.43,-.83,k,true);
  counter(c,k,flowers);
  if(!front&&k%3===0){
    // A tied tarpaulin with open sides and loose jute sacks.
    const shade=k%2?'#37719a':'#126d72';
    poly(c,[-2.98,-3.39,-2.28,-4.25,.22,-4.64,2.46,-4.2,2.92,-3.46,.19,-3.17],shade);
    for(let n=0;n<5;n++)line(c,n-2,-4.19,n*1.32-2.71,-3.4,'#9fced3',.09);
    line(c,-2.93,-3.36,2.91,-3.4,cream,.12);
    sack(c,-2.32,.65,k);sack(c,-1.59,.92,k+1);
  }else{
  c.save();c.translate(0,front?0:-.58);
  const color=fabric[k%5];
  poly(c,[-2.94,-2.74,-2.27,-3.87,2.43,-3.87,2.92,-2.74],color);
  for(let j=0;j<9;j++){
    const u=-2.94+j*.65,t=-2.27+j*.52;
    if(j%2)poly(c,[u,-2.73,t,-3.84,t+.52,-3.84,u+.65,-2.73],k%3?cream:'#ffc45e',null);
    bar(c,u,-2.78,.65,.32,j%2?'#e8cc94':color);
    oval(c,u+.33,-2.47,.325,.135,j%2?'#e8cc94':color);
  }
  line(c,-2.9,-2.8,2.9,-2.8,dark,.083);
  c.restore();
  }
  if(!front&&k%2)person(c,-1.63,1.09,k+1,false);
  c.restore();
}
function cart(c,x,y,k){
  c.save();c.translate(x,y);
  for(const a of [-1.54,1.54]){
    oval(c,a,-.37,.47,.48,dark);oval(c,a,-.37,.3,.31,cream);oval(c,a,-.37,.15,.15,dark);
  }
  bar(c,-2.3,-1.12,5.38,.19,dark);bar(c,-2.22,-1.42,4.52,.33,'#468083');
  for(let j=0;j<3;j++)basket(c,-1.46+j*1.45,-1.48,k+j);
  person(c,-2.75,.16,k,true);
  line(c,.47,-1.44,.47,-3.89,dark,.13);
  for(let j=0;j<8;j++){
    const p=n=>[.47+Math.cos(n*Math.PI/4)*2.31,-3.34+Math.sin(n*Math.PI/4)*.83];
    poly(c,[.47,-4.35,...p(j),...p(j+1)],j%2?cream:fabric[k%5],dark,.064);
  }
  c.restore();
}
export function marketFront(c,o){
  const p=o.pts;
  let area=0,best=0,face;
  for(let k=2;k<p.length;k+=2)area+=p[k-2]*p[k+1]-p[k]*p[k-1];
  for(let k=2;k<p.length;k+=2){
    const dx=p[k]-p[k-2],dy=p[k+1]-p[k-1];
    if(dx*area>=0||Math.abs(dx)<=best||Math.abs(dy)>Math.abs(dx)*.88)continue;
    best=Math.abs(dx);face=dx>0?[p[k-2],p[k-1],dy/dx]:[p[k],p[k+1],dy/dx];
  }
  if(!face||best<6.2)return;
  const [x,y,m]=face,flowers=o.market==='garlands',n=Math.min(10,Math.floor(best/6.2));
  c.save();c.translate(x,y);c.transform(1,m,0,1,0,0);
  const start=(best-6.1*n)/2;
  for(let k=0;k<n;k++)stall(c,start+(k+.5)*6.1,0,k+o.seed,true,flowers);
  if(o.front?.[2]&&o.lift>5){
    const w=Math.min(24,best-.8),mid=best/2;
    bar(c,mid-w/2,-5.87,w,1.83,dark);bar(c,mid-w/2+.1,-5.76,w-.2,1.59,flowers?'#8b2845':'#0c5153');
    c.translate(mid,-4.52);c.scale(.055,.055);c.fillStyle=cream;
    c.textAlign='center';c.font='bold 23px sans-serif';c.fillText(o.front[2],0,0,(w-.65)/.055);
  }
  c.restore();
}
const markets=new Set(['wholesale','greens','bazaar','barrow']);
export function marketDay(c,items,objects,ground,s){
  if(s<.7)return [];
  const zones=[];
  for(const a of items){
    if(!markets.has(a.kind))continue;
    const {u,v,kind}=a;
    const bounded=items.some(r=>r.id===a.id&&r.kind==='marketGround');
    const open=(x,y)=>ground(x,y)===(bounded?222:233);
    const clear=(x,y)=>[-2.97,0,2.97].every(dx=>[-1,0,1.05].every(dy=>open(x+dx,y+dy)));
    const push=(x,y,draw)=>{if(clear(x,y)){objects.push({depth:y+.7,draw});zones.push([x,y])}};
    if(kind==='barrow'){push(u,v,()=>cart(c,u,v,2));continue}
    const wide=kind==='wholesale',half=wide?3:kind==='greens'?2:bounded?1:0;
    for(let row=0;row<(wide?4:kind==='bazaar'&&!bounded?1:2);row++)for(let j=-half;j<=half;j++){
      const x=u+j*6.51+(row-1)*1.15,y=v+(row-(bounded?1:0))*6.32-j*1.31;
      const k=(row*3+j+half+(kind==='greens'?1:0))%7;
      if(wide&&row===3){
        push(x,y,()=>{
          if(j===1){cart(c,x,y,3);return}
          oval(c,x,y,3,1,'#50343144');
          for(let h=0;h<4;h++)sack(c,x-2.14+h*1.15,y-.39+(h%2)*.22,k+h);
          for(let h=0;h<3;h++)basket(c,x-1.86+1.58*h,y+.88,k+h);
          person(c,x+2.15,y+.4,k,true);
          if(k%2){
            person(c,x-.21,y+1.26,k+2,false);
            basket(c,x-.21,y-.75,k);
          }
        });
      }else if(row===1&&j%2===0||row===2&&j%3===0){
        push(x,y,()=>{
          oval(c,x,y,3.2,1.04,'#60433455');bar(c,x-2.79,y-1.24,5.57,1.65,k%2?'#9a6341':'#af4738');
          person(c,x-.45,y-.73,k,true);
          for(let i=0;i<4;i++)basket(c,x-2.02+i*1.37,y+.14,k+i);
          person(c,x+1.29,y+1.86,k+1,false);
        });
      }else push(x,y,()=>stall(c,x,y,k));
    }
    if(!bounded)continue;
    for(const side of [-1,1]){
      const x=u+side*(half+1.2)*6.57,y=v+4.35-side*1.31*half;
      push(x,y,()=>cart(c,x,y,side+2));
    }
  }
  return zones;
}
