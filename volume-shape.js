// Coordinates in units of standing height. The silhouette is measured in RAM.
// The four textures remain the original files. No edited photographs are saved.
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(v,lo,hi)=>{const t=clamp((v-lo)/(hi-lo));return t*t*(3-2*t)};
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const median=xs=>xs.sort((a,b)=>a-b)[xs.length>>1];
const sq=n=>n*n;
const bell=(x,o,s)=>Math.exp(-.5*sq((x-o)/s));
const fail=()=>{throw Error('La pose ou le fond ne permettent pas une rotation continue. Les photos restent disponibles.')};
export function cardinalViews(frames){
 const poses=[0,90,180,270].map(angle=>frames.find(f=>f.angle===angle));
 return poses.every(p=>p?.hash)&&new Set(poses.map(p=>p.hash)).size===4?poses:null;
}
// A narrow, neutral studio background and an unbroken standing pose are
// required. Do not build a substitute body when a source is missing.
export function silhouette(data,w,h,side){
 if(h<480||h>1600||w<h*.36||w>h||data.length!==w*h*4)fail();
 const step=Math.round(w*.035),border=Math.round(w*.047);
 const raw=new Array(h);
 let bad=0;
 for(let y=0;y<h;y++){
  const offset=y*w*4;
  const avg=(x,c)=>{
   let s=0;
   for(let k=x;k<x+12;k++)s+=data[offset+k*4+c];
   return s/12;
  };
  const bg=[0,1,2,3].map(c=>(avg(step,c)+avg(w-step-13,c))*.5);
  const clear=bg[3]<64;
  if(!clear&&(mean(bg.slice(0,3))<150||Math.abs(avg(step,1)-avg(w-step-13,1))>39))bad++;
  // A white shirt may have exactly the same luminosity as a warm
  // studio wall. Measure the red/blue tint independently of lightness.
  const warm=!clear&&bg[0]-bg[2]>9&&y>h*.128&&y<h*.65;
  const spans=[];let start=-1;
  for(let x=border;x<w-border;x++){
   const i=offset+4*x;
   const inside=clear?data[i+3]>160:
    ((warm&&data[i+2]>110&&data[i]-data[i+2]<Math.min(4,bg[0]-bg[2]-9))||
     Math.abs(bg[1]-data[i+1])+Math.abs(bg[2]-data[i+2])+Math.abs(bg[0]-data[i])>(y>h*.85?132:77)||
     (bg[2]-data[i+2]>42&&data[i]-data[i+2]>45));
   if(inside&&start<0)start=x;
   if(!inside&&start>=0){
    if(x-start>h*.003){
     const last=spans.at(-1);
     if(last&&start-last[1]<h*.012)last[1]=x;
     else spans.push([start,x]);
    }
    start=-1;
   }
  }
  raw[y]=spans.filter(p=>p[1]-p[0]>h*.009&&p[0]>border);
 }
 if(bad>h*.08)fail();
 const filled=row=>row.some(([a,b])=>b-a>h*.021);
 const top=raw.findIndex(filled),last=raw.findLastIndex(filled),height=last-top;
 if(top<=0||last>=h-1||height<.68*h)fail();
 const at=t=>raw[clamp(top+Math.round(t*height),0,h-1)];
 const midpoints=[];
 for(let i=19;i<50;i++){
  const row=at(i*.01);
  if(row.length)midpoints.push((row[0][0]+row.at(-1)[1])/2);
 }
 if(midpoints.length<29)fail();
 const mid=median(midpoints);
 const rows=raw.map(row=>row.map(p=>p.map(x=>(x-mid)/height)));
 const profile=[];
 let gaps=0;
 for(let y=top;y<=last;y++){
  const values=[];
  for(let n=-3;n<=3;n++){
   const spans=rows[y+n];
   if(!spans?.length)continue;
   const lo=spans[0][0],hi=spans.at(-1)[1];
   const a=spans.find(s=>s[0]<-.009),b=spans.findLast(s=>s[1]>.009);
   values.push([lo,hi,a?.[1]||0,b?.[0]||0]);
  }
  if(!values.length){gaps++;profile.push(profile.at(-1));continue}
  profile.push([0,1,2,3].map(c=>median(values.map(a=>a[c]))));
 }
 if(gaps>h*.009||profile.some(a=>!a))fail();
 // The texture coordinates must stay continuous across mask scanlines.
 const smoothed=profile.map((row,i)=>{
  const radius=Math.round(height*(i<height*.195?.006:.003));
  return row.map((_,channel)=>{
   let sum=0,weights=0;
   for(let j=-radius;j<=radius;j++){
    const weight=radius+1-Math.abs(j);
    sum+=weight*profile[clamp(i+j,0,height)][channel];weights+=weight;
   }
   return sum/weights;
  });
 });
 const span=t=>{
  const x=clamp(t*height,0,height),i=Math.floor(x);
  const first=smoothed[i],next=smoothed[Math.min(i+1,height)];
  return first.map((a,k)=>mix(a,next[k],x-i));
 };
 const width=t=>{const a=span(t);return a[1]-a[0]};
 const sizes=[.06,.30,.44,.76,.94].map(width);
 if(sizes[0]<.055||sizes[0]>.184||sizes[1]<(side?.1:.16)||sizes[1]>(side?.34:.49)||
    sizes[2]>.5||sizes[3]>(side?.196:.33)||Math.abs(mid-w/2)/height>.11)fail();
 // Wide arm poses need more than four silhouettes to infer the gap
 // between the torso and forearm. Keep these as a photographic rotation.
 if(!side&&(width(.49)>.447||width(.50)-width(.28)>.09))fail();
 const legGap=Array.from({length:23},(_,j)=>span(.66+j*.01)).filter(s=>s[2]<0&&s[3]>0).length;
 if(!side&&legGap<15)fail();
 // Reproject every texture coordinate onto a valid line of its own
 // photograph. This avoids bright slivers along the fingers and crotch
 // where a background pixel might otherwise be picked by the other view.
 const uv=(x,t)=>{
  const row=rows[clamp(top+Math.round(t*height),top,last)];
  let s=x,best=Infinity;
  for(const edge of row){
   const inset=Math.min(.0027,(edge[1]-edge[0])*.25);
   const pick=clamp(x,edge[0]+inset,edge[1]-inset),cost=Math.abs(pick-x);
   if(cost<best){best=cost;s=pick}
  }
  return [(mid+height*s)/w,(top+height*t)/h];
 };
 // Locate each wrist in its own image. A foreground interval has to
 // persist over a plausible palm length. Otherwise keep the geometric fit.
 function hand(d){
  const rows=[];
  for(let i=258;i<=637;i+=2){
   const t=i/1000,y=clamp(top+Math.round(t*height),top,last),line=span(t);
   const lo=side?Math.max(-.060,line[0]):d<0?Math.max(-.215,line[0]):.079;
   const hi=side?Math.min(.067,line[1]):d<0?-.079:Math.min(.215,line[1]);
   let a=1,b=-1,count=0;
   for(let j=Math.ceil(mid+height*lo);j<=Math.floor(mid+height*hi);j++){
    const k=4*(y*w+j),r=data[k],g=data[k+1],blue=data[k+2];
    if(data[k+3]<165||r<50||r-g<10||r-blue<31||g-blue<4||blue<13)continue;
    const x=(j-mid)/height;
    a=Math.min(a,x);b=Math.max(b,x);count++;
   }
   if(count<height*.008||b-a>.075||b-a<.010)continue;
   rows.push({t,a,b});
  }
  if(rows.length<22)return null;
  const bands=[];
  for(const row of rows){
   if(!bands.length||row.t-bands.at(-1).at(-1).t>.01)bands.push([]);
   bands.at(-1).push(row);
  }
  const group=bands.filter(g=>g.at(-1).t>=.549).sort((a,b)=>b.length-a.length)[0];
  if(!group)return null;
  const lo=group[0].t,hi=group.at(-1).t;
  if(hi<.549||hi>.626||lo>.56||hi-lo<.043||group.length<21)return null;
  const anchor=clamp(lo,hi-.098,hi-.054);
  const sample=group.filter(a=>a.t>=anchor+.015&&a.t<hi-.012);
  if(sample.length<8)return null;
  const cx=median(sample.map(p=>(p.a+p.b)/2)),width=median(sample.map(p=>p.b-p.a));
  if(width<.019||width>.063||(!side&&Math.abs(cx)<.093))return null;
  const segment=(values,t)=>{
   let index=values.findIndex(row=>row.t>=t);
   if(index<0)index=values.length-1;
   const range=values.slice(Math.max(index-3,0),Math.min(values.length,index+4));
   return [mean(range.map(p=>p.a)),mean(range.map(p=>p.b))];
  };
  const bounds=t=>segment(group,clamp(t,anchor,hi));
  const upper=bands.find(g=>g[0].t>=.265&&g[0].t<=.39&&g.at(-1).t>=.445&&g.length>=44);
  const forearm=upper?{lo:upper[0].t,hi:Math.min(upper.at(-1).t,anchor),
    bounds:t=>segment(upper,clamp(t,upper[0].t,anchor))}:null;
  return {lo:anchor,hi,cx,w:width,bounds,forearm};
 }
 const hands=side?[hand(0)]:[hand(-1),hand(1)];
 return {top,last,height,mid,span,uv,width,sizes,hands};
}
export function prepareViews(views){
 if(views.length!==4)fail();
 const [f,l,b,r]=views;
 for(const t of [.07,.28,.44,.76])if(Math.abs(f.width(t)-b.width(t))>.062||Math.abs(l.width(t)-r.width(t))>.061)fail();
 return {f,l,b,r};
}


// Loft the measured outlines in one reference frame. Vertices carry their
// own coordinates and view weights. A turn moves the same 3D points and
// reveals hidden surfaces, it never deforms a frame or fades between poses.
const interval=([a,b],t,pad=.002)=>mix(a+pad,b-pad,.5+.5*clamp(t,-1,1));
const center=([a,b])=>(a+b)*.5;
const radius=([a,b])=>Math.max(.001,(b-a)*.5);
const mirror=([a,b])=>[-b,-a];
const pair=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const ease=(x,c)=>Math.sign(x)*(1-Math.pow(1-Math.abs(x),c));
const weights=(a,c,power=4)=>[Math.max(0,c)**power,Math.max(0,-a)**power,Math.max(0,-c)**power,Math.max(0,a)**power];
function drop(lo,hi,f,estimate){
 let best=0,value=estimate;
 for(let t=lo;t<hi;t+=.001){
  const delta=f(t-.005)-f(t+.005);
  if(delta>best){best=delta;value=t}
 }
 return best>.011?value:estimate;
}
export function buildShape(views){
 const {f,l,b,r}=prepareViews(views);
 const breadth=t=>pair(f.span(t),mirror(b.span(t)));
 const depth=t=>pair(l.span(t),mirror(r.span(t)));
 const chin=drop(.122,.165,y=>depth(y)[1],.145);
 const coat=median([.26,.34,.42,.47].map(y=>l.width(y)+r.width(y)))>.329;
 const hem=coat?drop(.48,.635,y=>l.width(y)+r.width(y),.572):.474;
 const handEnd=drop(.548,.628,y=>f.width(y)+b.width(y),.586);
 const estimate=coat?clamp(drop(.466,.552,y=>f.width(y)+b.width(y),.52),.477,.551):clamp(handEnd-.088,.464,.511);
 const markers=views.flatMap(x=>x.hands||[]).filter(m=>m&&Math.abs(m.lo-estimate)<.036&&Math.abs(m.hi-handEnd)<.045);
 const cuff=markers.length<3?estimate:clamp(median(markers.map(m=>m.lo)),estimate-.017,estimate+.017);
 const palm=markers.length<3?clamp(handEnd,cuff+.061,cuff+.101):clamp(median(markers.map(m=>m.hi)),cuff+.062,cuff+.101);
 const bareArms=markers.map(x=>x.forearm).filter(Boolean);
 const short=!coat&&bareArms.length>=3;
 const elbow=short?median(bareArms.map(m=>m.lo)):cuff;
 const chest=clamp(.8*chin+.145,.242,.293);
 const shoulder=chin+.042;
 const seam=coat?clamp(hem-.005,.52,.622):.552;
 const ankle=.917;
 const points=[],indices=[];
 // Each row closes on itself. Normals are derived in screen space from
 // the true surface, including folds and profile changes.
 function loft(y0,y1,steps,sides,row){
  const start=points.length/15;
  for(let j=0;j<=steps;j++){
   const y=mix(y0,y1,j/steps),sample=row(y,j/steps);
   for(let k=0;k<sides;k++){
    const theta=2*Math.PI*k/sides;
    const {x,z,u=x,v=z,t=y,back=-u,right=-v,w,level=1,ft=t,bt=t,lt=t,rt=t}=sample(Math.sin(theta),Math.cos(theta));
    const sum=w[0]+w[1]+w[2]+w[3];
    if(!Number.isFinite(sum)||sum<=0)fail();
    points.push(x,.5-y,z,...f.uv(u,ft),...l.uv(v,lt),...b.uv(back,bt),...r.uv(right,rt),...w.map(n=>n*level/sum));
    if(j){
     const a=start+(j-1)*sides+k,c=start+(j-1)*sides+(k+1)%sides;
     indices.push(a,a+sides,c,c,a+sides,c+sides);
    }
   }
  }
 }
 // The face uses one fixed frontal reference all the way to the temples.
 // Recess the eye sockets and chin relative to the two measured profiles.
 const neckEnd=chin+.058;
 loft(0,neckEnd,144,88,(y,t)=>{
  const s=y/chin,cover=ramp(s,.815,1.073),neck=ramp(s,.935,1.113);
  const headRow=Math.min(y,.811*chin);
  const a=breadth(headRow),d=depth(headRow);
  const cap=Math.sqrt(1-sq(1-clamp(s*8.2)));
  const rx=mix(clamp(radius(a),.003,.058),.031,cover)*(.21+.79*cap);
  const cx=mix(center(a),0,neck);
  const nose=.0105*bell(s,.695,.057),lips=.0023*bell(s,.83,.042);
  const front=mix(clamp(mean([-.002,0,.002].map(delta=>depth(clamp(y+delta,.003,.96*chin))[1])),.008,.09),.033,neck);
  const rear=mix(clamp(d[0],-.078,.016),-.025,cover);
  const plane=front-nose-lips;
  const rz=Math.max(.001,(plane-rear)*.5)*(.13+cap*.87);
  const cz=(plane+rear)*.5;
  const tex=clamp(y,.003,.97*neckEnd);
  const frontTex=f.span(Math.min(tex,.80*chin)),backTex=b.span(Math.min(tex,.80*chin));
  const sideTex=l.span(tex),otherTex=r.span(tex);
  const aCut=Math.max(sideTex[0],rear-.003),bCut=Math.min(otherTex[1],-rear+.003);
  return (a,c)=>{
   const relief=(nose+lips)*bell(a,0,.165)-.0027*bell(s,.615,.044)*bell(Math.abs(a),.43,.21);
   const x=cx+a*rx,z=cz+c*rz+(c>0?relief:0);
   const w=weights(a,c,6);
   w[0]*=mix(1,2.3,ramp(s,.36,.6)*(1-ramp(s,.91,1.01)));
   const uf=mix(interval(frontTex,a,.0017),x,cover);
   // The hood shares a few scanlines with the neck. Keep the nape
   // separate, or a stray part of the collar gets mapped onto the chin.
   const shift=clamp((center(sideTex)+center(otherTex))*.5,-.005,.005);
   const uz=clamp(z+shift,aCut+.002,sideTex[1]-.002-.007*bell(s,1,.071));
   const ur=clamp(-z+shift,otherTex[0]+.002+.007*bell(s,1,.071),bCut-.002);
   return {x,z,u:uf,back:interval(backTex,-a),v:uz,right:ur,w,t:tex};
  };
 });
 // Separate raised hood/collar. Its upper surface belongs behind the jaw.
 const collar=chin*.85,hoodEnd=chest+.003;
 if(coat)loft(collar,hoodEnd,86,80,(y,t)=>{
  const fixedY=Math.max(y,chin*.94);
  const fs=f.span(fixedY),bs=b.span(fixedY);
  const d=depth(fixedY);
  const wide=clamp(radius(breadth(fixedY)),.036,.095);
  const crown=Math.sqrt(1-sq(1-clamp(t*4.7)));
  const depthBack=mix(-.039,clamp(d[0],-.116,-.056),crown);
  const rz=clamp((-depthBack+.014)/2,.026,.067)*crown;
  const cz=depthBack+rz;
  const rx=wide*crown*(1-ramp(t,.56,1)*.64);
  return (a,c)=>{
   const w=weights(a,c,3);
   const x=rx*a,z=cz+rz*c;
   const cloth=mix(mix(d[0]+.004,-.038,clamp(.5+.5*c)),z,ramp(t,.21,.52));
   return {x,z,u:clamp(x,fs[0]+.004,fs[1]-.004),back:interval(bs,-a*.915),
    v:clamp(cloth,l.span(fixedY)[0]+.004,l.span(fixedY)[1]-.004),
    right:clamp(-cloth,r.span(fixedY)[0]+.004,r.span(fixedY)[1]-.004),w,t:fixedY,level:1-.07*ramp(t,.3,1)};
  };
 });
 const armRadius=clamp((f.width(.36)+b.width(.36))*(coat?.039:.043),.017,.028);
 const halfBody=y=>{
  let span=radius(breadth(y));
  if(y>cuff-.01)span=Math.max(radius(breadth(cuff-.011)),span);
  const side=coat?clamp(span-1.69*armRadius,.078,.151):mix(clamp(span-2.34*armRadius,.074,.113),.10,ramp(y,.41,.505));
  const top=Math.min(span,.102);
  return mix(top,side,ramp(y,shoulder,shoulder+.067))*(1-.065*bell(y,.34,.088));
 };
 const torsoTop=chin*(coat?.91:1.066);
 loft(torsoTop,seam,185,96,(y,t)=>{
  const ext=ramp(y,torsoTop,shoulder+.033);
  const limits=depth(y);
  const half=halfBody(y);
  const rx=coat?half*mix(.53,1,ramp(t,0,.144)):
    mix(.032,half,ramp(t,-.017,.135))*(1-.27*ramp(y,.529,.593));
  const centerX=center(breadth(y))*(coat?1:1-ramp(y,.45,.498));
  const hip=coat?0:ramp(y,.531,.611);
  const hi=mix(mix(.019,clamp(limits[1],.015,.123),ramp(y,chin-.018,shoulder+.028)),.015,hip);
  const lo=mix(mix(-.026,clamp(limits[0],-.117,-.023),ramp(y,chin,shoulder+.051)),-.041,hip);
  const rz=(hi-lo)*.5,cz=lo+rz;
  const fold=1-.02*sq(Math.sin((y-.24)*Math.PI*17))*ext;
  const frontTex=f.span(y),backTex=b.span(y);
  return (a,c)=>{
   const A=ease(a,1.055),C=ease(c,1.1);
   const x=A*rx*fold+centerX,z=C*rz*fold+cz;
   const w=weights(a,c,3.5);
   // Don't project a foreground sleeve through the fabric on the torso.
   const inward=coat?1:1-.245*ramp(y,.29,.48);
   const u=clamp(x*inward,Math.max(-.114,frontTex[0]+.004),Math.min(.114,frontTex[1]-.004));
   const back=clamp(-x*inward,Math.max(-.118,backTex[0]+.004),Math.min(.118,backTex[1]-.004));
   let sideZ=c>0?mix(z,mix(.05,hi,c),ext):mix(z,mix(-.058,lo,-c),ext);
   if(coat&&y<shoulder+.026)sideZ=mix(mix(limits[0]+.005,-.025,.5+.5*c),sideZ,ramp(y,chin+.008,shoulder+.026));
   if(!coat){
    // Track separate bands of the flanks around the occluding arms.
    const toFront=mix(.031,hi,c),toBack=mix(-.041,lo,-c);
    sideZ=mix(z,c>0?toFront:toBack,ramp(y,shoulder,shoulder+.08));
   }
   if(!coat&&y>.45&&y<.59&&sideZ>.001)sideZ=Math.max(.057,sideZ);
   const hipRow=!coat&&y>.477;
   // The occluded side and the lower trouser panel use different source
   // rows. At their border sample the front/back fabric, never interpolate
   // UVs through the foreground hand.
   if(short&&y>elbow-.025&&y<.506){
    const ratio=ramp(y,elbow-.025,elbow-.01)*(1-ramp(y,.477,.506));
    const edge=(w[1]+w[3])*ratio,front=ramp(c,-.37,.37);
    w[0]+=edge*front;w[2]+=edge*(1-front);w[1]*=1-ratio;w[3]*=1-ratio;
   }
   if(!coat&&y>.446&&y<.509){
    const fade=(1-ramp(y,.446,.472))+ramp(y,.482,.509);
    const edge=(w[1]+w[3])*(1-fade);
    w[0]+=edge*ramp(c,-.42,.42);w[2]+=edge*(1-ramp(c,-.42,.42));
    w[1]*=fade;w[3]*=fade;
   }
   const v=hipRow?interval(l.span(.6),c,.011):clamp(sideZ,l.span(y)[0]+.006,l.span(y)[1]-.007);
   const right=hipRow?interval(r.span(.6),-c,.011):clamp(-sideZ,r.span(y)[0]+.007,r.span(y)[1]-.006);
   const ft=coat?Math.min(y,seam-.032*bell(x,0,.025)):y;
   const sideHeight=hipRow?.60:y;
   return {x,z,u,back,v,right,w,ft,lt:sideHeight,rt:sideHeight,level:1-.08*sq(a)};
  };
 });


 for(const sign of [-1,1]){
  const frontHand=f.hands?.[sign<0?0:1],backHand=b.hands?.[sign<0?1:0];
  const sideView=sign<0?l:r,profile=sideView.hands?.[0];
  const expected=radius(breadth(cuff-.012))-armRadius;
  const handX=frontHand?clamp(Math.abs(frontHand.cx),expected-.011,expected+.012):expected;
  const handZ=profile?clamp(-sign*profile.cx,.008,.049):.025;
  const handWidth=clamp(frontHand?.w||.04,.032,.049);
  const wristX=handX-(coat?.002:.001);
  const wristZ=handZ-.006;
  // Keep the sleeve round at the shoulder. Filter the outside contour
  // over a centimetre to keep seams from becoming spikes in the mesh.
  function sleeve(y,t){
   const fSpan=f.span(y),bSpan=b.span(y);
   const reach=mean([-.007,-.003,0,.003,.007].map(offset=>{
    const front=f.span(y+offset),rear=b.span(y+offset);
    return (sign===1?front[1]-rear[0]:rear[1]-front[0])*.5;
   }));
   const cap=Math.sqrt(1-sq(1-clamp(t*5.6)));
   const cuffBlend=short?0:ramp(t,.72,1);
   const loose=armRadius*cap*(1+.24*bell(t,.16,.18)-(coat?.10:.22)*cuffBlend);
   const rad=short?Math.max(loose,Math.min(.039,(reach-halfBody(y)+.009)*.5)*cap*(1-.20*ramp(t,.82,1))):loose;
   const origin=sign*mix(mix(halfBody(y)*(coat?.84:.88),reach-rad,ramp(t,0,coat?.24:.18)),wristX,cuffBlend*.82);
   const z0=short?mix(-.014,armStart,t):mix(-.019+.017*t+.033*sq(t),wristZ,ramp(t,.43,1));
   const rZ=.037*cap*(1-.21*t)*(1-(coat?.06:.25)*cuffBlend);
   const tip=short?0:ramp(t,.68,1);
   const atCuff=mark=>short?Math.min(y,(mark?.forearm?.lo??elbow)-.009):y+tip*clamp((mark?.lo??cuff)-cuff-.003,-.011,.01);
   const sideY=atCuff(profile);
   const line=sideView.span(sideY);
   const norm=sign===1?Math.min(fSpan[1],origin+rad):Math.max(fSpan[0],origin-rad);
   const bf=sign===1?Math.max(bSpan[0],-origin-rad):Math.min(bSpan[1],-origin+rad);
   return (a,c)=>{
    const x=origin+a*rad,z=z0+rZ*c;
    const w=weights(a,c,3);
    if(sign<0){w[1]+=w[3]*.38;w[3]=0}else{w[3]+=w[1]*.38;w[1]=0}
    const u=norm+rad*(a-sign)-sign*.004;
    const back=bf+rad*(sign-a)+sign*.004;
    const medianZ=coat?z:.001+.025*c+.011*t;
    // The forearm slopes towards the wrist. Sampling a straight column
    // here would project trousers onto a contrasting cuff in profile.
    const ref=profile?.cx??(-sign*wristZ);
    const relative=clamp(cuff-y,0,.09);
    const sideEdge=coat?ref+sign*(.006-.019*c):
     ref+sign*(.010+.413*relative-.010*c);
    const side=clamp(short?-sign*z:mix(-sign*medianZ,sideEdge,coat?tip:ramp(y,cuff-.151,cuff-.073)),line[0]+.003,line[1]-.003);
    const fu=(!coat&&y>.29)?sign*Math.max(Math.abs(u),Math.abs(norm)-1.48*rad):u;
    const bu=(!coat&&y>.29)?-sign*Math.max(Math.abs(back),Math.abs(bf)-1.48*rad):back;
    const fFront=clamp(fu,fSpan[0]+.002,fSpan[1]-.002),fBack=clamp(bu,bSpan[0]+.003,bSpan[1]-.003);
    const ft=atCuff(frontHand),bt=atCuff(backHand);
    const frontX=mix(fFront,(frontHand?.cx??(sign*handX))+.012*a,tip);
    const backX=mix(fBack,(backHand?.cx??(-sign*handX))-.012*a,tip);
    return {x,z,u:frontX,back:backX,v:side,right:side,w,ft,bt,lt:sideY,rt:sideY,level:mix(.81,1,ramp(sign*a,-1,-.15))};
   };
  }
  // Find the edge of the two short sleeves independently of the wrists.
  // Each bare forearm uses only its own visible band in each source view.
  const armStart=profile?.forearm?clamp(-sign*center(profile.forearm.bounds(profile.forearm.lo+.014)),-.041,.016):-.027;
  loft(shoulder+(coat?-.004:.004),elbow,short?56:102,48,sleeve);
  if(short){
   const window=(mark,t,guess,half)=>{
    const band=mark?.forearm;
    const row=band?mix(band.lo+.007,band.hi-.003,t):mix(elbow+.012,cuff-.009,t);
    return {row,span:band?band.bounds(row):[guess-half,guess+half]};
   };
   // A break between the skin bands often contains a bracelet or watch.
   // Transfer only a clearly visible band from the matching arm.
   const gap=mark=>mark?.forearm?mark.lo-mark.forearm.hi:0;
   const links=[frontHand,profile,backHand].filter(m=>gap(m)>=.009&&gap(m)<.038);
   if(links.length>=2){
    const band=median(links.map(gap));
    loft(cuff-band,cuff+.002,22,40,(y,t)=>{
     const offset=.003*Math.sin(Math.PI*t);
     const sample=(m,d)=>({row:mix(m.forearm.hi-.001,m.lo+.001,t),cx:center(m.bounds(m.lo))||d});
     const p=sample(links.includes(frontHand)?frontHand:links[0],sign*wristX);
     const q=sample(links.includes(profile)?profile:links[0],-sign*wristZ);
     const b=sample(links.includes(backHand)?backHand:links[0],-sign*wristX);
     return (a,c)=>{
      const w=weights(a,c,3);
      if(!links.includes(frontHand)){w[2]+=w[0];w[0]=0}
      if(!links.includes(backHand)){w[0]+=w[2];w[2]=0}
      if(!links.includes(profile)){w[0]+=w[1]+w[3];w[1]=w[3]=0}
      if(sign<0){w[1]+=w[3];w[3]=0}else{w[3]+=w[1];w[1]=0}
      const v=q.cx-sign*c*.012;
      return {x:sign*wristX+(.019+offset)*a,z:wristZ+(.022+offset)*c,u:p.cx+.011*a,back:b.cx-.011*a,v,right:v,w,
       ft:p.row,bt:b.row,lt:q.row,rt:q.row,level:.92};
     };
    });
   }
   loft(elbow-.009,cuff+.0018,68,44,(y,s)=>{
    const t=clamp((y-elbow)/(cuff-elbow));
    const wrist=ramp(t,.59,1),muscle=bell(t,.34,.25);
    const front=window(frontHand,t,sign*wristX,.016);
    const rear=window(backHand,t,-sign*wristX,.016);
    const side=window(profile,t,-sign*mix(armStart,wristZ,t),.015);
    const guide=sign*(center(front.span)-center(rear.span))*.5;
    const cx=mix(clamp(guide,wristX-.011,wristX+.012),wristX,wrist);
    const cz=mix(armStart,wristZ,.28*t+.72*ramp(t,.15,1));
    const rx=mix(clamp((radius(front.span)+radius(rear.span))*.47,.018,.027),.015,wrist);
    const rz=mix(.023+.004*muscle,.017,wrist);
    return (a,c)=>{
     const w=weights(a,c,3);
     if(sign<0){w[1]+=w[3]*.54;w[3]=0}else{w[3]+=w[1]*.54;w[1]=0}
     const v=interval(side.span,-sign*c,.004);
     return {x:sign*cx+a*rx,z:cz+c*rz,u:interval(front.span,a,.0035),back:interval(rear.span,-a,.0035),v,right:v,
      ft:front.row,bt:rear.row,lt:side.row,rt:side.row,w,level:.95+.05*ramp(sign*a,-1,0)};
    };
   });
  }

  // The palm, four flexed fingers and the opposing thumb have separate
  // surfaces. Their join is always anchored to the measured wrist.
  const length=palm-cuff;
  const project=(mark,t,defaultX)=>{
   const row=mark?mix(mark.lo+.001,mark.hi-.002,clamp(t)):mix(cuff,palm-.002,clamp(t));
   const window=mark?mark.bounds(row):[defaultX-.013,defaultX+.013];
   return {row,coord:x=>clamp(x,window[0]+.002,window[1]-.002)};
  };
  function handPart(y,cx,cz,rx,rz,tone=1){
   const t=(y-cuff)/length;
   const front=project(frontHand,t,sign*handX),rear=project(backHand,t,-sign*handX);
   const side=project(profile,t,-sign*handZ);
   const photoX=frontHand?.cx??sign*handX,backX=backHand?.cx??-sign*handX;
   const photoZ=profile?.cx??-sign*handZ;
   return (a,c)=>{
    const x=sign*cx+a*rx,z=cz+c*rz;
    const w=weights(a,c,2.6);
    if(sign<0){w[1]+=w[3]*.55;w[3]=0}else{w[3]+=w[1]*.55;w[1]=0}
    const u=front.coord(photoX+.87*(x-sign*handX));
    const back=rear.coord(backX-.86*(x-sign*handX));
    const v=side.coord(photoZ-.91*sign*(z-handZ));
    return {x,z,u,v,back,right:v,w,ft:front.row,bt:rear.row,lt:side.row,rt:side.row,level:tone*(.92+.08*ramp(sign*a,-1,0))};
   };
  }
  loft(cuff-.0016,cuff+.65*length,34,28,(y,t)=>{
   const end=Math.sqrt(1-sq(ramp(t,.74,1)))*mix(.78,1,ramp(t,0,.18));
   return handPart(y,mix(wristX,handX+.002,t),mix(wristZ,handZ,t),
    mix(.015,.34*handWidth,t)*end,(.017+.006*bell(t,.63,.27))*end);
  });
  // Fingertips bend slightly inwards as in a resting hand.
  for(const [i,end] of [.88,.97,1,.949].entries()){
   const offset=(i-1.5)*.0102;
   const radius=[.0048,.00525,.00545,.0051][i];
   loft(cuff+length*(.42+.011*i),cuff+length*end,23,14,(y,t)=>{
    const curl=.019*ramp(t,.33,1);
    const size=radius*(.98+.10*bell(t,.43,.12)-.14*t)*Math.sqrt(1-sq(ramp(t,.855,1)));
    const x=handX+.007+.004*bell(t,.3,.31)-curl;
    return handPart(y,x,handZ+offset*(.97+.12*t),size*1.24,size,1-.034*(i%2));
   });
  }
  loft(cuff+length*.21,cuff+length*.78,22,16,(y,t)=>{
   const size=.0076*(1-.25*t)*Math.sqrt(1-sq(ramp(t,.84,1)));
   return handPart(y,handX-.006-.010*ramp(t,.2,.84),handZ+.01+.011*ramp(t,0,.7),size,size*1.1,1);
  });
  // Disjoint runs separate the legs. The ankle and toe share one axis.
  const portion=(view,y,d)=>{
   const [a,b,c,e]=view.span(y);
   const gap=c<0&&e>0;
   const out=clamp(d>0?b:-a,.065,.136);
   const inner=gap?clamp(d>0?e:-c,.001,out-.032):-.003;
   return d>0?[inner,out]:[-out,-inner];
  };
  const start=coat?Math.max(.456,seam-.069):.486;
  loft(start,1,188,60,(y,t)=>{
   const yr=Math.max(y,Math.min(seam+.038,.645));
   const legHeight=coat?yr:y;
   const shoe=ramp(y,ankle,.97),sole=ramp(y,.978,.989);
   const ty=clamp(yr,0,.988);
   const af=portion(f,ty,sign),ab=portion(b,ty,-sign);
   const blend=ramp(y,.527,.628);
   const ax=pair(af,mirror(ab));
   if(y<.628){
    const high=sign<0?[-.096,-.004]:[.004,.096];
    const joint=sign<0?[-.094,.009]:[-.009,.094];
    const prior=ramp(y,.482,.534);
    for(let k=0;k<2;k++)ax[k]=mix(mix(high[k],joint[k],prior),ax[k],blend);
   }
   const w=radius(ax),cX=center(ax);
   // Both thighs are hidden behind the hands in profile. Their weave is
   // sampled just below the hand, never from the foreground fingers.
   const sideHeight=coat?ty:clamp(y,.60,.989);
   const ls=l.span(sideHeight),rs=r.span(sideHeight);
   const depthSpan=depth(ty);
   const inner=-.076;
   const h=clamp(depthSpan[1],-.019,.119),low=clamp(depthSpan[0],inner,-.006);
   const calf=clamp((h-low)/2,.015,.09)*(1+(coat?0:.18)*(1-ramp(y,.51,.629)));
   const cZ=(h+low)/2;
   const thigh=1+.08*(1-ramp(y,.56,.68));
   const cap=coat?1:Math.sqrt(1-sq(1-ramp(y,.486,.52)));
   return (a,c)=>{
    const lateral=ease(a,1+.23*shoe+.27*sole),axis=ease(c,1+.22*shoe+.3*sole);
    const soleRounding=1-.13*ramp(y,.992,1);
    const x=cX+w*lateral*thigh*soleRounding*cap+sign*shoe*.008*axis,z=cZ+calf*axis*soleRounding*cap;
    const ws=weights(a,c,3);
    if(sign<0){ws[1]+=ws[3];ws[3]=0}else{ws[3]+=ws[1];ws[1]=0}
    const v=interval(ls,axis,.003),right=interval(rs,-axis,.003);
    const vFront=interval(af,lateral,.0034),vBack=interval(ab,-lateral,.0034);
    return {x,z,u:vFront,back:vBack,v,right,w:ws,t:Math.min(legHeight,.995),lt:Math.max(Math.min(legHeight,.995),sideHeight),rt:Math.max(Math.min(legHeight,.995),sideHeight),level:1-.16*ramp(-a*sign,.45,1)-.3*ramp(y,.985,1)};
   };
  });
 }
 const vertices=new Float32Array(points);
 if(vertices.some(v=>!Number.isFinite(v)||Math.abs(v)>1.5))fail();
 return {vertices,indices:new Uint32Array(indices),joints:{chin,hem,cuff,palm,seam,elbow}};
}
