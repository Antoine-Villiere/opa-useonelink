import {outfitSlot} from './stylist.js?opa=a8cf3397b2550510';
import {renderInputs,upToDate} from './fitting.js?opa=a8cf3397b2550510';
import {same} from './local.js?opa=a8cf3397b2550510';

// Keep record order intact. A long garment can span rows only when every
// other piece still has a full tap target. Otherwise use a compact flat lay.
export function composition(items,mini=false){
 const result=items.map(item=>({item,slot:outfitSlot(item),area:''}));
 const count=result.length;
 const size=mini?Math.min(9,count):count;
 if(mini)return {kind:'compact',columns:size<=4?2:3,rows:Math.ceil(size/(size<=4?2:3)),parts:result.slice(0,size)};
 const columns=count<=1?1:count<=4?2:3;
 const used=new Set(),areas=[];
 function take(slot,area){
  const target=result.find(x=>!used.has(x)&&x.slot===slot);
  if(!target)return false;
  used.add(target);areas.push([target,area]);return true;
 }
 let balanced=false;
 if(count===3){
  balanced=take('bottom','1/2/3/3')||take('dress','1/2/3/3');
 }else if(count===4){
  balanced=take('bottom','1/2/4/3')&&take('shoes','4/2/6/3')&&
   (take('top','1/1/3/2')||take('knit','1/1/3/2'));
  if(balanced)areas.push([result.find(x=>!used.has(x)),'3/1/6/2']);
 }else if(count===5){
  balanced=take('bottom','1/2/3/3')||take('dress','1/2/3/3');
 }else if(count===6||count===7){
  const base=take('bottom','1/2/5/3')||take('dress','1/2/5/3');
  const pair=take('shoes','5/2/7/3');
  if(base&&pair){
   const remaining=result.filter(x=>!used.has(x));
   const small=remaining.filter(x=>x.slot==='accessory');
   const main=remaining.filter(x=>x.slot!=='accessory');
   if(main.length===3&&small.length===count-5){
    balanced=true;
    areas.push([main[0],'1/1/4/2'],[main[1],'4/1/7/2'],[main[2],'1/3/4/4']);
    if(count===6)areas.push([small[0],'4/3/7/4']);
    else{
     // Three slots on the right. The outer layer takes half of the
     // column. The last two controls each retain a quarter, even in dark mode.
     for(const pair of areas)pair[1]=pair[1].split('/').map((v,n)=>n%2?v:Number(v)*2-1).join('/');
     areas.push([small[0],'7/3/10/4'],[small[1],'10/3/13/4']);
    }
   }
  }
 }
 if(balanced)for(const [part,area] of areas)part.area=area;
 const rows=balanced?(count===4?5:count===7?12:count===6?6:2):Math.ceil(count/columns);
 return {kind:balanced?'balanced':'grid',columns,rows,parts:result};
}
export function previewFor(state,items){
 if(!items.length||!state.renders?.length)return;
 const hashes=renderInputs(state.avatar,items);
 const ids=items.map(i=>i.id);
 return state.renders.find(r=>r.frames.length&&(r.origin==='photo'?same(r.ids,ids):upToDate(r,hashes)));
}

