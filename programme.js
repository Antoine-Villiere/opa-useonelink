import {day,shift,esc as e,styles} from './local.js?opa=046be1f4254727b5';
import {icon} from './icons.js?opa=046be1f4254727b5';
import {climate} from './weather.js?opa=046be1f4254727b5';

const defaultWeek=['bureau','bureau','bureau','bureau','bureau','casual','casual'];
const days=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const programDate=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
export function occasion(state,date){
 const c=climate(state,date);
 const fromCalendar=state.agenda?.[date];
 const hint=Object.hasOwn(styles,fromCalendar)?styles[fromCalendar]:'';
 if(c.event!=null)return c;
 const entry=state.history?.find(r=>r.date===date);
 const event=entry?.event||(!entry?.worn?hint:'');
 return event?{...c,event}:c;
}
export function activeDays(map,now=day()){
 return Object.entries(map||{}).filter(([date,style])=>dayPattern.test(date)&&date>=now&&date<=shift(now,180)&&Object.hasOwn(styles,style))
 .sort(([a],[b])=>a.localeCompare(b));
}
export function program({get,sheet,primary,btn,row,select,update}){
 let worker,offer=null,cancel;
 function clear(){
  cancel?.();cancel=null;worker?.terminate();worker=null;offer=null;
 }
 function panel(){
  clear();
  const state=get(),week=state.routine||defaultWeek,upcoming=activeDays(state.agenda);
  sheet('Mon planning',`<div class="plan">
    <div class="group">${row('plan-file','Importer un calendrier','upload','Fichier .ics · six mois')}
    ${upcoming.length?row('plan-review','Jours particuliers','journal',upcoming.length+' date'+(upcoming.length>1?'s':'')):''}</div>
    <h3>Ma semaine habituelle</h3>
    <form id="plan-week">${week.map((v,n)=>select(days[n],'day'+n,styles,v)).join('')}
    <button class="primary">Enregistrer</button></form></div>`,'plan');
 }
 function fromFile(){
  sheet('Mon calendrier',`<p>Choisis un fichier de ton calendrier. On repère les journées qui changent ta façon de t’habiller.</p>
    <label class="primary file-pick">${icon('upload')} Choisir un fichier .ics<input type="file" class="visually" id="plan-upload" accept=".ics,text/calendar"></label>
    <p class="fine">Seuls les jours et les styles choisis sont conservés ici. Importe de nouveau le fichier si tes événements changent.</p>
    ${btn('plan','Retour au planning','Mon planning','link')}`,'plan');
 }
 async function upload(input,file){
  clear();
  if(!file.size||file.size>3e6){input.value='';throw Error('Choisis un calendrier .ics de 3 Mo maximum.')}
  const box=input.closest('dialog'),info=box.querySelector('.msg');
  input.value='';info.textContent='Lecture sur cet appareil…';
  const problem='Lecture impossible. Choisis un calendrier .ics contenant des événements.';
  try{
   const answer=await new Promise((resolve,reject)=>{
    let timer;
    const done=(e,v)=>{clearTimeout(timer);cancel=null;worker?.terminate();worker=null;e?reject(e):resolve(v)};
    cancel=()=>done(new DOMException('Fermé','AbortError'));
    worker=new Worker(new URL('./agenda-reader.js?opa=046be1f4254727b5',import.meta.url),{type:'module'});
    timer=setTimeout(()=>done(Error('Essaie un calendrier avec moins d’événements.')),7500);
    worker.onmessage=ev=>done(ev.data?.failed?Error(problem):null,ev.data);
    worker.onerror=ev=>{ev.preventDefault();done(Error(problem))};
    worker.postMessage(file);
   });
   if(!input.isConnected)return;
   const found=activeDays(answer.agenda);
   if(!found.length)throw Error('Aucune occasion reconnue dans les six prochains mois. Ta semaine reste inchangée.');
   review(Object.fromEntries(found),answer.skipped);
  }finally{
   if(input.isConnected)info.textContent='';
  }
 }
 function review(data=null,skipped=0){
  const state=get();
  const parsed=activeDays(data||state.agenda);
  offer={imported:!!data,days:parsed.map(([date])=>date)};
  const summary=data?'Seules les dates choisies remplacent les prévisions du planning.':'Ajuste chaque date ou reviens à ta semaine habituelle.';
  sheet(data?'Vérifie les occasions':'Jours particuliers',`<p>${summary} Les tenues enregistrées restent intactes.</p>
   ${skipped?`<p class="fine">${skipped} événement(s) non pris en charge.</p>`:''}
   <form id="plan-days" class="plan">
    ${parsed.map(([date,v])=>select(e(programDate(date)),date,{'':data?'Ignorer':'Semaine habituelle',...styles},v)).join('')}
    <button class="primary">${data?'Ajouter au planning':'Enregistrer'}</button>
   </form>${btn('plan','Retour au planning','Annuler','link')}`,'plan');
 }
 async function submit(id,fields){
  if(id==='plan-week'){
   const routine=days.map((_,n)=>fields['day'+n]);
   if(routine.every(k=>Object.hasOwn(styles,k)))await update({routine});
   return;
  }
  if(!offer)return;
  const agenda={...get().agenda};
  for(const date of offer.days){
   const value=fields[date];
   if(Object.hasOwn(styles,value))agenda[date]=value;
   else if(!offer.imported&&value==='')delete agenda[date];
  }
  await update({agenda});
 }
 function action(key){
  if(key==='plan-file')return fromFile();
  if(key==='plan-review')return review();
  panel();
 }
 return {action,upload,clear,submit};
}
