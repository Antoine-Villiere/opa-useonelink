// The week-long catalogue is an optional snapshot. No photos, local ids,
// calendar, timestamps, wear history, free-text notes or measurements.
import {outfitSlot,underlayerName,weeklyLimit} from './stylist.js?opa=1613c7d426b80b87';
import {categories,clean} from './local.js?opa=1613c7d426b80b87';

const clip=(text,max)=>Array.from(String(text||'').normalize('NFC')
 .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim())
 .slice(0,max).join('');
function describe(item){
 return {nom:clip(item.name,100)||'Pièce',categorie:Object.hasOwn(categories,item.category)?item.category:'autre',
  marque:clip(item.brand,55),couleur:clip(item.color,45)};
}
export function catalogData(items,limit){
 if(!Array.isArray(items)||items.length<1||items.length>120||
  new Set(items.map(i=>i.id)).size!==items.length||items.some(i=>!i.id||i.available===false||i.archived))
  throw Error('Choisis entre 1 et 120 pièces disponibles.');
 const pieces=items.map((item,i)=>{
  const desc=describe(item),row={ref:'p'+(i+1),...desc};
  // Do not classify the public entry from the contents of personal notes.
  const simple={name:desc.nom,category:desc.categorie};
  row.role=underlayerName(simple)||outfitSlot(simple);
  const maximum=weeklyLimit(simple,limit);
  if(Number.isFinite(maximum))row.maximumParSemaine=maximum;
  return row;
 });
 return {v:1,acces:'fiches',pieces,photos:[],retour:[]};
}
export function validRows(rows){
 const sizes={nom:200,categorie:16,marque:110,couleur:90};
 return Array.isArray(rows)&&rows.length>0&&rows.length<=16&&rows.every(r=>
  !!r&&typeof r==='object'&&Object.keys(r).length===4&&
  Object.entries(sizes).every(([k,max])=>typeof r[k]==='string'&&r[k].length<=max)&&!!r.nom.trim());
}
export function catalogMatches(items,rows,worn=false){
 if(!validRows(rows))throw Error('Les références ne sont plus valides.');
 const digest=d=>JSON.stringify([d.nom,d.categorie,d.marque,d.couleur].map(clean));
 const index=new Map();
 for(const i of items){
  if(!worn&&(i.available===false||i.archived))continue;
  const key=digest(describe(i));
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(i.id);
 }
 const uses=new Map();
 for(const r of rows)uses.set(digest(r),(uses.get(digest(r))||0)+1);
 return rows.map(d=>{
  const key=digest(d),ids=index.get(key)||[];
  // Duplicates, changes and missing entries always require a human choice.
  return {phrase:[d.nom,d.marque,d.couleur].filter(Boolean).join(' · '),ids,
   selected:ids.length===1&&uses.get(key)===1?ids[0]:''};
 });
}
