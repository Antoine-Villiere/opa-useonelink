import {icon} from './icons.js';
const providers=[
 ['ChatGPT','L’accès au forfait dans une app web hébergée nécessite un accord d’OpenAI. OPA! ne dispose pas de cet accès.','https://developers.openai.com/siwc/token-sharing-open-source'],
 ['Claude','La connexion proposée par Anthropic pour les applications tierces passe par une organisation avec facturation. OPA! ne déclenche aucun achat.','https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview'],
 ['Gemini','Le forfait Gemini personnel ne donne pas à OPA! le droit d’appeler le modèle. L’accès développeur passe par un projet Google Cloud avec facturation en Suisse.','https://ai.google.dev/gemini-api/terms#use-restrictions']
];
export function advisors({sheet,primary}){
 function open(){
  sheet('Assistants IA',`<div class="adv">
   <div class="adv-local"><b>${icon('spark')} Studio photo</b>
   <p>Ouvre une pièce puis Retouche IA. Tu peux partager sa photo avec ChatGPT et importer le résultat, ou retirer le fond sur ton appareil.</p>
   ${primary('studioDressing','Ouvrir le dressing','closet')}</div>
   <h3>Connexions automatiques</h3>
   ${providers.map(([name,why,url])=>`<details><summary><b>${name}</b><span>Indisponible</span>${icon('next')}</summary><p>${why}</p><a href="${url}" rel="noopener noreferrer" target="_blank">Conditions d’accès</a></details>`).join('')}
   <p class="fine">Les tenues sont calculées sur ton appareil. Aucune photo n’est partagée automatiquement.</p>
  </div>`,'advisors');
 }
 return {open};
}
