import {ring,network} from './area.js';

let grid;
export async function roadPoint(x,y){
  if(![x,y].every(v=>Number.isInteger(v)&&v>=-12000&&v<12000))return false;
  let inside=false;
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  }
  if(!inside)return false;
  grid??=new Response(new Blob([Uint8Array.from(atob(network),c=>c.charCodeAt(0))]).stream()
    .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(b=>new Uint8Array(b));
  const n=Math.floor((y+12000)/20)*1200+Math.floor((x+12000)/20);
  return !!((await grid)[n>>3]&(128>>(n%8)));
}

// Enforce the cap in the write itself so simultaneous requests cannot race.
// Withdrawing a report or deleting a post never clears the counter.
export async function allowed(db,actor,scope,max,now,ms=600000){
  const bucket=Math.floor(now/ms)*ms;
  const row=await db.prepare(`INSERT INTO submission_limits(actor,scope,window,hits) VALUES(?,?,?,1)
    ON CONFLICT(actor,scope) DO UPDATE SET
    window=excluded.window, hits=CASE WHEN submission_limits.window=excluded.window THEN hits+1 ELSE 1 END
    WHERE submission_limits.window<excluded.window OR hits<?`).bind(actor,scope,bucket,max).run();
  return !!row.meta.changes;
}
export async function summaries(db,author,since){
  // One active vote per author. Do not return authors or lone reports to other visitors.
  const {results}=await db.prepare(`SELECT condition, CAST((x+12000)/90 AS INTEGER) AS gx,
    CAST((y+12000)/90 AS INTEGER) AS gy, COUNT(*) AS votes, ROUND(AVG(x)) AS x, ROUND(AVG(y)) AS y,
    MAX(created) AS created FROM traffic WHERE created>? GROUP BY gx,gy,condition
    ORDER BY votes DESC,created DESC LIMIT 1500`).bind(since).all();
  const groups=new Map();
  for(const entry of results){
    const key=entry.gx+'/'+entry.gy;
    const g=groups.get(key)||{best:entry,total:0};g.total+=entry.votes;groups.set(key,g);
  }
  const items=[];
  for(const {best,total} of groups.values()){
    if(best.votes>=3&&best.votes>total/2){
      const {condition,x,y,created,votes}=best;
      items.push({condition,x,y,created,votes});
    }
  }
  const own=!!author&&!!await db.prepare('SELECT 1 AS active FROM traffic WHERE author=? AND created>?').bind(author,since).first();
  return {items:items.slice(0,200),own,canPost:!!author};
}

const contacts=/[\w.+-]+@[\w.-]+\.[\p{L}]{2,}|(?:https?:\/\/|www\.)\S+|(?:^|\s)@[\w.]+|\+?(?:[\d০-৯][\s().-]*){7,}|\b(?:call|whatsapp|contact)\s+me\b|\b(?:flat|house|apartment)\s*(?:no\.?|#)?\s*[\d০-৯]/iu;
export function personal(text){return contacts.test(text.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,''))}
export function cleanPost(row){
  if(row.flagged)return {...row,place:'Hidden pending review',message:'This memory is hidden. You may delete it.'};
  const privateText=personal(row.place+' '+row.message);
  return privateText?{...row,place:'Hidden for privacy',message:'Contact details removed.'}:row;
}
export async function prune(db,now){
  await db.batch([
    db.prepare('DELETE FROM traffic WHERE created<=?').bind(now-1800000),
    db.prepare('DELETE FROM submission_limits WHERE window<?').bind(now-86400000),
    db.prepare('DELETE FROM feedback WHERE created<=?').bind(now-90*86400000),
    db.prepare('DELETE FROM map_previews WHERE created<=?').bind(now-30*86400000)
  ]);
}
