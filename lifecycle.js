// The worker waits for consent while a form might be open. No user media or
// account response goes through its cache. All persistent edits finish first.
let registration,refreshing=false;
export function installWorker({btn,changed}){
 if(!('serviceWorker' in navigator))return;
 let controlled=!!navigator.serviceWorker.controller;
 const show=()=>{
  if(!navigator.serviceWorker.controller||document.querySelector('.newVersion'))return;
  const bar=document.createElement('aside');
  bar.className='newVersion';bar.setAttribute('role','status');
  bar.innerHTML='Une mise à jour est prête.'+btn('refreshApp','Mettre à jour','Mettre à jour','link')+btn('laterApp','Plus tard','×','circle');
  document.body.appendChild(bar);
 };
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(refreshing){location.reload();return}
  if(controlled)show();
  controlled=!!navigator.serviceWorker.controller;
 });
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;
  function watch(){
   const worker=reg.installing;
   worker?.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&reg.active)show();
    if(worker.state==='redundant'&&!reg.active)changed?.(false);
   });
  }
  if(reg.waiting)show();
  reg.addEventListener('updatefound',watch);watch();
  let checked=Date.now();
  const check=()=>{
   if(navigator.onLine&&!document.hidden&&Date.now()-checked>300000){
    checked=Date.now();reg.update().catch(()=>{});
   }
  };
  document.addEventListener('visibilitychange',check);window.addEventListener('online',check);
  navigator.serviceWorker.ready.then(()=>changed?.(true));
 }).catch(()=>changed?.(false));
}
export async function upgrade(pending){
 if(refreshing||document.querySelector('dialog[open]'))return;
 await pending;
 refreshing=true;
 if(!registration?.waiting){location.reload();return}
 registration.waiting.postMessage({type:'opa-activate'});
}
export async function storageStatus(){
 const safe=await navigator.storage?.persisted?.().catch(()=>false);
 const estimate=await navigator.storage?.estimate?.().catch(()=>null);
 const size=estimate?.usage;
 const offline=!!navigator.serviceWorker?.controller;
 return {safe,offline,size:Number.isFinite(size)?Math.max(1,Math.round(size/1e6)):null};
}
