import {element} from './transcript.js?v=messageimages1'
import {createDiaryOrganism,createDiaryAmbient,diaryOrganismSets,diaryOrganismSet} from './journal-organisms.js?v=8'
const num=p=>String(p.entryNumber||0).padStart(3,'0')
const title=p=>p.title.replace(/^Entry \d+\s*[·:–-]\s*/i,'')
export const diaryURL=p=>'/appalachian-diaries'+(p?'?entry='+num(p):'')
function link(label,p,cls){const a=element('a',label,cls);a.href=diaryURL(p);a.dataset.diaryRoute='';return a}
export function diaryReturn(){const wrap=element('div','','tr-diary-return-wrap'),a=link('← Back',null,'tr-diary-return');a.setAttribute('aria-label','Back to Appalachian Diaries');wrap.append(a);return wrap}
export function diaryNavigation(posts,p){
 const nav=element('nav','','tr-diary-nav');nav.setAttribute('aria-label','Diary entries');const i=posts.indexOf(p);
 function neighbor(post,next){if(!post)return element('span');const a=link('',post,'tr-diary-neighbor '+(next?'tr-diary-next':'tr-diary-previous'));a.textContent=next?title(post)+' · '+num(post)+' →':'← '+num(post)+' · '+title(post);return a}
 nav.append(neighbor(posts[i+1],false),link('All entries',null,'tr-diary-all'),neighbor(posts[i-1],true));return nav
}
class DiaryLife extends HTMLElement{
 static get observedAttributes(){return ["data-variant"]}
 attributeChangedCallback(name,oldValue,newValue){if(oldValue!==newValue&&this.isConnected&&this.cleanup){this.cleanup();this.connectedCallback()}}
 connectedCallback(){
  if(this.cleanup)return;
  const canvas=element('canvas');this.append(canvas);
  const number=Number(this.dataset.entry)||1,ambient=this.hasAttribute('data-ambient'),organism=ambient?createDiaryAmbient(Number(this.dataset.ambient),canvas):createDiaryOrganism(number,canvas,this.dataset.variant||"alphabet");
  const motion=matchMedia('(prefers-reduced-motion: reduce)');let timer,visible=false,raf;
  // Quantize the canvas origin to the actual scrollable background lattice.
  // Native canvas pixels then map one-to-one to whole CSS grid cells.
  const root=this.closest('#research');
  const snap=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
    if(!root||!this.isConnected)return;
    const step=parseFloat(getComputedStyle(root).getPropertyValue('--diary-grid'));
    if(!step)return;
    canvas.style.transform='';
    const a=canvas.getBoundingClientRect(),b=root.getBoundingClientRect();
    const x=a.left-b.left-root.clientLeft+root.scrollLeft,y=a.top-b.top-root.clientTop+root.scrollTop;
    canvas.style.transform='translate('+ (Math.round(x/step)*step-x)+'px,'+(Math.round(y/step)*step-y)+'px)';
  })};
  const resize=new ResizeObserver(snap);resize.observe(this);if(root)resize.observe(root);
  snap();document.fonts?.ready.then(()=>{if(this.isConnected)snap()});
  const cadence=ambient?360+Number(this.dataset.ambient)*37:(diaryOrganismSet(this.dataset.variant).cadence?.(number)??(132+(number%7)*7));
  const sync=()=>{clearInterval(timer);if(visible&&!motion.matches&&!document.hidden&&!root?.classList.contains('tr-diary-transitioning'))timer=setInterval(()=>organism.tick(),cadence);else if(motion.matches)organism.reset()};
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});io.observe(this);
  motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);document.addEventListener('tr-diary-motion-change',sync);window.addEventListener('diarylayoutchange',snap);
  this.cleanup=()=>{clearInterval(timer);cancelAnimationFrame(raf);resize.disconnect();io.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);document.removeEventListener('tr-diary-motion-change',sync);window.removeEventListener('diarylayoutchange',snap);this.replaceChildren();this.cleanup=null}
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-diary-life'))customElements.define('tr-diary-life',DiaryLife)
function preview(post,variant){
 const wrap=element('div','','tr-diary-thumb');wrap.setAttribute('aria-hidden','true');
 const organism=document.createElement('tr-diary-life');organism.dataset.entry=Number(post.entryNumber)||1;organism.dataset.variant=variant;
 wrap.append(organism);return wrap
}
function dateLabel(post){
 const date=new Date(post.date+'T00:00:00Z'),time=element('time');
 time.dateTime=post.date||'';
 time.textContent=Number.isNaN(date.getTime())?(post.date||''):new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);
 return time
}
class DiaryLayout extends HTMLElement{
 disconnectedCallback(){this.releaseTuning?.()}
}
if(!customElements.get('tr-diary-layout'))customElements.define('tr-diary-layout',DiaryLayout)
export function diaryMosaic(posts){
 const shell=element('tr-diary-layout','','tr-diary-layout');
 const grid=element('div','','tr-diary-mosaic');
 const modes=[['original','Original'],['editorial','Editorial'],['arcade','Arcade'],['chromatic','Chromatic']];
 const controls=element('div','','tr-diary-layout-switch');controls.setAttribute('role','group');controls.setAttribute('aria-label','Diary layout');
 const design=new URLSearchParams(location.search).get('design')==='1';
 let selected='editorial';if(design)try{const saved=localStorage.getItem('tr-diary-layout');if(modes.some(([id])=>id===saved))selected=saved}catch{}
 const buttons=[];
 let variant='v3';if(design)try{const saved=localStorage.getItem('tr-diary-organisms');if(diaryOrganismSets.some(s=>s.id===saved))variant=saved}catch{}
 const details=element('details','','tr-diary-tuning');
 details.append(element('summary','Layout controls'));
 const panel=element('div','','tr-diary-tuning-panel');
 const sliders={};
 const fields=[['x','Horizontal gap',0,100,0,36],['y','Vertical gap',16,110,12,76],['title','Title size',12,30,10,22],['cell','Thumbnail size',4,10,3,10],['caption','Animation–title gap',0,64,0,40]];
 let preferences={};try{preferences=JSON.parse(localStorage.getItem('tr-diary-tuning-v1')||'{}')||{}}catch{}
 const mobile=matchMedia('(max-width:680px)');
 const profile=()=>(selected==='original'?'original-v2':selected)+'-'+(mobile.matches?'mobile':'desktop');
 const storePrefs=()=>{try{localStorage.setItem('tr-diary-tuning-v1',JSON.stringify(preferences))}catch{}};
 let root,observer,breakpoint=mobile.matches,frame;
 function apply(){
  if(!shell.isConnected)return;
  root=shell.closest('#research');
  grid.style.removeProperty('column-gap');grid.style.removeProperty('row-gap');
  grid.style.removeProperty('--diary-title-size');grid.style.removeProperty('--diary-grid');
  grid.style.removeProperty('--diary-caption-gap');grid.style.removeProperty('width');grid.style.removeProperty('margin-inline');
  delete grid.dataset.tunedCaption;
  delete grid.dataset.tunedTitle;delete grid.dataset.tunedX;
  root?.style.removeProperty('--diary-custom-grid');
  const defaults=selected==='editorial'?(mobile.matches?{x:0,y:44,title:19,cell:8,caption:13}:{x:44,y:72,title:22,cell:7,caption:17}):selected==='original'?(mobile.matches?{x:0,y:44,title:19,cell:8,caption:10}:{x:30,y:36,title:20,cell:7,caption:6}):{};
  const current={...defaults,...(design?(preferences[profile()]||{}):{})};
  const nativeSize=diaryOrganismSet(variant).size;grid.style.setProperty("--diary-native-size",nativeSize);
  if(Number.isFinite(current.x)){grid.style.columnGap=current.x+'px';grid.dataset.tunedX=''}
  if(Number.isFinite(current.y))grid.style.rowGap=current.y+'px';
  if(Number.isFinite(current.title)){grid.style.setProperty('--diary-title-size',current.title+'px');grid.dataset.tunedTitle=''}
  if(Number.isFinite(current.caption)){grid.style.setProperty('--diary-caption-gap',current.caption+'px');grid.dataset.tunedCaption=''}
  const style=getComputedStyle(grid),heading=grid.querySelector('h3');
  const normalStep=parseFloat(getComputedStyle(root||grid).getPropertyValue('--diary-grid'))||7;
  // Once horizontal separation is customized, use content-sized tracks instead
  // of stretching across the full archive: zero gap really brings tiles together.
  if(mobile.matches){grid.style.width='min(100%, 420px)';grid.style.marginInline='auto'}else if(Number.isFinite(current.x)&&heading){
   const ctx=document.createElement('canvas').getContext('2d');
   let widest=Math.max(112,21*(Number.isFinite(current.cell)?current.cell:normalStep));
   for(const h of grid.querySelectorAll('h3')){
    const hs=getComputedStyle(h);ctx.font=hs.fontWeight+' '+hs.fontSize+' '+hs.fontFamily;
    const label=hs.textTransform==='uppercase'?h.textContent.toUpperCase():h.textContent;
    widest=Math.max(widest,ctx.measureText(label).width+parseFloat(hs.paddingLeft)+parseFloat(hs.paddingRight)+12);
   }
   const columns=3;
   grid.style.width='min(100%,'+Math.ceil(widest*columns+current.x*(columns-1))+'px)';
   grid.style.marginInline='auto';
  }
  const tile=grid.querySelector('.tr-diary-tile');
  const tileWidth=tile?.clientWidth||220;
  const maxStep=Math.max(3,Math.floor(tileWidth/21));
  const nominalStep=Math.min(Number.isFinite(current.cell)?current.cell:normalStep,maxStep);
  const step=Math.max(1,Math.min(Math.round(nominalStep*21/nativeSize),Math.floor(tileWidth/nativeSize)));
  if(step!==normalStep){
   if(root)root.style.setProperty('--diary-custom-grid',step+'px');
   else grid.style.setProperty('--diary-grid',step+'px')
  }
  const thumb=grid.querySelector('.tr-diary-thumb'),canvas=thumb?.querySelector('canvas');
  const gap=heading&&thumb&&canvas?Math.max(0,Math.round((thumb.clientHeight-canvas.clientHeight)/2+parseFloat(getComputedStyle(heading).marginTop))):11;
  const values={x:Math.round(parseFloat(style.columnGap)||0),y:Math.round(parseFloat(style.rowGap)||0),title:Math.round(heading?parseFloat(getComputedStyle(heading).fontSize):18),cell:nominalStep,caption:gap};
  for(const [key,,min,max,mMin,mMax] of fields){
   const {input,output}=sliders[key];
   input.min=mobile.matches?mMin:min;input.max=key==='cell'?Math.max(Number(input.min),Math.min(mobile.matches?mMax:max,maxStep)):(mobile.matches?mMax:max);
   input.value=values[key];output.textContent=(key==='cell'?step*nativeSize:values[key])+' px';
  }
  window.dispatchEvent(new Event('diarylayoutchange'))
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(apply)}
 for(const [key,label] of fields){
  const row=element('label','','tr-diary-tuning-item'),line=element('span','','tr-diary-tuning-line'),output=element('output'),input=element('input');
  input.type='range';input.step='1';input.setAttribute('aria-label',label);
  line.append(element('span',label),output);row.append(line,input);panel.append(row);sliders[key]={input,output};
  input.addEventListener('input',()=>{const state=preferences[profile()]||{};state[key]=Number(input.value);preferences[profile()]=state;storePrefs();apply()})
 }
 const reset=element('button','Reset layout','tr-diary-tuning-reset');reset.type='button';
 reset.addEventListener('click',()=>{delete preferences[profile()];storePrefs();apply()});
 const actions=element('div','','tr-diary-tuning-actions'),setLabel=element('label','','tr-diary-set'),setSelect=element('select');
 setSelect.setAttribute('aria-label','Organism set');
 for(const {id,label} of diaryOrganismSets){const opt=element('option',label);opt.value=id;setSelect.append(opt)}
 setSelect.value=variant;
 setSelect.addEventListener('change',()=>{
  const before=variant;variant=setSelect.value;
  try{localStorage.setItem('tr-diary-organisms',variant)}catch{}
  for(const life of grid.querySelectorAll('tr-diary-life[data-entry]')){
   if(['alphabet','previous'].includes(before)&&['alphabet','previous'].includes(variant)&&![3,5,7,8,9].includes(Number(life.dataset.entry)))continue;
   life.dataset.variant=variant;
  }
  apply();
 });
 setLabel.append(element('span','Organisms'),setSelect);actions.append(reset);panel.append(actions);details.append(panel);
 function select(mode){
  selected=mode;grid.dataset.layout=mode;
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===mode));
  if(design)try{localStorage.setItem('tr-diary-layout',mode)}catch{}
  schedule()
 }
 for(const [id,label] of modes){const b=element('button',label);b.type='button';b.addEventListener('click',()=>select(id));buttons.push([id,b]);controls.append(b)}
 if(design)shell.append(controls,setLabel,details);
 shell.append(grid);
 observer=new ResizeObserver(()=>{if(!shell.isConnected)return;if(breakpoint!==mobile.matches){breakpoint=mobile.matches;schedule()}else if(shell.clientWidth!==shell.lastWidth){shell.lastWidth=shell.clientWidth;schedule()}});
 observer.observe(shell);
 shell.releaseTuning=()=>{cancelAnimationFrame(frame);observer.disconnect();root?.style.removeProperty('--diary-custom-grid')};
 const field=element('div','','tr-diary-field');field.setAttribute('aria-hidden','true');
 for(let i=0;i<6;i++){const life=document.createElement('tr-diary-life');life.dataset.ambient=i;field.append(life)}
 grid.append(field);
 for(const p of posts){
  const a=link('',p,'tr-diary-tile'),meta=element('div','','tr-diary-tile-number');
  const id=element('span',num(p),'tr-diary-id');id.dataset.number=num(p);id.setAttribute('aria-label','Entry '+num(p));meta.append(id,dateLabel(p));
  const color=['#c2c9dc','#c7a6ee','#e1b572','#83c5ed','#e4a4c4','#efc17d','#bda7ed','#9cd1df','#82d9d2'][(Number(p.entryNumber)-1)%9]||'#c5a5ef';a.style.setProperty('--diary-label-color',color);
  const label=element('div','','tr-diary-label');label.append(element('h3',title(p)),meta);a.append(preview(p,variant),label);grid.append(a)
 }
 select(selected);document.fonts?.ready.then(()=>{if(shell.isConnected)schedule()});return shell
}

