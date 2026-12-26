// 只缓存界面文件和密文
const V='desk-gate-1'
const FILES=['./','./gate.mjs','./app.bin','./style.css','./manifest.webmanifest','./icons/icon.svg','./icons/icon-180.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('desk-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/vendor/'))return
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(e.request,x)))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))
})
