/* Відкриває планер без інтернету. Після змін у списках файлів збільште номер версії.
   Застосунок simya/ має власний service worker, тому тут його запити не чіпаємо. */
const V='planner-1',PAGE='index.html',CORE=[PAGE,'manifest.webmanifest','icon-192.png','icon-180.png'];
// та сама версія, що й FB_URL в index.html
const FB='https://www.gstatic.com/firebasejs/11.0.2/',FB_FILES=['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(f=>FB+f);
const abs=u=>new URL(u,registration.scope).href,OWN=new Set(CORE.map(abs));
addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(V);
  await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));
  await Promise.allSettled(FB_FILES.map(u=>c.add(u)));// не завантажилось зараз — збережеться при першому використанні
  await skipWaiting();
})()));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('planner-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// сторінка: спершу свіжа з мережі, а якщо мережі немає чи вона повільна — збережена
async function page(req){
  const c=await caches.open(V);
  try{
    const r=await Promise.race([fetch(req),new Promise((_,no)=>setTimeout(no,4000))]);
    if(r.ok)await c.put(abs(PAGE),r.clone());
    return r;
  }catch(x){return(await c.match(abs(PAGE)))||fetch(req)}
}
async function cached(req){
  const c=await caches.open(V),hit=await c.match(req.url);
  if(hit)return hit;
  const r=await fetch(req);
  if(r.ok)await c.put(req.url,r.clone());
  return r;
}
addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),url=u.origin+u.pathname;
  if(e.request.mode==='navigate'){if(url===registration.scope||url===abs(PAGE))e.respondWith(page(e.request));return}
  if(OWN.has(url)||FB_FILES.includes(url))e.respondWith(cached(e.request));
});
