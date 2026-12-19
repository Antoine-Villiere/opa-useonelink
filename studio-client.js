import {identity,session,openSealed,seal,bytes} from './studio-lock.js?opa=a53ace45e182f1af';
import {account,edge} from './account.js?opa=a53ace45e182f1af';
import {accountNotice} from './assistant.js?opa=a53ace45e182f1af';
import {version,digest,pendingStudio,checkedImage,media} from './vault.js?opa=a53ace45e182f1af';

const memo=new Map(),syncing=new Map();
export async function photoTransfer(status,signal){
 const g=version();
 if(syncing.has(g))return syncing.get(g);
 const task=studioTurn(status,'updates',{revision:status.revision},signal);
 syncing.set(g,task);
 try{return await task}finally{if(task===syncing.get(g))syncing.delete(g)}
}
export async function recoverPortrait(status,body,signal){
 if(!status?.personal||!status.box||!status.revision||typeof body!=='string'||!/^[a-f0-9]{64}$/.test(body))throw problem('offline');
 const {result}=await studioTurn(status,'updates',{revision:status.revision,subject:'portrait',body},signal);
 if(result?.body!==body||typeof result.hash!=='string'||!/^[a-f0-9]{64}$/.test(result.hash)
  ||typeof result.jpeg!=='string'||!result.jpeg.startsWith('/9j/')||result.jpeg.length>6000000)throw problem('invalid');
 const file=await checkedImage(new Blob([bytes(result.jpeg)],{type:'image/jpeg'}),true);
 if(await digest(file)!==result.hash)throw problem('invalid');
 const preview=result.preview;
 if(!preview)return {file};
 if(preview.body!==body||preview.face!==result.hash||!Array.isArray(preview.ids)||preview.ids.length<1||preview.ids.length>12
  ||new Set(preview.ids).size!==preview.ids.length||preview.ids.some(id=>typeof id!=='string'||!id.length||id.length>150)
  ||!Array.isArray(preview.photos)||preview.photos.length!==preview.ids.length
  ||preview.photos.some(h=>typeof h!=='string'||!/^[0-9a-f]{64}$/.test(h))
  ||typeof preview.png!=='string'||!preview.png.startsWith('iVBORw0KGgo')||preview.png.length>6400000)throw problem('invalid');
 const image=await checkedImage(new Blob([bytes(preview.png)],{type:'image/png'}),true);
 if(await digest(image)!==preview.hash)throw problem('invalid');
 return {file,preview:{image,ids:preview.ids,photos:preview.photos}};
}
const stop=()=>new DOMException('Interrompu','AbortError');
const messages={
 account:accountNotice,
 expired:'La demande a expiré. Tu peux la relancer ici.',
 offline:'Le studio privé est hors ligne. Tu peux continuer sur cet appareil.',
 incomplete:'Le résultat est incomplet. Précise ta demande.',
 quota:'La limite du studio est atteinte. Le mode local reste disponible.',
 busy:'Une autre demande est en cours. Réessaie à la fin de sa préparation.',
 cancelled:'Demande annulée.',unavailable:'Le studio n’a pas pu terminer. Ta fiche est intacte.',
 size:'Le résultat est trop lourd.',received:'Le résultat a déjà été reçu sur cet appareil.',
 stale:'Le studio vient de redémarrer. Relance la demande.',not_found:'Cette demande n’est plus disponible.'
};
function problem(code){const err=Error(messages[code]||messages.unavailable);err.code=code;return err}
const sleep=(ms,signal)=>new Promise((yes,no)=>{
 const cancel=()=>{clearTimeout(timer);no(stop())};
 const timer=setTimeout(()=>{signal?.removeEventListener('abort',cancel);yes()},ms);
 if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
});

export async function studioTurn(status,task,body,signal){
 const owner=account.id,g=version(),current=()=>!!owner&&account.id===owner&&version()===g;
 const check=()=>{if(!current()||signal?.aborted)throw stop()};
 // An authorized dressing revision takes just a few seconds. A foreground
 // request made during it waits for that receipt instead of failing as busy.
 if((task!=='updates'||body.subject==='portrait')&&syncing.has(g)){await syncing.get(g).catch(()=>{});check()}
 for(const [name,entry]of memo)if(entry.expires<=Date.now()||entry.generation!==g)memo.delete(name);
 const hash=await digest(new TextEncoder().encode(JSON.stringify([task,body])).buffer);
 check();
 const call=(verb,info,background=false)=>{
  if(!current())throw stop();
  const limit=AbortSignal.timeout(verb==='send'||verb==='result'?45000:9000);
  return edge('opa-studio',{payload:{verb,info},query:{channel:'personal'},
   signal:!background&&signal&&AbortSignal.any?AbortSignal.any([limit,signal]):limit});
 };
 const previous=await pendingStudio(g,hash).catch(()=>null);
 check();
 const resumed=previous||memo.get(g+hash);
 let id=resumed?.job||crypto.randomUUID(),key=resumed?.key;
 const discard=async()=>{
  memo.delete(g+hash);
  if(current())await pendingStudio(g,hash,null).catch(()=>{});
 };
 const close=(verb)=>{if(current())call(verb,{job:id},true).catch(()=>{})};
 try{
  if(!resumed){
   const pair=await identity(),keys=await session(pair.privateKey,status.box,id,task);
   const packet=await seal(keys.input,id,task,{...body,task,job:id});
   check();key=keys.output;
   // The server's 20-minute expiry starts at completion, not submission.
   // Keep only the local, non-exportable key for the queue and render time too.
   const entry={job:id,key,generation:g,expires:Date.now()+(task==='fit'?27:20)*60000};
   await pendingStudio(g,hash,entry).catch(()=>memo.set(g+hash,entry));
   check();
   let queued;
   try{queued=await call('send',{task,job:id,target:status.box,from:pair.publicKey,packet,...(task==='catalogue'&&body.scan===true?{scan:''}:{})})}
   catch(err){
    check();
    if(err.code||err.permanent){await discard();throw Object.hasOwn(messages,err.code)?problem(err.code):err}
    // An uncertain upload may already have reached the service. Inspect the
    // same job ID; never prompt the provider twice.
   }
   if(queued&&queued.state!=='waiting')throw problem('unavailable');
  }
  const deadline=Date.now()+351000;
  let state,tries=0,finalRead=task==='fit';
  // iOS can suspend the page longer than our interactive wait. Reconcile
  // once by the original job ID on resume, without a second upload or render.
  while(Date.now()<deadline||finalRead){
   check();
   const overdue=Date.now()>=deadline;
   if(overdue)finalRead=false;
   if(!overdue&&(!resumed||tries||state))await sleep(tries?Math.min(6000,1500*tries):state==='running'&&['catalogue','fit','avatar'].includes(task)?2600:1150,signal);
   if(!navigator.onLine){tries++;continue}
   let answer;
   try{answer=await call('result',{job:id})}
   catch(err){
    check();
    if(!err.permanent&&++tries<6)continue;
    if(err.permanent)await discard();
    throw Object.hasOwn(messages,err.code)?problem(err.code):err;
   }
   check();tries=0;
   if(answer.job!==id||answer.task!==task){await discard();throw problem('invalid')}
   state=answer.state;
   if(['running','waiting'].includes(state))continue;
   if(state!=='done'){
    await discard();
    throw problem(answer.fault||state);
   }
   const plaintext=await openSealed(key,id,task,answer.packet,true);
   check();
   if(plaintext.job!==id||plaintext.task!==task||!plaintext.result){await discard();throw problem('invalid')}
   await discard();check();close('ack');
   return plaintext;
  }
  throw problem('expired');
 }catch(e){
  if(signal?.aborted||!current()){
   close('cancel');await discard();throw stop();
  }
  if(['OperationError','DataError','InvalidAccessError'].includes(e.name)){
   await discard();throw Error('Impossible de vérifier cette réponse. Aucun changement effectué.');
  }
  throw e;
 }
}

// A personal delta cannot create items, replace an unrelated photo or change
// a title, a size, history, the user's own notes, preferences or sharing.
export async function applyPhotos(state,bundle,revision,read=media){
 if(!/^[0-9a-f]{64}$/.test(revision)||bundle?.revision!==revision||!Array.isArray(bundle.items)||bundle.items.length>20)throw problem('invalid');
 const seen=new Set(),assets=new Map(),changes=new Map();
 for(const update of bundle.items){
  const {id,source,prior,target,png,was,details}=update;
  if(seen.has(id)||![source,prior,target].every(k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k))
    ||typeof details!=='string'||details.length>310||typeof was!=='string'||typeof png!=='string')throw problem('invalid');
  seen.add(id);
  const item=state.items.find(i=>i.id===id);
  if(!item||item.sourceHash!==source||![source,prior,target].includes(item.imageHash)
    ||item.proposal&&item.proposal!==prior||item.closeups?.includes(target))continue;
  // Never revert to a missing original. Keep the content-addressed versions
  // available even when a device previously ran out of storage.
  if(await digest(await read(source))!==source)throw problem('invalid');
  if(target!==source&&target!==item.imageHash){
   if(!png.startsWith('iVBORw0KGgo')||png.length>9000000)throw problem('invalid');
   const picture=await checkedImage(new Blob([bytes(png)],{type:'image/png'}),true);
   if(await digest(picture)!==target)throw problem('invalid');
   assets.set(target,picture);
  }
  const previous=[...new Set([...(item.previous||[]),item.imageHash,item.proposal].filter(h=>h&&h!==target&&h!==source))];
  if(previous.length>512)throw problem('invalid');
  const features=details&&(!item.features||item.features===was)?details:item.features;
  if(item.imageHash===target&&!item.proposal&&features===item.features)continue;
  changes.set(id,{...item,features,previous,image:true,imageHash:target,studio:target!==source,proposal:'',photoReview:''});
 }
 return {assets,count:changes.size,state:{...state,photoRevision:revision,items:state.items.map(i=>changes.get(i.id)||i)}};
}

