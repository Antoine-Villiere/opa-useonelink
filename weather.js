import {day,shift} from './local.js?opa=9361087a0b27e2f8';
const hour=36e5;
const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const error=()=>Error('Prévisions indisponibles. Tu peux saisir la température.');
// Only the result is stored. Neither coordinates nor a locality are part of
// the forecast, of a backup, or of any recommendation sent to a provider.
export function parseForecast(daily,first=day(),stamp=Date.now()){
 const {time,temperature_2m_max:high,temperature_2m_min:low,precipitation_probability_max:chance}=daily||{};
 if(![time,high,low,chance].every(v=>Array.isArray(v)&&v.length===time.length&&v.length<=8))throw error();
 const values={};
 for(let n=0;n<time.length;n++){
  const d=time[n];
  if(typeof d!=='string'||d<first||d>shift(first,6)||!/^\d{4}-\d\d-\d\d$/.test(d)||shift(d,0)!==d||values[d])continue;
  if(!valid(high[n],-80,70)||!valid(low[n],-80,high[n])||!valid(chance[n],0,100))continue;
  values[d]={temp:Math.round(high[n]),min:Math.round(low[n]),rain:chance[n]>=45,stamp};
 }
 if(!Object.keys(values).length)throw error();
 return values;
}
export function climate(state,date,now=Date.now()){
 const local=state.contexts?.[date]||{};
 const w=state.forecast?.[date];
 if(local.manualWeather||local.temp!=null&&!local.stamp||!w||w.stamp<=Number(local.stamp||0))return local;
 if(w.stamp>now+60000||now-w.stamp>=36*hour)return local;
 return {...local,...w};
}
export function due(state,now=Date.now(),date=day(new Date(now))){
 const stamp=state.forecast?.[date]?.stamp;
 return state.autoWeather===true&&(!stamp||stamp>now+60000||now-stamp>=4*hour);
}
export function forecastURL({latitude,longitude}){
 if(!valid(latitude,-90,90)||!valid(longitude,-180,180))throw error();
 const u=new URL('https://api.open-meteo.com/v1/forecast');
 u.search=new URLSearchParams({latitude:latitude.toFixed(2),longitude:longitude.toFixed(2),timezone:'auto',
  daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:'7'});
 return u;
}
export async function forecast({auto=false,signal}={}){
 if(!navigator.geolocation)throw Error('Règle la météo manuellement sur cet appareil.');
 if(!navigator.onLine)throw Error('Hors ligne. Tu peux saisir la température.');
 if(auto&&navigator.permissions){
  const access=await navigator.permissions.query({name:'geolocation'}).catch(()=>null);
  if(access&&access.state!=='granted')throw Error('Actualise la position pour réactiver les prévisions.');
 }
 signal?.throwIfAborted();
 const {coords}=await new Promise((ok,fail)=>navigator.geolocation.getCurrentPosition(ok,()=>fail(Error('Position indisponible. Tu peux régler la météo ici.')),{enableHighAccuracy:false,maximumAge:1800000,timeout:9000}));
 signal?.throwIfAborted();
 const timeout=new AbortController(),stop=()=>timeout.abort();
 signal?.addEventListener('abort',stop,{once:true});
 const timer=setTimeout(stop,11000);
 try{
  const response=await fetch(forecastURL(coords),{signal:timeout.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!response.ok)throw error();
  return parseForecast((await response.json()).daily);
 }catch(ex){
  if(signal?.aborted)throw ex;
  throw error();
 }finally{
  clearTimeout(timer);signal?.removeEventListener('abort',stop);
 }
}
export function followDate({prior,today,chosen,changed,open}){
 if(prior===today)return {date:chosen,prior};
 if(open)return {date:chosen,prior};
 return {date:chosen===prior&&!changed?today:chosen,prior:today};
}
