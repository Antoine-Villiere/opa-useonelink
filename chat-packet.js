// The relay only sees short-lived authenticated ciphertext. Every selection
// has a new AES key. Its local counterpart is a non-exportable CryptoKey.
import {suggest,assessLook,weeklyLimit,outfitSlot,underlayerName} from './stylist.js?opa=b6eb87464eeba18f';
import {requestContext} from './wardrobe-talk.js?opa=b6eb87464eeba18f';
const utf=new TextEncoder();
const string=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
const b64=b=>{
 let data='';
 const v=new Uint8Array(b);
 for(let i=0;i<v.length;i+=16384)data+=String.fromCharCode(...v.subarray(i,i+16384));
 return btoa(data).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
};
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const aad=(id,direction)=>utf.encode('OPA1/'+direction+'/'+id);
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
function expect(v){if(!v)throw Error('Réponse de ChatGPT non vérifiable. Ouvre une nouvelle sélection.')}
const valid=(x,max)=>typeof x==='string'&&x.length<=max&&x.trim()&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(x);
const shape=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
export async function sealSelection(seal,selection){
 const bundle=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12));
 const pub=await crypto.subtle.importKey('jwk',seal,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 expect(pub.algorithm.modulusLength===3072);
 const temp=crypto.getRandomValues(new Uint8Array(32));
 let key,wrap;
 try{
  key=await crypto.subtle.importKey('raw',temp,'AES-GCM',false,['encrypt','decrypt']);
  wrap=b64(await crypto.subtle.encrypt({name:'RSA-OAEP'},pub,temp));
 }finally{temp.fill(0)}
 const json=utf.encode(JSON.stringify(selection));
 if(json.byteLength>3060000)throw Error('La sélection est trop volumineuse. Choisis moins de photos.');
 const data=b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(bundle,'selection')},key,json));
 return {bundle,key,packet:{v:1,iv:b64(iv),wrap,data}};
}
export async function readDraft(local,row){
 const {id,packet:p}=row;
 expect(/^[a-f0-9]{64}$/.test(id)&&p?.v===1&&typeof p.iv==='string'&&p.iv.length===16&&typeof p.data==='string'&&p.data.length<=5300000);
 let json;
 try{
  json=string(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(p.iv),additionalData:aad(local.bundle,'draft/'+id)},local.key,bytes(p.data)));
 }catch{expect(false)}
 expect(id===hex(await crypto.subtle.digest('SHA-256',utf.encode(local.bundle+'|'+json))));
 const v=JSON.parse(json);
 const known=r=>typeof r==='string'&&/^p\d{1,3}$/.test(r)&&Object.hasOwn(local.refs,r);
 if(v?.action==='fiche'){
  expect(shape(v,['action','ref','categorie','nom','couleur','marque','matiere','coupe','taille']));
  expect(known(v.ref)||v.ref==='nouvelle'&&local.photoRefs.includes(v.ref));
  expect(valid(v.nom,90)&&['top','bottom','outer','dress','shoes','accessory'].includes(v.categorie));
  for(const [k,n] of Object.entries({couleur:48,marque:65,matiere:85,coupe:70,taille:24}))if(k in v)expect(valid(v[k],n));
 }else if(v?.action==='image'){
  expect(shape(v,['action','ref','type','data'])&&local.retour.includes(v.ref));
  expect(['image/png','image/webp','image/jpeg'].includes(v.type)&&typeof v.data==='string'&&v.data.length<4000000&&/^[A-Za-z0-9+/]+={0,2}$/.test(v.data));
 }else{
  expect(shape(v,['action','pieces','commentaire'])&&['conseil','tenue','journal','essayer'].includes(v.action));
  expect(v.action!=='journal'||local.journal===true);
  expect(valid(v.commentaire,420)&&Array.isArray(v.pieces)&&v.pieces.length<=16);
  expect((v.pieces.length||v.action==='conseil')&&new Set(v.pieces).size===v.pieces.length&&v.pieces.every(known));
 }
 return {...v,id};
}
const clean=(s,max)=>String(s||'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
// Explicit allow-list. Never send a whole record, calendar title, free-text
// personal note, precise location, archive hash, history row or internal ID.
export function selectionData({items,look,date,history,ctx,question,photos=[],retour=[],journal=false,stats=false,details=false}){
 if(items.length>120)throw Error('Choisis 120 pièces au maximum.');
 const refs={},inverse=new Map();
 const week=Date.parse(date)-(new Date(date+'T00:00:00Z').getUTCDay()+6)%7*86400000;
 const pieces=items.map((item,index)=>{
  const ref='p'+(index+1);
  refs[ref]=item.id;inverse.set(item.id,ref);
  const row={ref,nom:clean(item.name,110)||'Pièce',categorie:clean(item.category,22),couleur:clean(item.color,48),marque:clean(item.brand,58)};
  if(!['top','bottom','outer','dress','accessory','shoes'].includes(row.categorie))row.categorie='autre';
  row.role=underlayerName(item)||outfitSlot(item);
  const limit=weeklyLimit(item,ctx.trouserLimit);
  if(Number.isFinite(limit))row.maximumParSemaine=limit;
  if(details)Object.assign(row,{coupe:clean(item.fit,65),matiere:clean(item.material,78),taille:clean(item.size,23)});
  if(stats){
   const days=history.filter(d=>d.worn===true&&d.date<=date&&d.ids?.includes(item.id)).map(d=>d.date);
   row.ports=new Set(days).size;
   row.cetteSemaineHorsJourChoisi=new Set(days.filter(d=>d!==date&&Date.parse(d)>=week)).size;
  }
  return row;
 });
 const asRef=r=>inverse.get(r)||(['portrait','visage','nouvelle','essayage'].includes(r)?r:null);
 const included=photos.map(x=>({ref:asRef(x.id),data:x.data})).filter(x=>!!x.ref);
 const shown=look.map(k=>inverse.get(k)).filter(Boolean);
 const allow=retour.map(asRef).filter(k=>k&&k!=='visage'&&(['essayage','portrait'].includes(k)||included.some(p=>p.ref===k)));
 const weather={};
 for(const f of ['temp','min'])if(Number.isFinite(ctx[f]))weather[f]=Math.round(ctx[f]);
 if(typeof ctx.rain==='boolean')weather.rain=ctx.rain;
 const selection={v:1,jour:date,meteo:weather,question:clean(question,360),pieces,tenue:shown,photos:included,retour:allow,journal:!!journal};
 if(included.some(p=>p.ref==='visage')){
  expect(included.some(p=>p.ref==='portrait'));
  selection.referenceVisage='Utilise visage comme seule référence du visage. Reproduis le contour des joues, la mâchoire, la forme et la largeur du menton, les distances yeux-bouche-menton, la pilosité et la peau. Utilise portrait uniquement pour le corps et la posture. Ne mélange jamais les deux visages. Ne renvoie pas le visage seul.';
 }
 if(items.length>=2){
  // Share compatible groupings of already permitted refs only. No raw
  // calendar labels, reasons for a dislike, personal notes or daily log.
  const {c:style,active}=requestContext(items,{...ctx,history,date,candidates:[],variant:0},selection.question);
  const first=suggest(active,style);
  const byId=new Map(items.map(i=>[i.id,i]));
  const agreed=[],seen=new Set();
  for(const ids of [first.ids,...style.candidates]){
   if(!ids?.length||ids.some(k=>!byId.has(k)))continue;
   const key=JSON.stringify([...ids].sort());
   if(seen.has(key)||assessLook(ids.map(k=>byId.get(k)),style).length)continue;
   seen.add(key);agreed.push(ids.map(k=>inverse.get(k)));
   if(agreed.length>=4)break;
  }
  if(agreed.length)selection.accordsConseilles=agreed;
 }
 return {selection,local:{refs,date,look:look.slice(),journal:!!journal,photoRefs:included.map(x=>x.ref),retour:allow}};
}
