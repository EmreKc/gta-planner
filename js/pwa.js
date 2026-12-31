/* Offline support and the "add as app" button. */
if('serviceWorker' in navigator&&location.protocol!=='file:') navigator.serviceWorker.register('sw.js').catch(()=>{});

{
  const btn=$('#install'),ua=navigator.userAgent||'';
  const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  const macSafari=!ios&&/Macintosh.*Version\/.*Safari/.test(ua);
  const installed=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone;
  let ask=null;
  // Safari has no install prompt, so its button explains the steps instead.
  if(!installed&&(ios||macSafari)&&location.protocol!=='file:') btn.hidden=false;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;btn.hidden=false;});
  addEventListener('appinstalled',()=>btn.hidden=true);
  btn.addEventListener('click',()=>{
    if(ask){ask.prompt();ask=null;btn.hidden=true;}
    else toast(ios?TX.ui.installIos:TX.ui.installMac);
  });
}
