// Offline, deterministic checks of the same functions used in the browser.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {buildService,trainAt,sample,deckDistance,profile} from '../pixel-kolkata/dist/client/rail-service.js';
const read=key=>JSON.parse(readFileSync(new URL('../pixel-kolkata/dist/client/data/'+key+'.json',import.meta.url),'utf8'));
const net=read('network'),streets=read('streets'),crossings=read('crossings');
let portals=0,calls=0;
for(const route of buildService(net,streets.spans)){
  const {line,stations,runs}=route;
  for(const [i,stop] of stations.entries()){
    if(i)assert.ok(stations[i-1].d<stop.d);
    const s=net.stops[stop.key],matched=runs.find(run=>stop.d>=run.start-.01&&stop.d<=run.end+.01);
    assert.equal(!!matched,streets.stops.some(r=>r[0]===stop.key),s.name);
    if(!matched)continue;
    const [u,v,z]=sample(matched,deckDistance(matched,stop.d));
    const offset=Math.hypot((s.x+s.y)*Math.SQRT1_2-u,(s.y-s.x)*Math.SQRT1_2-2*v);
    assert.ok(offset<12,s.name+' station offset '+offset);
    assert.ok(Math.abs(z-(streets.surfaceSources[s.id]?1:12))<.01,s.name+' level '+z);
  }
  for(const run of runs){
    for(const [flag,d] of [[run.portalIn,0],[run.portalOut,run.length]])if(flag){
      assert.ok(Math.abs(profile(run,d)-1)<1e-6);
      portals++;
    }
    for(let i=1;i<run.ds.length;i++)assert.ok(run.ds[i]>run.ds[i-1]);
  }
  for(const call of route.calls){
    const {time,stop,next,sign,wait,seconds}=call;
    for(const elapsed of [.01,wait*.5,wait-.01]){
      const stopped=trainAt(route,time+elapsed);
      assert.equal(stopped.at,stop.key);
      assert.equal(stopped.d,stop.d);
      assert.equal(stopped.sign,sign);
    }
    let prev=stop.d;
    for(let dt=.1;dt<seconds;dt+=.1){
      const train=trainAt(route,time+wait+dt);
      assert.equal(train.at,null);
      assert.ok((train.d-prev)*sign>=-1e-5&&Math.abs(train.d-prev)<2.801);
      assert.equal(!!train.run,runs.some(r=>train.d>=r.start-.001&&train.d<=r.end+.001));
      prev=train.d;
    }
    assert.equal(trainAt(route,time+wait+seconds+.01).at,next.key);
    calls++;
  }
  assert.equal(trainAt(route,route.period).d,0);
  console.log(line.name,route.calls.length,'calls including return trip,',stations.filter(s=>s.underground).length,'underground');
}
assert.equal(calls,104);assert.equal(portals,6);
const roads=crossings.roads;
for(const [id,r] of Object.entries(roads)){
  assert.ok(/^w\d+$/.test(id)&&r.width>0&&r.lanes>0&&r.xy.length>=4&&r.xy.length%2===0);
  assert.ok(r.approach.every(x=>Number.isFinite(x)&&x>=0));
  assert.ok([-1,0,1].includes(r.dir));
}
assert.equal(new Set(crossings.places.map(p=>p[0])).size,crossings.places.length);
assert.ok(crossings.places.every(([id])=>roads[id]));
assert.ok(Object.keys(streets.roads).every(id=>roads[id]));
console.log(calls,'timed calls,',portals,'tunnel transitions,',Object.keys(roads).length,'road ways,',crossings.places.length,'crossing destinations');
