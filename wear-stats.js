import {day,shift,seasons,demo,esc as e} from './local.js?opa=252d064261e95c1b';

const seasonKeys=['winter','spring','summer','autumn'];
const shortDate=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
const longDate=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric'});
function lastDate(date,today){
 if(date===today)return 'Aujourd’hui';
 if(date===shift(today,-1))return 'Hier';
 return (date.slice(0,4)===today.slice(0,4)?shortDate:longDate).format(new Date(date+'T12:00:00'));
}
const plural=(n,word)=>`${n} ${word}${n>1?'s':''}`;
const percent=(n,total)=>n&&n<total?Math.min(99,Math.max(1,Math.round(n/total*100))):n?100:0;

// One recorded outfit per local calendar day. Only expand the pairs of the
// selected garment. A long history should never require a matrix of all pairs.
export function wearReport(items,history,today=day(),focusId){
 const byId=new Map(items.map(item=>[item.id,{item,count:0,last:'',together:0}]));
 const dates=new Set(),since=shift(today,-29);
 const seasonCounts={spring:0,summer:0,autumn:0,winter:0};
 let recent=0,recentWears=0;
 for(const record of history){
  const {date,worn,ids}=record||{};
  // Missing worn is the original journal format, before previews were saved.
  if((worn!==true&&worn!==undefined)||!Array.isArray(ids)||!ids.length||
     typeof date!=='string'||date>today||dates.has(date)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||shift(date,0)!==date)continue;
  dates.add(date);
  if(date>=since)recent++;
  const pieces=new Set(ids);
  const included=focusId!==undefined&&pieces.has(focusId);
  if(included){
   if(date>=since)recentWears++;
   const month=Number(date.slice(5,7));
   seasonCounts[seasonKeys[Math.floor(month%12/3)]]++;
  }
  for(const id of pieces){
   const entry=byId.get(id);
   if(!entry)continue; // Historical days still count after an item leaves the wardrobe.
   entry.count++;
   if(entry.last<date)entry.last=date;
   if(included&&id!==focusId)entry.together++;
  }
 }
 const rows=[...byId.values()];
 const compare=(a,b)=>b.count-a.count||(b.last>a.last?1:b.last<a.last?-1:0);
 const worn=rows.filter(x=>x.count).sort(compare);
 const partners=rows.filter(x=>x.together).sort((a,b)=>b.together-a.together||compare(a,b)).slice(0,3);
 return {worn,unused:rows.filter(x=>!x.count),days:dates.size,dates,recent,focus:byId.get(focusId),seasonCounts,recentWears,partners};
}

function row(entry,today,pic,linked=true){
 const {item,last,count,together}=entry;
 const title=e(item.name),extra=e([item.color,item.brand].filter(Boolean).join(' · '));
 const total=linked?count:together;
 const content=`${pic?`<span class="smallArt" aria-hidden="true">${pic(item)}</span>`:''}
  <span class="wear-name"><strong>${title}</strong>${extra?`<small>${extra}</small>`:''}</span>
  <span class="wear-number">${total} fois${linked&&last?`<small>${lastDate(last,today)}</small>`:''}</span>`;
 return linked?`<button type="button" data-a="edit" data-id="${e(item.id)}" class="wear-row">${content}</button>`:
  `<div class="wear-row">${content}</div>`;
}
function more(entries,title,today){
 if(!entries.length)return '';
 return `<details class="wear-more"><summary>${title} <span>${entries.length}</span></summary>${entries.map(x=>row(x,today)).join('')}</details>`;
}
export function wearDashboard(items,history,pic,today=day()){
 const {days,worn,unused,recent,dates}=wearReport(items,history,today);
 const demoNote=items===demo?'<small class="wear-demo">Dressing d’exemple</small>':'';
 if(!days)return `<div class="wear-empty">${demoNote}<strong>Ton journal commence ici</strong>
  <p>Confirme une tenue pour découvrir les pièces que tu portes le plus.</p>
  <button class="quiet" type="button" data-a="today">Voir ma tenue du jour</button></div>`;
 const share=percent(worn.length,items.length);
 const timeline=Array.from({length:30},(_,i)=>`<i${dates.has(shift(today,i-29))?' class="active"':''}></i>`).join('');
 return `<section class="wear-dashboard" aria-label="Statistiques du dressing">${demoNote}
  <div class="wear-overview">
   <div class="wear-ring" style="--used:${share}%"><strong>${share} %</strong></div>
   <div class="wear-count"><strong>${plural(worn.length,'pièce')} sur ${items.length}</strong>
    <span>${worn.length>1?'portées':'portée'} dans ${plural(days,'tenue')}</span></div>
   <div class="wear-recent"><span>30 derniers jours</span><strong>${plural(recent,'tenue')}</strong></div>
   <div class="wear-days" aria-hidden="true">${timeline}</div>
  </div>
  ${worn.length?`<h2>Les plus portées</h2>
   <div class="wear-ranking">${worn.slice(0,3).map(x=>row(x,today,pic)).join('')}
   ${more(worn.slice(3),'Voir la suite',today)}</div>`:''}
  ${more(unused,'Pas encore portées',today)}
 </section>`;
}
export function wearPiece(item,items,history,pic,today=day()){
 const {focus,days,recentWears,seasonCounts,partners}=wearReport(items,history,today,item.id);
 if(!focus?.count)return '<div class="wear-none">Aucune tenue confirmée avec cette pièce</div>';
 const max=Math.max(...Object.values(seasonCounts));
 const bars=Object.entries(seasonCounts).map(([key,n])=>
  `<div><strong>${n}</strong><i aria-hidden="true" style="--value:${n/max*100}%"></i>${seasons[key]}</div>`).join('');
 return `<details class="wear-piece">
  <summary><strong>Portée ${focus.count} fois</strong><span>${lastDate(focus.last,today)}</span></summary>
  <div class="wear-frequency">
   <div><strong>${recentWears} fois</strong>en 30 jours</div>
   <div><strong>${percent(focus.count,days)} %</strong>des tenues portées</div>
  </div>
  <div class="wear-seasons" role="group" aria-label="Nombre de fois par saison">${bars}</div>
  ${partners.length?`<div class="wear-partners"><strong>Portée avec</strong>${partners.map(x=>row(x,today,pic,false)).join('')}</div>`:''}
 </details>`;
}

