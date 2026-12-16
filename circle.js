import {esc as e,day,uid} from './local.js?opa=ad771c259506796e';
import {readCode,readInvitation} from './read-code.js?opa=ad771c259506796e';
import {icon} from './icons.js?opa=ad771c259506796e';
import {garment} from './illustrations.js?opa=ad771c259506796e';
import {queueAll,completeTask,version,rememberConsent} from './vault.js?opa=ad771c259506796e';
import {account,rpc,edge} from './account.js?opa=ad771c259506796e';
import {keyOf,publication,automaticQueue,recipients,inspired,composePhoto,shareable} from './sharing.js?opa=ad771c259506796e';

const inviteKey='opa-invitation';
const tokenPattern=/^[a-f0-9]{64}$/;
function invitation(){
 let code=new URLSearchParams(location.hash.slice(1)).get('invite');
 if(code){
  history.replaceState(null,'',location.pathname+location.search);
  if(!tokenPattern.test(code))return '';
  try{sessionStorage.setItem(inviteKey,code)}catch{}
 }else{try{code=sessionStorage.getItem(inviteKey)}catch{}}
 return tokenPattern.test(code)?code:'';
}
let token=invitation();
const clearInvitation=()=>{token='';try{sessionStorage.removeItem(inviteKey)}catch{}};
const symbols={love:['♥','J’aime'],clap:['👏','Bravo'],fire:['🔥','Superbe']};
const presentDate=date=>date===day()?'Aujourd’hui':new Date(date+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:date.slice(0,4)===day().slice(0,4)?undefined:'numeric'});
const empty=()=>({me:null,posts:[],links:[],invites:[]});
const silhouettes=items=>`<span class="friendTiles" data-n="${Math.min(items.length,7)}">${items.map(i=>`<span>${garment({...i,category:i.category==='knit'?'top':i.category},i.category)}</span>`).join('')}</span>`;
const label=piece=>[piece.brand,piece.color].filter(Boolean).join(' · ');
const desc=items=>items.map(i=>`<div class="f-piece"><span class="smallArt">${garment(i,i.category)}</span><span>${e(i.name)}<small>${e(label(i))}</small></span></div>`).join('');
const stamp=data=>Math.max(0,...data.links.filter(l=>l.state==='incoming').map(l=>Date.parse(l.at)),
 ...data.posts.flatMap(p=>p.mine?[...p.comments,...p.reactions].filter(c=>!c.mine).map(c=>Date.parse(c.at)):[Date.parse(p.changed)]));

export function community({sheet,close,btn,row,primary,notify,get,setSocial,find,redraw,navigate,activeTab,preview,context,accountView}){
 let data=empty(),loaded=false,loading=null,problem='',offset=0,hasMore=false,menu='looks',seen=0,activity=0;
 let link='',draft,previewUrl='',sending=null,serial=0,lastSync=0,retry='',queued=[];
 const people=(state='friend')=>data.links.filter(l=>l.state===state);
 const active=()=>activeTab()&&document.visibilityState!=='hidden';
 const clearPreview=()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl='';draft=null};
 const mine=date=>data.posts.find(p=>p.date===date&&p.mine);
 const sample=id=>data.posts.find(p=>p.id===id);
 const stampKey=()=>account.id?('opa-read-'+account.id):'';
 const broadcast=(text)=>{if(document.querySelector('dialog[open] .msg'))document.querySelector('dialog[open] .msg').textContent=text;else notify(text)};
 const local=()=>get()?.social||{};
 function updateNotice(){
  if(!account.id)return;
  try{seen=Number(localStorage.getItem(stampKey()))||0}catch{}
  if(active()&&loaded&&activity>seen){
   seen=activity;
   try{localStorage.setItem(stampKey(),String(seen))}catch{}
  }
  const node=document.querySelector('nav [data-id="friends"]');
  if(!node)return;
  node.classList.toggle('f-new',activity>seen||!!token);
  node.setAttribute('aria-label',activity>seen||token?'Amis, nouveautés':'Amis');
 }
 const preferences=()=>{
  if(!loaded)return local();
  return {enabled:!!data.me?.automatic,epoch:data.me?.epoch||'',targets:recipients(data)};
 };
 const isAuto=()=>!!(account.id&&preferences().enabled);
 const audience=()=>preferences().targets||[];
 const options=(record,old)=>automaticQueue({user:account.id,record,old,items:record.ids.map(find).filter(Boolean),preferences:preferences(),previous:mine(record.date)});
 const queuedToday=date=>queued.find(j=>j.body.date===date);
 const check=(entry,kind='home')=>{
  if(!isAuto()||!audience().length||entry.date!==day()||mine(entry.date))return '';
  return `<label class="check f-privacy"><input type="checkbox" name="sendLook" data-mode="${kind}" ${entry.private?'':'checked'}><span>Partager avec mes amis<small>Pièces, couleurs et marques uniquement</small></span></label>`;
 };
 const shareButton=entry=>{
  if(!entry?.worn||entry.date>day())return '';
  const post=mine(entry.date);
  if(!post&&queuedToday(entry.date))return row('f-stop','En attente de connexion','clock','Annuler le partage',entry.date);
  return row('f-share',post?'Gérer le partage':'Partager cette tenue','share',post?'Visible par mes amis':'',entry.id);
 };
 const setPrivate=async date=>{
  await setSocial(local(),{cancel:[keyOf(date)]},date);await pending();
 };
 async function pending(){
  const gen=version(),tasks=await queueAll();
  if(gen===version())queued=tasks.filter(t=>t.key.startsWith('look/'));
 }
 function draw(){
  if(active()&&!document.querySelector('dialog[open]'))redraw();
  updateNotice();
 }
 function remember(value,more=false){
  if(!value||!Array.isArray(value.posts)||!Array.isArray(value.links))throw Error('Ton cercle ne répond pas.');
  const older=more?data.posts:[];
  hasMore=value.posts.length===20;
  data={...value,posts:more?[...older,...value.posts.filter(x=>!older.some(y=>y.id===x.id))]:value.posts};
  if(!more)offset=0;
  else offset+=20;
  loaded=true;problem='';lastSync=Date.now();activity=stamp(data);
  const prefs=preferences();
  if(get()&&JSON.stringify(get().social)!==JSON.stringify(prefs)){
   get().social=prefs;
   rememberConsent(prefs).catch(()=>{retry='Réglage disponible uniquement pendant cette utilisation.'});
  }
  syncMedia();
 }
 async function refresh(more=false,force=false){
  if(!account.id||document.hidden)return;
  if(loading&&!force)return loading;
  const ticket=++serial,gen=version();
  const request=async()=>{
   try{
    const result=await rpc('state',{offset:more?offset+20:0});
    if(ticket!==serial||gen!==version()||document.hidden)return;
    const changed=JSON.stringify(result)!==JSON.stringify(data)||problem||more;
    remember(result,more);
    if(changed)draw();
    if(!more)await flush();
   }catch(err){
    if(ticket!==serial||gen!==version())return;
    data=empty();loaded=false;problem=navigator.onLine?'Le fil est momentanément indisponible.':'Connecte-toi pour retrouver les tenues de tes amis.';
    syncMedia();draw();
   }finally{if(ticket===serial)loading=null}
  };
  loading=request();return loading;
 }
 const fresh=async()=>{
  if(!account.id){accountView();return false}
  if(!loaded||Date.now()-lastSync>20000)await refresh(false,true);
  if(!loaded)throw Error(problem||'Connexion nécessaire.');
  if(!data.me){settings();return false}
  return true;
 };

 // Queue and local journal commit atomically. Supabase checks membership and
 // consent again during replay. Failed approvals always require a fresh preview.
 async function flush(){
  if(sending)return sending;
  const gen=version(),owner=account.id;
  const task=async()=>{
   if(!owner||!get())return;
   await pending();
   if(!navigator.onLine||!loaded||document.hidden)return;
   let changed=false;
   for(const item of queued){
    if(gen!==version()||account.id!==owner||!navigator.onLine)return;
    const record=get().history.find(x=>x.date===item.body.date);
    if(!record||record.private||record.worn!==true||!item.body.automatic||!data.me?.automatic||
      item.body.epoch!==data.me.epoch||item.body.recipients.join()!==recipients(data).join()){
     await completeTask(item);retry='Le partage en attente a été annulé. Vérifie tes amis.';continue;
    }
    if(!(await queueAll()).some(x=>x.key===item.key&&x.nonce===item.nonce))continue;
    try{
     const result=await rpc('publish',item.body);
     if(owner!==account.id||gen!==version())return;
     if(result.nonce!==item.nonce)throw Error('Nouvelle tentative à la reconnexion.');
     await completeTask(item);changed=true;retry='';
    }catch(err){
     if(gen!==version())return;
     if(err.permanent){await completeTask(item);retry=err.message;continue}
     break;
    }
   }
   await pending();
   if(changed)remember(await rpc('state'));
   if(changed||retry)draw();
  };
  sending=(navigator.locks&&owner?navigator.locks.request('opa-sync-'+owner,task):task())
   .catch(()=>{retry='Ton fil sera actualisé à la reconnexion.'}).finally(()=>{sending=null});
  return sending;
 }
 const photos=new Map(),downloads=new Map();
 function purge(){
  for(const url of photos.values())URL.revokeObjectURL(url);
  for(const job of downloads.values())job.abort();
  photos.clear();downloads.clear();
 }
 function syncMedia(){
  const keys=new Set(data.posts.filter(p=>p.hasMedia).map(p=>p.id+':'+p.changed));
  for(const [key,url] of photos)if(!keys.has(key)){URL.revokeObjectURL(url);photos.delete(key)}
  for(const [key,job] of downloads)if(!keys.has(key)){job.abort();downloads.delete(key)}
 }
 async function loadPhoto(node){
  const key=node.dataset.friendPicture,id=key.split(':')[0];
  if(!sample(id)?.hasMedia||!active()||!node.isConnected)return;
  if(photos.has(key)){node.src=photos.get(key);node.hidden=false;return}
  if(downloads.has(key))return;
  const controller=new AbortController();downloads.set(key,controller);
  const timer=setTimeout(()=>controller.abort(),18000);
  try{
   const file=await edge('opa-media',{method:'GET',query:{id},binary:true,signal:controller.signal});
   if(!file||file.type!=='image/jpeg'||file.size>500000||controller.signal.aborted||!active())return;
   const current=sample(id);
   if(!current?.hasMedia||current.id+':'+current.changed!==key)return;
   const url=URL.createObjectURL(file);photos.set(key,url);
   for(const image of document.querySelectorAll('[data-friend-picture]'))if(image.dataset.friendPicture===key){image.src=url;image.hidden=false}
  }catch{}finally{clearTimeout(timer);if(downloads.get(key)===controller)downloads.delete(key)}
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);const image=entry.target.querySelector('[data-friend-picture]');if(image)loadPhoto(image)}
 },{rootMargin:'250px'});
 function hydrate(){
  observer.disconnect();
  if(!active()){purge();return}
  for(const i of document.querySelectorAll('[data-friend-picture]'))observer.observe(i.parentElement);
 }
 function reset(){
  serial++;loading=null;loaded=false;data=empty();activity=0;offset=0;hasMore=false;problem='';
  observer.disconnect();purge();lastSync=0;link='';retry='';queued=[];clearPreview();
 }
 function tick(){
  if(!get()||!account.id||document.hidden)return;
  if(!navigator.onLine){pending().catch(()=>{});return}
  if(!loading&&!sending&&(active()||isAuto()||!lastSync||Date.now()-lastSync>110000)){
   if(!active()||(!document.querySelector('dialog[open]')&&(!offset||Date.now()-lastSync>120000)))refresh();
  }
 }
 function ready(){
  if(token){menu='people';if(!activeTab()){navigate('friends');return}draw()}
  tick();
 }
 function afterRender(){
  hydrate();updateNotice();
  if(active()&&account.id&&!loaded&&!problem&&!loading)queueMicrotask(()=>refresh());
  else if(active()&&account.id&&Date.now()-lastSync>30000&&!problem&&!loading)queueMicrotask(()=>refresh());
 }
 function start(){
  addEventListener('hashchange',()=>{token=invitation();if(token&&get()?.onboarded)ready()});
  addEventListener('online',()=>{problem='';tick()});
  addEventListener('offline',()=>{reset();problem='Hors connexion. Ton dressing reste disponible.';if(active()){close();redraw()}});
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
    if(activeTab()&&document.querySelector('dialog[open] .f-private'))close();
    reset();if(activeTab()&&get())redraw();
   }else{tick();if(get())draw()}
  });
  setInterval(tick,45000);
  if(get()?.onboarded)ready();
 }
 const friendName=l=>`<span class="f-initial">${e([...l.name][0].toLocaleUpperCase('fr-FR'))}</span><span>${e(l.name)}</span>`;
 const scanButton=()=>`<label class="scan-qr">${icon('photo')} Lire un QR code<input type="file" class="visually" accept="image/*" id="invite-code"></label>`;
 async function readInvite(input,file){
  const id=account.id,activeVersion=version();
  input.value='';
  notify('Lecture du QR code…');
  const value=await readCode(file,true);
  if(!id||id!==account.id||activeVersion!==version()||!activeTab())return;
  const invite=readInvitation(value,location.origin);
  if(!invite)throw Error('Choisis un QR code d’invitation OPA!.');
  token=invite;
  try{sessionStorage.setItem(inviteKey,token)}catch{}
  ready();notify('Invitation lue. À toi de confirmer.');
 }
 function linkList(){
  const rows=state=>people(state).map(l=>`<div class="f-contact">${friendName(l)}
   ${state==='incoming'?btn('f-accept','Accepter '+l.name,'Accepter','chip selected',l.id):''}
   ${btn('f-remove',state==='incoming'?'Refuser':state==='friend'?'Retirer '+l.name:'Annuler la demande',icon(state==='friend'?'dots':'x'),'circle',l.id)}</div>`).join('');
  return `${token?`<section class="group f-request"><h2>Invitation reçue</h2><p>La personne qui t’a invité devra confirmer ta demande.</p>${primary('f-request','Demander à rejoindre','circle')}${btn('f-ignore','Ignorer','Ignorer','link')}</section>`:''}
  ${people('incoming').length?`<h3>Demandes reçues</h3><section class="group">${rows('incoming')}</section>`:''}
  ${people().length?`<h3>Mes proches</h3><section class="group">${rows('friend')}</section>`:''}
  ${people('outgoing').length?`<h3>En attente</h3><section class="group">${rows('outgoing')}</section>`:''}
  ${data.invites.length?`<h3>Liens d’invitation</h3><section class="group">${data.invites.map(i=>row('f-cancel','Lien actif','clock','Expire le '+presentDate(i.expires.slice(0,10)),i.id)).join('')}</section>`:''}
  ${!token&&!data.links.length&&!data.invites.length?emptyCircle():primary('f-invite','Inviter un proche','plus')+(!token?scanButton():'')}`;
 }
 const emptyCircle=()=>`<section class="empty f-zero">${icon('circle')}<h2>Avec tes proches</h2><p>Envoie un lien ou présente ton QR code. Tu confirmes ensuite chaque demande.</p>${primary('f-invite','Inviter un proche','plus')}${scanButton()}</section>`;
 const card=p=>{
  const react=p.reactions.find(r=>r.mine)?.symbol;
  return `<article class="f-card">
   <header>${friendName(p)}<time>${presentDate(p.date)}</time></header>
   ${btn('f-open','Voir les pièces de '+p.name,`${silhouettes(p.items)}${p.hasMedia?`<img hidden data-friend-picture="${e(p.id+':'+p.changed)}" alt="Composition de ${e(p.name)}" decoding="async">`:''}<small>${p.items.length} pièce${p.items.length>1?'s':''} ${icon('next')}</small>`,'f-photo',p.id)}
   <div class="f-strip">${btn('f-react','Réagir',`<span class="${react?'f-heart':''}">${react?symbols[react][0]:'♡'}</span> ${p.reactions.length||''}`,'f-action',p.id)}
   ${btn('f-comments','Commentaires',icon('chat')+(p.comments.length||''),'f-action',p.id)}
   ${p.mine?btn('f-retract','Retirer la publication',icon('dots'),'f-action',p.id):btn('f-similar','M’inspirer',icon('spark')+'M’inspirer','f-action f-last',p.id)}</div>
  </article>`;
 };
 function page(){
  const info=btn('f-settings','Profil et partage',icon('me'),'circle');
  const head=`<div class="heading"><h1>Mes amis</h1>${account.id&&loaded?info:''}</div>`;
  if(!account.id)return head+`<section class="empty f-zero">${icon('circle')}<h2>${token?'Invitation reçue':'Un cercle privé'}</h2><p>Connecte-toi pour échanger des tenues avec tes proches.</p>${primary('account','Me connecter','me')}</section>`;
  if(!loaded)return head+(problem?`<section class="empty">${icon('cloud')}<p>${e(problem)}</p>${primary('f-refresh','Réessayer','repeat')}</section>`:`<div class="f-skeleton" role="status">Actualisation…</div>`);
  if(!data.me)return head+`<section class="empty f-zero">${icon('circle')}<h2>${token?'Ton invitation t’attend':'Ton cercle privé'}</h2><p>Choisis le prénom que tes proches verront. Tu décides de ce que tu partages.</p>${primary('f-settings','Choisir mon prénom','next')}</section>`;
  const chip=(key,title)=>btn('f-menu',title,e(title),'chip '+(menu===key?'selected':''),key);
  return head+`<div class="chips f-menu">${chip('looks','Tenues')}${chip('people',people('incoming').length?'Demandes · '+people('incoming').length:'Amis · '+people().length)}${menu==='looks'&&(people().length||data.posts.length)?btn('f-invite','Nouvelle invitation',icon('plus'),'circle'):''}</div>
   ${retry?`<p role="status" class="fine">${e(retry)}</p>`:''}
   ${queued.map(j=>row('f-stop','Partage en attente','clock',presentDate(j.body.date),j.body.date)).join('')}
   ${menu==='people'?linkList():!people().length&&!data.posts.length?emptyCircle():
    data.posts.length?data.posts.map(card).join('')+(hasMore?btn('f-older','Voir les précédentes','Voir les précédentes','link'):''):
    `<section class="empty f-zero">${icon('shirt')}<h2>Une première tenue ?</h2><p>Retrouve ici les tenues que vous choisissez de partager.</p>${primary('tab','Choisir dans mon journal','journal','journal')}</section>`}`;
 }

 function settings(){
  const me=data.me;
  sheet(me?'Profil et partage':'Mon prénom',`<form id="f-profile" class="f-private">
   <label>Prénom ou pseudo<input required name="name" maxlength="44" autocomplete="nickname" value="${e(me?.name)}" placeholder="Ton prénom"></label>
   <label class="check f-opt"><input type="checkbox" name="automatic" ${me?.automatic?'checked':''}><span>Partager ma tenue du jour<small>À la validation, tes amis voient les noms, marques et couleurs. Tu peux choisir de garder une tenue privée.</small></span></label>
   <button class="primary" type="submit">${icon('check')}Enregistrer</button>
   ${me?btn('f-leave','Effacer mon profil social','Effacer mon profil social','link danger'):''}
   </form>`,'friends');
 }
 async function setup(name,enabled,initial=false){
  if(!account.id||!name?.trim())throw Error('Indique un prénom.');
  const owner=account.id;
  ++serial;loading=null;
  let result=await rpc('profile',{name:name.trim()});
  if(result.me.automatic!==enabled)result=await rpc('automatic',{enabled});
  if(account.id!==owner)return;
  remember(result);
  await pending();
  await setSocial(preferences(),{cancel:enabled?[]:queued.map(q=>q.key)});
  await pending();
  if(!initial){close();menu=token?'people':'looks';navigate('friends');notify(enabled?'Partage activé pour les prochaines tenues.':'Partage manuel uniquement.')}
 }
 const confirm=(headline,note,cmd,label,id='')=>sheet(headline,`<section class="f-private"><p>${e(note)}</p>${primary('f-do-'+cmd,label,'',id)}${btn('close','Annuler','Annuler','link')}</section>`,'friends');
 async function invite(){
  if(!await fresh())return;
  const {default:qrcode}=await import('./qrcode.js?opa=ad771c259506796e');
  const invitation=await rpc('invite');
  link=location.origin+'/#invite='+invitation.token;
  const qr=qrcode(0,'M');qr.addData(link);qr.make();
  sheet('Inviter un proche',`<div class="f-private">
   <div class="f-qr" role="img" aria-label="QR code d’invitation">${qr.createSvgTag(5,20)}</div>
   <p>Un seul usage, valable 7 jours. Tu confirmeras ensuite la demande.</p>
   ${navigator.share?primary('f-send','Partager mon lien','share'):''}
   ${navigator.share?btn('f-copy','Copier le lien',icon('copy')+'Copier le lien','secondary'):primary('f-copy','Copier le lien','copy')}
   ${btn('f-cancel','Désactiver ce lien','Désactiver ce lien','link',invitation.id)}
   </div>`,'friends');
  await refresh(false,true);
 }
 async function share(id){
  if(!await fresh())return;
  const entry=get().history.find(v=>v.id===id);
  if(!entry)return;
  if(!people().length){sheet('Mes amis',emptyCircle(),'friends');return}
  const pieces=entry.ids.map(find).filter(Boolean);
  let previous=mine(entry.date);
  if(!previous&&data.posts.length>=20){
   const check=await rpc('own',{date:entry.date});
   if(check)previous=check;
  }
  const task=publication(entry,pieces,recipients(data),previous);
  const count=task.body.recipients.length;
  const name=people().map(p=>p.name).join(', ');
  clearPreview();draft={task,pieces,photo:null};
  sheet(previous?'Gérer le partage':'Partager ma tenue',`<form id="f-publish" class="f-private">
   <p class="f-text">${e(presentDate(entry.date))} · ${e(name)}</p>
   <div class="f-preview">${silhouettes(task.body.items)}</div>
   ${pieces.some(shareable)?`<label class="check f-opt"><input type="checkbox" name="include"><span>Joindre la composition<small>Rendus studio et silhouettes, sans les photos d’origine.</small></span></label>`:''}
   <details><summary>${pieces.length} pièces visibles</summary>${desc(task.body.items)}</details>
   <p class="fine">Tes tailles, ton programme et tes notes restent privés.</p>
   <button class="primary" type="submit">${icon('share')}${previous?'Mettre à jour':'Partager'} · ${count} ami${count>1?'s':''}</button>
   ${previous?btn('f-retract','Retirer cette tenue','Retirer cette tenue du fil','link danger',previous.id):''}</form>`,'friends');
  const form=document.querySelector('#f-publish'),copy=draft,box=form.elements.include;
  if(box)box.onchange=async()=>{
   const slot=form.querySelector('.f-preview'),button=form.querySelector('button[type=submit]');
   if(!box.checked){slot.innerHTML=silhouettes(copy.task.body.items);return}
   box.disabled=true;button.disabled=true;
   try{
    copy.photo??=await composePhoto(pieces);
    if(!copy.photo)throw Error('Aperçu indisponible.');
    if(copy!==draft||!form.isConnected)return;
    previewUrl||=URL.createObjectURL(copy.photo);
    const img=new Image();img.alt='Composition visible par tes amis';img.src=previewUrl;
    slot.replaceChildren(img);
   }catch{box.checked=false;if(form.isConnected)broadcast('Aperçu indisponible. Partage sans image.')}
   finally{box.disabled=false;button.disabled=false}
  };
 }
 async function store(form){
  if(!draft||form.elements.include?.disabled)return;
  const {task,photo}=draft,withPhoto=form.elements.include?.checked;
  if(withPhoto&&!photo)throw Error('Vérifie l’aperçu de la composition.');
  const button=form.querySelector('button[type=submit]');
  button.disabled=true;
  try{
   if(!draft.receipt)draft.receipt=await rpc('publish',task.body);
   if(withPhoto){
    const receipt=await edge('opa-media',{photo,query:{id:task.body.id,v:task.nonce}});
    if(!receipt.ok)throw Error('Échec de l’image.');
   }
   if(form.isConnected){close();menu='looks';navigate('friends');notify('Tenue partagée.')}
   await refresh(false,true);
   edge('opa-media',{query:{clean:1}}).catch(()=>{});
  }catch(err){
   if(draft?.receipt&&withPhoto){
    button.textContent='Réessayer l’image';
    if(!form.querySelector('[data-a="f-retract"]'))form.insertAdjacentHTML('beforeend',btn('f-retract','Retirer','Retirer cette tenue du fil','link danger',task.body.id));
    throw Error('La liste est partagée. L’image n’a pas été confirmée.');
   }
   throw err;
  }finally{button.disabled=false}
 }
 async function open(id,part='items',value){
  const item=value||await rpc('one',{id});
  if(!item)throw Error('Tenue indisponible.');
  data.posts=data.posts.map(p=>p.id===item.id?item:p);
  const reacts=Object.entries(symbols).map(([key,[symbol,title]])=>{
   const old=item.reactions.some(r=>r.mine&&r.symbol===key);
   return btn('f-symbol',(old?'Retirer ':'')+title,symbol,'f-symbol '+(old?'chosen':''),id+'|'+(old?'':key));
  }).join('');
  const note=item.comments.map(c=>`<div class="f-note">
    <span><strong>${e(c.name)}</strong> ${e(c.body)}</span>${c.mine||item.mine?btn('f-report','Retirer ce commentaire',icon('x'),'circle',id+'|'+c.id):''}</div>`).join('');
  let content=part==='items'?`<div>${desc(item.items)}</div>${!item.mine?primary('f-similar','M’inspirer de cette tenue','spark',id):row('f-retract','Retirer du fil','trash','',id)}
   ${row('f-comments','Commentaires','chat',String(item.comments.length),id)}${row('f-react','Réactions','spark',String(item.reactions.length),id)}`:
   part==='react'?`<div class="f-reactions">${reacts}</div>${item.reactions.map(r=>`<p>${symbols[r.symbol][0]} ${e(r.name)}</p>`).join('')}`:
   `<div class="f-notes">${note||'<p class="fine">Aucun commentaire pour le moment.</p>'}</div>
    <form id="f-comment" data-id="${e(id)}" data-comment="${uid()}"><label>Commentaire<input name="body" required maxlength="400" placeholder="Un mot sur la tenue…"></label><button type="submit" class="primary">Publier</button></form>`;
  sheet(part==='items'?item.name:part==='react'?'Réactions':'Commentaires',`<div class="f-private">${content}</div>`,'friends');
  const list=document.querySelector('.f-notes');
  if(list)list.scrollTop=list.scrollHeight;
 }
 async function redrawAfter(note,clean=false){
  close();await refresh(false,true);draw();notify(note);
  if(clean)edge('opa-media',{query:{clean:1}}).catch(()=>{});
 }
 async function submit(form,fields){
  if(form.id==='f-profile')return setup(fields.name,!!fields.automatic);
  if(form.id==='f-publish')return store(form);
  if(form.id==='f-comment'){
   const id=form.dataset.id;
   const post=await rpc('comment',{id,comment:form.dataset.comment,body:fields.body.trim()});
   if(form.isConnected)return open(id,'comments',post);
  }
 }

 async function action(a,id){
  const [postId,arg]=id.split('|');
  switch(a){
   case 'f-refresh':problem='';draw();return refresh(false,true);
   case 'f-menu':menu=id==='people'?'people':'looks';draw();return refresh(false,true);
   case 'f-older':return refresh(true);
   case 'f-settings':return settings();
   case 'f-open':return open(id);
   case 'f-comments':return open(id,'comments');
   case 'f-react':return open(id,'react');
   case 'f-symbol':{
    const item=await rpc('react',{id:postId,symbol:arg});
    data.posts=data.posts.map(p=>p.id===item.id?item:p);
    close();draw();return;
   }
   case 'f-report':return confirm('Retirer ce commentaire ?','Il disparaîtra pour tout le cercle.','report','Retirer',id);
   case 'f-do-report':await rpc('remove_comment',{id:arg});return open(postId,'comments');
   case 'f-invite':return invite();
   case 'f-send':if(link&&navigator.share)await navigator.share({url:link,title:'Mon invitation OPA!'});return;
   case 'f-copy':{
    if(!link)return;
    try{await navigator.clipboard.writeText(link);broadcast('Lien copié.')}
    catch{
     const node=document.querySelector('.f-qr');
     if(node){const input=document.createElement('input');input.readOnly=true;input.value=link;input.setAttribute('aria-label','Lien privé');node.replaceChildren(input);input.select()}
    }
    return;
   }
   case 'f-cancel':return confirm('Désactiver ce lien ?','Il ne permettra plus de demander une invitation.','cancel','Désactiver',id);
   case 'f-do-cancel':await rpc('cancel',{id});link='';return redrawAfter('Lien désactivé.');
   case 'f-request':if(!token||!await fresh())return;await rpc('request',{token});clearInvitation();return redrawAfter('Demande envoyée.');
   case 'f-ignore':clearInvitation();return draw();
   case 'f-accept':await rpc('accept',{id});return redrawAfter('Invitation acceptée.');
   case 'f-remove':{
    const l=data.links.find(x=>x.id===id);
    if(!l)return;
    return confirm(l.state==='friend'?'Retirer '+l.name+' ?':'Annuler la demande ?',l.state==='friend'?'Vous n’aurez plus accès à vos tenues partagées.':'La demande sera retirée.','remove','Confirmer',id);
   }
   case 'f-do-remove':await rpc('unlink',{id});return redrawAfter('Cercle mis à jour.');
   case 'f-leave':return confirm('Effacer mon profil social ?','Tes publications, liens, réactions et commentaires seront effacés. Le compte et le dressing resteront sur ton appareil.','leave','Effacer mon profil social');
   case 'f-do-leave':{
    await rpc('leave',{confirm:'LEAVE'});await pending();
    await rememberConsent({enabled:false,epoch:'',targets:[]});await setSocial({},{cancel:queued.map(x=>x.key)});reset();return redrawAfter('Profil social effacé.',true);
   }
   case 'f-retract':return confirm('Retirer cette tenue ?','Elle restera dans ton journal privé. Les réactions et commentaires seront effacés.','retract','Retirer du fil',id);
   case 'f-do-retract':{
    const post=await rpc('one',{id});
    if(!post?.mine)throw Error('Publication indisponible.');
    await setPrivate(post.date);
    await rpc('retract',{id});return redrawAfter('Tenue retirée.',true);
   }
   case 'f-stop':return confirm('Garder cette tenue privée ?','La demande de partage en attente sera annulée.','stop','Annuler le partage',id);
   case 'f-do-stop':await setPrivate(id);close();redraw();notify('Demande de partage annulée.');return;
   case 'f-share':return share(id);
   case 'f-similar':{
    const item=await rpc('one',{id});
    if(!item)return;
    const today=context(),result=inspired(get().items,item.items,today);
    if(!result.ids.length||!result.similar){
     return sheet('M’inspirer',`<p>Pas d’équivalent disponible pour aujourd’hui. Tu peux composer ta tenue toi-même.</p>${primary('today','Ma tenue','home')}`,'friends');
    }
    return preview({...result,reason:'Inspiré de '+item.name+' · '+result.reason});
   }
  }
 }
 const committed=()=>{pending().then(()=>{if(account.id&&navigator.onLine)return loaded?flush():refresh(false,true)}).catch(()=>{})};
 function choose(entry,box){
  if(!entry)return;
  if(box&&entry.date===day())entry.private=!box.checked;
  else if(entry.date<=day())entry.private=true;
 }
 return {start,ready,reset,readInvite,afterRender,page,submit,action,check,shareButton,options,choose,preferences,setup,committed,clearPreview,hasInvitation:()=>!!token};
}
