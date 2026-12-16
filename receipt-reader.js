import {checkedImage} from './vault.js?opa=ad771c259506796e';
const asset=str=>new URL('./reader/'+str,import.meta.url).href;
let loading;
const failure=()=>Error(navigator.onLine?'La lecture du ticket n’a pas abouti. Essaie une photo plus nette.':'Connecte-toi une fois pour préparer le lecteur de tickets.');
function engine(){
 if(globalThis.Tesseract?.createWorker)return Promise.resolve(globalThis.Tesseract);
 if(loading)return loading;
 loading=new Promise((ok,no)=>{
  const tag=document.createElement('script');
  tag.src=asset('tesseract.min.js');
  tag.onload=()=>globalThis.Tesseract?.createWorker?ok(globalThis.Tesseract):no(failure());
  tag.onerror=()=>no(failure());
  document.head.appendChild(tag);
 }).finally(()=>{loading=null});
 return loading;
}
function smallCanvas(w,h,scale=1){
 const shrink=Math.min(scale,2400/Math.max(1,w,h),Math.sqrt(3400000/(w*h)));
 if(!Number.isFinite(shrink)||shrink<=0)throw Error('Format de page illisible.');
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w*shrink));canvas.height=Math.max(1,Math.round(h*shrink));
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 return {canvas,ctx,scale:shrink};
}
async function raster(file,signal){
 await checkedImage(file,true);
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();signal.throwIfAborted();
  const art=smallCanvas(img.naturalWidth,img.naturalHeight,Math.min(2,1400/img.naturalWidth+0.25));
  art.ctx.imageSmoothingQuality='high';
  art.ctx.drawImage(img,0,0,art.canvas.width,art.canvas.height);
  return art.canvas;
 }finally{URL.revokeObjectURL(url)}
}
function pdfText(items){
 // Recover rows split across cells in a table. A heading and price must
 // not be merged with the item on the following line.
 const runs=items.filter(i=>i.str?.trim()&&Array.isArray(i.transform)).slice(0,4500)
   .map(i=>({x:i.transform[4],y:i.transform[5],value:i.str.trim()}))
   .sort((a,b)=>b.y-a.y||a.x-b.x);
 const rows=[];
 for(const r of runs){
  const row=rows.at(-1);
  if(!row||Math.abs(row.y-r.y)>2.8)rows.push({y:r.y,members:[r]});
  else row.members.push(r);
 }
 return rows.map(row=>row.members.sort((a,b)=>a.x-b.x).map(col=>col.value).join(' ')).join('\n').slice(0,45000);
}
export async function readReceipt(file,signal,progress,label=false){
 if(!file?.size||file.size>24000000)throw Error('Choisis une photo ou un PDF de moins de 24 Mo.');
 let worker,task,job,done,timer,cancelled=false;
 const stop=()=>{cancelled=true;job?.cancel();worker?.terminate().catch(()=>{});task?.destroy().catch(()=>{})};
 const cancel=()=>{stop();done?.(new DOMException('Lecture annulée','AbortError'))};
 signal.addEventListener('abort',cancel,{once:true});
 const watchdog=new Promise((_,no)=>{done=no;timer=setTimeout(()=>{stop();no(failure())},90000)});
 const status=text=>{if(!cancelled&&!signal.aborted)progress(text)};
 async function recognise(canvas){
  try{
   if(!worker){
    status('Préparation du lecteur…');
    const api=await engine();signal.throwIfAborted();if(cancelled)throw failure();
    const candidate=await api.createWorker('fra',1,{
     workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.wasm.js'),langPath:asset('').replace(/\/$/,''),
     workerBlobURL:false,cacheMethod:'none',gzip:true,
     logger:event=>{if(event.status==='recognizing text')status('Lecture · '+Math.round(event.progress*100)+' %')},
     errorHandler:()=>done?.(failure())
    });
    if(cancelled||signal.aborted){await candidate.terminate();throw failure()}
    worker=candidate;
    await worker.setParameters({tessedit_pageseg_mode:label?'6':'4',user_defined_dpi:'220',preserve_interword_spaces:'1'});
   }
   const result=await worker.recognize(canvas,{}, {text:true});
   return result.data.text.slice(0,45000);
  }finally{canvas.width=canvas.height=1}
 }
 async function read(){
  signal.throwIfAborted();
  const header=await file.slice(0,5).text();signal.throwIfAborted();
  if(label||header!=='%PDF-')return {text:await recognise(await raster(file,signal))};
  let lib;
  try{lib=await import('./reader/pdf.esm.js')}catch{throw failure()}
  signal.throwIfAborted();if(cancelled)throw failure();
  lib.GlobalWorkerOptions.workerSrc=asset('pdf.worker.esm.js');
  const bytes=new Uint8Array(await file.arrayBuffer());signal.throwIfAborted();
  task=lib.getDocument({data:bytes,isEvalSupported:false,disableAutoFetch:true,disableStream:true,disableFontFace:true,
    useWorkerFetch:false,useWasm:false,verbosity:0,enableXfa:false,maxImageSize:12000000});
  task.onPassword=()=>done?.(Error('Ce PDF est protégé. Utilise une photo de ton ticket.'));
  const doc=await task.promise;
  const lines=[];
  if(doc.numPages>6)throw Error('Choisis jusqu’à 6 pages, ou une photo des lignes utiles.');
  for(let n=1;n<=doc.numPages;n++){
   signal.throwIfAborted();if(cancelled)throw failure();
   status('Lecture de la page '+n+' / '+doc.numPages);
   const page=await doc.getPage(n);
   try{
    const text=pdfText((await page.getTextContent()).items);
    if(text.trim().length>15){lines.push(text);continue}
    const raw=page.getViewport({scale:1}),art=smallCanvas(raw.width,raw.height,2.6);
    job=page.render({canvasContext:art.ctx,viewport:page.getViewport({scale:art.scale})});
    await job.promise;job=null;
    lines.push(await recognise(art.canvas));
   }finally{page.cleanup()}
  }
  return {text:lines.join('\n')};
 }
 try{return await Promise.race([read(),watchdog])}
 catch(err){
  if(signal.aborted||err?.name==='AbortError')throw new DOMException('Annulé','AbortError');
  if(/^(?:Choisis |Ce PDF |La lecture |Connecte-toi )/.test(err?.message))throw err;
  throw failure();
 }finally{signal.removeEventListener('abort',cancel);clearTimeout(timer);stop()}
}
