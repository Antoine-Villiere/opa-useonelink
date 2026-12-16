import {esc as e,demo} from './local.js?opa=085e6de25e52405c';
import {icon} from './icons.js?opa=085e6de25e52405c';
import {assistantFrame} from './assistant.js?opa=085e6de25e52405c';
import {garment} from './illustrations.js?opa=085e6de25e52405c';
const tour=[
 ['home','Tenue','Une idée pour ta journée','Choisis la date, la météo et ton envie. Touche une pièce pour la remplacer ou dire pourquoi elle ne te convient pas.'],
 ['dressing','Dressing','Tes pièces, à ta façon','Ajoute tes photos, tes tailles et tes marques. Les commentaires précisent quand tu portes chaque vêtement.'],
 ['journal','Journal','Le fil de tes tenues','Retrouve les tenues validées et tes favoris. Touche Modifier pour corriger la date ou les pièces.'],
 ['friends','Amis','Ton cercle privé','Invite tes proches par lien ou QR code. Tu gardes la main sur chaque tenue.'],
 ['me','Moi','À toi de jouer','Choisis l’heure de ton rappel, sauvegarde ton dressing et passe en mode sombre.']
];
export const tourLength=tour.length;
const deck=()=>`<div class="welcome-art" aria-hidden="true">${[4,0,2].map(i=>'<div>'+garment(demo[i])+'</div>').join('')}</div>`;
export function welcome({state,step,account,tabs,pic,btn,primary,standalone}){
 const first=step==='signup',closet=step==='collection',index=Math.max(0,Math.min(tourLength-1,state.tourPage||0));
 const lead=first?'01':step==='assistant'?'02':closet?'03':'04';
 const top=`<div class="introTop">${first?'<span class="logo">OPA!</span>':''}${!standalone&&first?btn('install','Installer OPA!',icon('down')+'Installer','install'):`<span class="countStep">${lead} / 04</span>`}</div>
 <div class="steps" aria-label="Étape ${Number(lead)} sur 4">${[1,2,3,4].map(n=>'<i class="'+(n<=Number(lead)?'full':'')+'"></i>').join('')}</div>`;
 let inner='';
 if(first){
  const verify=!!account.pending;
  inner=`${verify?'<div class="mailArt">'+icon('mail')+'</div>':deck()}
  <div class="introCopy"><span class="overline">${verify?'Vérification':'Inscription ou connexion'}</span><h1>${verify?'Vérifie tes e-mails':'Tout ce qui te va.'}</h1>
  <p>${verify?'Saisis le code reçu à <b>'+e(account.pending)+'</b> dans cette fenêtre.':'Tes tenues selon tes envies, la météo et les pièces de ton dressing.'}</p></div>
  <form id="${verify?'verify':'otp'}" class="startForm">
  ${verify?'<label>Code de connexion<input required name="value" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,10}" maxlength="10" placeholder="Code reçu"></label>':'<label>Adresse e-mail<input required name="value" type="email" autocapitalize="none" autocomplete="email" placeholder="ton@adresse.ch"></label>'}
  <button class="primary" type="submit">${verify?'Valider le code':'Continuer par e-mail'}${icon('next')}</button></form>
  ${verify?btn('email','Modifier mon adresse','Modifier mon adresse','link'):account.google?primary('google','Continuer avec Google'):''}
  ${verify?'':btn('localStart','Continuer sur cet appareil','Continuer sans compte','link')}
  <p class="fine">${verify?'Pense aussi aux courriers indésirables.':'Première visite ? Tu recevras un code pour créer ton compte. Tes vêtements restent privés.'}</p>`;
 }else if(step==='assistant'){
  inner=assistantFrame(true);
 }else if(closet){
   const total=state.items.length,ok=total>=3;
   const slots=[0,1,2].map((i)=>{const item=state.items[i];return item?btn('edit',item.name,`<div>${pic(item)}</div><small>${e(item.name)}</small>`,'starterPiece',item.id):btn('add','Ajouter une pièce',`<div>${icon('plus')}</div><small>${['Un haut','Un bas','Des chaussures'][i]}</small>`,'starterPiece blank')});
   inner=`<div class="introCopy"><span class="overline">Mon dressing</span><h1>${ok?'C’est prêt !':'Tes premières pièces'}</h1><p>${ok?total+' pièces dans ton dressing. Découvre les cinq sections de l’app.':'Importe ta sauvegarde OPA! ou ajoute au moins trois vêtements. Une photo est facultative.'}</p></div>
   <div class="starterGrid">${slots.join('')}</div>
   <div class="stepStat">${ok?icon('check')+' Dressing prêt':total+' / 3 pièces'}</div>
   <div class="introActions">${ok?primary('visit','Découvrir OPA!','next'):primary('import','Importer mon dressing','upload')}
   ${ok&&state.assistantMode==='vision'?btn('read-start','Relire mes fiches',icon('spark')+'Relire mes fiches','secondary'):btn('add','Ajouter une pièce',icon('plus')+'Ajouter une pièce','secondary')}
   ${ok?btn('import','Importer mon dressing','Importer une sauvegarde','link'):''}
   <div class="assistantLinks">${btn('assistant','Mon IA','Mon IA','link')}${btn('account','Mon compte',account.id?'Mon compte':'Me connecter','link')}</div></div>`;
 }else{
  const [key,name,title,text]=tour[index];
  const art=key==='home'||key==='dressing'?`<div class="visitArt">${state.items.slice(0,3).map(it=>'<span>'+pic(it)+'</span>').join('')}</div>`:`<div class="visitSymbol">${icon(key==='me'?'spark':tabs[key][0])}</div>`;
  inner=`<section class="visitCard" data-section="${key}">${art}<div class="introCopy"><span class="overline">${name} · ${index+1} / ${tourLength}</span><h1>${title}</h1><p>${text}</p></div></section>
  ${key==='friends'&&account.id&&!state.onboarded?
    `<section class="f-welcome"><label class="check"><input id="optCircle" type="checkbox"><span>Partager mes tenues validées<small>Noms, couleurs et marques avec mes amis uniquement. Je peux changer d’avis pour chaque jour.</small></span></label>
     <label id="firstNameWrap" hidden>Prénom ou pseudo<input id="firstName" autocomplete="nickname" maxlength="44"></label></section>`:''}
  <div class="visitNav">${tour.map(([k,t])=>`<div class="${key===k?'here':''}">${icon(tabs[k][0])}${e(t)}</div>`).join('')}</div>
  <div class="introActions">${primary('tourNext',index===tourLength-1?'Voir ma tenue':'Suivant',index===tourLength-1?'check':'next')}${index?btn('tourBack','Précédent','Précédent','link'):''}</div>`;
 }
 return `<div class="intro shell" data-stage="${step}">${top}<div class="introBody">${inner}</div></div>`;
}
