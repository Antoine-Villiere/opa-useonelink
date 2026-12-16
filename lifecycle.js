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

// Screen Wake Lock is an aid to a visible task, never a prerequisite.
// Overlapping operations share one lock. No permanent setting or timers
// survive a session. Reacquire on return only if work is still in progress.
export function screenActivity({doc,screen,notify=()=>{},now=Date.now}){
 let token=null,pending=null,until=0,timer,epoch=0,intent=0;
 const jobs=new Set();
 const needed=()=>jobs.size>0||until>now();
 const active=()=>!!token&&!token.released;
 const update=()=>notify({held:active(),remaining:Math.max(0,until-now())});
 function release(){
  const old=token;token=null;epoch++;
  if(old)void old.release().catch(()=>{});
  update();
 }
 function ensure(){
  if(!screen||doc.visibilityState!=='visible'||!needed())return Promise.resolve(false);
  if(active())return Promise.resolve(true);
  if(pending)return pending;
  const mark=epoch;
  pending=(async()=>{
   await Promise.resolve();
   try{
    if(mark!==epoch||!needed()||doc.visibilityState!=='visible')return false;
    const lock=await screen.request('screen');
    if(mark!==epoch||!needed()||doc.visibilityState!=='visible'||lock.released){
     await lock.release().catch(()=>{});return false;
    }
    token=lock;
    lock.addEventListener('release',()=>{
     if(token!==lock)return;
     token=null;if(doc.visibilityState==='visible'){clearTimeout(timer);until=0}update();
    },{once:true});
    update();return true;
   }catch{return false}
   finally{
    pending=null;
    if(mark!==epoch&&needed()&&doc.visibilityState==='visible')void ensure();
   }
  })();
  return pending;
 }
 function end(){
  if(!needed())release();else update();
 }
 async function during(fn){
  const task={};jobs.add(task);void ensure();
  try{return await fn()}finally{jobs.delete(task);end()}
 }
 function stop(){
  intent++;clearTimeout(timer);until=0;end();
 }
 async function hold(){
  if(!screen||doc.visibilityState!=='visible')return false;
  const id=++intent;
  clearTimeout(timer);
  until=now()+15*60*1000;timer=setTimeout(stop,15*60*1000);
  const ready=await ensure();
  if(id!==intent)return false;
  // A prior, cancelled request may have been completing during our first attempt.
  const ok=ready||!!(pending&&await pending);
  if(id!==intent)return false;
  if(!ok)stop();
  return ok&&active();
 }
 function reset(){
  intent++;jobs.clear();clearTimeout(timer);until=0;release();
 }
 if(screen)doc.addEventListener('visibilitychange',()=>{
  if(doc.visibilityState!=='visible'){release();return}
  if(needed())void ensure();
  else stop();
 });
 return {during,hold,stop,reset,held:active,manual:()=>until>now(),expiration:()=>until,available:!!screen};
}

