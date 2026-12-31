const paths = {
  plane:'M21 3Q19 1 16 4l-4 5L3 7 1 9l8 4-3 4-3-.4-1 1.5 4 1.8 1.9 3 1.4-1-.4-3 4-3 4 7 2-2-2-9 4-5q2-2 0-4Z',
  flag:'M5 21V4q4-2 7 0t7 0v10q-4 2-7 0t-7 0',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  cloud:'M7 18a5 5 0 1 1 .6-10A6.5 6.5 0 0 1 20 10a4 4 0 0 1-1 8Z',
  moon:'M21 14a9 9 0 1 1-11-11 9 9 0 0 0 11 11Z',
  rain:'M6 15a5 5 0 0 1 1-10 6 6 0 0 1 11 3 4 4 0 0 1 1 7M9 14l-2 5m7-5-3 7m7-5-2 5',
  cube:'M12 2 2.5 7.2v10L12 22l9.5-5V7.2ZM3 7l9 5 9-5M12 12v10',
  car:'M4 10l2.5-6h11l2.5 6M3 10h18v8H3ZM5 18v2m14-2v2M6 14h2m8 0h2',
  heart:'M12 21 3.5 12.4C-2 5.6 6.5-.8 12 6 17.5-.8 26 5.6 20.5 12.4Z',
  search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  places:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  tag:'M3 3h9l10 10-9 9L3 12zM8.5 8.5h.1',
  metro:'M5 15V6q0-4 7-4t7 4v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M9 18l-3 4m9-4 3 4M9 14.5h.1M15 14.5h.1M12 6v5',
  share:'M8.5 10.8l7-4.2M8.5 13.2l7 4.2M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  more:'M5 12h.1M12 12h.1M19 12h.1',
  close:'M5 5l14 14M19 5L5 19',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5M4 15v5h5',
  fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M3 15v6h6M7 12l5-3 5 3-5 3z',
  locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',
  left:'M15 6l-6 6 6 6', right:'M9 6l6 6-6 6',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',
  language:'M2 5h12M8 2v3m4 0C11 11 7 15 3 17m2-9q2 4 6 6m1 7 5-12 5 12m-8-4h6',
  check:'M4 12l5 5L20 6'
};
export const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='more'?3.6:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
document.querySelectorAll('i[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

const ctx = document.querySelector('#taxi').getContext('2d');
const colors = {k:'#101927',w:'#fff5cc',y:'#ffca2b',s:'#df8418',b:'#5dabc4',r:'#ed5b37',d:'#323a4e'};
const pixelTaxi=[
  '...............kkkkk..................',
  '...............kyyyk..................',
  '..........kkkkkkkkkkkkkkkk............',
  '.........kyyyyyyyyyyyyyyyyk...........',
  '........kyykkkkkkkykkkkkkyyk..........',
  '.......kyykwbbbbbkydwbbbbkyyk.........',
  '......kyykwbbbbbbkydwwbbbbkyyk........',
  '.....kyykwbbbbbbbkydwwwbbbbkyyk.......',
  '..kkkyyykkkkkkkkkyykkkkkkkkkyykkkkk...',
  '.kyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyk..',
  'kyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyk.',
  'krsyyyyssyyyyyyyyyssyyyyyyyyyyyyyywwk.',
  'krsdddddddddddddddddddddddddddddddwwk.',
  'ksyyyykkkkkyyyyyyyyyyyyyyykkkkkyyyyyk.',
  'kyyyykkkkkkkyyyyyyyyyyyyykkkkkkkyyyyyk',
  'kssskkkwwwkkkssssssssssskkkwwwkkkssssk',
  'kwwwkkwdddwkkwwwwwwwwwwwkkwdddwkkwwwk.',
  '.kkkkkwdddwkkkkkkkkkkkkkkkwdddwkkkkk..',
  '.....kkwwwkk.............kkwwwkk......',
  '......kkkkk...............kkkkk.......'
];
pixelTaxi.forEach((row,y)=>[...row].forEach((c,x)=>{
  if(colors[c]){ctx.fillStyle=colors[c];ctx.fillRect(x,y+2,1,1);}
}));
const favicon=document.createElement('link');
favicon.rel='icon';
favicon.href=ctx.canvas.toDataURL();
document.head.append(favicon);
