// Local-only, serial processing. At most one decoded source is held on this
// thread. No account, storage or network resources are available to the job.
let tail=Promise.resolve();
self.onmessage=({data:{id,source}})=>{
 tail=tail.then(async()=>{
  let image,canvas;
  try{
   if(!(source instanceof Blob)||!source.size||source.size>32e6)throw Error();
   image=await createImageBitmap(source,{imageOrientation:'from-image'});
   const {width:w,height:h}=image;
   if(!w||!h||w*h>6e7)throw Error();
   const scale=Math.min(1,512/Math.max(w,h));
   const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
   canvas=new OffscreenCanvas(width,height);
   const ctx=canvas.getContext('2d');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,width,height);
   image.close();image=null;
   const result=await canvas.convertToBlob({type:'image/webp',quality:.91});
   const bytes=typeof FileReaderSync==='function'?new FileReaderSync().readAsArrayBuffer(result):await result.arrayBuffer();
   self.postMessage({id,type:result.type,bytes},[bytes]);
  }catch{self.postMessage({id})}
  finally{image?.close();if(canvas)canvas.width=canvas.height=1}
 });
};
