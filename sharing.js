// Only this reduced value object may enter a publication. No photo, local ID,
// size, note, weather, calendar, mood, history or avatar can be serialized here.
import {day,uid,clean} from './local.js?opa=b234be106d1f7311';
import {outfitSlot,suggest,infer} from './stylist.js?opa=b234be106d1f7311';
import {garment} from './illustrations.js?opa=b234be106d1f7311';
import {media,privateJPEG} from './vault.js?opa=b234be106d1f7311';
const short=(v,n)=>[...String(v||'').replace(/[\x00-\x1f\x7f]/g,' ').trim()].slice(0,n).join('');
export const visiblePieces=items=>items.map(i=>({
 name:short(i.name,72),category:outfitSlot(i),brand:short(i.brand,42),color:short(i.color,42)
}));
export const keyOf=date=>'look/'+date;
export const recipients=data=>data.links.filter(l=>l.state==='friend').map(l=>l.id).sort();
export function publication(record,items,links,previous,automatic=false,epoch=''){
 if(!links?.length)throw Error('Accepte une invitation avant de partager.');
 if(record.date>day()||!record.worn)throw Error('Valide cette tenue avant de la partager.');
 if(items.length<1||items.length>16||items.length!==record.ids.length)throw Error('Choisis une tenue de 1 à 16 pièces.');
 const nonce=uid();
 const body={id:previous?.id||uid(),nonce,date:record.date,items:visiblePieces(items),automatic,recipients:[...links]};
 if(previous?.nonce)body.previous=previous.nonce;
 if(automatic)body.epoch=epoch;
 return {key:keyOf(record.date),nonce,body};
}
export function automaticQueue({user,record,old,preferences,items,previous}){
 const result={enqueue:[],cancel:[...new Set([record.date,old?.date].filter(Boolean).map(keyOf))]};
 if(!user||!preferences?.enabled||!preferences.epoch||!preferences.targets?.length||
    !record.worn||record.date!==day()||record.private||items.length!==record.ids.length||items.length>16)return result;
 result.enqueue.push(publication(record,items,preferences.targets,previous,true,preferences.epoch));
 return result;
}
// A friend's descriptions are never injected as commands. Only category, hue
// and word overlap act as positive ranking signals in the user's own wardrobe.
export function inspired(items,shown,context){
 const weights={};
 const terms=name=>new Set(clean(name).split(/[^a-z0-9]+/).filter(t=>t.length>3));
 for(const i of items){
  const slot=outfitSlot(i),hue=infer(i.color).color,words=terms(i.name);
  let best=0;
  for(const ref of shown){
   if(ref.category!==slot)continue;
   const sameHue=hue&&infer(ref.color).color===hue;
   const common=[...terms(ref.name)].some(t=>words.has(t));
   best=Math.max(best,(sameHue?14:0)+(common?12:0));
  }
  if(best)weights[i.id]=best;
 }
 const proposal=suggest(items,{...context,weights,variant:0});
 return {...proposal,similar:proposal.ids.filter(id=>weights[id]).length};
}
export const shareable=i=>!!(i.studio===true&&i.imageHash&&i.sourceHash&&i.sourceHash!==i.imageHash);
// Draw an entirely new flattened file. Even on manual share no source file
// or avatar is attached. The user previews the exact JPEG before publishing.
export async function composePhoto(items){
 if(!items.length||items.length>16||!items.some(shareable))return null;
 const canvas=document.createElement('canvas');
 canvas.width=720;canvas.height=900;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.fillStyle='#f4f3ee';ctx.fillRect(0,0,720,900);
 const columns=items.length<=1?1:items.length<=6?2:items.length<=12?3:4;
 const rows=Math.ceil(items.length/columns);
 const w=650/columns,h=830/rows;
 for(const [n,piece] of items.entries()){
  const row=Math.floor(n/columns),length=Math.min(columns,items.length-row*columns);
  const x=360+(n%columns-(length-1)/2)*w,y=35+(row+.5)*h;
  const vector=()=>new Blob([garment(piece,outfitSlot(piece)).replace('width="100%" height="100%"','width="520" height="620"')],{type:'image/svg+xml'});
  const file=shareable(piece)?await media(piece.imageHash):vector();
  const url=URL.createObjectURL(file),img=new Image();
  try{
   img.src=url;await img.decode();
   const scale=Math.min((w-25)/img.naturalWidth,(h-28)/img.naturalHeight);
   const width=scale*img.naturalWidth,height=scale*img.naturalHeight;
   ctx.drawImage(img,x-width/2,y-height/2,width,height);
  }finally{URL.revokeObjectURL(url)}
 }
 const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
 canvas.width=1;canvas.height=1;
 if(!file||file.size>500000||file.type!=='image/jpeg')throw Error('Aperçu indisponible. Partage la liste sans photo.');
 return privateJPEG(file);
}
