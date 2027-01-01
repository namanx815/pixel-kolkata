// Loopback-only preview. Use the real flight endpoint without a hosted checkout,
// production community database, analytics posts or other provider requests.
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import app from '../pixel-kolkata/dist/server/index.js';

const root=await realpath(fileURLToPath(new URL('../pixel-kolkata/dist/client/',import.meta.url)));
const port=Number(process.argv[2]||8795);
const host='127.0.0.1:'+port;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css',
  '.json':'application/json','.geojson':'application/geo+json','.woff2':'font/woff2','.webp':'image/webp',
  '.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    if(req.headers.host!==host||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-dest']!=='document'){
      res.writeHead(403);res.end();return;
    }
    const url=new URL(req.url,'http://'+host);
    if(url.pathname==='/api/flights'&&req.method==='GET'){
      const result=await app.fetch(new Request('http://'+host+'/api/flights'),{});
      res.writeHead(result.status,Object.fromEntries(result.headers));
      res.end(await result.text());return;
    }
    if(url.pathname.startsWith('/api/')){
      res.writeHead(503,{'Content-Type':'application/json'});
      res.end(JSON.stringify({error:'Disabled in local preview'}));return;
    }
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
    const file=await realpath(resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname))));
    if(!file.startsWith(root+sep))throw Error('Outside client');
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream',
      'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(404);res.end()}
});
server.listen(port,'127.0.0.1',()=>console.log('http://'+host+'/#kolkata-airport'));
