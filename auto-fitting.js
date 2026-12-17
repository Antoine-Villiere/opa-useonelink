import {account} from './account.js?opa=44e9dc3d66b44a0f';
import {availability,accessText} from './intelligence.js?opa=44e9dc3d66b44a0f';
import {prepareTryOn,renderTryOn,attachTryOn,recentlyReviewed} from './fitting.js?opa=44e9dc3d66b44a0f';
import {same} from './local.js?opa=44e9dc3d66b44a0f';

const checkAccess=async()=>accessText(await availability(true),'image');

// No persistent backlog. Keep only the visible look and one request in flight.
// An explicit tap on a journal entry skips the delay, never consent or quota.
export function autoFitting({get,current,save,busy=()=>false,notify=()=>{},onChange=()=>{}},
 {access=checkAccess,render=renderTryOn}={}){
 let timer=0,waiting='',active=null,blocked=null,owner='',unsaved=null,expiry=0;
 const enabled=()=>account.id&&get()?.autoFitting===true;
 const foreground=()=>!globalThis.document?.hidden&&globalThis.navigator?.onLine!==false;
 const valid=job=>active===job&&enabled()&&account.id===job.plan.owner&&!job.signal.aborted;
 const pending=ids=>!!active&&!!valid(active)&&Array.isArray(ids)&&same(active.plan.ids,ids);
 function clear(){
  clearTimeout(timer);timer=0;waiting='';
 }
 function forget(){
  clearTimeout(expiry);expiry=0;unsaved=null;
 }
 function cancel(){
  clear();forget();
  active?.controller.abort();active=null;blocked=null;owner='';
 }
 function schedule(ids){
  if(!enabled()||owner&&owner!==account.id)cancel();
  if(!enabled()||!foreground()){clear();return false}
  owner=account.id;
  const explicit=Array.isArray(ids),selection=explicit?ids:current();
  if(active)return pending(selection);
  const plan=prepareTryOn(get(),selection);
  if(!plan||!explicit&&(recentlyReviewed(plan)||blocked?.key===plan.key&&Date.now()<blocked.until)){
   if(!explicit)clear();
   return false;
  }
  if(!explicit&&waiting===plan.key)return true;
  clear();
  if(explicit){start(plan,true);return true}
  waiting=plan.key;
  const check=()=>{
   if(!enabled()||account.id!==plan.owner||!foreground()){clear();return}
   const fresh=prepareTryOn(get(),current());
   if(fresh?.key!==plan.key||recentlyReviewed(fresh)){clear();schedule();return}
   if(busy()){timer=setTimeout(check,2000);return}
   clear();start(fresh,false);
  };
  timer=setTimeout(check,8000);
  return true;
 }
 async function start(plan,explicit){
  const controller=new AbortController();
  const job=active={plan,controller,signal:controller.signal};
  let recoverable=null;
  try{
   onChange();
   const retry=unsaved?.key===plan.key?unsaved.blob:null;
   const issue=retry?'':await access();
   if(!valid(job)||!foreground())return;
   if(issue){
    blocked={key:plan.key,until:Date.now()+60000};
    if(explicit)notify('Essayage indisponible. Vérifie Mon IA dans tes réglages.');
    return;
   }
   const fresh=prepareTryOn(get(),explicit?plan.ids:current());
   if(fresh?.key!==plan.key||!explicit&&(busy()||recentlyReviewed(fresh)))return;
   const shouldSend=()=>valid(job)&&foreground()&&(explicit||!busy()&&!recentlyReviewed(plan))&&
    prepareTryOn(get(),explicit?plan.ids:current())?.key===plan.key;
   const blob=retry||await render(fresh,job.signal,shouldSend);
   if(!blob)return;
   // Hashing is asynchronous. Rebase once if another edit completed in the
   // meantime, without asking the image service for a second render.
   for(let attempt=0;attempt<2&&valid(job);attempt++){
    const before=get(),change=await attachTryOn(before,fresh,blob);
    if(!change||!valid(job))return;
    recoverable=blob;
    if(before!==get())continue;
    if(await save(before,change)===false)continue;
    if(unsaved?.key===plan.key)forget();
    if(valid(job)&&explicit)notify('Ton essayage est prêt.');
    return;
   }
   if(valid(job))throw Error('Tenue modifiée.');
  }catch{
   if(valid(job)){
    blocked={key:plan.key,until:Date.now()+60000};
    // A failed local write is not an image-generation failure. Keep only
    // one verified result, in memory, until the next save or sign-out.
    if(recoverable&&prepareTryOn(get(),plan.ids)?.key===plan.key){
     forget();unsaved={key:plan.key,blob:recoverable};
     expiry=setTimeout(forget,5*60000);
     notify('Rendu prêt. Réessaie de l’enregistrer depuis le journal.');
    }else notify('Essayage interrompu. Tu peux réessayer depuis la tenue.');
   }
  }finally{
   if(active===job){
    active=null;onChange();
    schedule();
   }
  }
 }
 return {schedule,pending,cancel};
}
