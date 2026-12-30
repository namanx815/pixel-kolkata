// Distances are in unprojected map metres. Keep the illustrated track and its
// height profile identical in the static worker and the moving carriage layer.
export function profile(run,d){
  const smooth=x=>x*x*(3-2*x);
  let lift=12;
  if(run.portalIn)lift=Math.min(lift,1+11*smooth(Math.min(1,Math.max(0,d/145))));
  if(run.portalOut)lift=Math.min(lift,1+11*smooth(Math.min(1,Math.max(0,(run.length-d)/145))));
  for(const [a,b] of run.surface)lift=Math.min(lift,1+11*smooth(Math.min(1,Math.max(a-d,d-b,0)/155)));
  return lift;
}
export function measure(points){
  const ds=[0];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[a,b]=points[i];
    ds.push(ds[i-1]+Math.hypot(a-x,b-y));
  }
  return ds;
}
function nearest(coords,ds,point){
  let err=Infinity,at=0;
  for(let i=1;i<coords.length;i++){
    const [x,y]=coords[i-1],dx=coords[i][0]-x,dy=coords[i][1]-y;
    const t=Math.max(0,Math.min(1,((point.x-x)*dx+(point.y-y)*dy)/(dx*dx+dy*dy)));
    const gap=Math.hypot(x+t*dx-point.x,y+t*dy-point.y);
    if(gap<err){err=gap;at=ds[i-1]+t*(ds[i]-ds[i-1])}
  }
  return at;
}
function upper(array,x){
  let a=0,b=array.length;
  while(a<b){
    const i=(a+b)>>1;
    if(array[i]<=x)a=i+1;else b=i;
  }
  return a;
}
export function sample(run,d){
  const i=Math.max(1,Math.min(run.ds.length-1,upper(run.ds,d)));
  const [x,y]=run.deck[i-1],[a,b]=run.deck[i];
  const t=(d-run.ds[i-1])/(run.ds[i]-run.ds[i-1]);
  const X=x+(a-x)*t,Y=y+(b-y)*t;
  return [(X+Y)*Math.SQRT1_2,(Y-X)*Math.SQRT1_2*.5,profile(run,d)];
}
export function buildService(network,spans){
  return network.lines.map((line,index)=>{
    const trace=measure(line.track),length=trace.at(-1);
    const runs=spans.filter(r=>r.line===line.name);
    for(const run of runs){
      run.ds=measure(run.deck);run.length=run.ds.at(-1);
    }
    const stations=line.stops.map((key,i)=>{
      const stop=network.stops[key];
      const raw=i===0?0:i===line.stops.length-1?length:nearest(line.track,trace,stop);
      const run=runs.find(r=>raw>=r.start-.01&&raw<=r.end+.01);
      // Station centres on the double-track deck are a few metres off a
      // single OSM track. Convert back to route distance for the timetable.
      const d=run && i && i<line.stops.length-1?
        run.start+nearest(run.deck,run.ds,stop)*(run.end-run.start)/run.length:raw;
      return {key,d,underground:!run};
    });
    // One continuous out-and-back cycle. A terminus has one dwell and
    // changes direction under the canopy. This is an accelerated simulation.
    const calls=[],times=[];
    let clock=0;
    for(const sign of [1,-1]){
      const visits=sign===1?stations:[...stations].reverse();
      for(let i=0;i<visits.length-1;i++){
        const stop=visits[i],next=visits[i+1],wait=i?5:8;
        const seconds=Math.abs(next.d-stop.d)/28+7;
        times.push(clock);
        calls.push({stop,next,sign,time:clock,wait,seconds});
        clock+=wait+seconds;
      }
    }
    const count=Math.max(1,Math.round(clock/29)),headway=clock/count;
    return {line,runs,stations,calls,times,period:clock,count,headway,phase:index*3.7};
  });
}
export function trainAt(route,seconds){
  const local=((seconds%route.period)+route.period)%route.period;
  const call=route.calls[Math.max(0,upper(route.times,local)-1)];
  const {time,wait,stop,next,sign}=call;
  const elapsed=local-time-wait;
  const t=Math.max(0,elapsed),total=call.seconds;
  // Trapezoidal speed profile. The integral of velocity is the exact
  // stop-to-stop distance, with zero speed at both ends.
  const ramp=Math.min(7,total*.32),cruise=total-ramp;
  const ratio=(t<ramp?t*t/(2*ramp):t>cruise?cruise-(total-t)**2/(2*ramp):t-ramp/2)/cruise;
  const d=stop.d+(next.d-stop.d)*ratio;
  const run=route.runs.find(s=>d>=s.start-.001&&d<=s.end+.001);
  return {d,run,sign,at:elapsed<0?stop.key:null,next:next.key,remaining:elapsed<0?-elapsed:total-t};
}
export function deckDistance(run,d){
  return (d-run.start)*run.length/(run.end-run.start);
}
