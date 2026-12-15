const cacheName='opa-shell-56b4536f97fb7673';
const paths=['/','/index.html','/manifest.webmanifest','/touch.png','/icon-192.png','/icon-512.png','/opa.css','/main.js','/stylist.js','/illustrations.js','/local.js','/account.js','/supabase.js','/public-config.js','/icons.js','/welcome.css','/welcome.js','/advisors.js','/advisors.css','/retouch.css','/retouch.js','/journal.js','/push.js','/updates.css'];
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
// La date du rappel survit à minuit, même si l'app était fermée.
function localDay(offset){
 const d=new Date();
 d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function reminderDay(value){
 if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)){
  const date=new Date(value+'T12:00:00Z');
  if(Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value)return value;
 }
 return localDay(1);
}
self.addEventListener('push',event=>{
 let data;
 try{data=event.data?.json()}catch{}
 const test=data?.tag==='opa-test';
 event.waitUntil((async()=>{
  const tag=test?'opa-test':'opa-demain';
  const targetDay=reminderDay(data?.targetDay);
  const title=targetDay===localDay(1)?'Ta nouvelle tenue de demain':targetDay===localDay(0)?'Ta nouvelle tenue du jour':'Ta nouvelle tenue';
  await self.registration.showNotification(test?'OPA!':title,{
   body:test?'Les rappels sont activés sur cet iPhone.':'Découvre les pièces et le conseil du soir.',
   tag,icon:'/icon-192.png',data:test?{tomorrow:false}:{tomorrow:true,targetDay}
  });
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const win of windows)if(new URL(win.url).origin===self.location.origin)win.postMessage({action:'opa-displayed',tag});
 })());
});
self.addEventListener('notificationclick',event=>{
 const tomorrow=event.notification.data?.tomorrow===true;
 const targetDay=reminderDay(event.notification.data?.targetDay);
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const found=windows.find(c=>new URL(c.url).origin===self.location.origin&&['/','/index.html'].includes(new URL(c.url).pathname));
  if(found){await found.focus();if(tomorrow)found.postMessage({action:'opa-tomorrow',targetDay});return}
  return self.clients.openWindow(tomorrow?'/?view=home&day=tomorrow&targetDay='+targetDay:'/?app=1');
 })());
});
