const cacheName='opa-shell-a53ace45e182f1af';
// Publisher pins the whole bundle. A cache can only become active after all
// its entries match one release, even across a delayed CDN roll-out.
const integrity={"/":"sha256-K4ttYXnfP4faotkWeBZQuaY3zggWvOAneeHbghNLp6I=","/account.js":"sha256-bG7OYAGvy08MWhvUu/hWBeaFIpyHNndVCRWqeFm7J9s=","/advisors.css":"sha256-8g3wl98xw7oRT4yhCISilRw9i96BKoWLFj2qD8je5rw=","/advisors.js":"sha256-E59al58AsHrGHyduPo6Ww8srT99xnJ/KIjWLkjRq+VY=","/agenda-reader.js":"sha256-T0sC1xHhQvsmCiHkPMCtnyXjt9oXuPUehF0lXOYyyuM=","/align.js":"sha256-HUO9UOTVCzhNI/b3i+klK/02Xr0dMJtcLLMA3/x6Ycg=","/archive.js":"sha256-tlzIU21eukoAYsTPepNHSco4Mp0Nwxp+pmV4XeyaLD8=","/arrangement.js":"sha256-Q7OVvVUkTa4JNkYsV8++84+/XN1wcM+5APlTGFNJO04=","/assistant.js":"sha256-MfbbRsPd8uzpYJq7sf9PKIfRss38+d/j2n/qv5QhCB0=","/auto-fitting.js":"sha256-BBe4bXxI3HJI841e1jIxssJscpI5KkU79GA0hUwKaEk=","/catalogue.js":"sha256-VZSxakeNHguMKeTRTi5jq7Kl87l/UuxctvJl91sDODs=","/chat-catalog.js":"sha256-5798iLAKbt4ydFHCs7wx4uC7XFUQYtbR/UFpC7BXoss=","/chat-link.js":"sha256-bSAduGjT5SIZq7wR5qFRHI9BE8RCo4/72fImt01KsGw=","/chat-packet.js":"sha256-5RAfu0WIvuivIn5+oiO47OtcvBX4kRS1G+fmekKJ3VE=","/chat.css":"sha256-H+iEaOdlFZxNLvSTOcBq7uQEO5OMgmhCq+YmC8roA2o=","/circle.css":"sha256-svV1qUBz8lfQbBuCvgqyA43JqTyyVaC2GlAkzfYH8lc=","/circle.js":"sha256-kYFoeNmyBMhZJpuq8Gkp+6Ti1uhVmsgHFQoWX9/nKSM=","/collection.css":"sha256-Z+QMe+qC6Kppc6nLb/XvgwnssAekTKjnEQN6ftPtvCA=","/dismiss.css":"sha256-oRgiv3yS18viNH9oyxJoLxQgBTtlLiXkD8ipCfP3utk=","/dismiss.js":"sha256-2Zdr4OuGvxpXPdCjOz8gk4zABQU1hOufVDbhJHcSzhk=","/film-worker.js":"sha256-YSDvajt811qXzBtDCnZWsXDjQ/lfKr/rQyuNHlbRMEE=","/fitting.css":"sha256-0kJLlshaA5U5sZg8e6EswoxfMSMvI77Bjk+FR+D4/jM=","/fitting.js":"sha256-t6tVzoLcKtjAwr5Z1eC86fsOw5LldGlDxWtLt7ogU9M=","/ical-license.txt":"sha256-HyVuytGSiAUQ6ErWBHTqt1iSGHhLmlC8fO7jTCuR8dU=","/ical.min.js":"sha256-ZkPyBjQkHcBA4CwvEOPEjPm82ksxgPQyGj0Fo6g9/lI=","/icon-192.png":"sha256-NRdC3oCS2BpqcDS1n5xoWbRBrWs1Ct4MQAxg0t5mC1g=","/icon-512.png":"sha256-TXL1TotVmHeTxH4Ku+uG5MInDHZo+VCsW9hbvUVjFo8=","/icons.js":"sha256-Jt/TFL4JmtCTWcfwxDMF8nEl3Ajcg5yagxubhhom93Y=","/illustrations.js":"sha256-cvVRo1n0Pea+EEpUULd1Ek41BoA15mYmX4Rd3FoqVmo=","/import-check.js":"sha256-LH9swOFjWGEl0FzbUv13dd5tYn7RxByCCZWPyVM1CWc=","/index.html":"sha256-K4ttYXnfP4faotkWeBZQuaY3zggWvOAneeHbghNLp6I=","/inference.js":"sha256-ncrmN6dRZCHdyHRNClmJgxTTKM71Nqz0pR1V11uphC4=","/intelligence.js":"sha256-RoKjtBrcfx1DZRco5czUWCXdmQmDb9Fy/9mSuUgtu9k=","/journal.js":"sha256-9EUlKB3AZE8oAzvbVVkUmm19xLOvZh969+rDEuk0b2M=","/jsqr-license.txt":"sha256-xllut76FgcGL5zbIRvuRc7aezPbvlMUTWJPsVr2Sugg=","/jsqr.js":"sha256-Q5vmHKztxDqFHkW6R0jaEkN5BfiNrdFLbxNQVHc0lI4=","/landmarks-worker.js":"sha256-TLL9asqCH62JvMyJ9n5ApqgGLSyZ0yEUIde01YLo8QQ=","/landmarks.js":"sha256-mV/iZBEONDgzlilZ/keEG5hXKUfdbRY/1ts5laczvwY=","/lifecycle.js":"sha256-nbe7KkCYl3hYlb8sIw9r3UD2JvZ7Gl7a8TnvmfuwIb0=","/local.js":"sha256-1BexpUWuoIproOyWhbrD3a6/Wl6s3tfpTY8NaYyKSzQ=","/main.js":"sha256-OG98FaO5U+4AE2fl3DSCsoVnIA6QUGa03vpcleqZoKM=","/manifest.webmanifest":"sha256-7fD8Cs28FnlLSXIy5WrypCCcFccVt5knqNn1Uoxi3Cc=","/opa.css":"sha256-GhfKVpJO1kBfPWJdtH2c2cmBOuozX08oRS3lhCCYFoo=","/opening.js":"sha256-Qb/CByTRdCApV2Vl98tm4FLHZpKICbiU4Tp6aqgIems=","/orbit-capture.js":"sha256-IFicRYMw7ZCy2Sj3UhmpgK7f4KwTS4ICp20WONru/NM=","/organize.js":"sha256-Hs7GZcyT8Bt80UdlctY+zybWZY45wrhMU65b4lULvlE=","/photos.js":"sha256-sudEwToQqgGjTHNldcfcOQ0ee554OnV6SZe4A/ogZBo=","/piece-tools.js":"sha256-vLVay/R0ADsLgsmbC6AMRZf2gQPsjcHApVdcpDy6qIA=","/preview-worker.js":"sha256-rTLeUB14e7+JY+XPnAOYModEE4u4uYtAVmJOpsido8k=","/privacy.js":"sha256-AOY5md7qvoTg96ak2QN16k1W6Runx4QfI2Zus30bKs8=","/programme.js":"sha256-h9aiQEQTELaQKJA9jsTVta5onFvmvDFm6H5bABIKDkg=","/public-config.js":"sha256-wdFOEKHF13mg/XHbwwjvNA38UzevZvItSA9FBFXe1Jg=","/push.js":"sha256-3Kd8DkzxE69d0M8XtijIpWT89YfCHekoqlEYoAPe70Q=","/qrcode.js":"sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=","/read-code.js":"sha256-/Fn2xpc0FNjxkaIYl1yStRicOoIO6K7MwC6bFP7rQtk=","/reader/ffmpeg-9.1.tar.xz":"sha256-Gk05SuY9GQpSbNBS60QVwVa1xeLfN++rQafeC4/eJDM=","/reader/film.wasm":"sha256-tMGIRzWp/VUai9/Qr3H8fGHU+/A4gmlLLN0LYNywL2Q=","/reader/fra.traineddata.gz":"sha256-1hETlnKzdSxwl+Zx5KHZIJ39N/KusIHvZIf7ozUeklU=","/reader/pdf.esm.js":"sha256-OohAKILPo+fnLCybUUn1Lw+IuvHFtiqhGkGr28IHJEA=","/reader/pdf.worker.esm.js":"sha256-HmTIJA5Uc17FkTs3rNUTR0d5nLjGuzd3xwrbwBIy0qo=","/reader/tesseract-core-lstm.wasm.js":"sha256-7vX4svjiDhUGgLIK2uxKYLq6/uOtvoqUWDyB/uRuhoA=","/reader/tesseract.min.js":"sha256-AAwn2c0N72Vfd7NscqOJwKsTeTqjHLTXqrVtCcCvvH4=","/reader/worker.min.js":"sha256-V2t99+M5PhN+UYSTV8mttT/nrBu2m/oGzz1hUg8YLG0=","/receipt-lines.js":"sha256-zbbJm5ly+bDkX19zHaHZJS9jA8YDtn68mFtkkEAjvrQ=","/receipt-reader.js":"sha256-cuo/7UhgXOUkAnrmBtigal4zMvovbPX4QQj90nhYtDM=","/receipts.css":"sha256-yW/pcV2a98iLW73P06gyfIzk6TU9YGi3nIkmkhier3I=","/receipts.js":"sha256-UkBeeK5Pv/X9b1qxMEFB06TxOCy/8fo6ri8oPE33B/0=","/relecture.js":"sha256-gb7EuEBe5pFl7+LJA3FroQ4T0o6o74US0dS8LpZPKmw=","/retouch.css":"sha256-d9rITMMoakp+98KNmFOAT4VvpCINptkR9G1EIXCJq1g=","/retouch.js":"sha256-1wrGjlTe8gjb24D2B74JK9WVnONxU5MLFNGDo/i4S6E=","/retouch/ort-wasm-simd-threaded.wasm":"sha256-S4hMIDsPpI0Fe+MzLGVRP/hao8W93WlGrMD6t+zaAB0=","/retouch/ort.js":"sha256-Ub1xaBdXZzJKsKz8/EypSglqOCbj66yczE8ZXrhl+N0=","/retouch/tinyclip-5b2301fc.onnx":"sha256-WyMB/C9XrdxaadFXYuyeXnzyBKhoQZ0yF2xzfLGYSTI=","/retouch/u2netp.onnx":"sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=","/retouch/vocabulary.js":"sha256-IobZH/9VB3eI6o65pXU5Z5yRI+2wgjzrWVwb/jhvR44=","/retouch/yunet-ebafce4e.onnx":"sha256-66/OTjwRjWVUY0vlwnqzM7TAR6mow/rx18+TEBwi8PA=","/scan-panel.js":"sha256-CU6y0SNraz6y/cg9cvA2bC79w9OM+UBpIWFPuAyco3k=","/scan-queue.js":"sha256-R3jog20N37ko22a4kJzrnO+JxmIV8NFEID+7TBRJi2A=","/scan.css":"sha256-laSvb4o79+eMnNOkKzwUzzLYZMbgT45qZCY7QStq41U=","/selection.js":"sha256-p1lg+4UTiCzbsVbDnP21D9oH/J3ByjSdygSTzhFCSO0=","/sharing.js":"sha256-MHiGxFnRyllSD//VlssCqy1LGEfHz+8Tml20x7TCotc=","/silhouettes.js":"sha256-NskpddVr/6L7jPXxCPViitTKaPdvhgEJ+BxgalG6nqU=","/site-tools.js":"sha256-iT7GrSYUAGVslK5dICphlDoxQOWnNz56CRQIB7xah4U=","/studio-client.js":"sha256-v6fFe2zHnK9nEJxvYUuAc6/lPStuxFvaNYYhHOYwBe8=","/studio-lock.js":"sha256-gN3VxTsR4ikUIZ+ruSoMH1P6AQlzauDesOj8/MGEqzc=","/stylist.js":"sha256-UPzZEytAjrTUkzlXMn8Bgdihm1s5p+U5fwCM73NBNiQ=","/supabase.js":"sha256-StASbKX9uEGBAnIrnhgVzs/H3JjDKBTznpYcRDfht68=","/touch.png":"sha256-bfet01q4hwMB+PieeUerlECJW12xOkkW2naLaYPcgSk=","/turntable.js":"sha256-sKEBPcypGDJf0tzpHQ0r5soZ64t3F6FEXFmL29e2YKU=","/updates.css":"sha256-qVhC1cxTiB9o6sgz1mWwhNnTbYcn/OenAzHQyYy/1xY=","/vault.js":"sha256-c5LMD8Esrz6C58b2F9BwZMPB3UvqsqmId9FqNpLIErw=","/vision-worker.js":"sha256-Wo5kS+l4lK2Er/L0Hv0Od/aOYZKGF8jgOHoAH05NldA=","/vision.js":"sha256-499XED/zHzwXvmalKSAgimb/7NNrgpQJb2hH4uhDQmY=","/volume-shape.js":"sha256-JSKMoBd8cUIFBpo1LlvEHcph9KMM1PlOKZ1eWYx9r6U=","/volume-worker.js":"sha256-EcRerrR6SI8ARIlzur4HAPJ4ZVdmBuWYVIyVP8BXaB8=","/volume.js":"sha256-8V/8nUedMTUtkjJ3l3vmQm7FSUNwYOJTeIaWOMJtio4=","/wardrobe-talk.js":"sha256-ox6WC7Nfu02Pzq5K1j2o8lEHv1KSnyhqbuLmks6azV8=","/wear-stats.css":"sha256-sheY8N9Om6vx95H8cSEl3B5NqY/zuL4UQCrlOr2cYdQ=","/wear-stats.js":"sha256-0TGdaXQEJ0HQvoOK96Nnho153/hxuRSR/sii7TIchcM=","/weather.js":"sha256-Hlxhd5sX4N5KQn21JGX8Y8rfFbQrBiB91FxVBGbTdgY=","/welcome.css":"sha256-ACnnNhV6AV12nBjqpx872Mz5D5+hg5+9+D6khX6cPDY=","/welcome.js":"sha256-NoKY/sZAEwEuqPj2211b0AAzw/tg/BS6HRKxiUbWUis="};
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
