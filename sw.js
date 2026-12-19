const cacheName='opa-shell-252d064261e95c1b';
// Publisher pins the whole bundle. A cache can only become active after all
// its entries match one release, even across a delayed CDN roll-out.
const integrity={"/":"sha256-ZGO6UtMkk0b27zGhn+Khosgj1nZrCF83350i0/JQ0dw=","/account.js":"sha256-OL683r+y7RpefsyQxO9UoJXtPY1QvbevDmXbfFr4Av4=","/advisors.css":"sha256-8g3wl98xw7oRT4yhCISilRw9i96BKoWLFj2qD8je5rw=","/advisors.js":"sha256-d/368934WQl3NRE5YpkSPPtzw2PIPKhunxa19kEzllM=","/agenda-reader.js":"sha256-6G3yhR9LT/O0sfD9f9HCvsArsL38N/LbzNR2DEqoE6s=","/align.js":"sha256-3cIZ1ECXlCeYoEExhdCv/taJV2qRgq5A2Sq8YhFn5hk=","/archive.js":"sha256-x+Mj980lWF+VPSwYM9FR1tF7rEz56Pj7p9AdoF8reR0=","/arrangement.js":"sha256-GoRKBvQC6KWAfBtoH76ytr3Rcw1TFPAQbKMMIg0WHQ0=","/assistant.js":"sha256-PmdmHHgDtE9Ij8rQyptQHFQnAS2+wYQCI+rQIq7QUAQ=","/auto-fitting.js":"sha256-V2WfIEoqPU4lPzUomTQS9b/IDOWkLTFIRXwVhg2IEiQ=","/catalogue.js":"sha256-pSWaZyTJJJLWNrD1gdBTFbBsBm+SttuIkU/UThyzX3w=","/chat-catalog.js":"sha256-spLa4J0srzg+eQYK4edyyvxxF2uDFNZ4h4sk7bRlRSs=","/chat-link.js":"sha256-kY83ZldEoQCHfqMeuWlvEwxDBJ8ySaJd9I/J7kj4dTI=","/chat-packet.js":"sha256-0XreJgDa22SAziqGgIvzBvH8MBoZ/78fHPS0c1+N3TI=","/chat.css":"sha256-H+iEaOdlFZxNLvSTOcBq7uQEO5OMgmhCq+YmC8roA2o=","/circle.css":"sha256-svV1qUBz8lfQbBuCvgqyA43JqTyyVaC2GlAkzfYH8lc=","/circle.js":"sha256-zRLmpQixbmzkrAd7Kom4Dx2Q9XXTbEDKuP+XdsIa+2A=","/collection.css":"sha256-Z+QMe+qC6Kppc6nLb/XvgwnssAekTKjnEQN6ftPtvCA=","/dismiss.css":"sha256-oRgiv3yS18viNH9oyxJoLxQgBTtlLiXkD8ipCfP3utk=","/dismiss.js":"sha256-2Zdr4OuGvxpXPdCjOz8gk4zABQU1hOufVDbhJHcSzhk=","/film-worker.js":"sha256-YSDvajt811qXzBtDCnZWsXDjQ/lfKr/rQyuNHlbRMEE=","/fitting.css":"sha256-0kJLlshaA5U5sZg8e6EswoxfMSMvI77Bjk+FR+D4/jM=","/fitting.js":"sha256-k437m19r3PefPbhR5xJrI9fK/3QzVSM2yaiip97rMJU=","/ical-license.txt":"sha256-HyVuytGSiAUQ6ErWBHTqt1iSGHhLmlC8fO7jTCuR8dU=","/ical.min.js":"sha256-ZkPyBjQkHcBA4CwvEOPEjPm82ksxgPQyGj0Fo6g9/lI=","/icon-192.png":"sha256-NRdC3oCS2BpqcDS1n5xoWbRBrWs1Ct4MQAxg0t5mC1g=","/icon-512.png":"sha256-TXL1TotVmHeTxH4Ku+uG5MInDHZo+VCsW9hbvUVjFo8=","/icons.js":"sha256-Jt/TFL4JmtCTWcfwxDMF8nEl3Ajcg5yagxubhhom93Y=","/illustrations.js":"sha256-cvVRo1n0Pea+EEpUULd1Ek41BoA15mYmX4Rd3FoqVmo=","/import-check.js":"sha256-/IaRKr6gcuDHlA2qWpkAu1dxKQTn4uEvm4380xUcsrw=","/index.html":"sha256-ZGO6UtMkk0b27zGhn+Khosgj1nZrCF83350i0/JQ0dw=","/inference.js":"sha256-ncrmN6dRZCHdyHRNClmJgxTTKM71Nqz0pR1V11uphC4=","/intelligence.js":"sha256-0dOnBs7Ududt1YOT5D3nXyDt54fNxJU31coRyGqPgic=","/journal.js":"sha256-Qks61W5NzaBh9HXiygqCzROT3uiidzI50L5VuXiUkUM=","/jsqr-license.txt":"sha256-xllut76FgcGL5zbIRvuRc7aezPbvlMUTWJPsVr2Sugg=","/jsqr.js":"sha256-Q5vmHKztxDqFHkW6R0jaEkN5BfiNrdFLbxNQVHc0lI4=","/landmarks-worker.js":"sha256-r6M4ojPt7Eny8qSDrIcyTsmpXUICACh3TJZBUBfsDxM=","/landmarks.js":"sha256-mV/iZBEONDgzlilZ/keEG5hXKUfdbRY/1ts5laczvwY=","/lifecycle.js":"sha256-nbe7KkCYl3hYlb8sIw9r3UD2JvZ7Gl7a8TnvmfuwIb0=","/local.js":"sha256-RnSxgUDU17zfwXnSZbGlAomLVZliz1X5XFs9cN6+OxE=","/main.js":"sha256-w84xwxAgakP7/g8sg8m/C/BhSBAJL4r24iOlH7Hb3WU=","/manifest.webmanifest":"sha256-7fD8Cs28FnlLSXIy5WrypCCcFccVt5knqNn1Uoxi3Cc=","/opa.css":"sha256-GhfKVpJO1kBfPWJdtH2c2cmBOuozX08oRS3lhCCYFoo=","/opening.js":"sha256-4XP8I1WF8MIV1ygwRQYURGYScg3P720vNQmC2UpRA68=","/orbit-capture.js":"sha256-sUPOpwFV6P6yu3hJM6wD3Di+JTPi0mpxkdO8a3fW8yo=","/organize.js":"sha256-nnzwKoFH03G4dr/uJ9yNiQ1omkNh3PV4i1/GJLm+69k=","/photos.js":"sha256-0Ug/iXnuLKFQjX86cpUZIi7yqZLDJw09E8Fy42s9wLk=","/piece-tools.js":"sha256-fp3df1WbdQVeJmKTc5usPmPmVBiC1xq/aPH1djkpNYk=","/preview-worker.js":"sha256-rTLeUB14e7+JY+XPnAOYModEE4u4uYtAVmJOpsido8k=","/privacy.js":"sha256-Ik9y/my6y9UPaqSgjwGt/fCS69XGO7kV8t5lf+GSzx4=","/programme.js":"sha256-y2yFKOVWpHSS0gHpn2LIwW68ArAr29ukvVUs0+ebISo=","/public-config.js":"sha256-wdFOEKHF13mg/XHbwwjvNA38UzevZvItSA9FBFXe1Jg=","/push.js":"sha256-JXm0EXbjKTddRJVXDgnhqNX6JuW7jIzkjvO5CRLYQ6k=","/qrcode.js":"sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=","/read-code.js":"sha256-uoDzZk0iE9PesYkEmhzEF1F1XJ1dKfVpbDIcNPU0wIw=","/reader/ffmpeg-9.1.tar.xz":"sha256-Gk05SuY9GQpSbNBS60QVwVa1xeLfN++rQafeC4/eJDM=","/reader/film.wasm":"sha256-tMGIRzWp/VUai9/Qr3H8fGHU+/A4gmlLLN0LYNywL2Q=","/reader/fra.traineddata.gz":"sha256-1hETlnKzdSxwl+Zx5KHZIJ39N/KusIHvZIf7ozUeklU=","/reader/pdf.esm.js":"sha256-OohAKILPo+fnLCybUUn1Lw+IuvHFtiqhGkGr28IHJEA=","/reader/pdf.worker.esm.js":"sha256-HmTIJA5Uc17FkTs3rNUTR0d5nLjGuzd3xwrbwBIy0qo=","/reader/tesseract-core-lstm.wasm.js":"sha256-7vX4svjiDhUGgLIK2uxKYLq6/uOtvoqUWDyB/uRuhoA=","/reader/tesseract.min.js":"sha256-AAwn2c0N72Vfd7NscqOJwKsTeTqjHLTXqrVtCcCvvH4=","/reader/worker.min.js":"sha256-V2t99+M5PhN+UYSTV8mttT/nrBu2m/oGzz1hUg8YLG0=","/receipt-lines.js":"sha256-Jt9f5tihfBilxJaGaMkid0eiXcUewn5qkhz0CYsl5EU=","/receipt-reader.js":"sha256-oNlQzakK9xIJMwlf6EnKTNrITZkOA7+tR1VE+sNvwF0=","/receipts.css":"sha256-yW/pcV2a98iLW73P06gyfIzk6TU9YGi3nIkmkhier3I=","/receipts.js":"sha256-GQskG6sSvDe35dMb4Z2pIRNNPnRutbKxKQSAOsNa1Ng=","/relecture.js":"sha256-faak2UvJMSkuet23Mxxw+ZAJuHZCM4ndWWaWDL3mBUo=","/retouch.css":"sha256-d9rITMMoakp+98KNmFOAT4VvpCINptkR9G1EIXCJq1g=","/retouch.js":"sha256-wO+RBNLuEItmzH4BxUmSToN0dMZRQTB9YyBZ13wU6zM=","/retouch/ort-wasm-simd-threaded.wasm":"sha256-S4hMIDsPpI0Fe+MzLGVRP/hao8W93WlGrMD6t+zaAB0=","/retouch/ort.js":"sha256-Ub1xaBdXZzJKsKz8/EypSglqOCbj66yczE8ZXrhl+N0=","/retouch/tinyclip-5b2301fc.onnx":"sha256-WyMB/C9XrdxaadFXYuyeXnzyBKhoQZ0yF2xzfLGYSTI=","/retouch/u2netp.onnx":"sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=","/retouch/vocabulary.js":"sha256-IobZH/9VB3eI6o65pXU5Z5yRI+2wgjzrWVwb/jhvR44=","/retouch/yunet-ebafce4e.onnx":"sha256-66/OTjwRjWVUY0vlwnqzM7TAR6mow/rx18+TEBwi8PA=","/scan-panel.js":"sha256-G+7FJuN5GYkonHBt48AJuoU/Bl0n/FY1Juy9C05XdVc=","/scan-queue.js":"sha256-iQ4yuEjd0kSxXJz5T+jMnEFrhkciGWX6Mt21SzcugNg=","/scan.css":"sha256-laSvb4o79+eMnNOkKzwUzzLYZMbgT45qZCY7QStq41U=","/selection.js":"sha256-nAHnIr7Eis5wwcDFcY2WzI7npjB7plWY29JHOfpd2oU=","/sharing.js":"sha256-HOMe6inEOPP/gzdlKiwo/o3HHpBg34UZF/UFy+YabeQ=","/silhouettes.js":"sha256-NskpddVr/6L7jPXxCPViitTKaPdvhgEJ+BxgalG6nqU=","/site-tools.js":"sha256-0RCReSap2vssEhitfOUFKWxHQe4YEHGzIHvOpkpei3Q=","/studio-client.js":"sha256-I3RDBXI1vmzBVY9TJ2qSMBYQUWaFj+SxOJLfvnTG/io=","/studio-lock.js":"sha256-gN3VxTsR4ikUIZ+ruSoMH1P6AQlzauDesOj8/MGEqzc=","/stylist.js":"sha256-UPzZEytAjrTUkzlXMn8Bgdihm1s5p+U5fwCM73NBNiQ=","/supabase.js":"sha256-StASbKX9uEGBAnIrnhgVzs/H3JjDKBTznpYcRDfht68=","/touch.png":"sha256-bfet01q4hwMB+PieeUerlECJW12xOkkW2naLaYPcgSk=","/turntable.js":"sha256-iT3IFyYpyt+4prFZBnMZsPBA0avnsgauNeGrCFu+u6E=","/updates.css":"sha256-qVhC1cxTiB9o6sgz1mWwhNnTbYcn/OenAzHQyYy/1xY=","/vault.js":"sha256-51D0jDo7zaLt1BKFMyZrUfAkzVWsC8Ht8Hd2s3eNAco=","/vision-worker.js":"sha256-7cGix0WgCc6u+7wjLcE+xhvPFD0eHaMEgtSHELB6zaM=","/vision.js":"sha256-dFtJEMuZo7yRik4lG2WmAevTTI83IZV5rYitv2WEnAo=","/volume-shape.js":"sha256-JSKMoBd8cUIFBpo1LlvEHcph9KMM1PlOKZ1eWYx9r6U=","/volume-worker.js":"sha256-6Reu4/gumv8XcJ1Cd3SGfi+LoUj61A+i1PKuYspPe6I=","/volume.js":"sha256-1EoxV8phoxhgp6FCeI947qX1K7NJtDnAgu20In2QJ14=","/wardrobe-talk.js":"sha256-RJobxMa258WAQc2HSAsxhxyYsoUPrJGUd2mHRaoru1M=","/wear-stats.css":"sha256-sheY8N9Om6vx95H8cSEl3B5NqY/zuL4UQCrlOr2cYdQ=","/wear-stats.js":"sha256-X5NZwzeE3iNeRcIcMHmix4yDQ8WXe+hcXSBDbjtjM1M=","/weather.js":"sha256-1Zap0vRqUCRngZsd1bDUwi3w6IRd5T1WdrbUVpyF2tY=","/welcome.css":"sha256-ACnnNhV6AV12nBjqpx872Mz5D5+hg5+9+D6khX6cPDY=","/welcome.js":"sha256-3ZfSAI9673kQsGZ8aW/E8MLObqVid7oq2/Tbl5BG/Tk="};
const paths=['/','/index.html','/manifest.webmanifest','/touch.png','/icon-192.png','/icon-512.png','/opa.css','/main.js','/vault.js','/preview-worker.js','/chat-packet.js','/chat-catalog.js','/organize.js','/chat-link.js','/catalogue.js','/studio-lock.js','/studio-client.js','/chat.css','/archive.js','/import-check.js','/selection.js','/lifecycle.js','/stylist.js','/illustrations.js','/local.js','/account.js','/supabase.js','/public-config.js','/icons.js','/welcome.css','/welcome.js','/advisors.js','/advisors.css','/retouch.css','/retouch.js','/journal.js','/push.js','/updates.css','/circle.css','/circle.js','/sharing.js','/qrcode.js','/relecture.js','/photos.js','/vision-worker.js','/inference.js','/landmarks-worker.js','/landmarks.js','/align.js','/vision.js','/assistant.js','/film-worker.js','/silhouettes.js','/orbit-capture.js','/volume.js','/volume-shape.js','/volume-worker.js','/receipt-lines.js','/receipt-reader.js','/receipts.js','/receipts.css','/site-tools.js','/privacy.js','/opening.js','/weather.js','/jsqr.js','/jsqr-license.txt','/read-code.js','/programme.js','/agenda-reader.js','/ical.min.js','/ical-license.txt','/arrangement.js','/collection.css','/fitting.css','/fitting.js','/turntable.js','/piece-tools.js','/intelligence.js','/wardrobe-talk.js','/wear-stats.js','/wear-stats.css','/auto-fitting.js','/scan-panel.js','/scan-queue.js','/scan.css','/dismiss.js','/dismiss.css'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 try{
  await cache.addAll(paths.map(path=>{
   const address=new URL(path,self.location.origin);
   if(integrity[path])address.searchParams.set('opa',cacheName.slice(10));
   return new Request(address,{cache:'reload',credentials:'omit',redirect:'error',integrity:integrity[path]||''});
  }));
 }catch(e){
  await caches.delete(cacheName);throw e;
 }
 if(!self.registration.active)await self.skipWaiting();
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='opa-activate'&&event.source?.url&&new URL(event.source.url).origin===self.location.origin)event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('opa-shell-')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url);
 if(r.method!=='GET'||url.origin!==location.origin||!paths.includes(url.pathname))return;
 // Preserve non-application query strings and version every code import.
 const pinned=url.search==='?opa='+cacheName.slice(10);
 if(url.search&&r.mode!=='navigate'&&!pinned)return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const saved=await cache.match(pinned?r:url.pathname,{ignoreSearch:!pinned});
  if(saved)return saved;
  if(pinned&&integrity[url.pathname])return fetch(new Request(r,{integrity:integrity[url.pathname],redirect:'error'}));
  return fetch(r);
 })());
});

// Le modèle se télécharge au premier détourage. Aucune image personnelle ne transite ici.
const modelCache='opa-cutout-u2netp-309c8469';
// The language and PDF engines are opt-in. They are not part of installation.
// The cache key changes with the binary set, independently of the shell.
const receiptCache='opa-reader-d613a81e6eef000576';
const localReader=["/reader/fra.traineddata.gz","/reader/pdf.esm.js","/reader/pdf.worker.esm.js","/reader/tesseract-core-lstm.wasm.js","/reader/tesseract.min.js","/reader/worker.min.js"];
const localMovie=['/reader/film.wasm'];
const localVision=['/retouch/tinyclip-5b2301fc.onnx','/retouch/vocabulary.js'];
const alignment='/retouch/yunet-ebafce4e.onnx';
const localModel=['/retouch/ort.js','/retouch/ort-wasm-simd-threaded.wasm','/retouch/u2netp.onnx'];
// Optional public assets only. Keep the same digest even on a CDN retry.
// A fetch with integrity can surface a 503 as a network error.
async function fetchAsset(request,path){
 const opts={integrity:integrity[path]||'',credentials:'omit',redirect:'error'};
 let first;
 try{
  first=await fetch(new Request(request,opts));
  if(![502,503,504].includes(first.status)||!navigator.onLine)return first;
 }catch(error){
  if(!navigator.onLine||request.signal.aborted||error.name!=='TypeError')throw error;
 }
 await new Promise(resolve=>setTimeout(resolve,450));
 if(first&&(!navigator.onLine||request.signal.aborted))return first;
 if(first?.body)first.body.cancel().catch(()=>{});
 return fetch(new Request(request,{...opts,cache:'reload'}));
}
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!(u.pathname===alignment||localVision.includes(u.pathname)||localMovie.includes(u.pathname)||localModel.includes(u.pathname)||localReader.includes(u.pathname))||u.search||r.headers.has('range'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(u.pathname===alignment?'opa-align-ebafce4e':localVision.includes(u.pathname)?'opa-recognition-5b2301fc-2286d91f':localMovie.includes(u.pathname)?'opa-film-b4c1884735a9':localReader.includes(u.pathname)?receiptCache:modelCache);
  const cached=await cache.match(u.pathname);
  if(cached)return cached;
  const response=await fetchAsset(r,u.pathname);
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
// This is a local observation only. The service never receives a read receipt.
// Two fixed keys, overwritten on every delivery. Never save the endpoint,
// payload, account, journal or time zone. A cache failure cannot break push.
async function rememberDelivery(tag,at){
 try{
  const sub=await self.registration.pushManager.getSubscription();
  if(!sub?.endpoint)return;
  const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sub.endpoint));
  const id=[...new Uint8Array(raw)].map(b=>b.toString(16).padStart(2,'0')).join('');
  const cache=await caches.open('opa-reception-v1');
  const file=new URL('/.opa/'+tag,self.location.origin);
  await cache.put(file.href,new Response(JSON.stringify({at,id})));
 }catch{}
}
self.addEventListener('push',event=>{
 let data;
 try{data=event.data?.json()}catch{}
 const test=data?.tag==='opa-test',scan=data?.tag==='opa-scan';
 event.waitUntil((async()=>{
  const tag=scan?'opa-scan':test?'opa-test':'opa-demain';
  const targetDay=reminderDay(data?.targetDay);
  const title=targetDay===localDay(1)?'Ta nouvelle tenue de demain':targetDay===localDay(0)?'Ta nouvelle tenue du jour':'Ta nouvelle tenue';
  await self.registration.showNotification(scan?'Scans terminés':test?'OPA!':title,{
   body:scan?'Retrouve tes photos dans le dressing.':test?'Les rappels sont activés sur cet appareil.':'Découvre les pièces et le conseil du soir.',
   tag,icon:'/icon-192.png',data:scan?{scans:true}:test?{tomorrow:false}:{tomorrow:true,targetDay}
  });
  const receivedAt=Date.now();
  await rememberDelivery(tag,receivedAt);
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const win of windows)if(new URL(win.url).origin===self.location.origin)win.postMessage({action:'opa-displayed',tag,receivedAt});
 })());
});
self.addEventListener('notificationclick',event=>{
 const scan=event.notification.data?.scans===true;
 const tomorrow=event.notification.data?.tomorrow===true;
 const targetDay=reminderDay(event.notification.data?.targetDay);
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const found=windows.find(c=>new URL(c.url).origin===self.location.origin&&['/','/index.html'].includes(new URL(c.url).pathname));
  if(found){await found.focus();if(scan)found.postMessage({action:'opa-scans'});else if(tomorrow)found.postMessage({action:'opa-tomorrow',targetDay});return}
  return self.clients.openWindow(scan?'/?view=scans':tomorrow?'/?view=home&day=tomorrow&targetDay='+targetDay:'/?app=1');
 })());
});
