import {clean,day,shift} from './local.js?opa=20d4b0887ccfb0c6';
import {suggest,outfitSlot,selectionLimit,officeCoverage,trouserLimit,eventStyle} from './stylist.js?opa=20d4b0887ccfb0c6';

export function counts(state){
 const uses=new Map(),dates=new Set();
 for(const record of state.history){
  if(record.worn===false||record.date>day()||dates.has(record.date))continue;
  dates.add(record.date);
  for(const id of new Set(record.ids))uses.set(id,(uses.get(id)||0)+1);
 }
 return {days:dates.size,uses};
}
const cleanWords=str=>clean(str).replace(/[’']/g,' ').replace(/\bt[\s-]*shirts?\b|\btees?\b/g,'tshirt')
 .replace(/\bchaussures? hautes?\b|\bboots?\b/g,'bottine').replace(/\bsneakers?\b/g,'basket')
 .replace(/\b(?:noires?|black)\b/g,'noir').replace(/\bblanches?\b|\becrue?\b/g,'blanc')
 .replace(/\bbleues?\b/g,'bleu').replace(/\bgrises?\b/g,'gris').replace(/\bvertes?\b/g,'vert')
 .replace(/\bviolettes?\b|\bviolet\b|\blila[s]?\b/g,'mauve')
 .replace(/\b(?:deja\s+)?prevu(?:e?s?)?(?:\s+pour)?(?:\s+(?:aujourd hui|hier|demain|ce matin|ce soir))?\b/g,' ')
 .replace(/\bmon pull\b/g,'pull').replace(/\b(?:aujourd hui|j ai porte|je porte|je portais|j avais|j etais en|ce matin|hier|demain|je mets|j ai mis|je vais mettre|ma tenue|porter|rajoute|note|noter|enregistre|dans mon journal)\b/g,' ')
 .replace(/[^a-z0-9\s,;/+\n]/g,' ').replace(/\b(pantalon|chemise|polo|pull|bonnet|bottine|basket|chaussure|montre|casquette|veste|chino|jean|chemise|botte|short|chaussette|mocassin|bague|robe|jupe|sandale|tshirt)s\b/g,'$1');
const stop=new Set('la le les cette ces ce mon ma mes de des du a en aux et ou avec sans un une au par pour je ai jour tenu tenue j d l sur manche'.split(' '));
const tokens=t=>cleanWords(t).split(/\s+/).filter(k=>k&&!stop.has(k));
const general={pantalon:'bottom',chaussure:'shoes',veste:'outer',pull:'knit',haut:'top'};
const focus=/\b(?:pull|tshirt|chino|pantalon|veste|jean|bonnet|chemise|manteau|doudoune|polo|montre|basket|bottine|chaussure|casquette|jupe|robe|short|sweat|bague|sac|echarpe|lunettes|chemisiers?|gilet|chaussures|blouson|mocassin|parka|bottes?|sandale)\b/;
export function recordDate(prompt,selected,now=day()){
 const p=clean(prompt);
 if(/\bavant[ -]hier\b/.test(p))return shift(now,-2);
 if(/\bapres[ -]demain\b/.test(p))return shift(now,2);
 if(/\bhier\b/.test(p))return shift(now,-1);
 if(/\bdemain\b/.test(p))return shift(now,1);
 if(/\baujourd.hui|ce (?:matin|soir)\b/.test(p))return now;
 const days=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
 const matches=p.match(/\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/g);
 if(matches?.length===1){
  const offset=(days.indexOf(matches[0])-new Date(now+'T12:00:00').getDay()+7)%7;
  const past=/\b(?:dernier|j.ai porte|je portais|j.ai mis|je mettais)\b/.test(p);
  return shift(now,past?offset-7:offset||(/\bprochain\b/.test(p)?7:0));
 }
 return selected;
}
export function matchPhrases(state,text,date){
 const existing=state.history.find(r=>r.date===date);
 const planned=new Set(existing?.ids||[]);
 const refersToPlan=part=>/\bprevu(?:e?s?)?\b/.test(clean(part));
 const pieces=state.items.map(i=>{
  const main=new Set(tokens(i.name)),brand=new Set(tokens(i.brand)),color=new Set(tokens(i.color)),extra=new Set(tokens([i.fit,i.material,i.model,i.size,i.features,i.aliases].join(' ')));
  return {i,main,brand,color,extra,slot:outfitSlot(i)};
 });
 const chunks=String(text).replace(/\b(?:avant[ -]hier|apr[èe]s[ -]demain|(?:ce |le )?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: dernier| prochain)?)\b/gi,' ').replace(/\r/g,'').replace(/\s*•\s*/g,'\n').split(/[,;/+\n]|\bet\b|\bavec\s+(?=(?:ma|mon|un|une|les|des|mes|le|la)\s)/i)
 .map(t=>t.trim().replace(/^[*•-]\s*|[.?!]+$/g,'').replace(/\s+/g,' ')).filter(Boolean);
 return chunks.map((original,index)=>({original,expected:refersToPlan(original)||!!chunks[index+1]&&!tokens(chunks[index+1]).length&&refersToPlan(chunks[index+1])}))
 .filter(({original})=>tokens(original).length).slice(0,17).map(({original,expected})=>{
  const phrase=cleanWords(original);
  const terms=[...new Set(tokens(phrase))],kind=phrase.match(focus)?.[0];
  const negative=/\b(?:sans|pas|sauf|aucun|ni)\b/.test(phrase);
  const choices=[];
  for(const {i,main,brand,color,extra,slot} of pieces){
   if(kind&&!main.has(kind)&&general[kind]!==slot&&!extra.has(kind))continue;
   let hits=0;
   const score=terms.reduce((n,word)=>{
    const value=main.has(word)?6:brand.has(word)?6:color.has(word)?5:extra.has(word)?4:general[word]===slot?3:0;
    if(value)hits++;
    return n+value;
   },0);
   if(!score)continue;
   choices.push({id:i.id,score,hits,planned:planned.has(i.id)});
  }
  choices.sort((a,b)=>b.hits-a.hits||(expected?Number(b.planned)-Number(a.planned):0)||b.score-a.score||Number(b.planned)-Number(a.planned));
  const first=choices[0],next=choices[1];
  // A scheduled piece can break a tie only when the speaker refers to it.
  // A partial colour or size match never amounts to a confirmation.
  const certain=!negative&&first&&first.hits===terms.length&&(!expected||first.planned)&&
    (!next||first.hits>next.hits||first.score>next.score+2||expected&&!next.planned);
  return {phrase:original,ids:negative?[]:choices.map(c=>c.id),selected:certain?first.id:''};
 });
}

// Keep information about a requested item attached to that item. The regular
// stylist still decides which outfits meet the occasion and weekly limits.
const terms=/\b(pull|tshirt|chino|pantalon|jean|chemise|chemisette|polo|sweat|cardigan|veste|manteau|caban|doudoune|blazer|parka|blouson|surchemise|robe|jupe|short|botte|basket|bottine|chaussure|sandale|mocassin|montre|bonnet|casquette|echarpe|ceinture|gilet|sac|chapeau|cravate|lunettes)\b/;
const splitItems=new RegExp('\\b(?:et|avec|mais|puis|plus)\\s+(?=(?:(?:le|la|un|une|des|du|mes|mon|ma|les|ce|cette|de)\\s+)?(?:[a-z0-9]+\\s+)?'+terms.source+')','g');
const garmentWords=value=>clean(value)
 .replace(/\bstan\s+smith\b/g,'basket stan smith').replace(/\bmarc\s+o[\s'’.-]*polo\b/g,'marcopolo').replace(/\bh\s*&\s*m\b/g,'hm')
 .replace(/\btee?s?[-\s]*shirts?\b|\bt[-\s]*shirts?\b|\btees?\b/g,'tshirt')
 .replace(/\bchaussures? (?:hautes?|montantes?)\b|\bboots?\b/g,'bottine')
 .replace(/\bsneakers?\b/g,'basket').replace(/\bblanches?\b/g,'blanc')
 .replace(/\b(gris|noir|vert|bleu|ecru|fonce|clair|raye|ajuste|zippe|dore|violet|imprime)e?s?\b/g,'$1')
 .replace(/\b(col|pull|tshirt|chino|pantalon|jean|chemise|chemisette|polo|sweat|cardigan|veste|manteau|caban|doudoune|blazer|parka|blouson|surchemise|robe|jupe|short|botte|basket|bottine|chaussure|sandale|mocassin|montre|bonnet|casquette|echarpe|ceinture|gilet|sac|chapeau|cravate|motif|bouton|logo|manche|rayure|blanc|beige|rose|marron|rouge)s\b/g,'$1')
 .replace(/\b(?:violet|lila[s]?)\b/g,'mauve').replace(/\bbrun(?:e?s?)?\b/g,'marron')
 .replace(/\b(?:col roule|col montant)\b/g,'col haut').replace(/['’·-]/g,' ').trim();
const article=new Set('le la les un une des ce cet cette ces mon ma mes ton ta tes de du a au aux et en avec sans par pour sur tres d l'.split(' '));
const contextWords=/\b(?:(?:pour|avant|apres|durant|quand|sous|lors|chez|afin|ou|sauf|histoire|meme si|si il|car)\b|(?:au|a la|en|du|un|une|de|ce|cet|le|la|de la|dans un|dans une)?\s*(?:bureau|taf|travail|boulot|soiree|diner|week end|matin|soir|reunion|ville|vacances|dejeuner|rendez vous|mariage|fete|journee|entretien|sortie|pluie|soleil|hiver|ete|printemps|automne|froid|neige|balade|famille|brunch|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd hui|demain|style|look|ambiance|tenue|esprit|plutot|casual|chic|classe|elegant|pro|decontracte|relax|cool|confortable|merci|stp|s il te plait)\b|(?:a|par|vers|il fait)?\s*\d+\s*(?:°|degres?\b))/;
const extraColor=/^(?:blanc|ecru|noir|bleu|ciel|marine|gris|marengo|anthracite|beige|camel|marron|kaki|rouge|rose|orange|vert|jaune|mauve|bordeaux|violet|ivoire)$/;
const neg=/\b(?:pas(?: de)?|sans|ni|aucune?|evite[rz]?|exclure|sauf|jamais)\b/;
const displayWords={zara:'Zara',cos:'COS',boss:'BOSS',omega:'Omega',tommy:'Tommy',hilfiger:'Hilfiger',tshirt:'T-shirt',marcopolo:'Marc O’Polo',chino:'chino',echarpe:'écharpe',ecru:'écru',hm:'H&M',raye:'rayé',fonce:'foncé',bottine:'bottines',chaussure:'chaussures',basket:'baskets',mocassin:'mocassins',sandale:'sandales'};
const typical=(word,item,base,slot)=>word==='pantalon'?slot==='bottom'&&!/\b(short|jupe|bermuda)\b/.test(base)
 :word==='chaussure'?slot==='shoes':word==='pull'?slot==='knit':word==='veste'?slot==='outer'
 :word==='manteau'?slot==='outer'&&/\b(manteau|caban|parka|doudoune)\b/.test(base)
 :word==='polo'?slot==='top'&&/^(?:polo|haut polo)\b/.test(garmentWords(item.name)):base.split(' ').includes(word);
const wordsOf=str=>new Set(garmentWords(str).split(/[^a-z0-9]+/).filter(Boolean));
function wardrobeFacts(i){
 const base=garmentWords([i.name,i.aliases].join(' ')).replace(/[^a-z0-9]+/g,' ');
 // A graphic colour cannot stand in for the colour of the fabric.
 const main=x=>garmentWords(x).split(/\b(?:avec|logo|coeur|broderie|motif|inscription|a ecusson|a talon|a poche)\b/,1)[0];
 const tones=wordsOf([i.color,main(i.name),main(i.aliases)].join(' '));
 const fields=wordsOf([base,i.color,i.brand,i.model,i.size,i.material,i.fit,i.sku].join(' '));
 const detail=wordsOf(i.features);
 return {i,base,slot:outfitSlot(i),tones,fields,detail};
}
function wishes(items,phrase){
 const choices=[],omit=new Set(),rest=[];
 const message=garmentWords(phrase).slice(0,1600);
 if(!terms.test(message))return {choices,omit,mood:phrase};
 const closet=items.map(wardrobeFacts);
 const clauses=message.replace(splitItems,',')
 .replace(/\b(sans|pas de|ni|aucune?|evite[rz]?|exclure|sauf|jamais)\s+(?!manche\b)/g,',$1 ')
 .split(/[\n,.;!?+\/]+/).map(s=>s.trim()).filter(Boolean);
 for(const chunk of clauses){
  const mark=chunk.match(terms);
  if(!mark||choices.length>=12){rest.push(chunk);continue}
  const noun=mark[0],prefix=chunk.slice(0,mark.index),negative=neg.test(prefix);
  const tail=chunk.slice(mark.index+noun.length);
  const end=tail.search(contextWords);
  const qualifier=(end<0?tail:tail.slice(0,end)).trim();
  const dims=[...new Set(qualifier.split(/[^a-z0-9]+/).filter(w=>w&&!article.has(w)&&!['prevu','prevue','porter','mettre','aujourdhui','taille','pointure','marque','couleur'].includes(w)))];
  const accent=dims.some(w=>['motif','logo','imprime','dessin','coeur','broderie','rayure'].includes(w));
  const sleeveless=/\bsans manche\b/.test(qualifier);
  const matches=closet.filter(({i,slot,base,fields,tones,detail})=>{
   if(!typical(noun,i,base,slot))return false;
   if(sleeveless&&!/\bsans manche\b/.test(garmentWords(i.name+' '+(i.features||''))))return false;
   return dims.every(w=>extraColor.test(w)&&!accent?tones.has(w):
    fields.has(w)||(!/^\d+$/.test(w)&&detail.has(w)));
  });
  if(negative){
   matches.forEach(x=>omit.add(x.i.id));
   rest.push(prefix.split(neg)[0]||'',end<0?'':tail.slice(end));
  }else{
   const title=[noun,...dims].slice(0,6).map(w=>Object.hasOwn(displayWords,w)?displayWords[w]:w).join(' ');
   choices.push({noun,dims,title,matches:matches.map(x=>x.i)});
   // Do not award a colour to an unrelated garment. The occasion and the
   // clothing type still affect layer selection and outfit combinations.
   rest.push(prefix,noun,end<0?'':tail.slice(end));
  }
 }
 return {choices,omit,mood:rest.filter(Boolean).join(' ')};
}
const fairPairs={
 beige:['bleu ciel','cuir brun'],ecru:['bleu marine','cuir brun'],blanc:['bleu marine','cuir cognac'],
 gris:['blanc','cuir brun'],marengo:['bleu ciel','cuir noir'],noir:['blanc','cuir noir'],
 marron:['écru','cuir brun'],bleu:['blanc','cuir brun'],marine:['bleu ciel','cuir brun'],
 kaki:['écru','cuir brun']
};
function mismatch(wish,c){
 if(!wish.matches.length){
  const color=[...wish.dims].reverse().find(k=>Object.hasOwn(fairPairs,k));
  const pairing=color&&fairPairs[color];
  const advise=pairing&&['chino','pantalon','jean','jupe'].includes(wish.noun)
    ?'Avec '+(color==='ecru'?'de l’écru':'du '+(displayWords[color]||color))+', essaie une chemise '+pairing[0]+' et des chaussures en '+pairing[1]+'. ':'';
  return advise+'Je ne trouve pas de « '+wish.title+' » dans ton dressing.';
 }
 const issue=selectionLimit(wish.matches,c);
 const item=wish.matches.length===1?wish.matches[0].name:wish.title;
 return '« '+item+' » · '+{
  unavailable:'Cette pièce est marquée indisponible.',
  rotation:'La limite de port de la semaine est atteinte pour cette pièce.',
  preference:'Une de tes préférences écarte cette pièce ici.',
  coldPreference:'Tu as noté que tu évites cette pièce quand il fait froid.',
  office:'Pour une tenue habillée, je privilégie des pièces sobres.',
  heat:'Cette pièce serait trop chaude pour cette journée.',
  cold:'Cette pièce est trop légère pour le froid prévu.',
  pairing:'Je n’ai pas trouvé d’accord avec cette pièce pour la météo et le programme choisis.'
 }[issue];
}
function equivalent(item,wish){
 const slot=outfitSlot(item);
 if(slot==='accessory')return typical(wish.noun,item,garmentWords(item.name),slot);
 if(wish.matches.length)return slot===outfitSlot(wish.matches[0]);
 if(['chino','jean','pantalon'].includes(wish.noun))return typical('pantalon',item,garmentWords(item.name),slot);
 return typical(wish.noun,item,garmentWords(item.name),slot);
}
export function requestContext(items,context={},request=''){
 const prompt=[context.mood,request].filter(Boolean).join('. ');
 if(!prompt)return {c:context,active:items,choices:[]};
 const {choices,omit,mood}=wishes(items,prompt);
 const active=omit.size?items.filter(i=>!omit.has(i.id)):items;
 const c={...context,mood,requestedStyle:eventStyle(request),requests:choices.map(w=>new Set(w.matches.map(i=>i.id)))};
 // Only affect this proposal, never overwrite the saved weather.
 const temperatures=[...clean(prompt).matchAll(/(?:^|[\s(])([+\-−]?\d{1,2}(?:[.,]\d)?)\s*(?:°(?:\s*c\b)?|degres?\b)(?!\s*f\b)/g)];
 if(temperatures.length===1){
  const temp=Number(temperatures[0][1].replace('−','-').replace(',','.'));
  if(temp>=-45&&temp<=55){c.temp=temp;c.min=temp}
 }
 if(/\b(?:sous la pluie|il (?:va )?pleu(?:t|voir)|averses? prevues?|journee pluvieuse)\b/.test(clean(prompt)))c.rain=true;
 return {active,c,choices};
}
export function composeLook(items,context={},request=''){
 const {active,c,choices}=requestContext(items,context,request);
 const look=suggest(active,c);
 // A broad wish like "un pull" is not a vote for the selected model.
 // Remember a specific requested piece only after the outfit is confirmed.
 const direct=choices.filter(w=>w.dims.length&&w.matches.length===1).map(w=>w.matches[0].id);
 if(direct.length)look.manualIDs=look.ids.filter(id=>direct.includes(id));
 const missed=choices.filter(w=>!w.matches.some(i=>look.ids.includes(i.id)));
 if(!missed.length)return look;
 const wanted=missed[0],msg=mismatch(wanted,c);
 const same=active.find(i=>look.ids.includes(i.id)&&equivalent(i,wanted));
 const choice=same?'Autre option · '+same.name+(same.brand?' ('+same.brand+')':'')+'.':'';
 const others=missed.slice(1,4).map(w=>w.title);
 return {...look,reason:[msg,choice||look.reason,others.length?'Aussi écarté'+(others.length>1?'s':'')+' · '+others.join(', ')+'.':''].filter(Boolean).join(' '),adjustedRequest:true};
}

export function analyse(state,mode,prompt,context){
 const items=state.items.filter(i=>i.available!==false&&!i.archived);
 const {days,uses}=counts(state);
 const out={ids:[],date:context.date,action:'answer'};
 if(mode==='usage'){
  const worn=state.items.filter(i=>uses.get(i.id)).sort((a,b)=>uses.get(b.id)-uses.get(a.id));
  const under=state.items.filter(i=>!uses.get(i.id));
  const lead=worn.slice(0,4).map(i=>i.name+' · '+uses.get(i.id)+' port'+(uses.get(i.id)>1?'s':''));
  return {...out,stats:[days,worn.length,under.length],answer:days?['Tes pièces les plus portées',...lead].join('\n'):'Valide une première tenue pour commencer ton bilan.',samples:under.filter(i=>i.available!==false).slice(0,5)};
 }
 if(mode==='gaps'){
  const by=slot=>items.filter(i=>outfitSlot(i)===slot);
  const missing=[];
  const formal=officeCoverage(items);
  const weekdays=(Array.isArray(state.routine)?state.routine:[]).filter(s=>['bureau','chic'].includes(s)).length;
  if(formal.closed&&!formal.lightTees){
   const count=formal.closed;
   missing.push('Un T-shirt blanc uni sans inscription. '+(count===1?'Sous ton pull à col fermé':'Sous tes '+count+' pulls à col fermé')+', il évite de superposer deux cols et reste discret au bureau.');
  }
  if(formal.other&&!formal.shirts)missing.push('Une chemise claire unie, pour les mailles ouvertes et les cols zippés.');
  const capacity=formal.bottoms*trouserLimit(state.trouserLimit);
  if(weekdays>capacity&&capacity&&!by('dress').length)
   missing.push('Un pantalon de ville supplémentaire. Ta rotation permet '+capacity+' jour'+(capacity>1?'s':'')+' sur les '+weekdays+' prévus en tenue habillée.');
  if(!formal.shoes&&by('shoes').length&&weekdays)missing.push('Une paire sobre pour tes journées au bureau.');
  if(!by('top').length&&!by('dress').length)missing.push('Un haut uni facile à superposer.');
  if(!by('bottom').length&&!by('dress').length)missing.push('Un pantalon droit pour compléter tes hauts.');
  if(!by('shoes').length)missing.push('Une paire de chaussures de tous les jours.');
  if(!by('outer').length)missing.push('Une veste de mi-saison pour les journées fraîches.');
  if(!by('knit').length&&by('top').length)missing.push('Une maille neutre qui fonctionne sur tes hauts.');
  const tops=by('top').filter(g=>/chemise|t.?shirt/i.test(g.name));
  if(tops.length&&tops.length<5)missing.push('Avec '+tops.length+' haut'+(tops.length>1?'s':'')+' à usage hebdomadaire unique, une pièce unie de plus facilite la rotation.');
  if(!by('outer').some(g=>g.waterproof===true||/deperlant|impermeable|waterproof|gore.tex/.test(clean(g.name+' '+g.features)))&&by('outer').length)missing.push('Vérifie si une veste protège de la pluie avant d’en ajouter une.');
  return {...out,answer:missing.length?missing.slice(0,3).join('\n\n'):'Les grandes catégories sont couvertes. Essaie une nouvelle combinaison avant d’ajouter une pièce.'};
 }
 if(mode==='record')return {...out,action:'match',matches:matchPhrases(state,prompt,context.date)};
 const look=composeLook(state.items,{...context,variant:context.variant||0},prompt);
 return {...out,...look,action:look.ids.length?'plan':'clarify',answer:look.reason||'Aucune proposition pour ces critères. Tu peux choisir tes pièces manuellement.'};
}
