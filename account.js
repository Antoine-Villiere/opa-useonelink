import { createClient } from './supabase.js';
import { config } from './public-config.js';
let api;
export const account={email:'',google:false,pending:''};
export async function connect(onUpdate){
 if(!config.url||!config.key)return;
 api=createClient(config.url,config.key,{auth:{flowType:'pkce',storageKey:'opa-session-web',detectSessionInUrl:true,persistSession:true}});
 api.auth.onAuthStateChange((event,session)=>{
   account.email=session?.user?.email||'';
   if(account.email)account.pending='';
   onUpdate(event);
 });
 const r=await fetch(config.url+'/auth/v1/settings',{headers:{apikey:config.key},cache:'no-store'});
 if(r.ok){const settings=await r.json();account.google=settings.external.google===true;onUpdate('SETTINGS')}
}
export async function auth(type,value){
 if(!api||!navigator.onLine)throw Error('Une connexion internet est nécessaire.');
 let res;
 if(type==='logout')res=await api.auth.signOut({scope:'local'});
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
 if(!api||!account.email)throw Error('Connecte-toi pour accéder au cercle.');
 if(!navigator.onLine)throw Error('Reviens en ligne pour accéder au cercle.');
 const {data,error}=await api.rpc(action.startsWith('push:')?'opa_push':'opa_circle',{action:action.replace(/^push:/,''),payload});
 if(error){
  if(action.startsWith('push:'))throw Error('Les rappels sont indisponibles. Vérifie ta connexion et réessaie.');
  const text=error.code==='P0001'||error.code==='42501'?error.message:'Cercle indisponible. Réessaie plus tard.';
  throw Error(text);
 }
 return data;
}
