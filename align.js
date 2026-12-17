import {eyeLine,sameArea,combine,toPhoto,alignedFrames} from './landmarks.js?opa=b234be106d1f7311';

const resources=['/retouch/yunet-ebafce4e.onnx','/retouch/ort.js','/retouch/ort-wasm-simd-threaded.wasm'];
export async function downloadSize(){
 if(!navigator.serviceWorker?.controller||!globalThis.caches)return 15;
 try{
  const names=(await caches.keys()).filter(k=>k==='opa-align-ebafce4e'||k.startsWith('opa-cutout-'));
  const saved=new Set();
  for(const name of names){
   for(const req of await (await caches.open(name)).keys()){
    const u=new URL(req.url);
    if(u.origin===location.origin)saved.add(u.pathname);
   }
  }
  if(!saved.has(resources[2]))return 15;
  return resources.some(path=>!saved.has(path))?1:0;
 }catch{return 15}
}
const stopped=()=>new DOMException('Annulé','AbortError');
function engine(signal,progress){
 const worker=new Worker(new URL('./landmarks-worker.js?opa=b234be106d1f7311',import.meta.url),{type:'module',name:'opa-cadrage'});
 function send(data){
  return new Promise((resolve,reject)=>{
   if(signal.aborted)return reject(stopped());
   const done=(error,value)=>{
    clearTimeout(timer);signal.removeEventListener('abort',cancel);
    worker.onmessage=worker.onerror=worker.onmessageerror=null;
    if(error)reject(error);else resolve(value);
   };
   const cancel=()=>done(stopped());
   const fail=()=>done(Error('engine'));
   const timer=setTimeout(fail,data.init?65000:12500);
   signal.addEventListener('abort',cancel,{once:true});
   worker.onmessage=({data:result})=>{
    if(Number.isFinite(result?.progress)){progress(result.progress);return}
    if(result?.failure)return fail();
    if(data.init?!result?.ready:!result?.reason&&!result?.pair)return fail();
    done(null,result);
   };
   worker.onerror=e=>{e.preventDefault();fail()};worker.onmessageerror=fail;
   try{worker.postMessage(data,data.pixels?[data.pixels.buffer]:[])}catch{fail()}
  });
 }
 return {send,stop:()=>worker.terminate()};
}
// Tighten the coarse detector's eye line on the original raster. The
// dark region must be well separated from the skin and centered between
// the two lids. With glasses, glare or low contrast keep the first estimate.
// This only sets a viewport. The pixels are never returned or saved.
function refineEyes(image,ctx,canvas,pair){
 const d=eyeLine(pair).d;
 if(d<36)return pair;
 const side=64,scale=.48*d/side;
 canvas.width=canvas.height=side;
 const center=point=>{
  ctx.clearRect(0,0,side,side);
  ctx.drawImage(image,32-point.x/scale,32-point.y/scale,image.naturalWidth/scale,image.naturalHeight/scale);
  const rgba=ctx.getImageData(0,0,side,side).data;
  const grey=Float32Array.from({length:side*side},(_,i)=>.2126*rgba[4*i]+.7152*rgba[4*i+1]+.0722*rgba[4*i+2]);
  const samples=grey.slice(11*side,54*side).sort(),dark=samples[Math.floor(samples.length*.108)],light=samples[Math.floor(samples.length*.78)];
  if(light-dark<41)return null;
  let x=32,y=32;
  for(let walk=0;walk<5;walk++){
   let tx=0,ty=0,sum=0;
   for(let v=8;v<56;v++)for(let u=7;u<57;u++){
    const point=grey[v*side+u];
    const shade=Math.max(0,Math.min(1,(light-point)/(light-dark))-.50);
    if(!shade)continue;
    const r=(u+.5-x)**2/230+(v+.5-y)**2/145;
    const weight=shade*shade*Math.exp(-r/1.8);
    tx+=weight*(u+.5);ty+=weight*(v+.5);sum+=weight;
   }
   if(sum<9)return null;
   x=tx/sum;y=ty/sum;
   if(Math.hypot(x-32,y-32)>12)return null;
  }
  return {x:point.x+scale*(x-32),y:point.y+scale*(y-32)};
 };
 const left=center(pair.left),right=center(pair.right);
 if(!left||!right)return pair;
 const newLine=eyeLine({left,right});
 return Math.abs(newLine.d/d-1)<.128&&Math.abs(newLine.tilt-eyeLine(pair).tilt)<.08?{left,right}:pair;
}
async function measure(image,task,signal){
 const w=image.naturalWidth,h=image.naturalHeight;
 if(!w||!h)throw Error('missing');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
 if(!ctx)throw Error('engine');
 async function sample(side,area){
  if(signal.aborted)throw stopped();
  const extent=area?area.size:Math.max(w,h);
  const x=area?area.x:(w-extent)/2,y=area?area.y:(h-extent)/2;
  const scale=extent/side;
  canvas.width=canvas.height=side;
  ctx.fillStyle='#808080';ctx.fillRect(0,0,side,side);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,-x/scale,-y/scale,w/scale,h/scale);
  const pixels=ctx.getImageData(0,0,side,side).data;
  const {pair,reason}=await task.send({side,pixels});
  if(reason==='multiple')throw Error('multiple');
  if(!pair)return null;
  return toPhoto(pair,{scale,x,y});
 }
 try{
  // The same detector must cover both a selfie and a much smaller face in
  // a full-length picture. First find an unambiguous area, then resample
  // from the original to avoid amplifying a one-pixel error in a small face.
  const first=await sample(320);
  const second=await sample(first&&eyeLine(first).d>Math.max(w,h)*.12?256:640);
  const base=combine([first,second]);
  if(!base)throw Error(first&&second?'multiple':'missing');
  const {x,y,d}=eyeLine(base),refined=[];
  for(const [side,r] of [[320,5.6],[256,4.4],[384,6.9]]){
   const size=d*r;
   const pair=await sample(side,{x:x-size/2,y:y+d*.32-size/2,size});
   if(!pair)continue;
   if(!sameArea(pair,base))throw Error('multiple');
   refined.push(pair);
  }
  if(refined.length<2)throw Error('missing');
  const pair=combine(refined);
  if(!pair)throw Error('missing');
  const line=eyeLine(pair);
  for(const sample of refined){
   const b=eyeLine(sample);
   if(Math.abs(b.d/line.d-1)>.18||Math.abs(b.tilt-line.tilt)>.14)throw Error('missing');
  }
  return {width:w,height:h,pair:refineEyes(image,ctx,canvas,pair)};
 }finally{canvas.width=canvas.height=0}
}
export async function alignPair(images,signal,progress=()=>{}){
 if(signal.aborted)throw stopped();
 const task=engine(signal,progress);
 try{
  await task.send({init:true});
  const pair=[];
  for(const image of images){
   await image.decode();
   pair.push(await measure(image,task,signal));
  }
  const face=alignedFrames(pair),chin=alignedFrames(pair,true);
  if(!face||!chin)throw Error('framing');
  return {face,chin};
 }finally{task.stop()}
}

const pressed=(button,v)=>button.setAttribute('aria-pressed',String(v));
function overlay(target,photos,framing,back){
 const area=document.createElement('section');
 area.className='faceSplit';area.setAttribute('aria-label','Comparaison alignée');
 area.innerHTML=`
  <div class="faceZone" role="group" aria-label="Zone à comparer">
   <button type="button" data-zone="face">Visage</button><button type="button" data-zone="chin">Menton</button>
  </div>
  <div class="facePane">
   <div class="facePhoto"></div><div class="facePhoto" data-first></div>
   <div class="faceEdge" aria-hidden="true"><i><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="m8 7-5 5 5 5m8-10 5 5-5 5"/></svg></i></div>
   <input type="range" aria-label="Glisser entre ma photo et la proposition" min="0" max="100" value="50">
  </div>
  <div class="faceTabs" role="group" aria-label="Photo affichée">
   <button type="button" data-cut="100">Ma photo</button><button type="button" data-cut="50">Comparer</button><button type="button" data-cut="0">Proposition</button>
  </div>
  <button type="button" class="link" data-split-end>Côte à côte</button>`;
 const pane=area.querySelector('.facePane'),range=pane.querySelector('input'),bar=pane.querySelector('.faceEdge');
 const zones=[...area.querySelectorAll('[data-zone]')],sides=[...area.querySelectorAll('[data-cut]')];
 const images=[...pane.querySelectorAll('.facePhoto')].reverse().map((side,i)=>{
  const img=new Image();img.alt=i?'Proposition':'Ma photo';img.draggable=false;img.src=photos[i].src;
  side.append(img);return img;
 });
 const position=n=>{
  range.value=String(n);pane.style.setProperty('--cut',n+'%');bar.hidden=n===0||n===100;
  range.setAttribute('aria-valuetext','Photo '+n+' %, proposition '+(100-n)+' %');
  for(const b of sides)pressed(b,Number(b.dataset.cut)===n);
 };
 const frame=zone=>{
  for(const b of zones)pressed(b,b.dataset.zone===zone);
  for(const [i,a] of framing[zone].entries()){
   const css=images[i].style;
   css.setProperty('--px',a.cx*100+'%');css.setProperty('--py',a.cy*100+'%');
   css.setProperty('--angle',a.angle+'rad');css.setProperty('--size',a.width*100+'%');css.setProperty('--level',a.eyeY*100+'%');
  }
 };
 for(const b of zones)b.onclick=()=>frame(b.dataset.zone);
 for(const b of sides)b.onclick=()=>position(Number(b.dataset.cut));
 range.oninput=()=>position(range.valueAsNumber);
 area.querySelector('[data-split-end]').onclick=back;
 position(50);frame('face');target.append(area);
 range.focus({preventScroll:true});
 area.scrollIntoView({block:'nearest'});
 return area;
}

// Shared by the import preview, the generation review and the active
// silhouette. Closing any of them must interrupt inference and release
// decoded frames. The original object URLs remain owned by turntable().
export function installAlignment(pair,hint){
 let controller=null,overlayNode,alive=true,frame=null,source,timeout,loading=false;
 const panel=document.createElement('div');
 panel.className='faceTools';
 panel.innerHTML='<button type="button" class="faceStart" data-align>Aligner les yeux</button><small role="status"></small>';
 const start=panel.querySelector('button'),status=panel.querySelector('small');
 const parent=pair.parentElement;
 pair.after(panel);
 const active=()=>alive&&pair.isConnected;
 const set=v=>{status.hidden=!v;status.textContent=v};
 const updateSize=()=>downloadSize().then(mb=>{
  if(active()&&!loading&&!frame&&!overlayNode)set(mb===15?'Sur cet appareil · 15 Mo la première fois':mb?'Sur cet appareil · moins de 1 Mo':'');
 });
 updateSize();
 const idle=()=>{
  clearTimeout(timeout);
  if(active()&&overlayNode)timeout=setTimeout(conceal,75000);
 };
 const back=()=>{
  clearTimeout(timeout);overlayNode?.remove();overlayNode=null;
  pair.hidden=false;panel.hidden=false;if(hint)hint.hidden=false;
  start.focus({preventScroll:true});start.scrollIntoView({block:'nearest'});
 };
 const uncover=()=>{
  if(!overlayNode||!active())return;
  overlayNode.hidden=false;panel.hidden=true;start.textContent='Aligner les yeux';
  overlayNode.querySelector('input').focus({preventScroll:true});idle();
 };
 function conceal(){
  if(!overlayNode||overlayNode.hidden||!active())return;
  clearTimeout(timeout);
  overlayNode.hidden=true;panel.hidden=false;start.textContent='Revoir les visages';
 }
 const hide=()=>{
  if(!document.hidden)return;
  if(loading)controller?.abort();
  conceal();
 };
 document.addEventListener('visibilitychange',hide);
 async function open(){
  if(!active())return;
  if(overlayNode)return uncover();
  if(loading){controller?.abort();return}
  controller=new AbortController();
  const {signal}=controller;
  loading=true;
  start.textContent='Annuler';panel.classList.add('working');
  set('Alignement sur cet appareil…');
  try{
   const images=[...pair.querySelectorAll('.fit-stage img')];
   if(images.length!==2)throw Error('pending');
   if(!frame||!images.every((img,i)=>source[i]===img)){
    const size=await downloadSize();
    if(signal.aborted)return;
    if(size&&!navigator.onLine)throw Error('offline');
    const result=await alignPair(images,signal,n=>{
     if(!active()||signal.aborted)return;
     set(n>=96||!size?'Alignement sur cet appareil…':'Préparation · '+n+' %');
    });
    if(!active()||signal.aborted||!images.every(node=>node.isConnected))return;
    frame=result;source=images;
   }
   if(document.hidden||!active()||signal.aborted)return;
   set('');panel.hidden=true;pair.hidden=true;if(hint)hint.hidden=true;
   overlayNode=overlay(parent,images,frame,back);
   for(const event of ['pointerdown','keydown','input'])overlayNode.addEventListener(event,idle,{passive:true});
   idle();
  }catch(error){
   if(!active())return;
   const msg={
    offline:'Pour le premier alignement, reconnecte cet appareil.',
    pending:'Les deux photos doivent être chargées.',
    multiple:'Plusieurs visages possibles. Compare les photos côte à côte.',
    missing:'Les deux yeux doivent être bien visibles. Tu peux régler chaque zoom.',
    framing:'Le visage est trop près du bord. Utilise les deux zooms.'
   };
   set(signal.aborted?'':msg[error.message]||'Alignement indisponible. Réessaie ou ajuste les photos à la main.');
  }finally{
   loading=false;controller=null;
   if(active()){
    panel.classList.remove('working');start.textContent='Aligner les yeux';
    if(signal.aborted)updateSize();
   }
  }
 }
 start.onclick=open;
 return ()=>{
  alive=false;controller?.abort();clearTimeout(timeout);
  document.removeEventListener('visibilitychange',hide);
  overlayNode?.remove();panel.remove();frame=null;source=null;
 };
}
