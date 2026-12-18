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
// sample colours, profiles and gradients are computed from the micrograph.
export function installMineralAtlas(root){
 if(!root)return;
 const $=s=>root.querySelector(s),canvas=$('#atlas-image'),ctx=canvas.getContext('2d'),
 palette=$('#atlas-palette'),pc=palette.getContext('2d'),swatch=$('#atlas-swatch'),sc=swatch.getContext('2d'),
 profile=$('#atlas-profile'),pg=profile.getContext('2d'),gradient=$('#atlas-gradient'),gg=gradient.getContext('2d'),
 select=$('#atlas-specimen'),groups=$('#atlas-group'),mapButton=$('#atlas-map'),status=$('#atlas-status');
 const sample=document.createElement('canvas'),sctx=sample.getContext('2d',{willReadFrequently:true});
 const mobile=matchMedia('(max-width: 700px) and (orientation: portrait)');
 let index=0,request=0,loaded=false,photo=null,pixels=null,px=0,py=0,axis='horizontal',selected=-1,mapped=false,rect=null,frame=0,lastPointer=null;
 const contours=new Map();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const value=(id,text)=>{$(id).textContent=text};
 const def=()=>specimens[catalogue[index][0]]||[];
 const color=(x,y)=>{const i=(clamp(Math.round(y),0,sample.height-1)*sample.width+clamp(Math.round(x),0,sample.width-1))*4;return [pixels[i],pixels[i+1],pixels[i+2]]};
 const lum=(x,y)=>{const [r,g,b]=color(x,y);return (.2126*r+.7152*g+.0722*b)/255};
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
  ctx.strokeStyle='#293c34';ctx.lineWidth=.65;ctx.beginPath();
  const gap=48;for(let i=gap/2;i<w;i+=gap)for(let j=gap/2;j<h;j+=gap){ctx.moveTo(i-3,j);ctx.lineTo(i+3,j);ctx.moveTo(i,j-3);ctx.lineTo(i,j+3)}ctx.stroke();
  if(!photo||!pixels||iw<=0||ih<=0)return;
  ctx.drawImage(sample,x,y,iw,ih);
  ctx.strokeStyle='#718a7a';ctx.strokeRect(x,y,iw,ih);
  ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#a1bbaa';ctx.strokeStyle='#60796a';ctx.textAlign='center';ctx.textBaseline='bottom';
  const stepX=Math.max(1,Math.round(sample.width/7/100)*100),stepY=Math.max(1,Math.round(sample.height/6/100)*100);
  ctx.beginPath();
  for(let n=0;n<=sample.width;n+=stepX){const a=x+n/sample.width*iw;ctx.moveTo(a,y);ctx.lineTo(a,y-6);ctx.moveTo(a,y+ih);ctx.lineTo(a,y+ih+6);ctx.fillText(String(n),a,y-8)}
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(let n=0;n<=sample.height;n+=stepY){const b=y+n/sample.height*ih;ctx.moveTo(x,b);ctx.lineTo(x-6,b);ctx.moveTo(x+iw,b);ctx.lineTo(x+iw+6,b);ctx.fillText(String(n),x-8,b)}
  ctx.stroke();ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(sample.width+' × '+sample.height+' px',w/2,y+ih+10);
  if(mapped&&selected>=0){const group=def()[selected];ctx.fillStyle='rgba(232,255,240,.72)';for(const [u,v,s,t] of outline(selected))ctx.fillRect(x+u*iw,y+v*ih,Math.max(1,s*iw),Math.max(1,t*ih));ctx.lineWidth=1;for(const [u,v] of group.points){const a=x+u*iw,b=y+v*ih;ctx.strokeStyle='#fff';ctx.fillStyle=rgb(color(u*sample.width,v*sample.height));ctx.fillRect(a-3,b-3,6,6);ctx.strokeRect(a-4,b-4,8,8)}}
  const a=x+px/sample.width*iw,b=y+py/sample.height*ih;ctx.strokeStyle='#b9e2c5';ctx.lineWidth=.8;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,h);ctx.moveTo(0,b);ctx.lineTo(w,b);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeRect(a-4,b-4,8,8);ctx.fillStyle='#c2dfcb';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(Math.round(px)+' / '+Math.round(py),clamp(a+9,4,w-76),clamp(b+9,4,h-16));
 }
 function drawPalette(){
  const cols=mobile.matches?16:4,rows=mobile.matches?20:100,w=cols*14,h=rows*3;
  if(palette.width!==w||palette.height!==h){palette.width=w;palette.height=h}
  pc.fillStyle='#000';pc.fillRect(0,0,w,h);for(let col=0;col<cols;col++)for(let row=0;row<rows;row++){const x=px+(col/(cols-1)-.5)*140,y=py+(row/(rows-1)-.5)*140;pc.fillStyle=rgb(color(x,y));pc.fillRect(col*14,row*3,13,2.7)}
  value('#atlas-sample-meta',cols+' × '+rows+' · 140 × 140 px');
  const c=color(px,py);sc.fillStyle=rgb(c);sc.fillRect(0,0,swatch.width,swatch.height);value('#atlas-hex','#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase());value('#atlas-rgb','RGB '+c.join(' / '));value('#atlas-xy','XY '+Math.round(px)+' / '+Math.round(py));
 }
 function graphGrid(g,w,h,cols=10,rows=4){g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#23352d';g.lineWidth=.6;g.beginPath();for(let i=0;i<=cols;i++){g.moveTo(i*w/cols,0);g.lineTo(i*w/cols,h)}for(let j=0;j<=rows;j++){g.moveTo(0,j*h/rows);g.lineTo(w,j*h/rows)}g.stroke()}
 function drawProfile(){
  const w=profile.width,h=profile.height,horizontal=axis==='horizontal';graphGrid(pg,w,h);pg.strokeStyle='#a6cdb2';pg.lineWidth=1.6;pg.beginPath();for(let i=0;i<w;i++){const t=i/(w-1),v=horizontal?lum(t*(sample.width-1),py):lum(px,t*(sample.height-1));const y=h-5-v*(h-10);if(i===0)pg.moveTo(i,y);else pg.lineTo(i,y)}pg.stroke();
  const x=(horizontal?px/(sample.width-1):py/(sample.height-1))*w;pg.strokeStyle='#779f84';pg.beginPath();pg.moveTo(x,0);pg.lineTo(x,h);pg.stroke();value('#atlas-intensity','Intensity '+lum(px,py).toFixed(3)+' · XY '+Math.round(px)+' / '+Math.round(py));
 }
 function drawGradient(){
  const w=gradient.width,h=gradient.height;graphGrid(gg,w,h,14,5);const cols=14,rows=5;gg.strokeStyle='#a6cdb2';gg.lineWidth=1;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=px+(i/(cols-1)-.5)*140,y=py+(j/(rows-1)-.5)*140,dx=lum(x+2,y)-lum(x-2,y),dy=lum(x,y+2)-lum(x,y-2),a=(i+.5)*w/cols,b=(j+.5)*h/rows;const k=7/Math.max(.18,Math.hypot(dx,dy)),u=dx*k,v=dy*k;gg.beginPath();gg.moveTo(a-u,b-v);gg.lineTo(a+u,b+v);gg.stroke();gg.fillStyle='#b2dabf';gg.fillRect(a+u-1,b+v-1,2,2)}
  const dx=lum(px+2,py)-lum(px-2,py),dy=lum(px,py+2)-lum(px,py-2);value('#atlas-gradient-value','ΔX '+dx.toFixed(3)+' / ΔY '+dy.toFixed(3));
 }
 function material(){
  const group=def()[selected];value('#atlas-material',group?group.name:'Unmapped region');value('#atlas-formula',group?detail(catalogue[index][0],group.name)||'Mapped visual feature':'No registered mineral at this position');value('#atlas-component',group?group.name:'Unassigned');value('#atlas-component-detail',group?group.points.length+' registered locations · interpretive': 'Select a mapped mineral or structure.');
  groups.value=selected<0?'':String(selected);
 }
 function render(){if(!pixels)return;drawStage();drawPalette();drawProfile();drawGradient();material()}
 function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(root.hidden)return;if(lastPointer&&rect&&photo){const {u,v}=lastPointer;lastPointer=null;px=clamp(Math.round((u-rect.x)/rect.iw*sample.width),0,sample.width-1);py=clamp(Math.round((v-rect.y)/rect.ih*sample.height),0,sample.height-1);selected=nearest(px,py)}render()})}
 function move(e){if(!photo||!rect)return;const b=canvas.getBoundingClientRect(),u=e.clientX-b.left,v=e.clientY-b.top;if(u<rect.x||u>rect.x+rect.iw||v<rect.y||v>rect.y+rect.ih)return;lastPointer={u,v};queue()}
 canvas.addEventListener('pointermove',move,{passive:true});canvas.addEventListener('pointerdown',move,{passive:true});
 canvas.addEventListener('keydown',e=>{if(!pixels||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?16:4;px=clamp(px+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),0,sample.width-1);py=clamp(py+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0),0,sample.height-1);selected=nearest(px,py);queue()});
 groups.onchange=()=>{selected=groups.value===''?-1:Number(groups.value);if(selected>=0){const [x,y]=def()[selected].points[0];px=Math.round(x*sample.width);py=Math.round(y*sample.height);mapped=true;mapButton.setAttribute('aria-pressed','true')}queue()};
 mapButton.onclick=()=>{mapped=!mapped;mapButton.setAttribute('aria-pressed',String(mapped));queue()};
 for(const a of ['horizontal','vertical'])$('#atlas-'+a).onclick=()=>{axis=a;for(const key of ['horizontal','vertical'])$('#atlas-'+key).setAttribute('aria-pressed',String(key===a));queue()};
 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{root.dataset.analysisTab=b.dataset.tab;root.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-selected',String(t===b)));queue()});
 function load(n){
  index=(n+catalogue.length)%catalogue.length;loaded=true;select.value=String(index);photo=null;pixels=null;selected=-1;lastPointer=null;contours.clear();for(const id of ['#atlas-hex','#atlas-rgb','#atlas-xy','#atlas-intensity','#atlas-gradient-value','#atlas-dimensions'])value(id,'—');for(const [g,c] of [[pc,palette],[sc,swatch],[pg,profile],[gg,gradient]]){g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)}material();groups.replaceChildren(new Option('Unmapped region',''));status.textContent='Loading micrograph…';drawStage();
  const item=catalogue[index],token=++request,img=new Image();value('#atlas-number','Specimen / '+String(index+1).padStart(3,'0'));value('#atlas-name',item[1]);value('#atlas-description',item[2]);value('#atlas-credit',item[3]||'Polarized-light micrograph');
  img.onload=()=>{if(token!==request)return;photo=img;const k=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));sample.width=Math.max(1,Math.round(img.naturalWidth*k));sample.height=Math.max(1,Math.round(img.naturalHeight*k));sctx.drawImage(img,0,0,sample.width,sample.height);pixels=sctx.getImageData(0,0,sample.width,sample.height).data;
  px=Math.floor(sample.width/2);py=Math.floor(sample.height/2);selected=nearest(px,py);def().forEach((g,i)=>groups.append(new Option(g.name,String(i))));value('#atlas-dimensions',sample.width+' × '+sample.height+' px'+(k<1?' · analysis preview':''));status.textContent='';render()};
  img.onerror=()=>{if(token===request)status.textContent='Micrograph unavailable. Select another specimen.'};img.src='/assets/bg/'+item[0];
 }
 catalogue.forEach((item,i)=>select.append(new Option(item[1],String(i))));select.onchange=()=>load(Number(select.value));$('#atlas-prev').onclick=()=>load(index-1);$('#atlas-next').onclick=()=>load(index+1);
 new ResizeObserver(()=>queue()).observe(canvas);mobile.addEventListener?.('change',queue);
 const ready=()=>{if(!root.hidden){if(!loaded)load(0);else queue()}};new MutationObserver(ready).observe(root,{attributes:true,attributeFilter:['hidden']});ready();
}
