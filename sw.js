const cacheName='opa-shell-79c5bb598cc42936';
const paths=['/','/index.html','/manifest.webmanifest','/touch.png','/icon-192.png','/icon-512.png','/opa.css','/main.js','/stylist.js','/illustrations.js','/local.js','/account.js','/supabase.js','/public-config.js','/icons.js','/welcome.css','/welcome.js','/circle.js','/circle.css','/advisors.js','/advisors.css','/retouch.css','/retouch.js','/journal.js','/push.js','/updates.css'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(paths.map(path=>new Request(path,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('opa-shell-')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url);
 if(r.method!=='GET'||url.origin!==location.origin||!paths.includes(url.pathname))return;
 if(url.search&&r.mode!=='navigate')return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const saved=await cache.match(url.pathname);
  return saved||fetch(r);
 })());
});

// Le modèle se télécharge au premier détourage. Aucune image personnelle ne transite ici.
const localModel=['/retouch/ort.js','/retouch/ort-wasm-simd-threaded.wasm','/retouch/u2netp.onnx'];
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!localModel.includes(u.pathname)||u.search||r.headers.has('range'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const cached=await cache.match(u.pathname);
  if(cached)return cached;
  const response=await fetch(r);
  if(response.ok&&response.status===200&&response.type==='basic'){
   try{await cache.put(u.pathname,response.clone())}catch{}
  }
  return response;
 })());
});
self.addEventListener('push',event=>{
 let test=false;
 try{test=event.data?.json()?.tag==='opa-test'}catch{}
 event.waitUntil((async()=>{
  const tag=test?'opa-test':'opa-demain';
  await self.registration.showNotification('OPA!',{
   body:test?'Les rappels sont activés sur cet iPhone.':'Prépare ta tenue de demain.',
   tag,icon:'/icon-192.png',data:{tomorrow:!test}
  });
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const win of windows)if(new URL(win.url).origin===self.location.origin)win.postMessage({action:'opa-displayed',tag});
 })());
});
self.addEventListener('notificationclick',event=>{
 const tomorrow=event.notification.data?.tomorrow===true;
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const found=windows.find(c=>new URL(c.url).origin===self.location.origin&&['/','/index.html'].includes(new URL(c.url).pathname));
  if(found){await found.focus();if(tomorrow)found.postMessage({action:'opa-tomorrow'});return}
  return self.clients.openWindow(tomorrow?'/?view=home&day=tomorrow':'/?app=1');
 })());
});
