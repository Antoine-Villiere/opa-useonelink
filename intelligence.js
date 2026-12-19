import {account,edge} from './account.js?opa=a53ace45e182f1af';
import {imageAvailability,accountNotice,providerNotice} from './assistant.js?opa=a53ace45e182f1af';
import {studioTurn} from './studio-client.js?opa=a53ace45e182f1af';
import {uid,clean,day} from './local.js?opa=a53ace45e182f1af';
import {media,asDataURL,thumbnail,privateJPEG,fromDataURL,checkedImage,savedItem} from './vault.js?opa=a53ace45e182f1af';
import {suggest,outfitSlot} from './stylist.js?opa=a53ace45e182f1af';
let status,owner='',time=0,request;
export const capabilities=()=>account.id===owner&&account.id?status:null;
export async function availability(force=false){
 if(!account.id||!navigator.onLine)return null;
 if(!force&&owner===account.id&&Date.now()-time<19000&&status)return status;
 if(request&&owner===account.id)return request;
 const user=account.id;
 owner=user;status=null;
 const task=async()=>{
  try{
   const result=await edge('opa-studio',{method:'GET',query:{channel:'personal'},signal:AbortSignal.timeout(9000)});
   if(user!==account.id)return null;
   time=Date.now();
   return status=result;
  }catch{return null}
  finally{if(user===owner)request=null}
 };
 return request=task();
}
export function accessText(info,kind='text'){
 if(!navigator.onLine)return 'Le studio en ligne nécessite une connexion.';
 if(!account.id)return 'Connecte ton compte OPA! pour vérifier l’accès au studio.';
 if(!info)return 'Impossible de vérifier le service.';
 if(info.personal){
  if(info.condition==='account')return accountNotice;
  if(info.condition==='quota')return 'La limite du studio est atteinte. Tu peux rester en local.';
  if(info.box&&(!info.ready||info.condition&&info.condition!=='ready'))return providerNotice;
  if(!info.ready||!info.box)return 'Ton studio privé est hors ligne. Tes pièces restent disponibles.';
 }
 if(!info.configured)return 'Le studio en ligne n’est pas activé sur cette version d’OPA!.';
 if(!info.ready)return 'Le studio en ligne n’est pas activé pour ce compte.';
 if(!(kind==='text'?info.canText:info.canImage))return kind==='text'?'Conseils en ligne non activés.':'Génération d’images non activée.';
 if(!info[kind])return (kind==='image'&&imageAvailability(info))||'Limite atteinte. Réessaie plus tard.';
 return '';
}
export async function runAI(task,body,signal){
 const owner=account.id;
 const kind=['fit','catalogue','avatar'].includes(task)?'image':'text';
 const service=await availability();
 const issue=accessText(service,kind);
 if(issue)throw Error(issue);
 if(!owner||owner!==account.id)throw Error('Compte déconnecté.');
 const job=uid();
 const timer=new AbortController();
 const cancel=()=>timer.abort();
 signal?.addEventListener('abort',cancel,{once:true});
 // A personal try-on has a bounded poll and bounded network calls. A
 // wall-clock timer firing on wake must never be interpreted as a user cancel.
 const timeout=service.personal&&task==='fit'?null:setTimeout(()=>timer.abort(),service.personal?375000:143000);
 try{
  if(signal?.aborted)throw new DOMException('Annulé','AbortError');
  const reply=service.personal?await studioTurn(service,task,body,timer.signal):await edge('opa-studio',{payload:{...body,task,job},signal:timer.signal});
  if(reply.task!==task||(!service.personal&&reply.job!==job)||!reply.result||account.id!==owner)throw Error('Réponse non vérifiée. Aucun changement effectué.');
  if(kind==='image'){
   const img=reply.result.image;
   if(typeof img!=='string'||!img.startsWith('iVBORw0KGgo')||img.length>24000000)throw Error('Image non reçue.');
   const picture=await checkedImage(fromDataURL('data:image/png;base64,'+img),true);
   return task==='catalogue'&&body.scan===true?{picture,details:reply.result.info}:picture;
  }
  return reply.result;
 }catch(err){
  if(kind==='image'&&err?.code==='incomplete')throw Object.assign(Error('Le studio n’a pas renvoyé d’image exploitable. Tu peux relancer le rendu.'),{code:'incomplete'});
  if(timer.signal.aborted&&!signal?.aborted)throw Error('Délai dépassé. Vérifie tes demandes avant de réessayer.');
  throw err;
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel);time=0}
}
export async function sourceImage(source,max=1500){
 const file=source instanceof Blob?source:typeof source==='string'&&source.startsWith('data:image/')?fromDataURL(source):await media(source);
 for(const size of [max,Math.min(1080,max),768]){
  const blob=await privateJPEG(await thumbnail(file,size,true));
  if(blob.size<=2700000)return (await asDataURL(blob)).split(',')[1];
 }
 throw Error('Photo trop volumineuse.');
}
export async function selectedImages(sources,detail=1360,withPortrait=false){
 const images=[];
 let size=0;
 for(let i=0;i<sources.length;i++){
  const img=await sourceImage(sources[i],i===0||withPortrait&&i===1?1680:detail);
  size+=img.length;
  if(size>11800000)throw Error('Sélection trop lourde. Essaie avec moins de pièces.');
  images.push(img);
 }
 return images;
}
const line=(v,n)=>String(v||'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n);
export function summary(i,index=0,uses=0,notes=false){
 return {ref:'p'+index,name:line(i.name,120),brand:line(i.brand,70),color:line(i.color,64),material:line(i.material,120),
  fit:line([i.fit,i.features].filter(Boolean).join(' · '),80),category:outfitSlot(i),style:line(i.style,32),season:line(i.seasons?.join(', '),80),
  uses:Math.min(50000,uses),favorite:!!i.favorite,available:i.available!==false,hints:notes?line(i.notes,300):''};
}
import {counts,requestContext} from './wardrobe-talk.js?opa=a53ace45e182f1af';
export function adviserRequest(state,mode,prompt,ctx,withNotes=false){
 const {uses}=counts(state);
 const candidates=[],candidateNeeds=new Map(),describe=String(prompt).trim();
 const usePlans=mode==='compose'||mode==='consult';
 // Use the same exclusions, occasion and explicitly stated temperature as the
 // local stylist. Keep the real forecast and the saved dressing untouched.
 const request=usePlans?requestContext(state.items,{...ctx,variant:0,offerChoices:true,candidates,
  indoorOptions:mode==='compose',candidateNeeds},describe):null;
 const proposal=request?suggest(request.active,request.c):null;
 const weather=request?.c||ctx;
 const indoors=candidates.length>0&&candidates.every(set=>candidateNeeds.get(set)?.includes('Veste'));
 const incomplete=mode==='compose'&&!candidates.length?{
  action:'clarify',date:ctx.date,ids:proposal.ids,missing:proposal.missing,
  answer:'Aucune tenue complète pour ces critères. '+(proposal.ids.length?
   'Tu peux garder ces pièces et compléter la tenue à la main.':'Essaie une autre occasion ou vérifie les pièces disponibles.')
 }:null;
 const inUse=new Set(candidates.flat());
 const inventory=[...state.items].sort((a,b)=>Number(inUse.has(b.id))-Number(inUse.has(a.id)));
 if(inventory.length>400)throw Error('Ce conseil accepte jusqu’à 400 pièces. Ta sélection locale reste disponible.');
 const aliases=new Map(inventory.map((g,i)=>[g.id,'p'+i]));
 const context={date:ctx.date,day:new Date(ctx.date+'T12:00:00').toLocaleString('fr-FR',{weekday:'long'}),
   temp:Number.isFinite(weather.temp)?Math.round(weather.temp):null,low:Number.isFinite(weather.min)?Math.round(weather.min):null,
   rain:!!weather.rain,mood:line(ctx.mood,180),event:line(ctx.event,150)};
 const instruction=indoors?'Choisis une tenue pour l’intérieur parmi les ensembles proposés. La veste manque pour les trajets, OPA! le signale séparément. ':'';
 const body={mode,prompt:instruction+describe.slice(0,1000-instruction.length),context,items:inventory.map((g,i)=>summary(g,i,uses.get(g.id)||0,withNotes)),
  looks:candidates.map(row=>row.map(id=>aliases.get(id)))};
 return {body,proposal,incomplete,resolve(result){
  if(!['answer','clarify','plan','record'].includes(result?.action)||!Array.isArray(result.refs)||!result.answer)throw Error('Conseil incomplet.');
  const refs=result.refs,ids=refs.map(alias=>inventory[body.items.findIndex(g=>g.ref===alias)]?.id);
  if(!ids.every(Boolean)||ids.length!==new Set(ids).size||ids.length>16||(!['record','plan'].includes(result.action)===!!ids.length))throw Error('Vérifie les pièces de ce conseil.');
  const chosen=result.action==='plan'&&candidates.find(set=>set.length===ids.length&&set.every(id=>ids.includes(id)));
  if(result.action==='plan'&&!chosen)throw Error('Cette tenue ne respecte pas tes critères.');
  if(result.action==='record'&&(!describe||!['record','consult'].includes(mode)))throw Error('Vérifie cette tenue dans le journal.');
  const explicit=chosen?request.choices.filter(w=>w.dims.length&&w.matches.length===1).map(w=>w.matches[0].id):[];
  return {ids,action:result.action,answer:String(result.answer).slice(0,1300),generated:true,date:ctx.date,
   ...(chosen?{missing:candidateNeeds.get(chosen)||[],manualIDs:ids.filter(id=>explicit.includes(id))}:{})};
 }};
}
export async function identify(source,correction='',signal){
 const photos=[await sourceImage(source)];
 return runAI('identify',{photos,prompt:correction},signal);
}
export async function scanPhoto(source,prompt='',signal){
 const photos=[await sourceImage(source,1800)];
 return runAI('catalogue',{photos,prompt:line(prompt,380),scan:true},signal);
}
export async function regenerate(source,piece,correction='',signal,detail=null){
 const photos=[await sourceImage(source,1800)];
 if(detail){
  const {id,main,hash}=detail;
  const latest=async()=>{
   const i=await savedItem(id);
   if(!hash||!main||main===hash||i?.sourceHash!==main||i?.closeups?.at(-1)!==hash||hash===i.imageHash)
    throw Error('Cette photo de détail a changé. Rouvre la fiche pour la vérifier.');
  };
  await latest();
  photos.push(await sourceImage(hash,1300));
  await latest();
 }
 if(signal?.aborted)throw new DOMException('Interrompu','AbortError');
 const prompt=line([correction,piece?.features].filter(Boolean).join(' · '),380);
 return runAI('catalogue',{photos,items:piece?.name?.trim()?[summary(piece)]:[],prompt},signal);
}
export async function compareAI(refs,candidate,prompt,signal){
 const photos=await selectedImages([...refs.slice(0,3),candidate],1340);
 return runAI('review',{photos,prompt:line(prompt,380)},signal);
}
