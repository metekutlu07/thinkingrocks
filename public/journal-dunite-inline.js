const assetPath = '/assets/diaries/entry010/study/';
const textureLag = .5;
const assetsBySpecimen = new Map();
const specimens = {
  dunite: { label: 'Dunite', index: 1, holdTime: 5000, pauseTime: 700 },
  garnet: { label: 'Garnet mica schist', index: 9, holdTime: 7000, pauseTime: 1250 },
};

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function loadImage(path) {
  const img = new Image();
  img.src = assetPath + path;
  await img.decode();
  return img;
}

function loadAssets(specimen) {
  const cached = assetsBySpecimen.get(specimen);
  if (cached) return cached;
  const assets = Promise.all([
    fetch(assetPath + specimen + '-growth.bin').then(response=>{
      if(!response.ok)throw new Error('Reconstruction data unavailable for ' + specimen);
      return response.arrayBuffer();
    }),
    loadImage(specimen + '-low.webp'),
    loadImage(specimen + '-micrograph.webp'),
  ]).then(([buffer,mosaic,photo])=>{
    // Header: lattice width, height, end time, milliseconds per unit, reverse tail.
    // Two Float32 arrays follow, for forward and reverse arrival times.
    const [w,h,end,unit,reverseTail]=new Float32Array(buffer,0,5);
    const count=w*h;
    if(mosaic.width!==w||mosaic.height!==h||buffer.byteLength!==(5+count*2)*4)throw new Error('Reconstruction lattice size mismatch for ' + specimen);
    const readback=surface(w,h).getContext('2d',{willReadFrequently:true});
    readback.drawImage(mosaic,0,0);
    return {w,h,end,unit,reverseTail,photo, colours:readback.getImageData(0,0,w,h).data,
      arrival:new Float32Array(buffer,20,count), reverse:new Float32Array(buffer,20+count*4,count)};
  }).catch(error=>{
    assetsBySpecimen.delete(specimen);
    throw error;
  });
  assetsBySpecimen.set(specimen, assets);
  return assets;
}

function makeRenderer(output, {w,h,end,unit,reverseTail,photo,colours,arrival,reverse}, {index,holdTime,pauseTime}) {
  const ctx=output.getContext('2d',{alpha:false});
  // The Atlas composites growth masks and pixel trails at the lattice resolution.
  const cells=surface(w,h), mask=surface(w,h), texture=surface(1,1);
  const trailA=surface(w,h),trailB=surface(w,h),trailComposite=surface(w,h);
  const cc=cells.getContext('2d'),mc=mask.getContext('2d'),ts=texture.getContext('2d');
  const ta=trailA.getContext('2d'),tb=trailB.getContext('2d'),tc=trailComposite.getContext('2d');
  const cellFrame=cc.createImageData(w,h),maskFrame=mc.createImageData(w,h);
  const frameA=ta.createImageData(w,h),frameB=tb.createImageData(w,h),trailMask=new Uint8Array(w*h);
  for(const image of [cellFrame,frameA,frameB])image.data.set(colours);
  for(let i=0;i<trailMask.length;i++){
    let k=Math.imul(i+1,0x45d9f3b);
    k=Math.imul(k^(k>>>16),0x45d9f3b);
    trailMask[i]=(k^(k>>>16))&3;
  }
  const growthTime=(end+textureLag)*unit-180,reverseTime=2500;
  const duration=growthTime+holdTime+reverseTime+pauseTime;
  const total=end+textureLag;
  let box, mode, age=0, edgeClock=0, edgeTime=0;
  let cellBucket,maskBucket,trailBucket;

  function resize(width,height) {
    const dpr=Math.min(devicePixelRatio||1,1.5);
    output.width=Math.max(1,Math.round(width*dpr));
    output.height=Math.max(1,Math.round(height*dpr));
    ctx.setTransform(output.width/width,0,0,output.height/height,0,0);
    const iw=Math.max(1,Math.min(width-12,(height-32)*photo.width/photo.height)*.87);
    const ih=iw*photo.height/photo.width;
    box={width,height,iw,ih,x:(width-iw)/2,y:Math.max(11.52,(height-ih)/2-Math.min(24,height*.029))};
    texture.width=Math.max(1,Math.min(photo.width,Math.ceil(iw*dpr)));
    texture.height=Math.max(1,Math.round(texture.width*photo.height/photo.width));
    maskBucket=undefined;
    trailBucket=undefined;
  }

  function paintGrowth(time,receding,x,y,iw,ih){
    const bucket=(receding?100000:0)+Math.floor(time*(receding?128:64));
    if(cellBucket!==bucket){
      cellBucket=bucket;
      trailBucket=undefined;
      const timing=receding?reverse:arrival;
      for(let i=0;i<timing.length;i++){
        const alpha=timing[i]<=time?255:0,k=i*4+3;
        cellFrame.data[k]=alpha;
        frameA.data[k]=trailMask[i]===0?alpha:0;
        frameB.data[k]=trailMask[i]===1?alpha:0;
      }
      cc.putImageData(cellFrame,0,0);
      ta.putImageData(frameA,0,0);
      tb.putImageData(frameB,0,0);
    }
    const trailStep=Math.floor(edgeClock/45);
    if(trailBucket!==trailStep){
      trailBucket=trailStep;
      tc.clearRect(0,0,w,h);
      const now=edgeClock/1500,d=Math.min(iw*.065,34),sx=d*w/iw,sy=d*h/ih;
      for(let i=0;i<2;i++){
        const pulse=.8+.2*Math.sin(now+i*2.7),curvature=Math.sin(now*.73+i*3.1)*.25;
        for(let shift=3;shift>=1;shift--){
          const fraction=shift/3,length=(i?.7:1)*pulse*fraction;
          tc.globalAlpha=(.09+.29*(1-fraction))*(.8+.2*Math.sin(now+i));
          tc.drawImage(i?trailB:trailA,-Math.round(sx*length),Math.round(sy*length*(1+curvature*fraction)));
        }
      }
      tc.globalAlpha=1;
    }
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(trailComposite,x,y,iw,ih);
    ctx.drawImage(cells,x,y,iw,ih);
    const textureTime=time-textureLag;
    if(textureTime<0)return;
    const textureStep=Math.floor(textureTime*64);
    if(maskBucket!==textureStep){
      maskBucket=textureStep;
      for(let i=0;i<arrival.length;i++)maskFrame.data[i*4+3]=arrival[i]<=textureTime?255:0;
      mc.putImageData(maskFrame,0,0);
      ts.clearRect(0,0,texture.width,texture.height);
      ts.imageSmoothingEnabled=false;
      ts.drawImage(mask,0,0,texture.width,texture.height);
      ts.globalCompositeOperation='source-in';
      ts.imageSmoothingEnabled=true;
      ts.drawImage(photo,0,0,texture.width,texture.height);
      ts.globalCompositeOperation='source-over';
    }
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(texture,x,y,iw,ih);
  }

  // The same relief field used by the Atlas, kept on a low-resolution canvas.
  const depth=surface(1,1),dc=depth.getContext('2d');
  let edgeKey='',lastDepthDraw=-Infinity,depthBuffer,edgeCells=[],contourKey='',contourPath,lastContourDraw=-Infinity,contourCuts=[[],[]];
  function cellIndex(u,v){return Math.min(h-1,Math.max(0,Math.floor(v*h)))*w+Math.min(w-1,Math.max(0,Math.floor(u*w)))}
  function edgeColor(u,v){const i=cellIndex(u,v)*4;return [colours[i],colours[i+1],colours[i+2]]}
  function edgeAge(u,v){
    const i=cellIndex(u,v), reversing=mode==='recede';
    const elapsed=mode==='hold'?total*unit+1400:edgeTime*unit;
    const cellAge=elapsed-(reversing?reverse[i]:arrival[i])*unit;
    return reversing&&cellAge>=0?cellAge+1400*Math.max(0,edgeTime)/total:cellAge;
  }
 const hashDepth=(n,seed)=>{let k=Math.imul(n+1,0x45d9f3b)^Math.imul(seed+31,0x27d4eb2d);k=Math.imul(k^(k>>>16),0x45d9f3b);return ((k^(k>>>16))>>>0)/4294967296};
 const smoothDepth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const depthNoise=(p,seed)=>{const k=Math.floor(p),t=smoothDepth(p-k);return hashDepth(k,seed)*(1-t)+hashDepth(k+1,seed)*t};
 // The far edges lose actual square image blocks in place. No shifted image or new
 // material is drawn outside the original bounds; only the silhouette changes.
 function drawContour(x,y,iw,ih){
  const gw=w,gh=h,dx=iw/gw,dy=ih/gh;
  const now=edgeClock,speed=1.8,key=[index,x,y,iw,ih,gw,gh].join('/');
  if(!contourPath||key!==contourKey||now-lastContourDraw>=150/speed){
   contourKey=key;lastContourDraw=now;contourPath=new Path2D();contourCuts=[[],[]];
   const t=now*speed/3900,epoch=Math.floor(t),blend=smoothDepth(t-epoch);
   for(let side=0;side<2;side++){
    const count=side?gh:gw, max=Math.max(2,Math.round(Math.min(gw,gh)*.045)),seed=index*47+side*997+6151;
    const field=(p,sc,offset)=>depthNoise(p*sc,seed+offset+epoch*1013)*(1-blend)+depthNoise(p*sc,seed+offset+(epoch+1)*1013)*blend;
    for(let i=0;i<count;i++){
     const p=i/count,broad=field(p,9,0),detail=field(p,33,197);
     const amount=Math.max(0,Math.min(1,(broad-.19)*1.25+(detail-.5)*.38));
     const n=Math.floor(max*amount+(.32*hashDepth(i,seed)));
     if(n>0){if(side)contourPath.rect(x+iw-n*dx,y+i*dy,n*dx+.15,dy+.15);else contourPath.rect(x+i*dx,y,dx+.15,n*dy+.15)}
     const gap=n>0&&field(p,49,621)>.76&&hashDepth(i,seed+31)>.55;
     contourCuts[side][i]={n,gap};
     if(gap){
      if(side)contourPath.rect(x+iw-(n+2)*dx,y+i*dy,dx+.15,dy+.15);
      else contourPath.rect(x+i*dx,y+(n+1)*dy,dx+.15,dy+.15);
     }
    }
   }
  }
  ctx.save();ctx.fillStyle='#000';ctx.fill(contourPath);ctx.restore();
 }
 function drawDepth(x,y,iw,ih,viewWidth,viewHeight){
  const d=Math.min(iw*.11,x-2,viewHeight-y-ih-2,52),gw=w,gh=h,dx=iw/gw,dy=ih/gh;
  const maxSteps=Math.floor(d/Math.max(dx,dy));if(maxSteps<1)return;
  const now=edgeClock,speed=1.8,key=[index,viewWidth,viewHeight,x,y,iw,ih,gw,gh,maxSteps].join('/'),changed=key!==edgeKey;
  
  const vw=gw+maxSteps,vh=gh+maxSteps;
  if(changed){
   edgeKey=key;depth.width=vw;depth.height=vh;depthBuffer=dc.createImageData(vw,vh);edgeCells=[];
   // Left/bottom relief, then top/right in-place facets from the same lattice.
   for(let side=0;side<4;side++){
    const horizontal=side===1||side===2,count=horizontal?gw:gh,inboard=horizontal?gh:gw;
    for(let i=0;i<count;i++){
     const u=horizontal?(i+.5)/gw:side===0?.5/gw:1-.5/gw,v=horizontal?(side===1?1-.5/gh:.5/gh):(i+.5)/gh;
     const c=edgeColor(u,v);
     // The far rims begin after the contour's missing pixels, so cache extra cells.
     const surface=Array.from({length:Math.min(inboard,side===0?16:side===1?10:28)},(_,k)=>{
      const su=horizontal?u:side===0?(k+.5)/gw:1-(k+.5)/gw,sv=horizontal?(side===1?1-(k+.5)/gh:(k+.5)/gh):v;
      return {u:su,v:sv,c:edgeColor(su,sv)};
     });
     edgeCells.push({side,i,u,v,c,surface,count,seed:index*47+side*997});
    }
   }
  }
  if(changed||lastContourDraw>lastDepthDraw||now-lastDepthDraw>=80/speed){
   lastDepthDraw=now;
  const out=depthBuffer.data;out.fill(0);
  const clock=now*speed/3900,epoch=Math.floor(now*speed/260),settled=mode==='hold';
  // Evolve the silhouette in place, blending independent spatial fields rather than cycling waves.
  const field=(p,t,seed)=>{const k=Math.floor(t),f=smoothDepth(t-k);return depthNoise(p,seed+k*1013)*(1-f)+depthNoise(p,seed+(k+1)*1013)*f};
  for(const s of edgeCells){
   const age=settled?Infinity:edgeAge(s.u,s.v);if(age<0)continue;
   const p=s.i/s.count,seed=s.seed;
   // Long coherent lobes with smaller irregular facets along the silhouette.
   const broad=field(p*8+clock*.12,clock,seed),detail=field(p*25-clock*.17,clock*.77,seed+21);
   const length=Math.max(0,Math.min(1,-.15+1.16*broad+.35*detail));
   const grow=smoothDepth(age*speed/1400),steps=Math.floor(maxSteps*length*grow);
   // A wider, coherent relief field alternates thin and deep turning facets.
   const relief=Math.max(0,Math.min(1,(broad-.5)*1.9+(detail-.5)*.8+.5));
   const rim=s.side===0?4+Math.floor(11*relief):Math.min(10,1+Math.floor(9.99*relief));
   if(s.side>=2){
    // Top/right: a non-extruded strip, following the actual notched silhouette.
    // The existing contour's holes remain transparent, rather than being refilled.
    const cut=contourCuts[s.side-2][s.i]||{n:0,gap:false};
    const farRim=4+Math.floor(9*relief),end=Math.min(s.surface.length,cut.n+farRim);
    for(let k=cut.n;k<end;k++){
     if(cut.gap&&k===cut.n+1)continue;
     const srf=s.surface[k],a=settled?Infinity:edgeAge(srf.u,srf.v);if(a<0)continue;
     const xx=s.side===2?maxSteps+s.i:maxSteps+gw-1-k,yy=s.side===2?k:s.i;
     const j=(yy*vw+xx)*4,f=.94+.06*(k-cut.n)/Math.max(1,farRim-1);
     out[j]=Math.round(srf.c[0]*f);out[j+1]=Math.round(srf.c[1]*f);out[j+2]=Math.round(srf.c[2]*f);
     out[j+3]=Math.round(255*Math.min(1,a/90));
    }
    continue; // never extend the top or right beyond the micrograph
   }
   for(let k=0;k<Math.min(rim,s.surface.length);k++){
    const srf=s.surface[k],a=settled?Infinity:edgeAge(srf.u,srf.v);if(a<0)continue;
    const xx=s.side?maxSteps+s.i:maxSteps+k,yy=s.side?gh-1-k:s.i;
    if(xx<0||yy<0||xx>=vw||yy>=vh)continue;
    const j=(yy*vw+xx)*4,f=.84+.16*k/Math.max(1,rim-1);
    out[j]=Math.round(srf.c[0]*f);out[j+1]=Math.round(srf.c[1]*f);out[j+2]=Math.round(srf.c[2]*f);
    out[j+3]=Math.round(255*Math.min(1,a/90));
   }
   const tone=.95+.05*field(p*18,now*speed/7300,seed+41);
   for(let k=1;k<=steps;k++){
    const edge=k/Math.max(1,steps),grain=hashDepth(s.i*37+k*13,seed+epoch);
    // Loss and regrowth happen at the outermost square blocks, not as a smooth trail.
    if(k>1&&edge>.82&&grain<.09)continue;
    const xx=s.side?maxSteps+s.i-k:maxSteps-k, yy=s.side?gh+k-1:s.i+k;
    if(xx<0||yy<0||xx>=vw||yy>=vh)continue;
    const j=(yy*vw+xx)*4,f=tone;
    out[j]=Math.round(s.c[0]*f);out[j+1]=Math.round(s.c[1]*f);out[j+2]=Math.round(s.c[2]*f);
    // The attachment is opaque; only the outer depth becomes more translucent.
    const fade=Math.pow((k-1)/Math.max(1,steps-1),1.18);
    out[j+3]=Math.round(255*(.98-.94*fade));
   }
  }
   dc.putImageData(depthBuffer,0,0);
  }
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(depth,x-maxSteps*dx,y,vw*dx,vh*dy);
 }

  function draw(delta,freeze=false){
    if(!box)return;
    age=(age+delta)%duration;
    edgeClock+=delta;
    const {width,height,x,y,iw,ih}=box;
    const holdEnd=growthTime+holdTime,reverseEnd=holdEnd+reverseTime;
    const next=freeze?'hold':age<growthTime?'growth':age<holdEnd?'hold':age<reverseEnd?'recede':'pause';
    if(next!==mode){lastDepthDraw=-Infinity;mode=next;output.dataset.phase=mode}
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,width,height);
    if(mode==='pause')return;
    if(mode==='hold'){
      edgeTime=total;
      ctx.imageSmoothingEnabled=true;
      ctx.drawImage(photo,x,y,iw,ih);
    }else{
      edgeTime=mode==='growth'?(180+age)/unit:total-(age-holdEnd)/reverseTime*(total+reverseTail);
      paintGrowth(edgeTime,mode==='recede',x,y,iw,ih);
    }
    if(!freeze){
      drawContour(x,y,iw,ih);
      drawDepth(x,y,iw,ih,width,height);
    }
  }
  return {resize,draw};
}

export function mountReconstruction(frame, specimen, scrolling) {
  const settings = specimens[specimen];
  const output=surface(480,345);
  output.className='tr-inline-reconstruction-canvas';
  output.dataset.specimen=specimen;
  output.setAttribute('role','img');
  output.setAttribute('aria-label',settings.label + ' reconstructing from coloured pixels into a micrograph');
  frame.append(output);
  let renderer, ready=false, visible=false, started=false;
  let frameId=0,last=0;
  let width=0,height=0;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');

  function stop(){
    cancelAnimationFrame(frameId);
    frameId=0;
    last=0;
  }
  function tick(now){
    if(!frame.isConnected||!visible||scrolling||reduce.matches){stop();return}
    if(!last||now-last>=30){
      const firstPaint = output.dataset.phase === undefined ? performance.now() : null;
      renderer.draw(last?Math.min(50,now-last):0);
      if(firstPaint!==null&&output.dataset.phase!==undefined){
        output.dataset.firstDrawMs=String(Math.round(performance.now()-firstPaint));
      }
      last=now;
    }
    frameId=requestAnimationFrame(tick);
  }
  function update(){
    if(!ready||!visible||scrolling){stop();return}
    if(reduce.matches){stop();renderer.draw(0,true);return}
    if(!frameId)frameId=requestAnimationFrame(tick);
  }
  async function prepare(){
    if(started)return;
    started=true;
    const requested=performance.now();
    try{
      const data=await loadAssets(specimen);
      if(!frame.isConnected)return;
      const setup=performance.now();
      renderer=makeRenderer(output,data,settings);
      if(width>0&&height>0)renderer.resize(width,height);
      ready=true;
      output.dataset.setupMs=String(Math.round(performance.now()-setup));
      output.dataset.assetsAndSetupMs=String(Math.round(performance.now()-requested));
      update();
    }catch{
      const error=document.createElement('p');
      error.className='tr-inline-reconstruction-error';
      error.textContent='The reconstruction could not be loaded.';
      frame.append(error);
    }
  }

  const sizeObserver=new ResizeObserver(([entry])=>{
    ({width,height}=entry.contentRect);
    if(renderer&&width>0&&height>0){
      renderer.resize(width,height);
      update();
    }
  });
  sizeObserver.observe(frame);
  const warmup=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      warmup.disconnect();
      void prepare();
    }
  },{rootMargin:'900px 0px'});
  warmup.observe(frame);
  let wasConnected=false;
  const viewportObserver=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(frame.isConnected)wasConnected=true;
    if(!visible&&wasConnected&&!frame.isConnected){
      viewportObserver.disconnect();
      sizeObserver.disconnect();
      warmup.disconnect();
    }
    update();
  });
  viewportObserver.observe(frame);
  frame.addEventListener('diary-scroll',event=>{
    scrolling=event.detail;
    update();
  });
}
