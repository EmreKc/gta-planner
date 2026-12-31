/* Network first, so opening the app picks up the newest version; the saved copy is used offline. */
const CACHE='gta-planner';
const FILES=['./','index.html','gta-planner.html','manifest.json','css/style.css','js/data.js','js/engine.js','js/lang/tr.js','js/lang/en.js','js/ui.js','js/app.js','js/pwa.js','icon.png','icon-192.png','icon-512.png'];

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin) return;
  e.respondWith(fresh(r));
});

// shortcut: no timeout, so a connection that hangs delays opening; add one if that happens in practice.
async function fresh(r){
  const c=await caches.open(CACHE);
  try{
    const res=await fetch(r.url,{cache:'no-cache'}); // skip the browser's own cache of the old version
    if(res.ok){await c.put(r.url,res.clone()).catch(()=>{});return res;}
    return await c.match(r.url,{ignoreSearch:true})||res;
  }catch(err){
    const saved=await c.match(r.url,{ignoreSearch:true});
    if(saved) return saved;
    throw err;
  }
}
