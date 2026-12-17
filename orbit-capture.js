// A single intentional selection. Decode locally, retain only 24 still
// photographs after review. No audio, timestamps, coordinates or video uploads.
import {digest} from './vault.js?opa=b6eb87464eeba18f';
const badFormat='Utilise une courte vidéo lisible sur cet appareil, par exemple un MP4.';
const badLength='Choisis une vidéo de 6 à 18 secondes, un seul tour face au téléphone.';
const invalid='Le tour semble incomplet. Repars de face, tourne lentement et reviens de face.';
const timeout='Lecture interrompue. Vérifie la vidéo puis réessaie.';
const stop=()=>new DOMException('Interrompu','AbortError');
function until(video,signal,event,trigger){
 return new Promise((resolve,reject)=>{
  const done=issue=>{
   clearTimeout(id);
   video.removeEventListener(event,success);
   video.removeEventListener('error',error);
   signal.removeEventListener('abort',abort);
   issue?reject(issue):resolve();
  };
  const success=()=>done(),error=()=>done(Error(badFormat)),abort=()=>done(stop());
  const id=setTimeout(()=>done(Error(timeout)),11000);
  if(signal.aborted)return abort();
  video.addEventListener(event,success);
  video.addEventListener('error',error);
  signal.addEventListener('abort',abort,{once:true});
  try{trigger()}catch{error()}
 });
}
export function checkMovie(seconds,w,h){
 if(!Number.isFinite(seconds)||seconds<5.9||seconds>18.12)throw Error(badLength);
 if(!Number.isFinite(w)||!Number.isFinite(h)||!Number.isInteger(w)||!Number.isInteger(h)||w<240||h<480||w/h>1||w/h<.36||w*h>12800000)
  throw Error(orientation);
}
export function orderTurn(photos,otherWay=false){
 return photos.map((_,n)=>({angle:15*n,hash:photos[otherWay?(24-n)%24:n].hash}));
}
// Check motion and that both ends of the film are closer to each other
// than the two profiles. Keep only low-resolution differences in memory.
const difference=(a,b)=>{
 let sum=0;
 for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);
 return sum/a.length;
};
export function verifyTurn(samples){
 if(samples.length!==25)throw Error(invalid);
 const changes=samples.slice(1).map((v,i)=>difference(v,samples[i]));
 const profile=Math.max(difference(samples[0],samples[6]),difference(samples[0],samples[18]));
 const final=difference(samples.at(-1),samples[0]);
 if(profile<2||changes.filter(n=>n>.55).length<13||final>Math.max(8,profile*1.24))throw Error(invalid);
}
async function frame(video,ctx,signal,second){
 if(Math.abs(video.currentTime-second)>.0005)await until(video,signal,'seeked',()=>{video.currentTime=second});
 signal.throwIfAborted();
 if(video.readyState<2)await until(video,signal,'loadeddata',()=>{});
 ctx.drawImage(video,0,0,ctx.canvas.width,ctx.canvas.height);
}
const orientation='Filme en vertical, en pied, avec un peu d’espace autour de toi.';
const blank='Le téléphone n’a pas pu lire les images de la vidéo.';
const validSample=data=>{
 const light=new Uint8Array(16*34);
 let min=255,max=0;
 for(let k=0;k<light.length;k++){
  const l=light[k]=(data[k*4]+2*data[k*4+1]+data[k*4+2])>>2;
  min=Math.min(l,min);max=Math.max(l,max);
 }
 if(max-min<5)throw Error(blank);
 return light;
};
function secondary(file,signal,onFrame){
 signal.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const photos=[],samples=[];
  const thread=new Worker(new URL('./film-worker.js?opa=b6eb87464eeba18f',import.meta.url),{type:'module'});
  const done=error=>{
   thread.terminate();clearTimeout(timer);signal.removeEventListener('abort',cancel);
   if(error)reject(error);else resolve(photos);
  };
  const cancel=()=>done(stop());
  const timer=setTimeout(()=>done(Error('Cette vidéo est trop lourde pour ce téléphone. Essaie en 1080p.')),65000);
  signal.addEventListener('abort',cancel,{once:true});
  thread.onerror=()=>done(Error(badFormat));
  thread.onmessageerror=()=>done(Error(badFormat));
  thread.onmessage=({data})=>{
   try{
    if(data.error){
     const message={length:badLength,orientation,download:'Connecte-toi une fois pour préparer le lecteur MP4 local.',large:'Filme en 1080p à 30 images par seconde.'};
     throw Error(message[data.error]||badFormat);
    }
    if(data.index!==samples.length)throw Error(badFormat);
    samples.push(validSample(data.sample));
    if(data.index===24){
     verifyTurn(samples);
     if(new Set(photos.map(p=>p.hash)).size<18)throw Error(invalid);
     done();return;
    }
    if(!data.image?.size||!data.hash)throw Error(badFormat);
    photos.push({hash:data.hash,image:data.image});onFrame(photos.length);
   }catch(e){done(e)}
  };
  onFrame(0);thread.postMessage(file);
 });
}
export async function captureTurn(file,signal,onFrame=()=>{}){
 signal.throwIfAborted();
 if(!(file instanceof Blob)||!file.size||file.size>290e6)throw Error('Choisis une vidéo de moins de 290 Mo.');
 if(file.type&&!file.type.startsWith('video/')&&file.type!=='application/octet-stream')throw Error(badFormat);
 try{return await native(file,signal,onFrame)}
 catch(e){
  if(signal.aborted)throw stop();
  if(![blank,badFormat,timeout].includes(e.message)||file.size<1024)throw e;
  if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')throw Error(blank);
  const header=await file.slice(4,8).text();
  if(!['ftyp','moov','wide','mdat'].includes(header))throw e;
  return secondary(file,signal,onFrame);
 }
}
async function native(file,signal,onFrame){
 const url=URL.createObjectURL(file),video=document.createElement('video');
 const canvas=document.createElement('canvas'),small=document.createElement('canvas');
 video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='auto';
 video.disableRemotePlayback=true;video.disablePictureInPicture=true;
 let photos=[];
 try{
  await until(video,signal,'loadedmetadata',()=>{video.src=url;video.load()});
  const {duration,videoWidth:w,videoHeight:h}=video;
  checkMovie(duration,w,h);
  canvas.height=Math.min(h,1450);canvas.width=Math.round(w*canvas.height/h);
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  small.width=24;small.height=36;
  const tiny=small.getContext('2d',{willReadFrequently:true});
  const samples=[];
  for(let i=0;i<=24;i++){
   const sec=Math.min(duration-.060,Math.max(.032,duration*i/24));
   for(let attempt=0;attempt<2;attempt++){
    await frame(video,ctx,signal,Math.min(duration-.035,sec+attempt*.041));
    tiny.drawImage(canvas,0,0,24,36);
    try{samples.push(validSample(tiny.getImageData(4,1,16,34).data));break}
    catch(e){if(attempt)throw e}
   }
   if(i===24)break;
   const image=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.94));
   if(!image?.size)throw Error(badFormat);
   photos.push({hash:await digest(image),image});
   signal.throwIfAborted();
   onFrame(i+1);
  }
  verifyTurn(samples);
  if(new Set(photos.map(p=>p.hash)).size<18)throw Error(invalid);
  return photos;
 }catch(e){
  if(signal.aborted)throw stop();
  if(e.name==='Error')throw e;
  throw Error(badFormat);
 }finally{
  video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);
  canvas.width=canvas.height=small.width=small.height=1;
 }
}
