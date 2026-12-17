import {esc as e,clean} from './local.js?opa=f2add2e9fb465047';
import {icon} from './icons.js?opa=f2add2e9fb465047';
import {media,version} from './vault.js?opa=f2add2e9fb465047';
import {localWorker,retainObservation,rememberMatches} from './vision.js?opa=f2add2e9fb465047';
import {knownPrints,similar} from './piece-tools.js?opa=f2add2e9fb465047';

const lengths={size:64,material:256,fit:160,brand:100};
const labels={color:'Couleur',features:'Détails',material:'Matière',fit:'Coupe',size:'Taille',brand:'Marque'};
const title='Relire mes fiches';
const plural=(n,what)=>n+' '+what+(n>1?'s':'');
const missing=(item,k)=>!String(item[k]||'').trim();
const original=item=>item.sourceHash||item.imageHash;
const word=v=>v.charAt(0).toUpperCase()+v.slice(1);

// Never infer a fibre, size, brand or fit from pixels. A material or cut can
// be proposed only when already explicit in the garment's own description.
export function fillIns(item,info){
 const options={};
 const text=clean(item.name);
 const garment=/\b(?:polo|chemise|pantalon|pull|chino|haut|jean|short|veste|blazer|t-shirt|robe|jupe|blouson|sweat)\b/.test(text);
 const fit=garment&&!/\b(?:sans|non|pas|col|manche|bas)\s+(?:coupe\s+)?(?:droit|ajuste|slim|evase|ample|moulant)/.test(text)&&text.match(/\b(ajuste(?:e)?|ample|oversize|moulant(?:e)?|evase(?:e)?|slim(?: fit)?|droit(?:e)?|regular fit)\b/);
 if(missing(item,'fit')&&fit)options.fit=({ajuste:'Ajustée',ajustee:'Ajustée',evase:'Évasée',evasee:'Évasée',droit:'Droite',moulant:'Moulante'})[fit[1]]||word(fit[1]);
 const fiber=String(item.name||'').toLowerCase().match(/\ben (lin|soie|coton|laine(?: mérinos)?|velours(?: côtelé)?|cuir(?: suédé)?|cachemire|daim|polyester|nylon|denim)(?=\s|$)/u);
 if(fiber&&!/\b(melange|imitation|effet|simili|aspect)\b/.test(text)&&missing(item,'material'))options.material=word(fiber[1]);
 if(info?.isPiece&&info.category===item.category){
  if(missing(item,'color')&&info.color)options.color=String(info.color).slice(0,80);
  if(missing(item,'features')&&info.features)options.features=String(info.features).slice(0,310);
 }
 return options;
}

export function accepted(items,proposals,choices,typed=[]){
 const changed=new Map();
 for(const [n,field] of choices){
  const row=proposals[n];
  if(!row||!Object.hasOwn(labels,field)||!Object.hasOwn(row.options,field)||!missing(row.item,field))continue;
  const current=changed.get(row.item)||{...row.item};
  current[field]=row.options[field];changed.set(row.item,current);
 }
 for(const [idx,key,typedValue] of typed){
  const item=items[idx];
  if(!Number.isSafeInteger(idx)||!item||!Object.hasOwn(lengths,key)||!missing(item,key)||typeof typedValue!=='string')continue;
  const value=typedValue.trim().slice(0,lengths[key]);
  if(!value)continue;
  const current=changed.get(item)||{...item};
  current[key]=value;changed.set(item,current);
 }
 return {items:items.map(i=>changed.get(i)||i),updated:[...changed.values()]};
}
function preview(record,pic){
 return `<div class="readPicture">${pic(record)}</div>`;
}
function line(row,n,pic){
 const {item,options,info}=row;
 const text=Object.entries(options).map(([key,value])=>`<label class="check"><input type="checkbox" data-fill="${key}" data-index="${n}"><span><small>${labels[key]} · ${['fit','material'].includes(key)?'Nom de la pièce':info?.uncertain?'Photo à confirmer':'Photo'}</small> ${e(value)}</span></label>`).join('');
 return `<article class="readItem">${preview(item,pic)}<div><strong>${e(item.name)}</strong>${text}</div></article>`;
}

export function readCloset({get,btn,sheet,pic,commit}){
 let active,saving=false;
 const valid=job=>!!job&&job===active&&job.owner===version()&&job.state===get()&&job.el.isConnected&&!job.controller.signal.aborted;
 const clear=()=>{active?.controller.abort();active=null};
 function start(){
  clear();
  const state=get();
  if(!state?.items.length||state.assistantMode!=='vision')return;
  const available=state.items.filter(original);
  const count=available.length;
  sheet(title,`<div class="localChoice">
   <h2>${icon('spark')} ${plural(state.items.length,'pièce')}</h2>
   <p>${count?'Je compare tes photos et je repère les doublons possibles. ':''}Je te propose de compléter les cases vides. Tu choisis ce que tu gardes.</p>
   ${btn('read-run','Relire mon dressing','Relire mon dressing','primary')}
   <small>Sur cet appareil · Aucun envoi</small></div>`,'reread');
 }
 async function run(){
  clear();
  const state=get();
  if(!state?.items.length||state.assistantMode!=='vision')return;
  const total=state.items.length;
  sheet(title,`<div class="localChoice aiProgress" id="reading">
    <h2>${icon('photo')} Mes pièces</h2><p role="status">Préparation…</p>
    <progress max="${total}" value="0" aria-label="Fiches relues"></progress>
    <small>Les originaux restent intacts.</small>${btn('close','Annuler','Annuler','link')}</div>`,'reread');
  const worker=localWorker();
  const panel=document.querySelector('#reading');
  const job=active={state,el:panel,owner:version(),controller:new AbortController(),proposals:[]};
  const {signal}=job.controller,similarities=[],missingPic=[],failed=[],unsure=[];
  const known=[],ambiguous=[];
  let analysed=0;
  try{
   for(const [index,item] of state.items.entries()){
    if(!valid(job))return;
    panel.querySelector('p').textContent=`Pièce ${index+1} sur ${total} · ${item.name}`;
    const hash=original(item);
    let info=null;
    if(!hash)missingPic.push(item);
    else{
     let file;
     try{file=await media(hash)}
     catch{failed.push(item)}
     if(!valid(job))return;
     if(file){
      const [print]=await knownPrints([item],()=>valid(job));
      if(!valid(job))return;
      const duplicate=known.find(x=>hash===x.hash||print&&similar(x.print?.key,print.key));
      if(duplicate)similarities.push([item,duplicate.item]);
      known.push({hash,item,print});
      info=await worker.identify(file,signal);
      if(!valid(job))return;
      if(info.isPiece){
       retainObservation(item,info);
       analysed++;
       if(info.category!==item.category)ambiguous.push(item);
      }else unsure.push(item);
     }
    }
    const options=fillIns(item,info);
    if(Object.keys(options).length)job.proposals.push({item,options,info});
    panel.querySelector('progress').value=index+1;
   }
   if(!valid(job))return;
   await rememberMatches(state.items);
   if(!valid(job))return;
   const indexById=new Map(state.items.map((item,i)=>[item.id,i]));
   const group=(title,values,key='')=>values.length?`<details class="readGroup"><summary>${title} · ${values.length}</summary>
     ${values.map(i=>`<div>${preview(i,pic)}<span>${e(i.name)}
      ${key?`<input type="text" data-manual="${key}" data-index="${indexById.get(i.id)}" maxlength="${lengths[key]}" placeholder="${labels[key]}" autocomplete="off" aria-label="${labels[key]} · ${e(i.name)}">`:''}</span></div>`).join('')}</details>`:'';
   const pairs=similarities.length?`<details class="readGroup"><summary>Ressemblances · ${similarities.length}</summary>
    <p class="fine">Deux pièces peuvent se ressembler. Aucune fusion automatique.</p>
    ${similarities.map(([i,o])=>`<div>${preview(i,pic)}${preview(o,pic)}<span>${e(i.name)}<br>${e(o.name)}</span></div>`).join('')}</details>`:'';
   const list=job.proposals;
   const count=list.length;
   const result=`<div class="readHead"><b>${plural(total,'fiche')} relue${total===1?'':'s'}</b><p>${plural(analysed,'photo')} identifiée${analysed===1?'':'s'} · Sur cet appareil</p></div>`;
   const quality=group('Sans photo',missingPic)+group('À identifier',unsure)+group('Photo illisible',failed)+group('Catégorie à vérifier',ambiguous)+pairs;
   const fields=Object.keys(lengths).map((k,n)=>group(['Taille manquante','Matière à préciser','Coupe à préciser','Marque manquante'][n],state.items.filter(i=>missing(i,k)),k)).join('');
   sheet(title,`<form id="reading-results">${result}
    <p class="fine">${count?'Coche les détails à ajouter. Les champs déjà remplis sont conservés.':fields?'Tu peux compléter les informations manquantes ci-dessous.':'Aucun complément fiable à proposer. Tes fiches sont inchangées.'}</p>
    ${list.map((row,n)=>line(row,n,pic)).join('')}
    <div class="readGroups">${quality+fields}</div>
    <div class="ticket-end"><p class="msg" role="alert"></p>
    ${count||fields?'<button type="submit" class="primary" disabled>Ajouter des détails</button>':btn('close','Terminé','Terminé','primary')}</div>
   </form>`,'reread');
   const form=job.el=document.getElementById('reading-results');
   form.oninput=ev=>{
    if(!valid(job)||saving)return;
    const send=form.querySelector('[type=submit]');
    const matching=(i,k)=>list.findIndex(row=>row.item===state.items[i]&&Object.hasOwn(row.options,k));
    const input=ev.target;
    if(input.dataset.manual){
     const n=matching(input.dataset.index,input.dataset.manual);
     if(n>=0){
      const option=form.querySelector('[data-fill="'+input.dataset.manual+'"][data-index="'+n+'"]');
      if(input.value.trim())option.checked=false;
      option.disabled=!!input.value.trim();
     }
    }
    const n=form.querySelectorAll('[data-fill]:checked').length+[...form.querySelectorAll('[data-manual]')].filter(x=>x.value.trim()).length;
    if(send){send.disabled=!n;send.textContent=n?'Ajouter '+plural(n,'détail'):'Ajouter des détails'}
   };
  }catch(err){
   if(signal.aborted||active!==job)return;
   clear();sheet(title,`<p>${e(err.message||'Lecture interrompue.')} Tes fiches sont inchangées.</p>${btn('read-run','Réessayer','Réessayer','secondary')}`,'reread');
  }finally{worker.close()}
 }
 async function submit(form){
  const job=active;
  if(!valid(job)||job.el!==form||saving)throw Error('Ton dressing a changé. Relance la lecture.');
  const choices=[...form.querySelectorAll('[data-fill]:checked')].map(x=>[Number(x.dataset.index),x.dataset.fill]);
  const typed=[...form.querySelectorAll('[data-manual]')].map(x=>[Number(x.dataset.index),x.dataset.manual,x.value]);
  const result=accepted(job.state.items,job.proposals,choices,typed);
  if(!result.updated.length)return;
  const locked=[...form.querySelectorAll('input,button:not([data-a])')].filter(x=>!x.disabled);
  saving=true;locked.forEach(x=>x.disabled=true);
  try{await commit(job.state,result,()=>{saving=false})}
  finally{saving=false;if(form.isConnected)locked.forEach(x=>x.disabled=false)}
 }
 return {start,run,submit,clear,writing:()=>saving};
}
