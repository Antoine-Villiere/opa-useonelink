import {esc as e,day,uid,same} from './local.js?opa=a53ace45e182f1af';
import {account} from './account.js?opa=a53ace45e182f1af';
import {icon} from './icons.js?opa=a53ace45e182f1af';
import {media,checkedImage,digest,retainStorage,thumbnail,version} from './vault.js?opa=a53ace45e182f1af';
import {availability,accessText,runAI,summary,selectedImages,compareAI} from './intelligence.js?opa=a53ace45e182f1af';
import {outfitSlot} from './stylist.js?opa=a53ace45e182f1af';
import {recoverPortrait} from './studio-client.js?opa=a53ace45e182f1af';
import {switchAvatar,chosenFace,bodySource,withPortrait,reapplyFace,anchoredPrompt,fittingAnchors} from './silhouettes.js?opa=a53ace45e182f1af';
import {turntable} from './turntable.js?opa=a53ace45e182f1af';
import {installAlignment} from './align.js?opa=a53ace45e182f1af';
const studios={studio:'Studio',inside:'Intérieur',street:'En ville'};
const hashImage=(hash,alt='')=>`<img data-asset="${e(hash)}" alt="${e(alt)}" decoding="async">`;
const directions=[0,90,180,270,45,135,225,315,15,30,60,75,105,120,150,165,195,210,240,255,285,300,330,345];
export function renderInputs(avatar,pieces){
 if(!avatar?.hash||!pieces.length||pieces.length>12||pieces.some(i=>!i?.imageHash))return null;
 const ids=pieces.map(g=>g.id);
 if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)return null;
 const refs=[...new Set([avatar.hash,...(avatar.refs||[])])].slice(0,3);
 // Historical renders can use a smaller copy of the same references.
 // Require the complete ordered set and the same primary anchor.
 const reduced=avatar.reduced?.length===avatar.refs?.length&&avatar.reduced?.length?
   [...new Set([avatar.hash,...avatar.reduced])].slice(0,3):null;
 return {ids,anchors:refs.length,reduced,sources:[...refs,...pieces.map(g=>g.imageHash)],items:pieces.map((p,n)=>summary(p,n))};
}
export function upToDate(record,params){
 if(!params||!Array.isArray(record?.ids)||!same(params.ids,record.ids)||record.sources?.length!==params.sources.length)return false;
 const sameAnchors=a=>a?.length===params.anchors&&a.every((h,n)=>record.sources[n]===h);
 if(!sameAnchors(params.sources.slice(0,params.anchors))&&!sameAnchors(params.reduced))return false;
 return params.ids.every((id,n)=>record.sources[params.anchors+record.ids.indexOf(id)]===params.sources[params.anchors+n]);
}
// A pose belongs to an outfit, independent of slot ordering, calendar date,
// the current device or which image was edited last.
const stances=[
 'Debout, posture droite et détendue, pieds à largeur de bassin, épaules basses.',
 'Debout en marche lente, pied gauche avancé, bras droit en léger balancier, image nette.',
 'Debout au repos, poids sur la jambe droite, genou gauche souple, pieds légèrement décalés.',
 'Debout, fin de pas, talon gauche légèrement levé, pied droit posé, bras relâchés.',
 'Debout, appui sur la jambe gauche, pied droit décalé sur le côté, épaules décontractées.',
 'Debout en marche naturelle, pied droit avancé, bras gauche en léger balancier, sans flou.',
 'Debout, léger transfert de poids vers l’avant, pieds parallèles, coudes souples.'
];
export function outfitPose(ids){
 let h=2166136261;
 const ordered=JSON.stringify(ids.slice().sort());
 for(let n=0;n<ordered.length;n++)h=Math.imul(h^ordered.charCodeAt(n),16777619);
 return stances[(h>>>0)%stances.length];
}
function signature(avatar,params){
 if(!params)return '';
 const {ids,sources,anchors}=params;
 const pairs=ids.map((id,i)=>[id,sources[anchors+i]]).sort(([a],[b])=>a<b?-1:a>b?1:0);
 return JSON.stringify([sources.slice(0,anchors),chosenFace(avatar),pairs]);
}
// A manual result waiting for approval, or deliberately left unsaved, is
// never a reason to request another image as soon as the sheet closes.
// Only short-lived signatures are held, not the declined photos.
const reviewed=new Map();
function markReviewed(key){
 if(!key||!account.id)return;
 reviewed.delete(key);
 reviewed.set(key,{owner:account.id,vault:version(),until:Date.now()+15*60000});
 if(reviewed.size>16)reviewed.delete(reviewed.keys().next().value);
}
export function recentlyReviewed(plan){
 const hit=reviewed.get(plan.key);
 return !!hit&&hit.owner===plan.owner&&hit.vault===version()&&hit.until>Date.now();
}
function fitRequest(avatar,params,studio='studio',angle=0,firstView='',note=''){
 const face=chosenFace(avatar);
 const anchors=fittingAnchors(avatar,params.sources.slice(0,params.anchors),firstView);
 const sources=[...anchors,...params.sources.slice(params.anchors)];
 // Rotating the camera must preserve the pose of the original series,
 // including older renders and manually directed poses.
 const pose=firstView?'Même posture que sur la première vue de cette tenue. Seul l’angle de prise de vue change.':outfitPose(params.ids);
 const hint=note?pose+' '+note:pose;
 const prompt=anchoredPrompt(hint.length<=380?hint:note,face);
 const body={items:params.items,anchors:anchors.length,angle,studio,prompt,...(face?{faceReference:true}:{})};
 return {pose,sources,body};
}
export function matchesTryOn(record,params,ids){
 if(!record?.frames?.[0]?.hash||!Array.isArray(record.ids)||!ids.length||record.ids.length!==ids.length)return false;
 return record.origin==='photo'?same(ids,record.ids)&&new Set(ids).size===ids.length:record.origin==='generated'&&upToDate(record,params);
}
// The wardrobe stores the most recently accepted series first. Creation
// dates have day precision and cannot decide between two versions.
export function previewFor(state,items){
 if(!items.length||!state.renders?.length||items.some(item=>!item))return;
 const params=renderInputs(state.avatar,items),ids=items.map(i=>i.id);
 return state.renders.find(r=>matchesTryOn(r,params,ids));
}
// Imports and recorded turns do not necessarily start with the front view.
// Without a front view keep the first saved angle, including at full size.
export function coverFrame(record){
 return record.frames.find(f=>f.angle===0)||record.frames[0];
}
// Background plans are local and ephemeral. Only the minimal request and
// selected source images cross the service boundary, never wardrobe IDs.
export function prepareTryOn(state,ids){
 if(!state?.avatar?.hash||!Array.isArray(state.items)||!Array.isArray(ids)||!ids.length||ids.length>12||state.renders?.length>=5000)return null;
 const pieces=ids.map(id=>state.items.find(p=>p.id===id));
 const params=renderInputs(state.avatar,pieces);
 if(!params||state.renders?.some(record=>matchesTryOn(record,params,ids)))return null;
 const slots=new Set(params.items.map(item=>item.category));
 if(!slots.has('shoes')||!(slots.has('dress')||slots.has('bottom')&&(slots.has('top')||slots.has('knit'))))return null;
 return {key:signature(state.avatar,params),ids:params.ids,params,owner:account.id,...fitRequest(state.avatar,params)};
}
export async function renderTryOn(plan,signal,shouldSend=()=>true){
 const check=()=>{
  if(signal?.aborted)throw new DOMException('Annulé','AbortError');
  if(!plan?.owner||plan.owner!==account.id)throw Error('Compte déconnecté.');
 };
 check();
 const photos=await selectedImages(plan.sources,1080,!!plan.body.faceReference);
 check();
 // Encoding up to 15 photos can take several seconds. Recheck the visible
 // selection and any render received during that interval before sending.
 if(!shouldSend())return null;
 const rendered=await runAI('fit',{...plan.body,photos},signal);
 check();
 return rendered;
}
export async function attachTryOn(state,plan,blob){
 if(!plan||plan.owner!==account.id||!(blob instanceof Blob)||!blob.size)return null;
 const hash=await digest(blob);
 // Re-check after every asynchronous read. A manual photo, portrait change,
 // garment update or removal during generation always takes precedence.
 const fresh=prepareTryOn(state,plan.ids);
 if(!fresh||plan.owner!==account.id||fresh.key!==plan.key)return null;
 const renders=state.renders||[];
 if(fresh.sources.includes(hash)||renders.some(v=>v.frames.some(f=>f.hash===hash)))
  throw Error('Cette image existe déjà. Vérifie l’essayage avant de réessayer.');
 const record={id:uid(),ids:fresh.ids,frames:[{angle:0,hash}],sources:fresh.params.sources,origin:'generated',
  studio:'studio',created:day(),partial:!!state.avatar.partial};
 return {record,renders:[record,...renders],assets:new Map([[hash,blob]])};
}
// A layer can only open an independently saved, current render of the exact
// same clothing minus one or more outer layers. Never reuse a near match.
export function layerOptions(state,items,root){
 if(!root||root.origin!=='generated'||!upToDate(root,renderInputs(state.avatar,items)))return [];
 const levels=[{view:root,label:'Ensemble'}];
 let lighter=items.filter(p=>outfitSlot(p)!=='outer'&&!(/bonnet|casquette|chapeau|écharpe|gants?|beanie|scarf/i.test(p.name)&&p.category==='accessory'));
 const add=(list,label)=>{
  if(!list.length||list.length>=levels.at(-1).view.ids.length||!list.some(p=>['top','dress','knit'].includes(outfitSlot(p))))return;
  const inputs=renderInputs(state.avatar,list);
  const hit=state.renders.find(v=>v.origin==='generated'&&v.frames.length&&upToDate(v,inputs));
  if(hit)levels.push({view:hit,label});
 };
 add(lighter,'Intérieur');
 if(lighter.some(p=>outfitSlot(p)==='knit')){
  lighter=lighter.filter(p=>outfitSlot(p)!=='knit');
  add(lighter,lighter.some(p=>/t[ -]?shirt/i.test(p.name))?'T-shirt':lighter.some(p=>/chemise/i.test(p.name))?'Chemise':'Sans pull');
 }
 return levels.length>1?levels:[];
}
export function fitting({get,find,sheet,btn,row,primary,notify,update,edit,preview}){
 let layers=[],pieces=[],room='studio',kind='avatar',chosen=null,record=null,viewer=null,controller=null,anchor=null;
 let filmed=null,portraitDraft=null,reviewNote='',candidateKey='';
 const projection=new WeakMap();
 // Panning one picture must not shift the other picture. Zoom is local
 // to this comparison and never a crop of the stored photograph.
 const framing=new Map();
 function viewport(hash,role){
  const key=hash+':'+role;
  if(!framing.has(key))framing.set(key,{});
  return framing.get(key);
 }
 let editsStarted=false,source=[],candidate=null,prompt='',angle=0,sourcesForReview=[],page=0,urls=[],openedFromLook=false;
 const ready=()=>document.getElementById('fit');
 const selected=()=>renderInputs(get().avatar,pieces.map(p=>find(p.id)));
 function nextPage(){
  page++;controller?.abort();controller=null;
  viewer?.();viewer=null;
  for(const url of urls)URL.revokeObjectURL(url);
  urls=[];
 }
 function reset(){
  nextPage();framing.clear();filmed=null;portraitDraft=null;reviewNote='';editsStarted=false;source=[];layers=[];pieces=[];record=anchor=chosen=candidate=null;
  prompt='';angle=0;sourcesForReview=[];kind='avatar';room='studio';openedFromLook=false;candidateKey='';
 }
 function photo(blob,alt){
  if(typeof blob==='string')return hashImage(blob,alt);
  const url=URL.createObjectURL(blob);urls.push(url);
  return `<img src="${url}" alt="${e(alt)}">`;
 }
 function present(title,body,cl=''){
  nextPage();
  sheet(title,`<div id="fit" class="fit ${cl}">${body()}</div>`,'fit');
 }
 function checkOnline(){
  const current=page;
  availability().then(status=>{
   if(current!==page||!ready())return;
   const issue=accessText(status,'image');
   for(const node of ready().querySelectorAll('[data-requires]')){
    const kind=node.dataset.requires;
    node.hidden=!!accessText(status,kind);
   }
   const box=ready().querySelector('[data-access]');
   if(box){box.textContent=issue;box.hidden=!issue}
  });
 }
 function photoInput(label,id='fit-input',multiple=false){
  return `<label class="fit-photo">${icon('photo')}<span>${e(label)}</span>
    <input type="file" accept="image/*" class="visually" id="${id}" ${multiple?'multiple':''}></label>`;
 }
 const online=`<p data-access class="fine" role="status">Vérification de l’accès au studio…</p>`;
 function promptBox(){
  return `<label>Une précision (facultatif)<textarea id="fit-prompt" maxlength="380" rows="2" placeholder="Logo discret, manches retroussées…">${e(prompt)}</textarea></label>`;
 }
 function avatar(){
  kind='avatar';record=null;portraitDraft=null;
  const a=get().avatar;
  if(!a)return references();
  present('Ma silhouette',()=>`
   <div class="fit-overview">${hashImage(a.hash,'Ma référence')}<div>
    <strong>${a.generated?'Avatar':'Ma photo'}</strong><p>${a.partial?'Proportions à vérifier sur une photo en pied.':a.verified?'Référence que tu as choisie.':'Compare la silhouette avec tes photos.'}</p>
    ${btn('fit-full','Agrandir','Agrandir','quiet')}</div></div>
   ${openedFromLook?primary('fit-try','Essayer ma tenue','shirt'):''}
   ${bodySource(a)?row('fit-face',chosenFace(a)?'Mon portrait':'Corriger mon visage','me',chosenFace(a)?'Choisi par toi':'Choisir une photo'):''}
   ${row('fit-references','Mes photos','photo',a.refs.length+' référence'+(a.refs.length>1?'s':''))}
   ${a.versions?.length?row('fit-versions','Versions précédentes','repeat',String(a.versions.length)):''}
   ${!a.verified&&!a.partial?row('fit-verify','Je me reconnais','check'):''}
   ${row('fit-library','Mes essayages','closet',((get().renders||[]).length||'Aucun')+' sur cet appareil')}
   <p class="fine">Ta silhouette et tes photos restent privées. Le cercle reçoit uniquement les tenues que tu choisis de partager.</p>`);
 }
 function facePage(){
  const a=get().avatar,body=bodySource(a);
  if(!body)return references();
  const candidate=portraitDraft?.file;
  const previous=chosenFace(a)||a.portrait;
  const subject=candidate||previous;
  present('Mon visage',()=>`
   <div class="fit-proof">
    <figure>${hashImage(body,'Photo de la silhouette')}<figcaption>Silhouette</figcaption></figure>
    <figure>${subject?photo(subject,candidate?'Nouveau portrait':'Portrait actuel'):icon('me')}<figcaption>${candidate?'Nouveau portrait':chosenFace(a)?'Mon portrait':subject?'Portrait actuel':'Mon visage'}</figcaption></figure>
   </div>
   ${candidate?`<p>Les prochains essayages partiront de ces deux photos. Ta référence actuelle reste dans tes versions précédentes.</p>
    ${previewPieces(portraitDraft.preview)?'<p class="fine">Un essayage est prêt à comparer. Tu choisiras si tu le gardes.</p>':''}
    ${primary('fit-keep-portrait','Utiliser ce portrait','check')}`:
    '<p>Choisis une photo récente de face, nette et sans filtre. Garde les cheveux et le menton dans le cadre.</p>'}
   ${!candidate&&a.generated&&!chosenFace(a)?`<div data-private-face hidden>${primary('fit-retrieve','Voir mon portrait et l’essai','me')}</div>`:''}
   ${photoInput(candidate?'Essayer une autre photo':chosenFace(a)?'Changer de portrait':'Choisir mon portrait','fit-portrait-file')}
   <p class="fine">Tu choisiras les photos à transmettre à l’IA pour chaque essayage.</p>
   ${btn('fit-avatar',candidate?'Annuler':'Retour',candidate?'Annuler':'Retour','link')}`);
  const point=page,personal=ready().querySelector('[data-private-face]');
  if(personal)availability().then(info=>{
   if(point!==page||!personal.isConnected||!info?.personal||!info.box||!info.revision)return;
   personal.hidden=false;
   const local=ready().querySelector('.fit-photo span');
   if(local)local.textContent='Choisir une autre photo';
  });
 }
 function previewPieces(preview){
  if(!preview||pieces.length&&!same(pieces.map(i=>i.id),preview.ids))return null;
  const items=preview.ids.map(id=>get().items.find(item=>item.id===id));
  return items.every((item,n)=>item&&item.imageHash===preview.photos[n])?items:null;
 }
 async function choosePortrait(file,owner,current,preview){
  await thumbnail(file,160);
  const hash=await digest(file);
  if(current!==page||owner!==get().avatar)return;
  withPortrait(owner,hash);
  portraitDraft={owner,file,hash,preview};facePage();
 }
 async function retrievePortrait(){
  const current=page,owner=get().avatar,body=bodySource(owner);
  if(!body||chosenFace(owner)||!owner.generated||portraitDraft||controller)return;
  await working('Recherche du portrait',async signal=>{
   const status=await availability(true);
   if(current!==page||signal.aborted)return;
   let result;
   try{result=await recoverPortrait(status,body,signal)}
   catch(e){
    if(e.code==='unavailable')throw Error('Aucun portrait associé à cette silhouette. Choisis une photo.');
    throw e;
   }
   if(!signal.aborted&&current===page)await choosePortrait(result.file,owner,current,result.preview);
  });
 }
 async function savePortrait(){
  const draft=portraitDraft,now=page;
  if(!draft||draft.owner!==get().avatar)throw Error('Ta silhouette a changé. Choisis de nouveau ton portrait.');
  const next=withPortrait(draft.owner,draft.hash);
  await update({avatar:next},new Map([[draft.hash,draft.file]]));
  if(page!==now)return;
  portraitDraft=null;candidate=null;prompt='';source=[];editsStarted=false;
  retainStorage().catch(()=>{});
  const match=previewPieces(draft.preview);
  if(match&&chosenFace(get().avatar)===draft.hash){
   pieces=match;kind='fit';room='studio';angle=0;record=null;candidate=draft.preview.image;
   candidateKey=signature(next,renderInputs(next,match));
   sourcesForReview=[bodySource(next),draft.hash,match[0].imageHash];
   return review('Essayage proposé pour '+match.length+' pièces. Rien n’a été ajouté au journal.');
  }
  avatar();
 }
 function references(){
  kind='avatar';
  if(!editsStarted){
   source=(get().avatar?.refs||[]).slice(0,4);
   editsStarted=true;
  }
  const active=get().avatar;
  const samePhotos=active?.generated&&source.length===active.refs?.length&&source.every((img,n)=>img===active.refs[n]);
  present('Mes photos',()=>`
   <p>Choisis d’abord une photo de toi en pied, de face, les chaussures visibles. Tu peux ajouter trois portraits ou autres angles.</p>
   ${source.length?`<div class="fit-sources">${source.map((f,n)=>`<div>${photo(f,'Référence '+(n+1))}${btn('fit-unpick','Écarter de la sélection',icon('x'),'circle',String(n))}${n===0?'<small>Référence 1</small>':''}</div>`).join('')}</div>`:''}
   ${source.length<4?photoInput(source.length?'Ajouter une photo':'Choisir mes photos','fit-input',true):''}
   ${source.length?`<label class="check"><input type="checkbox" id="fit-body" ${get().avatar&&!get().avatar.partial&&source[0]===get().avatar.refs[0]?'checked':''}> La première photo me montre en entier</label>
    ${primary('fit-use','Choisir cette référence','check')}
    <div data-requires="image" hidden>${promptBox()}
    <p class="fine">Le studio reçoit les photos sélectionnées. Tu pourras vérifier ton avatar avant de l’utiliser.</p>
    ${primary('fit-generate',samePhotos?'Créer une autre version':'Créer mon avatar','spark')}</div>${online}`:'<p class="fine">Seules les images que tu sélectionnes sont ouvertes.</p>'}`);
  if(source.length)checkOnline();
 }
 async function change(input){
  const files=[...input.files];
  const current=page;
  if(!files.length||!ready())return;
  if(input.id==='fit-film'){
   // Retain the file input until the native picker has released the asset.
   try{return await scanMovie(files[0])}finally{input.value=''}
  }
  input.value='';
  if(input.id==='fit-portrait-file'){
   const owner=get().avatar;
   const file=await checkedImage(files[0],true);
   return choosePortrait(file,owner,current);
  }
  if(input.id==='fit-input'){
   if(files.length+source.length>4)throw Error('Sélectionne jusqu’à quatre photos.');
   const keys=new Set(await Promise.all(source.map(f=>typeof f==='string'?f:digest(f))));
   const next=source.slice();
   for(const file of files){
    const blob=await checkedImage(file,true);
    await thumbnail(blob,96);
    const hash=await digest(blob);
    if(keys.has(hash))throw Error('Cette photo est déjà sélectionnée.');
    keys.add(hash);next.push(blob);
   }
   if(page===current){source=next;references()}
  }else if(input.id==='fit-personal'){
   const file=await checkedImage(files[0],true);
   await thumbnail(file,96);
   if(page===current){candidate=file;kind='photo';angle=0;record=null;review()}
  }
 }
 async function saveAvatar(generated){
  const now=page,assets=new Map(),refs=[];
  for(const photo of source){
   const key=typeof photo==='string'?photo:await digest(photo);
   refs.push(key);if(photo instanceof Blob)assets.set(key,photo);
  }
  const hash=generated?await digest(candidate):refs[0];
  if(generated&&refs.includes(hash))throw Error('Le rendu est identique à une référence. Tes photos restent en place.');
  if(generated)assets.set(hash,candidate);
  if(!hash||now!==page)return;
  const old=get().avatar;
  const avatar=switchAvatar(old,{hash,refs,generated,...reapplyFace(old,refs),previous:[],verified:!generated,partial:generated&&!!old?.partial&&source[0]===old?.refs?.[0]});
  await update({avatar},assets);retainStorage().catch(()=>{});
  if(page!==now)return;
  candidate=null;prompt='';source=[];
  if(openedFromLook)tryOn();else avatarPage();
 }
 function chooseVersion(id){
  const version=get().avatar?.versions?.[Number(id)];
  if(!version)return;
  const current=get().avatar,all=current.versions;
  present('Versions précédentes',()=>`
   <div class="fit-compare"><div>${hashImage(current.hash,'Silhouette actuelle')}<small>Actuelle</small></div>
    <div>${hashImage(version.hash,'Version précédente')}<small>Version ${Number(id)+1} sur ${all.length}</small></div></div>
   ${all.length>1?`<div class="chips">${all.map((v,i)=>btn('fit-version','Version '+(i+1),String(i+1),'chip '+(String(i)===id?'selected':''),String(i))).join('')}</div>`:''}
   <p class="fine">Ses photos et ses essayages redeviendront actifs. Tu pourras revenir à la silhouette actuelle.</p>
   ${primary('fit-restore','Reprendre cette version','check',id)}
   ${btn('fit-avatar','Retour','Retour','quiet')}`);
 }
 function avatarPage(){source=[];editsStarted=false;avatar()}
 function matching(){
  const params=selected();
  const ids=pieces.map(i=>i.id);
  return (get().renders||[]).filter(v=>matchesTryOn(v,params,ids));
 }
 function start(ids=[]){
  reset();
  if(!ids.length)return avatar();
  const resolved=ids.map(find);
  if(resolved.some(p=>!p)||new Set(ids).size!==ids.length)return notify('Vérifie les pièces de cette tenue.');
  pieces=resolved;
  openedFromLook=true;
  const current=previewFor(get(),pieces);
  if(current)return display(current);
  tryOn();
 }
 function tryOn(){
  kind='fit';candidate=null;record=null;filmed=null;
  const a=get().avatar,missing=pieces.filter(p=>!p.imageHash);
  const existing=matching(),params=selected();
  const alternatives=existing.filter(v=>v.origin!=='photo'&&v.studio===room);
  present('Essayage',()=>`
   <div class="fit-line">${pieces.map(i=>`<div>${i.imageHash?hashImage(i.imageHash,i.name):icon('photo')}</div>`).join('')}</div>
   ${a?`<button data-a="fit-avatar" class="fit-person">${hashImage(a.hash)}<span>Ma silhouette<small>${a.partial?'Proportions à vérifier':'Modifier la référence'}</small></span>${icon('next')}</button>`:
    `<p>Commence par choisir ta photo en pied.</p>${primary('fit-avatar','Choisir ma silhouette','me')}`}
   ${missing.length?`<h3>Photos manquantes</h3>${missing.map(p=>row('fit-edit',p.name,'photo','Ajouter une photo',p.id)).join('')}`:''}
   ${pieces.length>12?'<p>Limite l’essayage à 12 pièces.</p>':''}
   ${params?`<div class="chips fit-rooms">${Object.entries(studios).map(([k,v])=>btn('fit-room',v,e(v),'chip '+(k===room?'selected':''),k)).join('')}</div>
    ${alternatives.length?row('fit-open','Revoir le rendu','shirt',studios[room],alternatives[0].id):''}
    <div data-requires="image" hidden>${promptBox()}
    <p class="fine">Le studio reçoit ta silhouette${chosenFace(a)?', ton portrait':''} et les photos des pièces choisies. Le tombé et la taille restent estimés.</p>${primary('fit-generate',alternatives.length?'Créer une autre version':'Générer l’essayage','spark')}</div>${online}`:''}
   ${photoInput('Ajouter ma photo de cette tenue','fit-personal')}
   ${row('fit-film-start','Filmer cette tenue à 360°','repeat','Un tour sur toi-même')}
   ${existing.length?row('fit-library','Mes essayages','closet'):''}`);
  if(params)checkOnline();
 }
 function moviePage(){
  filmed=null;
  present('Une tenue à 360°',()=>`<div class="fit-turn-hint"><span>${icon('repeat')}</span>
   <strong>Un seul tour en 6 à 18 secondes</strong>
   <p>Cadre-toi en pied, bras près du corps, devant un fond clair et uni. Garde le téléphone vertical.</p>
   <p>Commence de face, tourne à vitesse régulière vers ta gauche et termine de face.</p></div>
   <label class="fit-photo">${icon('photo')}<span>Choisir ou filmer une vidéo</span>
    <input type="file" id="fit-film" accept="video/*" class="visually" aria-label="Vidéo de ma tenue"></label>
   <p class="fine">La vidéo reste privée. Si tu valides, OPA! garde 24 vues sur cet appareil, sans son.</p>
   ${btn('fit-try','Revenir à l’essayage','Retour','link')}`);
 }
 async function scanMovie(file){
  const now=page;
  await working('Préparation des vues',async signal=>{
   const {captureTurn,orderTurn}=await import('./orbit-capture.js?opa=a53ace45e182f1af');
   if(now!==page)return;
   const photos=await captureTurn(file,signal,n=>{
    const status=ready()?.querySelector('.fit-working small');
    if(status&&now===page)status.textContent=n?'Vue '+n+' sur 24 · sur cet appareil':'Ouverture du lecteur MP4 local…';
   });
   if(now!==page)return;
   const assets=new Map(photos.map(i=>[i.hash,i.image]));
   const ids=pieces.map(i=>i.id);
   if(!ids.length||ids.some(id=>!get().items.some(i=>i.id===id)))throw Error('Sélectionne une tenue de ton dressing.');
   filmed={assets,photos,orderTurn,ids,reverse:false};
   previewMovie();
  });
 }
 function previewMovie(){
  if(!filmed)return;
  const clip=filmed;
  const frames=clip.orderTurn(clip.photos,clip.reverse);
  present('Ton tour',()=>`<div class="fit-view">
    <button data-orbit type="button" aria-label="Lancer un tour complet" aria-pressed="false">${icon('repeat')}</button>
    <div class="fit-stage" data-stage tabindex="0" aria-label="Glisse pour tourner ou pince pour agrandir"></div>
    <div class="fit-rotate" role="slider" tabindex="0" data-position aria-label="Tourner" aria-valuemin="0" aria-valuemax="345"></div>
   </div>
   <div class="fit-caption"><span>Glisse pour tourner</span>${btn('fit-reverse','Inverser le sens','Inverser le sens','quiet')}</div>
   ${primary('fit-film-save','Garder les 24 vues','check')}
   ${btn('fit-film-start','Changer de vidéo','Changer de vidéo','link')}`,'fit-full fit-movie');
  viewer=turntable(ready(),frames,{read:hash=>clip.assets.get(hash)});
 }
 async function saveMovie(){
  const now=page,clip=filmed;
  if(!clip||clip.saving)return;
  const {ids,photos,assets,reverse,orderTurn}=clip;
  if(!same(ids,pieces.map(p=>p.id))||!ids.every(id=>get().items.some(i=>i.id===id)))throw Error('La tenue a changé. Reprends ton essayage.');
  const frames=orderTurn(photos,reverse);
  const renders=get().renders||[];
  const match=renders.find(r=>r.origin==='photo'&&same(r.ids,ids)&&r.frames.length===frames.length&&r.frames.every(f=>frames.some(v=>v.hash===f.hash)));
  if(match){
   await preferSaved(match);
   if(now===page){filmed=null;display(match)}return;
  }
  const addition={id:uid(),ids,frames,sources:[],origin:'photo',studio:'studio',created:day(),partial:false};
  clip.saving=true;
  try{
   await update({renders:[addition,...renders]},assets);
   retainStorage().catch(()=>{});
   if(now===page){filmed=null;display(addition)}
  }finally{clip.saving=false}
 }
 function library(){
  const data=get().renders||[];
  present('Mes essayages',()=>data.length?`<div class="fit-library">${data.map(v=>btn('fit-open','Ouvrir l’essayage du '+v.created,hashImage(coverFrame(v).hash)+`<span>${v.origin==='photo'?'Ma photo':studios[v.studio]}</span><small>${e(new Date(v.created+'T12:00').toLocaleDateString('fr-FR'))} · ${v.ids.length} pièces</small>`,'fit-card',v.id)).join('')}</div>`:
   '<p>Les photos et les rendus que tu gardes apparaîtront ici.</p>');
 }

 function display(v,focus=v?coverFrame(v).angle:0,keepLayers=false,detail='body',original=false,resumeVolume=false){
  if(!keepLayers)layers=v?layerOptions(get(),v.ids.map(find),v):[];
  const reduced=keepLayers&&v!==layers[0]?.view;
  const canTry=!!v&&!!preview&&(!openedFromLook||reduced)&&v.ids.every(id=>get().items.some(g=>g.id===id));
  const group=layers.length?`<div class="fit-layers" role="group" aria-label="Changer les couches">${layers.map(o=>`<button data-a="fit-layer" data-id="${e(o.view.id)}" aria-pressed="${o.view===v}">${e(o.label)}</button>`).join('')}</div>`:'';
  const full=!v,person=full?get().avatar:null;
  const head=detail==='face'&&!!person?.portrait;
  const focusFace=head&&person.generated&&!!chosenFace(person);
  const model=head&&!focusFace?person.portrait:person?.hash;
  const reference=person?.refs?.[head?1:0];
  const canCompare=!!reference&&reference!==model;
  const data=v||{frames:[{hash:canCompare&&original?reference:model,angle:0}]};
  const detailTabs=person?.portrait?`<div class="fit-layers" role="group" aria-label="Détail de la silhouette">
   <button type="button" data-a="fit-detail" data-id="body" aria-pressed="${!head}">En pied</button>
   <button type="button" data-a="fit-detail" data-id="face" aria-pressed="${head}">Visage</button>
   ${person.generated&&chosenFace(person)?btn('fit-pair','Comparer côte à côte','Comparer',''):''}</div>`:'';
  const flip=canCompare?btn('fit-compare',original?'Revoir l’avatar':'Voir ma photo',original?'Revoir l’avatar':'Voir ma photo','quiet',(head?'face':'body')+(original?'':'-raw')):'';
  record=v;room=v?.studio||room;
  angle=focus;
  const canSpin=data.frames.length>1;
  const canReconstruct=[0,90,180,270].every(n=>data.frames.some(f=>f.angle===n))&&new Set(data.frames.map(f=>f.hash)).size===data.frames.length&&!!window.WebGL2RenderingContext&&!!window.Worker;
  const local=v?.origin==='photo';
  const check=canReconstruct&&local&&!projection.has(v);
  const show3D=canReconstruct&&projection.get(v)!==false;
  const canAdd=!full&&!local&&openedFromLook&&upToDate(v,selected())&&directions.some(k=>!data.frames.some(f=>f.angle===k));
  const ctrl=(key,title,html)=>`<button type="button" data-move="${key}" aria-label="${title}">${html}</button>`;
  present(full?original?'Ma photo':head?'Mon portrait':'Ma silhouette':local?(canSpin?'Mon tour':'Ma photo'):studios[v.studio],()=>`
   ${group}${detailTabs}
   <div class="fit-view">
    ${show3D?`<button data-volume ${check?'hidden':''} type="button" aria-pressed="false" aria-label="Voir en trois dimensions">3D</button>`:''}
    ${data.frames.length>=6||canReconstruct?`<button data-orbit ${data.frames.length<6?'hidden':''} type="button" aria-label="Lancer un tour complet" aria-pressed="false">${icon('repeat')}</button>`:''}
    <div class="fit-stage" data-stage tabindex="0" aria-label="Pince ou touche deux fois pour agrandir${canSpin?'. Glisse pour tourner.':'.'}"></div>
    ${canSpin?`<div class="fit-rotate" role="slider" tabindex="0" data-position aria-label="Tourner" aria-valuemin="0" aria-valuemax="${Math.max(...data.frames.map(f=>f.angle))}"></div>`:''}
    <div class="fit-controls">
     ${canSpin?ctrl('prev','Vue précédente',icon('prev')):''}
     ${ctrl('zoomOut','Dézoomer','−')}${ctrl('reset','Recentrer','100 %')}${ctrl('zoomIn','Zoomer','+')}
     ${canSpin?ctrl('next','Vue suivante',icon('next')):''}
    </div>
   </div>
   <div class="fit-caption">${flip||(canSpin?'<span data-motion aria-live="polite">Glisse pour tourner · '+data.frames.length+' vues</span>':'<span>Pince pour zoomer</span>')}
    ${btn(full?'fit-avatar':openedFromLook?'fit-try':'fit-library',full?'Référence':openedFromLook?'Autres options':'Retour',full?'Référence':openedFromLook?'Options':'Retour','quiet')}</div>
   ${!original&&!head&&(full?get().avatar.partial:data.partial)?'<p class="fine fit-warning">Silhouette provisoire · corps en partie estimé</p>':''}
   ${canTry?row('fit-preview','Essayer cette sélection','shirt','Aperçu sans modifier le journal'):''}
   ${canAdd?`<div data-requires="image" hidden>${row('fit-angle','Créer un autre angle','repeat')}</div>`:''}
   ${!full?`<details><summary>${data.ids.length} pièces</summary><p>${data.ids.map(id=>e(find(id)?.name||'Pièce retirée')).join(' · ')}</p></details>`:''}`,'fit-full');
  viewer=turntable(ready(),data.frames,{initial:focus,head:!!focusFace&&!original,frame:full&&head?viewport(data.frames[0].hash,original?'original':'face'):null,volume:show3D&&!check&&resumeVolume,onTurn:f=>angle=f.angle,notify:message=>{
   if(local)projection.set(v,false);
   const slot=ready()?.querySelector('[data-motion]')||ready()?.closest('dialog')?.querySelector('.msg');
   if(slot)slot.textContent=message;else notify(message);
  }});
  if(check){
   // A turn captured by the user can have a busy background. Only offer
   // reconstruction if all four outlines form a usable mesh. No GPU upload.
   const request=new AbortController(),node=ready().querySelector('[data-volume]');
   controller=request;
   import('./volume.js?opa=a53ace45e182f1af').then(({buildVolume})=>buildVolume(data.frames,null,request.signal))
    .then(()=>{if(!request.signal.aborted){projection.set(v,true);node.hidden=false}})
    .catch(()=>{if(!request.signal.aborted)projection.set(v,false)})
    .finally(()=>{if(controller===request)controller=null});
  }
  if(canAdd)checkOnline();
 }
 function addAngle(){
  if(!record||!upToDate(record,selected()))throw Error('Cette tenue a changé.');
  const remaining=directions.filter(a=>!record.frames.some(f=>f.angle===a));
  if(!remaining.length)return;
  kind='fit';angle=remaining[0];prompt='';
  const needed=remaining.filter(a=>a%90===0);
  const names={0:'Face',90:'Profil',180:'Dos',270:'Autre profil'};
  present('Autre angle',()=>`<div class="fit-overview">${hashImage(coverFrame(record).hash)}<p>${needed.length?needed.length===1?'Dernière vue pour essayer la rotation 3D.':needed.length+' vues à ajouter pour essayer la rotation 3D.':'Ajoute une vue pour affiner la rotation.'}</p></div>
   <label>Angle<select id="fit-angle">${remaining.map(a=>`<option value="${a}">${names[a]||a+'°'}</option>`).join('')}</select></label>
   <p class="fine">Le studio reçoit tes références, la première vue et les pièces de la tenue.</p>
   ${primary('fit-generate','Créer cette vue','spark')}
   ${btn('fit-open','Revenir','Revenir','quiet',record.id)}`);
 }
 function compareFaces(draft=false){
  const avatar=get().avatar;
  const face=chosenFace(avatar),model=draft?candidate:avatar?.hash;
  if(!face||!model||!draft&&!avatar.generated)return;
  if(draft)prompt=ready().querySelector('#fit-prompt')?.value??prompt;
  const titles=['Ma photo','Proposition'];
  const controls=(move,name,label)=>`<button type="button" data-move="${move}" aria-label="${name}">${label}</button>`;
  present('Comparer mon visage',()=>`
   <div class="fit-together">${titles.map((title,i)=>`<section role="group" aria-label="${title}">
    ${btn(draft?'fit-inspect':i?'fit-detail':'fit-compare',i?'Agrandir la proposition':'Agrandir ma photo',title+icon('expand'),'fit-enlarge',i?'face':draft?'original':'face-raw')}
    <div class="fit-stage" tabindex="0" data-stage aria-label="${i?'Visage du rendu':'Portrait choisi'}"></div>
    <div class="fit-controls">${controls('zoomOut','Dézoomer','−')}${controls('reset','Recentrer','100 %')}${controls('zoomIn','Zoomer','+')}</div>
   </section>`).join('')}</div>
   <p class="fine" data-eyes-hint>Tu peux aussi zoomer et déplacer chaque photo.</p>

   ${btn(draft?'fit-resume':'fit-avatar','Retour','Retour','link')}`,'fit-full');
  const views=[...ready().querySelectorAll('.fit-together section')].map((node,i)=>{
   const hash=i?draft?'candidate':model:face;
   return turntable(node,[{hash,angle:0}],{
    head:i===1,read:()=>draft&&i?model:media(hash),frame:viewport(hash,i?'face':'original')
   });
  });
  const remove=installAlignment(ready().querySelector('.fit-together'),ready().querySelector('[data-eyes-hint]'));
  viewer=()=>{remove();for(const dispose of views)dispose()};
 }
 function inspectCandidate(detail='face'){
  const face=chosenFace(get().avatar);
  const compare=face&&kind!=='photo'&&angle===0&&(kind!=='avatar'||source[1]===face);
  if(!candidate||!['face','full','original'].includes(detail)||!compare&&detail!=='full')return;
  const draft=candidate,original=detail==='original';
  const ctrl=(key,label,content)=>`<button data-move="${key}" aria-label="${label}">${content}</button>`;
  present(compare?'Comparer mon visage':kind==='photo'?'Ma photo':'Détail du rendu',()=>`
   ${compare?`<div class="fit-layers" role="group" aria-label="Détail du rendu">
    ${[['original','Ma photo'],['face','Visage'],['full','En pied']].map(([key,t])=>`<button data-a="fit-inspect" data-id="${key}" aria-pressed="${key===detail}">${t}</button>`).join('')}
   </div>`:''}
   <div class="fit-view">
    <div class="fit-stage" data-stage tabindex="0" aria-label="${original?'Mon portrait de référence':'Rendu à vérifier'}. Pince pour agrandir ou glisse pour déplacer."></div>
    <div class="fit-controls">${ctrl('zoomOut','Dézoomer','−')}${ctrl('reset','Recentrer','100 %')}${ctrl('zoomIn','Zoomer','+')}</div>
   </div>
   ${compare?btn('fit-pair-draft','Comparer côte à côte','Comparer côte à côte','quiet'):''}
   ${btn('fit-resume','Retour au rendu','Retour au rendu','quiet')}`,'fit-full');
  viewer=turntable(ready(),[{angle:0,hash:original?face:'candidate'}],{head:detail==='face',read:()=>original?media(face):draft,frame:detail==='full'?null:viewport(original?face:'candidate',detail)});
  ready().querySelector('[data-a="fit-inspect"][aria-pressed="true"]')?.focus({preventScroll:true});
 }
 function review(note=''){
  reviewNote=note;
  if(kind==='fit'&&candidate&&angle===0&&!record)markReviewed(candidateKey);
  const face=chosenFace(get().avatar);
  const isAvatar=kind==='avatar',local=kind==='photo';
  present(local?'Ma photo':'Vérifier le rendu',()=>`
   <div class="fit-compare">${local?'':photo(sourcesForReview[0],'Référence')}${btn('fit-inspect',local?'Agrandir ma photo':'Agrandir le rendu',photo(candidate,local?'Ma photo':'Nouveau rendu')+icon('expand'),'fit-expand','full')}</div>
   ${!local&&candidate&&face&&angle===0&&(!isAvatar||source[1]===face)?btn('fit-inspect','Comparer mon visage','Comparer mon visage','quiet','face'):''}
   ${local?'<p>Cette photo restera associée à la tenue sur ton appareil.</p>':
    `<p class="fine">Compare la silhouette, les détails et les couleurs. Garde le résultat seulement s’il te convient.</p>
     ${note?`<p class="fit-note">${e(note)}</p>`:''}
     <div data-requires="text" hidden>${btn('fit-review','Vérifier les détails','Vérifier les détails','quiet')}<small>${face&&sourcesForReview[1]===face?'Le studio compare ton portrait et ta photo en pied au rendu.':'Le studio compare le rendu avec tes références.'}</small></div>`}
   ${primary('fit-keep',local?'Garder ma photo':isAvatar?'Utiliser cet avatar':'Garder cette vue','check')}
   ${local?'':`<div data-requires="image" hidden>${promptBox()}${btn('fit-generate','Corriger avec les mêmes références','Corriger le rendu','quiet')}</div>`}
   ${btn(isAvatar?'fit-references':'fit-try','Revenir sans garder','Revenir sans garder','link')}`);
  if(!local)checkOnline();
 }
 async function generate(){
  if(controller)return;
  const isAvatar=kind==='avatar';
  if(isAvatar&&!candidate&&!ready()?.querySelector('#fit-body')?.checked)throw Error('Choisis une première photo en pied puis confirme-la.');
  const props=selected();
  if(isAvatar&&!source.length||!isAvatar&&!props)throw Error('Complète tes références pour continuer.');
  const part=ready().querySelector('#fit-angle');
  if(part)angle=Number(part.value);
  if(!record)angle=0;
  prompt=ready().querySelector('#fit-prompt')?.value.trim()||'';
  const current=page,owner=account.id,key=signature(get().avatar,props);
  let body,sources;
  if(isAvatar){
   sources=source;sourcesForReview=source;
   const face=source[1]&&source[1]===chosenFace(get().avatar);
   body={prompt:anchoredPrompt(prompt,face),...(face?{faceReference:true}:{})};
  }else{
   const avatar=get().avatar,face=chosenFace(avatar);
   ({sources,body}=fitRequest(avatar,props,room,angle,record?.frames[0]?.hash,prompt));
   sourcesForReview=[sources[0],...(face?[face]:[]),...props.sources.slice(props.anchors)].slice(0,3);
  }
  await working(isAvatar?'Création de ta silhouette':'Essayage en cours',async signal=>{
   body.photos=await selectedImages(sources,isAvatar?1480:1080,!!body.faceReference);
   if(current!==page||owner!==account.id)return;
   if(!isAvatar&&key!==signature(get().avatar,selected()))throw Error('La sélection a changé. Reprends ton essayage.');
   const rendered=await runAI(kind,body,signal);
   if(current!==page)return;
   if(!isAvatar&&key!==signature(get().avatar,selected()))throw Error('La sélection a changé. Reprends ton essayage.');
   candidateKey=key;
   framing.delete('candidate:face');candidate=rendered;review();
  });
 }
 async function working(label,fn){
  const box=ready(),request=new AbortController();controller=request;
  const state=document.createElement('div');state.className='fit-working';state.role='status';
  state.innerHTML=`<div>${icon('spark')}<strong>${e(label)}</strong><small>Tu peux fermer pour arrêter l’attente.</small></div>`;
  box.appendChild(state);box.setAttribute('aria-busy','true');
  box.closest('dialog').scrollTop=0;
  try{await fn(request.signal)}
  finally{
   if(controller===request)controller=null;
   state.remove();box.removeAttribute('aria-busy');
  }
 }
 async function preferSaved(view){
  // Keeping an already stored version selects that series without making
  // a second copy. Simply opening a historical render never changes it.
  const existing=get().renders||[];
  if(previewFor(get(),pieces)===view||!existing.includes(view))return;
  await update({renders:[view,...existing.filter(r=>r!==view)]});
 }
 async function keep(){
  if(!candidate)return;
  if(kind==='avatar')return saveAvatar(true);
  const params=selected(),local=kind==='photo',current=page;
  if(!local&&(!params||record&&!upToDate(record,params)))throw Error('La sélection a changé. Reprends ton essayage.');
  const hash=await digest(candidate),f={angle,hash};
  if(page!==current)return;
  if(!local&&candidateKey!==signature(get().avatar,selected()))throw Error('La sélection a changé. Reprends ton essayage.');
  if(!local&&params.sources.includes(hash))throw Error('Le rendu est identique à une référence.');
  const renders=get().renders||[];
  const matches=renders.filter(r=>r.frames.some(f=>f.hash===hash));
  // Identical bytes must never reactivate a view from a rejected face or
  // an older garment revision. The older series stays in Mes essayages.
  const sameView=matches.find(r=>local?r.origin==='photo'&&same(r.ids,pieces.map(g=>g.id)):r.origin==='generated'&&upToDate(r,params));
  if(sameView){
   if(record&&sameView.frames.some(f=>f.hash===hash&&f.angle!==angle))
    throw Error('Cette vue existe déjà sous un autre angle. La série est intacte.');
   await preferSaved(sameView);
   if(page===current)display(sameView,sameView.frames.find(f=>f.hash===hash).angle);
   return;
  }
  if(!local&&matches.length)throw Error('Ce rendu reprend un ancien essayage. Vérifie le visage et les vêtements avant de réessayer.');
  const addition=record?{...record,frames:[...record.frames,f]}:
   {id:uid(),ids:pieces.map(p=>p.id),frames:[f],sources:local?[]:params.sources,origin:local?'photo':'generated',
    studio:room,created:day(),partial:!local&&!!get().avatar?.partial};
  if(new Set(addition.frames.map(f=>f.angle)).size!==addition.frames.length)throw Error('Cet angle existe déjà.');
  await update({renders:[addition,...renders.filter(r=>r.id!==addition.id)]},new Map([[hash,candidate]]));
  if(page!==current)return;
  candidate=null;retainStorage().catch(()=>{});display(addition,angle);
 }
 async function action(a,id){
  if(a==='fit-input'||a==='fit-portrait-file'||a==='fit-personal')return;
  if(!ready())return;
  switch(a){
   case 'fit-film-start':if(pieces.length)return moviePage();return;
   case 'fit-reverse':if(filmed&&!filmed.saving){filmed.reverse=!filmed.reverse;previewMovie()}return;
   case 'fit-film-save':return saveMovie();
   case 'fit-avatar':prompt='';candidate=null;return avatarPage();
   case 'fit-face':portraitDraft=null;return facePage();
   case 'fit-retrieve':return retrievePortrait();
   case 'fit-keep-portrait':return savePortrait();
   case 'fit-references':candidate=null;return references();
   case 'fit-versions':return chooseVersion('0');
   case 'fit-version':return chooseVersion(id);
   case 'fit-restore':{
    const active=get().avatar,saved=active?.versions?.[Number(id)],now=page;
    if(!saved)return;
    await update({avatar:switchAvatar(active,saved)});
    if(now===page)return avatarPage();
    return;
   }
   case 'fit-unpick':source=source.filter((_,n)=>String(n)!==id);return references();
   case 'fit-use':
    if(!ready().querySelector('#fit-body')?.checked)throw Error('Vérifie que la première photo te montre en entier.');
    return saveAvatar(false);
   case 'fit-verify':
    if(!get().avatar||get().avatar.partial)return;
    await update({avatar:{...get().avatar,verified:true}});return avatarPage();
   case 'fit-full':return display(null);
   case 'fit-pair':return compareFaces();
   case 'fit-pair-draft':return compareFaces(true);
   case 'fit-detail':case 'fit-compare':
    if(!get().avatar||record||!['body','face','body-raw','face-raw'].includes(id))return;
    display(null,0,false,id.split('-')[0],id.endsWith('-raw'));
    ready().querySelector(a==='fit-detail'?'[data-a="fit-detail"][aria-pressed="true"]':'[data-a="fit-compare"]')?.focus({preventScroll:true});return;
   case 'fit-try':prompt='';return tryOn();
   case 'fit-room':
    if(!Object.hasOwn(studios,id))return;
    prompt=ready().querySelector('#fit-prompt')?.value||'';room=id;return tryOn();
   case 'fit-edit':if(pieces.some(p=>p.id===id)){reset();return edit(find(id),true)}return;
   case 'fit-angle':return addAngle();
   case 'fit-library':return library();
   case 'fit-layer':{
    const layer=layers.find(o=>o.view.id===id);
    if(layer&&layer.view!==record){
     const panel=ready(),volume=panel.querySelector('[data-volume][aria-pressed="true"]');
     const facing=Number(panel.querySelector('[data-position]')?.getAttribute('aria-valuenow')||angle||0);
     display(layer.view,facing,true,'body',false,!!volume);
     ready().querySelector('[data-a="fit-layer"][aria-pressed="true"]')?.focus({preventScroll:true});
    }
    return;
   }
   case 'fit-preview':{
    const ids=record?.ids;
    if(ids?.length&&preview&&ids.every(id=>get().items.some(g=>g.id===id)))preview(ids.slice());
    return;
   }
   case 'fit-open':{
    const found=get().renders?.find(v=>v.id===id);
    if(found){if(!same(found.ids,pieces.map(i=>i.id)))openedFromLook=false;display(found)}
    return;
   }
   case 'fit-generate':return generate();
   case 'fit-keep':return keep();
   case 'fit-inspect':
    prompt=ready().querySelector('#fit-prompt')?.value??prompt;
    return inspectCandidate(id);
   case 'fit-resume':return review(reviewNote);
   case 'fit-review':{
    if(!candidate||!sourcesForReview.length)return;
    const current=page;
    return working('Vérification des détails',async signal=>{
     const face=chosenFace(get().avatar);
     const instruction=face&&sourcesForReview[1]===face?
      'Photo 1 pour le corps. Photo 2 seule référence du visage. Vérifie le contour des joues, la largeur de la mâchoire, la forme et la hauteur du menton, les distances yeux-bouche-menton et le tombé des vêtements. Signale les détails impossibles à juger.':
      kind==='avatar'?'Vérifier les proportions et la continuité du portrait.':'Vérifier la silhouette et les pièces visibles.';
     const result=await compareAI(sourcesForReview,candidate,instruction,signal);
     if(current!==page)return;
     prompt=result.correction||prompt;review(result.note);
    });
   }
  }
 }
 function fromChat(file,ref,items){
  const avatar=get()?.avatar;
  if(!avatar?.hash||!file||ref==='essayage'&&!renderInputs(avatar,items))throw Error('Reprends tes références avant de continuer.');
  reset();
  kind=ref==='portrait'?'avatar':'fit';
  pieces=kind==='fit'?items.slice():[];
  openedFromLook=kind==='fit';
  source=avatar.refs?.length?avatar.refs.slice():[avatar.hash];
  editsStarted=true;candidate=file;
  const face=chosenFace(avatar);
  sourcesForReview=[...(face?[bodySource(avatar),face]:[avatar.hash]),...pieces.map(i=>i.imageHash)].slice(0,3);
  candidateKey=signature(avatar,renderInputs(avatar,pieces));
  review('Les volumes et le tombé restent estimés.');
 }
 return {start,action,change,reset,fromChat,selection:()=>pieces.map(i=>i.id)};
}
