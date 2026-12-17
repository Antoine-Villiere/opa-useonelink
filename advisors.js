import {icon} from './icons.js?opa=b6eb87464eeba18f';
import {esc as e,day} from './local.js?opa=b6eb87464eeba18f';
import {account} from './account.js?opa=b6eb87464eeba18f';
import {analyse,recordDate} from './wardrobe-talk.js?opa=b6eb87464eeba18f';
import {runAI,adviserRequest,availability,capabilities,accessText} from './intelligence.js?opa=b6eb87464eeba18f';
const modes={
 consult:['Question','Comment porter un chino beige au bureau ?','Demander à OpenAI'],
 compose:['Composer','Que porter avec mon chino au bureau ?','Chercher une tenue'],
 record:['J’ai porté','Chino beige, pull gris et bottines…','Retrouver mes pièces'],
 usage:['Bilan','','Voir mon bilan'],gaps:['À compléter','','Analyser le dressing'],
};
export function advisors({sheet,btn,primary,row,pic,get,context,preview,accountView,when,sitePanel}){
 let result=null,controller=null,question='',mode='compose',remote=false,notes=false,version=0;
 let previous='';
 const find=id=>get().items.find(i=>i.id===id);
 function cancel(){previous='';version=0;controller?.abort();controller=null;result=null;question='';notes=remote=false}
 function open(initial='compose'){
  cancel();mode=initial;remote=initial==='consult'||['studio','chat'].includes(get().assistantMode);render();
 }
 function access(info){
  const issue=accessText(info);
  if(issue){
   if(info||!navigator.onLine||!account.id)remote=false;
   if(get().assistantMode!=='studio'&&mode!=='consult')return `<div class="adv-local"><span class="adv-status">${icon('spark')} Sur cet appareil</span>${btn('assistant','Mon IA','Mon IA','link')}</div>`;
  }
  return `<span class="adv-status">${icon('spark')} ${issue?'Sur cet appareil':info.personal?'ChatGPT via Codex':'OpenAI disponible'}</span>
  ${issue?`<p class="fine">${e(issue)}</p>${row('assistant','Mon IA','chat','ChatGPT et OpenAI')}`:
   `<label class="check"><input type="checkbox" name="remote" ${mode==='consult'?'checked disabled':remote?'checked':''}> Utiliser ${info.personal?'ChatGPT':'OpenAI'}</label>
   <div data-data ${remote||mode==='consult'?'':'hidden'}><p class="fine">OpenAI reçoit ta question, les fiches sans photo, la météo, le programme et la fréquence des ports.</p>
   <label class="check"><input type="checkbox" name="notes" ${notes?'checked':''}> Inclure mes commentaires</label></div>`}`;
 }
 function render(){
  const online=capabilities(),can=online&&!accessText(online);
  const m=modes[mode],ctx=context();
  sheet('Mon styliste',`<form id="adv-form" data-mode="${e(mode)}" class="adv">
   <div class="chips">${Object.entries(modes).filter(([n])=>n!=='consult'||can||n===mode).map(([n,[t]])=>btn('adv-mode',t,e(t),'chip '+(n===mode?'selected':''),n)).join('')}</div>
   ${previous?`<p class="adv-reference">${e(result?.answer||'')}</p>`:''}
   ${m[1]?`<label>${previous?'Précise ta demande':e(when(ctx.date))}<textarea name="prompt" maxlength="${previous?460:1000}" rows="3" placeholder="${e(previous?'Et s’il pleut à midi ?':m[1])}" ${mode==='compose'?'':'required'}>${e(question)}</textarea></label>`:''}
   <div class="adv-access">${access(online)}</div>
   <button class="primary" type="submit" ${mode==='consult'&&!can?'disabled':''}>${e(mode==='consult'&&online?.personal?'Demander à ChatGPT':m[2])}</button>
   <p class="fine adv-private">${mode==='record'?'Tu valides chaque tenue avant tout changement du journal.':mode==='usage'?'Seules les tenues confirmées sont comptées.':''}</p>
   <div data-site-tools>${sitePanel?.()||''}</div>
   ${can?btn('assistant','Mon IA','Gérer mon IA','link'):''}
   </form>`,'advisors');
  const form=document.querySelector('#adv-form');
  form.onchange=()=>{
   remote=!!form.elements.remote?.checked;notes=!!form.elements.notes?.checked;
   const info=form.querySelector('[data-data]');if(info)info.hidden=!remote;
  };
  if(!online&&account.id&&navigator.onLine)availability().then(info=>{
   if(!form.isConnected||!info)return;
   question=form.elements.prompt?.value||'';
   if(!accessText(info)){
    form.querySelector('.adv-access').innerHTML=access(info);
    if(mode==='consult'){
     const submit=form.querySelector('[type=submit]');submit.disabled=false;
     submit.textContent=info.personal?'Demander à ChatGPT':modes.consult[2];
    }
    if(mode!=='consult')form.querySelector('.chips').insertAdjacentHTML('afterbegin',btn('adv-mode','Question','Question','chip','consult'));
   }else form.querySelector('.adv-access').innerHTML=access(info);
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
   <p class="adv-status">${icon('spark')} ${r.chat?'ChatGPT':r.generated?'OpenAI':'Sur cet appareil'} · ${e(when(r.date))}</p>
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
   mode='consult';remote=true;question='';render();
   document.querySelector('#adv-form textarea')?.focus({preventScroll:true});return;
  }
  if(a==='adv-mode'){
   previous='';
   if(!Object.hasOwn(modes,id))return;
   question=mode===id?document.querySelector('#adv-form textarea')?.value||'':'';mode=id;
   remote=id==='consult'||remote;render();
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
  if(mode==='consult'||form.elements.remote?.checked){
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
