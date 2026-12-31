const retry=document.querySelector('#mapRetry');
retry.onclick=()=>location.reload();
import('./app.js').catch(error=>{
  console.error(error);
  document.querySelector('#loading').hidden=true;
  document.querySelector('#mapFailure').hidden=false;
  retry.focus();
});
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{
    if(e.data!=='cache-current')return;
    const paths=performance.getEntriesByType('resource').map(v=>new URL(v.name))
      .filter(u=>u.origin===location.origin&&!u.search&&/\.webp$|\.dat$/.test(u.pathname)).map(u=>u.pathname);
    navigator.serviceWorker.controller?.postMessage([...new Set(paths)]);
    // Workers fetch the geometry, so request their current set again under cache control.
    dispatchEvent(new Event('offline-cache-ready'));
  });
  // Do not compete with the first detailed tile set on a slow connection.
  const map=document.querySelector('#map');
  let scheduled=false;
  function register(){
    if(scheduled)return;
    scheduled=true;watch.disconnect();
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
  const watch=new MutationObserver(()=>{
    if(map.getAttribute('aria-busy')==='false'){
      watch.disconnect();
      setTimeout(register,3500);
    }
  });
  watch.observe(map,{attributes:true,attributeFilter:['aria-busy']});
  setTimeout(register,20000);
}
