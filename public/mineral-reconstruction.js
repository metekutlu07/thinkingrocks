import {installMineralAtlas} from '/mineral-atlas.js?v=5';
// Each cell belongs to exactly one optical colour family. These classes are
// visual segmentation, not chemical identification.
const families=['Pink','Green','Yellow','Red','Orange','Cyan','Blue','Violet','Brown','Neutral','Dark'];
function classify(r,g,b){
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
const makeCanvas=()=>document.createElement('canvas');
function createStudy(root){
 const list=root.querySelector('#atlas-families'),phase=root.querySelector('#atlas-phase'),replay=root.querySelector('#atlas-replay');
 const map=makeCanvas(),mask=makeCanvas(),mosaic=makeCanvas(),surface=makeCanvas();
 const mc=map.getContext('2d',{willReadFrequently:true}),mm=mask.getContext('2d'),pc=mosaic.getContext('2d'),sc=surface.getContext('2d');
 let queue=()=>{},w=0,h=0,labels=null,ranks=null,maskData=null,active=[],buttons=[],started=0,playing=false,isolated=-1,lastFrame=-1,phaseName='';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const message=t=>{if(phase.textContent!==t)phase.textContent=t};
 function reset(){playing=false;labels=null;isolated=-1;list.replaceChildren();message('Preparing colour classification…')}
 function replayAnimation(){if(!labels)return;isolated=-1;playing=!reduced.matches;started=performance.now();lastFrame=-1;phaseName='';if(!playing)message('Full colour reconstruction');syncButtons();queue()}
 replay.onclick=replayAnimation;
 function syncButtons(){buttons.forEach(({button,id})=>button.setAttribute('aria-pressed',String(id===isolated)))}
 function prepare(source,groups){
  // Partition the entire image into a fine, evenly spaced raster of colour cells.
  const scale=320/Math.max(source.width,source.height);w=Math.max(1,Math.round(source.width*scale));h=Math.max(1,Math.round(source.height*scale));
  map.width=mask.width=mosaic.width=w;map.height=mask.height=mosaic.height=h;
  mc.drawImage(source,0,0,w,h);const data=mc.getImageData(0,0,w,h).data,n=w*h;
  labels=new Uint8Array(n);ranks=new Uint8Array(n);maskData=mm.createImageData(w,h);
  const stats=families.map(()=>({count:0,sum:[0,0,0],names:new Map()}));
  for(let i=0;i<n;i++){const j=i*4,r=data[j],g=data[j+1],b=data[j+2],id=classify(r,g,b);labels[i]=id;ranks[i]=((Math.imul(i+1,2654435761)>>>16)&255);const t=stats[id];t.count++;t.sum[0]+=r;t.sum[1]+=g;t.sum[2]+=b;maskData.data[j]=maskData.data[j+1]=maskData.data[j+2]=255}
  // Seed the image with a sparse constellation of actual sampled colour pixels.
  pc.clearRect(0,0,w,h);
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=y*w+x,j=i*4;if(ranks[i]<100){pc.fillStyle='rgb('+data[j]+','+data[j+1]+','+data[j+2]+')';pc.fillRect(x,y,1,1)}}
  groups.forEach(group=>group.points.forEach(([u,v])=>{const x=Math.max(0,Math.min(w-1,Math.floor(u*w))),y=Math.max(0,Math.min(h-1,Math.floor(v*h))),t=stats[labels[y*w+x]];t.names.set(group.name,(t.names.get(group.name)||0)+1)}));
  active=stats.map((s,id)=>({s,id})).filter(t=>t.s.count>0);
  list.replaceChildren();buttons=[];
  active.forEach(({s,id})=>{
   const button=document.createElement('button');button.type='button';button.className='tr-mineral-legend-button';button.setAttribute('aria-pressed','false');
   const sw=document.createElement('i');sw.className='tr-family-swatch';sw.style.backgroundColor='rgb('+s.sum.map(v=>Math.round(v/s.count)).join(',')+')';
   const info=document.createElement('span'),row=document.createElement('span'),name=document.createElement('strong'),pct=document.createElement('small'),hint=document.createElement('small');row.className='tr-family-heading';name.textContent=families[id];pct.textContent=(100*s.count/n).toFixed(1)+'%';row.append(name,pct);
   const names=[...s.names.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(a=>a[0]);hint.textContent=names.length?'Registered: '+names.join(', '):'No registered mineral association';info.append(row,hint);button.append(sw,info);
   button.onclick=()=>{playing=false;isolated=isolated===id?-1:id;lastFrame=-1;message(isolated<0?'Full colour reconstruction':families[id]+' · full surface mask');syncButtons();queue()};list.append(button);buttons.push({button,id});
  });
  replayAnimation();
 }
 function draw(ctx,source,x,y,iw,ih){
  if(!labels){ctx.drawImage(source,x,y,iw,ih);return}
  let progress=0,stage=-1,fraction=0;
  if(playing){progress=(performance.now()-started);if(progress>=650+active.length*245){playing=false;message('Full colour reconstruction');syncButtons()}else if(progress<650){message('Sampling optical colours…')}else{const t=(progress-650)/245;stage=Math.floor(t);fraction=t-stage;const label='Reconstructing '+families[active[stage].id].toLowerCase()+' regions';message(label)}}
  if(!playing&&isolated<0){ctx.drawImage(source,x,y,iw,ih);return}
  // No colour crossfade: raster cells are either present or absent.
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='#000';ctx.fillRect(x,y,iw,ih);
  if(playing)ctx.drawImage(mosaic,x,y,iw,ih);else{ctx.imageSmoothingEnabled=true;ctx.drawImage(source,x,y,iw,ih);ctx.fillStyle='rgba(0,0,0,.85)';ctx.fillRect(x,y,iw,ih)}
  if(stage>=0||isolated>=0){
   const sw=Math.min(source.width,Math.max(1,Math.ceil(iw*(devicePixelRatio||1)))),sh=Math.max(1,Math.round(sw*source.height/source.width));
   if(surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh;lastFrame=-1}
   const bucket=isolated>=0?1000+isolated:stage*32+Math.floor(fraction*32);
   if(lastFrame!==bucket){
    lastFrame=bucket;const shown=new Set(active.slice(0,stage).map(a=>a.id)),current=stage>=0?active[stage].id:-1;
    for(let i=0;i<labels.length;i++)maskData.data[i*4+3]=isolated>=0?(labels[i]===isolated?255:0):(shown.has(labels[i])||labels[i]===current&&ranks[i]<=fraction*255?255:0);
    mm.putImageData(maskData,0,0);sc.globalCompositeOperation='source-over';sc.clearRect(0,0,sw,sh);sc.imageSmoothingEnabled=false;sc.drawImage(mask,0,0,sw,sh);sc.globalCompositeOperation='source-in';sc.imageSmoothingEnabled=true;sc.drawImage(source,0,0,sw,sh);sc.globalCompositeOperation='source-over';
   }
   ctx.imageSmoothingEnabled=true;ctx.drawImage(surface,x,y,iw,ih);
  }
  ctx.restore();if(playing)queue();
 }
 return {connect:fn=>queue=fn,reset,prepare,draw};
}
const root=document.querySelector('#minerals');installMineralAtlas(root,createStudy(root));
