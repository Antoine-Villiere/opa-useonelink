import {esc as e,categories} from './local.js?opa=a8cf3397b2550510';
import {icon} from './icons.js?opa=a8cf3397b2550510';

// Only the current, visible filter is selectable. Removing an item preserves
// its media and history, and restoring it keeps the original local id.
export function relocate(state,ids,restore=false){
 const from=restore?'trash':'items',to=restore?'items':'trash';
 if(!(ids instanceof Set)||!ids.size)throw Error('Choisis au moins une pièce.');
 const moved=state[from].filter(i=>ids.has(i.id));
 if(moved.length!==ids.size||state[to].some(i=>ids.has(i.id)))throw Error('Le dressing a changé. Reprends la sélection.');
 if(state[to].length+moved.length>5000)throw Error('Cette liste est pleine.');
 return {...state,[from]:state[from].filter(i=>!ids.has(i.id)),[to]:[...moved,...state[to]]};
}
export function organize({get,chosen,show,btn,pic,save}){
 let group=null,last=null;
 const clear=()=>{group=null};
 const reset=()=>{clear();last=null};
 const noun=n=>n===1?'1 pièce':n+' pièces';
 function open(restore=false){
  const state=get();
  if(!state)return;
  const list=restore?state.trash.slice():chosen().slice();
  if(!list.length)throw Error('Aucune pièce dans cette sélection.');
  group={state,list,restore,page:48,ids:new Set()};
  display();
 }
 function display(){
  const current=group;
  const {list,ids,restore}=current;
  show(restore?'Restaurer':'Sélectionner',`<div id="organize">
   <div class="bulkHead"><span data-count aria-live="polite"></span>${btn('multi-check','Tout sélectionner','Tout sélectionner','link')}</div>
   <div class="bulkGrid"></div>
   <div class="bulkFoot">${btn('multi-next','Continuer','Continuer','primary')}</div>
   </div>`,'bulk');
  const area=document.getElementById('organize'),grid=area.querySelector('.bulkGrid');
  function paint(){
   const all=ids.size===list.length,button=area.querySelector('[data-a=multi-check]');
   button.textContent=all?'Tout désélectionner':'Tout sélectionner';button.setAttribute('aria-label',button.textContent);
   area.querySelector('[data-count]').textContent=ids.size+' sur '+list.length;
   const next=area.querySelector('[data-a=multi-next]');
   next.disabled=!ids.size;
   next.textContent=restore?'Restaurer la sélection':'Retirer du dressing';
   next.setAttribute('aria-label',next.textContent);
  }
  let end=0;
  function more(){
   grid.querySelector('[data-a=multi-more]')?.remove();
   const batch=list.slice(end,current.page);end+=batch.length;
   grid.insertAdjacentHTML('beforeend',batch.map(i=>`<label class="bulkTile"><input type="checkbox" name="wardrobeItem" value="${e(i.id)}"
     aria-label="${e([i.name,i.brand,i.color].filter(Boolean).join(' · '))}" ${ids.has(i.id)?'checked':''}>
     <span class="thumb">${pic(i)}<span>${icon('check')}</span></span>
     <b>${e(i.name)}</b><small>${e([i.brand,i.color].filter(Boolean).join(' · ')||categories[i.category])}</small></label>`).join(''));
   if(end<list.length)grid.insertAdjacentHTML('beforeend',btn('multi-more','Voir la suite','Voir la suite','link'));
  }
  grid.onchange=ev=>{
   if(group!==current||ev.target.name!=='wardrobeItem')return;
   if(ev.target.checked)ids.add(ev.target.value);else ids.delete(ev.target.value);
   paint();
  };
  current.handle=action=>{
   if(action==='more'){current.page+=48;more();return}
   if(action==='check'){
    if(ids.size===list.length)ids.clear();else for(const item of list)ids.add(item.id);
    grid.querySelectorAll('input').forEach(i=>i.checked=ids.has(i.value));paint();
   }
  };
  more();paint();
 }
 function confirmMove(){
  const {list,ids,state}=group;
  const selected=list.filter(i=>ids.has(i.id));
  const used=state.history.some(h=>h.ids.some(k=>ids.has(k)));
  show('Retirer du dressing',`<div class="bulkConfirm"><h3>${noun(ids.size)} vers la corbeille</h3>
   <div class="group">${selected.slice(0,6).map(i=>`<div class="row">
   <span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.color].filter(Boolean).join(' · ')||categories[i.category])}</small></span></div>`).join('')}</div>
   ${selected.length>6?`<p>Et ${noun(selected.length-6)} de plus.</p>`:''}
   ${used?'<p>Ton journal conservera les tenues déjà enregistrées.</p>':''}
   <p>Tu pourras retrouver ces pièces dans Moi, puis Corbeille.</p>
   ${btn('multi-confirm','Mettre à la corbeille',icon('trash')+'Mettre à la corbeille','danger')}
   ${btn('multi-back','Revoir la sélection','Revoir la sélection','link')}</div>`,'bulk');
 }
 async function move(current){
  const {state,ids,restore}=current;
  if(state!==get())throw Error('Le dressing a changé. Vérifie les pièces.');
  const next=relocate(state,ids,restore),n=ids.size;
  if(current.previous){
   next.items=current.previous.items;
   next.trash=current.previous.trash;
  }
  const message=noun(n)+(restore?(n===1?' restaurée.':' restaurées.'):' dans la corbeille.');
  if(await save(next,message,!restore)){
   last=restore?null:{state:next,previous:state,ids:new Set(ids),restore:true};
   group=null;
  }
 }
 async function action(name){
  if(name==='open'||name==='restore')return open(name==='restore');
  if(name==='undo'){if(last?.state===get())return move(last);return}
  if(group?.state!==get()){clear();throw Error('Rouvre la sélection.')}
  if(name==='next'&&group.ids.size)return group.restore?move(group):confirmMove();
  if(name==='confirm'&&!group.restore&&document.querySelector('.bulkConfirm'))return move(group);
  if(name==='back')return display();
  group.handle(name);
 }
 return {action,clear,reset};
}
