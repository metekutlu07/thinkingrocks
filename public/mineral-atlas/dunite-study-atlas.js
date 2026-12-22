import {setAtlasSample,setAtlasPresence,atlasWaveform,atlasSoundStatus} from '/public-soundtrack.js?v=11';
import { specimens, formulas } from '/mineral-map.js?v=1';
import { createPaletteRenderer } from '/mineral-palette-renderer.js?v=1';
const catalogue=[
 ['06.jpg','Quartz porphyry','Quartz, alkali feldspar and biotite; phenocrysts in a fine-grained rock.','Alfred Pasieka / Science Photo Library'],
 ['01.jpg','Dunite','Olivine with accessory phlogopite, chromite and calcite.',''],
 ['02.jpeg','Garnetiferous mica schist','Garnet-bearing metamorphic rock.','Power and Syred, Science Photo Library'],
 ['03.jpeg','Kink-folded muscovite','Kink folds in lepidoblastic muscovite layers.','Alex Strekeisen petrography collection'],
 ['04.jpeg','Lithium-rich pegmatite','Quartz, lepidolite and elbaite; lithium-rich reference specimen.','Zybnek Burival, 2015'],
 ['05.jpg','Folded mica schist','Strong folding of alternating quartz and muscovite bands.','Alfred Pasieka, Science Photo Library'],
 ['07.jpg','Zoned plagioclase phenocrysts','Composition changes during crystal growth produce optical zoning.',''],
 ['09.jpg','Augite-bearing syenite','Feldspar-rich igneous rock containing augite.','Alfred Pasieka, Science Photo Library'],
 ['10.jpg','Granite','Quartz, orthoclase, plagioclase, biotite and chlorite.','Alfred Pasieka, Science Photo Library'],
 ['11v.jpg','Garnet mica schist','Mica-rich metamorphic rock containing garnet.','Alfred Pasieka, Science Photo Library'],
 ['12.jpg','Folded muscovite mica schist','Strong folds and bright interference colours of muscovite.','']
];
// Catalogue field widths in mm. Print-derived and illustrative widths are not calibrated microscopy measurements.
// Source print scales: 06.jpg 11× at 60 mm; 07.jpg 2.5× at 35 mm; 10.jpg 8× at 35 mm; 12.jpg 2.9× at 100 mm. The 03.jpeg caption gives a 7 mm field at 2×.
const scales={'06.jpg':{width:60/11,approx:true},'01.jpg':{width:5,illustrative:true},'02.jpeg':{width:5,illustrative:true},'03.jpeg':{width:7},'04.jpeg':{width:7,illustrative:true},'05.jpg':{width:3},'07.jpg':{width:35/2.5,approx:true},'09.jpg':{width:1.2},'10.jpg':{width:35/8,approx:true},'11v.jpg':{width:1.2},'12.jpg':{width:100/2.9,approx:true}};
const specimenMinerals={
 '06.jpg':['Quartz','Alkali feldspar','Biotite'], '01.jpg':['Olivine','Phlogopite','Chromite','Calcite'],
 '02.jpeg':['Muscovite','Biotite','Garnet candidate','Quartz / Feldspar'], '03.jpeg':['Muscovite','Quartz candidate'],
 '04.jpeg':['Quartz','Lepidolite','Elbaite'], '05.jpg':['Quartz','Muscovite'],
 '07.jpg':['Plagioclase phenocryst','Zoned plagioclase','Feldspar microlites candidate'],
 '09.jpg':['Augite candidate','Alkali feldspar candidate','Feldspar candidate'],
 '10.jpg':['Plagioclase','Orthoclase candidate','Quartz candidate','Biotite candidate','Chlorite candidate'],
 '11v.jpg':['Muscovite candidate','Garnet candidate','Quartz candidate'], '12.jpg':['Muscovite','Quartz candidate']
};
const micaFormula='KAl₂(AlSi₃O₁₀)(OH,F)₂',plagFormula='NaAlSi₃O₈–CaAl₂Si₂O₈';
export function mineralFormula(name,file=''){
 if(['Mica','Mica candidate','Mica cleavage','Fold hinge','Kink fold','Schistosity'].includes(name))return file==='04.jpeg'?formulas.Lepidolite:micaFormula;
 if(file==='07.jpg'&&['Crystal core','Crystal rim','Dark crystal zone','Compositional zoning','Crystal boundary'].includes(name))return plagFormula;
 if(name==='Quartz-feldspar groundmass')return 'SiO₂ / (K,Na,Ca)(Al,Si)₄O₈';
 if(name==='Quartz / Feldspar')return 'SiO₂ / (K,Na,Ca)(Al,Si)₄O₈';
 if(name==='Feldspar microlites candidate'||name==='Feldspar candidate')return '(K,Na,Ca)(Al,Si)₄O₈';
 return formulas[name]||'';
}
export function specimenCandidates(file){return specimenMinerals[file]||['Quartz candidate','Feldspar candidate']}
export function hasChemicalFormula(name,file){return /[₀-₉]/.test(mineralFormula(name,file))}
function detail(file,name){
 if(file==='07.jpg'&&name==='Crystal rim')return 'Growth boundary';
 if(/^(05|12)\.jpg$/.test(file)&&['Muscovite','Folded muscovite'].includes(name))return 'KAl₂(AlSi₃O₁₀)(OH)₂';
 if(/^(05|12)\.jpg$/.test(file)&&name==='Fold hinge')return 'Metamorphic deformation';
 if(file==='10.jpg'&&name==='Feldspar twinning')return 'Twin lamellae';
 return mineralFormula(name,file);
}

// Mineral instrument adapted from the Jade Atlas examination layout. All
// sample colours and registered mineral overlays are computed from the micrograph.
export function installMineralAtlas(root,experiment=null){
 if(!root)return;
 const $=s=>root.querySelector(s),canvas=$('#atlas-image'),ctx=canvas.getContext('2d'),
 palette=$('#atlas-palette'),swatch=$('#atlas-swatch'),sc=swatch.getContext('2d'),
 select=$('#atlas-specimen'),menu=$('#atlas-specimen-menu'),tags=$('#atlas-tags'),status=$('#atlas-status'),mapButton=$('#atlas-map');
 const sample=document.createElement('canvas'),sctx=sample.getContext('2d',{willReadFrequently:true});
 const embed = root.dataset.atlasEmbed || '';
 let embedVisible = !('IntersectionObserver' in window);
 let diaryScrolling = false, preparingStudy = false;
 let pendingEmergence = embed === 'emergence';
 let reconstructionPhase = 'growth', loopElapsed = 0, loopLast = 0, loopReverse = null;
 const garnetStudy = root.dataset.diarySpecimen === 'garnet';
 const stopDiaryAnimation = () => {
  if(frame){cancelAnimationFrame(frame);frame=0}
  lastScanFrame=0;
  loopLast=0;
  lastReconstructionFrame=-Infinity;
  edgeClockWall=null;
  experiment?.pauseClock?.();
 };
 const inactive = () => document.hidden || !embedVisible || diaryScrolling;
 function waitForDiaryIdle(continuation=false){
  return new Promise(resolve=>{
   const attempt=()=>{
    if(diaryScrolling){
     setTimeout(attempt,100);
     return;
    }
    resolve();
   };
   if(!continuation&&window.requestIdleCallback)requestIdleCallback(attempt,{timeout:350});
   else setTimeout(attempt,0);
  });
 }
 if (embed) {
  const updateAnimation = () => inactive() ? stopDiaryAnimation() : queue();
  if ('IntersectionObserver' in window) {
   const observer = new IntersectionObserver(([entry]) => {
    embedVisible = entry.isIntersecting;
    updateAnimation();
   });
   observer.observe(root);
   window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }
  window.addEventListener('message', event => {
   if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'diary-scroll') return;
   diaryScrolling = event.data.scrolling === true;
   updateAnimation();
  });
  document.addEventListener('visibilitychange', updateAnimation);
 }
 const mobile=matchMedia(embed ? 'not all' : '(max-width: 700px) and (orientation: portrait)'),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const atlasSessionKey='tr-atlas-visited-v1';let restored=null;if(!embed){try{restored=JSON.parse(sessionStorage.getItem(atlasSessionKey)||'null')}catch{}}
 const returning=!!restored?.complete;if(returning)root.dataset.atlasRestoring='true';
 function rememberAtlas(){if(embed)return;try{sessionStorage.setItem(atlasSessionKey,JSON.stringify({complete:true,index,tab:root.dataset.analysisTab}))}catch{}}
 if(returning){root.classList.remove('tr-atlas-entering');if(['pixel','material','object'].includes(restored.tab))root.dataset.analysisTab=restored.tab}
 const FRAME_DURATION=700,LABEL_TIME=1450,ENTRY_DURATION=1800,PIXEL_ENTRY_DURATION=1650;let entryStarted=null,entryElapsed=0,entryLastFrame=0,entryPending=false,paletteKey='',swap=null,sampleReveal=false,guideInAt=0;
 const entryClasses=['tr-atlas-entering','tr-atlas-running','tr-atlas-lines-ready','tr-atlas-labels-ready','tr-atlas-object-ready','tr-atlas-data-ready'];
 const clearEntry=()=>{entryPending=false;entryStarted=null;entryElapsed=entryLastFrame=0;root.style.removeProperty('--atlas-frame-first');root.style.removeProperty('--atlas-frame-last');root.classList.remove(...entryClasses);setFrameProgress(1,1)};
 if(reducedMotion.matches)root.classList.remove('tr-atlas-entering');
 let cursorPoint=null,samplingImage=false;root.dataset.atlasSampling='empty';
 function samplePresence(inside){inside=!!inside;if(samplingImage===inside)return;samplingImage=inside;root.dataset.atlasSampling=inside?'image':'empty';setAtlasPresence(inside);if(!inside){clearTimeout(readingTimer);readingTimer=0}}
 let index=0,request=0,loaded=false,photo=null,pixels=null,px=0,py=0,selected=-1,pinned=-1,markers=false,markerGroup=-1,rect=null,frame=0,lastPointer=null,touchStart=null,touchDragged=false,lastTouchEnd=0;

 // The optical display is independent of the measurement plane and sampled colours.
 // Fine, low-contrast photographic granularity plus sparse larger dust.
 const grain=document.createElement('canvas');grain.width=grain.height=384;
 const grainCtx=grain.getContext('2d'),noise=grainCtx.createImageData(384,384);
 const desktopOptics=matchMedia(embed ? 'all' : '(min-width: 901px) and (hover: hover) and (pointer: fine)');
 const globs=new Float32Array(96*96);for(let i=0;i<globs.length;i++)globs[i]=(Math.random()+Math.random()-1)*8;
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  const i=(y*384+x)*4,fx=x/4,fy=y/4,gx=Math.floor(fx),gy=Math.floor(fy),u=fx-gx,v=fy-gy;
  const g=(xx,yy)=>globs[(yy%96)*96+xx%96];
  const soft=(g(gx,gy)*(1-u)+g(gx+1,gy)*u)*(1-v)+(g(gx,gy+1)*(1-u)+g(gx+1,gy+1)*u)*v;
  const n=(Math.random()+Math.random()+Math.random()-1.5)*12+soft,tone=n>0?255:0;
  noise.data[i]=tone;noise.data[i+1]=tone;noise.data[i+2]=tone;noise.data[i+3]=Math.min(desktopOptics.matches?36:33,Math.round(Math.abs(n)*(desktopOptics.matches&&n>0?1.62:1.45)));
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

 // A single screen-coordinate lens, rendered directly in each native layer.
 // No ancestor SVG filter: mobile WebKit may omit composited canvas/SVG layers.
 const ns='http://www.w3.org/2000/svg',grid=$('.tr-instrument-grid'),screen=root.closest('main');
 let lensRect=null,lensBow=0,lensInterior=0;
 function sizeLens(){const b=screen.getBoundingClientRect();lensRect=b;lensBow=embed ? 0 : Math.min(24,Math.max(12,Math.min(b.width,b.height)*.044));lensInterior=0}
 sizeLens();
 function unproject(x,y){const b=lensRect,u=2*(x-b.left)/b.width-1,v=2*(y-b.top)/b.height-1;const uu=u*u,vv=v*v,k=lensInterior;return [x+lensBow*u*vv*(1+k*(1-vv))*(1+.45*k*(1-uu)),y+lensBow*v*uu*(1+k*(1-uu))*(1+.45*k*(1-vv))]}
 function project(x,y){
  let a=x,b=y;for(let i=0;i<4;i++){const [u,v]=unproject(a,b);a+=x-u;b+=y-v}return [a,b];
 }
 function localPoint(b,x,y){const v=project(b.left+x,b.top+y);return [v[0]-b.left,v[1]-b.top]}
 function line(b,x0,y0,x1,y1){let d='';const n=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/12));for(let i=0;i<=n;i++){const t=i/n,[x,y]=localPoint(b,x0+(x1-x0)*t,y0+(y1-y0)*t);d+=(i?'L':'M')+x.toFixed(2)+','+y.toFixed(2)}return d}
 const edgeSvg=document.createElementNS(ns,'svg');edgeSvg.setAttribute('aria-hidden','true');edgeSvg.classList.add('tr-crt-frame');
 const path=(name)=>{const p=document.createElementNS(ns,'path');p.classList.add('tr-crt-edge-'+name);p.setAttribute('fill','none');p.setAttribute('vector-effect','non-scaling-stroke');edgeSvg.append(p);return p};
 const frameSides=Array.from({length:4},()=>['red','blue','neutral'].map(name=>{const p=path(name);p.setAttribute('pathLength','1');p.setAttribute('stroke-dasharray','1');return p}));
 const divisionsPath=path('dividers'),selectionPath=path('selection');
 const setFrameProgress=(first,last)=>{frameSides.forEach((side,i)=>{const value=1-(i<2?first:last);for(const p of side)p.setAttribute('stroke-dashoffset',String(value))})};
 setFrameProgress(root.classList.contains('tr-atlas-entering')?0:1,root.classList.contains('tr-atlas-entering')?0:1);
 grid.append(edgeSvg);
 const pickerArrow=document.createElement('span');pickerArrow.className='tr-picker-optical-arrow';pickerArrow.setAttribute('aria-hidden','true');select.append(pickerArrow);
 // Text is kept in the DOM for layout, reading and keyboard interaction.
 // Each grapheme receives the local differential of the same screen projection.
 // A line therefore curves continuously instead of being tilted as one block.
 const textSelector='.tr-brand-glyphs,.tr-desktop-nav>a,.tr-instrument-toolbar>.tr-sample-caption,#atlas-specimen-name,#atlas-specimen-menu .tr-optical-text,.tr-instrument-tabs button>span,.tr-instrument-left>.tr-instrument-label,#atlas-sample-meta,#atlas-hex,#atlas-rgb,#atlas-xy,#atlas-number,#atlas-name,#atlas-description,#atlas-dimensions,#atlas-dimensions-note,#atlas-credit,#atlas-map-status,.tr-map-instruction,#atlas-chunk-name,#atlas-chunk-formula,.tr-instrument-hint>span,.tr-map-resolution>span,.tr-map-control>.tr-optical-text,.tr-compact-group,.tr-compact-formula,.tr-compact-percent,.tr-map-coverage-note,.tr-mapping-title,.tr-element-heading,#atlas-status';
 const objectSelector='.tr-element-slot,#tr-menu-toggle,.tr-picker-optical-arrow,.tr-sample-nav button,#atlas-sonic-toggle,#atlas-swatch,.tr-compact-swatch';
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
 const graphemes=t=>segmenter?Array.from(segmenter.segment(t),v=>v.segment):Array.from(t);
 const textCache=new WeakMap();
 function resetOptical(e){e.style.removeProperty('translate');e.style.removeProperty('transform');e.style.removeProperty('transform-origin')}
 function matrixFor(r){
  if(!r.width||!r.height)return null;
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const L=project(r.left,cy),R=project(r.right,cy),T=project(cx,r.top),B=project(cx,r.bottom);
  const ax=(R[0]-L[0])/r.width,ay=(R[1]-L[1])/r.width,bx=(B[0]-T[0])/r.height,by=(B[1]-T[1])/r.height;
  const [x,y]=project(cx,cy);
  return `matrix(${ax.toFixed(5)},${ay.toFixed(5)},${bx.toFixed(5)},${by.toFixed(5)},${(x-cx).toFixed(2)},${(y-cy).toFixed(2)})`;
 }
 function projectElements(elements){
  for(const e of elements)resetOptical(e);
  // Read every unwarped rectangle before writing any transforms; no layout
  // flush per glyph, even on the more text-heavy identification tab.
  const matrices=elements.map(e=>matrixFor(e.getBoundingClientRect()));
  elements.forEach((e,i)=>{if(matrices[i]){e.style.setProperty('transform-origin','50% 50%');e.style.setProperty('transform',matrices[i],'important')}});
 }
 function prepareText(e,text=e.textContent,refresh=false){
  const current=textCache.get(e);
  if(current&&current.run.parentElement===e&&current.text===text)return current.glyphs;
  if(!text){if(e.childNodes.length)e.replaceChildren();textCache.delete(e);return []}
  const parts=text.match(/\s+|[^\s]+/g)||[],signature=parts.map(p=>/^\s+$/.test(p)?'s'+p:'g'+graphemes(p).length).join('|');
  // Monospaced readings can reuse their glyph geometry while dragging the cursor.
  if(current&&current.run.parentElement===e&&current.signature===signature&&e.matches('#atlas-hex,#atlas-rgb,#atlas-xy,#atlas-sample-meta')){
   const chars=parts.filter(p=>!/^\s+$/.test(p)).flatMap(graphemes);
   current.glyphs.forEach((g,i)=>{if(g.textContent!==chars[i])g.textContent=chars[i]});
   current.text=text;return current.glyphs;
  }
  const run=document.createElement('span');run.className='tr-optical-run';const glyphs=[];
  for(const part of parts){if(/^\s+$/.test(part)){run.append(document.createTextNode(part));continue}
   const word=document.createElement('span');word.className='tr-optical-word';
   for(const char of graphemes(part)){const glyph=document.createElement('span');glyph.className='tr-optical-glyph';glyph.textContent=char;word.append(glyph);glyphs.push(glyph)}
   run.append(word);
  }
  e.replaceChildren(run);textCache.set(e,{run,glyphs,text,signature});
  if(refresh)projectElements(glyphs);
  return glyphs;
 }
 function opticalShape(e,margin=0){
  const b=e.getBoundingClientRect(),pts=[],pad=26;
  const side=(x0,y0,x1,y1)=>{const n=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/8));for(let i=0;i<=n;i++){const f=i/n,[x,y]=localPoint(b,x0+(x1-x0)*f,y0+(y1-y0)*f);pts.push(`${(x+pad-e.clientLeft).toFixed(2)}px ${(y+pad-e.clientTop).toFixed(2)}px`)}};
  const l=margin,t=margin,r=b.width-margin,z=b.height-margin;
  side(l,t,r,t);side(r,t,r,z);side(r,z,l,z);side(l,z,l,t);
  return `polygon(${pts.join(',')})`;
 }
 for(const button of root.querySelectorAll('.tr-map-control')){const span=document.createElement('span');span.className='tr-optical-text';button.dataset.mobileLabel=button.textContent;span.textContent=button.textContent;button.replaceChildren(span)}
 function syncMapLabels(){const res=$('.tr-map-resolution>span');res.textContent=desktopOptics.matches?'Mapping resolution':'Resolution';
  for(const button of root.querySelectorAll('.tr-map-control')){const span=button.querySelector('.tr-optical-text');const name=desktopOptics.matches&&button.dataset.desktopLabel?button.dataset.desktopLabel:button.dataset.mobileLabel;if(span.textContent!==name)span.textContent=name}}
 syncMapLabels();desktopOptics.addEventListener?.('change',()=>{syncMapLabels();scheduleGeometry()});
 const elementGrid=$('#atlas-elements'),elementCanvas=document.createElement('canvas'),elementCtx=elementCanvas.getContext('2d');
 const elementSlots=Array.from({length:embed==='elements'?240:96},(_,i)=>({sym:'',opacity:.58+((i*19+7)%10)*.04,color:'#ddd',alpha:0}));
 let elementBox=null,elementPositions=[],elementFont=10,elementRows=32,elementColumns=3;
 const showElements=()=>embed ? embed==='elements' : desktopOptics.matches||mobile.matches;
 if(elementGrid){elementGrid.append(elementCanvas);elementCanvas.className='tr-element-canvas'}
 const knownElements=new Set(['Si','O','Al','K','Na','Ca','Mg','Fe','Mn','H','F','Li','B','C','Cr','Ti']);
 function symbolsFor(name,file){const f=mineralFormula(name,file).split(' · ')[0];return /[₀-₉]/.test(f)?[...new Set((f.match(/[A-Z][a-z]?/g)||[]).filter(s=>knownElements.has(s)))]:[]}
 let elementKey='',elementPool=[],elementStep=0,elementMotion=0,lastElementXY='',elementFile='',elementFallback=[];
 function sizeElementCanvas(){
  if(!elementGrid||!showElements()){elementBox=null;elementPositions=[];return;}
  const b=elementGrid.getBoundingClientRect();if(!b.width||!b.height){elementBox=null;elementPositions=[];return;}
  elementBox=b;const dp=Math.min(devicePixelRatio||1,1.5),pad=embed==='elements'?0:16;
  const w=Math.round((b.width+pad*2)*dp),h=Math.round((b.height+pad*2)*dp);
  if(elementCanvas.width!==w||elementCanvas.height!==h){elementCanvas.width=w;elementCanvas.height=h}
  if(embed==='elements'){elementCanvas.style.width=b.width+'px';elementCanvas.style.height=b.height+'px';}
  elementCtx.setTransform(dp,0,0,dp,0,0);
  const compact=mobile.matches;
  elementRows=compact?Math.max(4,Math.min(18,Math.floor(b.height/16.25))):32;
  elementColumns=embed==='elements' ? (b.width>=570?15:10) : 3;
  if(embed==='elements')elementRows=16;
  const rowPitch=b.height/elementRows;
  // Mobile: keep three closely grouped columns with breathing room between upright glyphs.
  // Project their centers through the optical curvature, not their individual orientation.
  const colPitch=compact?Math.min(b.width/elementColumns,rowPitch*1.24):b.width/elementColumns;
  elementFont=embed==='elements'?Math.min(18,rowPitch*.58,colPitch*.63):compact?Math.max(8,Math.min(12,rowPitch*.67,colPitch*.67)):Math.max(8,Math.min(12,innerWidth*.008));
  elementPositions=elementSlots.slice(0,elementRows*elementColumns).map((_,i)=>{const x=b.width/2+((i%elementColumns)-(elementColumns-1)/2)*colPitch,y=rowPitch*(Math.floor(i/elementColumns)+.5),p=localPoint(b,x,y),q=localPoint(b,x+1,y);return [p[0]+pad,p[1]+pad,compact?0:Math.atan2(q[1]-p[1],q[0]-p[0])]});
 }
 function tintElements(){
  if(!showElements()||bloomCols<3||!bloomRows||!cellColors.length)return;
  const bodyRows=Math.max(1,bloomRows-4);
  for(let i=0;i<elementRows*elementColumns;i++){
   const row=Math.min(bodyRows-1,Math.floor((Math.floor(i/elementColumns)+.5)*bodyRows/elementRows)),idx=(i%Math.min(elementColumns,bloomCols))*bloomRows+row,c=cellColors[idx];if(!c)continue;
   const j=(idx+1)*4,rr=paletteRGBA[j+3]?paletteRGBA[j]:c[0],gg=paletteRGBA[j+3]?paletteRGBA[j+1]:c[1],bb=paletteRGBA[j+3]?paletteRGBA[j+2]:c[2];
   const gain=Math.max(1,175/Math.max(1,rr,gg,bb)),t=v=>Math.min(255,Math.round(Math.min(255,v*gain)*.8+51));
   elementSlots[i].alpha=paletteRGBA[j+3]/255;elementSlots[i].color='rgb('+t(rr)+','+t(gg)+','+t(bb)+')';
  }
 }
 function paintElements(){
  if(!elementBox||!elementPositions.length)return;
  const ec=elementCtx;ec.clearRect(0,0,elementBox.width+32,elementBox.height+32);ec.font=elementFont+'px ui-monospace,monospace';ec.textAlign='center';ec.textBaseline='middle';
  for(let i=0;i<elementPositions.length;i++){const slot=elementSlots[i],p=elementPositions[i];if(!slot.sym)continue;ec.save();ec.translate(p[0],p[1]);ec.rotate(p[2]);ec.globalAlpha=slot.opacity*slot.alpha;ec.fillStyle=slot.color;ec.fillText(slot.sym,0,0);ec.restore()}
 }
 function elementTick(){
  if(!showElements()||inactive()||root.hidden||!elementBox||!elementGrid||!elementPool.length||swap||auxBusy()||(mobile.matches&&root.dataset.analysisTab!=='pixel'))return;
  const count=elementRows*elementColumns,motion=performance.now()-elementMotion<260,amount=reducedMotion.matches?count:Math.max(3,Math.round(count*(motion?.32:.15)));
  for(let j=0;j<amount;j++){
   const i=(elementStep*37+j*17)%count,slot=elementSlots[i];slot.sym=elementPool[(elementStep*11+j*7+Math.floor(i/elementColumns)+Math.floor(Math.random()*elementPool.length))%elementPool.length];slot.opacity=.65+Math.random()*.32;
  }
  elementStep++;tintElements();paintElements();
 }
 if(elementGrid)setInterval(()=>{if(!inactive()&&!reducedMotion.matches)elementTick()},125);
 function setElements(name){
  if(!showElements()||!elementGrid)return;
  const file=catalogue[index][0];if(file!==elementFile){elementFile=file;elementFallback=[...new Set(specimenCandidates(file).flatMap(n=>symbolsFor(n,file)))]}
  const local=symbolsFor(embed==='elements'?'Olivine':name||'',file),symbols=local.length?local:elementFallback,key=file+'|'+symbols.join(','),xy=px+'|'+py;
  if(xy!==lastElementXY){lastElementXY=xy;elementMotion=performance.now()}
  if(key===elementKey)return;
  elementKey=key;elementPool=symbols;elementMotion=performance.now();
  if(!elementSlots[0].sym||reducedMotion.matches){elementSlots.forEach((slot,i)=>slot.sym=symbols.length?symbols[(i*7+Math.floor(i/elementColumns))%symbols.length]:'');tintElements();paintElements()}
 }
 const specimenMeasure=document.createElement('canvas').getContext('2d');
 function fitSpecimenTitle(){
  const e=$('#atlas-specimen-name'),raw=e.dataset.fullName||e.textContent;if(!raw)return;
  e.dataset.fullName=raw;
  const w=e.clientWidth;if(!w||!specimenMeasure)return;
  const f=getComputedStyle(e);specimenMeasure.font=`${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`;
  const spacing=parseFloat(f.letterSpacing)||0,measure=t=>specimenMeasure.measureText(t).width+spacing*graphemes(t).length;
  let display=raw;
  if(measure(raw)>w-2){const g=graphemes(raw);while(g.length&&measure(g.join('')+'…')>w-2)g.pop();display=g.join('')+'…'}
  if(e.textContent!==display)e.textContent=display;
 }
 function sizeEdges(){
  const heading=$('#atlas-number'),headingText=desktopOptics.matches?'IDENTIFICATION':'Mineral sample / '+String(index+1).padStart(3,'0');
  if(heading.textContent!==headingText)heading.textContent=headingText;
  fitSpecimenTitle();
  const texts=[...screen.querySelectorAll(textSelector)],objects=[...screen.querySelectorAll(objectSelector)],glyphs=[];
  for(const e of texts)glyphs.push(...prepareText(e));
  // Read frame and divider geometry in the original, unprojected layout.
  for(const e of objects)resetOptical(e);
  for(const e of glyphs)resetOptical(e);
  sizeLens();const b=grid.getBoundingClientRect(),w=b.width,h=b.height;if(!w||!h)return;
  edgeSvg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const l=1.3,r=w-1.3,t=1.3,z=h-1.3;
  const outlines=[line(b,l,t,r,t),line(b,l,t,l,z),line(b,l,z,r,z),line(b,r,t,r,z)];
  frameSides.forEach((side,i)=>{side.forEach(p=>p.setAttribute('d',outlines[i]));side[0].setAttribute('transform','translate(-.65,-.65)');side[1].setAttribute('transform','translate(.65,.65)')});
  const toolbar=$('.tr-instrument-toolbar'),tabs=$('.tr-instrument-tabs'),left=$('.tr-instrument-left'),right=$('.tr-instrument-right');
  let divisions='',selection='';
  const hor=(e,edge)=>{const a=e.getBoundingClientRect(),y=(edge==='top'?a.top:a.bottom)-b.top;return line(b,a.left-b.left,y,a.right-b.left,y)};
  const ver=(e,edge)=>{const a=e.getBoundingClientRect(),x=(edge==='left'?a.left:a.right)-b.left;return line(b,x,a.top-b.top,x,a.bottom-b.top)};
  if(toolbar){
   const tb=toolbar.getBoundingClientRect();
   // One uninterrupted projected divider across all three desktop panels.
   divisions+=desktopOptics.matches?line(b,l,tb.bottom-b.top,r,tb.bottom-b.top):hor(toolbar,'bottom');
   const toolbarDivider=x=>line(b,x-b.left,tb.top-b.top,x-b.left,tb.bottom-b.top);
   const picker=$('.tr-sample-picker')?.getBoundingClientRect(),nav=$('#atlas-next')?.getBoundingClientRect();
   if(picker)divisions+=toolbarDivider(picker.left)+toolbarDivider(picker.right);
   if(nav){divisions+=toolbarDivider(nav.left);if(desktopOptics.matches)divisions+=toolbarDivider(nav.right)}
  }
  if(mobile.matches&&tabs){divisions+=hor(tabs,'top')+hor(tabs,'bottom');for(const e of tabs.querySelectorAll('button:not(:last-child)'))divisions+=ver(e,'right');const active=tabs.querySelector('[aria-selected=true]');if(active){
   selection=hor(active,'bottom');
   // The active state is a curved underline, not a filled rectangle.
  }}
  else {if(left)divisions+=ver(left,'right');if(right)divisions+=ver(right,'left')}
  // Match every control background and divider to the common projected surface.
  const visible=e=>e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
  const legend=$('#atlas-families'),legendBox=legend.getBoundingClientRect();
  for(const e of root.querySelectorAll('.tr-map-controls,.tr-compact-row,#atlas-number')){
   if(!visible(e)||desktopOptics.matches&&e.id==='atlas-number')continue;
   if(desktopOptics.matches&&e.matches('.tr-compact-row,.tr-map-controls'))continue
   divisions+=hor(e,'bottom');
  }
  if(desktopOptics.matches){
   const label=$('.tr-instrument-left>.tr-pixel-label');if(visible(label)&&left){const y=label.getBoundingClientRect().bottom-b.top;divisions+=line(b,l,y,left.getBoundingClientRect().right-b.left,y)}
   const object=$('.tr-instrument-right>[data-panel=object]'),mapping=$('.tr-mapping-title');if(visible(object)&&right){const box=right.getBoundingClientRect(),y=object.getBoundingClientRect().bottom-b.top;divisions+=line(b,box.left-b.left,y,r,y)}
   if(visible(mapping)&&right){const box=right.getBoundingClientRect(),y=mapping.getBoundingClientRect().bottom-b.top;divisions+=line(b,box.left-b.left,y,r,y)}
   // The chromatic cells and their elemental code share one open field.
  }else if(!mobile.matches){for(const e of root.querySelectorAll('.tr-instrument-left>.tr-instrument-label,.tr-instrument-right>[data-panel=object]'))if(visible(e))divisions+=hor(e,'bottom')}
  for(const e of root.querySelectorAll('.tr-map-actions,.tr-map-resolution .tr-map-control,.tr-map-actions .tr-map-control+.tr-map-control'))if(visible(e)&&!desktopOptics.matches)divisions+=ver(e,'left');
  if(desktopOptics.matches)for(const e of root.querySelectorAll('.tr-map-control'))if(visible(e))divisions+=hor(e,'top')+hor(e,'bottom')+ver(e,'left')+ver(e,'right');
  for(const e of root.querySelectorAll('#atlas-specimen-menu button,.tr-map-control'))if(visible(e)){
   e.style.setProperty('--tr-optical-shape',opticalShape(e));
   e.style.setProperty('--tr-optical-inner',opticalShape(e,.7));
  }
  for(const e of root.querySelectorAll('.tr-map-control[aria-pressed=true],#atlas-specimen-menu button[aria-selected=true]'))if(visible(e))selection+=desktopOptics.matches&&e.matches('.tr-map-control')?hor(e,'top')+hor(e,'bottom')+ver(e,'left')+ver(e,'right'):hor(e,'bottom');
  divisionsPath.setAttribute('d',divisions);selectionPath.setAttribute('d',selection);
  grid.classList.add('tr-crt-frame-ready','tr-lens-geometry');
  // The anchors themselves retain their native keyboard and link behaviour.
  // Project their pointer targets from the same unwarped screen geometry.
  for(const a of screen.querySelectorAll('.tr-desktop-nav>a,.tr-atlas-wordmark')){if(visible(a))a.style.setProperty('--tr-header-hit',opticalShape(a,-5));}
  projectElements([...objects,...glyphs]);cachedPaletteBox=palette.getBoundingClientRect();sizeElementCanvas();paintElements();
 }
 var cachedPaletteBox;
 sizeEdges();new ResizeObserver(sizeEdges).observe(grid);new ResizeObserver(sizeEdges).observe(screen);
 new MutationObserver(sizeEdges).observe(root,{attributes:true,attributeFilter:['data-analysis-tab','class']});
 document.fonts?.ready.then(sizeEdges);desktopOptics.addEventListener?.('change',scheduleHeaderGeometry);
 function scheduleHeaderGeometry(){sizeEdges();queue()}
 document.addEventListener('atlas-header-changed',scheduleHeaderGeometry);
 let geometryFrame=0;
 const scheduleGeometry=()=>{if(!geometryFrame)geometryFrame=requestAnimationFrame(()=>{geometryFrame=0;sizeEdges()})};
 new MutationObserver(scheduleGeometry).observe($('#atlas-families'),{childList:true});
 new MutationObserver(scheduleGeometry).observe($('.tr-map-controls'),{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
 new MutationObserver(()=>{const e=$('#atlas-map-status');if(!e.querySelector('.tr-optical-run'))scheduleGeometry()}).observe($('#atlas-map-status'),{childList:true});
 menu.addEventListener('scroll',scheduleGeometry,{passive:true});$('#atlas-families').addEventListener('scroll',()=>{if(!desktopOptics.matches)scheduleGeometry()},{passive:true});
 let hudKey='';

 const glass=document.createElement('div');glass.className='tr-crt-glass';glass.setAttribute('aria-hidden','true');document.body.append(glass);
 const roll=document.createElement('div');roll.className='tr-refresh-shadow';glass.append(roll);
 let stageProjected=false,fallbackLens=false,lastInput=-Infinity,lastPointerPaint=-Infinity,slowFrameScore=0,auxHoldUntil=0;
 // A slow frame budget can temporarily suspend secondary work, never sampling.
 const auxBusy=()=>desktopOptics.matches&&performance.now()<auxHoldUntil&&inputBusy();
 function observePointerFrame(now){const gap=now-lastPointerPaint;lastPointerPaint=now;if(gap>100){slowFrameScore=0;return}slowFrameScore=Math.max(0,Math.min(8,slowFrameScore+(gap>25?2:-.5)));if(slowFrameScore>=4)auxHoldUntil=now+650;}
 const inputBusy=()=>desktopOptics.matches&&performance.now()-lastInput<180;
 // A scene clock advances only while optical geometry is actually being animated.
 // On the first draw after a pause it retains the exact previous phase.
 let edgeClock=0,edgeClockWall=null;
 function advanceEdgeClock(){const now=performance.now();if(inputBusy()&&!swap&&!experiment?.isGrowing?.()){edgeClockWall=null;return edgeClock}if(edgeClockWall!==null)edgeClock+=Math.min(180,Math.max(0,now-edgeClockWall));edgeClockWall=now;return edgeClock}
 screen.addEventListener('pointermove',()=>{lastInput=performance.now();if(!swap&&!experiment?.isGrowing?.())edgeClockWall=null},{passive:true,capture:true});
 const opticalPoint=e=>{if(!stageProjected)return {x:e.clientX,y:e.clientY};const [x,y]=unproject(e.clientX,e.clientY);return {x,y}};
 const benchmarkMode=new URLSearchParams(location.search).get('atlas-benchmark');
 const benchmarkOverlays=benchmarkMode==='no-overlays';
 const paletteRenderer=createPaletteRenderer(palette,{noRGB:Boolean(embed)||benchmarkMode==='no-rgb',noBloom:Boolean(embed)||benchmarkMode==='no-bloom',forceCanvas:benchmarkMode==='canvas'});
 let benchmarkStats=null;
 if(benchmarkOverlays)glass.style.display='none';
 let cellColors=[],bloomCols=0,bloomRows=0,lastOpticalMotion=-Infinity,ignitionStart=0,ignitionElapsed=0,ignitionLast=0,cellDelays=[],lastPaletteDraw=-Infinity;
 let paletteRGBA=new Uint8Array(0),glowRGBA=new Uint8Array(0),offsetKey='',offsetX=[],offsetY=[];
 const effects=new Map();
 let cellPaths=[],cellOptics=[],shapeKey='';
 // The cells are rectangular in the source plane. The unified screen lens is applied after compositing.
 function makeCellPaths(w,h){
  const box=cachedPaletteBox||palette.getBoundingClientRect();const key=[w,h,bloomCols,bloomRows,box.left,box.top,lensRect.width,lensRect.height,lensInterior].join('/');if(shapeKey===key)return;shapeKey=key;cellPaths=[];cellOptics=[];
  function curvedCell(x,y,cw,ch){const p=new Path2D(),corners=[[x,y],[x+cw,y],[x+cw,y+ch],[x,y+ch]];p.moveTo(...localPoint(box,...corners[0]));for(let k=0;k<4;k++){const a=corners[k],b=corners[(k+1)%4],q=localPoint(box,...a),r=localPoint(box,...b),m=localPoint(box,(a[0]+b[0])/2,(a[1]+b[1])/2);p.quadraticCurveTo(2*m[0]-(q[0]+r[0])/2,2*m[1]-(q[1]+r[1])/2,...r)}p.closePath();return p}
  const optics=(x,y)=>{const u=2*x/w-1,v=y/h,r=Math.pow(Math.max(0,(v-.12)/.88),1.25);return {dx:3.2*u*r,dy:2.5*r,amount:r}};
  const bands=embed==='chromatic'?0:bloomRows>=10?4:0,bodyRows=bloomRows-bands,unit=h/bloomRows;
  const bodyH=bands?h-unit*5.45:h,dy=bodyH/bodyRows;
  const pitch=w/bloomCols,weights=Array.from({length:bloomCols},(_,i)=>[1.35,1.26,.48,.89,.64,1.42,1.19,.47,.8,1.26,.49,1.36,.91,.53,1.32,.82][i%16]);
  const gaps=Array.from({length:bloomCols-1},(_,i)=>pitch*[.06,.43,.19,.57,.08,.13,.61,.29,.12,.48,.06,.36,.53,.09,.25][i%15]);
  const total=weights.reduce((s,n)=>s+n,0),usable=w-gaps.reduce((s,n)=>s+n,0);
  let left=0;
  for(let col=0;col<bloomCols;col++){
   const cw=usable*weights[col]/total,center=left+cw/2;
   for(let row=0;row<bodyRows;row++){
    const ht=dy*(.85+.06*(.5+.5*Math.sin(col*.88+row*.43))),y=row*dy+(dy-ht)/2;
    const p=curvedCell(left,y,cw,ht);const id=col*bloomRows+row;cellPaths[id]=p;cellOptics[id]=optics(center,y+ht/2);
   }
   left+=cw+(gaps[col]||0);
  }
  if(bands){
   for(let k=0;k<4;k++){
    const weights2=Array.from({length:bloomCols},(_,i)=>.55+(.5+.5*Math.sin(i*2.71+k*1.89))*1.15);
    const sum=weights2.reduce((s,v)=>s+v,0),g=Math.min(1.6,w/bloomCols*.1),span=w-g*(bloomCols-1);
    const sy=bodyH+unit*(k<2?1.12+k*.74:3.26+(k-2)*.82),sh=unit*(k<2?.34:.53);
    let x=0;
    for(let col=0;col<bloomCols;col++){
     const cw=span*weights2[col]/sum,p=curvedCell(x,sy,cw,sh);const id=col*bloomRows+bodyRows+k;cellPaths[id]=p;cellOptics[id]=optics(x+cw/2,sy+sh/2);x+=cw+g;
    }
   }
  }
 }
 function drawBloom(){
  if(!cellColors.length||!bloomCols||!bloomRows||!cachedPaletteBox?.width||!cachedPaletteBox?.height)return;
  const now=performance.now(),entering=root.classList.contains('tr-atlas-entering')||sampleReveal;
  if(entering&&ignitionStart){ignitionElapsed=Math.min(PIXEL_ENTRY_DURATION,ignitionElapsed+Math.max(0,Math.min(34,now-ignitionLast)));ignitionLast=now}
  // Geometry is immutable between resizes; only colour lookup values change.
  const w=cachedPaletteBox?Math.round(cachedPaletteBox.width):palette.clientWidth,h=cachedPaletteBox?Math.round(cachedPaletteBox.height):palette.clientHeight;makeCellPaths(w,h);
  paletteRenderer.configure(shapeKey,w,h,cellPaths,cellOptics);
  if(paletteRGBA.length!==(cellColors.length+1)*4){paletteRGBA=new Uint8Array((cellColors.length+1)*4);glowRGBA=new Uint8Array(paletteRGBA.length)}
  for(let i=0;i<cellColors.length;i++){
   const c=cellColors[i],j=(i+1)*4;if(!c)continue;
   const age=swap?1185*(1-swap.progress)-(cellDelays[i]||0):entering?(ignitionStart?ignitionElapsed-(cellDelays[i]||0):-1):Infinity;
   if(age<0){paletteRGBA[j+3]=glowRGBA[j+3]=0;continue}
   const ignition=smoothDepth(Math.min(1,age/225)),glowIgnition=swap?ignition:Math.max(0,Math.min(1,(age-115)/210));
   let power=1,heat=!swap&&age<312?Math.max(0,1-Math.abs(age-70)/242)*.22:0,alpha=ignition;
   const event=effects.get(i);
   if(event){const phase=Math.min(1,(now-event.start)/event.duration),p=Math.sin(Math.PI*phase);
    if(phase>=1)effects.delete(i);
    else if(event.kind==='tr-cell-overlight'){heat=Math.max(heat,p*.88);power=1+p*.6}
    else if(event.kind==='tr-cell-dropout'){alpha*=1-p*.96;power=1-p*.88}
    else power=1+p*.38;
   }
   const peak=Math.max(c[0],c[1],c[2])/255,luma=.2126*c[0]+.7152*c[1]+.0722*c[2],exposure=.97-.08*peak*peak;
   const strength=Math.pow(peak,1.52)*.985*power*glowIgnition*alpha;
   for(let k=0;k<3;k++){
    paletteRGBA[j+k]=Math.round(Math.max(0,Math.min(255,((luma+(c[k]-luma)*1.05)*exposure*(1-heat)+255*heat)*power)));
    glowRGBA[j+k]=Math.round(Math.min(255,(c[k]+(255-c[k])*heat*.6)*strength));
   }
   paletteRGBA[j+3]=Math.round(alpha*255);glowRGBA[j+3]=glowIgnition>0?255:0;
  }
  paletteRenderer.render(paletteRGBA,glowRGBA);if(reducedMotion.matches||swap||entering){tintElements();paintElements()}lastPaletteDraw=now;if(benchmarkStats){benchmarkStats.paints++;benchmarkStats.cpu+=performance.now()-now}
 }
 function opticalTick(){
  const moving=performance.now()-lastOpticalMotion<650;
  if(!reducedMotion.matches&&!inactive()&&!root.hidden&&!swap&&!sampleReveal&&!root.classList.contains('tr-atlas-entering')&&palette.getClientRects().length&&cellColors.length){
   const count=2+(Math.random()<.8?1:0)+(Math.random()<.45?1:0);
   for(let j=0;j<count&&effects.size<18;j++){
    const i=Math.floor(Math.random()*cellColors.length);if(effects.has(i))continue;
    const r=Math.random(),hot=[...effects.values()].some(e=>e.kind==='tr-cell-overlight');
    const kind=r<.23&&!hot?'tr-cell-overlight':r<.48?'tr-cell-dropout':'tr-cell-pulse',duration=kind==='tr-cell-pulse'?1300+Math.random()*1600:kind==='tr-cell-dropout'?360+Math.random()*230:650;
    effects.set(i,{kind,duration,start:performance.now()});
   }
  }
  setTimeout(opticalTick,moving?260+Math.random()*200:370+Math.random()*300);
 }
 setTimeout(opticalTick,1000);
 setInterval(()=>{if(!inactive()&&!root.hidden&&!reducedMotion.matches&&!inputBusy()&&performance.now()-lastPaletteDraw>45&&cachedPaletteBox?.width&&cellColors.length&&(effects.size||swap||sampleReveal||root.classList.contains('tr-atlas-entering'))){drawBloom();if(sampleReveal&&ignitionElapsed>=PIXEL_ENTRY_DURATION){sampleReveal=false;root.classList.remove('tr-atlas-data-ready');queue()}}},33);
 // A low-resolution extension of the reconstruction lattice itself. Every square
 // is the same size as the corresponding growth cell, and all movement is discrete.
 const depth=document.createElement('canvas');depth.className='tr-depth-filaments';depth.setAttribute('aria-hidden','true');canvas.after(depth);depth.hidden=true;
 const dc=depth.getContext('2d'),volume=document.createElement('canvas'),vc=volume.getContext('2d');
 // Render only the analytical stage through a small GPU lens pass. It uses
 // the same screen field as the projected SVG frame and palette paths.
 const stageLens=document.createElement('canvas');stageLens.className='tr-stage-lens';stageLens.setAttribute('aria-hidden','true');depth.after(stageLens);
 const cursorLayer=document.createElement('canvas');cursorLayer.className='tr-cursor-layer';cursorLayer.setAttribute('aria-hidden','true');stageLens.after(cursorLayer);
 const cursorCtx=cursorLayer.getContext('2d');let cursorBox=null;
 let presentStage=()=>{},drawingStage=false,depthDirty=true;
 if(embed)stageLens.remove();
 else try{
  const gl=stageLens.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false});
  if(!gl)throw Error('WebGL unavailable');
  const shader=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 uv;void main(){gl_Position=vec4(a,0.,1.);uv=vec2((a.x+1.)*.5,(1.-a.y)*.5);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 uv;uniform sampler2D baseTex,depthTex;uniform vec2 origin,size,screenSize;uniform float bow,depthOn,interior;void main(){vec2 q=origin+uv*size;vec2 p=2.*q/screenSize-1.;vec2 sq=p*p;vec2 f=vec2(sq.y,sq.x);vec2 src=uv+bow*p*f*(1.+interior*(1.-f))*(1.+.45*interior*(1.-sq))/size;if(src.x<0.||src.y<0.||src.x>1.||src.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec4 b=texture2D(baseTex,src),d=texture2D(depthTex,src);float a=d.a*depthOn;gl_FragColor=vec4(mix(b.rgb,d.rgb,a),max(b.a,a));}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  const tex=[gl.createTexture(),gl.createTexture()];for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}
  const u=n=>gl.getUniformLocation(program,n);gl.uniform1i(u('baseTex'),0);gl.uniform1i(u('depthTex'),1);
  const originU=u('origin'),sizeU=u('size'),screenU=u('screenSize'),bowU=u('bow'),depthU=u('depthOn'),interiorU=u('interior');
  presentStage=(baseChanged=true)=>{
   // Scientific micrograph remains perpendicular to the viewer on desktop.
   // Keep the frame, palette, typography and ruler endpoints on the CRT surface.
   if(desktopOptics.matches){if(stageProjected){stageProjected=false;canvas.classList.remove('tr-stage-source');depth.classList.remove('tr-stage-source');stageLens.classList.remove('is-ready')}return}
   if(!canvas.width||!canvas.height||gl.isContextLost())return;
   const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
   if(stageLens.width!==canvas.width||stageLens.height!==canvas.height){stageLens.width=canvas.width;stageLens.height=canvas.height;baseChanged=true}
   gl.viewport(0,0,stageLens.width,stageLens.height);gl.useProgram(program);
   gl.uniform2f(originU,b.left-lensRect.left,b.top-lensRect.top);gl.uniform2f(sizeU,b.width,b.height);gl.uniform2f(screenU,lensRect.width,lensRect.height);gl.uniform1f(bowU,lensBow);gl.uniform1f(interiorU,lensInterior);gl.uniform1f(depthU,depth.hidden?0:1);
   if(baseChanged){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[0]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)}
   if(!depth.hidden&&depthDirty){depthDirty=false;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[1]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,depth)}
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   if(!stageProjected){stageProjected=true;canvas.classList.add('tr-stage-source');depth.classList.add('tr-stage-source');stageLens.classList.add('is-ready')}
  };
  stageLens.addEventListener('webglcontextlost',()=>{stageProjected=false;canvas.classList.remove('tr-stage-source');depth.classList.remove('tr-stage-source');stageLens.classList.remove('is-ready');presentStage=()=>{};installFallbackLens()});
 }catch(e){stageLens.remove();installFallbackLens()}
 // Without WebGL, the original measurement canvas remains visible and interactive.
 function installFallbackLens(){stageProjected=false;fallbackLens=false;}

 let edgeKey='',depthActive=false,lastDepthDraw=-Infinity,depthBuffer=null,edgeCells=[],contourKey='',contourPath=null,lastContourDraw=-Infinity,contourCuts=[[],[]];
 const hashDepth=(n,seed)=>{let k=Math.imul(n+1,0x45d9f3b)^Math.imul(seed+31,0x27d4eb2d);k=Math.imul(k^(k>>>16),0x45d9f3b);return ((k^(k>>>16))>>>0)/4294967296};
 const smoothDepth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const depthNoise=(p,seed)=>{const k=Math.floor(p),t=smoothDepth(p-k);return hashDepth(k,seed)*(1-t)+hashDepth(k+1,seed)*t};
 // The far edges lose actual square image blocks in place. No shifted image or new
 // material is drawn outside the original bounds; only the silhouette changes.
 function drawContour(x,y,iw,ih){
  if(reducedMotion.matches)return;
  const {w:gw,h:gh}=experiment?.gridSize?.()||{w:128,h:128},dx=iw/gw,dy=ih/gh;
  const now=edgeClock,speed=desktopOptics.matches?1.8:1,key=[index,x,y,iw,ih,gw,gh].join('/');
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
 function drawDepth(x,y,iw,ih,w,h){
  const d=Math.min(iw*.11,x-2,h-y-ih-2,52),gridSize=experiment?.gridSize?.()||{w:128,h:128},gw=gridSize.w,gh=gridSize.h,dx=iw/gw,dy=ih/gh;
  const maxSteps=Math.floor(d/Math.max(dx,dy));if(maxSteps<1){depth.hidden=true;return}
  const now=edgeClock,speed=desktopOptics.matches?1.8:1,key=[index,w,h,x,y,iw,ih,gw,gh,maxSteps].join('/'),changed=key!==edgeKey;
  if(!changed&&!depth.hidden&&lastContourDraw<=lastDepthDraw&&now-lastDepthDraw<80/speed)return;lastDepthDraw=now;
  const vw=gw+maxSteps,vh=gh+maxSteps;
  if(changed){
   edgeKey=key;volume.width=vw;volume.height=vh;depthBuffer=vc.createImageData(vw,vh);edgeCells=[];
   // Left/bottom relief, then top/right in-place facets from the same lattice.
   for(let side=0;side<4;side++){
    const horizontal=side===1||side===2,count=horizontal?gw:gh,inboard=horizontal?gh:gw;
    for(let i=0;i<count;i++){
     const u=horizontal?(i+.5)/gw:side===0?.5/gw:1-.5/gw,v=horizontal?(side===1?1-.5/gh:.5/gh):(i+.5)/gh;
     const c=experiment?.edgeColor?.(u,v)||color(u*(sample.width-1),v*(sample.height-1));
     // The far rims begin after the contour's missing pixels, so cache extra cells.
     const surface=Array.from({length:Math.min(inboard,side===0?16:side===1?10:28)},(_,k)=>{
      const su=horizontal?u:side===0?(k+.5)/gw:1-(k+.5)/gw,sv=horizontal?(side===1?1-(k+.5)/gh:(k+.5)/gh):v;
      return {u:su,v:sv,c:experiment?.edgeColor?.(su,sv)||color(su*(sample.width-1),sv*(sample.height-1))};
     });
     edgeCells.push({side,i,u,v,c,surface,count,seed:index*47+side*997});
    }
   }
  }
  depth.hidden=false;const compact=Boolean(embed)||desktopOptics.matches,dp=Math.min(devicePixelRatio||1,fallbackLens?1:1.25),dw=compact?vw:Math.round(w*dp),dh=compact?vh:Math.round(h*dp);
  if(depth.width!==dw||depth.height!==dh){depth.width=dw;depth.height=dh}
  if(compact){if(changed||!depth.style.width){const style=depth.style;style.left=(x-maxSteps*dx)+'px';style.top=y+'px';style.width=(vw*dx)+'px';style.height=(vh*dy)+'px';style.right='auto';style.bottom='auto';style.imageRendering='pixelated'}}else{if(depth.hasAttribute('style'))depth.removeAttribute('style');dc.setTransform(dw/w,0,0,dh/h,0,0);dc.clearRect(0,0,w,h)}
  const out=depthBuffer.data;out.fill(0);
  const clock=now*speed/3900,epoch=Math.floor(now*speed/260),settled=!swap&&loopReverse===null&&experiment?.isFullImage?.();
  // Evolve the silhouette in place, blending independent spatial fields rather than cycling waves.
  const field=(p,t,seed)=>{const k=Math.floor(t),f=smoothDepth(t-k);return depthNoise(p,seed+k*1013)*(1-f)+depthNoise(p,seed+(k+1)*1013)*f};
  for(const s of edgeCells){
   const age=settled?Infinity:experiment?.edgeAge?.(s.u,s.v)??now;if(age<0)continue;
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
     const srf=s.surface[k],a=settled?Infinity:experiment?.edgeAge?.(srf.u,srf.v)??age;if(a<0)continue;
     const xx=s.side===2?maxSteps+s.i:maxSteps+gw-1-k,yy=s.side===2?k:s.i;
     const j=(yy*vw+xx)*4,f=.94+.06*(k-cut.n)/Math.max(1,farRim-1);
     out[j]=Math.round(srf.c[0]*f);out[j+1]=Math.round(srf.c[1]*f);out[j+2]=Math.round(srf.c[2]*f);
     out[j+3]=Math.round(255*Math.min(1,a/90));
    }
    continue; // never extend the top or right beyond the micrograph
   }
   for(let k=0;k<Math.min(rim,s.surface.length);k++){
    const srf=s.surface[k],a=settled?Infinity:experiment?.edgeAge?.(srf.u,srf.v)??age;if(a<0)continue;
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
  if(compact){dc.putImageData(depthBuffer,0,0);return}vc.putImageData(depthBuffer,0,0);
  // Composite one continuous low-resolution volume across the join. Avoid
  // separately clipped, antialiased rectangles that created a black seam.
  dc.save();dc.imageSmoothingEnabled=false;
  dc.drawImage(volume,x-maxSteps*dx,y,vw*dx,vh*dy);dc.restore();depthDirty=true;if(!drawingStage)presentStage(false);
 }
 let lastBackground=-Infinity;
 setInterval(()=>{
  if(inactive()||root.hidden||preparingStudy){edgeClockWall=null;return}
  if(embed||benchmarkMode==='no-stage'||!rect||swap||frame||entryPending||sampleReveal)return;
  if(inputBusy()){edgeClockWall=null;return}
  const now=performance.now(),speed=desktopOptics.matches?1.8:1;if(now-lastBackground<170/speed)return;lastBackground=now;
  const opticalNow=advanceEdgeClock(),dropout=experiment?.tickDropouts?.(opticalNow);
  if(dropout||depthActive&&!reducedMotion.matches)drawStage()
 },desktopOptics.matches?48:85);
 const contours=new Map();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const value=(id,text)=>{const el=$(id);if(el.textContent!==text){if(el.matches(textSelector))prepareText(el,text,true);else el.textContent=text}};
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
  const dpr=Math.min(devicePixelRatio||1,desktopOptics.matches?1.5:fallbackLens?1:1.35),w=b.width,portrait=mobile.matches;
  const g=grid.getBoundingClientRect();
  // Match the projected guides to the same quadratic frame geometry, keeping
  // the solid indicators inside all three coloured edge strokes.
  const edge=(x,y,k)=>stageProjected?[x,y][k]:localPoint(b,x,y)[k];
  const leftAt=p=>Math.max(1,edge(Math.max(1,g.left-b.left+2.15),p,0));
  const rightAt=p=>Math.min(w-1,edge(Math.min(w-1,g.right-b.left-2.15),p,0));
  const topAt=p=>Math.max(1,edge(p,Math.max(1,g.top-b.top+2.15),1));
  const bottomAt=p=>Math.min(b.height-1,edge(p,Math.min(b.height-1,g.bottom-b.top-2.15),1));
  const left=embed==='emergence'?6:embed?12:portrait?26:42,right=left,top=embed==='emergence'?16:embed?24:portrait?42:46,bottom=top;
  let h=b.height,iw=0,ih=0,x=0,y=0;
  if(photo){
   // The viewing frame is fixed by CSS, independent of sample and analysis
   // tab. Fit the image without stretching; anchor rulers to its physical
   // origin and balance any fractional vertical interval at the edges.
   const m=scaleMetrics(),aspect=sample.height/sample.width;
   const targetW=Math.max(1,Math.min(w-left-right,(h-top-bottom)/aspect)*(embed==='emergence'?.87:desktopOptics.matches?.9:1));
   const targetPitch=targetW*m.minor/m.totalX;
   if(targetPitch>=1&&embed!=='emergence'){
    const countX=Math.max(2,Math.ceil(w/targetPitch)),pitchX=w/countX;
    iw=pitchX*m.totalX/m.minor;ih=iw*aspect;
    const pitchY=ih*m.minor/m.totalY,edgeY=(h-Math.floor(h/pitchY+1e-8)*pitchY)/2;
    x=Math.round((w-iw)/2/pitchX)*pitchX;
    y=edgeY+Math.round(((h-ih)/2-edgeY)/pitchY)*pitchY;
   }else{
    iw=targetW;ih=iw*aspect;x=(w-iw)/2;y=(h-ih)/2;
   }
   if(desktopOptics.matches){ // Optical depth extends downwards: re-center the combined object.
    y=Math.max(top*.72,y-Math.min(24,h*.029));
   }
  }
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  return {w,h,x,y,iw,ih,left,top,right,bottom,leftAt,rightAt,topAt,bottomAt};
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
 function drawStage(skipCursor=false){advanceEdgeClock();drawingStage=true;try{drawStageSource()}finally{drawingStage=false;presentStage();if(!skipCursor)drawCursor()}}
 function drawStageSource(){
  rect=fit();if(!rect)return;cursorBox=canvas.getBoundingClientRect();const {w,h,x,y,iw,ih}=rect;
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  if(entryPending)return;
  if(swap?.phase==='mapped'){
   depthActive=false;depth.hidden=true;
   const p=smoothDepth(swap.progress);ctx.save();ctx.globalAlpha=1-p;
   ctx.drawImage(swap.snapshot,0,0,w,h);ctx.restore();
   $('#atlas-chunk-label').style.opacity=String(1-p);return;
  }
  // Clamp skipped frames so a suspended or busy browser never jumps through calibration.
  if(entryStarted!==null&&entryElapsed<ENTRY_DURATION){const now=performance.now();entryElapsed=Math.min(ENTRY_DURATION,entryElapsed+Math.max(0,Math.min(80,now-entryLastFrame)));entryLastFrame=now}
  const entryAge=entryStarted===null?Infinity:entryElapsed;
  const entering=entryAge<ENTRY_DURATION;
  const guideAlpha=swap?clamp(1-(performance.now()-swap.startedAt)/600,0,1):guideInAt?clamp((performance.now()-guideInAt)/700,0,1):1;
  $('#atlas-chunk-label').style.opacity=String(guideAlpha);
  if(entryStarted!==null){
   if(entryAge<FRAME_DURATION){setFrameProgress(clamp(entryAge/(FRAME_DURATION*.55),0,1),clamp((entryAge-FRAME_DURATION*.55)/(FRAME_DURATION*.45),0,1))}
   else if(!root.classList.contains('tr-atlas-lines-ready')){setFrameProgress(1,1);root.classList.add('tr-atlas-lines-ready')}
   if(entryAge>=LABEL_TIME&&!root.classList.contains('tr-atlas-labels-ready'))root.classList.add('tr-atlas-labels-ready');
   if(!entering&&!root.classList.contains('tr-atlas-object-ready')){root.classList.add('tr-atlas-object-ready');experiment?.startEntry?.(0)}
  }
  if(!entering&&photo&&pixels&&iw>0&&ih>0){if(loopReverse!==null){experiment?.reverseDraw?.(ctx,sample,x,y,iw,ih,loopReverse)}else if(swap?.phase==='image'){ctx.save();ctx.globalAlpha=Math.min(1,(1-swap.progress)/.12);experiment?.reverseDraw?.(ctx,sample,x,y,iw,ih,swap.progress);ctx.restore()}else (experiment?experiment.draw(ctx,sample,x,y,iw,ih,guideAlpha):ctx.drawImage(sample,x,y,iw,ih));depthActive=loopReverse!==null?loopReverse<1:swap?.phase==='image'?swap.progress<1:!experiment||experiment.hasEdgeTrails?.();if(depthActive){drawContour(x,y,iw,ih);drawDepth(x,y,iw,ih,w,h)}else depth.hidden=true}else{depthActive=false;depth.hidden=true}
  if(!photo||!pixels||iw<=0||ih<=0)return;
  if(embed)return;
  // Common physical grid. Major crosses are kept away from ruler labels
  // and the frame boundaries; the calibrated zero remains the image origin.
  const {calibration,unit,totalX,totalY,major,minor}=scaleMetrics();
  const lattice=(total,step,origin,extent,edge,fn)=>{
   const spacing=extent*step/total,start=Math.ceil(-origin/spacing-1e-8),end=Math.floor((edge-origin)/spacing+1e-8);
   for(let n=start;n<=end;n++)fn(n,origin+n*spacing,n>=0&&n*step<=total+1e-6);
  };
  const gridProgress=clamp((entryAge-FRAME_DURATION)/550,0,1),tickProgress=clamp((entryAge-800)/600,0,1);
  ctx.save();ctx.globalAlpha=guideAlpha;
  ctx.save();ctx.globalAlpha*=gridProgress;ctx.beginPath();
  const crossStep=desktopOptics.matches?major/2:major;
  lattice(totalX,crossStep,x,iw,w,(nx,a)=>lattice(totalY,crossStep,y,ih,h,(ny,b)=>{
   if(a<10||a>w-32||b<34||b>h-31||a>w*gridProgress)return;
   ctx.moveTo(a-3,b);ctx.lineTo(a+3,b);ctx.moveTo(a,b-3);ctx.lineTo(a,b+3);
  }));
  ctx.strokeStyle=desktopOptics.matches?'rgba(0,0,0,.364)':'rgba(0,0,0,.52)';ctx.lineWidth=1.8;ctx.stroke();
  ctx.strokeStyle=desktopOptics.matches?'rgba(255,255,255,.385)':'rgba(255,255,255,.55)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
  // Frame corners themselves are the terminal marks, not extra ticks.
  const pitchX=iw*minor/totalX,pitchY=ih*minor/totalY,maxTick=Math.min(11,pitchX*.75,pitchY*.75);
  const tickLength=(n,inImage)=>Math.min(maxTick,inImage?(n%4===0?11:n%2===0?7:4):4);
  ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#fff';ctx.strokeStyle='#aaa';ctx.lineWidth=1;
  ctx.beginPath();ctx.textAlign='center';ctx.textBaseline='top';
  lattice(totalX,minor,x,iw,w,(n,pos,inImage)=>{
   if(pos<.5||pos>w-.5||pos>w*tickProgress)return;
   const edge=rect.bottomAt(pos);ctx.moveTo(pos,edge);ctx.lineTo(pos,edge-tickLength(n,inImage));
   if(n%4===0&&inImage)ctx.fillText(mm(n*minor),pos,edge-23);
  });
  ctx.textAlign='right';ctx.textBaseline='middle';
  lattice(totalY,minor,y,ih,h,(n,pos,inImage)=>{
   if(pos<.5||pos>h-Math.max(.5,maxTick)||pos>h*tickProgress)return;
   const edge=rect.rightAt(pos);ctx.moveTo(edge,pos);ctx.lineTo(edge-tickLength(n,inImage),pos);
   if(n%4===0&&inImage)ctx.fillText(mm(n*minor),edge-14,pos);
  });
  ctx.stroke();ctx.textAlign='right';ctx.textBaseline='middle';
  if(tickProgress===1){
   // Put units above the numeric baseline; if a vertical ruler number is
   // nearby, reserve a clear label above its zero instead.
   let uy=rect.bottomAt(w-17)-38;
   const n=Math.round((uy-y)/(ih*major/totalY)),near=y+n*ih*major/totalY;
   if(n>=0&&n*major<=totalY+1e-6&&Math.abs(near-uy)<13)uy=Math.max(rect.topAt(w-17)+8,y-16);
   ctx.fillText(unit,rect.rightAt(uy)-12,uy);
  }
  if(entering){ctx.restore();queue();return}
  if(!experiment?.suppressRegistered?.()&&pinned>=0){ctx.fillStyle='rgba(255,255,255,.82)';for(const [u,v,s,t] of outline(pinned))ctx.fillRect(x+u*iw,y+v*ih,Math.max(1,s*iw),Math.max(1,t*ih))}
  if(!experiment?.suppressRegistered?.()&&markers&&markerGroup>=0){ctx.lineWidth=1;for(const [u,v] of def()[markerGroup].points){const a=x+u*iw,b=y+v*ih;ctx.strokeStyle='#fff';ctx.fillStyle=rgb(color(u*sample.width,v*sample.height));ctx.fillRect(a-3,b-3,6,6);ctx.strokeRect(a-4,b-4,8,8)}}
  ctx.restore();
 }
 // Cursor and outline follow the same lens without re-uploading the micrograph.
 function drawCursor(){
  if(!rect)return;
  const {w,h,x,y,iw,ih}=rect,dp=Math.min(devicePixelRatio||1,desktopOptics.matches?1:fallbackLens?1:1.25),cw=Math.round(w*dp),ch=Math.round(h*dp);
  if(cursorLayer.width!==cw||cursorLayer.height!==ch){cursorLayer.width=cw;cursorLayer.height=ch}
  const cc=cursorCtx;cc.setTransform(cw/w,0,0,ch/h,0,0);cc.clearRect(0,0,w,h);
  if(!photo||!pixels||!iw||!ih||!cursorPoint||entryPending||(entryStarted!==null&&entryElapsed<ENTRY_DURATION))return;
  const alpha=swap?clamp(1-(performance.now()-swap.startedAt)/600,0,1):guideInAt?clamp((performance.now()-guideInAt)/700,0,1):1;
  if(!alpha)return;
  const box=cursorBox||canvas.getBoundingClientRect(),map=(a,b)=>stageProjected?localPoint(box,a,b):[a,b];
  const move=(a,b)=>cc.moveTo(...map(a,b)),to=(a,b)=>cc.lineTo(...map(a,b));
  const segment=(a,b,c,d)=>{move(a,b);const n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/16));for(let i=1;i<=n;i++)to(a+(c-a)*i/n,b+(d-b)*i/n)};
  if(!swap&&samplingImage)experiment?.drawHover?.(cc,x,y,iw,ih,alpha,map,[index,x,y,iw,ih,box.left,box.top,lensRect.width,lensRect.height,lensInterior,stageProjected].join('/'));
  const a=clamp(cursorPoint.u,0,1)*w,b=clamp(cursorPoint.v,0,1)*h,half=halfRegion(),corner=half*22/70;
  cc.save();cc.globalAlpha=alpha;cc.strokeStyle='rgba(255,255,255,.85)';cc.lineWidth=.8;cc.setLineDash([3,3]);cc.beginPath();
  const topEdge=embed==='map'?.5:rect.topAt(a),bottomEdge=embed==='map'?h-.5:rect.bottomAt(a),leftEdge=embed==='map'?.5:rect.leftAt(b),rightEdge=embed==='map'?w-.5:rect.rightAt(b);
  if(b-half>topEdge)segment(a,topEdge,a,b-half);if(b+half<bottomEdge)segment(a,b+half,a,bottomEdge);
  if(a-half>leftEdge)segment(leftEdge,b,a-half,b);if(a+half<rightEdge)segment(a+half,b,rightEdge,b);cc.stroke();cc.setLineDash([]);
  cc.strokeStyle='#fff';cc.lineWidth=1.35;cc.beginPath();
  for(const dx of [-1,1])for(const dy of [-1,1]){const xx=a+dx*half,yy=b+dy*half;move(xx-dx*corner,yy);to(xx,yy);to(xx,yy-dy*corner)}
  for(const d of [-1,1]){move(a+d*3,b);to(a+d*10,b);move(a,b+d*3);to(a,b+d*10)}cc.stroke();
  cc.font='9px ui-monospace,monospace';cc.fillStyle='#fff';cc.textAlign='left';cc.textBaseline='top';
  const tx=clamp(a+half+5,rect.left,w-rect.right-100),ty=clamp(b+half+5,rect.top,h-rect.bottom-12),p=map(tx,ty),q=map(tx+1,ty);
  cc.save();cc.translate(...p);cc.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));if(samplingImage)cc.fillText(position(px,py),0,0);cc.restore();
  const bottomBase=embed==='map'?bottomEdge:Math.min(rect.bottomAt(a-4),bottomEdge,rect.bottomAt(a+4)),rightBase=embed==='map'?rightEdge:Math.min(rect.rightAt(b-4),rightEdge,rect.rightAt(b+4));
  cc.beginPath();move(a,bottomBase-11);to(a-4,bottomBase);to(a+4,bottomBase);cc.closePath();cc.fill();
  cc.beginPath();move(rightBase-11,b);to(rightBase,b-4);to(rightBase,b+4);cc.closePath();cc.fill();cc.restore();
 }
 function drawPalette(readout=true){
  if(embed==='map')return;
  if(!rect||rect.iw<=0||!pixels)return;
  const portrait=mobile.matches;
  if(portrait&&palette.clientHeight<1)return;
  const cols=embed==='chromatic'?(innerWidth<550?9:12):portrait?12:4,rows=embed==='chromatic'?84:portrait?Math.max(1,Math.round(palette.clientHeight/6.4)):100,region=Math.round(halfRegion()*2*sample.width/rect.iw);
  const key=[index,px,py,cols,rows,region].join('/');
  if(key!==paletteKey||cellColors.length!==cols*rows){
   paletteKey=key;
   if(portrait&&palette.style.getPropertyValue('--atlas-palette-rows')!==String(rows))palette.style.setProperty('--atlas-palette-rows',String(rows));
   if(cellColors.length!==cols*rows){
    effects.clear();cellColors=Array.from({length:cols*rows},()=>[0,0,0]);cellDelays=Array.from({length:cols*rows},()=>Math.round(Math.random()*1105));paletteRenderer.attach();
   }
   const newOffsetKey=[cols,rows,region,portrait].join('/');
   if(newOffsetKey!==offsetKey){
    offsetKey=newOffsetKey;offsetX=new Float32Array(cols*rows);offsetY=new Float32Array(cols*rows);
    for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){
     const wide=embed==='chromatic',lanes=wide?cols:4,lane=col%lanes,band=portrait?Math.floor(col/lanes):0,n=portrait?band*rows+row:row,totalRows=wide?rows:portrait?rows*Math.ceil(cols/lanes):100,i=col*rows+row;
     const shift=.22*Math.sin(n*1.73+lane*2.7);offsetX[i]=((lane+.5+shift)/lanes-.5)*region;offsetY[i]=((n+.5)/totalRows-.5)*region;
    }
   }
   const sw=sample.width,sh=sample.height;
   for(let i=0;i<cellColors.length;i++){
    const sx=clamp(Math.round(px+offsetX[i]),0,sw-1),sy=clamp(Math.round(py+offsetY[i]),0,sh-1),j=(sy*sw+sx)*4,c=cellColors[i];
    c[0]=pixels[j];c[1]=pixels[j+1];c[2]=pixels[j+2];
   }
   bloomCols=cols;bloomRows=rows;drawBloom();
  }
  if(readout&&!inputBusy()&&performance.now()-lastPaletteDraw>100&&cellColors.length)drawBloom();
  if(!readout)return;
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
 function beginIgnition(){ignitionStart=ignitionLast=performance.now();ignitionElapsed=0;drawPalette();root.classList.add('tr-atlas-data-ready');ignitionLast=performance.now()}
 let studyPainted = false;
 let scanTime = 0, lastScanFrame = 0, lastReconstructionFrame = -Infinity;
 function scanChromaticSample(now) {
  if (embed !== 'chromatic' || !embedVisible || reducedMotion.matches) {
   lastScanFrame = 0;
   return;
  }
  if (lastScanFrame && now - lastScanFrame < 33) return false;
  if (lastScanFrame) scanTime += Math.min(44, now - lastScanFrame);
  lastScanFrame = now;
  const phase = scanTime / 32000 * Math.PI * 2;
  px = Math.round(sample.width * (.5 - .33 * Math.cos(phase)));
  py = Math.round(sample.height * (.52 + .19 * Math.sin(phase)));
 }
 function advanceReconstruction(now) {
  if(embed!=='emergence'||reducedMotion.matches)return;
  if(loopLast)loopElapsed+=Math.min(50,Math.max(0,now-loopLast));
  loopLast=now;
  const next=phase=>{reconstructionPhase=phase;loopElapsed=0;root.dataset.reconstructionPhase=phase;};
  if(reconstructionPhase==='growth'&&!experiment?.isGrowing?.())next('hold');
  if(reconstructionPhase==='hold'&&loopElapsed>=(garnetStudy?7000:5000))next('recede');
  if(reconstructionPhase==='recede'){
   loopReverse=Math.min(1,loopElapsed/2500);
   if(loopReverse===1)next('pause');
  }
  if(reconstructionPhase==='pause'&&loopElapsed>=(garnetStudy?1250:700)){
   loopReverse=null;
   experiment?.startEntry?.(0);
   next('growth');
  }
 }
 function render(){if(!pixels||entryPending||swap||preparingStudy)return;
  if(embed&&inactive()&&(embed!=='map'||studyPainted))return;
  const now=performance.now();
  if(embed==='chromatic'){
   const stageWidth=canvas.clientWidth;
   if(!rect?.iw||rect.w!==stageWidth)rect=fit();
   if(scanChromaticSample(now)===false){queue();return;}
   drawPalette(false);
   reportStudyPainted();
   if(!reducedMotion.matches)queue();
   return;
  }
  if(embed==='emergence'){
   if(now-lastReconstructionFrame<30){queue();return;}
   lastReconstructionFrame=now;
  }
  if(pendingEmergence){if(!embedVisible)return;pendingEmergence=false;root.dataset.reconstructionPhase='growth';experiment?.startEntry?.(0);}
  advanceReconstruction(now);
  if(embed==='emergence'){
   drawStage(true);
   reportStudyPainted();
   if(!reducedMotion.matches)queue();
   return;
  }
  if(embed==='elements')rect=fit();
  else drawStage();
  if(entryStarted!==null){
   if(entryElapsed<ENTRY_DURATION)return;
   if(!ignitionStart){beginIgnition();showHint()}
   if(performance.now()-lastPaletteDraw>40)drawPalette();
   if((palette.getClientRects().length&&ignitionElapsed<PIXEL_ENTRY_DURATION)||experiment?.isGrowing?.()){queue();return}
   clearEntry();rememberAtlas();
  }
  if(sampleReveal){if(!ignitionStart)beginIgnition();else if(ignitionElapsed>=PIXEL_ENTRY_DURATION){sampleReveal=false;root.classList.remove('tr-atlas-data-ready')}else if(performance.now()-lastPaletteDraw>40)drawPalette();}
  drawPalette();material();updateHUD();
  reportStudyPainted();
  if(!sampleReveal&&!experiment?.isGrowing?.()&&restored?.index!==index){rememberAtlas();restored={complete:true,index,tab:root.dataset.analysisTab}}
 }
 function reportStudyPainted(){
  if (!studyPainted && embed && (rect?.iw > 0 || embed==='elements')) {
   studyPainted = true;
   root.dataset.studyPainted = 'true';
   window.dispatchEvent(new Event('dunite-study-painted'));
  }

 }
 function updateHUD(){
  const hud=$('#atlas-chunk-label'),info=experiment?.hoverInfo?.();setElements(info?.name);
   // Only update musical targets at the existing readout cadence, never per animation frame.
   if(!embed&&samplingImage&&localStorage.getItem('tr-sound')==='on'&&cellColors.length){
    let brightness=0,saturation=0,warmth=0,sum2=0,n=0;
    for(let i=0;i<cellColors.length;i+=8){const [r,g,b]=cellColors[i],max=Math.max(r,g,b),min=Math.min(r,g,b),l=(.2126*r+.7152*g+.0722*b)/255;brightness+=l;sum2+=l*l;saturation+=max?(max-min)/max:0;warmth+=(r-b+255)/510;n++}
    const mean=brightness/n;setAtlasSample({rgb:color(px,py),name:info?.name||def()[selected]?.name||'',brightness:mean,saturation:saturation/n,warmth:warmth/n,contrast:Math.min(1,Math.sqrt(Math.max(0,sum2/n-mean*mean))*3.3)});
   }
  if(hud.hidden===!!info)hud.hidden=!info;
  if(info){const name=info.name||'Mineral candidate',formula=info.name?(detail(catalogue[index][0],info.name)||'Interpretive mapped region'):'Interpretive mapped region';
   const key=name+'|'+formula+'|'+lensRect.width+'|'+lensRect.height;
   if(hudKey!==key){hudKey=key;for(const [el,text] of [[$('#atlas-chunk-name'),name],[$('#atlas-chunk-formula'),formula]])projectElements(prepareText(el,text))}
  }else hudKey='';
 }
 function queue(){if(embed&&inactive())return;if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!root.hidden)render()})}
 let pointerFrame=0,readingTimer=0,lastReading=-Infinity,lastSoundReading=-Infinity;
 function readings(){
  if(preparingStudy||(embed&&inactive())||!samplingImage||swap||!pixels||entryPending||entryStarted!==null&&!root.classList.contains('tr-atlas-data-ready'))return;
  const interval=desktopOptics.matches?(auxBusy()?350:180):65;
  if(performance.now()-lastReading<interval){if(!readingTimer)readingTimer=setTimeout(()=>{readingTimer=0;readings()},interval);return}
  lastReading=performance.now();if(desktopOptics.matches){selected=nearest(px,py);if(selected>=0)markerGroup=selected}drawPalette();material();updateHUD();
 }
 function queuePointer(){
  if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{
   pointerFrame=0;if(preparingStudy||(embed&&inactive())||root.hidden||swap||!photo||!rect||!lastPointer)return;
   observePointerFrame(performance.now());const event=lastPointer;lastPointer=null;
   const p=event.leave?null:opticalPoint(event),box=cursorBox||canvas.getBoundingClientRect(),u=p?p.x-box.left:-Infinity,v=p?p.y-box.top:-Infinity;
   const inField=!!p&&u>=0&&u<=rect.w&&v>=0&&v<=rect.h;
   cursorPoint=inField?{u:u/rect.w,v:v/rect.h}:null;
   const inside=inField&&u>=rect.x&&u<=rect.x+rect.iw&&v>=rect.y&&v<=rect.y+rect.ih&&!entryPending&&(entryStarted===null||entryElapsed>=ENTRY_DURATION);
   const entered=inside&&!samplingImage;
   canvas.classList.toggle('is-sampling',inside);
   if(inside){
    hideHint();lastOpticalMotion=performance.now();px=clamp(Math.round((u-rect.x)/rect.iw*sample.width),0,sample.width-1);py=clamp(Math.round((v-rect.y)/rect.ih*sample.height),0,sample.height-1);
    // Cheap audio-only sampling, independent of the heavier palette and labels.
    const audioNow=performance.now();if(!embed&&(entered||audioNow-lastSoundReading>=90)){lastSoundReading=audioNow;setAtlasSample({rgb:color(px,py)})}
    if(!desktopOptics.matches){selected=nearest(px,py);if(selected>=0)markerGroup=selected}
    experiment?.hover?.((u-rect.x)/rect.iw,(v-rect.y)/rect.ih,mobile.matches||event.pointerType==='touch',true);
   }else experiment?.hover?.(null,null,false,true);
   samplePresence(inside);
   drawCursor();if(inside){if(!entryPending&&(entryStarted===null||root.classList.contains('tr-atlas-data-ready')))drawPalette(false);if(!readingTimer)readingTimer=setTimeout(()=>{readingTimer=0;readings()},desktopOptics.matches?50:0)}else updateHUD();if(markers)queue();
  })
 }
 // The waveform samples the active audio output at 10 Hz, independent of cursor rendering.
 const sonic=$('#atlas-sonic-toggle'),wave=$('#atlas-sonic-wave'),waveCtx=wave?.getContext('2d');
 if(!embed&&sonic&&waveCtx){
  const refreshSonic=()=>{const on=localStorage.getItem('tr-sound')==='on';sonic.setAttribute('aria-pressed',String(on));sonic.setAttribute('aria-label',on?'Ancestral Resonance: on. Turn off.':'Ancestral Resonance: off. Turn on.');};
  sonic.addEventListener('click',()=>{const enabled=localStorage.getItem('tr-sound')==='on',running=atlasSoundStatus().context==='running';localStorage.setItem('tr-sound',enabled&&running?'off':'on');refreshSonic();document.dispatchEvent(new Event('public-preferences'))});
  document.addEventListener('public-preferences',refreshSonic);window.addEventListener('storage',refreshSonic);refreshSonic();
  let previousShade='';const tempo=$('#atlas-sonic-tempo'),signalColours={red:'#f45555',orange:'#f2a04b',yellow:'#f5e363',green:'#60cf91',cyan:'#58e5e9',blue:'#6789ef',violet:'#b38af6',pink:'#e984c9',white:'#eaeaea',black:'#777b90'};
  const drawSonic=()=>{if(document.hidden)return;const on=sonic.getAttribute('aria-pressed')==='true',audio=atlasSoundStatus(),data=on?atlasWaveform():null,w=wave.width,h=wave.height,live=on&&samplingImage&&audio.active&&audio.context==='running';
   const shade=live?(signalColours[audio.profile?.mode]||'#b38af6'):'#777';const readout=live&&audio.profile?.bpm?audio.profile.bpm+' BPM':(!on||audio.context!=='running'?'TAP':'— BPM');
   if(tempo&&tempo.textContent!==readout)tempo.textContent=readout;if(previousShade!==shade){previousShade=shade;sonic.style.color=shade}
   waveCtx.clearRect(0,0,w,h);waveCtx.lineWidth=1.5;waveCtx.strokeStyle=shade;waveCtx.beginPath();
   if(data&&audio.active){const step=Math.max(1,Math.floor(data.length/64));for(let j=0;j<64;j++){const v=data[j*step]??128,x=j*(w-2)/63+1,y=h/2-(v-128)/128*(h/2-2);if(j)waveCtx.lineTo(x,y);else waveCtx.moveTo(x,y)}}else{waveCtx.moveTo(1,h/2);waveCtx.lineTo(w-1,h/2)}waveCtx.stroke();};
  const waveTimer=setInterval(drawSonic,100);window.addEventListener('pagehide',()=>clearInterval(waveTimer),{once:true});drawSonic();
 }
 const hint=$('.tr-instrument-hint');const hintInput=hint?.querySelector('span');if(hintInput){const updateHintInput=()=>{hintInput.textContent=desktopOptics.matches?'Move the cursor across the mineral image':'Touch the mineral image';scheduleGeometry()};desktopOptics.addEventListener?.('change',updateHintInput);updateHintInput()}
 let hintShown=false,hintDismissed=false;
 const showHint=()=>{if(!hintDismissed&&!hintShown){hintShown=true;hint.classList.add('is-hint-visible')}};
 const hideHint=()=>{if(hintShown){hintDismissed=true;hint.classList.remove('is-hint-visible')}};
 canvas.addEventListener('pointerenter',move,{passive:true});
 canvas.addEventListener('keydown',hideHint);
 function clearRegion(){if(swap)return;lastPointer=null;selected=-1;pinned=-1;markerGroup=-1;experiment?.clearRegion?.();$('#atlas-chunk-label').hidden=true;queue()}
 function move(e){if(swap||!photo||!rect)return;lastPointer={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType};queuePointer()}
 canvas.addEventListener('pointerleave',e=>{canvas.classList.remove('is-sampling');if(e.pointerType!=='touch'){lastPointer={leave:true};samplePresence(false);queuePointer()}});canvas.addEventListener('click',e=>{if(touchDragged&&performance.now()-lastTouchEnd<800)return;if(swap||!photo||!rect)return;const p=opticalPoint(e),b=canvas.getBoundingClientRect(),u=(p.x-b.left-rect.x)/rect.iw,v=(p.y-b.top-rect.y)/rect.ih;if(u>=0&&u<=1&&v>=0&&v<=1)experiment?.pick?.(u,v);else clearRegion()});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&touchStart&&Math.hypot(e.clientX-touchStart[0],e.clientY-touchStart[1])>7)touchDragged=true;move(e)},{passive:true});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchStart=[e.clientX,e.clientY];touchDragged=false;canvas.setPointerCapture?.(e.pointerId);if(photo&&rect){const p=opticalPoint(e),b=canvas.getBoundingClientRect(),u=p.x-b.left,v=p.y-b.top;if(u<rect.x||u>rect.x+rect.iw||v<rect.y||v>rect.y+rect.ih)clearRegion()}}move(e)},{passive:true});
 canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){lastTouchEnd=performance.now();touchStart=null}});
 canvas.addEventListener('pointercancel',e=>{if(e.pointerType==='touch'){touchDragged=true;lastTouchEnd=performance.now();touchStart=null}cursorPoint=null;samplePresence(false);drawCursor()});
 canvas.addEventListener('keydown',e=>{if(pixels&&samplingImage&&(e.key==='Enter'||e.key===' ')){e.preventDefault();experiment?.pick?.(px/sample.width,py/sample.height);return}if(!pixels||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?16:4;px=clamp(px+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),0,sample.width-1);py=clamp(py+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0),0,sample.height-1);if(rect){cursorPoint={u:(rect.x+px/sample.width*rect.iw)/rect.w,v:(rect.y+py/sample.height*rect.ih)/rect.h};setAtlasSample({rgb:color(px,py)});samplePresence(true)}selected=nearest(px,py);if(selected>=0)markerGroup=selected;queue()});
 mapButton.onclick=()=>{markers=!markers;if(markerGroup<0)markerGroup=pinned>=0?pinned:selected>=0?selected:0;mapButton.setAttribute('aria-pressed',String(markers));queue()};
 experiment?.connect(queue);
 root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===root.dataset.analysisTab)));root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{root.dataset.analysisTab=b.dataset.tab;if(!entryPending&&entryStarted===null&&pixels)rememberAtlas();root.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-selected',String(t===b)));queue()});
 function loadNow(n,preloaded=null){
  const first=!loaded,skipEntrance=first&&(returning||Boolean(embed&&embed!=='emergence'));cursorPoint=null;samplePresence(false);guideInAt=0;clearEntry();sampleReveal=!first&&!reducedMotion.matches;paletteKey='';entryPending=first&&!embed&&!skipEntrance&&!reducedMotion.matches;if(entryPending){root.classList.add('tr-atlas-entering');setFrameProgress(0,0)}
  index=(n+catalogue.length)%catalogue.length;loaded=true;$('#atlas-specimen-name').dataset.fullName=catalogue[index][1];$('#atlas-specimen-name').textContent=catalogue[index][1];sizeEdges();select.setAttribute('aria-label','Choose mineral sample: '+catalogue[index][1]);[...menu.children].forEach((b,i)=>b.setAttribute('aria-selected',String(index===i)));photo=null;pixels=null;selected=-1;pinned=-1;markerGroup=-1;experiment?.reset();$('#atlas-chunk-label').hidden=true;lastPointer=null;contours.clear();for(const id of ['#atlas-hex','#atlas-rgb','#atlas-xy','#atlas-dimensions'])value(id,'—');canvas.classList.remove('is-sampling');effects.clear();cellColors=[];cellDelays=[];elementKey='';elementPool=[];elementSlots.forEach(slot=>{slot.sym='';slot.alpha=0});paletteRGBA.fill(0);paintElements();ignitionStart=ignitionElapsed=ignitionLast=0;palette.replaceChildren();tags.replaceChildren();sc.fillStyle='#000';sc.fillRect(0,0,swatch.width,swatch.height);material();status.textContent='';drawStage();
  const item=catalogue[index],token=++request,img=preloaded||new Image();const headerReady=first&&!skipEntrance?window.TRPageTransition?.atlasReady(sizeEdges):null;const loadingTimer=setTimeout(()=>{if(token===request&&!pixels){root.classList.add('tr-sample-loading');status.textContent='Loading'}},650);root.dataset.specimenFile=item[0];value('#atlas-number',desktopOptics.matches?'IDENTIFICATION':'Mineral sample / '+String(index+1).padStart(3,'0'));setElements('');value('#atlas-name',item[1]);value('#atlas-description',item[2]);
  value('#atlas-credit',item[3]||'Image credit not recorded');value('#atlas-dimensions-note','');$('#atlas-dimensions-note').hidden=true;
  let settled=false;img.onload=async()=>{if(token!==request||settled)return;settled=true;try{if(embed)await waitForDiaryIdle();if(token!==request||!root.isConnected)return;const prepareStarted=performance.now();clearTimeout(loadingTimer);root.classList.remove('tr-sample-loading');photo=img;const k=Math.min(1,(embed==='chromatic'||embed==='elements'?640:embed?1440:desktopOptics.matches?2400:1600)/Math.max(img.naturalWidth,img.naturalHeight));sample.width=Math.max(1,Math.round(img.naturalWidth*k));sample.height=Math.max(1,Math.round(img.naturalHeight*k));sctx.drawImage(img,0,0,sample.width,sample.height);pixels=sctx.getImageData(0,0,sample.width,sample.height).data;
  px=Math.floor(sample.width/2);py=Math.floor(sample.height/2);selected=nearest(px,py);markerGroup=selected>=0?selected:0;buildLegend();const entryDelay=entryPending||skipEntrance||pendingEmergence?3600000:0;
  if(embed&&experiment){
   preparingStudy=true;
   try{await experiment.prepareSliced(sample,def(),entryDelay,()=>waitForDiaryIdle(true))}
   finally{preparingStudy=false}
  }else experiment?.prepare(sample,def(),null,null,entryDelay);
  if(embed)root.dataset.studyPrepareMs=String(Math.round(performance.now()-prepareStarted));if(skipEntrance)experiment?.completeEntry?.();const calibration=scale(),qualification=calibration?.illustrative?'(illustrative, not measured)':calibration?.approx?'(estimated from print magnification)':'';value('#atlas-dimensions',calibration?'Field of view: '+mm(calibration.width)+' × '+mm(calibration.width*sample.height/sample.width)+' mm':'Physical scale not documented');value('#atlas-dimensions-note',qualification);$('#atlas-dimensions-note').hidden=!qualification;scheduleGeometry();status.textContent='';if(!first&&!reducedMotion.matches)guideInAt=performance.now();if(skipEntrance){render();sizeEdges();render();rememberAtlas();await window.TRPageTransition?.atlasReady(sizeEdges,true);delete root.dataset.atlasRestoring;return}if(first){await headerReady;if(token!==request)return;}if(entryPending){requestAnimationFrame(()=>{if(token!==request)return;entryPending=false;entryStarted=entryLastFrame=performance.now();entryElapsed=0;root.classList.add('tr-atlas-running');queue()})}else{if(first)showHint();render();if(first)rememberAtlas()}}catch(error){console.error('Atlas sample preparation failed',error);photo=null;pixels=null;sampleReveal=false;clearEntry();delete root.dataset.atlasRestoring;status.textContent='Micrograph preparation failed. Select another specimen or reload.';void window.TRPageTransition?.atlasReady(sizeEdges)}};
  img.onerror=()=>{if(token===request&&!settled){settled=true;clearTimeout(loadingTimer);root.classList.remove('tr-sample-loading');sampleReveal=false;clearEntry();status.textContent='Micrograph unavailable. Select another specimen.';void window.TRPageTransition?.atlasReady(sizeEdges)}};if(preloaded&&img.complete){if(img.naturalWidth)img.onload();else img.onerror()}else if(!preloaded)img.src='/assets/bg/'+item[0];
 }
 function load(n){
  n=(n+catalogue.length)%catalogue.length;if(swap||loaded&&n===index)return;
  if(!photo||!pixels||reducedMotion.matches||experiment?.isGrowing?.()){loadNow(n);return}
  hideHint();cursorPoint=null;samplePresence(false);clearEntry();sampleReveal=false;effects.clear();experiment?.resetDropouts?.();lastPointer=null;
  const next=new Image();next.src='/assets/bg/'+catalogue[n][0];
  const mapped=experiment?.isFullImage?.()===false;
  // Preserve exactly what was visible, including a partially grown selection.
  // Never run the full-image reverse reconstruction on a mineral map.
  let snapshot=null;
  if(mapped){snapshot=document.createElement('canvas');snapshot.width=canvas.width;snapshot.height=canvas.height;snapshot.getContext('2d').drawImage(canvas,0,0)}
  const startedAt=performance.now();swap={phase:mapped?'mapped':'image',snapshot,progress:0,start:startedAt,startedAt};
  const duration=mapped?850:2100;let last=-Infinity;
  function step(now){
   if(!swap)return;
   swap.progress=Math.min(1,(now-swap.start)/duration);
   if(now-last>=30||swap.progress>=1){last=now;drawBloom();drawStage()}
   if(swap.progress>=1){const finished=swap;requestAnimationFrame(()=>setTimeout(()=>{if(swap===finished){swap=null;loadNow(n,next)}},0));return}
   requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
 }
 function closeMenu(focus=false){menu.hidden=true;select.setAttribute('aria-expanded','false');sizeEdges();if(focus)select.focus()}
 function openMenu(){menu.hidden=false;select.setAttribute('aria-expanded','true');sizeEdges();menu.children[index]?.focus()}
 catalogue.forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected','false');const label=document.createElement('span');label.className='tr-optical-text';label.textContent=item[1];b.append(label);b.onclick=()=>{closeMenu(true);load(i)};menu.append(b)});
 select.onclick=()=>menu.hidden?openMenu():closeMenu(true);
 select.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openMenu()}else if(e.key==='Escape')closeMenu(true)};
 menu.onkeydown=e=>{const i=[...menu.children].indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();closeMenu(true)}else if(e.key==='Tab'){closeMenu()}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();menu.children[e.key==='Home'?0:e.key==='End'?catalogue.length-1:(i+(e.key==='ArrowDown'?1:-1)+catalogue.length)%catalogue.length]?.focus()}};
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.parentElement.contains(e.target))closeMenu()});
 const navFeedback=(button,n)=>{button.classList.remove('tr-nav-press');void button.offsetWidth;button.classList.add('tr-nav-press');load(n)};
 $('#atlas-prev').onclick=()=>navFeedback($('#atlas-prev'),index-1);$('#atlas-next').onclick=()=>navFeedback($('#atlas-next'),index+1);
 new ResizeObserver(()=>queue()).observe(canvas);mobile.addEventListener?.('change',queue);
 const ready=()=>{if(!root.hidden){if(!loaded)load(embed?catalogue.findIndex(item=>item[0]===(garnetStudy?'11v.jpg':'01.jpg')):returning&&Number.isInteger(restored.index)?Math.max(0,Math.min(catalogue.length-1,restored.index)):0);else queue()}};new MutationObserver(ready).observe(root,{attributes:true,attributeFilter:['hidden']});ready();root.dataset.atlasInitialized='true';
 // The optional reproducible pointer trace reports observed cadence and JS submission time, not GPU timings.
 if(benchmarkMode){const wait=setInterval(()=>{if(!photo||!rect||entryPending||entryStarted!==null||sampleReveal)return;clearInterval(wait);let t0=performance.now(),previous=t0,frames=[];benchmarkStats={paints:0,cpu:0};function trace(now){const dt=now-t0;frames.push(now-previous);previous=now;const x=rect.x+rect.iw*(.5+.35*Math.sin(dt/310)),y=rect.y+rect.ih*(.5+.34*Math.cos(dt/470)),b=cursorBox||canvas.getBoundingClientRect(),p=stageProjected?project(b.left+x,b.top+y):[b.left+x,b.top+y];lastInput=performance.now();move({clientX:p[0],clientY:p[1],pointerType:'mouse'});if(dt<4000){requestAnimationFrame(trace);return}const sorted=frames.slice(1).sort((a,b)=>a-b),stats=benchmarkStats;benchmarkStats=null;root.dataset.atlasBenchmark=JSON.stringify({mode:benchmarkMode,renderer:palette.dataset.paletteRenderer,frameRate:Math.round((frames.length-1)*1000/dt),paletteRate:Math.round(stats.paints*1000/dt),p95FrameMs:Math.round((sorted[Math.floor(sorted.length*.95)]||0)*10)/10,meanPaletteJsMs:Math.round(stats.cpu/Math.max(1,stats.paints)*100)/100});}requestAnimationFrame(trace)},250)}
}

