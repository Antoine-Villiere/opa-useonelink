// Only geometric framing. No face descriptors, identity matching or persistence.
const finite=n=>Number.isFinite(n);
export function eyeLine(pair){
 const {left:a,right:b}=pair,dx=b.x-a.x,dy=b.y-a.y;
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(dx,dy),tilt:Math.atan2(dy,dx)};
}
export function reasonable(pair){
 if(!pair?.left||!pair?.right||![pair.left.x,pair.left.y,pair.right.x,pair.right.y].every(finite))return false;
 const line=eyeLine(pair);
 return line.d>=9&&Math.abs(line.tilt)<Math.PI/6;
}
export function sameArea(first,second){
 const a=eyeLine(first),b=eyeLine(second);
 return Math.hypot(a.x-b.x,a.y-b.y)<.62*Math.max(a.d,b.d)&&Math.min(a.d,b.d)>.53*Math.max(a.d,b.d);
}
export function combine(pairs){
 const sample=pairs.filter(reasonable);
 if(!sample.length)return null;
 const center=key=>{
  function component(axis){
   const v=sample.map(p=>p[key][axis]).sort((a,b)=>a-b);
   const i=Math.floor(v.length/2);
   return v.length%2?v[i]:(v[i-1]+v[i])/2;
  }
  return {x:component('x'),y:component('y')};
 };
 const pair={left:center('left'),right:center('right')};
 if(!reasonable(pair)||!sample.every(x=>sameArea(pair,x)))return null;
 return pair;
}
// YuNet returns five landmarks per detection. Use the eyes to frame the
// view, the nose and corners of the mouth only to reject profiles.
export function detectEyes(result,side){
 if(![256,320,384,512,640].includes(side))throw Error('image');
 const found=[];
 for(const stride of [8,16,32]){
  const dim=side/stride,cls=result['cls_'+stride]?.data,object=result['obj_'+stride]?.data,key=result['kps_'+stride]?.data;
  if(!cls||!object||!key||cls.length!==dim*dim||object.length!==dim*dim||key.length!==dim*dim*10)throw Error('model');
  for(let n=0;n<cls.length;n++){
   const score=Math.sqrt(Math.min(1,cls[n])*Math.min(1,object[n]));
   if(!finite(score)||score<.68)continue;
   const point=i=>({x:(n%dim+key[10*n+2*i])*stride,y:(Math.floor(n/dim)+key[10*n+2*i+1])*stride});
   const [left,right,nose,mouthL,mouthR]=[0,1,2,3,4].map(point);
   if(![left,right,nose,mouthL,mouthR].every(p=>finite(p.x)&&finite(p.y)&&p.x>0&&p.x<side&&p.y>0&&p.y<side))continue;
   const {x,y,d,tilt}=eyeLine({left,right});
   if(d<4)continue;
   const lateral=((nose.x-x)*Math.cos(tilt)+(nose.y-y)*Math.sin(tilt))/d;
   const height=((nose.y-y)*Math.cos(tilt)-(nose.x-x)*Math.sin(tilt))/d;
   const mouth=Math.hypot(mouthR.x-mouthL.x,mouthR.y-mouthL.y)/d;
   const front=Math.abs(lateral)<.32&&height>.22&&height<1.24&&mouth>.31&&mouth<1.45;
   found.push({left,right,score,front});
  }
 }
 if(!found.length)return {reason:'missing'};
 found.sort((a,b)=>b.score-a.score);
 const best=found[0];
 if(best.score<.76)return {reason:'missing'};
 if(found.some(p=>p.score>=.76&&!sameArea(best,p)))return {reason:'multiple'};
 if(!best.front||!reasonable(best))return {reason:'profile'};
 const pair=combine(found.filter(p=>p.front&&p.score>=best.score-.08&&sameArea(best,p)).slice(0,5));
 return pair?{pair}:{reason:'missing'};
}
export function toPhoto(pair,frame){
 const point=({x,y})=>({x:frame.x+x*frame.scale,y:frame.y+y*frame.scale});
 const result={left:point(pair.left),right:point(pair.right)};
 return reasonable(result)?result:null;
}
// Calculate one scale for both photos. The only transforms applied by
// the viewer are uniform zoom, pan and roll, around the detected eye line.
export function alignedFrames(images,chin=false){
 if(images?.length!==2)return null;
 const eyeY=chin?.159:.44,ratio=1.25;
 let span=chin?.4374:.27;
 const crops=[];
 for(const {width:w,height:h,pair} of images){
  if(![w,h].every(n=>finite(n)&&n>0)||!reasonable(pair))return null;
  const {x,y,d,tilt}=eyeLine(pair);
  if(x<=0||x>=w||y<=0||y>=h)return null;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  // Inverse-rotate each viewport corner to keep the frame inside the
  // source without stretching either face or generating any new pixels.
  for(const dx of [-.5,.5])for(const dy of [-ratio*eyeY,ratio*(1-eyeY)]){
   const u=c*dx-s*dy,v=s*dx+c*dy;
   span=Math.max(span,d*Math.abs(u)/(u>0?w-x:x),d*Math.abs(v)/(v>0?h-y:y));
  }
  crops.push({cx:x/w,cy:y/h,width:w/d,angle:-tilt,eyeY});
 }
 if(!finite(span)||span>(chin?.63:.375))return null;
 return crops.map(a=>({...a,width:a.width*span}));
}
