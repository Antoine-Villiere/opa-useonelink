// A version keeps its own references. Earlier faces are never passed to the
// renderer together with the active one, even after restoring an old archive.
export const captures=avatar=>avatar?[avatar.hash,avatar.portrait,...(avatar.refs||[]),...(avatar.reduced||[])].filter(Boolean):[];
export const likeness=avatar=>JSON.stringify([avatar.hash,avatar.refs||[],avatar.portrait||'',avatar.faceRef||'']);
export function switchAvatar(old,next){
 if(!old||!next)return next||old;
 const used=new Set([likeness(next)]),versions=[];
 for(const record of [old,...(old.versions||[]),...(next.versions||[])]){
  const key=likeness(record);
  if(used.has(key))continue;
  const {versions:_,previous:__,...version}=record;
  versions.push(version);used.add(key);
 }
 const active=new Set(captures(next));
 const previous=[...new Set([...(next.previous||[]),...(old.previous||[]),...captures(old)].filter(h=>!active.has(h)))];
 if(versions.length>100||previous.length>512)throw Error('Limite de versions atteinte. Tes photos sont intactes.');
 return {...next,previous,...(versions.length?{versions}:{})};
}

// Only the explicitly designated portrait is a face reference. A generated
// headshot or a second photo in an old backup is never enough to opt in.
export function chosenFace(avatar){
 const f=avatar?.faceRef;
 return f&&f===avatar.refs?.[1]&&f!==avatar.refs[0]&&f===avatar.portrait?f:'';
}
export function bodySource(a){
 return a?.refs?.[0]||(!a?.generated?a?.hash:'');
}
export function withPortrait(active,hash){
 const body=bodySource(active);
 if(!body)throw Error('Ajoute d’abord ta photo en pied.');
 if(!hash||hash===body||hash===active.hash||hash===chosenFace(active))
  throw Error('Choisis un autre portrait, différent de la photo en pied.');
 // Start from two real photos. A rejected synthetic face must not be
 // blended into the next generation. Old references remain restorable.
 return switchAvatar(active,{hash:body,refs:[body,hash],faceRef:hash,portrait:hash,verified:false,
  partial:!!active.partial,generated:false,previous:[]});
}
export function reapplyFace(old,refs){
 const face=chosenFace(old);
 return face&&face===refs[1]&&refs[0]!==face?{faceRef:face,portrait:face}:{};
}
export function anchoredPrompt(text,face,index=2){
 const guide='Photo '+index+' uniquement pour le visage. Préserve ses traits, sa peau, sa pilosité et son expression. ';
 if(!face||guide.length+text.length>380)return text;
 return guide+text;
}

