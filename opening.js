// Keep recovery independent of the application graph and storage provider.
// Never log a URL. An account callback or an invitation can be in the address.
(()=>{
 const splash=document.querySelector('[data-opening]');
 if(!splash)return;
 const label=splash.querySelector('p'),retry=splash.querySelector('a');
 const show=message=>{
  if(!splash.isConnected)return;
  splash.classList.add('stopped');
  label.textContent=message;retry.hidden=false;
 };
 const slow=setTimeout(()=>show('L’ouverture prend plus de temps que prévu.'),14000);
 const offline='Pour la première ouverture, reconnecte cet appareil.';
 const unblock=()=>{clearTimeout(slow);observer.disconnect()};
 const observer=new MutationObserver(()=>{if(!splash.isConnected)unblock()});
 observer.observe(splash.parentNode,{childList:true});
 retry.hidden=true;
 retry.addEventListener('click',event=>{event.preventDefault();location.reload()});
 import('./main.js?opa=1613c7d426b80b87').then(()=>{
  if(splash.isConnected)label.textContent='Ouverture du dressing…';
 },()=>{
  unblock();
  show(navigator.onLine?'Chargement interrompu. Réessaie dans un instant.':offline);
 });
})();
