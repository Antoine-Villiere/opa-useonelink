import {media,checkedImage,thumbnail} from './vault.js?opa=419750518c174c0d';

const errors={
 size:'Fichier incomplet. Relance la préparation avec une connexion stable.',
 engine:'Le moteur de reconnaissance n’a pas démarré. Ferme les autres onglets, puis réessaie.',
 image:'Je n’arrive pas à lire cette photo.',
 file:'Téléchargement interrompu. Vérifie ta connexion et réessaie.'
};
// Area sampling gives the classifier a consistent signal even on engines
// which ignore imageSmoothingQuality for a direct 10:1 resize. This tensor
// has no encoding path and never replaces the original image.
export function areaSample(input,width,height,w,h){
 const data=new Uint8ClampedArray(224*224*4);
 const x0=Math.floor((224-w)/2),y0=Math.floor((224-h)/2);
 const sx=width/w,sy=height/h;
 for(let n=0;n<data.length;n+=4){data[n]=246;data[n+1]=245;data[n+2]=243;data[n+3]=255}
 for(let y=0;y<h;y++){
  const top=y*sy,end=Math.min((y+1)*sy,height);
  for(let x=0;x<w;x++){
   const left=x*sx,right=Math.min((x+1)*sx,width);
   let red=0,green=0,blue=0;
   for(let j=Math.floor(top);j<end;j++){
    const weight=Math.min(end,j+1)-Math.max(j,top);
    for(let i=Math.floor(left);i<right;i++){
     const loc=(j*width+i)*4,f=weight*(Math.min(i+1,right)-Math.max(i,left));
     red+=f*input[loc];green+=f*input[loc+1];blue+=f*input[loc+2];
    }
   }
   const loc=((y+y0)*224+x+x0)*4;
   data[loc]=red/(sx*sy);data[loc+1]=green/(sx*sy);data[loc+2]=blue/(sx*sy);
  }
 }
 return data;
}
export async function modelPixels(reference){
 let file=reference instanceof Blob?reference:await media(reference);
 file=await checkedImage(file);
 if(file.type==='image/heic')file=await thumbnail(file,1024);
 const image=new Image(),url=URL.createObjectURL(file);
 const canvas=document.createElement('canvas');
 try{
  image.src=url;await image.decode();
  const scale=224/Math.max(image.naturalWidth,image.naturalHeight);
  if(!Number.isFinite(scale)||scale>5)throw Error('image');
  const w=Math.max(1,Math.round(scale*image.naturalWidth)),h=Math.max(1,Math.round(scale*image.naturalHeight));
  const reduce=Math.min(1,6*scale);
  const width=canvas.width=Math.round(image.naturalWidth*reduce),height=canvas.height=Math.round(image.naturalHeight*reduce);
  const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
  ctx.fillStyle='#f6f5f3';ctx.fillRect(0,0,width,height);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,width,height);
  const raw=ctx.getImageData(0,0,width,height).data;
  return {pixels:areaSample(raw,width,height,w,h),landscape:w>1.03*h};
 }catch{throw Error(errors.image)}
 finally{URL.revokeObjectURL(url);canvas.width=canvas.height=1}
}
export function localWorker(){
 let worker,job;
 const close=()=>{worker?.terminate();worker=null;job?.()};
 function send(packet,signal,progress){
  return new Promise((resolve,reject)=>{
   if(signal?.aborted)return reject(new DOMException('Annulé','AbortError'));
   if(job)return reject(Error('Une analyse est déjà en cours.'));
   const done=(err,out)=>{
    clearTimeout(timer);signal?.removeEventListener('abort',cancel);job=null;
    if(err){worker?.terminate();worker=null;reject(err)}
    else resolve(out);
   };
   const cancel=()=>done(new DOMException('Annulé','AbortError'));
   const fail=key=>done(Error(navigator.onLine?(errors[key]||errors.engine):'Remets-toi en ligne pour installer la reconnaissance sur cet appareil.'));
   const timer=setTimeout(()=>fail('file'),150000);
   job=cancel;signal?.addEventListener('abort',cancel,{once:true});
   try{
    worker??=new Worker(new URL('./vision-worker.js?opa=419750518c174c0d',import.meta.url),{type:'module',name:'opa-vision'});
    worker.onerror=e=>{e.preventDefault();fail('engine')};
    worker.onmessageerror=()=>fail('engine');
    worker.onmessage=({data})=>{
     if(Number.isFinite(data?.progress))return progress?.(data.progress);
     if(packet.init&&data?.ready===true)return done(null,true);
     if(!packet.init&&typeof data?.info?.isPiece==='boolean')return done(null,data.info);
     fail(data?.failure);
    };
    worker.postMessage(packet,packet.pixels?[packet.pixels.buffer]:[]);
   }catch{fail('engine')}
  });
 }
 return {close,prepare:(signal,onProgress)=>send({init:true},signal,onProgress),
  identify:async(file,signal,onProgress)=>send(await modelPixels(file),signal,onProgress)};
}
export async function startVision(photo,signal,progress){
 const task=localWorker();
 try{return photo?await task.identify(photo,signal,progress):await task.prepare(signal,progress)}
 finally{task.close()}
}

// An activation preference survives a cache eviction. Query the actual
// resources before advertising offline recognition or opening a first import.
const files=['/retouch/tinyclip-5b2301fc.onnx','/retouch/vocabulary.js','/retouch/ort.js','/retouch/ort-wasm-simd-threaded.wasm'];
export async function recognitionInstalled(){
 if(!navigator.serviceWorker?.controller||!globalThis.caches)return false;
 try{
  const names=(await caches.keys()).filter(k=>k.startsWith('opa-recognition-')||k.startsWith('opa-cutout-'));
  const stored=new Set();
  for(const name of names){
   for(const request of await (await caches.open(name)).keys()){
    const url=new URL(request.url);
    if(url.origin===location.origin)stored.add(url.pathname);
   }
  }
  return files.every(path=>stored.has(path));
 }catch{return false}
}
export async function waitForInstallation(signal){
 const service=navigator.serviceWorker;
 if(!service)throw Error('Le stockage hors ligne est indisponible. Ouvre OPA! dans ton navigateur habituel.');
 if(service.controller)return;
 await new Promise((resolve,reject)=>{
  const release=()=>{
   clearTimeout(timer);service.removeEventListener('controllerchange',ready);signal.removeEventListener('abort',cancel);
  };
  const ready=()=>{if(service.controller){release();resolve()}};
  const cancel=()=>{release();reject(new DOMException('Annulé','AbortError'))};
  const timer=setTimeout(()=>{release();reject(Error('L’installation sur cet appareil est incomplète. Vérifie ta connexion puis réessaie.'))},30000);
  service.addEventListener('controllerchange',ready);
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)cancel();else ready();
 });
}

