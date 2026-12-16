import {clean,esc as e,day} from './local.js?opa=36708141f90f0e85';
import {replacements,outfitSlot,contextForRule} from './stylist.js?opa=36708141f90f0e85';
import {icon} from './icons.js?opa=36708141f90f0e85';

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
