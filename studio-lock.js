// Per-operation ephemeral ECDH. Request and result have different keys.
// Supabase never receives the wardrobe data, prompt or result in plaintext.
const enc=new TextEncoder(),ec={name:'ECDH',namedCurve:'P-256'};
const label=(job,task,direction)=>enc.encode(['opa-private-v1',job,task,direction].join('/'));
export function binary(bytes){
 if(typeof Buffer!=='undefined')return Buffer.from(bytes).toString('base64');
 let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);
}
export function bytes(b64){
 if(typeof Buffer!=='undefined')return new Uint8Array(Buffer.from(b64,'base64'));
 const s=atob(b64),buf=new Uint8Array(s.length);for(let i=0;i<s.length;i++)buf[i]=s.charCodeAt(i);return buf;
}
export async function identity(){
 const pair=await crypto.subtle.generateKey(ec,false,['deriveBits']);
 return {privateKey:pair.privateKey,publicKey:binary(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)))};
}
export async function session(privateKey,pub,job,task,host=false){
 const peer=await crypto.subtle.importKey('raw',bytes(pub),ec,false,[]);
 const shared=await crypto.subtle.deriveBits({name:'ECDH',public:peer},privateKey,256);
 const hk=await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveKey']);
 new Uint8Array(shared).fill(0);
 const key=(direction,op)=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode(job),info:label(job,task,direction)},hk,{name:'AES-GCM',length:256},false,[op]);
 return {input:await key('input',host?'decrypt':'encrypt'),output:await key('output',host?'encrypt':'decrypt')};
}
export async function seal(key,job,task,content,reply=false){
 const iv=crypto.getRandomValues(new Uint8Array(12)),additionalData=label(job,task,reply?'output':'input');
 const box=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,enc.encode(JSON.stringify(content)));
 const buf=new Uint8Array(box.byteLength+12);buf.set(iv);buf.set(new Uint8Array(box),12);
 return binary(buf);
}
export async function openSealed(key,job,task,cipher,reply=false){
 const b=bytes(cipher),additionalData=label(job,task,reply?'output':'input');
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData},key,b.subarray(12));
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
}

