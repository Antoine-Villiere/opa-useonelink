import {icon} from './icons.js?opa=a95277a73ae97fad';
import {turntable} from './turntable.js?opa=a95277a73ae97fad';

export function inspectGarment(host,front,back,after=true){
 const root=document.createElement('dialog');
 root.className='catZoom fit-full';root.setAttribute('aria-label','Comparer la pièce');
 root.innerHTML=`<div class="catHead"><h2>Vérifier les détails</h2><button class="circle" aria-label="Fermer le zoom" type="button" data-end>${icon('x')}</button></div>
  <div class="fit-view"><div class="fit-stage" data-stage tabindex="0" aria-label="Photo agrandissable"></div>
   <div class="fit-controls">
    <button type="button" data-move="zoomOut" aria-label="Dézoomer">−</button><button type="button" data-move="reset" aria-label="Recentrer">100 %</button><button type="button" data-move="zoomIn" aria-label="Zoomer">+</button>
   </div>
  </div>
  <div class="catCompare"><button class="chip" type="button" data-side="original">Original</button><button type="button" class="chip" data-side="result">Proposition</button></div>`;
 let stop;
 function view(result){
  stop?.();
  for(const tab of root.querySelectorAll('[data-side]'))tab.setAttribute('aria-pressed',String(result===(tab.dataset.side==='result')));
  stop=turntable(root,[{hash:result?'result':'source',angle:0}],{read:async()=>result?back:typeof front==='string'?media(front):front});
 }
 const watcher=new MutationObserver(()=>{if(!host.isConnected)end()});
 function end(){watcher.disconnect();stop?.();if(root.open)root.close();root.remove()}
 root.addEventListener('cancel',ev=>{ev.preventDefault();end()});
 root.addEventListener('click',ev=>{
  if(ev.target.closest('[data-end]'))return end();
  const tab=ev.target.closest('[data-side]');
  if(tab)view(tab.dataset.side==='result');
 });
 document.body.append(root);root.showModal();watcher.observe(document.body,{childList:true,subtree:true});view(after);
}
import {categories,esc} from './local.js?opa=a95277a73ae97fad';
import {checkedImage,media,digest,thumbnail,asDataURL,version,fromDataURL} from './vault.js?opa=a95277a73ae97fad';
import {accessText,availability,regenerate} from './intelligence.js?opa=a95277a73ae97fad';
import {copyIndex} from './photos.js?opa=a95277a73ae97fad';
import {recognitionInstalled,startVision} from './vision.js?opa=a95277a73ae97fad';
import {signature,knownPrints,similar} from './piece-tools.js?opa=a95277a73ae97fad';

// No network work with the photograph before the user picks a destination.
// The sheet below stays mounted, including any manual edits to the piece.
export function catalogue({btn,chat,items,trash,accept,save,awake}){
 let dismiss;
 function open(editor,item,initial){
  if(!editor?.isConnected||dismiss)return;
  const root=document.createElement('dialog'),owner=version(),abort=new AbortController();
  const one=s=>root.querySelector(s),alive=()=>root.isConnected&&editor.isConnected&&owner===version()&&!abort.signal.aborted;
  const button=(key,label,style='primary',glyph='')=>btn('cat-'+key,label,(glyph?icon(glyph):'')+esc(label),style);
  const upload=(id,label,capture=false)=>`<label class="catPick">${icon(capture?'photo':'multiple')}${esc(label)}<input id="catalogue-${id}" type="file" class="visually" accept="image/*" ${capture?'capture="environment"':''}></label>`;
  const value=k=>editor.elements.namedItem(k)?.value||'';
  const base=item?.sourceHash||item?.imageHash;
  let source,preview,generated='',meta,job=0,loading=false,send=false,matched=null,accepted=false,guess,api=null,link=null;
  root.id='catalogue';root.setAttribute('aria-labelledby','cat-title');
  root.innerHTML=`<div class="catHead"><h2 id="cat-title">Photo catalogue</h2>${button('close','Fermer','circle','x')}</div>
   <div class="catStage" data-empty>
    <div class="catGuide">${icon('shirt')}<b>Une seule pièce, en entier</b><span>À plat ou sur cintre, sans les mains.<br>Privilégie la lumière du jour.</span></div>
    <img alt="Photo d’origine" hidden>
    <div class="catCorners" aria-hidden="true"></div>
    <i aria-hidden="true"></i>
   </div>
   <p role="status" class="catStatus"></p>
   <div class="catFiles">${upload('file','Photographier',true)}${upload('library','Photothèque')}</div>
   <section class="catReady" hidden>
    <form id="catalogue-request">
     <div class="catMeta" ${item?'hidden':''}>
      <label>Nom<input maxlength="90" placeholder="Nom de la pièce" id="cat-name" value="${esc(value('name'))}"></label>
      <label>Catégorie<select id="cat-kind">${Object.entries(categories).map(([k,v])=>`<option value="${k}" ${value('category')===k?'selected':''}>${v}</option>`).join('')}</select></label>
     </div>
     <div class="catNotice" hidden></div>
     <div class="catActions"></div>
    </form>
    <div class="catKeep"></div>
   </section>
   <div class="catReview" hidden>
    ${button('zoom','Agrandir les photos','link','expand')}
    <div class="catCompare">${button('before','Original','chip')}${button('after','Studio','chip')}</div>
    <p>Vérifie la coupe, les coutures et le logo.</p>
    ${button('use','Utiliser cette photo','primary','check')}${button('reset','Revenir au scan','link')}
   </div>
   <div class="catError" role="alert" hidden></div>`;
  const close=one('[data-a=cat-close]');close.lastChild.remove();
  const status=one('.catStatus'),stage=one('.catStage'),image=one('.catStage img'),error=one('.catError');
  const name=one('#cat-name'),kind=one('#cat-kind'),form=one('form'),note=one('.catNotice');
  const saved=()=>!!(item&&(item.sourceHash||item.imageHash)&&!initial);
  const field=k=>form.querySelector('[data-a=cat-'+k+']');
  function end(){
   if(abort.signal.aborted)return;
   abort.abort();guess?.abort();root.close();root.remove();
   source=preview=generated=meta=null;dismiss=null;
  }
  dismiss=end;
  function fail(err){
   if(!alive()||err?.name==='AbortError')return;
   error.textContent=err instanceof TypeError?'Action interrompue. Vérifie ta connexion et réessaie.':err?.message||'Impossible de lire la photo. Essaie un autre fichier.';
   error.hidden=false;
  }
  function busy(message=''){
   loading=!!message;stage.classList.toggle('scanning',loading);status.textContent=message;
   stage.setAttribute('aria-busy',String(loading));
   for(const node of root.querySelectorAll('input,select,button:not([data-a=cat-close])'))node.disabled=loading;
   close.disabled=send;
  }
  const choose=after=>{
   image.src=after?generated:preview;
   image.alt=after?'Photo créée par OpenAI':'Photo d’origine';
   for(const id of ['before','after'])one('[data-a=cat-'+id+']').setAttribute('aria-pressed',String(after===(id==='after')));
   one('[data-a=cat-use]').disabled=!after;
  };
  function show(){
   if(!alive())return;
   const review=!!generated;
   one('.catReady').hidden=!preview||review;
   one('.catFiles').hidden=review||!!(preview&&item);
   one('.catReview').hidden=!review;
   image.hidden=!preview;one('.catGuide').hidden=!!preview;stage.toggleAttribute('data-empty',!preview);
   if(!preview)return;
   if(review){choose(true);return}
   image.src=preview;image.alt='Photo d’origine';
   note.hidden=!matched||accepted;
   const restricted=matched&&!accepted;
   if(restricted){
    note.innerHTML=`<strong>Ressemble à « ${esc(matched.name)} »</strong>${button('distinct','C’est une autre pièce','link')}`;
   }
   const linked=link==='linked',canSend=linked&&(!item||saved()&&!editor.dataset.dirty&&!editor.dataset.changed);
   const direct=api?button('generate','Générer avec OpenAI','primary','spark'):'';
   const plugin=canSend?`<button type="submit" class="${api?'secondary':'primary'}" data-a="cat-chat">${icon('chat')}${item?'Partager avec ChatGPT':'Ajouter et partager avec ChatGPT'}</button>`:'';
   let hint='';
   if((link===null||api===null)&&!api&&!canSend)hint='Vérification des accès…';
   else if(canSend)hint='Une copie de l’original et la fiche de base, pendant 20 min. Lance la demande dans ChatGPT avec @OPA! · Mon styliste.';
   else if(link==='active')hint='Un partage est déjà en cours. Termine-le dans Mon IA avant le prochain envoi.';
   else if(linked)hint='Enregistre tes modifications avant le partage avec ChatGPT.';
   else if(!api)hint=!navigator.onLine?'Hors ligne. Tu peux garder l’original et le reprendre plus tard.':link==='pair'?'Pour la photo studio, relie ChatGPT dans Moi → Mon IA.':'Studio indisponible. Vérifie tes accès dans Moi → Mon IA.';
   one('.catActions').innerHTML=restricted?'':direct+plugin+(hint?'<p>'+esc(hint)+'</p>':'');
   one('.catKeep').innerHTML=restricted||saved()?'':button('keep','Garder l’original',direct||plugin?'link':'primary');
  }
  async function load(file){
   const epoch=++job,valid=()=>alive()&&job===epoch;
   guess?.abort();matched=null;meta=null;accepted=false;source=preview=generated=null;
   error.hidden=true;show();busy('Lecture de la photo…');
   try{
    const checked=await checkedImage(file,true),hash=await digest(checked);
    if(!valid())return;
    const others=items().filter(i=>i.id!==item?.id);
    const duplicate=copyIndex([...others,...trash()]).get(hash);
    if(duplicate)throw Error('Photo déjà associée à « '+duplicate.name+' ». Ouvre sa fiche.');
    const pic=await asDataURL(await thumbnail(checked,1536));
    if(!valid())return;
    if(!item){
     const print=await signature(checked);
     const known=await knownPrints(others,valid,(n,total)=>{if(valid())status.textContent='Comparaison avec ton dressing · '+n+' / '+total});
     if(!valid())return;
     matched=known.find(other=>similar(print,other.key));
    }
    if(!valid())return;
    source=checked;preview=pic;show();
    if(!item&&!name.value&&await recognitionInstalled()&&valid()&&!name.value){
     const task=guess=new AbortController();
     startVision(checked,task.signal).then(info=>{
      if(!valid()||task.signal.aborted||!info.isPiece||info.uncertain||name.value||kind.dataset.typed)return;
      meta=info;name.value=info.name||'';
      if(Object.hasOwn(categories,info.category))kind.value=info.category;
     }).catch(()=>{});
    }
   }catch(err){if(valid())fail(err)}
   finally{if(valid()){busy();show()}}
  }
  function details(){
   const fields=Object.fromEntries(new FormData(editor));
   return {...fields,name:(item?fields.name:name.value).trim(),category:item?fields.category:kind.value,color:fields.color||meta?.color||'',seasons:new FormData(editor).getAll('season')};
  }
  async function perform(key){
   if(!alive())return;
   if(key==='close'){if(!send)end();return}
   if(loading||!preview)return;
   error.hidden=true;
   if(key==='distinct'){accepted=true;show();return}
   if(matched&&!accepted)return;
   if(key==='before'||key==='after'){choose(key==='after');return}
   if(key==='zoom'&&generated)return inspectGarment(root,source,fromDataURL(generated),one('[data-a=cat-after]').getAttribute('aria-pressed')==='true');
   if(key==='reset'){generated='';show();return}
   const info=details();
   if(!info.name&&key==='chat'){name.focus();throw Error('Donne un nom à cette pièce pour la retrouver dans ton dressing.')}
   guess?.abort();
   if(key==='generate'&&api&&!generated){
    busy('Création en studio avec OpenAI…');
    try{
     const result=await awake.during(()=>regenerate(source,info,'',abort.signal));
     if(!alive())return;
     if(await digest(result)===await digest(source))throw Error('Le service a renvoyé la photo d’origine. Essaie une vue différente.');
     const data=await asDataURL(result);
     if(!alive())return;
     generated=data;show();
    }finally{if(alive())busy()}
    return;
   }
   if(!['keep','use','chat'].includes(key)||key==='use'&&!generated)return;
   if(key==='chat'&&(!field('chat')||link!=='linked'))return;
   send=true;busy(key==='chat'?'Préparation de la photo…':'Retour à ta fiche…');
   try{
    if(key==='chat'){
     const target=item||await save(editor,source,preview,info);
     if(!alive()||!target)return;
     if(!item){item=target;initial=null;one('.catMeta').hidden=true;busy('Partage sécurisé…')}
     await chat.scan(form,target,await digest(source));
    }else await accept(editor,saved()?null:source,preview,key==='use'?generated:'',info);
    end();
   }finally{send=false;if(alive()){busy();show()}}
  }
  root.addEventListener('cancel',ev=>{ev.preventDefault();if(!send)end()});
  form.addEventListener('submit',ev=>{ev.preventDefault();ev.stopPropagation()});
  name.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();name.blur()}});
  root.addEventListener('click',ev=>{
   const key=ev.target.closest('button[data-a]')?.dataset.a;
   if(!key)return;
   ev.stopPropagation();ev.preventDefault();perform(key.slice(4)).catch(fail);
  });
  root.addEventListener('change',ev=>{
   ev.stopPropagation();
   const input=ev.target,file=input.files?.[0];
   if(file&&!loading){input.value='';void load(file)}
  });
  kind.addEventListener('change',()=>{kind.dataset.typed='1'});
  document.body.append(root);root.showModal();
  // The authorizations are independent. Slow or unconfigured API access
  // must not delay a connected ChatGPT account, or vice versa.
  const refresh=()=>{if(alive()&&!loading&&!generated)show()};
  availability().catch(()=>null).then(access=>{api=!accessText(access,'image');refresh()});
  chat.scanAccess().catch(()=>'').then(route=>{link=route;refresh()});
  if(initial||base){busy('Ouverture de la photo…');Promise.resolve(initial||media(base)).then(file=>{if(alive())return load(file)}).catch(err=>{if(alive()){busy();fail(err)}})}
 }
 return {open,close:()=>dismiss?.()};
}

