import {esc as e,categories} from './local.js?opa=a68fcc754192d7a5';
import {icon} from './icons.js?opa=a68fcc754192d7a5';
import {parseReceipt,receiptItem,duplicatePiece} from './receipt-lines.js?opa=a68fcc754192d7a5';

const pickFile=(id,accept,label,glyph,aria=label)=>`<label class="scan-qr receipt-pick">${icon(glyph)}${e(label)}
 <input class="visually" type="file" id="${id}" aria-label="${e(aria)}" accept="${accept}"></label>`;
export function ticketButton(short=false){
 const label=short?'Ticket ou PDF':'Importer un ticket de caisse';
 // Firefox on Android routes a mixed image and PDF input to Photos only.
 if(/Android/i.test(navigator.userAgent))return `<button type="button" data-a="ticket-sources" class="scan-qr receipt-pick">${icon('journal')}${label}</button>`;
 return pickFile('receipt-file','image/*,application/pdf',label,'journal','Photo ou PDF du ticket');
}
const option=(key,v,chosen)=>`<option value="${e(key)}" ${chosen===key?'selected':''}>${e(v)}</option>`;
const field=(label,key,piece,max=80)=>`<label>${label}<input data-field="${key}" maxlength="${max}" value="${e(piece[key])}" autocomplete="off"></label>`;
function choice(i,n){
 const tip=i.duplicate?'Déjà repérée dans le dressing ou le ticket':i.check?'Retour possible, à vérifier':'';
 const detail=[i.brand,i.color,i.size,i.sku].filter(Boolean).join(' · ');
 return `<article class="purchase" data-index="${n}">
  <label class="kept"><input type="checkbox" name="kept" value="${n}" aria-label="Garder ${e(i.name)}">
    <span><strong>${e(i.name)}</strong><small>${e(detail)}</small><small class="caution">${e(tip)}</small></span></label>
  <details><summary>Modifier les détails</summary>
   ${field('Nom','name',i,130)}
   <div class="pair">${field('Marque','brand',i,100)}${field('Taille','size',i,64)}</div>
   <div class="pair"><label>Catégorie<select data-field="category">${Object.entries(categories).map(([k,t])=>option(k,t,i.category)).join('')}</select></label>
   ${field('Couleur','color',i)}</div>
   <div class="pair">${field('Matière','material',i,120)}${field('Coupe','fit',i,100)}</div>
   ${field('Référence','sku',i,70)}
  </details></article>`;
}
export function ticketImport({get,sheet,row,save}){
 let current=null,latest=0;
 const clear=()=>{current?.abort();current=null;latest++};
 const fields=card=>Object.fromEntries([...card.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el.value.trim()]));
 const inventory=()=>[...get().items,...get().trash];
 function state(form){
  const picked=form.querySelectorAll('[name=kept]:checked').length,submit=form.querySelector('[type=submit]');
  submit.disabled=!picked;
  submit.textContent=picked?'Ajouter '+picked+' pièce'+(picked>1?'s':''):'Coche les pièces gardées';
 }
 function start(input,file){
  if(!input.isConnected)return;
  const editor=input.closest('#editor');
  if(editor?.dataset.changed)throw Error('Enregistre ta pièce avant de lire le ticket.');
  clear();current=new AbortController();const {signal}=current,id=latest;
  sheet('Mon ticket',`<div id="receipt-loading"><div class="ticket-loader" aria-hidden="true">${icon('journal')}</div>
   <p role="status">Ouverture du ticket…</p><small>Lecture sur cet appareil. Le ticket n’est pas enregistré.</small></div>`,'receipt');
  const panel=document.querySelector('#receipt-loading');
  const open=()=>!signal.aborted&&latest===id&&panel?.isConnected;
  const status=v=>{if(open())panel.querySelector('p').textContent=v};
  const fallback=()=>ticketButton()+row('add','Saisir une pièce','plus');
  return import('./receipt-reader.js?opa=a68fcc754192d7a5').then(({readReceipt})=>readReceipt(file,signal,status)).then(({text})=>{
   if(!open())return;
   const {pieces,skipped,limited}=parseReceipt(text,inventory());
   current=null;
   const omit=skipped?`<p class="fine">${skipped} ligne${skipped>1?'s':''} de retour ou d’avoir écartée${skipped>1?'s':''}.</p>`:'';
   if(!pieces.length){
    sheet('Mon ticket',`<p>Aucun vêtement reconnu. Cadre les noms, tailles et références à plat, dans une bonne lumière.</p>${omit}${fallback()}`,'receipt');
    return;
   }
   sheet('Mes achats',`<form id="receipt-results"><p>Vérifie les détails et coche uniquement les pièces que tu as gardées.</p>${omit}
     ${limited?'<p>Lecture limitée aux premières lignes. Photographie la suite séparément.</p>':''}
     ${pieces.map(choice).join('')}
     <div class="ticket-end"><button class="primary" type="submit" disabled>Coche les pièces gardées</button></div></form>`,'receipt');
   const form=document.querySelector('#receipt-results');
   form.oninput=ev=>{
    if(!form.isConnected)return;
    if(ev.target.dataset.field){
     const card=ev.target.closest('article'),data=fields(card),index=Number(card.dataset.index);
     card.querySelector('strong').textContent=data.name||'À nommer';
     card.querySelector('small').textContent=[data.brand,data.color,data.size,data.sku].filter(Boolean).join(' · ');
     card.querySelector('.caution').textContent=duplicatePiece(data,inventory())?'Déjà repérée dans le dressing':pieces[index].check?'Retour possible, à vérifier':'';
     card.querySelector('input[name=kept]').setAttribute('aria-label','Garder '+(data.name||'la pièce'));
    }
    state(form);
   };
  }).catch(err=>{
   if(!open())return;
   current=null;
   const desc=err.name==='Error'?err.message:'Le lecteur est indisponible. Reconnecte-toi et réessaie.';
   sheet('Mon ticket',`<p>${e(desc)}</p>${fallback()}`,'receipt');
  });
 }
 async function submit(form){
  const batch=[],known=inventory();
  const picks=form.querySelectorAll('[name=kept]:checked');
  if(!picks.length)throw Error('Choisis les articles gardés.');
  for(const check of picks){
   const card=check.closest('article');
   let piece;
   try{
    piece=receiptItem(fields(card));
    if(duplicatePiece(piece,known))throw Error('Déjà présente dans ton dressing, la corbeille ou cette sélection. Vérifie les détails ou décoche cette pièce.');
   }catch(err){
    card.querySelector('details').open=true;card.querySelector('.caution').textContent=err.message;
    card.scrollIntoView({block:'center'});throw err;
   }
   batch.push(piece);known.push(piece);
  }
  await save(batch);
 }
 function sources(){
  if(document.querySelector('#editor[data-changed]'))throw Error('Enregistre ta pièce avant de lire le ticket.');
  sheet('Mon ticket',`<div class="ticket-buttons">
   ${pickFile('receipt-file','image/*','Photo du ticket','photo')}
   ${pickFile('receipt-pdf','application/pdf','Choisir un PDF','upload')}
   <p class="fine">Le ticket reste sur cet appareil. Tu choisiras les pièces à garder.</p>
  </div>`,'receipt');
 }
 return {start,submit,clear,sources};
}
