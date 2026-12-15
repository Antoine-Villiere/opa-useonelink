import {readRules,trouserLimit} from './stylist.js';
export const categories = {top:'Hauts',bottom:'Bas',outer:'Vestes',dress:'Robes',shoes:'Chaussures',accessory:'Accessoires'};
export const styles = {casual:'Décontracté',bureau:'Bureau',chic:'Habillé',sport:'Sport'};
export const seasons={spring:'Printemps',summer:'Été',autumn:'Automne',winter:'Hiver'};
export const uid=()=>crypto.randomUUID();
export const day=(when=new Date())=>[when.getFullYear(),String(when.getMonth()+1).padStart(2,'0'),String(when.getDate()).padStart(2,'0')].join('-');
export function shift(d,n){const date=new Date(d+'T12:00:00');date.setDate(date.getDate()+n);return day(date)}
export const esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
export const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const demo=[
 ['Pull demi-zip bicolore','top','Marine et écru','casual'],
 ['Chino','bottom','Beige','bureau'],
 ['Baskets','shoes','Blanc','casual'],
 ['Veste de ville','outer','Bleu marine','bureau'],
 ['Chemise rayée','top','Bleu ciel','bureau'],
 ['Jean droit','bottom','Bleu','casual'],
 ['Mocassins','shoes','Marron','chic'],
 ['T-shirt','top','Écru','casual'],
 ['Casquette','accessory','Bleu marine','casual'],
 ['Blazer','outer','Gris','chic'],
 ['Pantalon droit','bottom','Noir','chic'],
 ['Robe longue','dress','Noir','chic'],
 ['Sac','accessory','Camel','chic'],
 ['Chemise','top','Blanc','chic']
].map(([name,category,color,style],i)=>({name,category,color,style,id:'d'+i,notes:'',brand:'',seasons:[],size:'',image:'',available:true}));
const newData=()=>({items:[],history:[],trash:[],likes:[],contexts:{},demoHistory:[],demoLikes:[],started:false,theme:'system',format:'opa-1'});
let db;
export async function load(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('opa-dressing-v1',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('meta');r.result.createObjectStore('pictures')};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 const tx=db.transaction(['meta','pictures']);
 const get=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const state={...newData(),...await get(tx.objectStore('meta').get('profile'))};
 if(state.items.length||state.trash.length){
  const t=db.transaction('pictures').objectStore('pictures');
  await Promise.all([...state.items,...state.trash].map(async i=>{if(i.image===true)i.image=(await get(t.get(i.id)))||''}));
 }
 return state;
}
export function persist(state,changes=[]){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['meta','pictures'],'readwrite');
  const lite=({image,...item})=>({...item,image:!!image});
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
  for(const i of changes)if(i.image)tx.objectStore('pictures').put(i.image,i.id);
  tx.objectStore('meta').put({...state,items:state.items.map(lite),trash:state.trash.map(lite)},'profile');
 });
}
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_:.-]{1,160}$/.test(id);
const stringField=(v,n=1024)=>typeof v==='string'?v.slice(0,n).trim():'';
export function readBackup(raw,state){
 const p=JSON.parse(raw);
 if(p.format!=='opa-1'||!Array.isArray(p.items)||p.items.length>5000)throw Error('Choisis une sauvegarde OPA! au format JSON.');
 const existing=new Set([...state.items,...state.trash].map(g=>g.id)),all=new Set(existing),items=[];
 const photos=new Set(state.items.filter(i=>i.image).map(i=>i.image)),aliases=new Map();
 for(const g of p.items){
  if(!validId(g.id)||!stringField(g.name)||!Object.hasOwn(categories,g.category)||typeof g.category!=='string')throw Error('Une pièce de ce fichier est incomplète.');
  if(all.has(g.id))continue;
  if(g.image&&(typeof g.image!=='string'||g.image.length>5000000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(g.image)))throw Error('Format de photo non reconnu.');
  if(g.image&&photos.has(g.image)){
    const original=[...state.items,...items].find(o=>o.image===g.image);
    if(original&&clean(original.name)===clean(g.name)){aliases.set(g.id,original.id);continue}
  }
  all.add(g.id);
  if(g.image)photos.add(g.image);
  items.push({id:g.id,name:stringField(g.name,130),brand:stringField(g.brand,100),color:stringField(g.color,80),size:stringField(g.size,64),category:g.category,
   image:g.image||'',style:stringField(g.style,40),notes:stringField(g.notes,4000),seasons:Array.isArray(g.seasons)?g.seasons.filter(x=>typeof x==='string'&&Object.hasOwn(seasons,x)):[],
   wearRules:readRules(g.wearRules),favorite:g.favorite===true,available:g.available!==false});
 }
 const records=r=>{const arr=[];if(!Array.isArray(r))return arr;
  for(const h of r.slice(0,10000)){
   if(!h||!Array.isArray(h.ids)||!/^\d{4}-\d{2}-\d{2}$/.test(h.date)||shift(h.date,0)!==h.date)continue;
   const ids=[...new Set(h.ids.map(id=>aliases.get(id)||id).filter(id=>all.has(id)))];
   if(ids.length)arr.push({id:uid(),date:h.date,ids,mood:stringField(h.mood,180),event:stringField(h.event,150)});
  }return arr;
 };
 const dedup=(rows,arr)=>{const list=arr.slice();for(const h of rows)if(!list.some(x=>x.date===h.date&&same(x.ids,h.ids)))list.push(h);return list};
 return {items,trouserLimit:trouserLimit(state.trouserLimit??p.trouserLimit),history:dedup(records(p.history),state.history),likes:dedup(records(p.likes),state.likes),skipped:p.items.length-items.length};
}
export const same=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id));
export async function picture(file){
 const img=new Image(),src=URL.createObjectURL(file);
 try{
  img.src=src;await img.decode();
  const scale=Math.min(1,1050/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement('canvas');c.width=Math.round(scale*img.naturalWidth);c.height=Math.round(scale*img.naturalHeight);
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const out=c.toDataURL('image/jpeg',0.84);
  if(out.length<100||out.length>5000000)throw Error();
  return out;
 }catch{throw Error('Photo illisible. Essaie une photo JPEG ou PNG.')}finally{URL.revokeObjectURL(src)}
}
export async function weather(date){
 if(!navigator.geolocation)throw Error('Règle la météo manuellement sur cet appareil.');
 const {coords}=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,()=>reject(Error('Position indisponible. Tu peux régler la météo ici.')),{maximumAge:1800000,timeout:9000}));
 const u=new URL('https://api.open-meteo.com/v1/forecast');
 u.search=new URLSearchParams({latitude:coords.latitude.toFixed(2),longitude:coords.longitude.toFixed(2),timezone:'auto',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:'7'});
 const r=await fetch(u,{signal:AbortSignal.timeout(11000)});
 if(!r.ok)throw Error('Météo indisponible. Réessaie plus tard.');
 const {daily:d}=await r.json(),i=d.time.indexOf(date);
 if(i<0||d.temperature_2m_max[i]==null)throw Error('Prévisions disponibles pour les sept prochains jours.');
 return {temp:Math.round(d.temperature_2m_max[i]),rain:d.precipitation_probability_max[i]>=45,min:Math.round(d.temperature_2m_min[i]),stamp:Date.now()};
}
