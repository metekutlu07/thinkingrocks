import {installMineralAtlas,mineralFormula,specimenCandidates,hasChemicalFormula} from './dunite-study-atlas.js?v=7';
import {formulas} from '/mineral-map.js?v=1';
import {installSoundscape,startSoundscape} from '/public-soundtrack.js?v=11';
// Each cell belongs to exactly one optical colour family. These classes are
// visual segmentation, not chemical identification.
const families=['Pink','Green','Yellow','Red','Orange','Cyan','Blue','Violet','Brown','Neutral','Dark'];
function classify(r,g,b){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,v=max/255,s=max?d/max:0;
 if(v<.10||(v<.22&&s<.30))return 10;
 if(s<.17||d<15)return 9;
 let h=d===0?0:max===r?60*((g-b)/d+6)%360:max===g?60*((b-r)/d+2):60*((r-g)/d+4);
 if(h>=335||h<15){if(v>.62&&s<.68||h>=335&&h<350&&v>.50)return 0;return 3}
 if(h<45){if(v<.64||s<.35)return 8;return 4}
 if(h<75){if(v<.48&&s<.65)return 8;return 2}
 if(h<165)return 1;
 if(h<200)return 5;
 if(h<255)return 6;
 if(h<295)return 7;
 return 0;
}
function classifyFine(r,g,b){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,v=max/255,s=max?d/max:0;
 if(v<.17)return 10;
 if(s<.17||d<15)return 9;
 let h=d===0?0:max===r?60*((g-b)/d+6)%360:max===g?60*((b-r)/d+2):60*((r-g)/d+4);
 if(h>=335||h<15){if(v>.68&&s<.65||h>=335&&h<355)return 0;return 3}
 if(h<45){if(v<.64||s<.35)return 8;return 4}
 if(h<75){if(v<.48&&s<.65)return 8;return 2}
 if(h<165)return 1;
 if(h<200)return 5;
 if(h<255)return 6;
 if(h<295)return 7;
 return 0;
}
// Each next colour begins at the actual median arrival of the preceding
// family. Texture uses the identical schedule, shifted by half a growth unit.
const TEXTURE_LAG=.5;
// Sample actual optical colours instead of averaging all the shadows and
// highlights in a family. A robust vividness percentile avoids rare outliers.
function* representativeSwatches(raw,width,height,classifier){
 const candidates=families.map(()=>[]),step=Math.max(1,Math.floor(Math.max(width,height)/400));
 for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step){
  if(x===0)yield;
  const i=(y*width+x)*4,r=raw[i],g=raw[i+1],b=raw[i+2],id=classifier(r,g,b);
  const max=Math.max(r,g,b),min=Math.min(r,g,b);
  candidates[id].push({rgb:[r,g,b],score:id>=9?max:.72*(max-min)+.28*max});
 }
 const swatches=[];
 for(const [id,a] of candidates.entries()){
  yield;
  if(!a.length){swatches.push(null);continue}
  a.sort((p,q)=>p.score-q.score);
  yield;
  if(id>=9){swatches.push(a[Math.floor((a.length-1)*(id===10?.75:.88))].rgb);continue}
  // Among vivid samples, favour the central hue of the named family,
  // so a warm red-pink boundary sample does not label a magenta region.
  const target=[325,120,58,0,30,185,225,275,30][id];
  let best=a[Math.floor((a.length-1)*.88)],cost=Infinity;
  for(let k=Math.floor((a.length-1)*.75);k<a.length;k++){
   const p=a[k],[r,g,b]=p.rgb,max=Math.max(r,g,b),d=max-Math.min(r,g,b);
   const hue=!d?target:max===r?60*((g-b)/d+6)%360:max===g?60*((b-r)/d+2):60*((r-g)/d+4);
   const diff=Math.abs(hue-target),angular=Math.min(diff,360-diff),c=angular+.035*(255-p.score);
   if(c<cost){best=p;cost=c}
  }
  swatches.push(best.rgb);
 }
 return swatches;
}
function* scheduleGrowth(labels,active,localArrival){
 const byFamily=families.map(()=>[]);
 for(let i=0;i<labels.length;i++)byFamily[labels[i]].push(localArrival[i]);
 const starts=new Float32Array(families.length),ends=new Float32Array(families.length);
 let next=0,end=0;
 for(const {id} of active){
  yield;
  const values=byFamily[id].sort((a,b)=>a-b);
  starts[id]=next;ends[id]=next+values[values.length-1];end=Math.max(end,ends[id]);
  next+=Math.max(.10,values[Math.floor((values.length-1)/2)]);
 }
 const times=new Float32Array(labels.length);
 for(let i=0;i<labels.length;i++)times[i]=starts[labels[i]]+localArrival[i];
 // Retain approximately the previous total runtime, while individual
 // colour waves have more time to grow and overlap.
 const unit=380*(active.length+1)/(end+TEXTURE_LAG);
 return {times,starts,ends,end,unit};
}
const makeCanvas=()=>document.createElement('canvas');
// Label contiguous colour islands and construct a geodesic arrival-time field.
// A tiny island within two raster cells of a larger island belongs to its
// nearest chunk for picking; it remains a separate late-growing fragment.
// Stable, colour-seeded multiscale noise: neighbouring blocks form uneven
// growth branches, with independent grain breaking up the advancing edge.
function growthNoise(x,y,seed){
 let v=Math.imul(x+1,0x9e3779b1)^Math.imul(y+1,0x85ebca77)^Math.imul(seed+1,0xc2b2ae3d);
 v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
 return ((v^(v>>>16))>>>0)/4294967296;
}
function growthField(x,y,scale,seed){
 const a=Math.floor(x/scale),b=Math.floor(y/scale),u=x/scale-a,v=y/scale-b;
 const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
 const p=growthNoise(a,b,seed)*(1-sx)+growthNoise(a+1,b,seed)*sx;
 const q=growthNoise(a,b+1,seed)*(1-sx)+growthNoise(a+1,b+1,seed)*sx;
 return p*(1-sy)+q*sy;
}
function* identifyChunks(labels,w,h){
 const n=labels.length,ids=new Int32Array(n).fill(-1),components=[],arrival=new Float32Array(n),depth=new Int16Array(n).fill(-1),distance=new Int16Array(n).fill(-1);
 const neighbors=(i,visit,diagonal=true)=>{const x=i%w,y=(i/w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy||!diagonal&&dx&&dy)continue;const a=x+dx,b=y+dy;if(a>=0&&a<w&&b>=0&&b<h)visit(b*w+a)}};
 for(let i=0;i<n;i++){
  if((i&255)===0)yield;
  if(ids[i]>=0)continue;const id=components.length,family=labels[i],cells=[i];ids[i]=id;
  let sx=0,sy=0;
  for(let q=0;q<cells.length;q++){if((q&255)===0)yield;const k=cells[q];sx+=k%w;sy+=(k/w)|0;neighbors(k,j=>{if(ids[j]<0&&labels[j]===family){ids[j]=id;cells.push(j)}})}
  components.push({id,family,cells,cx:sx/cells.length,cy:sy/cells.length,parent:id});
 }
 // Distance to the component boundary, then choose its deepest interior
 // pixel (nearest its centroid on ties). Unlike centroid alone, this stays
 // inside concave, elongated or ring-shaped pieces.
 for(const c of components){
  yield;
  const frontier=[];
  for(const i of c.cells){
   let count=0;neighbors(i,j=>{if(ids[j]===c.id)count++},false);
   if(count<4){depth[i]=0;frontier.push(i)}
  }
  for(let q=0;q<frontier.length;q++){if((q&255)===0)yield;const i=frontier[q];neighbors(i,j=>{if(ids[j]===c.id&&depth[j]<0){depth[j]=depth[i]+1;frontier.push(j)}},false)}
  let seed=c.cells[0],best=-1,tie=Infinity;
  for(const i of c.cells){const d=depth[i],t=(i%w-c.cx)**2+(((i/w)|0)-c.cy)**2;if(d>best||d===best&&t<tie){seed=i;best=d;tie=t}}
  c.seed=seed;
  const path=[seed];distance[seed]=0;let max=0;
  for(let q=0;q<path.length;q++){if((q&255)===0)yield;const i=path[q];neighbors(i,j=>{if(ids[j]===c.id&&distance[j]<0){distance[j]=distance[i]+1;max=Math.max(max,distance[j]);path.push(j)}})}
  const size=c.cells.length,delay=size<=4?.72:size<=12?.42:size<=35?.15:0;
  const noiseSeed=c.family*1009+seed, strength=.42+.10*growthNoise(c.family,0,31);
  for(const i of c.cells){
   if(i===seed){arrival[i]=delay;continue}
   const x=i%w,y=(i/w)|0,radial=distance[i]/Math.max(1,max);
   const noise=.42*growthField(x,y,7,noiseSeed)+.23*growthField(x,y,3,noiseSeed+17)+.35*growthNoise(x,y,noiseSeed+71);
   // Keep the interior seed, but introduce early isolated blocks and late
   // pockets. A fixed field keeps the photographic mask exactly in sync.
   const noisy=Math.max(.015,Math.min(.995,radial+strength*(2*noise-1)));
   arrival[i]=delay+(1-delay)*noisy;
  }
 }
 for(const c of components){
  yield;
  if(c.cells.length>9)continue;
  let nearest=-1,best=Infinity,biggest=0;
  for(const i of c.cells){const x=i%w,y=(i/w)|0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const d=dx*dx+dy*dy;if(d===0||d>5)continue;const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h)continue;
   const candidate=components[ids[b*w+a]];
   if(candidate.id===c.id||candidate.family!==c.family||candidate.cells.length<10)continue;
   if(d<best||d===best&&candidate.cells.length>biggest){nearest=candidate.id;best=d;biggest=candidate.cells.length}
  }}
  if(nearest>=0)c.parent=nearest;
 }
 const chunks=new Map(),chunkIds=new Int32Array(n);
 for(const c of components){const k=c.parent;if(!chunks.has(k))chunks.set(k,{id:k,family:c.family,cells:[],edges:[]});const chunk=chunks.get(k);for(const i of c.cells){chunkIds[i]=k;chunk.cells.push(i)}}
 for(const c of chunks.values()){for(const i of c.cells){const x=i%w,y=(i/w)|0;if(y===0||chunkIds[i-w]!==c.id)c.edges.push([x,y,x+1,y]);if(y===h-1||chunkIds[i+w]!==c.id)c.edges.push([x,y+1,x+1,y+1]);if(x===0||chunkIds[i-1]!==c.id)c.edges.push([x,y,x,y+1]);if(x===w-1||chunkIds[i+1]!==c.id)c.edges.push([x+1,y,x+1,y+1])}}
 return {arrival,chunkIds,chunks};
}

function createStudy(root){
 const list=root.querySelector('#atlas-families'),phase=root.querySelector('#atlas-phase'),replay=root.querySelector('#atlas-replay'),allButton=root.querySelector('#atlas-all-colors');
 const mapStatus=root.querySelector('#atlas-map-status'),singleButton=root.querySelector('#atlas-single');
 const map=makeCanvas(),cells=makeCanvas(),textureMask=makeCanvas(),textureSurface=makeCanvas();
 const trailA=makeCanvas(),trailB=makeCanvas(),ta=trailA.getContext('2d'),tb=trailB.getContext('2d');
 const trailComposite=makeCanvas(),tc=trailComposite.getContext('2d');
 let trailMask=null,trailFrameA=null,trailFrameB=null,trailDirty=true,trailBucket=-1,cellFrame=null,texturePixels=null;
 function prepareTrails(){
  trailA.width=trailB.width=trailComposite.width=w;trailA.height=trailB.height=trailComposite.height=h;trailDirty=true;trailBucket=-1;cellFrame=null;texturePixels=null;
  trailMask=new Uint8Array(w*h);trailFrameA=ta.createImageData(w,h);trailFrameB=tb.createImageData(w,h);
  trailFrameA.data.set(tileData.data);trailFrameB.data.set(tileData.data);
  // A stable pseudorandom half of the blocks extend backwards into the optical field.
  for(let i=0;i<trailMask.length;i++){let k=Math.imul(i+1,0x45d9f3b);k=Math.imul(k^(k>>>16),0x45d9f3b);trailMask[i]=(k^(k>>>16))&3;}
 }
 function updateTrails(frame){
  if(!trailMask||trailMask.length!==labels.length)return;
  for(let i=0;i<trailMask.length;i++){
   const k=i*4+3,a=frame.data[k],m=trailMask[i];
   trailFrameA.data[k]=m===0?a:0;trailFrameB.data[k]=m===1?a:0;
  }
  ta.putImageData(trailFrameA,0,0);tb.putImageData(trailFrameB,0,0);trailDirty=true;
 }
 function drawGrowthTrails(ctx,x,y,iw,ih){
  const time=performance.now(),bucket=Math.floor(time/45),now=time/1500,d=Math.min(iw*.065,34),sx=d*w/iw,sy=d*h/ih;
  // Composite square trails at their native lattice resolution, then upscale once.
  // Six low-resolution offsets replace sixteen full-screen image draws.
  if(trailDirty||trailBucket!==bucket){
   trailDirty=false;trailBucket=bucket;tc.clearRect(0,0,w,h);tc.imageSmoothingEnabled=false;
   for(let i=0;i<2;i++){
    const surface=i?trailB:trailA,pulse=.8+.2*Math.sin(now+i*2.7),curvature=Math.sin(now*.73+i*3.1)*.25;
    for(let s=3;s>=1;s--){
     const u=s/3,len=(i?.7:1)*pulse*u;
     tc.globalAlpha=(.09+.29*(1-u))*(.8+.2*Math.sin(now+i));
     tc.drawImage(surface,-Math.round(sx*len),Math.round(sy*len*(1+curvature*u)));
    }
   }
   tc.globalAlpha=1;
  }
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(trailComposite,x,y,iw,ih);ctx.restore();
 }
 const mc=map.getContext('2d'),cc=cells.getContext('2d'),tm=textureMask.getContext('2d'),ts=textureSurface.getContext('2d');
 const fineButton=root.querySelector('#atlas-fine'),largeButton=root.querySelector('#atlas-large'),multiButton=root.querySelector('#atlas-multiple'),modeHint=root.querySelector('#atlas-mode-hint');
 const textureButton=root.querySelector('#atlas-texture'),toggle=root.querySelector('#atlas-mosaic'),pickButton=root.querySelector('#atlas-chunks'),chunkStatus=root.querySelector('#atlas-chunk-status');
 let queue=()=>{},w=0,h=0,labels=null,ranks=null,tileData=null,active=[],buttons=[],groupButtons=[],started=0,growthElapsed=-150,growthLast=null,playing=false,filtering=false,chosen=new Set(),lastFrame=-1,showMosaic=true,phaseName='',cluster=null,chunkMode=false,chunkFiltering=false,chunkPicks=new Set(),hovered=-1,previewHover=false,hoverU=null,hoverV=null,textured=true,textureFrame=-1,arrivalTime=null,schedule=null,fineMode=false,multiple=false,sourceRef=null,groupsRef=null,chunkW=0,chunkH=0,chunkRaster=null,reference=null;
 let familyInterpretations=[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Separate low-resolution optical loss mask. It never modifies specimen pixels or classification.
 const lossMask=document.createElement('canvas'),lossCtx=lossMask.getContext('2d');
 let dropouts=[],nextDropout=0,dropoutTime=0,lossFrame=null,lossBucket=-1,reverseTime=null,reverseArrival=null,reverseTail=0;
 const lossClamp=n=>Math.max(0,Math.min(1,n));
 const lossSmooth=n=>{n=lossClamp(n);return n*n*(3-2*n)};
 const lossHash=(x,y,s)=>{let n=Math.imul(x+731,0x45d9f3b)^Math.imul(y+271,0x27d4eb2d)^Math.imul(s+31,0x165667b1);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
 function lossNoise(x,y,seed){
  const u=Math.floor(x),v=Math.floor(y),a=lossSmooth(x-u),b=lossSmooth(y-v);
  return (lossHash(u,v,seed)*(1-a)+lossHash(u+1,v,seed)*a)*(1-b)+(lossHash(u,v+1,seed)*(1-a)+lossHash(u+1,v+1,seed)*a)*b;
 }
 function resetDropouts(){dropouts=[];nextDropout=0;lossBucket=-1}
 const dropoutReady=()=>!!labels&&reverseTime===null&&!playing&&!filtering&&!chunkFiltering&&!chunkMode&&!showMosaic&&!reduced.matches;
 const lossSize=()=>({mw:Math.min(160,w),mh:Math.max(1,Math.round(h*Math.min(160,w)/w))});
 function tickDropouts(animationTime=performance.now()){
  if(!dropoutReady()){const was=dropouts.length;resetDropouts();return !!was}
  const now=dropoutTime=animationTime;
  if(!nextDropout){nextDropout=now+1200+Math.random()*1800;return false}
  const was=dropouts.length;dropouts=dropouts.filter(e=>now<e.start+e.duration);
  if(now>=nextDropout){
   const {mw,mh}=lossSize();
   if(dropouts.length<2){
    const type=Math.random(),single=type<.13,stretch=type>.57,large=type>.84;
    const rx=single?.65:large?13+Math.random()*6:stretch?10+Math.random()*6:4+Math.random()*7;
    const ry=single?.65:large?7+Math.random()*5:stretch?2.5+Math.random()*3:3+Math.random()*6;
    dropouts.push({start:now,duration:single?4700+Math.random()*2800:11000+Math.random()*5500,
     cx:Math.round(mw*(.09+Math.random()*.82)),cy:Math.round(mh*(.09+Math.random()*.82)),
     rx,ry,angle:Math.random()*Math.PI,seed:Math.floor(Math.random()*1000000),single,
     flickerX:Math.floor(Math.random()*5)-2,flickerY:Math.floor(Math.random()*5)-2,
     driftX:(Math.random()-.5)*4,driftY:(Math.random()-.5)*3});
    lossBucket=-1;
   }
   nextDropout=now+7000+Math.random()*5000;
  }
  if(was!==dropouts.length)lossBucket=-1;
  return !!(was||dropouts.length);
 }
 function drawDropouts(ctx,x,y,iw,ih){
  if(!dropoutReady()||!dropouts.length)return;
  const now=dropoutTime,bucket=Math.floor(now/85),{mw,mh}=lossSize();
  if(lossMask.width!==mw||lossMask.height!==mh||!lossFrame){lossMask.width=mw;lossMask.height=mh;lossFrame=lossCtx.createImageData(mw,mh);lossBucket=-1}
  if(lossBucket!==bucket){
   lossBucket=bucket;const data=lossFrame.data;data.fill(0);
   for(const e of dropouts){
    const t=lossClamp((now-e.start)/e.duration);
    // Gradual pixel-by-pixel signal loss, then gradual reconstruction; no hard cut.
    const envelope=lossSmooth(t/.22)*lossSmooth((1-t)/.23);
    if(envelope<.004)continue;
    const drift=lossSmooth(t),cx=e.cx+drift*e.driftX+(e.single?0:1.6*(lossNoise(t*1.6,e.seed*.017,e.seed)-.5)),
     cy=e.cy+drift*e.driftY+(e.single?0:1.3*(lossNoise(e.seed*.011,t*1.4,e.seed+1)-.5));
    const cs=Math.cos(e.angle),sn=Math.sin(e.angle),bound=Math.ceil(Math.max(e.rx,e.ry)*1.8+3);
    const threshold=(1-envelope)*1.76-.12;
    for(let j=Math.max(0,Math.floor(cy-bound));j<=Math.min(mh-1,Math.ceil(cy+bound));j++)for(let i=Math.max(0,Math.floor(cx-bound));i<=Math.min(mw-1,Math.ceil(cx+bound));i++){
     const px=i-cx,py=j-cy,u=(px*cs+py*sn)/e.rx,v=(-px*sn+py*cs)/e.ry;
     let score;
     if(e.single)score=1-Math.hypot(u,v);
     else{
      // Coherent multiscale noise breaks the envelope into asymmetrical lobes,
      // fissures, fragmented edges and isolated squares; it also evolves over time.
      const n=lossNoise(px*.21+t*.8,py*.21-t*.43,e.seed);
      const detail=lossNoise(px*.68-t*.3,py*.68+t*.59,e.seed+19);
      const shape=Math.hypot(u+(n-.5)*.51,v+(detail-.5)*.26);
      score=1-shape+(n-.5)*1.36+(detail-.5)*.54;
     }
     if(score<=threshold)continue;
     // Return to the discrete optical colour lattice, never a translucent dark mask.
     const k=(j*mw+i)*4,sx=Math.min(w-1,Math.floor((i+.5)*w/mw)),sy=Math.min(h-1,Math.floor((j+.5)*h/mh)),source=(sy*w+sx)*4;
     const flicker=i===Math.round(cx)+e.flickerX&&j===Math.round(cy)+e.flickerY;
     if(flicker&&Math.floor((now-e.start)/1700)%3===1)continue;
     const black=e.single||flicker&&Math.floor((now-e.start)/1700)%3===2;
     data[k]=black?0:tileData.data[source];data[k+1]=black?0:tileData.data[source+1];data[k+2]=black?0:tileData.data[source+2];data[k+3]=255;
    }
   }
   lossCtx.putImageData(lossFrame,0,0);
  }
  ctx.imageSmoothingEnabled=false;ctx.drawImage(lossMask,x,y,iw,ih);
 }
 const selectedBefore=new Set(),selectionStarts=new Map(),selectionReveal=new Float32Array(families.length);
 let selectionBucket=1000;
 function resetSelectionGrowth(){selectedBefore.clear();selectionStarts.clear();selectionReveal.fill(1);selectionBucket=1000}
 function startSelectionGrowth(){
  const now=performance.now();
  for(const id of selectionStarts.keys())if(!chosen.has(id))selectionStarts.delete(id);
  for(const id of chosen)if(!filtering||!selectedBefore.has(id)){if(!reduced.matches)selectionStarts.set(id,now);else selectionStarts.delete(id)}
  selectedBefore.clear();for(const id of chosen)selectedBefore.add(id);
 }
 function selectionTiming(){
  selectionReveal.fill(1);const now=performance.now();let growing=false;
  for(const [id,start] of selectionStarts){const progress=Math.min(1,(now-start)/1150);selectionReveal[id]=progress;if(progress>=1)selectionStarts.delete(id);else growing=true}
  selectionBucket=growing?3000+Math.floor(now/40):1000;return growing;
 }
 function selectionCellVisible(i){const id=labels[i];if(!chosen.has(id))return false;const p=selectionReveal[id];return p>=1||p>0&&arrivalTime[i]<=schedule.starts[id]+p*(schedule.ends[id]-schedule.starts[id])}
 const message=t=>{if(phase.textContent!==t)phase.textContent=t};
 function reset(){resetSelectionGrowth();reverseTime=null;resetDropouts();resetChunks();sourceRef=groupsRef=null;reference=null;cluster=null;schedule=null;arrivalTime=null;chunkRaster=null;chunkW=chunkH=0;textureFrame=-1;playing=false;labels=null;filtering=false;chosen.clear();showMosaic=true;list.replaceChildren();buttons=[];groupButtons=[];allButton.setAttribute('aria-pressed','true');mapStatus.textContent='Preparing colour map…';message('Preparing colour classification…')}
 function replayAnimation(delay=0){resetSelectionGrowth();reverseTime=null;resetDropouts();if(!labels)return;arrivalTime=schedule.times;resetChunks();filtering=false;chosen.clear();playing=!reduced.matches;showMosaic=playing||!textured;toggle.setAttribute('aria-pressed',String(showMosaic));started=performance.now()+(Number.isFinite(delay)?delay:0);growthElapsed=root.dataset.atlasEmbed==='emergence'?180:-150;growthLast=null;lastFrame=textureFrame=-1;phaseName='';if(!playing)message(textured?'Original micrograph':(fineMode?'Complete fine pixel mosaic':'Complete block mosaic'));syncButtons();queue()}
 replay.onclick=replayAnimation;
 textureButton.onclick=()=>{textured=!textured;textureButton.setAttribute('aria-pressed',String(textured));replayAnimation()};
 function setChunkView(){message(showMosaic?'Chunks · pixel mosaic':'Chunks · original micrograph');describeChunk()}
 toggle.onclick=()=>{
  playing=false;filtering=false;chosen.clear();showMosaic=!showMosaic;lastFrame=-1;toggle.setAttribute('aria-pressed',String(showMosaic));syncButtons();
  if(chunkMode)setChunkView();else{resetChunks();message(showMosaic?(fineMode?'Complete fine pixel mosaic':'Complete block mosaic'):'Original micrograph')}
  queue();
 };
 function syncButtons(){
  if(root.dataset.atlasEmbed==='map'){
   const view=filtering?'selection':showMosaic?'full-map':'micrograph';
   root.dataset.diaryMapView=view;
   const next=view==='full-map'?'Micrograph':'Full map';
   if(allButton.textContent!==next)allButton.textContent=next;
  }
  buttons.forEach(({button,id})=>button.setAttribute('aria-pressed',String(filtering&&chosen.has(id))));
  groupButtons.forEach(({button,ids})=>button.setAttribute('aria-pressed',String(filtering&&ids.every(id=>chosen.has(id)))));
  allButton.setAttribute('aria-pressed',String(!filtering&&!chunkFiltering));
  if(!filtering){mapStatus.textContent=root.dataset.atlasEmbed==='map'?(showMosaic?'Full map · '+(fineMode?'high resolution':'low resolution'):'Original micrograph'):'Interpretive colour associations';return}
  if(!chosen.size){mapStatus.textContent='No colours selected';return}
  const pct=(100*active.reduce((sum,{s,id})=>sum+(chosen.has(id)?s.count:0),0)/(reference?.total||w*h)).toFixed(1)+'%';
  const group=groupButtons.find(({ids})=>ids.length===chosen.size&&ids.every(id=>chosen.has(id)));
  mapStatus.textContent=(chosen.size===1?families[[...chosen][0]]:group?group.name:chosen.size+' colours') + ': '+pct+' of image area';
 }
 function updateSelection(){startSelectionGrowth();resetChunks();playing=false;filtering=true;lastFrame=textureFrame=-1;showMosaic=true;toggle.setAttribute('aria-pressed','true');message(chosen.size===0?'No colours selected':chosen.size===active.length?'All colour families selected':chosen.size===1?families[[...chosen][0]]+(fineMode?' · fine surface mask':' · solid block surface'):chosen.size+' colour families selected');syncButtons();queue()}
 function selectGroup(ids){
  if(!filtering)chosen.clear();
  const all=ids.every(id=>chosen.has(id)),exact=all&&chosen.size===ids.length;
  if(!multiple)chosen=new Set(exact?[]:ids);
  else if(all)ids.forEach(id=>chosen.delete(id));else ids.forEach(id=>chosen.add(id));
  updateSelection();
 }
 function selectColour(id){
  if(!filtering)chosen.clear();
  if(multiple){if(chosen.has(id))chosen.delete(id);else chosen.add(id)}
  else{const wasOnly=chosen.size===1&&chosen.has(id);chosen.clear();if(!wasOnly)chosen.add(id)}
  updateSelection();
 }
 multiButton.onclick=()=>{
  setMultiple(!multiple);
 };
 function setMultiple(enabled){
  multiple=enabled;multiButton.setAttribute('aria-pressed',String(multiple));singleButton?.setAttribute('aria-pressed',String(!multiple));
  if(!multiple&&filtering&&chosen.size>1&&chosen.size!==active.length){
   const last=[...chosen].pop();chosen.clear();chosen.add(last);updateSelection();
  }
 }
 if(singleButton)singleButton.onclick=()=>setMultiple(false);
 function switchMode(fine){
  if(fineMode===fine)return;
  const selection=filtering?{ids:[...chosen],all:chosen.size===active.length}:null;
  const chunkState=chunkMode?{picks:[...chunkPicks],mosaic:showMosaic}:null;
  fineMode=fine;fineButton.setAttribute('aria-pressed',String(fine));largeButton.setAttribute('aria-pressed',String(!fine));

  modeHint.textContent=fine?'Fine optical colour masks, using the original high-detail raster.':'Irregular mineral growth, with overlapping colour and texture waves.';
  const wasMosaic=showMosaic;
  if(sourceRef)prepare(sourceRef,groupsRef,selection,chunkState);
  if(root.dataset.atlasEmbed==='map'&&!selection){playing=false;showMosaic=wasMosaic;syncButtons();queue()}
 }
 fineButton.onclick=()=>switchMode(true);largeButton.onclick=()=>switchMode(false);
 allButton.onclick=()=>{if(!labels)return;const mosaic=root.dataset.atlasEmbed==='map'&&(filtering||!showMosaic);resetSelectionGrowth();resetChunks();playing=false;filtering=false;chosen.clear();showMosaic=mosaic;lastFrame=textureFrame=-1;toggle.setAttribute('aria-pressed',String(mosaic));message(mosaic?'Full pixel map':'Original micrograph');syncButtons();queue()};
 function resetChunks(){chunkMode=false;chunkFiltering=false;chunkPicks.clear();hovered=-1;previewHover=false;hoverU=hoverV=null;pickButton.setAttribute('aria-pressed','false');chunkStatus.textContent='Hover or select chunks. Use Pixels to switch the background.';lastFrame=-1}
 function describeChunk(){if(!cluster)return;const c=cluster.chunks.get(hovered);const total=chunkPicks.size;chunkStatus.textContent=(total?total+' selected · ':'')+(c?families[c.family]+' chunk '+(c.id+1)+' · '+c.cells.length+' blocks':'Hover or click to outline a chunk. Pixels switches the background.')}
 function beginChunks(picks=[]){
  if(playing)showMosaic=!textured;
  playing=false;filtering=false;chosen.clear();chunkMode=true;chunkPicks=new Set(picks.filter(id=>cluster.chunks.has(id)));chunkFiltering=chunkPicks.size>0;hovered=-1;lastFrame=-1;
  toggle.setAttribute('aria-pressed',String(showMosaic));pickButton.setAttribute('aria-pressed','true');syncButtons();setChunkView();queue();
 }
 pickButton.onclick=()=>{if(!cluster)return;if(chunkMode){resetChunks();message(showMosaic?(fineMode?'Complete fine pixel mosaic':'Complete block mosaic'):'Original micrograph');queue()}else beginChunks()};
 function pointId(u,v){return cluster&&u!=null&&v!=null?cluster.chunkIds[Math.min(chunkH-1,Math.max(0,Math.floor(v*chunkH)))*chunkW+Math.min(chunkW-1,Math.max(0,Math.floor(u*chunkW)))]:-1}
 function hover(u,v,preview=false,silent=false){
  const id=pointId(u,v),showPreview=id>=0,changed=id!==hovered||previewHover!==showPreview;
  previewHover=showPreview;hovered=id;hoverU=u;hoverV=v;
  if(changed){if(chunkMode)describeChunk();if(!silent)queue()}
 }
 function clearRegion(){hovered=-1;previewHover=false;hoverU=hoverV=null;if(chunkPicks.size||chunkFiltering){chunkPicks.clear();chunkFiltering=false;lastFrame=-1}if(chunkMode)describeChunk();queue()}
 function hoverInfo(){
  if(!cluster||hovered<0||(!chunkMode&&!previewHover))return null;
  const c=cluster.chunks.get(hovered);if(!c)return null;
  let name=null,best=Infinity;
  for(const group of groupsRef||[])for(const [u,v] of group.points){
   if(pointId(u,v)!==hovered)continue;
   const d=Math.hypot(u-hoverU,v-hoverV);if(d<best){best=d;name=group.name}
  }
  const file=root.dataset.specimenFile;
  if(!name||!hasChemicalFormula(name,file))name=familyInterpretations[c.family]||specimenCandidates(file)[0];
  return {name,family:families[c.family]};
 }
 function pick(u,v){if(!chunkMode||!cluster)return;const id=pointId(u,v);if(id<0)return;if(chunkPicks.has(id))chunkPicks.delete(id);else chunkPicks.add(id);chunkFiltering=chunkPicks.size>0;lastFrame=-1;describeChunk();queue()}
 let hoverPaths=new Map(),hoverPathCluster=null,hoverPathKey='';
 function drawHover(ctx,x,y,iw,ih,guideAlpha=1,project=(a,b)=>[a,b],key=''){
  if((!chunkMode&&!previewHover)||!cluster)return;
  if(hoverPathCluster!==cluster||hoverPathKey!==key){hoverPathCluster=cluster;hoverPathKey=key;hoverPaths.clear()}
  const ids=new Set(chunkMode?chunkPicks:[]);if(hovered>=0)ids.add(hovered);
  ctx.save();ctx.globalAlpha*=guideAlpha;ctx.strokeStyle='#fff';ctx.lineWidth=showMosaic?1:3;ctx.lineJoin='round';
  for(const id of ids){const c=cluster.chunks.get(id);if(!c)continue;let path=hoverPaths.get(id);
   if(!path){path=new Path2D();const vertices=new Map(),vertex=(a,b)=>{const k=b*(chunkW+1)+a;if(!vertices.has(k))vertices.set(k,project(x+a*iw/chunkW,y+b*ih/chunkH));return vertices.get(k)};for(const [a,b,d,e] of c.edges){path.moveTo(...vertex(a,b));path.lineTo(...vertex(d,e))}if(hoverPaths.size>320)hoverPaths.delete(hoverPaths.keys().next().value);hoverPaths.set(id,path)}
   ctx.stroke(path);
  }
  ctx.restore();
 }
 // The original high-detail optical raster is the authoritative classification
 // for both displays. Associations and percentages are inferred once per sample.
 function* buildReference(source,groups){
  const scale=320/Math.max(source.width,source.height),rw=Math.max(1,Math.round(source.width*scale)),rh=Math.max(1,Math.round(source.height*scale));
  const raster=makeCanvas();raster.width=rw;raster.height=rh;
  const rc=raster.getContext('2d',{willReadFrequently:true});rc.imageSmoothingEnabled=true;rc.drawImage(source,0,0,rw,rh);
  const tiles=rc.getImageData(0,0,rw,rh),total=rw*rh,ids=new Uint8Array(total),arrival=new Float32Array(total);
  const stats=families.map(()=>({count:0,sum:[0,0,0],names:new Map()}));
  for(let i=0;i<total;i++){
   if((i&1023)===0)yield;
   const j=i*4,r=tiles.data[j],g=tiles.data[j+1],b=tiles.data[j+2],id=classifyFine(r,g,b);
   ids[i]=id;arrival[i]=growthNoise(i%rw,(i/rw)|0,id+173);
   const t=stats[id];t.count++;t.sum[0]+=r;t.sum[1]+=g;t.sum[2]+=b;tiles.data[j+3]=255;
  }
  for(const group of groups)for(const [u,v] of group.points){
   const x=Math.max(0,Math.min(rw-1,Math.floor(u*rw))),y=Math.max(0,Math.min(rh-1,Math.floor(v*rh))),t=stats[ids[y*rw+x]];
   t.names.set(group.name,(t.names.get(group.name)||0)+1);
  }
  const swatches=root.dataset.atlasEmbed==='emergence' ? [] : yield* representativeSwatches(
   source.getContext('2d').getImageData(0,0,source.width,source.height).data,
   source.width,source.height,classifyFine
  );
  return {w:rw,h:rh,total,ids,tiles,arrival,stats,swatches};
 }
 function prepare(...args){
  for(const _ of prepareSteps(...args)){ /* Synchronous callers already own the current study. */ }
 }
 async function prepareSliced(source,groups,entryDelay,waitForIdle){
  const steps=prepareSteps(source,groups,null,null,entryDelay);
  let start=performance.now(),longest=0;
  for(const _ of steps){
   const elapsed=performance.now()-start;
   if(elapsed<6)continue;
   longest=Math.max(longest,elapsed);
   await waitForIdle();
   start=performance.now();
  }
  root.dataset.studyLongestSliceMs=String(Math.round(Math.max(longest,performance.now()-start)));
 }
 function* prepareSteps(source,groups,selection=null,chunkState=null,entryDelay=0){
  resetSelectionGrowth();reverseTime=null;resetDropouts();sourceRef=source;groupsRef=groups;resetChunks();cluster=null;schedule=null;lastFrame=textureFrame=-1;
  if(!reference)reference=yield* buildReference(source,groups);
  const master=reference;
  let localArrival;
  {
  // Coarse blocks are aggregated from the same authoritative optical labels,
  // then smoothed for solid, coherent growth regions. No second classifier.
  w=128;h=Math.max(1,Math.round(w*source.height/source.width));
  map.width=cells.width=textureMask.width=w;map.height=cells.height=textureMask.height=h;
  const n=w*h;
  labels=new Uint8Array(n);ranks=new Uint8Array(n);
  const local=new Uint8Array(n*3),evidence=new Float32Array(n*families.length);
  const renderStats=families.map(()=>({count:0,sum:[0,0,0]}));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if((x&15)===0)yield;
   const i=y*w+x,rs=[],gs=[],bs=[],examples=[],votes=new Float32Array(families.length);
   for(let b=0;b<7;b++)for(let a=0;a<7;a++){
    const sx=Math.min(master.w-1,Math.floor((x+(a+.5)/7)*master.w/w)),sy=Math.min(master.h-1,Math.floor((y+(b+.5)/7)*master.h/h)),k=sy*master.w+sx,j=k*4;
    const r=master.tiles.data[j],g=master.tiles.data[j+1],b2=master.tiles.data[j+2],id=master.ids[k],chroma=Math.max(r,g,b2)-Math.min(r,g,b2);
    rs.push(r);gs.push(g);bs.push(b2);examples.push([r,g,b2,id]);evidence[i*families.length+id]++;
    votes[id]+=id===10?.72:1+chroma/255*.40;
   }
   rs.sort((a,b)=>a-b);gs.sort((a,b)=>a-b);bs.sort((a,b)=>a-b);
   const r=rs[24],g=gs[24],b=bs[24];local.set([r,g,b],i*3);
   // Find the existing reference sample nearest the robust RGB median, rather
   // than inventing a new class by reclassifying the mixed block.
   let medianClass=examples[0][3],best=Infinity;
   for(const [a,d,e,id] of examples){const dist=(a-r)**2+(d-g)**2+(e-b)**2;if(dist<best){best=dist;medianClass=id}}
   votes[medianClass]+=5;
   let id=medianClass;for(let k=0;k<votes.length;k++)if(votes[k]>votes[id])id=k;
   labels[i]=id;ranks[i]=((Math.imul(i+1,2654435761)>>>16)&255);
  }
  // Weighted local mode reduces optical speckle without leaving unassigned cells.
  for(let pass=0;pass<3;pass++){
   const next=labels.slice();
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if((x&31)===0)yield;
    const i=y*w+x,old=labels[i],votes=new Float32Array(families.length);let total=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
     if(!dx&&!dy)continue;const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h)continue;
     const k=b*w+a,t=Math.max(Math.abs(dx),Math.abs(dy))===1?2:1;
     const difference=Math.hypot(local[i*3]-local[k*3],local[i*3+1]-local[k*3+1],local[i*3+2]-local[k*3+2]);
     const weight=t*(difference>110?.60:1);votes[labels[k]]+=weight;total+=weight;
    }
    let best=old;for(let k=0;k<votes.length;k++)if(votes[k]>votes[best])best=k;
    if(best!==old&&votes[best]>total*.56&&votes[best]>votes[old]*1.45)next[i]=best;
   }
   labels=next;
  }
  // Remove small enclosed holes/islands by replacing them with their dominant
  // adjacent family. All replacements are simultaneous and preserve full coverage.
  for(let pass=0;pass<2;pass++){
   const seen=new Uint8Array(n),next=labels.slice();
   for(let seed=0;seed<n;seed++){
    if((seed&255)===0)yield;
    if(seen[seed])continue;const id=labels[seed],region=[seed],border=new Uint16Array(families.length);let boundary=0;seen[seed]=1;
    for(let q=0;q<region.length;q++){
     if((q&255)===0)yield;
     const i=region[q],x=i%w,y=Math.floor(i/w);
     for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
      if(a<0||a>=w||b<0||b>=h)continue;const k=b*w+a;
      if(labels[k]===id){if(!seen[k]){seen[k]=1;region.push(k)}}else{border[labels[k]]++;boundary++}
     }
    }
    if(region.length>12||!boundary)continue;
    let best=0;for(let k=1;k<border.length;k++)if(border[k]>border[best])best=k;
    if(border[best]>=boundary*.58)for(const i of region)next[i]=best;
   }
   labels=next;
  }
  // A rare reference family can vanish during spatial averaging. Preserve
  // its best supported coarse cell so every visible legend swatch remains usable.
  const coarseCounts=new Uint32Array(families.length);for(const id of labels)coarseCounts[id]++;
  for(let id=0;id<families.length;id++){
   if(!master.stats[id].count||coarseCounts[id])continue;
   let best=-1,score=0;
   for(let i=0;i<n;i++){
    const support=evidence[i*families.length+id];
    if(support>score&&coarseCounts[labels[i]]>1){best=i;score=support}
   }
   if(best>=0){coarseCounts[labels[best]]--;labels[best]=id;coarseCounts[id]++}
  }
  cluster=yield* identifyChunks(labels,w,h);localArrival=cluster.arrival;
  for(let i=0;i<n;i++){const t=renderStats[labels[i]];t.count++;for(let c=0;c<3;c++)t.sum[c]+=local[i*3+c]}
  // Solid pixel fills retain block variation but don't expose dark texture holes.
  const averages=renderStats.map(t=>t.sum.map(v=>t.count?v/t.count:0));
  const filled=mc.createImageData(w,h);
  for(let i=0;i<n;i++){
   const id=labels[i],a=averages[id],j=i*4;
   for(let c=0;c<3;c++)filled.data[j+c]=Math.round(a[c]*.70+local[i*3+c]*.30);
   filled.data[j+3]=255;
  }
  tileData=filled;mc.putImageData(filled,0,0);
  }
  chunkW=w;chunkH=h;
  if(fineMode){
   w=master.w;h=master.h;
   map.width=cells.width=textureMask.width=w;map.height=cells.height=textureMask.height=h;
   labels=master.ids;tileData=master.tiles;localArrival=master.arrival;
   mc.putImageData(tileData,0,0);
  }
  // Both modes share the coarse connected chunks, and the same reference
  // legend. Only the displayed raster and its growth schedule differ.
  chunkRaster=fineMode?Int32Array.from(labels,(_,i)=>cluster.chunkIds[Math.min(chunkH-1,Math.floor((((i/w)|0)+.5)*chunkH/h))*chunkW+Math.min(chunkW-1,Math.floor((i%w+.5)*chunkW/w))]):cluster.chunkIds;
  const n=master.total;
  active=master.stats.map((s,id)=>({s,id})).filter(t=>t.s.count>0);
  const rendered=new Set(labels);
  schedule=yield* scheduleGrowth(labels,active.filter(({id})=>rendered.has(id)),localArrival);arrivalTime=schedule.times;prepareTrails();
  // Give coincident seed pixels independent sub-unit disappearance times.
  // Reserve about 300 ms for the last discrete blocks, not a full-image fade.
  reverseTail=300/schedule.unit;
  reverseArrival=Float32Array.from(arrivalTime,(t,i)=>t-Math.max(0,1-t/(reverseTail*1.6))*reverseTail*(.12+.78*growthNoise(i%w,(i/w)|0,991)));
  const swatches=master.swatches;
  // A global optical colour mask appears once, under the strongest registered
  // association. Shared colours are not mineral-specific chemical detections.
  const grouped=new Map(),file=root.dataset.specimenFile;
  // Ambiguous optical classes are assigned a provisional mineral from the
  // specimen's plausible inventory, using nearest registered colour evidence.
  // This is an artistic association, not a mineralogical diagnosis.
  const possible=specimenCandidates(file),valid=(name)=>hasChemicalFormula(name,file)&&!/^Optical|^Unassigned/.test(name);
  const mean=s=>s.count?s.sum.map(v=>v/s.count):[0,0,0];
  const ranked=master.stats.map(s=>[...s.names.entries()].filter(([name])=>valid(name)).sort((a,b)=>b[1]-a[1]));
  const anchors=master.stats.flatMap((s,id)=>ranked[id].length?[{name:ranked[id][0][0],rgb:mean(s),weight:ranked[id][0][1]}]:[]);
  familyInterpretations=master.stats.map((s,id)=>{
   if(ranked[id].length)return ranked[id][0][0];
   const rgb=mean(s);let best=null,score=Infinity;
   for(const anchor of anchors){const d=rgb.reduce((sum,v,i)=>sum+(v-anchor.rgb[i])**2,0)/(1+Math.min(5,anchor.weight)*.035);if(d<score){score=d;best=anchor.name}}
   return best||possible[id%possible.length];
  });
  for(const entry of [...active].sort((a,b)=>b.s.count-a.s.count||a.id-b.id)){
   const name=familyInterpretations[entry.id]||possible[0];
   if(!grouped.has(name))grouped.set(name,{name,entries:[],count:0});
   const group=grouped.get(name);group.entries.push(entry);group.count+=entry.s.count;
  }
  list.replaceChildren();buttons=[];groupButtons=[];
  for(const group of [...grouped.values()].sort((a,b)=>b.count-a.count)){
   const row=document.createElement('div');row.className='tr-compact-row';if(group.entries.length>=5)row.classList.add('tr-compact-wide');
   const groupButton=document.createElement('button');groupButton.type='button';groupButton.className='tr-compact-group';groupButton.textContent=group.name;groupButton.setAttribute('aria-pressed','false');
   const ids=group.entries.map(({id})=>id);groupButton.title='Interpretive mineral association; reveal colour masks';groupButton.onclick=()=>selectGroup(ids);
   const formula=document.createElement('span');formula.className='tr-compact-formula';formula.textContent=mineralFormula(group.name,file);formula.hidden=!formula.textContent;
   const squares=document.createElement('div');squares.className='tr-compact-swatches';
   for(const {s,id} of group.entries){
    const button=document.createElement('button');button.type='button';button.className='tr-compact-swatch';button.setAttribute('aria-pressed','false');
    button.style.setProperty('--sample-color','rgb('+(swatches[id]||s.sum.map(v=>Math.round(v/s.count))).join(',')+')');
    const label=families[id]+' · '+(100*s.count/n).toFixed(1)+'%';button.title=label;button.setAttribute('aria-label',label);
    button.onclick=()=>selectColour(id);const item=document.createElement('div');item.className='tr-compact-swatch-item';const pct=document.createElement('span');pct.className='tr-compact-percent';pct.textContent=(100*s.count/n).toFixed(1)+'%';item.append(button,pct);squares.append(item);buttons.push({button,id});
   }
   row.append(groupButton,formula,squares);list.append(row);groupButtons.push({button:groupButton,ids,name:group.name});
  }
  if(chunkState){showMosaic=chunkState.mosaic;beginChunks(chunkState.picks)}
  else if(selection){chosen=new Set(active.filter(({id})=>selection.all||selection.ids.includes(id)).map(({id})=>id));updateSelection()}
  else replayAnimation(entryDelay);
 }
 // Draw the same growth field half a growth unit later, using it as a
 // binary alpha mask for the original photograph. The block coordinates
 // and propagation paths are identical; no opacity fade is used.
 function drawTexture(ctx,source,x,y,iw,ih,time,selection=false){
  if(time<0&&!selection)return;
  const sw=Math.min(source.width,Math.max(1,Math.ceil(iw*Math.min(devicePixelRatio||1,2)))),sh=Math.max(1,Math.round(sw*source.height/source.width));
  if(textureSurface.width!==sw||textureSurface.height!==sh){textureSurface.width=sw;textureSurface.height=sh;textureFrame=-1}
  const bucket=selection?selectionBucket:Math.floor(time*64);
  if(textureFrame!==bucket){
   textureFrame=bucket;
   const mask=texturePixels&&texturePixels.width===w&&texturePixels.height===h?texturePixels:(texturePixels=tm.createImageData(w,h));
   for(let i=0;i<labels.length;i++)mask.data[i*4+3]=(selection?selectionCellVisible(i):arrivalTime[i]<=time)?255:0;
   tm.putImageData(mask,0,0);
   ts.globalCompositeOperation='source-over';ts.clearRect(0,0,sw,sh);
   ts.imageSmoothingEnabled=false;ts.drawImage(textureMask,0,0,sw,sh);
   ts.globalCompositeOperation='source-in';ts.imageSmoothingEnabled=true;ts.drawImage(source,0,0,sw,sh);ts.globalCompositeOperation='source-over';
  }
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(textureSurface,x,y,iw,ih);ctx.restore();
 }
 function draw(ctx,source,x,y,iw,ih,guideAlpha=1){
  if(!labels){ctx.drawImage(source,x,y,iw,ih);return}
  let time=-1;const selecting=filtering&&selectionTiming();
  if(playing){
   const now=performance.now();
   if(now>=started){if(growthLast!==null)growthElapsed+=Math.min(40,Math.max(0,now-growthLast));growthLast=now}
   time=growthElapsed/schedule.unit;
   const end=schedule.end+(textured?TEXTURE_LAG:0);
   if(time>=end){
    playing=false;showMosaic=!textured;toggle.setAttribute('aria-pressed',String(showMosaic));message(textured?'Original micrograph':(fineMode?'Complete fine pixel mosaic':'Complete block mosaic'));syncButtons();
   }else if(time<0)message('Preparing reconstruction…');
   else{
    const wave=t=>active.filter(({id})=>schedule.starts[id]<=t&&t<=schedule.ends[id]).map(({id})=>families[id].toLowerCase()).join(' / ');
    const growing=wave(time),texturing=textured?wave(time-TEXTURE_LAG):'';
    message((growing?'Growing '+growing:'')+(growing&&texturing?' · ':'')+(texturing?'Revealing '+texturing+' texture':'')||'Reconstructing…');
   }
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(chunkMode&&!showMosaic){ctx.imageSmoothingEnabled=true;ctx.drawImage(source,x,y,iw,ih);ctx.restore();return}
  if(!playing&&!filtering&&!chunkFiltering){ctx.imageSmoothingEnabled=!showMosaic;ctx.drawImage(showMosaic?map:source,x,y,iw,ih);if(!showMosaic)drawDropouts(ctx,x,y,iw,ih);ctx.restore();return}
  ctx.fillStyle='#000';ctx.fillRect(x,y,iw,ih);
  if(!playing){ctx.imageSmoothingEnabled=true;ctx.drawImage(source,x,y,iw,ih);ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(0,0,0,.87)';ctx.fillRect(x,y,iw,ih)}
  if(fineMode&&filtering&&!playing){drawTexture(ctx,source,x,y,iw,ih,0,true)}
  else if(time>=0||filtering||chunkFiltering){
   const bucket=chunkFiltering?2000:filtering?selectionBucket:Math.min(active.length*64,Math.floor(time*64));
   if(lastFrame!==bucket){
    lastFrame=bucket;
    const frame=cellFrame&&cellFrame.width===w&&cellFrame.height===h?cellFrame:(cellFrame=cc.createImageData(w,h));frame.data.set(tileData.data);
    for(let i=0;i<labels.length;i++)frame.data[i*4+3]=chunkFiltering?(chunkPicks.has(chunkRaster[i])?255:0):filtering?(selectionCellVisible(i)?255:0):(arrivalTime[i]<=time?255:0);
    cc.putImageData(frame,0,0);if(playing)updateTrails(frame);
   }
   if(playing&&!reduced.matches)drawGrowthTrails(ctx,x,y,iw,ih);
   ctx.drawImage(cells,x,y,iw,ih);
  }
  if(playing&&textured)drawTexture(ctx,source,x,y,iw,ih,time-TEXTURE_LAG);
  ctx.restore();if(playing||selecting)queue();
 }
 function reverseDraw(ctx,source,x,y,iw,ih,progress){
  if(!labels||!schedule)return;
  resetDropouts();const total=schedule.end+TEXTURE_LAG;reverseTime=total-lossClamp(progress)*(total+reverseTail);
  if(progress>=1)return;
  const time=reverseTime,bucket=100000+Math.floor(time*128);
  if(lastFrame!==bucket){
   lastFrame=bucket;
   const frame=cellFrame&&cellFrame.width===w&&cellFrame.height===h?cellFrame:(cellFrame=cc.createImageData(w,h));frame.data.set(tileData.data);
   for(let i=0;i<labels.length;i++)frame.data[i*4+3]=reverseArrival[i]<=time?255:0;
   cc.putImageData(frame,0,0);updateTrails(frame);
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  drawGrowthTrails(ctx,x,y,iw,ih);ctx.drawImage(cells,x,y,iw,ih);
  if(textured)drawTexture(ctx,source,x,y,iw,ih,time-TEXTURE_LAG);
  ctx.restore();
 }
 // A single continuous edge effect begins with each actual growth block.
 function edgeColor(u,v){
  if(!tileData)return null;const i=(Math.min(h-1,Math.max(0,Math.floor(v*h)))*w+Math.min(w-1,Math.max(0,Math.floor(u*w))))*4;return [tileData.data[i],tileData.data[i+1],tileData.data[i+2]];
 }
 function edgeAge(u,v){
  if(!schedule||!textured||filtering||chunkFiltering||chunkMode||reduced.matches)return -1;
  const elapsed=reverseTime===null?(playing?growthElapsed:(schedule.end+TEXTURE_LAG)*schedule.unit+1400):reverseTime*schedule.unit;
  const i=Math.min(h-1,Math.max(0,Math.floor(v*h)))*w+Math.min(w-1,Math.max(0,Math.floor(u*w)));
  const age=elapsed-(reverseTime===null?arrivalTime[i]:reverseArrival[i])*schedule.unit;
  return reverseTime!==null&&age>=0?age+1400*Math.max(0,reverseTime)/(schedule.end+TEXTURE_LAG):age;
 }
 return {pauseClock:()=>{growthLast=null},connect:fn=>queue=fn,reset,prepare,prepareSliced,draw,reverseDraw,resetDropouts,tickDropouts,hover,clearRegion,hoverInfo,drawHover,pick,startEntry:replayAnimation,completeEntry:()=>{if(!labels)return;playing=false;showMosaic=!textured;syncButtons();toggle.setAttribute('aria-pressed',String(showMosaic));lastFrame=textureFrame=-1;message(textured?'Original micrograph':'Complete block mosaic');syncButtons()},isGrowing:()=>playing,edgeColor,edgeAge,hasEdgeTrails:()=>!!schedule&&textured&&!filtering&&!chunkFiltering&&!chunkMode&&(playing||!showMosaic),isFullImage:()=>!playing&&!filtering&&!chunkFiltering&&!chunkMode&&!showMosaic,gridSize:()=>({w:w||128,h:h||128}),suppressRegistered:()=>playing||showMosaic||filtering||chunkMode};
}
const root=document.querySelector('#minerals');
const embeddedViews = ['emergence', 'chromatic', 'map', 'elements'];
const requestedView = new URLSearchParams(location.search).get('view');
const embedded = document.body.classList.contains('tr-atlas-study');
const view = embeddedViews.includes(requestedView) ? requestedView : 'emergence';
if (embedded) {
 document.body.dataset.atlasEmbed = view;
 root.dataset.atlasEmbed = view;
 if(view==='emergence'&&new URLSearchParams(location.search).get('sample')==='garnet')root.dataset.diarySpecimen='garnet';
 root.querySelector('#atlas-specimen').disabled = true;
 if (view === 'map') root.dataset.analysisTab = 'material';
 else root.querySelector('#atlas-image').removeAttribute('tabindex');
}
if (embedded && window.parent !== window) {
 const grid = root.querySelector('.tr-instrument-grid');
 const report = () => {
  if (!root.dataset.studyPainted) return;
  const height = view === 'map' ? Math.ceil(grid.getBoundingClientRect().bottom + 12) : 0;
  window.parent.postMessage({ type: 'dunite-study-ready', height }, location.origin);
 };
 window.addEventListener('dunite-study-painted', report, { once: true });
 if (view === 'map' && 'ResizeObserver' in window) {
  const sizeObserver = new ResizeObserver(report);
  sizeObserver.observe(grid);
  window.addEventListener('pagehide', () => sizeObserver.disconnect(), { once: true });
 }
}
installMineralAtlas(root, embedded && (view === 'chromatic' || view === 'elements') ? null : createStudy(root));

// Shared site preferences and soundtrack, without routing to App setup.
if(!embedded)installSoundscape();
const menuToggle=document.querySelector('#tr-menu-toggle'),menuPanel=document.querySelector('#tr-menu-panel'),publicMenu=document.querySelector('#tr-public-menu');
if(menuToggle&&menuPanel){
 const soundButton=document.querySelector('#tr-menu-sound'),languageButton=document.querySelector('#tr-menu-language'),languages=document.querySelector('#tr-menu-languages');
 const labels={
  en:['Home','Project','Appalachian Diaries','Mineral Atlas','Ulu Studio','Sound','On','Off','Language','English'],
  fr:['Accueil','Projet','Carnets des Appalaches','Atlas minéral','Atelier Ulu','Son','Oui','Non','Langue','Français'],
  tr:['Ana sayfa','Proje','Apalaş Günlükleri','Mineral Atlası','Ulu Stüdyosu','Ses','Açık','Kapalı','Dil','Türkçe'],
  zh:['首页','项目','阿巴拉契亚日记','矿物图谱','Ulu 工作室','声音','开启','关闭','语言','中文']
 };
 const refresh=()=>{
  const lang=localStorage.getItem('tr-language')||'en',t=labels[lang]||labels.en,on=localStorage.getItem('tr-sound')==='on';
  const brand=document.querySelector('.tr-public-header .tr-brand-glyphs');if(brand){const names={en:'ᎢᏲᎥᏁᏥᎥᏁᎶ ᎡᎾᏟᏥᎦ',fr:'Roches pensantes',tr:'Düşünen Kayalar',zh:'思考的岩石'},isEnglish=!names[lang]||lang==='en';if(brand.textContent!==(names[lang]||names.en))brand.textContent=names[lang]||names.en;brand.classList.toggle('tr-latin-title',!isEnglish);brand.parentElement.setAttribute('aria-label',isEnglish?'Thinking Rocks':names[lang]);}
  ['home','project','archive','atlas','studio'].forEach((key,i)=>{const a=menuPanel.querySelector('[data-public-label="'+key+'"]'),b=document.querySelector('[data-desktop-label="'+key+'"]');if(a&&a.textContent!==t[i])a.textContent=t[i];if(b){b.setAttribute('aria-label',t[i]);if(b.textContent!==t[i])b.textContent=t[i]}});
  const settings=({en:'Settings',fr:'Réglages',tr:'Ayarlar',zh:'设置'})[lang]||'Settings';for(const e of document.querySelectorAll('[data-public-label="controls"],[data-desktop-label="controls"]')){e.setAttribute('aria-label',settings);if(e.textContent!==settings)e.textContent=settings;}
  document.dispatchEvent(new Event('atlas-header-changed'));
  soundButton.textContent=t[5]+': '+t[on?6:7];soundButton.setAttribute('aria-pressed',String(on));
  languageButton.textContent=t[8]+': '+t[9];
  languages.querySelectorAll('[data-public-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.publicLang===(labels[lang]?lang:'en'))));
 };
 const setLanguages=open=>{languageButton.setAttribute('aria-expanded',String(open));languages.hidden=!open;languages.inert=!open};
 const setMenu=open=>{menuToggle.setAttribute('aria-expanded',String(open));menuPanel.hidden=!open;menuPanel.inert=!open;if(!open)setLanguages(false);else refresh()};
 menuToggle.addEventListener('click',()=>setMenu(menuPanel.hidden));
 soundButton.addEventListener('click',()=>{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');refresh();document.dispatchEvent(new Event('public-preferences'));});
 languageButton.addEventListener('click',()=>setLanguages(languages.hidden));
 languages.querySelectorAll('[data-public-lang]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('tr-language',b.dataset.publicLang);refresh();setLanguages(false);languageButton.focus();document.dispatchEvent(new Event('public-preferences'))}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menuPanel.hidden){if(!languages.hidden){setLanguages(false);languageButton.focus()}else{setMenu(false);menuToggle.focus()}}});
 document.addEventListener('pointerdown',e=>{if(!menuPanel.hidden&&!publicMenu.contains(e.target))setMenu(false)});
 window.addEventListener('storage',e=>{if(e.key==='tr-language'||e.key==='tr-sound'){refresh();document.dispatchEvent(new Event('public-preferences'))}});
 setMenu(false);refresh();startSoundscape();
}

