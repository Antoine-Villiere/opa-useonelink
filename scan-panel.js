import {icon} from './icons.js?opa=b234be106d1f7311';
import {esc} from './local.js?opa=b234be106d1f7311';
import {asDataURL,thumbnail,version} from './vault.js?opa=b234be106d1f7311';
import {inspectGarment} from './catalogue.js?opa=b234be106d1f7311';

const limit=6;
const labels={local:'En attente d’envoi',waiting:'En attente',running:'Création en cours',ready:'À vérifier',failed:'À relancer'};

// Selecting photos only stages them in this dialog. queue.add is the single
// explicit handoff. The persistent queue outlives this view and its previews.
export function scanPanel({btn,queue,accept,notify}){
 let active;
 function open(){
  if(active)return active.update();
  const owner=version(),root=document.createElement('dialog');
  const one=s=>root.querySelector(s),live=()=>root.isConnected&&version()===owner;
  const action=(key,title,html,cl,job='')=>btn('scan-'+key,title,html,cl,job);
  const pick=(id,label,glyph,mode)=>`<label class="scanPick">${icon(glyph)}${label}
   <input class="visually" type="file" id="scan-${id}" accept="image/*" ${mode}></label>`;
  root.id='scan-panel';
  root.setAttribute('aria-labelledby','scan-title');
  root.innerHTML=`<div class="catHead"><h2 id="scan-title">Scanner des pièces</h2>${action('close','Fermer',icon('x'),'circle')}</div>
   <div class="scanGuide">
    <div aria-hidden="true">${icon('shirt')}</div>
    <strong>Une pièce par photo</strong><p>Cadre-la en entier, à plat ou sur cintre.</p>
   </div>
   <div class="scanCount"><span>Une photo par pièce</span><b></b></div>
   <div class="scanDrafts"></div>
   <div class="scanPicks">
    ${pick('camera','Photographier','photo','capture="environment"')}
    ${pick('library','Photothèque','multiple','multiple')}
   </div>
   <p class="scanLimit">Jusqu’à 6 photos par envoi</p>
   <div class="scanSend" hidden>
    <p id="scan-consent">Les photos sélectionnées seront envoyées à l’IA pour identifier chaque pièce et créer sa photo catalogue. Les originaux sont conservés.</p>
    ${action('start','Lancer le scan','','primary')}
   </div>
   <p class="scanError" role="alert" hidden></p>
   <div class="scanQueue" hidden>
    <h3>Mes scans</h3>
    <p class="scanProgress" role="status"></p>
    <p class="scanHint"></p>
    <div class="scanResults"></div>
   </div>`;
  const staged=[],cards=new Map(),previews=new WeakMap();
  const list=one('.scanResults'),drafts=one('.scanDrafts'),error=one('.scanError'),start=one('[data-a=scan-start]');
  start.setAttribute('aria-describedby','scan-consent');
  let confirming='',busy=false,decode=Promise.resolve();
  function close(){
   if(active?.close!==close)return;
   active=null;
   if(root.open)root.close();
   root.remove();
   staged.length=0;cards.clear();
  }
  function alert(message=''){
   error.textContent=message;error.hidden=!message;
   if(message)error.scrollIntoView({block:'nearest'});
  }
  // Decode one full-resolution photograph at a time, including on iPhone.
  // Preview pixels are never used as an original or sent to the queue.
  function preview(container,src){
   if(!src)return;
   decode=decode.then(async()=>{
    if(!live()||!container.isConnected)return;
    try{
     if(!previews.has(src))previews.set(src,await asDataURL(await thumbnail(src,360)));
     if(!live()||!container.isConnected)return;
     const image=new Image();
     image.alt='';image.src=previews.get(src);
     container.replaceChildren(image);
    }catch{
     if(container.isConnected)container.textContent='Aperçu indisponible';
    }
   });
  }
  function drawDrafts(){
   drafts.innerHTML=staged.map((_,index)=>`<div class="scanShot">
    <div class="scanPhoto">${icon('photo')}</div>
    ${action('drop','Retirer la photo '+(index+1),icon('x'),'circle',String(index))}
   </div>`).join('');
   drafts.querySelectorAll('.scanPhoto').forEach((el,i)=>preview(el,staged[i]));
  }
  function card(record,index){
   const {job,state,image,source,info}=record;
   const name=info?.name||'Pièce '+(index+1),ready=state==='ready',failed=state==='failed';
   const photo=ready&&image?image:source;
   const confirm=confirming===job;
   const html=`<div class="scanInfo">
    <strong>${esc(name)}</strong>
    <span>${esc(labels[state]||labels.waiting)}</span>
   </div>
   ${action('remove','Retirer le scan de '+name,icon('trash'),'scanRemove',job)}
   ${failed&&record.error?`<p class="scanProblem">${esc(record.error)}</p>`:''}
   ${confirm?`<div class="scanConfirm">
    <strong>Retirer ce scan et ses photos ?</strong>
    ${action('keep','Conserver le scan','Garder','scanLight',job)}
    ${action('confirm','Confirmer le retrait du scan','Retirer','scanDanger',job)}
   </div>`:ready?`<div class="scanActions">
    ${source&&image?action('compare','Comparer les photos de '+name,icon('expand')+'Comparer','scanLight',job):''}
    ${action('accept','Vérifier la fiche de '+name,'Voir la fiche'+icon('next'),'scanDark',job)}
   </div>`:failed?action('retry','Relancer le scan de '+name,icon('repeat')+'Relancer','scanLight',job):''}`;
   let item=cards.get(job);
   if(!item){
    const el=document.createElement('article');
    el.className='scanCard';
    item={el};cards.set(job,item);
   }
   if(item.html!==html||item.photo!==photo){
    const previous=item.el.querySelector('.scanPhoto');
    item.el.dataset.state=state;
    item.el.innerHTML=html;
    if(previous&&item.photo===photo)item.el.prepend(previous);
    else{
     const thumb=document.createElement('div');
     thumb.className='scanPhoto';thumb.innerHTML=icon('photo');
     item.el.prepend(thumb);preview(thumb,photo);
    }
    item.photo=photo;item.html=html;
   }
   return item.el;
  }
  function update(){
   if(!live())return close();
   const records=queue.list(),count=staged.length,slots=Math.max(0,limit-records.length),full=count>=slots;
   one('.scanGuide').hidden=!!(count||records.length);
   one('.scanCount').hidden=!count;
   one('.scanCount b').textContent=count+' / '+slots;
   one('.scanPicks').hidden=full;
   one('.scanLimit').hidden=!!count;
   one('.scanLimit').textContent=slots===limit?'Jusqu’à 6 photos par envoi':slots===0?'Termine ou retire un scan pour ajouter une pièce.':slots===1?'Encore une place pour une photo.':slots+' places disponibles';
   one('.scanSend').hidden=!count;
   const next=queue.next?.();
   if(next&&!count&&!full)one('.scanLimit').textContent=next;
   one('#scan-consent').textContent=next?next+' Garde les photos ici. « Relancer » enverra la photo au studio pour identifier la pièce et créer son image.':'Les photos sélectionnées seront envoyées à l’IA pour identifier chaque pièce et créer sa photo catalogue. Les originaux sont conservés.';
   const label=busy?'Préparation…':next?'Garder les photos ici':count>1?'Scanner les '+count+' pièces':'Scanner la pièce';
   start.dataset.hold=next||'';
   start.textContent=label;start.setAttribute('aria-label',label);
   one('.scanQueue').hidden=!records.length;
   const ready=records.filter(r=>r.state==='ready').length;
   const failed=records.filter(r=>r.state==='failed').length;
   const waiting=records.length-ready-failed;
   const progress=[ready&&ready+' à vérifier',waiting&&waiting+' en cours',failed&&failed+' à relancer'].filter(Boolean).join(' · ');
   const local=records.some(r=>r.state==='local');
   const hints=[];
   if(local)hints.push('Garde l’app ouverte et connectée à Internet jusqu’à la fin de l’envoi.');
   if(waiting&&!local)hints.push('Tu peux quitter l’app. Reviens dans les 24 h pour récupérer tes photos.');
   if(waiting)hints.push(queue.pushEnabled()?'Notification en fin de traitement.':'Pour les alertes, va dans Moi → Notifications.');
   const status=progress+(local?' · Envoi à terminer':'');
   if(one('.scanProgress').textContent!==status)one('.scanProgress').textContent=status;
   one('.scanHint').textContent=hints.join(' ');
   const ids=new Set(records.map(r=>r.job));
   for(const [id,item] of cards)if(!ids.has(id)){item.el.remove();cards.delete(id)}
   records.forEach((r,i)=>{
    const el=card(r,i);
    if(list.children[i]!==el)list.insertBefore(el,list.children[i]||null);
   });
   for(const input of root.querySelectorAll('input'))input.disabled=full||busy;
   for(const b of root.querySelectorAll('button:not([data-a=scan-close])'))b.disabled=busy;
  }
  root.addEventListener('change',ev=>{
   if(!live()||busy)return;
   const input=ev.target,files=Array.from(input.files||[]);
   input.value='';
   if(!files.length)return;
   const slots=limit-queue.list().length-staged.length;
   if(files.length>slots)return alert(slots===1?'Il reste une place dans cet envoi.':'Choisis au maximum '+slots+' photos pour cet envoi.');
   alert();staged.push(...files);
   drawDrafts();update();
  });
  async function perform(key,job){
   if(key==='scan-close')return close();
   if(!live()||busy)return;
   alert();
   if(key==='scan-drop'){
    staged.splice(Number(job),1);drawDrafts();return update();
   }
   const record=queue.list().find(r=>r.job===job);
   if(key!=='scan-start'&&!record)return update();
   if(key==='scan-compare'&&record.source&&record.image)return inspectGarment(root,record.source,record.image);
   if(key==='scan-accept'&&staged.length)return alert('Lance le scan ou retire les photos sélectionnées avant d’ouvrir une autre fiche.');
   if(key==='scan-remove'||key==='scan-keep'){
    confirming=key==='scan-remove'?job:'';
    update();
    cards.get(job)?.el.querySelector(confirming?'[data-a=scan-keep]':'[data-a=scan-remove]')?.focus();
    return;
   }
   const hold=start.dataset.hold||'';
   busy=true;update();
   try{
    if(key==='scan-start'&&staged.length){
     await queue.add(staged.slice(),hold);
     if(live()){staged.length=0;drawDrafts()}
    }else if(key==='scan-confirm'&&confirming===job){
     await queue.remove(job);confirming='';
    }else if(key==='scan-retry'&&record.state==='failed')await queue.retry(job);
    else if(key==='scan-accept'&&record.state==='ready'){
     await accept(record);
     close();
    }
   }catch(err){
    const message=err?.message||'Impossible de traiter cette pièce.';
    if(live())alert(message);
    else if(owner===version())notify(message);
   }finally{busy=false;if(live())update()}
  }
  root.addEventListener('click',ev=>{
   const b=ev.target.closest('button[data-a]');if(!b)return;
   ev.stopPropagation();ev.preventDefault();
   perform(b.dataset.a,b.dataset.id).catch(()=>{if(live())alert('Le scan est indisponible. Réessaie dans un instant.')});
  });
  root.addEventListener('cancel',ev=>{ev.preventDefault();if(confirming){confirming='';update()}else close()});
  root.addEventListener('close',close);
  active={close,update};
  document.body.append(root);
  update();root.showModal();
 }
 return {open,close:()=>active?.close(),update:()=>active?.update()};
}
