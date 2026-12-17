import {icon} from './icons.js?opa=c54384e3f25f1e66';
import {esc as e,day} from './local.js?opa=c54384e3f25f1e66';
import {account} from './account.js?opa=c54384e3f25f1e66';
import {analyse,recordDate} from './wardrobe-talk.js?opa=c54384e3f25f1e66';
import {runAI,adviserRequest,availability,capabilities,accessText} from './intelligence.js?opa=c54384e3f25f1e66';
const modes={
 consult:['Question','Comment porter un chino beige au bureau ?','Poser ma question'],
 compose:['Composer','Que porter avec mon chino au bureau ?','Chercher une tenue'],
 record:['J’ai porté','Chino beige, pull gris et bottines…','Retrouver mes pièces'],
 usage:['Bilan','','Voir mon bilan'],gaps:['À compléter','','Analyser le dressing'],
};
export function advisors({sheet,btn,pic,get,context,preview,accountView,when}){
 let result=null,controller=null,question='',mode='compose',notes=false,version=0;
 let previous='';
 const find=id=>get().items.find(i=>i.id===id);
 function cancel(){previous='';version=0;controller?.abort();controller=null;result=null;question='';notes=false}
 const onlineForms=new WeakSet();
 const onlineMode=()=>['studio','chat'].includes(get().assistantMode);
 function open(initial='compose'){
  cancel();mode=initial;render();
 }
 function access(ready,pending=false){
  if(pending)return '<div class="adv-local"><span class="adv-status" role="status">Vérification de l’accès…</span></div>';
  if(!ready)return `<div class="adv-local"><span class="adv-status">${icon('spark')} ${mode==='consult'?'Discussion indisponible':onlineMode()?'Studio indisponible · Sur cet appareil':'Sur cet appareil'}</span></div>`;
  return `<span class="adv-status">${icon('spark')} Conseils en ligne</span>
   <p class="fine">Envoi de ta demande, de la météo, du programme et des fiches avec leur fréquence d’utilisation, sans photos.</p>
   <label class="check"><input type="checkbox" name="notes" ${notes?'checked':''}> Inclure mes commentaires</label>`;
 }
 function render(){
  const online=capabilities(),can=onlineMode()&&!!online&&!accessText(online);
  const pending=onlineMode()&&!online&&!!account.id&&navigator.onLine;
  const m=modes[mode],ctx=context();
  sheet('Mon styliste',`<form id="adv-form" data-mode="${e(mode)}" class="adv">
   <div class="chips">${Object.entries(modes).filter(([n])=>n!=='consult'||can||n===mode).map(([n,[t]])=>btn('adv-mode',t,e(t),'chip '+(n===mode?'selected':''),n)).join('')}</div>
   ${previous?`<p class="adv-reference">${e(result?.answer||'')}</p>`:''}
   ${m[1]?`<label>${previous?'Précise ta demande':e(when(ctx.date))}<textarea name="prompt" maxlength="${previous?460:1000}" rows="3" placeholder="${e(previous?'Et s’il pleut à midi ?':m[1])}" ${mode==='compose'?'':'required'}>${e(question)}</textarea></label>`:''}
   <div class="adv-access">${access(can,pending)}</div>
   <button class="primary" type="submit" ${pending||mode==='consult'&&!can?'disabled':''}>${e(m[2])}</button>
   <p class="fine adv-private">${mode==='record'?'Tu valides chaque tenue avant tout changement du journal.':mode==='usage'?'Seules les tenues confirmées sont comptées.':''}</p>
   </form>`,'advisors');
  const form=document.querySelector('#adv-form');
  if(can)onlineForms.add(form);
  form.onchange=()=>{notes=!!form.elements.notes?.checked};
  if(pending)availability().then(info=>{
   if(!form.isConnected)return;
   const ready=onlineMode()&&!!info&&!accessText(info);
   if(ready)onlineForms.add(form);
   form.querySelector('.adv-access').innerHTML=access(ready);
   form.querySelector('[type=submit]').disabled=mode==='consult'&&!ready;
   if(ready&&mode!=='consult')form.querySelector('.chips').insertAdjacentHTML('afterbegin',btn('adv-mode','Question','Question','chip','consult'));
  });
 }
 function brief(i){return [i.name,i.brand,i.color,i.size].filter(Boolean).join(' · ')}
 function matched(m,n){
  const ordered=[...m.ids.map(find).filter(Boolean),...get().items.filter(g=>!m.ids.includes(g.id))];
  return `<label class="adv-match"><span data-photo="${n}" class="smallArt">${m.selected?pic(find(m.selected)):icon('search')}</span>
   <span>${e(m.phrase)}<select name="piece" data-number="${n}" required>
   <option value="">${m.ids.length?'À préciser':'Choisir dans le dressing'}</option>
   ${ordered.map((i,j)=>(m.ids.length&&j===m.ids.length?'<option disabled>──── Tout le dressing ────</option>':'')+
     `<option value="${e(i.id)}" ${m.selected===i.id?'selected':''}>${e(brief(i))}</option>`).join('')}
   <option value="!">Ne pas inclure</option></select></span></label>`;
 }
 function output(){
  const r=result,items=r.ids.map(find).filter(Boolean),list=r.matches;
  const needs=r.missing||[];
  const indoor=needs.includes('Veste')&&needs.every(n=>n==='Veste'||n==='Parapluie');
  const reminder=indoor?'Pour l’intérieur. Prévois une veste'+(needs.includes('Parapluie')?' et un parapluie':'')+' pour sortir.':
   needs.length===1&&needs[0]==='Parapluie'?'Pour la pluie, prévois un parapluie.':
   needs.length?'À compléter · '+needs.join(', '):'';
  const report=r.stats?`<div class="adv-stats">${['Jours','Portées','À découvrir'].map((v,n)=>`<div><strong>${r.stats[n]}</strong>${v}</div>`).join('')}</div>`:'';
  const mini=i=>`<span class="row"><span class="smallArt">${pic(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.color].filter(Boolean).join(' · '))}</small></span></span>`;
  sheet(list?'Vérifie les pièces':modes[mode][0],`<form class="adv" id="adv-result">
   <p class="adv-status">${icon('spark')} ${r.generated?'Conseils en ligne':'Sur cet appareil'} · ${e(when(r.date))}</p>
   ${report}${r.answer?`<p class="adv-answer">${e(r.answer)}</p>`:''}
   ${r.samples?.length&&r.stats[0]?'<h3>À redécouvrir</h3>'+r.samples.map(mini).join(''):''}
   ${list?list.map(matched).join(''):items.length?`<div class="adv-composition" aria-label="Pièces proposées">${items.map(mini).join('')}</div>`:''}
   ${reminder?`<p class="adv-weather">${e(reminder)}</p>`:''}
   ${list||items.length?`<button class="primary" type="submit">${r.action==='clarify'?'Compléter la tenue':'Voir et ajuster la tenue'}</button>`:''}
   ${list?'<p class="fine">Tu pourras ensuite la valider sur l’écran Tenue.</p>':''}
   <div class="adv-actions">${mode==='compose'&&r.choices>1&&!r.generated?btn('adv-next','Une autre idée','Une autre idée','quiet'):''}
   ${r.generated&&r.chat&&capabilities()?.personal?btn('adv-follow','Poursuivre la discussion',icon('chat')+'Poursuivre la discussion','quiet'):''}
   ${btn('adv-again','Modifier la demande','Modifier la demande','link')}</div>
   </form>`,'advisors');
  const form=document.querySelector('#adv-result');
  form.onchange=({target:el})=>{
   if(el.name!=='piece')return;
   const i=find(el.value);
   form.querySelector('[data-photo="'+el.dataset.number+'"]').innerHTML=i?pic(i):icon('search');
  };
 }
 function action(a,id){
  if(a==='adv-login')return accountView();
  if(a==='adv-check')return availability(true).then(()=>{if(document.querySelector('#adv-form')){question=document.querySelector('#adv-form textarea')?.value||'';render()}});
  if(a==='adv-follow'&&result?.generated&&result?.chat&&capabilities()?.personal){
   previous=JSON.stringify({question:question.slice(0,160),réponse:String(result.answer||'').slice(0,270)}).slice(0,470);
   mode='consult';question='';render();
   document.querySelector('#adv-form textarea')?.focus({preventScroll:true});return;
  }
  if(a==='adv-mode'){
   previous='';
   if(!Object.hasOwn(modes,id))return;
   question=mode===id?document.querySelector('#adv-form textarea')?.value||'':'';mode=id;
   render();
  }
  if(a==='adv-next'&&mode==='compose'&&result?.choices>1&&!result.generated){
   version=(version+1)%result.choices;
   result=analyse(get(),mode,question,{...context(result.date),offerChoices:true,variant:version});
   output();return;
  }
  if(a==='adv-again')render();
 }
 async function submit(form){
  if(form.id==='adv-result'){
   if(!result)return;
   const ids=result.matches?new FormData(form).getAll('piece').filter(id=>id!=='!'):result.ids;
   if(!ids.length||!ids.every(find)||ids.length>16)throw Error('Choisis de 1 à 16 pièces dans ton dressing.');
   if(new Set(ids).size!==ids.length)throw Error('Une pièce figure déjà dans cette tenue.');
   return preview({...result,ids});
  }
  question=form.elements.prompt?.value.trim()||'';
  if(!question&&['record','consult'].includes(mode))throw Error('Écris ta demande.');
  const selected=context().date;
  const date=['record','consult','compose'].includes(mode)?recordDate(question,selected):selected;
  const ctx=context(date);
  // Never upgrade an already open local form to an online request.
  const online=onlineMode()&&onlineForms.has(form);
  if(mode==='consult'&&!online)throw Error('La discussion en ligne est indisponible.');
  if(online){
   const request=adviserRequest(get(),mode,question,ctx,!!form.elements.notes?.checked);
   if(request.incomplete){result=request.incomplete;output();return}
   if(previous&&mode==='consult')request.body.prompt='Échange précédent pour contexte '+previous+'\nNouvelle demande '+question.slice(0,460);
   controller=new AbortController();
   const submit=form.querySelector('[type=submit]'),was=submit.textContent;
   submit.disabled=true;submit.classList.add('adv-thinking');submit.textContent='Je regarde ton dressing…';
   try{
    const reply=await runAI('style',request.body,controller.signal);
    if(!form.isConnected)return;
    result=request.resolve(reply);result.chat=capabilities()?.personal===true;
   }finally{submit.textContent=was;submit.classList.remove('adv-thinking');submit.disabled=false;controller=null}
  }else{
   version=0;
   result=analyse(get(),mode,question,{...ctx,variant:0,offerChoices:mode==='compose'});
   if(result.matches&&(!result.matches.length||result.matches.length>16))throw Error('Décris 1 à 16 pièces séparées par des virgules.');
  }
  output();
 }
 function review(next,which,text){
  cancel();result=next;mode=which;question=text;output();
 }
 return {open,action,submit,cancel,review};
}
