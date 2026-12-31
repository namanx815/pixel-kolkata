// Local D1 adapter backed by a Python in-memory SQLite connection. No network or shared data.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import app from '../pixel-kolkata/dist/server/index.js';
import {roadPoint,prune} from '../pixel-kolkata/worker/trust.js';
import {inflateSync} from 'node:zlib';
const py=spawn('python',['-u','-c',`
import sqlite3,sys,json,pathlib,base64
c=sqlite3.connect(':memory:')
c.execute('PRAGMA foreign_keys=ON')
c.row_factory=sqlite3.Row
for p in sorted(pathlib.Path('pixel-kolkata/drizzle').glob('*.sql')):c.executescript(p.read_text(encoding='utf8'))
for line in sys.stdin:
    try:
        sql,values=json.loads(line)
        args=[base64.b64decode(v['b64']) if isinstance(v,dict) else v for v in values]
        cursor=c.execute(sql,args)
        rows=[dict(r) for r in cursor]
        print(json.dumps(dict(results=rows,meta=dict(changes=cursor.rowcount)),default=lambda x:list(x)))
    except Exception as e:print(json.dumps(dict(error=str(e))))
`],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:py.stdout})[Symbol.asyncIterator]();
const db={
  prepare(sql){
    const statement={
      values:[],bind(...values){this.values=values;return this},
      async run(){
        const vals=this.values.map(v=>v instanceof ArrayBuffer?{b64:Buffer.from(v).toString('base64')}:v);
        py.stdin.write(JSON.stringify([sql,vals])+'\n');
        const result=JSON.parse((await lines.next()).value);
        if(result.error)throw Error(result.error);return result;
      },
      all(){return this.run()},async first(){return (await this.run()).results[0]||null}
    };return statement;
  },
  async batch(stmts){const out=[];for(const s of stmts)out.push(await s.run());return out}
};
const users=Array.from({length:10},randomUUID.bind(null,{}));
async function call(path,user=0,method='GET',data){
  const headers={'Content-Type':'application/json'};
  if(users[user])headers['X-Pixel-Visitor']=users[user];
  if(data instanceof Uint8Array)headers['Content-Length']=String(data.length);
  const req=new Request('https://example.test/api/'+path,{method,headers,body:data instanceof Uint8Array?data:JSON.stringify(data)});
  return app.fetch(req,{DB:db});
}
try{
  const traffic=async()=>await (await call('traffic')).json();
  let x=0,y=0;
  for(;x<500&&!await roadPoint(x,y);x+=10){}
  assert(x<500);const report={x,y,condition:'Slow traffic'};
  assert.equal((await call('traffic',-1,'POST',report)).status,401);
  assert.equal((await call('traffic',0,'POST',{...report,x:22000})).status,400);
  let off=-11000;
  while(off<0&&await roadPoint(off,-11500))off+=20;
  assert.equal((await call('traffic',0,'POST',{...report,x:off,y:-11500})).status,400);
  for(const i of [0,1,2]){
    assert.equal((await call('traffic',i,'POST',report)).status,201);
    assert.equal((await traffic()).items.length,i<2?0:1);
  }
  assert.equal((await traffic()).items[0].votes,3);
  await call('traffic',0,'DELETE');assert.equal((await traffic()).items.length,0);
  assert.equal((await call('traffic',0,'POST',report)).status,201);
  assert.equal((await call('traffic',0,'POST',report)).status,429);
  for(const i of [3,4,5])await call('traffic',i,'POST',{...report,condition:'Standstill'});
  assert.equal((await traffic()).items.length,0);
  console.log('Road geofence, guest access, majority, three-report threshold, withdrawal and rate cap passed');
  const post={x,y,id:randomUUID(),place:'Park',message:'A rainy day'};
  for(const msg of ['me@example.org','call ৯৮৭৬৫৪৩২১০','@personal','www.example.org']){
    assert.equal((await call('memories',0,'POST',{...post,message:msg})).status,400);
  }
  assert.equal((await call('memories',0,'POST',post)).status,201);
  const stories=async()=>await (await call('memories',1)).json();
  assert.equal((await stories()).items.length,1);
  await call('memories',1,'DELETE',post);assert.equal((await stories()).items.length,1);
  await call('memories/report',1,'POST',{id:post.id});assert.equal((await stories()).items.length,0);
  const mine=(await (await call('memories',0)).json()).items;
  assert(mine[0].flagged&&mine[0].mine&&!mine[0].message.includes(post.message));
  await call('memories',0,'DELETE',post);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM memory_flags').first()).n,0);
  console.log('Memory filtering, ownership and moderation passed');
  const state='22.560001,88.380004,1.3000,howrah-bridge,metro,line-Blue,bn,wx-night';
  const pixels=Uint8Array.from({length:360000},(_,i)=>i%256);
  assert.equal((await call('share?v=oops',0,'POST',pixels)).status,400);
  const share=await call('share?v='+state,0,'POST',pixels);assert.equal(share.status,201);
  const path=(await share.json()).path.slice(5);
  const html=await (await call(path,-1)).text();
  assert(html.includes('/#'+state)&&html.includes('property="og:image"')&&html.includes('name="twitter:image"'));
  const image=await call(path.split('?')[0].replace('view/','preview/'),-1);
  assert.equal(image.headers.get('content-type'),'image/png');
  const bytes=Buffer.from(await image.arrayBuffer()),idx=bytes.indexOf('IDAT');
  const dec=inflateSync(bytes.subarray(idx+4,idx+4+bytes.readUInt32BE(idx-4)));
  assert.equal(dec.length,801*450);assert.equal(dec[449*801+800],pixels.at(-1));
  await prune(db,Date.now()+31*86400000);
  assert((await (await call(path,-1)).text()).includes('/#'+state));
  assert.equal((await traffic()).items.length,0);
  console.log('PNG pixels, public share metadata, persistent deep links and expiration passed');
}finally{py.stdin.end();py.kill()}
