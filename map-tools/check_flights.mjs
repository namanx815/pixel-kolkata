// Use only synthetic observations. No hosted API or database is involved.
import assert from 'node:assert/strict';
import {observations,flightResponse} from '../pixel-kolkata/worker/flights.js';
import app from '../pixel-kolkata/worker/index.js';

const now=Date.now();
const plane={flight:' TEST12 ',hex:'aaaa01',lat:22.655,lon:88.451,alt_baro:1500,track:92,seen_pos:1.25};
const data={now,ac:[
  plane,{...plane,lat:22.691},
  {...plane,hex:'2',flight:'<tag>',lat:22.647,track:undefined,alt_baro:'ground'},
  {...plane,hex:'3',seen_pos:91},{...plane,hex:'4',seen_pos:null},
  {...plane,hex:'5',lat:null},{...plane,hex:'6',lon:81},
  {...plane,hex:'7',lat:24.12,flight:'OVER',alt_baro:33100},
]};
const {tracks}=observations(data,now);
assert.equal(tracks.length,3);
assert.equal(tracks[0].callsign,'TEST12');
assert.equal(tracks[0].observed,now-1250);
assert.equal(tracks[1].callsign,'');
assert.equal(tracks[1].track,null);
assert.equal(tracks[1].ground,true);
assert.equal(tracks[2].callsign,'OVER');
assert.ok(tracks.every(t=>!('hex' in t)));
assert.deepEqual(observations({...data,now:now/1000},now).tracks,tracks);
assert.deepEqual(observations({now,ac:[]},now).tracks,[]);
for(const invalid of [null,{now},{now:now-91000,ac:[]},{now:now+40000,ac:[]}]){
  assert.throws(()=>observations(invalid,now));
}
const post=await app.fetch(new Request('http://localhost/api/flights',{method:'POST'}),{});
assert.equal(post.status,405);
let calls=0;
const source=async (url,options)=>{
  calls++;
  assert.equal(url,'https://api.adsb.lol/v2/point/22.6547/88.4467/100');
  assert.deepEqual(options.headers,{accept:'application/json'});
  return Response.json(data);
};
const results=await Promise.all([flightResponse({},source),flightResponse({},source)]);
assert.equal(calls,1);
for(const res of results){
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual((await res.json()).tracks,tracks);
}
const attempt=await flightResponse({},source);
assert.equal(calls,1);
assert.ok((await attempt.json()).retry>0);
for(const status of [429,503]){
  const test=await import('../pixel-kolkata/worker/flights.js?test='+status);
  let attempts=0;
  const failed=()=>{attempts++;return new Response('',{status,headers:{'Retry-After':'675'}})};
  for(let t=0;t<2;t++){
    const res=await test.flightResponse({},failed);
    assert.equal(res.status,status);
    const body=await res.json();
    assert.ok(body.retry>=(status===429?673:58));
    assert.equal(body.tracks,undefined);
  }
  assert.equal(attempts,1);
}
console.log('PASS  Flight positions, expiry, anonymous fields, duplicate suppression, method, cache and backoff');
