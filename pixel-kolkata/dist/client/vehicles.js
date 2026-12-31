// Cache original orthographic vehicle drawings by livery and heading.
// A few dozen bearings cover road turns without rebuilding every face every frame.
const atlas=new Map(), unit=7, half=8;
function build(kind,bearing){
  const c=new OffscreenCanvas(half*unit*2,half*unit*2),g=c.getContext('2d');
  g.setTransform(unit,0,0,unit,half*unit,half*unit);
  const a=bearing*Math.PI/16,u=Math.cos(a),v=Math.sin(a);
  const p=(x,y,h=0)=>[x*u-y*v,(x*v+y*u)*.5-h+1.04];
  const side=u>=0?1:-1,front=v>=0?1:-1;
  function face(points,color,border='#282939',w=.11){
    g.beginPath();for(const pt of points)g.lineTo(...pt);g.closePath();
    g.fillStyle=color;g.fill();if(border){g.strokeStyle=border;g.lineWidth=w;g.stroke()}
  }
  function line(a,b,color,w=.12){
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=w;g.strokeStyle=color;g.stroke();
  }
  function box(l,r,w,z,h,color,lid,cap=color){
    const y=side*w,x=front>0?r:l;
    face([p(l,y,z),p(r,y,z),p(r,y,h),p(l,y,h)],color);
    face([p(x,w,z),p(x,-w,z),p(x,-w,h),p(x,w,h)],cap);
    face([p(l,w,h),p(l,-w,h),p(r,-w,h),p(r,w,h)],lid);
  }
  function wheel(x,y,r=.44,spokes=false){
    const [cx,cy]=p(x,y,r);
    const rx=r*Math.max(.26,Math.abs(u));
    g.beginPath();g.ellipse(cx,cy,rx,r,0,0,2*Math.PI);g.fillStyle=spokes?'#babaaa':'#222433';g.fill();
    g.lineWidth=.15;g.strokeStyle='#20202a';g.stroke();
    if(spokes)for(let k=0;k<6;k++)line([cx,cy],[cx+rx*Math.cos(k*1.047),cy+r*Math.sin(k*1.047)],'#343842',.058);
    g.fillStyle='#c6cdd3';g.fillRect(cx-.11,cy-.11,.22,.22);
  }
  const bus=kind===0||kind===1,auto=kind===2,cycle=kind===3;
  const L=bus?5.9:cycle||auto?2.17:2.92,W=bus?1.58:auto||cycle?1.04:1.24;
  face([p(-L,-W),p(L,-W),p(L,W),p(-L,W)],'#1a1a3166',null);
  if(cycle){
    for(const y of [-1,1])wheel(-1.05,y,.8,true);
    wheel(1.68,0,.68,true);
    line(p(-1,0,1),p(1.62,0,.7),'#573e31',.22);
    line(p(1.64,0,.6),p(1.25,0,1.75),'#283745',.15);
    box(-1.93,-.34,.96,.9,1.43,'#b64a38','#faac49');
    for(const y of [-.92,.92])line(p(-1.75,y,1),p(-1.83,y,2.96),'#2a313b',.11);
    box(-2,-.27,1.07,2.52,2.91,'#a74736','#dc6544');
    line(p(.36,0,1.12),p(.7,0,2.09),'#dcd9bb',.61);
    line(p(.7,0,2.09),p(1.32,0,1.73),'#784334',.21);
    line(p(.4,0,1.2),p(.84,0,.49),'#434358',.27);
    line(p(.74,0,2.05),p(.74,0,2.47),'#794534',.43);
    line(p(.53,0,2.45),p(.95,0,2.45),'#232539',.21);
    wheel(-1.05,side,.76,true);
  }else{
    const body=bus?(kind?'#a33130':'#2369a1'):auto?'#267142':['#f5a80d','#ebebdc','#c0473b','#3580a8'][kind-4];
    const lid=bus?(kind?'#ffd3a6':'#e3ded4'):auto?'#efba24':kind===4?'#ffce36':'#e6e5d8';
    const h=bus?3.65:auto?2.56:1.99;
    const l=bus?-L:auto?-L+.08:-L+.74,r=bus?L:auto?L-.28:L-1.04;
    box(-L,L,W,.43,1.32,body,auto?'#f2a935':body,body);
    box(l,r,W*.94,1.3,h-.34,'#1e344a','#426279',front>0?'#243c4e':'#415b69');
    box(l-.07,r+.07,W,h-.34,h,auto?'#e29b16':body,lid);
    const stripe=bus?'#f7c556':auto?'#f5b726':kind===4?'#284e79':'#e7e4cf';
    const y=side*W;
    line(p(-L,y,1.18),p(L,y,1.18),stripe,bus?.29:.15);
    const count=bus?9:auto?2:3;
    for(let i=0;i<count;i++){
      const x=l+(r-l)*(i+.05)/count,end=l+(r-l)*(i+.95)/count;
      line(p(x,y,1.31),p(x,y,h-.27),auto?'#171c29':body,.15);
      line(p(x,y,h-.67),p(end,y,h-.67),'#8fb4be',bus?.39:.17);
      if(bus)line(p(x,y,2.07),p(end,y,2.07),'#52647b',.15);
    }
    if(bus){
      box(-2.1,.2,.82,h,h+.19,'#a3adb0','#b7c1c1');
      for(const x of [-4.83,3.7])line(p(x,y,.5),p(x,y,3.16),'#232e43',.32);
      line(p(front*L,-1.16,2.9),p(front*L,1.16,2.9),'#ffd966',.29);
    }
    if(kind===4){
      // Ambassador taxi. High bonnet, chrome bumpers, roof light and round lamps.
      box(-.45,.35,.29,h,h+.29,'#212e44','#ffd451');
      line(p(-L,y,.55),p(L,y,.55),'#ebe2c9',.12);
      for(const end of [-1,1]){
        line(p(end*L,-W,.59),p(end*L,W,.59),'#dbe0d5',.21);
        line(p(end*L,-.48,.94),p(end*L,.48,.94),'#263445',.31);
        for(const q of [-.72,.72]){
          const [a,b]=p(end*L,q,1.02);
          g.fillStyle=end===1?'#fff7be':'#ac301e';g.beginPath();g.arc(a,b,.18,0,2*Math.PI);g.fill();
        }
      }
    }
    const axle=bus?3.92:auto?1.31:1.8;
    wheel(-axle,y,bus?.62:.45);
    wheel(axle,auto?0:y,bus?.62:.45);
    for(const q of [-.68,.68])line(p(front*L,q,.76),p(front*L,q+.23,.76),front>0?'#fff6bc':'#ff684c',.26);
  }
  return c;
}
export function traffic(c,x,y,angle,seed,width=13,express=false){
  const id=Math.imul(seed^seed>>>16,0x45d9f3b)>>>0,k=id%20;
  const kind=express?(k<3?id%2:k<14?4:5+id%3):width<6?(id%2?3:2):width>10&&k<4?id%2:k<9?2:k<11&&width<=10?3:k<18?4:5+id%3;
  const bearing=(Math.round(angle*16/Math.PI)+32)%32,key=kind*32+bearing;
  if(!atlas.has(key))atlas.set(key,build(kind,bearing));
  c.drawImage(atlas.get(key),x-half,y-half,2*half,2*half);
}
