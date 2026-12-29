/* Відкриває застосунок без інтернету. Після змін у файлах збільште номер версії. */
const V='simya-2',CORE=['./','cloud.js','config.js','firebase.js','manifest.webmanifest','icon-192.png','icon-180.png','pdf.min.js','pdf.worker.min.js','onest-cyrillic-400.woff2','onest-cyrillic-500.woff2','onest-cyrillic-700.woff2','onest-latin-400.woff2','onest-latin-500.woff2','onest-latin-700.woff2','pacifico-cyrillic.woff2','pacifico-latin.woff2'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('simya-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
  if(e.request.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(V);try{const r=await Promise.race([fetch(e.request),new Promise((_,no)=>setTimeout(no,4000))]);if(r.ok)c.put('./',r.clone());return r}catch(x){return(await c.match('./'))||fetch(e.request)}})());return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
