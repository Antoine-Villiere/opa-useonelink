import {esc as e} from './local.js';
import {icon} from './icons.js';

// A preference is never an authorization. Recheck live access when choosing
// the provider. Only the edge function can authorize an actual request.
export const choseAssistant=state=>['local','studio','iphone'].includes(state?.assistantMode);
export function assistantStatus({signed,online,info}){
 const configured=info?.configured===true,allowed=configured&&info?.ready===true;
 const available=k=>!!(signed&&online&&allowed&&info['can'+(k==='text'?'Text':'Image')]===true&&Number.isSafeInteger(info[k])&&info[k]>0);
 const text=available('text'),image=available('image');
 const code=!online?'offline':!signed?'guest':!info?'unknown':!configured?'disabled':!allowed?'denied':text||image?'ready':'limit';
 const summary={
  guest:'Connecte ton compte OPA! pour vérifier tes accès.',
  offline:'Reviens en ligne pour vérifier tes accès.',
  unknown:'Impossible de joindre le studio pour le moment.',
  disabled:'L’accès OpenAI n’est pas activé pour OPA! web.',
  denied:'Ton compte n’a pas encore accès au studio OpenAI.',
  limit:'Aucune utilisation disponible pour le moment.',
  ready:'Tu choisis les photos à analyser. Les originaux restent sur ton appareil.'
 }[code];
 const label=k=>available(k)?'Disponible':code==='offline'?'Hors ligne':code==='guest'||code==='unknown'?'À vérifier':allowed&&info['can'+(k==='text'?'Text':'Image')]===true?'Limite atteinte':'Non activé';
 return {text,image,code,summary,analysis:label('text'),creation:label('image')};
}
export const appleMobile=nav=>/iP(hone|ad|od)/.test(nav.userAgent)||nav.platform==='MacIntel'&&nav.maxTouchPoints>1;
export function assistantFrame(inline){
 return `<section data-assistant class="aiSetup" aria-label="Accès à l’intelligence artificielle">
 ${inline?`<div class="aiJewel" aria-hidden="true">${icon('spark')}</div>
 <div class="introCopy"><span class="overline">Mon IA</span><h1>Avant tes photos</h1><p>Vérifie tes accès à ChatGPT et au studio OpenAI.</p></div>`:''}
 <div class="aiBody" aria-live="polite"><p class="aiWaiting" role="status">Vérification des accès…</p></div></section>`;
}
export function assistantPanel({status,btn,primary,ios,mode,inline,automatic=false}){
 const {code,summary,analysis,creation,text,image}=status;
 const chip=(pic,name,ok,label)=>`<div class="aiLine">${icon(pic)}<span>${name}</span><small class="${ok?'yes':''}">${e(label)}</small></div>`;
 const ready=code==='ready',guest=code==='guest';
 const enter=guest?primary('account','Me connecter à OPA!','me'):ready?primary('assistantUse','Utiliser OpenAI','check'):code!=='offline'?btn('assistantRefresh','Vérifier à nouveau',icon('repeat')+'Vérifier à nouveau','secondary'):'';
 const iphone=ios?`<details class="aiNative" ${mode==='iphone'?'open':''}><summary>Connecter ChatGPT sur iPhone</summary>
 <p>Avec OPA! pour iPhone (version 37 ou ultérieure), tu peux analyser tes pièces dans l’app. Ton compte ChatGPT reste connecté uniquement là-bas.</p>
 <a class="primary" href="opa-dressing-16://studio/prepare">Ouvrir OPA! pour iPhone ${icon('next')}</a>
 <p>Une fois le fichier prêt, reviens ici. L’import reste local.</p>${btn('assistantIphone','Importer le fichier préparé','Importer le fichier préparé','secondary')}</details>`:'';
 return `<div class="aiState" data-access="${code}">${chip('photo','Conseils et analyse',text,analysis)}${chip('spark','Images et essayage',image,creation)}</div>
 <p class="aiSummary">${e(summary)}</p>
 ${text?`<label class="check autoRead"><input type="checkbox" data-automatic ${automatic?'checked':''}><span>Identifier mes nouvelles pièces<small>Chaque photo ajoutée à une fiche sera transmise à OpenAI. Sauvegardes et avatar exclus.</small></span></label>`:''}
 ${iphone}
 <details class="aiHelp"><summary>${ios?'Comment fonctionne le studio web ?':'Et mon compte ChatGPT ?'}</summary>
 <p>La connexion directe à ChatGPT n’est pas disponible dans cette version web. Le studio OpenAI utilise un accès distinct pour les images. Aucun abonnement ChatGPT n’est transféré.</p></details>
 <div class="aiActions">${enter}
 ${inline||mode!=='local'?btn('assistantLocal',inline?'Continuer sans IA':'Utiliser le mode local',inline?'Continuer sans IA':'Utiliser le mode local','link'):''}
 ${!inline&&!guest?btn('account','Mon compte OPA!','Mon compte OPA!','link'):''}</div>`;
}
