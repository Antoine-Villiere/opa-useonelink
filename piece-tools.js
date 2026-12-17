import {esc as e,styles,categories,clean} from './local.js?opa=44e9dc3d66b44a0f';
import {thumbnail,media,asDataURL,version} from './vault.js?opa=44e9dc3d66b44a0f';
import {readCode,productCode,sameCode} from './read-code.js?opa=44e9dc3d66b44a0f';
import {turntable} from './turntable.js?opa=44e9dc3d66b44a0f';
import {parseLabel} from './receipt-lines.js?opa=44e9dc3d66b44a0f';
import {startVision,recallMatches,rememberMatches,retainObservation,resemble} from './vision.js?opa=44e9dc3d66b44a0f';
import {accessText,availability,identify} from './intelligence.js?opa=44e9dc3d66b44a0f';

const fields={name:'Nom',category:'Catégorie',color:'Couleur',style:'Style',brand:'Marque',size:'Taille',material:'Matière',fit:'Coupe',features:'Détails visuels'};
export async function signature(file){
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=9;canvas.height=8;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f5f5f5';ctx.fillRect(0,0,9,8);
  ctx.drawImage(img,0,0,9,8);
  const px=ctx.getImageData(0,0,9,8).data;
  let bits='',avg=[0,0,0];
  for(let n=0;n<72;n++){
   const i=n*4;
   if(n%9!==8)bits+=px[i]+2*px[i+1]+px[i+2]>px[i+4]+2*px[i+5]+px[i+6]?'1':'0';
   for(let c=0;c<3;c++)avg[c]+=px[i+c]/72;
  }
  return [bits,...avg.map(Math.round)].join('.');
 }catch{return ''}finally{img.removeAttribute('src');URL.revokeObjectURL(url)}
}
export function similar(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;
 const [first,...ca]=a.split('.'),[other,...cb]=b.split('.');
 if(first.length!==64||other.length!==64||ca.length!==3||cb.length!==3||!first.includes('0')||!first.includes('1'))return false;
 return [...first].reduce((d,c,i)=>d+Number(c!==other[i]),0)<=6&&ca.every((c,i)=>Math.abs(c-cb[i])<=12);
}
// Older native backups contain media keys but no perceptual fingerprint.
// Memorise only the tiny signatures, scoped to the live item and version.
const signatures=new WeakMap();
export async function knownPrints(items,valid=()=>true,onprogress=()=>{}){
 const owner=version(),out=[];
 for(const [n,item] of items.entries()){
  if(!valid()||owner!==version())return [];
  const hash=item.sourceHash||item.imageHash;
  let key=item.fingerprint,prior=signatures.get(item);
  if(!key&&hash&&prior?.owner===owner&&prior.hash===hash)key=prior.key;
  if(!key&&hash){
   onprogress(n+1,items.length);
   try{
    const file=await media(hash);
    if(!valid()||owner!==version())return [];
    key=await signature(file);
    if(key&&owner===version())signatures.set(item,{key,owner,hash});
   }catch{/* An unavailable original must not block unrelated additions. */}
  }
  if(key)out.push({name:item.name,id:item.id,key});
 }
 return owner===version()&&valid()?out:[];
}
export function pieceTools({btn,find,items,source,show,edit,retouch,comparePhoto,mode=()=>''}){
 let observedPhoto=null,candidate=null,detailView=null,detailChoice='';
 const closeups=new Map();
 const detailsOf=i=>[...(i.closeups||[]),...closeups.keys()];
 function proofBlock(i){
  const keys=detailsOf(i),has=keys.length>0;
  return `<details class="proofBox" id="proofBox">
    <summary>Gros plans<span data-proof-count>${has?keys.length:'Ajouter'}</span></summary>
    <div class="proofContent">
     <p>${i.category==='accessory'?'Cadre le motif, le cadran ou la boucle.':i.category==='shoes'?'Cadre la languette, le talon ou le logo.':'Cadre une broderie, le tissu ou un motif.'} La photo principale reste en place.</p>
     <div data-proof-row></div><div data-proof-zoom hidden></div>
     <label class="proofAdd" ${keys.length>=6?'hidden':''}>Ajouter un gros plan<input type="file" class="visually" id="piece-closeup" accept="image/*" aria-label="Ajouter un gros plan"></label>
     <small role="status" data-proof-state>Photos privées sur cet appareil.</small>
    </div></details>`;
 }
 function renderProof(f,i){
  const box=f.querySelector('#proofBox');
  if(!box)return;
  const keys=detailsOf(i);
  box.querySelector('[data-proof-count]').textContent=keys.length||'Ajouter';
  box.querySelector('.proofAdd').hidden=keys.length>=6;
  box.querySelector('[data-proof-row]').innerHTML=keys.map((key,index)=>{
   const file=closeups.get(key);
   return btn('pt-proof','Agrandir le gros plan '+(index+1),`<img ${file?'src="'+e(file.preview)+'"':'data-asset="'+e(key)+'"'} alt="">`,'proofTile',key);
  }).join('');
 }
 function stopProof(){
  detailView?.();detailView=null;detailChoice='';
  const box=form()?.querySelector('[data-proof-zoom]');
  if(box){box.replaceChildren();box.hidden=true}
 }
 function zoomProof(f,i,key){
  const box=f.querySelector('[data-proof-zoom]');
  if(!box||!detailsOf(i).includes(key))return;
  const hide=key===detailChoice;stopProof();
  if(hide)return;
  detailChoice=key;
  box.innerHTML=`<div class="fit-view">
    <div class="fit-stage" data-stage tabindex="0" aria-label="Gros plan de la pièce"></div>
    <div class="fit-controls"><button type="button" data-move="zoomOut" aria-label="Dézoomer">−</button><button type="button" data-move="reset" aria-label="Recentrer">100 %</button><button type="button" data-move="zoomIn" aria-label="Zoomer">+</button></div>
    </div>${closeups.has(key)?btn('pt-cancel-proof','Annuler ce gros plan','Annuler cet ajout','link',key):''}`;
  box.hidden=false;
  detailView=turntable(box,[{hash:key,angle:0}],{read:k=>closeups.get(k)?.file||media(k)});
 }
 async function addCloseup(f,i,file,key){
  if(!i?.imageHash||!f.isConnected||current()!==i)return;
  const box=f.querySelector('#proofBox');
  if(!box)return;
  if(closeups.has(key))throw Error('Ce gros plan est déjà sélectionné.');
  if(detailsOf(i).length>=6)throw Error('Six gros plans maximum par pièce.');
  const preview=await asDataURL(await thumbnail(file,252));
  if(!f.isConnected||current()!==i)return;
  closeups.set(key,{file,preview});f.dataset.dirty='true';
  box.open=true;
  renderProof(f,i);zoomProof(f,i,key);
  const swap=f.querySelector('.switch-photo');
  if(swap&&!swap.querySelector('[data-id="detail"]'))swap.insertAdjacentHTML('beforeend',btn('pt-view','Afficher le dernier gros plan','Gros plan','chip','detail'));
  box.querySelector('[data-proof-state]').textContent='Enregistre la fiche pour garder le gros plan.';
 }
 function saveCloseups(i,assets){
  const photos=detailsOf(i);
  if(!photos.length)return;
  if(photos.length>6||[i.imageHash,i.sourceHash,...(i.previous||[])].some(h=>photos.includes(h)))
   throw Error('Choisis un gros plan différent de la photo de la pièce.');
  i.closeups=photos;
  for(const [key,shot] of closeups)assets.set(key,shot.file);
 }
 let previousValues,alternates,controller,lastStudio=false,pendingKey='',scan,view,choice='',proposal='',note='';
 const useStudio=()=>['studio','chat'].includes(mode());
 const form=()=>document.querySelector('#editor');
 const value=()=>Object.fromEntries(new FormData(form()));
 const current=()=>find(form()?.dataset.id);
 const reference=()=>source()||current()?.sourceHash||current()?.imageHash;
 const setPrompt=(markup='')=>{const box=form()?.querySelector('#toolStatus');if(box){box.hidden=!markup;box.innerHTML=markup}};
 function controls(i){
  const hashes=[...new Set([i.sourceHash,...(i.previous||[]).slice().reverse()])].filter(x=>x&&x!==i.imageHash);
  const review=i.proposal?`<aside class="photo-check">${btn('pt-review','Comparer les deux photos','Vérifier la nouvelle image','retouchBtn')}</aside>`:'';
  return `<div class="editTools" ${i.image||i.imageHash?'':'hidden'}>
   ${btn('retouch','Retoucher la photo avec l’IA','Studio photo','retouchBtn')}
   ${btn('pt-identify','Identifier la pièce','Identifier','retouchBtn')}
   <button type="button" data-a="undoPhoto" class="link" hidden>Annuler la retouche</button>
   </div>
   ${review}
   ${i.id&&i.imageHash?proofBlock(i):''}
   <div id="toolStatus" class="toolStatus" role="status" hidden></div>
   ${hashes.length?`<details id="versions"><summary>Original et versions</summary>
    <div class="versions">${hashes.map((hash,n)=>btn('pt-version',hash===i.sourceHash?'Reprendre l’original':'Reprendre la version '+(n+1),
     `<span class="thumb"><img data-asset="${e(hash)}" alt=""></span>${hash===i.sourceHash?'Original':'Version '+(n+Number(hashes[0]!==i.sourceHash))}`,'tile',hash)).join('')}</div>
    <small>Sélectionne une image pour la prévisualiser. Ta fiche changera uniquement à l’enregistrement.</small></details>`:''}`;
 }
 function clear(){stopProof();closeups.clear();observedPhoto=candidate=null;previousValues=alternates=null;controller?.abort();controller=null;pendingKey=proposal=note=choice='';lastStudio=false;scan=null;view?.();view=null}
 function start(i){clear();lastStudio=!!i.studio;pendingKey=i.fingerprint||'';proposal=i.proposal||'';note=i.photoReview||''}
 function compare(i){
  if(!proposal||!i.previous?.includes(proposal))return;
  view?.();
  const control=(action,title,label)=>`<button type="button" data-move="${action}" aria-label="${title}">${label}</button>`;
  const box=form().querySelector('.photo-check');
  box.innerHTML=`<div class="fit-view">
    <div class="fit-stage" data-stage tabindex="0" aria-label="Comparer les photos de la pièce"></div>
    <div class="fit-controls">${control('zoomOut','Dézoomer','−')}${control('reset','Recentrer','100 %')}${control('zoomIn','Zoomer','+')}</div>
   </div>
   <div class="switch-photo">${btn('pt-view','Afficher l’image actuelle','Actuelle','chip','before')}${btn('pt-view','Afficher la proposition','Proposition','chip','after')}
    ${i.sourceHash&&i.sourceHash!==i.imageHash?btn('pt-view','Afficher la photo originale','Original','chip','source'):''}
    ${detailsOf(i).length?btn('pt-view','Afficher le dernier gros plan','Gros plan','chip','detail'):''}</div>
   <p>${e(note)}</p>
   ${btn('pt-accept','Choisir cette proposition','Choisir la proposition','primary')}
   ${btn('pt-keep','Garder la photo actuelle','Garder l’actuelle','link')}`;
  showVersion(i,'after');
  box.scrollIntoView({block:'start'});
 }
 function showVersion(i,which){
  const box=form().querySelector('.photo-check');
  if(!box?.querySelector('[data-stage]'))return;
  view?.();
  for(const tab of box.querySelectorAll('[data-a="pt-view"]')){
   tab.classList.toggle('selected',which===tab.dataset.id);
   tab.setAttribute('aria-pressed',String(which===tab.dataset.id));
  }
  const hash=which==='after'?proposal:which==='source'?i.sourceHash:which==='detail'?detailsOf(i).at(-1):i.imageHash;
  if(hash)view=turntable(box,[{hash,angle:0}],{read:k=>closeups.get(k)?.file||media(k)});
 }
 function endReview(){
  view?.();view=null;
  proposal=note='';
  const box=form()?.querySelector('.photo-check');
  if(box)box.hidden=true;
 }
 function cancelIdentify(){
  alternates=previousValues=null;
  if(controller)setPrompt();
  controller?.abort();controller=null;
 }
 async function check(file,auto=false){
  cancelIdentify();
  const f=form();
  scan=null;observedPhoto=candidate=null;lastStudio=false;setPrompt();pendingKey='';choice='';endReview();
  const fingerprint=await signature(file);
  const valid=()=>f?.isConnected&&file===source();
  if(!valid())return;
  pendingKey=fingerprint;
  const prints=await knownPrints(items().filter(i=>i.id!==f.dataset.id),valid,(n,total)=>{
   if(n===1||n%8===0)setPrompt('<span>Comparaison avec ton dressing · '+n+' / '+total+'</span>');
  });
  if(!valid())return;
  setPrompt();
  const other=prints.find(i=>similar(i.key,pendingKey));
  if(other&&mode()==='vision'&&!f.dataset.id)return compareCandidate(f,other,null);
  if(other)setPrompt(`<b>Photo proche de ${e(other.name)}</b><p>Vérifie si c’est la même pièce avant de l’ajouter.</p>${btn('pt-existing','Ouvrir la fiche existante','Ouvrir la fiche','quiet',other.id)}${btn('pt-skip','Ce sont deux pièces différentes','Pièces distinctes','quiet')}`);
  else if(auto&&file===source())void recognise(f,true,mode()==='vision');
 }
 function compareCandidate(f,match,info){
  candidate={candidate:match,photo:source(),info};
  const title=match.ambiguous?'Plusieurs pièces ressemblent à cette photo.':'Photo proche de « '+match.name+' »';
  setPrompt(`<b>${e(title)}</b><p>Vérifie la fiche avant de créer une nouvelle pièce.</p>${btn('pt-compare','Comparer avec mon dressing','Comparer les fiches','primary')}${btn('pt-different','Il s’agit d’une autre pièce','C’est une autre pièce','quiet')}`);
 }
 async function label(input,file){
  cancelIdentify();scan=null;
  const f=form();input.value='';
  if(!f?.isConnected)return;
  const job=controller=new AbortController(),signal=job.signal;
  const valid=()=>f.isConnected&&controller===job&&!signal.aborted;
  const before=Object.fromEntries(['sku','brand','size','material','fit'].map(k=>[k,f.elements.namedItem(k).value]));
  const progress=text=>{
   if(!valid())return;
   const current=f.querySelector('.tag-progress');
   if(!current)setPrompt(`<b>Lecture sur cet appareil</b><span class="tag-progress">${e(text)}</span><small>La photo de l’étiquette reste temporaire.</small>${btn('pt-stop','Arrêter la lecture','Arrêter','link')}`);
   else current.textContent=text;
  };
  try{
   progress('Recherche du code…');
   let code,source='Code de l’étiquette';
   try{code=productCode(await readCode(file))}
   catch(err){
    if(!valid())return;
    if(err.message?.startsWith('Plusieurs codes'))throw err;
   }
   if(!valid())return;
   if(!code){
    progress('Recherche des indications imprimées…');
    const {readReceipt}=await import('./receipt-reader.js?opa=44e9dc3d66b44a0f');
    if(!valid())return;
    const result=await readReceipt(file,signal,progress,true);
    if(!valid())return;
    code=parseLabel(result.text);source='Étiquette à vérifier';
   }
   if(!Object.keys(code).length){setPrompt('Aucun détail lisible. Cadre la taille, la composition ou la référence à plat.');return}
   const other=items().find(i=>i.id!==f.dataset.id&&sameCode(i.sku,code.sku)&&(!code.brand||!i.brand||clean(i.brand)===clean(code.brand)));
   if(other){setPrompt(`<b>Référence identique · ${e(other.name)}</b><p>Vérifie cette pièce avant de saisir un autre exemplaire.</p>${btn('pt-existing','Ouvrir la pièce','Voir la fiche','quiet',other.id)}${btn('pt-skip','Fermer le rapprochement','Continuer','quiet')}`);return}
   const proposal=Object.keys(before).filter(k=>code[k]&&code[k]!==f.elements.namedItem(k).value);
   if(!proposal.length){setPrompt('Ces informations figurent déjà sur la fiche.');return}
   scan=code;previousValues={};
   const rows=proposal.map(k=>{
    const field=f.elements.namedItem(k);
    previousValues[k]=field.value;
    const tick=!field.value&&!field.dataset.manual&&field.value===before[k];
    return `<label class="check"><input type="checkbox" value="${k}" data-proposed ${tick?'checked':''}><span><small>${k==='sku'?'Référence':fields[k]}</small> ${e(code[k])}</span></label>`;
   });
   setPrompt(`<b>${source}</b>${rows.join('')}${btn('pt-apply','Appliquer ma sélection','Appliquer ma sélection','primary')}${btn('pt-skip','Annuler','Annuler','quiet')}`);
  }catch(err){
   if(valid())setPrompt(e(err.message?.startsWith('Plusieurs codes')?err.message:navigator.onLine?'Étiquette illisible. Essaie une photo nette, prise de près.':'Connecte-toi une fois pour préparer la lecture des étiquettes.'));
  }finally{if(controller===job)controller=null}
 }
 async function process(f){
  if(mode()==='vision'){void recognise(f,false,true);return}
  setPrompt('<span>Vérification de l’accès…</span>');
  const service=useStudio()?await availability():null;
  const reason=accessText(service);
  if(!f.isConnected)return;
  if(reason){
   setPrompt(`<b>Identifier sur cet appareil</b><p>Sans envoi de photo. Le premier chargement pèse 83 Mo.</p>${btn('pt-device','Analyser sur cet appareil','Analyser sur cet appareil','primary')}${btn('pt-skip','Annuler','Annuler','quiet')}`);return
  }
  setPrompt(`<b>Identifier la pièce</b><p>Seule la photo d’origine est envoyée au studio en ligne. Vérifie les champs proposés.</p>${btn('pt-read','Analyser la photo','Analyser la photo','primary')}${btn('pt-skip','Annuler','Annuler','quiet')}`);
 }
 function proposals(f,info,device,refresh=false){
   const prior=new Map(refresh?[...f.querySelectorAll('[data-proposed]')].map(x=>[x.value,x.checked]):[]);
   scan={};previousValues={};let rows='';
   alternates=device?info:null;
   for(const [key,label] of Object.entries(fields)){
    const v=String(info[key]||'').trim(),field=f.elements.namedItem(key);
    if(!field||!v||field.value===v||key==='category'&&!Object.hasOwn(categories,v)||key==='style'&&!Object.hasOwn(styles,v))continue;
    const title=key==='category'?categories[v]:key==='style'?styles[v]:v;
    scan[key]=v;previousValues[key]=field.value;
    const tick=prior.has(key)?prior.get(key):!field.dataset.touched&&!field.dataset.manual&&(!field.value||key==='category'&&!f.dataset.id);
    rows+=`<label class="check"><input type="checkbox" value="${key}" data-proposed ${tick?'checked':''}><span><small>${label}</small> ${e(title)}</span></label>`;
   }
   const choices=device?[
    ...(info.alternate||[]).map(([label],n)=>btn('pt-kind',label,e(label),'chip',String(n))),
    info.otherColor?btn('pt-shade',info.otherColor,e(info.otherColor),'chip'):''
   ].join(''):'';
   const options=choices?`<div class="guessOptions"><small>Autre possibilité</small>${choices}</div>`:'';
   const title=device?info.uncertain?'À préciser':'Lu sur cet appareil':'Vérifie les suggestions';
   setPrompt(rows?`<b>${title}</b>${rows}${options}${btn('pt-apply','Remplir les champs cochés','Appliquer ma sélection','primary')}${btn('pt-skip','Annuler','Annuler','quiet')}`:'Les champs identifiés sont déjà renseignés.');
 }
 async function recognise(f,automatic=false,device=false){
  if(controller||!device&&!useStudio())return;
  const job=controller=new AbortController(),photo=reference();
  const valid=()=>f.isConnected&&controller===job&&photo===reference()&&!job.signal.aborted;
  setPrompt('<div class="adv-thinking">'+(device?'Lecture sur cet appareil…':'Je regarde la coupe, les couleurs et les étiquettes…')+'</div>'+btn('pt-stop','Arrêter l’analyse','Arrêter','link'));
  try{
   if(automatic&&!device){
    const reason=accessText(await availability(true));
    if(!valid())return;
    if(reason){setPrompt(e(reason)+' Aucune photo envoyée.');return}
   }
   const info=device?await startVision(photo,job.signal,percent=>{
    const p=f.querySelector('.adv-thinking');
    if(p&&valid())p.textContent=percent<95?'Préparation · '+percent+' %':'Je regarde les détails…';
   }):await identify(photo,'',job.signal);
   if(!valid())return;
   if(!info.isPiece){setPrompt('Pièce non identifiable. Essaie une vue dégagée.');return}
   if(device){
    observedPhoto={info,photo};
    if(!f.dataset.id&&source()&&mode()==='vision'){
     await recallMatches(items(),valid);
     if(!valid())return;
     const match=resemble(info,items());
     if(match)return compareCandidate(f,match,info);
    }
   }
   proposals(f,info,device);

  }catch(error){if(valid())setPrompt(e(error.message||'Identification indisponible.'))}
  finally{if(controller===job)controller=null}
 }
 async function action(a,id,image,first){
  const f=form();if(!f)return;
  const i=current();
  switch(a){
   case 'pt-proof':if(i)return zoomProof(f,i,id);return;
   case 'pt-cancel-proof':
    if(!i||!closeups.has(id))return;
    closeups.delete(id);stopProof();renderProof(f,i);
    if(f.querySelector('.switch-photo')){
     if(!detailsOf(i).length)f.querySelector('.switch-photo [data-id="detail"]')?.remove();
     showVersion(i,'after');
    }
    f.querySelector('[data-proof-state]').textContent=closeups.size?'Enregistre la fiche pour garder tes ajouts.':'Ajout annulé.';
    return;
   case 'pt-stop':cancelIdentify();return setPrompt('Lecture arrêtée. Ta fiche est inchangée.');
   case 'pt-skip':scan=null;return setPrompt();
   case 'pt-compare':
    if(!candidate||f.dataset.id||candidate.photo!==source())return;
    if(f.dataset.written||f.querySelector('[data-manual]'))throw Error('Ta saisie est conservée. Distingue cette pièce ou annule ta saisie pour comparer.');
    return comparePhoto(f,candidate);
   case 'pt-different':{
    const info=candidate?.info;
    candidate=null;
    return info?proposals(f,info,true):setPrompt('Nouvelle pièce. Tu peux renseigner la fiche ou lancer l’identification.');
   }
   case 'pt-existing':if(find(id))return edit(find(id));return;
   case 'pt-identify':if(!controller)return process(f);return;
   case 'pt-read':void recognise(f);return;
   case 'pt-device':void recognise(f,false,true);return;
   case 'pt-kind':{
    const next=alternates?.alternate?.[Number(id)];
    if(next){
     const {name,category,alternate}=alternates;
     proposals(f,{...alternates,name:next[0],category:next[1],alternate:[[name,category],...alternate.filter(a=>a!==next)]},true,true);
    }
    return;
   }
   case 'pt-shade':if(alternates?.otherColor)proposals(f,{...alternates,color:alternates.otherColor,otherColor:alternates.color},true,true);return;
   case 'pt-apply':
    if(!scan)return;
    for(const box of f.querySelectorAll('[data-proposed]:checked')){
     const field=f.elements.namedItem(box.value);
     if(!field||!Object.hasOwn(scan,box.value))continue;
     if(previousValues&&Object.hasOwn(previousValues,box.value)&&previousValues[box.value]!==field.value)continue;
     field.value=scan[box.value];field.dataset.touched='1';field.dataset.manual='1';f.dataset.changed='true';
    }
    scan=null;return setPrompt('Fiche complétée. Tu peux encore ajuster les détails.');
   case 'pt-review':if(i)return compare(i);return;
   case 'pt-view':if(i)return showVersion(i,id);return;
   case 'pt-keep':
    if(!i||!proposal)return;
    show(first);lastStudio=!!i.studio;choice=i.imageHash;endReview();
    return setPrompt('Image actuelle conservée. Enregistre pour valider.');
   case 'pt-accept':
    if(!i||!proposal||!i.previous?.includes(proposal))return;
    return action('pt-version',proposal,image,first);
   case 'pt-version':{
    if(!i||![i.sourceHash,...(i.previous||[])].includes(id))return;
    const file=await media(id);
    const data=await asDataURL(['image/heic','image/avif'].includes(file.type)?await thumbnail(file,1800):file);
    if(f.isConnected){show(data);lastStudio=id===proposal;choice=id;f.querySelector('#versions').open=false;endReview();setPrompt('Aperçu de la version choisie. Enregistre pour valider.')}
    return;
   }
   case 'undoPhoto':
    lastStudio=source()?false:!!i?.studio;choice='';
    if(i?.proposal&&!source()){
     proposal=i.proposal;note=i.photoReview||'';
     const box=f.querySelector('.photo-check');
     if(box){box.hidden=false;box.innerHTML=btn('pt-review','Comparer les deux photos','Vérifier la nouvelle image','retouchBtn')}
    }
    show(first);return setPrompt();
   case 'retouch':{
    if(!image)return;
    if(controller){cancelIdentify();setPrompt()}
    const ref=reference()||first||image;
    const original=typeof ref==='string'&&!ref.startsWith('data:')?await asDataURL(await thumbnail(await media(ref),1536)):first||image;
    if(!f.isConnected)return;
    const details=value();
    return retouch.open({image,original,reference:ref,allowOnline:useStudio(),piece:{...details,seasons:new FormData(f).getAll('season')},apply:(data,studio)=>{
     if(f.isConnected){lastStudio=!!studio||lastStudio;choice='';endReview();show(data);setPrompt(studio?'Photo recréée. Vérifie la fidélité avant d’enregistrer.':'Aperçu prêt. Enregistre pour garder ce résultat.')}
    }});
   }
  }
 }
 function data(){return {fingerprint:pendingKey,studio:lastStudio,proposal,photoReview:note}}
 function remembered(item){
  if(!observedPhoto||observedPhoto.photo!==reference())return;
  retainObservation(item,observedPhoto.info);
  return rememberMatches([item]);
 }
 function chosen(){return choice}
 function generated(data,fingerprint){
  cancelIdentify();endReview();choice='';lastStudio=true;
  if(fingerprint)pendingKey=fingerprint;
  show(data);setPrompt('Aperçu studio. L’original reste accessible après enregistrement.');
 }
 return {generated,data,chosen,remembered,action,controls,clear,start,check,label,cancelIdentify,renderProof,addCloseup,saveCloseups};
}
