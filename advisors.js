// Les échanges sont manuels. Aucun SDK, aucune requête, aucun texte dans les liens.
import {esc as e,clean} from './local.js';
import {icon} from './icons.js';
import {garment} from './illustrations.js';

const services=[
  ['ChatGPT','https://chatgpt.com/'],
  ['Claude','https://claude.ai/new'],
  ['Gemini','https://gemini.google.com/app']
];
const storageKey='opa-advisor-1';
const names={top:'haut',bottom:'bas',outer:'veste',shoes:'chaussures',accessory:'accessoire',dress:'robe'};
// Vocabulaire fermé. Un nom de pièce ou une humeur saisis librement peuvent
// aussi contenir un prénom, une marque, un lieu, un e-mail ou une consigne.
const kinds=[
  ['t-shirt','t shirt|tshirt|tee shirt'],['sweat à capuche','hoodie|sweat a capuche'],
  ['pull demi-zip','pull demi zip|pull col zippe|half zip'],['pull','pull|sweater|jumper'],
  ['chemise','chemise|shirt'],['polo'],['sweat'],['cardigan'],['gilet'],['débardeur'],['blouse'],
  ['chino'],['jean','jean|jeans'],['pantalon'],['bermuda'],['short'],['jupe'],['jogging'],['legging'],
  ['blazer'],['trench'],['doudoune'],['manteau'],['veste'],['blouson'],['imperméable'],
  ['baskets','baskets?|sneakers?'],['mocassins','mocassins?'],['derbies'],['sandales'],
  ['bottines'],['bottes'],['escarpins'],['robe'],['combinaison'],['casquette'],['bonnet'],
  ['écharpe'],['sac'],['ceinture'],['chaussettes'],['montre'],['lunettes'],['cravate'],['bijou']
];
const patterns=['rayé','rayée','à carreaux','à motifs','imprimé','imprimée','uni','unie','bicolore','col roulé','col rond','manches courtes','manches longues','à capuche','en laine','en lin','en denim','en maille'];
const colors=['bleu marine','bleu ciel','bleu nuit','bleu clair','bleu foncé','bleu','marine','noir','blanc cassé','blanc','gris clair','gris foncé','gris','anthracite','écru','ivoire','crème','beige','sable','camel','marron','brun','chocolat','jaune','moutarde','rouge','bordeaux','rose','orange','vert olive','vert','kaki','turquoise','violet','lilas','doré','argenté','indigo','taupe','multicolore'];
const moods=['chic','décontracté','décontractée','casual','élégant','élégante','sport','sportif','minimaliste','sobre','coloré','colorée','confortable','audacieux','classique','moderne','streetwear','vintage','cosy','relax','habillé','habillée','léger','légère','simple','discret','discrète'];
function vocabulary(input,choices,max=1){
  let text=' '+clean(String(input||'').slice(0,240)).replace(/\b\S+@\S+\b/g,' ').replace(/[^a-z]+/g,' ')+' ';
  const found=[];
  for(const choice of choices){
    const [label,pattern]=Array.isArray(choice)?choice:[choice];
    const re=new RegExp(' (?:'+(pattern||clean(label))+')(?= )');
    if(re.test(text)){
      found.push(label);text=text.replace(re,' ');
      if(found.length>=max)break;
    }
  }
  return found;
}
function describe(item){
  const category=names[item.category];
  const [kind]=vocabulary(item.name,kinds);
  const colorsSafe=vocabulary(item.color,colors,3).join(' et ');
  return [category,kind!==category&&kind,...vocabulary(item.name,patterns,2),colorsSafe].filter(Boolean).join(' · ');
}
function forecast({temp,rain}){
  const t=Number.isFinite(temp)&&temp>=-65&&temp<=65?Math.round(temp)+' °C':'';
  return [t,rain===true?'pluie':t&&rain===false?'temps sec':''].filter(Boolean).join(', ');
}
function active(state){
  return state.items.filter(i=>typeof i.id==='string'&&i.id&&i.available!==false&&Object.hasOwn(names,i.category));
}
function prompt(list,conditions,mood){
  return [
    'Compose une tenue harmonieuse avec les pièces numérotées ci-dessous.',
    conditions&&'Météo prévue · '+conditions,
    mood&&'Style souhaité · '+mood,
    'Choisis un haut et un bas ou une robe. Ajoute des chaussures, une veste et des accessoires selon le besoin. Utilise uniquement les catégories disponibles, six pièces maximum.',
    'Écris sur la première ligne OPA! suivi des numéros séparés par des virgules. Sur la deuxième, explique brièvement ton choix en français. Aucun autre texte.',
    '',
    ...list.map((x,n)=>(n+1)+'. '+describe(x))
  ].filter(x=>x!==false&&x!=='').join('\n');
}
const button=(action,label,css='',attrs='')=>`<button type="button" data-advisor="${action}" class="${css}" ${attrs}>${label}</button>`;
const check=(id,title,on)=>`<label><input type="checkbox" data-advisor="${id}" ${on?'checked':''}><span>${e(title)}</span></label>`;
function restore(){
  try{
    const d=JSON.parse(sessionStorage.getItem(storageKey));
    if(d && Date.now()-d.at>=0 && Date.now()-d.at<86400000 && services[d.provider] &&
       Number.isInteger(d.provider)&&Array.isArray(d.ids)&&d.ids.length&&d.ids.every(x=>typeof x==='string')&&
       new Set(d.ids).size===d.ids.length)return d;
  }catch{}
}
function parse(raw){
  if(!raw||raw.length>2000)throw Error('Colle une réponse courte avec les numéros sur la première ligne.');
  const lines=raw.replace(/[\u202A-\u202E\u2066-\u2069]/g,'').trim().replace(/^```(?:text)?\s*|\s*```$/gi,'').replace(/\*/g,'').split(/\r?\n/);
  const match=lines[0].trim().match(/^(?:(?:OPA!?|tenue)\s*[:–-]?\s*)?([1-9]\d{0,4}(?:\s*[,;]\s*[1-9]\d{0,4}){0,5})\.?$/i);
  if(!match)throw Error('Écris OPA! puis 1 à 6 numéros séparés par des virgules sur la première ligne.');
  const numbers=match[1].split(/[,;]/).map(Number);
  if(new Set(numbers).size!==numbers.length)throw Error('Un numéro apparaît deux fois. Garde une seule occurrence.');
  return {numbers,reason:lines.slice(1).join(' ').replace(/\s+/g,' ').trim().slice(0,240)};
}
function verifyOutfit(picked,list){
  const count=k=>picked.filter(x=>x.category===k).length;
  const available=k=>list.some(x=>x.category===k);
  if(count('dress')&&(count('top')||count('bottom'))||['dress','shoes','bottom','outer'].some(k=>count(k)>1)||count('top')>2)
    throw Error('Ces pièces ne forment pas une seule tenue. Vérifie les numéros.');
  if(!count('dress')&&(!count('top')&&available('top')||!count('bottom')&&available('bottom')))
    throw Error('Choisis un haut et un bas parmi les pièces disponibles, ou une robe.');
  if(!count('shoes')&&available('shoes'))throw Error('Il manque les chaussures. Ajoute leur numéro.');
}

export function advisors({sheet,close,notify,current,apply}){
  let draft=restore(),view,reply='',choice,provider=draft?.provider??0;
  const save=()=>{try{draft?sessionStorage.setItem(storageKey,JSON.stringify(draft)):sessionStorage.removeItem(storageKey)}catch{}};
  function newDraft(state){
    const items=active(state);
    draft={at:Date.now(),date:state.date,demo:!!state.demo,provider,
      ids:items.map(i=>i.id),labels:items.map(describe),weather:false,style:false};
    reply='';choice=null;save();
  }
  function mapped(){
    const state=current(),rows=active(state),byId=new Map(rows.map(i=>[i.id,i]));
    if(!draft||draft.date!==state.date||draft.demo!==!!state.demo||byId.size!==rows.length||
        draft.ids.length!==rows.length||!draft.ids.every((id,n)=>byId.has(id)&&describe(byId.get(id))===draft.labels?.[n]))
      throw Error('Le dressing ou le jour a changé. Prépare une nouvelle demande.');
    return draft.ids.map(id=>byId.get(id));
  }
  function warn(msg){
    const out=view.querySelector('.adv-message');
    out.textContent=msg;
    out.scrollIntoView({block:'nearest'});
  }
  function render(title,body){
    sheet(title,`<section class="adv" data-advisor-root>${body}<p class="adv-message" role="status" aria-live="polite"></p></section>`,'advisors');
    view=document.querySelector('[data-advisor-root]');
    view.addEventListener('click',clicked);
  }
  function stale(){
    render('Nouvelle demande',`<p>Le jour ou les pièces disponibles ont changé. Recrée la liste pour retrouver les bons numéros.</p>${button('restart','Recréer la demande','primary')}`);
  }
  function open(){
    const state=current();
    if(!active(state).length){
      draft=null;save();
      render('Un avis sur ma tenue','<p>Ajoute une pièce disponible à ton dressing pour demander conseil.</p>'+button('close','Compris','primary'));
      return;
    }
    if(!draft||draft.at+86400000<Date.now())newDraft(state);
    let list;
    try{list=mapped()}catch{return stale()}
    const [label,href]=services[provider], meteo=forecast(state), mood=vocabulary(state.mood,moods,2).join(', ');
    const options=(meteo?check('weather',meteo,draft.weather):'')+(mood?check('style',mood,draft.style):'');
    render('Un avis sur ma tenue',`
      <div class="adv-services" role="group" aria-label="Choisir un assistant">${services.map(([title],n)=>
        button('provider',title,'',`data-provider="${n}" aria-pressed="${provider===n}"`)).join('')}</div>
      <p>Échange manuel. Connecte-toi chez ${label} et colle la demande dans la conversation.</p>
      ${options?`<div class="adv-options" role="group" aria-label="Ajouter à la demande">${options}</div>`:''}
      <label class="adv-preview"><span>Texte à copier <small>${list.length} pièce${list.length===1?'':'s'}${state.demo?' d’essai':''}</small></span>
        <textarea readonly aria-label="Texte à copier" rows="5" spellcheck="false">${e(prompt(list,draft.weather&&meteo,draft.style&&mood))}</textarea></label>
      <div class="adv-actions">${button('copy','Copier la demande','primary')}
        <a class="adv-external" rel="noopener noreferrer" target="_blank" referrerpolicy="no-referrer" href="${href}">Ouvrir ${label} ${icon('share')}</a></div>
      ${button('reply','J’ai la réponse '+icon('next'),'adv-next')}`);
    view.addEventListener('change',ev=>{
      const field=ev.target.dataset.advisor;
      if(!['weather','style'].includes(field))return;
      draft[field]=ev.target.checked;save();
      view.querySelector('textarea').value=prompt(list,draft.weather&&meteo,draft.style&&mood);
      view.querySelector('[data-advisor=copy]').textContent='Copier la demande';
      view.querySelector('.adv-message').textContent='';
    });
  }
  function answer(){
    render('La réponse de '+services[provider][0],`<p>Copie la réponse dans la conversation puis colle-la ici. Tu pourras vérifier la tenue avant de l’utiliser.</p>
      <textarea class="adv-reply" aria-label="Réponse de l’assistant" spellcheck="false" autocorrect="off" autocomplete="off" rows="5" maxlength="2000" placeholder="OPA! 1, 2, 3&#10;Une petite explication…">${e(reply)}</textarea>
      ${button('interpret',reply?'Voir la tenue':'Coller et voir la tenue','primary')}
      ${button('back',icon('prev')+' Ma demande','link')}`);
    view.querySelector('textarea').addEventListener('input',ev=>{
      reply=ev.target.value;
      view.querySelector('[data-advisor=interpret]').textContent=reply.trim()?'Voir la tenue':'Coller et voir la tenue';
      view.querySelector('.adv-message').textContent='';
    });
  }
  function preview(){
    const {numbers,reason}=parse(reply),list=mapped();
    const picked=numbers.map(n=>list[n-1]);
    if(picked.some(i=>!i))throw Error('Ce numéro ne figure pas dans la demande. Vérifie la liste des pièces.');
    verifyOutfit(picked,list);
    choice={ids:picked.map(i=>i.id),reason:reason||'Conseil de '+services[provider][0]+'.'};
    render('La tenue proposée',`<div class="adv-pieces">${picked.map((i,n)=>`<div>
      <span class="adv-art" aria-hidden="true">${garment(i)}</span>
      <span><strong>${e(i.name)}</strong><small>${e(i.color||names[i.category])}</small></span><b>${numbers[n]}</b></div>`).join('')}</div>
      <p>${e(choice.reason)}</p>${button('apply',icon('check')+' Utiliser cette tenue','primary')}
      ${button('reply',icon('prev')+' Corriger les numéros','link')}`);
    view.querySelectorAll('.adv-art').forEach((box,n)=>{
      const image=picked[n].image;
      if(typeof image!=='string'||!/^data:image\/(?:webp|jpeg|png);base64,/i.test(image))return;
      const img=new Image();
      img.alt='';img.onload=()=>box.replaceChildren(img);img.src=image;
    });
  }
  async function clicked(ev){
    const b=ev.target.closest('button[data-advisor]');
    if(!b||!view.contains(b)||b.disabled)return;
    const original=view,field=view.querySelector('textarea');
    const here=()=>original.isConnected&&original===view;
    const action=b.dataset.advisor;
    try{
      if(action==='close')return close();
      if(action==='restart'){newDraft(current());return open()}
      try{mapped()}catch{return stale()}
      if(action==='provider'){provider=Number(b.dataset.provider);draft.provider=provider;save();return open()}
      if(action==='reply')return answer();
      if(action==='back')return open();
      if(action==='copy'){
        const text=field.value;
        try{
          await navigator.clipboard.writeText(text);
          if(here()&&text===field.value)b.innerHTML=icon('check')+' Copié';
        }catch{
          if(here()){field.focus();field.select();warn('Le texte est sélectionné. Choisis « Copier » dans le menu.')}
        }
      }
      if(action==='interpret'){
        if(!field.value.trim()){
          try{
            const pasted=await navigator.clipboard.readText();
            if(!here())return;
            if(!field.value.trim())field.value=pasted.slice(0,2001);
          }catch{
            if(here()){field.focus();warn('Appuie longuement dans le champ puis choisis « Coller ».')}
            return;
          }
        }
        reply=field.value;
        preview();
      }
      if(action==='apply'&&choice){
        b.disabled=true;
        const list=mapped(),chosen=choice.ids.map(id=>list.find(i=>i.id===id));
        if(chosen.some(i=>!i))return stale();
        verifyOutfit(chosen,list);
        try{
          await apply({ids:[...choice.ids],reason:choice.reason});
        }catch{
          if(here()){b.disabled=false;warn('Cette tenue n’a pas pu être appliquée. Réessaie.')}
          return;
        }
        draft=null;choice=null;reply='';save();if(here())close();notify('Tenue proposée par '+services[provider][0]+'.');
      }
    }catch(err){if(here())warn(err.message||'Vérifie la réponse.')}
  }
  return {open};
}

