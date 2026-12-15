import {categories,styles,seasons,uid,day,shift,esc as e,clean,demo,load,persist,readBackup,same,picture,weather} from './local.js';
import {icon as ic} from './icons.js';
import {garment} from './illustrations.js';
import {suggest,infer,readRules,trouserLimit,contextForRule,replacements,outfitTip,layerDraft,outfitSlot,underlayerName} from './stylist.js';
import {advisors} from './advisors.js';
import {journalEditor} from './journal.js';
import {retouch} from './retouch.js';
import {reminders} from './push.js';
import {welcome,tourLength} from './welcome.js';
import {auth,account,connect,rpc} from './account.js';
const $=s=>document.querySelector(s), app=$('#app'), dialog=$('#sheet'), status=$('#notice');
const tabs={home:['home','Tenue'],dressing:['closet','Dressing'],journal:['journal','Journal'],me:['me','Moi']};
const params=new URLSearchParams(location.search),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
let tab=Object.hasOwn(tabs,params.get('view'))?params.get('view'):'home';
let s,filter='',journal='history',date=day(),variant=0,look,editing='',toastTimer,tabFilter='',busy=false,deferred;
let returnToLook=false,originalPic='',pendingPic='',saveQueue=Promise.resolve(),currentSheet='';
let pendingEvening=params.get('day')==='tomorrow'?reminderDate(params.get('targetDay')):'';
const sysDark=matchMedia('(prefers-color-scheme: dark)');
const fake=()=>!s.started&&!s.items.length;
const items=()=>fake()?demo:s.items;
const all=()=>fake()?demo:[...s.items,...s.trash];
const hist=()=>fake()?s.demoHistory:s.history;
const likes=()=>fake()?s.demoLikes:s.likes;
const find=id=>all().find(i=>i.id===id);
const active=()=>items().filter(i=>i.available!==false);
const ctx=()=>s.contexts[date]||{};
const label=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const when=d=>d===day()?'Aujourd’hui':d===shift(day(),1)?'Demain':label(d);
const btn=(action,title,html,cl='circle',id='')=>`<button type="button" class="${cl}" data-a="${action}" data-id="${e(id)}" aria-label="${e(title)}">${html}</button>`;
const round=(action,txt,icon,id)=>btn(action,txt,ic(icon),'circle',id);
const primary=(a,t,icon='',id='')=>btn(a,t,(icon?ic(icon):'')+e(t),'primary',id);
const row=(a,t,icon,hint='',id='')=>btn(a,t,ic(icon)+`<span>${e(t)}${hint?' <small>'+e(hint)+'</small>':''}</span>`+ic('next'),'row',id);
const pic=i=>i.image?`<img src="${i.image}" loading="lazy" alt="" draggable="false">`:garment(i,outfitSlot(i));
const pieceName=i=>[i.name,i.color].filter(Boolean).join(' · ');
const tag=(v,txt,sel,act='filter')=>btn(act,txt,e(txt),'chip '+(sel===v?'selected':''),v);
function notify(msg,undo){
 clearTimeout(toastTimer);status.innerHTML=e(msg)+(undo?btn('restore','Annuler','Annuler','text',undo):'');status.classList.add('show');
 toastTimer=setTimeout(()=>status.classList.remove('show'),3600);
}
function save(changes=[]){
 const snapshot=structuredClone(s);
 const task=saveQueue.then(()=>persist(snapshot,changes));
 saveQueue=task.catch(()=>{});
 return task;
}
function theme(){
 const dark=s.theme==='dark'||s.theme!=='light'&&sysDark.matches;
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('meta[name=theme-color]').content=dark?'#131316':'#f6f5f2';
}
function close(){
 pendingPic='';incoming=null;currentSheet='';
 dialog.close();dialog.innerHTML='';dialog.removeAttribute('aria-labelledby');dialog.removeAttribute('aria-describedby');
 document.body.classList.remove('modal');
 if(pendingEvening)queueMicrotask(openPendingEvening);
}
function sheet(title,content,kind=''){
 currentSheet=kind;
 dialog.removeAttribute('aria-labelledby');dialog.removeAttribute('aria-describedby');
 dialog.innerHTML=`<div class="grip"></div><div class="sheetHead"><h2>${e(title)}</h2>${round('close','Fermer','x')}</div><div class="sheetBody">${content}</div><div role="status" class="msg"></div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;document.body.classList.add('modal');
}
dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});
dialog.addEventListener('click',ev=>{if(ev.target===dialog&&ev.clientY<dialog.getBoundingClientRect().top)close()});
function report(err){
 const message=err?.name==='QuotaExceededError'?'Espace insuffisant. Exporte ton dressing avant de continuer.':err?.name==='Error'&&err?.message?err.message:'Impossible de terminer. Réessaie dans un instant.';
 if(dialog.open&&dialog.querySelector('.msg'))dialog.querySelector('.msg').textContent=message;
 else notify(message);
}
function styleContext(){
 const c=ctx();
 const history=hist(),today=day(),common={history,trouserLimit:s.trouserLimit};
 const record=history.find(h=>h.date===date);
 // The unconfirmed suggestion is only a preference. Never write it to history.
 if(date===shift(today,1)&&!fake()&&!history.some(h=>h.date===today)){
  const now=s.contexts[today]||{};
  const prior=suggest(active(),{...common,date:today,temp:now.temp,min:now.min,rain:!!now.rain,event:now.event||'',mood:now.mood||'',variant:0});
  if(!prior.missing.length)common.preview=prior.ids;
 }
 return {...common,date,temp:c.temp,min:c.min,rain:!!c.rain,event:c.event??record?.event??'',mood:c.mood??record?.mood??'',variant};
}
function plan(keep=[]){
 return suggest(active(),{...styleContext(),keep});
}
function withLayers(ids,reason,complete=true,removed=''){
 const retained=ids.map(find).filter(i=>i&&!items().includes(i)).map(i=>({...i,archived:true}));
 const draft=layerDraft([...items(),...retained].filter(i=>i.id!==removed),styleContext(),ids,complete);
 return {...draft,reason:draft.reason||reason};
}
function changeDay(d){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||shift(d,0)!==d)return;
 date=d;editing='';variant=0;look=null;
 const rec=hist().find(h=>h.date===date);
 if(rec){
  editing=rec.id;
  const ids=rec.ids.filter(id=>find(id)),reason=rec.mood||'Ta tenue enregistrée.';
  look=date>day()?withLayers(ids,reason):{ids,reason,missing:[]};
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
 // Un rappel reçu la veille peut être ouvert après minuit.
 if(target===day()&&editing&&hist().some(h=>h.id===editing&&same(h.ids,look.ids)))look=withLayers(look.ids,look.reason);
 navigate('home');
 const pieces=look.ids.map(find).filter(Boolean);
 if(!pieces.length)return;
 const title=date===day()?'Aujourd’hui':date===shift(day(),1)?'Demain':'Ta tenue';
 const caption=look.missing.includes('Haut')?'À compléter':look.adjusted?'À valider':editing?'Tenue prévue':fake()?'Exemple':'Ta sélection';
 currentSheet='evening';
 dialog.setAttribute('aria-labelledby','evening-title');
 dialog.setAttribute('aria-describedby','evening-tip');
 dialog.innerHTML=`<section class="evening">
  <div class="eveningHead"><span>${caption}</span>${round('close','Fermer','x')}</div>
  <div class="eveningDate"><h2 id="evening-title" tabindex="-1" autofocus>${title}</h2><p>${e(label(date))}</p></div>
  <div class="spotlight">${flat(look.ids)}</div>
  <div class="eveningNote"><div>${ic('spark')}Le conseil du styliste</div>
  <p id="evening-tip">${e(outfitTip(pieces,styleContext()))}</p></div>
  ${primary('close','Voir ma tenue','next')}
 </section>`;
 dialog.showModal();dialog.scrollTop=0;document.body.classList.add('modal');
}
function stage(){
 if(s.onboarded)return '';
 if(!account.email)return 'signup';
 return s.touring&&s.items.length>=3?'tour':'collection';
}
function readyView(){return !stage()}
const advice=advisors({sheet,btn,primary,row});
const studio=retouch({notify});
const reminder=reminders({sheet,btn,row,primary,standalone,account,rpc,accountView,notify});
const entries=journalEditor({sheet,btn,row,pic,gallery,records:hist,items,find,
 async save(entry,old){
  const key=fake()?'demoHistory':'history';
  const records=old?hist().map(x=>x.id===old.id?entry:x):[entry,...hist()];
  const contexts={...s.contexts,[entry.date]:{...s.contexts[entry.date],event:entry.event,mood:entry.mood}};
  if(old&&old.date!==entry.date&&contexts[old.date]&&!records.some(h=>h.date===old.date)){
    const c=contexts[old.date];
    if(old.mood===c.mood&&old.event===c.event)contexts[old.date]={...c,event:'',mood:''};
  }
  const next={...s,[key]:records,contexts};
  await persist(next);s=next;
  if(date===old?.date||date===entry.date)changeDay(date);
  journal='history';navigate('journal');notify(old?'Tenue modifiée.':'Tenue ajoutée au journal.');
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
  return;
 }
 const content=tab==='home'?home():tab==='dressing'?wardrobe():tab==='journal'?diary():profile();
 if(pendingEvening)queueMicrotask(openPendingEvening);
 app.innerHTML=`<div class="shell page"><div class="view">${content}</div></div><nav aria-label="Navigation"><div>${Object.entries(tabs).map(([id,[icon,name]])=>btn('tab',name,ic(icon)+'<span>'+name+'</span>','navItem '+(id===tab?'active':''),id)).join('')}</div></nav>`;
}
function navigate(to){if(!Object.hasOwn(tabs,to))to='home';close();status.classList.remove('show');tab=to;render();window.scrollTo(0,0)}
function flat(ids,small=false){
 const list=ids.map(find).filter(Boolean);
 const layered=!small&&list.some(i=>outfitSlot(i)==='knit');
 return `<div class="arrange count${Math.min(list.length,6)} ${small?'mini':''}">${list.map((item,i)=>{
  const art=`<span class="art" aria-hidden="true">${pic(item)}</span>`;
  const name=layered?underlayerName(item):'';
  const badge=name?`<span class="baseName" aria-hidden="true">${name}</span>`:'';
  return small?`<span class="part">${art}</span>`:btn('piece',pieceName(item),art+badge,'part piece-'+outfitSlot(item),item.id);
 }).join('')}</div>`;
}
function home(){
 look??=plan();
 const c=ctx(),ids=look.ids,liked=likes().some(l=>same(l.ids,ids));
 const rec=hist().find(r=>r.id===editing);
 const saved=rec&&same(rec.ids,ids)&&(rec.mood||'')===(c.mood??rec.mood??'')&&(rec.event||'')===(c.event??rec.event??'');
 const datebar=`<div class="datebar">${round('prev','Jour précédent','prev')}${btn('date','Choisir le jour',`<span class="kicker">${e(date===day()||date===shift(day(),1)?label(date):date.slice(0,4))}</span><h1>${e(when(date))}</h1>`,'date')}${round('next','Jour suivant','next')}${btn('weather','Météo',ic(c.rain?'cloud':'sun')+(c.temp!=null?e(c.temp)+'°':'Météo'),'weather')}</div>`;
 if(!ids.length&&items().length)return datebar+`<section class="empty hero">${ic('shirt')}<h2>Aucune tenue compatible</h2><p>Vérifie tes envies, la disponibilité des pièces et les limites de la semaine.</p>${primary('context','Modifier mon envie','edit')}${row('rotation','Rotation du dressing','repeat')}${row('studioDressing','Voir mon dressing','closet')}</section>`;
 if(!ids.length)return datebar+`<section class="empty hero">${ic('shirt')}<h2>Ta première pièce</h2><p>Photographie un vêtement ou importe ton dressing.</p>${primary('add','Ajouter une pièce','plus')}${row('import','Importer mon dressing','upload')}</section>`;
 return datebar+`<section class="board">
 <div class="boardTop">${fake()?btn('import','Importer mon dressing',ic('upload')+'Importer mon dressing','sample'):btn('details','Voir les pièces',ic('list')+ids.length+' pièces','sample')}
 ${btn('ai','Assistants IA',ic('spark')+'IA','aiEntry')}${btn('bookmark',liked?'Retirer des favoris':'Garder la tenue',ic('bookmark',liked),'circle')}</div>
 ${flat(ids)}
 <div class="boardBottom">${btn('context','Mon envie et mon programme',ic('spark')+'<span>'+e(c.mood||c.event||'Une envie ?')+'</span>','mood')}
 ${btn('details',fake()?'Voir la tenue exemple':'Modifier la tenue',fake()?'Exemple':ic('edit')+'Modifier','quiet')}</div>
 </section>
 <div class="decide">${btn('other','Autre tenue',ic('repeat'),'another')}${primary(saved?'details':'confirm',saved?'Tenue validée':editing?'Enregistrer les changements':date>day()?'Prévoir cette tenue':'Valider ma tenue','check')}</div>
 <button class="explain" data-a="details"><span>${e(look.reason||'Une sélection à personnaliser.')}</span>${ic('next')}</button>
 ${look.missing?.length?btn('add','Compléter la tenue','À compléter · '+e(look.missing.join(', ')),'link'):''}`;
}
function gallery(list,mode='edit'){
 return `<div class="gallery">${list.map(i=>btn(mode,pieceName(i),`<span class="thumb">${pic(i)}${i.favorite?ic('bookmark',true):''}</span><strong>${e(i.name)}</strong><small>${e([i.brand,i.color].filter(Boolean).join(' · ')||categories[i.category])}</small>`,'tile '+(i.available===false?'off':''),i.id)).join('')}</div>`;
}
function subset(){
 const cards=items().filter(i=>(!tabFilter||i.category===tabFilter||tabFilter==='star'&&i.favorite)&&clean([i.name,i.brand,i.color,i.size,i.notes,i.style].join(' ')).includes(clean(filter)));
 return cards.length?gallery(cards):'<p class="muted center">Aucune pièce trouvée.</p>';
}
function wardrobe(){
 return `<div class="heading"><h1>Dressing</h1><span>${items().length} pièces</span>${round('add','Ajouter une pièce','plus')}</div>${fake()?row('import','Importer mon dressing','upload','Tu explores la collection d’essai.'):''}
 <div class="search">${ic('search')}<input type="search" id="search" placeholder="Nom, couleur, marque…" aria-label="Rechercher" value="${e(filter)}"></div>
 <div class="chips">${[['','Tout'],['star','Favoris'],...Object.entries(categories)].map(([k,v])=>tag(k,v,tabFilter)).join('')}</div>
 <div id="cards">${items().length?subset():primary('add','Ajouter ma première pièce','photo')}</div>`;
}
function diary(){
 const list=(journal==='history'?hist():likes()).slice().sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="heading"><h1>Journal</h1>${round('jr-new','Ajouter une tenue','plus')}</div><div class="chips">${tag('history','Mes tenues',journal,'journal')}${tag('likes','Enregistrées',journal,'journal')}</div>
 ${list.length?list.map((x,i)=>btn('record',(journal==='history'?'Modifier la tenue du ':'Reprendre la tenue du ')+label(x.date),flat(x.ids,true)+`<span><small>${journal==='likes'?'Favori':x.date>day()?'Prévue':'Portée'}${fake()?' · Exemple':''}</small><strong>${e(label(x.date))}</strong>${e(x.event||x.mood||x.ids.length+' pièces')}</span>`+(journal==='history'?'<span class="jr-edit">'+ic('edit')+'Modifier</span>':ic('next')),'record',x.id)).join(''):`<section class="empty">${ic(journal==='likes'?'bookmark':'journal')}<h2>${journal==='likes'?'Garde tes idées':'Ton journal commence ici'}</h2><p>${journal==='likes'?'Touche le marque-page sur une tenue pour la retrouver.':'Valide une tenue pour la retrouver et la modifier ici.'}</p>${primary('today','Voir ma tenue')}</section>`}`;
}
function profile(){
 return `<h1>Moi</h1>
 <div class="group">${row('ai','Assistants IA','spark','ChatGPT, Claude, Gemini')}${row('rotation','Rotation du dressing','repeat')}${row('push','Notifications','bell','Ma tenue du lendemain')}${row('account',account.email||'Mon compte','me',account.email?'Connecté':'Se connecter')}${!standalone?row('install','Installer sur cet appareil','down'):''}${row('share','Partager OPA!','share')}${row('replay','Revoir la visite','info')}</div>
 <h3>Mon dressing</h3><div class="group">${row('import','Importer une sauvegarde','upload',fake()?'Mode découverte':s.items.length+' pièces sur cet appareil')}${row('export','Exporter mon dressing','down')}${row('bin','Corbeille','trash',s.trash.length+' pièces')}</div>
 <h3>Apparence</h3><div class="chips">${Object.entries({system:'Auto',light:'Clair',dark:'Sombre'}).map(([k,t])=>tag(k,t,s.theme,'theme')).join('')}</div>
 <p class="fine">Tes photos et ton journal restent dans ce navigateur, même avec un compte. Exporte une sauvegarde avant de changer d’appareil ou d’effacer tes données.</p>
 <p class="fine">Météo par <a href="https://open-meteo.com/" rel="noopener" target="_blank">Open-Meteo</a> · OPA! Web 1.3</p>`;
}
function showDetails(){
 const list=look.ids.map(find).filter(Boolean);
 sheet('Ma tenue',`<p>${e(look.reason)}</p>${list.map(i=>btn('piece',i.name,`<span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.size,i.color].filter(Boolean).join(' · '))}</small></span>`+ic('swap'),'row',i.id)).join('')}${row('more','Ajouter à la tenue','plus')}${row('ai','Assistants IA','spark')}${primary('confirm',editing?'Enregistrer les changements':'Valider cette tenue','check')}`);
}
let replacing='';
function choose(id){
 replacing=id;const old=find(id);
 const others=replacements(items(),{...styleContext(),slot:old&&outfitSlot(old)},look.ids.filter(k=>k!==id)).filter(i=>!look.ids.includes(i.id));
 sheet(old?old.name:'Ajouter une pièce',`${old?`<div class="pieceIntro"><div>${pic(old)}</div><div><b>${e([old.brand,old.size].filter(Boolean).join(' · ')||old.color)}</b><p>${e(old.notes)}</p>${btn('edit','Voir la fiche','Voir la fiche','link',id)}</div></div>`:''}
 ${old&&!fake()?row('dislike','Ça ne me plaît pas','dislike','Expliquer et changer cette pièce',id):''}
 ${old&&look.ids.length>1?row('remove','Retirer de cette tenue','x','',id):''}
 <h3>${old?'Remplacer par':'Mes pièces'}</h3>${others.length?gallery(others,'swap'):row('add','Ajouter un vêtement','plus')}`);
}
function rotation(){
 const options=Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,(i+1)+' fois']));
 sheet('Rotation du dressing',`<form id="rotation">
   <p>Du lundi au dimanche, OPA! compte les tenues portées et prévues dans le journal. Une pièce compte une fois par jour.</p>
   ${select('Même pantalon par semaine','limit',options,String(trouserLimit(s.trouserLimit)))}
   <p>Un seul port par semaine pour chaque t-shirt ou chemise.</p>
   <button class="primary">Enregistrer</button></form>`);
}
function ruleText({kind,value}){
 switch(kind){
  case 'date':return 'Écarter le '+label(value)+' '+value.slice(0,4);
  case 'less':return 'Proposer moins souvent';
  case 'never':return 'Ne plus proposer';
  case 'style':return 'Éviter pour le style « '+styles[value]+' »';
  case 'season':return 'Éviter en '+seasons[value].toLowerCase();
  case 'rain':return 'Éviter sous la pluie';
  case 'hot':return 'Trop chaud dès '+value+' °C';
  case 'cold':return 'Trop léger à '+value+' °C ou moins';
  case 'pair':return 'Pas avec '+(find(value)?.name||'une ancienne pièce');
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
function install(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 sheet('Installer OPA!',`<div class="iconLine"><img src="/touch.png" width="64" height="64" alt=""><p>Ton dressing à portée de main, directement sur ton écran d’accueil.</p></div>${deferred?primary('prompt','Installer OPA!','down'):`<ol><li>${ios?'Dans Safari, touche <b>Partager</b> '+ic('share')+' ou ouvre le menu <b>…</b>.':'Sur iPhone, ouvre cette page dans <b>Safari</b> et touche <b>Partager</b> '+ic('share')+'.'}</li><li>Choisis <b>Sur l’écran d’accueil</b>.</li><li>Active <b>Ouvrir comme app web</b>, puis <b>Ajouter</b>.</li></ol>`}
 ${ios?'':'<p>Dans Chrome, utilise le menu ⋮ puis « Installer l’application » si cette option apparaît.</p>'}
 <p class="fine">Ouvre ensuite l’icône OPA! pour importer ton dressing. L’app installée et Safari peuvent conserver leurs données séparément.</p>${primary('close','Compris')}`);
}
function importView(){
 sheet('Mon dressing',`<p>Sélectionne ton fichier <b>Mon-dressing.opa.json</b> depuis Fichiers. Tes pièces et ton journal restent privés.</p>
 <label class="primary">${ic('upload')} Choisir le fichier<input class="visually" type="file" accept=".json,application/json" id="backup"></label>
 ${row('add','Ajouter des vêtements','photo','Depuis une photo ou une fiche') }${fake()&&readyView()?btn('empty','Commencer sans exemple','Commencer sans exemple','link'):''}`);
}
function accountView(){
 if(account.email)return sheet('Mon compte',`<p>${e(account.email)}</p><p class="fine">Le dressing reste sur cet appareil.</p>${primary('logout','Me déconnecter')}`,'account');
 sheet('Mon compte',account.pending?`<form id="verify"><p>Ouvre le message envoyé à <b>${e(account.pending)}</b> et recopie le code ici.</p><label>Code reçu<input name="value" autocomplete="one-time-code" inputmode="numeric" required pattern="[0-9]{6,10}" maxlength="10"></label><button class="primary">Valider</button></form>${btn('email','Modifier l’adresse','Changer d’adresse','link')}`:
 `<p>Connecte-toi pour gérer tes rappels. Ton dressing reste sur cet appareil.</p><form id="otp"><label>Adresse e-mail<input name="value" type="email" required autocomplete="email" placeholder="ton@adresse.ch"></label><button class="primary">Recevoir un code</button></form><small>Si tu débutes, cette action crée ton compte OPA!.</small>${account.google?primary('google','Continuer avec Google'):''}`,'account');
}

const field=(title,name,val='',hint='',size=100)=>`<label>${title}<input name="${name}" value="${e(val)}" placeholder="${e(hint)}" maxlength="${size}"></label>`;
const select=(title,name,values,current)=>`<label>${title}<select name="${name}">${Object.entries(values).map(([k,v])=>`<option value="${k}" ${k===current?'selected':''}>${e(v)}</option>`).join('')}</select></label>`;
function edit(i={},fromLook=false){
 returnToLook=fromLook;
 const id=i.id||'';
 originalPic=pendingPic=i.image||'';
 sheet(id?'Ma pièce':'Nouvelle pièce',`<form id="editor" data-id="${e(id)}">
 <label class="take"><div id="preview">${id?pic(i):ic('photo')}</div><span>${id?'Changer la photo':'Photo ou appareil photo'}</span><input type="file" accept="image/*" id="pieceFile" class="visually"></label>
 <div class="editTools" ${pendingPic?'':'hidden'}>${btn('retouch','Retoucher la photo avec l’IA',ic('spark')+'Retouche IA','retouchBtn')}<button type="button" data-a="undoPhoto" class="link" hidden>Annuler la retouche</button></div>
 <label>Nom<input name="name"  maxlength="130" placeholder="Chemise en lin…" value="${e(i.name)}" required></label>
 <div class="pair">${select('Catégorie','category',categories,i.category)}${field('Couleur','color',i.color,'Écru',80)}</div>
 <label>Mon commentaire<textarea name="notes" maxlength="4000" rows="2" placeholder="Je la porte en été, plutôt casual…">${e(i.notes)}</textarea></label>
 <p class="fine" id="classify">Les commentaires guident les propositions.</p>
 ${ruleEditor(i)}
 <details ${id?'open':''}><summary>Détails et préférences</summary>
 <div class="pair">${field('Marque','brand',i.brand)}${field('Taille','size',i.size)}</div>
 ${select('Style','style',{'':'À déduire',...styles},i.style)}
 <fieldset><legend>Saisons</legend>${Object.entries(seasons).map(([k,v])=>`<label class="check"><input type="checkbox" value="${k}" name="season" ${i.seasons?.includes(k)?'checked':''}>${v}</label>`).join('')}</fieldset>
 <label class="check"><input type="checkbox" name="favorite" ${i.favorite?'checked':''}>Favori</label>
 <label class="check"><input type="checkbox" name="available" ${i.available===false?'':'checked'}>Disponible</label></details>
 <button class="primary" type="submit">${id&&!fake()?'Enregistrer':'Ajouter au dressing'}</button>
 ${id?btn('discard','Supprimer cette pièce',ic('trash')+'Supprimer cette pièce','danger',id):''}
 </form>`,'editor');
 if(id)dialog.querySelector('.sheetHead [data-a=close]').insertAdjacentHTML('beforebegin',btn('savePiece','Enregistrer la pièce','Enregistrer','doneEditor'));
}
function formWeather(){
 const c=ctx();
 sheet('Météo',`<p>${e(when(date))}${c.stamp?' · Prévisions Open-Meteo':''}</p>${primary('locate','Utiliser ma position','location')}
 <p class="fine">Une position arrondie est transmise à Open-Meteo pour cette journée. Tu peux aussi saisir la météo.</p>
 <form id="climate"><label>Température en °C<input type="number" name="temp" min="-60" max="60" placeholder="Ex. 18" value="${e(c.temp)}" required></label>
 <label class="check"><input type="checkbox" name="rain" ${c.rain?'checked':''}>Pluie prévue</label><button class="primary">Adapter la tenue</button></form>
 ${c.temp!=null?btn('noWeather','Oublier la météo','Oublier la météo','link'):''}`);
}
async function refresh(changes){
 s.contexts[date]={...ctx(),...changes};
 await save();close();variant=0;await shuffle(false);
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
 const entry={id:editing||uid(),ids:look.ids.slice(),date,mood:ctx().mood??previous?.mood??'',event:ctx().event??previous?.event??''};
 const records=previous?hist().map(r=>r.id===previous.id?entry:r):[entry,...hist()];
 const next={...s,[fake()?'demoHistory':'history']:records};
 await persist(next);s=next;editing=entry.id;look.adjusted=false;
 close();render();
 $('.board')?.classList.add('validated');
 notify(fake()?'Exemple enregistré dans le journal d’essai.':date>day()?'Tenue prévue !':'Tenue enregistrée !');
}
async function sharing(){
 const url='https://opa.useonelink.com/';
 if(navigator.share)await navigator.share({title:'OPA!',text:'Essaie OPA!, ton dressing du jour.',url});
 else{await navigator.clipboard.writeText(url);notify('Lien copié.')}
}
async function backup(){
 if(!s.items.length)return notify('Ajoute une pièce pour créer ta sauvegarde.');
 const f=new File([JSON.stringify({format:'opa-1',items:s.items,history:s.history,likes:s.likes,trouserLimit:trouserLimit(s.trouserLimit)})],'Mon-dressing.opa.json',{type:'application/json'});
 if(navigator.canShare?.({files:[f]})){await navigator.share({title:'Mon dressing privé',files:[f]});return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
let incoming=null;
async function action(a,id,node){
 if(a==='jr-new')return entries.open();
 if(a.startsWith('jr-'))return entries.action(a,id);
 if(a==='push'||a.startsWith('push-'))return reminder.action(a,node);
 if(a==='retouch'){
  const editor=$('#editor');if(!pendingPic||!editor)return;
  return studio.open({image:pendingPic,original:originalPic||pendingPic,apply:data=>{if(editor.isConnected)showPhoto(data)}});
 }
 if(a==='undoPhoto')return showPhoto(originalPic);

 if(a==='replaceRecord'){
  if(!hist().some(h=>h.id===id&&h.date===date))return;
  editing=id;return confirmOutfit();
 }
 switch(a){
 case 'close':return close();
 case 'ai':return advice.open();
 case 'studioDressing':filter='';tabFilter='';return navigate('dressing');
 case 'visit':case 'replay':{
   if(a==='visit'&&(!account.email||s.items.length<3))return;
   if(a==='replay')return reviewTour(0);
   s.touring=true;s.tourPage=0;await save();navigate('home');return;
 }
 case 'tourNext':case 'tourBack':{
   if(s.onboarded)return reviewTour(replayIndex+(a==='tourNext'?1:-1));
   if(stage()!=='tour')return;
   s.tourPage=Math.max(0,(s.tourPage||0)+(a==='tourNext'?1:-1));
   if(s.tourPage>=tourLength){s.onboarded=true;s.touring=false;s.tourPage=0;changeDay(day())}
   await save();navigate('home');return;
 }
 case 'tab':return navigate(id);
 case 'refreshApp':if(!dialog.open)location.reload();return;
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
 case 'more':return choose('');
 case 'piece':return choose(id);
 case 'dislike':return dislike(id);
 case 'rotation':return rotation();
 case 'remove':case 'swap':{
  const ids=a==='remove'?look.ids.filter(k=>k!==id):replacing?look.ids.map(k=>k===replacing?id:k):[...look.ids,id];
  look=withLayers(ids,'Ta sélection personnelle.',a!=='remove',a==='remove'?id:'');close();return render();
 }
 case 'context':return sheet('Ton envie du jour',`<form id="wish"><label>Mon humeur<textarea name="mood" rows="3" maxlength="180" placeholder="Décontracté, plutôt en bleu, sans jean…">${e(ctx().mood)}</textarea></label>${field('Mon programme','event',ctx().event,'Réunion, dîner, balade…',150)}<button class="primary">${ic('spark')} Composer ma tenue</button></form>`);
 case 'weather':return formWeather();
 case 'locate':node.textContent='Recherche de la météo…';try{const w=await weather(date);if(node.isConnected)await refresh(w)}finally{if(node.isConnected)node.textContent='Utiliser ma position'}return;
 case 'noWeather':return refresh({temp:null,min:null,rain:false,stamp:0});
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
 case 'email':account.pending='';return stage()?render():accountView();
 case 'google':case 'logout':if(a==='logout')await reminder.beforeLogout();await auth(a);close();return render();
 case 'theme':s.theme=id;await save();return render();
 case 'share':return sharing();
 case 'export':return backup();
 case 'import':return importView();
 case 'commitImport':{
   if(!incoming)return;
   const next={...s,started:true,items:[...incoming.items,...s.items],trouserLimit:incoming.trouserLimit,history:incoming.history,likes:incoming.likes};
   const added=incoming.items.length;
   await persist(next,incoming.items);s=next;incoming=null;
   filter='';tabFilter='';look=null;editing='';variant=0;
   navigate('dressing');notify(added?added+' pièces ajoutées !':'Dressing à jour.');return;
 }
 case 'empty':s.started=true;look=null;editing='';await save();return navigate('dressing');
 case 'filter':tabFilter=id;render();$('.chips .selected')?.scrollIntoView({block:'nearest',inline:'center'});return;
 case 'add':return edit({},tab==='home'&&!!look?.ids.length&&dialog.open&&readyView());
 case 'edit':return edit(find(id),tab==='home'&&!!look?.ids.length&&readyView());
 case 'discard':{
  const i=find(id);if(!i)return;
  if(fake()){demo.splice(demo.indexOf(i),1);look=null;close();render();notify('Pièce d’essai retirée.');return}
  s.items=s.items.filter(p=>p.id!==id);s.trash.unshift(i);look=null;editing='';await save();close();render();notify('Pièce dans la corbeille.',id);return;
 }
 case 'bin':return sheet('Corbeille',s.trash.length?'<p>Touche une pièce pour la restaurer.</p>'+gallery(s.trash,'restore'):'<p>La corbeille est vide.</p>');
 case 'restore':{
  const i=s.trash.find(i=>i.id===id);if(!i)return;
  s.trash=s.trash.filter(i=>i.id!==id);s.items.unshift(i);look=null;await save();close();render();notify('Pièce restaurée.');return;
 }
 }
}
async function guarded(fn){
 if(busy)return;
 busy=true;
 try{await fn()}catch(err){if(err.name!=='AbortError')report(err)}
 finally{busy=false;if(pendingEvening)openPendingEvening()}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-a]');if(!b)return;
 ev.preventDefault();if(b.dataset.a==='close')return close();
 if(b.dataset.a==='savePiece')return $('#editor')?.requestSubmit();
 guarded(()=>action(b.dataset.a,b.dataset.id,b));
});
document.addEventListener('submit',ev=>{
 ev.preventDefault();const form=ev.target;
 guarded(async()=>{
  const data=new FormData(form),f=Object.fromEntries(data);
  if(form.id==='jr-form')return entries.submit(form);
  if(form.id==='decline')return saveDislike(form,f);
  if(form.id==='rotation'){
   const next={...s,trouserLimit:trouserLimit(Number(f.limit))};
   await persist(next);s=next;changeDay(date);close();render();notify('Rotation mise à jour.');return;
  }
  if(form.id==='climate')return refresh({temp:Number(f.temp),min:null,rain:!!f.rain,stamp:0});
  if(form.id==='wish')return refresh({mood:f.mood.trim(),event:f.event.trim()});
  if(form.id==='chooseDay'){changeDay(f.date);return navigate('home')}
  if(form.id==='editor'){
   const isTest=!!form.dataset.id&&fake(),id=isTest?uid():form.dataset.id||uid();
   if(!f.name.trim())throw Error('Donne un nom à ta pièce.');
   const i={id,name:f.name.trim(),category:f.category,color:f.color.trim(),notes:f.notes.trim(),image:pendingPic,brand:f.brand.trim(),size:f.size.trim(),style:f.style,favorite:!!f.favorite,available:!!f.available,seasons:data.getAll('season')};
   const keep=new Set(data.getAll('keepRule'));
   i.wearRules=readRules(find(id)?.wearRules).filter((_,n)=>keep.has(String(n)));
   if(!isTest&&pendingPic&&s.items.some(x=>x.image===pendingPic&&x.id!==id))throw Error('Cette photo est déjà dans ton dressing.');
   {
    const next={...s,started:true,items:form.dataset.id&&!isTest?s.items.map(g=>g.id===id?i:g):[i,...s.items]};
    if(!next.items.some(x=>x.id===id))throw Error('Restaure cette pièce avant de la modifier.');
    await persist(next,[i]);s=next;
   }
   if(returnToLook&&!isTest){
    const ids=!form.dataset.id&&!look.ids.includes(i.id)?[...look.ids,i.id]:look.ids;
    look=withLayers(ids,look.reason);
    navigate('home');showDetails();return;
   }
   pendingPic='';tabFilter='';filter='';if(!editing){look=null;variant=0}
   navigate('dressing');notify(isTest?'Exemple ajouté à ton dressing !':form.dataset.id?'Pièce enregistrée.':'Nouvelle pièce ajoutée !');return;
  }
  if(['otp','verify'].includes(form.id)){
   const submit=form.querySelector('button');submit.disabled=true;
   try{
    await auth(form.id,f.value);
    if(form.id==='otp'){if(stage())render();else accountView()}
    else{close();render();window.scrollTo(0,0);if(readyView())notify('Bienvenue sur OPA!')}
   }finally{submit.disabled=false}
  }
 });
});
document.addEventListener('input',ev=>{
 const t=ev.target;
 if(t.id==='search'){filter=t.value;$('#cards').innerHTML=subset();return}
 const form=t.form;if(form?.id!=='editor')return;
 const el=form.elements;
 if(['color','style','category','season'].includes(t.name))t.dataset.manual='1';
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
 const input=ev.target,file=input.files?.[0];if(!file)return;
 guarded(async()=>{
  if(input.id==='pieceFile'){
   const image=await picture(file);if(!input.isConnected)return;
   originalPic=image;showPhoto(image);
  }
  if(input.id==='backup'){
   if(file.size>110000000)throw Error('Cette sauvegarde dépasse 110 Mo.');
   const raw=await file.text();if(!input.isConnected)return;
   try{incoming=readBackup(raw,s)}catch(err){input.value='';throw err instanceof SyntaxError?Error('Choisis le fichier JSON d’OPA!.'):err}
   const n=incoming.items.length;
   sheet('Importer mon dressing',`<p>${n} nouvelles pièces · ${incoming.history.length-s.history.length} tenues à ajouter.</p>${incoming.skipped?'<p>'+incoming.skipped+' pièces déjà présentes.</p>':''}<p>Les vêtements existants sont conservés. Les exemples restent à part.</p>${primary('commitImport','Importer','check')}`);
  }
 });
});
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();deferred=ev});
window.addEventListener('appinstalled',()=>{close();notify('OPA! est installée.')});
sysDark.addEventListener('change',()=>{if(s)theme()});
window.addEventListener('pageshow',()=>{if(s&&tab==='home'&&date===shift(day(),-1)&&!editing)render()});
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
   s=await load();
   if(s.onboarded===undefined){
    s.onboarded=!!(s.started&&s.items.length>=3);
    await save();
   }
   changeDay(pendingEvening||day());render()
 }
 catch(error){app.innerHTML='<section class="boot"><h2>Impossible d’ouvrir ton dressing</h2><p>Vérifie que le stockage est autorisé dans Safari.</p><a href="/">Réessayer</a></section>';throw error}
 if('serviceWorker' in navigator){
  let upgrading=false;
  if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(upgrading)return;
   upgrading=true;
   const bar=document.createElement('aside');
   bar.className='newVersion';
   bar.innerHTML='Une mise à jour est prête.'+btn('refreshApp','Mettre à jour','Mettre à jour','link');
   document.body.appendChild(bar);
  });
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
   let lastCheck=Date.now();
   document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&Date.now()-lastCheck>300000){lastCheck=Date.now();reg.update().catch(()=>{})}
   });
  }).catch(()=>{});
 }
 connect(event=>{
  if(event==='SIGNED_IN'&&currentSheet==='account'&&!busy){close();render();return}
  if(dialog.open||busy)return;
  if(!s.onboarded){
    if($('.intro')?.dataset.stage!==stage()||(event==='SETTINGS'&&account.google&&!$('#otp input')?.value))render();
  }else if(tab==='me')render();
 }).catch(()=>{});
}
navigator.serviceWorker?.addEventListener('message',ev=>{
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
