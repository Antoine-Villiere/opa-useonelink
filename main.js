import {categories,styles,seasons,uid,day,shift,detailPreference,esc as e,clean,demo,load,persist,readBackup,same,picture} from './local.js?opa=252d064261e95c1b';
import {analyse,composeLook} from './wardrobe-talk.js?opa=252d064261e95c1b';
import {forecast,due,followDate} from './weather.js?opa=252d064261e95c1b';
import {program,occasion} from './programme.js?opa=252d064261e95c1b';
import {installWorker,upgrade,storageStatus,screenActivity} from './lifecycle.js?opa=252d064261e95c1b';
import {changesBlock,inspectChanges} from './import-check.js?opa=252d064261e95c1b';
import {backupBlob,openBackup,commitState,protect,locked,references} from './archive.js?opa=252d064261e95c1b';
import {media,rememberForecast,closeVault,asDataURL,watchPictures,retainStorage,stagePhoto,checkedImage,digest,thumbnail} from './vault.js?opa=252d064261e95c1b';
import {icon as ic} from './icons.js?opa=252d064261e95c1b';
import {garment} from './illustrations.js?opa=252d064261e95c1b';
import {infer,readRules,trouserLimit,contextForRule,outfitTip,layerDraft,outfitSlot,underlayerName} from './stylist.js?opa=252d064261e95c1b';
import {createPicker,journalSelection,matchesPiece,filterGallery,dailyDetail,currentDetail,withDetail} from './selection.js?opa=252d064261e95c1b';
import {community} from './circle.js?opa=252d064261e95c1b';
import {advisors} from './advisors.js?opa=252d064261e95c1b';
import {siteTools} from './site-tools.js?opa=252d064261e95c1b';
import {ticketImport,ticketButton} from './receipts.js?opa=252d064261e95c1b';
import {journalEditor} from './journal.js?opa=252d064261e95c1b';
import {fitting,coverFrame} from './fitting.js?opa=252d064261e95c1b';
import {autoFitting} from './auto-fitting.js?opa=252d064261e95c1b';
import {scanQueue} from './scan-queue.js?opa=252d064261e95c1b';
import {scanPanel} from './scan-panel.js?opa=252d064261e95c1b';
import {wearDashboard,wearPiece} from './wear-stats.js?opa=252d064261e95c1b';
import {composition,previewFor} from './arrangement.js?opa=252d064261e95c1b';
import {pieceTools,signature,similar,knownPrints} from './piece-tools.js?opa=252d064261e95c1b';
import {retouch} from './retouch.js?opa=252d064261e95c1b';
import {reminders} from './push.js?opa=252d064261e95c1b';
import {welcome,tourLength} from './welcome.js?opa=252d064261e95c1b';
import {assistantFrame,assistantPanel,assistantStatus,choseAssistant} from './assistant.js?opa=252d064261e95c1b';
import {availability,capabilities} from './intelligence.js?opa=252d064261e95c1b';
import {applyPhotos,photoTransfer} from './studio-client.js?opa=252d064261e95c1b';
import {auth,account,connect,rpc} from './account.js?opa=252d064261e95c1b';
import {privacyPanel} from './privacy.js?opa=252d064261e95c1b';
import {chatLink} from './chat-link.js?opa=252d064261e95c1b';
import {catalogue} from './catalogue.js?opa=252d064261e95c1b';
import {organize,relocate} from './organize.js?opa=252d064261e95c1b';
const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#sheet'), status=$('#notice');
const tabs={home:['home','Tenue'],dressing:['closet','Dressing'],journal:['journal','Journal'],friends:['circle','Amis'],me:['me','Moi']};
const params=new URLSearchParams(location.search),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
let tab=Object.hasOwn(tabs,params.get('view'))?params.get('view'):'home';
import {batchPhotos,multiButton,copyIndex} from './photos.js?opa=252d064261e95c1b';
import {readCloset} from './relecture.js?opa=252d064261e95c1b';
import {startVision,recognitionInstalled,waitForInstallation} from './vision.js?opa=252d064261e95c1b';
import {installDismiss} from './dismiss.js?opa=252d064261e95c1b';
installDismiss();
const buildCode=new URL(import.meta.url).searchParams.get('opa');
if(/^[0-9a-f]{16}$/.test(buildCode))document.body.dataset.build=buildCode;
const awake=screenActivity({doc:document,screen:navigator.wakeLock,notify:paintAwake});
function paintAwake(){
 const control=document.querySelector('[data-a="keepScreen"]');
 const manual=awake.manual()&&awake.held();
 if(control){
  const label=manual?'Rétablir la veille':'Garder l’écran allumé 15 min';
  control.setAttribute('aria-pressed',String(manual));
  control.setAttribute('aria-label',label);
  control.textContent=label;
  const note=document.querySelector('#awakeState');
  if(note){
   const time=new Date(awake.expiration()).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
   note.textContent=manual?'Écran actif jusqu’à '+time+' si OPA! reste visible.':'';
  }
 }
 if(awake.held())document.body.dataset.screen='active';
 else delete document.body.dataset.screen;
}
const longActions=new Set(['read-run','health','commitImport','pt-identify','pt-compare','fit-generate','fit-review']);
let preparing=null;
let scope=null,undoChoice=null,needsChoice=false,afterSetup=null;
const guestKey='opa-choose-profile';
function accountPreference(value){
 try{if(value!==undefined)localStorage.setItem(guestKey,value);return localStorage.getItem(guestKey)}catch{return ''}
}
let s,filter='',journal='history',date=day(),variant=0,look,editing='',toastTimer,tabFilter='',busy=false,deferred;
let pendingSource=null,returnToLook=false,originalPic='',pendingPic='',saveQueue=Promise.resolve(),currentSheet='';
let pendingEvening=params.get('day')==='tomorrow'?reminderDate(params.get('targetDay')):'';
const sysDark=matchMedia('(prefers-color-scheme: dark)');
const fake=()=>!s.started&&!s.items.length;
const items=()=>fake()?demo:s.items;
const all=()=>fake()?demo:[...s.items,...s.trash];
const hist=()=>fake()?s.demoHistory:s.history;
const likes=()=>fake()?s.demoLikes:s.likes;
const find=id=>all().find(i=>i.id===id);
const active=()=>items().filter(i=>i.available!==false);
const ctx=()=>occasion(s,date);
const label=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const when=d=>d===day()?'Aujourd’hui':d===shift(day(),1)?'Demain':label(d);
const btn=(action,title,html,cl='circle',id='')=>`<button type="button" class="${cl}" data-a="${action}" data-id="${e(id)}" aria-label="${e(title)}">${html}</button>`;
const round=(action,txt,icon,id)=>btn(action,txt,ic(icon),'circle',id);
const primary=(a,t,icon='',id='')=>btn(a,t,(icon?ic(icon):'')+e(t),'primary',id);
const row=(a,t,icon,hint='',id='')=>btn(a,t,ic(icon)+`<span>${e(t)}${hint?' <small>'+e(hint)+'</small>':''}</span>`+ic('next'),'row',id);
const paleItem=i=>{const tone=clean(i.color);return !/anthracite|fonce|marengo|naturel|noir|marine|charbon/.test(tone)&&/blanc|ecru|gris|creme|beige|argente|ivoire|clair|pale|sable/.test(tone)};
const pic=i=>i.imageHash?`<img data-asset="${e(i.imageHash)}" decoding="async" alt="" draggable="false"${paleItem(i)?' data-pale=""':''}>`:
 typeof i.image==='string'&&i.image.startsWith('data:image/')?`<img src="${e(i.image)}" loading="lazy" alt="" draggable="false">`:demo.includes(i)?garment(i,outfitSlot(i)):`<span class="no-photo">${ic('photo')}<span>Sans photo</span></span>`;
const pieceName=i=>[i.name,i.color].filter(Boolean).join(' · ');
const tag=(v,txt,sel,act='filter')=>btn(act,txt,e(txt),'chip '+(sel===v?'selected':''),v);
function notify(msg,undo,action='restore',label='Annuler'){
 clearTimeout(toastTimer);status.innerHTML=e(msg)+(undo||action!=='restore'?btn(action,label,e(label),'text',undo||''):'');status.classList.add('show');
 toastTimer=setTimeout(()=>status.classList.remove('show'),3600);
}
function save(changes=[]){
 const snapshot=structuredClone(s);
 if(changes.length)browserTools.clear();
 const task=persist(snapshot,changes);
 saveQueue=task.catch(()=>{});
 return task;
}
function theme(){
 const dark=s.theme==='dark'||s.theme!=='light'&&sysDark.matches;
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('meta[name=theme-color]').content=dark?'#131316':'#f6f5f2';
}
function stopInspection(){inspection?.stop();inspection=null}
function close(){
 if((currentSheet==='private'&&privacy.busy()||currentSheet==='many'&&photos.writing()||currentSheet==='reread'&&reread.writing())&&scope!==null)return;
 clearExitPrompt();
 preparing?.abort();preparing=null;
 afterSetup=null;stopInspection();
 scanView.close();scanner.close();chat.resetView();multi.clear();reread.clear();photos.clear();tickets.clear();studio.close();planner.clear();fittings.reset();tools.clear();advice.cancel();friends.clearPreview();
 pendingSource=null;pendingPic='';originalPic='';incoming=null;importFile=null;download=null;currentSheet='';
 dialog.close();dialog.innerHTML='';dialog.removeAttribute('aria-labelledby');dialog.removeAttribute('aria-describedby');
 document.body.classList.remove('modal');
 if(pendingEvening)queueMicrotask(openPendingEvening);
 if(lastDay!==day())queueMicrotask(resumeDay);
}
function sheet(title,content,kind=''){
 clearExitPrompt();stopInspection();
 currentSheet=kind;delete dialog.dataset.error;
 dialog.removeAttribute('aria-labelledby');dialog.removeAttribute('aria-describedby');
 dialog.setAttribute('aria-labelledby','sheetTitle');
 dialog.innerHTML=`<div class="grip"></div><div class="sheetHead"><h2 id="sheetTitle">${e(title)}</h2>${round('close','Fermer','x')}</div><div class="sheetBody">${content}</div><div role="status" class="msg"></div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;document.body.classList.add('modal');
}
function clearExitPrompt(){
 const prompt=document.getElementById('exit-prompt');if(prompt){prompt.close();prompt.remove()}
}
function dismissSheet(){
 if(!dialog.open||document.getElementById('exit-prompt'))return;
 if(currentSheet==='journal-picker')return entries.action('jr-back');
 const form=currentSheet==='editor'?$('#editor'):currentSheet==='journal'?$('#jr-form'):null;
 if(!form||!(currentSheet==='journal'?entries.changed():form.dataset.dirty||pendingSource||pendingPic!==originalPic))return close();
 if(busy)return;
 // Only interrupt an implicit dismissal when the edit would be lost.
 const prompt=document.createElement('dialog');
 prompt.id='exit-prompt';prompt.setAttribute('aria-labelledby','exit-title');
 prompt.innerHTML=`<div class="grip"></div><div class="sheetHead"><h2 id="exit-title">Garder les modifications ?</h2></div>
  <div class="sheetBody"><button class="primary" type="button" value="save">Enregistrer</button>
   <button class="row" type="button" value="resume">Continuer à modifier</button>
   <button class="danger" type="button" value="discard">Quitter sans enregistrer</button></div>`;
 prompt.addEventListener('cancel',ev=>{ev.preventDefault();clearExitPrompt()});
 prompt.addEventListener('click',ev=>{
  if(ev.target===prompt&&ev.clientY<prompt.getBoundingClientRect().top)return clearExitPrompt();
  const choice=ev.target.closest('button')?.value;if(!choice||busy)return;
  clearExitPrompt();
  if(!form.isConnected||!dialog.open)return;
  if(choice==='discard')close();
  if(choice==='save'){
   if(form.querySelector('[type="submit"]:disabled'))return;
   form.requestSubmit();
  }
 });
 if(form.querySelector('[type="submit"]:disabled'))prompt.querySelector('[value=save]').hidden=true;
 document.body.append(prompt);prompt.showModal();
}
dialog.addEventListener('cancel',ev=>{ev.preventDefault();dismissSheet()});
dialog.addEventListener('click',ev=>{if(ev.target===dialog&&ev.clientY<dialog.getBoundingClientRect().top)dismissSheet()});
function report(err){
 if(dialog.open)dialog.dataset.error=err?.name||'Error';
 const message=err?.name==='QuotaExceededError'?'Espace insuffisant. Exporte ton dressing avant de continuer.':err?.name==='Error'&&err?.message?err.message:'Impossible de terminer. Réessaie dans un instant.';
 if(dialog.open&&dialog.querySelector('.msg'))dialog.querySelector('.msg').textContent=message;
 else notify(message);
}
function styleContext(target=date){
 const c=occasion(s,target);
 const history=hist(),today=day(),common={history,today,trouserLimit:s.trouserLimit,routine:s.routine};
 const record=history.find(h=>h.date===target);
 // The unconfirmed suggestion is only a preference. Never write it to history.
 if(target===shift(today,1)&&!fake()&&!history.some(h=>h.date===today)){
  const now=occasion(s,today);
  const prior=composeLook(active(),{...common,date:today,temp:now.temp,min:now.min,rain:!!now.rain,event:now.event||'',mood:now.mood||'',variant:0});
  // A missing umbrella is an equipment reminder. The clothes can still
  // influence tomorrow's rotation without recording a wear.
  if(prior.missing.every(item=>item==='Parapluie'))common.preview=prior.ids;
 }
 return {...common,date:target,temp:c.temp,min:c.min,rain:!!c.rain,event:c.event??record?.event??'',mood:c.mood??record?.mood??'',variant:target===date?variant:0};
}
function plan(keep=[]){
 return {...composeLook(items(),{...styleContext(),keep}),automatic:true};
}
function withLayers(ids,reason,complete=true,removed=''){
 const retained=ids.map(find).filter(i=>i&&!items().includes(i)).map(i=>({...i,archived:true}));
 const draft=layerDraft([...items(),...retained].filter(i=>i.id!==removed),styleContext(),ids,complete);
 return {...draft,reason:draft.reason||reason};
}
function changeDay(d,keepQuestion=false){
 if(!keepQuestion)question=null;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||shift(d,0)!==d)return;
 date=d;editing='';variant=0;look=null;
 const rec=hist().find(h=>h.date===date);
 if(rec){
  editing=rec.id;
  const ids=rec.ids.filter(id=>find(id)),reason=rec.mood||'Ta tenue enregistrée.';
  // A saved outfit, including a planned one, owns its exact selection.
  // Re-opening it must never silently change a layer and request a new try-on.
  look={ids,reason,missing:[],manualIDs:rec.manualIDs||[],custom:!!rec.custom};
 }
}
function reminderDate(value){
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&shift(value,0)===value?value:shift(day(),1);
}
function openPendingEvening(){
 // Un formulaire en cours et le premier démarrage ont priorité sur le rappel.
 if(!pendingEvening||!s||!readyView()||busy||dialog.open)return;
 const target=pendingEvening;
 pendingEvening='';
 const url=new URL(location.href);
 if(url.searchParams.get('day')==='tomorrow'){
  url.searchParams.delete('day');url.searchParams.delete('targetDay');
  history.replaceState(history.state,'',url);
 }
 revealEvening(target);
}
function revealEvening(target){
 if(target!==date||!look)changeDay(target);
 navigate('home');
 const pieces=look.ids.map(find).filter(Boolean);
 if(!pieces.length)return;
 const title=date===day()?'Aujourd’hui':date===shift(day(),1)?'Demain':'Ta tenue';
 const model=outfitImage(look.ids);
 const caption=look.missing.includes('Haut')?'À compléter':look.adjusted?'À valider':editing?'Tenue prévue':fake()?'Exemple':'Ta sélection';
 currentSheet='evening';
 dialog.setAttribute('aria-labelledby','evening-title');
 dialog.setAttribute('aria-describedby','evening-tip');
 dialog.innerHTML=`<section class="evening">
  <div class="eveningHead"><span>${caption}</span>${round('close','Fermer','x')}</div>
  <div class="eveningDate"><h2 id="evening-title" tabindex="-1" autofocus>${title}</h2><p>${e(label(date))}</p></div>
  <div class="spotlight">${model?outfitPhoto(model,'evening-look'):flat(look.ids)}</div>
  <div class="eveningNote"><div>${ic('spark')}Le conseil du styliste</div>
  <p id="evening-tip">${e(outfitTip(pieces,styleContext()))}</p></div>
  ${primary('close','Voir ma tenue','next')}
 </section>`;
 dialog.showModal();dialog.scrollTop=0;document.body.classList.add('modal');
}
function stage(){
 if(needsChoice)return 'signup';
 if(s.onboarded)return '';
 if(!account.email&&!s.localMode)return 'signup';
 if(s.touring&&s.items.length>=3)return 'tour';
 return choseAssistant(s)?'collection':'assistant';
}
function readyView(){return !stage()}
let assistantCheck=0,assistantRetry;
const assistantDrafts=new WeakMap();
function refreshVisibleAssistant(){
 clearTimeout(assistantRetry);
 const box=visibleSetup();
 if(!document.hidden&&navigator.onLine&&scope&&box)void checkAssistant(box,true,true);
}
async function checkAssistant(box,force=true,quiet=false){
 const user=scope;
 if(!box?.isConnected||user===null||preparing)return;
 let draft=assistantDrafts.get(box);
 if(!draft||draft.user!==user){
  draft={user,delay:12000};
  assistantDrafts.set(box,draft);
 }
 if(quiet&&draft.checking)return;
 clearTimeout(assistantRetry);
 if(user&&!quiet)chat.panel(force);
 const ticket=++assistantCheck,body=box.querySelector('.aiBody');
 draft.checking=ticket;
 const current=()=>ticket===assistantCheck&&box.isConnected&&user===scope&&user===(account.id||'')&&!preparing;
 const request=availability(force);
 const installed=s?.assistantMode==='vision'?await recognitionInstalled():false;
 if(!current())return;
 const display=status=>{
  const expanded=[...body.querySelectorAll('details[open]')].map(x=>x.className);
  const focused=body.contains(document.activeElement)?document.activeElement.dataset.a:null;
  const markup=assistantPanel({status,btn,primary,mode:s.assistantMode,automatic:s.autoIdentify===true,autoFitting:s.autoFitting===true,inline:app.contains(box),count:s.items.length,installed});
  if(draft.markup===markup&&body.querySelector('.aiState'))return;
  // An interruption must not silently discard changes made before Save.
  const fields=['[data-automatic]','[data-auto-fit]'];
  for(const field of fields){
   const toggle=body.querySelector(field);
   if(toggle)draft[field]=toggle.checked;
  }
  body.innerHTML=markup;draft.markup=markup;
  for(const field of fields){
   const toggle=body.querySelector(field);
   if(toggle&&field in draft)toggle.checked=draft[field];
  }
  for(const details of body.querySelectorAll('details'))if(expanded.includes(details.className))details.open=true;
  if(focused)[...body.querySelectorAll('button[data-a]')].find(x=>x.dataset.a===focused)?.focus({preventScroll:true});
 };
 if(!body.querySelector('.aiState')&&user&&navigator.onLine)
  display({code:'checking',analysis:'Vérification…',summary:'Vérification des droits en cours.'});
 const info=await request;
 if(draft.checking===ticket)draft.checking=0;
 if(!current())return;
 const status=assistantStatus({signed:!!user,online:navigator.onLine,info});
 display(status);
 // Only recheck a visible, unavailable panel. No prompt, file or chat action
 // is replayed. The timer is stopped on hide and backs off while unavailable.
 if(user&&!document.hidden&&navigator.onLine&&['absent','provider','account','unknown','limit'].includes(status.code)){
  if(draft.previous!==status.code)draft.delay=12000;
  draft.previous=status.code;
  const wait=status.code==='limit'?60000:draft.delay;
  assistantRetry=setTimeout(()=>{if(current()&&visibleSetup()===box)refreshVisibleAssistant()},wait);
  draft.delay=Math.min(60000,wait*2);
 }else draft.delay=12000;
 return status;
}
function setupAssistant(next=null){
 afterSetup=next;
 sheet('Mon IA',assistantFrame(false)+`<div class="adv" data-site-tools>${browserTools.panel()}</div>`,'assistant');
 checkAssistant(dialog.querySelector('[data-assistant]'));
}
function visibleSetup(){
 return (dialog.open?dialog:app).querySelector('[data-assistant]');
}
async function prepareLocal(){
 const box=visibleSetup(),user=scope,initial=s;
 if(preparing||!box||user===null)return;
 const job=preparing=new AbortController(),body=box.querySelector('.aiBody');
 const valid=()=>box.isConnected&&user===scope&&user===(account.id||'')&&initial===s&&preparing===job;
 body.innerHTML=`<div class="localChoice aiProgress"><h2>Préparation de l’IA</h2>
 <p role="status">Chargement sur ton appareil…</p><progress value="0" max="100" aria-label="Préparation du moteur"></progress>
 ${btn('assistantCancel','Annuler la préparation','Annuler','link')}</div>`;
 try{
  await waitForInstallation(job.signal);
  if(!valid()||job.signal.aborted)return;
  await startVision(null,job.signal,percent=>{
   if(valid()){
    body.querySelector('progress').value=percent;
    body.querySelector('p').textContent=percent>=95?'Essai du moteur sur cet appareil…':'Chargement · '+percent+' %';
   }
  });
  if(!valid()||job.signal.aborted)return;
  if(!await recognitionInstalled())throw Error('Le moteur fonctionne, mais son installation hors ligne est incomplète. Vérifie ton espace de stockage puis réessaie.');
  if(!valid()||job.signal.aborted)return;
  body.querySelector('progress').value=100;
  await chooseAssistant('vision');
 }catch(err){
  if(!valid())return;
  preparing=null;
  await checkAssistant(box,false);
  if(box.isConnected&&err.name!=='AbortError'){
   const p=document.createElement('p');p.setAttribute('role','alert');p.className='aiSummary';
   p.textContent=err.message||'Préparation interrompue. Réessaie.';
   body.prepend(p);
  }
 }finally{if(preparing===job)preparing=null}
}
async function chooseAssistant(mode){
 const box=visibleSetup(),user=scope,initial=s;
 if(!box||!s||user===null)return;
 const autoFitting=mode==='studio'&&(box.querySelector('[data-auto-fit]')?.checked??s.autoFitting===true);
 const autoIdentify=mode==='vision'||mode==='studio'&&box.querySelector('[data-automatic]')?.checked===true;
 if(mode==='studio'){
   const check=await checkAssistant(box);
   if(check?.code!=='ready'||autoIdentify&&!check.text)return;
 }
 if(!box.isConnected||user!==scope||user!==(account.id||'')||initial!==s)return;
 const go=afterSetup,next={...s,assistantMode:mode,autoIdentify,autoFitting,backgroundScan:mode==='studio'&&capabilities()?.background===true};
 await persist(next);
 if(user!==scope||user!==(account.id||'')||initial!==s)return;
 s=next;scans.wake();resumeStudio();
 if(!box.isConnected)return;
 close();render();window.scrollTo(0,0);
 if(go)return go();
 if(mode==='vision')notify('Identification locale activée.');
 else if(s.onboarded)notify(mode==='studio'?'Préférences enregistrées.':'Mode local sélectionné.');
}
function adviceContext(target=date){
 return target===date?styleContext():{...occasion(s,target),...styleContext(target)};
}

const browserTools=siteTools({get:()=>s,identity:()=>scope,context:adviceContext,notify,
 available:()=>!!s&&scope!==null&&scope===(account.id||'')&&readyView()&&!fake(),
 free:read=>!busy&&(read||!dialog.open),
 review:(...args)=>advice.review(...args),fit:ids=>fittings.start(ids)
});
const chat=chatLink({get:()=>s,scope:()=>scope,context:adviceContext,ready:readyView,when,
 sheet,btn,row,primary,pic,setup:setupAssistant,notify,openDraft:openChatDraft});
const advice=advisors({sheet,btn,primary,row,pic,get:()=>s,accountView,when,
 context:adviceContext,
 preview(result){
  changeDay(result.date);
  const manual=['match','record'].includes(result.action);
  look={ids:result.ids.slice(),manualIDs:manual?result.ids.slice():(result.manualIDs||[]).filter(id=>result.ids.includes(id)),reason:result.answer||'Ta sélection à vérifier.',custom:manual,missing:result.missing||[]};
  navigate('home');
 }
});
const fittings=fitting({get:()=>s,find,sheet,btn,row,primary,notify,edit,
 preview(ids){
  const earlier=look;
  const previous=hist().find(v=>v.date===date);
  look={ids,manualIDs:ids.filter(id=>!previous?.ids.includes(id)||previous?.manualIDs?.includes(id)),
   custom:true,missing:[],reason:'Ton essayage. Valide pour le garder dans le journal.'};
  navigate('home');
  if(earlier&&!same(earlier.ids,ids)){
   undoChoice={previous:earlier,current:look};notify('Essayage repris.','', 'undoChoice');
  }
 },
 async update(changes,assets=new Map()){
  const before=scope,next={...s,...changes};
  await persist(next,[],assets);
  if(before!==scope)throw Error('Compte déconnecté.');
  s=next;
  // The sheet lives outside the page. Replace the underlying card too so
  // that the previous thumbnail cannot survive closing a manual review.
  if(tab==='home'||tab==='journal'){
   const y=scrollY;render();if(y)window.scrollTo(0,y);
  }
 }});
let writingFit=null;
const fittingQueue=autoFitting({
 get:()=>s,current:()=>s&&tab==='home'&&readyView()&&!fake()?(look?.ids||[]):[],
 busy:()=>busy||!!document.querySelector('dialog[open]')||!!writingPhotos||!!photoTask||!!pendingWeather||scans.active(),
 notify,onChange(){
  if(!s||!readyView()||!['home','journal'].includes(tab))return;
  if(dialog.open){dialog.addEventListener('close',()=>{if(s&&readyView()&&!dialog.open)render()},{once:true});return}
  const y=scrollY;render();if(y)window.scrollTo(0,y);
 },
 async save(before,{renders,assets}){
  await saveQueue;
  // An image can finish in the middle of a quick save. Give the edit priority
  // so the queue can rebase on the latest view instead of losing the result.
  for(let i=0;i<60&&s===before&&(busy||writingPhotos||pendingWeather);i++)await new Promise(r=>setTimeout(r,150));
  const valid=()=>s===before&&scope===account.id&&!writingPhotos&&!pendingWeather&&!busy;
  if(!valid())return false;
  const next={...s,renders};
  try{
   await (writingFit=persist(next,[],assets,{validate:valid}));
   if(s!==before||account.id!==scope)return false;
   s=next;return true;
  }finally{writingFit=null}
 }
});
async function addPieces(batch,assets=new Map(),unlock=null,changes=new Map()){
 const before=scope,prior=s,next={...s,started:true,items:[...batch,...s.items.map(i=>changes.get(i.id)||i)]};
 if(next.items.length>5000)throw Error('Vérifie la taille de la collection.');
 await persist(next,batch,assets);
 unlock?.();
 if(before!==scope||s!==prior)return;
 s=next;filter=tabFilter='';variant=0;if(!editing)look=null;
 retainStorage().catch(()=>{});navigate('dressing');
 const message=batch.length===1?'Nouvelle pièce ajoutée !':batch.length+' pièces ajoutées !';
 const linked=changes.size===1?'Une fiche complétée':changes.size+' fiches complétées';
 notify(changes.size?linked+(batch.length?' · '+message:'.'):message);
}
const tickets=ticketImport({get:()=>s,sheet,row,save:addPieces});
const photos=batchPhotos({get:()=>s,sheet,btn,pic,commit:addPieces});
const reread=readCloset({get:()=>s,btn,sheet,pic,commit:async(prior,{items,updated},unlock)=>{
 const owner=scope,next={...prior,items};
 await persist(next);
 unlock();
 if(owner!==scope||s!==prior)return;
 browserTools.clear();s=next;
 close();render();
 notify(updated.length===1?'Une fiche complétée.':updated.length+' fiches complétées.');
}});
const studio=retouch({notify});
const tools=pieceTools({btn,comparePhoto:(editor,proposal)=>photos.start(editor,proposal),mode:()=>s?.assistantMode,items,find,edit,retouch:studio,source:()=>pendingSource,show:showPhoto});
const reminder=reminders({sheet,btn,row,primary,standalone,account,rpc,accountView,notify});
const friends=community({sheet,close,btn,row,primary,notify,find,redraw:render,navigate,get:()=>s,accountView,
 activeTab:()=>tab==='friends'&&!!s?.onboarded,
 async setSocial(social,options,privateDate){
   const history=privateDate?s.history.map(rec=>rec.date===privateDate?{...rec,private:true}:rec):s.history;
   const next={...s,history,social};
   await persist(next,[],new Map(),options);s=next;
 },
 context:()=>{
  const c=occasion(s,day());
  return {...c,date:day(),today:day(),history:s.history,trouserLimit:s.trouserLimit,routine:s.routine};
 },
 preview(value){changeDay(day());look=value;editing='';navigate('home')}
});
// One card following confirmation, cleared on navigation. A response is a
// separate local edit and must never enqueue a second publication.
let question=null;
function detailCard(){
 const detail=currentDetail(s,question);
 if(!detail)return '';
 const {item,prompt}=detail;
 const subtitle=[item.name,item.brand].filter(Boolean).join(' · ');
 return `<div class="detailAsk" aria-live="polite">
  ${btn('detail-open',prompt+' '+subtitle,`<span class="smallArt">${pic(item)}</span><span>${e(prompt)}<small>${e(subtitle)}</small></span>${ic('next')}`,'askMain')}
  ${round('detail-skip','Passer cette question','x')}</div>`;
}
function detailOpen(){
 const detail=currentDetail(s,question);
 if(!detail)return detailSkip();
 const {item,prompt,limit,options}=detail;
 sheet(prompt,`<form id="quickDetail">
 <div class="detailPiece"><span class="smallArt">${pic(item)}</span><span>${e(item.name)}<small>${e([item.brand,item.color,item.size].filter(Boolean).join(' · '))}</small></span></div>
 <label>${e(({brand:'Marque',size:item.category==='shoes'?'Pointure':'Taille',fit:'Coupe',material:'Matière'})[question.key])}
 <input name="fact" maxlength="${limit}" autocomplete="off" required></label>
 ${options.length?`<div class="chips">${options.map(value=>btn('detail-value',value,e(value),'chip',value)).join('')}</div>`:''}
 <p class="fine">Ta tenue est déjà enregistrée. Ce détail reste sur ta fiche privée.</p>
 <button class="primary" type="submit">Compléter la fiche</button>
 ${btn('detail-skip','Passer pour aujourd’hui','Passer pour aujourd’hui','link')}</form>`,'quickDetail');
}
function detailSkip(){
 question=null;
 if(currentSheet==='quickDetail')close();
 render();
}
async function detailSave(form,value){
 const owner=scope,prior=s;
 const next=withDetail(s,question,value);
 await persist(next);
 if(owner!==scope||s!==prior)return;
 browserTools.clear();s=next;question=null;
 if(form.isConnected)close();
 render();notify('Fiche complétée.');
}
async function saveEntry(next,entry,old,box){
 const owner=scope,prior=s;
 const offer=!fake()&&dailyDetail(next,entry,old);
 if(offer)next.detailPreference=offer.preference;
 if(old&&!fake()&&(!same(old.ids,entry.ids)||old.worn!==entry.worn||old.date!==entry.date||old.mood!==entry.mood||old.event!==entry.event)){
  next.revisions=[{...old,id:uid(),private:true},...(next.revisions||[])];
 }
 friends.choose(entry,box);
 const options=friends.options(entry,old);
 const updated={...next,social:friends.preferences()};
 await persist(updated,[],new Map(),options);
 if(owner!==scope||prior!==s)throw Error('Le dressing ouvert a changé. Vérifie ton journal.');
 s=updated;question=offer?.question||null;
 friends.committed();
 return options.enqueue.length>0;
}
const entries=journalEditor({sheet,btn,row,pic,gallery,records:hist,items,find,friends,versions:d=>(s.revisions||[]).filter(h=>h.date===d),
 async save(entry,old){
  entry=journalSelection(old,entry,{...occasion(s,entry.date),routine:s.routine});
  const key=fake()?'demoHistory':'history';
  const records=old?hist().map(x=>x.id===old.id?entry:x):[entry,...hist()];
  const contexts={...s.contexts,[entry.date]:{...s.contexts[entry.date],event:entry.event,mood:entry.mood}};
  if(old&&old.date!==entry.date&&contexts[old.date]&&!records.some(h=>h.date===old.date)){
    const c=contexts[old.date];
    if(old.mood===c.mood&&old.event===c.event)contexts[old.date]={...c,event:'',mood:''};
  }
  const next={...s,[key]:records,contexts};
  const queued=await saveEntry(next,entry,old,$('#jr-form [name=sendLook]'));
  if(date===old?.date||date===entry.date)changeDay(date,true);
  journal='history';navigate('journal',true);
  notify(queued&&!navigator.onLine?'Enregistrée. Partage à la reconnexion.':old?'Tenue modifiée.':'Tenue ajoutée au journal.');
 }
});
function showPhoto(image){
 pendingPic=image;
 const preview=$('#preview');
 if(!preview)return;
 const img=document.createElement('img');img.alt='Photo de la pièce';img.src=image;
 preview.replaceChildren(img);
 $('#editor .editTools').hidden=!image;
 $('#editor [data-a=undoPhoto]').hidden=image===originalPic;
}
function render(){
 theme();
 const step=stage();
 if(step){
  app.innerHTML=welcome({state:s,step,account,tabs,pic,btn,primary,standalone});
  if(step==='assistant')checkAssistant(app.querySelector('[data-assistant]'));
  return;
 }
 const content=tab==='home'?home():tab==='dressing'?wardrobe():tab==='journal'?diary():tab==='friends'?friends.page():profile();
 if(pendingEvening)queueMicrotask(openPendingEvening);
 app.innerHTML=`<div class="shell page"><div class="view">${content}</div></div><nav aria-label="Navigation"><div>${Object.entries(tabs).map(([id,[icon,name]])=>btn('tab',name,ic(icon)+'<span>'+name+'</span>','navItem '+(id===tab?'active':''),id)).join('')}</div></nav>`;
 app.querySelector('nav .navItem.active')?.setAttribute('aria-current','page');
 friends.afterRender();fittingQueue.schedule();
}
function navigate(to,keepQuestion=false){if(!keepQuestion)question=null;if(!Object.hasOwn(tabs,to))to='home';close();status.classList.remove('show');tab=to;render();window.scrollTo(0,0)}
function flat(ids,small=false,side=false){
 const list=ids.map(find).filter(Boolean);
 const layered=!small&&!side&&list.some(i=>outfitSlot(i)==='knit');
 const {kind,columns,rows,parts}=composition(list,small);
 const longSide=side&&list.length%2===1&&list.length>2;
 const tall=longSide&&(parts.find(p=>p.slot==='bottom'||p.slot==='dress')||parts.at(-1));
 const style=`--cols:${side&&list.length>1?2:columns};--rows:${side?Math.ceil(list.length/2):rows}`;
 return `<div class="arrange composition ${small?'mini':side?'beside':kind}" style="${style}">${parts.map(part=>{
  const {item,slot}=part;
  const art=`<span class="art" aria-hidden="true">${pic(item)}</span>`;
  const name=layered?underlayerName(item):'';
  const badge=name?`<span class="baseName" aria-hidden="true">${name}</span>`:'';
  const area=side?part===tall?'span 2 / auto':'auto':part.area||'auto';
  return small?`<span class="part">${art}</span>`:`<button type="button" aria-label="${e(pieceName(item))}" data-id="${e(item.id)}" data-a="piece" class="part piece-${e(slot)}" style="grid-area:${area}">${art}${badge}</button>`;
 }).join('')}</div>`;
}
function outfitImage(ids){return previewFor(s,ids.map(find))}
function outfitPhoto(view,style=''){
 return `<img class="outfit-photo${style?' '+style:''}" data-asset="${e(coverFrame(view).hash)}" alt="Ma tenue en pied">`;
}
function home(){
 // A wardrobe refresh may invalidate the draft without changing history.
 if(!look&&hist().some(r=>r.date===date))changeDay(date,true);
 look??=plan();
 const c=ctx(),ids=look.ids,liked=likes().some(l=>same(l.ids,ids));
 const rec=hist().find(r=>r.id===editing);
 const chosen=ids.map(find).filter(Boolean),rendered=outfitImage(ids),fittingNow=!rendered&&fittingQueue.pending(ids);
 const saved=rec&&(rec.worn!==false||date>day())&&same(rec.ids,ids)&&(rec.mood||'')===(c.mood??rec.mood??'')&&(rec.event||'')===(c.event??rec.event??'');
 const relative=date===day()||date===shift(day(),1);
 const fullDate=label(date);
 const heading=relative?when(date):fullDate.split(' ')[0];
 const subtitle=relative?fullDate:fullDate.slice(heading.length+1)+' '+date.slice(0,4);
 const datebar=`<div class="datebar">${round('prev','Jour précédent','prev')}${btn('date','Choisir le jour',`<span class="kicker">${e(subtitle)}</span><h1>${e(heading)}</h1>`,'date')}${round('next','Jour suivant','next')}${btn('weather','Météo',ic(c.rain?'cloud':'sun')+(c.temp!=null?e(c.temp)+'°':'Météo'),'weather')}</div>`;
 if(!ids.length&&items().length)return datebar+`<section class="empty hero">${ic('shirt')}<h2>À toi de composer</h2><p>Les conseils du jour sont épuisés. Toutes tes pièces restent disponibles.</p>${primary('more','Choisir dans mon dressing','closet')}${row('ai','Décrire ma tenue','spark')}${row('context','Modifier mon envie','edit')}${row('rotation','Rotation du dressing','repeat')}${row('studioDressing','Voir mon dressing','closet')}</section>`;
 if(!ids.length)return datebar+`<section class="empty hero">${ic('shirt')}<h2>Ta première pièce</h2><p>Photographie un vêtement ou importe ton dressing.</p>${primary('add','Ajouter une pièce','plus')}${row('import','Importer mon dressing','upload')}</section>`;
 return datebar+`<section class="board">
 <div class="boardTop">${fake()?btn('import','Importer mon dressing',ic('upload')+'Importer mon dressing','sample'):fittingNow?'<span role="status" class="sample fitting-progress">Essayage en cours…</span>':btn('fitting',rendered?'Voir l’essayage':'Essayer la tenue',(rendered?.frames.length>1?ic('repeat')+rendered.frames.length+' vues':ic('shirt')+(rendered?'Essayage':'Essayer')),'sample')}
 ${btn('ai','Mon styliste',ic('spark')+'<span>Styliste</span>','aiEntry')}${btn('bookmark',liked?'Retirer des favoris':'Garder la tenue',ic('bookmark',liked),'circle')}</div>
 ${rendered?`<div class="dressed">${btn('fitting','Agrandir l’essayage',outfitPhoto(rendered),'look-photo')}${flat(ids,false,true)}</div>`:flat(ids)}
 <div class="boardBottom">${btn('context','Mon envie et mon programme',ic('chat')+'<span>'+e(c.mood||c.event||'Une envie ?')+'</span>','mood')}
 ${btn('details',fake()?'Voir la tenue exemple':'Modifier la tenue',fake()?'Exemple':ic('edit')+'Modifier','quiet')}</div>
 </section>
 ${!saved?friends.check({date,private:rec?.private}):''}
 <div class="decide">${btn('other','Autre tenue',ic('repeat'),'another')}${primary(saved?'details':'confirm',saved?(date>day()?'Tenue prévue':'Tenue validée'):rec?.worn===false&&date<=day()?'Je l’ai portée':editing?'Enregistrer les changements':date>day()?'Prévoir cette tenue':'Valider ma tenue','check')}</div>
 ${(saved&&detailCard())||`<button class="explain" data-a="details"><span>${e(saved?outfitTip(chosen,styleContext()):look.reason||'Une sélection à personnaliser.')}</span>${ic('next')}</button>`}
 ${look.missing?.length?btn('more','Compléter la tenue','À compléter · '+e(look.missing.join(', ')),'link'):''}`;
}
function gallery(list,mode='edit'){
 return `<div class="gallery">${list.map(i=>btn(mode,pieceName(i),`<span class="thumb">${pic(i)}${i.favorite?ic('bookmark',true):''}</span><strong>${e(i.name)}</strong><small>${e([i.brand,i.color].filter(Boolean).join(' · ')||categories[i.category])}</small>`,'tile '+(i.available===false?'off':''),i.id)).join('')}</div>`;
}
const noMatch='<p class="muted center" role="status">Aucune pièce trouvée.</p>';
function subset(){
 const matches=matchesPiece(filter);
 return items().filter(i=>(!tabFilter||i.category===tabFilter||tabFilter==='star'&&i.favorite||tabFilter==='review'&&!!i.proposal||tabFilter==='noPhoto'&&!i.imageHash)&&matches(i));
}
const multi=organize({get:()=>scope===null||fake()?null:s,chosen:subset,show:sheet,btn,pic,
 async save(next,message,undo){
  const state=s,owner=scope;
  browserTools.clear();
  await persist(next);
  if(s!==state||scope!==owner)return false;
  s=next;look=null;editing='';undoChoice=null;
  close();render();notify(message,'',undo?'multi-undo':'restore');return true;
 }});
function wardrobe(){
 const shown=subset();
 return `<div class="heading"><h1>Dressing</h1><span>${items().length} pièces</span>${!fake()&&shown.length?round('multi-open','Sélectionner des pièces','multiple'):''}${round('add','Ajouter une pièce','plus')}</div>${fake()?row('import','Importer mon dressing','upload','Tu explores la collection d’essai.'):''}
 <div id="scan-entry">${scanEntry()}</div>
 <div class="search">${ic('search')}<input type="search" id="search" placeholder="Nom, couleur, marque…" aria-label="Rechercher" value="${e(filter)}"></div>
 <div class="chips">${[['','Tout'],['star','Favoris'],...(items().some(i=>i.proposal)?[['review','À vérifier']]:[]),...(items().some(i=>!i.imageHash)?[['noPhoto','Sans photo']]:[]),...Object.entries(categories)].map(([k,v])=>tag(k,v,tabFilter)).join('')}</div>
 <div id="cards">${items().length?(shown.length?gallery(shown):noMatch):primary('add','Ajouter ma première pièce','photo')}</div>`;
}
function recordCard(x){
 const history=journal==='history',rendered=outfitImage(x.ids),working=!rendered&&fittingQueue.pending(x.ids);
 const title=label(x.date),detail=journal==='likes'?'Favori':x.date>day()?'Prévue':x.worn===false?'À confirmer':'Portée';
 const info=`<span><small>${detail}${fake()?' · Exemple':''}</small><strong>${e(title)}</strong>${e(x.event||x.mood||x.ids.length+' pièces')}</span>`;
 const link=btn('record',(history?'Modifier la tenue du ':'Reprendre la tenue du ')+title,info+(history?'<span class="jr-edit">'+ic('edit')+'Modifier</span>':ic('next')),'jr-body',x.id);
 const image=rendered?outfitPhoto(rendered):flat(x.ids,true);
 const preview=fake()?image:btn('recordFit',(rendered?'Agrandir l’essayage du ':'Essayer la tenue du ')+title,image+(rendered?'':`<small>${working?'En cours…':'Essayer'}</small>`),'jr-photo',x.id);
 return `<div class="record jr-card">${preview}${link}</div>`;
}
function diary(){
 const list=(journal==='history'?hist():likes()).slice().sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="heading"><h1>Journal</h1>${btn('adv-log','Décrire ma tenue',ic('spark')+'Décrire','quiet')}${round('jr-new','Ajouter une tenue','plus')}</div><div class="chips wear-tabs">${tag('history','Mes tenues',journal,'journal')}${tag('likes','Enregistrées',journal,'journal')}${tag('stats','Stats',journal,'journal')}</div>
 ${journal==='history'?detailCard():''}
 ${journal==='stats'?wearDashboard(items(),hist(),pic):list.length?list.map(recordCard)
.join(''):`<section class="empty">${ic(journal==='likes'?'bookmark':'journal')}<h2>${journal==='likes'?'Garde tes idées':'Ton journal commence ici'}</h2><p>${journal==='likes'?'Touche le marque-page sur une tenue pour la retrouver.':'Valide une tenue pour la retrouver et la modifier ici.'}</p>${primary('today','Voir ma tenue')}</section>`}`;
}
function profile(){
 return `<h1>Moi</h1>
 <div class="group">${row('avatar','Ma silhouette','me',s.avatar?'Avatar et essayages':'Choisir mes photos')}${row('ai','Mon styliste','spark','Composer, noter, faire le bilan')}${row('assistant','Mon IA','chat',capabilities()?.personal?(capabilities().ready?'Studio personnel':'Studio hors ligne'):s.assistantMode==='vision'&&s.autoIdentify?'Identification locale active':'Sur cet appareil et en ligne')}${row('plan','Mon planning','journal','Semaine et calendrier')}${row('rotation','Rotation du dressing','repeat')}${row('push','Notifications','bell','Ma tenue du lendemain')}${row('account',account.email||'Mon compte','me',account.email?'Connecté':'Se connecter')}${!standalone?row('install','Installer sur cet appareil','down'):''}${row('share','Partager OPA!','share')}${row('replay','Revoir la visite','info')}</div>
 <h3>Mon dressing</h3><div class="group">${row('import','Importer une sauvegarde','upload',fake()?'Mode découverte':s.items.length+' pièces sur cet appareil')}${row('export','Exporter mon dressing','down')}${row('storageInfo','Stockage local','info')}${row('bin','Corbeille','trash',s.trash.length+' pièces')}</div>
 <h3>Apparence</h3><div class="chips">${Object.entries({system:'Auto',light:'Clair',dark:'Sombre'}).map(([k,t])=>tag(k,t,s.theme,'theme')).join('')}</div>
 <p class="fine">Garde une sauvegarde avant de changer d’appareil.</p>
 <p class="fine">Météo par <a href="https://open-meteo.com/" rel="noopener" target="_blank">Open-Meteo</a> · OPA! 2.0<br><a href="/reader/film-components.txt" target="_blank" rel="noopener">Lecteur FFmpeg · LGPL 2.1+</a></p>`;
}
function showDetails(){
 const list=look.ids.map(find).filter(Boolean);
 sheet('Ma tenue',`<p>${e(look.reason)}</p>${list.map(i=>btn('piece',i.name,`<span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.size,i.color].filter(Boolean).join(' · '))}</small></span>`+ic('swap'),'row',i.id)).join('')}${row('more','Ajouter à la tenue','plus')}${row('fitting','Essayer la tenue','shirt')}${row('ai','Mon styliste','spark')}${editing&&same(list.map(i=>i.id),hist().find(r=>r.id===editing)?.ids||[])?friends.shareButton(hist().find(r=>r.id===editing)):''}${friends.check({date,private:hist().find(r=>r.id===editing)?.private},'detail')}${primary('confirm',editing?'Enregistrer les changements':'Valider cette tenue','check')}`);
}
const picker=createPicker({sheet,btn,row,pic,gallery,items,find,context:styleContext,current:()=>look});
function rotation(){
 const options=Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,(i+1)+' fois']));
 sheet('Rotation du dressing',`<form id="rotation">
   <p>Du lundi au dimanche, OPA! compte les tenues portées et prévues dans le journal. Une pièce compte une fois par jour.</p>
   ${select('Même pantalon par semaine','limit',options,String(trouserLimit(s.trouserLimit)))}
   <p>Un seul port par semaine pour chaque t-shirt ou chemise.</p>
   <label class="check detailToggle"><input type="checkbox" name="details" ${s.detailPreference?.enabled===false?'':'checked'}><span>Compléter mes fiches<small>Une question facultative après la validation, au plus une par jour.</small></span></label>
   <button class="primary">Enregistrer</button></form>`);
}
function ruleText({kind,value},lookup=find){
 switch(kind){
  case 'date':return 'Écarter le '+label(value)+' '+value.slice(0,4);
  case 'less':return 'Proposer moins souvent';
  case 'never':return 'Ne plus proposer';
  case 'style':return 'Éviter pour le style « '+styles[value]+' »';
  case 'season':return 'Éviter en '+seasons[value].toLowerCase();
  case 'rain':return 'Éviter sous la pluie';
  case 'hot':return 'Trop chaud dès '+value+' °C';
  case 'cold':return 'Trop léger à '+value+' °C ou moins';
  case 'pair':return 'Pas avec '+(lookup(value)?.name||'une ancienne pièce');
 }
}
function ruleEditor(item){
 const rules=readRules(item.wearRules);
 if(!rules.length)return '';
 return `<fieldset class="wearRules"><legend>Mes critères</legend><p class="fine">Décoche une règle pour la retirer à l’enregistrement.</p>${rules.map((r,n)=>`<label class="check"><input type="checkbox" name="keepRule" value="${n}" checked><span>${e(ruleText(r))}${r.note?'<small>'+e(r.note)+'</small>':''}</span></label>`).join('')}</fieldset>`;
}
function choicesFor(id){
 const c=contextForRule(styleContext());
 const options=[{kind:'date',value:date},{kind:'style',value:c.style},{kind:'season',value:c.season}];
 if(c.known)options.push({kind:'hot',value:Math.round(c.temp)},{kind:'cold',value:Math.round(c.low)});
 if(c.wet)options.push({kind:'rain',value:true});
 options.push({kind:'less',value:true},{kind:'never',value:true});
 for(const other of look.ids)if(other!==id&&find(other))options.push({kind:'pair',value:other});
 return options;
}
function dislike(id){
 const piece=find(id);
 if(fake()||!piece||!look?.ids.includes(id))return;
 const options=choicesFor(id);
 sheet('Pourquoi ?',`<form id="decline" data-id="${e(id)}">
  <div class="pieceIntro"><div>${pic(piece)}</div><b>${e(piece.name)}</b></div>
  ${select('Ma préférence','reason',Object.fromEntries(options.map((r,i)=>[i,r.kind==='date'?'Pas ce jour-là':ruleText(r)])),'0')}
  <label>Une précision pour la fiche (facultatif)<textarea name="note" maxlength="250" rows="2" placeholder="Ex. Trop léger pour le trajet à vélo"></textarea></label>
  <p class="fine">La règle choisie guidera les propositions. Tu peux la modifier depuis la fiche. Ton journal reste intact.</p>
  <button class="primary">Écarter et chercher une alternative</button>
 </form>`);
}
async function saveDislike(form,f){
 const id=form.dataset.id;
 if(fake()||!look?.ids.includes(id))return;
 const old=s.items.find(i=>i.id===id);
 const selected=choicesFor(id)[Number(f.reason)];
 if(!old||!selected)throw Error('Ouvre à nouveau cette pièce.');
 const rules=readRules(old.wearRules);
 const append=(rule,note='')=>{
   if(!rules.some(r=>r.kind===rule.kind&&r.value===rule.value&&(!note||r.note===note)))rules.push({...rule,note});
 };
 append(selected,f.note.trim());
 // “Less often” is a score adjustment on future days. The rejected piece
 // must still leave today's proposal, including when no alternative exists.
 if(selected.kind==='less')append({kind:'date',value:date});
 if(rules.length>256)throw Error('Retire d’abord un ancien critère sur la fiche.');
 const next={...s,items:s.items.map(i=>i.id===id?{...i,wearRules:rules}:i)};
 await persist(next);s=next;variant=0;
 const keep=look.ids.filter(k=>k!==id);
 look=plan(keep);close();render();
 notify('Critère ajouté à la fiche. Ton journal reste inchangé.');
}
const isAndroid=/Android/i.test(navigator.userAgent);
function install(){
 const ua=navigator.userAgent;
 const ios=/iPhone|iPad|iPod/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 const firefox=/Firefox\//.test(ua);
 const safari=/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/(Chrome|Chromium|Edg|OPR)\//.test(ua);
 const steps=ios?
   ['Dans Safari, touche <b>Partager</b> '+ic('share')+' dans le menu <b>…</b>.',
    'Choisis <b>Sur l’écran d’accueil</b>. Si besoin, touche <b>Plus</b> pour le trouver.',
    'Vérifie que <b>Ouvrir comme app web</b> est activé, puis touche <b>Ajouter</b>.']:
  isAndroid&&firefox?
   ['Ouvre le menu <b>⋮</b> de Firefox.','Sous <b>Plus</b>, choisis <b>Ajouter l’application à l’écran d’accueil</b>.','Confirme avec <b>Ajouter</b>.']:
  isAndroid?
   ['Ouvre le menu <b>⋮</b> de ton navigateur.','Choisis <b>Installer et créer un raccourci</b> ou <b>Ajouter à l’écran d’accueil</b>, puis <b>Installer</b>.']:
  safari?['Ouvre le menu <b>Fichier</b> dans Safari.','Choisis <b>Ajouter au Dock</b> et confirme.']:
  firefox?['Tu peux utiliser OPA! dans cet onglet.','Si le bouton d’installation apparaît dans la barre d’adresse, sélectionne-le et confirme.']:
   ['Clique sur l’icône d’installation dans la barre d’adresse. Dans Chrome, tu peux aussi ouvrir le menu <b>⋮</b>, puis <b>Caster, enregistrer et partager</b>.','Choisis l’installation de l’application et confirme.'];
 const more=deferred?primary('prompt','Installer OPA!','down'):'<ol>'+steps.map(v=>'<li>'+v+'</li>').join('')+'</ol>';
 const tip=s.items.length?'Sauvegarde ton dressing avant de changer de navigateur ou d’appareil.':'Ouvre OPA! depuis son icône avant d’importer ton dressing.';
 sheet('Installer OPA!',`<div class="iconLine"><img src="/touch.png" width="64" height="64" alt=""><p>Ton dressing à portée de main.</p></div>${more}
 <p class="fine">${tip} ${ios?'Les données de Safari et de l’app peuvent être séparées.':''}</p>
 ${s.items.length?row('export','Sauvegarder mon dressing','down'):''}${!deferred?primary('close','Compris'):''}`);
}
function importView(){
 if(!choseAssistant(s))return setupAssistant(importView);
 sheet('Mon dressing',`<p>Choisis ta sauvegarde <b>.opa</b> ou ton ancien fichier JSON. Tes photos restent sur cet appareil.</p>
 <label class="primary local-file">${ic('upload')} Choisir le fichier<input type="file" aria-label="Choisir le fichier" id="backup" ${isAndroid?'accept="application/octet-stream,application/json"':''}></label>

 ${s.assistantMode==='vision'?multiButton():''}${ticketButton()}${row('add','Ajouter des vêtements','photo','Depuis une photo ou une fiche') }${fake()&&readyView()?btn('empty','Commencer sans exemple','Commencer sans exemple','link'):''}`);
}
const privacy=privacyPanel({sheet,row,btn,primary,scope:()=>scope,finalize:async removed=>{
 pendingWeather?.abort();clearTimeout(dayTimer);
 friends.reset();
 await reminder.forgetReceipts();
 try{sessionStorage.setItem('opa-after-privacy',removed?'closed':'cleared')}catch{}
 if(removed){
  try{
   const sub=await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
   await sub?.unsubscribe();
  }catch{}
  accountPreference('account');
  await auth('logout').catch(()=>{});
 }
 location.replace(location.pathname);
}});
function accountView(){
 if(account.email)return sheet('Mon compte',`<p>${e(account.email)}</p><p class="fine">Le dressing reste sur cet appareil.</p>${primary('logout','Me déconnecter')}${btn('privacy-account','Supprimer mon compte','Supprimer mon compte','quiet')}`,'account');
 sheet('Mon compte',account.pending?`<form id="verify"><p>Ouvre le message envoyé à <b>${e(account.pending)}</b> et recopie le code ici.</p><label>Code reçu<input name="value" autocomplete="one-time-code" inputmode="numeric" required pattern="[0-9]{6,10}" maxlength="10"></label><button class="primary">Valider</button></form>${btn('email','Modifier l’adresse','Changer d’adresse','link')}`:
 `<p>Connecte-toi pour retrouver tes amis et tes rappels. Chaque compte a son propre dressing sur cet appareil.</p>${s.items.length?row('export','Sauvegarder avant de me connecter','down','Tu pourras importer le fichier après connexion.'):''}<form id="otp"><label>Adresse e-mail<input name="value" type="email" required autocomplete="email" placeholder="ton@adresse.ch"></label><button class="primary">Recevoir un code</button></form><small>Si tu débutes, cette action crée ton compte OPA!.</small>${account.google?primary('google','Continuer avec Google'):''}`,'account');
}

const field=(title,name,val='',hint='',size=100)=>`<label>${title}<input name="${name}" value="${e(val)}" placeholder="${e(hint)}" maxlength="${size}"></label>`;
const select=(title,name,values,current)=>`<label>${title}<select name="${name}">${Object.entries(values).map(([k,v])=>`<option value="${k}" ${k===current?'selected':''}>${e(v)}</option>`).join('')}</select></label>`;
async function openChatDraft({draft,target,pieces,file,source,date:targetDate,direct=false,matches=null}){
 const bundle=scope,state=s,prior=dialog.querySelector(direct?'[data-chat-view="note"]':'[data-chat-view="detail"]');
 const check=()=>{if(scope!==bundle||s!==state||account.id!==bundle||!prior?.isConnected)throw new DOMException('Interrompu','AbortError')};
 check();
 if(direct&&draft.action!=='fiche'){
  const mode=draft.action==='journal'?'record':'compose';
  const question=draft.commentaire;
  if(matches){
   return advice.review({action:'match',date:targetDate,ids:[],matches,generated:true,chat:true,
    answer:question},mode,matches.map(m=>m.phrase).join(', '));
  }
  const result=analyse(s,mode,question,{...adviceContext(targetDate),variant:0,offerChoices:mode==='compose'});
  if(result.matches&&(!result.matches.length||result.matches.length>16))throw Error('Choisis une description de 1 à 16 pièces pour le journal.');
  return advice.review(result,mode,question);
 }
 if(draft.action==='essayer')return fittings.start(pieces.map(i=>i.id));
 if(draft.action==='tenue'||draft.action==='journal'){
  const record=draft.action==='journal';
  return advice.review({action:record?'record':'match',date:targetDate,ids:pieces.map(i=>i.id),chat:true,
   generated:true,answer:draft.commentaire},record?'record':'compose','');
 }
 if(draft.action==='image'&&['portrait','essayage'].includes(draft.ref))return fittings.fromChat(file,draft.ref,pieces);
 if(!['image','fiche'].includes(draft.action)||!direct&&!target&&!source)throw Error('Cette fiche n’est plus disponible.');
 if(source){
  const duplicate=copyIndex([...s.items,...s.trash]).get(await digest(source));
  if(duplicate){
   if(!s.items.includes(duplicate)||duplicate.sourceHash!==await digest(source))throw Error('Photo déjà associée à « '+duplicate.name+' ».');
   target=duplicate;source=null;
  }
 }
 const initial=source?await asDataURL(await thumbnail(source,1536)):'';
 const next=file?await asDataURL(file):'';
 check();
 await edit(target||{});
 if(scope!==bundle||s!==state||!$('#editor'))return;
 if(source){pendingSource=source;originalPic=initial;showPhoto(initial)}
 if(next)tools.generated(next);
 const form=$('#editor');
 for(const [k,name]of Object.entries({nom:'name',categorie:'category',couleur:'color',marque:'brand',taille:'size',matiere:'material',coupe:'fit'})){
  if(!draft[k])continue;
  const field=form.elements.namedItem(name);
  if(field&&field.value!==draft[k]){
   field.value=draft[k];field.classList.add('chatChange');
   if(field.closest('details'))field.closest('details').open=true;
  }
 }
 form.dataset.dirty='true';
 form.insertAdjacentHTML('afterbegin','<div class="chatKicker">'+ic('chat')+' Proposition à vérifier</div>');
}
async function storeEditor(form,data,f){
   const isTest=!!form.dataset.id&&fake(),id=isTest?uid():form.dataset.id||uid();
   if(!f.name.trim())throw Error('Donne un nom à ta pièce.');
   const old=find(id);
   const i={...old,...tools.data(),id,name:f.name.trim(),category:f.category,material:f.material.trim(),model:f.model.trim(),fit:f.fit.trim(),sku:f.sku.trim(),features:f.features.trim(),aliases:f.aliases.trim(),color:f.color.trim(),notes:f.notes.trim(),image:pendingPic,brand:f.brand.trim(),size:f.size.trim(),style:f.style,favorite:!!f.favorite,available:!!f.available,seasons:data.getAll('season')};
   const keep=new Set(data.getAll('keepRule'));
   i.wearRules=readRules(find(id)?.wearRules).filter((_,n)=>keep.has(String(n)));
   const assets=new Map();
   const chosen=tools.chosen();
   if(chosen&&old&&!pendingSource&&[old.imageHash,old.sourceHash,...(old.previous||[])].includes(chosen)){
    i.imageHash=chosen;i.image=true;
    i.previous=[...new Set([...(old.previous||[]),old.imageHash].filter(h=>h&&h!==chosen&&h!==i.sourceHash))];
   }else if(old?.imageHash&&!pendingSource&&pendingPic===originalPic)i.image=true;
   if(i.image)await stagePhoto(i,pendingSource,assets);
   tools.saveCloseups(i,assets);
   if(i.imageHash)i.previous=(i.previous||[]).filter(h=>h!==i.imageHash&&h!==i.sourceHash);
   const introduced=[i.imageHash,i.sourceHash].filter(hash=>hash&&hash!==old?.imageHash&&hash!==old?.sourceHash);
   if(introduced.length){
    const other=copyIndex([...s.items,...s.trash].filter(x=>x.id!==id));
    if(introduced.some(hash=>other.has(hash)))throw Error('Cette photo est déjà dans ton dressing.');
   }
   if(!form.isConnected)return;
   {
    const next={...s,started:true,items:form.dataset.id&&!isTest?s.items.map(g=>g.id===id?i:g):[i,...s.items]};
    if(!next.items.some(x=>x.id===id))throw Error('Restaure cette pièce avant de la modifier.');
    const owner=scope;
    await persist(next,[i],assets);
    if(owner!==scope)return;
    s=next;
    if(form.dataset.scanJob)await scans.remove(form.dataset.scanJob,true).catch(()=>{});
    if(form.isConnected)await tools.remembered(i);
    if(owner!==scope)return;
    retainStorage().catch(()=>{});
   }
   return {i,id,isTest};
}
async function attachScan(editor,file,preview,generated,info){
 const print=file?await signature(file):'';
 if(!editor.isConnected)return;
 const fields=editor.elements;
 if(!editor.dataset.id){
  fields.namedItem('name').value=info.name;
  fields.namedItem('category').value=info.category;
  for(const key of ['color','brand','size','material','features','fit']){
   const target=fields.namedItem(key);
   if(!info[key]||!target||target.value||target.dataset.touched||target.dataset.manual)continue;
   target.value=String(info[key]).slice(0,target.maxLength>0?target.maxLength:310);
   if(key!=='color'&&target.closest('details'))target.closest('details').open=true;
  }
 }
 if(file){
  pendingSource=file;originalPic=preview;showPhoto(preview);
  editor.querySelector('#versions')?.setAttribute('hidden','');
 }
 if(generated)tools.generated(generated,print);
 else if(file)await tools.check(file,false);
}
function scanEntry(){
 const list=scans.list();
 if(!list.length&&(!scope||!['studio','chat'].includes(s.assistantMode)||!(capabilities()?.background||s.backgroundScan)))return '';
 const n=list.filter(r=>r.state==='ready').length;
 const label=list.length?n?`${n} / ${list.length} à vérifier`:list.some(r=>r.state==='failed')?'Vérifier mes scans':'Préparation en cours…':'Scanner des pièces';
 return btn('scans',label,ic('photo')+'<span>'+label+'</span>'+ic('next'),'scan-entry');
}
const scans=scanQueue({get:()=>s,notify,onChange(){
 if(!s)return;
 const box=$('#scan-entry');if(box)box.innerHTML=scanEntry();
 scanView.update();
}});
function openScans(){
 if(!s||!scope)return;
 if(!scans.list().length&&!['studio','chat'].includes(s.assistantMode))return setupAssistant();
 scans.refreshDevice();scans.wake();scanView.open();
 availability().then(()=>scanView.update());
}
async function quickAdd(records){
 const prior=s,user=scope;
 if(!Array.isArray(records)||!records.length||records.length>6)throw Error('Vérifie la sélection.');
 const valid=()=>!!user&&user===account.id&&s===prior&&user===scope&&!!$('#scan-panel[open]')&&records.every(r=>scans.list().includes(r));
 if(writingFit)await writingFit.catch(()=>{});
 if(writingPhotos)await writingPhotos.catch(()=>{});
 if(busy||!valid())throw Error('Les scans ont changé. Vérifie la sélection.');
 if(s.items.length+records.length>5000)throw Error('Le dressing peut contenir 5 000 pièces.');
 busy=true;
 try{
  const index=copyIndex([...s.items,...s.trash]),batch=[],assets=new Map();
  const prints=await knownPrints(s.items,valid);
  for(const r of records){
   if(!valid())throw Error('Les scans ont changé. Vérifie la sélection.');
   const info=r.info,text=(k,max=80)=>typeof info?.[k]==='string'?info[k].trim().slice(0,max):'';
   if(r.state!=='ready'||info?.isPiece!==true||!text('name')||!Object.hasOwn(categories,info.category)||
      !(r.source instanceof Blob)||!(r.image instanceof Blob)||r.hash===r.imageHash||
      await digest(r.source)!==r.hash||await digest(r.image)!==r.imageHash)throw Error('Ouvre la fiche pour vérifier cette pièce.');
   if(index.has(r.hash)||index.has(r.imageHash))throw Error('Cette photo est déjà dans ton dressing.');
   const fingerprint=await signature(r.source);
   if(!fingerprint||prints.some(p=>similar(p.key,fingerprint)))throw Error('Vérifie « '+text('name')+' » dans sa fiche avant de l’ajouter. Il pourrait s’agir d’un doublon.');
   const item={id:uid(),name:text('name'),category:info.category,brand:text('brand'),color:text('color'),size:text('size',40),
    style:Object.hasOwn(styles,info.style)?info.style:'casual',material:text('material',160),fit:text('fit',120),
    features:text('features',310),model:'',notes:'',aliases:'',sku:'',available:true,seasons:[],favorite:false,wearRules:[],
    image:true,studio:true,sourceHash:r.hash,imageHash:r.imageHash,fingerprint};
   prints.push({key:fingerprint});index.set(r.hash,item);index.set(r.imageHash,item);
   assets.set(r.hash,r.source);assets.set(r.imageHash,r.image);batch.push(item);
  }
  if(!valid())throw Error('Les scans ont changé. Vérifie la sélection.');
  const next={...prior,started:true,items:[...batch,...prior.items]};
  await persist(next,batch,assets,{validate:valid,acceptedScans:records});
  if(user!==scope||s!==prior)return batch.length;
  s=next;browserTools.clear();filter=tabFilter='';variant=0;if(!editing)look=null;
  scans.committed(records);render();retainStorage().catch(()=>{});
  return batch.length;
 }finally{busy=false}
}
const scanView=scanPanel({get:()=>s,btn,queue:scans,quickAdd,notify,async accept(record){
 const prev=s,user=scope,valid=()=>s===prev&&scope===user&&user===account.id&&!!$('#scan-panel')&&scans.list().includes(record);
 const index=copyIndex([...s.items,...s.trash]);
 if(index.has(record.hash)||index.has(record.imageHash))throw Error('Cette photo est déjà dans ton dressing.');
 const preview=await asDataURL(await thumbnail(record.source,1536));
 const data=await asDataURL(record.image),print=await signature(record.source);
 if(!valid())return;
 const near=(await knownPrints(s.items,valid)).find(i=>similar(print,i.key));
 if(!valid())return;
 await edit();
 const form=$('#editor');
 if(!valid()||!form)return;
 form.dataset.scanJob=record.job;
 form.querySelector('.catEntry')?.remove();form.querySelector('.autoTip')?.remove();
 await attachScan(form,record.source,preview,data,record.info||{name:'',category:'top'});
 if(!form.isConnected)return;
 if(record.info?.style&&Object.hasOwn(styles,record.info.style))form.elements.namedItem('style').value=record.info.style;
 if(near)form.insertAdjacentHTML('afterbegin',`<label class="check scanCheck"><input type="checkbox" required> Cette pièce est différente de « ${e(near.name)} ».</label>`);
 if(!record.info)form.insertAdjacentHTML('afterbegin','<p class="fine">Vérifie le nom et la catégorie de la pièce.</p>');
}});
function resumeStudio(){
 if(!s||!scope||document.hidden)return;
 scans.wake();fittingQueue.schedule();
 if(['studio','chat'].includes(s.assistantMode))availability().then(info=>{
  if(!info||scope!==account.id||!s)return;
  s.backgroundScan=!!info.background;
  const entry=$('#scan-entry');if(entry)entry.innerHTML=scanEntry();
 });
}
window.addEventListener('online',resumeStudio);
document.addEventListener('visibilitychange',resumeStudio);
const scanner=catalogue({btn,awake,items:()=>s.items,trash:()=>s.trash,accept:attachScan});
async function edit(i={},fromLook=false){
 if(!choseAssistant(s))return setupAssistant(()=>edit(i,fromLook));
 if(i.id&&!items().includes(i))throw Error('Restaure cette pièce avant de la modifier.');
 tools.start(i);pendingSource=null;
 returnToLook=fromLook;
 const id=i.id||'';
 const owner=scope,origin=dialog.firstElementChild;
 const image=i.imageHash?await asDataURL(await media(i.imageHash)):i.image||'';
 if(owner!==scope||owner!==(account.id||'')||origin!==dialog.firstElementChild)throw new DOMException('Interrompu','AbortError');
 originalPic=pendingPic=image;
 sheet(id?'Ma pièce':'Nouvelle pièce',`<form id="editor" data-id="${e(id)}">
 ${!id||!fake()?btn('catalogue',id?'Recréer la photo catalogue':'Scanner un vêtement',ic('spark')+(id?'Recréer la photo catalogue':'Scanner un vêtement'),'catEntry'):''}
 ${['vision','studio'].includes(s.assistantMode)&&s.autoIdentify===true?`<p class="fine autoTip">${s.assistantMode==='vision'?'Identification sur cet appareil.':'Photo identifiée en ligne à l’ajout.'} ${btn('disableIdentify','Désactiver l’identification automatique','Désactiver','link')}</p>`:''}
 <label class="take"><div id="preview">${id?pic(i):ic('photo')}</div><span>${id?'Changer la photo':'Photo ou appareil photo'}</span><input type="file" accept="image/*" id="pieceFile" class="visually"></label>
 ${id?wearPiece(i,items(),hist(),pic):''}
 ${tools.controls(i)}
 ${!id&&!fromLook&&s.assistantMode==='vision'?multiButton():''}
 <div class="${!id&&!fromLook?'scan-choices':''}"><label class="scan-qr">${ic('photo')} Étiquette<input type="file" class="visually" id="piece-code" accept="image/*" aria-label="Lire une étiquette ou un QR code"></label>
 ${!id&&!fromLook?ticketButton(true):''}</div>
 <label>Nom<input name="name"  maxlength="130" placeholder="Chemise en lin…" value="${e(i.name)}" required></label>
 <div class="pair">${select('Catégorie','category',categories,i.category)}${field('Couleur','color',i.color,'Écru',80)}</div>
 <label>Mon commentaire<textarea name="notes" maxlength="4000" rows="2" placeholder="Je la porte en été, plutôt casual…">${e(i.notes)}</textarea></label>
 <p class="fine" id="classify">Les commentaires guident les propositions.</p>
 ${ruleEditor(i)}
 <details ${id?'open':''}><summary>Détails et préférences</summary>
 ${i.provenance?`<p class="piece-source">${e(i.provenance)}</p>`:''}
 <div class="pair">${field('Marque','brand',i.brand)} ${field('Taille','size',i.size)}</div>
 <div class="pair">${field('Matière','material',i.material,'Laine mérinos',256)}${field('Coupe','fit',i.fit,'Droite',160)}</div>
 <div class="pair">${field('Modèle','model',i.model,'',180)}${field('Référence','sku',i.sku,'',130)}</div>
 ${field('Détails visuels','features',i.features,'Logo, motif, col…',310)}
 ${field('Aussi appelé','aliases',i.aliases,'Mon pull du dimanche',290)}
 ${select('Style','style',{'':'À déduire',...styles},i.style)}
 <fieldset><legend>Saisons</legend>${Object.entries(seasons).map(([k,v])=>`<label class="check"><input type="checkbox" value="${k}" name="season" ${i.seasons?.includes(k)?'checked':''}>${v}</label>`).join('')}</fieldset>
 <label class="check"><input type="checkbox" name="favorite" ${i.favorite?'checked':''}>Favori</label>
 <label class="check"><input type="checkbox" name="available" ${i.available===false?'':'checked'}>Disponible</label></details>
 <button class="primary" type="submit">${id&&!fake()?'Enregistrer':'Ajouter au dressing'}</button>
 ${id?btn('discard','Supprimer cette pièce',ic('trash')+'Supprimer cette pièce','danger',id):''}
 </form>`,'editor');
 tools.renderProof($('#editor'),i);
 $('#editor').addEventListener('input',ev=>{if(ev.target.type!=='file')$('#editor').dataset.dirty='true'});
 dialog.querySelector('.sheetHead [data-a=close]').insertAdjacentHTML('beforebegin',btn('savePiece','Enregistrer la pièce',id?'Enregistrer':'Ajouter','doneEditor'));
}
const planner=program({get:()=>s,sheet,primary,btn,row,select,async update(change){
 const next={...s,...change},before=scope;
 await persist(next);
 if(before!==scope)return;
 s=next;
 if(!editing&&!look?.custom)look=null;
 close();render();notify('Planning enregistré sur cet appareil.');
}});
let pendingWeather=null,lastWeatherTry=0,weatherNotice='',lastDay=day(),dayTimer;
function formWeather(){
 const c=ctx(),manual=c.manualWeather||(!c.stamp&&c.temp!=null);
 const label=c.stamp?new Date(c.stamp).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const mode=manual?'Saisie manuelle':label?'Actualisée le '+label:'';
 const near=date>=day()&&date<=shift(day(),6);
 const brief=c.temp==null?'':(c.min!=null?c.min+' à ':'')+c.temp+' °C'+(c.rain?' · Pluie':'');
 sheet('Météo',`<div class="climate">
 <p><strong>${e(when(date))}</strong>${brief?' · '+e(brief):''}${mode?'<small>'+e(mode)+'</small>':''}</p>
 ${near?primary('locate',s.autoWeather?'Actualiser ma position':'Utiliser ma position','location'):''}
 ${manual&&s.autoWeather&&s.forecast?.[date]?row('weatherResume','Reprendre la prévision','cloud'):''}
 <form id="climate"><label>Température en °C<input type="number" name="temp" min="-60" max="60" placeholder="Ex. 18" value="${e(c.temp)}" required></label>
 <label class="check"><input type="checkbox" name="rain" ${c.rain?'checked':''}>Pluie prévue</label><button class="primary">${editing||look?.custom?'Enregistrer la météo':'Adapter la tenue'}</button></form>
 ${c.temp!=null?btn('noWeather','Sans météo pour ce jour','Sans météo pour ce jour','link'):''}
 <div class="group">${s.autoWeather?row('weatherStop','Désactiver la météo automatique','cloud','Active sur cet appareil'):row('weatherAuto','Météo automatique','sun','Prévisions à sept jours, mises à jour à l’ouverture')}</div>
 ${weatherNotice?'<p role="status">'+e(weatherNotice)+'</p>':''}
 <p class="fine">Seule ta position arrondie est transmise à <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. En mode automatique, OPA! actualise les prévisions à l’ouverture, au maximum toutes les quatre heures. Tes saisies restent prioritaires.</p></div>`,'weather');
}
function redrawForecast(){
 if(!editing&&(!look||look.automatic&&!variant))look=null;
 render();
}
async function setClimate(changes,extras={}){
 const before=scope,forDay=date;
 const next={...s,...extras,contexts:{...s.contexts,[forDay]:{...s.contexts[forDay],...changes}}};
 await persist(next);if(scope!==before)return;
 s=next;close();redrawForecast();
 if(editing||look?.custom)notify('Météo enregistrée. Ta sélection est conservée.');
}
async function stopForecast(){
 pendingWeather?.abort();weatherNotice='';
 const before=scope,next={...s,autoWeather:false,forecast:{}};
 await persist(next);if(scope!==before)return;
 s=next;await rememberForecast({}).catch(()=>{});
 if(scope===before){close();redrawForecast();notify('Météo automatique désactivée.')}
}
async function chooseWeather(node,activate){
 pendingWeather?.abort();
 const owner=scope,ctl=new AbortController(),button=node.innerHTML;
 pendingWeather=ctl;
 node.textContent='Recherche de la météo…';node.disabled=true;
 const abort=()=>ctl.abort();dialog.addEventListener('close',abort);
 try{
  const week=await forecast({signal:ctl.signal});
  if(owner!==scope||!node.isConnected||ctl.signal.aborted)return;
  weatherNotice='';
  const next=activate||s.autoWeather?{autoWeather:true,forecast:week}:{};
  if(next.forecast)await rememberForecast(week).catch(()=>{});
  if(owner!==scope||!node.isConnected||ctl.signal.aborted)return;
  if(activate){
   const updated={...s,...next};
   await persist(updated);if(owner!==scope)return;
   s=updated;lastWeatherTry=Date.now();close();redrawForecast();notify('Météo automatique activée.');
   return;
  }
  if(!week[date])throw Error('Prévision indisponible pour cette date.');
  const manual=next.forecast?{temp:null,min:null,rain:false,stamp:0}:week[date];
  await setClimate({...manual,manualWeather:false},next);
 }finally{
  dialog.removeEventListener('close',abort);
  if(node.isConnected){node.innerHTML=button;node.disabled=false}
  if(ctl===pendingWeather)pendingWeather=null;
 }
}
async function resumeDay(){
 clearTimeout(dayTimer);
 if(!s||document.hidden)return;
 const today=day(),prior=lastDay;
 const original=editing&&hist().find(r=>r.id===editing);
 const changed=!!look&&(original?!same(original.ids,look.ids):(!look.automatic||variant>0));
 const follow=followDate({prior,today,chosen:date,changed,open:busy||dialog.open||!readyView()});
 lastDay=follow.prior;
 if(today!==prior&&lastDay===today){
  if(follow.date!==date)changeDay(follow.date);
  if(tab==='home'||tab==='journal')render();
 }
 const tomorrow=new Date();tomorrow.setHours(24,0,1,0);
 dayTimer=setTimeout(resumeDay,Math.max(1000,Math.min(tomorrow.getTime()-Date.now(),900000)));
 if(!readyView()||busy||pendingWeather||!navigator.onLine||dialog.open||!due(s)||Date.now()-lastWeatherTry<900000)return;
 const owner=scope,ctl=new AbortController();pendingWeather=ctl;lastWeatherTry=Date.now();
 try{
  const week=await forecast({auto:true,signal:ctl.signal});
  if(ctl.signal.aborted||owner!==scope||!s.autoWeather||busy)return;
  weatherNotice='';s.forecast=week;
  await rememberForecast(week);
  if(owner!==scope||dialog.open||busy||!s.autoWeather)return;
  if(tab==='home')redrawForecast();
  else if(look?.automatic&&!editing&&!variant)look=null;
 }catch(err){
  if(!ctl.signal.aborted&&owner===scope)weatherNotice='Actualisation en attente. Vérifie ta position ou saisis la météo.';
 }finally{if(pendingWeather===ctl)pendingWeather=null}
}
async function refresh(changes){
 const next={...s,contexts:{...s.contexts,[date]:{...s.contexts[date],...changes}}};
 const before=scope;
 await persist(next);if(before!==scope)return;
 s=next;close();variant=0;await shuffle(false);
}
async function shuffle(next=true){
 const board=$('.board');if(board)board.classList.add('loading');
 if(next)variant++;
 const future=plan();
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)await new Promise(r=>setTimeout(r,550));
 const repeat=next&&look&&same(future.ids,look.ids);
 look=future;render();if(repeat)notify('Pas d’autre combinaison adaptée pour le moment.');
}
async function confirmOutfit(){
 if(!look?.ids.length)return;
 const previous=hist().find(r=>r.id===editing);
 if(!previous&&hist().some(r=>r.date===date)){
  const record=hist().find(r=>r.date===date);
  return sheet('Une tenue existe déjà',`<p>Remplacer la tenue du ${e(label(date))} par cette sélection ?</p>${primary('replaceRecord','Remplacer la tenue','check',record.id)}${btn('close','Annuler','Annuler','link')}`)
 }
 const entry=journalSelection(previous,{id:editing||uid(),ids:look.ids.slice(),date,custom:!!look.custom,mood:ctx().mood??previous?.mood??'',event:ctx().event??previous?.event??''},styleContext(),look.manualIDs||[]);
 const records=previous?hist().map(r=>r.id===previous.id?entry:r):[entry,...hist()];
 const next={...s,[fake()?'demoHistory':'history']:records};
 const queued=await saveEntry(next,entry,previous,$('dialog[open] [name=sendLook]')||$('#app [name=sendLook]'));
 editing=entry.id;look.adjusted=false;undoChoice=null;
 close();render();
 $('.board')?.classList.add('validated');
 if(question&&(!queued||navigator.onLine)){status.classList.remove('show');return}
 notify(queued&&!navigator.onLine?'Enregistrée. Partage à la reconnexion.':fake()?'Exemple enregistré dans le journal d’essai.':date>day()?'Tenue prévue !':'Tenue enregistrée !');
}
// Never share the current address. It may be an invitation, a callback,
// a private route or the deep link from a reminder.
const publicLink='https://opa.useonelink.com/';
async function sharing(){
 sheet('Partager OPA!',`<div class="f-private appShare">
   <div class="f-qr" role="img" aria-label="QR code pour installer OPA!"></div>
   <p>Ce lien ouvre l’app. Pour devenir amis, envoie une invitation depuis « Amis ».</p>
   <input readonly aria-label="Lien public d’installation" value="${e(publicLink)}">
   ${navigator.share?primary('app-send','Partager le lien','share'):''}
   ${navigator.share?btn('app-copy','Copier le lien',ic('copy')+'Copier le lien','secondary'):primary('app-copy','Copier le lien','copy')}
   <span class="copyStatus" role="status"></span>
  </div>`,'share');
 const box=dialog.querySelector('.appShare .f-qr');
 try{
  const {default:qrcode}=await import('./qrcode.js?opa=252d064261e95c1b');
  if(!box.isConnected)return;
  const qr=qrcode(0,'M');qr.addData(publicLink);qr.make();
  box.innerHTML=qr.createSvgTag(7,28);
 }catch{if(box.isConnected)box.hidden=true}
}
async function publicShare(mode){
 const block=dialog.querySelector('.appShare');
 if(!block?.isConnected)return;
 const status=block.querySelector('.copyStatus');
 status.textContent='';
 try{
  if(mode==='app-send')await navigator.share({title:'OPA!',text:'Essaie OPA!, ton dressing du jour.',url:publicLink});
  else{await navigator.clipboard.writeText(publicLink);status.textContent='Lien copié.'}
 }catch(err){
  if(err?.name==='AbortError'||!block.isConnected)return;
  const link=block.querySelector('input');
  link.focus();link.select();
  status.textContent='Le lien est sélectionné. Utilise le menu Copier.';
 }
}
let incoming=null,importFile=null,download=null,inspection=null;
function backup(){
 if(!s.items.length&&!s.trash.length&&!s.avatar)return notify('Ajoute une pièce pour créer ta sauvegarde.');
 sheet('Sauvegarde privée',`<form id="backupForm">
  <p>${s.items.length} pièces, tes originaux, ton journal, tes préférences et tes essayages.</p>
  <label class="check"><input type="checkbox" name="lock" checked> Protéger par mot de passe</label>
  <div class="vaultPassword"><label>Mot de passe<input name="pass" autocomplete="new-password" type="password" minlength="10" required></label>
   <label>Confirmer<input name="again" autocomplete="new-password" type="password" required></label>
   <p class="fine">10 caractères minimum. Garde-le en lieu sûr, il ne peut pas être récupéré.</p></div>
  <button type="submit" class="primary">Préparer le fichier</button>
 </form>`,'backup');
 const form=$('#backupForm');
 form.elements.lock.onchange=()=>{
  const active=form.elements.lock.checked;
  form.querySelector('.vaultPassword').hidden=!active;
  for(const k of ['pass','again'])form.elements[k].disabled=!active;
 };
}
async function makeArchive(form,values){
 if(values.lock&&values.pass!==values.again)throw Error('Les deux mots de passe diffèrent.');
 const progress=(n,t)=>{if(form.isConnected)form.querySelector('button').textContent=`Préparation · ${n} / ${t}`};
 const raw=await backupBlob(s,progress);
 if(!form.isConnected)return;
 const out=values.lock?await protect(raw,values.pass):raw;
 if(!form.isConnected)return;
 download=new File([out],`Dressing-${day()}.opa`,{type:'application/octet-stream'});
 const count=(out.size/1e6).toLocaleString('fr-FR',{maximumFractionDigits:1});
 sheet('Ta sauvegarde est prête',`<p>${values.lock?'Fichier chiffré':'Fichier privé non chiffré'} · ${count} Mo</p>
   ${primary('download','Télécharger le fichier','down')}
   ${navigator.canShare?.({files:[download]})?row('sendArchive','Enregistrer dans Fichiers','share'):''}`,'backup');
}
function storeDownload(){
 if(!download)return;
 const a=document.createElement('a'),url=URL.createObjectURL(download);
 a.href=url;a.download=download.name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function prepareImport(input,file,pass){
 if(pass===undefined&&await locked(file)){
  importFile=file;
  sheet('Ouvrir ma sauvegarde',`<form id="unlockArchive"><label>Mot de passe<input type="password" name="pass" autocomplete="current-password" required></label><button class="primary">Ouvrir</button></form>`,'archive');
  return;
 }
 if(!input?.isConnected)return;
 const progress=(n,t)=>{if(input.isConnected)dialog.querySelector('.msg').textContent=`Vérification · ${n} / ${t}`};
 let result;
 try{result=await openBackup(file,s,pass,progress)}
 catch(err){if(input.type==='file')input.value='';throw err instanceof SyntaxError?Error('Vérifie le format de ta sauvegarde OPA!.'):err}
 if(!input.isConnected)return;
 previewImport(result);
}
function previewImport(result,reopen=false,selected){
 incoming=result;
 incoming.owner=s;
 const n=incoming.items.length,count=incoming.history.length-s.history.length;
 sheet(!n&&!count&&(incoming.updates.length||incoming.replacement)?'Mise à jour':'Importer mon dressing',`<p>${n} nouvelle${n>1?'s':''} pièce${n>1?'s':''} · ${count} tenue${count>1?'s':''} à ajouter</p>
  ${incoming.skipped?`<p>${incoming.skipped===1?'1 pièce déjà enregistrée':incoming.skipped+' pièces déjà enregistrées'}.</p>`:''}
  ${incoming.matches?.length?`<details class="samePhoto" ${reopen?'open':''}>
   <summary>Photos identiques · ${incoming.matches.length}</summary>
   <p class="fine">Conserver la fiche existante pour les pièces cochées. Décoche pour ajouter un autre exemplaire.</p>
   ${incoming.matches.map(({old,item})=>`<label class="check"><input type="checkbox" data-same="${e(item.id)}" ${incoming.excluded.has(item.id)?'':'checked'}><span>${e(old.name)}${item.name===old.name?'':`<small>Dans le fichier · ${e(item.name)}</small>`}</span></label>`).join('')}
  </details>`:''}
  ${changesBlock(incoming)}
  ${incoming.confirmed?.length?`<label class="check"><input type="checkbox" id="acceptWorn">Remplacer les prévisions par les tenues portées (${incoming.confirmed.length})</label><p class="fine">${incoming.confirmed.slice(0,3).map(r=>e(label(r.date))).join(' · ')}${incoming.confirmed.length>3?'…':''}. Les prévisions restent dans les versions du journal.</p>`:''}

  ${incoming.promotions?.size?`<label class="check"><input type="checkbox" id="preferRenders">Afficher les nouveaux essayages en premier (${incoming.promotions.size})</label>`:''}
  <p class="fine">Tes corrections et tes photos d’origine sont conservées. Aucune publication.</p>
  ${primary('commitImport','Importer','check')}`,'archive');
 inspection=inspectChanges(dialog,incoming,s,selected,ruleText);
}
async function action(a,id,node){
 if(a.startsWith('chat-'))return chat.action(a,id);
 if(a.startsWith('multi-'))return multi.action(a.slice(6));
 if(a.startsWith('privacy-'))return privacy.action(a,node);
 if(a==='plan'||a.startsWith('plan-'))return planner.action(a);
 if(a==='adv-log')return advice.open('record');
 if(a.startsWith('adv-'))return advice.action(a,id);
 if(a==='scans')return openScans();
 if(a==='recordFit'){
  const r=(journal==='history'?hist():likes()).find(x=>x.id===id);if(!r)return;
  if(outfitImage(r.ids))return fittings.start(r.ids);
  if(fittingQueue.pending(r.ids))return notify('Ton essayage est en préparation.');
  if(!scans.active()&&fittingQueue.schedule(r.ids))return;
  return fittings.start(r.ids);
 }
 if(a==='fitting'){
  const ids=look?.ids||[];
  if(!outfitImage(ids)&&fittingQueue.pending(ids))return notify('Ton essayage est en préparation.');
  return fittings.start(ids);
 }
 if(a==='avatar')return choseAssistant(s)?fittings.start():setupAssistant(()=>fittings.start());
 if(a.startsWith('fit-'))return fittings.action(a,id);
 if(a.startsWith('f-'))return friends.action(a,id||'');
 if(a==='jr-new')return entries.open();
 if(a.startsWith('jr-'))return entries.action(a,id);
 if(a==='push'||a.startsWith('push-'))return reminder.action(a,node);
 if(a==='catalogue'){
  const editor=$('#editor');if(!editor)return;
  tools.cancelIdentify();
  return scanner.open(editor,find(editor.dataset.id),pendingSource);
 }
 if(a==='retouch'||a==='undoPhoto'||a.startsWith('pt-'))return tools.action(a,id,pendingPic,originalPic);
 if(a==='replaceRecord'){
  if(!hist().some(h=>h.id===id&&h.date===date))return;
  editing=id;return confirmOutfit();
 }
 switch(a){
 case 'close':return close();
 case 'detail-open':return detailOpen();
 case 'detail-skip':return detailSkip();
 case 'detail-value':{
   const input=$('#quickDetail [name=fact]');
   if(!input)return;
   input.value=id;
   for(const option of document.querySelectorAll('#quickDetail [data-a=detail-value]')){
    option.classList.toggle('selected',option===node);option.setAttribute('aria-pressed',String(option===node));
   }
   return;
 }
 case 'disableIdentify':{
   const prev=s,next={...s,autoIdentify:false};
   await persist(next);
   if(s!==prev)return;
   s=next;tools.cancelIdentify();node.closest('.autoTip')?.remove();return;
 }
 case 'offFit':{
  if(!s.autoFitting)return;
  const previous=s,next={...s,autoFitting:false};
  fittingQueue.cancel();
  await persist(next);if(s!==previous)return;
  s=next;close();render();notify('Essayages automatiques désactivés.');return;
 }
 case 'assistant':return setupAssistant();
 case 'batch-toggle':return photos.toggle();
 case 'read-start':return reread.start();
 case 'read-run':return reread.run();
 case 'assistantVision':void awake.during(prepareLocal);return;
 case 'assistantCancel':preparing?.abort();return;
 case 'assistantRefresh':return checkAssistant(visibleSetup());
 case 'assistantUse':return chooseAssistant('studio');
 case 'assistantLocal':return chooseAssistant('local');
 case 'ai':return advice.open();
 case 'studioDressing':filter='';tabFilter='';return navigate('dressing');
 case 'visit':case 'replay':{
   if(a==='visit'&&(!(account.email||s.localMode)||s.items.length<3))return;
   if(a==='replay')return reviewTour(0);
   s.touring=true;s.tourPage=0;await save();navigate('home');return;
 }
 case 'tourNext':case 'tourBack':{
   if(s.onboarded)return reviewTour(replayIndex+(a==='tourNext'?1:-1));
   if(stage()!=='tour')return;
   const opt=$('#optCircle');
   if(a==='tourNext'&&opt?.checked){
     const first=$('#firstName');
     if(!first?.value.trim()){first?.focus();return notify('Indique ton prénom pour le partage.')}
     await friends.setup(first.value,true,true);
   }
   s.tourPage=Math.max(0,(s.tourPage||0)+(a==='tourNext'?1:-1));
   if(s.tourPage>=tourLength){s.onboarded=true;s.touring=false;s.tourPage=0;changeDay(day())}
   await save();navigate('home');if(s.onboarded)friends.ready();return;
 }
 case 'tab':return navigate(id);
 case 'laterApp':document.querySelector('.newVersion')?.remove();return;
 case 'refreshApp':return upgrade(saveQueue);
 case 'localStart':{
   const next={...s,localMode:true,started:true};
   await persist(next);s=next;accountPreference('local');needsChoice=false;
   changeDay(pendingEvening||day());render();return;
 }
 case 'keepScreen':{
   if(awake.manual())awake.stop();
   else if(!await awake.hold())throw Error('Le système ne peut pas garder l’écran allumé. Vérifie le mode économie d’énergie.');
   paintAwake();return;
 }
 case 'storageInfo':{
   const info=await storageStatus();
   sheet('Sur cet appareil',`<div class="localVault">
   <div class="group">
    <div class="vaultSummary">${ic(info.offline?'check':'clock')}<div>
     <strong>${info.offline?'Hors ligne disponible':'Préparation hors ligne en attente'}</strong>
     <p>${info.safe?'Stockage persistant accordé':'Stockage géré par le navigateur'}${info.size?' · '+info.size+' Mo':''}</p>
    </div></div>
    ${references(s).size?row('health','Vérifier mes images','check'):''}
    ${awake.available?`<div class="vaultAwake">${ic('sun')}<div>${btn('keepScreen','Garder l’écran allumé 15 min','Garder l’écran allumé 15 min','link')}<p id="awakeState" role="status"></p></div></div>`:''}
   </div>
   <div class="vaultBackup">
    <h3>Mes sauvegardes</h3>
    <p>Garde une copie chiffrée pour retrouver ton dressing sur un autre appareil.</p>
    ${primary('export','Faire une sauvegarde','down')}
    ${row('import','Restaurer un fichier','upload')}
   </div>
   <div class="vaultFooter">
    ${document.body.dataset.build?'<p class="fine">Version '+e(document.body.dataset.build.slice(0,8))+'</p>':''}
    ${btn('privacy-local','Effacer ce dressing de l’appareil','Effacer ce dressing de l’appareil','quiet')}
   </div></div>`);
   paintAwake();return;
 }
 case 'health':{
   const hashes=[...references(s)],owner=scope;
   const broken=[];
   sheet('Vérifier mes images','<div class="vaultCheck"><progress id="auditProgress" aria-label="Images vérifiées" value="0" max="'+Math.max(1,hashes.length)+'"></progress><p id="mediaAudit" role="status">Vérification…</p></div>');
   const panel=$('#mediaAudit'),progress=$('#auditProgress');
   for(const [n,h] of hashes.entries()){
    if(owner!==scope||!panel.isConnected)return;
    try{await media(h)}catch{broken.push(h)}
    if(n===0||(n+1)%4===0||n+1===hashes.length){
     panel.textContent=(n+1)+' sur '+hashes.length;progress.value=n+1;
    }
   }
   if(owner!==scope||!panel.isConnected)return;
   const count=broken.length;
   const issues=new Set(broken);
   const names=s.items.filter(it=>[it.imageHash,it.sourceHash,...(it.previous||[])].some(k=>issues.has(k))).map(v=>e(v.name));
   sheet('Mes images',count?`<p>${count} fichier${count===1?'':'s'} à rétablir sur ${hashes.length}. Réimporte ta sauvegarde. Les fiches existantes et tes modifications seront conservées.</p>
    ${names.length?'<p class="fine">'+names.slice(0,12).join(' · ')+'</p>':''}${primary('import','Restaurer depuis un fichier','upload')}`:
    `<p>${hashes.length} fichier${hashes.length===1?'':'s'} vérifié${hashes.length===1?'':'s'}. Les empreintes correspondent aux images enregistrées.</p>${primary('close','Terminé','check')}`);
   return;
 }
 case 'today':changeDay(day());return navigate('home');
 case 'prev':case 'next':changeDay(shift(date,a==='prev'?-1:1));return render();
 case 'date':return sheet('Choisir le jour',`<form id="chooseDay"><label>Jour<input type="date" name="date" required value="${date}"></label><button class="primary">Voir la tenue</button></form>${row('today','Aujourd’hui','sun')}${row('tomorrow','Demain','journal')}`);
 case 'tomorrow':changeDay(shift(day(),1));return navigate('home');
 case 'evening':return revealEvening(shift(day(),1));
 case 'bookmark':{
  const i=likes().findIndex(h=>same(h.ids,look.ids));
  if(i>=0)likes().splice(i,1);else likes().unshift({id:uid(),date,ids:look.ids.slice(),mood:ctx().mood,event:ctx().event});
  await save();render();notify(i<0?'Tenue gardée dans le journal.':'Retirée des favoris.');return;
 }
 case 'other':return shuffle();
 case 'confirm':return confirmOutfit();
 case 'details':return showDetails();
 case 'more':return picker.open('');
 case 'piece':return picker.open(id);
 case 'dislike':return dislike(id);
 case 'rotation':return rotation();
 case 'pickScope':return picker.filter(id);
 case 'remove':case 'swap':{
  const previous=look;
  look=a==='swap'?picker.swap(id):picker.remove(id);
  undoChoice={previous,current:look};
  close();render();
  notify(a==='swap'?'Pièce choisie.':'Pièce retirée de la tenue.',null,'undoChoice');
  return;
 }
 case 'undoChoice':{
  if(undoChoice?.current===look){look=undoChoice.previous;render()}
  undoChoice=null;status.classList.remove('show');return;
 }
 case 'context':return sheet('Ton envie du jour',`<form id="wish"><label>Mon humeur<textarea name="mood" rows="3" maxlength="180" placeholder="Décontracté, plutôt en bleu, sans jean…">${e(ctx().mood)}</textarea></label>${field('Mon programme','event',ctx().event,'Réunion, dîner, balade…',150)}<button class="primary">${ic('spark')} Composer ma tenue</button></form>${row('plan','Mon planning','journal','Semaine et calendrier')}`);
 case 'weather':return formWeather();
 case 'locate':case 'weatherAuto':return chooseWeather(node,a==='weatherAuto');
 case 'weatherStop':return stopForecast();
 case 'weatherResume':return setClimate({temp:null,min:null,rain:false,stamp:0,manualWeather:false});
 case 'noWeather':return setClimate({temp:null,min:null,rain:false,stamp:0,manualWeather:true});
 case 'journal':journal=id;return render();
 case 'record':{
  const r=(journal==='history'?hist():likes()).find(x=>x.id===id);if(!r)return;
  if(journal==='history')return entries.open(r);
  date=day();editing='';
  look=withLayers(r.ids.filter(k=>find(k)),r.mood||'Ta sélection enregistrée.');return navigate('home');
 }
 case 'install':return install();
 case 'prompt':if(deferred){await deferred.prompt();await deferred.userChoice;deferred=null;close()}return;
 case 'account':return accountView();
 case 'email':account.pending='';return stage()==='signup'?render():accountView();
 case 'google':case 'logout':if(a==='logout'){await chat.beforeLogout();await reminder.beforeLogout()}await auth(a);if(s){close();render()}return;
 case 'theme':s.theme=id;await save();return render();
 case 'share':return sharing();
 case 'app-send':case 'app-copy':return publicShare(a);
 case 'export':return backup();
 case 'import':return importView();
 case 'download':return storeDownload();
 case 'sendArchive':if(download&&navigator.canShare?.({files:[download]}))await navigator.share({title:'Mon dressing privé',files:[download]});return;
 case 'commitImport':{
   if(!incoming)return;
   if(incoming.owner!==s)throw Error('Ton dressing a changé. Rouvre la sauvegarde.');
   const updated=inspection?.ids()||new Set();
   const newPhoto=updated.size===1&&incoming.updates.find(i=>updated.has(i.id)&&i.proposal&&i.proposal!==find(i.id)?.proposal);
   const next=commitState(incoming,s,updated,{
    acceptWorn:!!$('#acceptWorn')?.checked,preferRenders:!!$('#preferRenders')?.checked,restoreAvatar:!!$('#restoreAvatar')?.checked
   });
   if(incoming.items.length)delete next.photoRevision;
   const needed=references(next);
   const assets=new Map([...incoming.assets].filter(([hash])=>needed.has(hash)));
   const added=incoming.items.length;
   const owner=scope;
   const onprogress=(n,total)=>{if(node.isConnected)node.textContent='Enregistrement vérifié · '+n+' / '+total};
   node.disabled=true;
   try{await persist(next,incoming.items,assets,{onprogress})}
   finally{if(node.isConnected){node.disabled=false;node.textContent='Importer'}}
   if(owner!==scope)return;
   browserTools.stop();s=next;incoming=null;
   if(added)photoChecked=0;planPhotoSync();
   filter='';tabFilter='';variant=0;changeDay(date);
   retainStorage().catch(()=>{});
   navigate('dressing');
   if(readyView()){
    if(added)notify(added===1?'Une pièce ajoutée.':added+' pièces ajoutées.');
    else if(newPhoto)notify('Nouvelle photo à vérifier.',newPhoto.id,'reviewImport','Comparer');
    else if(updated.size)notify(updated.size===1?'Fiche mise à jour.':updated.size+' fiches mises à jour.');
    else notify('Dressing à jour.');
   }
   return;
 }
 case 'reviewImport':{
   const item=s.items.find(x=>x.id===id&&x.proposal);
   if(!item||tab!=='dressing')return;
   status.classList.remove('show');
   await edit(item,false);
   if($('#editor')?.dataset.id===id&&s.items.includes(item))return tools.action('pt-review','',pendingPic,originalPic);
   return;
 }
 case 'empty':s.started=true;look=null;editing='';await save();return navigate('dressing');
 case 'filter':tabFilter=id;render();$('.chips .selected')?.scrollIntoView({block:'nearest',inline:'center'});return;
 case 'ticket-sources':return choseAssistant(s)?tickets.sources():setupAssistant(()=>tickets.sources());
 case 'add':return edit({},tab==='home'&&!!look?.ids.length&&dialog.open&&readyView());
 case 'edit':return edit(find(id),tab==='home'&&!!look?.ids.length&&readyView());
 case 'discard':{
  const i=find(id);if(!i)return;
  if(fake()){demo.splice(demo.indexOf(i),1);look=null;close();render();notify('Pièce d’essai retirée.');return}
  const initial=s,owner=scope,next=relocate(s,new Set([id]));
  browserTools.clear();await persist(next);
  if(scope!==owner||s!==initial)return;
  s=next;look=null;editing='';undoChoice=null;close();render();notify('Pièce dans la corbeille.',id);return;
 }
 case 'bin':return sheet('Corbeille',s.trash.length?'<p>Touche une pièce pour la restaurer.</p>'+(s.trash.length>1?btn('multi-restore','Restaurer plusieurs pièces','Restaurer plusieurs pièces','secondary'):'')+gallery(s.trash,'restore'):'<p>La corbeille est vide.</p>');
 case 'restore':{
  const i=s.trash.find(i=>i.id===id);if(!i)return;
  const initial=s,owner=scope,next=relocate(s,new Set([id]),true);
  browserTools.clear();await persist(next);
  if(scope!==owner||s!==initial)return;
  s=next;look=null;editing='';undoChoice=null;close();render();notify('Pièce restaurée.');return;
 }
 }
}
async function guarded(fn){
 if(writingFit)await writingFit.catch(()=>{});
 if(writingPhotos)await writingPhotos.catch(()=>{});
 if(busy)return;
 busy=true;
 try{await fn()}catch(err){if(err.name!=='AbortError')report(err)}
 finally{busy=false;if(pendingEvening)openPendingEvening();if(lastDay!==day())resumeDay()}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-a]');if(!b)return;
 ev.preventDefault();if(b.dataset.a==='close')return close();
 if(b.dataset.a==='savePiece')return $('#editor')?.requestSubmit();
 if(b.dataset.a==='site-start')return browserTools.allow(ev);
 if(b.dataset.a==='site-stop')return browserTools.stop(true);
 const run=()=>action(b.dataset.a,b.dataset.id,b);
 guarded(()=>longActions.has(b.dataset.a)?awake.during(run):run());
});
document.addEventListener('submit',ev=>{
 ev.preventDefault();const form=ev.target;
 guarded(async()=>{
  const data=new FormData(form),f=Object.fromEntries(data);
  if(form.id==='photo-results')return awake.during(()=>photos.submit(form));
  if(form.id==='reading-results')return reread.submit(form);
  if(form.id==='receipt-results')return tickets.submit(form);
  if(form.id.startsWith('private-'))return privacy.submit(form,f);
  if(form.id.startsWith('plan-'))return planner.submit(form.id,f);
  if(form.id.startsWith('adv-'))return awake.during(()=>advice.submit(form));
  if(form.id.startsWith('f-'))return friends.submit(form,f);
  if(form.id==='backupForm')return awake.during(()=>makeArchive(form,f));
  if(form.id==='unlockArchive'&&importFile)return awake.during(()=>prepareImport(form,importFile,f.pass));
  if(form.id==='jr-form')return entries.submit(form);
  if(form.id==='decline')return saveDislike(form,f);
  if(form.id==='quickDetail')return detailSave(form,f.fact);
  if(form.id==='rotation'){
   const next={...s,trouserLimit:trouserLimit(Number(f.limit)),detailPreference:{...detailPreference(s.detailPreference),enabled:data.has('details')}};
   await persist(next);s=next;changeDay(date);close();render();notify('Rotation mise à jour.');return;
  }
  if(form.id==='climate')return setClimate({temp:Number(f.temp),min:null,rain:!!f.rain,stamp:0,manualWeather:true});
  if(form.id==='wish')return refresh({mood:f.mood.trim(),event:f.event.trim()});
  if(form.id==='chooseDay'){changeDay(f.date);return navigate('home')}
  if(form.id==='editor'){
   const saved=await storeEditor(form,data,f);
   if(!saved||!form.isConnected)return;
   const {id,isTest,i}=saved;
   if(returnToLook&&!isTest){
    const ids=!form.dataset.id&&!look.ids.includes(i.id)?[...look.ids,i.id]:look.ids;
    look={...look,ids,custom:true,missing:[],manualIDs:[...new Set([...(look.manualIDs||[]),...ids.filter(x=>!look.ids.includes(x))])]};
    navigate('home');showDetails();return;
   }
   pendingPic='';tabFilter='';filter='';if(!editing){look=null;variant=0}
   navigate('dressing');notify(isTest?'Exemple ajouté à ton dressing !':form.dataset.id?'Pièce enregistrée.':'Nouvelle pièce ajoutée !');return;
  }
  if(['otp','verify'].includes(form.id)){
   const submit=form.querySelector('button');submit.disabled=true;
   try{
    await auth(form.id,f.value);
    if(!s)return;
    if(form.id==='otp'){if(stage()==='signup')render();else accountView()}
    else{close();render();window.scrollTo(0,0);if(readyView())notify('Bienvenue sur OPA!')}
   }finally{submit.disabled=false}
  }
 });
});
document.addEventListener('input',ev=>{
 const t=ev.target;
 if(t.form?.id==='quickDetail'&&t.name==='fact'){
  for(const chip of t.form.querySelectorAll('[data-a=detail-value]')){
   chip.classList.toggle('selected',chip.dataset.id===t.value);chip.setAttribute('aria-pressed',String(chip.dataset.id===t.value));
  }
  return;
 }
 if(t.id==='optCircle'){$('#firstNameWrap').hidden=!t.checked;if(t.checked)$('#firstName').focus();return}
 if(t.name==='sendLook'){for(const b of document.querySelectorAll('[name=sendLook]'))b.checked=t.checked;return}
 if(t.id==='search'){filter=t.value;filterGallery($('#cards'),subset(),gallery,'edit',noMatch);return}
 const form=t.form;if(form?.id!=='editor')return;
 if(t.name)form.dataset.written='true';
 if(!['receipt-file','many-photos','piece-code'].includes(t.id))form.dataset.changed='true';
 const el=form.elements;
 if(['color','style','category','season','name','features','fit','brand','size','material'].includes(t.name))t.dataset.manual='1';
 if(t.name&&t.form===form)for(const option of form.querySelectorAll('[data-proposed]:checked'))if(option.value===t.name)option.checked=false;
 if(['notes','name'].includes(t.name)){
  const info=infer(el.name.value+' '+el.notes.value);
  const details=[];
  for(const k of ['category','color','style']){
   if(info[k]&&!el[k].dataset.manual&&(!form.dataset.id||!el[k].value)){
     el[k].value=info[k];details.push(k==='category'?categories[info[k]]:k==='style'?styles[info[k]]:info[k]);
   }
  }
  if(info.seasons?.length&&!form.dataset.id&&!form.querySelector('[name=season][data-manual]')){
    form.querySelectorAll('[name=season]').forEach(box=>{box.checked=info.seasons.includes(box.value)});
    details.push(...info.seasons.map(k=>seasons[k]));
  }
  $('#classify').textContent=details.length?'Suggestion · '+details.filter(Boolean).join(' · '):'Les commentaires guident les propositions.';
 }
});
document.addEventListener('change',ev=>{
 const input=ev.target,file=input.files?.[0];
 if(input.matches('[data-same]')&&incoming?.choose&&currentSheet==='archive'&&!busy&&incoming.owner===s){
  const choices=[...dialog.querySelectorAll('input[id]:checked')].map(x=>x.id).filter(id=>id!=='updatePhotos'),scroll=dialog.scrollTop;
  const excluded=new Set(incoming.excluded);
  if(input.checked)excluded.delete(input.dataset.same);else excluded.add(input.dataset.same);
  const id=input.dataset.same;
  previewImport(incoming.choose(excluded),true,inspection?.ids());
  for(const choice of choices){const entry=document.getElementById(choice);if(entry&&dialog.contains(entry))entry.checked=true}
  [...dialog.querySelectorAll('[data-same]')].find(x=>x.dataset.same===id)?.focus({preventScroll:true});
  dialog.scrollTop=scroll;return;
 }
 if(!file)return;
 guarded(async()=>{
  if(input.id==='many-photos')return awake.during(()=>photos.start(input));
  if(input.id==='receipt-file'||input.id==='receipt-pdf')return awake.during(()=>tickets.start(input,file));
  if(input.id==='invite-code')return friends.readInvite(input,file);
  if(input.id==='piece-code'){void tools.label(input,file);return}
  if(input.id==='plan-upload')return planner.upload(input,file);
  if(input.id==='fit-input'||input.id==='fit-portrait-file'||input.id==='fit-personal'||input.id==='fit-film')return awake.during(()=>fittings.change(input));
  if(input.id==='piece-closeup'){
   input.value='';
   const form=input.form,item=find(form?.dataset.id);
   if(!form||!item?.imageHash||!s.items.includes(item))return;
   const ref=await checkedImage(file,true),hash=await digest(ref);
   if(!form.isConnected)return;
   const other=copyIndex([...s.items,...s.trash]).get(hash);
   if(other||pendingSource&&await digest(pendingSource)===hash)
    throw Error(other&&other!==item?'Cette photo est déjà associée à « '+other.name+' ».':'Cette photo est déjà sur la fiche.');
   return tools.addCloseup(form,item,ref,hash);
  }
  if(input.id==='pieceFile'){
   tools.cancelIdentify();
   const fileRef=await checkedImage(file,true);
   const hash=await digest(fileRef),id=$('#editor')?.dataset.id;
   const duplicate=copyIndex([...s.items,...s.trash].filter(i=>i.id!==id)).get(hash);
   if(duplicate){input.value='';throw Error((s.trash.includes(duplicate)?'Déjà dans la corbeille · ':'Déjà dans ton dressing · ')+duplicate.name)}
   const image=await asDataURL(await thumbnail(fileRef,1536));
   if(!input.isConnected)return;
   pendingSource=fileRef;originalPic=image;showPhoto(image);
   $('#editor #versions')?.setAttribute('hidden','');
   await tools.check(fileRef,s.autoIdentify===true&&(s.assistantMode==='vision'||!!account.id&&s.assistantMode==='studio'));input.value='';
  }
  if(input.id==='backup')await awake.during(()=>prepareImport(input,file));

 });
});
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();deferred=ev});
window.addEventListener('appinstalled',()=>{deferred=null;if(dialog.open&&$('#sheet [data-a="prompt"]'))close();notify('Installation demandée. Ouvre OPA! depuis son icône.')});
sysDark.addEventListener('change',()=>{if(s)theme()});
// Only this account can receive its signed-in studio's revisions. Hold the
// decrypted delta in memory if a sheet opens while it is on the way.
let photoTimer,photoTask,photoOffer,photoChecked=0,writingPhotos;
function planPhotoSync(){
 clearTimeout(photoTimer);
 if(!scope||!s?.items.length||scope!==account.id||document.hidden||photoTask)return;
 if(!photoOffer&&(!navigator.onLine||Date.now()-photoChecked<18000))return;
 photoTimer=setTimeout(syncPhotos,photoOffer?350:1200);
}
async function syncPhotos(){
 const user=scope;
 const current=()=>user&&scope===user&&user===account.id&&s?.items.length;
 const idle=()=>current()&&!busy&&!writingFit&&!pendingWeather&&!document.hidden&&!document.querySelector('dialog[open]')&&
   !document.activeElement?.matches('input,select,textarea,[contenteditable=true]');
 if(!current()||photoTask||document.hidden)return;
 if(!idle()){if(!dialog.open)photoTimer=setTimeout(syncPhotos,3500);return}
 const op=photoTask=new AbortController();
 try{
  if(!photoOffer){
   const info=await availability();
   if(!current()||op.signal.aborted)return;
   photoChecked=Date.now();
   if(!info?.personal||!info.box||!info.revision||s.photoRevision===info.revision||info.busy)return;
   if(!idle()){photoChecked=0;return}
   const reply=await photoTransfer(info,op.signal);
   if(!current()||op.signal.aborted)return;
   photoOffer={bundle:reply.result,revision:info.revision};
  }
  if(!idle())return;
  await saveQueue;
  const before=s,offer=photoOffer;
  const {assets,count,state}=await applyPhotos(before,offer.bundle,offer.revision);
  if(!idle()||s!==before||op.signal.aborted)return;
  // Only the brief local write serializes with user edits. The download
  // never blocks navigation, a scan or a draft.
  const task=writingPhotos=persist(state,[],assets,{validate:()=>idle()&&s===before&&!op.signal.aborted});
  await task;
  if(!current()||s!==before||op.signal.aborted)return;
  s=state;photoOffer=null;
  if(count){
   browserTools.clear();
   if(idle()){render();notify(count===1?'Une photo mise à jour.':count+' fiches mises à jour.')}
  }
 }catch(err){
  if(!current()||op.signal.aborted)return;
  if(err.name!=='AbortError'){
   photoOffer=null;
   if(err.name==='QuotaExceededError')notify('Espace insuffisant pour les photos. Les originaux sont conservés.');
  }
 }finally{
  if(photoTask===op){photoTask=null;writingPhotos=null;if(photoOffer&&!dialog.open)planPhotoSync()}
 }
}
dialog.addEventListener('close',planPhotoSync);
window.addEventListener('online',()=>{photoChecked=0;planPhotoSync()});
window.addEventListener('pageshow',planPhotoSync);
document.addEventListener('visibilitychange',planPhotoSync);
window.addEventListener('pageshow',resumeDay);
window.addEventListener('pageshow',chat.resume);
window.addEventListener('online',chat.resume);
window.addEventListener('offline',chat.resume);
document.addEventListener('visibilitychange',chat.resume);
window.addEventListener('online',()=>{lastWeatherTry=0;resumeDay();checkAssistant(visibleSetup())});
window.addEventListener('offline',()=>checkAssistant(visibleSetup()));
document.addEventListener('visibilitychange',refreshVisibleAssistant);
window.addEventListener('pageshow',event=>{if(event.persisted)refreshVisibleAssistant()});
document.addEventListener('visibilitychange',resumeDay);
let replayIndex=0;
function reviewTour(index){
 if(index>=tourLength){return navigate('home')}
 replayIndex=Math.max(0,index);
 const el=document.createElement('div');
 el.innerHTML=welcome({state:{...s,tourPage:replayIndex},step:'tour',account,tabs,pic,btn,primary,standalone});
 sheet('Visite d’OPA!',el.querySelector('.introBody').innerHTML,'tour');
}
async function start(){
 try{
   await connect(accountChanged);
   scope=account.id||'';
   if(scope)accountPreference('account');
   needsChoice=!scope&&accountPreference()==='account';
   const expectedScope=scope,initial=await load(expectedScope);
   if(expectedScope!==scope||scope!==(account.id||''))return;
   if(initial.assistantMode==='vision'&&!initial.onboarded&&!initial.touring&&!await recognitionInstalled()){
    // Let a first-time user recover an evicted installation before any picker.
    initial.assistantMode='';initial.autoIdentify=false;
   }
   if(expectedScope!==scope||scope!==(account.id||''))return;
   s=initial;
   watchPictures();
   if(s.onboarded===undefined){
    s.onboarded=!!(s.started&&s.items.length>=3);
    await save();
   }
   changeDay(pendingEvening||day());chat.boot();render();friends.start();resumeDay();browserTools.boot();planPhotoSync();
   if(scope)scans.boot().then(()=>{
    resumeStudio();
    if(params.get('view')==='scans'&&readyView()&&!dialog.open){
     history.replaceState(history.state,'',location.pathname);openScans();
    }
   }).catch(report);
   if(params.get('assistant')==='chatgpt'){
    const url=new URL(location.href);url.searchParams.delete('assistant');history.replaceState(history.state,'',url);
    if(scope&&!dialog.open)chat.returnToApp().catch(report);
    else if(!scope&&!dialog.open)sheet('Retrouve ton dressing',`<p>Rouvre OPA! depuis l’icône de ton écran d’accueil, sur l’appareil qui a lancé la connexion. La liaison s’y actualise automatiquement.</p>${primary('close','Compris')}`);
   }
   try{
    const done=sessionStorage.getItem('opa-after-privacy');
    if(done){sessionStorage.removeItem('opa-after-privacy');notify(done==='closed'?'Compte supprimé.':'Dressing effacé sur cet appareil.')}
   }catch{}
 }
 catch(error){app.innerHTML='<section class="boot"><h2>Impossible d’ouvrir ton dressing</h2><p>Vérifie les autorisations de stockage de ton navigateur.</p><a href="/">Réessayer</a></section>';throw error}
 installWorker({btn,changed:ok=>{document.body.dataset.offline=ok?'ready':'failed'}});
}
function accountChanged(event){
 if(scope!==null&&(account.id||'')!==scope){
  // Supabase can change accounts from another window. Clear the visible
  // wardrobe synchronously before loading the other user's private vault.
  accountPreference('account');
  pendingWeather?.abort();clearTimeout(dayTimer);clearTimeout(photoTimer);photoTask?.abort();photoOffer=null;
  fittingQueue.cancel();scans.stop();browserTools.stop();multi.reset();chat.reset();awake.reset();scope=null;s=null;look=null;question=null;pendingEvening='';friends.reset();close();closeVault();app.replaceChildren();
  status.replaceChildren();status.classList.remove('show');
  location.replace(location.pathname);
  return;
 }
 if(!s||dialog.open||busy)return;
 if(!s.onboarded||needsChoice){
  if($('.intro')?.dataset.stage!==stage()||(event==='SETTINGS'&&account.google&&!$('#otp input')?.value))render();
 }else if(tab==='me')render();
}
navigator.serviceWorker?.addEventListener('message',ev=>{
 if(ev.data?.action==='opa-scans'){
  scans.wake();
  if(s&&readyView()&&!document.querySelector('dialog[open]'))openScans();
  else notify('Scans terminés.','','scans','Voir');
  return;
 }
 if(ev.data?.action==='opa-displayed'&&ev.data.tag==='opa-scan'){scans.wake();return}
 if(ev.data?.action==='opa-displayed')reminder.received(ev.data.tag);
 if(ev.data?.action==='opa-displayed'&&ev.data.tag==='opa-test'){
  document.documentElement.dataset.opaTest='displayed';
  const label=document.querySelector('.push-panel [data-test-status]');
  if(label)label.textContent='Test reçu sur cet appareil.';
  return;
 }
 if(ev.data?.action!=='opa-tomorrow')return;
 pendingEvening=reminderDate(ev.data.targetDay);
 if(currentSheet==='evening')close();
 openPendingEvening();
});
start();
