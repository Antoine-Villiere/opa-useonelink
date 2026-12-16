import {media} from './vault.js';
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
const modulo=a=>(a%360+360)%360;
export function nearest(frames,angle){
 const distance=a=>Math.abs(modulo(a-angle+180)-180);
 return frames.reduce((best,f)=>distance(f.angle)<distance(best.angle)?f:best,frames[0]);
}
// Every pose is a distinct photograph. Only translation and uniform scaling
// are applied for inspection. Keep at most the two neighbors and current pose.
export function turntable(root,frames,{initial=0,onTurn=()=>{}}={}){
 const ordered=frames.slice().sort((a,b)=>a.angle-b.angle);
 const stage=root.querySelector('[data-stage]'),position=root.querySelector('[data-position]');
 let shown,aim=nearest(ordered,initial),active=true,job=0,zoom=1,x=0,y=0,view=aim.angle;
 let drag=null,lastTap=0,timer=0,moved=false;
 let playing=false,orbitTimer=0,run=0;
 const orbit=root.querySelector('[data-orbit]');
 const points=new Map(),cache=new Map(),bindings=[];
 const handle=(el,k,fn,opts)=>{el.addEventListener(k,fn,opts);bindings.push(()=>el.removeEventListener(k,fn,opts))};
 const at=(index,offset)=>ordered[(index+offset+ordered.length)%ordered.length];
 const index=()=>ordered.indexOf(aim);
 const bindScale=()=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  x=limit(x,-(zoom-1)*w/2,(zoom-1)*w/2);y=limit(y,-(zoom-1)*h/2,(zoom-1)*h/2);
  stage.style.setProperty('--zoom',zoom);stage.style.setProperty('--dx',x+'px');stage.style.setProperty('--dy',y+'px');
  const reset=root.querySelector('[data-move=reset]');
  if(reset)reset.textContent=Math.round(zoom*100)+' %';
 };
 function updateBar(){
  if(!position)return;
  position.style.setProperty('--progress',String(aim.angle/(ordered.at(-1).angle||360)));
  position.setAttribute('aria-valuenow',String(aim.angle));
  position.setAttribute('aria-valuetext','Vue '+(index()+1)+' sur '+ordered.length);
 }
 function dispose(which){
  const item=cache.get(which);
  if(!item)return;
  cache.delete(which);item.cancelled=true;
  if(item.url)URL.revokeObjectURL(item.url);
 }
 function obtain(frame){
  const hash=frame.hash,ex=cache.get(hash);
  if(ex)return ex.ready;
  const item={};
  cache.set(hash,item);
  return item.ready=(async()=>{
   const blob=await media(hash);
   if(!active||item.cancelled)return;
   const img=new Image();img.decoding='async';img.draggable=false;
   img.alt='Photo · vue '+(ordered.indexOf(frame)+1)+' sur '+ordered.length;
   item.url=URL.createObjectURL(blob);img.src=item.url;
   await img.decode();
   if(!active||item.cancelled)return;
   return img;
  })().catch(err=>{if(cache.get(hash)===item)dispose(hash);throw err});
 }
 async function display(frame){
  if(!active)return;
  aim=frame;updateBar();
  const ticket=++job;
  const next=[aim,at(index(),1),at(index(),-1)];
  const keys=new Set(next.map(f=>f.hash));
  for(const hash of cache.keys())if(!keys.has(hash)&&shown?.hash!==hash)dispose(hash);
  try{
   const photo=await obtain(frame);
   if(!active||!photo||ticket!==job)return;
   stage.replaceChildren(photo);stage.removeAttribute('aria-busy');
   shown=frame;bindScale();onTurn(frame);
   for(const hash of cache.keys())if(!keys.has(hash))dispose(hash);
   clearTimeout(timer);
   timer=setTimeout(()=>{if(active&&job===ticket)for(const adj of next.slice(1))obtain(adj).catch(()=>{})},80);
  }catch{
   if(active&&job===ticket){stage.removeAttribute('aria-busy');stage.textContent='Cette vue n’est pas disponible sur cet appareil.'}
  }
 }
 function stop(){
  run++;playing=false;clearTimeout(orbitTimer);
  orbit?.setAttribute('aria-pressed','false');
  orbit?.setAttribute('aria-label','Lancer un tour complet');
 }
 async function play(){
  if(playing||ordered.length<2||!active||document.hidden)return;
  const cycle=++run;
  playing=true;orbit?.setAttribute('aria-pressed','true');
  orbit?.setAttribute('aria-label','Arrêter la rotation');
  const slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pacing=slow?380:Math.min(400,Math.max(100,3600/ordered.length));
  let left=ordered.length;
  const advance=async()=>{
   if(!active||!playing||run!==cycle)return;
   if(!left--||document.hidden){stop();return}
   const started=performance.now();
   const next=at(index(),1);
   view=next.angle;await display(next);
   if(!active||!playing||run!==cycle)return;
   if(shown!==next||!left){stop();return}
   orbitTimer=setTimeout(advance,Math.max(54,pacing-(performance.now()-started)));
  };
  await advance();
 }
 if(orbit){
  handle(orbit,'click',()=>playing?stop():play());
  handle(document,'visibilitychange',()=>{if(document.hidden)stop()});
 }
 function move(amount){
  if(playing)stop();
  const goal=at(index(),amount);view=goal.angle;
  if(aim!==goal)display(goal);
 }
 function scale(z,cx=0,cy=0){
  if(playing)stop();
  const value=limit(z,1,4.5);
  x=cx-(cx-x)*value/zoom;y=cy-(cy-y)*value/zoom;
  zoom=value;bindScale();
 }
 const focus=(x,y)=>{
  const b=stage.getBoundingClientRect();
  return [x-b.left-b.width/2,y-b.top-b.height/2];
 };
 function begin(){
  const [p,q]=points.values();
  if(!p){drag=null;return}
  if(!q){drag={...p,zoom,x0:x,y0:y,angle:view};return}
  const [mx,my]=focus((p.x+q.x)/2,(p.y+q.y)/2);
  drag={zoom,dist:Math.max(1,Math.hypot(p.x-q.x,p.y-q.y)),mx,my,x0:x,y0:y};
 }
 handle(stage,'pointerdown',ev=>{
  if(ev.button!==0||points.size>=2)return;
  if(playing)stop();
  stage.setPointerCapture(ev.pointerId);
  points.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  moved=points.size>1;begin();
 });
 handle(stage,'pointermove',ev=>{
  if(!points.has(ev.pointerId)||!drag)return;
  points.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  const [a,b]=points.values();
  if(b){
   const [cx,cy]=focus((a.x+b.x)/2,(a.y+b.y)/2);
   zoom=limit(drag.zoom*Math.hypot(a.x-b.x,a.y-b.y)/drag.dist,1,4.5);
   x=cx-(drag.mx-drag.x0)*zoom/drag.zoom;y=cy-(drag.my-drag.y0)*zoom/drag.zoom;
   bindScale();return;
  }
  const dx=a.x-drag.x,dy=a.y-drag.y;
  if(Math.hypot(dx,dy)>6)moved=true;
  if(zoom>1){x=drag.x0+dx;y=drag.y0+dy;bindScale()}
  else if(moved&&ordered.length>1){
   view=modulo(drag.angle+dx*240/Math.max(200,stage.clientWidth));
   const target=nearest(ordered,view);
   if(target!==aim)display(target);
  }
 });
 function end(ev){
  if(!points.has(ev.pointerId))return;
  if(ev.type==='pointerup'&&!moved&&points.size===1){
   const t=performance.now();
   if(lastTap&&t-lastTap<320){scale(zoom===1?2.4:1,...focus(ev.clientX,ev.clientY));lastTap=0}
   else lastTap=t;
  }
  points.delete(ev.pointerId);view=aim.angle;begin();
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])handle(stage,k,end);
 handle(stage,'wheel',ev=>{ev.preventDefault();scale(zoom*Math.exp(-ev.deltaY*.002),...focus(ev.clientX,ev.clientY))},{passive:false});
 const actions={next:()=>move(1),prev:()=>move(-1),zoomIn:()=>scale(zoom+.5),zoomOut:()=>scale(zoom-.5),reset:()=>scale(1)};
 handle(root,'click',ev=>{const k=ev.target.closest('[data-move]')?.dataset.move;if(Object.hasOwn(actions,k))actions[k]()});
 handle(root,'keydown',ev=>{
  const key=({ArrowRight:'next',ArrowLeft:'prev','+':'zoomIn','=':'zoomIn','-':'zoomOut','0':'reset'})[ev.key];
  if(key&&Object.hasOwn(actions,key)){ev.preventDefault();actions[key]()}
 });
 if(position){
  const slide=ev=>{
   if(playing)stop();
   const rect=position.getBoundingClientRect();
   const angle=limit((ev.clientX-rect.left)/rect.width,0,1)*ordered.at(-1).angle;
   const frame=nearest(ordered,angle);
   if(aim!==frame){view=frame.angle;display(frame)}
  };
  handle(position,'pointerdown',ev=>{position.setPointerCapture(ev.pointerId);slide(ev)});
  handle(position,'pointermove',ev=>{if(position.hasPointerCapture(ev.pointerId))slide(ev)});
 }
 handle(window,'resize',bindScale);
 stage.setAttribute('aria-busy','true');display(aim);
 return ()=>{active=false;job++;clearTimeout(timer);stop();for(const unbind of bindings)unbind();stage.replaceChildren();for(const key of cache.keys())dispose(key)};
}
