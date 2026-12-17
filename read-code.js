// Decoding stays on the device. A label can propose a reference, never a navigation.
import {checkedImage} from './vault.js?opa=b6eb87464eeba18f';
function gtin(digits){
 if(!/^(?:\d{8}|\d{12,14})$/.test(digits))return false;
 return [...digits].reverse().reduce((a,b,i)=>a+Number(b)*(i%2?3:1),0)%10===0;
}
const compact=key=>key.toUpperCase().replace(/[\s\-./_]/g,'');
export const sameCode=(a,b)=>!!a&&!!b&&compact(a)===compact(b);
export function productCode(input){
 const text=String(input||'').trim();
 if(text.length>2000)return;
 if(gtin(text))return {sku:text};
 if(/^(?:ref|réf|sku|article|art\.?|style)[\s.:#-]+/i.test(text)){
  const sku=text.replace(/^[^\s.:#-]+[\s.:#-]+/i,'');
  if(/^[a-zA-Z0-9][a-zA-Z0-9/_ .-]{3,39}$/.test(sku)&&/\d/.test(sku))return {sku};
 }
 if(/^\d{4}\/\d{3}\/\d{3}$/.test(text))return {sku:text};
 let u;
 try{u=new URL(text)}catch{return}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return;
 const domain=d=>u.hostname===d||u.hostname.endsWith('.'+d);
 const gs1=u.pathname.match(/\/01\/(\d{14})(?:\/|$)/)?.[1];
 if(gs1&&gtin(gs1))return {sku:gs1};
 const brands={'zara.com':'Zara','hm.com':'H&M','cos.com':'COS','uniqlo.com':'Uniqlo','zalando.ch':'Zalando','zalando.fr':'Zalando','mango.com':'Mango','adidas.com':'adidas','nike.com':'Nike','marc-o-polo.com':'Marc O’Polo'};
 const vendor=Object.keys(brands).find(domain);
 if(!vendor)return;
 const paths=[/[-/]p(\d{7,12})(?=\D|$)/i,/(?:\.|\/|-)(\d{8,14})(?:\.html)?\/?$/i,/\/products\/([A-Z]\d{6})/i];
 const sku=paths.map(p=>u.pathname.match(p)?.[1]).find(Boolean)||['sku','productId','article','reference'].map(n=>u.searchParams.get(n)).find(v=>v&&/^[A-Za-z0-9-]{5,35}$/.test(v)&&/\d/.test(v));
 if(sku)return {sku,brand:vendor.startsWith('zalando.')?'':brands[vendor]};
}
export function readInvitation(text,origin){
 const prefix=origin+'/#invite=';
 if(typeof text!=='string'||text.length!==prefix.length+64||!text.startsWith(prefix))return '';
 const code=text.slice(prefix.length);
 return /^[a-f0-9]{64}$/.test(code)?code:'';
}
export async function readCode(file,onlyQR=false){
 const data=await checkedImage(file,true),url=URL.createObjectURL(data);
 const img=new Image();
 let worker;
 try{
  img.src=url;await img.decode();
  const scale=Math.min(1,1560/Math.max(img.width,img.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  let list=[];
  if('BarcodeDetector' in globalThis){
   try{
    const detector=onlyQR?new BarcodeDetector({formats:['qr_code']}):new BarcodeDetector();
    const found=await detector.detect(canvas);
    list=[...new Set(found.map(x=>x.rawValue).filter(x=>onlyQR?!!x:!!productCode(x)))];
   }catch{}
  }
  if(list.length>1)throw Error('Plusieurs codes visibles. Cadre une seule étiquette.');
  if(list.length)return list[0];
  const {data:pixels,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>{
   worker=new Worker(new URL('./read-code.js?opa=b6eb87464eeba18f',import.meta.url),{type:'module'});
   const timer=setTimeout(()=>done(),8000);
   function done(value){
    clearTimeout(timer);
    if(value)resolve(value);
    else reject(Error('QR code illisible. Rapproche-toi et montre le code entier.'));
   }
   worker.onmessage=ev=>done(ev.data);
   worker.onerror=ev=>{ev.preventDefault();done()};
   worker.postMessage({pixels,width,height},[pixels.buffer]);
  });
 }finally{worker?.terminate();URL.revokeObjectURL(url)}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async ev=>{
  try{
   const {default:decode}=await import('./jsqr.js?opa=b6eb87464eeba18f');
   const {pixels,width,height}=ev.data;
   self.postMessage(decode(pixels,width,height)?.data||'');
  }catch{self.postMessage('')}
 };
}
