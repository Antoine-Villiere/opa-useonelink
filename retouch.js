// OPA! · Le détourage reste local. Seul un geste explicite ouvre le partage.
// Les poids U²-Net-P et ONNX Runtime Web sont chargés au premier détourage.
import {icon} from './icons.js';
const SIDE=320, N=SIDE*SIDE, clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
async function binary(file,length){
  const response=await fetch(new URL('./retouch/'+file,import.meta.url),{
    method:'GET',credentials:'omit',referrerPolicy:'no-referrer',mode:'same-origin',redirect:'error'
  });
  if(!response.ok)throw Error();
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength!==length)throw Error();
  return new Uint8Array(bytes);
}

async function segment(pixels){
  if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==4*N)throw Error();
  const [ort,wasm,model]=await Promise.all([
    import('./retouch/ort.js'),
    binary('ort-wasm-simd-threaded.wasm',14848852),
    binary('u2netp.onnx',4574861)
  ]);
  ort.env.logLevel='error';
  ort.env.wasm.numThreads=1;
  ort.env.wasm.proxy=false;
  ort.env.wasm.wasmBinary=wasm;
  self.postMessage({stage:'analyse'});
  const net=await ort.InferenceSession.create(model,{
    executionProviders:['wasm'],executionMode:'sequential',graphOptimizationLevel:'all'
  });
  try{
    const channels=new Float32Array(3*N);
    let peak=1;
    for(let i=0;i<4*N;i+=4)peak=Math.max(peak,pixels[i],pixels[i+1],pixels[i+2]);
    for(let i=0;i<N;i++){
      channels[i]=(pixels[4*i]/peak-.485)/.229;
      channels[i+N]=(pixels[4*i+1]/peak-.456)/.224;
      channels[i+2*N]=(pixels[4*i+2]/peak-.406)/.225;
    }
    const input=new ort.Tensor('float32',channels,[1,3,SIDE,SIDE]);
    const output=net.outputNames[0];
    const masks=await net.run({[net.inputNames[0]]:input},[output]);
    return makeMask(masks[output].data);
  }finally{await net.release()}
}

function makeMask(values){
  if(values.length!==N)throw Error();
  let low=Infinity,high=-Infinity;
  for(let i=0;i<N;i++){low=Math.min(low,values[i]);high=Math.max(high,values[i])}
  if(!Number.isFinite(high-low)||high-low<.28||high<.38)return null;
  let count=0;
  const alpha=new Uint8ClampedArray(N);
  for(let i=0;i<N;i++){
    const p=clamp(((values[i]-low)/(high-low)-.11)/.77,0,1);
    alpha[i]=255*p*p*(3-2*p);
    if(p>.5)count++;
  }
  // Un masque presque vide ou plein n’est pas une retouche exploitable.
  if(count<.009*N||count>.977*N)return null;
  // Les bandes transversales sur un tissu clair peuvent être découpées
  // comme du fond. Raccorder seulement les passages fins entre deux zones
  // de tissu dense, sans relier les objets placés côte à côte.
  for(let x=0;x<SIDE;x++){
    let last=-1,run=0,strong=false;
    for(let y=0;y<SIDE;y++){
      const i=y*SIDE+x;
      if(alpha[i]<182){run=0;continue}
      if(!run){
        const span=y-last-1;
        if(strong&&span>0&&span<=16&&y+4<SIDE&&alpha[i+SIDE]>=182&&
            alpha[i+2*SIDE]>=182&&alpha[i+3*SIDE]>=182&&alpha[i+4*SIDE]>=182){
          for(let row=last+1;row<y;row++)alpha[row*SIDE+x]=255;
        }
      }
      last=y;run++;strong=run>=5;
    }
  }
  // Un motif clair sur le tissu peut ressembler au fond. Restaurer les petites
  // zones fermées, sans toucher aux vides ouverts entre la manche et le buste.
  const visited=new Uint8Array(N),queue=new Int32Array(N);
  for(let pos=0;pos<N;pos++){
    if(alpha[pos]>=182){alpha[pos]=255;continue}
    if(visited[pos])continue;
    let len=1,edge=false;
    queue[0]=pos;visited[pos]=1;
    for(let j=0;j<len;j++){
      const at=queue[j],x=at%SIDE;
      if(!x||x===SIDE-1||at<SIDE||at>=N-SIDE)edge=true;
      for(const next of [x>0?at-1:-1,x<SIDE-1?at+1:-1,at-SIDE,at+SIDE]){
        if(next<0||next>=N||visited[next]||alpha[next]>=182)continue;
        queue[len++]=next;visited[next]=1;
      }
    }
    if(!edge&&len<N*.022)for(let k=0;k<len;k++)alpha[queue[k]]=255;
  }
  return alpha;
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async ({data})=>{
    try{
      const mask=await segment(data);
      self.postMessage({mask},mask?[mask.buffer]:[]);
    }catch{self.postMessage({failed:true})}
  };
}

const mark=(id,label,content,extra='')=>`<button type="button" data-rt="${id}" aria-label="${label}" ${extra}>${content}</button>`;
const direction=[
  'Crée une nouvelle photo de catalogue photoréaliste de la seule pièce principale. Utilise la photo comme référence pour identifier le vêtement et ses détails. Reconstruis-le en studio indépendamment de la pose, des plis de rangement, du cadrage et du décor.',
  'Pars d’un fond vide. Exclus toute personne, main, mannequin, cintre, pince, lit, drap, sol, meuble, ombre portée du décor, autre vêtement, objet ou texte parasite. Inspecte aussi le col, les poignets, les espaces entre les manches et le buste, les jambes et les contours. Prolonge le tissu là où un objet le cachait.',
  'Conserve fidèlement la coupe, les proportions, la matière, les couleurs, les motifs, les coutures, les logos et les inscriptions appartenant réellement à la pièce. Ne transforme jamais un dessin du drap ou du fond en motif ou en broderie. Un vêtement uni doit rester uni. N’invente aucun détail, motif ou texte.',
  'Redresse la pièce dans son orientation naturelle et déploie-la en entier. De face, col ou ceinture en haut, manches dégagées ou jambes légèrement séparées. Pour une casquette ou des chaussures, vue de trois quarts, visière ou semelles en bas.',
  'Centre le produit seul dans un carré avec une petite marge, lumière diffuse, fond transparent ou blanc uni. Vérifie qu’il ne reste aucun élément de la scène. Renvoie uniquement l’image.'
].join('\n');
const retryDirection='Repars de cette photo d’origine. Pour éliminer tous les objets parasites, redessine la silhouette de la pièce seule sur un fond vierge et vérifie ses bords et ses ouvertures avant de rendre l’image.\n'+direction;
const rotateIcon=`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a8 8 0 0 1 14-5l2 2m0-5v5h-5"/><rect x="6" y="13" width="12" height="8" rx="1.6"/></svg>`;
const layout=`
 <div class="rt-top"><h2 id="rt-title" tabindex="-1" autofocus>Studio</h2>\n  <div class="rt-compare" role="group" aria-label="Comparer">
   ${mark('before','Avant','Avant','aria-pressed="false"')}${mark('after','Après','Après','aria-pressed="true"')}
  </div>\n  ${mark('cancel','Annuler la retouche',icon('x'),'class="circle"')}</div>\n <div class="rt-stage"><canvas aria-label="Aperçu de la pièce. Glisse pour la déplacer ou pince pour zoomer." role="img" tabindex="0"></canvas></div>\n <p role="status" aria-live="polite" class="rt-hint">Ouverture de la photo…</p>
 <section class="rt-provider" hidden>
  ${mark('share','Partager la photo et la consigne',icon('share')+'Partager la photo et la consigne','class="primary" disabled')}
  <div class="rt-copy">
   ${mark('copy','Copier la consigne','Copier la consigne','disabled')}
   ${mark('download','Enregistrer la photo','Enregistrer la photo','disabled')}
  </div>
  <textarea readonly rows="4" aria-label="Consigne pour ChatGPT" hidden></textarea>
  ${mark('import','Importer le résultat',icon('photo')+'Importer le résultat','class="rt-import" disabled')}
  <input type="file" accept="image/png,image/jpeg,image/webp" hidden>
  ${mark('back','Retour au studio',icon('prev')+'Retour au studio','disabled')}
 </section>
 ${mark('chatgpt','Recréer avec ChatGPT',icon('spark')+'<span>Recréer avec ChatGPT</span>'+icon('next'),'class="rt-launch" disabled')}
 <div class="rt-tools">
  ${mark('ai','Détourer avec l’IA',icon('spark')+'<span>Détourer avec l’IA</span>','aria-pressed="false" disabled')}
  ${mark('rotate','Tourner de 90 degrés',rotateIcon,'disabled')}
  ${mark('reset','Réinitialiser les réglages',icon('repeat'),'disabled')}
 </div>
 <div class="rt-sliders">
  <label>Zoom<input type="range" min="60" max="320" step="1" value="100" data-rt-range="zoom" disabled><output>100 %</output></label>
  <label>Lumière<input type="range" min="-45" max="45" step="1" value="0" data-rt-range="light" disabled><output>0</output></label>
 </div>
 ${mark('save','Garder le résultat',icon('check')+'Garder le résultat','class="primary" disabled')}
 <small class="rt-private">Le détourage reste sur ton appareil. Premier téléchargement de 19,5 Mo.</small>`;

function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
function free(c){if(c){c.width=1;c.height=1}}
function context(c){
  const ctx=c.getContext('2d');
  if(!ctx)throw Error();
  return ctx;
}
async function decode(image){
  if(typeof image!=='string'||image.length>5_000_000||!/^data:image\/(?:jpeg|png|webp);base64,/i.test(image))throw Error();
  return raster(image);
}
async function raster(image){
  const img=new Image();img.src=image;
  await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h||w*h>24000000)throw Error();
  const scale=Math.min(1,1280/Math.max(w,h));
  const c=canvas(Math.max(1,Math.round(scale*w)),Math.max(1,Math.round(scale*h)));
  context(c).drawImage(img,0,0,c.width,c.height);
  return c;
}
// Une copie des pixels d'origine, sans nom de fichier personnel ni métadonnées.
// Conversion synchrone pour conserver le geste d'activation du partage système.
function shareFile(source,original){
  const jpeg=original.startsWith('data:image/jpeg;');
  const type=jpeg?'image/jpeg':'image/png';
  const binary=atob(source.toDataURL(type,.96).split(',')[1]);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
  return new File([bytes],jpeg?'piece.jpg':'piece.png',{type});
}
function thumbnail(raw){
  const c=canvas(SIDE,SIDE),ctx=context(c);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,SIDE,SIDE);
  ctx.drawImage(raw,0,0,SIDE,SIDE);
  const pixels=ctx.getImageData(0,0,SIDE,SIDE).data;
  free(c);
  return pixels;
}
function cut(raw,mask){
  const c=canvas(SIDE,SIDE),ctx=context(c),bitmap=ctx.createImageData(SIDE,SIDE);
  let left=SIDE,right=0,top=SIDE,bottom=0;
  for(let i=0;i<N;i++){
    bitmap.data[4*i+3]=mask[i];
    if(mask[i]<64)continue;
    const x=i%SIDE,y=Math.floor(i/SIDE);
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  ctx.putImageData(bitmap,0,0);
  const w=raw.width,h=raw.height,out=canvas(w,h),ink=context(out);
  ink.drawImage(raw,0,0);
  ink.globalCompositeOperation='destination-in';
  ink.drawImage(c,0,0,w,h);free(c);
  return {out,cx:(left+right+1)*w/(2*SIDE),cy:(top+bottom+1)*h/(2*SIDE),
    span:Math.max((right-left+1)*w,(bottom-top+1)*h)/SIDE};
}
function exportImage(preview,light){
  // Le filtre de prévisualisation CSS est appliqué aux pixels pour l’export.
  // Les zones détourées conservent leur canal alpha, même sans encodage WebP.
  const w=preview.width,c=canvas(w,w),ctx=context(c);
  try{
    ctx.drawImage(preview,0,0);
    const pix=ctx.getImageData(0,0,w,w),rgba=pix.data;
    const f=1+light/100;
    let shown=0;
    for(let i=0;i<rgba.length;i+=4){
      if(rgba[i+3]>30)shown++;
      if(light){rgba[i]*=f;rgba[i+1]*=f;rgba[i+2]*=f}
    }
    if(shown<w*w*.004)throw Error('Cadre la pièce au centre de la photo.');
    if(light)ctx.putImageData(pix,0,0);
    const result=c.toDataURL('image/webp',.94);
    if(!/^data:image\/(?:webp|png);base64,/.test(result)||result.length>5000000)
      throw Error('Image trop lourde. Réessaie avec une photo plus petite.');
    return result;
  }finally{free(c)}
}

export function retouch({notify=()=>{}}={}){
  let busy=false;
  function open({image,original=image,apply,cancel=()=>{}}){
    if(busy)return;
    if(!image||typeof apply!=='function'){notify('Choisis une photo à retoucher.');return}
    busy=true;
    const root=document.createElement('dialog');
    root.className='rt-studio';root.setAttribute('aria-labelledby','rt-title');
    root.innerHTML=layout;
    document.body.append(root);
    const find=s=>root.querySelector(s),button=k=>find('[data-rt="'+k+'"]');
    const display=find('canvas'),hint=find('.rt-hint'),ai=button('ai');
    const provider=find('.rt-provider'),input=find('[type=file]'),prompt=find('.rt-provider textarea');
    const sliders=[...root.querySelectorAll('[type=range]')];
    let raw,start,source,masked,isolated=false,before=false,turn=0,dx=0,dy=0,zoom=1,light=0;
    let priorBefore=false,transferring=false;
    let worker,timer,ended=false,saving=false,animation;
    const fingers=new Map();
    const markStatus=msg=>{hint.textContent=msg};
    function stop(){
      if(worker)worker.terminate();
      worker=null;clearTimeout(timer);
      root.classList.remove('rt-waiting');
      ai.removeAttribute('aria-busy');
      ai.disabled=!raw;
    }
    function finish(done=false){
      if(ended)return;
      ended=true;busy=false;stop();cancelAnimationFrame(animation);
      for(const c of new Set([raw,start,source,masked?.out,display]))free(c);
      if(root.open)root.close();
      root.remove();
      if(!done)cancel();
    }
    function framing(){
      if(before)return {pic:source,x:source.width/2,y:source.height/2,unit:1/Math.max(source.width,source.height)};
      const full=Math.max(raw.width,raw.height);
      if(!before&&isolated)return {pic:masked.out,x:masked.cx,y:masked.cy,unit:.86/Math.max(masked.span,full*.15)};
      return {pic:raw,x:raw.width/2,y:raw.height/2,unit:1/full};
    }
    function draw(){
      if(!raw||ended)return;
      const ctx=context(display),w=display.width,frame=framing();
      const factor=frame.unit*w*(before?1:zoom);
      ctx.clearRect(0,0,w,w);
      ctx.save();
      ctx.translate(w*(.5+(before?0:dx)),w*(.5+(before?0:dy)));
      ctx.rotate((before?0:turn)*Math.PI/2);
      ctx.scale(factor,factor);
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(frame.pic,-frame.x,-frame.y);
      ctx.restore();
      display.style.filter='brightness('+(100+(before?0:light))+'%)';
      button('before').setAttribute('aria-pressed',String(before));
      button('after').setAttribute('aria-pressed',String(!before));
      ai.setAttribute('aria-pressed',String(isolated));
      const title=worker?'Arrêter l’analyse':isolated?'Rétablir le fond':masked?'Retirer le fond':'Détourer avec l’IA';
      ai.querySelector('span').textContent=title;ai.setAttribute('aria-label',title);
      const changed=!!(raw!==start||isolated||turn||dx||dy||zoom!==1||light);
      button('chatgpt').disabled=!!worker||saving;
      button('save').disabled=before||!changed||!!worker||saving;
      button('reset').disabled=!changed&&!worker;
      sliders.forEach((el,i)=>{
        el.value=String(i?light:Math.round(zoom*100));
        el.nextElementSibling.textContent=i?(light>0?'+':'')+light:el.value+' %';
      });
    }
    function requestDraw(){
      cancelAnimationFrame(animation);animation=requestAnimationFrame(draw);
    }
    function center(){before=false;dx=dy=0;zoom=1}
    function switchPhoto(next){
      if(raw!==start)free(raw);
      free(masked?.out);masked=null;isolated=false;
      raw=next;turn=light=0;center();
      const retry=raw!==start;
      const title=retry?'Réessayer avec ChatGPT':'Recréer avec ChatGPT';
      button('chatgpt').querySelector('span').textContent=title;
      button('chatgpt').setAttribute('aria-label',title);
      prompt.value=retry?retryDirection:direction;
      display.width=display.height=Math.min(944,Math.max(480,raw.width,raw.height));
    }
    function sharePanel(open){
      provider.hidden=!open;root.classList.toggle('rt-external',open);
      find('#rt-title').textContent=open?'ChatGPT':'Studio';
      if(open){
        priorBefore=before;before=true;fingers.clear();
        const possible=typeof navigator.share==='function';
        button('share').hidden=!possible;
        markStatus(possible?'Choisis ChatGPT dans le menu de partage. Importe ensuite l’image créée pour la comparer à l’original.':'Copie la consigne et joins la photo d’origine dans ChatGPT. Importe ensuite l’image créée.');
        if(possible&&raw!==start)markStatus('Tu repars de la photo d’origine. Choisis ChatGPT dans le menu de partage, puis importe le nouveau résultat.');
      }else{
        before=priorBefore;prompt.hidden=true;
        markStatus('Glisse pour cadrer. Pince pour zoomer.');
      }
      root.scrollTop=0;draw();
      button(open?(button('share').hidden?'copy':'share'):'chatgpt').focus({preventScroll:true});
    }
    async function share(){
      transferring=true;
      try{
        const data={files:[shareFile(source,original)],text:prompt.value};
        if(navigator.canShare&&!navigator.canShare(data))throw Error();
        await navigator.share(data);
        if(!ended)markStatus('Enregistre l’image créée dans ChatGPT, puis importe-la ici. Si la consigne manque, copie-la ci-dessous.');
      }catch(error){
        if(ended)return;
        if(error.name==='AbortError')markStatus('Partage annulé. Tu peux réessayer quand tu veux.');
        else{
          button('share').hidden=true;
          markStatus('Partage indisponible. Copie la consigne et joins la photo d’origine dans ChatGPT.');
          button('copy').focus();
        }
      }finally{transferring=false}
    }
    async function copyPrompt(){
      transferring=true;
      try{
        await navigator.clipboard.writeText(prompt.value);
        if(!ended)markStatus('Consigne copiée. Colle-la dans ChatGPT avec la photo, puis importe l’image obtenue.');
      }catch{
        if(ended)return;
        prompt.hidden=false;prompt.focus();prompt.select();
        markStatus('Sélectionne et copie la consigne ci-dessous.');
      }finally{transferring=false}
    }
    input.addEventListener('change',async event=>{
      event.stopPropagation();
      const file=input.files?.[0];input.value='';
      if(!file||ended||transferring||provider.hidden)return;
      if(file.size>25_000_000||!/^image\/(png|jpeg|webp)$/i.test(file.type)){
        markStatus('Choisis une image PNG, JPEG ou WebP de moins de 25 Mo.');return;
      }
      transferring=true;
      const url=URL.createObjectURL(file);
      try{
        const next=await raster(url);
        if(ended){free(next);return}
        switchPhoto(next);priorBefore=false;sharePanel(false);
        markStatus('Vérifie la coupe et les motifs. Un objet en trop ? Réessaie depuis l’original.');
        button('before').focus({preventScroll:true});
      }catch{if(!ended)markStatus('Image illisible. Choisis une autre photo.')}
      finally{URL.revokeObjectURL(url);transferring=false}
    });
    function fallback(){
      stop();draw();markStatus('IA indisponible. Tu peux toujours recadrer, tourner ou éclaircir la photo.');
    }
    function removeBackground(){
      if(worker){stop();draw();markStatus('Analyse arrêtée. La photo d’origine est conservée.');return}
      if(masked){
        isolated=!isolated;center();draw();
        markStatus(isolated?'Fond retiré. Vérifie les contours.':'Fond d’origine rétabli.');return;
      }
      try{
        before=false;
        const pixels=thumbnail(raw);
        worker=new Worker(import.meta.url,{type:'module',name:'opa-detourage'});
        const running=worker;
        root.classList.add('rt-waiting');ai.setAttribute('aria-busy','true');
        markStatus('Préparation de l’outil sur ton appareil…');draw();
        timer=setTimeout(()=>{if(running===worker)fallback()},75000);
        worker.onerror=event=>{event.preventDefault();if(running===worker)fallback()};
        worker.onmessage=({data})=>{
          if(ended||running!==worker)return;
          if(data.stage==='analyse'){markStatus('L’IA repère les contours de la pièce…');return}
          if(data.failed)return fallback();
          stop();
          if(!data.mask||data.mask.length!==N){
            draw();markStatus('La pièce ne se détache pas assez du fond. Essaie le cadrage manuel.');return;
          }
          try{
            masked=cut(raw,data.mask);
            isolated=true;center();draw();
            markStatus('Fond retiré par l’IA. Vérifie les contours.');
          }catch{fallback()}
        };
        worker.postMessage(pixels,[pixels.buffer]);
      }catch{fallback()}
    }
    function move(x,y){dx=clamp(x,-.47,.47);dy=clamp(y,-.47,.47)}
    function gesture(){
      const [one,two]=[...fingers.values()];
      if(!two)return {...one,dist:0};
      return {x:(one.x+two.x)/2,y:(one.y+two.y)/2,dist:Math.hypot(one.x-two.x,one.y-two.y)};
    }
    display.addEventListener('pointerdown',ev=>{
      if(!raw||before||saving||worker||fingers.size>=2)return;
      display.setPointerCapture(ev.pointerId);
      fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    });
    display.addEventListener('pointermove',ev=>{
      if(!fingers.has(ev.pointerId)||before||worker||saving)return;
      const previous=gesture();
      fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
      const now=gesture(),box=display.getBoundingClientRect(),old=zoom;
      if(previous.dist>2&&now.dist>2)zoom=clamp(zoom*now.dist/previous.dist,.6,3.2);
      const ratio=zoom/old,ax=(previous.x-box.left)/box.width-.5,ay=(previous.y-box.top)/box.height-.5;
      move((now.x-previous.x)/box.width+ax+(dx-ax)*ratio,(now.y-previous.y)/box.height+ay+(dy-ay)*ratio);
      requestDraw();
    });
    for(const evt of ['pointercancel','pointerup','lostpointercapture'])display.addEventListener(evt,ev=>fingers.delete(ev.pointerId));
    display.addEventListener('keydown',ev=>{
      const step={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.025],ArrowDown:[0,.025]}[ev.key];
      if(!step||before||!raw||saving||worker)return;
      ev.preventDefault();move(dx+step[0],dy+step[1]);draw();
    });
    root.addEventListener('input',({target})=>{
      if(!raw||saving||worker||!target.dataset.rtRange)return;
      before=false;
      if(target===sliders[0])zoom=Number(target.value)/100;
      else light=Number(target.value);
      requestDraw();
    });
    root.addEventListener('cancel',event=>{
      event.preventDefault();
      if(!provider.hidden&&!transferring)return sharePanel(false);
      if(!saving)finish();
    });
    root.addEventListener('close',()=>finish());
    root.addEventListener('click',async event=>{
      const key=event.target.closest('button[data-rt]')?.dataset.rt;
      if(!key||ended||saving)return;
      if(key==='cancel')return finish();
      if(!raw||transferring)return;
      if(key==='chatgpt'&&!worker)return sharePanel(true);
      if(!provider.hidden){
        if(key==='back')return sharePanel(false);
        if(key==='share')return share();
        if(key==='copy')return copyPrompt();
        if(key==='import')return input.click();
        if(key==='download'){
          try{
            const file=shareFile(source,original);
            const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;
            provider.append(link);link.click();link.remove();
            setTimeout(()=>URL.revokeObjectURL(link.href),30000);
          }catch{markStatus('Impossible d’enregistrer la photo. Choisis l’original dans Photos.')}
        }
        return;
      }
      if(key==='ai')return removeBackground();
      if(key==='reset'){
        stop();switchPhoto(start);draw();markStatus('Réglages réinitialisés.');return;
      }
      if(worker)return;
      if(key==='rotate'){
        before=false;turn=(turn+1)%4;[dx,dy]=[-dy,dx];draw();
      }else if(key==='before'||key==='after'){
        before=key==='before';draw();
      }else if(key==='save'&&!before&&!button('save').disabled){
        saving=true;draw();
        try{
          const data=exportImage(display,light);
          await apply(data);
          finish(true);
        }catch(err){
          saving=false;draw();markStatus(err?.message||'Retouche impossible. Tu peux modifier le cadrage.');
        }
      }
    });
    root.showModal();
    decode(image).then(async pic=>{
      const initial=original===image?pic:await decode(original);
      if(ended){free(pic);if(initial!==pic)free(initial);return}
      start=pic;source=initial;switchPhoto(start);
      for(const control of root.querySelectorAll('button,input'))control.disabled=false;
      markStatus('Glisse pour cadrer. Pince pour zoomer.');
      draw();
    }).catch(()=>{if(!ended)markStatus('Photo illisible. Ferme cette fenêtre puis choisis une autre image.')});
  }
  return {open};
}

