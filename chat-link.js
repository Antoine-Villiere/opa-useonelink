import {edge,account} from './account.js?opa=a95277a73ae97fad';
import {version,digest,digestPattern,savedItem,chatSession,rememberChat,media,thumbnail,privateJPEG,asDataURL,checkedImage,fromDataURL} from './vault.js?opa=a95277a73ae97fad';
import {selectionData,sealSelection,readDraft} from './chat-packet.js?opa=a95277a73ae97fad';
import {esc as e,clean,day,shift,categories} from './local.js?opa=a95277a73ae97fad';
import {icon} from './icons.js?opa=a95277a73ae97fad';
import {inspectGarment} from './catalogue.js?opa=a95277a73ae97fad';
import {assessLook} from './stylist.js?opa=a95277a73ae97fad';
import {matchPhrases,recordDate,requestContext} from './wardrobe-talk.js?opa=a95277a73ae97fad';
import {copyIndex} from './photos.js?opa=a95277a73ae97fad';
import {chosenFace,likeness,bodySource} from './silhouettes.js?opa=a95277a73ae97fad';
import {catalogData,catalogMatches,validRows} from './chat-catalog.js?opa=a95277a73ae97fad';

const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
const approved=x=>typeof x==='string'&&/^https:\/\/opa-mon-styliste\.[a-z0-9-]+\.chatgpt\.site$/.test(x);
const live=stamp=>Number.isFinite(Date.parse(stamp))&&Date.parse(stamp)>Date.now();
const time=stamp=>new Date(stamp).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const call=(intent,details={})=>edge('opa-chat',{payload:{intent,details}});
const text={
 tenue:'Tenue proposée',journal:'Pour le journal',essayer:'À essayer',conseil:'Conseil',fiche:'Fiche proposée',image:'Nouvelle image'
};
const link=(href,title,cl='primary')=>`<a class="${cl}" target="_blank" rel="noopener noreferrer" href="${e(href)}">${e(title)}${icon('next')}</a>`;
const opt=(name,copy,sub='')=>`<label class="check"><input type="checkbox" name="${name}"><span>${e(copy)}${sub?`<small>${e(sub)}</small>`:''}</span></label>`;
const endError=()=>Error('Ce partage est terminé. Rouvre Mon IA pour choisir les pièces.');
const interrupted=()=>new DOMException('Interrompu','AbortError');
const stamp=i=>JSON.stringify([i.name,i.category,i.color,i.imageHash,i.fit,i.material,i.brand,i.size]);
const hint=n=>n>1?n+' propositions de ChatGPT':'Une proposition de ChatGPT';
// The detail is never a separate photo or a second item. The regular p1
// view includes it only on an explicit, single-item request.
const pairHint='Sur p1, une seule pièce apparaît en entier à gauche et en gros plan à droite. Si je demande une image, rends une seule vue complète.';
const pairLimit=360-pairHint.length-1;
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
async function pairPhoto(main,detail,guard){
 // Decode one source at a time without cropping or changing its aspect
 // ratio. media() verifies the bytes against each expected SHA-256.
 const canvas=document.createElement('canvas'),width=800,height=960,gap=12;
 canvas.width=width*2+gap;canvas.height=height;
 try{
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f8f7f4';ctx.fillRect(0,0,canvas.width,height);
  ctx.fillStyle='#d7d5d1';ctx.fillRect(width,0,gap,height);
  ctx.imageSmoothingQuality='high';
  for(const [index,key] of [main,detail].entries()){
   guard();
   const file=await checkedImage(await media(key));
   guard();
   const pic=new Image(),url=URL.createObjectURL(file);
   try{
    pic.src=url;await pic.decode();guard();
    const w=pic.naturalWidth,h=pic.naturalHeight;
    if(!w||!h||w*h>6e7)throw Error('La photo est trop grande.');
    const scale=Math.min(width/w,height/h);
    ctx.drawImage(pic,index*(width+gap)+(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale);
   }finally{pic.removeAttribute('src');URL.revokeObjectURL(url)}
  }
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
  if(!jpeg)throw Error('Impossible de réunir les deux vues.');
  const clean=await privateJPEG(jpeg);
  guard();
  return clean.size<=2120000?(await asDataURL(clean)).split(',')[1]:photoData(clean,1250,2120000);
 }finally{canvas.width=canvas.height=1}
}
async function photoData(blob,side,max){
 const file=await checkedImage(blob);
 for(let size=side;size>=240;size=Math.floor(size*.78)){
  const jpeg=await privateJPEG(await thumbnail(file,size,true));
  if(jpeg.size<=max)return (await asDataURL(jpeg)).split(',')[1];
 }
 throw Error('Cette image est trop lourde. Choisis moins de photos.');
}

// This is an inbox, not an API login. It cannot run the model or send a photo
// on its own. Pairing, sending and applying the reply are distinct decisions.
export function chatLink({get,scope,look,context,when,sheet,btn,row,primary,pic,ready,setup,choose,openDraft,notify,photo,fitIds}){
 let owner=-1,info=null,checking=false,timer,expires,epoch=0,push=false,available=false,local=null;
 let view='',plan=null,batch=[],only=null,attempt=0,dismissed='';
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
  waiting=[];picked=null;view='';plan=null;batch=[];only=null;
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
  if(!ready()||!get().items.some(i=>i.available!==false&&!i.archived))return '';
  return btn('chat-catalog','Choisir mes fiches pour sept jours','Accès aux fiches · 7 jours','link');
 }
 async function shareCatalog(form,current){
  if(catalog())return status();
  const button=form.querySelector('button[type=submit]'),title=button.innerHTML;
  const rows=current.all.filter(i=>current.chosen.has(i.id));
  if(rows.length!==current.chosen.size||!rows.every(i=>get().items.includes(i)))throw endError();
  const library=catalogData(rows,get().trouserLimit);
  const link=info.link;
  button.disabled=true;button.classList.add('chatWorking');button.textContent='Chiffrement des fiches…';
  try{
   await locked(async check=>{
    const {bundle,packet}=await sealSelection(info.seal,library);
    if(!check()||plan!==current||!form.isConnected||info.link!==link)throw interrupted();
    const now=current.all.filter(i=>current.chosen.has(i.id));
    if(!now.every(i=>get().items.includes(i))||JSON.stringify(catalogData(now,get().trouserLimit))!==JSON.stringify(library))
     throw Error('Les fiches ont changé. Vérifie ta sélection.');
    const res=await call('catalog',{link,bundle,packet,quantity:rows.length});
    if(!check())throw interrupted();
    if(!res?.ok||res.catalog?.bundle!==bundle||!live(res.catalog.until))throw Error('Accès à vérifier dans Mon IA.');
    info={...info,catalog:res.catalog};
   });
   if(state()&&plan===current&&form.isConnected){resetView();status()}
  }finally{
   if(form.isConnected){button.disabled=false;button.classList.remove('chatWorking');button.innerHTML=title}
  }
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
  if(!state()||info?.enabled===false||!info&&!checking&&get().assistantMode!=='chat'&&!navigator.onLine){
   slot.hidden=true;slot.replaceChildren();return;
  }
  const initial=!get().assistantMode||!get().onboarded&&!get().items.length;
  const key=[initial,view,available,checking&&!info,navigator.onLine,info?.enabled,info?.pending,info?.link,info?.called,info?.count,info?.messages,info?.catalog?.bundle,info?.bundle,!!selected()].join('/');
  if(slot.dataset.key===key)return;
  slot.dataset.key=key;
  slot.hidden=false;
  if(!info?.enabled){
   slot.innerHTML=checking?'<p class="aiSummary" role="status">Vérification de ChatGPT…</p>':
    `<div class="chatCard"><div class="chatTitle">${icon('chat')}<strong>ChatGPT</strong><small>À vérifier</small></div><p>${navigator.onLine?'Le service ne répond pas pour le moment.':'Connexion requise pour les échanges avec ChatGPT.'}</p>${btn('chat-refresh','Vérifier ChatGPT','Réessayer','link')}</div>`;return;
  }
  const connected=info.linked,request=info.pending&&live(info.waiting);
  const status=!available?'Hors ligne':connected?info.called?'Relié · vérifié':'Relié':request?'En attente':'Plugin privé';
  let body='';
  if(!available)body=`<p>Reviens en ligne pour utiliser ChatGPT.</p>${btn('chat-refresh','Réessayer','Réessayer','link')}`;
  else if(request){
   const url=new URL(info.origin);url.searchParams.set('connect',info.pending);
   body=`<p>Confirme avec ton compte ChatGPT puis reviens ici. Lien valable jusqu’à ${time(info.waiting)}.</p>
    ${link(url.href,'Continuer avec ChatGPT')}
    <div class="chatLinks">${btn('chat-refresh','Vérifier la liaison','Vérifier','link')}${btn('chat-cancel','Annuler la liaison','Annuler','link')}</div>`;
  }else if(!connected)body=`<p>Retrouve tes pièces dans une conversation avec OPA!. Tu choisis ce que tu montres.</p>
   ${primary('chat-begin','Relier ChatGPT','chat')}`;
  else if(info.active)body=`<p>Ta sélection reste accessible jusqu’à ${time(info.until)}.</p>
   ${info.count&&selected()?primary('chat-inbox',hint(info.count),'chat'):primary('chat-status','Voir le partage','chat')}`;
  else if(catalog())body=`<p>${e(catalogSummary())}</p>
   ${initial?primary('chat-continue','Continuer vers mon dressing','check'):primary('chat-status','Mon accès ChatGPT','chat')}`;
  else body=`<p>${initial?'Aucune photo envoyée. Sélectionne les pièces après l’import.':'Choisis les pièces que tu veux montrer à ChatGPT.'}</p>
   ${initial?primary('chat-continue','Continuer vers mon dressing','check'):primary('chat-choose','Choisir des pièces','chat')}`;
  slot.innerHTML=`<div class="chatCard"><div class="chatTitle">${icon('chat')}<strong>ChatGPT</strong><small>${status}</small></div>
   ${available?messageLink():''}${body}${connected&&!info.active&&available?`<div class="chatLinks">${initial&&!catalog()?'':accessLink()}${initial||!catalog()?btn('chat-status','Gérer la liaison','Gérer la liaison','link'):''}</div>`:''}</div>`;
 }
 function paint(){
  for(const slot of document.querySelectorAll('[data-chat-slot]'))card(slot);
  for(const slot of document.querySelectorAll('[data-chat-entry]')){
   const next=entry(slot.dataset.chatEntry);
   if(slot.firstElementChild?.dataset.a!==next.match(/data-a="([^"]+)"/)?.[1]&&!slot.contains(document.activeElement))slot.innerHTML=next;
  }
  const line=document.querySelector('[data-a="assistant"].row small');
  if(line&&info?.enabled)line.textContent=info.linked?'ChatGPT relié':'Relier ChatGPT';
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
 function entry(kind='general'){
  if(!state()||!info?.enabled)return '';
  if(info.active)return btn('chat-status','Mon partage ChatGPT',icon('chat')+'Mon partage ChatGPT','secondary');
  if(!info.linked)return btn('assistant','Relier ChatGPT',icon('chat')+'Relier ChatGPT','secondary');
  const label=kind==='fit'?'Essayer avec ChatGPT':kind==='portrait'?'Revoir avec ChatGPT':kind==='piece'?'Revoir avec ChatGPT':kind==='new'?'Identifier avec ChatGPT':'Demander à ChatGPT';
  return btn('chat-'+kind,label,icon('chat')+label,'secondary');
 }
 function shortcut(kind='general'){return `<div data-chat-entry="${e(kind)}">${entry(kind)}</div>`}
 function delivery(){
  if(!available)return '<p role="status">Relance la vérification dès que tu es en ligne.</p>';
  if(!selected())return '<p>Rouvre OPA! sur l’appareil utilisé pour l’envoi afin de lire les propositions.</p>';
  if(info.count)return primary('chat-inbox',hint(info.count),'chat');
  return `<p role="status" class="chatWait">${info.called&&Date.parse(info.called)>=local.since?'Plugin contacté. Les propositions arriveront ici.':'En attente du plugin ChatGPT…'}</p>`;
 }
 function status(){
  if(!info?.linked)return setup();
  const active=info.active;
  const scan=selected()&&local.photoScan;
  const management=`<details><summary>Gérer la connexion</summary>
    <p>${info.called?'Dernier contact du plugin à '+time(info.called)+'.':'Le plugin n’a pas encore appelé OPA!.'}</p>
    ${link('https://chatgpt.com/plugins?view=personal','Mes plugins ChatGPT','link')}
    ${btn('chat-unlink','Délier ChatGPT','Délier ChatGPT','danger')}</details>`;
  present(active?'active':'manage','ChatGPT',`
   <div class="chatKicker">${icon('chat')}${active?'Accès jusqu’à '+time(info.until):'Compte relié'}</div>
   ${catalog()?`<div class="catalogSummary"><strong>${e(catalogSummary())}</strong><p>${active?'Cette liste reprendra après le partage en cours.':'Dans ChatGPT, choisis @OPA! · Mon styliste. Tes fiches sont accessibles même si OPA! est fermée.'}</p>${accessLink()}</div>`:''}
   ${active?`<h3>${scan?'Photo prête pour ChatGPT':'Ta sélection est prête.'}</h3>
   ${selected()?`<p>${countLine(local)} · ${e(when(local.date))}</p>`:''}
   <p>Dans une nouvelle discussion, tape <strong>@</strong> et choisis <strong>OPA! · Mon styliste</strong>. ${selected()&&local.asked?scan?'Demande la photo catalogue. Les consignes sont jointes. Reviens ici pour comparer le résultat.':'Ta demande accompagne la sélection.':'Indique ce que tu veux porter.'}</p>
   ${link('https://chatgpt.com/','Ouvrir ChatGPT')}
   <div data-delivery aria-live="polite">${delivery()}</div>
   <div class="chatLinks">${btn('chat-refresh','Actualiser les résultats','Actualiser','link')}${btn('chat-stop','Arrêter le partage','Arrêter le partage','link')}</div>`:
   `${catalog()?link('https://chatgpt.com/','Ouvrir ChatGPT'):'<p>Choisis ce que le plugin pourra lire. Tu peux aussi lui envoyer un message depuis ChatGPT.</p>'}
   ${get().assistantMode?catalog()?btn('chat-choose','Partager pendant vingt minutes','Partager 20 minutes','secondary'):primary('chat-choose','Choisir des pièces','chat'):btn('assistant','Mon IA','Continuer','primary')}${catalog()?'':accessLink()}`}
   ${messageLink()}${management}`);
 }
 function countLine(data){
  const length=Object.keys(data.refs).length,n=data.photoRefs.length;
  return [length?length+' fiche'+(length>1?'s':''):'',n?n+' photo'+(n>1?'s':''):''].filter(Boolean).join(' · ');
 }
 function choosePieces(kind='general'){
  if(!info?.linked||!get()?.assistantMode)return setup();
  if(info.active)return status();
  const editor=document.getElementById('editor');
  const week=kind==='catalog';
  if(week&&catalog())return status();
  const task=document.getElementById('adv-form')?.dataset.mode||'';
  const typed=document.querySelector('#adv-form textarea')?.value||'';
  const initialDate=context().date;
  const ctx=context(recordDate(typed,initialDate));
  const id=kind==='piece'?editor?.dataset.id:null;
  const portraitOnly=kind==='portrait';
  const list=portraitOnly?[]:get().items.filter(i=>i.available!==false&&!i.archived||i.id===id);
  if(week&&!list.length)throw Error('Ajoute une pièce disponible avant de continuer.');
  const ids=new Set(list.map(i=>i.id));
  const dated=['general','choose'].includes(kind);
  const forDate=(d,q)=>{
   const base=kind==='fit'?fitIds():dated&&task==='record'&&q.trim()&&d<=day()?
    matchPhrases(get(),q,d).map(m=>m.selected):look(d,q);
   return [...new Set((base||[]).filter(k=>ids.has(k)))];
  };
  const current=portraitOnly?[]:forDate(ctx.date,typed);
  if(editor?.dataset.dirty||editor&&kind==='piece'&&photo())throw Error('Enregistre tes changements pour les proposer à ChatGPT.');
  if(editor&&kind==='new'&&photo())current.length=0;
  const single=id&&ids.has(id);
  const chosen=week?[]:single?[id]:['new','portrait'].includes(kind)?[]:current;
  const source=single?list.find(i=>i.id===id):null;
  const avatar=get().avatar;
  const original=avatar?.generated&&['portrait','fit'].includes(kind)?bodySource(avatar):'';
  const alternate=original&&original!==avatar.hash?original:'';
  const selectRef=(hash,value,label)=>`<label><input type="radio" name="support" value="${value}" ${value==='avatar'?'checked':''}><img data-asset="${e(hash)}" alt="" decoding="async"><span>${label}</span></label>`;
  const snapshot=plan={alternate,all:list,chosen:new Set(chosen),current,ctx,avatar:avatar?.hash,identity:avatar?likeness(avatar):'',face:['portrait','fit'].includes(kind)?chosenFace(avatar):'',kind,limit:28,sourceId:source?.id,photo:kind==='new'&&editor?photo():null};
  const detail=latest(source);
  if(detail)snapshot.pair={hash:detail,id,original:source.sourceHash,stamp:stamp(source)};
  const isNew=kind==='new';
  const label=week?'Mes fiches':kind==='portrait'?'Ma silhouette':single?'Améliorer cette pièce':isNew?'Identifier une pièce':kind==='fit'?'Essayer ma tenue':'Ma sélection';
  const wanted=typed||({record:'Prépare un brouillon de journal avec les pièces que je décris.',usage:'Analyse ma rotation et les pièces que j’oublie.',gaps:'Quels basiques compléteraient ma garde-robe sans doublon ?'}[task]||'');
  const purpose=portraitOnly?'Recrée ma silhouette en pied. Garde la forme de mon visage, de ma mâchoire et de mon menton.':single?'Vérifie cette fiche et les détails de la pièce.':isNew?'Identifie cette pièce et prépare une fiche.':kind==='fit'?'Essaie cette tenue sur ma silhouette en respectant chaque pièce.':wanted;
  present('choose',label,`<form id="chat-share"${week?' class="catalogForm"':''}>
   ${week?`<div class="chatKicker">${icon('chat')} ChatGPT · 7 jours</div><p>Choisis les pièces à retrouver dans ChatGPT quand OPA! est fermée.</p>`:`<div class="chatKicker">${icon('chat')} ChatGPT · <span data-target>${e(when(ctx.date))}</span></div>
   <label>Ma demande<textarea name="question" rows="2" maxlength="360" placeholder="${portraitOnly?'Une précision sur le visage ou le corps…':'Un bureau décontracté, sans logo…'}">${e(purpose)}</textarea></label>`}
   ${list.length?`<details class="chatPicker" ${!chosen.length&&!isNew?'open':''}>
    <summary><span data-total></span><span data-strip></span></summary>
    <label class="chatSearch"><span class="visually">Chercher une pièce</span><input name="query" type="search" placeholder="Nom, marque, couleur" autocomplete="off" maxlength="100"></label>
    <div class="chatOptions">
    ${dated||current.length?btn('chat-look','Ma tenue','Ma tenue','chip'):''}
    ${list.length<=120?btn('chat-all','Tout le dressing disponible','Tout ('+list.length+')','chip'):''}
    ${btn('chat-none','Aucune pièce','Aucune','chip')}</div>
    <div data-pick></div></details>`:''}
   ${week?`<p class="catalogScope">Noms, marques, catégories, couleurs et limites par semaine. Aucune photo, note ou date de ton journal.</p>`:`<div class="chatChoices">
    ${list.length?opt('photos','Photos des pièces','Visuels réduits · 10 maximum'):''}
    ${source?.sourceHash&&source.sourceHash!==source.imageHash?opt('original','Utiliser la photo d’origine','Une copie réduite remplacera le visuel de cette pièce'):''}
    ${detail?`<label class="check chatCloseup"><input type="checkbox" name="closeup" value="${detail}" autocomplete="off"><span>Joindre le dernier gros plan<small>À droite de la pièce, dans la même image.</small></span><img data-asset="${detail}" alt="" decoding="async"></label>`:''}
    ${avatar?.hash?opt('portrait','Ma silhouette',alternate?'Choisis l’image du corps':'Une copie réduite de ta référence'):''}
    ${alternate?`<div class="chatAnchorOptions" data-support role="radiogroup" aria-label="Référence de silhouette à partager" hidden>
     ${selectRef(snapshot.avatar,'avatar','Avatar')+selectRef(alternate,'body','Photo en pied')}
     <small>Seule la photo choisie sera partagée pour le corps.</small>
    </div>`:''}
    ${snapshot.face?opt('visage','Mon portrait','En plus de la silhouette, une copie réduite du visage choisi'):''}
    ${portraitOnly?'':`<label class="chatUpload">${icon('photo')}<span>${isNew?'Photographier ou choisir la pièce':'Joindre une nouvelle pièce'}</span><input type="file" accept="image/*" name="nouvelle" class="visually"></label>
    <div data-added hidden></div>`}
   </div>
   ${list.length?`<details ${['record','usage','gaps'].includes(task)?'open':''}><summary>Préciser les informations</summary><div class="chatChoices">
    ${opt('details','Matières, coupes et tailles')}
    ${opt('stats','Fréquence de port','Nombre de jours confirmés, sans les dates')}
    <div data-journal ${ctx.date>day()?'hidden':''}>${opt('journal','Proposer un brouillon de journal','Il faudra le valider dans OPA!.')}</div>
    </div></details>`:''}`}
   <div class="chatSubmit"><div class="chatRecap" aria-live="polite" data-recap></div>
   <button class="primary" type="submit">${icon('chat')}${week?'Autoriser 7 jours':'Partager 20 minutes'}</button></div>
   <small>${week?'Liste fixe et révocable dans Mon IA. Aucun renouvellement automatique.':'Tes originaux et tes notes restent ici.'} Les messages lus peuvent rester dans ta conversation ChatGPT.</small>
   </form>`);
  const form=document.getElementById('chat-share');
  const el=n=>form.elements.namedItem(n);
  function summary(){
   const count=snapshot.chosen.size;
   const chosen=Array.from(snapshot.chosen).map(k=>list.find(i=>i.id===k)).filter(Boolean);
   if(list.length){
    const back=form.querySelector('[data-a="chat-look"]');
    if(back)back.hidden=!snapshot.current.length;
    form.querySelector('[data-total]').textContent=count?count+' pièce'+(count>1?'s':''):'Choisir les pièces';
    form.querySelector('[data-strip]').innerHTML=chosen.slice(0,4).map(i=>{
     const preview=el('original')?.checked&&i===source?{...i,imageHash:i.sourceHash}:i;
     return `<span>${pic(preview)}</span>`;
    }).join('');
   }
   if(week){
    const invalid=!count||count>120;
    const recap=form.querySelector('[data-recap]');
    recap.classList.toggle('chatIssue',count>120);
    recap.textContent=count>120?'Choisis 120 pièces au maximum.':count?count+' fiche'+(count>1?'s':'')+' · sans photo':'';
    form.querySelector('button[type=submit]').disabled=invalid;
    return;
   }
   const withPictures=el('photos')?.checked?chosen.filter(i=>i.imageHash).length:0;
   const plus=!!(el('nouvelle')?.files?.length||snapshot.photo),portrait=!!el('portrait')?.checked;
   const face=!!el('visage')?.checked;
   const support=form.querySelector('[data-support]');
   if(support){
    support.hidden=!portrait;
    for(const option of support.querySelectorAll('input')){
     option.disabled=!portrait;
     if(!portrait)option.checked=option.value==='avatar';
    }
   }
   const n=withPictures+Number(plus)+Number(portrait)+Number(face);
   const recap=form.querySelector('[data-recap]');
   const paired=el('closeup')?.checked;
   const warnings=paired&&(count!==1||!snapshot.chosen.has(id)||plus||portrait)?'Garde uniquement la pièce d’origine pour joindre son gros plan.':
    paired&&!withPictures?'Coche aussi « Photos des pièces » pour joindre le gros plan.':
    paired&&el('question').value.length>pairLimit?'Avec un gros plan, limite la demande à '+pairLimit+' caractères.':
    face&&!portrait?'Sélectionne aussi ta silhouette.':n>12?'Limite la sélection à 12 photos.':task==='record'&&snapshot.ctx.date<=day()&&!el('journal')?.checked?'Autorise un brouillon ou reviens au styliste pour un simple conseil.':
    withPictures>10?'Limite les visuels à 10 pièces.':count>120?'Limite ta sélection à 120 pièces.':
    kind==='fit'&&(!portrait||!el('photos')?.checked||!withPictures||withPictures!==count)?
     'Choisis ta silhouette et les photos de toutes les pièces pour un essayage.':
    kind==='portrait'&&!portrait?'Coche ta silhouette à montrer à ChatGPT.':
    el('original')?.checked&&(!el('photos')?.checked||!snapshot.chosen.has(id))?'Coche aussi la pièce et ses photos.':
    isNew&&!plus?'Choisis la photo à identifier.':!count&&!plus&&!portrait?'Choisis une pièce ou une photo.':'';
   recap.textContent=warnings||(paired?'1 fiche · 1 image avec le gros plan · jour et météo':[count?'Fiches, associations et limites de rotation':'',n?n+' photo'+(n>1?'s':''):'Sans photo',portrait&&el('support')?.value==='body'?'Photo en pied choisie':'',portraitOnly?'Sans le dressing':'jour et météo'].filter(Boolean).join(' · '));
   recap.classList.toggle('chatIssue',!!warnings);
   form.querySelector('button[type=submit]').disabled=!!warnings;
  }
  function paintList(){
   if(!list.length)return;
   const term=clean(el('query').value).trim().split(/\s+/).filter(Boolean);
   const filtered=term.length?list.filter(i=>term.every(q=>clean([i.name,i.brand,i.color].join(' ')).includes(q))):list;
   form.querySelector('[data-pick]').innerHTML=filtered.slice(0,snapshot.limit).map(i=>
    `<label class="chatPiece"><span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.color].filter(Boolean).join(' · '))}</small></span>
    <input type="checkbox" name="piece" value="${e(i.id)}" ${snapshot.chosen.has(i.id)?'checked':''}></label>`).join('')+
     (filtered.length>snapshot.limit?btn('chat-more','Voir la suite','Voir la suite','link'):filtered.length?'':'<p>Aucune pièce trouvée.</p>');
  }
  snapshot.toggle=kind=>{
   if(kind==='more')snapshot.limit+=32;
   else{
    snapshot.manual=true;
    snapshot.chosen=new Set(kind==='look'?snapshot.current:kind==='all'&&list.length<=120?ids:[]);
   }
   summary();paintList();
  };
  form.oninput=ev=>{
   if(ev.target.name==='query'){snapshot.limit=28;paintList()}
   if(ev.target.name==='question'&&el('closeup')?.checked)summary();
   if(ev.target.name==='question'&&dated){
    const target=recordDate(ev.target.value,initialDate);
    if(snapshot.ctx.date!==target||task==='record'){
     snapshot.ctx=context(target);
     snapshot.current=forDate(target,ev.target.value);
     // Never extend a photo grant to a new selection or undo manual picks.
     if(!snapshot.manual&&!el('photos')?.checked){
      snapshot.chosen=new Set(snapshot.current);
      paintList();
     }
     form.querySelector('[data-target]').textContent=when(target);
     const block=form.querySelector('[data-journal]');
     if(block){block.hidden=target>day();if(block.hidden)el('journal').checked=false}
     summary();
    }
   }
  };
  form.onchange=ev=>{
   const input=ev.target;
   if(input.name==='closeup')snapshot.pairChosen=input.checked;
   if(input.name==='original'&&input.checked&&el('photos'))el('photos').checked=true;
   if(input.name==='photos'||input.name==='piece')snapshot.manual=true;
   if(input.name==='piece'){
    if(input.checked)snapshot.chosen.add(input.value);else snapshot.chosen.delete(input.value);
   }
   if(input.name==='nouvelle'){
    const box=form.querySelector('[data-added]');
    box.hidden=!input.files.length&&!snapshot.photo;
    box.innerHTML=input.files.length||snapshot.photo?'Photo sélectionnée '+btn('chat-drop','Retirer la photo','Retirer','link'):'';
   }
   summary();
  };
  if(snapshot.photo)el('nouvelle').dispatchEvent(new Event('change',{bubbles:true}));
  summary();paintList();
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
 async function scanAccess(){
  if(!state()||!navigator.onLine)return '';
  if(!available||!info)await refresh(true);
  if(!state()||!available||!info?.enabled)return '';
  return !info.linked?'pair':info.active?'active':'linked';
 }
 const studioRequest='Ouvre p1 avec opa_vue. Recrée cette pièce seule, entière, à l’endroit, centrée sur fond blanc, lumière douce de studio, ombre légère. Retire cintre, mains, objets et plis accidentels. Respecte coupe, volume, texture, couleurs, coutures, motifs et logos sans rien inventer. Renvoie la fiche via opa_fiche et la photo via opa_image sur p1.';
 function verifyScan(current,stored){
  if(!stored||!current||current.hash!==(stored.sourceHash||stored.imageHash)||current.stamp!==stamp(stored))
   throw Error('Cette pièce a changé. Rouvre la fiche avant de partager.');
 }
 async function scan(form,item,hash){
  if(await scanAccess()!=='linked'||!form.isConnected||!form.querySelector('[data-a=cat-chat]')||!get().items.includes(item))
   throw Error('Ta pièce reste dans le dressing. Vérifie la liaison dans Mon IA.');
  const avatar=get().avatar;
  const photoScan={id:item.id,hash,stamp:stamp(item)};
  verifyScan(photoScan,item);
  plan={kind:'piece',all:[item],current:[],chosen:new Set([item.id]),sourceId:item.id,photoScan,
   avatar:avatar?.hash,identity:avatar?likeness(avatar):'',ctx:{date:day()}};
  try{await send(form)}
  finally{if(plan?.photoScan===photoScan)plan=null}
 }
 async function send(form){
  if(!form.isConnected||!plan||!info?.linked||info.active||!state())throw endError();
  if(!navigator.onLine)throw Error('Reviens en ligne pour partager ta sélection.');
  const current=plan,linkID=info.link;
  if(current.kind==='catalog')return shareCatalog(form,current);
  const fields=new FormData(form),button=form.querySelector('button[type=submit]'),copy=button.innerHTML;
  const list=[...current.chosen].map(id=>current.all.find(i=>i.id===id));
  const upload=form.elements.nouvelle?.files?.[0]||current.photo;
  const scan=current.photoScan;
  const pictures=scan||fields.has('photos')?list.filter(i=>i?.imageHash):[];
  const portrait=fields.has('portrait')&&current.avatar;
  const face=fields.has('visage')&&current.face;
  const useBody=fields.get('support')==='body';
  const active=get().avatar;
  if(current.kind==='portrait'&&(!portrait||upload||list.length||fields.has('journal')))throw Error('Choisis uniquement les photos de ta silhouette.');
  if(useBody&&(!portrait||!current.alternate||!active?.generated||bodySource(active)!==current.alternate))throw Error('Sélectionne à nouveau la photo de ta silhouette.');
  const body=useBody?current.alternate:portrait;
  const amount=pictures.length+Number(!!portrait)+Number(!!upload)+Number(!!face);
  const sameAvatar=()=>(get().avatar?likeness(get().avatar):'')===current.identity;
  if(!list.length&&!upload&&!portrait||list.length>120||pictures.length>10||amount>12||
    fields.has('visage')&&(!portrait||!face||chosenFace(get().avatar)!==face)||!sameAvatar()||
    list.some(i=>!i||!get().items.includes(i))||current.avatar!==get().avatar?.hash)
   throw Error('Vérifie les pièces et les photos sélectionnées.');
  const paired=fields.has('closeup');
  const pair=paired?current.pair:null;
  const question=scan?studioRequest:String(fields.get('question')||'');
  const checkConsent=()=>{
   if(scan){
    if(!form.isConnected||current!==plan||paired||list.length!==1||pictures.length!==1||list[0].id!==scan.id||
       upload||portrait||face||fields.has('journal')||fields.has('stats')||fields.has('details')||!get().items.includes(list[0]))throw interrupted();
    verifyScan(scan,list[0]);
   }
   if(!paired&&!current.pairChosen)return;
   if(!pair||!current.pairChosen||current.kind!=='piece'||list.length!==1||current.chosen.size!==1||
      !current.chosen.has(pair.id)||!get().items.includes(list[0])||pictures.length!==1||upload||portrait||face||
      pair.hash!==fields.get('closeup')||!form.elements.closeup?.checked||form.elements.closeup.value!==pair.hash||
      !form.elements.photos?.checked||!!form.elements.original?.checked!==fields.has('original')||
      question.length>pairLimit||form.elements.question.value!==question)
    throw Error('Vérifie la pièce, sa photo et le gros plan avant le partage.');
   checkPair(pair,list[0]);
  };
  checkConsent();
  const refs=list.map(i=>i.id);
  const outfit=current.kind==='piece'||current.kind==='new'?[]:
    current.kind==='fit'?refs:current.current.filter(id=>refs.includes(id));
  const tryOn=!!portrait&&!!outfit.length&&outfit.every(k=>pictures.some(i=>i.id===k));
  if(current.kind==='fit'&&!tryOn)throw Error('Ajoute la silhouette et les photos des pièces.');
  button.disabled=true;button.classList.add('chatWorking');
  const fieldset=form.querySelectorAll('input,textarea,button[type=button]');
  fieldset.forEach(i=>i.disabled=true);
  try{
   let opened=false;
   await locked(async check=>{
    const guard=()=>{
     if(!check()||current!==plan||!form.isConnected||!sameAvatar()||info?.link!==linkID)throw interrupted();
     checkConsent();
    };
    guard();
    if(scan)verifyScan(scan,await savedItem(scan.id));
    if(pair)checkPair(pair,await savedItem(pair.id));
    const photos=[],retour=[];
    const add=async(id,source,size)=>{
     guard();button.textContent='Préparation · '+(photos.length+1)+' sur '+amount;
     const count=amount;
     const data=await photoData(source,size,Math.floor(2120000/count));
     guard();photos.push({id,data});if(id!=='visage')retour.push(id);
    };
    for(const item of pictures){
     const image=scan?scan.hash:fields.has('original')&&item.id===current.sourceId?item.sourceHash:item.imageHash;
     if(pair){
      button.textContent='Préparation des deux vues…';
      photos.push({id:item.id,data:await pairPhoto(image,pair.hash,guard)});
      retour.push(item.id);
     }else await add(item.id,await media(image),scan?1800:pictures.length===1?1250:740);
    }
    if(portrait)await add('portrait',await media(body),1300);
    if(face)await add('visage',await media(face),900);
    if(tryOn)retour.push('essayage');
    if(upload){
     const key=await digest(upload);
     guard();
     const duplicate=copyIndex([...get().items,...get().trash]).get(key);
     if(duplicate)throw Error('Cette photo est déjà associée à « '+duplicate.name+' ». Ouvre sa fiche pour la revoir.');
     await add('nouvelle',upload,1250);
    }
    guard();button.textContent='Chiffrement de la sélection…';
    const {selection,local:privateData}=selectionData({items:list,look:outfit,date:current.ctx.date,history:get().history,ctx:scan||current.kind==='portrait'||current.kind==='new'?{}:current.ctx,question:pair?pairHint+' '+question:question,photos,retour,
     journal:fields.has('journal')&&current.ctx.date<=day(),stats:fields.has('stats'),details:fields.has('details')});
    const {bundle,key,packet}=await sealSelection(info.seal,selection);
    const now=Date.now();
    const data={...privateData,link:linkID,key,bundle,since:now,until:new Date(now+1200000).toISOString(),
     photoScan:scan,pair,anchor:portrait||'',useBody,identity:portrait?current.identity:'',shown:list.map(stamp),asked:selection.question,
     source:upload?await upload.arrayBuffer():null};
    const saved=await chatSession(owner);
    guard();
    if(saved&&live(saved.until)&&Date.now()-saved.since<45000)throw Error('Une autre sélection est en préparation.');
    await rememberChat(owner,data,saved?.bundle||null);
    try{
     // Recheck the persisted selection after encoding and encryption. A
     // second tab can replace either image while this sheet remains open.
     if(scan)verifyScan(scan,await savedItem(scan.id));
     if(pair)checkPair(pair,await savedItem(pair.id));
     guard();
    }catch(err){if(check())await forget(data);throw err}
    local=data;
    button.textContent='Envoi chiffré…';
    let reply;
    try{reply=await call('share',{link:linkID,bundle,packet})}
    catch(err){
     if(check()&&err.permanent)await forget(data);
     throw err;
    }
    guard();
    if(!reply?.active||reply.bundle!==bundle||!live(reply.until))throw endError();
    opened=true;
    info={...info,...reply,count:0};
   });
   if(opened&&form.isConnected&&plan===current){resetView();status()}
  }finally{
   if(form.isConnected){
    button.disabled=false;button.innerHTML=copy;button.classList.remove('chatWorking');
    fieldset.forEach(i=>i.disabled=false);
    if(!form.elements.portrait?.checked)for(const option of form.querySelectorAll('[data-support] input'))option.disabled=true;
   }
  }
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
  if(verb==='continue'){
   await refresh(true);
   if(!available||!info?.linked)throw Error('Confirme d’abord ton compte ChatGPT.');
   return choose();
  }
  if(verb==='zoom'){
   const host=visible();
   if(view!=='detail'||!host||!sameSelection(only?.session)||!local.photoScan||!only.file)throw endError();
   return inspectGarment(host,local.photoScan.hash,only.file);
  }
  if(verb==='inbox')return inbox();
  if(verb==='apply'||verb==='skip')return decide(verb==='apply');
  if(verb==='detail')return;
  if(['choose','general','piece','new','fit','portrait','catalog'].includes(verb))return choosePieces(verb);
  if(['all','none','look','more'].includes(verb))return plan?.toggle(verb);
  if(verb==='drop'){
   const input=document.querySelector('#chat-share [name=nouvelle]');
   if(input){if(plan)plan.photo=null;input.value='';input.dispatchEvent(new Event('change',{bubbles:true}))}
   return;
  }
  const prompt=verb==='unlink'?'Délier ChatGPT et fermer les partages et messages en attente ?':
   verb==='stop'&&info.count?'Arrêter le partage et fermer les propositions en attente ?':'';
  if(prompt&&!confirm(prompt))return;
  const previous=info;
  const boundary=visible();
  await locked(async check=>{
   if(verb==='begin'&&!previous.linked&&!previous.pending){
    const result=await call('begin');
    if(check()&&uuid(result.ticket)&&live(result.until)){
     info={...previous,pending:result.ticket,waiting:result.until};
     paint();
    }
   }else if(verb==='cancel'&&uuid(previous.pending))await call('cancel',{ticket:previous.pending});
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
 return {scanAccess,scan,boot,reset,resume,resetView,refresh,shortcut,send,beforeLogout,returnToApp,panel:force=>{paint();if(!checking||force&&!info)refresh()},
  async action(a,id){if(a==='chat-detail')return detail(id);if(a==='chat-note')return showMessage(id);return action(a)}};
}
