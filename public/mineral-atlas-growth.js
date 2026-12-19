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
 const grain=document.createElement('canvas');grain.width=grain.height=128;
 const grainCtx=grain.getContext('2d'),noise=grainCtx.createImageData(128,128);
 for(let i=0;i<noise.data.length;i+=4){const tone=Math.random()<.5?0:255;noise.data[i]=noise.data[i+1]=noise.data[i+2]=tone;noise.data[i+3]=Math.round(Math.random()*28)}
 grainCtx.putImageData(noise,0,0);document.body.style.setProperty('--atlas-grain',`url("${grain.toDataURL()}")`);

 // A real barrel displacement map, with separately refracted RGB channels.
 // The neutral centre is preserved and the four corners bend inwards.
 const screen=document.querySelector('main'),ns='http://www.w3.org/2000/svg';
 const opticalMap=document.createElement('canvas');opticalMap.width=opticalMap.height=128;
 const om=opticalMap.getContext('2d'),mapData=om.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=x/127*2-1,v=y/127*2-1,r=(u*u+v*v)/2,i=(y*128+x)*4;
  mapData.data[i]=Math.round(128+118*u*r);mapData.data[i+1]=Math.round(128+118*v*r);mapData.data[i+2]=128;mapData.data[i+3]=255;
 }
 om.putImageData(mapData,0,0);
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-hidden','true');svg.classList.add('tr-crt-defs');
 const filter=document.createElementNS(ns,'filter');filter.id='tr-crt-lens';filter.setAttribute('filterUnits','userSpaceOnUse');filter.setAttribute('primitiveUnits','userSpaceOnUse');filter.setAttribute('color-interpolation-filters','sRGB');
 const add=(name,attrs)=>{const el=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);filter.append(el);return el};
 const lens=add('feImage',{href:opticalMap.toDataURL(),preserveAspectRatio:'none',result:'lens'});
 lens.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',opticalMap.toDataURL());
 const channels=['R','G','B'].map((ch,i)=>{
  const d=add('feDisplacementMap',{in:'SourceGraphic',in2:'lens',xChannelSelector:'R',yChannelSelector:'G',result:'warp'+ch});
  const rows=Array.from({length:3},(_,k)=>[0,0,0,0,0].map((n,l)=>k===i&&l===i?1:0).join(' '));
  add('feColorMatrix',{in:'warp'+ch,type:'matrix',values:rows.join(' ')+' 0 0 0 1 0',result:'light'+ch});
  return d;
 });
 add('feBlend',{in:'lightR',in2:'lightG',mode:'screen',result:'rg'});add('feBlend',{in:'rg',in2:'lightB',mode:'screen'});
 svg.append(filter);document.body.append(svg);
 let lensScale=0;
 function sizeLens(){
  if(!screen)return;const w=screen.clientWidth,h=screen.clientHeight;if(!w||!h)return;
  lensScale=mobile.matches?19:31; // CSS pixels, with ~half this displacement at the extreme corner.
  for(const node of [filter,lens])for(const [k,v] of Object.entries({x:0,y:0,width:w,height:h}))node.setAttribute(k,v);
  channels.forEach((d,i)=>d.setAttribute('scale',lensScale+[4,0,-4][i]));
  screen.classList.add('tr-crt-screen');
 }
 if(screen){sizeLens();new ResizeObserver(sizeLens).observe(screen);mobile.addEventListener?.('change',sizeLens)}
 const glass=document.createElement('div');glass.className='tr-crt-glass';glass.setAttribute('aria-hidden','true');document.body.append(glass);
 // Map the visible pointer back through the green (central) optical channel.
 function opticalPoint(e){
  const sr=screen?.getBoundingClientRect();let x=e.clientX,y=e.clientY;
  if(sr?.width&&sr?.height&&screen.classList.contains('tr-crt-screen')){
   const u=(x-sr.left)/sr.width*2-1,v=(y-sr.top)/sr.height*2-1,r=(u*u+v*v)/2;
   x+=lensScale*118/255*u*r;y+=lensScale*118/255*v*r;
  }
  return {x,y};
 }
 const nearBloom=document.createElement('canvas'),farBloom=document.createElement('canvas');
 nearBloom.className='tr-palette-bloom tr-bloom-near';farBloom.className='tr-palette-bloom tr-bloom-far';
 for(const layer of [nearBloom,farBloom])layer.setAttribute('aria-hidden','true');
 const bloomCtx=nearBloom.getContext('2d'),farCtx=farBloom.getContext('2d');
 let cells=[],cellColors=[],bloomCols=0,bloomRows=0,lastOpticalMotion=-Infinity,ignitionStart=0,cellDelays=[],shapes=[],lastShape=0;
 const effects=new Map();
 function drawBloom(){
  if(!cells.length||!bloomCols||!bloomRows||!palette.clientWidth||!palette.clientHeight)return;
  // Render only the emissive highlights. Two independently blurred copies
  // composite over the untextured, exact-colour grid with screen blending.
  const w=Math.ceil(palette.clientWidth),h=Math.ceil(palette.clientHeight);
  if(nearBloom.width!==w||nearBloom.height!==h){nearBloom.width=farBloom.width=w;nearBloom.height=farBloom.height=h}
  bloomCtx.clearRect(0,0,w,h);
  const gapX=mobile.matches?1:3,gapY=1,cw=(w-(bloomCols-1)*gapX)/bloomCols,ch=(h-(bloomRows-1)*gapY)/bloomRows;
  if(cw<=0||ch<=0)return;
  const now=performance.now(),entering=root.classList.contains('tr-atlas-entering');
  if(!entering&&!reducedMotion.matches&&now-lastShape>220){
   lastShape=now;
   for(let i=0;i<cells.length;i++){
    const col=Math.floor(i/bloomRows),row=i%bloomRows,t=now/1400;
    const wave=Math.sin(col*2.39+t*.70),bend=Math.cos(row/bloomRows*Math.PI*2+t*.44+col*.87);
    const sx=1+.17*wave+.105*bend,sy=1+.12*Math.sin(row*.28+col*1.03+t*.83),dx=1.35*Math.sin(row/bloomRows*4.8+t*.56+col*1.8);
    shapes[i]={sx,sy,dx};cells[i].style.transform=`translateX(${dx}px) scale(${sx},${sy})`;
   }
  }
  for(let i=0;i<cellColors.length;i++){
   const ignition=entering?(ignitionStart?Math.max(0,Math.min(1,(now-ignitionStart-(cellDelays[i]||0)-115)/210)):0):1;
   if(ignition<=0)continue;
   let c=cellColors[i];if(!c)continue;
   const event=effects.get(cells[i]);let power=1,heat=0;
   if(event){const t=Math.min(1,(now-event.start)/event.duration),wave=Math.sin(Math.PI*t);if(event.kind==='tr-cell-overlight'){heat=wave*.8;power=1+wave*.6}else if(event.kind==='tr-cell-dropout'){power=1-wave*.88}else power=1+wave*.45}
   const strength=Math.pow(Math.max(...c)/255,1.40)*1.12*power*ignition;
   bloomCtx.fillStyle=rgb(c.map(n=>Math.round(Math.min(255,(n+(255-n)*heat)*strength))));
   const s=shapes[i]||{sx:1,sy:1,dx:0};
   bloomCtx.fillRect(Math.floor(i/bloomRows)*(cw+gapX)+cw*(1-s.sx)/2+s.dx,i%bloomRows*(ch+gapY)+ch*(1-s.sy)/2,cw*s.sx,ch*s.sy);
  }
  farCtx.clearRect(0,0,w,h);farCtx.drawImage(nearBloom,0,0);
 }
 function opticalTick(){
  const moving=performance.now()-lastOpticalMotion<650;
  if(!reducedMotion.matches&&!document.hidden&&!root.hidden&&!root.classList.contains('tr-atlas-entering')&&palette.getClientRects().length&&cells.length){
   // Independent, low-area pulses and interruptions; never flash the full display.
   const count=2+(Math.random()<.8?1:0)+(Math.random()<.45?1:0);
   for(let i=0;i<count&&effects.size<18;i++){
    const cell=cells[Math.floor(Math.random()*cells.length)];if(effects.has(cell))continue;
    const r=Math.random(),hot=[...effects.values()].some(e=>e.kind==='tr-cell-overlight');
    const kind=r<.23&&!hot?'tr-cell-overlight':r<.48?'tr-cell-dropout':'tr-cell-pulse',duration=kind==='tr-cell-pulse'?1300+Math.random()*1600:kind==='tr-cell-dropout'?360+Math.random()*230:650;
    cell.style.setProperty('--atlas-effect-duration',duration+'ms');cell.classList.add(kind);
    const event={kind,duration,start:performance.now()};effects.set(cell,event);
    setTimeout(()=>{if(effects.get(cell)===event){effects.delete(cell);cell.classList.remove(kind);drawBloom()}},duration);
   }
  }
  setTimeout(opticalTick,moving?260+Math.random()*200:370+Math.random()*300);
 }
 setTimeout(opticalTick,1000);
 // Refresh the low-resolution light compositing only while cells are active.
 setInterval(()=>{if(!document.hidden&&!root.hidden&&!reducedMotion.matches&&palette.getClientRects().length&&cells.length)drawBloom()},80);
 const sideLeft=document.createElement('canvas'),sideBottom=document.createElement('canvas');
 function drawDepth(x,y,iw,ih,w,h){
  // Stretch the actual displayed edge pixels diagonally down-left 45°.
  // Read only the visual canvas, never change image geometry or sample data.
  const d=Math.min(iw*.05,x-8,h-y-ih-26,32);if(d<2)return;
  const rx=canvas.width/w,ry=canvas.height/h,sx=Math.round(x*rx),sy=Math.round(y*ry),sw=Math.max(1,Math.floor(iw*rx)),sh=Math.max(1,Math.floor(ih*ry));
  const lw=1,lh=sh,bw=sw,bh=1;
  if(sideLeft.height!==lh){sideLeft.width=lw;sideLeft.height=lh}
  if(sideBottom.width!==bw){sideBottom.width=bw;sideBottom.height=bh}
  const lc=sideLeft.getContext('2d'),bc=sideBottom.getContext('2d');
  lc.drawImage(canvas,sx,sy,1,sh,0,0,lw,lh);bc.drawImage(canvas,sx,sy+sh-1,sw,1,0,0,bw,bh);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.save();ctx.translate(x,y);ctx.transform(-1,1,0,1,0,0);ctx.globalAlpha=.78;ctx.drawImage(sideLeft,0,0,d,ih);
  ctx.globalAlpha=1;let shade=ctx.createLinearGradient(0,0,d,0);shade.addColorStop(0,'rgba(0,0,0,.12)');shade.addColorStop(1,'rgba(0,0,0,.66)');ctx.fillStyle=shade;ctx.fillRect(0,0,d,ih);ctx.restore();
  ctx.save();ctx.translate(x,y+ih);ctx.transform(1,0,-1,1,0,0);ctx.globalAlpha=.84;ctx.drawImage(sideBottom,0,0,iw,d);
  ctx.globalAlpha=1;shade=ctx.createLinearGradient(0,0,0,d);shade.addColorStop(0,'rgba(0,0,0,.08)');shade.addColorStop(1,'rgba(0,0,0,.62)');ctx.fillStyle=shade;ctx.fillRect(0,0,iw,d);ctx.restore();ctx.restore();
 }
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
  if(!entering&&photo&&pixels&&iw>0&&ih>0){(experiment?experiment.draw(ctx,sample,x,y,iw,ih):ctx.drawImage(sample,x,y,iw,ih));drawDepth(x,y,iw,ih,w,h)}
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
  const key=[index,px,py,cols,rows,region].join('/');if(key===paletteKey&&cells.length===cols*rows)return;paletteKey=key;
  if(portrait&&palette.style.getPropertyValue('--atlas-palette-rows')!==String(rows))palette.style.setProperty('--atlas-palette-rows',String(rows));
  if(cells.length!==cols*rows){
   effects.clear();cells=[];cellColors=[];cellDelays=[];shapes=[];const fragment=document.createDocumentFragment();for(let i=0;i<cols*rows;i++){const cell=document.createElement('i');const delay=Math.round(Math.random()*1105);cellDelays.push(delay);cell.style.setProperty('--atlas-pixel-delay',`${delay}ms`);fragment.append(cell);cells.push(cell)}palette.replaceChildren(fragment,nearBloom,farBloom);
  }
  for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){
   // Four lanes, folded into four bands on portrait screens as in Jade Atlas.
   // Stagger the sampling points within each lane for a more fluid colour field.
   const lane=col%4,band=mobile.matches?Math.floor(col/4):0,n=mobile.matches?band*rows+row:row,totalRows=portrait?rows*4:100;
   const shift=.22*Math.sin(n*1.73+lane*2.7),sx=px+((lane+.5+shift)/4-.5)*region,sy=py+((n+.5)/totalRows-.5)*region;
   const i=col*rows+row,c=color(sx,sy);cellColors[i]=c;cells[i].style.setProperty('--atlas-cell',rgb(c));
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
  index=(n+catalogue.length)%catalogue.length;loaded=true;$('#atlas-specimen-name').textContent=catalogue[index][1];select.setAttribute('aria-label','Choose mineral sample: '+catalogue[index][1]);[...menu.children].forEach((b,i)=>b.setAttribute('aria-selected',String(index===i)));photo=null;pixels=null;selected=-1;pinned=-1;markerGroup=-1;experiment?.reset();$('#atlas-chunk-label').hidden=true;lastPointer=null;contours.clear();for(const id of ['#atlas-hex','#atlas-rgb','#atlas-xy','#atlas-dimensions'])value(id,'—');canvas.classList.remove('is-sampling');effects.clear();cells=[];cellColors=[];cellDelays=[];shapes=[];ignitionStart=0;palette.replaceChildren();tags.replaceChildren();sc.fillStyle='#000';sc.fillRect(0,0,swatch.width,swatch.height);material();status.textContent='Loading micrograph…';drawStage();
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
