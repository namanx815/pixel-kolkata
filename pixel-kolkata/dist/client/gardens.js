import {bar,oval,line,poly} from './street-sculpture.js';
const grass='#99c965',edge='#447749',lemon='#fee076',ink='#383041';
const project=([x,y])=>[(x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2/2];
const wash=(c,col)=>{c.fillStyle=col;c.fill('evenodd')};
function rim(c,col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function trace(c,pts){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();
}
// These inner paths are calculated from setback boundaries, not additional roads.
export function landscapeIndex(data,enter){
  for(const [id,kind,a,b] of data.features){
    if(!Array.isArray(b)){
      const [u,v]=project([a,b]);enter({id,kind,u,v,land:true},u-20,u+20,v-10,v+12);continue;
    }
    const rings=(kind==='lawn'||kind==='marketGround'?b:[b]).map(p=>p.map(project));
    const xs=rings[0].map(p=>p[0]),ys=rings[0].map(p=>p[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),h=Math.max(...ys);
    enter({id,kind,style:a,rings,land:true,l,r,t,b:h},l,r,t,h);
  }
}
export function parkGround(c,o,data,s){
  const tag=data.gardens[o.id];
  const pitch=data.sport[o.id];
  if(pitch){
    const [type,corner]=pitch;
    const p=corner.map(project);
    const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    const long=len(corner[0],corner[1])>len(corner[1],corner[2]);
    const [[x,y],a,,b]=p,u=long?a:b,v=long?b:a;
    c.save();trace(c,o.pts);c.clip();
    wash(c,type==='tennis'?'#558f70':type==='basketball'?'#c48158':'#78b45b');
    c.transform((u[0]-x)/100,(u[1]-y)/100,(v[0]-x)/60,(v[1]-y)/60,x,y);
    if(type==='soccer')for(let k=0;k<100;k+=20)bar(c,k,0,10,60,'#477d342e');
    c.lineWidth=.9;c.strokeStyle='#fff4d6';
    if(type==='cricket'){
      c.beginPath();c.ellipse(50,30,46,27,0,0,7);c.stroke();bar(c,42,28,16,4,'#e4c182');
      for(const x of [43,57])bar(c,x,28,.7,4,'#fff5c8');
    }else{
      c.strokeRect(5,4,90,52);line(c,50,4,50,56,'#fff6dc',.9);
      if(type==='soccer'||type==='basketball'){
        c.beginPath();c.arc(50,30,8.3,0,7);c.stroke();
        for(const x of [5,81])c.strokeRect(x,15,14,30);
        for(const x of [5,89])c.strokeRect(x,22,6,16);
      }else{
        c.strokeRect(5,10,90,40);c.strokeRect(23,10,54,40);line(c,23,30,77,30,'#fff6dc',.8);line(c,50,3,50,57,'#234b50',1.35);
      }
    }
    c.restore();return;
  }
  if(!tag)return;
  c.save();trace(c,o.pts);c.clip();
  if(tag==='rose'){
    wash(c,'#76a447');rim(c,'#26633d',5.3);rim(c,'#e5b498',2);
    if(s>.7){
      const p=[];
      for(let i=0;i<o.pts.length;i+=2)p.push(o.pts.slice(i,i+2));
      sample(p,2.12,(x,y,k)=>spray(c,x,y,[4,0,2,3][Math.floor(k/7)%4],1.54));
    }
  }else if(tag==='playground'||tag==='island'){
    wash(c,tag==='playground'?'#a7c755':'#71ac4c');rim(c,'#41664a',3);rim(c,'#d1de8c',1.54);
  }else if(tag==='lake'||tag==='river'||tag==='botanical'){
    wash(c,grass);rim(c,'#4e8b4b',5.6);rim(c,'#afcc68',1.65);
  }else if(s>.84&&tag!=='park'){
    rim(c,'#629443',4.1);rim(c,'#dcdb80',1.5);
  }
  c.restore();
}
function sample(p,step,fn){
  let rem=step*.42,j=0;
  for(let n=1;n<p.length;n++){
    const [x,y]=p[n-1],[X,Y]=p[n],len=Math.hypot(X-x,Y-y);
    if(!len)continue;
    for(;rem<len;rem+=step)fn(x+(X-x)*rem/len,y+(Y-y)*rem/len,j++);
    rem-=len;
  }
}
const petals=['#e65761','#ffe19b','#ff9061','#fff7ed','#cf4671','#fcbd2c'];
function spray(c,x,y,k,size=1){
  oval(c,x,y,1.19*size,.69*size,'#345f39');
  oval(c,x-.17*size,y-.31*size,.98*size,.58*size,k%3?'#60942e':'#88a634');
  for(let j=0;j<4;j++)bar(c,x+((j%2)*.78-.62)*size,y+((j>>1)*.42-.96)*size,.52*size,.4*size,petals[(k+j%2)%petals.length]);
}
function planted(c,a,area,objects){
  const {style,kind,rings:[p]}=a;
  const detailed=area.s>1.2;
  if(kind==='row'){
    sample(p,9,(x,y,j)=>objects.push({kind:'tree',depth:y,x,size:9+(j%3)*1.4,style:j%4}));return;
  }
  c.save();c.beginPath();
  for(const ring of a.rings){c.moveTo(...ring[0]);for(const pt of ring.slice(1))c.lineTo(...pt)}
  if(kind==='hedge'){
    rim(c,'#335730',2.1);rim(c,'#74a239',1.18);c.restore();return;
  }
  c.closePath();
  if(kind==='marketGround'){
    wash(c,'#deb88e');rim(c,'#a97c60',1.1);c.clip('evenodd');
    // Paving follows the actual retail parcel, beneath buildings and roads.
    const left=Math.max(a.l,area.l),right=Math.min(a.r,area.r);
    const top=Math.max(a.t,area.t),bottom=Math.min(a.b,area.b);
    if(detailed)for(let j=Math.floor(top/3);j<=bottom/3;j++){
      for(let i=Math.floor(left/6);i<=right/6;i++){
        const x=i*6+(j&1)*3,y=j*3;
        bar(c,x,y,5.84,.12,'#de824435');bar(c,x,y,.15,3,'#de824435');
      }
    }
    c.restore();return;
  }
  const dense=['bamboo','rainforest','orchard'].includes(style);
  const roses=style==='rose';
  if(kind==='flowers'){wash(c,'#49813b');rim(c,'#f4aa3d',.78)}
  else if(!dense){
    wash(c,roses?'#99bc55':style==='tea'?'#9ac852':'#a6c85e');
    rim(c,'#326c42',2.25);rim(c,'#b1cb68',.91);
  }
  c.clip('evenodd');
  if(!dense&&kind!=='flowers'){
    c.setLineDash([3,1]);rim(c,roses?'#d63d62':'#fff3a5',1.7);c.setLineDash([]);
    if(detailed)sample(p,1.55,(x,y,i)=>spray(c,x,y,(roses?4:Math.floor(i/6)%6),.84));
  }
  const dx=dense?9:roses?5:style==='formal'?13:8;
  const dy=dx*.51;
  const l=Math.max(a.l,area.l-10),r=Math.min(a.r,area.r+10);
  const top=Math.max(a.t,area.t-5),bottom=Math.min(a.b,area.b+14);
  for(let j=Math.floor(top/dy);j<=Math.ceil(bottom/dy);j++)for(let i=Math.floor(l/dx)-1;i<=Math.ceil(r/dx);i++){
    const x=(i+(j&1)*.5)*dx,y=j*dy;
    const k=Math.abs(17*i+j*23);
    if(kind==='flowers'||style==='meadow'||style==='heliconia'){
      for(let n=0;n<6;n++)spray(c,x+Math.cos(n+k)*2.9,y+Math.sin(n+k)*1.53,k%6,.87);
    }else if(style==='bamboo'){
      for(let n=-2;n<=2;n++){
        line(c,x+n*.18,y,x+n*.7,y-4.7-k%3,n%2?'#275d41':'#9ab13d',.27);
        oval(c,x+n*.65,y-4.7-k%3,.85,1.72,n%2?'#3b8a4b':'#659d38');
      }
    }else if(dense){
      oval(c,x,y,4,2,'#325f3c');oval(c,x-.7,y-1.48,3.38,2.83,'#44833a');oval(c,x-1.4,y-2.8,2.18,1.44,'#699d34');
      if(style==='orchard')for(let n=0;n<3;n++)bar(c,x-1.91+n*1.4,y-2+(n%2),.57,.68,lemon);
    }else if(style==='tea'||style==='herb'){
      line(c,x-3.66,y-1.84,x+3.66,y+1.84,edge,2.6);line(c,x-3.66,y-2.3,x+3.66,y+1.38,'#7bb042',1.53);
    }else{
      const size=roses?2.35:4.24;
      if(!roses&&k%3)continue;
      for(const [f,col] of [[1,'#f6dab0'],[.87,edge],[.65,roses?['#db4560','#ee9782','#e04f73'][k%3]:'#79a645']]){
        const b=size*f;poly(c,[x-b,y,x,y-b*.5,x+b,y,x,y+b*.5],col,null);
      }
      if(detailed||roses)for(let n=0;n<4;n++)spray(c,x+(n%2?1:-1),y+(n<2?.41:-.41),roses?[4,0,2,3][k%4]:k%6,.72);
    }
  }
  c.restore();
}
export function plantBeds(c,items,area,objects){
  for(const a of items)if(a.rings)planted(c,a,area,objects);
}
function play(c){
  oval(c,0,0,5.4,2.98,'#7e9549');oval(c,0,-.3,5.13,2.78,'#e5be78');
  for(const x of [-3,.12]){
    line(c,x-1,.11,x,-3.27,'#b34532',.29);line(c,x+1,.13,x,-3.27,'#903526',.27);
  }
  line(c,-3.31,-3.27,.39,-3.27,'#347389',.33);
  for(const x of [-2.15,-1])line(c,x,-3.25,x,-.71,ink,.1);
  bar(c,-2.21,-.82,1.34,.34,'#1787a1');
  for(const x of [1.44,2.83])bar(c,x,-2.37,.2,3.12,'#22639b');
  for(let j=0;j<5;j++)bar(c,1.45,-1.97+.52*j,1.55,.12,'#2897aa');
  poly(c,[1.47,-2.29,3,-2.29,4.83,.89,3.23,.89],'#f4b626');
  line(c,1.49,-2.28,3.21,.91,'#bb4d26',.25);
  poly(c,[.96,-3.37,2.11,-4.55,3.64,-3.37],'#dc5333');
}
export function parkItems(c,items,objects,ground,trees,hash){
  for(const a of items){
    const {u:x,v:y,kind,id}=a;
    if(!a.land||a.rings||!['tree','bed','playground','island'].includes(kind))continue;
    if(![153,233,167,113,176,166,154].includes(ground(x,y)))continue;
    if(kind==='tree'){
      const seed=Number(id.slice(1)),size=7+hash(seed)*6;
      oval(c,x+size*.24,y,size*.54,size*.23,'#27402b40');
      objects.push({kind:'tree',depth:y,x,size,style:seed%trees.length});continue;
    }
    objects.push({depth:y,draw(){
      c.save();c.translate(x,y);
      if(kind==='playground')play(c);
      else{
        for(const [r,col] of [[4,'#426d3c'],[3.74,'#f7dd9d'],[3.29,'#518933']])oval(c,0,0,r,r*.5,col);
        for(let i=0;i<12;i++)spray(c,Math.cos(i*.524)*2.65,Math.sin(i*.524)*1.23,Math.floor(i/3),.8);
        oval(c,0,-1.3,1.27,1.78,'#346d37');oval(c,-.22,-2.1,.97,1.1,'#7dad42');
      }
      c.restore();
    }});
  }
}
