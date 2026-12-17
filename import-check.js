import {esc as e,clean} from './local.js?opa=f2add2e9fb465047';
import {media} from './vault.js?opa=f2add2e9fb465047';
import {turntable} from './turntable.js?opa=f2add2e9fb465047';
import {installAlignment} from './align.js?opa=f2add2e9fb465047';
import {chosenFace} from './silhouettes.js?opa=f2add2e9fb465047';

const fields=[
 ['brand','Marque'],['model','Modèle'],['color','Couleur'],['size','Taille'],
 ['fit','Coupe'],['material','Matière'],['sku','Référence'],['features','Détails'],
 ['aliases','Autres noms'],['provenance','Source']
];

// The merge fills gaps only. Describe the actual result rather than all
// incoming fields, which can include older values we deliberately ignore.
export function changesFor(old,next,explain){
 const facts=fields.flatMap(([key,label])=>next[key]&&next[key]!==old[key]?[{label,value:next[key]}]:[]);
 const n=(next.closeups?.length||0)-(old.closeups?.length||0);
 if(n>0)facts.push({label:'Gros plans privés',value:'+'+n});
 const rules=(next.wearRules||[]).slice((old.wearRules||[]).length);
 if(explain){
  for(const rule of rules){
   const value=explain(rule);
   if(value)facts.push({label:'Critère',value:rule.note?value+' · '+rule.note:value});
  }
 }else if(rules.length)facts.push({label:'Critères',value:String(rules.length)+' en plus'});
 const candidate=next.proposal&&next.proposal!==old.proposal;
 const image=candidate?next.proposal:next.imageHash!==old.imageHash?next.imageHash:'';
 return {facts,image,candidate:!!candidate,note:candidate?next.photoReview:''};
}
export function changesBlock(result){
 const changes=result.updates;
 if(!changes.length&&!result.replacement)return '';
 const many=changes.length>1;
 const legend=many?'Mettre à jour les '+changes.length+' fiches':'Mettre à jour cette fiche';
 const name=!many&&changes[0]?'<small>'+e(changes[0].name)+'</small>':'';
 const more=many?'Choisir les fiches':'Voir les changements';
 return `<div class="importCheck">
  ${changes.length?`<div class="importSet">
   <label class="check"><input type="checkbox" id="updatePhotos"><span>${legend}${name}</span></label>
   <details id="itemsCheck"><summary>${more}${many?' <span role="status"></span>':''}</summary><div data-changes></div></details>
  </div>`:''}
  ${result.replacement?`<div class="importSet">
   <label class="check"><input type="checkbox" id="restoreAvatar"><span>Reprendre la silhouette et ses essayages</span></label>
   <details id="avatarCheck"><summary>Voir la silhouette avant de choisir</summary><div data-review></div></details>
   <small>Ta silhouette actuelle restera dans les versions de « Ma silhouette ».</small>
  </div>`:''}
 </div>`;
}

const comparison=title=>`<section role="group" aria-label="${e(title)}">
  <b>${e(title)}</b>
  <div class="fit-stage" tabindex="0" data-stage aria-label="${e(title)}. Pince pour agrandir ou fais glisser la photo."></div>
  <div class="fit-controls">
   <button type="button" data-move="zoomOut" aria-label="Dézoomer">−</button>
   <button type="button" data-move="reset" aria-label="Recentrer">100 %</button>
   <button type="button" data-move="zoomIn" aria-label="Zoomer">+</button>
  </div>
 </section>`;

// Only the opened comparison is decoded. Nothing touches persistent storage
// before the user confirms, including the face or photo being examined.
export function inspectChanges(dialog,result,state,remembered,ruleText){
 const {updates,assets,replacement}=result;
 const ids=updates.map(x=>x.id),existing=new Map(state.items.map(x=>[x.id,x]));
 const selected=new Set(ids.filter(id=>remembered?.has(id)));
 const root=dialog.querySelector('.importCheck');
 if(!root)return {ids:()=>selected,stop(){}};
 const known=new Map([...state.items,...result.items].map(item=>[item.id,item]));
 const describe=rule=>ruleText(rule,id=>known.get(id));
 const master=root.querySelector('#updatePhotos');
 const items=root.querySelector('#itemsCheck'),avatar=root.querySelector('#avatarCheck');
 const box=items?.querySelector('[data-changes]'),filterBar=items?.querySelector('summary span');
 const multiple=ids.length>1,step=8;
 let page=0,active=true,query='',showing=null,release=[];
 const frame=new Map();
 const free=()=>{
  for(const dispose of release)dispose();
  release=[];
  showing?.replaceChildren();
  showing=null;
 };
 const stop=()=>{active=false;free();frame.clear()};
 const valid=()=>active&&root.isConnected;
 function refresh(){
  if(!master)return;
  master.checked=selected.size===ids.length;
  master.indeterminate=selected.size>0&&!master.checked;
  if(filterBar)filterBar.textContent=selected.size+' / '+ids.length;
  for(const input of box.querySelectorAll('input[data-update]'))input.checked=selected.has(input.dataset.update);
 }
 function show(target,photos){
  free();
  if(!target?.isConnected||!photos.length)return;
  showing=target;
  target.innerHTML=`<div class="fit fit-full"><div class="fit-together" data-solos="${photos.length}">${photos.map(v=>comparison(v.title)).join('')}</div></div>`;
  for(const [index,node] of target.querySelectorAll('.fit-together section').entries()){
   const {hash,head,local}=photos[index];
   const key=hash+'-'+!!head;
   if(!frame.has(key))frame.set(key,{});
   release.push(turntable(node,[{hash,angle:0}],{
    head,frame:frame.get(key),read:()=>local?media(hash):assets.get(hash)
   }));
  }
 }
 function garment(slot,index){
  const next=updates[index],old=existing.get(next.id);
  if(!old)return;
  const info=changesFor(old,next,describe);
  slot.innerHTML=`<div data-comparison></div>${info.note?'<p>'+e(info.note)+'</p>':''}
   ${info.facts.length?'<dl>'+info.facts.map(f=>'<div><dt>'+e(f.label)+'</dt><dd>'+e(f.value)+'</dd></div>').join('')+'</dl>':''}
   ${info.image&&!info.candidate&&old.imageHash?'<small>L’ancienne photo restera disponible dans les versions de ta fiche.</small>':''}
   ${info.candidate?'<small>La photo actuelle sera conservée. Tu choisiras le visuel sur la fiche.</small>':''}`;
  if(!info.image)return;
  const photos=old.imageHash?[{title:'Actuelle',hash:old.imageHash,local:true}]:[];
  photos.push({title:info.candidate?'Proposition':'Nouvelle photo',hash:info.image});
  show(slot.querySelector('[data-comparison]'),photos);
 }
 function row({item,index}){
  const info=changesFor(existing.get(item.id),item);
  const label=[info.image?(info.candidate?'Proposition photo':'Nouvelle photo'):'',...info.facts.map(f=>f.label)].filter(Boolean).join(' · ');
  return `<div class="importRow">
   <label class="check"><input type="checkbox" data-update="${e(item.id)}"><span>${e(item.name)}<small>${e(label)}</small></span></label>
   <details data-item="${index}"><summary>Voir le détail</summary><div data-slot></div></details>
  </div>`;
 }
 function rows(){
  free();
  const filtered=updates.map((item,index)=>({item,index})).filter(({item})=>!query||clean([item.name,item.model,item.brand,item.color,item.sku].join(' ')).includes(query));
  const chunk=filtered.slice(page*step,(page+1)*step);
  const section=box.querySelector('[data-rows]');
  section.innerHTML=(chunk.map(row).join('')||'<p>Aucune fiche trouvée.</p>')+
    (filtered.length>step?`<div class="importPages"><button type="button" data-nav="-1" ${page?'':'disabled'}>Précédent</button>
    <small>${page+1} / ${Math.ceil(filtered.length/step)}</small>
    <button type="button" data-nav="1" ${(page+1)*step<filtered.length?'':'disabled'}>Suivant</button></div>`:'');
  for(const entry of section.querySelectorAll('[data-item]')){
   const slot=entry.querySelector('[data-slot]');
   entry.ontoggle=()=>{
    if(!valid()||!entry.isConnected)return;
    if(!entry.open){
     if(slot.contains(showing))free();
     slot.replaceChildren();return;
    }
    for(const d of section.querySelectorAll('[data-item][open]'))if(d!==entry)d.open=false;
    garment(slot,Number(entry.dataset.item));
   };
  }
  for(const control of section.querySelectorAll('[data-nav]'))control.onclick=()=>{
   page+=Number(control.dataset.nav);
   rows();
   const input=section.querySelector('input');
   input?.focus({preventScroll:true});input?.closest('label')?.scrollIntoView({block:'nearest'});
  };
  refresh();
 }
 if(items){
  refresh();
  master.onchange=()=>{
   selected.clear();if(master.checked)for(const id of ids)selected.add(id);
   refresh();
  };
  box.onchange=event=>{
   const input=event.target;
   if(!input.matches('[data-update]'))return;
   if(input.checked)selected.add(input.dataset.update);else selected.delete(input.dataset.update);
   refresh();
  };
  items.ontoggle=()=>{
   if(!valid())return;
   if(!items.open){
    if(box.contains(showing))free();
    box.replaceChildren();return;
   }
   if(avatar)avatar.open=false;
   if(!multiple){garment(box,0);return}
   box.innerHTML=(ids.length>step?'<input class="importSearch" type="search" placeholder="Rechercher une fiche" aria-label="Rechercher une fiche">':'')+'<div data-rows></div>';
   const input=box.querySelector('input');
   if(input){
    input.value=query;
    input.oninput=()=>{query=clean(input.value).trim();page=0;rows()};
   }
   rows();
  };
 }
 if(avatar){
  const panel=avatar.querySelector('[data-review]');
  avatar.ontoggle=()=>{
   if(!valid())return;
   if(!avatar.open){
    if(panel.contains(showing))free();
    panel.replaceChildren();return;
   }
   if(items)items.open=false;
   const face=chosenFace(replacement);
   if(!face||!replacement.generated){
    show(panel,[{title:'Actuelle',hash:state.avatar.hash,local:true},{title:'Proposition',hash:replacement.hash}]);
    return;
   }
   panel.innerHTML='<div data-comparison></div><button type="button" class="link" data-import-pose></button>';
   const control=panel.querySelector('[data-import-pose]');
   let front=true;
   const toggle=()=>{
    const photos=front?[{title:'Portrait choisi',hash:face},{title:'Proposition',hash:replacement.hash,head:true}]
     :[{title:'Actuelle',hash:state.avatar.hash,local:true},{title:'Proposition',hash:replacement.hash}];
    show(panel.querySelector('[data-comparison]'),photos);
    if(front)release.unshift(installAlignment(panel.querySelector('.fit-together')));
    control.textContent=front?'Voir en pied':'Comparer les visages';
    front=!front;
   };
   control.onclick=toggle;toggle();
  };
 }
 return {ids:()=>new Set(selected),stop};
}
