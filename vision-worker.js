// One isolated inference at a time. The model sees only an in-memory crop.
// No labels, photos, preferences or features are transmitted or stored.
import {labels,palette,details,dictionary} from './retouch/vocabulary.js';
import * as ort from './retouch/ort.js';
const side=224,size=side*side,dim=512;
const wasm=['ort-wasm-simd-threaded.wasm',14848852,'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'];
const vision=['tinyclip-5b2301fc.onnx',68317237,'5b2301fc2f57addc5a69d15762ec9e5e7cf204a868419d32176c737cb1984932'];
const raw=Uint8Array.from(atob(dictionary),s=>s.charCodeAt(0)),bank=new DataView(raw.buffer);
const vectors=Float32Array.from({length:raw.length/2},(_,n)=>bank.getInt16(n*2,true)/32767);
const mean=[.48145466,.4578275,.40821073],sigma=[.26862954,.26130258,.27577711];
let session,received=0;
async function load([path,count,sha]){
 const req=await fetch(new URL('./retouch/'+path,import.meta.url),{
    mode:'same-origin',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'
 });
 if(!req.ok||!req.body)throw Error('file');
 const bytes=new Uint8Array(count),reader=req.body.getReader();
 let offset=0,last=0;
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   if(offset+value.length>count)throw Error('size');
   bytes.set(value,offset);offset+=value.length;received+=value.length;
   if(offset-last>1048576||offset===count){
    last=offset;postMessage({progress:Math.round(94*received/(wasm[1]+vision[1]))});
   }
  }
 }finally{reader.releaseLock()}
 if(offset!==count)throw Error('size');
 const sum=await crypto.subtle.digest('SHA-256',bytes);
 if([...new Uint8Array(sum)].map(a=>a.toString(16).padStart(2,'0')).join('')!==sha)throw Error('size');
 return bytes;
}
async function open(){
 if(vectors.length!==(labels.length+palette.length+details.flat().length)*dim)throw Error('size');
 ort.env.logLevel='error';
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 const [engine,bytes]=await Promise.all([load(wasm),load(vision)]);
 ort.env.wasm.wasmBinary=engine;
 postMessage({progress:96});
 session=await ort.InferenceSession.create(bytes,{
   executionProviders:['wasm'],executionMode:'sequential',graphOptimizationLevel:'all',
   enableCpuMemArena:false,enableMemPattern:true
 });
}
function normalise(pixels){
 if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==size*4)throw Error('image');
 let s=0,s2=0;
 const x=new Float32Array(size*3);
 for(let n=0;n<size;n++){
  const y=.2126*pixels[4*n]+.7152*pixels[4*n+1]+.0722*pixels[4*n+2];
  s+=y;s2+=y*y;
  for(let c=0;c<3;c++)x[n+c*size]=(pixels[4*n+c]/255-mean[c])/sigma[c];
 }
 return s2/size-(s/size)**2<12?null:x;
}
function classify(features){
 if(features?.length!==dim||features.some(v=>!Number.isFinite(v)))throw Error('data');
 const norm=Math.hypot(...features);
 if(norm<1e-6)throw Error('data');
 function ranked(vocab,first=0){
  return vocab.map((word,i)=>{
   const off=(first+i)*dim;
   let dot=0;
   for(let j=0;j<dim;j++)dot+=features[j]*vectors[off+j];
   return {word,score:dot/norm};
  }).sort((a,b)=>b.score-a.score);
 }
 const rankedTypes=ranked(labels),top=rankedTypes[0],alt=rankedTypes[1];
 const [name,category]=top.word;
 const reject=rankedTypes.find(x=>x.word[1]==='reject');
 if(category==='reject'||top.score<.192||top.score-reject.score<.028)return {isPiece:false};
 const colors=ranked(palette,labels.length);
 const color=colors[0].word;
 const traitsFound=[];
 if(category==='top'||category==='outer'||category==='dress'){
  let next=labels.length+palette.length;
  const traits=details.map((group,i)=>{
   const [a,b]=ranked(group,next);next+=group.length;
   return a.score-b.score>[.014,.029,.022,.034][i]?a.word:'';
  });
  const [pattern,sleeves,neck,pocket]=traits;
  if(sleeves)traitsFound.push(sleeves);
  if(neck&&category==='top'&&['T-shirt','Sweat','Pull'].includes(name)&&neck!=='Col polo')traitsFound.push(neck);
  if(pattern&&pattern!=='Uni')traitsFound.push(pattern);
  if(pocket&&pocket!=='Aucun'&&['Chemise','Chemisette','Surchemise','Polo'].includes(name))traitsFound.push(pocket);
 }
 // A possible subtype is shown as an option. Joggers and dress trousers
 // look similar on a hanger, so keep a neutral name for ambiguous trousers.
 const names=name==='Jogging'?['Pantalon',name]:[name];
 if(alt.word[0]&&top.score-alt.score<.017&&!names.includes(alt.word[0]))names.push(alt.word[0]);
 const other=names.slice(1).map(n=>labels.find(([a])=>a===n)).filter(Boolean);
 // A normalized descriptor travels only to the originating tab. It never
 // enters a garment, a backup, or a remote request.
 const descriptor=Float32Array.from(features,x=>x/norm);
 return {isPiece:true,descriptor,name:names[0],category,color,features:traitsFound.join(' · '),margin:top.score-alt.score,match:top.score-reject.score,
  alternate:other,otherColor:colors[0].score-colors[1].score<.013?colors[1].word:'',
  uncertain:top.score-alt.score<.009||top.score<.213};
}
async function evaluate(x){
 const input=new ort.Tensor('float32',x,[1,3,side,side]);
 let output;
 try{
  output=(await session.run({pixel_values:input})).image;
  return classify(output.data);
 }finally{input.dispose();output?.dispose()}
}
// For landscape pictures, also read the sensor axes in both portrait
// directions. Photo bytes and the saved image orientation never change.
function quarterTurn(x,clockwise){
 const out=new Float32Array(x.length);
 for(let k=0;k<3;k++)for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const next=clockwise?i*side+side-j-1:(side-1-i)*side+j;
  out[k*size+next]=x[k*size+j*side+i];
 }
 return out;
}
function tones(info,pixels){
 if(!info.isPiece)return info;
 // Verify strong changes in brightness on the middle of a textile.
 // A single highlight or a pale background is not evidence of stripes.
 let dark=0,light=0,lines=0,bright=false,count=0,red=0,blue=0,green=0,white=0,warm=0;
 for(let j=49;j<171;j++){
  let high=0,low=0;
  for(let i=91;i<133;i++){
   const v=j*side+i;
   const [r,g,b]=[0,1,2].map(c=>pixels[c*size+v]*sigma[c]+mean[c]);
   const l=(r+g+b)/3;
   if(l<.39){low++;dark++;red+=r;green+=g;blue+=b}
   if(l>.77){light++;high++}
   if(l>.84&&Math.max(r,g,b)-Math.min(r,g,b)<.045)white++;
   if(l>.78&&r>b+.028)warm++;
   count++;
  }
  if(high>=38){if(!bright)lines++;bright=true}
  if(low>=36)bright=false;
 }
 if(dark>.51*count&&['Blanc','Écru','Beige'].includes(info.color)){
  info.otherColor=info.color;
  info.color=blue>red+dark*.042?'Bleu foncé':blue>red+dark*.015?'Anthracite':'Noir';
 }
 if(info.color==='Marron'&&dark>.7*count&&green<dark*.158){
  info.otherColor=info.color;info.color='Noir';
 }
 // Use the colour of the surface to disambiguate close label scores.
 // Burgundy has a purple or red cast; low-chroma dark leather may read brown.
 if(info.color==='Bordeaux'&&info.otherColor==='Marron'&&dark>.38*count&&red>blue+.021*dark&&green>blue-.002*dark){
  info.otherColor=info.color;info.color='Marron';
 }
 if(info.color==='Écru'&&white>.58*count&&warm<.07*count){
  info.otherColor=info.color;info.color='Blanc';
 }
 if(info.color==='Bleu foncé'&&info.otherColor==='Bleu marine'&&dark>.85*count&&red<.26*dark&&blue>red+.045*dark){
  info.otherColor=info.color;info.color='Bleu marine';
 }
 if(lines>=3&&dark>.40*count&&light>.12*count&&['top','dress'].includes(info.category)&&!['Blanc','Écru'].includes(info.color)){
  if(!info.features.includes('Rayures'))info.features=[info.features,'Rayures horizontales'].filter(Boolean).join(' · ');
  info.color+=' et écru';
 }
 return info;
}
async function inspect(pixels,landscape){
 const info=await evaluate(pixels);
 if(!landscape||info.isPiece&&info.margin>.035)return info;
 const scans=[info,await evaluate(quarterTurn(pixels,true)),await evaluate(quarterTurn(pixels,false))];
 const pick=scans.filter(a=>a.isPiece);
 if(!pick.length||!info.isPiece&&pick.length<2)return info;
 const rank=a=>pick.filter(b=>b.name===a.name).length*.021+a.margin+.4*a.match;
 return pick.sort((a,b)=>rank(b)-rank(a))[0];
}
self.onmessage=async({data})=>{
 try{
  if(!session)await open();
  if(data.init){
   // Exercise every operator before declaring the device ready.
   await evaluate(new Float32Array(3*size));
   return postMessage({ready:true});
  }
  const pixels=normalise(data.pixels);
  const info=pixels?tones(await inspect(pixels,data.landscape),pixels):{isPiece:false};
  postMessage({info});
 }catch(error){
  postMessage({failure:['data','image','size','file'].includes(error?.message)?error.message:'engine'});
 }
};
