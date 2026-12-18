import { specimens, formulas } from '/mineral-map.js?v=1';
const catalogue=[
 ['06.jpg','Quartz porphyry','Quartz, alkali feldspar and biotite; phenocrysts in a fine-grained rock.','×11 at 6 × 6 cm'],
 ['01.jpg','Dunite, New Zealand','Olivine with accessory phlogopite, chromite and calcite.',''],
 ['02.jpeg','Garnetiferous mica schist','Garnet-bearing metamorphic rock.','Power and Syred / Science Photo Library'],
 ['03.jpeg','Kink-folded muscovite','Kink folds in lepidoblastic muscovite layers.','Alex Strekeisen petrography collection · 2×, field of view 7 mm'],
 ['04.jpeg','Lithium-rich pegmatite','Quartz, lepidolite and elbaite; lithium-rich reference specimen.','Zybnek Burival, 2015'],
 ['05.jpg','Folded mica schist','Strong folding of alternating quartz and muscovite bands.','Alfred Pasieka / Science Photo Library · 3 mm field of view'],
 ['07.jpg','Zoned plagioclase phenocrysts','Composition changes during crystal growth produce optical zoning.','×2.5 at 35 mm'],
 ['09.jpg','Augite-bearing syenite','Feldspar-rich igneous rock containing augite.','Alfred Pasieka / Science Photo Library · 1.2 mm field of view'],
 ['10.jpg','Granite','Quartz, orthoclase, plagioclase, biotite and chlorite.','Alfred Pasieka / Science Photo Library · ×8 at 35 mm'],
 ['11v.jpg','Garnet mica schist, Kindrogan, Scotland','Mica-rich metamorphic rock containing garnet.','Alfred Pasieka / Science Photo Library · 1.2 mm field of view'],
 ['12.jpg','Folded muscovite mica schist','Strong folds and bright interference colours of muscovite.','×2.9 at 10 cm']
];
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
 const mobile=matchMedia('(max-width: 700px) and (orientation: portrait)');
 let index=0,request=0,loaded=false,photo=null,pixels=null,px=0,py=0,selected=-1,pinned=-1,markers=false,markerGroup=-1,rect=null,frame=0,lastPointer=null;
 const contours=new Map();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const value=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text};
 const def=()=>specimens[catalogue[index][0]]||[];
 const color=(x,y)=>{const i=(clamp(Math.round(y),0,sample.height-1)*sample.width+clamp(Math.round(x),0,sample.width-1))*4;return [pixels[i],pixels[i+1],pixels[i+2]]};
 const halfRegion=()=>Math.min(58,Math.max(22,rect.iw*70/1536));
 const rgb=c=>'rgb('+c.join(',')+')';
 function nearest(x,y){let d=.065,found=-1;def().forEach((group,i)=>group.points.forEach(([u,v])=>{const t=Math.hypot(u-x/sample.width,v-y/sample.height);if(t<d){d=t;found=i}}));return found}
 function fit(){
  const b=canvas.getBoundingClientRect();if(b.width<2||b.height<2)return null;
  const dpr=Math.min(devicePixelRatio||1,2),w=b.width,h=b.height;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const a=photo?Math.min(Math.max(1,w-76)/sample.width,Math.max(1,h-(h<350?92:124))/sample.height):0,iw=Math.max(0,sample.width*a),ih=Math.max(0,sample.height*a);
  return {w,h,x:(w-iw)/2,y:(h-ih)/2,iw,ih};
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
  if(photo&&pixels&&iw>0&&ih>0)(experiment?experiment.draw(ctx,sample,x,y,iw,ih):ctx.drawImage(sample,x,y,iw,ih));
  // Instrument grid overlays the micrograph rather than sitting behind it.
  ctx.strokeStyle='rgba(255,255,255,.32)';ctx.lineWidth=.7;ctx.beginPath();
  const gap=48;for(let i=gap/2;i<w;i+=gap)for(let j=gap/2;j<h;j+=gap){ctx.moveTo(i-3,j);ctx.lineTo(i+3,j);ctx.moveTo(i,j-3);ctx.lineTo(i,j+3)}ctx.stroke();
  if(!photo||!pixels||iw<=0||ih<=0)return;
  ctx.strokeStyle='#999';ctx.strokeRect(x,y,iw,ih);
  ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#fff';ctx.strokeStyle='#aaa';ctx.textAlign='center';ctx.textBaseline='bottom';
  const stepX=Math.max(1,Math.round(sample.width/7/100)*100),stepY=Math.max(1,Math.round(sample.height/6/100)*100);
  ctx.beginPath();
  for(let n=0;n<=sample.width;n+=stepX){const a=x+n/sample.width*iw;ctx.moveTo(a,y);ctx.lineTo(a,y-6);ctx.moveTo(a,y+ih);ctx.lineTo(a,y+ih+6);ctx.fillText(String(n),a,y-8)}
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(let n=0;n<=sample.height;n+=stepY){const b=y+n/sample.height*ih;ctx.moveTo(x,b);ctx.lineTo(x-6,b);ctx.moveTo(x+iw,b);ctx.lineTo(x+iw+6,b);ctx.fillText(String(n),x-8,b)}
  ctx.stroke();ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(sample.width+' × '+sample.height+' px',w/2,y+ih+10);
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
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(Math.round(px)+' / '+Math.round(py),clamp(a+half+5,4,w-76),clamp(b+half+5,4,h-16));ctx.restore();
 }
 function drawPalette(){
  if(!rect||rect.iw<=0)return;
  const cols=mobile.matches?16:4,rows=mobile.matches?20:100,region=Math.round(halfRegion()*2*sample.width/rect.iw);
  if(palette.children.length!==cols*rows){
   const fragment=document.createDocumentFragment();for(let i=0;i<cols*rows;i++)fragment.append(document.createElement('i'));palette.replaceChildren(fragment);
  }
  for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){const x=px+(col/(cols-1)-.5)*region,y=py+(row/(rows-1)-.5)*region;palette.children[col*rows+row].style.backgroundColor=rgb(color(x,y))}
  value('#atlas-sample-meta',cols+' × '+rows+' · '+region+' × '+region+' px');
  const c=color(px,py);sc.fillStyle=rgb(c);sc.fillRect(0,0,swatch.width,swatch.height);value('#atlas-hex','#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase());value('#atlas-rgb','RGB '+c.join(' / '));value('#atlas-xy','XY '+Math.round(px)+' / '+Math.round(py));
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
 function render(){if(!pixels)return;drawStage();drawPalette();material()}
 function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(root.hidden)return;if(lastPointer&&rect&&photo){const {u,v}=lastPointer;lastPointer=null;px=clamp(Math.round((u-rect.x)/rect.iw*sample.width),0,sample.width-1);py=clamp(Math.round((v-rect.y)/rect.ih*sample.height),0,sample.height-1);selected=nearest(px,py);if(selected>=0)markerGroup=selected}render()})}
 function move(e){if(!photo||!rect)return;const b=canvas.getBoundingClientRect(),u=e.clientX-b.left,v=e.clientY-b.top;const inside=u>=rect.x&&u<=rect.x+rect.iw&&v>=rect.y&&v<=rect.y+rect.ih;canvas.classList.toggle('is-sampling',inside);if(!inside){experiment?.hover?.(null,null);return}experiment?.hover?.((u-rect.x)/rect.iw,(v-rect.y)/rect.ih);lastPointer={u,v};queue()}
 canvas.addEventListener('pointerleave',()=>{canvas.classList.remove('is-sampling');experiment?.hover?.(null,null)});canvas.addEventListener('click',e=>{if(!photo||!rect)return;const b=canvas.getBoundingClientRect(),u=(e.clientX-b.left-rect.x)/rect.iw,v=(e.clientY-b.top-rect.y)/rect.ih;if(u>=0&&u<=1&&v>=0&&v<=1)experiment?.pick?.(u,v)});canvas.addEventListener('pointermove',move,{passive:true});canvas.addEventListener('pointerdown',move,{passive:true});
 canvas.addEventListener('keydown',e=>{if(pixels&&(e.key==='Enter'||e.key===' ')){e.preventDefault();experiment?.pick?.(px/sample.width,py/sample.height);return}if(!pixels||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?16:4;px=clamp(px+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),0,sample.width-1);py=clamp(py+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0),0,sample.height-1);selected=nearest(px,py);if(selected>=0)markerGroup=selected;queue()});
 mapButton.onclick=()=>{markers=!markers;if(markerGroup<0)markerGroup=pinned>=0?pinned:selected>=0?selected:0;mapButton.setAttribute('aria-pressed',String(markers));queue()};
 experiment?.connect(queue);
 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{root.dataset.analysisTab=b.dataset.tab;root.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-selected',String(t===b)));queue()});
 function load(n){
  index=(n+catalogue.length)%catalogue.length;loaded=true;select.textContent=catalogue[index][1];[...menu.children].forEach((b,i)=>b.setAttribute('aria-selected',String(index===i)));photo=null;pixels=null;selected=-1;pinned=-1;markerGroup=-1;experiment?.reset();lastPointer=null;contours.clear();for(const id of ['#atlas-hex','#atlas-rgb','#atlas-xy','#atlas-dimensions'])value(id,'—');canvas.classList.remove('is-sampling');palette.replaceChildren();tags.replaceChildren();sc.fillStyle='#000';sc.fillRect(0,0,swatch.width,swatch.height);material();status.textContent='Loading micrograph…';drawStage();
  const item=catalogue[index],token=++request,img=new Image();value('#atlas-number','Mineral sample / '+String(index+1).padStart(3,'0'));value('#atlas-name',item[1]);value('#atlas-description',item[2]);value('#atlas-credit',item[3]||'Polarized-light micrograph');
  img.onload=()=>{if(token!==request)return;photo=img;const k=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));sample.width=Math.max(1,Math.round(img.naturalWidth*k));sample.height=Math.max(1,Math.round(img.naturalHeight*k));sctx.drawImage(img,0,0,sample.width,sample.height);pixels=sctx.getImageData(0,0,sample.width,sample.height).data;
  px=Math.floor(sample.width/2);py=Math.floor(sample.height/2);selected=nearest(px,py);markerGroup=selected>=0?selected:0;buildLegend();experiment?.prepare(sample,def());value('#atlas-dimensions',sample.width+' × '+sample.height+' px'+(k<1?' · analysis preview':''));status.textContent='';render()};
  img.onerror=()=>{if(token===request)status.textContent='Micrograph unavailable. Select another specimen.'};img.src='/assets/bg/'+item[0];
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
