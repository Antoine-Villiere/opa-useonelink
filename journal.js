import {clean,esc as e,day,shift,uid} from './local.js?opa=c54384e3f25f1e66';
import {icon} from './icons.js?opa=c54384e3f25f1e66';
export function journalEditor({sheet,btn,row,pic,gallery,records,items,find,save,friends,versions=()=>[]}){
 let draft,baseline,replace='',choice='',q='',saving=false;
 const snapshot=()=>JSON.stringify([draft.date,draft.ids,draft.mood||'',draft.event||'',document.querySelector('#jr-form [name=sendLook]')?.checked]);
 const button=(a,label,html,id='',cls='jr-icon')=>btn('jr-'+a,label,html,cls,id);
 function open(record){
  draft=record?{...record,ids:record.ids.slice()}:{id:'',date:day(),ids:[],mood:'',event:''};
  draw();baseline=snapshot();
 }
 function draw(){
  const pieces=draft.ids.map(find).filter(Boolean);
  const line=i=>`<div class="jr-part">
   ${button('replace','Remplacer '+i.name,`<span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.color,i.brand].filter(Boolean).join(' · '))}</small></span>${icon('swap')}`,i.id,'jr-swap')}
   ${button('remove','Retirer '+i.name+' de la tenue',icon('x'),i.id)}
  </div>`;
  sheet(draft.id?'Modifier la tenue':'Ajouter une tenue',`<form id="jr-form">
   <label>Jour<input required type="date" name="date" value="${e(draft.date)}"></label>
   <div class="jr-pieces">${pieces.map(line).join('')}${row('jr-add','Ajouter une pièce','plus')}</div>
   <label>Occasion<input name="event" maxlength="150" value="${e(draft.event)}" placeholder="Bureau, dîner, balade…"></label>
   <label>Note<textarea name="mood" maxlength="180" rows="2" placeholder="Confort, humeur, à retenir…">${e(draft.mood)}</textarea></label>
   <div id="jr-privacy">${friends.check(draft,'journal')}</div>
   ${draft.id?friends.shareButton(records().find(x=>x.id===draft.id)):''}
   <button class="primary" type="submit" ${pieces.length?'':'disabled'}>${icon('check')}Enregistrer</button>
   ${draft.id&&versions(draft.date).length?`<details><summary>Versions précédentes</summary>
    ${versions(draft.date).map(h=>row('jr-revision',h.worn?'Ancienne tenue':'Ancienne proposition','clock',h.ids.map(id=>find(id)?.name).filter(Boolean).join(' · '),h.id)).join('')}
    <p class="fine">Choisis une version pour la revoir avant d’enregistrer.</p></details>`:''}
   ${button('cancel','Annuler','Annuler','','link')}
   </form>`,'journal');
  const form=document.querySelector('#jr-form');
  form.oninput=()=>read(form);
  form.onchange=()=>read(form);
 }
 function read(form){
  const last=draft.date;
  for(const name of ['date','mood','event'])draft[name]=form.elements[name].value;
  if(form.elements.sendLook)draft.private=!form.elements.sendLook.checked;
  if(last!==draft.date)form.querySelector('#jr-privacy').innerHTML=friends.check(draft,'journal');
 }
 function list(){
  const choices=items().filter(i=>!draft.ids.includes(i.id)&&(!choice||choice===i.category)&&
    clean(q).split(/\s+/).every(t=>clean([i.name,i.brand,i.color,i.size,i.notes,i.material,i.features,i.aliases,i.fit,i.sku].join(' ')).includes(t)));
  return choices.length?gallery(choices,'jr-pick'):'<p class="fine">Aucune autre pièce. Essaie une autre recherche.</p>';
 }
 function chooser(){
  sheet(replace?'Remplacer la pièce':'Ajouter une pièce',`<div class="jr-choose">${button('back','Retour à la tenue',icon('prev')+'Tenue','','link')}
   ${replace?button('all',choice?'Tout le dressing':'Même catégorie',choice?'Tout le dressing':'Même catégorie','','chip'):''}</div>
   <div class="search">${icon('search')}<input id="jr-search" type="search" aria-label="Rechercher une pièce" placeholder="Nom, couleur, marque…" value="${e(q)}"></div>
   <div id="jr-grid">${list()}</div>`,'journal-picker');
  document.querySelector('#jr-search').oninput=ev=>{q=ev.target.value;document.querySelector('#jr-grid').innerHTML=list()};
 }
 function action(a,id){
  if(!draft||saving)return;
  const form=document.querySelector('#jr-form');
  if(form)read(form);
  switch(a){
   case 'jr-cancel':return document.querySelector('dialog[open] [data-a=close]')?.click();
   case 'jr-revision':{
    const old=versions(draft.date).find(h=>h.id===id);if(!old)return;
    draft={...draft,ids:old.ids.slice(),event:old.event,mood:old.mood,private:true};return draw();
   }
   case 'jr-all':choice=choice?'':find(replace)?.category||'';return chooser();
   case 'jr-back':return draw();
   case 'jr-remove':draft.ids=draft.ids.filter(k=>k!==id);return draw();
   case 'jr-replace':case 'jr-add':
    replace=id;choice='';q='';return chooser();
   case 'jr-pick':
    if(!items().some(i=>i.id===id)||draft.ids.includes(id))return;
    draft.ids=replace?draft.ids.map(k=>k===replace?id:k):[...draft.ids,id];
    return draw();
  }
 }
 async function submit(form){
  if(saving||!draft)return;
  read(form);
  const {id,date,ids,mood,event}=draft;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||shift(date,0)!==date)throw Error('Vérifie la date.');
  if(!ids.length||ids.some(k=>!find(k)))throw Error('Sélectionne au moins une pièce.');
  const old=records().find(x=>x.id===id);
  if(id&&!old)throw Error('Rouvre cette journée.');
  if(old?.date!==date&&records().some(x=>x.date===date&&x.id!==id))throw Error('Une tenue existe déjà ce jour-là. Ouvre-la dans le journal pour la modifier.');
  saving=true;
  try{await save({id:id||uid(),ids:[...ids],date,event:event.trim(),mood:mood.trim()},old)}
  finally{saving=false}
 }
 return {open,action,submit,changed:()=>!!draft&&baseline!==snapshot()};
}
