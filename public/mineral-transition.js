// Image-driven spatial replacement. The mask is derived from contiguous
// chromatic domains in the two photographs, not a generic slideshow wipe.
export function mineralTransition(width,height,drawFrom,drawTo,seed=1){
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const old=make(width,height),incoming=make(width,height),layer=make(width,height);
 const oldCtx=old.getContext('2d'),newCtx=incoming.getContext('2d'),layerCtx=layer.getContext('2d');
 drawFrom(oldCtx);drawTo(newCtx);
 const w=Math.min(180,Math.max(32,Math.round(150*Math.sqrt(width/height)))),h=Math.min(180,Math.max(24,Math.round(w*height/width)));
 const sample=make(w,h),s=sample.getContext('2d',{willReadFrequently:true});
 s.drawImage(old,0,0,w,h);const a=s.getImageData(0,0,w,h).data;
 s.clearRect(0,0,w,h);s.drawImage(incoming,0,0,w,h);const b=s.getImageData(0,0,w,h).data;
 const n=w*h,labels=new Int32Array(n).fill(-1),rank=new Float32Array(n);
 const random=i=>{const x=Math.sin((i+seed*71.37)*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 // Balanced connected components: local colour similarity plus limited size
 // prevents one uniform mineral domain from replacing the entire screen.
 const limit=Math.max(24,Math.round(n/180)),regions=[];
 for(let i=0;i<n;i++){
  if(labels[i]>=0)continue;
  const id=regions.length,q=[i],sum=[a[4*i],a[4*i+1],a[4*i+2],b[4*i],b[4*i+1],b[4*i+2]];
  labels[i]=id;
  for(let k=0;k<q.length&&q.length<limit;k++){
   const j=q[k],x=j%w,y=Math.floor(j/w);
   const adjacent=[x?j-1:-1,x<w-1?j+1:-1,y?j-w:-1,y<h-1?j+w:-1];
   for(const v of adjacent){
    if(v<0||labels[v]>=0||q.length>=limit)continue;
    const c=[a[4*v],a[4*v+1],a[4*v+2],b[4*v],b[4*v+1],b[4*v+2]];
    let dist=0;for(let k=0;k<6;k++){const d=c[k]-sum[k]/q.length;dist+=d*d}
    if(dist>6*29*29)continue;
    labels[v]=id;q.push(v);for(let k=0;k<6;k++)sum[k]+=c[k];
   }
  }
  regions.push(q);
 }
 // Assign staggered activation to each mineral domain. A small internal
 // gradient lets each cluster crystallize instead of switching in one flash.
 regions.forEach((q,id)=>{
  let cx=0,cy=0;for(const j of q){cx+=j%w;cy+=Math.floor(j/w)}cx/=q.length;cy/=q.length;
  const phase=.08+.84*random(id),angle=random(id+9187)*Math.PI*2;
  for(const j of q){const dx=j%w-cx,dy=Math.floor(j/w)-cy;
   rank[j]=Math.max(.025,Math.min(.975,phase+.035*Math.tanh((dx*Math.cos(angle)+dy*Math.sin(angle))/3)+.018*(random(j+104729)-.5)));
  }
 });
 const mask=make(w,h),m=mask.getContext('2d'),pixels=m.createImageData(w,h);
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return {draw(ctx,t){
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(old,0,0);
  if(t<=0)return;if(t>=1){ctx.drawImage(incoming,0,0);return}
  for(let j=0;j<n;j++)pixels.data[4*j+3]=Math.round(255*smooth((t-rank[j]+.025)/.05));
  m.putImageData(pixels,0,0);
  layerCtx.globalCompositeOperation='source-over';layerCtx.clearRect(0,0,width,height);layerCtx.drawImage(incoming,0,0);
  layerCtx.globalCompositeOperation='destination-in';layerCtx.imageSmoothingEnabled=true;layerCtx.drawImage(mask,0,0,width,height);
  layerCtx.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0);
 }};
}
