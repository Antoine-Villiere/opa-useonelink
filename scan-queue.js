import {account,edge,rpc} from './account.js?opa=252d064261e95c1b';
import {imageAvailability,accountNotice} from './assistant.js?opa=252d064261e95c1b';
import {availability,capabilities,sourceImage} from './intelligence.js?opa=252d064261e95c1b';
import {identity,session,openSealed,seal,bytes} from './studio-lock.js?opa=252d064261e95c1b';
import {digest,version,checkedImage,scanDrafts} from './vault.js?opa=252d064261e95c1b';
import {categories,uid} from './local.js?opa=252d064261e95c1b';
import {copyIndex} from './photos.js?opa=252d064261e95c1b';

const task='catalogue',terminal=r=>['ready','failed'].includes(r.state);
const explain={
 account:accountNotice,
 too_many:'Limite du studio atteinte. Réessaie plus tard.',quota:'Limite atteinte. Réessaie plus tard.',
 expired:'Délai dépassé. Ta photo est conservée.',offline:'Le studio est hors ligne.',
 forbidden:'Vérifie tes accès dans Mon IA.',incomplete:'Le studio n’a pas renvoyé d’image exploitable. Ta photo est conservée.',
 cancelled:'Scan interrompu.',invalid:'Photo non reconnue. Vérifie le cadrage.'
};
async function prepare(r,status,scan){
 const {job}=r,pair=await identity(),keys=await session(pair.privateKey,status.box,job,task);
 const photos=[await sourceImage(r.source,1800)];
 const packet=await seal(keys.input,job,task,{job,task,photos,scan:true});
 return {key:keys.output,request:{job,task,target:status.box,from:pair.publicKey,packet,scan}};
}
async function unpack(r,response){
 if(response.task!==task||response.job!==r.job)throw Error();
 const value=await openSealed(r.key,r.job,task,response.packet,true);
 if(value.job!==r.job||value.task!==task)throw Error();
 const {image,info}=value.result;
 if(typeof image!=='string'||!image.startsWith('iVBORw0KGgo')||image.length>19000000)throw Error();
 const file=await checkedImage(new Blob([bytes(image)],{type:'image/png'}),true);
 const imageHash=await digest(file);
 if(imageHash===r.hash)throw Error();
 const fields=info?.isPiece===true&&Object.hasOwn(categories,info.category)&&typeof info.name==='string'?info:null;
 return {state:'ready',image:file,imageHash,info:fields,key:null,request:null};
}
// A persistent request id and non-extractable decryption key precede every
// upload. A lost network response cannot cause a second generation.
export function scanQueue({get,onChange,notify}){
 let started=false,owner,g,rows=[],timer,working=false,rerun=false,device='',backoff=0,enabled=false;
 const current=()=>owner&&owner===account.id&&g===version()&&get();
 const check=()=>{if(!current())throw new DOMException('Session fermée','AbortError')};
 const active=()=>rows.some(r=>!terminal(r));
 const canSend=()=>['studio','chat'].includes(get()?.assistantMode);
 const sort=()=>rows.sort((a,b)=>a.created-b.created);
 function wake(delay=0){
  clearTimeout(timer);
  if(!current())return;
  timer=setTimeout(run,delay);
 }
 async function save(changes){
  check();
  for(const {before,after} of changes)if(after)after.revision=(before?.revision||0)+1;
  await scanDrafts(g,changes);check();
  for(const {before,after} of changes){
   if(before)rows=rows.filter(r=>r.job!==before.job);
   if(after)rows.push(after);
  }
  sort();onChange();
 }
 async function update(r,fields){
  check();if(!rows.includes(r))throw new DOMException('Scan modifié','AbortError');
  const after={...r,...fields};await save([{before:r,after}]);return after;
 }
 function call(verb,info){
  check();
  return edge('opa-studio',{payload:{verb,info},query:{channel:'personal'},signal:AbortSignal.timeout(verb==='send'||verb==='result'?45000:8000)});
 }
 async function refreshDevice(){
  enabled=false;device='';
  if(!current()||!navigator.onLine||globalThis.Notification?.permission!=='granted')return;
  try{
   const reg=await navigator.serviceWorker?.getRegistration();
   const sub=await reg?.pushManager?.getSubscription();
   if(!sub?.endpoint||!current())return;
   const id=await digest(new TextEncoder().encode(sub.endpoint));
   if(!current())return;
   const prefs=await rpc('push:state',{endpoint:sub.endpoint});
   if(!current()||!prefs?.enabled)return;
   device=id;enabled=true;onChange();
  }catch{}
 }
 async function boot(){
  // This instance is never reused for a different account. The app reloads on sign-out.
  if(started)return;
  started=true;owner=account.id;g=version();
  if(!current())return;
  rows=await scanDrafts(g);check();sort();
  const known=copyIndex([...get().items,...get().trash]);
  const complete=rows.filter(r=>known.has(r.hash)&&r.state==='ready'&&known.get(r.hash).imageHash===r.imageHash);
  if(complete.length)await save(complete.map(before=>({before})));
  onChange();refreshDevice();wake();
 }
 async function add(list,hold=''){
  check();
  if(!canSend())throw Error('Choisis le studio dans Moi → Mon IA.');
  if(!list.length||list.length+rows.length>6)throw Error('Garde six photos au maximum dans tes scans.');
  const known=copyIndex([...get().items,...get().trash]),all=new Set(rows.map(r=>r.hash));
  const changes=[];
  for(const file of list){
   const source=await checkedImage(file,true),hash=await digest(source);check();
   if(known.has(hash))throw Error('Photo déjà associée à « '+known.get(hash).name+' ».');
   if(all.has(hash))throw Error('La même photo apparaît deux fois. Garde un seul exemplaire.');
   all.add(hash);changes.push({after:{job:uid(),hash,source,state:hold?'failed':'local',error:hold,created:Date.now()+changes.length}});
  }
  await save(changes);wake();
 }
 async function retry(job){
  const r=rows.find(r=>r.job===job);if(r?.state!=='failed')return;
  if(!canSend())throw Error('Active le studio dans Mon IA.');
  await update(r,{job:uid(),state:'local',key:null,request:null,error:'',created:Date.now()});wake();
 }
 async function remove(job,accepted=false){
  const r=rows.find(r=>r.job===job);if(!r)return;
  if(!terminal(r)&&(r.request||r.state!=='local')){
   if(!navigator.onLine)throw Error('Reconnecte-toi pour arrêter ce scan.');
   await call('cancel',{job}).catch(e=>{if(e.code!=='not_found')throw e});
  }
  if(!accepted||r.state==='ready')await save([{before:r}]);
 }
 function fail(r,code){
  const next=['too_many','quota'].includes(code)&&imageAvailability(capabilities());
  return update(r,{state:'failed',key:null,request:null,error:next||explain[code]||'Scan indisponible. Ta photo est conservée.'});
 }
 async function send(r,status){
  if(!canSend())return;
  if(!r.request){
   if(!status)return;
   if(!status.personal||!status.background)return fail(r,'forbidden');
   if(status.condition==='quota')return fail(r,'quota');
   if(!status.ready||!status.box)return;
   if(!status.image||(!status.text&&status.imagePolicy!=='provider'))return fail(r,'quota');
   let prepared;
   try{prepared=await prepare(r,status,device)}catch{return fail(r,'invalid')}
   r=await update(r,prepared);
  }
  if(!canSend()||!rows.includes(r))return;
  try{
   const reply=await call('send',r.request);
   if(reply.state!=='waiting')throw Error();
  }catch(e){
   if(e.code==='busy')return;
   if(e.code==='offline'&&status?.box&&status.box!==r.request.target){
    // A restart can invalidate an unsent packet. Never mint a new request
    // automatically. First see whether this id was accepted before the restart.
    try{await call('result',{job:r.job});return update(r,{state:'waiting',request:null})}
    catch(err){if(err.code==='not_found')return fail(r,'offline');throw err}
   }
   if(['account','offline'].includes(e.code))return;
   if(e.code!=='duplicate'){
    if(e.code==='too_many')await availability(true);
    if(e.permanent||['too_many','quota'].includes(e.code))return fail(r,e.code);
    throw e;
   }
  }
  await update(r,{state:'waiting',request:null});
 }
 async function receive(r){
  let reply;
  try{reply=await call('result',{job:r.job})}
  catch(e){if(e.permanent)return fail(r,e.code);throw e}
  if(!rows.includes(r))return;
  if(['waiting','running'].includes(reply.state)){
   if(reply.state!==r.state)await update(r,{state:reply.state});
   return;
  }
  if(reply.state!=='done')return fail(r,reply.fault||reply.state);
  let data;
  try{data=await unpack(r,reply)}catch{return fail(r,'incomplete')}
  await update(r,data);
  call('ack',{job:r.job}).catch(()=>{});
 }
 async function run(){
  if(working){rerun=true;return}
  if(!current()||!navigator.onLine||!active())return;
  working=true;
  try{
   for(const r of rows.filter(r=>r.state==='local')){
    if(Date.now()-r.created>24*3600000)await fail(r,'expired');
    else if(!canSend()&&!r.request)await fail(r,'forbidden');
   }
   const local=rows.filter(r=>r.state==='local');
   if(local.length&&canSend()){
    const info=await availability(true);
    if(!device)await refreshDevice();
    for(const r of local)if(rows.includes(r))await send(r,info);
   }
   // Two independent renders may complete in reverse order. Bound the number
   // of packets being decoded at once on mobile, and check both workers.
   let pending=0;
   for(const r of rows.filter(r=>['waiting','running'].includes(r.state))){
    await receive(r);
    if(rows.some(x=>x.job===r.job&&!terminal(x))&&++pending===2)break;
   }
   backoff=0;
   if(current()&&!active())notify(rows.every(r=>r.state==='ready')?'Tes photos sont prêtes.':'Scans terminés. Vérifie les résultats.','','scans','Voir');
  }catch{
   backoff=Math.min(30000,backoff*2||3000);
   if(current())try{const drafts=await scanDrafts(g);check();rows=drafts;sort();onChange()}catch{}
  }finally{
   working=false;
   if(active()&&current()&&(canSend()||rows.some(r=>['waiting','running'].includes(r.state))))wake(rerun?0:backoff||(document.hidden?25000:rows.some(r=>r.state==='running')?3000:10000));
   rerun=false;
  }
 }
 function committed(records){
  if(!current())return;
  rows=rows.filter(r=>!records.some(done=>done.job===r.job&&done.revision===r.revision));
  onChange();
 }
 function stop(){clearTimeout(timer);owner='';rows=[];device='';enabled=false}
 return {boot,stop,refreshDevice,add,remove,retry,wake,active,committed,next:()=>imageAvailability(capabilities()),list:()=>current()?rows.slice():[],pushEnabled:()=>enabled};
}
