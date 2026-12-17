import {edge,account} from './account.js?opa=b234be106d1f7311';
import {version,digest,digestPattern,savedItem,chatSession,rememberChat,media,thumbnail,privateJPEG,asDataURL,checkedImage,fromDataURL} from './vault.js?opa=b234be106d1f7311';
import {readDraft} from './chat-packet.js?opa=b234be106d1f7311';
import {esc as e,clean,day,shift,categories} from './local.js?opa=b234be106d1f7311';
import {icon} from './icons.js?opa=b234be106d1f7311';
import {inspectGarment} from './catalogue.js?opa=b234be106d1f7311';
import {assessLook} from './stylist.js?opa=b234be106d1f7311';
import {matchPhrases,recordDate,requestContext} from './wardrobe-talk.js?opa=b234be106d1f7311';
import {copyIndex} from './photos.js?opa=b234be106d1f7311';
import {chosenFace,likeness,bodySource} from './silhouettes.js?opa=b234be106d1f7311';
import {catalogMatches,validRows} from './chat-catalog.js?opa=b234be106d1f7311';

const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
const approved=x=>typeof x==='string'&&/^https:\/\/opa-mon-styliste\.[a-z0-9-]+\.chatgpt\.site$/.test(x);
const live=stamp=>Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)>Date.now();
const time=stamp=>new Date(stamp).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const call=(intent,details={})=>edge('opa-chat',{payload:{intent,details}});
const text={
 tenue:'Tenue proposée',journal:'Pour le journal',essayer:'À essayer',conseil:'Conseil',fiche:'Fiche proposée',image:'Nouvelle image'
};

const endError=()=>Error('Ce partage est terminé.');
const interrupted=()=>new DOMException('Interrompu','AbortError');
const stamp=i=>JSON.stringify([i.name,i.category,i.color,i.imageHash,i.fit,i.material,i.brand,i.size]);
const hint=n=>n>1?n+' propositions de ChatGPT':'Une proposition de ChatGPT';

function latest(item){
 const keys=item?.closeups;
 if(!item?.imageHash||!Array.isArray(keys)||!keys.length||keys.length>6)return '';
 const key=keys.at(-1);
 return typeof key==='string'&&digestPattern.test(key)&&key!==item.sourceHash&&key!==item.imageHash?key:'';
}
function checkPair(pair,item){
 if(!item||pair.id!==item.id||pair.hash!==latest(item)||pair.original!==item.sourceHash||pair.stamp!==stamp(item))
  throw Error('Cette pièce a changé. Rouvre sa fiche et vérifie les deux photos.');
}
// Compatibility for outstanding grants and replies only. New requests
// run in the current OPA! window through the authenticated studio.
export function chatLink({get,scope,context,when,sheet,btn,row,primary,pic,ready,setup,openDraft,notify}){
 let owner=-1,info=null,checking=false,timer,expires,epoch=0,push=false,available=false,local=null;
 let view='',batch=[],only=null,attempt=0,dismissed='';
 const state=()=>!!get()&&!!scope()&&scope()===account.id&&owner===version();
 const here=key=>state()&&key===epoch;
 const selected=()=>!!(info?.active&&local&&live(info.until)&&local.bundle===info.bundle&&local.link===info.link);
 // A status poll rereads IndexedDB, producing a fresh object even when the
 // authorization hasn't changed. Bind an open proof to its account and
 // selection, not the lifetime of that in-memory object.
 const sameSelection=prior=>!!prior&&selected()&&prior.link===local.link&&prior.bundle===local.bundle&&
  prior.since===local.since&&prior.until===local.until&&live(prior.until)&&
  prior.photoScan?.id===local.photoScan?.id&&prior.photoScan?.hash===local.photoScan?.hash;
 const visible=()=>document.querySelector('#sheet[open] [data-chat-view]');
 function resetView(){
  waiting=[];picked=null;view='';batch=[];only=null;
 }
 function reset(){
  owner=-1;epoch++;checking=false;info=null;push=available=false;local=null;attempt=0;dismissed='';
  clearTimeout(timer);clearTimeout(expires);resetView();
  document.getElementById('chat-arrival')?.remove();
 }
 function present(next,title,body){
  view=next;
  sheet(title,`<section class="chatRoom" data-chat-view="${next}">${body}</section>`,'chat');
 }
 // Direct messages are addressed to our signed account. Never mix their
 // natural-language suggestions with a selection's device-only photo keys.
 const directCount=()=>state()&&info?.linked&&Number.isInteger(info.messages)&&info.messages>=1&&info.messages<=12?info.messages:0;
 const directHint=()=>directCount()>1?directCount()+' messages de ChatGPT':'Un message de ChatGPT';
 const messageLink=()=>directCount()?btn('chat-messages',directHint(),icon('chat')+e(directHint()),'secondary directButton'):'';
 const arrival=()=>selected()&&info.count?'p'+info.bundle+':'+info.count:directCount()?'m'+info.latest+':'+info.messages:'';
 let waiting=[],picked=null;
 function messageValid(v){
  if(!v||!/^[a-f0-9]{64}$/.test(v.id)||!live(v.until)||!Number.isFinite(Date.parse(v.sent)))return false;
  const n=v.note;
  if(n&&Object.hasOwn(n,'pieces')&&(!validRows(n.pieces)||n.action==='fiche'&&n.pieces.length!==1))return false;
  if(n?.action==='fiche')return ['top','bottom','shoes','outer','dress','accessory'].includes(n.categorie)&&
   typeof n.nom==='string'&&!!n.nom.trim()&&n.nom.length<=90&&
   Object.entries({couleur:48,marque:65,matiere:85,coupe:70,taille:24}).every(([k,max])=>!(k in n)||typeof n[k]==='string'&&n[k].length<=max);
  return ['journal','tenue','essayer','conseil'].includes(n?.action)&&typeof n.commentaire==='string'&&n.commentaire.length<=420&&
   (!('jour' in n)||typeof n.jour==='string'&&/^20\d\d-\d\d-\d\d$/.test(n.jour)&&shift(n.jour,0)===n.jour);
 }
 const titleOf=n=>n.pieces&&n.action==='fiche'?'Fiche à revoir':({conseil:'Conseil',journal:'Tenue portée',tenue:'Idée de tenue',essayer:'Essayage',fiche:'Nouvelle pièce'})[n.action];
 async function messages(){
  if(!state()||!info?.linked||!uuid(info.link))return setup();
  const link=info.link,origin=visible()||document.querySelector('[data-chat-slot]');
  let list;
  await locked(async check=>{
   const answer=await call('messages',{link});
   if(!check()||origin&&!origin.isConnected)throw interrupted();
   if(!Array.isArray(answer.messages)||answer.messages.length>12||!answer.messages.every(messageValid))
    throw Error('Impossible de vérifier ces messages.');
   list=answer.messages;
  });
  if(!state()||!info?.linked||info.link!==link||origin&&!origin.isConnected||!list)return;
  waiting=list;picked=null;
  if(!waiting.length){status();notify('Tous les messages ont été lus.');return}
  if(waiting.length===1)return showMessage(waiting[0].id);
  present('messages','De ChatGPT',`<div class="group directGroup">${waiting.map(({id,note:n})=>
   row('chat-note',titleOf(n),'chat',(n.nom||n.commentaire).slice(0,100),id)).join('')}</div>
   <small>Les messages restent disponibles sept jours. Rien n’est inscrit dans ton journal automatiquement.</small>`);
 }
 function noteDay(note,sent){
  const origin=day(new Date(sent));
  return note.jour||recordDate(note.commentaire||'',origin,origin);
 }
 function showMessage(id){
  const value=waiting.find(x=>x.id===id);
  if(!state()||!info?.linked||!messageValid(value))throw Error('Ce message n’est plus disponible.');
  picked=value;
  const {note:n,sent,until}=value;
  const card=n.action==='fiche',date=noteDay(n,sent);
  const valid=day()>=date||n.action!=='journal';
  const label=card?'Vérifier la fiche':n.action==='journal'||n.pieces?'Vérifier les pièces':'Trouver dans mon dressing';
  const matches=n.pieces?catalogMatches(get().items,n.pieces,n.action==='journal'):null;
  const items=matches?.map(m=>get().items.find(i=>i.id===m.selected)).filter(Boolean)||[];
  const ambiguous=matches&&items.length!==matches.length;
  const permitted=ready()&&valid&&(card?!ambiguous:get().items.length>0);
  const missing=ambiguous?(card?'La pièce a changé ou existe en plusieurs exemplaires. Vérifie la fiche dans ton dressing.':'Certaines pièces restent à préciser. Tu pourras les choisir.'):'';
  const warnings=matches&&!ambiguous&&['tenue','essayer'].includes(n.action)?assessLook(items,context(date)):[];
  const pictures=matches?`<div class="chatPieces">${matches.map(m=>{
    const found=items.find(i=>i.id===m.selected);
    return found?preview(found):`<div class="chatPiece">${icon('search')}<span>${e(m.phrase)}<small>À préciser</small></span></div>`;
   }).join('')}</div>`:'';
  const details=card?[n.marque,n.couleur,n.matiere,n.coupe,n.taille].filter(Boolean).join(' · '):'';
  const limit=new Date(until).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
  present('note',titleOf(n),`<div class="chatKicker">${icon('chat')} ChatGPT · ${e(when(date))}</div>
   <p class="chatAdvice">${e(card?n.nom:n.commentaire)}</p>${details?'<p>'+e(details)+'</p>':''}
   ${pictures}
   ${warnings.length?`<div class="chatCaution"><strong>À vérifier</strong>${warnings.map(v=>`<p>${e(v)}</p>`).join('')}</div>`:''}
   ${missing&&permitted?`<p>${e(missing)}</p>`:''}
   ${permitted?primary('chat-use',label,card?'next':'search'):`<p>${valid?e(missing||'Termine la configuration du dressing pour utiliser ce message.'):'Tu pourras confirmer les pièces le jour venu.'}</p>`}
   <div class="chatLinks">${waiting.length>1?btn('chat-messages','Tous les messages','Tous les messages','link'):''}
   ${btn('chat-seen','Marquer comme lu','Marquer comme lu','link')}</div>
   <small>Disponible jusqu’au ${e(limit)} à ${time(until)}. Marquer comme lu le retire de la liste.</small>`);
 }
 async function useMessage(read){
  const target=picked,section=visible(),link=info?.link;
  if(!state()||!info.linked||!messageValid(target)||view!=='note'||!section)throw Error('Ce message n’est plus disponible.');
  if(read){
   await locked(async check=>{
    await call('seen',{link,id:target.id});
    if(!check())throw interrupted();
   });
   if(!state()||!info?.linked||info.link!==link||!section.isConnected)return;
   waiting=[];picked=null;
   return directCount()?messages():status();
  }
  // Verify again after a delayed resume, revocation on a different device
  // or an intervening change to the active user.
  let fresh;
  await locked(async check=>{
   const data=await call('messages',{link});
   if(!check()||!section.isConnected)throw interrupted();
   fresh=data.messages?.find(row=>row.id===target.id);
  });
  if(!state()||!section.isConnected||!ready()||!info?.linked||link!==info.link)throw interrupted();
  if(!messageValid(fresh))throw Error('Ce message a déjà été lu ou a expiré.');
  const note=fresh.note;
  const date=noteDay(note,fresh.sent);
  if(note.action==='journal'&&date>day())throw Error('Attends le jour venu pour noter la tenue.');
  dismissed=arrival();badge();
  const matches=note.pieces?catalogMatches(get().items,note.pieces,note.action==='journal'):null;
  let item;
  if(matches&&note.action==='fiche'){
   item=get().items.find(i=>i.id===matches[0].selected);
   if(!item)throw Error('Aucune fiche unique ne correspond. Vérifie ton dressing.');
  }
  await openDraft({draft:note,date,direct:true,target:item,matches});
  if(state()&&!section.isConnected)resetView();
 }
 function badge(){
  const total=selected()&&info.count?info.count:directCount();
  const tag=arrival(),direct=tag.startsWith('m'),label=direct?directHint():hint(total);
  const old=document.getElementById('chat-arrival');
  if(!total)dismissed='';
  if(!total||!ready()||dismissed===tag){old?.remove();return}
  if(old?.dataset.arrival===tag)return;
  old?.remove();
  const badge=document.createElement('aside');
  badge.id='chat-arrival';badge.dataset.arrival=tag;badge.dataset.count=String(total);badge.setAttribute('aria-live','polite');
  badge.innerHTML=btn(direct?'chat-messages':'chat-inbox',label,icon('chat')+`<span>${e(label)}</span>`+icon('next'),'chatJump')+btn('chat-hide','Masquer le rappel',icon('x'),'chatHide');
  document.body.append(badge);
 }
 function stopWatching(){
  clearTimeout(timer);clearTimeout(expires);
 }
 function catalog(){
  const g=info?.catalog;
  if(!info?.linked||!g||!uuid(g.bundle)||!live(g.until)||!Number.isInteger(g.quantity)||g.quantity<1||g.quantity>120)return null;
  return g;
 }
 function catalogSummary(){
  const grant=catalog();
  if(!grant)return '';
  const date=new Date(grant.until).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  return grant.quantity+' fiche'+(grant.quantity>1?'s':'')+' · jusqu’au '+date+' à '+time(grant.until);
 }
 function accessLink(){
  if(catalog())return btn('chat-catalog-stop','Couper l’accès aux fiches','Couper l’accès aux fiches','link');
  return '';
 }
 async function cutCatalog(){
  const current=catalog();
  if(!current)return setup();
  const section=visible()||document.querySelector('[data-chat-slot]'),link=info.link;
  await locked(async check=>{
   const r=await call('withdraw',{link,bundle:current.bundle});
   if(!check())throw interrupted();
   if(!r?.ok)throw Error('Accès à vérifier dans Mon IA.');
   info={...info,catalog:null};
  });
  if(!state()||link!==info.link||section&&!section.isConnected)return;
  if(visible())status();
  notify('Accès aux fiches fermé.'+(info.active?' La sélection de 20 minutes reste ouverte.':''));
 }
 function schedule(){
  stopWatching();
  if(!state())return;
  const until=[info?.active&&info.until,info?.pending&&info.waiting,local?.until,info?.catalog?.until].filter(Boolean).sort((a,b)=>Date.parse(a)-Date.parse(b))[0];
  if(!live(until))return;
  expires=setTimeout(()=>expire().catch(()=>{}),Math.min(1250000,Date.parse(until)-Date.now()+30));
  if(document.hidden||!navigator.onLine||!info?.pending&&!info?.active)return;
  const wait=attempt++<4?4500:attempt<12?8500:17000;
  timer=setTimeout(()=>refresh(),wait);
 }
 async function forget(value){
  if(!state()||!value)return;
  if(local===value)local=null;
  await rememberChat(owner,null,value.bundle).catch(()=>{});
 }
 function noLonger(){
  if(!visible()||!['active','inbox','detail'].includes(view))return;
  resetView();
  present('ended','Partage terminé',`<p>Les pièces ne sont plus accessibles depuis le plugin. Ton dressing est intact.</p>${btn('assistant','Mon IA','Mon IA','secondary')}`);
 }
 async function expire(){
  if(!state()||push)return;
  if(info?.active&&!live(info.until)){info={...info,active:false,count:0,bundle:null};noLonger()}
  if(info?.catalog&&!live(info.catalog.until)){
   info={...info,catalog:null};
   if(visible()&&['manage','active'].includes(view))status();
  }
  if(info?.pending&&!live(info.waiting))info={...info,pending:null,waiting:null};
  if(local&&!live(local.until))await forget(local);
  paint();schedule();
 }
 function card(slot){
  if(!state()||!info?.enabled||!info.linked&&!info.pending){
   slot.hidden=true;slot.replaceChildren();delete slot.dataset.key;return;
  }
  const key=[available,info.link,info.pending,info.messages,info.count,info.catalog?.bundle,info.bundle].join('/');
  if(!slot.hidden&&slot.dataset.key===key)return;
  slot.dataset.key=key;slot.hidden=false;
  const summary=catalog()?catalogSummary():info.active?'Sélection en cours':info.pending?'Liaison en attente':'Accès du compte';
  slot.innerHTML=`<div class="chatLinks">${available?messageLink():''}${info.linked?
   btn('chat-status','Mon accès ChatGPT',icon('chat')+' '+e(summary),'link'):
   btn('chat-cancel','Annuler la liaison','Annuler la liaison','link')}</div>`;
 }
 function paint(){
  for(const slot of document.querySelectorAll('[data-chat-slot]'))card(slot);

  badge();
  if(visible()&&view==='active'){
   if(!info?.active)return noLonger();
   const bar=visible().querySelector('[data-delivery]');
   if(bar){
    const id=[info.count,!!info.called,available].join('/');
    if(bar.dataset.key!==id){bar.dataset.key=id;bar.innerHTML=delivery()}
   }
  }
 }
 async function refresh(force=false){
  if(!state()||push)return;
  if(!navigator.onLine){
   available=false;
   await expire();return;
  }
  if(checking&&!force)return;
  const key=++epoch;
  checking=true;
  if(!info)paint();
  try{
   const current=await edge('opa-chat',{method:'GET'});
   if(!here(key)||push)return;
   const valid=current?.enabled===true&&approved(current.origin)&&current.seal?.kty==='RSA'&&
    (!current.linked||uuid(current.link))&&(!current.pending||uuid(current.pending))&&
    (!current.active||current.linked&&uuid(current.bundle)&&Number.isInteger(current.count)&&current.count>=0&&current.count<=6);
   const previous=info;
   info=valid?current:{enabled:false};available=valid;
   if(previous?.pending&&info.linked)notify('Ton compte ChatGPT est relié.');
   if(previous?.active&&previous.bundle!==info.bundle)noLonger();
   if(previous?.linked&&(!info.linked||previous.link!==info.link)&&visible()&&['choose','manage','messages','note'].includes(view)){
    resetView();present('ended','Liaison modifiée',btn('assistant','Vérifier la liaison','Vérifier la liaison','primary'));
   }
   const saved=await chatSession(owner);
   if(!here(key))return;
   local=saved;
   if(local&&(!live(local.until)||!info.enabled||local.link!==info.link||
     info.active&&local.bundle!==info.bundle||!info.active&&Date.now()-local.since>45000))await forget(local);
   if(here(key)&&info.active&&!live(info.until))await expire();
  }catch(err){
   if(!here(key))return;
   available=false;
   if(force&&info?.enabled)notify('Vérification indisponible. Réessaie sous Mon IA.');
  }finally{
   if(here(key)){checking=false;paint();schedule()}
  }
 }
 async function boot(){
  reset();
  if(!scope()||scope()!==account.id)return;
  owner=version();
  await refresh();
 }
 function resume(){
  if(document.hidden){clearTimeout(timer);return}
  if(!state())return;
  if(info?.linked||info?.pending||info?.active||local||!available||document.querySelector('[data-chat-slot]'))refresh(true);
 }

 function delivery(){
  if(!available)return '<p role="status">Relance la vérification dès que tu es en ligne.</p>';
  if(!selected())return '<p>Rouvre OPA! sur l’appareil utilisé pour l’envoi afin de lire les propositions.</p>';
  if(info.count)return primary('chat-inbox',hint(info.count),'chat');
  return '<p role="status">Aucune nouvelle réponse.</p>';
 }
 function status(){
  if(!info?.linked)return setup();
  const active=info.active;
  present(active?'active':'manage','Mes accès',`
   <div class="chatKicker">${icon('chat')} Compte ChatGPT relié</div>
   ${catalog()?`<div class="catalogSummary"><strong>${e(catalogSummary())}</strong><p>L’accès temporaire aux fiches peut être arrêté à tout moment.</p>${accessLink()}</div>`:''}
   ${active?`<h3>Partage jusqu’à ${time(info.until)}</h3>
   ${selected()?`<p>${countLine(local)} · ${e(when(local.date))}</p>`:''}
   <div data-delivery aria-live="polite">${delivery()}</div>
   <div class="chatLinks">${btn('chat-refresh','Actualiser les résultats','Actualiser','link')}${btn('chat-stop','Arrêter le partage','Arrêter le partage','link')}</div>`:''}
   ${messageLink()}
   <details><summary>Gérer ma connexion</summary><p>La déconnexion ferme aussi l’accès au studio privé et les échanges en attente.</p>
   ${btn('chat-unlink','Délier ChatGPT','Délier ChatGPT','danger')}</details>`);
 }
 function countLine(data){
  const length=Object.keys(data.refs).length,n=data.photoRefs.length;
  return [length?length+' fiche'+(length>1?'s':''):'',n?n+' photo'+(n>1?'s':''):''].filter(Boolean).join(' · ');
 }

 async function locked(task){
  if(!state()||push)throw interrupted();
  const current=++epoch;
  push=true;checking=false;stopWatching();
  try{
   await task(()=>here(current));
  }finally{
   if(here(current)){
    push=false;attempt=0;await refresh(true);
   }
  }
 }

 function verifyScan(current,stored){
  if(!stored||!current||current.hash!==(stored.sourceHash||stored.imageHash)||current.stamp!==stamp(stored))
   throw Error('Cette pièce a changé. Rouvre la fiche avant de partager.');
 }

 function keys(){
  if(!info?.active||!live(info.until)||!uuid(info.link)||!uuid(info.bundle))throw endError();
  return {link:info.link,bundle:info.bundle};
 }
 function resolve(draft,session){
  const read=r=>{
   const id=session.refs[r],item=get().items.find(i=>i.id===id);
   if(session.photoScan)verifyScan(session.photoScan,item);
   if(session.pair)checkPair(session.pair,item);
   if(!item||stamp(item)!==session.shown[Number(r.slice(1))-1])throw Error('Cette pièce a changé. Choisis-la à nouveau avant de continuer.');
   return item;
  };
  let target=null,pieces=(draft.pieces||[]).map(read);
  if(draft.ref==='portrait'||draft.ref==='essayage'){
   if(!session.anchor||get().avatar?.hash!==session.anchor||session.identity&&session.identity!==likeness(get().avatar))throw Error('Ta silhouette a changé. Relance l’essayage.');
   if(draft.ref==='essayage'){
    const keyOf=id=>Object.keys(session.refs).find(k=>session.refs[k]===id);
    pieces=session.look.map(id=>read(keyOf(id)));
    if(!pieces.length||pieces.some(i=>!i.imageHash))throw endError();
   }
  }else if(draft.ref&&draft.ref!=='nouvelle')target=read(draft.ref);
  if(pieces.some(i=>i.available===false)&&draft.action!=='journal')throw Error('Une pièce est indisponible. Rends-la disponible avant de continuer.');
  return {target,pieces};
 }
 const preview=i=>`<div class="chatPiece"><span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.color].filter(Boolean).join(' · '))}</small></span></div>`;
 async function inbox(){
  if(!selected())return status();
  const snapshot=local,current=visible()||document.querySelector('[data-chat-slot]');
  const key=epoch;
  const request=keys();
  const incoming=await call('inbox',request);
  if(!here(key)||!selected()||local!==snapshot||current&&!current.isConnected)throw interrupted();
  if(incoming.bundle!==snapshot.bundle||!Array.isArray(incoming.drafts)||incoming.drafts.length>6)throw endError();
  const next=[];
  for(const draft of incoming.drafts)next.push(await readDraft(snapshot,draft));
  if(!here(key)||!selected()||local!==snapshot||current&&!current.isConnected)throw interrupted();
  batch=next;info.count=batch.length;badge();
  if(!batch.length)return status();
  if(batch.length===1)return detail(batch[0].id);
  if(snapshot.photoScan&&batch.length===2&&batch.every(d=>d.ref==='p1')&&batch.some(d=>d.action==='fiche')&&batch.some(d=>d.action==='image'))
   return detail(batch.find(d=>d.action==='image').id);
  present('inbox','Propositions',`<div class="group">${batch.map(d=>row('chat-detail',text[d.action],d.action==='image'?'photo':'chat',(d.nom||d.commentaire||'Vérifier le résultat').slice(0,112),d.id)).join('')}</div>
   ${btn('chat-status','Gérer le partage','Gérer le partage','link')}`);
 }
 async function detail(id){
  const draft=batch.find(d=>d.id===id),session=local;
  if(!selected()||!draft)throw endError();
  let content='',title='Voir la tenue',error='';
  if(draft.action==='journal')title='Vérifier la tenue';
  if(draft.action==='essayer')title='Ouvrir l’essayage';
  if(draft.action==='conseil')title='';
  let file,card=null;
  const boundary=visible()||document.querySelector('[data-chat-slot]');
  try{
   if(session.pair)checkPair(session.pair,await savedItem(session.pair.id));
   const {target,pieces}=resolve(draft,session);
   content=`<div class="chatPieces">${pieces.map(preview).join('')}</div>`;
   if(['tenue','essayer'].includes(draft.action)){
    const {c:ctx,active}=requestContext(pieces,context(session.date),session.asked||'');
    const warnings=assessLook(pieces,ctx);
    if(active.length!==pieces.length)warnings.unshift('Tu avais écarté une de ces pièces dans ta demande.');
    if(warnings.length)content+=`<div class="chatCaution"><strong>À vérifier</strong>${warnings.map(w=>`<p>${e(w)}</p>`).join('')}</div>`;
   }
   if(draft.action==='fiche'){
    title=target?'Revoir la fiche':'Préparer la fiche';
    content=`${target?preview(target):''}<h3>${e(draft.nom)}</h3>
      <p>${e([draft.marque,draft.couleur,draft.matiere,draft.coupe,draft.taille].filter(Boolean).join(' · '))}</p>`;
   }
   if(session.photoScan&&draft.action==='fiche'&&batch.length===1)
    content+=`<p>La fiche est arrivée seule. Pour recevoir la photo sur la même pièce, attends le rendu avant de modifier la fiche.</p>${btn('chat-inbox','Vérifier le retour de la photo','Vérifier le retour de la photo','secondary')}`;
   if(draft.action==='image'){
    const url='data:'+draft.type+';base64,'+draft.data;
    file=await checkedImage(fromDataURL(url),true);
    if(file.type!==draft.type)throw Error('Format de l’image incorrect.');
    const original=session.useBody===true&&get().avatar&&session.identity===likeness(get().avatar)?bodySource(get().avatar):'';
    const scan=session.photoScan;
    const newImage=draft.ref==='nouvelle'&&session.source?await asDataURL(await thumbnail(await checkedImage(new Blob([session.source])),1000)):'';
    const before=scan?`<img alt="Photo d’origine" data-asset="${e(scan.hash)}">`:
     target?pic(target):draft.ref==='nouvelle'?newImage?`<img alt="Photo d’origine" src="${newImage}">`:'':`<img alt="Référence partagée" data-asset="${e(original||session.anchor)}">`;
    if(scan&&target){
     verifyScan(scan,await savedItem(scan.id));
     if([scan.hash,target.imageHash].includes(await digest(file)))throw Error('L’image reçue est identique. Ta photo reste en place.');
     if(batch.length===2)card=batch.find(d=>d.action==='fiche'&&d.ref===draft.ref);
    }
    title=scan?'Essayer sur ma fiche':'Comparer et vérifier';
    content=`<div class="chatComparison">${before}<img src="${url}" alt="Image proposée par ChatGPT"></div>${scan?'':target?preview(target):content}`;
    if(scan)content=`<div class="catLabels"><span>Original</span><span>ChatGPT</span></div>`+content+
     btn('chat-zoom','Agrandir les photos',icon('expand')+'Agrandir les photos','link catInspect')+
     (card?`<label class="check"><input type="checkbox" id="cat-card"><span>Reprendre aussi la fiche<small>${e([card.nom,categories[card.categorie],card.couleur,card.marque,card.matiere,card.taille,card.coupe].filter(Boolean).join(' · '))}</small></span></label>`:'');
   }
  }catch(err){error=err.message||'Vérifie la sélection.';title=''}
  if(!sameSelection(session)||boundary&&!boundary.isConnected)throw interrupted();
  only={session,draft,file,card};
  present('detail',text[draft.action],`<div class="chatKicker">${icon('chat')} ChatGPT · ${e(when(session.date))}</div>
   ${draft.commentaire?`<p class="chatAdvice">${e(draft.commentaire)}</p>`:''}
   ${error?`<p>${e(error)}</p>`:content}
   ${title?primary('chat-apply',title,'next'):''}
   ${title?'<small>Tu pourras ajuster le résultat avant de l’enregistrer.</small>':''}
   <div class="chatLinks">${btn('chat-skip','Fermer cette proposition',draft.action==='conseil'?'J’ai lu':'Écarter','link')}
   ${btn(batch.length>1?'chat-inbox':'chat-status','Revenir','Revenir','link')}</div>`);
 }
 async function decide(apply){
  const item=only;
  if(!sameSelection(item?.session)||view!=='detail')throw endError();
  const {draft,session,file}=item;
  const card=apply&&item.card&&visible()?.querySelector('#cat-card')?.checked?item.card:null;
  let opened=false;
  await locked(async check=>{
   const ids=keys();
   if(apply){
    // The same account may have revoked access in another tab or device.
    const valid=await edge('opa-chat',{method:'GET'});
    if(!check()||only!==item)throw interrupted();
    if(!valid.enabled||!valid.active||valid.bundle!==ids.bundle||valid.link!==ids.link||!live(valid.until))throw endError();
    if(session.pair)checkPair(session.pair,await savedItem(session.pair.id));
    const {target,pieces}=resolve(draft,session);
    const source=draft.ref==='nouvelle'&&session.source?await checkedImage(new Blob([session.source])):null;
    if(!check()||only!==item||!selected())throw interrupted();
    if(session.photoScan&&target)verifyScan(session.photoScan,await savedItem(target.id));
    if(!check()||only!==item||!selected())throw interrupted();
    await openDraft({draft:card?{...card,...draft}:draft,target,pieces,source,file,date:session.date});
    opened=true;
   }
   if(!check())return;
   try{await call('ack',{...ids,id:draft.id});if(card)await call('ack',{...ids,id:card.id})}
   catch(err){if(!opened)throw err;notify('Proposition ouverte. La confirmation reste en attente.')}
  });
  if(!state())return;
  if(opened){resetView();return}
  if(only!==item)return;
  resetView();
  if(selected()&&info.count)return inbox();
  status();
 }
 async function action(a){
  const verb=a.slice(5);
  if(!state())return setup();
  if(verb==='hide'){dismissed=arrival();badge();return}
  if(verb==='messages')return messages();
  if(verb==='use'||verb==='seen')return useMessage(verb==='seen');
  if(verb==='refresh'){attempt=0;return refresh(true)}
  if(!info?.enabled)return setup();
  if(verb==='status')return status();
  if(verb==='catalog-stop')return cutCatalog();

  if(verb==='zoom'){
   const host=visible();
   if(view!=='detail'||!host||!sameSelection(only?.session)||!local.photoScan||!only.file)throw endError();
   return inspectGarment(host,local.photoScan.hash,only.file);
  }
  if(verb==='inbox')return inbox();
  if(verb==='apply'||verb==='skip')return decide(verb==='apply');
  if(verb==='detail')return;
  if(!['unlink','stop','cancel'].includes(verb))return;
  const prompt=verb==='unlink'?'Délier ChatGPT et fermer les partages et messages en attente ?':
   verb==='stop'&&info.count?'Arrêter le partage et fermer les propositions en attente ?':'';
  if(prompt&&!confirm(prompt))return;
  const previous=info;
  const boundary=visible();
  await locked(async check=>{
   if(verb==='cancel'&&uuid(previous.pending))await call('cancel',{ticket:previous.pending});
   else if(verb==='stop'||verb==='unlink'){
    if(!uuid(previous.link))throw endError();
    await call(verb,verb==='stop'?keys():{link:previous.link});
    if(check()){
     info={...previous,active:false,bundle:null,count:0,...(verb==='unlink'?{linked:false,link:null}:{})};
     await forget(local);
    }
   }
  });
  if(!state()||boundary&&!boundary.isConnected&&!visible())return;
  if(verb==='stop'||verb==='unlink'){resetView();setup();notify(verb==='stop'?'Accès aux pièces fermé.':'ChatGPT délié.')}
 }
 async function beforeLogout(){
  if(!state()||!selected()&&!info?.pending&&!catalog())return;
  try{
   if(catalog())await call('withdraw',{link:info.link,bundle:catalog().bundle});
   if(selected()){
    await call('stop',keys());
    if(state())await forget(local);
   }else if(info?.pending)await call('cancel',{ticket:info.pending});
  }catch{
   if(!confirm('Le partage peut rester accessible jusqu’à son expiration. Te déconnecter quand même ?'))throw interrupted();
  }
 }
 async function returnToApp(){
  if(!state())return;
  const before=owner;
  await refresh(true);
  if(!state()||before!==owner||document.querySelector('dialog[open]'))return;
  if(available&&directCount()&&!(selected()&&info?.count))return messages();
  if(available&&info?.active){
   status();
   if(selected()&&info.count)await inbox();
  }else if(!document.querySelector('[data-assistant]'))setup();
 }
 return {boot,reset,resume,resetView,refresh,beforeLogout,returnToApp,panel:force=>{paint();if(!checking||force&&!info)refresh()},
  async action(a,id){if(a==='chat-detail')return detail(id);if(a==='chat-note')return showMessage(id);return action(a)}};
}
