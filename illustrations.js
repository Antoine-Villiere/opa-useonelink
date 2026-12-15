// OPA! — silhouettes de face. Le texte de la fiche ne sert qu'au choix
// du patron et de la teinte, et ne devient jamais du balisage.
let serial = 0
const plain = s => String(s || '').slice(0, 160).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const ink = '#18202a', white = '#ffffff', navy = '#23334d', ivory = '#eee7d8'
const hues = [
  [/anthracite|charbon/,'#46494d'], [/noir|black/,'#282a2e'],
  [/marine|navy|bleu (fonce|nuit)/,navy], [/indigo|denim|bleu brut/,'#35506c'],
  [/bleu (clair|ciel)|azur/,'#acc8db'], [/bleu|blue|cobalt/,'#4269a9'],
  [/taupe|grege/,'#a79b89'], [/camel|caramel|cognac/,'#ae7040'],
  [/chocolat|brun|marron|brown|cafe/,'#714b38'], [/ecru|ivoire|creme|blanc casse/,ivory],
  [/blanc|white/,'#f6f5f0'], [/beige|sable|tan|lin naturel/,'#ccba98'],
  [/gris clair|argent/,'#bebfbe'], [/gris|grey|gray/,'#8a8e93'],
  [/bordeaux|bourgogne|prune|burgundy/,'#763548'], [/rouge|red/,'#b63c36'],
  [/rose|pink/,'#d9a0a5'], [/lilas|lavande/,'#b9a8ce'], [/violet|mauve/,'#805785'],
  [/rouille|brique|terracotta/,'#b76b4f'], [/orange/,'#d47537'], [/jaune|moutarde|dore/,'#dbad49'],
  [/kaki|olive/,'#787956'], [/sauge|menthe/,'#a9b9a5'], [/turquoise|canard/,'#378084'],
  [/vert|green|foret/,'#32644d']
]
const tint = (s, fallback) => hues.find(([r]) => r.test(s))?.[1] || fallback
const mix = (a, b, k) => '#' + [1,3,5].map(i => {
  const v = c => parseInt(c.slice(i,i+2), 16)
  return Math.round(v(a)*(1-k) + v(b)*k).toString(16).padStart(2,'0')
}).join('')
const tone = (c,k) => mix(c, k < 0 ? '#080f19' : white, Math.abs(k))
const fill = (d, c, opacity=1) => `<path d="${d}" fill="${c}"${opacity<1?` opacity="${opacity}"`:''}/>`
const line = (d,c=ink,w=1,o=.38,dash='') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"${dash?` stroke-dasharray="${dash}"`:''}/>`
const stitch = (d,c=white,o=.62) => line(d,c,.68,o,'1.2 1.6')
const part = (d,c) => fill(d,c)+line(d,'#080e18',.8,.27)
const oval = (x,y,a,b,c,o=1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" opacity="${o}"/>`
const both = s => s+`<g transform="translate(200 0) scale(-1 1)">${s}</g>`
const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('')
function button(x,y,r,c) {
  return oval(x+.45,y+.95,r+.35,r,ink,.35)+oval(x,y,r,r,c)+oval(x,y,r*.73,r*.72,ink,.24)
    + oval(x,y+.17,r*.62,r*.63,c)+oval(x-.31*r,y-.41*r,.34*r,.17*r,white,.5)
    + oval(x-.21*r,y,.13*r,.13*r,ink,.78)+oval(x+.21*r,y,.13*r,.13*r,ink,.78)
}
function fabrics() {
  const key='opag'+(++serial)+'x'
  let defs='', index=0
  const id = () => key+(++index)
  const gradient = (stops, vertical=false) => {
    const name=id()
    defs+=`<linearGradient id="${name}" x1="0%" y1="0%" x2="${vertical?'0%':'100%'}" y2="${vertical?'100%':'0%'}">`+
      stops.map(([p,c])=>`<stop offset="${p}%" stop-color="${c}"/>`).join('')+'</linearGradient>'
    return `url(#${name})`
  }
  function cloth(c,mode='body'){
    const ramp={
      body:[[0,-.31],[6,-.15],[15,.05],[24,-.02],[37,.06],[57,.01],[70,-.04],[82,.04],[93,-.1],[100,-.33]],
      tube:[[0,-.28],[10,-.1],[23,.03],[41,.11],[59,.035],[75,-.035],[94,-.21],[100,-.36]],
      edge:[[0,.13],[18,.02],[60,-.05],[100,-.25]],
      leather:[[0,-.04],[19,.05],[35,.15],[55,.01],[78,-.11],[100,-.35]],
      collar:[[0,-.38],[13,-.14],[34,.06],[47,.13],[70,.01],[87,-.12],[100,-.3]]
    }[mode]
    return gradient(ramp.map(([p,k])=>[p,tone(c,k)]),mode==='edge'||mode==='leather')
  }
  function weave(w,angle=0){
    const name=id()
    defs+=`<pattern id="${name}" patternUnits="userSpaceOnUse" width="${w}" height="12" patternTransform="rotate(${angle})">`
      +line('M.4 0v12','#000',w*.27,.19)+line(`M${w*.52} 0v12`,white,w*.26,.14)+'</pattern>'
    return `url(#${name})`
  }
  return {cloth,weave,gradient,svg:(box,s)=>`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${box}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>${s}</svg>`}
}

function knit(f,c,dual,zip,striped,name){
  const a=dual?ivory:c, b=dual?navy:c
  const rib=f.weave(2.1), knit=f.weave(1.4), slant=f.weave(2.1,8)
  const arms='M47 34Q36 36 32 47Q18 85 13 117L11 121L12 124Q4 156 8 171L5 177L34 183Q43 172 45 150L53 112L64 66Z'
  const cuffs='M7 175Q21 180 35 180L31 198Q20 199 4 193Z'
  const body='M80 22L48 34Q50 53 45 76Q48 108 43 142L45 147L43 151Q40 166 46 177L46 186Q100 193 154 186L154 177Q159 167 157 155L155 149L157 146Q152 105 155 76Q150 53 152 34L120 22Q100 33 80 22Z'
  const hem='M46 181Q100 188 154 181L153 199Q103 206 47 199Z'
  const top='M80 22L48 34Q50 53 45 76L45.5 84Q99 87 154.5 84L155 76Q150 53 152 34L120 22Q100 33 80 22Z'
  const bands=repeat(striped?6:0,i=>fill(`M46 ${67+18*i}q54 3 108 0v5q-54 3-108 0Z`,navy))
  const sleeve=part(arms,f.cloth(b,'tube'))+
    (dual?fill('M47 34Q36 36 32 47Q25 65 22 76L55 84L64 66Z',f.cloth(a,'tube'))+line('M22 76L53 84',ink,.8,.36):'')+
    fill(arms,knit,.55)+fill('M46 71L32 130L21 142L32 136L24 173L38 150L52 96Z',ink,.13)+
    fill('M12 124L35 116Q17 119 14 117L29 113L14 114ZM7 162Q13 167 27 167L8 169Z',ink,.15)+
    line('M9 157Q13 137 24 131M16 113L29 67',white,1.3,.16)+part(cuffs,f.cloth(b,'tube'))+fill(cuffs,slant)+line('M7 178Q23 183 34 183',ink,.9,.36)
  const face=part(body,f.cloth(b))+(dual?fill(top,f.cloth(a))+line('M46 84Q100 87 154 84',ink,.85,.52):'')+
    bands+fill(body,knit,.49)+both(line('M49 37Q50 59 45 76',ink,1,.26)+line('M51 38Q52 58 47 74',white,.9,.34)+
    fill('M45 78Q55 93 61 101Q54 96 48 88L54 133L46 159L45 149L54 144L44 145L47 111Z',ink,.12)+
    fill('M45 156L68 128Q58 147 45 156ZM47 170Q50 164 79 159L64 165Q58 166 47 170Z',ink,.14))+
    fill('M75 177Q131 171 149 156Q145 174 75 177Z',ink,.12)+part(hem,f.cloth(b))+fill(hem,rib)+
    line('M47 184Q100 191 153 184',ink,1,.25)
  const high=/col (roule|montant|haut|cheminee)|turtle.?neck|mock.?neck/.test(name)
  const buttoned=/trois boutons|3 boutons|col polo|col boutonne/.test(name)
  const neck=high&&!zip?
    part('M77 5Q100 1 123 5L125 30Q100 40 75 30Z',f.cloth(a,'collar'))+
    fill('M77 5Q100 1 123 5L125 30Q100 40 75 30Z',rib)+line('M77 7Q100 13 123 7',ink,.85,.45):
    buttoned?
    part('M76 22Q100 12 124 22L100 45Z',tone(a,-.4))+
    part('M95 29H105V71H95Z',f.cloth(a))+repeat(3,i=>button(100,37+i*13,2.5,tone(a,-.27)))+
    both(part('M78 20L97 29L85 46L69 29Z',f.cloth(a,'collar'))):zip?
    part('M77 28L75 8Q100 0 125 8L123 28Q100 37 77 28Z',f.cloth(tone(a,-.44)))+
    fill('M78 11Q100 4 122 11L113 20H87Z',ink,.48)+
    both(part('M75 8Q82 17 98 16V37Q85 34 77 28Z',f.cloth(a,'collar'))+fill('M75 8Q82 17 98 16V37Q85 34 77 28Z',rib))+
    line('M100 16V75',tone(a,-.24),6.7,1)+line('M100 16V74',ink,3.2,.87)+
    line('M100 17V74','#c8cacf',2.5,.85,'1.2 1')+
    part('M97.7 16h4.6v6h-4.6Z','#cac6b8')+part('M99 20h2l1.4 9h-4.8Z','#dddcd4')+line('M100 24v3',ink,1.2,.72):
    part('M77 23Q98 12 123 23Q118 47 100 46Q82 46 77 23Z',tone(a,-.43))+
    line('M77 23Q82 45 100 44Q118 45 123 23',tone(a,-.18),7,1)+line('M77 23Q82 45 100 44Q118 45 123 23',a,5,.95,'1.2 .5')
  return f.svg(zip||high?'0 1 200 206':'0 14 200 194',both(sleeve)+face+neck)
}

function jacket(f,c,tailored,short,tee,lines){
  const base=f.cloth(c), shade=f.cloth(c,'tube'), collar=f.cloth(c,'edge')
  const back=tailored?'M78 18Q98 10 122 18L100 107Z':'M78 19Q100 11 122 19L100 48Z'
  const arm=short?'M42 31Q32 34 28 41L5 84L37 98L53 74Z':
    'M44 30Q34 35 29 49Q19 83 19 108L16 117L17 123L6 184L36 189L49 128L56 76Z'
  const front=short?'M79 18L43 30Q45 55 40 84Q44 114 40 181Q95 186 160 181Q156 126 160 84Q155 55 157 30L121 18Q98 28 79 18Z':
    'M79 18L43 30Q46 58 40 82Q44 123 38 173Q37 183 51 186L69 193Q100 200 131 193L149 186Q163 183 162 173Q156 123 160 82Q154 58 157 30L121 18Q98 28 79 18Z'
  const pin=lines?f.weave(3.4):null
  const armDetail=short?line('M7 80L38 94',ink,.85,.22)+stitch('M9 78L38 92',white):
    (tailored?repeat(3,i=>button(13+i*1.05,177-i*5,1.82,tone(c,-.35))):
    part('M7 181L35 185L33 198L5 194Z',collar)+button(28,191,2.3,'#e3dfd7'))+
    fill('M17 117L37 112L18 121L36 123L17 124ZM12 148L31 133L14 144Z',ink,.16)
  const sleeve=both(part(arm,shade)+(pin?fill(arm,pin,.46):'')+armDetail+
    fill('M42 37Q34 71 30 92L38 83L43 54Z',ink,.11))
  const folds=both(line('M43 33Q49 47 40 83',ink,.95,.27)+
    fill('M40 83Q59 102 66 131L46 95L43 138Z',ink,.11)+
    fill('M41 168L59 128L47 169Z',ink,.075)+line('M50 120L57 99',white,1,.31))
  const teeTop=part(front,base)+folds+fill('M73 21Q99 4 127 21Q119 47 100 45Q81 47 73 21Z',tone(c,-.26))+
    line('M76 20Q83 43 100 42Q117 43 124 20',tone(c,-.19),7,1)+
    line('M76 20Q83 43 100 42Q117 43 124 20',c,5.4,1)+
    line('M40 176Q98 180 160 176',ink,.9,.23)+stitch('M40 174Q98 178 160 174',ink,.17)+
    fill('M51 161Q111 165 147 146Q121 168 51 161Z',ink,.07)
  if(tee) return f.svg('0 11 200 178',sleeve+teeTop)
  const shirt=part(front,base)+(pin?fill(front,pin,.52):'')+folds+
    line(`M95 33V${short?182:196}M105 33V${short?182:196}`,ink,.8,.19)+
    line(`M102 35V${short?182:196}`,white,2,.35)+
    repeat(short?6:7,i=>button(100,45+i*22,2.32,'#f6f4ea'))+
    part('M118 63H146V89L132 96L118 89Z',pin?c:base)+stitch('M120 67H144V88L132 94L120 88Z',ink,.3)+
    line('M118 69H146',ink,.7,.25)+part('M78 19Q77 10 81 10Q100 5 119 10Q123 11 122 19L100 37Z',tone(c,-.26))+
    both(fill('M78 15L98 34L85 50L66 25Z',ink,.2)+part('M79 11L98 33L85 45L67 22Z',collar)+stitch('M69 23L85 43L96 33',white,.7))
  if(!tailored)return f.svg(short?'0 4 200 184':'1 3 198 200',sleeve+shirt)
  const panel='M83 17L41 30Q45 54 40 83L46 114L38 192Q82 197 91 187L107 160L105 108Z'
  const woven=f.weave(1.8,-28)
  const lapel='M81 12L65 25L73 33L56 35L103 109L90 44Z'
  const coat=part(panel,base)+fill(panel,woven,.45)+line('M72 76Q65 121 63 182',ink,.9,.28)+
    fill('M46 115Q59 113 77 97L46 122Z',ink,.12)+part('M49 133L83 136L82 147L47 143Z',collar)+
    line('M50 134L82 137',white,.75,.35)+fill('M56 36L105 116L97 92Z',ink,.3)+part(lapel,collar)+
    stitch('M79 15L67 25L77 34L59 37L102 106',white,.4)
  return f.svg('1 6 198 194',sleeve+part(back,tone(c,-.47))+fill('M79 18L100 109L121 18Z',f.cloth(tone(c,-.38)))+
    `<g transform="translate(200 0) scale(-1 1)">${coat}</g>`+coat+
    part('M124 73L149 69L149 74L124 78Z',collar)+line('M101 110L104 159',ink,1.2,.47)+
    button(99,114,3.7,tone(c,-.31))+button(99,140,3.7,tone(c,-.31)))
}

function bottoms(f,c,denim,short,skirt){
  const belt=part('M43 8Q100 12 157 8L158 23Q100 28 42 23Z',f.cloth(c,'edge'))
    +both(part('M61 7L67 8L66 26L60 25Z',f.cloth(c,'tube'))+stitch('M62 8L61 24',white,.56))
    +line('M95 10V24',ink,.9,.5)+button(102,17,3.45,denim?'#bc9673':tone(c,-.45))
  const pants=short?'M44 17L34 128L92 131L100 77L108 131L166 128L156 17Z':
    'M44 17Q36 51 37 86L39 134L38 144L40 149L40 155L43 258L89 260L93 155L92 148L94 140L100 81L106 140L108 148L107 155L111 260L157 258L160 155L160 149L162 144L161 134L163 86Q164 51 156 17Z'
  const side=short?'M44 17L34 128L92 131L100 77L100 17Z':
    'M44 17Q36 51 37 86L39 134L38 144L40 149L40 155L43 258L89 260L93 155L92 148L94 140L100 81L100 17Z'
  const skirtPath='M44 17L12 201Q100 215 188 201L156 17Z'
  const stitchTint=denim?'#ddac72':tone(c,-.35)
  const twill=f.weave(1.55,35)
  if(skirt){
    const pleat='M43 19L25 203L53 206L63 19Z'
    return f.svg('8 2 184 212',part(skirtPath,f.cloth(c))+
      both(repeat(2,i=>`<g transform="translate(${28*i} 0) skewX(${-2*i})">${fill(pleat,f.cloth(c,'tube'),.88)}</g>`))
      +line('M14 196Q100 210 186 196',ink,1,.25)+fill(skirtPath,twill,.24)+belt)
  }
  const cuff=short?'M35 122L92 125':'M43 251L89 253'
  const slit=denim?'M42 47Q64 47 76 24':'M42 60L63 23'
  const wash=denim?fill('M54 48Q47 78 56 137L74 133Q86 103 83 70Z','#cddcee',.075):''
  const light=denim?line('M46 48Q68 49 78 24',stitchTint,1,.6)+
    oval(47,44,1.6,1.6,'#b28e6c')+oval(73,28,1.6,1.6,'#b28e6c'):
    line(short?'M64 54L60 123':'M65 52L65 118L66 165L65 253',ink,1,.2)+
    line(short?'M65 55L61 122':'M66 53L66 119L67 165L66 252',white,1,.35)
  const lower=short?'':fill('M39 136L71 140L40 130ZM39 145L61 147L40 150ZM43 211L68 220L43 217ZM92 145L73 158L93 154Z',ink,.12)+
    line('M42 143L69 142M90 148L77 158M56 240L72 235',white,.92,.23)+
    line('M41 57L41 108L42 139L47 253',ink,.9,.21)+
    line('M98 86L89 149L86 256',stitchTint,.87,.57)
  const fly='M97 25L97 76M112 25V58Q112 69 98 69'
  const leg=fill(side,f.cloth(c,'tube'))+wash+lower+light+
    fill('M46 56L95 67L77 61ZM40 71L81 78L52 70ZM95 82L67 98L89 81L71 86L96 71Z',ink,.12)+
    line('M51 64L88 69M61 79L81 82',white,1,.28)+line(slit,ink,2.1,.37)+stitch(slit,stitchTint,.97)+
    line(cuff,ink,1.15,.28)+stitch(cuff,stitchTint,.94)
  return f.svg(short?'29 2 142 134':'31 2 138 264',both(leg)+fill(pants,twill,.34)+line(pants,ink,.95,.42)+
    (denim?line('M53 41V32H66M53 35H65',stitchTint,.85,.79):'')+
    line('M96 25L96 77',ink,2,.34)+line(fly,ink,1,.22)+stitch(fly,stitchTint,.95)+belt)
}

function shoes(f,c,loafer,boot){
  const rubber=loafer?'#332c28':'#eae7df', base=f.cloth(c,'leather'), upper=f.cloth(c,'edge')
  const outline='M11 86Q27 76 51 74Q73 64 106 34Q110 32 122 42Q150 55 172 38L180 34Q192 44 191 64L192 84Q158 94 102 96Q25 109 11 86Z'
  const sole='M6 85Q24 98 85 91L192 78L194 90Q194 97 188 98Q105 109 39 108Q4 107 6 85Z'
  const lace='M63 71Q86 56 109 33L122 40L88 76Z'
  const classic=part(outline,base)+
    part('M10 87Q11 80 51 74L58 70Q73 72 83 79L88 93Q30 101 10 87Z',f.cloth(c,'collar'))+
    stitch('M55 74Q78 76 79 91',tone(c,-.45),.84)+
    part('M125 51Q151 63 178 38L172 52Q157 64 132 63Z',tone(c,-.14))+
    part('M169 48L181 36Q194 48 191 79L167 83Q180 56 169 48Z',upper)+
    stitch('M172 48Q181 55 170 81',tone(c,-.44))+
    fill('M92 76L123 56L153 66L126 78Z',tone(c,-.18))+
    line('M95 76L125 59M105 78L127 64',white,1.2,.56)+
    part(lace,upper)+stitch('M86 73L119 41',tone(c,-.32),.82)+
    repeat(6,i=>{
      const x=83+6*i,y=67-4.6*i
      return oval(x,y,2.7,2.5,tone(c,-.42))+line(`M${x} ${y}l-13 -2.6`,ink,4.2,.3)+
        line(`M${x} ${y-.7}l-13 -2.6`,'#f5f1e9',2.8,.99)
    })+part(sole,f.cloth(rubber,'edge'))+
    line('M9 90Q22 104 89 95L191 82',white,1,.6)+stitch('M12 94Q26 105 90 98L190 85',ink,.39)+
    line('M24 105Q50 111 134 102L189 96',ink,1.6,.39,'1 2.5')
  const shaft=boot?'M114 59L111 7Q146 10 174 4L174 57Z':''
  const formal=part('M7 89Q53 98 101 88L190 74V94L146 98L145 92Q121 92 97 98Q27 111 7 96Z',f.cloth(rubber,'edge'))+
    line('M147 94L187 90',white,.9,.33)+
    part('M7 88Q12 76 56 72Q77 67 104 44L119 49Q161 62 183 41Q194 50 190 78L127 85Q93 96 34 96Q19 95 7 88Z',base)+
    fill('M117 48Q158 50 184 40Q173 60 138 57Z',tone(c,-.58))+
    (boot?part(shaft,base)+part('M123 21L160 19L153 55L131 57Z',tone(c,-.31))+line('M122 19Q137 10 162 16',ink,1,.48):
    part('M17 83Q34 75 57 72L98 44L108 44L112 62L75 83Q41 87 17 83Z',upper)+
    stitch('M21 82Q45 78 57 74L96 48M75 84L106 66',tone(c,.42))+
    part('M67 66L79 58Q106 61 104 77L94 82Q88 67 67 66Z',base)+line('M81 64l13 5',ink,2,.8))+
    line('M13 90Q26 98 84 93Q156 83 188 79','#d6ad80',.75,.65)
  return f.svg(boot?'1 0 198 108':loafer?'1 33 198 76':'1 26 198 88',loafer?formal:classic)
}

function accessory(f,c,cap){
  const base=f.cloth(c), face=f.cloth(c,'leather')
  if(cap){
    const crown='M20 98Q17 69 31 45Q51 13 99 12Q147 12 169 45Q182 65 180 98Q104 85 20 98Z'
    const visor='M28 92Q98 75 172 92Q183 100 194 126Q193 143 159 136Q100 120 41 136Q7 143 6 126Q17 100 28 92Z'
    return f.svg('1 2 198 142',part(crown,base)+fill(crown,f.weave(1.2,26),.5)+
      both(line('M97 13Q51 31 51 92M86 15Q35 31 30 92',ink,1.3,.47)+
        stitch('M95 13Q48 31 49 92M99 13Q54 31 53 92',tone(c,.42),.65)+
        oval(66,34,3.7,3.4,tone(c,.21))+oval(66,34,2.1,2,ink)+oval(36,55,1.9,3,ink,.75))+
      line('M99 13V84',ink,1.15,.43)+stitch('M101 13V84M97 13V84',tone(c,.28))+
      oval(99,11,8,4,tone(c,-.26))+oval(99,10,6.5,2.9,tone(c,.17))+
      part(visor,face)+line('M7 127Q12 139 41 132Q100 116 159 132Q188 139 193 127',ink,1.36,.49)+
      repeat(5,i=>line(`M${11+i*3} ${123-5*i}Q20 ${134-5*i} 43 ${127-5*i}Q100 ${112-5*i} 157 ${127-5*i}Q180 ${134-5*i} ${189-i*3} ${123-5*i}`,tone(c,-.45),.8,.62)))
  }
  return f.svg('6 2 188 195',
    line('M58 74Q59 10 100 10Q141 10 142 74',tone(c,-.22),10,1)+line('M58 74Q59 10 100 10Q141 10 142 74',c,6,1)+
    part('M25 64Q100 75 175 64L188 185Q100 196 12 185Z',face)+
    part('M33 65Q98 70 167 65L173 180Q103 189 27 180Z',base)+
    both(part('M53 62H64V90L59 97L53 90Z',tone(c,-.33))+button(58,84,2.7,'#c9ac73')+stitch('M34 70L31 177',tone(c,.34)))+
    part('M42 69Q100 73 158 69L148 111L100 124L52 111Z',face)+part('M91 111H109V125H91Z','#b79d68')+
    line('M96 117H104','#fcf1cf',2.6,.84))
}

function dress(f,c){
  const shape='M77 11L57 17L30 57L48 70L59 56L70 92Q38 160 27 231Q100 250 173 231Q162 160 130 92L141 56L152 70L170 57L143 17L123 11L100 54Z'
  return f.svg('21 4 158 243',part(shape,f.cloth(c))+
    both(fill('M70 94L35 229L61 238L82 96Z',f.cloth(c,'tube'),.83)+
    fill('M91 97L75 239L90 240Z',ink,.15)+line('M57 20L63 48L74 79',ink,1,.23)+
    line('M77 11L100 54',ink,1.5,.5)+line('M32 54L49 66',ink,.76,.3))+
    part('M70 87Q98 92 130 87V98Q100 102 70 98Z',f.cloth(c,'edge'))+
    line('M28 226Q100 245 172 226',ink,.84,.3)+stitch('M28 228Q100 247 172 228',white,.53))
}

export function garment(item={},slot){
  const n=plain(item?.name), color=plain(item?.color), cat=item?.category
  const f=fabrics()
  const dye=def=>tint(color,tint(n,def))
  if(cat==='shoes'||/mocassin|loafer|derb|basket|chaussure|bottine|sneaker|tennis/.test(n)){
    const boot=/bott|chelsea/.test(n), formal=boot||/mocassin|loafer|derb|richelieu|oxford/.test(n)
    return shoes(f,dye(formal?'#684633':'#f4f3ef'),formal,boot)
  }
  if(cat==='accessory'||/casquette|chapeau|\bsac\b|bonnet/.test(n)){
    const cap=/casquette|chapeau|bonnet|\bcap\b/.test(n)
    return details(f,dye(cap?navy:/lunette|chaussette|montre|bonnet/.test(n)?'#302f31':'#7d543b'),n)
  }
  if(cat==='dress'||/\brobe\b/.test(n))return dress(f,dye('#8e5e54'))
  if(cat==='bottom'||(!cat&&/jean|pantalon|chino|short|jupe|bermuda/.test(n))){
    const denim=/jean|denim/.test(n)
    return bottoms(f,dye(denim?'#426284':'#cdba99'),denim,/short|bermuda/.test(n),/jupe/.test(n))
  }
  const striped=/raye|rayure|mariniere/.test(n)
  if(slot==='knit'||(!slot&&cat!=='outer' && /pull|demi.?zip|half.?zip|quarter.?zip|maille|tricot|sweat|laine|merinos?|gilet|mariniere/.test(n))){
    const dual=/bicolore/.test(n+' '+color)||(/marine|bleu/.test(n+' '+color)&&/ecru|ivoire|blanc|creme/.test(n+' '+color))
    return knit(f,dye(striped?ivory:navy),dual,/zip|camionneur/.test(n),striped&&!dual,n)
  }
  const tailored=cat==='outer'||/veste|blazer|costume|manteau|parka|blouson/.test(n)
  const tee=!tailored&&(/\b(?:t|tee)[ -]?shirts?\b/.test(n)||!/chemise|polo|blouse|chemisier/.test(n))
  const short=tee||(!tailored&&/courte|polo/.test(n))
  return jacket(f,dye(tailored?navy:'#f1f0eb'),tailored,short,tee,striped)
}

function details(f,c,n) {
  const cloth=f.cloth(c), leather=f.cloth(c,'leather'), rib=f.weave(2.6)
  const metal=f.gradient([[0,'#65676d'],[24,'#f7f5ea'],[40,'#a6a59c'],[63,'#dedace'],[94,'#898784'],[100,'#d4d1cb']])
  if(/chaussette|sock/.test(n)){
    const tube='M78 10H138L136 133Q141 150 126 161L65 205Q47 219 35 200Q26 182 45 168L79 136Z'
    const sock=part(tube,cloth)+fill(tube,rib,.4)+part('M78 8H138V36H78Z',cloth)+fill('M78 8H138V36H78Z',rib)+
      fill('M135 119Q141 151 127 160L115 168Q101 137 135 119M50 164Q71 165 76 197Q47 222 34 199Q26 181 50 164',ink,.18)+
      line('M80 16H137M80 25H137',white,3,.28)
    return f.svg('7 1 185 220',`<g transform="translate(-17 0)">${sock}</g><g transform="translate(43 3)">${sock}</g>`)
  }
  if(/lunette|sunglass/.test(n)){
    const glass=f.gradient([[0,'#171d22'],[85,'#42525e'],[100,'#58666d']],true)
    const frame='M10 36Q7 19 32 17Q79 14 89 28Q95 43 80 68Q68 82 34 75Q15 71 10 36Z'
    return f.svg('1 6 198 80',line('M13 29L99 15L187 28',tone(c,-.26),4,1)+line('M85 32Q100 26 115 32',c,6,1)+
      both(fill(frame,glass)+line(frame,c,6,1)+line('M24 38Q26 25 42 25L73 29',white,1,.33)+
      fill('M29 23L51 23L25 65L18 56Z',white,.1)+part('M4 19H17V33H4Z',c)+oval(10,25,3,1.3,metal)))
  }
  if(/bonnet|beanie/.test(n)){
    const top='M21 130Q15 10 100 10Q185 10 179 130Z', cuff='M16 119Q100 123 184 119V164Q100 172 16 164Z'
    return f.svg('8 1 184 176',part(top,cloth)+fill(top,rib)+both(line('M70 19L81 64',ink,1.9,.28))+
      part(cuff,cloth)+fill(cuff,rib)+part('M137 126H158V144H137Z',tone(c,-.38)))
  }
  if(/montre|watch/.test(n)){
    return f.svg('37 0 126 244',part('M77 5H123L130 130L123 239H77L70 130Z',leather)+
      both(stitch('M80 7L76 112L80 236'))+part('M152 116H161V128H152Z',metal)+oval(100,122,56,56,metal)+oval(100,122,49,49,tone(c,-.5))+
      repeat(12,i=>`<g transform="rotate(${i*30} 100 122)">${line('M100 79V86',ivory,1.9,.96)}</g>`)+
      line('M78 108L100 122L128 103',ivory,3,1)+line('M100 122L117 158','#c7956e',1.15,1)+oval(100,122,3.7,3.7,metal))
  }
  if(/ceinture|belt/.test(n)){
    return f.svg('2 34 196 127',oval(100,81,93,42,tone(c,-.49))+oval(100,86,83,26,'#0c1520',.6)+
      part('M7 81Q49 141 192 81V121Q119 186 7 118Z',leather)+stitch('M10 90Q62 141 190 87M11 116Q100 169 190 120',tone(c,.45))+
      part('M37 102L89 109L93 149L39 140Z',metal)+part('M42 109L84 115L86 142L44 135Z',c)+line('M61 126L88 129',metal,4,1)+
      repeat(3,i=>oval(109+i*17,131-2*i,2,2,ink,.7)))
  }
  if(/cravate|tie\b/.test(n)){
    return f.svg('52 0 96 236',part('M92 34H108L141 202L100 232L59 202Z',cloth)+fill('M92 34H108L141 202L100 232L59 202Z',f.weave(2.1,46),.55)+part('M68 6Q100 11 132 6L112 50H88Z',leather))
  }
  if(/foulard|echarpe|scarf/.test(n)){
    const half='M30 34L91 45L86 206L21 202Z'
    return f.svg('13 4 174 226',both(part(half,cloth)+fill(half,rib,.55)+repeat(12,i=>line(`M${24+i*5.3} 202l-3 18`,c,3,.94)))+
      part('M26 40Q102 -17 174 40Q179 117 106 119Q34 117 26 40Z',leather)+oval(100,41,64,22,tone(c,-.58))+
      line('M37 68Q100 123 164 67M45 87Q102 128 156 87',tone(c,-.18),2,.62))
  }
  return accessory(f,c,/casquette|chapeau|\bcap\b/.test(n))
}
