import {account} from './account.js?opa=f2add2e9fb465047';
import {availability,accessText} from './intelligence.js?opa=f2add2e9fb465047';
import {prepareTryOn,renderTryOn,attachTryOn} from './fitting.js?opa=f2add2e9fb465047';
import {same} from './local.js?opa=f2add2e9fb465047';

const checkAccess=async()=>accessText(await availability(true),'image');

// No persistent backlog. Keep only the visible look and one request in flight.
// An explicit tap on a journal entry skips the delay, never consent or quota.
export function autoFitting({get,current,save,busy=()=>false,notify=()=>{},onChange=()=>{}},
 {access=checkAccess,render=renderTryOn}={}){
 let timer=0,waiting='',active=null,blocked=null,owner='';
 const enabled=()=>account.id&&get()?.autoFitting===true;
 const foreground=()=>!globalThis.document?.hidden&&globalThis.navigator?.onLine!==false;
 const valid=job=>active===job&&enabled()&&account.id===job.plan.owner&&!job.signal.aborted;
 const pending=ids=>!!active&&!!valid(active)&&Array.isArray(ids)&&same(active.plan.ids,ids);
 function clear(){
  clearTimeout(timer);timer=0;waiting='';
 }
 function cancel(){
  clear();
  active?.controller.abort();active=null;blocked=null;owner='';
 }
 function schedule(ids){
  if(!enabled()||owner&&owner!==account.id)cancel();
  if(!enabled()||!foreground()){clear();return false}
  owner=account.id;
  const explicit=Array.isArray(ids),selection=explicit?ids:current();
  if(active)return pending(selection);
  const plan=prepareTryOn(get(),selection);
  if(!plan||!explicit&&blocked?.key===plan.key&&Date.now()<blocked.until){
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
   if(fresh?.key!==plan.key){clear();schedule();return}
   if(busy()){timer=setTimeout(check,2000);return}
   clear();start(fresh,false);
  };
  timer=setTimeout(check,8000);
  return true;
 }
 async function start(plan,explicit){
  const controller=new AbortController();
  const job=active={plan,controller,signal:controller.signal};
  try{
   onChange();
   const issue=await access();
   if(!valid(job)||!foreground())return;
   if(issue){
    blocked={key:plan.key,until:Date.now()+60000};
    if(explicit)notify('Essayage indisponible. Vérifie Mon IA dans tes réglages.');
    return;
   }
   const fresh=prepareTryOn(get(),explicit?plan.ids:current());
   if(fresh?.key!==plan.key||!explicit&&busy())return;
   const blob=await render(fresh,job.signal);
   // Hashing is asynchronous. Rebase once if another edit completed in the
   // meantime, without asking the image service for a second render.
   for(let attempt=0;attempt<2&&valid(job);attempt++){
    const before=get(),change=await attachTryOn(before,fresh,blob);
    if(!change||!valid(job))return;
    if(before!==get())continue;
    if(await save(before,change)===false)continue;
    if(valid(job)&&explicit)notify('Ton essayage est prêt.');
    return;
   }
   if(valid(job))throw Error('Tenue modifiée.');
  }catch{
   if(valid(job)){
    blocked={key:plan.key,until:Date.now()+60000};
    notify('Essayage interrompu. Tu peux réessayer depuis la tenue.');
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
