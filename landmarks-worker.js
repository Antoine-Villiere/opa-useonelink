// A short-lived worker per pair of pictures. Never receives file names,
// metadata or source files. Only the two eyes leave this worker.
import {ort,initialise} from './inference.js?opa=c64cd4163afbb389';
import {detectEyes} from './landmarks.js?opa=c64cd4163afbb389';
const model=['yunet-ebafce4e.onnx',229738,'ebafce4e3c118d6554634be5c27ab333b4c047a9a8c3faf1d7cf93101c22f0f0'];
let session;
self.onmessage=async({data})=>{
 try{
  if(data?.init){
   session=await initialise(model,progress=>postMessage({progress}));
   postMessage({ready:true});return;
  }
  const {side,pixels}=data;
  if(!session||![256,320,384,512,640].includes(side)||!(pixels instanceof Uint8ClampedArray)||pixels.length!==side*side*4)throw Error();
  const count=side*side,x=new Float32Array(count*3);
  for(let i=0;i<count;i++){
   x[i]=pixels[4*i+2];x[i+count]=pixels[4*i+1];x[i+2*count]=pixels[4*i];
  }
  const input=new ort.Tensor('float32',x,[1,3,side,side]);
  let result;
  try{
   result=await session.run({input});
   postMessage(detectEyes(result,side));
  }finally{
   input.dispose();
   if(result)for(const tensor of Object.values(result))tensor.dispose();
  }
 }catch{postMessage({failure:true})}
};
