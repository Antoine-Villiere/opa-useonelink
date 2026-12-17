// Runs in a short-lived, offline worker. Only day + occasion leave this process.
import ICAL from './ical.min.js?opa=a2c25b8bac7030c8';
import {eventStyle} from './stylist.js?opa=a2c25b8bac7030c8';
import {day,shift} from './local.js?opa=a2c25b8bac7030c8';

const priority=['casual','sport','bureau','chic'];
const pad=n=>String(n).padStart(2,'0');
const wall=x=>Date.UTC(x.year,x.month-1,x.day,x.hour,x.minute,x.second);
const plain=x=>[x.year,pad(x.month),pad(x.day)].join('-');
function toLocal(x,zone,formats,end=false){
 if(x.isDate)return end?shift(plain(x),-1):plain(x);
 if(x.zone?.tzid&&x.zone.tzid!=='floating')return day(new Date(x.toJSDate().getTime()-(end?1:0)));
 // A TZID can be an IANA identifier with no VTIMEZONE component.
 if(!zone)return day(new Date(x.toJSDate().getTime()-(end?1:0)));
 if(!formats.has(zone))formats.set(zone,new Intl.DateTimeFormat('en-US',{
  timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',minute:'2-digit',second:'2-digit'
 }));
 const target=wall(x);
 let stamp=target;
 for(let i=0;i<3;i++){
  const parts=Object.fromEntries(formats.get(zone).formatToParts(stamp).map(p=>[p.type,Number(p.value)]));
  const diff=target-wall(parts);
  stamp+=diff;if(!diff)break;
 }
 return day(new Date(stamp-(end?1:0)));
}
export function readSchedule(raw,today=day()){
 if(typeof raw!=='string'||raw.length>3e6||!/^BEGIN:VCALENDAR\s*$/mi.test(raw)||!/^END:VCALENDAR\s*$/mi.test(raw))throw Error();
 const root=new ICAL.Component(ICAL.parse(raw.replace(/^\ufeff/,'')));
 if(root.name!=='vcalendar')throw Error();
 const list=root.getAllSubcomponents('vevent');
 if(list.length>3500||!list.length)throw Error();
 const end=shift(today,180),agenda={},formats=new Map(),exceptions=new Map();
 let skipped=0,scanned=0;
 for(const c of list){
  const uid=c.getFirstPropertyValue('uid');
  if(!uid||!c.hasProperty('recurrence-id'))continue;
  const related=exceptions.get(uid)||[];
  related.push(c);exceptions.set(uid,related);
 }
 const cancelled=c=>String(c.getFirstPropertyValue('status')||'').toUpperCase()==='CANCELLED';
 function store(current,begin,until){
  const c=current.component;
  if(cancelled(c)||!begin)return;
  const style=eventStyle(current.summary);
  if(!style)return;
  const zone=c.getFirstProperty('dtstart')?.getParameter('tzid');
  const a=toLocal(begin,zone,formats),last=until?toLocal(until,c.getFirstProperty('dtend')?.getParameter('tzid')||zone,formats,true):a;
  const b=last<a?a:last;
  if(b<today||a>end)return;
  for(let date=a<today?today:a;date<=end&&date<=b;date=shift(date,1)){
   if(priority.indexOf(agenda[date])<priority.indexOf(style))agenda[date]=style;
  }
 }
 for(const c of list){
  try{
   if(cancelled(c)||c.hasProperty('recurrence-id'))continue;
   if(!c.hasProperty('dtstart')){skipped++;continue}
   const ev=new ICAL.Event(c,{exceptions:exceptions.get(c.getFirstPropertyValue('uid'))||[]});
   if(!ev.isRecurring()){store(ev,ev.startDate,ev.endDate);continue}
   if(c.getAllProperties('rrule').some(p=>!['DAILY','WEEKLY','MONTHLY','YEARLY'].includes(p.getFirstValue().freq))){skipped++;continue}
   const it=ev.iterator();
   let n=0;
   while(true){
    if(++n>6000||++scanned>45000){skipped++;break}
    const next=it.next();
    if(!next||plain(next)>shift(end,2))break;
    const result=ev.getOccurrenceDetails(next);
    store(result.item,result.startDate,result.endDate);
   }
  }catch{skipped++}
 }
 return {agenda:Object.fromEntries(Object.entries(agenda).sort(([a],[b])=>a.localeCompare(b))),skipped};
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async event=>{
  try{self.postMessage(readSchedule(await event.data.text()))}
  catch{self.postMessage({failed:true})}
 };
}
