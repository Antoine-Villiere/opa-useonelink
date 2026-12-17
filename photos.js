import {esc as e,categories,uid,clean} from './local.js?opa=a68fcc754192d7a5';
import {thumbnail,asDataURL,checkedImage,digest,stagePhoto,version} from './vault.js?opa=a68fcc754192d7a5';
import {signature,similar,knownPrints} from './piece-tools.js?opa=a68fcc754192d7a5';
import {localWorker,affinity,retainObservation,rememberMatches,recallMatches,resemble,closestObservation} from './vision.js?opa=a68fcc754192d7a5';
import {matchesPiece} from './selection.js?opa=a68fcc754192d7a5';
import {infer} from './stylist.js?opa=a68fcc754192d7a5';
import {icon} from './icons.js?opa=a68fcc754192d7a5';

export const multiButton=()=>`<label class="scan-qr manyPhotos">${icon('photo')} Plusieurs photos
 <input type="file" id="many-photos" accept="image/*" multiple class="visually" aria-label="Ajouter plusieurs photos"></label>`;
const plural=(n,noun='pièce')=>n+' '+noun+(n>1?'s':'');
const label=(key,title,value,max=80)=>`<label>${title}<input data-field="${key}" value="${e(value)}" maxlength="${max}" autocomplete="off"></label>`;
export const photoHashes=i=>[i.sourceHash,i.imageHash,...(i.previous||[]),...(i.closeups||[])].filter(Boolean);
export function copyIndex(items){
 const map=new Map();
 for(const i of items)for(const key of photoHashes(i))if(!map.has(key))map.set(key,i);
 return map;
}

// The camera never decides that two garments are one. Neighbours are shown
// for comparison. Only a user selection can associate an original with a row.
const normalized=value=>clean(value).replace(/['’&]/g,'').replace(/[\W_]+/g,' ').trim();
export function photoMatches(items,info,query='',suggested=''){
 const matches=matchesPiece(query);
 const word=normalized(info.name),tone=normalized(info.color).split(' ')[0];
 return items.filter(matches).map(item=>{
  let rank=0;
  const label=normalized([item.name,item.model,item.aliases].join(' '));
  const color=normalized(item.color);
  if(item.id===suggested)rank+=120;
  if(info.isPiece){
   if(item.category===info.category)rank+=10;
   if(word&&(' '+label+' ').includes(' '+word+' '))rank+=13;
   if(tone&&color.split(' ').includes(tone))rank+=8;
   if(!item.imageHash&&!item.sourceHash&&item.category===info.category)rank+=6;
   const similarity=affinity(item,info);
   if(similarity>.8)rank+=15+220*(similarity-.8);
  }
  return {item,rank};
 }).sort((a,b)=>b.rank-a.rank).map(x=>x.item);
}
// Group only after a deliberate choice. A link always points back to an
// earlier photo in this review, never to an identifier from a filename.
export function groupedSlots(rows,selected){
 const roots=new Map();
 for(const n of selected){
  if(!Number.isInteger(n)||n<0||n>=rows.length||roots.has(n))throw Error('Sélection à vérifier.');
  const {parent,linked}=rows[n];
  if(parent==null){roots.set(n,n);continue}
  if(linked||!Number.isInteger(parent)||parent>=n||!roots.has(parent))throw Error('Coche d’abord la photo à laquelle associer cette vue.');
  roots.set(n,roots.get(parent));
 }
 return roots;
}
const attached=row=>!!row.linked||Number.isInteger(row.parent);
function closest(source,items,prints,key,rows){
 const near=prints.find(v=>similar(key,v.key));
 if(near)return near;
 const current=resemble(source,items);
 if(current||!rows.length)return current;
 const match=closestObservation(source,rows.map(r=>r.info));
 if(match)return {slot:rows.findIndex(r=>r.info===match.item),ambiguous:match.ambiguous};
}
function folder(enabled,hasItems,multi){
 return enabled?`<div class="photoAssignment">
    <button type="button" class="link" data-pick="find" aria-expanded="false">${multi?'Associer':'Fiche existante'}</button>
    <button type="button" class="link" data-pick="new" hidden>Nouvelle pièce</button>
    <div class="photoFolder" hidden>
     <input type="search" maxlength="100" autocomplete="off" data-match placeholder="Nom, marque, taille…" aria-label="Rechercher une fiche" ${hasItems?'':'hidden'}>
     <div class="folderResults"></div>
    </div>
    <div data-attached hidden></div>
  </div>`:'';
}
export function linkExtra(item,hash){
 if(photoHashes(item).includes(hash))throw Error('Photo déjà enregistrée.');
 if((item.previous||[]).length>=512)throw Error('Cette fiche contient déjà 512 versions.');
 return {...item,previous:[...(item.previous||[]),hash]};
}
function attachments(form,job,{get,pic,update}){
 const rowOf=card=>job.rows[Number(card.dataset.slot)];
 const folderOf=card=>card.querySelector('.photoFolder');
 const status=()=>form.querySelector('.msg').textContent='';
 const resetQuery=card=>folderOf(card).querySelector('[data-match]').value='';
 function results(card,limit=6){
  const container=folderOf(card),row=rowOf(card),term=container.querySelector('[data-match]').value;
  const list=photoMatches(get().items,row.info,term,row.suggested);
  const parents=[],matches=matchesPiece(term);
  const here=Number(card.dataset.slot);
  for(const other of form.querySelectorAll('article')){
   const slot=Number(other.dataset.slot);
   if(slot>=here)break;
   const photo=job.rows[slot];
   if(!other.querySelector('[data-choose]').checked||attached(photo))continue;
   const data=fields(other);
   if(term&&!matches(data))continue;
   parents.push({slot,name:data.name||'À identifier',preview:photo.preview});
  }
  parents.sort((a,b)=>Number(b.slot===row.nearSlot)-Number(a.slot===row.nearSlot));
  const pending=({slot,name,preview})=>`<button type="button" data-pick="group" data-photo="${slot}">
    <span class="smallArt"><img src="${preview}" alt=""></span><span>${e(name)}<small>Photo ${slot+1} de ce lot</small></span></button>`;
  const each=item=>{
   const summary=[item.brand,item.color,item.size].filter(Boolean).join(' · ');
   return `<button type="button" data-pick="link" data-target-id="${e(item.id)}"><span class="smallArt">${item.imageHash?pic(item):icon('photo')}</span>
    <span>${e(item.name)}<small>${e(summary)}${item.imageHash?'':(summary?' · ':'')+'Sans photo'}</small></span></button>`;
  };
  const results=container.querySelector('.folderResults');
  if(limit===6)results.scrollTop=0;
  const options=list.map(item=>({item}));
  const batch=parents.map(photo=>({photo}));
  const all=Number.isInteger(row.nearSlot)||!row.suggested?[...batch,...options]:[...options,...batch];
  const empty=get().items.length?'Aucune fiche trouvée. Essaie un autre nom.':'Coche d’abord la première photo de cette pièce.';
  results.innerHTML=(all.length?all.slice(0,limit).map(x=>x.photo?pending(x.photo):each(x.item)).join(''):'<p class="fine">'+empty+'</p>')+
   (all.length>limit?`<button type="button" class="link" data-pick="more" data-limit="${limit+15}">Voir plus</button>`:'');
 }
 function expand(card,open){
   const container=folderOf(card),find=card.querySelector('[data-pick=find]');
   find.setAttribute('aria-expanded',String(open));
   find.textContent=open?'Fermer la liste':attached(rowOf(card))?'Changer de fiche':job.rows.length>1?'Associer':'Fiche existante';
   container.hidden=!open;
   if(open){results(card);container.scrollIntoView({block:'nearest'})}
   else container.querySelector('.folderResults').replaceChildren();
 }
 function assign(card,linked,parent){
  const row=rowOf(card),box=card.querySelector('[data-attached]'),desc=card.querySelector('details');
  const check=card.querySelector('[data-choose]');
  if(!attached(row))row.beforeLink=check.checked;
  row.linked=linked;row.parent=parent;
  const on=attached(row);
  desc.hidden=on;
  if(on)desc.open=false;
  card.querySelector('[data-pick=new]').hidden=!on;
  check.checked=on||!!row.beforeLink;
  box.hidden=!on;
  if(linked)box.innerHTML=`<span class="smallArt">${linked.imageHash?pic(linked):icon('check')}</span>
   <span><strong>${e(linked.name)}</strong><small data-purpose></small></span>`;
  else if(on)box.innerHTML=`<span class="smallArt"><img src="${job.rows[parent].preview}" alt=""></span>
   <span><strong>Même pièce que la photo ${parent+1}</strong><small data-purpose></small></span>`;
  else box.replaceChildren();
  expand(card,false);resetQuery(card);status();update(form);
 }
 form.addEventListener('input',ev=>{
  if(ev.target.hasAttribute('data-match'))results(ev.target.closest('article'));
 });
 form.addEventListener('keydown',ev=>{
  if(ev.target.hasAttribute('data-match')&&ev.key==='Enter')ev.preventDefault();
 });
 form.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-pick]');if(!el||el.disabled||!form.isConnected||job.controller.signal.aborted)return;
  const card=el.closest('article');
  switch(el.dataset.pick){
   case 'find':return expand(card,folderOf(card).hidden);
   case 'more':return results(card,Number(el.dataset.limit));
   case 'new':return assign(card,null);
   case 'group':{
    const parent=Number(el.dataset.photo);
    const other=form.querySelector('article[data-slot="'+parent+'"]');
    if(!other||parent>=Number(card.dataset.slot)||!other.querySelector('[data-choose]').checked||attached(rowOf(other))){
     results(card);form.querySelector('.msg').textContent='La sélection a changé. Vérifie la première photo.';return;
    }
    return assign(card,null,parent);
   }
   case 'link':{
    const item=get().items.find(i=>i.id===el.dataset.targetId);
    if(item)assign(card,item);
    else form.querySelector('.msg').textContent='Fiche introuvable. Relance la sélection.';
   }
  }
 });
 return card=>expand(card,true);
}

function tile(i,n,canLink,multi){
 const {info,preview,warning,keep}=i;
 const details=info.isPiece?[info.color,info.features].filter(Boolean).join(' · '):'Précise le nom et la catégorie';
 return `<article class="photoPick" data-slot="${n}">
 <label class="photoHead">
  <input type="checkbox" data-choose ${keep?'checked':''} aria-label="Ajouter la photo ${n+1}">
  <span class="photoNumber"><img src="${preview}" alt="" loading="lazy">${multi?'<i aria-hidden="true">'+(n+1)+'</i>':''}</span>
  <span><b>${e(info.name||'À identifier')}</b><small>${e(details)}</small><em>${e(warning)}</em></span>
 </label>
 ${folder(canLink||n>0,canLink,multi)}
 <details><summary>${info.isPiece?'Modifier':'Compléter la fiche'}</summary>
 ${label('name','Nom',info.name||'',130)}
 <div class="pair"><label>Catégorie<select data-field="category">
  ${!info.category?'<option value="">Choisir</option>':''}
  ${Object.entries(categories).map(([k,name])=>`<option value="${k}" ${k===info.category?'selected':''}>${name}</option>`).join('')}
 </select></label>${label('color','Couleur',info.color||'')}</div>
 <div class="pair">${label('brand','Marque','',100)}${label('size','Taille','',64)}</div>
 <div class="pair">${label('material','Matière','',256)}${label('fit','Coupe','',160)}</div>
 <label>Détails visuels<textarea data-field="features" rows="2" maxlength="310">${e(info.features||'')}</textarea></label>
 <label>Mon commentaire<textarea data-field="notes" rows="2" maxlength="4000"></textarea></label>
 </details></article>`;
}
export function asPiece(fields,fingerprint){
 const take=(k,n)=>String(fields[k]??'').trim().slice(0,n);
 const name=take('name',130),category=fields.category;
 if(!name||!Object.hasOwn(categories,category))throw Error('Vérifie le nom et la catégorie.');
 const notes=take('notes',4000),color=take('color',80);
 const features=take('features',310),material=take('material',256),fit=take('fit',160);
 const hints=infer([name,notes,color,features,material,fit].join(' '));
 return {id:uid(),name,color,notes,features,category,fingerprint,
  brand:take('brand',100),size:take('size',64),material,fit,sku:'',
  style:hints.style||'',seasons:hints.seasons||[],favorite:false,available:true,
  provenance:'Photo ajoutée sur cet appareil.'};
}
const fields=card=>Object.fromEntries([...card.querySelectorAll('[data-field]')].map(x=>[x.dataset.field,x.value.trim()]));
const aborted=()=>new DOMException('Annulé','AbortError');

// A batch stays in volatile memory until explicit confirmation. Full images
// are decoded sequentially, with only small thumbnails retained for review.
export function batchPhotos({get,sheet,btn,pic,commit}){
 let active,committing=false;
 const clear=()=>{active?.controller.abort();active=null};
 const check=task=>{
  if(!task||task!==active||task.controller.signal.aborted||task.generation!==version()||!task.panel.isConnected)throw aborted();
 };
 const update=form=>{
  const all=[],used=new Set(),rows=active.rows;
  let n=0,links=0;
  for(const card of form.querySelectorAll('article')){
   const row=rows[Number(card.dataset.slot)],target=row.linked;
   const check=card.querySelector('[data-choose]');
   const parent=all[row.parent];
   if(parent&&!parent.checked){
    if(!check.disabled)row.paused=check.checked;
    check.checked=false;check.disabled=true;
   }else if(check.disabled&&!committing){
    check.disabled=false;check.checked=!!row.paused;
   }
   all.push(check);
   if(check.checked)n++;
   if(!attached(row))continue;
   if(check.checked)links++;
   const purpose=card.querySelector('[data-purpose]');
   if(parent){
    purpose.textContent=check.disabled?'Coche la photo '+(row.parent+1)+' pour inclure cette vue.':check.checked?'Vue supplémentaire':'Photo non sélectionnée';
    continue;
   }
   const extra=target.imageHash||target.sourceHash||used.has(target.id);
   purpose.textContent=!check.checked?'Photo non sélectionnée':extra?'Vue en plus · Photo principale conservée':'Photo principale · Détails conservés';
   if(check.checked)used.add(target.id);
  }
  const button=form.querySelector('[type=submit]');
  button.disabled=n===0;
  button.textContent=links?(links===n?'Associer '+plural(n,'photo'):'Ajouter '+plural(n-links)+' · Associer '+plural(links,'photo')):n?'Ajouter '+plural(n):'Sélectionne tes pièces';
  const toggle=form.querySelector('[data-a="batch-toggle"]');
  const label=n?'Tout décocher':'Cocher les propositions';
  toggle.textContent=label;toggle.setAttribute('aria-label',label);
  toggle.disabled=!n&&!rows.some(x=>x.keep||attached(x));
  form.querySelector('output').textContent=n+' / '+all.length;
 };
 function toggle(){
  const f=active?.panel;
  if(!f?.isConnected||f.id!=='photo-results'||committing)return;
  const reset=!!f.querySelector('[data-choose]:checked');
  const selected=new Set();
  if(!reset){
   for(let n=active.rows.length-1;n>=0;n--){
    const row=active.rows[n];
    if(row.keep||attached(row)||selected.has(n)){
     selected.add(n);
     if(Number.isInteger(row.parent))selected.add(row.parent);
    }
   }
  }
  for(const [n,ch] of f.querySelectorAll('[data-choose]').entries()){
   active.rows[n].paused=selected.has(n);ch.checked=selected.has(n);
  }
  update(f);
 }
 async function start(input,compare=null){
  if(!input?.isConnected||!(compare?.photo||input.files?.length)||get()?.assistantMode!=='vision')return;
  if(!compare&&input.closest('#editor')?.dataset.changed){input.value='';throw Error('Enregistre d’abord ta pièce. Ta saisie est conservée.')}
  const files=compare?[compare.photo]:[...input.files];if(!compare)input.value='';
  clear();
  sheet('Mes photos',`<div class="localChoice aiProgress" id="batch-load">
   <h2>${icon('spark')} Mes nouvelles pièces</h2>
   <p role="status">Préparation de la lecture…</p><progress max="${files.length}" value="0" aria-label="Lecture des photos"></progress>
   <small>Sur cet appareil · Sans envoi</small>${btn('close','Annuler','Annuler','link')}</div>`,'many');
  const panel=document.getElementById('batch-load');
  const job=active={controller:new AbortController(),generation:version(),rows:[],panel};
  const {signal}=job.controller;
  const worker=localWorker();
  let duplicates=0,missed=0;
  try{
   const all=[...get().items,...get().trash],known=copyIndex(all);
   let possible;
   const details=[];
   for(let pos=0;pos<files.length;pos++){
    check(job);
    panel.querySelector('p').textContent=`Photo ${pos+1} sur ${files.length}`;
    let file,sha,preview,key;
    try{
     file=await checkedImage(files[pos],true);
     sha=await digest(file);
     if(known.has(sha)){duplicates++;continue}
     preview=await asDataURL(await thumbnail(file,180));
     key=await signature(file);
    }catch{missed++;continue}
    finally{panel.querySelector('progress').value=pos+1}
    check(job);
    if(!possible){
     await recallMatches(get().items,()=>active===job&&panel.isConnected);
     check(job);
     possible=await knownPrints(all,()=>active===job&&panel.isConnected,(n,total)=>{
      if(n===1||n%7===0)panel.querySelector('p').textContent='Comparaison avec ton dressing · '+n+' / '+total;
     });
     check(job);
     panel.querySelector('p').textContent=`Photo ${pos+1} sur ${files.length}`;
    }
    const info=compare?.info||await worker.identify(file,signal);
    check(job);
    const duplicate=compare?.candidate||closest(info,get().items,possible,key,job.rows);
    const warning=duplicate?.ambiguous?'Plusieurs pièces proches':Number.isInteger(duplicate?.slot)?'Ressemble à la photo '+(duplicate.slot+1):duplicate?'Proche de « '+duplicate.name+' »':info.uncertain?'À confirmer':'';
    const row={info,file,sha,preview,key,warning,nearSlot:duplicate?.slot,suggested:duplicate?.id,keep:!!info.isPiece&&!duplicate&&!info.uncertain};
    job.rows.push(row);
    known.set(sha,row);possible.push({key,slot:job.rows.length-1});
   }
   check(job);
   if(duplicates)details.push(plural(duplicates,'doublon')+' écarté'+(duplicates>1?'s':''));
   if(missed)details.push(plural(missed,'photo')+' illisible'+(missed>1?'s':''));
   const summary=details.length?`<p class="fine" role="status">${e(details.join(' · '))}</p>`:'';
   if(!job.rows.length){
    sheet('Mes photos',summary+'<p>Aucune nouvelle photo à ajouter.</p>'+multiButton(),'many');clear();return
   }
   sheet('Mes photos',`<form id="photo-results">${summary}
    <div class="batch-select"><output></output>${btn('batch-toggle','Tout décocher','Tout décocher','link')}</div>
    ${job.rows.map((row,n)=>tile(row,n,!!get().items.length,job.rows.length>1)).join('')}
    <div class="ticket-end"><p class="msg" role="alert"></p><button class="primary" type="submit">Ajouter</button></div></form>`,'many');
   const form=job.panel=document.getElementById('photo-results');
   const find=attachments(form,job,{get,pic,update});
   if(compare)find(form.querySelector("article"));
   form.oninput=ev=>{
    if(job!==active)return;
    form.querySelector('.msg').textContent='';
    const card=ev.target.closest('article');
    if(card&&ev.target.dataset.field){
     const data=fields(card);
     card.querySelector('b').textContent=data.name||'À nommer';
     card.querySelector('small').textContent=[data.color,data.features].filter(Boolean).join(' · ');
    }
    if(card&&!attached(job.rows[Number(card.dataset.slot)])&&ev.target.checked&&(!fields(card).name||!fields(card).category))card.querySelector('details').open=true;
    update(form);
   };
   update(form);
  }catch(err){
   if(signal.aborted||active!==job)return;
   clear();
   sheet('Mes photos',`<p>${e(err.message||'Lecture interrompue.')} Aucune pièce ajoutée.</p>${multiButton()}`,'many');
  }finally{worker.close()}
 }
 async function submit(form){
  const job=active;
  check(job);if(job.panel!==form||committing)return;
  const todo=[...form.querySelectorAll('[data-choose]:checked')].map(x=>x.closest('article'));
  if(!todo.length)return;
  const initial=get();
  const changes=new Map();
  const existing=copyIndex([...initial.items,...initial.trash]);
  const assets=new Map(),added=[],send=form.querySelector('[type=submit]');
  const slots=todo.map(card=>Number(card.dataset.slot));
  const roots=groupedSlots(job.rows,slots);
  const staged=todo.map((card,n)=>{
   const slot=slots[n],entry=job.rows[slot],data=fields(card);
   if(!entry||existing.has(entry.sha))throw Error('Cette photo se trouve déjà dans le dressing.');
   existing.set(entry.sha,entry);
   if(roots.get(slot)!==slot)return {entry,extraFor:roots.get(slot)};
   if(entry.linked){
    if(!initial.items.includes(entry.linked))throw Error('Fiche modifiée. Rouvre la sélection.');
    return {entry,slot};
   }
   if(!data.name||!data.category){
    card.querySelector('details').open=true;
    card.querySelector('[data-field="'+(!data.name?'name':'category')+'"]').focus();
    throw Error('Vérifie le nom et la catégorie.');
   }
   return {entry,slot,item:asPiece(data,entry.key)};
  });
  if(initial.items.length+staged.filter(s=>s.item).length>5000)throw Error('Vérifie la taille de la collection.');
  const locked=[...form.querySelectorAll('input,textarea,select,button')].filter(x=>!x.disabled);
  locked.forEach(x=>x.disabled=true);
  try{
   const destinations=new Map(),associations=[];
   for(const [index,{entry,item,slot,extraFor}] of staged.entries()){
    check(job);send.textContent=`Préparation · ${index+1} / ${todo.length}`;
    const target=destinations.get(extraFor);
    const linked=entry.linked||target?.linked;
    const previous=linked&&(changes.get(linked.id)||linked);
    if(extraFor!==undefined||previous&&(previous.imageHash||previous.sourceHash)){
     // Keep any additional angle exactly as chosen. The principal image,
     // original, fitting inputs and garment details must remain untouched.
     if(await digest(entry.file)!==entry.sha)throw Error('Cette photo a changé. Recommence la sélection.');
     assets.set(entry.sha,entry.file);
     if(previous)changes.set(linked.id,linkExtra(previous,entry.sha));
     else if(target?.item)Object.assign(target.item,linkExtra(target.item,entry.sha));
     else throw Error('La première photo a changé. Vérifie la sélection.');
    }else{
     const fresh=item||{...previous,fingerprint:entry.key,studio:false};
     fresh.image=await asDataURL(await thumbnail(entry.file,1536));
     await stagePhoto(fresh,entry.file,assets);
     if(fresh.sourceHash!==entry.sha)throw Error('Cette photo a changé. Recommence la sélection.');
     retainObservation(fresh,entry.info);
     if(item)added.push(fresh);
     else changes.set(linked.id,fresh);
    }
    const destination=target||{linked,item};
    if(slot!==undefined)destinations.set(slot,destination);
    associations.push({destination,entry});
   }
   check(job);if(get()!==initial)throw Error('Ton dressing a changé. Recommence la sélection.');
   send.textContent='Enregistrement…';
   committing=true;
   await commit(added,assets,()=>{committing=false},changes);
   if(job.generation===version()){
    const confirmed=associations.map(({destination,entry})=>({
     item:destination.item||changes.get(destination.linked.id),hash:entry.sha,info:entry.info
    }));
    await rememberMatches([...added,...changes.values()],confirmed);
   }
  }finally{
   committing=false;
   if(form.isConnected){locked.forEach(x=>x.disabled=false);update(form)}
  }
 }
 return {start,submit,clear,toggle,writing:()=>committing};
}
