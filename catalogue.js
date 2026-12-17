import {icon} from './icons.js?opa=44e9dc3d66b44a0f';
import {turntable} from './turntable.js?opa=44e9dc3d66b44a0f';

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
import {categories,esc} from './local.js?opa=44e9dc3d66b44a0f';
import {checkedImage,media,digest,thumbnail,asDataURL,version,fromDataURL} from './vault.js?opa=44e9dc3d66b44a0f';
import {accessText,availability,regenerate,identify,scanPhoto} from './intelligence.js?opa=44e9dc3d66b44a0f';
import {copyIndex} from './photos.js?opa=44e9dc3d66b44a0f';
import {recognitionInstalled,startVision} from './vision.js?opa=44e9dc3d66b44a0f';
import {signature,knownPrints,similar} from './piece-tools.js?opa=44e9dc3d66b44a0f';

// Use the native full-resolution capture on iOS. On browsers that can
// silently ignore capture=environment, offer an explicit local viewfinder.
// The file input stays available even after a denied camera request.
function viewfinder({root,one,alive,load,fail,signal}){
 const video=one('video'),take=one('[data-a=cat-snap]'),start=one('[data-a=cat-camera]');
 const fallback=one('#catalogue-file').closest('label'),label=one('#cat-title');
 let active;
 const stop=stream=>stream?.getTracks().forEach(track=>track.stop());
 function finish(){
  if(!active)return;
  const previous=active;active=null;
  clearTimeout(previous.timer);
  stop(previous.stream);video.pause();video.srcObject=null;
  root.removeAttribute('data-camera');label.textContent='Photo catalogue';
  take.disabled=true;
  if(alive())start.focus({preventScroll:true});
 }
 function unavailable(session,reason){
  if(active!==session)return;
  finish();
  if(!alive())return;
  start.hidden=true;fallback.hidden=false;
  fail(Error(reason==='NotAllowedError'?'Caméra non autorisée. Choisis une photo ou autorise la caméra dans ton navigateur.':'Caméra indisponible. Utilise le sélecteur de l’appareil ou la photothèque.'));
 }
 async function open(){
  if(active||!alive())return;
  const session=active={};
  one('.catError').hidden=true;
  root.setAttribute('data-camera','');root.scrollTop=0;
  label.textContent='Cadre toute la pièce';take.disabled=true;
  one('[data-a=cat-cancel-camera]').focus({preventScroll:true});
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{
    facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}
   }});
   if(active!==session||!alive()){stop(stream);return}
   session.stream=stream;
   stream.getVideoTracks()[0].addEventListener('ended',()=>unavailable(session),{once:true});
   session.timer=setTimeout(()=>unavailable(session),10000);
   video.muted=true;video.srcObject=stream;await video.play();
   if(active!==session||!alive())return;
   if(!video.videoWidth||!video.videoHeight)throw Error();
   clearTimeout(session.timer);take.disabled=false;
  }catch(err){unavailable(session,err.name)}
 }
 async function snap(){
  const session=active;
  if(!session||take.disabled||!alive())return;
  take.disabled=true;
  try{
   if(video.readyState<2||!video.videoWidth||!video.videoHeight)throw Error();
   const canvas=document.createElement('canvas');
   canvas.width=video.videoWidth;canvas.height=video.videoHeight;
   canvas.getContext('2d',{alpha:false}).drawImage(video,0,0);
   const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.98));
   canvas.width=canvas.height=0;
   if(active!==session||!alive())return;
   if(!file)throw Error();
   finish();await load(file);
  }catch{unavailable(session)}
 }
 const native=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 start.hidden=native||!navigator.mediaDevices?.getUserMedia;
 fallback.hidden=!start.hidden;
 signal.addEventListener('abort',finish,{once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()},{signal});
 window.addEventListener('pagehide',finish,{signal});
 return {open,snap,finish,showing:()=>!!active};
}

// No network work with the photograph before the user picks a destination.
// The sheet below stays mounted, including any manual edits to the piece.
export function catalogue({btn,items,trash,accept,awake}){
 let dismiss;
 function open(editor,item,initial){
  if(!editor?.isConnected||dismiss)return;
  const root=document.createElement('dialog'),owner=version(),abort=new AbortController();
  const one=s=>root.querySelector(s),alive=()=>root.isConnected&&editor.isConnected&&owner===version()&&!abort.signal.aborted;
  const button=(key,label,style='primary',glyph='')=>btn('cat-'+key,label,(glyph?icon(glyph):'')+esc(label),style);
  const upload=(id,label,capture=false)=>`<label class="catPick">${icon(capture?'photo':'multiple')}${esc(label)}<input id="catalogue-${id}" type="file" class="visually" accept="image/*" ${capture?'capture="environment"':''}></label>`;
  const value=k=>editor.elements.namedItem(k)?.value||'';
  const base=item?.sourceHash||item?.imageHash;
  const last=!initial&&item?.sourceHash&&item.closeups?.at(-1);
  const detail=last&&last!==base&&last!==item.imageHash&&/^[a-f0-9]{64}$/.test(last)?last:null;
  let source,preview,generated='',meta,job=0,loading=false,send=false,matched=null,accepted=false,guess,api=null,provider,identified=false;
  root.id='catalogue';root.setAttribute('aria-labelledby','cat-title');
  root.innerHTML=`<div class="catHead"><h2 id="cat-title">Photo catalogue</h2>${button('close','Fermer','circle','x')}</div>
   <div class="catStage" data-empty>
    <div class="catGuide">${icon('shirt')}<b>Une seule pièce, en entier</b><span>À plat ou sur cintre, sans les mains.<br>Privilégie la lumière du jour.</span></div>
    <img alt="Photo d’origine" hidden>
    <div class="catCorners" aria-hidden="true"></div>
    <i aria-hidden="true"></i>
   </div>
   <p role="status" class="catStatus"></p>
   <div class="catFinder">
    <video muted playsinline aria-label="Aperçu de l’appareil photo"></video>
    <div>${button('cancel-camera','Annuler','link')}${button('snap','Prendre la photo','primary','photo')}</div>
   </div>
   <div class="catFiles">${button('camera','Photographier','catPick','photo')}${upload('file','Photographier',true)}${upload('library','Photothèque')}</div>
   <section class="catReady" hidden>
    <form id="catalogue-request">
     <div class="catMeta" ${item?'hidden':''}>
      <label>Nom<input maxlength="90" placeholder="Nom de la pièce" id="cat-name" value="${esc(value('name'))}"></label>
      <label>Catégorie<select id="cat-kind">${Object.entries(categories).map(([k,v])=>`<option value="${k}" ${value('category')===k?'selected':''}>${v}</option>`).join('')}</select></label>
     </div>
     <div class="catNotice" hidden></div>
     <label class="catCorrection" hidden>Un détail à préserver <small>Facultatif</small>
      <textarea rows="2" id="cat-correction" maxlength="300" placeholder="Manches courtes, logo à droite…" autocomplete="off"></textarea>
     </label>
     ${detail?`<label class="catDetail check" hidden><input id="cat-detail" type="checkbox"><span>Joindre le gros plan</span><img alt="Dernier détail de cette pièce" data-asset="${esc(detail)}"></label>`:''}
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
  const camera=viewfinder({root,one,alive,load,fail,signal:abort.signal});
  const saved=()=>!!(item&&(item.sourceHash||item.imageHash)&&!initial);
  const direction=one('#cat-correction'),extra=one('#cat-detail');
  const autoRead=()=>!!(provider?.personal&&!item&&!identified&&api&&!accessText(provider)&&!name.value.trim());
  let progress;
  function producing(message){
   busy(message);root.scrollTop=0;
   let n=0;
   const text=['La création peut prendre une à deux minutes.','Tu pourras vérifier le tissu et le logo avant de choisir.','L’original reste dans ta fiche.'];
   progress=setInterval(()=>{if(alive()&&loading)status.textContent=text[n++%text.length]},13000);
  }
  function end(){
   if(abort.signal.aborted)return;
   abort.abort();clearInterval(progress);guess?.abort();root.close();root.remove();
   source=preview=generated=meta=null;dismiss=null;
  }
  dismiss=end;
  function fail(err){
   if(!alive()||err?.name==='AbortError')return;
   error.textContent=err instanceof TypeError?'Action interrompue. Vérifie ta connexion et réessaie.':err?.message||'Impossible de lire la photo. Essaie un autre fichier.';
   error.hidden=false;
  }
  function busy(message=''){
   clearInterval(progress);
   loading=!!message;stage.classList.toggle('scanning',loading);status.textContent=message;
   stage.setAttribute('aria-busy',String(loading));
   for(const node of root.querySelectorAll('input,select,textarea,button:not([data-a=cat-close])'))node.disabled=loading;
   close.disabled=send;
  }
  const choose=after=>{
   image.src=after?generated:preview;
   image.alt=after?'Photo recréée en studio':'Photo d’origine';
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
   const canRead=provider&&!accessText(provider)&&!item&&!identified;
   one('.catCorrection').hidden=!!restricted||!api;
   if(extra)extra.closest('label').hidden=!!restricted||!api;
   const direct=api?button('generate',autoRead()?'Identifier et recréer':'Recréer la photo','primary','spark'):'';
   const read=canRead?button('identify',autoRead()?'Identifier seulement':'Identifier la pièce',api?'secondary':'primary','photo'):'';
   const hint=api===null?'Vérification des accès…':api||canRead?
     'La photo et les détails de cette pièce sont envoyés au studio en ligne. Tu valides le résultat.':
     !navigator.onLine?'Hors ligne. Tu peux garder l’original et le reprendre plus tard.':
     accessText(provider,'image');
   const retry=provider?.personal&&!api&&!canRead&&navigator.onLine?button('retry','Vérifier à nouveau','link','repeat'):'';
   one('.catActions').innerHTML=restricted?'':direct+read+(hint?'<p>'+esc(hint)+'</p>':'')+retry;
   one('.catKeep').innerHTML=restricted||saved()?'':button('keep','Garder l’original',direct||read?'link':'primary');
  }
  async function load(file){
   const epoch=++job,valid=()=>alive()&&job===epoch;
   if(meta&&name.value===meta.name&&!name.dataset.typed)name.value='';
   if(meta&&!kind.dataset.typed)kind.value=value('category');
   if(preview)direction.value='';
   identified=false;guess?.abort();matched=null;meta=null;accepted=false;source=preview=generated=null;
   error.hidden=true;show();busy('Lecture de la photo…');
   try{
    const checked=await checkedImage(file,true),hash=await digest(checked);
    if(!valid())return;
    const others=items().filter(i=>i.id!==item?.id);
    const duplicate=copyIndex([...others,...trash()]).get(hash);
    // Two existing pieces can legitimately refer to the same source photo.
    // Only a new association can create a duplicate.
    if(duplicate&&!(saved()&&hash===base))throw Error('Photo déjà associée à « '+duplicate.name+' ». Ouvre sa fiche.');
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
      show();
     }).catch(()=>{});
    }
   }catch(err){if(valid())fail(err)}
   finally{if(valid()){busy();show()}}
  }
  function details(){
   const fields=Object.fromEntries(new FormData(editor));
   const info={...fields,name:(item?fields.name:name.value).trim(),category:item?fields.category:kind.value,
    color:fields.color||meta?.color||'',seasons:new FormData(editor).getAll('season')};
   for(const k of ['fit','features','size','material','brand'])if(!info[k])info[k]=item?.[k]||meta?.[k]||'';
   return info;
  }
  async function perform(key){
   if(!alive())return;
   if(key==='close'){if(!send)end();return}
   if(key==='cancel-camera'){camera.finish();return}
   if(key==='snap')return camera.snap();
   if(loading||camera.showing())return;
   if(key==='camera')return camera.open();
   if(key==='retry'){provider=undefined;api=null;show();access();return}
   if(!preview)return;
   error.hidden=true;
   if(key==='distinct'){accepted=true;show();return}
   if(matched&&!accepted)return;
   if(key==='before'||key==='after'){choose(key==='after');return}
   if(key==='zoom'&&generated)return inspectGarment(root,source,fromDataURL(generated),one('[data-a=cat-after]').getAttribute('aria-pressed')==='true');
   if(key==='reset'){generated='';show();return}
   guess?.abort();
   const combine=key==='generate'&&!generated&&autoRead();
   if(combine&&provider?.background){
    producing('Identification et création de la photo…');
    try{
     const {picture,details:data}=await awake.during(()=>scanPhoto(source,direction.value.trim(),abort.signal));
     if(!alive())return;
     if(await digest(picture)===await digest(source))throw Error('Le service a renvoyé la photo d’origine. Essaie une vue différente.');
     const image=await asDataURL(picture);
     if(!alive())return;
     if(data?.isPiece&&data.name&&Object.hasOwn(categories,data.category)){
      if(!name.dataset.typed)name.value=String(data.name).slice(0,90);
      if(!kind.dataset.typed)kind.value=data.category;
      meta=data;identified=true;
     }
     generated=image;show();
    }finally{if(alive()){busy();if(!generated)show()}}
    return;
   }
   if((combine||key==='identify')&&provider&&!item&&!identified&&!accessText(provider)){
    busy('Lecture de la coupe et des détails…');
    try{
     const data=await awake.during(()=>identify(source,direction.value.trim(),abort.signal));
     if(!alive())return;
     if(!data?.isPiece||!data.name||!Object.hasOwn(categories,data.category))throw Error('Pièce difficile à identifier. Essaie une autre photo ou indique le nom.');
     if(!name.dataset.typed&&(!name.value||name.value===meta?.name))name.value=String(data.name).slice(0,90);
     if(!kind.dataset.typed)kind.value=data.category;
     meta=data;identified=true;
    }finally{if(alive()){busy();show()}}
    if(!combine||!alive())return;
   }
   const info=details();
   if(key==='generate'&&api&&!generated){
    const closeup=extra?.checked?{id:item.id,main:base,hash:detail}:null;
    producing('Création de la photo en studio…');
    try{
     const result=await awake.during(()=>regenerate(source,info,direction.value.trim(),abort.signal,closeup));
     if(!alive())return;
     if(await digest(result)===await digest(source))throw Error('Le service a renvoyé la photo d’origine. Essaie une vue différente.');
     const data=await asDataURL(result);
     if(!alive())return;
     generated=data;show();
    }finally{if(alive()){busy();if(!generated)show()}}
    return;
   }
   if(!['keep','use'].includes(key)||key==='use'&&!generated)return;
   send=true;busy('Retour à ta fiche…');
   try{
    await accept(editor,saved()?null:source,preview,key==='use'?generated:'',info);
    end();
   }finally{send=false;if(alive()){busy();show()}}
  }
  root.addEventListener('cancel',ev=>{ev.preventDefault();if(camera.showing())camera.finish();else if(!send)end()});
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
  name.addEventListener('input',()=>{name.dataset.typed='1';if(!loading&&!generated)show()});
  kind.addEventListener('change',()=>{kind.dataset.typed='1'});
  document.body.append(root);root.showModal();
  // Only the status is fetched on open. Pushing a photo always takes an
  // explicit button press in this scanner, even with automatic discovery.
  function access(){
   availability(true).catch(()=>null).then(result=>{
    if(!alive())return;
    provider=result;api=!accessText(result,'image');if(!loading&&!generated)show();
   });
  }
  access();
  for(const event of ['online','offline'])window.addEventListener(event,access,{signal:abort.signal});
  if(initial||base){busy('Ouverture de la photo…');Promise.resolve(initial||media(base)).then(file=>{if(alive())return load(file)}).catch(err=>{if(alive()){busy();fail(err)}})}
 }
 return {open,close:()=>dismiss?.()};
}

