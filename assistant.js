import {esc as e} from './local.js?opa=a53ace45e182f1af';
import {icon} from './icons.js?opa=a53ace45e182f1af';

// A preference is never an authorization. Recheck live access when choosing
// the provider. Only the edge function can authorize an actual request.
export const choseAssistant=state=>['local','studio','iphone','vision','chat'].includes(state?.assistantMode);
export const accountNotice='Le compte ChatGPT actif n’est pas associé à ce dressing. Reconnecte un compte autorisé dans Codex.';
export const providerNotice='Le studio est joignable, mais ChatGPT ne répond pas pour le moment.';
export function imageAvailability(info){
 if(info?.personal&&info.condition==='quota')return 'Studio en pause. Les photos restent ici jusqu’à la reprise.';
 if(!info?.personal||!info.ready||info.image!==0||!info.nextImage)return '';
 const when=new Date(info.nextImage),ms=when.getTime();
 if(!Number.isFinite(ms)||ms<Date.now()-60000||ms>Date.now()+86460000)return '';
 const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(Math.ceil(ms/60000)*60000));
 return 'Prochain rendu disponible le '+date+'.';
}
export function assistantStatus({signed,online,info}){
 const configured=info?.configured===true,allowed=configured&&info?.ready===true&&(!info.personal||!info.condition||info.condition==='ready');
 const available=k=>!!(signed&&online&&allowed&&info['can'+(k==='text'?'Text':'Image')]===true&&Number.isSafeInteger(info[k])&&info[k]>0);
 const text=available('text'),image=available('image');
 const personal=!!(signed&&online&&info?.personal===true);
 const paused=info?.condition==='quota'?'limit':info?.condition==='account'?'account':info?.box?'provider':'absent';
 const code=!online?'offline':!signed?'guest':!info?'unknown':personal&&!allowed?paused:!configured?'disabled':!allowed?'denied':text||image?'ready':'limit';
 const summary={
  guest:'Connecte ton compte OPA! pour vérifier tes accès.',
  offline:'Reviens en ligne pour vérifier tes accès.',
  unknown:'Impossible de joindre le studio pour le moment.',
  absent:'Le studio est hors ligne. Tes pièces restent disponibles sur cet appareil.',
  account:accountNotice,
  provider:providerNotice,
  disabled:'Le studio en ligne n’est pas activé pour ce compte.',
  denied:'Ton compte n’a pas encore accès au studio OpenAI.',
  limit:'Aucune utilisation disponible pour le moment.',
  ready:personal?'Ton studio utilise ton compte ChatGPT, dans les limites de ton forfait.':'Tu choisis les photos à analyser. Les originaux restent sur ton appareil.'
 }[code];
 const label=k=>available(k)?'Disponible':code==='offline'?'Hors ligne':code==='guest'||code==='unknown'?'À vérifier':allowed&&info['can'+(k==='text'?'Text':'Image')]===true?'Limite atteinte':'Non activé';
 const next=personal&&['ready','limit'].includes(code)?imageAvailability(info):'';
 return {personal,text,image,code,summary:next||summary,analysis:label('text'),creation:personal&&image&&info.imagePolicy!=='provider'?info.image+(info.image===1?' rendu':' rendus'):label('image')};
}

export function assistantFrame(inline){
 return `<section data-assistant class="aiSetup" aria-label="Accès à l’intelligence artificielle">
 ${inline?`<div class="aiJewel" aria-hidden="true">${icon('spark')}</div>
 <div class="introCopy"><span class="overline">Mon IA</span><h1>Avant tes photos</h1><p>Choisis comment identifier tes vêtements.</p></div>`:''}
 <div class="aiBody" aria-live="polite"><p class="aiWaiting" role="status">Vérification des accès…</p></div><div data-chat-slot hidden></div></section>`;
}
export function assistantPanel({status,btn,primary,mode,inline,automatic=false,autoFitting=false,count=0,installed=false}){
 const {code,summary,analysis,creation,text,image,personal}=status;
 const chip=(pic,name,ok,label)=>`<div class="aiLine">${icon(pic)}<span>${name}</span><small class="${ok?'yes':''}">${e(label)}</small></div>`;
 const ready=code==='ready',guest=code==='guest';
 const restore=mode==='vision'&&!installed,selected=mode==='vision'&&automatic&&installed;
 const enter=code==='checking'?'':guest?btn('account','Me connecter à OPA!','Me connecter à OPA!','link'):ready?primary('assistantUse',inline?'Continuer':personal?mode==='studio'&&!inline?'Enregistrer':'Utiliser ChatGPT':'Utiliser OpenAI','check'):code!=='offline'?btn('assistantRefresh','Vérifier à nouveau',icon('repeat')+'Vérifier à nouveau','link'):'';

 const local=`<div class="localChoice">
 <h2>${icon('photo')} Sur cet appareil ${selected?'<small>Activé</small>':''}</h2>
 <p>${restore?'Les fichiers de reconnaissance ne sont plus disponibles hors ligne. Tes fiches sont intactes.':selected?'Le type, la couleur et les détails sont proposés à chaque ajout.':'Identifie le type, la couleur et les détails des vêtements. Tes photos restent ici.'}</p>
 ${mode==='vision'&&installed&&count?primary('read-start','Relire mes fiches','spark'):''}
 ${selected?btn('assistantVision','Vérifier le moteur local','Vérifier le moteur local','link'):primary('assistantVision',restore?'Réinstaller l’IA locale':'Activer l’IA locale','spark')}
 <small>${selected?'Disponible hors ligne · Sans envoi':installed?'Déjà installé · Sans envoi':'83 Mo à installer · Fonctionne hors ligne'}</small></div>`;
 const reason={account:'Compte à vérifier',provider:'Indisponible',absent:'Hors ligne',limit:'Limite atteinte'};
 const capabilities=`<div class="aiState" data-access="${code}">${ready?chip('photo','Conseils et analyse',text,analysis)+chip('spark','Images et essayage',image,creation):
   `<div class="aiLine">${icon('spark')}<span>${personal?'ChatGPT':'Studio OpenAI'}</span><small>${e(reason[code]||analysis)}</small></div>`}</div>`;
 const remote=`<div class="aiOnline">${personal&&ready?`<h2 class="aiPersonal">${icon('chat')} ChatGPT <small>via Codex</small></h2>`:''}${capabilities}
 ${ready||reason[code]?`<p class="${personal?'studioInfo':'aiSummary'}">${e(summary)}</p>`:''}
 ${text?`<label class="check autoRead"><input type="checkbox" data-automatic ${mode==='studio'&&automatic?'checked':''}><span>Identifier mes nouvelles pièces<small>Lors d’un ajout automatique, seule la nouvelle photo est envoyée à OpenAI.</small></span></label>`:''}
 ${image||ready&&personal&&mode==='studio'?`<label class="check autoRead"><input type="checkbox" data-auto-fit ${autoFitting?'checked':''}><span>Habiller mon avatar<small>Après 8 s sur une tenue complète, envoie ma silhouette, mon portrait et les pièces sélectionnées au studio pour un essayage. Chaque nouvelle tenue utilise un rendu.</small></span></label>`:''}
 ${autoFitting&&!ready&&code!=='checking'?btn('offFit','Désactiver les essayages automatiques','Désactiver les essayages automatiques','link'):''}
 ${enter}</div>`;
 const remoteFirst=personal||ready&&mode!=='vision';
 return `${remoteFirst?remote+`<details class="visionOption"><summary>Identifier sur cet appareil</summary>${local}</details>`:local}
 ${remoteFirst?'':remote}
 <div class="aiActions">
 ${inline||mode!=='local'&&mode!=='chat'?btn('assistantLocal',inline?'Continuer manuellement':'Saisie manuelle',inline?'Continuer manuellement':'Saisie manuelle','link'):''}
 ${!guest?btn('account','Mon compte OPA!','Mon compte OPA!','link'):''}</div>
 ${ready&&image?`<details class="aiHelp"><summary>Comment recréer une photo ?</summary>
 <p>Dans Dressing, utilise Scanner des pièces pour traiter jusqu’à six photos. Sur une fiche, indique les détails à corriger puis compare avec l’original avant d’enregistrer.</p></details>`:personal?'':`<details class="aiHelp"><summary>À propos du studio</summary><p>${e(summary)}</p></details>`}`;

}
