// A version keeps its own references. Earlier faces are never passed to the
// renderer together with the active one, even after restoring an old archive.
export const captures=avatar=>avatar?[avatar.hash,avatar.portrait,...(avatar.refs||[]),...(avatar.reduced||[])].filter(Boolean):[];
export const likeness=avatar=>JSON.stringify([avatar.hash,avatar.refs||[],avatar.portrait||'']);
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
