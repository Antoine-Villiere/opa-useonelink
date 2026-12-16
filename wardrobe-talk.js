import {clean,day,shift} from './local.js?opa=419750518c174c0d';
import {suggest,outfitSlot} from './stylist.js?opa=419750518c174c0d';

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
export function recordDate(prompt,selected){
 const p=clean(prompt);
 return /\bavant[- ]hier\b/.test(p)?shift(day(),-2):/\bhier\b/.test(p)?shift(day(),-1):/\bdemain\b/.test(p)?shift(day(),1):/aujourd.hui|ce matin|ce soir/.test(p)?day():selected;
}
export function matchPhrases(state,text,date){
 const existing=state.history.find(r=>r.date===date);
 const planned=new Set(existing?.ids||[]);
 const refersToPlan=part=>/\bprevu(?:e?s?)?\b/.test(clean(part));
 const pieces=state.items.map(i=>{
  const main=new Set(tokens(i.name)),brand=new Set(tokens(i.brand)),color=new Set(tokens(i.color)),extra=new Set(tokens([i.fit,i.material,i.model,i.size,i.features,i.aliases].join(' ')));
  return {i,main,brand,color,extra,slot:outfitSlot(i)};
 });
 const chunks=String(text).replace(/\r/g,'').replace(/\s*•\s*/g,'\n').split(/[,;/+\n]|\bet\b|\bavec\s+(?=(?:ma|mon|un|une|les|des|mes|le|la)\s)/i)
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
export function analyse(state,mode,prompt,context){
 const items=state.items.filter(i=>i.available!==false);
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
  if(!by('top').length&&!by('dress').length)missing.push('Un haut uni facile à superposer.');
  if(!by('bottom').length&&!by('dress').length)missing.push('Un pantalon droit pour compléter tes hauts.');
  if(!by('shoes').length)missing.push('Une paire de chaussures de tous les jours.');
  if(!by('outer').length)missing.push('Une veste de mi-saison pour les journées fraîches.');
  if(!by('knit').length&&by('top').length)missing.push('Une maille neutre qui fonctionne sur tes hauts.');
  const tops=by('top').filter(g=>/chemise|t.?shirt/i.test(g.name));
  if(tops.length&&tops.length<5)missing.push('Avec '+tops.length+' haut'+(tops.length>1?'s':'')+' à usage hebdomadaire unique, une pièce unie de plus facilite la rotation.');
  if(!by('outer').some(g=>/pluie|deperlant|impermeable|waterproof|parka/.test(clean(g.name+' '+g.notes+' '+g.features)))&&by('outer').length)missing.push('Vérifie si une veste protège de la pluie avant d’en ajouter une.');
  return {...out,answer:missing.length?missing.slice(0,3).join('\n\n'):'Les grandes catégories sont couvertes. Essaie une nouvelle combinaison avant d’ajouter une pièce.'};
 }
 if(mode==='record')return {...out,action:'match',matches:matchPhrases(state,prompt,context.date)};
 const wanted=matchPhrases(state,prompt,context.date).map(m=>m.selected).filter(Boolean);
 const look=suggest(items,{...context,variant:0,mood:[context.mood,prompt].filter(Boolean).join('. '),weights:Object.fromEntries(wanted.map(id=>[id,22]))});
 const omitted=wanted.some(id=>!look.ids.includes(id));
 return {...out,...look,action:look.ids.length?'plan':'clarify',answer:!look.ids.length?'Aucune proposition pour ces critères. Tu peux choisir tes pièces manuellement.':(look.reason||'Voici une combinaison de ton dressing.')+(omitted?' Certains choix ne rentrent pas dans cette proposition. Tu peux les ajouter à la main.':'')};
}
