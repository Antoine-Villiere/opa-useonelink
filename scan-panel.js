import {icon} from './icons.js?opa=252d064261e95c1b';
import {categories,esc} from './local.js?opa=252d064261e95c1b';
import {asDataURL,thumbnail,version} from './vault.js?opa=252d064261e95c1b';
import {inspectGarment} from './catalogue.js?opa=252d064261e95c1b';

const limit=6;
const labels={local:'En attente d’envoi',waiting:'En attente',running:'Création en cours',ready:'À vérifier',failed:'À relancer'};

// Selecting photos only stages them in this dialog. queue.add is the single
// explicit handoff. The persistent queue outlives this view and its previews.
export function scanPanel({btn,queue,accept,notify,quickAdd}){
 const eligible=r=>typeof quickAdd==='function'&&r.state==='ready'&&!!r.source&&!!r.image&&
  r.info?.isPiece===true&&typeof r.info.name==='string'&&!!r.info.name.trim()&&Object.hasOwn(categories,r.info.category);
 let active,draft;
 function open(){
  if(active)return active.update();
  const owner=version(),root=document.createElement('dialog');
  const one=s=>root.querySelector(s),live=()=>root.isConnected&&version()===owner;
  const action=(key,title,html,cl,job='')=>btn('scan-'+key,title,html,cl,job);
  const pick=(id,label,glyph,mode)=>`<label class="scanPick">${icon(glyph)}${label}
   <input class="visually" type="file" id="scan-${id}" accept="image/*" ${mode}></label>`;
  root.id='scan-panel';
  root.setAttribute('aria-labelledby','scan-title');
  root.innerHTML=`<div class="catHead"><h2 id="scan-title" tabindex="-1" autofocus>Scanner des pièces</h2>${action('close','Fermer',icon('x'),'circle')}</div>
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
   <p class="scanDone" role="status" hidden></p>
   <div class="scanQueue" hidden>
    <div class="scanHeader">
     <div><h3>Mes scans</h3><p class="scanProgress" role="status"></p></div>
     ${action('add-all','Tout ajouter','Tout ajouter','scanBulk')}
    </div>
    <p class="scanHint"></p>
    <div class="scanResults"></div>
   </div>`;
  // A swipe may hide a draft but never authorizes a transfer. Keep only
  // in-memory File references and only for the same open wardrobe.
  const staged=draft?.owner===owner?draft.files:[],cards=new Map(),previews=new WeakMap();
  draft=null;
  const list=one('.scanResults'),drafts=one('.scanDrafts'),error=one('.scanError'),start=one('[data-a=scan-start]');
  const bulk=one('[data-a=scan-add-all]'),done=one('.scanDone');
  start.setAttribute('aria-describedby','scan-consent');
  let confirming='',busy='',batch=[],decode=Promise.resolve();
  function close(){
   if(active?.close!==close)return;
   active=null;
   if(root.open)root.close();
   root.remove();
   staged.length=0;cards.clear();
  }
  function dismiss(){
   if(!live()||busy)return;
   if(staged.length){
    draft={owner,files:staged.slice()};
    notify(staged.length===1?'Photo en attente, sans envoi.':'Photos en attente, sans envoi.','','scans','Reprendre');
   }
   close();
  }
  function alert(message=''){
   done.hidden=true;done.textContent='';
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
     image.alt='';image.draggable=false;image.src=previews.get(src);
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
   const name=info?.name?.trim()||'Photo '+(index+1),ready=state==='ready',failed=state==='failed';
   const photo=ready&&image?image:source;
   const confirm=confirming===job,canAdd=eligible(record),compare=!!(ready&&source&&image);
   const detail=canAdd?[info.color,info.brand].filter(Boolean).join(' · ')||'Prête à ajouter':labels[state]||labels.waiting;
   const html=`<div class="scanInfo">
    <strong>${esc(name)}</strong>
    <span>${esc(detail)}</span>
   </div>
   ${action('remove','Retirer le scan de '+name,icon('trash'),'scanRemove',job)}
   ${failed&&record.error?`<p class="scanProblem">${esc(record.error)}</p>`:''}
   ${confirm?`<div class="scanConfirm">
    <strong>Retirer ce scan et ses photos ?</strong>
    ${action('keep','Conserver le scan','Garder','scanLight',job)}
    ${action('confirm','Confirmer le retrait du scan','Retirer','scanDanger',job)}
   </div>`:ready?`<div class="scanActions">
    ${action('accept','Voir la fiche de '+name,'Voir la fiche',canAdd?'scanLight':'scanDark',job)}
    ${canAdd?action('add','Ajouter '+name+' au dressing','Ajouter','scanDark',job):''}
   </div>`:failed?action('retry','Relancer le scan de '+name,icon('repeat')+'Relancer','scanLight',job):''}`;
   let item=cards.get(job);
   if(!item){
    const el=document.createElement('article');
    el.className='scanCard';
    item={el};cards.set(job,item);
   }
   if(item.html!==html||item.photo!==photo){
    const previous=item.el.querySelector('.scanPreview');
    item.el.dataset.state=state;
    item.el.innerHTML=html;
    const thumb=`<span class="scanPhoto">${icon('photo')}</span>`;
    item.el.insertAdjacentHTML('afterbegin',compare?
     action('compare','Comparer les photos de '+name,thumb+icon('expand'),'scanPreview',job):
     `<div class="scanPreview">${thumb}</div>`);
    const next=item.el.querySelector('.scanPhoto');
    if(previous&&item.photo===photo)next.replaceWith(previous.querySelector('.scanPhoto'));
    else preview(next,photo);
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
   const label=busy==='scan-start'?'Préparation…':next?'Garder les photos ici':count>1?'Scanner les '+count+' pièces':'Scanner la pièce';
   start.dataset.hold=next||'';
   start.textContent=label;start.setAttribute('aria-label',label);
   one('.scanQueue').hidden=!records.length;
   const ready=records.filter(r=>r.state==='ready').length;
   const failed=records.filter(r=>r.state==='failed').length;
   const waiting=records.length-ready-failed;
   batch=records.filter(eligible);
   bulk.hidden=batch.length<2||!!confirming;
   const amount=batch.length;
   const title=amount===ready?'Tout ajouter ('+amount+')':'Ajouter '+amount+' pièces';
   bulk.textContent=busy==='scan-add-all'?'Ajout…':title;
   bulk.setAttribute('aria-label',bulk.textContent);
   const progress=[amount&&amount+(amount>1?' prêtes':' prête'),ready>amount&&(ready-amount)+' à vérifier',
    waiting&&waiting+' en cours',failed&&failed+' à relancer'].filter(Boolean).join(' · ');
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
   for(const input of root.querySelectorAll('input'))input.disabled=full||!!busy;
   root.setAttribute('aria-busy',String(!!busy));
   for(const b of root.querySelectorAll('button'))b.disabled=!!busy||!!confirming&&b.dataset.a==='scan-add';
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
   if(key==='scan-close')return dismiss();
   if(!live()||busy)return;
   alert();
   if(key==='scan-drop'){
    staged.splice(Number(job),1);drawDrafts();return update();
   }
   const records=queue.list(),record=records.find(r=>r.job===job);
   const quick=key==='scan-add-all'||key==='scan-add';
   if(quick&&(confirming||key==='scan-add-all'&&batch.length<2))return;
   if(key!=='scan-start'&&key!=='scan-add-all'&&!record)return update();
   if(key==='scan-compare'&&record.source&&record.image)return inspectGarment(root,record.source,record.image);
   if(key==='scan-accept'&&staged.length)return alert('Lance le scan ou retire les photos sélectionnées avant d’ouvrir une autre fiche.');
   if(key==='scan-remove'||key==='scan-keep'){
    confirming=key==='scan-remove'?job:'';
    update();
    cards.get(job)?.el.querySelector(confirming?'[data-a=scan-keep]':'[data-a=scan-remove]')?.focus();
    return;
   }
   const hold=start.dataset.hold||'';
   // Keep the exact displayed batch. Results received during a save are
   // for the next action and must never join an already confirmed selection.
   const selected=key==='scan-add-all'?batch:[record];
   busy=key;update();
   try{
    if(quick){
     if(!selected.every(r=>records.includes(r)&&eligible(r)))throw Error('Les résultats ont changé. Vérifie les fiches.');
     const count=await quickAdd(selected);
     if(!Number.isInteger(count)||count<1||count>selected.length)throw Error('Vérifie les fiches avant de les ajouter.');
     const message=(count===1?'Une pièce ajoutée':count+' pièces ajoutées')+' au dressing.';
     if(!live()){if(owner===version())notify(message);return}
     done.textContent=message;done.hidden=false;
     done.scrollIntoView({block:'nearest'});
    }else if(key==='scan-start'&&staged.length){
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
   }finally{busy='';if(live())update()}
  }
  root.addEventListener('click',ev=>{
   const b=ev.target.closest('button[data-a]');if(!b)return;
   ev.stopPropagation();ev.preventDefault();
   perform(b.dataset.a,b.dataset.id).catch(()=>{if(live())alert('Le scan est indisponible. Réessaie dans un instant.')});
  });
  root.addEventListener('cancel',ev=>{ev.preventDefault();if(confirming){confirming='';update()}else dismiss()});
  root.addEventListener('close',close);
  active={close,update};
  document.body.append(root);
  if(staged.length)drawDrafts();
  update();root.showModal();
 }
 return {open,close:()=>{draft=null;active?.close()},update:()=>active?.update()};
}
