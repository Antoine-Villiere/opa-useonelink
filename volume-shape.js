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
 return {top,last,height,mid,span,uv,width,sizes};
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
 const cuff=coat?clamp(drop(.466,.552,y=>f.width(y)+b.width(y),.52),.477,.551):clamp(handEnd-.088,.464,.511);
 const palm=coat?Math.min(.625,cuff+.058):clamp(handEnd-.005,cuff+.06,.59);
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
   const v=hipRow?interval(l.span(.6),c,.011):clamp(sideZ,l.span(y)[0]+.006,l.span(y)[1]-.007);
   const right=hipRow?interval(r.span(.6),-c,.011):clamp(-sideZ,r.span(y)[0]+.007,r.span(y)[1]-.006);
   const ft=coat?Math.min(y,seam-.032*bell(x,0,.025)):y;
   const sideHeight=hipRow?.60:y;
   return {x,z,u,back,v,right,w,ft,lt:sideHeight,rt:sideHeight,level:1-.08*sq(a)};
  };
 });


 for(const sign of [-1,1]){
  function sleeve(y,t,hand){
   const fSpan=f.span(y),bSpan=b.span(y);
   const reach=(sign===1?fSpan[1]-bSpan[0]:bSpan[1]-fSpan[0])*.5;
   const cap=Math.sqrt(1-sq(1-clamp(t*5.6)));
   const bottom=Math.sqrt(1-sq(clamp((t-.69)/.31)));
   const rad=hand?armRadius*.76*bottom*(.88+.21*bell(t,.48,.2)):
            armRadius*cap*(1+.24*bell(t,.16,.18)-.15*ramp(t,.77,.98));
   const wrist=sign*(radius(breadth(cuff-.012))-armRadius);
   const origin=hand?mix(wrist*(coat?.967:1.024),wrist*(coat?.887:1.038),ramp(t,.18,1)):
               mix(halfBody(y)*(coat?.84:.88),reach-rad,ramp(t,0,coat?.24:.18))*sign;
   const z0=hand?.03+.004*t:-.019+.017*t+.033*Math.pow(t,2);
   const rZ=hand?.022*bottom:.037*cap*(1-.21*t)*(1-(coat?0:.25)*ramp(t,.79,1));
   const sideView=sign<0?l:r;
   const line=sideView.span(y);

   const norm=sign===1?Math.min(fSpan[1],origin+rad):Math.max(fSpan[0],origin-rad);
   const bf=sign===1?Math.max(bSpan[0],-origin-rad):Math.min(bSpan[1],-origin+rad);
   return (a,c)=>{
    const x=origin+a*rad,z=z0+rZ*c;
    const w=weights(a,c,3);
    if(sign<0){w[1]+=w[3]*.38;w[3]=0}else{w[3]+=w[1]*.38;w[1]=0}
    const u=norm+rad*(a-sign)-sign*.004;
    const back=bf+rad*(sign-a)+sign*.004;
    const medianZ=coat?z:hand?.022+.022*c:.001+.025*c+.011*t;
    const side=clamp(-sign*medianZ,line[0]+.003,line[1]-.003);
    const fu=(!coat&&y>.29)?sign*Math.max(Math.abs(u),Math.abs(norm)-1.48*rad):u;
    const bu=(!coat&&y>.29)?-sign*Math.max(Math.abs(back),Math.abs(bf)-1.48*rad):back;
    let fFront=clamp(fu,fSpan[0]+.002,fSpan[1]-.002),fBack=clamp(bu,bSpan[0]+.003,bSpan[1]-.003);
    if(hand&&t>.18){
     const n=ramp(t,.18,.35);
     const grip=coat?.016:.011;
     fFront=mix(fFront,(sign<0?fSpan[0]:fSpan[1])-sign*grip+rad*a*.49,n);
     fBack=mix(fBack,(sign<0?bSpan[1]:bSpan[0])+sign*grip-rad*a*.42,n);
    }
    return {x,z,u:fFront,back:fBack,v:side,right:side,w,level:mix(.81,1,ramp(sign*a,-1,-.15))};
   };
  }
  loft(shoulder+(coat?-.004:.004),cuff,102,48,(y,t)=>sleeve(y,t,false));
  loft(cuff-.013,palm,56,40,(y,t)=>sleeve(y,t,true));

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
 return {vertices,indices:new Uint32Array(indices),joints:{chin,hem,cuff,palm,seam}};
}
