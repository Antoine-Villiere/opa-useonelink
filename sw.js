const cacheName='opa-shell-ee6a6c24352fc582';
// Publisher pins the whole bundle. A cache can only become active after all
// its entries match one release, even across a delayed CDN roll-out.
const integrity={"/":"sha256-atevPCCYRz1Fys9NsJmrjdTD61dWtRgW3+5/08eQbgU=","/account.js":"sha256-wGp8JJ+gYXRv2V7zgUWSE10ZLmOfN9voAq3IwJpEcDM=","/advisors.css":"sha256-JoKjh2ttoHYcr1BJ3mF6bE5PydHEnxz01mRCQZf9m/o=","/advisors.js":"sha256-sJuGngmJ9pZ5Srj7XXL5ib6pmR6DMnJOc2wHidO4/w0=","/agenda-reader.js":"sha256-LTAEqh6ouPWjwnkMsJNNtUYBkDUtpyBShpbRAxO72vA=","/archive.js":"sha256-lOq1c/nZ9hwVI7BZQd0ysZtIAWENAR+gfArQvv/Wrgc=","/arrangement.js":"sha256-T8ezL9u0oV59LysgPRNbbjhBjbbD19J0FkRApOKraKM=","/assistant.js":"sha256-MXJ4B4kfEZjd2fOiAcpjTWUXZONQw6qBbEM7iB4gu5U=","/circle.css":"sha256-svV1qUBz8lfQbBuCvgqyA43JqTyyVaC2GlAkzfYH8lc=","/circle.js":"sha256-KisOQQd8J5A2u2df681jiJVgICS09hVNWnu1BlDsOa4=","/collection.css":"sha256-JQpXD18c3/MwtDw/AliVKR0/TEo/gQJxxwjaCzTB7AA=","/film-worker.js":"sha256-YSDvajt811qXzBtDCnZWsXDjQ/lfKr/rQyuNHlbRMEE=","/fitting.css":"sha256-+bEN9kTzJokmGuVNzb+EcsRoUId45b8c1lLVr/YdJQs=","/fitting.js":"sha256-82NVSYVwIzmMc+mcjLK0bWzDydYYwSsNYV9fC48WCN4=","/ical-license.txt":"sha256-HyVuytGSiAUQ6ErWBHTqt1iSGHhLmlC8fO7jTCuR8dU=","/ical.min.js":"sha256-ZkPyBjQkHcBA4CwvEOPEjPm82ksxgPQyGj0Fo6g9/lI=","/icon-192.png":"sha256-NRdC3oCS2BpqcDS1n5xoWbRBrWs1Ct4MQAxg0t5mC1g=","/icon-512.png":"sha256-TXL1TotVmHeTxH4Ku+uG5MInDHZo+VCsW9hbvUVjFo8=","/icons.js":"sha256-Ed+MMPQObZ3ducNf0jXblVXTsNgtq0TjGKykooxSv6U=","/illustrations.js":"sha256-cvVRo1n0Pea+EEpUULd1Ek41BoA15mYmX4Rd3FoqVmo=","/index.html":"sha256-atevPCCYRz1Fys9NsJmrjdTD61dWtRgW3+5/08eQbgU=","/intelligence.js":"sha256-+sNvzLjo2vPiVOaWihPkyrUPJrpdqJhqWJhTjodtAWI=","/journal.js":"sha256-s6FSZ4SwyTxlxRuco2W/MeahnxxPFXPsHRnphS8HjhY=","/jsqr-license.txt":"sha256-xllut76FgcGL5zbIRvuRc7aezPbvlMUTWJPsVr2Sugg=","/jsqr.js":"sha256-Q5vmHKztxDqFHkW6R0jaEkN5BfiNrdFLbxNQVHc0lI4=","/lifecycle.js":"sha256-a5n6MTKu+VfoyRpa392UcsGQoPxkZeO4zzEiDEX0qJI=","/local.js":"sha256-yud+06VpS9rPCETnIWwaC96UxwJhwaxTVvqFY5RBU3w=","/main.js":"sha256-N0MtW79FveWQrJ4/nySWB69k3poQm/3D6aec7Sywf1E=","/manifest.webmanifest":"sha256-7fD8Cs28FnlLSXIy5WrypCCcFccVt5knqNn1Uoxi3Cc=","/opa.css":"sha256-pXj3mYA8VwivFKIVyDysta8fVoqzjat57mpPR8BilXU=","/opening.js":"sha256-6eTkEXKjK23swyNMrrkZwxRXBL74NT7HXe7zU7cUppw=","/orbit-capture.js":"sha256-n11ngmtJ+ahpl+lQS33Yq4q/jzMFSeqsBgNBKqjA15c=","/photos.js":"sha256-RVx7eULVMpVzbag2FHdDSEo6mlYfw0vN3gySUOTjjo0=","/piece-tools.js":"sha256-xQxeVD8o2hCeusyto9lV6R10GEWvAtUUi2powIVTeqQ=","/privacy.js":"sha256-dmJeKxPuI7eCi3X0dnS4bnoxH+EFZdCQxOfz6FEqFf8=","/programme.js":"sha256-v4snyX38cu2N13MkV0dQxSe6E4nNIYuRiXB/T7Q5M7I=","/public-config.js":"sha256-wdFOEKHF13mg/XHbwwjvNA38UzevZvItSA9FBFXe1Jg=","/push.js":"sha256-p9NfU2VEm25nbv/RoKIY2Ud7DWMTmAJ7aCg1n2HQiE8=","/qrcode.js":"sha256-6pHXEYpTlSiRcNqEi3xnWLmWFjv7zPMSWRq2WkkRt8A=","/read-code.js":"sha256-x95k9jQbqcM8h+dX5GYcdGEqfjDKGaKAdFPRfnwjif0=","/reader/ffmpeg-9.1.tar.xz":"sha256-Gk05SuY9GQpSbNBS60QVwVa1xeLfN++rQafeC4/eJDM=","/reader/film.wasm":"sha256-tMGIRzWp/VUai9/Qr3H8fGHU+/A4gmlLLN0LYNywL2Q=","/reader/fra.traineddata.gz":"sha256-1hETlnKzdSxwl+Zx5KHZIJ39N/KusIHvZIf7ozUeklU=","/reader/pdf.esm.js":"sha256-OohAKILPo+fnLCybUUn1Lw+IuvHFtiqhGkGr28IHJEA=","/reader/pdf.worker.esm.js":"sha256-HmTIJA5Uc17FkTs3rNUTR0d5nLjGuzd3xwrbwBIy0qo=","/reader/tesseract-core-lstm.wasm.js":"sha256-7vX4svjiDhUGgLIK2uxKYLq6/uOtvoqUWDyB/uRuhoA=","/reader/tesseract.min.js":"sha256-AAwn2c0N72Vfd7NscqOJwKsTeTqjHLTXqrVtCcCvvH4=","/reader/worker.min.js":"sha256-V2t99+M5PhN+UYSTV8mttT/nrBu2m/oGzz1hUg8YLG0=","/receipt-lines.js":"sha256-gKkhyrtWZj+KFxBK8P6HvQc3q1/pnJkVk75eQK+j0lY=","/receipt-reader.js":"sha256-yc57l/OLxNw+Oc9Acr3FOw9aHhq9cDsbMOJKUgOtk58=","/receipts.css":"sha256-monwzfnIKCl6hZTVG/N+SaUFW20oUFjyXhgjr/cf30Y=","/receipts.js":"sha256-WH+Oz+krpNgMSV7Om6Y3rfsFujlRrvC57MXhYrpQtM4=","/relecture.js":"sha256-x3cnglSAzTXwB7h33ZSq/sw+f5fNTb+jo0UMEZMxQIY=","/retouch.css":"sha256-d9rITMMoakp+98KNmFOAT4VvpCINptkR9G1EIXCJq1g=","/retouch.js":"sha256-xkW3vVKBjt/ULWTgspQA9+h1tO5Nyfken1tE0ZiBdoY=","/retouch/ort-wasm-simd-threaded.wasm":"sha256-S4hMIDsPpI0Fe+MzLGVRP/hao8W93WlGrMD6t+zaAB0=","/retouch/ort.js":"sha256-Ub1xaBdXZzJKsKz8/EypSglqOCbj66yczE8ZXrhl+N0=","/retouch/tinyclip-5b2301fc.onnx":"sha256-WyMB/C9XrdxaadFXYuyeXnzyBKhoQZ0yF2xzfLGYSTI=","/retouch/u2netp.onnx":"sha256-MJyEaSWN2nQnk9zg6+qObdOTF0+Jk0cz7MixTHb03dg=","/retouch/vocabulary.js":"sha256-IobZH/9VB3eI6o65pXU5Z5yRI+2wgjzrWVwb/jhvR44=","/selection.js":"sha256-idg9VqXUP7m7mmv313AFB8hkl//W88cquZM/4iaddRQ=","/sharing.js":"sha256-HJjLBEtQxJnEhGTaWLwbI71YnIQQQVzLK0/t+OAKylg=","/silhouettes.js":"sha256-W1qbG3Hx7gqrLixqBEx2Ubot88cLRqvz0lo84WVHxP4=","/site-tools.js":"sha256-Vr1995xScL0qXRAYef3anvpAJoV+2vz81Fcc1uaTHqM=","/stylist.js":"sha256-b8ATNF3/OEPPsP4AzaHUE5I0ddpBY1VbE/r9yn0OJ08=","/supabase.js":"sha256-StASbKX9uEGBAnIrnhgVzs/H3JjDKBTznpYcRDfht68=","/touch.png":"sha256-bfet01q4hwMB+PieeUerlECJW12xOkkW2naLaYPcgSk=","/turntable.js":"sha256-sUCBLWtmeu9OBwIo8yZu/CF+ny7m7cGDaZEp4jovs48=","/updates.css":"sha256-Tip8N3IJRxfv6KN6aRYKIS7G4sHcG825/a5zWW0nLE8=","/vault.js":"sha256-+j88HFVQOl/OwV+1UTk2u97YQUHF47zwOGfj4vqOtm4=","/vision-worker.js":"sha256-KLXETE0dhPQ/asd1PlGg5xIiV+C+j1tp8x8L5EG7G5o=","/vision.js":"sha256-HIh1YGQy07eqZHV+YWxME/NTS6gYG/qOfYfzDz81frY=","/volume-shape.js":"sha256-JSKMoBd8cUIFBpo1LlvEHcph9KMM1PlOKZ1eWYx9r6U=","/volume-worker.js":"sha256-BwwmV0WdW/Oed4lwC3Xj4FxgyliMsArS4nEoWt8QyaM=","/volume.js":"sha256-XoJKTKBi6PimR+endltunge0txeOX+ga/OelNPnCRYw=","/wardrobe-talk.js":"sha256-YAVPtZ5H46F7giDdg9NQ2oGwoPmzRp/uk9UUgeeUs4U=","/weather.js":"sha256-QVJoeXBTjUDsJhei1uFFUw1j+2cQBSaLdXtWqVyn28Y=","/welcome.css":"sha256-+bQaYAv2FUJDx0QQHiijNlwHl0vIbM0TYb84BkVv+PY=","/welcome.js":"sha256-PaivQcA++HJ9S1WK/TultZcqr77bGx7Vwnh/hL/UySU="};
const paths=['/','/index.html','/manifest.webmanifest','/touch.png','/icon-192.png','/icon-512.png','/opa.css','/main.js','/vault.js','/archive.js','/selection.js','/lifecycle.js','/stylist.js','/illustrations.js','/local.js','/account.js','/supabase.js','/public-config.js','/icons.js','/welcome.css','/welcome.js','/advisors.js','/advisors.css','/retouch.css','/retouch.js','/journal.js','/push.js','/updates.css','/circle.css','/circle.js','/sharing.js','/qrcode.js','/relecture.js','/photos.js','/vision-worker.js','/vision.js','/assistant.js','/film-worker.js','/silhouettes.js','/orbit-capture.js','/volume.js','/volume-shape.js','/volume-worker.js','/receipt-lines.js','/receipt-reader.js','/receipts.js','/receipts.css','/site-tools.js','/privacy.js','/opening.js','/weather.js','/jsqr.js','/jsqr-license.txt','/read-code.js','/programme.js','/agenda-reader.js','/ical.min.js','/ical-license.txt','/arrangement.js','/collection.css','/fitting.css','/fitting.js','/turntable.js','/piece-tools.js','/intelligence.js','/wardrobe-talk.js'];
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
