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
export function installMineralAtlas(root){
 if(!root)return;
 const $=s=>root.querySelector(s),select=$('#atlas-specimen'),canvas=$('#atlas-image'),ctx=canvas.getContext('2d'),
 tags=$('#atlas-tags'),caption=$('#atlas-caption'),status=$('#atlas-status');
 const small=document.createElement('canvas'),sctx=small.getContext('2d',{willReadFrequently:true});
 let index=0,photo=null,grid=null,chosen=0,request=0,loaded=false;
 function rgb(x,y){const i=(Math.max(0,Math.min(small.height-1,y))*small.width+Math.max(0,Math.min(small.width-1,x)))*4;return [grid[i],grid[i+1],grid[i+2]]}
 function cell(u,v){return [Math.min(small.width-1,Math.floor(u*small.width)),Math.min(small.height-1,Math.floor(v*small.height))]}
 function swatches(points){
  const found=[];for(const [u,v] of points){const c=rgb(...cell(u,v));if(!found.some(a=>Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2])<46))found.push(c);if(found.length===6)break;}
  return found;
 }
 function trace(u,v,used){
  const w=small.width,h=small.height,[x,y]=cell(u,v),start=y*w+x,colour=rgb(x,y);
  if(used.has(start))return;
  const region=new Set([start]),queue=[start],limit=Math.round(w*h*.12);
  for(let i=0;i<queue.length&&queue.length<=limit;i++){
   const k=queue[i],a=k%w,b=Math.floor(k/w);
   for(const [nx,ny] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){
    const n=ny*w+nx;if(nx<0||nx>=w||ny<0||ny>=h||region.has(n))continue;
    const c=rgb(nx,ny);if(Math.hypot(c[0]-colour[0],c[1]-colour[1],c[2]-colour[2])>54)continue;region.add(n);queue.push(n);
   }
  }
  if(queue.length>limit)return;
  const sx=canvas.width/w,sy=canvas.height/h;
  for(const k of region){used.add(k);const a=k%w,b=Math.floor(k/w);if(a===0||a===w-1||b===0||b===h-1||!region.has(k-1)||!region.has(k+1)||!region.has(k-w)||!region.has(k+w)){ctx.fillStyle='rgba(255,255,255,.82)';ctx.fillRect(a*sx,b*sy,Math.ceil(sx),Math.ceil(sy));}}
 }
 function render(){
  if(!photo||!grid)return;
  ctx.drawImage(photo,0,0,canvas.width,canvas.height);
  const defs=specimens[catalogue[index][0]],group=defs[chosen],used=new Set();
  for(const [u,v] of group.points)trace(u,v,used);
  const side=Math.max(9,canvas.width*.009);
  for(const [u,v] of group.points){ctx.fillStyle='#111';ctx.fillRect(u*canvas.width-side/2-2,v*canvas.height-side/2-2,side+4,side+4);ctx.fillStyle='#fff';ctx.fillRect(u*canvas.width-side/2,v*canvas.height-side/2,side,side);ctx.fillStyle='rgb('+rgb(...cell(u,v)).join(',')+')';ctx.fillRect(u*canvas.width-side/2+2,v*canvas.height-side/2+2,side-4,side-4);}
  [...tags.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
  canvas.setAttribute('aria-label',catalogue[index][1]+'; selected '+group.name+'; '+group.points.length+' registered locations');
  status.textContent=group.name+' · '+group.points.length+' mapped locations'+(detail(catalogue[index][0],group.name)?' · '+detail(catalogue[index][0],group.name):'');
 }
 function selectGroup(i){chosen=i;render()}
 function buildLegend(){
  const file=catalogue[index][0];tags.replaceChildren();
  specimens[file].forEach((group,i)=>{
   const button=document.createElement('button');button.type='button';button.className='tr-atlas-tag';
   const colors=document.createElement('span');colors.className='tr-atlas-swatches';colors.setAttribute('aria-hidden','true');
   for(const c of swatches(group.points)){const sq=document.createElement('canvas');sq.width=20;sq.height=20;const cx=sq.getContext('2d');cx.fillStyle='rgb('+c.join(',')+')';cx.fillRect(0,0,20,20);colors.append(sq);}
   const info=document.createElement('span'),name=document.createElement('strong'),formula=document.createElement('small');name.textContent=group.name;formula.textContent=detail(file,group.name)||'Mapped visual feature';info.append(name,formula);button.append(colors,info);button.onclick=()=>selectGroup(i);tags.append(button);
  });
 }
 function load(i){
  index=(i+catalogue.length)%catalogue.length;chosen=0;select.value=String(index);loaded=true;photo=null;grid=null;tags.replaceChildren();status.textContent='Loading micrograph…';
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const item=catalogue[index],token=++request,img=new Image();
  caption.textContent=item[1]+' · '+item[2]+(item[3]?' · '+item[3]:'');
  img.onload=()=>{if(token!==request)return;photo=img;const k=Math.min(1,1400/img.naturalWidth);canvas.width=Math.max(1,Math.round(img.naturalWidth*k));canvas.height=Math.max(1,Math.round(img.naturalHeight*k));small.width=128;small.height=Math.max(1,Math.round(128*img.naturalHeight/img.naturalWidth));sctx.drawImage(img,0,0,small.width,small.height);grid=sctx.getImageData(0,0,small.width,small.height).data;buildLegend();render()};
  img.onerror=()=>{if(token===request)status.textContent='Micrograph unavailable. Select another specimen.'};img.src='/assets/bg/'+item[0];
 }
 catalogue.forEach((item,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=item[1];select.append(opt)});
 select.onchange=()=>load(Number(select.value));$('#atlas-prev').onclick=()=>load(index-1);$('#atlas-next').onclick=()=>load(index+1);
 canvas.addEventListener('click',e=>{if(!photo)return;const b=canvas.getBoundingClientRect(),u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height;let nearest=-1,d=.075;
  specimens[catalogue[index][0]].forEach((group,i)=>group.points.forEach(([x,y])=>{const t=Math.hypot(u-x,v-y);if(t<d){d=t;nearest=i}}));
  if(nearest>=0)selectGroup(nearest);else status.textContent='No registered identification at this point. Select a mineral from the list.';
 });
 const ready=()=>{if(!root.hidden&&!loaded)load(0)};new MutationObserver(ready).observe(root,{attributes:true,attributeFilter:['hidden']});ready();
}
