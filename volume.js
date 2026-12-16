import {cardinalViews,clamp} from './volume-shape.js?opa=9361087a0b27e2f8';
import {media} from './vault.js?opa=9361087a0b27e2f8';
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec4 ab;
layout(location=2) in vec4 cd;
layout(location=3) in vec4 weight;
uniform vec4 camera;
out vec4 uvA;
out vec4 uvB;
out vec4 weights;
out vec3 location3;
void main(){
 vec3 p = vec3(point.x*camera.x+point.z*camera.y,point.y,point.z*camera.x-point.x*camera.y);
 location3=p;
 gl_Position = vec4(p.x*camera.z, p.y*camera.w,-p.z,1.);
 uvA=ab; uvB=cd;
 // Preserve fine details at the four calibrated viewpoints. Incidence
 // weights on the mesh, not a dissolve between the source images.
 vec4 view=max(vec4(camera.xy,-camera.xy),vec4(0.));
 vec4 v2=view*view;
 vec4 w=weight*(vec4(.65)+v2*v2*v2*4.1);
 weights=w*dot(weight,vec4(1.))/max(.0001,dot(w,vec4(1.)));
}`;
const fragment=`#version 300 es
precision highp float;
in vec4 uvA;in vec4 uvB;in vec4 weights;in vec3 location3;
uniform sampler2D front;
uniform sampler2D leftView;
uniform sampler2D rear;
uniform sampler2D rightView;
out vec4 outputColor;
void main(){
 vec3 c=texture(front,uvA.xy).rgb*weights.x+texture(leftView,uvA.zw).rgb*weights.y+
        texture(rear,uvB.xy).rgb*weights.z+texture(rightView,uvB.zw).rgb*weights.w;
 vec3 n=normalize(cross(dFdx(location3),dFdy(location3)));
 float diffuse=max(0.,dot(n,normalize(vec3(-.42,.47,.79))));
 outputColor=vec4(c*(.937+.087*diffuse),1.);
}`;
const geometryError='Le volume de cette série est difficile à mesurer. Tu peux toujours parcourir les photos.';
const deviceError='Rotation continue indisponible sur cet appareil.';
function requireGPU(gl){
 if(!gl||gl.isContextLost())throw Error(deviceError);
}
function scene(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,stencil:false,depth:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
 requireGPU(gl);
 const program=gl.createProgram(),textures=[],buffers=[];
 function destroy(){
  if(!gl.isContextLost()){
   for(const t of textures)gl.deleteTexture(t);
   for(const b of buffers)gl.deleteBuffer(b);
   gl.deleteProgram(program);
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
 }
 try{
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type);
   gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error(deviceError)}
   gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(deviceError);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const camera=gl.getUniformLocation(program,'camera');
  function texture(img,index){
   requireGPU(gl);
   const t=gl.createTexture();textures.push(t);
   gl.activeTexture(gl.TEXTURE0+index);
   gl.bindTexture(gl.TEXTURE_2D,t);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.generateMipmap(gl.TEXTURE_2D);
   const sampler=['front','leftView','rear','rightView'][index];
   gl.uniform1i(gl.getUniformLocation(program,sampler),index);
   if(gl.getError()!==gl.NO_ERROR)throw Error(deviceError);
  }
  function mesh({vertices,indices}){
   for(const [target,array] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
    const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,array,gl.STATIC_DRAW);
   }
   for(const [index,offset] of [0,3,7,11].entries()){
    gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,index?4:3,gl.FLOAT,false,60,offset*4);
   }
   const length=indices.length;
   let last=-1;
   return degrees=>{
    requireGPU(gl);
    const h=canvas.clientHeight,w=canvas.clientWidth;
    if(!w||!h)return;
    const aspect=h/w,dpr=clamp(window.devicePixelRatio||1,1,Math.max(1,Math.min(3,1600/h)));
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    if(canvas.width!==width||canvas.height!==height){
     canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
    }else if(last===degrees)return;
    const phi=degrees*Math.PI/180,z=Math.min(1.86,4.1/aspect);
    const c=Math.cos(phi),s=Math.sin(phi);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(camera,c,s,z*aspect,z);
    gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,0);
    if(last<0&&gl.getError()!==gl.NO_ERROR)throw Error(deviceError);
    last=degrees;
    const shadow=canvas.parentElement;
    if(shadow){
     shadow.style.setProperty('--ground',(50+25*z)+'%');
     shadow.style.setProperty('--foot',(.063*c*z*aspect*50)+'%');
     shadow.style.setProperty('--size',Math.hypot(.08*c,.17*s)*z*aspect*50+'%');
     shadow.style.setProperty('--step',(.022*s*z*aspect*50)+'%');
    }
   };
  }
  return {texture,mesh,destroy};
 }catch(e){destroy();throw e}
}
function measure(worker,canvas,signal,index){
 const {width,height}=canvas;
 const rgba=canvas.getContext('2d').getImageData(0,0,width,height).data.buffer;
 return new Promise((resolve,reject)=>{
  const finish=(e,v)=>{
   signal.removeEventListener('abort',abort);clearTimeout(id);
   worker.onmessage=null;worker.onerror=null;
   if(e)reject(e);else resolve(v);
  };
  const abort=()=>finish(new DOMException('Interrompu','AbortError'));
  const id=setTimeout(()=>finish(Error(deviceError)),15000);
  worker.onmessage=e=>{
   if(e.data.invalid||e.data.index!==index)return finish(Error(geometryError));
   finish(null,e.data);
  };
  worker.onerror=()=>finish(Error(deviceError));
  signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted)return abort();
  worker.postMessage({rgba,width,height,index},[rgba]);
 });
}
export async function buildVolume(frames,canvas,signal,report=()=>{},read=media){
 const poses=cardinalViews(frames);
 if(!poses)throw Error(geometryError);
 signal.throwIfAborted();
 const worker=new Worker(new URL('./volume-worker.js?opa=9361087a0b27e2f8',import.meta.url),{type:'module'});
 const raster=document.createElement('canvas'),ctx=raster.getContext('2d',{willReadFrequently:true});
 let renderer,mesh;
 try{
  if(canvas)renderer=scene(canvas);
  for(const [index,pose] of poses.entries()){
   const blob=await read(pose.hash);
   signal.throwIfAborted();
   if(!blob)throw Error('Photo indisponible.');
   const url=URL.createObjectURL(blob);
   try{
    const img=new Image();img.src=url;await img.decode();
    signal.throwIfAborted();
    const h=img.naturalHeight,w=img.naturalWidth;
    if(w/h>.97||w/h<.36||h<480)throw Error(geometryError);
    raster.height=Math.min(h,1400);raster.width=Math.round(raster.height*w/h);
    ctx.drawImage(img,0,0,raster.width,raster.height);
    renderer?.texture(raster,index);
    mesh=await measure(worker,raster,signal,index);
    report(index+1);
   }finally{URL.revokeObjectURL(url)}
  }
  signal.throwIfAborted();
  if(!renderer)return true;
  const draw=renderer.mesh(mesh);
  return {draw,destroy:renderer.destroy,points:mesh.vertices.length/15,faces:mesh.indices.length/3};
 }catch(e){
  renderer?.destroy();
  if(e.name==='AbortError'||[deviceError,geometryError].includes(e.message))throw e;
  throw Error(deviceError);
 }finally{
  worker.terminate();raster.width=1;raster.height=1;
 }
}
