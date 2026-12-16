import {silhouette,buildShape} from './volume-shape.js?opa=36708141f90f0e85';
// One short-lived worker per reconstruction. Never persist face or body measurements.
const views=[];
self.onmessage=event=>{
 try{
  const {rgba,width,height,index}=event.data;
  if(index!==views.length||index>=4||!(rgba instanceof ArrayBuffer))throw Error();
  views.push(silhouette(new Uint8ClampedArray(rgba),width,height,index%2===1));
  if(views.length<4){self.postMessage({index});return}
  const {vertices,indices}=buildShape(views);
  self.postMessage({index,vertices,indices},[vertices.buffer,indices.buffer]);
  self.close();
 }catch{
  self.postMessage({invalid:true});self.close();
 }
};
