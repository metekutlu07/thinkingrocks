import {installMineralAtlas} from '/mineral-atlas-blocks.js?v=1';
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
const makeCanvas=()=>document.createElement('canvas');
function createStudy(root){
 const list=root.querySelector('#atlas-families'),phase=root.querySelector('#atlas-phase'),replay=root.querySelector('#atlas-replay'),allButton=root.querySelector('#atlas-all-colors');
 const map=makeCanvas(),cells=makeCanvas();
 const mc=map.getContext('2d'),cc=cells.getContext('2d');
 const toggle=root.querySelector('#atlas-mosaic');
 let queue=()=>{},w=0,h=0,labels=null,ranks=null,tileData=null,active=[],buttons=[],started=0,playing=false,filtering=false,chosen=new Set(),lastFrame=-1,showMosaic=true,phaseName='';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const message=t=>{if(phase.textContent!==t)phase.textContent=t};
 function reset(){playing=false;labels=null;filtering=false;chosen.clear();showMosaic=true;list.replaceChildren();allButton.textContent='Select all';allButton.setAttribute('aria-pressed','false');message('Preparing colour classification…')}
 function replayAnimation(){if(!labels)return;filtering=false;chosen.clear();showMosaic=true;toggle.setAttribute('aria-pressed','true');playing=!reduced.matches;started=performance.now();lastFrame=-1;phaseName='';if(!playing)message('Full colour reconstruction');syncButtons();queue()}
 replay.onclick=replayAnimation;
 toggle.onclick=()=>{playing=false;filtering=false;chosen.clear();showMosaic=!showMosaic;toggle.setAttribute('aria-pressed',String(showMosaic));syncButtons();message(showMosaic?'Complete block mosaic':'Original micrograph');queue()};
 function syncButtons(){buttons.forEach(({button,id})=>button.setAttribute('aria-pressed',String(filtering&&chosen.has(id))));const all=filtering&&active.length>0&&chosen.size===active.length;allButton.setAttribute('aria-pressed',String(all));allButton.textContent=all?'Clear all':'Select all'}
 function updateSelection(){playing=false;filtering=true;lastFrame=-1;showMosaic=true;toggle.setAttribute('aria-pressed','true');message(chosen.size===0?'No colours selected':chosen.size===active.length?'All colour families selected':chosen.size===1?families[[...chosen][0]]+' · solid block surface':chosen.size+' colour families selected');syncButtons();queue()}
 allButton.onclick=()=>{if(!labels)return;if(chosen.size===active.length&&filtering)chosen.clear();else{chosen.clear();active.forEach(({id})=>chosen.add(id))}updateSelection()};
 function prepare(source,groups){
  // Match the outline instrument's 128-column grid, including its aspect ratio.
  w=128;h=Math.max(1,Math.round(w*source.height/source.width));
  map.width=cells.width=w;map.height=cells.height=h;
  const raw=source.getContext('2d').getImageData(0,0,source.width,source.height).data,n=w*h;
  labels=new Uint8Array(n);ranks=new Uint8Array(n);tileData=cc.createImageData(w,h);
  const local=new Uint8Array(n*3);
  const stats=families.map(()=>({count:0,sum:[0,0,0],names:new Map()}));
  // Robust block median and colour-family voting across 49 sub-samples.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,rs=[],gs=[],bs=[],votes=new Float32Array(families.length);
   for(let b=0;b<7;b++)for(let a=0;a<7;a++){
    const sx=Math.min(source.width-1,Math.floor((x+(a+.5)/7)*source.width/w)),sy=Math.min(source.height-1,Math.floor((y+(b+.5)/7)*source.height/h)),j=(sy*source.width+sx)*4,r=raw[j],g=raw[j+1],b2=raw[j+2];
    rs.push(r);gs.push(g);bs.push(b2);const id=classify(r,g,b2),chroma=Math.max(r,g,b2)-Math.min(r,g,b2);
    votes[id]+=id===10?.72:1+chroma/255*.40;
   }
   rs.sort((a,b)=>a-b);gs.sort((a,b)=>a-b);bs.sort((a,b)=>a-b);
   const r=rs[24],g=gs[24],b=bs[24];local.set([r,g,b],i*3);
   const medianClass=classify(r,g,b);votes[medianClass]+=5;
   let id=medianClass;for(let k=0;k<votes.length;k++)if(votes[k]>votes[id])id=k;
   labels[i]=id;ranks[i]=((Math.imul(i+1,2654435761)>>>16)&255);
  }
  // Weighted local mode reduces optical speckle without leaving unassigned cells.
  for(let pass=0;pass<3;pass++){
   const next=labels.slice();
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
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
    if(seen[seed])continue;const id=labels[seed],region=[seed],border=new Uint16Array(families.length);let boundary=0;seen[seed]=1;
    for(let q=0;q<region.length;q++){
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
  for(let i=0;i<n;i++){const t=stats[labels[i]];t.count++;for(let c=0;c<3;c++)t.sum[c]+=local[i*3+c]}
  // Solid pixel fills: retain subtle block variation, but do not expose dark
  // texture holes within a selected region. Every block is opaque.
  const averages=stats.map(s=>s.sum.map(v=>s.count?v/s.count:0));
  const filled=mc.createImageData(w,h);
  for(let i=0;i<n;i++){
   const id=labels[i],a=averages[id],j=i*4;
   for(let c=0;c<3;c++)filled.data[j+c]=Math.round(a[c]*.70+local[i*3+c]*.30);
   filled.data[j+3]=255;
  }
  tileData=filled;mc.putImageData(filled,0,0);
  groups.forEach(group=>group.points.forEach(([u,v])=>{const x=Math.max(0,Math.min(w-1,Math.floor(u*w))),y=Math.max(0,Math.min(h-1,Math.floor(v*h))),t=stats[labels[y*w+x]];t.names.set(group.name,(t.names.get(group.name)||0)+1)}));
  active=stats.map((s,id)=>({s,id})).filter(t=>t.s.count>0);
  list.replaceChildren();buttons=[];
  active.forEach(({s,id})=>{
   const button=document.createElement('button');button.type='button';button.className='tr-mineral-legend-button';button.setAttribute('aria-pressed','false');
   const sw=document.createElement('i');sw.className='tr-family-swatch';sw.style.backgroundColor='rgb('+s.sum.map(v=>Math.round(v/s.count)).join(',')+')';
   const info=document.createElement('span'),row=document.createElement('span'),name=document.createElement('strong'),pct=document.createElement('small'),hint=document.createElement('small');row.className='tr-family-heading';name.textContent=families[id];pct.textContent=(100*s.count/n).toFixed(1)+'%';row.append(name,pct);
   const names=[...s.names.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(a=>a[0]);hint.textContent=names.length?'Registered: '+names.join(', '):'No registered mineral association';info.append(row,hint);button.append(sw,info);
   button.onclick=()=>{if(!filtering)chosen.clear();if(chosen.has(id))chosen.delete(id);else chosen.add(id);updateSelection()};list.append(button);buttons.push({button,id});
  });
  replayAnimation();
 }
 function draw(ctx,source,x,y,iw,ih){
  if(!labels){ctx.drawImage(source,x,y,iw,ih);return}
  let stage=-1,fraction=0;
  if(playing){
   const progress=performance.now()-started;
   if(progress>=300+active.length*290){playing=false;message('Complete block mosaic');syncButtons()}
   else if(progress<300){message('Preparing reconstruction…')}
   else{const t=(progress-300)/290;stage=Math.floor(t);fraction=t-stage;message('Reconstructing '+families[active[stage].id].toLowerCase()+' regions')}
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(!playing&&!filtering){ctx.drawImage(showMosaic?map:source,x,y,iw,ih);ctx.restore();return}
  ctx.fillStyle='#000';ctx.fillRect(x,y,iw,ih);
  if(!playing){ctx.drawImage(source,x,y,iw,ih);ctx.fillStyle='rgba(0,0,0,.87)';ctx.fillRect(x,y,iw,ih)}
  if(stage>=0||filtering){
   const bucket=filtering?1000:stage;
   if(lastFrame!==bucket){
    lastFrame=bucket;const shown=new Set(active.slice(0,stage).map(a=>a.id)),current=stage>=0?active[stage].id:-1;
    const frame=cc.createImageData(w,h);frame.data.set(tileData.data);
    for(let i=0;i<labels.length;i++)frame.data[i*4+3]=filtering?(chosen.has(labels[i])?255:0):(shown.has(labels[i])||labels[i]===current?255:0);
    cc.putImageData(frame,0,0);
   }
   ctx.drawImage(cells,x,y,iw,ih);
  }
  ctx.restore();if(playing)queue();
 }
 return {connect:fn=>queue=fn,reset,prepare,draw,suppressRegistered:()=>playing||showMosaic||filtering};
}
const root=document.querySelector('#minerals');installMineralAtlas(root,createStudy(root));
