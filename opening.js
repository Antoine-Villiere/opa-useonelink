// Keep recovery independent of storage and of the application module graph.
// Never store or log the address. A link can contain an account callback.
(()=>{
 const splash=document.querySelector('[data-opening]');
 if(!splash)return;
 const label=splash.querySelector('p'),retry=splash.querySelector('a');
 const offline='Pour la première ouverture, reconnecte cet appareil.';
 const stopped='Chargement interrompu. Réessaie dans un instant.';
 let pending=false,timer,done=false;
 const show=(message,action='Recharger')=>{
  if(!splash.isConnected)return;
  splash.classList.add('stopped');
  label.textContent=message;retry.textContent=action;retry.hidden=false;
 };
 const slow=setTimeout(()=>show('L’ouverture prend plus de temps que prévu.'),14000);
 // A failed dependency sticks in this document's module map, even if
 // main.js is imported again. Only a fresh, ordinary launch may reload.
 // Never replay a callback, a history traversal or a reload itself.
 function eligible(){
  return !done&&!document.hidden&&splash.isConnected&&!document.body.hasAttribute('data-build')&&
   !location.hash&&
   (location.pathname==='/'||location.pathname==='/index.html')&&
   /^(?:\?app=1|\?view=(?:journal|dressing|home(?:&day=tomorrow&targetDay=\d{4}-\d{2}-\d{2})?))?$/.test(location.search)&&
   performance.getEntriesByType?.('navigation')[0]?.type==='navigate';
 }
 function finish(){
  done=true;pending=false;observer.disconnect();clearTimeout(slow);clearTimeout(timer);
  removeEventListener('online',schedule);
  removeEventListener('pagehide',cancel);
  document.removeEventListener('visibilitychange',visibility);
 }
 function cancel(){
  const active=pending;
  finish();
  if(active)show(navigator.onLine?stopped:offline);
 }
 function visibility(){if(document.hidden)cancel()}
 function schedule(){
  if(!eligible())return cancel();
  clearTimeout(timer);
  if(!navigator.onLine){
   show('Reprise dès la reconnexion.','Annuler');
   addEventListener('online',schedule,{once:true});
   return;
  }
  show('Connexion interrompue. Nouvel essai…','Annuler');
  timer=setTimeout(()=>{
   if(!eligible())return cancel();
   if(!navigator.onLine)return schedule();
   finish();location.reload();
  },1250);
 }
 const observer=new MutationObserver(()=>{if(!splash.isConnected)finish()});
 observer.observe(splash.parentNode,{childList:true});
 retry.hidden=true;
 retry.addEventListener('click',event=>{
  event.preventDefault();
  if(pending)return cancel();
  finish();location.reload();
 });
 import('./main.js?opa=a68fcc754192d7a5').then(()=>{
  if(splash.isConnected)label.textContent='Ouverture du dressing…';
 },error=>{
  clearTimeout(slow);
  if(error instanceof TypeError&&eligible()){
   pending=true;
   addEventListener('pagehide',cancel,{once:true});
   document.addEventListener('visibilitychange',visibility);
   schedule();
  }else{
   finish();show(navigator.onLine?stopped:offline);
  }
 });
})();
