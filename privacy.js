import {esc as e} from './local.js?opa=c64cd4163afbb389';
import {auth,account,edge} from './account.js?opa=c64cd4163afbb389';
import {eraseCurrentVault} from './vault.js?opa=c64cd4163afbb389';

export function privacyPanel({sheet,row,btn,primary,scope,finalize}){
 let owner=null,inProgress=false;
 const same=()=>owner!==null&&scope()===owner&&owner===(account.id||'');
 const check=()=>{if(!same())throw Error('Le compte ouvert a changé.')};
 const confirm=remote=>remote?'SUPPRIMER MON COMPTE':'EFFACER ICI';
 function warning(remote){
  const words=confirm(remote);
  const label=remote?'Supprimer mon compte':'Effacer ce dressing';
  sheet(label,`<section class="privacy-panel">
   <p>${remote?'Le compte <b>'+e(account.email)+'</b>, tes invitations, ton profil, tes partages, tes réactions, tes commentaires et tes rappels seront supprimés.':''}</p>
   <p>${remote?'Cette action efface aussi le dressing de ce compte sur cet appareil.':'Cette action efface le dressing ouvert, ses photos, son journal et ses réglages sur cet appareil.'}</p>
   <p class="fine">${remote?'Les autres appareils et les sauvegardes que tu as exportées conservent leurs copies.':'Tes sauvegardes, tes autres profils et les tenues déjà partagées restent intacts.'}</p>
   ${row('export','Garder une sauvegarde','down')}
   <form id="private-${remote?'closure':'wipe'}">
    <label>Pour confirmer, écris <strong>${words}</strong>
     <input required name="words" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="characters" maxlength="35"></label>
    <button type="submit" class="primary irreversible">${label} définitivement</button>
   </form>
   ${btn('close','Annuler','Annuler','quiet')}</section>`,'private');
 }
 async function accountCheck(){
  check();
  const title='Supprimer mon compte';
  sheet(title,'<p id="privacy-check" role="status">Vérification de ta connexion…</p>','private');
  const here=document.getElementById('privacy-check');
  try{
   const res=await edge('opa-me',{payload:{action:'status'}});
   if(!here.isConnected||!same())return;
   if(!res.recent)throw Error('Reconnecte-toi pour continuer.');
   warning(true);
  }catch(err){
   if(!here.isConnected||!same())return;
   if(err.code==='fresh')return sheet(title,`<p>Confirme ton identité avec un code envoyé à <b>${e(account.email)}</b>.</p>
    ${primary('privacy-code','Recevoir mon code')}${btn('close','Annuler','Annuler','quiet')}`,'private');
   sheet(title,'<p>Connexion indisponible. Vérifie le réseau ou reconnecte-toi avant de continuer.</p>'+primary('privacy-account','Réessayer'),'private');
  }
 }
 async function action(a,node){
  if(a==='privacy-code'){
   check();node.disabled=true;
   try{
    await auth('renew');
    if(node.isConnected&&same())sheet('Confirme ton identité',`<form id="private-code">
     <label>Code reçu par e-mail<input required name="code" pattern="[0-9]{6,10}" maxlength="10" inputmode="numeric" autocomplete="one-time-code"></label>
     <button class="primary">Vérifier le code</button></form>`,'private');
   }finally{node.disabled=false}
   return;
  }
  owner=scope();check();
  if(a==='privacy-account'&&owner)return accountCheck();
  if(a==='privacy-local')return warning(false);
 }
 async function submit(form,f){
  check();
  if(form.id==='private-code'){
   await auth('confirmLogin',f.code);
   if(form.isConnected&&same())return accountCheck();
   return;
  }
  const remote=form.id==='private-closure';
  if(!remote&&form.id!=='private-wipe'||remote&&!owner)return;
  const words=confirm(remote);
  if(f.words.trim()!==words)throw Error('Recopie la phrase demandée pour confirmer.');
  if(inProgress)return;
  inProgress=true;
  const dialog=form.closest('dialog');
  const note=document.createElement('p');note.setAttribute('role','status');
  note.textContent=remote?'Fermeture du compte…':'Effacement du dressing…';
  form.replaceChildren(note);
  for(const button of dialog.querySelectorAll('button'))button.disabled=true;
  let closed=false;
  try{
   if(remote){
    for(let n=0;n<125;n++){
     check();
     const res=await edge('opa-me',{payload:{confirm:words}});
     if(res.closed===true){closed=true;break}
     if(!res.more)break;
     note.textContent='Suppression des images partagées…';
    }
    if(!closed)throw Error('Certains médias restent à effacer. Reprends la fermeture depuis Mon compte.');
   }
   check();
   await eraseCurrentVault(owner,()=>{note.textContent='Ferme les autres fenêtres OPA! pour terminer.'});
   if(!same())return;
   try{
    if(owner)localStorage.removeItem('opa-read-'+owner);
    sessionStorage.removeItem('opa-invitation');
   }catch{}
   await finalize(remote);
  }catch(err){
   if(!same())return;
   if(closed){
    sheet('Compte supprimé','<p>Le dressing local n’a pas pu être effacé. Ferme les autres fenêtres OPA! puis efface les données locales du site.</p>','private');
    return;
   }
   const retry=remote?'privacy-account':'privacy-local';
   sheet('Opération interrompue',`<p>${e(err.message||'Réessaie dans un instant.')}</p>${primary(retry,'Reprendre')}`,'private');
  }finally{inProgress=false}
 }
 return {action,submit,busy:()=>inProgress};
}
