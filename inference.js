// Worker-only engine. Read the exact expected number of bytes and verify
// both public artifacts even when loaded without a service worker.
import * as ort from './retouch/ort.js';
export {ort};
const wasm=['ort-wasm-simd-threaded.wasm',14848852,'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'];
async function load([path,count,sha],update){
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
   bytes.set(value,offset);offset+=value.length;
   if(offset-last>1048576||offset===count){
    update(offset-last);last=offset;
   }
  }
 }finally{reader.releaseLock()}
 if(offset!==count)throw Error('size');
 const sum=await crypto.subtle.digest('SHA-256',bytes);
 if([...new Uint8Array(sum)].map(a=>a.toString(16).padStart(2,'0')).join('')!==sha)throw Error('size');
 return bytes;
}
export async function initialise(model,progress){
 let received=0;
 const update=n=>{
  received+=n;
  progress(Math.round(94*received/(wasm[1]+model[1])));
 };
 ort.env.logLevel='error';
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 const [engine,bytes]=await Promise.all([load(wasm,update),load(model,update)]);
 ort.env.wasm.wasmBinary=engine;
 progress(96);
 return await ort.InferenceSession.create(bytes,{
   executionProviders:['wasm'],executionMode:'sequential',graphOptimizationLevel:'all',
   enableCpuMemArena:false,enableMemPattern:true
 });
}
