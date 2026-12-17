// Dialogs own their cancel policy (drafts, camera, busy states and nested views).
// A swipe only requests a cancellation, like Escape on the same open dialog.
const handles='.grip,.sheetHead,.catHead,.rt-top,.eveningHead';
const interactive=[
 'a','button','input','textarea','select','label','summary','audio','video','canvas','iframe',
 '[contenteditable]:not([contenteditable="false"])','[draggable="true"]','[data-no-dismiss]',
 '[role="button"]','[role="link"]','[role="slider"]','[role="tab"]','[role="switch"]','[role="textbox"]',
 '.chips','.fit-stage','.fit-view','.fit-controls','.fit-rotate','.catStage','.catFinder','.rt-stage','.rt-sliders'
].join(',');
const installed=new WeakMap();

export function dismissDirection(dx,dy,edge){
 if(Math.max(Math.abs(dx),Math.abs(dy))<7)return '';
 if(dy>1.3*Math.abs(dx))return 'y';
 if(edge&&dx>1.5*Math.abs(dy))return 'x';
 return 'ignore';
}
export function shouldDismiss(distance,span,velocity){
 const threshold=Math.max(76,Math.min(132,span*.28));
 return velocity>-.35&&(distance>=threshold||distance>=52&&velocity>.72);
}
export function installDismiss(doc=document){
 if(installed.has(doc))return installed.get(doc);
 const win=doc.defaultView,life=new AbortController();
 let gesture,blockClickUntil=0;
 function listen(target,type,fn,controller=life,passive=true){
  target.addEventListener(type,fn,{capture:true,passive,signal:controller.signal});
 }
 function same(g){
  return g===gesture&&g.root.open&&g.root.isConnected&&g.root.contains(g.target)&&
   g.root.firstElementChild===g.first&&!g.root.matches('[data-camera],[aria-busy="true"]');
 }
 function onTop(g){
  return doc.elementFromPoint(g.x,g.y)?.closest('dialog[open]')===g.root;
 }
 function clean(g){
  if(g!==gesture)return;
  gesture=null;
  g.events.abort();g.watcher?.disconnect();win.clearTimeout(g.timer);
  delete g.root.dataset.dismiss;delete g.root.dataset.dismissAxis;
  g.root.style.removeProperty('--dismiss-distance');
 }
 function settle(g,leave=false){
  if(!same(g)||!g.axis)return clean(g);
  g.events.abort();
  g.events=new AbortController();
  g.settling=true;
  const root=g.root;
  const finish=()=>{
   if(gesture!==g)return;
   const request=leave&&same(g);
   clean(g);
   // Restore the original geometry before hit testing. A nested sheet, a
   // replacement in the same dialog, or an intervening close wins the race.
   if(request&&onTop(g))root.dispatchEvent(new win.Event('cancel',{cancelable:true}));
  };
  if(win.matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
  const end=g.axis==='x'?win.innerWidth-g.left:win.innerHeight-g.top;
  root.dataset.dismiss=leave?'leave':'reset';
  root.style.setProperty('--dismiss-distance',(leave?Math.ceil(end)+4:0)+'px');
  listen(root,'transitionend',ev=>{
   if(ev.target===root&&ev.propertyName==='translate')finish();
  },g.events);
  g.timer=win.setTimeout(finish,260);
 }
 function abort(){
  if(!gesture)return;
  if(gesture.settling)clean(gesture);
  else settle(gesture);
 }
 function begin(ev,touch){
  if(gesture){
   if(!gesture.settling)abort();
   return;
  }
  blockClickUntil=0;
  if(ev.defaultPrevented)return;
  // Touch events may carry keyboard meta-state on Android. Only reserve
  // modified pointer drags for desktop text selection and shortcuts.
  if(!touch&&ev.pointerType!=='touch'&&(ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey))return;
  if(touch?ev.touches.length!==1:ev.button!==0||ev.isPrimary===false)return;
  const target=ev.target,root=target.closest?.('dialog[open]');
  if(!root||target.closest(interactive)||root.matches('[data-dismiss],[data-camera],[aria-busy="true"]'))return;
  if(root.getAnimations?.().some(a=>a.pending||a.playState==='running'))return;
  const handle=target.closest(handles),point=touch?ev.touches[0]:ev;
  const {clientX:x,clientY:y}=point,rect=root.getBoundingClientRect();
  if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return;
  if(!handle){
   // Keep the title available when the keyboard is open. Only the body of
   // the sheet competes with a focused field or native text selection.
   if(root.contains(doc.activeElement)&&doc.activeElement?.matches('input,select,textarea,[contenteditable="true"],[role="textbox"]'))return;
   const selection=doc.getSelection();
   if(selection&&!selection.isCollapsed&&root.contains(selection.anchorNode))return;
   for(let node=target;node;node=node.parentElement){
    if(Math.abs(node.scrollTop)>1)return;
    if(node.scrollWidth>node.clientWidth+1&&/auto|scroll/.test(win.getComputedStyle(node).overflowX))return;
    if(node===root)break;
   }
  }
  const g={root,target,first:root.firstElementChild,x,y,top:rect.top,left:rect.left,touchPointer:!touch&&ev.pointerType==='touch',
   edge:x-rect.left>=44&&x-rect.left<=(handle?Math.max(76,rect.width*.56):76),events:new AbortController(),
   samples:[{time:ev.timeStamp,distance:0}],axis:''};
  if(!onTop(g))return;
  gesture=g;
  const id=touch?point.identifier:ev.pointerId;
  function move(event,release=false){
   if(!touch&&event.pointerId!==id)return;
   if(!same(g)||touch&&!release&&event.touches.length!==1)return abort();
   const current=touch?(release?event.changedTouches[0]:event.touches[0]):event;
   if(!current||touch&&current.identifier!==id)return abort();
   const dx=current.clientX-x,dy=current.clientY-y;
   if(!g.axis){
    if(release)return clean(g);
    const direction=dismissDirection(dx,dy,g.edge);
    if(direction==='ignore')return clean(g);
    if(!direction)return;
    if(!onTop(g)||!handle&&Math.abs(root.scrollTop)>1)return clean(g);
    g.axis=direction;
    root.dataset.dismissAxis=g.axis;
    root.dataset.dismiss='drag';
   }
   // GeckoView can deliver non-cancelable move events on a grip even
   // though its touch-action already reserves panning for the app.
   // Native list scrolling must still win everywhere else.
   if(touch&&!event.cancelable&&!release&&!handle)return abort();
   if(event.cancelable)event.preventDefault();
   const distance=Math.max(0,g.axis==='x'?dx:dy);
   const samples=g.samples,time=event.timeStamp;
   while(samples.length&&time-samples[0].time>100)samples.shift();
   const first=samples[0];
   const speed=first?(distance-first.distance)/Math.max(16,time-first.time):0;
   samples.push({time,distance});
   if(release){
    blockClickUntil=Date.now()+450;
    const span=g.axis==='x'?rect.width:rect.height;
    const cross=Math.abs(g.axis==='x'?dy:dx);
    return settle(g,cross<distance&&shouldDismiss(distance,span,speed));
   }
   root.style.setProperty('--dismiss-distance',distance+'px');
  }
  // Non-passive touch listeners only exist during an eligible gesture.
  // Leave the browser in charge of every other list scroll and pinch.
  listen(doc,touch?'touchmove':'pointermove',move,g.events,false);
  listen(doc,touch?'touchend':'pointerup',event=>move(event,true),g.events,false);
  listen(doc,touch?'touchcancel':'pointercancel',abort,g.events);
  if(win.MutationObserver){
   g.watcher=new win.MutationObserver(changes=>{
    if(changes.some(c=>c.target.localName==='dialog'&&(c.target===root||c.target.open)))clean(g);
   });
   g.watcher.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open']});
  }
 }
 // Headers reserve panning in CSS. Start at pointerdown so that
 // browsers which consume the following touchstart still deliver a drag.
 // The body keeps its native scrolling and its single-touch fallback.
 listen(doc,'touchstart',ev=>{
  if(gesture?.touchPointer&&ev.touches.length===1)return;
  begin(ev,true);
 });
 listen(doc,'pointerdown',ev=>{
  if(ev.pointerType!=='touch'||ev.target.closest?.(handles))begin(ev,false);
 });
 listen(doc,'click',ev=>{
  if(ev.detail===0||!gesture?.axis&&Date.now()>=blockClickUntil)return;
  ev.preventDefault();ev.stopImmediatePropagation();
 },life,false);
 listen(doc,'visibilitychange',abort);
 // A pointer down on the grip blurs the previously focused field or button.
 // Only loss of focus by the whole window should interrupt a drag.
 listen(win,'blur',ev=>{if(ev.target===win)abort()});
 listen(win,'resize',abort);
 const uninstall=()=>{if(gesture)clean(gesture);life.abort();installed.delete(doc)};
 installed.set(doc,uninstall);
 return uninstall;
}
