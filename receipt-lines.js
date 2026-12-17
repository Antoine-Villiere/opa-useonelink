import {clean,categories,uid} from './local.js?opa=b6eb87464eeba18f';
import {infer} from './stylist.js?opa=b6eb87464eeba18f';
import {sameCode} from './read-code.js?opa=b6eb87464eeba18f';

// Only retain clothing terms. A line can also contain an address, a payment
// number or a customer name. Those strings never become a wardrobe field.
const brands=['H&M','Zara','COS','Mango','Massimo Dutti','Uniqlo','Bershka','Celio','Pull & Bear','C&A','Sandro','Aigle','Kiabi','Lacoste','Levi’s','Carhartt','Hugo Boss','Boss','Polo Ralph Lauren','Ralph Lauren','Tommy Hilfiger','Tommy Jeans','Calvin Klein','Jack & Jones','Gant','Jules','adidas','Nike','Veja','Asics','Puma','New Balance','Converse','Vans','Salomon','Timberland','The North Face','Patagonia','Decathlon','New Era','Garmin','Omega','Swatch','Marc O’Polo','Armor Lux','Quiksilver','Suen Noaj','YOURTURN','Tezenis'];
const vocab=[
 ['T-shirt','t[ -]?shirt|tee[ -]?shirt|tee'],['Polo','polo'],['Chemisette','chemisette'],['Chemise','chemise|shirt|hemd|camisa|blouse'],['Blouse','chemisier'],['Pull','pull(?:[ -]?over)?|jumper|sweater'],['Sweat','sweat(?:shirt)?|hoodie'],['Gilet','gilet|cardigan'],['Débardeur','debardeur|tank top'],['Top','top'],['Chino','chino'],['Jean','jean'],['Pantalon','pantalon|pant|trouser|hose'],['Short','short|bermuda'],['Jupe','jupe|skirt'],['Robe','robe|dress'],['Combinaison','combinaison|jumpsuit'],['Surchemise','surchemise'],['Trench','trench'],['Doudoune','doudoune|puffer'],['Parka','parka'],['Blazer','blazer'],['Manteau','manteau|coat'],['Veste','veste|blouson|jacket|jacke'],['Baskets','basket|sneaker'],['Bottines','bottine|boot'],['Mocassins','mocassin|loafer'],['Bottes','botte'],['Sandales','sandale'],['Chaussures','chaussure|shoe'],['Chaussettes','chaussette|sock'],['Montre','montre|watch'],['Bonnet','bonnet|beanie'],['Casquette','casquette|baseball cap'],['Ceinture','ceinture|belt'],['Écharpe','echarpe|scarf'],['Lunettes','lunette|sunglasse'],['Sac','sac|handbag']
].map(([label,expr])=>[label,new RegExp('\\b(?:'+expr+')s?\\b')]);
const words=value=>clean(value).replace(/[^\p{Letter}0-9]+/gu,' ').trim();
const norm=s=>' '+words(s)+' ';
const findBrand=line=>{
 const label=norm(line),compact=label.replaceAll(' ','');
 return brands.find(b=>label.includes(norm(b))||compact===norm(b).replaceAll(' ',''))||'';
};
const returned=/\b(retours?|renvoye[se]*|rembourse(?:ments?|e?s?)|avoir|returns?|refunded|storno|gutschrift|annule[se]*)\b|(?:^|\s)[−-]\s*(?:\d|chf|eur)|\d[,.]\d\d\s*[-−]$/;
const privateLine=/@|https?:|\b(?:tel(?:ephone)?|mobile|client|contact|adresse|email|mail|iban|carte|carte de fidelite|mastercard|visa|paypal|paiement|caisse|transaction|facture|tax|tva|remise|sous[- ]?total|total|livraison|expedition|iban|prix unitaire)\b|\b\d{4}\s+\d{4}\s+\d{4}\b/;
const safeSKU=s=>s.match(/\b\d{4}\/\d{3}\/\d{3,4}\b/)?.[0]||
 s.match(/\b(?:ref(?:erence)?|sku|article|art\.?)(?:\s*(?:n[o°]?|code))?\s*[:#. -]*([a-z0-9][a-z0-9-]{3,17})\b/i)?.[1]?.toUpperCase().replace(/^[A-Z-]+$/,'')||'';
const sizeExpr=/(?:xxxs|xxs|xs|s|m|l|xl|xxl|xxxl|[2-5]xl|[2-5]\d(?:[.,]5)?(?:[/-][2-5]\d)?|tu|unique|osfm)/.source;
function getSize(line){
 const v=line.replace(/\d{1,3}[.,]\d{2}\b/g,' ').replace(/\b\d{4}\/\d{3}\/\d{3,4}\b/g,' ');
 const found=v.match(new RegExp('\\b(?:taille|size|pointure|gr(?:osse)?|eu|t)\\s*[:=.-]?\\s*('+sizeExpr+')\\b','i'))||
  v.match(/(?:^|[\s(),])((?:x{0,3}[ls]|m|[2-5]xl|tu|osfm))(?=$|[\s,).])/i);
 if(found)return found[1].toUpperCase();
 const last=v.match(/(?:^|\s)([2-5]\d(?:[/-][2-5]\d)?)\s*$/);
 return last?.[1]||'';
}
const fitList=['slim','straight','regular','oversize','skinny','relaxed','cintrée','droite','large','ajustée'];
const fibers=['coton','lin','cachemire','laine','mérinos','cuir','viscose','soie','denim','polyester','polyamide','nylon'];
const present=(options,line)=>options.find(word=>norm(line).includes(norm(word)))||'';
export function duplicatePiece(piece,items){
 const identity=x=>[x.name,x.brand,x.color,x.size].map(words).join('|');
 return items.find(i=>sameCode(i.sku,piece.sku)&&(!i.brand||!piece.brand||words(i.brand)===words(piece.brand))&&
     (!i.size||!piece.size||words(i.size)===words(piece.size))||
     identity(i)===identity(piece)&&!!(piece.brand||piece.size||piece.color));
}
export function parseReceipt(text,existing=[]){
 const pieces=[],lines=String(text||'').normalize('NFKC').slice(0,90000).split(/[\r\n]+/).slice(0,1700)
   .map(t=>t.slice(0,275).replace(/\s+/g,' ').trim()).filter(Boolean);
 const store=lines.slice(0,7).map(line=>privateLine.test(clean(line))||line.length>65?'':findBrand(line)).find(Boolean)||'';
 let skipped=0,previous=null,refunds=false;
 for(const line of lines){
  const plain=clean(line);
  if(/^(?:articles? )?(?:retournes?|retours?|remboursements?|returns?|retour[s]? article[s]?|gutschrift)\s*[:.-]?$/.test(plain)){
   if(previous&&/^(?:remboursement|gutschrift)$/.test(plain))previous.check=true;
   refunds=true;previous=null;continue;
  }
  if(/^(?:articles? )?(?:conserves?|achats?|purchases?|ventes?|articles achetes)\s*[:.-]?$/.test(plain)){refunds=false;previous=null;continue}
  if(privateLine.test(plain)){previous=null;continue}
  const sku=safeSKU(plain),brand=findBrand(line)||store;
  const lineItem=plain.replace(/\b(?:polo ralph lauren|marc o['’ ]?polo|jack & jones)\b/g,' ');
  const name=vocab.find(([,test])=>test.test(lineItem))?.[0];
  if(refunds||returned.test(plain)){
   if(name||sku)skipped++;
   if(sku)for(const before of pieces)if(sameCode(before.sku,sku))before.check=true;
   if(!name&&previous&&/^(?:retour|rembourse|refunded|renvoye)/.test(plain))previous.check=true;
   previous=null;continue;
  }
  const size=getSize(lineItem),fit=present(fitList,lineItem),material=present(fibers,lineItem);
  const info=infer((name||'')+' '+lineItem);
  if(!name){
   if(previous&&(sku||/^(?:couleur|taille|size|color|pointure|ref|matiere|article)\b/.test(plain))){
    previous.sku||=sku;previous.size||=size;previous.color||=info.color||'';previous.material||=material;previous.fit||=fit;
   }else previous=null;
   continue;
  }
  const category=infer(name).category||info.category;
  if(!category||!Object.hasOwn(categories,category))continue;
  previous={name,brand,category,size,sku,color:info.color||'',material,fit,check:false};
  pieces.push(previous);
  if(pieces.length>=50)break;
 }
 const seen=existing.slice();
 for(const piece of pieces){
  piece.duplicate=!!duplicatePiece(piece,seen);
  seen.push(piece);
 }
 return {pieces,skipped,limited:pieces.length>=50||lines.length===1700};
}
export function receiptItem(fields){
 const pick=(k,n)=>String(fields[k]??'').trim().slice(0,n);
 const name=pick('name',130),category=fields.category;
 if(!name||!Object.hasOwn(categories,category))throw Error('Vérifie le nom et la catégorie.');
 const material=pick('material',120),color=pick('color',80),fit=pick('fit',100);
 const hints=infer([name,material,color,fit].join(' '));
 const sku=pick('sku',70);
 if(sku&&!/^[\p{Letter}\d][\p{Letter}\d ._\/-]{1,69}$/u.test(sku))throw Error('Vérifie la référence sur le ticket.');
 return {id:uid(),name,category,color,material,brand:pick('brand',100),size:pick('size',64),sku,fit,
  style:hints.style||'',seasons:hints.seasons||[],notes:'',image:'',favorite:false,available:true,
  provenance:'Saisie depuis un ticket. Vérifie les détails sur l’étiquette.'};
}

// Reuse the ticket vocabulary for a photographed garment label. Return only
// fields recognized in their own context. Washing temperatures, prices and
// free text are deliberately not candidates for a size or reference.
const textiles=new Map([
 ['coton','coton'],['cotton','coton'],['algodon','coton'],['baumwolle','coton'],['cotone','coton'],
 ['lin','lin'],['linen','lin'],['lino','lin'],['leinen','lin'],['polyester','polyester'],
 ['merino wool','laine mérinos'],['laine merinos','laine mérinos'],['wool','laine'],['laine','laine'],['wolle','laine'],['lana','laine'],
 ['cashmere','cachemire'],['cachemire','cachemire'],['elastane','élasthanne'],['elasthanne','élasthanne'],['elastan','élasthanne'],['spandex','élasthanne'],
 ['viscose','viscose'],['viscosa','viscose'],['polyamide','polyamide'],['nylon','nylon'],['silk','soie'],['soie','soie'],
 ['acrylique','acrylique'],['acrylic','acrylique'],['lyocell','lyocell'],['modal','modal']
]);
const textileRe=new RegExp('(100|[1-9][0-9]?)\\s*%\\s*('+[...textiles.keys()].join('|')+')\\b','g');
const sizeRe=new RegExp('\\b(?:size|taille|pointure|talla|taglia|gro(?:ss|ß)e|eu)\\s*[:=.-]?\\s*('+sizeExpr+')\\b','i');
export function parseLabel(text){
 const lines=String(text||'').slice(0,12000).split(/\r?\n/).map(s=>clean(s).replace(/\s+/g,' ').trim()).filter(s=>s&&s.length<165&&!privateLine.test(s));
 const out={},named={brand:new Set(),size:new Set(),sku:new Set(),fit:new Set()};
 const panel=new Map();
 let uncertain=false,inside=false;
 for(const line of lines){
  const brand=findBrand(line);
  if(brand)named.brand.add(brand);
  if(/\b(?:doublure|lining|padding|rembourrage|forro|futter|poche|pockets?|interieur|inside)\b/.test(line))inside=true;
  if(/\b(?:outer shell|shell|exterieur|tissu principal|main fabric)\b/.test(line))inside=false;
  const ref=safeSKU(line);
  if(ref&&ref.length<=16&&(/\d{4}\/\d{3}\/\d{3,4}/.test(ref)||/\d/.test(ref)&&/\b(?:art\b|article|sku|ref(?:erence)?)\b/.test(line)))named.sku.add(ref);
  const waist=line.match(/\bw\s*(\d{2})\s*[/ -]?\s*l\s*(\d{2})\b/);
  const size=waist?'W'+waist[1]+'/L'+waist[2]:(sizeRe.exec(line)?.[1]||line.match(/^(xxxs|xxs|xs|s|m|l|xl|xxl|xxxl|[2-5]xl)$/)?.[1]);
  if(size&&!/[°%]|(?:wash|laver|temperature|chf|eur)\b/.test(line))named.size.add(size.toUpperCase());
  const fit=line.match(/\b(slim|straight|regular|skinny|relaxed|loose|classic|comfort|tailored|oversized?)\s+fit\b/);
  if(fit)named.fit.add(fit[1][0].toUpperCase()+fit[1].slice(1)+' fit');
  if(inside)continue;
  for(const match of line.matchAll(textileRe)){
   if(match.index&&/[\d.,]/.test(line[match.index-1])){uncertain=true;continue}
   const fiber=textiles.get(match[2]),weight=Number(match[1]);
   if(panel.has(fiber)&&panel.get(fiber)!==weight)uncertain=true;
   panel.set(fiber,weight);
  }
 }
 for(const [key,values] of Object.entries(named))if(values.size===1)out[key]=[...values][0];
 const total=Array.from(panel.values()).reduce((a,b)=>a+b,0);
 if(total===100&&!uncertain&&panel.size<=6)out.material=Array.from(panel,([fabric,weight])=>weight+' % '+fabric).join(' · ');
 return out;
}

