import {clean,esc as e,day,shift,detailPreference} from './local.js?opa=d828f264fdaec41e';
import {replacements,outfitSlot,contextForRule} from './stylist.js?opa=d828f264fdaec41e';
import {icon} from './icons.js?opa=d828f264fdaec41e';

// Conseils et liberté de choix suivent deux chemins différents. Les références
// proposées restent en tête. Un choix explicite ne reconstruit jamais la tenue.
export function manualOptions(items,ctx,ids,oldId=''){
 const before=items.find(i=>i.id===oldId),slot=before&&outfitSlot(before);
 const used=new Set(ids),kept=ids.filter(id=>id!==oldId);
 const ranked=new Map(replacements(items,{...ctx,slot},kept).map((g,n)=>[g.id,n]));
 const choices=[];
 for(const piece of items){
  if(used.has(piece.id))continue;
  used.add(piece.id);
  const same=!slot||outfitSlot(piece)===slot;
  choices.push({piece,same,suggested:ranked.has(piece.id),
    rank:ranked.get(piece.id)??(same?items.length:items.length*2)});
 }
 return choices.sort((a,b)=>a.rank-b.rank);
}
const normalized=value=>clean(value).replace(/['’&]/g,'').replace(/[-·]/g,' ');
export function matchesPiece(q=''){
 const terms=normalized(q).split(/\s+/).filter(Boolean);
 return i=>{
  if(!terms.length)return true;
  const data=normalized([i.name,i.color,i.brand,i.notes,i.size,i.style,i.material,i.model,i.fit,i.sku,i.features,i.aliases].join(' '));
  return terms.every(t=>data.includes(t));
 };
}
export function matching(choices,q='',scope='all'){
 const matches=matchesPiece(q);
 return choices.filter(({piece,same,suggested})=>{
  if(scope==='similar'&&!same||scope==='ideas'&&!suggested)return false;
  return matches(piece);
 });
}
// During a search the order and contents of the collection are stable.
// Keep matching buttons and decoded pictures in place as each letter arrives.
export function filterGallery(root,items,gallery,mode,empty){
 const existing=root.querySelector(':scope > .gallery');
 if(!items.length||!existing){
  root.innerHTML=items.length?gallery(items,mode):empty;
  return;
 }
 const targets=new Set(items.map(i=>i.id)),nodes=new Map();
 for(const button of Array.from(existing.children)){
  const id=button.dataset.id;
  if(targets.has(id))nodes.set(id,button);else button.remove();
 }
 const added=items.filter(i=>!nodes.has(i.id));
 if(!added.length)return;
 const holder=document.createElement('template');
 holder.innerHTML=gallery(added,mode);
 for(const node of holder.content.querySelectorAll('[data-id]'))nodes.set(node.dataset.id,node);
 let before=existing.firstElementChild;
 for(const {id} of items){
  const candidate=nodes.get(id);
  if(candidate===before)before=before.nextElementSibling;
  else existing.insertBefore(candidate,before);
 }
}
export function changeOne(look,items,ctx,oldId,newId){
 const before=look.ids;
 if(oldId&&!before.includes(oldId))throw Error('Rouvre cette tenue pour modifier la pièce.');
 if(newId&&(before.includes(newId)||!items.some(i=>i.id===newId)))throw Error('Cette pièce est déjà utilisée ou ne figure plus dans le dressing.');
 const ids=(oldId?before.map(id=>id===oldId?newId:id):[...before,newId]).filter(Boolean);
 if(!ids.length||new Set(ids).size!==ids.length)throw Error('Garde au moins une pièce dans ta tenue.');
 const manualIDs=ids.filter(id=>id===newId||look.manualIDs?.includes(id));
 const preferred=!newId||manualOptions(items,ctx,before,oldId).some(c=>c.suggested&&c.piece.id===newId);
 const reason=!preferred?'Ton choix fait exception aux suggestions du jour.':'Ta sélection personnelle.';
 return {ids,manualIDs,custom:true,missing:[],reason};
}
export function journalSelection(old,entry,context,manualIDs){
 const prior=new Set(old?.ids||[]),known=new Set(old?.manualIDs||[]);
 const chosen=new Set(manualIDs??entry.ids.filter(id=>!prior.has(id)||known.has(id)));
 const picked=entry.ids.filter(id=>chosen.has(id));
 return {...entry,custom:!!entry.custom||!!picked.length||old?.custom===true,
  worn:entry.date<=day(),manualIDs:picked,
  occasion:contextForRule({...context,...entry}).style,
  ...(old?.private===true?{private:true}:{})};
}
export function createPicker({sheet,btn,row,pic,gallery,items,find,context,current}){
 let replacing='',choices=[],q='',scope='all';
 function update(){
  const list=matching(choices,q,scope),el=document.getElementById('optionsGrid');
  filterGallery(el,list.map(c=>c.piece),gallery,'swap',
   choices.length?`<p class="fine">Aucun résultat pour ce filtre.</p>${btn('pickScope','Tout afficher','Tout afficher','link','reset')}`:
   `<p class="fine">Toutes tes pièces sont déjà dans cette tenue.</p>${row('add','Ajouter un vêtement','plus')}`);
  for(const button of document.querySelectorAll('button[data-a=pickScope]')){
   button.setAttribute('aria-pressed',String(scope===button.dataset.id));
   button.classList.toggle('selected',scope===button.dataset.id);
  }
 }
 function open(id){
  replacing=id;q='';scope='all';
  const old=find(id),look=current();
  choices=manualOptions(items(),context(),look.ids,id);
  const chip=(k,t,n)=>btn('pickScope',t,t+' ('+n+')','chip',k);
  sheet(old?'Remplacer une pièce':'Ajouter une pièce',`${old?`<div class="pickSummary">
   <span class="smallArt">${pic(old)}</span><button data-a="edit" data-id="${e(old.id)}"><strong>${e(old.name)}</strong><small>${e([old.brand,old.size,old.color].filter(Boolean).join(' · '))}</small></button>
   ${btn('dislike','Ça ne me plaît pas',icon('dislike'),'circle',id)}
   ${look.ids.length>1?btn('remove','Retirer de cette tenue',icon('x'),'circle',id):''}</div>`:''}
   <div class="search"><i>${icon('search')}</i><input id="optionsSearch" type="search" autocomplete="off" placeholder="Nom, marque, couleur…" aria-label="Rechercher une autre pièce"></div>
   <div class="chips">${chip('all','Tout',choices.length)}${old?chip('similar','Même type',choices.filter(c=>c.same).length):''}${choices.some(c=>c.suggested)?chip('ideas','Conseils',choices.filter(c=>c.suggested).length):''}</div>
   <div id="optionsGrid"></div>`,'pick');
  document.getElementById('optionsSearch').oninput=ev=>{q=ev.target.value;update()};
  update();
 }
 function filter(value){
  if(value==='reset'){q='';document.getElementById('optionsSearch').value=''}
  scope=['similar','ideas'].includes(value)?value:'all';
  update();
 }
 return {open,filter,swap:id=>changeOne(current(),items(),context(),replacing,id),
   remove:id=>changeOne(current(),items(),context(),id,'')};
}

// Offer one optional fact only after an actual wear today. Past edits,
// planned outfits, unseen garments and settings changes never trigger it.
const keys={brand:['Quelle marque ?',100],size:['Quelle taille ?',64],fit:['Quelle coupe ?',160],material:['Quelle matière ?',256]};
const absent=(piece,key)=>piece&&Object.hasOwn(keys,key)&&!String(piece[key]||'').trim();
const apparel=new Set(['top','bottom','outer','dress']);
export function dailyDetail(state,entry,prior,today=day()){
 const prefs=detailPreference(state.detailPreference);
 if(!prefs.enabled||!entry?.worn||entry.date!==today||prior?.worn||prefs.recent.some(x=>x.date===today))return;
 const recent=new Set(prefs.recent.filter(x=>x.date>shift(today,-14)&&x.date<=today).map(x=>x.id));
 const explicit=new Set(entry.manualIDs||[]);
 const all=new Map(state.items.map(i=>[i.id,i]));
 const worn=entry.ids.map(id=>all.get(id)).filter(i=>i&&!i.archived&&!recent.has(i.id));
 worn.sort((i,j)=>Number(explicit.has(j.id))-Number(explicit.has(i.id)));
 for(const key of Object.keys(keys)){
  const piece=worn.find(i=>absent(i,key)&&(
    key==='brand'||apparel.has(i.category)||key==='size'&&i.category==='shoes'
  ));
  if(!piece)continue;
  const {id}=piece;
  return {question:{id,key,date:today},preference:{enabled:true,recent:[...prefs.recent.slice(-13),{id,date:today}]}};
 }
}
export function currentDetail(state,question,today=day()){
 if(!question||!state||question.date!==today||state.detailPreference?.enabled===false)return;
 const {id,key}=question;
 if(!state.history.some(entry=>entry.worn&&entry.date===today&&entry.ids.includes(id)))return;
 const item=state.items.find(i=>i.id===id);
 if(!absent(item,key))return;
 const [normal,limit]=keys[key];
 const shoes=key==='size'&&item.category==='shoes';
 const prompt=shoes?'Quelle pointure ?':normal;
 const options=key==='size'&&item.category!=='bottom'&&!shoes?['XS','S','M','L','XL','XXL']:
  key==='fit'?['Ajustée','Droite','Ample']:key==='material'?['Coton','Laine','Lin','Denim']:[];
 return {item,prompt,limit,options};
}
export function withDetail(state,question,input,today=day()){
 const choice=currentDetail(state,question,today);
 if(!choice)throw Error('Cette fiche a changé. Vérifie-la dans le dressing.');
 const value=typeof input==='string'?input.trim():'';
 if(!value||value.length>choice.limit||/[\u0000-\u001f]/.test(value))throw Error('Vérifie le détail à enregistrer.');
 return {...state,items:state.items.map(i=>i===choice.item?{...i,[question.key]:value}:i)};
}
