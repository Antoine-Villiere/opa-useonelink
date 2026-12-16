import {esc} from './local.js?opa=93383c829c219496';
import {icon} from './icons.js?opa=93383c829c219496';
const tz=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Zurich';
const iOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const supported=()=>'Notification' in window&&'PushManager' in window&&'serviceWorker' in navigator;
const canTest=p=>p.canTest??!p.testStatus;
const statuses={pending:'Le test est en cours…',accepted:'Le service a accepté le test. Vérifie tes notifications.',gone:'Cet abonnement a expiré. Réactive les rappels.',invalid:'Cet abonnement est invalide.',refused:'Le relais a refusé la notification.',unknown:'La réception n’a pas pu être vérifiée.'};
function keyBytes(v){
 if(!/^B[-_a-zA-Z0-9]{86}$/.test(v))throw Error('Le service de rappels est en cours de préparation.');
 return Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
}
export function reminders({sheet,btn,row,primary,standalone,account,rpc,accountView,notify}){
 const panel=()=>document.querySelector('dialog[open] .push-panel');
 const display=html=>sheet('Notifications',`<section class="push-panel">${html}${row('evening','Aperçu de demain','spark','Revoir la présentation du soir')}</section>`,'reminders');
 const ask=(key,payload)=>rpc('push:'+key,payload);
 let reg,sub,preferences;
 function draw(){
  const p=preferences;
  const active=!!sub&&!!p.enabled&&Notification.permission==='granted';
  const denied=Notification.permission==='denied';
  const test=active&&!!p.testStatus&&!canTest(p);
  display(`<div class="pushClock">${icon('bell')}<span>${active?'Rappel activé':'Ma tenue de demain'}</span></div>
   <p>${denied?(iOS()?'Autorise OPA! dans Réglages → Notifications.':'Autorise les notifications pour OPA! dans les réglages de ce navigateur.'):'Chaque soir, ouvre la notification pour découvrir ta tenue du lendemain et le conseil du styliste.'}</p>
   ${denied?'':`<label>Chaque soir à<input id="push-time" type="time" value="${esc(p.time||'22:00')}" required></label>
   <p class="fine">Heure locale · ${esc(tz())}${active&&p.timezone&&p.timezone!==tz()?' · Enregistre pour remplacer '+esc(p.timezone):''}</p>
   ${primary('push-enable',active?'Enregistrer l’heure':'Activer les rappels','bell')}`}
   ${active&&canTest(p)?row('push-test','Tester sur cet appareil','bell','Une seule notification'):''}
   ${test?`<p role="status" class="fine" data-test-status="${esc(p.testStatus)}">${esc(statuses[p.testStatus]||'Vérifie tes notifications.')}</p>`:''}
   ${p.enabled&&sub?btn('push-off','Désactiver les rappels','Désactiver les rappels','link'):''}`);
 }
 async function open(){
  if(iOS()&&!standalone)return display('<p>Installe OPA! sur l’écran d’accueil, puis ouvre l’app depuis son icône pour activer les rappels.</p>'+primary('install','Comment installer OPA!','down'));
  if(!supported())return display('<p>Les notifications ne sont pas disponibles dans ce navigateur.</p>');
  if(!account.email)return display('<p>Connecte-toi pour programmer ton rappel personnel.</p>'+primary('account','Me connecter','me'));
  display('<p role="status">Vérification des rappels…</p>');
  const view=panel();
  try{
   reg=await navigator.serviceWorker.getRegistration();
   if(!reg?.active)throw Error();
   sub=await reg.pushManager.getSubscription();
   preferences=await ask('state',{endpoint:sub?.endpoint||''});
   if(!preferences?.publicKey)throw Error();
   if(view.isConnected){draw();if(preferences.testStatus==='pending')poll(panel())}
  }catch{
   if(view.isConnected)display('<p>Impossible de vérifier les rappels pour le moment.</p>'+primary('push','Réessayer'));
  }
 }
 async function poll(view){
  for(const ms of [3000,7000,15000]){
   await new Promise(ok=>setTimeout(ok,ms));
   if(!view?.isConnected||!sub)return;
   try{
    const p=await ask('state',{endpoint:sub.endpoint});
    if(!view.isConnected)return;
    if(p.testStatus!=='pending'){
     const status=view.querySelector('[data-test-status]');
     if(status){status.dataset.testStatus=p.testStatus;status.textContent=document.documentElement.dataset.opaTest==='displayed'?'Test reçu sur cet appareil.':statuses[p.testStatus]||'Vérifie tes notifications.'}
     return;
    }
   }catch{return}
  }
 }
 async function turnOff(subscription){
  const p=await ask('unsubscribe',{endpoint:subscription.endpoint});
  if(p.enabled)throw Error('Les rappels sont encore actifs.');
  await subscription.unsubscribe().catch(()=>false);
  sub=null;preferences=p;
 }
 async function beforeLogout(){
  // Firefox can wait indefinitely for its push service even on a fresh
  // profile. It cannot deliver notifications without a granted permission.
  if(!supported()||Notification.permission!=='granted')return;
  const subscription=await (await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription();
  if(subscription)await turnOff(subscription);
 }
 async function action(a,node){
  if(a==='push')return open();
  const view=panel();if(!view||!preferences||!reg)return;
  if(a==='push-off'&&sub){await turnOff(sub);if(view.isConnected)draw();return}
  if(a==='push-test'&&sub&&preferences.enabled&&canTest(preferences)){
   node.disabled=true;
   try{
    delete document.documentElement.dataset.opaTest;
    preferences=await ask('test',{subscription:sub.toJSON()});
    if(view.isConnected){draw();if(preferences.testStatus==='pending')poll(panel())}
   }catch{node.disabled=false;throw Error('Test non confirmé. Rouvre Notifications pour vérifier son état.')}
   return;
  }
  if(a!=='push-enable')return;
  const time=view.querySelector('#push-time')?.value;
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Choisis une heure de rappel.');
  const applicationServerKey=keyBytes(preferences.publicKey);
  try{
   const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
   if(permission!=='granted'){
    if(view.isConnected)draw();if(permission==='default')throw Error('Autorise les notifications pour recevoir le rappel.');
    return;
   }
   if(!sub)sub=await reg.pushManager.subscribe({applicationServerKey,userVisibleOnly:true});
   preferences=await ask('subscribe',{subscription:sub.toJSON(),time,timezone:tz()});
   if(!preferences.enabled||preferences.time!==time)throw Error('Vérifie ton horaire et réessaie.');
   if(view.isConnected)draw();else notify('Rappel enregistré.');
  }catch(err){throw Error(err.name==='Error'?err.message:'Impossible d’activer le rappel. Vérifie les autorisations et réessaie.')}
 }
 return {action,beforeLogout};
}
