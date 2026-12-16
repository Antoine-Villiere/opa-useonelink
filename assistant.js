import {esc as e} from './local.js?opa=20d4b0887ccfb0c6';
import {icon} from './icons.js?opa=20d4b0887ccfb0c6';

// A preference is never an authorization. Recheck live access when choosing
// the provider. Only the edge function can authorize an actual request.
export const choseAssistant=state=>['local','studio','iphone','vision','chat'].includes(state?.assistantMode);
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

export function assistantFrame(inline){
 return `<section data-assistant class="aiSetup" aria-label="Accès à l’intelligence artificielle">
 ${inline?`<div class="aiJewel" aria-hidden="true">${icon('spark')}</div>
 <div class="introCopy"><span class="overline">Mon IA</span><h1>Avant tes photos</h1><p>Choisis comment identifier tes vêtements.</p></div>`:''}
 <div data-chat-slot hidden></div>
 <div class="aiBody" aria-live="polite"><p class="aiWaiting" role="status">Vérification des accès…</p></div></section>`;
}
export function assistantPanel({status,btn,primary,mode,inline,automatic=false,count=0,installed=false}){
 const {code,summary,analysis,creation,text,image}=status;
 const chip=(pic,name,ok,label)=>`<div class="aiLine">${icon(pic)}<span>${name}</span><small class="${ok?'yes':''}">${e(label)}</small></div>`;
 const ready=code==='ready',guest=code==='guest';
 const restore=mode==='vision'&&!installed,selected=mode==='vision'&&automatic&&installed;
 const enter=code==='checking'?'':guest?btn('account','Me connecter à OPA!','Me connecter à OPA!','link'):ready?primary('assistantUse','Utiliser OpenAI','check'):code!=='offline'?btn('assistantRefresh','Vérifier à nouveau',icon('repeat')+'Vérifier à nouveau','link'):'';

 const local=`<div class="localChoice">
 <h2>${icon('photo')} Sur cet appareil ${selected?'<small>Activé</small>':''}</h2>
 <p>${restore?'Les fichiers de reconnaissance ne sont plus disponibles hors ligne. Tes fiches sont intactes.':selected?'Le type, la couleur et les détails sont proposés à chaque ajout.':'Identifie le type, la couleur et les détails des vêtements. Tes photos restent ici.'}</p>
 ${mode==='vision'&&installed&&count?primary('read-start','Relire mes fiches','spark'):''}
 ${selected?btn('assistantVision','Vérifier le moteur local','Vérifier le moteur local','link'):primary('assistantVision',restore?'Réinstaller l’IA locale':'Activer l’IA locale','spark')}
 <small>${selected?'Disponible hors ligne · Sans envoi':installed?'Déjà installé · Sans envoi':'83 Mo à installer · Fonctionne hors ligne'}</small></div>`;
 const capabilities=`<div class="aiState" data-access="${code}">${ready?chip('photo','Conseils et analyse',text,analysis)+chip('spark','Images et essayage',image,creation):
   `<div class="aiLine">${icon('spark')}<span>Studio OpenAI</span><small>${e(analysis)}</small></div>`}</div>`;
 const remote=`<div class="aiOnline">${capabilities}
 ${ready?`<p class="aiSummary">${e(summary)}</p>`:''}
 ${text?`<label class="check autoRead"><input type="checkbox" data-automatic ${mode==='studio'&&automatic?'checked':''}><span>Identifier mes nouvelles pièces<small>Chaque photo ajoutée à une fiche sera transmise à OpenAI. Sauvegardes et avatar exclus.</small></span></label>`:''}
 ${enter}</div>`;
 const remoteFirst=ready&&mode!=='vision';
 return `${remoteFirst?remote+`<details class="visionOption"><summary>Identifier sur cet appareil</summary>${local}</details>`:local}
 ${remoteFirst?'':remote}
 <div class="aiActions">
 ${inline||mode!=='local'&&mode!=='chat'?btn('assistantLocal',inline?'Continuer manuellement':'Saisie manuelle',inline?'Continuer manuellement':'Saisie manuelle','link'):''}
 ${!guest?btn('account','Mon compte OPA!','Mon compte OPA!','link'):''}</div>
 <details class="aiHelp"><summary>Et pour générer mes images ?</summary>
 <p>Avec ton plugin privé, tu peux demander une image dans ChatGPT. Si le fichier est disponible, le plugin peut le renvoyer pour comparaison. ${ready?'Le studio peut aussi travailler dans OPA!.':e(summary)}</p>
</details>`;

}
