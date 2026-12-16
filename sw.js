const cacheName='opa-shell-f34b5b92dde65d15';
// Publisher pins the whole bundle. A cache can only become active after all
// its entries match one release, even across a delayed CDN roll-out.
const integrity={"/":"sha256-f4pmN67KJWZUvDILKQResQ03uoBaLnagqLN/nQNYnjY=","/account.js":"sha256-SU1ZsQM8cCVdMwNeuVueV1cxCOj8I+AVH+rq2orG28Y=","/advisors.css":"sha256-dIK5Xxxc1R9k90LIa6LbilwJWnsCueELZMwvGXJxThc=","/advisors.js":"sha256-OXhruZzsMPILQZ/xaAaO2WDzlm3IzXAExrnxyGCnhRU=","/agenda-reader.js":"sha256-F2w80hH+kDAC8Isry4gos6OrPMqYeVZyTyJ8fdji0+I=","/archive.js":"sha256-TicHJ0jKZo/VZTfDgOqTAv1yy9aePCbWPWAQbFC4nFo=","/arrangement.js":"sha256-nNBNveGXT+SXh0OASKlqkzWi4TixjAWC60fXtGlICJc=","/assistant.js":"sha256-B+u3+g2mK6CGNH4fLXJczmKv1dfmHvQKFkgVKx7h8ds=","/circle.css":"sha256-huu7oyfhRzqGwbA+GavozmBdONXZ6OrhjaZE32xhwfo=","/circle.js":"sha256-n0BkW4H/EUdFG534JPjagsu5Ouz2WinXBRP3Blf6SxQ=","/collection.css":"sha256-JQpXD18c3/MwtDw/AliVKR0/TEo/gQJxxwjaCzTB7AA=","/film-worker.js":"sha256-YSDvajt811qXzBtDCnZWsXDjQ/lfKr/rQyuNHlbRMEE=","/fitting.css":"sha256-+bEN9kTzJokmGuVNzb+EcsRoUId45b8c1lLVr/YdJQs=","/fitting.js":"sha256-fSNCnlPV6UtdfjvuGDWFCkf1uK05PhYPEvZrzHsozhA=","/ical-license.txt":"sha256-HyVuytGSiAUQ6ErWBHTqt1iSGHhLmlC8fO7jTCuR8dU=","/ical.min.js":"sha256-ZkPyBjQkHcBA4CwvEOPEjPm82ksxgPQyGj0Fo6g9/lI=","/icon-192.png":"sha256-NRdC3oCS2BpqcDS1n5xoWbRBrWs1Ct4MQAxg0t5mC1g=","/icon-512.png":"sha256-TXL1TotVmHeTxH4Ku+uG5MInDHZo+VCsW9hbvUVjFo8=","/icons.js":"sha256-Ed+MMPQObZ3ducNf0jXblVXTsNgtq0TjGKykooxSv6U=","/illustrations.js":"sha256-cvVRo1n0Pea+EEpUULd1Ek41BoA15mYmX4Rd3FoqVmo=","/index.html":"sha256-f4pmN67KJWZUvDILKQResQ03uoBaLnagqLN/nQNYnjY=","/intelligence.js":"sha256-fuRX5JMPlxXLfNNn/mLHCpg2KPLpX9Ff/8zk79FJxak=","/journal.js":"sha256-1gbti2R3OHyQicrzpC4CmRaDqPVds+VrrU2nAqkZgqA=","/jsqr-license.txt":"sha256-xllut76FgcGL5zbIRvuRc7aezPbvlMUTWJPsVr2Sugg=","/jsqr.js":"sha256-Q5vmHKztxDqFHkW6R0jaEkN5BfiNrdFLbxNQVHc0lI4=","/lifecycle.js":"sha256-a5n6MTKu+VfoyRpa392UcsGQoPxkZeO4zzEiDEX0qJI=","/local.js":"sha256-IvLtH/bu8Ro7uxv0e/gEvii9/UkmT01F7XKv3wlho4M=","/main.js":"sha256-sYc/uNinrmlhbI4caIRNb/kvXB96t66dYNuZZHu7gR8=","/manifest.webmanifest":"sha256-7fD8Cs28FnlLSXIy5WrypCCcFccVt5knqNn1Uoxi3Cc=","/opa.css":"sha256-pXj3mYA8VwivFKIVyDysta8fVoqzjat57mpPR8BilXU=","/opening.js":"sha256-EUeLoV3pdrpWzAXVldnBPkAqg4vZds6hAd51NORjx6E=","/orbit-capture.js":"sha256-EXVd7c3x7V3bvEUupO9JUHVOIdYmhlOhI07vS4xEGfM=","/piece-tools.js":"sha256-lwJU/b0ytB7enrQVIgne93TJeSNaMcBN/2lFDa5/rUo=","/privacy.js":"sha256-fpkQ6WPYg1ztPfL9USSX2E52sJ5Sae6CjH8ci1MJWW0=","/programme.js":"sha256-M0mSrtl3XvMew4CRBRO4ecKMwz2fStzgTVJgfdNB5vg=","/public-config.js":"sha256-wdFOEKHF13mg/XHbwwjvNA38UzevZvItSA9FBFXe1Jg=","/push.js":"sha256-Cej5ntfiXmTT0PgUybfRVir9u/nc8yvaIjqajC4FbYs=","/qrcode.js":"sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=","/read-code.js":"sha256-e01yI+JUEd0xAaYnZ8ryLvH4yU+94t8qrFcrQDOC8+A=","/reader/ffmpeg-9.1.tar.xz":"sha256-Gk05SuY9GQpSbNBS60QVwVa1xeLfN++rQafeC4/eJDM=","/reader/film.wasm":"sha256-tMGIRzWp/VUai9/Qr3H8fGHU+/A4gmlLLN0LYNywL2Q=","/reader/fra.traineddata.gz":"sha256-1hETlnKzdSxwl+Zx5KHZIJ39N/KusIHvZIf7ozUeklU=","/reader/pdf.esm.js":"sha256-OohAKILPo+fnLCybUUn1Lw+IuvHFtiqhGkGr28IHJEA=","/reader/pdf.worker.esm.js":"sha256-HmTIJA5Uc17FkTs3rNUTR0d5nLjGuzd3xwrbwBIy0qo=","/reader/tesseract-core-lstm.wasm.js":"sha256-7vX4svjiDhUGgLIK2uxKYLq6/uOtvoqUWDyB/uRuhoA=","/reader/tesseract.min.js":"sha256-AAwn2c0N72Vfd7NscqOJwKsTeTqjHLTXqrVtCcCvvH4=","/reader/worker.min.js":"sha256-V2t99+M5PhN+UYSTV8mttT/nrBu2m/oGzz1hUg8YLG0=","/receipt-lines.js":"sha256-xsTTBbOg6O0ULnyQMOrqpO0oV4nINXQc8YA06q+zSog=","/receipt-reader.js":"sha256-VRehLpgAYFYodSA75QMJ3BtDl9rEP24iNgDdf+pWwOU=","/receipts.css":"sha256-2qu0SWv0XN92Od3cjH1gC4ePwKAhLJj/vMy/gwdrJhA=","/receipts.js":"sha256-/4g+DuxQUI+eIvzXClZl3F2Emnue13VayZ25WdCA66U=","/retouch.css":"sha256-d9rITMMoakp+98KNmFOAT4VvpCINptkR9G1EIXCJq1g=","/retouch.js":"sha256-dmDI5aJir5A89ZSiDvcR4/Vjbag/tPmRXllfOrIg5gE=","/retouch/ort-wasm-simd-threaded.wasm":"sha256-S4hMIDsPpI0Fe+MzLGVRP/hao8W93WlGrMD6t+zaAB0=","/retouch/ort.js":"sha256-Ub1xaBdXZzJKsKz8/EypSglqOCbj66yczE8ZXrhl+N0=","/retouch/tinyclip-5b2301fc.onnx":"sha256-WyMB/C9XrdxaadFXYuyeXnzyBKhoQZ0yF2xzfLGYSTI=","/retouch/u2netp.onnx":"sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=","/retouch/vocabulary.js":"sha256-IobZH/9VB3eI6o65pXU5Z5yRI+2wgjzrWVwb/jhvR44=","/selection.js":"sha256-7LS+qcGz8mi8AZj5G+y7mF1fSluAoF8OgvY1DRYYRBQ=","/sharing.js":"sha256-UwDvjTzNBNm3Lz+OI/+27b8Q5784mJtMkL79QUSMFM0=","/silhouettes.js":"sha256-W1qbG3Hx7gqrLixqBEx2Ubot88cLRqvz0lo84WVHxP4=","/site-tools.js":"sha256-m7sTCZpZJv4bUlRr46vRtbxTgcwd8qTUCLRTi/1wWrQ=","/stylist.js":"sha256-fY6QIVplgfvx8th6jLYqvdvORzjkhPlmyCKYlmrZP2c=","/supabase.js":"sha256-StASbKX9uEGBAnIrnhgVzs/H3JjDKBTznpYcRDfht68=","/touch.png":"sha256-bfet01q4hwMB+PieeUerlECJW12xOkkW2naLaYPcgSk=","/turntable.js":"sha256-STWsmejPSzw+qp0IF5Ut+K0Avn/EfCFFT5OnRPXz0ZU=","/updates.css":"sha256-Tip8N3IJRxfv6KN6aRYKIS7G4sHcG825/a5zWW0nLE8=","/vault.js":"sha256-6SzSw6+b05H+cYgu/L3KU68UTGdjBMZ2pgzLq0h7gZw=","/vision-worker.js":"sha256-oOnoubs7IDjQkPsMjvZNEsle9w2MIYVfdhdUMm/klnU=","/vision.js":"sha256-BweKinM77iO0pM3Im/moh/fzLHKK/igx8b95A9wSPok=","/volume-shape.js":"sha256-JSKMoBd8cUIFBpo1LlvEHcph9KMM1PlOKZ1eWYx9r6U=","/volume-worker.js":"sha256-w7RDxWubC9HiatsLSq8etXes91vNL1SBhwwNog7vC1g=","/volume.js":"sha256-z4nUcjSxp7Sy3BZ8oLfjpkX7emruEoOHZ4cMEDqvzNM=","/wardrobe-talk.js":"sha256-LSbSrVH3zqCx7cwR1SW7ulmlgHEo/kgBaN/zi/Z6Fv8=","/weather.js":"sha256-1z1CP1+cojLDAZ7k8FssXZppZ60sxamzjnTu2guecMI=","/welcome.css":"sha256-U98E30t682SveuATIrzOINIQPXwoWEUi1CBYd2a7lXQ=","/welcome.js":"sha256-TKI7OwolINSAXPFs7hkcLxvkgtAbAA1Qyk3O0S0/r3Y="};
const paths=['/','/index.html','/manifest.webmanifest','/touch.png','/icon-192.png','/icon-512.png','/opa.css','/main.js','/vault.js','/archive.js','/selection.js','/lifecycle.js','/stylist.js','/illustrations.js','/local.js','/account.js','/supabase.js','/public-config.js','/icons.js','/welcome.css','/welcome.js','/advisors.js','/advisors.css','/retouch.css','/retouch.js','/journal.js','/push.js','/updates.css','/circle.css','/circle.js','/sharing.js','/qrcode.js','/vision-worker.js','/vision.js','/assistant.js','/film-worker.js','/silhouettes.js','/orbit-capture.js','/volume.js','/volume-shape.js','/volume-worker.js','/receipt-lines.js','/receipt-reader.js','/receipts.js','/receipts.css','/site-tools.js','/privacy.js','/opening.js','/weather.js','/jsqr.js','/jsqr-license.txt','/read-code.js','/programme.js','/agenda-reader.js','/ical.min.js','/ical-license.txt','/arrangement.js','/collection.css','/fitting.css','/fitting.js','/turntable.js','/piece-tools.js','/intelligence.js','/wardrobe-talk.js'];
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
 if(url.search&&r.mode!=='navigate')return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const saved=await cache.match(url.pathname,{ignoreSearch:true});
  return saved||fetch(r);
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
const localModel=['/retouch/ort.js','/retouch/ort-wasm-simd-threaded.wasm','/retouch/u2netp.onnx'];
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!(localVision.includes(u.pathname)||localMovie.includes(u.pathname)||localModel.includes(u.pathname)||localReader.includes(u.pathname))||u.search||r.headers.has('range'))return;
 event.respondWith((async()=>{
  const cache=await caches.open(localVision.includes(u.pathname)?'opa-recognition-5b2301fc-2286d91f':localMovie.includes(u.pathname)?'opa-film-b4c1884735a9':localReader.includes(u.pathname)?receiptCache:modelCache);
  const cached=await cache.match(u.pathname);
  if(cached)return cached;
  const response=await fetch(new Request(r,{integrity:integrity[u.pathname]||'',credentials:'omit',redirect:'error'}));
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
   body:test?'Les rappels sont activés sur cet appareil.':'Découvre les pièces et le conseil du soir.',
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
