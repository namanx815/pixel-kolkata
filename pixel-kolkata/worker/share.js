// Accept only a fixed-size raster of palette indices. Generate the PNG here so
// untrusted image containers, scripts and metadata can never be served back.
const width=800,height=450;
const ascii=s=>new TextEncoder().encode(s);
const int=n=>new Uint8Array([n>>>24,n>>>16,n>>>8,n]);
const join=(...parts)=>{
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out;
};
function chunk(type,data){
  const payload=join(ascii(type),data);
  let crc=-1;
  for(const b of payload){
    crc^=b;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return join(int(data.length),payload,int(~crc));
}
async function png(pixels){
  const scan=new Uint8Array((width+1)*height);
  for(let y=0;y<height;y++)scan.set(pixels.subarray(y*width,(y+1)*width),y*(width+1)+1);
  const palette=new Uint8Array(768);
  for(let i=0;i<256;i++)palette.set([(i>>5)*255/7,((i>>2)&7)*255/7,(i&3)*85],i*3);
  const stream=new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'));
  const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
  return join(new Uint8Array([137,80,78,71,13,10,26,10]),
    chunk('IHDR',join(int(width),int(height),new Uint8Array([8,3,0,0,0]))),
    chunk('PLTE',palette),chunk('IDAT',compressed),chunk('IEND',new Uint8Array()));
}
function valid(value){
  if(!value||value.length>300||!/^[\d.]+,[\d.]+,[\d.]+(?:,[a-zA-Z0-9_.-]+)*$/.test(value))return false;
  const [lat,lon,z]=value.split(',').map(Number);
  return Math.abs(lat-22.56)*110740<=12001&&Math.abs(lon-88.38)*102840<=12001&&z>0&&z<=12;
}
export async function shareRoute(request,url,db,now){
  const state=url.searchParams.get('v'),base=url.origin;
  if(url.pathname==='/api/share'&&request.method==='POST'){
    if(!valid(state)||Number(request.headers.get('content-length'))!==width*height)return new Response(null,{status:400});
    const pixels=new Uint8Array(await request.arrayBuffer());
    if(pixels.length!==width*height)return new Response(null,{status:400});
    const id=crypto.randomUUID(),image=await png(pixels);
    await db.prepare('INSERT INTO map_previews(id,state,image,created) VALUES(?,?,?,?)').bind(id,state,image.buffer,now).run();
    return Response.json({path:'/api/view/'+id+'?v='+state},{status:201,headers:{'Cache-Control':'no-store'}});
  }
  const match=/^\/api\/(preview|view)\/([a-f0-9-]{36})$/.exec(url.pathname);
  if(!match||!['GET','HEAD'].includes(request.method))return new Response(null,{status:404});
  const [,kind,id]=match;
  const row=await db.prepare('SELECT state'+(kind==='preview'?',image':'')+' FROM map_previews WHERE id=? AND created>?').bind(id,now-30*86400000).first();
  const headers={'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=3600','Referrer-Policy':'no-referrer'};
  if(kind==='preview'){
    if(!row)return Response.redirect(base+'/previews/w325369042.webp',302);
    headers['Content-Type']='image/png';
    return new Response(request.method==='HEAD'?null:new Uint8Array(row.image),{headers});
  }
  const view=row?.state||state;
  if(!valid(view))return new Response('Invalid view',{status:400});
  const image=base+'/api/preview/'+id,href='/#'+view;
  headers['Content-Type']='text/html; charset=utf-8';
  const title=view.split(',').includes('bn')?'পিক্সেল কলকাতা':'Explore Pixel Kolkata';
  return new Response(request.method==='HEAD'?null:`<!doctype html><html><head><meta charset="utf-8">
    <title>${title}</title><meta property="og:type" content="website">
    <meta property="og:title" content="${title}"><meta property="og:image" content="${image}">
    <meta property="og:url" content="${base}/api/view/${id}?v=${view}">
    <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
    <meta name="twitter:image" content="${image}"><meta property="og:image:alt" content="Kolkata map at the shared location">
    <meta http-equiv="refresh" content="0;url=${href}"></head><body><a href="${href}">${title}</a></body></html>`,{headers});
}
