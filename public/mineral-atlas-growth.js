import { specimens, formulas } from '/mineral-map.js?v=1';
const catalogue=[
 ['06.jpg','Quartz porphyry','Quartz, alkali feldspar and biotite; phenocrysts in a fine-grained rock.','×11 at 6 × 6 cm'],
 ['01.jpg','Dunite','Olivine with accessory phlogopite, chromite and calcite.',''],
 ['02.jpeg','Garnetiferous mica schist','Garnet-bearing metamorphic rock.','Power and Syred / Science Photo Library'],
 ['03.jpeg','Kink-folded muscovite','Kink folds in lepidoblastic muscovite layers.','Alex Strekeisen petrography collection · 2×, field of view 7 mm'],
 ['04.jpeg','Lithium-rich pegmatite','Quartz, lepidolite and elbaite; lithium-rich reference specimen.','Zybnek Burival, 2015'],
 ['05.jpg','Folded mica schist','Strong folding of alternating quartz and muscovite bands.','Alfred Pasieka / Science Photo Library · 3 mm field of view'],
 ['07.jpg','Zoned plagioclase phenocrysts','Composition changes during crystal growth produce optical zoning.','×2.5 at 35 mm'],
 ['09.jpg','Augite-bearing syenite','Feldspar-rich igneous rock containing augite.','Alfred Pasieka / Science Photo Library · 1.2 mm field of view'],
 ['10.jpg','Granite','Quartz, orthoclase, plagioclase, biotite and chlorite.','Alfred Pasieka / Science Photo Library · ×8 at 35 mm'],
 ['11v.jpg','Garnet mica schist','Mica-rich metamorphic rock containing garnet.','Alfred Pasieka / Science Photo Library · 1.2 mm field of view'],
 ['12.jpg','Folded muscovite mica schist','Strong folds and bright interference colours of muscovite.','×2.9 at 10 cm']
];
// Catalogue field widths in mm. Print-derived and illustrative widths are not calibrated microscopy measurements.
const scales={'06.jpg':{width:60/11,approx:true},'01.jpg':{width:5,illustrative:true},'02.jpeg':{width:5,illustrative:true},'03.jpeg':{width:7},'04.jpeg':{width:7,illustrative:true},'05.jpg':{width:3},'07.jpg':{width:35/2.5,approx:true},'09.jpg':{width:1.2},'10.jpg':{width:35/8,approx:true},'11v.jpg':{width:1.2},'12.jpg':{width:100/2.9,approx:true}};
function detail(file,name){
 if(file==='07.jpg'&&name==='Crystal rim')return 'Growth boundary';
 if(/^(05|12)\.jpg$/.test(file)&&['Muscovite','Folded muscovite'].includes(name))return 'KAl₂(AlSi₃O₁₀)(OH)₂';
 if(/^(05|12)\.jpg$/.test(file)&&name==='Fold hinge')return 'Metamorphic deformation';
 if(file==='10.jpg'&&name==='Feldspar twinning')return 'Twin lamellae';
 if(file==='02.jpeg'&&name==='Quartz / Feldspar')return 'Silicate minerals';
 return formulas[name]||'';
}

// Mineral instrument adapted from the Jade Atlas examination layout. All
// sample colours and registered mineral overlays are computed from the micrograph.
export function installMineralAtlas(root,experiment=null){
 if(!root)return;
 const $=s=>root.querySelector(s),canvas=$('#atlas-image'),ctx=canvas.getContext('2d'),
 palette=$('#atlas-palette'),swatch=$('#atlas-swatch'),sc=swatch.getContext('2d'),
 select=$('#atlas-specimen'),menu=$('#atlas-specimen-menu'),tags=$('#atlas-tags'),status=$('#atlas-status'),mapButton=$('#atlas-map');
 const sample=document.createElement('canvas'),sctx=sample.getContext('2d',{willReadFrequently:true});
 const mobile=matchMedia('(max-width: 700px) and (orientation: portrait)'),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const FRAME_DURATION=700,LABEL_TIME=1450,ENTRY_DURATION=1800,PIXEL_ENTRY_DURATION=1450;let entryStarted=null,entryElapsed=0,entryLastFrame=0,entryPending=false,paletteKey='';
 const entryClasses=['tr-atlas-entering','tr-atlas-running','tr-atlas-lines-ready','tr-atlas-labels-ready','tr-atlas-object-ready','tr-atlas-data-ready'];
 const clearEntry=()=>{entryPending=false;entryStarted=null;entryElapsed=entryLastFrame=0;root.style.removeProperty('--atlas-frame-first');root.style.removeProperty('--atlas-frame-last');root.classList.remove(...entryClasses)};
 if(reducedMotion.matches)root.classList.remove('tr-atlas-entering');
 let index=0,request=0,loaded=false,photo=null,pixels=null,px=0,py=0,selected=-1,pinned=-1,markers=false,markerGroup=-1,rect=null,frame=0,lastPointer=null,touchStart=null,touchDragged=false,lastTouchEnd=0;

 // The optical display is independent of the measurement plane and sampled colours.
 // Fine, low-contrast photographic granularity plus sparse larger dust.
 const grain=document.createElement('canvas');grain.width=grain.height=384;
 const grainCtx=grain.getContext('2d'),noise=grainCtx.createImageData(384,384);
 const globs=new Float32Array(96*96);for(let i=0;i<globs.length;i++)globs[i]=(Math.random()+Math.random()-1)*8;
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  const i=(y*384+x)*4,fx=x/4,fy=y/4,gx=Math.floor(fx),gy=Math.floor(fy),u=fx-gx,v=fy-gy;
  const g=(xx,yy)=>globs[(yy%96)*96+xx%96];
  const soft=(g(gx,gy)*(1-u)+g(gx+1,gy)*u)*(1-v)+(g(gx,gy+1)*(1-u)+g(gx+1,gy+1)*u)*v;
  const n=(Math.random()+Math.random()+Math.random()-1.5)*12+soft,tone=n>0?255:0;
  noise.data[i]=tone;noise.data[i+1]=tone;noise.data[i+2]=tone;noise.data[i+3]=Math.min(33,Math.round(Math.abs(n)*1.45));
 }
 grainCtx.putImageData(noise,0,0);document.body.style.setProperty('--atlas-grain',`url("${grain.toDataURL()}")`);
 const dust=document.createElement('canvas');dust.width=dust.height=640;const dustCtx=dust.getContext('2d');
 for(let i=0;i<31;i++){
  const x=Math.random()*640,y=Math.random()*640,r=.35+Math.random()*1.25;
  dustCtx.save();dustCtx.translate(x,y);dustCtx.rotate(Math.random()*Math.PI);
  dustCtx.fillStyle=`rgba(${Math.random()<.76?'228,218,191':'17,14,12'},${.09+Math.random()*.22})`;
  dustCtx.beginPath();dustCtx.moveTo(-r*.7,-r*.25);dustCtx.quadraticCurveTo(-r*.5,-r,r*.28,-r*.5);dustCtx.lineTo(r*.8,r*.1);dustCtx.quadraticCurveTo(r*.45,r*.8,-r*.2,r*.33);dustCtx.closePath();dustCtx.fill();dustCtx.restore();
 }
 document.body.style.setProperty('--atlas-dust',`url("${dust.toDataURL()}")`);

 // Separate the stationary CRT glass and frame from the live sampling plane.
 // An inexpensive curved SVG border provides continuous edges and spectral fringing.
 const ns='http://www.w3.org/2000/svg',grid=$('.tr-instrument-grid');
 const edgeSvg=document.createElementNS(ns,'svg');edgeSvg.setAttribute('aria-hidden','true');edgeSvg.classList.add('tr-crt-frame');
 const edgePaths=['red','blue','neutral'].map(name=>{const p=document.createElementNS(ns,'path');p.classList.add('tr-crt-edge-'+name);p.setAttribute('fill','none');p.setAttribute('vector-effect','non-scaling-stroke');edgeSvg.append(p);return p});
 grid.append(edgeSvg);
 function sizeEdges(){
  const w=grid.clientWidth,h=grid.clientHeight;if(!w||!h)return;
  edgeSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const path=(inset,bow)=>`M${inset+bow},${inset+bow} Q${w/2},${inset-bow} ${w-inset-bow},${inset+bow} Q${w-inset+bow},${h/2} ${w-inset-bow},${h-inset-bow} Q${w/2},${h-inset+bow} ${inset+bow},${h-inset-bow} Q${inset-bow},${h/2} ${inset+bow},${inset+bow} Z`;
  // Different curve radii separate the colour channels mostly at the corners.
  edgePaths[0].setAttribute('d',path(.65,6.79));edgePaths[1].setAttribute('d',path(.65,1.72));edgePaths[2].setAttribute('d',path(.65,4.06));
  grid.classList.add('tr-crt-frame-ready');
 }
 sizeEdges();new ResizeObserver(sizeEdges).observe(grid);
 const glass=document.createElement('div');glass.className='tr-crt-glass';glass.setAttribute('aria-hidden','true');document.body.append(glass);
 const opticalPoint=e=>({x:e.clientX,y:e.clientY});
 const core=document.createElement('canvas'),nearBloom=document.createElement('canvas'),farBloom=document.createElement('canvas');
 core.className='tr-palette-core';nearBloom.className='tr-palette-bloom tr-bloom-near';farBloom.className='tr-palette-bloom tr-bloom-far';
 for(const layer of [core,nearBloom,farBloom])layer.setAttribute('aria-hidden','true');
 const coreCtx=core.getContext('2d'),bloomCtx=nearBloom.getContext('2d'),farCtx=farBloom.getContext('2d');
 let cellColors=[],bloomCols=0,bloomRows=0,lastOpticalMotion=-Infinity,ignitionStart=0,cellDelays=[],lastPaletteDraw=-Infinity,paletteTimer=0;
 const effects=new Map();
 let cellPaths=[],cellOptics=[],shapeKey='';
 // Separate optical columns: variable maximum widths and an independent
 // hourglass waist, with black space between every pair of columns.
 // The final four sample rows form two isolated horizontal spectral bands.
 function makeCellPaths(w,h){
  const key=[w,h,bloomCols,bloomRows].join('/');if(shapeKey===key)return;shapeKey=key;cellPaths=[];cellOptics=[];
  // Project the whole palette through a curved optical surface. Static geometry;
  // the lower edges bow visibly while the sample data remains unchanged.
  const bow=Math.min(9,Math.max(4,w*.023)),margin=3.5;
  const warp=(x,y)=>{const u=2*x/w-1,v=y/h,r=Math.pow(Math.max(0,(v-.18)/.82),1.6);return [x-u*bow*.48*r,y-(bow+margin)*r+bow*(1-u*u)*r]};
  const optics=(x,y)=>{const u=2*x/w-1,v=y/h,r=Math.pow(Math.max(0,(v-.12)/.88),1.25);return {dx:3.2*u*r,dy:2.5*r,amount:r}};
  const pathPoint=(p,method,x,y)=>p[method](...warp(x,y));
  const curve=(p,x1,y1,x2,y2)=>p.quadraticCurveTo(...warp(x1,y1),...warp(x2,y2));
  const bands=bloomRows>=10?4:0,bodyRows=bloomRows-bands,unit=h/bloomRows;
  const bodyH=bands?h-unit*5.45:h,dy=bodyH/bodyRows;
  const pitch=w/bloomCols,weights=Array.from({length:bloomCols},(_,i)=>[1.35,1.26,.48,.89,.64,1.42,1.19,.47,.8,1.26,.49,1.36,.91,.53,1.32,.82][i%16]);
  const gaps=Array.from({length:bloomCols-1},(_,i)=>pitch*[.06,.43,.19,.57,.08,.13,.61,.29,.12,.48,.06,.36,.53,.09,.25][i%15]);
  const total=weights.reduce((s,n)=>s+n,0),usable=w-gaps.reduce((s,n)=>s+n,0);
  const waist=[.03,.08,.42,.09,.47,.56,.02,.38,.11,.51,.24,.05,.42,.18,.55,.08];
  let left=0;
  for(let col=0;col<bloomCols;col++){
   const maxW=usable*weights[col]/total,center=left+maxW/2,pinch=waist[col%waist.length];
   // Symmetrical single waist: the centre is narrower, never a serpentine edge.
   const half=t=>maxW*.5*(1-pinch*4*t*(1-t));
   for(let row=0;row<bodyRows;row++){
    const ht=dy*(.85+.06*(.5+.5*Math.sin(col*.88+row*.43))),y=row*dy+(dy-ht)/2;
    const t0=y/bodyH,t1=(y+ht)/bodyH,tm=(t0+t1)/2;
    const h0=half(t0),h1=half(t1),hm=2*half(tm)-(h0+h1)/2;
    const p=new Path2D();pathPoint(p,'moveTo',center-h0,y);curve(p,center,y,center+h0,y);curve(p,center+hm,y+ht/2,center+h1,y+ht);curve(p,center,y+ht,center-h1,y+ht);curve(p,center-hm,y+ht/2,center-h0,y);p.closePath();const id=col*bloomRows+row;cellPaths[id]=p;cellOptics[id]=optics(center,y+ht/2);
   }
   left+=maxW+(gaps[col]||0);
  }
  if(bands){
   // Each band has its own horizontal subdivision, deliberately independent
   // of the column widths above. All cells still correspond to sampled data.
   for(let k=0;k<4;k++){
    const weights2=Array.from({length:bloomCols},(_,i)=>.55+(.5+.5*Math.sin(i*2.71+k*1.89))*1.15);
    const sum=weights2.reduce((s,v)=>s+v,0),g=Math.min(1.6,w/bloomCols*.1),span=w-g*(bloomCols-1);
    const sy=bodyH+unit*(k<2?1.12+k*.74:3.26+(k-2)*.82),sh=unit*(k<2?.34:.53);
    let x=0;
    for(let col=0;col<bloomCols;col++){
     const cw=span*weights2[col]/sum,p=new Path2D();pathPoint(p,'moveTo',x,sy);curve(p,x+cw/2,sy,x+cw,sy);pathPoint(p,'lineTo',x+cw,sy+sh);curve(p,x+cw/2,sy+sh,x,sy+sh);p.closePath();const id=col*bloomRows+bodyRows+k;cellPaths[id]=p;cellOptics[id]=optics(x+cw/2,sy+sh/2);x+=cw+g;
    }
   }
  }
 }
 function drawBloom(){
  if(!cellColors.length||!bloomCols||!bloomRows||!palette.clientWidth||!palette.clientHeight)return;
  const now=performance.now(),entering=root.classList.contains('tr-atlas-entering'),motion=!reducedMotion.matches;
  // Limit display updates independently of pointer sampling and coalesce rapid events.
  if(now-lastPaletteDraw<40){if(!paletteTimer)paletteTimer=setTimeout(()=>{paletteTimer=0;drawBloom()},40);return}
  lastPaletteDraw=now;
  const w=palette.clientWidth,h=palette.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5),bw=Math.max(1,Math.round(w*.5)),bh=Math.max(1,Math.round(h*.5));
  const dw=Math.round(w*dpr),dh=Math.round(h*dpr);
  if(core.width!==dw||core.height!==dh){core.width=dw;core.height=dh}
  if(nearBloom.width!==bw||nearBloom.height!==bh){nearBloom.width=farBloom.width=bw;nearBloom.height=farBloom.height=bh}
  coreCtx.setTransform(dw/w,0,0,dh/h,0,0);bloomCtx.setTransform(bw/w,0,0,bh/h,0,0);
  coreCtx.clearRect(0,0,w,h);bloomCtx.clearRect(0,0,w,h);
  makeCellPaths(w,h);
  for(let i=0;i<cellColors.length;i++){
   const c=cellColors[i];if(!c)continue;
   const age=entering?(ignitionStart?now-ignitionStart-(cellDelays[i]||0):-1):Infinity;if(age<0)continue;
   const ignition=Math.min(1,age/80),glowIgnition=Math.max(0,Math.min(1,(age-115)/210));
   let power=1,heat=age<312?Math.max(0,1-Math.abs(age-70)/242)*.10:0,alpha=ignition;
   const event=effects.get(i);
   if(event){const phase=Math.min(1,(now-event.start)/event.duration),p=Math.sin(Math.PI*phase);
    if(phase>=1)effects.delete(i);
    else if(event.kind==='tr-cell-overlight'){heat=Math.max(heat,p*.27);power=1+p*.16}
    else if(event.kind==='tr-cell-dropout'){alpha*=1-p*.96;power=1-p*.88}
    else power=1+p*.19;
   }
   // Preserve the chroma of the measured colours; roll off bright cores without bleaching.
   const peak=Math.max(...c)/255,luma=.2126*c[0]+.7152*c[1]+.0722*c[2],exposure=.94-.16*peak*peak;
   const shade=c.map(n=>Math.round(Math.max(0,Math.min(255,((luma+(n-luma)*1.10)*exposure*(1-heat)+255*heat)*power))));
   const lens=cellOptics[i];
   coreCtx.globalAlpha=alpha;
   // Actual RGB separation, not a coloured outline hidden underneath a solid cell.
   // Red and blue refract in opposite directions, and green stays on the optical path.
   if(lens&&lens.amount>.12){
    const dx=lens.dx,dy=lens.dy;
    coreCtx.globalCompositeOperation='lighter';
    coreCtx.translate(dx,dy);coreCtx.fillStyle=rgb([shade[0],0,0]);coreCtx.fill(cellPaths[i]);
    coreCtx.translate(-dx,-dy);coreCtx.fillStyle=rgb([0,shade[1],0]);coreCtx.fill(cellPaths[i]);
    coreCtx.translate(-dx,-dy);coreCtx.fillStyle=rgb([0,0,shade[2]]);coreCtx.fill(cellPaths[i]);
    coreCtx.translate(dx,dy);coreCtx.globalCompositeOperation='source-over';
   }else{coreCtx.fillStyle=rgb(shade);coreCtx.fill(cellPaths[i]);}
   if(glowIgnition>0){const strength=Math.pow(Math.max(c[0],c[1],c[2])/255,1.65)*.85*power*glowIgnition*alpha;
    bloomCtx.fillStyle=rgb(c.map(n=>Math.round(Math.min(255,n*strength))));bloomCtx.fill(cellPaths[i])}
  }
  coreCtx.globalAlpha=1;
  farCtx.clearRect(0,0,bw,bh);farCtx.drawImage(nearBloom,0,0);
 }
 function opticalTick(){
  const moving=performance.now()-lastOpticalMotion<650;
  if(!reducedMotion.matches&&!document.hidden&&!root.hidden&&!root.classList.contains('tr-atlas-entering')&&palette.getClientRects().length&&cellColors.length){
   const count=2+(Math.random()<.8?1:0)+(Math.random()<.45?1:0);
   for(let j=0;j<count&&effects.size<18;j++){
    const i=Math.floor(Math.random()*cellColors.length);if(effects.has(i))continue;
    const r=Math.random(),hot=[...effects.values()].some(e=>e.kind==='tr-cell-overlight');
    const kind=r<.12&&!hot?'tr-cell-overlight':r<.36?'tr-cell-dropout':'tr-cell-pulse',duration=kind==='tr-cell-pulse'?1300+Math.random()*1600:kind==='tr-cell-dropout'?360+Math.random()*230:650;
    effects.set(i,{kind,duration,start:performance.now()});
   }
  }
  setTimeout(opticalTick,moving?260+Math.random()*200:370+Math.random()*300);
 }
 setTimeout(opticalTick,1000);
 setInterval(()=>{if(!document.hidden&&!root.hidden&&!reducedMotion.matches&&palette.getClientRects().length&&cellColors.length)drawBloom()},65);
 // A separate light plane animates only the selected edge filaments.
 // The image, guides and sample coordinates never need to be rerendered for this motion.
 const depth=document.createElement('canvas');depth.className='tr-depth-filaments';depth.setAttribute('aria-hidden','true');canvas.after(depth);depth.hidden=true;
 const dc=depth.getContext('2d');let edgeKey='',edgeStrands=[],depthActive=false,lastDepthDraw=-Infinity;
 function drawDepth(x,y,iw,ih,w,h){
  const d=Math.min(iw*.095,x-6,h-y-ih-16,46);if(d<2){depth.hidden=true;return}
  const now=performance.now(),key=[index,w,h,x,y,iw,ih].join('/'),changed=key!==edgeKey;
  if(changed){
   edgeKey=key;edgeStrands=[];
   const seed=i=>((Math.imul(i+1,1597334677)^Math.imul(index+19,2246822519))>>>0)/4294967296;
   for(const side of ['left','bottom']){
    const count=Math.ceil((side==='left'?ih:iw)/1.8);
    for(let i=0;i<count;i++){
     if(seed(i*7+(side==='left'?0:3))>=.5)continue;
     const f=(i+.5)/count,c=side==='left'?color(0,f*(sample.height-1)):color(f*(sample.width-1),sample.height-1);
     edgeStrands.push({side,f,c:rgb(c),offset:seed(i*13+2)*3400,period:8400+seed(i*31+9)*10000,phase:seed(i*57+5)*6.283,len:.38+.62*seed(i*17+4),width:(side==='left'?ih:iw)/count*1.9});
    }
   }
  }
  if(!changed&&!depth.hidden&&now-lastDepthDraw<80)return;lastDepthDraw=now;
  depth.hidden=false;const dp=Math.min(devicePixelRatio||1,1.5),dw=Math.round(w*dp),dh=Math.round(h*dp);
  if(depth.width!==dw||depth.height!==dh){depth.width=dw;depth.height=dh}
  dc.setTransform(dw/w,0,0,dh/h,0,0);dc.clearRect(0,0,w,h);
  const smooth=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)};
  dc.save();dc.beginPath();dc.rect(0,0,x,h);dc.rect(x,y+ih,w-x,h-y-ih);dc.clip();
  dc.lineCap='butt';
  for(const s of edgeStrands){
   const age=experiment?.edgeAge?.(s.side==='left'?0:s.f,s.side==='left'?s.f:1)??now;
   if(age<s.offset)continue;
   const t=(age-s.offset)%s.period,initial=smooth((age-s.offset)/600),build=1120,hold=1440,fade=1700;
   if(t>build+hold+fade)continue;
   const opacity=(t<build?smooth(t/380):t<build+hold?1:1-smooth((t-build-hold)/fade))*initial;
   const count=Math.floor(10*Math.min(1,t/build));if(!count)continue;
   const length=d*s.len,a=s.side==='left'?x:x+iw*s.f,b=s.side==='left'?y+ih*s.f:y+ih;
   dc.lineWidth=s.width;dc.strokeStyle=s.c;
   // Fixed diagonal slices illuminate from the micrograph backwards. Slight local luminance flutter, not shape movement.
   for(let k=0;k<count;k++){
    const u=k/10,v=(k+1)/10;
    const flutter=.86+.095*Math.sin(now*.013+s.phase+k*.8)+.045*Math.sin(now*.027+s.phase*2+k*1.7);
    dc.globalAlpha=opacity*(.17+.55*(1-u))*flutter;
    dc.beginPath();dc.moveTo(a-length*u,b+length*u);dc.lineTo(a-length*v,b+length*v);dc.stroke();
   }
  }
  dc.restore();
 }
 setInterval(()=>{if(depthActive&&rect&&!document.hidden&&!root.hidden&&!reducedMotion.matches)drawDepth(rect.x,rect.y,rect.iw,rect.ih,rect.w,rect.h)},85);
 const contours=new Map();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const value=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text};
 const def=()=>specimens[catalogue[index][0]]||[];
 const color=(x,y)=>{const i=(clamp(Math.round(y),0,sample.height-1)*sample.width+clamp(Math.round(x),0,sample.width-1))*4;return [pixels[i],pixels[i+1],pixels[i+2]]};
 const scale=()=>scales[catalogue[index][0]];
 const mm=n=>Number(n.toFixed(n<1?3:2)).toString();
 const rulerUnit=()=> 'mm';
 const rulerFactor=()=>rulerUnit()==='µm'?1000:1;
 const coordinate=n=>rulerUnit()==='µm'?String(Math.round(n)):mm(n);
 const position=(x,y)=>scale()?coordinate(x/sample.width*scale().width*rulerFactor())+' / '+coordinate(y/sample.width*scale().width*rulerFactor())+' '+rulerUnit():Math.round(x/sample.width*100)+' / '+Math.round(y/sample.height*100)+'%';
 const scaleMetrics=()=>{
  const calibration=scale(),factor=rulerFactor(),unit=rulerUnit(),totalX=calibration?calibration.width*factor:100,totalY=calibration?totalX*sample.height/sample.width:100;
  const target=totalX/6,p=10**Math.floor(Math.log10(target));
  const major=[1,2,2.5,5,10].map(n=>n*p).reduce((best,n)=>Math.abs(Math.log(n/target))<Math.abs(Math.log(best/target))?n:best);
  return {calibration,unit,totalX,totalY,major,minor:major/4};
 };
 const halfRegion=()=>Math.min(58,Math.max(22,rect.iw*70/1536));
 const rgb=c=>'rgb('+c.join(',')+')';
 function nearest(x,y){let d=.065,found=-1;def().forEach((group,i)=>group.points.forEach(([u,v])=>{const t=Math.hypot(u-x/sample.width,v-y/sample.height);if(t<d){d=t;found=i}}));return found}
 function fit(){
  let b=canvas.getBoundingClientRect();if(b.width<2||b.height<2)return null;
  const dpr=Math.min(devicePixelRatio||1,2),w=b.width,portrait=mobile.matches;
  const left=portrait?26:42,right=left,top=portrait?42:46,bottom=top;
  let h=b.height,iw=0,ih=0,x=0,y=0;
  if(photo){
   // The viewing frame is fixed by CSS, independent of sample and analysis
   // tab. Fit the image without stretching; anchor rulers to its physical
   // origin and balance any fractional vertical interval at the edges.
   const m=scaleMetrics(),aspect=sample.height/sample.width;
   const targetW=Math.max(1,Math.min(w-left-right,(h-top-bottom)/aspect));
   const targetPitch=targetW*m.minor/m.totalX;
   if(targetPitch>=1){
    const countX=Math.max(2,Math.ceil(w/targetPitch)),pitchX=w/countX;
    iw=pitchX*m.totalX/m.minor;ih=iw*aspect;
    const pitchY=ih*m.minor/m.totalY,edgeY=(h-Math.floor(h/pitchY+1e-8)*pitchY)/2;
    x=Math.round((w-iw)/2/pitchX)*pitchX;
    y=edgeY+Math.round(((h-ih)/2-edgeY)/pitchY)*pitchY;
   }else{
    iw=targetW;ih=iw*aspect;x=(w-iw)/2;y=(h-ih)/2;
   }
  }
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  return {w,h,x,y,iw,ih,left,top,right,bottom};
 }
 // Retain the former Atlas's colour-connected, interpretive region outlines.
 function outline(i){
  if(contours.has(i))return contours.get(i);
  const w=128,h=Math.max(1,Math.round(w*sample.height/sample.width)),used=new Set(),edges=[];
  const rgbAt=(x,y)=>color(x/w*sample.width,y/h*sample.height);
  for(const [u,v] of def()[i].points){
   const x=clamp(Math.floor(u*w),0,w-1),y=clamp(Math.floor(v*h),0,h-1),seed=y*w+x;
   if(used.has(seed))continue;
   const c=rgbAt(x,y),region=new Set([seed]),q=[seed],limit=Math.round(w*h*.12);
   for(let p=0;p<q.length&&q.length<=limit;p++){const k=q[p],a=k%w,b=Math.floor(k/w);
    for(const [nx,ny] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){const n=ny*w+nx;if(nx<0||nx>=w||ny<0||ny>=h||region.has(n))continue;const t=rgbAt(nx,ny);if(Math.hypot(t[0]-c[0],t[1]-c[1],t[2]-c[2])>54)continue;region.add(n);q.push(n)}
   }
   if(q.length>limit)continue;
   for(const k of region){used.add(k);const a=k%w,b=Math.floor(k/w);if(a===0||a===w-1||b===0||b===h-1||!region.has(k-1)||!region.has(k+1)||!region.has(k-w)||!region.has(k+w))edges.push([a/w,b/h,1/w,1/h])}
  }
  contours.set(i,edges);return edges;
 }
 function drawStage(){
  rect=fit();if(!rect)return;const {w,h,x,y,iw,ih}=rect;
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  if(entryPending)return;
  // Clamp skipped frames so a suspended or busy browser never jumps through calibration.
  if(entryStarted!==null&&entryElapsed<ENTRY_DURATION){const now=performance.now();entryElapsed=Math.min(ENTRY_DURATION,entryElapsed+Math.max(0,Math.min(34,now-entryLastFrame)));entryLastFrame=now}
  const entryAge=entryStarted===null?Infinity:entryElapsed;
  const entering=entryAge<ENTRY_DURATION;
  if(entryStarted!==null){
   if(entryAge<FRAME_DURATION){root.style.setProperty('--atlas-frame-first',`${100*clamp(entryAge/(FRAME_DURATION*.55),0,1)}%`);root.style.setProperty('--atlas-frame-last',`${100*clamp((entryAge-FRAME_DURATION*.55)/(FRAME_DURATION*.45),0,1)}%`)}
   else if(!root.classList.contains('tr-atlas-lines-ready'))root.classList.add('tr-atlas-lines-ready');
   if(entryAge>=LABEL_TIME&&!root.classList.contains('tr-atlas-labels-ready'))root.classList.add('tr-atlas-labels-ready');
   if(!entering&&!root.classList.contains('tr-atlas-object-ready')){root.classList.add('tr-atlas-object-ready');experiment?.startEntry?.(0)}
  }
  if(!entering&&photo&&pixels&&iw>0&&ih>0){(experiment?experiment.draw(ctx,sample,x,y,iw,ih):ctx.drawImage(sample,x,y,iw,ih));depthActive=!experiment||experiment.hasEdgeTrails?.();if(depthActive)drawDepth(x,y,iw,ih,w,h);else depth.hidden=true}else{depthActive=false;depth.hidden=true}
  if(!photo||!pixels||iw<=0||ih<=0)return;
  // Common physical grid. Major crosses are kept away from ruler labels
  // and the frame boundaries; the calibrated zero remains the image origin.
  const {calibration,unit,totalX,totalY,major,minor}=scaleMetrics();
  const lattice=(total,step,origin,extent,edge,fn)=>{
   const spacing=extent*step/total,start=Math.ceil(-origin/spacing-1e-8),end=Math.floor((edge-origin)/spacing+1e-8);
   for(let n=start;n<=end;n++)fn(n,origin+n*spacing,n>=0&&n*step<=total+1e-6);
  };
  const gridProgress=clamp((entryAge-FRAME_DURATION)/550,0,1),tickProgress=clamp((entryAge-800)/600,0,1);
  ctx.save();ctx.globalAlpha=gridProgress;ctx.beginPath();
  lattice(totalX,major,x,iw,w,(_,a)=>lattice(totalY,major,y,ih,h,(_,b)=>{
   if(a<10||a>w-32||b<34||b>h-31||a>w*gridProgress)return;
   ctx.moveTo(a-3,b);ctx.lineTo(a+3,b);ctx.moveTo(a,b-3);ctx.lineTo(a,b+3);
  }));
  ctx.strokeStyle='rgba(0,0,0,.52)';ctx.lineWidth=1.8;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
  // Frame corners themselves are the terminal marks, not extra ticks.
  const pitchX=iw*minor/totalX,pitchY=ih*minor/totalY,maxTick=Math.min(11,pitchX*.75,pitchY*.75);
  const tickLength=(n,inImage)=>Math.min(maxTick,inImage?(n%4===0?11:n%2===0?7:4):4);
  ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#fff';ctx.strokeStyle='#aaa';ctx.lineWidth=1;
  ctx.beginPath();ctx.textAlign='center';ctx.textBaseline='top';
  lattice(totalX,minor,x,iw,w,(n,pos,inImage)=>{
   if(pos<.5||pos>w-.5||pos>w*tickProgress)return;
   ctx.moveTo(pos,h);ctx.lineTo(pos,h-tickLength(n,inImage));
   if(n%4===0&&inImage)ctx.fillText(mm(n*minor),pos,h-23);
  });
  ctx.textAlign='right';ctx.textBaseline='middle';
  lattice(totalY,minor,y,ih,h,(n,pos,inImage)=>{
   if(pos<.5||pos>h-Math.max(.5,maxTick)||pos>h*tickProgress)return;
   ctx.moveTo(w,pos);ctx.lineTo(w-tickLength(n,inImage),pos);
   if(n%4===0&&inImage)ctx.fillText(mm(n*minor),w-14,pos);
  });
  ctx.stroke();ctx.textAlign='center';ctx.textBaseline='middle';if(tickProgress===1)ctx.fillText(unit,w-17,h-12);
  if(entering){queue();return}
  if(!experiment?.suppressRegistered?.()&&pinned>=0){ctx.fillStyle='rgba(255,255,255,.82)';for(const [u,v,s,t] of outline(pinned))ctx.fillRect(x+u*iw,y+v*ih,Math.max(1,s*iw),Math.max(1,t*ih))}
  if(!experiment?.suppressRegistered?.()&&markers&&markerGroup>=0){ctx.lineWidth=1;for(const [u,v] of def()[markerGroup].points){const a=x+u*iw,b=y+v*ih;ctx.strokeStyle='#fff';ctx.fillStyle=rgb(color(u*sample.width,v*sample.height));ctx.fillRect(a-3,b-3,6,6);ctx.strokeRect(a-4,b-4,8,8)}}
  const a=x+px/sample.width*iw,b=y+py/sample.height*ih,half=halfRegion(),corner=half*22/70;
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=.8;ctx.setLineDash([3,3]);ctx.beginPath();
  if(b-half>0){ctx.moveTo(a,0);ctx.lineTo(a,b-half)}if(b+half<h){ctx.moveTo(a,b+half);ctx.lineTo(a,h)}
  if(a-half>0){ctx.moveTo(0,b);ctx.lineTo(a-half,b)}if(a+half<w){ctx.moveTo(a+half,b);ctx.lineTo(w,b)}ctx.stroke();ctx.setLineDash([]);
  // Four open corners, and an independent cross with an empty centre.
  ctx.strokeStyle='#fff';ctx.lineWidth=1.35;ctx.beginPath();
  for(const dx of [-1,1])for(const dy of [-1,1]){const xx=a+dx*half,yy=b+dy*half;ctx.moveTo(xx-dx*corner,yy);ctx.lineTo(xx,yy);ctx.lineTo(xx,yy-dy*corner)}
  for(const d of [-1,1]){ctx.moveTo(a+d*3,b);ctx.lineTo(a+d*10,b);ctx.moveTo(a,b+d*3);ctx.lineTo(a,b+d*10)}ctx.stroke();
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(position(px,py),clamp(a+half+5,rect.left,w-rect.right-100),clamp(b+half+5,rect.top,h-rect.bottom-12));
  // Solid triangular indicators mark the cursor's projected positions.
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(a,h-11);ctx.lineTo(a-4,h);ctx.lineTo(a+4,h);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(w-11,b);ctx.lineTo(w,b-4);ctx.lineTo(w,b+4);ctx.closePath();ctx.fill();ctx.restore();
 }
 function drawPalette(){
  if(!rect||rect.iw<=0)return;
  // Preserve the original thin horizontal palette cells as the panel grows.
  // The number of rows follows the available height, not the cell height.
  const portrait=mobile.matches;
  if(portrait&&palette.clientHeight<1)return;
  const cols=portrait?16:4,rows=portrait?Math.max(1,Math.round(palette.clientHeight/6.4)):100,region=Math.round(halfRegion()*2*sample.width/rect.iw);
  const key=[index,px,py,cols,rows,region].join('/');if(key===paletteKey&&cellColors.length===cols*rows)return;paletteKey=key;
  if(portrait&&palette.style.getPropertyValue('--atlas-palette-rows')!==String(rows))palette.style.setProperty('--atlas-palette-rows',String(rows));
  if(cellColors.length!==cols*rows){
   effects.clear();cellColors=new Array(cols*rows);cellDelays=Array.from({length:cols*rows},()=>Math.round(Math.random()*1105));palette.replaceChildren(core,nearBloom,farBloom);
  }
  for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){
   // Four lanes, folded into four bands on portrait screens as in Jade Atlas.
   // Stagger the sampling points within each lane for a more fluid colour field.
   const lane=col%4,band=mobile.matches?Math.floor(col/4):0,n=mobile.matches?band*rows+row:row,totalRows=portrait?rows*4:100;
   const shift=.22*Math.sin(n*1.73+lane*2.7),sx=px+((lane+.5+shift)/4-.5)*region,sy=py+((n+.5)/totalRows-.5)*region;
   const i=col*rows+row,c=color(sx,sy);cellColors[i]=c;
  }
  bloomCols=cols;bloomRows=rows;drawBloom();
  value('#atlas-sample-meta',cols+' × '+rows+(scale()?' · '+mm(region/sample.width*scale().width)+' mm':''));
  const c=color(px,py);sc.fillStyle=rgb(c);sc.fillRect(0,0,swatch.width,swatch.height);value('#atlas-hex','#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase());value('#atlas-rgb','RGB '+c.join(' / '));value('#atlas-xy','XY '+position(px,py));
 }
 function buildLegend(){
  tags.replaceChildren();
  def().forEach((group,i)=>{
   const button=document.createElement('button');button.type='button';button.className='tr-mineral-legend-button';button.setAttribute('aria-pressed','false');
   const colors=document.createElement('span');colors.className='tr-mineral-legend-swatches';colors.setAttribute('aria-hidden','true');
   const found=[];
   for(const [u,v] of group.points){const c=color(u*sample.width,v*sample.height);if(!found.some(a=>Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2])<46))found.push(c);if(found.length===6)break}
   for(const c of found){const sq=document.createElement('i');sq.style.backgroundColor=rgb(c);colors.append(sq)}
   const info=document.createElement('span'),name=document.createElement('strong'),formula=document.createElement('small');name.textContent=group.name;formula.textContent=detail(catalogue[index][0],group.name)||'Mapped visual feature';info.append(name,formula);button.append(colors,info);
   button.onclick=()=>{pinned=pinned===i?-1:i;markerGroup=i;queue()};tags.append(button);
  });
 }
 function material(){
  const group=def()[selected];value('#atlas-material',group?group.name:'Unmapped region');value('#atlas-formula',group?detail(catalogue[index][0],group.name)||'Mapped visual feature':'No registered mineral at this position');
  [...tags.children].forEach((b,i)=>{const state=String(i===pinned);if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state)});
  value('#atlas-selection',pinned>=0?def()[pinned].name+' · '+def()[pinned].points.length+' mapped locations':'Select a mineral to reveal its mapped regions.');
 }
 function render(){if(!pixels||entryPending)return;drawStage();
  if(entryStarted!==null){
   if(entryElapsed<ENTRY_DURATION||experiment?.isGrowing?.())return;
   if(!root.classList.contains('tr-atlas-data-ready')){ignitionStart=performance.now();drawPalette();root.classList.add('tr-atlas-data-ready');const token=request;setTimeout(()=>{if(token===request)clearEntry()},PIXEL_ENTRY_DURATION)}
  }
  drawPalette();material();
  const hud=$('#atlas-chunk-label'),info=experiment?.hoverInfo?.();
  hud.hidden=!info;
  if(info){value('#atlas-chunk-name',info.name||info.family+' optical region');value('#atlas-chunk-formula',info.name?(detail(catalogue[index][0],info.name)||'Interpretive mapped region'):'No registered mineral')}
 }
 function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(root.hidden)return;if(lastPointer&&rect&&photo){const {u,v}=lastPointer;lastPointer=null;px=clamp(Math.round((u-rect.x)/rect.iw*sample.width),0,sample.width-1);py=clamp(Math.round((v-rect.y)/rect.ih*sample.height),0,sample.height-1);selected=nearest(px,py);if(selected>=0)markerGroup=selected}render()})}
 const hint=$('.tr-instrument-hint');
 const hideHint=()=>{hint.hidden=true};
 root.addEventListener('pointerdown',hideHint,{once:true,passive:true});
 canvas.addEventListener('pointermove',hideHint,{once:true,passive:true});
 canvas.addEventListener('keydown',hideHint,{once:true});
 function move(e){if(!photo||!rect)return;const p=opticalPoint(e),b=canvas.getBoundingClientRect(),u=p.x-b.left,v=p.y-b.top;const inside=u>=rect.x&&u<=rect.x+rect.iw&&v>=rect.y&&v<=rect.y+rect.ih;canvas.classList.toggle('is-sampling',inside);if(!inside){if(e.pointerType!=='touch'){experiment?.hover?.(null,null);queue()}return}lastOpticalMotion=performance.now();experiment?.hover?.((u-rect.x)/rect.iw,(v-rect.y)/rect.ih,mobile.matches||e.pointerType==='touch');lastPointer={u,v};queue()}
 canvas.addEventListener('pointerleave',e=>{canvas.classList.remove('is-sampling');if(e.pointerType!=='touch'){experiment?.hover?.(null,null);queue()}});canvas.addEventListener('click',e=>{if(touchDragged&&performance.now()-lastTouchEnd<800)return;if(!photo||!rect)return;const p=opticalPoint(e),b=canvas.getBoundingClientRect(),u=(p.x-b.left-rect.x)/rect.iw,v=(p.y-b.top-rect.y)/rect.ih;if(u>=0&&u<=1&&v>=0&&v<=1)experiment?.pick?.(u,v)});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&touchStart&&Math.hypot(e.clientX-touchStart[0],e.clientY-touchStart[1])>7)touchDragged=true;move(e)},{passive:true});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchStart=[e.clientX,e.clientY];touchDragged=false;canvas.setPointerCapture?.(e.pointerId)}move(e)},{passive:true});
 canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){lastTouchEnd=performance.now();touchStart=null}});
 canvas.addEventListener('pointercancel',e=>{if(e.pointerType==='touch'){touchDragged=true;lastTouchEnd=performance.now();touchStart=null}});
 canvas.addEventListener('keydown',e=>{if(pixels&&(e.key==='Enter'||e.key===' ')){e.preventDefault();experiment?.pick?.(px/sample.width,py/sample.height);return}if(!pixels||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?16:4;px=clamp(px+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),0,sample.width-1);py=clamp(py+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0),0,sample.height-1);selected=nearest(px,py);if(selected>=0)markerGroup=selected;queue()});
 mapButton.onclick=()=>{markers=!markers;if(markerGroup<0)markerGroup=pinned>=0?pinned:selected>=0?selected:0;mapButton.setAttribute('aria-pressed',String(markers));queue()};
 experiment?.connect(queue);
 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{root.dataset.analysisTab=b.dataset.tab;root.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-selected',String(t===b)));queue()});
 function load(n){
  const first=!loaded;clearEntry();paletteKey='';entryPending=first&&!reducedMotion.matches;if(entryPending)root.classList.add('tr-atlas-entering');
  index=(n+catalogue.length)%catalogue.length;loaded=true;$('#atlas-specimen-name').textContent=catalogue[index][1];select.setAttribute('aria-label','Choose mineral sample: '+catalogue[index][1]);[...menu.children].forEach((b,i)=>b.setAttribute('aria-selected',String(index===i)));photo=null;pixels=null;selected=-1;pinned=-1;markerGroup=-1;experiment?.reset();$('#atlas-chunk-label').hidden=true;lastPointer=null;contours.clear();for(const id of ['#atlas-hex','#atlas-rgb','#atlas-xy','#atlas-dimensions'])value(id,'—');canvas.classList.remove('is-sampling');effects.clear();cellColors=[];cellDelays=[];ignitionStart=0;palette.replaceChildren();tags.replaceChildren();sc.fillStyle='#000';sc.fillRect(0,0,swatch.width,swatch.height);material();status.textContent='Loading micrograph…';drawStage();
  const item=catalogue[index],token=++request,img=new Image();value('#atlas-number','Mineral sample / '+String(index+1).padStart(3,'0'));value('#atlas-name',item[1]);value('#atlas-description',item[2]);value('#atlas-credit',item[3]||'Polarized-light micrograph');
  img.onload=()=>{if(token!==request)return;photo=img;const k=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));sample.width=Math.max(1,Math.round(img.naturalWidth*k));sample.height=Math.max(1,Math.round(img.naturalHeight*k));sctx.drawImage(img,0,0,sample.width,sample.height);pixels=sctx.getImageData(0,0,sample.width,sample.height).data;
  px=Math.floor(sample.width/2);py=Math.floor(sample.height/2);selected=nearest(px,py);markerGroup=selected>=0?selected:0;buildLegend();const entryDelay=entryPending?3600000:0;experiment?.prepare(sample,def(),null,null,entryDelay);value('#atlas-dimensions',scale()?'Field of view: '+mm(scale().width)+' × '+mm(scale().width*sample.height/sample.width)+' mm'+(scale().illustrative?' (illustrative, not measured)':scale().approx?' (estimated from print magnification)':''):'Physical scale not documented');status.textContent='';if(entryDelay){requestAnimationFrame(()=>{if(token!==request)return;entryPending=false;entryStarted=entryLastFrame=performance.now();entryElapsed=0;root.classList.add('tr-atlas-running');queue()})}else render()};
  img.onerror=()=>{if(token===request){clearEntry();status.textContent='Micrograph unavailable. Select another specimen.'}};img.src='/assets/bg/'+item[0];
 }
 function closeMenu(focus=false){menu.hidden=true;select.setAttribute('aria-expanded','false');if(focus)select.focus()}
 function openMenu(){menu.hidden=false;select.setAttribute('aria-expanded','true');menu.children[index]?.focus()}
 catalogue.forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.textContent=item[1];b.onclick=()=>{closeMenu(true);load(i)};menu.append(b)});
 select.onclick=()=>menu.hidden?openMenu():closeMenu(true);
 select.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openMenu()}else if(e.key==='Escape')closeMenu(true)};
 menu.onkeydown=e=>{const i=[...menu.children].indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();closeMenu(true)}else if(e.key==='Tab'){closeMenu()}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();menu.children[e.key==='Home'?0:e.key==='End'?catalogue.length-1:(i+(e.key==='ArrowDown'?1:-1)+catalogue.length)%catalogue.length]?.focus()}};
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.parentElement.contains(e.target))closeMenu()});
 $('#atlas-prev').onclick=()=>load(index-1);$('#atlas-next').onclick=()=>load(index+1);
 new ResizeObserver(()=>queue()).observe(canvas);mobile.addEventListener?.('change',queue);
 const ready=()=>{if(!root.hidden){if(!loaded)load(0);else queue()}};new MutationObserver(ready).observe(root,{attributes:true,attributeFilter:['hidden']});ready();
}
