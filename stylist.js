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
  top: 'chemises?|chemisiers?|t ?shirts?|tee ?shirts?|tees?|polos?|debardeurs?|tops?|pulls?|sweats?(?:hirts?)?|hoodies?|maillots?|maille|polaires?|cardigans?|gilets?|blouses?|marinieres?|shirts?|jumpers?|sweaters?|half zip|quarter zip|col roule'
})
const hues = rules({
  'bleu marine': '(?:bleue? )?marine|navy(?: blue)?', 'bleu ciel': 'bleue? (?:ciel|clair)|light blue',
  'écru': 'ecrue?s?|creme|ivoire|ivory|cream', 'blanc': 'blancs?|blanches?|white',
  'noir': 'noire?s?|black', 'gris': 'grise?s?|anthracite|gr[ea]y', 'beige': 'beiges?|sable|sand',
  'camel': 'camel', 'marron': 'marrons?|brune?s?|brown|chocolat|cognac', 'kaki': 'kaki|khaki|olive',
  'bordeaux': 'bordeaux|burgundy', 'bleu': 'bleue?s?|blue|indigo|denim|turquoise',
  'vert': 'vertes?|verts?|green', 'rouge': 'rouges?|red', 'rose': 'roses?|pink',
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
const labels = { top: 'Haut', bottom: 'Bas', outer: 'Veste', shoes: 'Chaussures', accessory: 'Accessoire', dress: 'Robe' }
const kinds = rules({
  chemise: 'chemises?|shirts?', pull: 'pulls?|sweaters?|jumpers?', tshirt: 't ?shirts?|tee ?shirts?|tees?',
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

export function infer(text) {
  const {yes} = signals(text)
  const result = {}
  // Un nom de vêtement en tête prime sur une suggestion d’association en fin de note.
  const subject = yes.split(/\b(?:sur|par dessus|sous|a porter avec)\b/)[0]
  const first = types.map(([cat,re]) => [cat,subject.search(re)]).filter(([,i]) => i>=0).sort((a,b) => a[1]-b[1])
  if (first.length) result.category = first[0][0]
  const color = match(hues,yes)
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
  const tags=all(kinds,text)
  return tags.filter(t=>t!=='chemise' || !tags.includes('tshirt') || /\bchemises?\b/.test(text))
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
export function weeklyLimit(item,limit) {
  const name=clean(item.name), category=item.category || infer(name).category
  if (category==='top' && /\b(chemises?|chemisettes?|chemisiers?|chemisieres?|blouses?|t ?shirts?|tee ?shirts?|tees?|shirts?)\b/.test(name)
      && !/\b(sweat ?shirts?|sweats?|pulls?|hoodies?|surchemises?)\b/.test(name)) return 1
  if (category==='bottom' && !/\b(shorts?|bermudas?|jupes?|skirts?)\b/.test(name)) return trouserLimit(limit)
  return Infinity
}

// A single ID is counted once per calendar day. Future journal entries reserve
// their slots, but opening or correcting the target date never counts it twice.
function usage(history,when,weekday) {
  const weekStart = when-((weekday+6)%7)*86400000
  const worn=new Map(), weekly=new Map(), days=new Map()
  for (const row of Array.isArray(history) ? history : []) {
    const stamp=dateValue(row?.date)
    if (!Number.isFinite(stamp) || stamp===when || !Array.isArray(row.ids) ||
        stamp<when-28*86400000 || stamp>=weekStart+7*86400000) continue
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
  return {weekly,worn}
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
  const moodStyle = match(styles,wish.yes)
  const style = moodStyle || primaryEvent || (weekend ? 'casual' : 'bureau')
  const known = Number.isFinite(ctx.temp)
  const temp = known ? ctx.temp : {summer:23,spring:16,autumn:13,winter:6}[season]
  const wet = ctx.rain===true
  const low = Number.isFinite(ctx.min) ? Math.min(temp,ctx.min) : temp
  const {weekly,worn}=usage(ctx.history,when,weekday)
  return {season,weekend,weekday,style,known,temp,low,wet,worn,weekly,limit:trouserLimit(ctx.trouserLimit),wish,primaryEvent,moodStyle,day:when/86400000,
    wants:tagsIn(wish.yes), bans:tagsIn(wish.no),
    colors:colorTerms(wish.yes), noColors:colorTerms(wish.no)}
}

function profile(item, ctx) {
  const notes = signals(item.notes)
  const name = clean(item.name)
  const words = name+' '+notes.yes
  const category = Object.hasOwn(labels,item.category) ? item.category : infer(name).category
  if (!category || item.available===false || item.archived===true) return
  if ((ctx.weekly.get(item.id)||0)>=weeklyLimit(item,ctx.limit)) return
  const constraints=readRules(item.wearRules)
  if (constraints.some(rule=>matchingRule(rule,ctx))) return
  const prefs = all(seasons,notes.yes)
  const excluded = all(seasons,notes.no)
  const marked = match(styles,notes.yes)
  const disliked = all(styles,notes.no)
  const {season,wet,style,temp} = ctx
  if (excluded.includes(season) || disliked.includes(style) || (wet && rainWords.test(notes.no))) return
  if (/\b(indisponible|au sale|a laver|a reparer|donne|vendu|renvoye|trop petit|trop grand)\b/.test(notes.yes) ||
      /\b(?:ne (?:le |la |les )?porte plus|ne (?:le |la |les )?mets plus|ne plus porter|a ne pas porter$)\b/.test(clean(item.notes))) return
  const only = /\b(uniquement|seulement|exclusivement|que (?:l|en|pour|au))\b/.test(notes.yes)
  if (only && ((prefs.length && !prefs.includes(season)) || (marked && marked!==style))) return
  const hue = match(hues,clean(item.color)) || match(hues,name) || match(hues,notes.yes)
  const tags = tagsIn(name)
  const brand = clean(item.brand)
  const blue = hue?.startsWith('bleu')
  if (ctx.bans.some(k=>tags.includes(k)) || (hue && (ctx.noColors.includes(hue) || blue && ctx.noColors.includes('bleu'))) ||
      hasWords(ctx.wish.no,brand) || hasWords(ctx.wish.no,name)) return
  const isSport = athletic.test(name), isSmart = tailored.test(name)
  const level = formal[marked || match(styles,clean(item.style))] ??
    (isSport ? 0 : isSmart ? 3 : /\b(chemise|polo|chinos?|mocassins?|bottines?|trench|manteau|robe)\b/.test(name) ? 2 : 1)
  const seasonsHere = prefs.length ? prefs : Array.isArray(item.seasons) ? item.seasons : []
  const weight = heavy.test(notes.yes) && !heavy.test(notes.no) ? 3 : light.test(notes.yes) ? 0 :
    heavy.test(name) || winterGear.test(name) ? 3 : light.test(name) || /\b(short|bermuda|sandales?|tongs?)\b/.test(name) ? 0 :
    /\b(pull|sweat|hoodie|maille|bottes?|bottines?|jean|boots?|cardigan)\b/.test(name) ? 2 : 1
  const shell = waterproof.test(words) && !waterproof.test(notes.no)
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
    if (winterGear.test(name) && temp>12 || sunGear.test(name) && (wet || temp<12)) return
    if (wet && umbrella.test(name)) score+=22
    if (temp<=7 && winterGear.test(name)) score+=9
    if (temp>=23 && sunGear.test(name) && style==='casual') score+=5
    if (sunGear.test(name) && formal[style]>=2 && !covers.length) return
  }
  score-=(ctx.worn.get(item.id)||0)*({top:10,bottom:7,dress:9,outer:2,shoes:4,accessory:2}[category])
  if (constraints.some(r=>r.kind==='less')) score-=5
  const avoid=constraints.filter(r=>r.kind==='pair').map(r=>r.value)
  return {id:item.id, category, hue, name, level, score, covers, weight, shell, isSport, isSmart, avoid,
    pattern:/\b(imprime|fleurs|raye|carreaux|motif|multicolore)\b/.test(words)}
}

function compatible(piece,others) {
  return !others.some(other=>piece.avoid.includes(other.id)||other.avoid.includes(piece.id))
}
export function replacements(items,context,kept) {
  const c=dayContext(context)
  const others=items.filter(i=>kept.includes(i.id)).map(i=>({id:i.id,avoid:readRules(i.wearRules).filter(r=>r.kind==='pair').map(r=>r.value)}))
  return items.map(i=>({item:i,piece:profile(i,c)})).filter(x=>x.piece && compatible(x.piece,others))
    .sort((a,b)=>b.piece.score-a.piece.score || a.item.id.localeCompare(b.item.id)).map(x=>x.item)
}

function pair(a,b) {
  let score=0
  if ((a.isSport && b.isSmart) || (b.isSport && a.isSmart)) score-=20
  if (a.pattern && b.pattern) score-=5
  if (!a.hue || !b.hue) return score
  if (a.hue===b.hue) return score+(b.category==='shoes' ? 2 : 0.4)
  if (!neutral.has(a.hue) && !neutral.has(b.hue)) score-=4
  if (b.category==='bottom' && (dark.has(a.hue) && pale.has(b.hue) || dark.has(b.hue) && pale.has(a.hue))) score+=3
  if (['camel','beige','écru'].includes(a.hue) && b.hue==='bleu marine' ||
      ['camel','beige','écru'].includes(b.hue) && a.hue==='bleu marine') score+=1.5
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
    (coverage.size-look.coverage.size)*18 + look.pieces.reduce((total,p)=>total+pair(p,piece),0)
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
  if (c.wet) {
    if (coat?.shell) return intro+' La veste protège de la pluie.'
    if (pieces.some(p=>umbrella.test(p.name))) return intro+' Garde le parapluie à portée de main.'
    return intro+' Pense à prendre un parapluie.'
  }
  if (c.known && c.temp<=10) {
    const weather='À '+Math.round(c.temp)+' °C, '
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

export function suggest(items,context={}) {
  context=context ?? {}
  const c=dayContext(context)
  const pools=Object.fromEntries(Object.keys(labels).map(k=>[k,[]]))
  const seen=new Set()
  for (const item of Array.isArray(items)?items:[]) {
    if (typeof item?.id!=='string' || !item.id.trim() || seen.has(item.id)) continue
    const piece=profile(item,c)
    if (!piece) continue
    seen.add(piece.id)
    piece.score+=tie(piece.id,c.day)*0.35
    if (Array.isArray(context.keep) && context.keep.includes(item.id)) piece.score+=5
    pools[piece.category].push(piece)
  }
  const rank=(a,b)=>(b.score+b.covers.length*18)-(a.score+a.covers.length*18) || a.id.localeCompare(b.id)
  for (const key of Object.keys(pools)) pools[key]=pools[key].sort(rank).slice(0,12)
  const asked=key=>pools[key].some(p=>p.covers.some(k=>!k.startsWith('color:')))
  const shellNeeded=c.temp<14
  const outer=shellNeeded || asked('outer') || (c.temp<18 && pools.outer.some(p=>p.weight<3)) ||
    (c.wet && pools.outer.some(p=>p.shell && (c.temp<22 || p.weight<=1)))
  if (c.temp>=22 && !asked('outer')) pools.outer=pools.outer.filter(p=>p.weight<=1)
  const extras=pools.accessory.length>0 &&
    (asked('accessory') || pools.accessory[0].score>=-3)
  const categories=[...(outer?['outer']:[]),'shoes',...(extras?['accessory']:[])]
  const start={pieces:[],coverage:new Set(),score:0,missing:[]}
  function assemble(base) {
    let looks=[start]
    for (const key of [...base,...categories]) {
      looks=looks.flatMap(look=>{
        const choices=pools[key].filter(piece=>compatible(piece,look.pieces))
        if (choices.length) return choices.map(piece=>extend(look,piece))
        return key==='accessory' ? [look] : [{...look,missing:[...look.missing,labels[key]],score:look.score-1000}]
      })
        .sort((a,b)=>b.score-a.score).slice(0,64)
    }
    return looks
  }
  const looks=assemble(['top','bottom'])
  if (pools.dress.length) looks.push(...assemble(['dress']))
  looks.sort((a,b)=>b.score-a.score)
  const best=looks[0]
  // Varier d’abord la base, sans échanger un imperméable contre un manteau en daim.
  const options=[], bases=new Set(), alternates=[]
  for (const look of looks) {
    if (look.missing.length!==best.missing.length || look.coverage.size<best.coverage.size) continue
    if (look.score<best.score-22) continue
    if (c.wet && best.pieces.some(p=>p.shell && p.category==='outer') &&
        !look.pieces.some(p=>p.shell && p.category==='outer')) continue
    const key=JSON.stringify(look.pieces.filter(p=>['top','bottom','dress'].includes(p.category)).map(p=>p.id))
    if (bases.has(key)) alternates.push(look)
    else { bases.add(key); options.push(look) }
  }
  options.push(...alternates)
  const variant=Number.isSafeInteger(context.variant) ? Math.max(0,context.variant) : 0
  const chosen=options[variant%options.length] || best
  const missing=[...chosen.missing]
  if (c.wet && !chosen.pieces.some(p=>(p.category==='outer' && p.shell) || umbrella.test(p.name))) missing.push('Parapluie')
  return {ids:chosen.pieces.map(p=>p.id),reason:explain(chosen,c),missing}
}
