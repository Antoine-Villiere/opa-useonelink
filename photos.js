import {esc as e,categories,uid} from './local.js?opa=5899d3cecf24aa29';
import {thumbnail,asDataURL,checkedImage,digest,stagePhoto,version} from './vault.js?opa=5899d3cecf24aa29';
import {signature,similar,knownPrints} from './piece-tools.js?opa=5899d3cecf24aa29';
import {localWorker} from './vision.js?opa=5899d3cecf24aa29';
import {infer} from './stylist.js?opa=5899d3cecf24aa29';
import {icon} from './icons.js?opa=5899d3cecf24aa29';

export const multiButton=()=>`<label class="scan-qr manyPhotos">${icon('photo')} Plusieurs photos
 <input type="file" id="many-photos" accept="image/*" multiple class="visually" aria-label="Ajouter plusieurs photos"></label>`;
const plural=(n,noun='pièce')=>n+' '+noun+(n>1?'s':'');
const label=(key,title,value,max=80)=>`<label>${title}<input data-field="${key}" value="${e(value)}" maxlength="${max}" autocomplete="off"></label>`;
export const photoHashes=i=>[i.sourceHash,i.imageHash,...(i.previous||[])].filter(Boolean);
export function copyIndex(items){
 const map=new Map();
 for(const i of items)for(const key of photoHashes(i))if(!map.has(key))map.set(key,i);
 return map;
}
function tile(i,n){
 const {info,preview,warning,keep}=i;
 const details=info.isPiece?[info.color,info.features].filter(Boolean).join(' · '):'Précise le nom et la catégorie';
 return `<article class="photoPick" data-slot="${n}">
 <label class="photoHead">
  <input type="checkbox" data-choose ${keep?'checked':''} aria-label="Ajouter la photo ${n+1}">
  <img src="${preview}" alt="" loading="lazy">
  <span><b>${e(info.name||'À identifier')}</b><small>${e(details)}</small><em>${e(warning)}</em></span>
 </label>
 <details><summary>${info.isPiece?'Modifier':'Compléter la fiche'}</summary>
 ${label('name','Nom',info.name||'',130)}
 <div class="pair"><label>Catégorie<select data-field="category">
  ${!info.category?'<option value="">Choisir</option>':''}
  ${Object.entries(categories).map(([k,name])=>`<option value="${k}" ${k===info.category?'selected':''}>${name}</option>`).join('')}
 </select></label>${label('color','Couleur',info.color||'')}</div>
 <div class="pair">${label('brand','Marque','',100)}${label('size','Taille','',64)}</div>
 <label>Détails visuels<textarea data-field="features" rows="2" maxlength="310">${e(info.features||'')}</textarea></label>
 <label>Mon commentaire<textarea data-field="notes" rows="2" maxlength="4000"></textarea></label>
 </details></article>`;
}
export function asPiece(fields,fingerprint){
 const take=(k,n)=>String(fields[k]??'').trim().slice(0,n);
 const name=take('name',130),category=fields.category;
 if(!name||!Object.hasOwn(categories,category))throw Error('Vérifie le nom et la catégorie.');
 const notes=take('notes',4000),color=take('color',80);
 const features=take('features',310),hints=infer([name,notes,color,features].join(' '));
 return {id:uid(),name,color,notes,features,category,fingerprint,
  brand:take('brand',100),size:take('size',64),material:'',fit:'',sku:'',
  style:hints.style||'',seasons:hints.seasons||[],favorite:false,available:true,
  provenance:'Photo ajoutée sur cet appareil.'};
}
const fields=card=>Object.fromEntries([...card.querySelectorAll('[data-field]')].map(x=>[x.dataset.field,x.value.trim()]));
const aborted=()=>new DOMException('Annulé','AbortError');

// A batch stays in volatile memory until explicit confirmation. Full images
// are decoded sequentially, with only small thumbnails retained for review.
export function batchPhotos({get,sheet,btn,commit}){
 let active,committing=false;
 const clear=()=>{active?.controller.abort();active=null};
 const check=task=>{
  if(!task||task!==active||task.controller.signal.aborted||task.generation!==version()||!task.panel.isConnected)throw aborted();
 };
 const update=form=>{
  const n=form.querySelectorAll('[data-choose]:checked').length;
  const button=form.querySelector('[type=submit]');
  button.disabled=n===0;
  button.textContent=n?'Ajouter '+plural(n):'Sélectionne tes pièces';
  const toggle=form.querySelector('[data-a="batch-toggle"]'),all=[...form.querySelectorAll('[data-choose]')];
  const label=n?'Tout décocher':'Cocher les propositions';
  toggle.textContent=label;toggle.setAttribute('aria-label',label);
  toggle.disabled=!n&&!active.rows.some(x=>x.keep);
  form.querySelector('output').textContent=n+' / '+all.length;
 };
 function toggle(){
  const f=active?.panel;
  if(!f?.isConnected||f.id!=='photo-results'||committing)return;
  const reset=!!f.querySelector('[data-choose]:checked');
  for(const [n,ch] of f.querySelectorAll('[data-choose]').entries())ch.checked=!reset&&active.rows[n].keep;
  update(f);
 }
 async function start(input){
  if(!input?.isConnected||!input.files?.length||get()?.assistantMode!=='vision')return;
  if(input.closest('#editor')?.dataset.changed){input.value='';throw Error('Enregistre d’abord ta pièce. Ta saisie est conservée.')}
  const files=[...input.files];input.value='';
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
     possible=await knownPrints(all,()=>active===job&&panel.isConnected,(n,total)=>{
      if(n===1||n%7===0)panel.querySelector('p').textContent='Comparaison avec ton dressing · '+n+' / '+total;
     });
     check(job);
     panel.querySelector('p').textContent=`Photo ${pos+1} sur ${files.length}`;
    }
    const info=await worker.identify(file,signal);
    check(job);
    const duplicate=possible.find(v=>similar(key,v.key));
    const warning=duplicate?'Proche de « '+duplicate.name+' »':info.uncertain?'À confirmer':'';
    const row={info,file,sha,preview,key,warning,keep:!!info.isPiece&&!duplicate&&!info.uncertain};
    job.rows.push(row);
    known.set(sha,row);possible.push({key,name:info.name||'une autre photo'});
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
    ${job.rows.map(tile).join('')}
    <div class="ticket-end"><p class="msg" role="alert"></p><button class="primary" type="submit">Ajouter</button></div></form>`,'many');
   const form=job.panel=document.getElementById('photo-results');
   form.oninput=ev=>{
    if(job!==active)return;
    form.querySelector('.msg').textContent='';
    const card=ev.target.closest('article');
    if(card&&ev.target.dataset.field){
     const data=fields(card);
     card.querySelector('b').textContent=data.name||'À nommer';
     card.querySelector('small').textContent=[data.color,data.features].filter(Boolean).join(' · ');
    }
    if(card&&ev.target.checked&&(!fields(card).name||!fields(card).category))card.querySelector('details').open=true;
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
  if(initial.items.length+todo.length>5000)throw Error('Vérifie la taille de la collection.');
  const existing=copyIndex([...initial.items,...initial.trash]);
  const assets=new Map(),added=[],send=form.querySelector('[type=submit]');
  const staged=todo.map(card=>{
   const entry=job.rows[Number(card.dataset.slot)],data=fields(card);
   if(!entry||existing.has(entry.sha))throw Error('Cette photo se trouve déjà dans le dressing.');
   if(!data.name||!data.category){
    card.querySelector('details').open=true;
    card.querySelector('[data-field="'+(!data.name?'name':'category')+'"]').focus();
    throw Error('Vérifie le nom et la catégorie.');
   }
   existing.set(entry.sha,entry);
   return {entry,item:asPiece(data,entry.key)};
  });
  const locked=[...form.querySelectorAll('input,textarea,select,button')].filter(x=>!x.disabled);
  locked.forEach(x=>x.disabled=true);
  try{
   for(const {entry,item} of staged){
    check(job);send.textContent=`Préparation · ${added.length+1} / ${todo.length}`;
    item.image=await asDataURL(await thumbnail(entry.file,1536));
    await stagePhoto(item,entry.file,assets);
    if(item.sourceHash!==entry.sha)throw Error('Cette photo a changé. Recommence la sélection.');
    added.push(item);
   }
   check(job);if(get()!==initial)throw Error('Ton dressing a changé. Recommence la sélection.');
   send.textContent='Enregistrement…';
   committing=true;
   await commit(added,assets,()=>{committing=false});
  }finally{
   committing=false;
   if(form.isConnected){locked.forEach(x=>x.disabled=false);update(form)}
  }
 }
 return {start,submit,clear,toggle,writing:()=>committing};
}
