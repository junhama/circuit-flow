const CACHE_NAME='circuit-flow-v1';
const STATIC_ASSETS=['/','/index.html','/style.css','/script.js','/manifest.json'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(STATIC_ASSETS)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  e.respondWith(caches.match(e.request).then(resp=>resp||fetch(e.request).then(r=>{
    if(r&&r.status===200&&r.type==='basic'){
      const rc=r.clone();
      caches.open(CACHE_NAME).then(c=>c.put(e.request,rc));
    }
    return r;
  }).catch(()=>caches.match('/index.html'))));
});

self.addEventListener('push',e=>{
  const data=e.data?.json()||{};
  e.waitUntil(self.registration.showNotification(data.title||'Circuit Flow',{
    body:data.body||'新しいレベルが解放されました！',
    icon:'/icon-192x192.png',
    badge:'/icon-72x72.png'
  }));
});
