// Moteur local. Le classement ne dépend ni du réseau ni de l’ordre des fiches.
const clean = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim()
const rules = dictionary => Object.entries(dictionary).map(([value, words]) =>
  [value, new RegExp('\\b(?:' + words + ')\\b')])
const match = (rules, text) => rules.find(([, pattern]) => pattern.test(text))?.[0]
const all = (rules, text) => rules.filter(([, pattern]) => pattern.test(text)).map(([key]) => key)

const types = rules({
  accessory: 'casquettes?|couvre chefs?|bonnets?|chapeaux?|chaussettes?|foulards?|echarpes?|gants?|sacs?|lunettes?|parapluies?|montres?|bijoux|colliers?|ceintures?|cravates?|bracelets?|cap|beanie|socks?|scarf|watch|belt|bag|umbrella|sunglasses',
  shoes: 'chaussures?|baskets?|sneakers?|tennis|derb(?:y|ies)|mocassins?|bottes?|bottines?|escarpins?|sandales?|tongs?|richelieus?|ballerines?|boots?|loafers?|shoes?|air force|stan smith',
  dress: 'robes?|combinaisons?|combis?|salopettes?|dress|jumpsuit',
  outer: 'vestes?|blazers?|parkas?|impermeables?|trenchs?|manteaux?|doudounes?|blousons?|coupe vent|cires?|k way|jackets?|coats?|raincoats?|surchemises?',
  bottom: 'pantalons?|jeans?|chinos?|shorts?|bermudas?|jupes?|joggings?|leggings?|pantacourts?|trousers?|pants?|skirts?',
  top: 'chemises?|chemisiers?|chemisettes?|t ?shirts?|tee ?shirts?|tees?|polos?|debardeurs?|tops?|pulls?|pull ?overs?|sweats?(?:hirts?)?|hoodies?|maillots?|mailles?|tricots?|knits?|knitwear|polaires?|cardigans?|gilets?|blouses?|marinieres?|shirts?|jumpers?|sweaters?|(?:demi|half|quarter|1 4) ?zip|camionneur|col (?:roule|montant|cheminee|boul[e]?|haut)|turtle ?neck|mock ?neck'
})
const hues = rules({
  'bleu marine': '(?:bleue? )?marine|navy(?: blue)?|midnight blue|minuit|bleu nuit', 'bleu ciel': 'bleue? (?:ciel|clair)|light blue|sky blue|ciel|azur',
  'écru': 'ecrue?s?|creme|ivoire|ivory|cream|off ?white|blanc casse|vanille', 'blanc': 'blancs?|blanches?|white|neige',
  'noir': 'noire?s?|black|ebene|onyx', 'gris': 'grise?s?|anthracite|charbon|charcoal|graphite|marengo|gr[ea]y', 'beige': 'beiges?|sable|sand',
  'camel': 'camel', 'marron': 'marrons?|brune?s?|brown|chocolat|cognac', 'kaki': 'kaki|khaki|olive',
  'bordeaux': 'bordeaux|burgundy', 'bleu': 'bleue?s?|bleau|blue|indigo|denim|turquoise|cobalt|cyan|outremer|saphir|petrole',
  'vert': 'vertes?|verts?|green|foret|sapin', 'rouge': 'rouges?|red', 'rose': 'roses?|pink',
  'violet': 'violette?s?|violet|mauve|purple|lilas', 'jaune': 'jaunes?|yellow|moutarde', 'orange': 'oranges?'
})
const seasons = rules({
  winter: 'hiver|hivernale?s?|winter|grand froid', summer: 'ete|estivale?s?|summer|canicule',
  spring: 'printemps|printaniere?s?|printanier|spring|mi saison|demi saison',
  autumn: 'automne|automnale?s?|autumn|fall|mi saison|demi saison'
})
const styles = rules({
  sport: 'sport(?:if|ive)?|fitness|running|footing|gym|yoga|entrainement|musculation|randonnee|velo|tennis|course a pied',
  chic: 'chic|elegante?s?|elegant|habillee?s?|formel(?:le)?|ceremonie|gala|cocktail|mariage|soiree|restaurant|diner|bapteme|entretien|smart|du soir',
  casual: 'casual|decontractee?s?|relax|detente|confort(?:able)?|cosy|cocooning|cool|streetwear|week end|weekend|plage|balade|brunch|teletravail',
  bureau: 'bureau|travail|boulot|reunion|rendez vous professionnel|rdv pro|client[e]?s?|business|office|conference|pro(?:fessionnel)?|presentation|meeting'
})
const winterGear = /\b(bonnet|gants?|echarpe|beanie|scarf|gloves?)\b/
const sunGear = /\b(casquette|soleil|cap|sunglasses|chapeau)\b/
const umbrella = /\b(parapluie|umbrella)\b/
const waterproof = /\b(impermeables?|etanches?|deperlant[e]?s?|waterproof|gore ?tex|cire|k way|raincoat)\b/
const rainWords = /\b(pluie|averses?|pluvieux|mouille|rain)\b/
const heavy = /\b(epais(?:se)?|molleton|chaud[e]?s?|polaire|laine|merinos?|cachemire|wool|doudoune|parka|manteau|fourrure|col roule|thermique|doublee?|winter|hiver)\b/
const light = /\b(leger(?:e)?s?|lin|linen|frais|debardeur|manches courtes?|aere|summer|ete)\b/
const athletic = /\b(joggings?|sport|tracksuit|survetement|leggings?|running|training|gym)\b/
const tailored = /\b(costume|blazer|tailleur|smoking|cravate|derb(?:y|ies)|richelieus?|escarpins?)\b/
const neutral = new Set(['noir','gris','blanc','écru','bleu marine','beige','camel','marron','kaki'])
const pale = new Set(['blanc','écru','beige','bleu ciel','rose','jaune'])
const dark = new Set(['noir','bleu marine','marron','bordeaux','kaki'])
const formal = { sport: 0, casual: 1, bureau: 2, chic: 3 }
const labels = { top: 'Haut', knit: 'Pull', bottom: 'Bas', outer: 'Veste', shoes: 'Chaussures', accessory: 'Accessoire', dress: 'Robe' }
const kinds = rules({
  chemise: 'chemises?|chemisettes?|chemisiers?|blouses?|shirts?', pull: 'pulls?|pull ?overs?|sweaters?|jumpers?|maille|col roule|camionneur', tshirt: 't ?shirts?|tee ?shirts?|tees?',
  sweat: 'sweats?(?:hirts?)?|hoodies?', cardigan:'cardigans?|gilets?',
  polo: 'polos?', jean: 'jeans?|denim', chino: 'chinos?', pantalon: 'pantalons?|trousers?|pants?',
  short: 'shorts?|bermudas?', jupe: 'jupes?', robe: 'robes?|dress', baskets: 'baskets?|sneakers?',
  bottes: 'bottes?|bottines?|boots?', blazer: 'blazers?', veste: 'vestes?|jackets?', manteau: 'manteaux?|coats?',
  cap: 'casquettes?|cap', bonnet: 'bonnets?|beanie', lin: 'lin|linen', laine: 'laine|merinos?|wool',
  oversize: 'oversize[d]?|ample|large', slim: 'slim|ajuste[e]?|cintre[e]?'
})

// Une interdiction porte sur sa proposition, jamais sur le reste des notes.
function signals(value) {
  let yes = '', no = ''
  for (const part of String(value || '').split(/[.,;!?/\n]|\b(?:mais|plutôt|plutot|sauf que|avec|et je)\b/i)) {
    const words = clean(part).replace(/\bsans manches?\b/g,'manches courtes')
    const split = words.search(/\b(?:pas|jamais|sauf|sans|eviter|evite|exclure|ni|interdit|non|aucun[e]?)\b/)
    yes += ' ' + (split < 0 ? words : words.slice(0, split))
    if (split >= 0) no += ' ' + words.slice(split)
  }
  return { yes: yes.trim(), no: no.trim() }
}

function firstHue(text) {
  let color,first=Infinity
  for(const [hue,re] of hues) {
    const position=text.search(re)
    if(position>=0 && position<first){color=hue;first=position}
  }
  return color
}
export function infer(text) {
  const {yes} = signals(text)
  const result = {}
  // Un nom de vêtement en tête prime sur une suggestion d’association en fin de note.
  const subject = yes.split(/\b(?:sur|par dessus|sous|a porter avec)\b/)[0]
  const first = types.map(([cat,re]) => [cat,subject.search(re)]).filter(([,i]) => i>=0).sort((a,b) => a[1]-b[1])
  if (first.length) result.category = first[0][0]
  const color = firstHue(yes)
  if (color) result.color = color
  const style = match(styles,yes) || (athletic.test(yes) ? 'sport' : tailored.test(yes) ? 'chic' : '')
  if (style) result.style = style
  const prefs = all(seasons,yes)
  if (prefs.length) result.seasons = prefs
  return result
}

function colorTerms(text) {
  // « bleu marine » ne doit pas compter aussi comme une demande de bleu clair.
  const colors=all(hues,text)
  return colors.filter(h=>h!=='bleu' || !colors.some(other=>other.startsWith('bleu ')))
}
function tagsIn(text) {
  const normalized=text.replace(/\bsweat shirts?\b/g,'sweat')
  const tags=all(kinds,normalized)
  return tags.filter(t=>t!=='chemise' || !tags.includes('tshirt') || /\b(chemises?|chemisettes?|chemisiers?|blouses?)\b/.test(normalized))
}
function hasWords(phrase,term) {
  return !!term && (' '+phrase+' ').includes(' '+term+' ')
}

function dateValue(value) {
  const raw = String(value || '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return NaN
  const d = Date.parse(raw + 'T00:00:00Z')
  return Number.isFinite(d) && new Date(d).toISOString().slice(0,10)===raw ? d : NaN
}
export const trouserLimit = value => Number.isInteger(value) && value>=1 && value<=7 ? value : 3
// Le rôle est déduit sans changer la fiche. Les sauvegardes anciennes placent
// les pulls parmi les hauts ou les vestes. Le tissu seul ne transforme pas
// un polo ou un T-shirt en pull.
const zipped=/\b(camionneurs?|(?:demi|half|quarter|1 4|1 2) ?zips?|col zippe)\b/
const highNeck=/\b(col(?:s)? (?:roules?|montants?|hauts?|cheminee|boule|ferme|polo)|sous ?pulls?|turtle ?necks?|roll ?necks?|mock ?necks?|high neck|polo neck)\b/
const buttonNeck=/\b((?:trois|3) boutons?|col boutonne|col a boutons?|patte de boutonnage|polo)\b/
const knitWords=/\b(pulls?|pull ?overs?|sweats?(?: ?shirts?)?|sweaters?|jumpers?|cardigans?|gilets?|hoodies?|polaires?|fleece|camionneurs?)\b/
function garmentRole(item){
  const name=clean(item.name)
  if(item.category==='outerwear'||item.category==='top'&&/^(vestes?|blousons?|doudounes?|manteaux?|blazers?|cabans?)\b/.test(name))return {category:'outer'}
  const category=Object.hasOwn(labels,item.category)?item.category:infer(name).category
  if(!['top','outer','knit'].includes(category))return {category}
  const tee=/\b(t ?shirts?|tee ?shirts?|tees?)\b/.test(name)
  const polo=/\bpolos?\b/.test(name)
  const shirt=!tee&&!polo&&/\b(chemises?|chemisiers?|chemisettes?|blouses?|shirts?)\b/.test(name)
  const knit=category==='knit'||knitWords.test(name)||zipped.test(name)||highNeck.test(name)||
    (!tee&&!polo&&!shirt&&/\b(mailles?|tricots?|knits?|knitwear)\b/.test(name))
  if(!knit){
    if(category==='outer'||/\b(surchemises?|overshirts?)\b/.test(name))return {category:'outer'}
    return {category:'top',base:tee?'tee':shirt?'shirt':polo?'polo':'other'}
  }
  const words=name+' '+signals(item.notes).yes
  const sweat=/\b(hoodies?|capuches?|sweats?(?: ?shirts?)?)\b/.test(words)
  const closed=highNeck.test(words)||buttonNeck.test(name)&&!/\b(cardigans?|gilets?)\b/.test(name)
  const neck=sweat?'sweat':zipped.test(words)?'zip':closed?'high':'open'
  return {category:'knit',knit:true,neck}
}
export const outfitSlot=item=>garmentRole(item).category
export function underlayerName(item){
  const {base}=garmentRole(item)
  return base==='tee'?'T-shirt':base==='shirt'?'Chemise':''
}
export function weeklyLimit(item,limit) {
  const name=clean(item.name), {category,base}=garmentRole(item)
  if (base==='shirt'||base==='tee') return 1
  if (category==='bottom' && !/\b(shorts?|bermudas?|jupes?|skirts?)\b/.test(name)) return trouserLimit(limit)
  return Infinity
}

// A single ID is counted once per calendar day. Future journal entries reserve
// their slots, but opening or correcting the target date never counts it twice.
function usage(history,when,weekday,style,today) {
  const weekStart = when-((weekday+6)%7)*86400000
  const worn=new Map(), weekly=new Map(), days=new Map(), preferred=new Map(), learnedDays=new Set()
  for (const row of Array.isArray(history) ? history : []) {
    const stamp=dateValue(row?.date)
    if (!Number.isFinite(stamp) || stamp===when || !Array.isArray(row.ids) ||
        stamp<when-28*86400000 || stamp>=weekStart+7*86400000) continue
    if (row.worn===false && stamp<today) continue
    if (row.worn===true && stamp<when && row.occasion===style && !learnedDays.has(stamp)) {
      for(const id of new Set(Array.isArray(row.manualIDs)?row.manualIDs:[])) {
        if(row.ids.includes(id))preferred.set(id,Math.min(5,(preferred.get(id)||0)+1.8))
      }
      learnedDays.add(stamp)
    }
    if (!days.has(stamp)) days.set(stamp,new Set())
    for (const id of row.ids) days.get(stamp).add(id)
  }
  for (const [stamp,ids] of days) {
    const age=(when-stamp)/86400000
    for (const id of ids) {
      if (stamp>=weekStart) weekly.set(id,(weekly.get(id)||0)+1)
      if (age>0) worn.set(id,Math.min(2,(worn.get(id)||0)+(age===1?1:age<5?0.65:age<=13?0.32:0.15)))
    }
  }
  return {weekly,worn,preferred}
}

export function readRules(value) {
  if (!Array.isArray(value)) return []
  return value.slice(0,256).flatMap(entry=>{
    if (!entry || typeof entry.kind!=='string') return []
    const {kind,value:v}=entry
    const valid=(kind==='date' && typeof v==='string' && Number.isFinite(dateValue(v))) ||
      (kind==='style' && typeof v==='string' && Object.hasOwn(formal,v)) ||
      (kind==='season' && seasons.some(([s])=>s===v)) ||
      (['hot','cold'].includes(kind) && Number.isInteger(v) && v>=-100 && v<=100) ||
      (['rain','less','never'].includes(kind) && v===true) ||
      (kind==='pair' && typeof v==='string' && /^[a-zA-Z0-9_:.-]{1,160}$/.test(v))
    return valid ? [{kind,value:v,note:typeof entry.note==='string'?entry.note.trim().slice(0,250):''}] : []
  })
}

export function contextForRule(input) {
  const {style,season,known,wet,temp,low}=dayContext(input)
  return {style,season,known,wet,temp,low}
}
function matchingRule(rule,c) {
  switch(rule.kind) {
    case 'date':return dateValue(rule.value)===c.day*86400000
    case 'style':return rule.value===c.style
    case 'season':return rule.value===c.season
    case 'hot':return c.known && Math.round(c.temp)>=rule.value
    case 'cold':return c.known && Math.round(c.low)<=rule.value
    case 'rain':return c.wet
    case 'never':return true
    default:return false
  }
}

function dayContext(ctx) {
  const now = new Date()
  const day = dateValue(ctx.date)
  const when = Number.isFinite(day) ? day : Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())
  const date = new Date(when), month = date.getUTCMonth(), weekday = date.getUTCDay()
  const season = ['winter','spring','summer','autumn'][Math.floor(((month+1)%12)/3)]
  const weekend = weekday===0 || weekday===6
  const wish = signals(ctx.mood), event = signals(ctx.event)
  const primaryEvent = match(styles,event.yes)
  const moodStyle = Object.hasOwn(formal,ctx.requestedStyle)?ctx.requestedStyle:match(styles,wish.yes)
  const usual=ctx.routine?.[(weekday+6)%7]
  const style = moodStyle || primaryEvent || (Object.hasOwn(formal,usual)?usual:weekend ? 'casual' : 'bureau')
  const known = Number.isFinite(ctx.temp)
  const temp = known ? ctx.temp : {summer:23,spring:16,autumn:13,winter:6}[season]
  const wet = ctx.rain===true
  const low = Number.isFinite(ctx.min) ? Math.min(temp,ctx.min) : temp
  const {weekly,worn,preferred}=usage(ctx.history,when,weekday,style,dateValue(ctx.today))
  return {season,weekend,weekday,style,known,temp,low,wet,worn,weekly,preferred,limit:trouserLimit(ctx.trouserLimit),wish,primaryEvent,moodStyle,day:when/86400000,
    preview:new Set(Array.isArray(ctx.preview)?ctx.preview:[]),
    wants:tagsIn(wish.yes), bans:tagsIn(wish.no),
    colors:colorTerms(wish.yes), noColors:colorTerms(wish.no)}
}

// Trois rôles distincts. Une paire seule reste autorisée, quelle que soit
// la catégorie d'import de la maille (haut ou veste).
const blueShirt=1, blackBottom=2, whiteKnit=4
const family=h=>h?.startsWith('bleu')?'bleu':h==='écru'?'blanc':h==='camel'?'marron':h
function palette(item) {
  const name=clean(item.name), color=clean(item.color)
  const declared=firstHue(color)
  const hue=declared || firstHue(name) || firstHue(signals(item.notes).yes)
  const shade=declared?color:name
  const visibleTone=clean(item.features)
  const charcoal=hue==='gris'&&/\b(tissu|fond) (?:gris )?anthracite\b/.test(visibleTone)
  const shape=garmentRole(item)
  const {category,knit}=shape
  const pants=category==='bottom' && !/\b(jupes?|skirts?|shorts?|bermudas?|leggings?)\b/.test(name)
  let role=0
  if(shape.base==='shirt' && family(hue)==='bleu')role=blueShirt
  if(pants && (hue==='noir' || hue==='gris' && (charcoal||/\b(anthracite|charbon|charcoal|graphite|marengo|gris (?:tres )?(?:fonce|sombre)|dark gr[ea]y)\b/.test(shade))))role=blackBottom
  if(knit && family(hue)==='blanc')role=whiteKnit
  return {id:item.id,name,hue,role,...shape}
}
const veto=pieces=>pieces.reduce((bits,p)=>bits|p.role,0)===(blueShirt|blackBottom|whiteKnit)

// Une même pièce peut convenir en week-end et être trop décontractée au
// bureau. Les critères de tenue s'appliquent aussi aux couches peu visibles.
const dressed=c=>c.style==='bureau'||c.style==='chic'
const graphics=/\b(logos?|logotypes?|slogans?|impressions?|imprimee?s?|prints?|printed|lettrages?|lettres? imprimees?|inscriptions?|inscrite?s?|ecritures?|textes?|text|graphics?|graphiques?|graphismes?|dessins?|illustrations?|flocages?|floquee?s?|ecussons?|blasons?|serigraphies?|serigraphiee?s?|monogrammes?|patchs?|badges?|typographies?|messages?|marquages?|emblemes?|silhouettes? dessinees?|representee?s? en couleur)\b/
const ornaments=/\b(motifs?|broderies?|brode[e]?s?|cavaliers?|ours|fleurs?|fleuri[e]?s?|floraux|floral|palmiers?|rayures?|raye[e]?s?|bandes?|multicolore)\b/
const resort=/\b(vacances?|plage|beach|aloha|hawaienne?s?|tropic(?:al|aux|ale)|cubain[e]?|camp collar|resort|col bowling|col (?:ouvert |a )?revers|col ouvert .*revers|soleils?|ananas|palmes?|bain)\b/
const sportGear=/\b(sport(?:ive?|if|ifs|ives)?|fitness|running|trail|joggings?|sportswear|training|survetement|musculation|football|basketball|athletic|tracksuit)\b/
function officeCue(item,p){
  const words=clean([item.name,item.color,item.modelName,item.model,item.material,item.details,item.features,signals(item.notes).yes].join(' '))
    .replace(/\b(?:sans|aucun|pas de|ni|no) (?:logo|motif|texte|inscription|imprime|print|broderie|cordon)s?\b/g,' ')
  const declared=clean(item.color)
  const color=declared&&firstHue(p.name)!==p.hue?declared:declared+' '+p.name
  const darkShade=p.role===blackBottom||dark.has(p.hue)||/\b(anthracite|charbon|charcoal|graphite|marengo|fonce|sombre|foret|sapin|forest|olive|nuit)\b/.test(color)
  const lightShade=!darkShade&&(['blanc','écru','bleu ciel','beige','rose'].includes(p.hue)||/\b(clair|pastel|pale|light|perle)\b/.test(color))
  const preferredKnit=p.hue==='bleu marine'||/\b(foret|forest|olive|sapin)\b/.test(color)
  const leather=/\b(cuir|leather)\b/.test(words)
  const dressShoe=/\b(derb(?:y|ies)|mocassins?|richelieus?|loafers?|oxfords?|chelsea|bottines?)\b/.test(p.name)
  const subtle=/\b(petit[e]?|discret[e]?|micro|minuscule)\b/.test(words)&&/\b(ton sur ton|ourlet|tonal)\b/.test(words)
  const decorated=ornaments.test(words)
  const quietTrim=subtle||['accessory','outer','shoes'].includes(p.category)&&!graphics.test(p.name)
  if(graphics.test(words)&&!quietTrim||sportGear.test(words)||resort.test(words))return
  if(p.base==='tee'){
    if(decorated&&!subtle)return
    // Un nom de modèle fantaisie ne suffit pas à établir qu'un tee est uni.
    const rest=p.name.replace(/\b(?:t ?shirts?|tee ?shirts?|tees?|col|rond|v|manches?|courtes?|longues?|coton|bio|jersey|basique|basic|regular|fit|slim|classique|unis?|simple|de|en|a|du|et|le|la|l|coupe|droite?|ajuste|clair|fonce|marine|ciel|nuit|casse)\b/g,' ')
    const unknown=rest.split(' ').filter(w=>w.length>1&&!match(hues,w))
    if(!subtle&&!/\b(uni|plain|sans motif)\b/.test(words)&&unknown.length)return
    if(p.hue&&!neutral.has(p.hue)&&p.hue!=='bleu ciel')return
  }
  if(p.base==='other'||p.knit&&p.neck==='sweat')return
  if(p.base==='shirt'&&/\b(fleurs?|fleuri[e]?s?|motifs?|broderies?|brode[e]?s?|floral|floraux|multicolore|dessine[e]?s?)\b/.test(words)&&!subtle)return
  if(p.category==='bottom'&&/\b(shorts?|bermudas?|cordons?|cordelettes?|coulisse|drawstrings?|joggings?|leggings?|cargo|dechire[e]?s?)\b/.test(words))return
  if(p.category==='accessory'&&(item.style==='sport'||/\b(casquettes?|caps?|smart ?watch|montre (?:connectee|gps|numerique)|bracelet connecte|gps watch)\b/.test(words)))return
  if(p.category==='shoes'&&/\b(tongs?|sandales?|espadrilles?|slides?)\b/.test(words))return
  let bonus=0
  if(p.base==='shirt')bonus+=6+(lightShade?6:0)+(decorated?-4:2)
  if(p.base==='tee')bonus+=lightShade?3:-2
  if(p.knit)bonus+=(preferredKnit?12:0)-(decorated?5:0)
  if(p.category==='bottom')bonus+=/\b(chinos?|pantalons? de costume|laine|pinces?)\b/.test(words)?4:0
  if(p.category==='bottom'&&lightShade&&p.hue!=='blanc')bonus+=3
  if(p.category==='dress')bonus+=10
  if(p.category==='shoes')bonus+=(dressShoe?7:0)+(leather?5:0)
  return {darkShade,lightShade,preferredKnit,olive:/\bolive\b/.test(color),leather,bonus}
}
function officeMatch(pieces,complete=true){
  const top=pieces.find(p=>p.base),layer=pieces.find(p=>p.knit),bottom=pieces.find(p=>p.category==='bottom')
  if(top?.base==='tee'&&(layer?layer.neck!=='high':complete))return false
  if(layer&&top&&layer.neck==='high'&&top.base!=='tee')return false
  if(layer?.hue==='gris'&&(bottom?.hue==='noir'||top?.darkShade))return false
  if(pieces.filter(p=>p.hue==='gris'&&['top','knit','bottom','outer'].includes(p.category)).length>1)return false
  return true
}
function officeContrast(others,piece){
  const bottom=piece.category==='bottom'?piece:others.find(p=>p.category==='bottom')
  const upper=piece.knit||piece.base?piece:others.find(p=>p.knit)||others.find(p=>p.base)
  if(!upper||!bottom||piece!==bottom&&piece!==upper)return 0
  if(upper.darkShade&&bottom.lightShade||upper.lightShade&&bottom.darkShade)return 6
  if(upper.hue&&family(upper.hue)===family(bottom.hue))return -7
  if(upper.darkShade&&bottom.darkShade)return -4
  return 0
}
function profile(item, ctx) {
  const notes = signals(item.notes)
  const name = clean(item.name)
  const words = [name,notes.yes,clean(item.features),clean(item.fit)].join(' ')
  const comment=clean(item.notes)
  const coldOut=ctx.low<=5||ctx.temp<=9
  if(coldOut&&/\b(?:pas|jamais|eviter|trop leger|trop legere)\b.{0,28}\b(?:froid|hiver|gele|neige)\b/.test(comment))return
  if(ctx.temp>=22&&/\b(?:pas|jamais|eviter)\b.{0,28}\b(?:quand il fait chaud|chaleur|ete)\b/.test(comment))return
  if(/\b(troue[e]?|dechire[e]?|abime[e]?)\b/.test(words)&&!/\b(repare[e]?|raccommode[e]?)\b/.test(words))return
  const shape=palette(item)
  const {category,hue,knit}=shape
  if (!category || item.available===false || item.archived===true) return
  if ((ctx.weekly.get(item.id)||0)>=weeklyLimit(item,ctx.limit)) return
  const constraints=readRules(item.wearRules)
  if (constraints.some(rule=>matchingRule(rule,ctx))) return
  const prefs = all(seasons,notes.yes)
  const excluded = all(seasons,notes.no)
  const marked = match(styles,notes.yes)
  const disliked = all(styles,notes.no)
  const {season,wet,style,temp} = ctx
  const office=dressed(ctx)?officeCue(item,shape):null
  if(dressed(ctx)&&!office)return
  if (excluded.includes(season) || disliked.includes(style) || (wet && rainWords.test(notes.no))) return
  if (/\b(indisponible|au sale|a laver|a reparer|donne|vendu|renvoye|trop petit|trop grand)\b/.test(notes.yes) ||
      /\b(?:ne (?:le |la |les )?porte plus|ne (?:le |la |les )?mets plus|ne plus porter|a ne pas porter$)\b/.test(clean(item.notes))) return
  const only = /\b(uniquement|seulement|exclusivement|que (?:l|en|pour|au))\b/.test(notes.yes)
  if (only && ((prefs.length && !prefs.includes(season)) || (marked && marked!==style))) return
  const tags = tagsIn([name,clean(item.material),clean(item.fit)].join(' ')).filter(t=>(!knit||!['chemise','tshirt','polo'].includes(t))&&!(shape.base==='tee'&&t==='polo'))
  const brand = clean(item.brand)
  const blue = hue?.startsWith('bleu')
  if (ctx.bans.some(k=>tags.includes(k)) || (hue && (ctx.noColors.includes(hue) || blue && ctx.noColors.includes('bleu'))) ||
      hasWords(ctx.wish.no,brand) || hasWords(ctx.wish.no,name)) return
  const isSport = athletic.test(name), isSmart = tailored.test(name)
  const level = formal[marked || match(styles,clean(item.style))] ??
    (isSport ? 0 : isSmart ? 3 : /\b(chemise|polo|chinos?|mocassins?|bottines?|trench|manteau|robe)\b/.test(name) ? 2 : 1)
  const seasonsHere = prefs.length ? prefs : Array.isArray(item.seasons) ? item.seasons : []
  const warmth=Number.isInteger(item.warmth)?Math.max(0,Math.min(3,item.warmth)):null
  const weight = heavy.test(notes.yes) && !heavy.test(notes.no) ? 3 : light.test(notes.yes) ? 0 :
    warmth!==null ? warmth : heavy.test(name) || winterGear.test(name) ? 3 : light.test(name) || /\b(short|bermuda|sandales?|tongs?)\b/.test(name) ? 0 :
    knit || /\b(bottes?|bottines?|jean|boots?)\b/.test(name) ? 2 : 1
  const shell = (item.waterproof===true||waterproof.test(words)) && !waterproof.test(notes.no)
  const covers = ctx.wants.filter(k=>tags.includes(k))
  if (hue && (ctx.colors.includes(hue) || (blue && ctx.colors.includes('bleu')))) {
    covers.push('color:'+(ctx.colors.includes(hue) ? hue : 'bleu'))
  }
  if (hasWords(ctx.wish.yes,brand)) covers.push('marque')
  if (hasWords(ctx.wish.yes,name) && name.includes(' ')) covers.push('piece')
  const named = name.split(' ').filter(k=>k.length>=4 && hasWords(ctx.wish.yes,k) && !match(kinds,k) && !match(hues,k) && !match(styles,k))
  const formalGap = Math.abs(level-formal[style])
  let score = -4*formalGap + Math.min(1,named.length)*8
  if (category==='top' && tags.includes('chemise') && !ctx.wants.includes('chemise') && ctx.style==='casual') score-=1
  if (category==='outer' && /\b(pluie|raincoat|k way)\b/.test(name) && !ctx.wet) score-=6
  if (category==='bottom' && tags.includes('short') && temp<19) score-=10
  if (marked===style) score+=7
  if (/\b(favori|prefere|preferee|adore|souvent)\b/.test(notes.yes)) score+=2
  if (seasonsHere.length) score+=seasonsHere.includes(season) ? (prefs.length?6:2) : (prefs.length?-15:-5)
  if(coldOut&&category==='bottom'&&(weight===0||/\b(shorts?|bermudas?|lin|linen)\b/.test(name)))return
  if(ctx.temp<15&&category==='bottom'&&/\b(shorts?|bermudas?)\b/.test(name))return
  if(ctx.temp>=23&&weight>=3&&['shoes','bottom','dress','outer'].includes(category))return
  if(category==='outer'&&dressed(ctx)&&/\b(?:surchemise|chemise|overshirt)\b/.test(name))return
  const shellForCold=category==='outer'&&(item.warmth===4||/\b(doudounes?|parkas?|matelass[eé]e?s?|duvet|manteaux? d hiver|down jackets?|puffer)\b/.test(words))
  const overshirt=category==='outer'&&/\b(?:surchemise|chemise|overshirt)\b/.test(name)
  if(category==='outer'&&coldOut&&weight>=3)score+=shellForCold?23:6
  if(category==='outer'&&ctx.temp>=15&&weight>=3)score-=16
  if(category==='outer'&&!wet&&coldOut&&weight<=1)score-=27
  if(category==='bottom'&&ctx.temp>=25&&ctx.style==='casual'&&/\b(short|bermuda)s?\b/.test(name))score+=11
  if(category==='accessory'&&/\b(montre|watch)\b/.test(name)&&!isSport)score+=8
  if (category!=='accessory') {
    const desired = temp<=6?3:temp<15?2:temp<24?1:0
    score-=Math.abs(weight-desired)*(category==='shoes'||category==='bottom'?2:3)
    if (temp>23 && weight===3 || temp<9 && weight===0) score-=13
    if (wet && (category==='outer'||category==='shoes')) {
      if (shell) score+=15
      if (/\b(daim|nubuck|toile|suede|sandales?|tongs?)\b/.test(words)) score-=12
    }
    if (style==='sport' && isSmart || style!=='sport' && isSport) score-=9
  }
  if (category==='accessory') {
    if (!wet && umbrella.test(name)) return
    if (winterGear.test(name) && (temp>12||ctx.low>7) || sunGear.test(name) && (wet || temp<12)) return
    if (wet && umbrella.test(name)) score+=22
    if (temp<=7 && winterGear.test(name)) score+=9
    if (temp>=23 && sunGear.test(name) && style==='casual') score+=5
    if (sunGear.test(name) && formal[style]>=2 && !covers.length) return
  }
  score-=(ctx.worn.get(item.id)||0)*({top:11,knit:10,bottom:10,dress:10,outer:2,shoes:5,accessory:2}[category])
  if(ctx.preview.has(item.id))score-=({top:8,knit:7,bottom:7,dress:7,outer:2,shoes:2,accessory:1}[category]||0)
  if (constraints.some(r=>r.kind==='less')) score-=5
  else score+=ctx.preferred.get(item.id)||0
  const avoid=constraints.filter(r=>r.kind==='pair').map(r=>r.value)
  return {...shape,...office,level,score:score+(office?.bonus||0),covers,weight,shell,shellForCold,overshirt,isSport,isSmart,avoid,
    pattern:/\b(imprime|fleurs|raye|carreaux|motif|multicolore)\b/.test(words)}
}

const teeOnly=layer=>layer.neck==='sweat'||layer.neck==='high'
const fitsUnder=(base,layer)=>base.base==='tee'||base.base==='shirt'&&!teeOnly(layer)
function compatible(piece,others) {
  const boots=p=>p.category==='shoes'&&/\b(bottes?|bottines?|boots?|chelsea)\b/.test(p.name)
  const casualBottom=p=>p.category==='bottom'&&/\b(shorts?|bermudas?|cordon|joggings?)\b/.test(p.name)
  if(boots(piece)&&others.some(casualBottom)||casualBottom(piece)&&others.some(boots))return false
  for(const other of others){
    if(piece.overshirt&&(other.knit||other.base==='shirt')||other.overshirt&&(piece.knit||piece.base==='shirt'))return false
    if(piece.avoid.includes(other.id)||other.avoid.includes(piece.id))return false
    if(piece.category===other.category && (piece.knit||piece.base))return false
    if(piece.knit && other.base && !fitsUnder(other,piece))return false
    if(other.knit && piece.base && !fitsUnder(piece,other))return false
  }
  return !veto([...others,piece])
}
function layerScore(top,layer,c){
  if(!top||!layer)return 0
  const preferred=formal[c.style]>=2&&!teeOnly(layer)?'shirt':'tee'
  return (top.base===preferred?6:0)+(top.base==='tee'&&teeOnly(layer)&&!top.pattern?2:0)
}
function canLayer(c){
  return c.temp<13 || c.low<11&&c.temp<19 ||
    c.temp<24 && c.wants.some(tag=>['pull','sweat','cardigan'].includes(tag))
}
export function replacements(items,context,kept) {
  const c=dayContext(context)
  const others=items.filter(i=>kept.includes(i.id)).map(i=>dressed(c)?profile(i,c):
    ({...palette(i),avoid:readRules(i.wearRules).filter(r=>r.kind==='pair').map(r=>r.value)}))
  if(others.some(p=>!p))return []
  const top=others.find(p=>p.base),layer=others.find(p=>p.knit)
  return items.map(i=>({item:i,piece:profile(i,c)})).filter(({item,piece})=>piece && !kept.includes(item.id) &&
      (!context.slot||piece.category===context.slot) && (!piece.knit||c.temp<24) && compatible(piece,others) &&
      (!dressed(c)||officeMatch([...others,piece])))
    .map(({item,piece})=>({item,score:piece.score+harmony(others,piece)+piece.covers.length*18+
      layerScore(piece.base?piece:top,piece.knit?piece:layer,c)+(dressed(c)?officeContrast(others,piece):0)}))
    .sort((a,b)=>b.score-a.score || a.item.id.localeCompare(b.item.id)).map(x=>x.item)
}

function layerTip(pieces){
  const layer=pieces.find(p=>p.knit),top=pieces.find(p=>p.base)
  if(!layer||pieces.some(p=>p.category==='dress'))return ''
  if(!top||!fitsUnder(top,layer))return teeOnly(layer)?
    'Un T-shirt à col rond se glisse facilement sous cette maille.':
    'Sous cette maille, essaie une chemise claire ou un T-shirt fin.'
  if(layer.neck==='high')return 'Le T-shirt se fait discret sous le pull, sans ajouter un second col.'
  if(layer.neck==='sweat')return 'Un T-shirt sous le sweat, pour pouvoir l’enlever si la journée se radoucit.'
  if(layer.neck==='zip')return top.base==='shirt'?'Laisse le zip entrouvert pour dégager le col de la chemise.':'Laisse le zip entrouvert sur le T-shirt pour une allure décontractée.'
  return top.base==='shirt'?'Laisse dépasser le col de la chemise pour donner de la structure à la maille.':
    'Sous la maille, le T-shirt garde une encolure simple.'
}

// Les anciennes tenues prévues restent intactes dans le journal. Le complément
// n'est qu'une proposition jusqu'à sa validation explicite dans la vue Tenue.
export function layerDraft(items,context,ids,complete=true){
  const draft=fitLayers(items,context,ids,complete)
  const c=dayContext(context)
  if(!dressed(c))return draft
  const pieces=draft.ids.map(id=>items.find(i=>i.id===id)).map(item=>item&&profile(item,c))
  // Si même la meilleure base ne sauve pas l'ensemble, reprendre la recherche
  // sans imposer les autres pièces. Le brouillon ne modifie jamais le journal.
  if(pieces.some(p=>!p)||!officeMatch(pieces)||pieces.some((p,i)=>!compatible(p,pieces.slice(0,i)))||
    complete&&draft.missing.includes('Haut')||pieces.some(p=>p.knit&&c.temp>=24)){
    return {...suggest(items,{...context,keep:[]}),adjusted:true}
  }
  return {...draft,reason:officeTip(pieces,c)||draft.reason}
}
function fitLayers(items,context,ids,complete){
  const selected=ids.map(id=>items.find(i=>i.id===id)).filter(Boolean)
  const shapes=selected.map(palette)
  const layers=shapes.filter(p=>p.knit)
  if(!layers.length || shapes.some(p=>p.category==='dress'))return {ids,missing:[]}
  const layer=layers[0]
  const retained=shapes.filter(p=>!p.base&&(!p.knit||p.id===layer.id)).map(p=>p.id)
  const options=replacements(items,{...context,slot:'top'},retained)
  const existing=options.find(item=>ids.includes(item.id))
  if(existing&&shapes.filter(p=>p.base).length===1&&layers.length===1)return {ids,missing:[]}
  const top=existing||(complete?options[0]:null)
  const bottom=shapes.find(p=>p.category==='bottom')
  const next=top?[top.id,...(bottom?[bottom.id]:[]),layer.id,
    ...retained.filter(id=>id!==bottom?.id&&id!==layer.id)]:retained
  const pieces=next.map(id=>palette(items.find(i=>i.id===id)))
  return {ids:next,missing:top?[]:['Haut'],reason:layerTip(pieces),
    adjusted:ids.length!==next.length||ids.some((id,i)=>id!==next[i])}
}

const accords=new Set(['beige bleu','bleu blanc','bleu marron','bleu gris','blanc kaki','beige kaki','gris bordeaux','blanc marron','beige marron','gris rose'].map(p=>p.split(' ').sort().join(' ')))
// Count a plain forest knit as a single colour accent with neutrals.
const forest=p=>p.hue==='vert'&&p.preferredKnit&&p.knit&&!p.pattern
const forestPairs=new Set(['blanc','gris','marron','beige'])
function pair(a,b) {
  let score=0
  if ((a.isSport && b.isSmart) || (b.isSport && a.isSmart)) score-=20
  if (a.pattern && b.pattern) score-=5
  if (!a.hue || !b.hue) return score
  if (a.hue===b.hue) return score+(b.category==='shoes' ? 2 : 0.4)
  const hues=[family(a.hue),family(b.hue)]
  if(forest(a)&&forestPairs.has(hues[1])||forest(b)&&forestPairs.has(hues[0]))score+=1.8
  if ((a.category==='bottom'||b.category==='bottom') && hues.includes('noir') && [a.hue,b.hue].includes('bleu marine'))score-=2
  if (hues[0]===hues[1]) score+=1.5
  else if (accords.has(hues.sort().join(' '))) score+=1.6
  else if (!neutral.has(a.hue) && !neutral.has(b.hue)) score-=5
  if ((a.category==='bottom'||b.category==='bottom') && (dark.has(a.hue) && pale.has(b.hue) || dark.has(b.hue) && pale.has(a.hue))) score+=2
  return score
}

function officeTip(pieces,c){
  const shirt=pieces.find(p=>p.base==='shirt'),layer=pieces.find(p=>p.knit)
  const top=pieces.find(p=>p.base),bottom=pieces.find(p=>p.category==='bottom')
  const shoes=pieces.find(p=>p.category==='shoes')
  if(!top||!bottom)return ''
  const visible=layer||top
  const shade=p=>p.olive?'vert olive':p.hue==='vert'&&p.preferredKnit?'vert forêt':
    p.hue==='gris'&&p.lightShade?'gris clair':p.hue==='gris'&&p.darkShade?'gris foncé':p.hue
  const article=h=>/^[aeioué]/.test(h)?'l’'+h:'le '+h
  const label=p=>article(shade(p))
  const upperFirst=p=>label(p).replace(/^l/,'L')
  const contrast=visible.darkShade&&bottom.lightShade||visible.lightShade&&bottom.darkShade
  let lead=''
  if(visible.hue&&bottom.hue&&contrast)lead=upperFirst(visible)+' contraste avec '+label(bottom)+'.'
  else if(shirt?.lightShade&&layer?.hue&&family(shirt.hue)!==family(layer.hue))lead='Le col clair se détache sur '+label(layer)+'.'
  else if(visible.hue&&bottom.hue&&family(visible.hue)!==family(bottom.hue))lead=upperFirst(visible)+' s’accorde avec '+label(bottom)+'.'
  else if(layer&&top.base==='tee')lead='La maille laisse le col du T-shirt discret.'
  if(!lead)return ''
  const tail=c.wet?(pieces.some(p=>p.category==='outer'&&p.shell)?'La veste protège de la pluie.':'Garde un parapluie à portée de main.'):
    shoes?.leather&&shoes.hue==='marron'?'Le cuir brun réchauffe l’ensemble.':
    shirt?.lightShade&&layer&&contrast?'Le col clair encadre le visage.':
    shoes?.leather?'Le cuir apporte une finition soignée.':layer?.neck==='zip'?'Laisse le zip entrouvert.':''
  return tail&&lead.length+tail.length<95?lead+' '+tail:lead
}

// Conseil produit sur l'appareil à partir des pièces effectivement montrées.
// Un journal ou une envie libre ne sont jamais repris comme conseil.
export function outfitTip(items,context={}) {
  const c=dayContext(context)
  const pieces=items.map(i=>{
    const p=palette(i)
    return dressed(c)?{...p,...officeCue(i,p),shell:waterproof.test(p.name+' '+signals(i.notes).yes)}:p
  })
  const top=pieces.find(p=>p.category==='top')
  const bottom=pieces.find(p=>p.category==='bottom')
  const shoes=pieces.find(p=>p.category==='shoes')
  const outer=pieces.find(p=>p.category==='outer')
  if(veto(pieces))return 'Avec cette chemise et ce pull, je choisirais un pantalon beige.'
  const formalAdvice=dressed(c)&&officeTip(pieces,c)
  if(formalAdvice)return formalAdvice
  const advice=layerTip(pieces)
  if(advice)return advice
  if(!top&&!pieces.some(p=>p.category==='dress'))return 'Tu peux encore ajouter un haut dans ton dressing.'
  if(context.rain) {
    if(outer && waterproof.test(outer.name))return 'La veste imperméable te laisse sortir même sous les averses.'
    if(shoes && waterproof.test(shoes.name))return 'Les chaussures imperméables sont le bon choix pour la pluie.'
    return 'Des averses sont prévues. Garde un parapluie à portée de main.'
  }
  if(Number.isFinite(context.temp) && context.temp<=10)
    return 'À '+Math.round(context.temp)+' °C, '+(pieces.some(p=>p.knit)&&outer&&!outer.knit?'la maille sous la veste garde la chaleur.':outer?'garde ta couche extérieure à portée de main.':'pense à ajouter une couche chaude.')
  if(Number.isFinite(context.temp) && context.temp>=25)
    return 'À '+Math.round(context.temp)+' °C, laisse un peu d’aisance à la taille pour rester au frais.'
  const a=top?.hue, b=bottom?.hue
  if(family(a)==='bleu' && family(outer?.hue)==='bleu' && b==='beige')
    return 'Le bleu de la veste rappelle celui du haut. Le beige adoucit l’ensemble.'
  if(shoes?.hue && [a,outer?.hue].includes(shoes.hue))
    return 'Les chaussures reprennent la teinte '+(shoes.hue===a?'du haut':'de la veste')+'. Ce rappel suffit à lier la tenue.'
  if(a && b) {
    const article=h=>/^[aeioué]/.test(h)?'l’'+h:'le '+h
    const subject=article(a).replace(/^l/,'L')
    if(family(a)===family(b))return 'Garde le ton sur ton et joue sur les textures pour donner du relief.'
    if(pale.has(a) && dark.has(b))return subject+' éclaire le visage, '+article(b)+' donne de la profondeur.'
    if(pair(top,bottom)>0)return subject+' et '+article(b)+' se répondent. Garde les accessoires sobres.'
    if(!neutral.has(a) && neutral.has(b))return 'Laisse '+article(a)+' du haut attirer le regard. Le bas reste discret.'
  }
  if(top && bottom && /\bchemise\b/.test(top.name))return 'Rentre la chemise pour souligner la taille.'
  if(pieces.some(p=>p.category==='dress'))return 'Une seule touche de couleur en accessoire fera ressortir la robe.'
  if(outer && !outer.knit && top)return 'Porte la veste ouverte pour laisser apparaître le haut.'
  return 'Choisis un seul accessoire qui reprend une couleur de la tenue.'
}
function harmony(others,piece) {
  // Au-delà des paires, préférer une palette resserrée et un seul accent.
  // A watch and a hat should not decide the palette of the clothes.
  const existing=new Set(others.filter(p=>p.category!=='accessory').map(p=>family(p.hue)).filter(Boolean))
  const color=family(piece.hue)
  let score=others.reduce((n,p)=>n+pair(p,piece),0)
  if(color && !existing.has(color) && existing.size>=3)score-=5
  if(piece.category==='accessory')score*=.4
  if(color && !neutral.has(piece.hue) && others.some(p=>p.hue && !neutral.has(p.hue) && family(p.hue)!==color))score-=3
  return score
}

// Les égalités tournent selon le jour, sans tirage aléatoire à chaque affichage.
function tie(id, day) {
  let n=day
  for (const c of id) n=Math.imul(n ^ c.charCodeAt(0),16777619)
  return (Math.imul(n ^ (n>>>16),2246822519)>>>0)/4294967296
}
function extend(look,piece) {
  const coverage=new Set(look.coverage)
  for (const feature of piece.covers) coverage.add(feature)
  const score=look.score + piece.score*(piece.category==='dress'?2:1) +
    (coverage.size-look.coverage.size)*18 + harmony(look.pieces,piece)
  return {pieces:[...look.pieces,piece],coverage,score,missing:look.missing}
}
function explain(look,c) {
  const pieces=look.pieces
  if (!pieces.length) return 'Ajoute quelques pièces pour composer une tenue.'
  const top=pieces.find(p=>p.category==='top'), bottom=pieces.find(p=>p.category==='bottom')
  const coat=pieces.find(p=>p.category==='outer')
  const goal={chic:'une tenue habillée',bureau:'un style soigné',casual:'une allure décontractée',sport:'une tenue de sport'}[c.style]
  const day=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][c.weekday]
  const article=color=>/^[aeioué]/.test(color)?'l’'+color:'le '+color
  const occasion=!c.moodStyle && c.primaryEvent ?
    {bureau:'Pour ton rendez-vous',chic:'Pour ton événement',casual:'Pour ta sortie',sport:'Pour ta séance'}[c.style] :
    'Pour ce '+day
  const intro=occasion+', '+goal+'.'
  const formalAdvice=dressed(c)&&officeTip(pieces,c)
  if(formalAdvice)return formalAdvice
  const advice=layerTip(pieces)
  if(look.missing.includes('Haut'))return advice||'Aucun haut compatible. Vérifie les pièces disponibles et la rotation.'
  if(advice&&(!top||!c.wet))return (c.known&&c.temp<=10&&top?'À '+Math.round(c.temp)+' °C, '+advice[0].toLowerCase()+advice.slice(1):advice)
  if (c.wet) {
    if (coat?.shell) return intro+' La veste protège de la pluie.'
    if (pieces.some(p=>umbrella.test(p.name))) return intro+' Garde le parapluie à portée de main.'
    return intro+' Pense à prendre un parapluie.'
  }
  if (c.known && c.temp<=10) {
    const weather='À '+Math.round(c.temp)+' °C, '
    if(pieces.some(p=>p.knit))return intro+' '+weather+'la maille garde la chaleur.'
    return intro+' '+weather+(coat?.weight>=2 ? 'la couche extérieure garde la chaleur.' : 'prévois une couche chaude.')
  }
  if (c.known && c.temp>=24) {
    const lightTop=(top || pieces.find(p=>p.category==='dress'))?.weight===0
    return intro+' '+(lightTop?'Une matière légère pour les ':'Privilégie une coupe aérée pour les ')+Math.round(c.temp)+' °C annoncés.'
  }
  if (top?.hue && bottom?.hue && top.hue!==bottom.hue && pair(top,bottom)>1)
    return intro+' '+(article(top.hue)+' s’accorde avec '+article(bottom.hue)+'.').replace(/^l/,'L')
  const requested=pieces.find(p=>p.hue && c.colors.includes(p.hue))
  if (requested) {
    return intro+' '+article(requested.hue).replace(/^l/,'L')+' reprend la couleur que tu as demandée.'
  }
  if (coat) return intro+' Enlève la veste dès que le temps se radoucit.'
  if (top && bottom && !c.worn.has(top.id) && c.worn.size) return intro+' De quoi varier les hauts cette semaine.'
  if (top?.hue && bottom?.hue && top.hue===bottom.hue) return intro+' Le haut et le bas jouent sur le ton sur ton.'
  if (top?.pattern && bottom && !bottom.pattern) return intro+' Le bas laisse ressortir le motif du haut.'
  if (pieces.some(p=>p.isSmart)) return intro+' Une pièce habillée donne le ton.'
  return intro
}

// Report missing formal layers only against the existing office rules.
export function officeCoverage(items){
  const eligible=items.filter(i=>i.available!==false&&!i.archived&&
    !readRules(i.wearRules).some(r=>r.kind==='never'||r.kind==='style'&&r.value==='bureau'))
  const pieces=eligible.map(palette).filter((p,i)=>officeCue(eligible[i],p))
  const count=fn=>pieces.filter(fn).length
  return {lightTees:count(p=>p.base==='tee'&&pale.has(p.hue)),shirts:count(p=>p.base==='shirt'),
    closed:count(p=>p.knit&&teeOnly(p)),other:count(p=>p.knit&&!teeOnly(p)),
    bottoms:count(p=>p.category==='bottom'),shoes:count(p=>p.category==='shoes')}
}
// Reuse the same rules for outside advice. Nothing in this assessment
// changes the selected IDs, a journal entry or the user's ability to edit it.
export function assessLook(items,input={}) {
 const c=dayContext(input),shapes=items.map(palette)
 const dress=shapes.some(i=>i.category==='dress')
 const knit=shapes.find(i=>i.knit),top=shapes.find(i=>i.base)
 const messages=[]
 if(!dress&&knit&&(!top||!fitsUnder(top,knit)))messages.push(layerTip(shapes))
 else if(!dress&&!top)messages.push('Choisis un haut pour compléter la tenue.')
 if(!dress&&!shapes.some(i=>i.category==='bottom'))messages.push('Il manque un bas.')
 if(!shapes.some(i=>i.category==='shoes'))messages.push('Ajoute tes chaussures.')
 const outside=items.find(i=>(c.weekly.get(i.id)||0)>=weeklyLimit(i,c.limit))
 if(outside)messages.push('Rotation atteinte cette semaine pour « '+outside.name+' ».')
 const ids=new Set(items.map(i=>i.id))
 if(items.some(i=>readRules(i.wearRules).some(r=>matchingRule(r,c)||r.kind==='pair'&&ids.has(r.value))))
  messages.push('Une de tes préférences écarte cette association.')
 if(veto(shapes))messages.push('Avec la chemise bleue et la maille blanche, préfère un pantalon beige au bas sombre.')
 else if(dressed(c)&&!dress){
  const office=items.map((i,n)=>officeCue(i,shapes[n]))
  if(office.some(o=>!o)||!officeMatch(office.map((o,n)=>({...shapes[n],...o}))))
   messages.push('Pour le bureau, vérifie le col, les motifs et le contraste des pièces.')
 }
 const blocked=items.find(i=>!profile(i,c))
 if(!messages.length&&blocked)messages.push('Vérifie si « '+blocked.name+' » convient à la météo et à ton programme.')
 return messages
}
// Discouraged combinations remain available through the manual picker.
export function selectionLimit(items,context={}) {
  const c=dayContext(context)
  const active=items.filter(i=>i.available!==false&&!i.archived)
  if(!active.length)return 'unavailable'
  if(active.every(i=>(c.weekly.get(i.id)||0)>=weeklyLimit(i,c.limit)))return 'rotation'
  if(active.every(i=>readRules(i.wearRules).some(r=>matchingRule(r,c))))return 'preference'
  if(dressed(c)&&active.every(i=>!officeCue(i,palette(i))))return 'office'
  if((c.low<=5||c.temp<=9)&&active.every(i=>/\b(?:pas|jamais|eviter|trop leger|trop legere)\b.{0,28}\b(?:froid|hiver|gele|neige)\b/.test(clean(i.notes))))return 'coldPreference'
  if((c.low<=5||c.temp<=9)&&active.every(i=>i.warmth===0&&outfitSlot(i)==='bottom'))return 'cold'
  if(active.every(i=>winterGear.test(clean(i.name)))&&(c.temp>12||c.low>7))return 'heat'
  if(c.temp>=23&&active.every(i=>i.warmth>=3&&['knit','outer','shoes','bottom','dress'].includes(outfitSlot(i))))return 'heat'
  if((c.temp<15||c.low<=5)&&active.every(i=>/\b(shorts?|bermudas?)\b/.test(clean(i.name))))return 'cold'
  return 'pairing'
}

export function suggest(items,context={}) {
  context=context ?? {}
  const c=dayContext(context)
  // One group per requested garment. A colour on another garment cannot
  // satisfy it. Resolve preferences only after availability, weather and cap checks.
  const groups=Array.isArray(context.requests)?context.requests.slice(0,12).filter(g=>g instanceof Set&&g.size):[]
  const pools=Object.fromEntries(Object.keys(labels).map(k=>[k,[]]))
  const seen=new Set()
  for (const item of Array.isArray(items)?items:[]) {
    if (typeof item?.id!=='string' || !item.id.trim() || seen.has(item.id)) continue
    const piece=profile(item,c)
    if (!piece) continue
    seen.add(piece.id)
    piece.score+=tie(piece.id,c.day)*0.35
    for(const [n,group] of groups.entries()){
      if(group.has(piece.id))piece.covers.push('request:'+n)
    }
    if(Number.isFinite(context.weights?.[piece.id]))piece.score+=Math.max(0,Math.min(26,context.weights[piece.id]))
    if (Array.isArray(context.keep) && context.keep.includes(item.id)) piece.score+=5
    pools[piece.category].push(piece)
  }
  const rank=(a,b)=>(b.score+b.covers.length*18)-(a.score+a.covers.length*18) || a.id.localeCompare(b.id)
  // Les sauvegardes Web classent les chemises et les pulls parmi les hauts.
  // Les séparer ici uniquement permet une superposition sans migrer le dressing.
  pools.base=pools.top.filter(p=>p.base==='tee'||p.base==='shirt')
  if(dressed(c))pools.top=pools.top.filter(p=>p.base!=='tee')
  for (const key of Object.keys(pools)) {
    const ranked=pools[key].sort(rank)
    const shortlist=ranked.slice(0,12)
    for(const group of groups){
      const requested=ranked.find(p=>group.has(p.id))
      if(requested&&!shortlist.includes(requested))shortlist.push(requested)
    }
    // Conserver une issue si les meilleures pièces participent toutes au veto.
    if(shortlist.length && shortlist.every(p=>p.role===shortlist[0].role && p.role)){
      const fallback=ranked.find(p=>!p.role)
      if(fallback)shortlist.push(fallback)
    }
    if(key==='base'||key==='knit'){
      const groups=key==='base'?['tee','shirt']:['open','zip','sweat','high']
      for(const group of groups){
        const alternate=ranked.find(p=>(p.base||p.neck)===group)
        if(alternate&&!shortlist.includes(alternate))shortlist.push(alternate)
      }
    }
    pools[key]=shortlist
  }
  const asked=key=>pools[key].some(p=>p.covers.some(k=>!k.startsWith('color:')))
  const shellNeeded=c.temp<14||c.low<7
  if((c.low<=5||c.temp<=9)&&pools.outer.some(p=>p.weight>=3||p.shellForCold)){
    const insulated=pools.outer.some(p=>p.shellForCold)
    pools.outer=pools.outer.filter(p=>(insulated?p.shellForCold:p.weight>=3)||c.wet&&p.shell&&c.temp>2)
  }
  const outer=shellNeeded || asked('outer') || (c.temp<18 && pools.outer.some(p=>p.weight<3)) ||
    (c.wet && pools.outer.some(p=>p.shell && (c.temp<22 || p.weight<=1)))
  if (c.temp>=22 && !asked('outer')) pools.outer=pools.outer.filter(p=>p.weight<=1)
  // Wrist accessories never displace useful weather protection.
  pools.watch=pools.accessory.filter(p=>/\b(montres?|watch)\b/.test(p.name))
  pools.weather=pools.accessory.filter(p=>winterGear.test(p.name)||sunGear.test(p.name)||umbrella.test(p.name))
  pools.accessory=pools.accessory.filter(p=>!pools.watch.includes(p)&&!pools.weather.includes(p))
  const extras=['watch','weather','accessory'].filter(k=>pools[k].length&&
    (asked(k)||k==='weather'&&(c.low<=6||c.temp>=21||c.wet)||pools[k][0].score>=-3))
  const categories=[...(outer?['outer']:[]),'shoes',...extras]
  const start={pieces:[],coverage:new Set(),score:0,missing:[]}
  const hitKeys=groups.map((_,n)=>'request:'+n)
  const hits=look=>hitKeys.reduce((n,key)=>n+Number(look.coverage.has(key)),0)
  const compare=groups.length?(a,b)=>a.missing.length-b.missing.length||
    hits(b)-hits(a)||b.score-a.score:(a,b)=>b.score-a.score
  function assemble(base) {
    let looks=[start]
    for (const key of [...base,...categories]) {
      looks=looks.flatMap(look=>{
        const choices=pools[key].filter(piece=>compatible(piece,look.pieces) &&
          (!dressed(c)||officeMatch([...look.pieces,piece],!base.includes('knit')||key==='knit')))
        if (choices.length) return choices.map(piece=>{
          const next=extend(look,piece)
          if(dressed(c))next.score+=officeContrast(look.pieces,piece)
          if(piece.knit)next.score+=layerScore(look.pieces.find(p=>p.base),piece,c)
          return next
        })
        if(key==='knit')return []
        return extras.includes(key) ? [look] : [{...look,missing:[...look.missing,labels[key==='base'?'top':key]],score:look.score-1000}]
      }).sort(compare)
      // Ne pas écarter la seule base compatible avant l'ajout de la maille.
      if(key!=='bottom'||!base.includes('knit'))looks=looks.slice(0,64)
    }
    return looks
  }
  const looks=assemble(['top','bottom'])
  if(pools.knit.length && canLayer(c) && (pools.base.length||!pools.top.length)){
    const layered=assemble(['base','bottom','knit'])
    for(const l of layered)looks.push({...l,score:l.score+(c.temp<13?17:7)})
  }
  if (pools.dress.length) looks.push(...assemble(['dress']))
  // If a protective layer is available in the rain, a request for a
  // different layer must not suppress it.
  if(groups.length&&c.wet&&looks.some(l=>!l.missing.length&&l.pieces.some(p=>p.shell&&p.category==='outer'))){
    const protectedLook=l=>l.pieces.some(p=>p.shell&&p.category==='outer')
    looks.sort((a,b)=>Number(protectedLook(b))-Number(protectedLook(a))||compare(a,b))
  }else looks.sort(compare)
  const best=looks[0]
  // Varier d’abord la base, sans échanger un imperméable contre un manteau en daim.
  const options=[], bases=new Set(), alternates=[]
  for (const look of looks) {
    if (look.missing.length!==best.missing.length || look.coverage.size<best.coverage.size) continue
    if (groups.length&&hits(look)<hits(best))continue
    if (look.score<best.score-(dressed(c)?16:22)) continue
    if (c.wet && best.pieces.some(p=>p.shell && p.category==='outer') &&
        !look.pieces.some(p=>p.shell && p.category==='outer')) continue
    const key=JSON.stringify(look.pieces.filter(p=>['top','bottom','knit','dress'].includes(p.category)).map(p=>p.id))
    if (bases.has(key)) alternates.push(look)
    else { bases.add(key); options.push(look) }
  }
  // Prefer a visibly different second idea to a different reference in the
  // same colour. Only reorder candidates already qualified above.
  if(context.offerChoices&&options.length>2){
    const distance=(look,prior)=>look.pieces.reduce((score,p)=>{
      if(!['top','bottom','knit','dress'].includes(p.category))return score
      const q=prior.pieces.find(x=>x.category===p.category)
      if(q?.id===p.id)return score
      return score+1+Number(!q||q.hue!==p.hue)*2+Number(!!p.pattern!==!!q?.pattern)+
        Number(q?.base!==p.base||q?.neck!==p.neck)
    },0)
    for(let i=1;i<Math.min(6,options.length);i++){
      let bestIdx=i,weight=-Infinity
      for(let j=i;j<options.length;j++){
        const next=options[j]
        let spread=Infinity
        for(let k=0;k<i;k++)spread=Math.min(spread,distance(next,options[k]))
        const merit=spread*3+(next.score-best.score)*.45
        if(merit>weight){bestIdx=j;weight=merit}
      }
      if(bestIdx!==i)options.splice(i,0,...options.splice(bestIdx,1))
    }
  }
  options.push(...alternates)
  function missingFor(look){
    const result=[...look.missing]
    if(c.wet&&!look.pieces.some(p=>(p.category==='outer'&&p.shell)||umbrella.test(p.name)))result.push('Parapluie')
    return result
  }
  if(Array.isArray(context.candidates)){
    const existing=new Set()
    for(const set of options){
      if(context.candidates.length>=18)break
      // Indoor alternatives must still have a complete base, bottom and shoes.
      // Only the in-app adviser can display the missing layer on the chosen look.
      if(set.missing.length&&!(context.indoorOptions&&context.candidateNeeds instanceof Map&&
        set.missing.length===1&&set.missing[0]===labels.outer))continue
      const ids=set.pieces.map(p=>p.id)
      const key=JSON.stringify([...ids].sort())
      if(ids.length&&!existing.has(key)){
        existing.add(key);context.candidates.push(ids)
        context.candidateNeeds?.set(ids,missingFor(set))
      }
    }
  }
  const variant=Number.isSafeInteger(context.variant) ? Math.max(0,context.variant) : 0
  const chosen=options[variant%options.length] || best
  const missing=missingFor(chosen)
  return {ids:chosen.pieces.map(p=>p.id),reason:explain(chosen,c),missing,
    ...(context.offerChoices?{choices:options.length}:{} )}
}

export function eventStyle(title){
 const text=signals(String(title||'').slice(0,380)).yes;
 return match(styles,text)||match(calendarCues,text)||'';
}
const calendarCues=rules({
 chic:'wedding|reception|dinner|anniversary|banquet|vernissage|robes? de soiree|remise de diplomes|opera|black tie',
 bureau:'board|conseil d administration|visio|team|comite|seminaire|prospect|investisseurs?|dejeuner d affaires|interview|workshop|salon professionnel|pitch',
 sport:'pilates|badminton|football|padel|marathon|workout|ski|crossfit|natation|escalade',
 casual:'barbecue|bbq|vacances|pique nique|picnic|tourisme|vacation|week end|sortie famille'
});
