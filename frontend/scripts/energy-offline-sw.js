const cacheName='hebron-energy-task-v14';
const paths=['/district/shared.css','/district/shell.js','/water-field.html','/water-field.js','/water-delivery.js','/store.js','/nm-site.js','/paper.css','/navigation.css','/energy-task.html','/energy-sync.js','/energy-task.js','/energy-follow.js'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(paths.map(p=>new Request(p,{cache:'reload'})));await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url);
  if(event.request.method!=='GET'||u.origin!==self.location.origin||!paths.includes(u.pathname))return;
  event.respondWith((async()=>{const cached=await (await caches.open(cacheName)).match(u.pathname);return cached||fetch(event.request)})());
});
