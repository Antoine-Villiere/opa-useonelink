import {clean,categories,styles,seasons,day,shift,detailPreference,validId,stringField as str,readBackup,uid} from './local.js?opa=a2c25b8bac7030c8';
import {readRules,trouserLimit} from './stylist.js?opa=a2c25b8bac7030c8';
import {captures,switchAvatar} from './silhouettes.js?opa=a2c25b8bac7030c8';
import {media,digest,digestPattern,checkedImage} from './vault.js?opa=a2c25b8bac7030c8';

// OPA2: header, manifest checksum, manifest size, UTF-8 JSON and original blobs
// in order. No base64 or object URLs. Every file is verified before a single
// IDB transaction makes a restoration visible. No session or push credentials.
const MAX=768*1024*1024,chunk=1024*1024;
const magic='OPA2\r\n',sealed='OPAE2\n',encoder=new TextEncoder();
const reject=()=>{throw Error('Sauvegarde incomplète ou endommagée. Ton dressing est intact.')};
const isDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&shift(d,0)===d;
const isHash=v=>typeof v==='string'&&digestPattern.test(v);
const bounded=(v,n)=>Array.isArray(v)&&v.length<=n?v:reject();
const hashes=a=>bounded(a||[],512).map(h=>isHash(h)?h:reject());
const oneHash=h=>h?(isHash(h)?h:reject()):'';
const idOf=id=>validId(id)?id:reject();
export function references(data){
 const keys=new Set();
 for(const piece of [...data.items,...data.trash]){
  for(const k of [piece.imageHash,piece.sourceHash,...(piece.previous||[]),...(piece.closeups||[])])if(k)keys.add(k);
 }
 if(data.avatar){
  for(const record of [data.avatar,...(data.avatar.versions||[])])for(const k of captures(record))keys.add(k);
  for(const k of data.avatar.previous||[])keys.add(k);
 }
 for(const render of data.renders||[]){
  for(const frame of render.frames)keys.add(frame.hash);
  for(const k of render.sources||[])keys.add(k);
 }
 return keys;
}
function garment(g){
 if(!g||!str(g.name,130)||typeof g.category!=='string'||!Object.hasOwn(categories,g.category))reject();
 const imageHash=oneHash(g.imageHash),previous=hashes(g.previous);
 const proposal=oneHash(g.proposal);
 const closeups=hashes(g.closeups);
 if(closeups.length>6||new Set(closeups).size!==closeups.length||
    closeups.some(k=>!imageHash||k===imageHash||k===g.sourceHash||previous.includes(k)))reject();
 if(proposal&&(!previous.includes(proposal)||proposal===imageHash))reject();
 if(g.image&&!imageHash)reject();
 return {id:idOf(g.id),name:str(g.name,130),brand:str(g.brand,100),color:str(g.color,80),
  size:str(g.size,64),material:str(g.material,256),model:str(g.model,180),fit:str(g.fit,160),sku:str(g.sku,130),
  provenance:str(g.provenance,520),fingerprint:str(g.fingerprint,96),features:str(g.features,310),aliases:str(g.aliases,290),category:g.category,imageHash,sourceHash:oneHash(g.sourceHash)||imageHash,image:!!imageHash,
  previous,...(closeups.length?{closeups}:{}),studio:g.studio===true,proposal,photoReview:proposal?str(g.photoReview,420):'',
  style:typeof g.style==='string'&&Object.hasOwn(styles,g.style)?g.style:'',
  notes:str(g.notes,4000),seasons:bounded(g.seasons||[],4).filter(x=>typeof x==='string'&&Object.hasOwn(seasons,x)),
  reviewed:g.reviewed===true,askAfter:isDate(g.askAfter)?g.askAfter:'',
  waterproof:g.waterproof===true,warmth:Number.isInteger(g.warmth)&&g.warmth>=0&&g.warmth<=4?g.warmth:null,
  wearRules:readRules(g.wearRules),favorite:g.favorite===true,available:g.available!==false};
}
export function validateState(raw){
 const items=bounded(raw.items,5000).map(garment),trash=bounded(raw.trash||[],5000).map(garment);
 const wardrobe=new Set([...items,...trash].map(i=>i.id));
 if(wardrobe.size!==items.length+trash.length)reject();
 function idsOf(ids){
  const list=bounded(ids,5000);
  if(!list.length||new Set(list).size!==list.length||!list.every(id=>wardrobe.has(id)))reject();
  return list;
 }
 function records(rows){
  const seen=new Set();
  return bounded(rows||[],30000).map(r=>{
   if(!r||!isDate(r.date)||seen.has(r.id))reject();
   seen.add(r.id);
   const ids=idsOf(r.ids);
   return {id:idOf(r.id),date:r.date,ids,worn:(r.worn??true)===true&&r.date<=day(),custom:r.custom===true,
    private:r.private===true,manualIDs:bounded(r.manualIDs||[],5000).filter(id=>ids.includes(id)),
    occasion:typeof r.occasion==='string'&&Object.hasOwn(styles,r.occasion)?r.occasion:'',
    mood:str(r.mood,180),event:str(r.event,150)};
  });
 }
 const contexts={};
 for(const [d,c] of Object.entries(raw.contexts||{})){
  if(!isDate(d)||!c||typeof c!=='object')reject();
  const temp=v=>Number.isFinite(v)&&v>=-80&&v<=70?v:null;
  contexts[d]={...(c.manualWeather===true?{manualWeather:true}:{}),temp:temp(c.temp),min:temp(c.min),rain:c.rain===true,stamp:Number.isFinite(c.stamp)?c.stamp:0,
   ...(typeof c.event==='string'?{event:str(c.event,150)}:{}),...(typeof c.mood==='string'?{mood:str(c.mood,180)}:{})};
 }
 function person(a){
  if(!a?.hash)reject();
  const record={hash:oneHash(a.hash),refs:hashes(a.refs),verified:a.verified===true,
   generated:a.generated===true,partial:a.partial===true,
   ...(a.portrait?{portrait:oneHash(a.portrait)}:{}),
   ...(a.faceRef?{faceRef:oneHash(a.faceRef)}:{}),
   ...(a.reduced?.length?{reduced:hashes(a.reduced)}:{})};
  if(record.faceRef&&(record.faceRef!==record.refs[1]||record.faceRef!==record.portrait||record.faceRef===record.hash||record.faceRef===record.refs[0]))reject();
  if(record.refs.length>4||record.reduced&&record.refs.length!==record.reduced.length)reject();
  return record;
 }
 const avatar=raw.avatar?{...person(raw.avatar),previous:hashes(raw.avatar.previous)}:null;
 if(avatar&&raw.avatar.versions?.length)avatar.versions=bounded(raw.avatar.versions,100).map(person);
 const renders=bounded(raw.renders||[],5000).map(v=>{
  const frames=bounded(v.frames,72).map(f=>{
   if(!isHash(f.hash)||!Number.isInteger(f.angle)||f.angle<0||f.angle>=360)reject();
   return {angle:f.angle,hash:f.hash};
  });
  if(!frames.length||new Set(frames.map(f=>f.angle)).size!==frames.length)reject();
  return {id:idOf(v.id),ids:idsOf(v.ids),origin:v.origin==='photo'?'photo':'generated',frames,sources:hashes(v.sources),studio:['street','inside','studio'].includes(v.studio)?v.studio:'studio',
   created:isDate(v.created)?v.created:day(),partial:v.partial===true};
 });
 // Keep dedicated close-ups outside the normal image, version, silhouette
 // and outfit pools, including a restore over another local profile.
 const goods=[...items,...trash],privateViews=goods.flatMap(i=>i.closeups||[]);
 if(privateViews.length){
  const reserved=new Set(privateViews);
  if(reserved.size!==privateViews.length)reject();
  const unmarked=goods.map(({closeups,...item})=>item);
  for(const h of references({items:unmarked,trash:[],avatar,renders}))if(reserved.has(h))reject();
 }
 const history=records(raw.history);
 if(new Set(history.map(r=>r.date)).size!==history.length)reject();
 const routine=Array.isArray(raw.routine)&&raw.routine.length===7&&raw.routine.every(v=>typeof v==='string'&&Object.hasOwn(styles,v))?raw.routine:undefined;
 return {items,trash,contexts,history,revisions:records(raw.revisions),routine,likes:records(raw.likes),avatar,renders,
  ...(raw.detailPreference?{detailPreference:detailPreference(raw.detailPreference)}:{}),
  theme:['light','dark','system'].includes(raw.theme)?raw.theme:'system',
  trouserLimit:trouserLimit(raw.trouserLimit),agenda:cleanAgenda(raw.agenda),
  reminders:typeof raw.reminders==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.reminders)?raw.reminders:'22:00'};
}
function cleanAgenda(data){
 const result={};
 for(const [k,v] of Object.entries(data||{})){
  if(isDate(k)&&typeof v==='string')result[k]=str(v,150);
 }
 return result;
}
export async function backupBlob(state,onprogress=()=>{}){
 const data=validateState(state),assets=[],files=[];
 const keys=references(data);
 for(const hash of keys){
  const blob=await media(hash);
  if(await digest(blob)!==hash)reject();
  files.push(blob);assets.push({hash,mime:blob.type,size:blob.size});
  onprogress(files.length,keys.size);
 }
 const raw=encoder.encode(JSON.stringify({format:'opa-2',data,assets}));
 if(raw.length>16e6)throw Error('Le catalogue dépasse 16 Mo de métadonnées.');
 const file=new Blob([magic,await digest(raw),raw.length.toString(16).padStart(8,'0'),raw,...files],{type:'application/octet-stream'});
 if(file.size>MAX)throw Error('Cette sauvegarde dépasse la capacité de cet appareil.');
 return file;
}
async function aes(password,salt){
 if(typeof password!=='string'||password.length<10)throw Error('Utilise au moins 10 caractères.');
 const root=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},root,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const params=(header,n)=>{const iv=new Uint8Array(12);iv.set(header.subarray(22,30));
 new DataView(iv.buffer).setUint32(8,n);return {name:'AES-GCM',iv,tagLength:128,additionalData:header}};
export async function protect(blob,password){
 if(!blob.size||blob.size>MAX)reject();
 const head=new Uint8Array(34);head.set(encoder.encode(sealed));
 crypto.getRandomValues(head.subarray(6,30));
 new DataView(head.buffer).setUint32(30,blob.size);
 const key=await aes(password,head.subarray(6,22)),parts=[head];
 for(let i=0;i*chunk<blob.size;i++){
  const data=await blob.slice(i*chunk,(i+1)*chunk).arrayBuffer();
  parts.push(new Blob([await crypto.subtle.encrypt(params(head,i),key,data)]));
 }
 return new Blob(parts,{type:'application/octet-stream'});
}
async function unlock(blob,password){
 const head=new Uint8Array(await blob.slice(0,34).arrayBuffer());
 if(head.length!==34)reject();
 const size=new DataView(head.buffer).getUint32(30);
 if(size<78||size>MAX||blob.size!==34+size+16*Math.ceil(size/chunk))reject();
 const key=await aes(password,head.subarray(6,22)),parts=[];
 try{
  for(let i=0;i*chunk<size;i++){
   const data=await blob.slice(34+i*(chunk+16),34+(i+1)*(chunk+16)).arrayBuffer();
   parts.push(new Blob([await crypto.subtle.decrypt(params(head,i),key,data)]));
  }
 }catch{throw Error('Mot de passe incorrect ou sauvegarde altérée.')}
 return new Blob(parts);
}
export const locked=async file=>(await file.slice(0,6).text())===sealed;
export async function openBackup(file,state,password,onprogress=()=>{}){
 if(!file.size||file.size>MAX+100000)throw Error('Taille de sauvegarde non prise en charge.');
 if(await locked(file))file=await unlock(file,password);
 const header=await file.slice(0,78).text();
 if(!header.startsWith(magic)){
  if(file.size>110e6||!/^\s*\{/.test(header))reject();
  const legacy=readBackup(await file.text(),state);
  return {...legacy,assets:new Map(),incoming:{},updates:[]};
 }
 const size=parseInt(header.slice(70,78),16);
 if(!/^[0-9a-f]{72}$/.test(header.slice(6))||!size||size>16e6||78+size>file.size)reject();
 const json=file.slice(78,78+size);
 if(await digest(json)!==header.slice(6,70))reject();
 let manifest;
 try{manifest=JSON.parse(await json.text())}catch{reject()}
 if(manifest?.format!=='opa-2'||!manifest.data)reject();
 const data=validateState(manifest.data),needed=references(data),assets=new Map();
 let offset=78+size;
 for(const entry of bounded(manifest.assets,50000)){
  const {hash,mime,size}=entry;
  if(!needed.has(hash)||assets.has(hash)||!Number.isInteger(size)||size<=0||size>32e6||offset+size>file.size)reject();
  const part=file.slice(offset,offset+size,mime);
  if(await digest(part)!==hash)reject();
  const blob=await checkedImage(part);
  if(blob.type!==mime)reject();
  assets.set(hash,blob);
  offset+=size;onprogress(assets.size,needed.size);
 }
 if(offset!==file.size||assets.size!==needed.size)reject();
 return mergeBackup(data,state,assets);
}
function unionRules(primary,secondary){
 const rules=readRules(primary);
 for(const entry of readRules(secondary))if(!rules.some(r=>r.kind===entry.kind&&r.value===entry.value))rules.push(entry);
 return rules.slice(0,256);
}
// Frames with a common origin can gain angles in different copies of
// the archive. Only subsume an older series if every frame is unchanged.
function mergeRenders(local,incoming){
 const group=r=>JSON.stringify([r.origin,r.studio,r.ids,r.sources]);
 const look=r=>JSON.stringify([r.origin,r.studio,[...r.ids].sort(),r.sources[0]]);
 const stored=new Set(local.map(look));
 const groups=new Map(),order=[],used=new Set(),promotions=new Set();
 const covers=(a,b)=>a.frames.length>=b.frames.length&&b.frames.every(f=>a.frames.some(p=>p.angle===f.angle&&p.hash===f.hash));
 function push(v,imported){
  const k=group(v);
  if(!groups.has(k))groups.set(k,new Set());
  const indexes=groups.get(k);
  if(imported){
   for(const index of indexes)if(covers(order[index],v))return;
   for(const index of indexes)if(covers(v,order[index])){
    order[index]={...order[index],frames:v.frames,partial:order[index].partial||v.partial};return;
   }
  }
  if(used.has(v.id))v={...v,id:uid()};
  used.add(v.id);
  if(imported&&stored.has(look(v)))promotions.add(v.id);
  indexes.add(order.length);order.push(v);
 }
 local.forEach(v=>push(v,false));incoming.forEach(v=>push(v,true));
 return {renders:order,promotions};
}
const union=(a,b,key)=>{
 const seen=new Set(a.map(key));
 return a.concat(b.filter(x=>{const k=key(x);if(seen.has(k))return false;seen.add(k);return true}));
};
function avoidIdCollisions(rows){
 const seen=new Set();
 return rows.map(r=>{
  const row=seen.has(r.id)?{...r,id:uid()}:r;
  seen.add(row.id);return row;
 });
}
// The same photo can come back with a different item ID after a transfer
// from another edition. Only propose a one-to-one link for identical bytes,
// never an approximate visual match. Distinct sizes and variants stay apart.
function exactMatches(data,state){
 if(!state.items.length)return [];
 const claimed=new Set([...data.items,...data.trash].map(item=>item.id));
 const known=new Set([...state.items,...state.trash].map(item=>item.id));
 const index=new Map(),counts=new Map(),matches=[];
 const keys=i=>new Set([i.sourceHash,i.imageHash].filter(Boolean));
 for(const item of state.items)for(const hash of keys(item))index.set(hash,index.has(hash)?null:item);
 for(const item of data.items)for(const hash of keys(item))counts.set(hash,1+(counts.get(hash)||0));
 for(const item of data.items){
  if(known.has(item.id))continue;
  const candidates=new Set([...keys(item)].filter(k=>index.has(k)&&counts.get(k)===1).map(k=>index.get(k)));
  if(candidates.size!==1)continue;
  const old=[...candidates][0];
  if(!old||claimed.has(old.id)||old.category!==item.category)continue;
  if(['brand','size','sku'].some(k=>old[k]&&item[k]&&clean(old[k])!==clean(item[k])))continue;
  if(old.sourceHash&&item.sourceHash&&old.sourceHash!==item.sourceHash&&
      old.sourceHash!==item.imageHash&&item.sourceHash!==old.imageHash)continue;
  matches.push({old,item});
 }
 const totals=new Map();
 for(const match of matches)totals.set(match.old.id,(totals.get(match.old.id)||0)+1);
 return matches.filter(m=>totals.get(m.old.id)===1);
}
function remap(data,aliases){
 const id=k=>aliases.get(k)||k;
 const item=i=>({...i,id:id(i.id),wearRules:(i.wearRules||[]).map(r=>r.kind==='pair'?{...r,value:id(r.value)}:r)});
 const record=r=>({...r,ids:r.ids.map(id),...(r.manualIDs?{manualIDs:r.manualIDs.map(id)}:{})});
 return {...data,items:data.items.map(item),trash:data.trash.map(item),
  history:data.history.map(record),revisions:data.revisions.map(record),
  likes:data.likes.map(record),renders:data.renders.map(record)};
}
export function mergeBackup(data,state,assets=new Map()){
 const matches=exactMatches(data,state);
 if(!matches.length)return merge(data,state,assets);
 const choose=(excluded=new Set())=>{
  const links=matches.filter(m=>!excluded.has(m.item.id));
  const aliases=new Map(links.map(m=>[m.item.id,m.old.id]));
  const result=merge(aliases.size?remap(data,aliases):data,state,assets);
  return {...result,matches,excluded,choose};
 };
 return choose();
}
function merge(data,state,assets){
 const inventory=[...state.items,...state.trash],known=new Map(inventory.map(i=>[i.id,i]));
 const updates=[],live=new Set(state.items.map(g=>g.id));
 const items=data.items.filter(i=>{
  const old=known.get(i.id);
  if(!old)return true;
  if(!live.has(i.id))return false;
  const samePiece=old.category===i.category&&(clean(old.name)===clean(i.name)||
    !!i.sourceHash&&i.sourceHash===old.sourceHash)&&(!old.brand||!i.brand||clean(old.brand)===clean(i.brand));
  const improved={...old};
  if(samePiece){
   for(const k of ['provenance','brand','size','color','model','material','fit','sku','aliases','features']){
    if(!old[k]&&i[k])improved[k]=i[k];
   }
   // A proof photo must never be promoted into a primary or public view.
   const proof=new Set(old.closeups||[]);
   if([i.imageHash,i.sourceHash,...i.previous].some(hash=>proof.has(hash)))reject();
   const extra=(i.closeups||[]).filter(k=>!proof.has(k)&&k!==old.sourceHash&&k!==old.imageHash&&!old.previous?.includes(k));
   if(extra.length){
    if(extra.length+proof.size>6)throw Error('La fiche « '+old.name+' » dépasserait six gros plans. Aucun changement enregistré.');
    // A local choice stays last, so an import cannot redirect a later selection.
    improved.closeups=[...extra,...proof];
   }
   const rules=unionRules(old.wearRules,i.wearRules);
   if(rules.length>(old.wearRules||[]).length)improved.wearRules=rules;
   const proposal=i.proposal&&i.proposal!==old.imageHash&&!old.previous?.includes(i.proposal);
   // An archive made before a manual retouch must not undo it.
   const fresh=i.imageHash&&i.imageHash!==old.imageHash&&!old.previous?.includes(i.imageHash)&&i.imageHash!==old.sourceHash;
   if((!i.proposal&&fresh)||proposal||(!old.imageHash&&i.imageHash)){
    const chosen=proposal?old.imageHash||i.imageHash:i.imageHash;
    const previous=[...new Set([...(old.previous||[]),old.imageHash,i.imageHash,i.sourceHash,...i.previous].filter(k=>k&&k!==chosen))];
    Object.assign(improved,{image:true,imageHash:chosen,sourceHash:old.sourceHash||i.sourceHash,
     photoReview:proposal?i.photoReview:'',proposal:proposal?i.proposal:'',previous,
     studio:chosen===old.imageHash?old.studio:i.studio});
   }
  }
  if(Object.keys(improved).some(k=>improved[k]!==old[k]))updates.push(improved);
  return false;
 });
 const byDate=new Map(state.history.map(r=>[r.date,r]));
 const confirmed=data.history.filter(r=>r.worn&&byDate.get(r.date)?.worn===false);
 const local=state.renders||[];
 // Upgrade only the same avatar and the same, ordered photo sources.
 // An unrelated import must never substitute someone else's face.
 let avatar=state.avatar||data.avatar;
 const addition=data.avatar;
 if(avatar&&addition&&avatar!==addition&&avatar.hash===addition.hash){
  const identical=refs=>!!refs&&refs.length===avatar.refs.length&&refs.every((h,n)=>avatar.refs[n]===h);
  if(identical(addition.reduced))avatar={...avatar,refs:addition.refs,reduced:addition.reduced};
  if(identical(addition.refs)&&!avatar.portrait&&addition.portrait&&!addition.faceRef)avatar={...avatar,portrait:addition.portrait};
 }
 const replacement=addition&&(avatar?.hash!==addition.hash||
   addition.faceRef&&avatar.faceRef!==addition.faceRef)?addition:null;
 // Keep an unrelated face and its generated series out unless selected.
 const visible=replacement?data.renders.filter(r=>r.origin==='photo'||r.sources[0]===avatar.hash&&avatar.hash!==addition.hash):data.renders;
 const {renders,promotions}=mergeRenders(local,visible);
 const incoming={trash:union(state.trash,data.trash,x=>x.id).filter(x=>!live.has(x.id)),
  contexts:{...data.contexts,...state.contexts},agenda:{...data.agenda,...state.agenda},
  renders,avatar,
  revisions:union(state.revisions||[],data.revisions,v=>v.id),
  ...(!inventory.length?{theme:data.theme,reminders:data.reminders,routine:data.routine,
    ...(!state.detailPreference&&data.detailPreference?{detailPreference:data.detailPreference}:{})}:{})};
 return {items,incoming,assets,updates,confirmed,promotions,replacement,
  alternate:replacement?mergeRenders(local,data.renders):null,skipped:data.items.length-items.length,
  history:avoidIdCollisions(union(state.history,data.history,x=>x.date)),likes:avoidIdCollisions(union(state.likes,data.likes,x=>[...x.ids].sort().join('|'))),
  trouserLimit:trouserLimit(inventory.length?state.trouserLimit??data.trouserLimit:data.trouserLimit)};
}
export function commitState(result,state,includeUpdates=false,{acceptWorn=false,preferRenders=false,restoreAvatar=false}={}){
 // A partial consent applies to those exact existing identifiers only.
 const changed=new Map(result.updates.filter(i=>includeUpdates===true||
   (includeUpdates instanceof Set&&includeUpdates.has(i.id))).map(i=>[i.id,i]));
 const next={...state,...result.incoming,started:true,items:[...result.items,...state.items.map(g=>changed.get(g.id)||g)],
  history:result.history,likes:result.likes,trouserLimit:result.trouserLimit};
 if(acceptWorn&&result.confirmed?.length){
  const received=new Map(result.confirmed.map(r=>[r.date,r]));
  const versions=[];
  next.history=avoidIdCollisions(next.history.map(h=>{
   if(h.worn!==false||!received.has(h.date))return h;
   versions.push({...h,id:uid(),private:true});
   return {...received.get(h.date),private:true};
  }));
  next.revisions=[...versions,...next.revisions];
 }
 const replace=restoreAvatar&&result.replacement;
 if(replace){
  next.avatar=switchAvatar(state.avatar,replace);
  next.renders=result.alternate.renders;
 }
 const preferred=replace?result.alternate.promotions:result.promotions;
 if(preferRenders&&preferred?.size){
  const first=r=>preferred.has(r.id);
  next.renders=[...next.renders.filter(first),...next.renders.filter(r=>!first(r))];
 }
 // Reject over-capacity merges before a single asset has been written.
 if(result.incoming.renders)validateState(next);
 return next;
}
