import {icon} from './icons.js'
import {garment} from './illustrations.js'
import {esc as e,day,shift} from './local.js'

const button=(action,html,cls='',key='',title='',pressed=null)=>
  `<button type="button" class="${cls}" data-circle="${action}" data-key="${e(String(key))}"${title?` aria-label="${e(title)}"`:''}${pressed==null?'':` aria-pressed="${!!pressed}"`}>${html}</button>`
const round=(action,shape,text,key='')=>button(action,icon(shape),'circle',key,text)
const primary=(action,text,shape='')=>button(action,(shape?icon(shape):'')+e(text),'primary')
const heart=on=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M12 21 3.8 12.7C-2 6.8 5.7-.2 12 6.3 18.3-.2 26 6.8 20.2 12.7Z"/></svg>`
const qty=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString('fr-FR'):'–'
const dateText=v=>v===day()?'Aujourd’hui':v===shift(day(),-1)?'Hier':v===shift(day(),1)?'Demain':new Date(v+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',...(v?.slice(0,4)!==day().slice(0,4)?{year:'numeric'}:{})})
const text=v=>typeof v==='string'?v.trim():''
const waiting=()=>'<div class="cr-wait" role="status"><span></span>Un instant…</div>'
const face=p=>`<span class="cr-face" aria-hidden="true">${e(Array.from(text(p.name)||text(p.handle))[0]?.toUpperCase()||'@')}</span>`
const who=(p,when='')=>button('profile',face(p)+`<span class="cr-name"><strong>${e(text(p.name)||'@'+p.handle)}</strong>${p.name||when?`<small>${e([p.name?'@'+p.handle:'',when].filter(Boolean).join(' · '))}</small>`:''}</span>`,'cr-who',p.handle,`Profil de @${p.handle}`)
const intro=(title,desc,cta='')=>`<div class="cr-empty"><div class="cr-duo" aria-hidden="true"><span>${icon('me')}</span><span>${icon('me')}</span></div><h2>${e(title)}</h2><p>${e(desc)}</p>${cta}</div>`
const count=(p,key,label)=>{
  const value=`<strong>${qty(p[key])}</strong><small>${label}${p[key]===1?'':'s'}</small>`
  return p.mine?button(key,value+icon('next'),'cr-stat'):`<div class="cr-stat">${value}</div>`
}
const follow=p=>button(p.followed?'unfollow':'follow',p.followed?icon('check')+'Suivi':'Suivre','cr-follow',p.handle,p.followed?`Ne plus suivre @${p.handle}`:`Suivre @${p.handle}`,p.followed)
const pieceList=items=>`<div class="cr-pieces">${items.map(i=>`<div class="cr-line"><span class="smallArt">${garment(i)}</span><span>${e(i.name)}<small>${e([i.brand,i.color].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</div>`
const collage=(items,max=6)=>{
  const arr=items.slice(0,max)
  return `<span class="cr-grid cr-n${arr.length}" aria-hidden="true">${arr.map(i=>`<span>${garment(i)}</span>`).join('')}</span>`
}
function postCard(p){
  const len=p.items.length, summary=`${len} pièce${len>1?'s':''}`
  return `<article class="cr-post" aria-label="Tenue de ${e(p.handle)}">
    <div class="cr-line">${who(p,dateText(p.date))}${p.mine?round('hide','dots','Options de la publication',p.id):''}</div>
    ${button('detail',collage(p.items)+`<span class="cr-total">${summary} ${icon('next')}</span>`,'cr-collage',p.id,'Détail de la tenue · '+summary)}
    <div class="cr-line cr-actions">${p.mine?`<span>${heart(false)}${qty(p.likes)} j’aime</span><span>${icon('bookmark')}${qty(p.saves)} enregistré${p.saves===1?'':'s'}</span>`:
      button('like',heart(p.liked)+qty(p.likes),'cr-like',p.id,p.liked?'Retirer mon j’aime':'J’aime',p.liked)
      +button('save',icon('bookmark',p.saved)+(p.saved?'Enregistrée':'Enregistrer'),'cr-save',p.id,p.saved?'Retirer des enregistrements':'Enregistrer',p.saved)}</div>
    </article>`
}
function profileFields(p){
  return `<div class="cr-fields">
    <label>Pseudo<input id="cr-handle" autocomplete="off" maxlength="31" autocapitalize="none" autocorrect="off" spellcheck="false" value="${e(p?.handle||'')}" placeholder="Ton pseudo"></label>
    <label>Nom affiché <span class="muted">(facultatif)</span><input id="cr-name" maxlength="50" autocomplete="off" value="${e(p?.name||'')}" placeholder="Ton prénom"></label>
    <p>Ton pseudo et ton nom seront visibles par les membres d’OPA!. Chacun pourra s’abonner. Seules les tenues que tu publies seront partagées.</p>
    ${primary('join',p?'Enregistrer':'Activer mon profil public') }${p?button('leave','Désactiver mon profil','danger'):''}
  </div>`
}
function cleanDraft(look){
  if(look?.demo||!look?.items?.length||look.items.length>12||!/^\d{4}-\d\d-\d\d$/.test(look.date))return null
  const items=look.items.map(({name,brand,color,category})=>({
    name:text(name).slice(0,130),brand:text(brand).slice(0,100),color:text(color).slice(0,80),
    category:['top','bottom','shoes','outer','dress','accessory'].includes(category)?category:null
  }))
  return items.every(i=>i.name&&i.category)?{date:look.date,items}:null
}
const message=err=>{
  if(navigator.onLine===false)return 'Connecte-toi à Internet pour accéder à tes amis.'
  const s=String(err?.message||'')
  if(/pseudo|handle|unique|23505/i.test(s))return 'Ce pseudo est indisponible. Choisis-en un autre.'
  if(/jwt|session|connecter|authentifi/i.test(s))return 'Reconnecte-toi pour accéder à ton profil.'
  if(/introuvable|invisible|inaccessible|not found/i.test(s))return 'Cet élément n’est plus disponible.'
  if(/existe|publiée|partagée/i.test(s))return 'Tu as déjà publié une tenue pour cette date.'
  return 'Impossible de terminer. Réessaie dans un instant.'
}

// Les profils et les tenues des amis restent en mémoire, jamais dans le dressing local.
export function circle(deps){
  const {rpc,signedIn,accountView,sheet,notify,active}=deps
  const root=()=>document.getElementById('cr-view')
  const modal=()=>document.querySelector('#sheet [data-cr-dialog]')
  let version=0, lookup=0, timer, busy=false, state=null, page='feed', posts=[], people=[], profile=null
  let displayed=10, more=false, offset=0
  let draft=null, shareAfterJoin=false, previous='feed', lastQuery=''
  const view=(html)=>{const r=root();if(r&&active())r.innerHTML=html}
  const show=(title,body)=>sheet(title,`<div class="cr-modal" data-cr-dialog>${body}</div>`,'circle')
  const hide=()=>{if(modal())deps.close()}
  const reset=()=>{
    ++version;++lookup;clearTimeout(timer);displayed=10;offset=0;more=false;busy=false;state=null;people=[];posts=[];profile=null;page='feed';previous='feed';lastQuery='';draft=null;shareAfterJoin=false
  }
  const head=(title,back=false)=>`<div class="heading cr-head">${back?round('back','prev','Retour'):''}<h1>${e(title)}</h1><div>${page==='search'?'':back?round('search','search','Trouver un ami'):button('search',icon('search')+'Trouver un ami','cr-locate')}${round('refresh','repeat','Actualiser')}</div></div>`
  const plainHead='<div class="heading"><h1>Amis</h1></div>'
  // Un profil sans pseudo n’a encore aucun lien. Sans session, le total est inconnu.
  const unlinked=connected=>{
    const n=connected?0:null, who={mine:true,followers:n,following:n}
    return '<div class="cr-profile cr-start"><div class="cr-stats">'+count(who,'followers','Abonné')+count(who,'following','Abonnement')+'</div></div>'
  }
  const disconnected=()=>unlinked(false)+intro('Les tenues de tes amis','Connecte-toi pour voir tes abonnés et retrouver tes amis par leur pseudo.',primary('connect','Me connecter','me'))
  const setup=()=>unlinked(true)+intro('Retrouve tes amis','Choisis ton pseudo pour suivre tes amis et leur montrer tes tenues. Ton dressing reste privé.',primary('edit','Choisir mon pseudo','me'))
  const stats=p=>`<section class="cr-profile"><div class="cr-line">${who(p)}${p.mine?round('edit','edit','Modifier mon profil'):follow(p)}</div><div class="cr-stats">${count(p,'followers','Abonné')}${count(p,'following','Abonnement')}</div></section>`
  const alert=msg=>`<div class="cr-empty" role="alert"><p>${e(msg)}</p>${primary('refresh','Réessayer','repeat')}</div>`
  const peoplePage=()=>['search','followers','following'].includes(page)
  const batch=()=>page==='search'?30:peoplePage()?100:50
  const nextButton=()=>button('more','Voir la suite'+icon('next'),'link cr-more')
  function prep(){
    displayed=10
    offset=peoplePage()?people.length:posts.length
    more=offset===batch()
  }
  async function next(node){
    const whoPage=peoplePage(),token=version,req=lookup
    busy=true;node.disabled=true
    try{
      if((whoPage||displayed>=posts.length)&&more){
        const payload={offset}
        if(page==='profile')payload.handle=profile.handle
        if(page==='search')payload.query=text(lastQuery).replace(/^@/,'')
        const res=await rpc(page==='feed'?'state':page,payload)
        if(!alive(token)||req!==lookup||!node.isConnected)return
        const records=(whoPage?res.profiles:res.posts)||[]
        offset+=records.length;more=records.length===batch()
        const old=whoPage?people:posts,key=whoPage?'handle':'id'
        const ids=new Set(old.map(p=>p[key]))
        const extra=records.filter(p=>!ids.has(p[key]))
        old.push(...extra)
        if(whoPage)node.insertAdjacentHTML('beforebegin',peopleRows(extra,false))
      }
      if(!whoPage){
        node.insertAdjacentHTML('beforebegin',posts.slice(displayed,displayed+10).map(postCard).join(''))
        displayed=Math.min(displayed+10,posts.length)
      }
      if(!more&&(whoPage||displayed>=posts.length))node.remove()
    }finally{if(alive(token))busy=false;node.disabled=false}
  }
  function peopleRows(list,pager=true){
    return list.map(p=>`<div class="cr-line cr-person">${who(p)}${p.mine?'':follow(p)}${page==='followers'?round('remove','dots','Gérer cet abonné',p.handle):''}</div>`).join('')+(pager&&more?nextButton():'')
  }
  function postFeed(empty){
    return posts.length?posts.slice(0,displayed).map(postCard).join('')+(more||displayed<posts.length?nextButton():''):empty
  }
  function draw(){
    if(!signedIn())return view(plainHead+disconnected())
    const me=state?.me
    if(!me)return view(plainHead+setup())
    if(page==='profile'&&profile){
      const silent=!profile.mine&&!profile.followed
      return view(head(profile.mine?'Mon profil':'Profil',true)+stats(profile)+postFeed(
        `<div class="cr-empty"><p>${silent?'Abonne-toi pour accéder aux tenues de ce profil.':'Aucune tenue publiée pour l’instant.'}</p>${profile.mine?primary('share','Partager ma tenue','share'):''}</div>`))
    }
    if(page==='search'){
      view(head('Recherche',true)+`<div class="search cr-search">${icon('search')}<input id="cr-find" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="31" type="search" aria-label="Pseudo" placeholder="Chercher un pseudo" value="${e(lastQuery)}"></div><div class="cr-results" role="status">${people.length?peopleRows(people):'<p>Saisis au moins deux caractères.</p>'}</div>`)
      return
    }
    if(page==='followers'||page==='following'){
      const followers=page==='followers'
      return view(head(followers?'Abonnés':'Abonnements',true)+
        (people.length?`<section class="cr-results">${peopleRows(people)}</section>`:intro(followers?'Pas encore d’abonné':'Aucun abonnement',followers?'Partage ton pseudo @'+me.handle+' avec tes amis.':'Retrouve tes amis grâce à leur pseudo.',primary('search','Trouver un ami','search'))))
    }
    const tabs=`<div class="cr-bar"><div>${button('feed','Le fil','', '', 'Le fil',page==='feed')}${button('saved',icon('bookmark',page==='saved'),'','','Tenues enregistrées',page==='saved')}</div>${button('share',icon('plus')+'Publier','cr-add')}</div>`
    view(head('Amis')+stats(me)+tabs+postFeed(page==='saved'?
      `<div class="cr-empty">${icon('bookmark')}<p>Enregistre les tenues qui t’inspirent pour les retrouver ici.</p></div>`:
      intro('Ton fil est prêt','Retrouve un ami par son pseudo pour découvrir ses tenues.',primary('search','Trouver un ami','search'))))
  }

  const alive=t=>version===t&&signedIn()
  async function loadPage(to='feed',handle='',back=false){
    clearTimeout(timer);++lookup
    const token=++version
    if(!signedIn()){reset();draw();return}
    if(!back&&to==='profile'&&page!=='profile')previous=page
    page=to
    view(plainHead+waiting())
    try{
      if(!state||to==='feed'){
        const fresh=await rpc('state')
        if(!alive(token))return
        state=fresh
      }
      if(!state.me){draw();return}
      if(to==='search'){
        people=[]
        draw()
        const input=document.getElementById('cr-find')
        if(input){input.focus();if(input.value)search(input)}
        return
      }
      if(to==='feed'){posts=state.posts||[]}
      else{
        const res=await rpc(to,to==='profile'?{handle}:{})
        if(!alive(token))return
        if(to==='profile'){profile=res.profile;posts=res.posts||[]}
        else if(to==='saved')posts=res.posts||[]
        else people=res.profiles||[]
      }
      prep();draw()
    }catch(err){if(alive(token))view(plainHead+alert(message(err)))}
  }
  function search(input){
    clearTimeout(timer)
    const n=++lookup,token=version,box=root()?.querySelector('.cr-results')
    if(!box)return
    lastQuery=input.value
    const query=text(lastQuery).replace(/^@/,'')
    people=[];box.innerHTML=query.length<2?'<p>Saisis au moins deux caractères.</p>':waiting()
    if(query.length<2)return
    timer=setTimeout(async()=>{
      try{
        const res=await rpc('search',{query})
        if(!alive(token)||lookup!==n||!box.isConnected)return
        people=res.profiles||[];prep()
        box.innerHTML=people.length?peopleRows(people):'<p>Aucun profil trouvé avec ce pseudo.</p>'
      }catch(err){if(alive(token)&&lookup===n)box.innerHTML=alert(message(err))}
    },280)
  }
  function preview(){
    if(!draft)return
    const date=dateText(draft.date)
    const own=state.posts?.find(p=>p.mine&&p.date===draft.date)
    show('Partager ma tenue',`<div class="cr-preview">
      <strong>${e(date)} · @${e(state.me.handle)}</strong>
      ${pieceList(draft.items)}
      <p>Tes abonnés verront ces pièces dès la publication. Les photos, tailles et commentaires restent privés.</p>
      <small>${own?'Tu as déjà publié une tenue ce jour-là. Si tu la remplaces, ses réactions seront perdues.':'Une publication par jour. Celle-ci remplacera toute tenue déjà publiée pour cette date.'}</small>
      ${primary('publish',own?'Remplacer et publier':'Publier pour mes abonnés','share')}</div>`)
  }
  async function share(){
    if(busy)return
    const look=deps.current()
    draft=cleanDraft(look)
    if(!draft){
      show('Partager ma tenue',`<p>${look?.demo?'Les exemples restent privés. Ajoute des pièces à ton dressing pour partager ta première tenue.':look?.items?.length>12?'Sélectionne au maximum douze pièces à partager.':'Choisis d’abord une tenue avec les pièces de ton dressing.'}</p>${primary('dismiss','Compris')}`)
      return
    }
    if(!signedIn()){show('Partager ma tenue',disconnected());return}
    if(!active()||!state){
      const token=++version
      show('Partager ma tenue',waiting())
      const pending=modal()
      try{
        const fresh=await rpc('state')
        if(!alive(token)||!pending?.isConnected)return
        state=fresh
      }catch(err){if(alive(token)&&pending?.isConnected)show('Partager ma tenue',`<p>${e(message(err))}</p>${primary('share','Réessayer','repeat')}`);return}
    }
    shareAfterJoin=!state.me
    if(shareAfterJoin)show('Mon profil',profileFields(null))
    else preview()
  }
  function manage(title,detail,action,key,label){
    show(title,`<p>${e(detail)}</p>${button(action,e(label),'primary cr-destructive',key)}${button('dismiss','Annuler','link')}`)
  }
  function warn(msg){
    const box=modal()?.closest('dialog')?.querySelector('.msg')
    if(box)box.textContent=msg
    else notify(msg)
  }
  async function mutate(node,action,payload,success){
    if(busy)return
    const token=version,d=modal()
    busy=true
    node.setAttribute('aria-busy','true');node.disabled=true
    try{
      const fresh=await rpc(action,payload)
      if(!alive(token))return
      state=fresh
      const wasOpen=!!d?.isConnected
      if(wasOpen)hide()
      if(!active()&&!d?.isConnected&&action!=='join'){
        if(success)notify(success)
        return
      }
      const after=action==='join'&&shareAfterJoin
      if(action==='like'||action==='save'){
        const row=posts.find(p=>p.id===payload.id)
        if(!row)return
        const card=node.closest('.cr-post')
        if(page==='saved'&&action==='save'&&!payload.on){
          posts=posts.filter(p=>p.id!==row.id)
          offset=Math.max(0,offset-1)
          if(!posts.length)draw()
          else {
            card.remove()
            displayed=Math.max(0,displayed-1)
          }
        }else{
          const flag=action==='like'?'liked':'saved', count=action==='like'?'likes':'saves'
          const updated=fresh.posts?.find(p=>p.id===row.id)
          if(updated)Object.assign(row,updated)
          else if(row[flag]!==payload.on){
            row[flag]=payload.on
            row[count]=Math.max(0,Number(row[count]||0)+(payload.on?1:-1))
          }
          const actions=card.querySelector('.cr-actions')
          const next=document.createElement('template')
          next.innerHTML=postCard(row)
          actions.replaceChildren(...next.content.querySelector('.cr-actions').childNodes)
        }
      }else if(action==='join'||action==='leave'||action==='share'){
        page='feed';posts=fresh.posts||[];people=[];profile=null;shareAfterJoin=false
        prep();if(action!=='join')draft=null
        if(active())draw()
        if(after&&draft&&wasOpen)preview()
      }else if(page==='feed'){
        posts=fresh.posts||[];prep();draw()
      }else if(page==='search'&&action==='follow'){
        people=people.map(p=>p.handle===payload.handle?{...p,followed:payload.on}:p)
        const results=root()?.querySelector('.cr-results')
        if(results)results.innerHTML=peopleRows(people)
      }else{
        busy=false
        await loadPage(page,profile?.handle,true)
      }
      if(success&&!after)notify(success)
    }catch(err){
      if(alive(token))warn(message(err))
    }finally{
      if(token===version)busy=false
      node.removeAttribute('aria-busy');node.disabled=false
    }
  }
  async function handle(node){
    const {circle:a,key:k}=node.dataset
    const onboarding=['followers','following'].includes(a)&&!state?.me
    if(a==='connect'||(onboarding&&!signedIn())){hide();accountView();return}
    if(onboarding){shareAfterJoin=false;draft=null;return show('Choisir mon pseudo',profileFields(null))}
    if(a==='dismiss'){hide();return}
    if(a==='share'){await share();return}
    if(!signedIn()){hide();reset();draw();return}
    if(busy)return
    const post=posts.find(p=>String(p.id)===k)
    if(a==='more')return next(node)
    if(a==='refresh'){state=null;return loadPage('feed')}
    if(a==='back')return loadPage(page==='profile'?previous:'feed','',true)
    if(['feed','saved','search','followers','following','profile'].includes(a)){
      if(a==='search')lastQuery=''
      window.scrollTo(0,0)
      return loadPage(a,k)
    }
    if(a==='detail'&&post)return show('Tenue de @'+post.handle,`<p>${e(dateText(post.date))}</p>${pieceList(post.items)}`)
    if(a==='edit'){
      shareAfterJoin=false;draft=null
      return show(state?.me?'Modifier mon profil':'Choisir mon pseudo',profileFields(state?.me))
    }
    if(a==='join'){
      const handle=text(document.getElementById('cr-handle')?.value).replace(/^@/,'')
      const name=text(document.getElementById('cr-name')?.value)
      if(!/^[a-zA-ZÀ-ÖØ-öø-ÿŒœŸ0-9][a-zA-ZÀ-ÖØ-öø-ÿŒœŸ0-9_.-]{1,29}$/.test(handle))return warn('Pseudo de 2 à 30 caractères. Commence par une lettre ou un chiffre. Point, tiret et _ sont acceptés.')
      if(name.includes('@'))return warn('Choisis un nom sans adresse e-mail.')
      return mutate(node,'join',{handle,name},state.me?'Profil mis à jour.':'Ton profil est prêt.')
    }
    if(a==='publish'&&draft&&state?.me)return mutate(node,'share',draft,'Tenue publiée.')
    if(a==='leave')return manage('Désactiver mon profil','Ton profil et tes publications ne seront plus visibles. Tes liens avec tes abonnés et abonnements seront retirés. Ton dressing restera sur cet appareil.','leave-ok','','Désactiver mon profil')
    if(a==='leave-ok')return mutate(node,'leave',{},'Profil désactivé.')
    if(a==='hide'&&post?.mine)return manage('Retirer cette tenue',`Cette tenue ne sera plus visible par tes abonnés. Ton journal ne changera pas.`,'hide-ok',k,'Retirer de mon profil')
    if(a==='hide-ok'&&post?.mine)return mutate(node,'hide',{id:post.id},'Tenue retirée de ton profil.')
    if(a==='remove')return manage('Retirer cet abonné',`@${k} ne verra plus tes tenues. Ce profil pourra s’abonner à nouveau.`,'remove-ok',k,'Retirer cet abonné')
    if(a==='remove-ok')return mutate(node,'remove_follower',{handle:k},'Abonné retiré.')
    if(a==='follow'||a==='unfollow')return mutate(node,'follow',{handle:k,on:a==='follow'},a==='follow'?`Tu suis @${k}.`:'Abonnement retiré.')
    if((a==='like'||a==='save')&&post&&!post.mine)return mutate(node,a,{id:post.id,on:!post[a==='like'?'liked':'saved']})
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest?.('button[data-circle]')
    if(!b||!b.closest('#cr-view,[data-cr-dialog]'))return
    ev.preventDefault()
    handle(b).catch(err=>warn(message(err)))
  })
  document.addEventListener('input',ev=>{if(ev.target.id==='cr-find')search(ev.target)})
  document.addEventListener('keydown',ev=>{
    if(ev.isComposing||ev.key!=='Enter')return
    if(ev.target.id==='cr-find'){ev.preventDefault();ev.target.blur();search(ev.target)}
    if(['cr-handle','cr-name'].includes(ev.target.id)){ev.preventDefault();modal()?.querySelector('[data-circle="join"]')?.click()}
  })
  return {
    html:()=>`<section id="cr-view">${plainHead}${signedIn()?waiting():disconnected()}</section>`,
    mount(){reset();if(signedIn())loadPage('feed');else draw()},
    share,
    cleanup(){reset();hide()}
  }
}
