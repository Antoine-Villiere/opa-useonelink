// The wardrobe, source files and renders live exclusively in this installation.
// Each signed in user has a separate database. The original v1 database stays
// accessible to its local owner, without associating it with a new online user.
let db,revision=0,generation=0,queue=Promise.resolve();
const reads=new Map();
export const digestPattern=/^[a-f0-9]{64}$/;
export async function digest(bytes){
 const data=bytes instanceof Blob?await bytes.arrayBuffer():bytes;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
}
export function asDataURL(blob){
 return new Promise((resolve,reject)=>{
  const r=new FileReader();
  r.onload=()=>resolve(r.result);
  r.onerror=()=>reject(Error('Lecture de la photo impossible.'));
  r.readAsDataURL(blob);
 });
}
export function fromDataURL(value){
 const m=/^data:image\/(png|jpeg|webp);base64,/.exec(value);
 if(!m||value.length>44e6)throw Error('Format de photo non reconnu.');
 const raw=atob(value.slice(m[0].length));
 const bytes=new Uint8Array(raw.length);
 for(let n=0;n<bytes.length;n++)bytes[n]=raw.charCodeAt(n);
 return new Blob([bytes],{type:'image/'+m[1]});
}
export async function checkedImage(blob,full=false){
 if(!blob||!blob.size||blob.size>32e6)throw Error('Photo absente ou supérieure à 32 Mo.');
 const header=new Uint8Array(await blob.slice(0,32).arrayBuffer());
 const str=String.fromCharCode(...header);
 const mime=str.startsWith('\x89PNG\r\n\x1a\n')?'image/png':str.startsWith('\xff\xd8\xff')?'image/jpeg':
  str.startsWith('RIFF')&&str.slice(8,12)==='WEBP'?'image/webp':
  str.slice(4,8)==='ftyp'&&/^(heic|heix|hevc|mif1|avif)$/.test(str.slice(8,12))?(str.slice(8,12)==='avif'?'image/avif':'image/heic'):'';
 if(!mime)throw Error('Choisis une photo PNG, JPEG, WebP, HEIC ou AVIF.');
 if(full&&mime!=='image/heic'){
  const img=new Image(),url=URL.createObjectURL(blob);
  try{
   img.src=url;
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});
   if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>6e7)throw Error();
  }catch{throw Error('Photo illisible ou trop grande.')}finally{URL.revokeObjectURL(url)}
 }
 return blob.type===mime?blob:new Blob([blob],{type:mime});
}
export const request=r=>new Promise((resolve,reject)=>{
 r.onsuccess=()=>resolve(r.result);
 r.onerror=()=>reject(r.error);
});
const error=()=>Error('Ton dressing a changé dans une autre fenêtre. Rouvre OPA! avant d’enregistrer.');
function open(name){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,2);
  r.onupgradeneeded=()=>{
   for(const k of ['meta','pictures','media','queue','cache']){
    if(!r.result.objectStoreNames.contains(k))r.result.createObjectStore(k);
   }
  };
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
  r.onblocked=()=>reject(Error('Ferme les autres fenêtres OPA! puis réessaie.'));
 });
}
function get(table,key){
 if(!db)throw error();
 return request(db.transaction(table).objectStore(table).get(key));
}
export function closeVault(){
 generation++;
 const old=db;db=null;old?.close();
 reads.clear();revision=0;
 releasePictures();
}
export const version=()=>generation;
export async function readProfile(scope=''){
 if(scope&&!/^[a-zA-Z0-9_-]{1,100}$/.test(scope))throw error();
 closeVault();
 const now=generation;
 const store=await open(scope?'opa-local-'+scope:'opa-dressing-v1');
 if(now!==generation){store.close();throw error()}
 db=store;
 // Originals are always materialized from bytes, independent of Blob support.
 // In particular, a sliced file from a system picker must not be saved as a
 // lifetime-limited reference to the selected archive.
 db.onversionchange=()=>{closeVault();location.reload()};
 const state=await get('meta','profile')||{};
 if(scope)state.social=(await get('meta','shareControl'))||state.social;
 if(state.autoWeather)state.forecast=(await get('cache','weeklyWeather'))||state.forecast;
 revision=state.localRevision||0;
 if(now!==generation)throw error();
 // Migrate v1 incrementally. Keep the former files, including the original
 // unaltered v1 images. A crash before commit never invalidates those keys.
 const legacy=[...(state.items||[]),...(state.trash||[])].filter(i=>i.image&&!i.imageHash);
 if(legacy.length){
  for(const item of legacy){
   const image=typeof item.image==='string'?item.image:await get('pictures',item.id);
   if(!image)throw Error('Une photo locale manque. Le dressing original a été conservé.');
   const file=await checkedImage(fromDataURL(image));
   const hash=await digest(file);
   if(now!==generation)throw error();
   await putOne('media',hash,file);
   item.imageHash=hash;item.sourceHash=hash;item.image=true;
  }
  await storeProfile(state);
 }
 return state;
}
const invalidFile=()=>Error('Une image locale est illisible. Réimporte ta dernière sauvegarde pour la rétablir.');
const recoverBlob=value=>value?.bytes instanceof ArrayBuffer?new Blob([value.bytes],{type:value.type}):value;
export async function media(hash){
 if(!digestPattern.test(hash||''))throw Error('Référence de photo invalide.');
 if(!reads.has(hash)){
  const owner=generation;
  const promise=get('media',hash).then(async record=>{
   if(owner!==generation)throw error();
   const blob=recoverBlob(record);
   if(!(blob instanceof Blob)||!blob.size||blob.size>32e6)throw invalidFile();
   const bytes=record?.bytes instanceof ArrayBuffer?record.bytes:await blob.arrayBuffer();
   if(await digest(bytes)!==hash)throw invalidFile();
   if(owner!==generation)throw error();
   return record?.bytes instanceof ArrayBuffer?blob:new Blob([bytes],{type:blob.type});
  }).finally(()=>{if(reads.get(hash)===promise)reads.delete(hash)});
  reads.set(hash,promise);
 }
 return reads.get(hash);
}
async function putOne(table,key,value){
 const now=generation;
 if(!(value instanceof Blob)||!value.size||value.size>32e6)throw invalidFile();
 const entry={bytes:await value.arrayBuffer(),type:value.type};
 if(table==='media'&&await digest(entry.bytes)!==key)throw invalidFile();
 if(now!==generation||!db)throw error();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(table,'readwrite');
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  tx.objectStore(table).put(entry,key);
 });
 if(table==='media'){
  if(now!==generation)throw error();
  const saved=await get('media',key);
  if(!(saved?.bytes instanceof ArrayBuffer)||saved.type!==entry.type||await digest(saved.bytes)!==key)throw invalidFile();
  if(now!==generation)throw error();
 }
}
// Derived only from a confirmed local photo. This disposable index is scoped
// to one vault and one model revision, and is excluded from all exports.
const visualKey=hash=>'match:5b2301fc:1:'+hash;
const usable=d=>d instanceof Float32Array&&d.length===512&&d.every(Number.isFinite);
export async function visualIndex(owner,hashes){
 const out=new Map();
 if(!db||owner!==generation)return out;
 const keys=[...new Set(hashes.filter(k=>digestPattern.test(k)))];
 try{
  for(let start=0;start<keys.length;start+=96){
   if(!db||owner!==generation)return new Map();
   const cache=db.transaction('cache').objectStore('cache');
   await Promise.all(keys.slice(start,start+96).map(async hash=>{
    const entry=await request(cache.get(visualKey(hash)));
    if(usable(entry))out.set(hash,entry);
   }));
  }
 }catch{return new Map()}
 return owner===generation?out:new Map();
}
export function indexPhotos(owner,records){
 if(!db||owner!==generation||!records.length)return Promise.resolve();
 return new Promise(resolve=>{
  // Failure to populate an optional cache must never roll back an edit.
  try{
   const tx=db.transaction('cache','readwrite');
   tx.oncomplete=tx.onabort=()=>resolve();
   const cache=tx.objectStore('cache');
   for(const [hash,vector] of records){
    if(digestPattern.test(hash)&&usable(vector))cache.put(vector,visualKey(hash));
   }
  }catch{resolve()}
 });
}
export function rememberForecast(value){
 if(!db)return Promise.reject(error());
 const tx=db.transaction('cache','readwrite');
 return request(tx.objectStore('cache').put(value,'weeklyWeather'));
}
export async function stagePhoto(item,original,assets){
 if(original){
  const blob=await checkedImage(original);
  const hash=await digest(blob);
  if(item.sourceHash&&item.sourceHash!==hash){
   item.previous=[...new Set([...(item.previous||[]),item.sourceHash])];
  }
  item.sourceHash=hash;
  assets.set(hash,blob);
 }
 if(typeof item.image==='string'&&item.image){
  const blob=await checkedImage(fromDataURL(item.image));
  const hash=await digest(blob);
  if(item.imageHash&&item.imageHash!==hash&&item.imageHash!==item.sourceHash){
   item.previous=[...new Set([...(item.previous||[]),item.imageHash])];
  }
  item.imageHash=hash;
  item.sourceHash||=hash;
  item.image=true;
  assets.set(hash,blob);
 }
 return item;
}
// Atomically commit the profile and sharing queue only after verified media writes.
// Concurrent tabs cannot silently overwrite the other tab's journal.
export function storeProfile(state,changes=[],assets=new Map(),options={}){
 const now=generation;
 const run=async()=>{
  if(!db||now!==generation)throw error();
  for(const item of changes)await stagePhoto(item,null,assets);
  // One detached file at a time. An interrupted import can be retried
  // against its verified hashes without exposing a partially restored profile.
  let done=0;
  for(const [hash,file] of assets){
   if(!digestPattern.test(hash)||!(file instanceof Blob))throw invalidFile();
   if(generation!==now)throw error();
   const saved=await get('media',hash);
   const intact=saved?.bytes instanceof ArrayBuffer&&saved.type===file.type&&saved.bytes.byteLength===file.size&&await digest(saved.bytes)===hash;
   if(generation!==now)throw error();
   if(!intact)await putOne('media',hash,file);
   if(generation!==now)throw error();
   options.onprogress?.(++done,assets.size);
  }
  const clean=({image,...rest})=>({...rest,image:!!rest.imageHash});
  const data={...state,items:state.items.map(clean),trash:(state.trash||[]).map(clean)};
  if(now!==generation)throw error();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(['meta','queue'],'readwrite');
   const meta=tx.objectStore('meta');
   let problem;
   tx.oncomplete=()=>{if(generation===now){revision=data.localRevision;state.localRevision=revision}resolve()};
   tx.onabort=()=>reject(problem||tx.error||error());
   const req=meta.get('profile');
   req.onsuccess=()=>{
    try{
     if(generation!==now||(req.result?.localRevision||0)!==revision)throw error();
     for(const key of options.cancel||[])tx.objectStore('queue').delete(key);
     for(const task of options.enqueue||[])tx.objectStore('queue').put(task,task.key);
     data.localRevision=revision+1;
     meta.put(data,'profile');
    }catch(e){problem=e;tx.abort()}
   };
  });
 };
 const task=queue.then(run);
 queue=task.catch(()=>{});
 return task;
}
export function rememberConsent(prefs){
 if(!db)return Promise.reject(error());
 const tx=db.transaction('meta','readwrite');
 const result=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)});
 tx.objectStore('meta').put({enabled:prefs.enabled===true,epoch:prefs.epoch,targets:prefs.targets},'shareControl');
 return result;
}
export function queueAll(){
 if(!db)return Promise.resolve([]);
 return request(db.transaction('queue').objectStore('queue').getAll());
}
export function completeTask(task){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('queue','readwrite'),store=tx.objectStore('queue');
  const read=store.get(task.key);
  read.onsuccess=()=>{if(read.result?.nonce===task.nonce)store.delete(task.key)};
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 });
}
export async function retainStorage(){
 try{
  if(await navigator.storage?.persisted?.())return true;
  return !!(await navigator.storage?.persist?.());
 }catch{return false}
}
export async function thumbnail(file,size=512,opaque=false){
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>6e7)throw Error('La photo est trop grande.');
  const scale=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');
  if(opaque){ctx.fillStyle='#f8f7f4';ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const result=await new Promise(r=>canvas.toBlob(r,opaque?'image/jpeg':'image/webp',.91));
  if(!result)throw Error('Impossible de préparer la photo.');
  return result;
 }finally{URL.revokeObjectURL(url)}
}
const active=new Map(),work=new Set(),pending=new Map(),visible=new WeakSet();
let running=0,observer,mutations;
function release(el,immediate=false){
 work.delete(el);visible.delete(el);
 const url=active.get(el);
 if(!url)return;
 active.delete(el);
 const finished=el.complete;
 el.onerror=null;
 el.removeAttribute('src');
 // WebKit can still be dispatching a load when a sheet closes. Detach the
 // image first, then retire only its previous URL after the current paint.
 if(finished||immediate)URL.revokeObjectURL(url);
 else setTimeout(()=>URL.revokeObjectURL(url),180);
}
function releasePictures(){
 for(const el of active.keys())release(el,true);
 work.clear();pending.clear();observer?.disconnect();mutations?.disconnect();
 observer=mutations=null;
}
async function preview(hash){
 if(pending.has(hash))return pending.get(hash);
 const now=generation;
 const load=(async()=>{
  const key='small3:'+hash,existing=await get('cache',key);
  if(existing?.bytes instanceof ArrayBuffer&&existing.bytes.byteLength)return recoverBlob(existing);
  const blob=await media(hash);
  if(blob.size<115000)return blob;
  let size;
  try{size=await thumbnail(blob)}catch{return blob}
  if(db&&generation===now)putOne('cache',key,size).catch(()=>{});
  return size;
 })().finally(()=>{if(pending.get(hash)===load)pending.delete(hash)});
 pending.set(hash,load);
 return load;
}
async function pump(){
 if(running>=3||!work.size)return;
 const el=work.values().next().value;
 work.delete(el);
 if(!el?.isConnected||active.has(el)){queueMicrotask(pump);return}
 running++;
 const hash=el.dataset.asset,now=generation;
 try{
  const file=el.dataset.original?await media(hash):await preview(hash);
  if(now!==generation||!el.isConnected||!visible.has(el)||hash!==el.dataset.asset||active.has(el))return;
  const url=URL.createObjectURL(file);
  el.classList.remove('failed-image');active.set(el,url);
  el.onerror=()=>{
   if(active.get(el)!==url)return;
   release(el);el.alt='Photo illisible';el.classList.add('failed-image');
  };
  el.src=url;
 }catch{if(el.isConnected){el.alt='Photo indisponible';el.classList.add('failed-image')}}
 finally{running--;pump()}
}
export function watchPictures(){
 if(observer)return;
 function collect(node,add){
  if(node.nodeType!==Node.ELEMENT_NODE)return;
  const images=node.matches('img[data-asset]')?[node]:node.querySelectorAll('img[data-asset]');
  for(const el of images){
   if(!add){observer.unobserve(el);release(el)}
   else observer.observe(el);
  }
 }
 observer=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes){
   if(!isIntersecting){release(target);continue}
   visible.add(target);work.add(target);pump();
  }
 },{rootMargin:'360px 60px'});
 mutations=new MutationObserver(changes=>{
  for(const change of changes){
   for(const node of change.removedNodes)collect(node,false);
   for(const node of change.addedNodes)collect(node,true);
  }
 });
 mutations.observe(document.body,{subtree:true,childList:true});
 collect(document.body,true);
}

// Some browser canvas encoders add EXIF and APP13 even to new drawings.
// Keep the compressed scan and tables intact. No APP data leaves the device.
export async function privateJPEG(blob){
 const bytes=new Uint8Array(await blob.arrayBuffer());
 const error=()=>Error('Impossible de préparer cette image.');
 if(bytes.length<10||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw error();
 const keep=[blob.slice(0,2)];
 let offset=2;
 while(offset+3<bytes.length){
  if(bytes[offset]!==255)throw error();
  const marker=bytes[offset+1],size=bytes[offset+2]*256+bytes[offset+3];
  if(size<2||offset+2+size>bytes.length)throw error();
  if(marker===218){
   keep.push(blob.slice(offset));
   return new Blob(keep,{type:'image/jpeg'});
  }
  if((marker<224||marker>239)&&marker!==254)keep.push(blob.slice(offset,offset+size+2));
  offset+=size+2;
 }
 throw error();
}

export async function eraseCurrentVault(scope,blocked=()=>{}){
 // The target must be the currently open database, even if an auth callback
 // changed the active profile while the confirmation sheet was visible.
 const target=db,now=generation;
 const name=scope?'opa-local-'+scope:'opa-dressing-v1';
 if(!target||target.name!==name)throw error();
 await queue.catch(()=>{});
 if(db!==target||generation!==now)throw error();
 closeVault();
 await new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase(name);
  r.onsuccess=()=>resolve();r.onerror=()=>reject(error());
  r.onblocked=blocked;
 });
}
