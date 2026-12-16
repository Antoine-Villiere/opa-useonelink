import { createClient } from './supabase.js?opa=1613c7d426b80b87';
import { config } from './public-config.js?opa=1613c7d426b80b87';
let api;
export const account={id:'',email:'',google:false,pending:''};
export async function connect(onUpdate){
 if(!config.url||!config.key)return;
 api=createClient(config.url,config.key,{auth:{flowType:'pkce',storageKey:'opa-session-web',detectSessionInUrl:true,persistSession:true}});
 let ready;
 const initial=new Promise(r=>{ready=r});
 api.auth.onAuthStateChange((event,session)=>{
   account.id=session?.user?.id||'';
   account.email=session?.user?.email||'';
   if(account.email)account.pending='';
   if(event==='INITIAL_SESSION'||event==='SIGNED_IN'||event==='SIGNED_OUT')ready();
   onUpdate(event);
 });
 if(navigator.onLine)fetch(config.url+'/auth/v1/settings',{headers:{apikey:config.key},cache:'no-store',signal:AbortSignal.timeout(8500)}).then(async r=>{
   if(!r.ok)return;
   const settings=await r.json();account.google=settings.external?.google===true;onUpdate('SETTINGS');
 }).catch(()=>{});
 await initial;
}
export async function auth(type,value){
 if(!api||!navigator.onLine)throw Error('Une connexion internet est nécessaire.');
 let res;
 if(type==='logout')res=await api.auth.signOut({scope:'local'});
 if(type==='renew'&&account.email)res=await api.auth.signInWithOtp({email:account.email,options:{shouldCreateUser:false}});
 if(type==='confirmLogin'&&account.email){
  const owner=account.id;
  res=await api.auth.verifyOtp({email:account.email,token:value.trim(),type:'email'});
  if(res.data?.user?.id!==owner)throw Error('Code invalide ou expiré.');
 }
 if(type==='google'&&account.google)res=await api.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
 if(type==='otp'){
  const email=value.trim().toLowerCase();
  res=await api.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin+'/'}});
  if(!res.error)account.pending=email;
 }
 if(type==='verify')res=await api.auth.verifyOtp({email:account.pending,token:value.trim(),type:'email'});
 if(!res||res.error)throw Error(res?.error?.status===429?'Patiente avant de réessayer.':type==='verify'?'Code invalide ou expiré.':'Connexion impossible. Réessaie dans un instant.');
 return true;
}

export async function rpc(action,payload={}){
 if(!api||!account.id)throw Error('Connecte-toi pour continuer.');
 if(!navigator.onLine)throw Error('Cette action sera disponible dès la reconnexion.');
 const owner=account.id,push=action.startsWith('push:');
 const {data,error}=await api.rpc(push?'opa_push':'opa_friends',{action:action.replace(/^(push|circle):/,''),payload});
 if(!account.id||owner!==account.id)throw Error('Compte déconnecté.');
 if(error){
  const detail=error.code==='P0001'||error.code==='42501';
  const failure=Error(detail?error.message:push?'Les rappels sont indisponibles. Vérifie ta connexion.':'Ton cercle est indisponible. Réessaie dans un instant.');
  failure.permanent=detail;
  throw failure;
 }
 return data;
}

export async function edge(name,{payload,photo,query,signal,method='POST',binary=false}={}){
 if(!['opa-media','opa-studio','opa-me','opa-chat'].includes(name))throw Error('Fonction inconnue.');
 if(!api||!account.id)throw Error('Connecte-toi pour continuer.');
 if(!navigator.onLine)throw Error('Connexion nécessaire.');
 const owner=account.id;
 const {data:{session}}=await api.auth.getSession();
 if(!session||session.user.id!==owner||owner!==account.id)throw Error('Reconnecte-toi.');
 const url=new URL(config.url+'/functions/v1/'+name);
 if(query)url.search=new URLSearchParams(query);
 const response=await fetch(url,{method,redirect:'error',cache:'no-store',credentials:'omit',
  headers:{apikey:config.key,Authorization:'Bearer '+session.access_token,...(method==='GET'?{}:{'Content-Type':photo?'image/jpeg':'application/json'})},
  body:method==='GET'?undefined:photo||JSON.stringify(payload||{}),signal:signal||AbortSignal.timeout(name==='opa-studio'?150000:23000)});
 if(owner!==account.id)throw Error('Compte déconnecté.');
 if(!response.ok){
  const {code}=await response.json().catch(()=>({}));
  const failure=Error(({login:'Reconnecte-toi pour continuer.',forbidden:'Accès indisponible pour ce compte.',
    unavailable:'Ce service est indisponible pour le moment.',configuration:'Le service IA n’est pas encore configuré.',
    not_configured:'Le service IA n’est pas encore activé.',too_many:'Tu as atteint la limite de demandes. Réessaie plus tard.',
    size:'Le fichier est trop volumineux.',photo:'La photo ne peut pas être utilisée.',not_found:'Cette tenue n’est plus disponible.',
    busy:'Un partage est déjà ouvert. Actualise pour le retrouver.',expired:'Le partage a pris fin. Choisis à nouveau les pièces à montrer.',
    linked:'Le compte est déjà relié. Actualise la liaison.',stale:name==='opa-chat'?'La sélection a changé. Actualise la liaison.':'La tenue a changé.',provider:'Le fournisseur IA ne peut pas traiter cette demande pour le moment.',
    incomplete:'La réponse reste incertaine. Précise la demande ou choisis toi-même les pièces.',
    invalid:'Vérifie ta demande et réessaie.',fresh:'Reconnecte-toi avant cette action.',
    closing:'La fermeture reste à terminer. Réessaie avec une connexion stable.'})[code]||'Service indisponible. Réessaie plus tard.');
  failure.permanent=[400,403,404,409,413,422].includes(response.status);
  failure.code=code;throw failure;
 }
 if(binary)return response.blob();
 return response.json();
}

