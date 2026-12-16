// One worker per selected film. The decoder reads this Blob by range. No
// metadata, audio, location, path or original film leaves the worker.
const sha='b4c1884735a9fd551a8bdfd0af71fc7c61d4fbf03882694b2cdd0b60dcb02f64';
const address='/reader/film.wasm';
const hex=buffer=>Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');
const fail=code=>{throw Object.assign(Error(),{code})};
async function open(file){
 let bytes;
 try{
  const reply=await fetch(address,{credentials:'omit',redirect:'error'});
  if(!reply.ok)fail('download');
  bytes=await reply.arrayBuffer();
  if(bytes.byteLength!==3770894||hex(await crypto.subtle.digest('SHA-256',bytes))!==sha)fail('download');
 }catch{fail('download')}
 const module=await WebAssembly.compile(bytes),reader=new FileReaderSync();
 let api,load=0;
 const denied=()=>8; // WASI EBADF. There are no open handles.
 const wasi=Object.fromEntries(WebAssembly.Module.imports(module).filter(v=>v.module==='wasi_snapshot_preview1').map(v=>[v.name,denied]));
 wasi.environ_get=()=>0;
 wasi.environ_sizes_get=(n,len)=>{
  const data=new DataView(api.memory.buffer);
  data.setUint32(n,0,true);data.setUint32(len,0,true);return 0;
 };
 wasi.proc_exit=()=>fail('decode');
 const read=(pos,to,length)=>{
  if(pos<0||length<1||pos+length>file.size||length>24e6||(load+=length)>file.size*4+2e6)return -1;
  const part=reader.readAsArrayBuffer(file.slice(pos,pos+length));
  if(part.byteLength!==length)return -1;
  new Uint8Array(api.memory.buffer,to,length).set(new Uint8Array(part));
  return length;
 };
 const instance=await WebAssembly.instantiate(module,{wasi_snapshot_preview1:wasi,film:{read}});
 api=instance.exports;api._initialize();
 const result=api.start(file.size);
 if(result!==0)fail(({'-2':'length','-3':'orientation','-4':'large'})[result]||'decode');
 return api;
}
async function run(file){
 if(!(file instanceof Blob)||!file.size||file.size>290e6)fail('decode');
 const api=await open(file);
 const width=api.cols(),height=api.rows(),angle=api.turn(),pitch=api.pitch(),start=api.pixels();
 if(width<1||height<1||width>1280||height>1280||pitch<4*width||pitch>4*width+64)fail('decode');
 const pixels=new Uint8ClampedArray(width*height*4);
 const raw=new OffscreenCanvas(width,height),source=raw.getContext('2d',{alpha:false});
 const canvas=new OffscreenCanvas(angle%2?height:width,angle%2?width:height);
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.translate(canvas.width*.5,canvas.height*.5);ctx.rotate(angle*Math.PI*.5);
 const tiny=new OffscreenCanvas(24,36).getContext('2d',{willReadFrequently:true});
 for(let i=0;i<=24;i++){
  if(api.step()!==i+1)fail('decode');
  const data=new Uint8ClampedArray(api.memory.buffer,start,pitch*height);
  if(pitch===width*4)pixels.set(data);
  else for(let j=0;j<height;j++)pixels.set(data.subarray(j*pitch,j*pitch+width*4),j*width*4);
  source.putImageData(new ImageData(pixels,width,height),0,0);
  ctx.drawImage(raw,-width/2,-height/2);
  tiny.drawImage(canvas,0,0,24,36);
  const sample=tiny.getImageData(4,1,16,34).data;
  const image=i===24?null:await canvas.convertToBlob({type:'image/jpeg',quality:.94});
  const hash=image?hex(await crypto.subtle.digest('SHA-256',await image.arrayBuffer())):null;
  self.postMessage({index:i,sample,image,hash},[sample.buffer]);
 }
}
self.onmessage=ev=>{
 self.onmessage=null;
 run(ev.data).catch(e=>self.postMessage({error:typeof e?.code==='string'?e.code:'decode'})).finally(()=>self.close());
};
