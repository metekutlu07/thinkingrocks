import {element} from './transcript.js?v=messageimages1'
import {createDiaryOrganism,createDiaryAmbient} from './journal-organisms.js?v=5'
const num=p=>String(p.entryNumber||0).padStart(3,'0')
const title=p=>p.title.replace(/^Entry \d+\s*[·:–-]\s*/i,'')
export const diaryURL=p=>'/appalachian-diaries'+(p?'?entry='+num(p):'')
function link(label,p,cls){const a=element('a',label,cls);a.href=diaryURL(p);a.dataset.diaryRoute='';return a}
export function diaryReturn(){return link('‹ Appalachian Diaries',null,'tr-diary-return')}
export function diaryNavigation(posts,p){const nav=element('nav','','tr-diary-nav');nav.setAttribute('aria-label','Diary entries');const i=posts.indexOf(p);nav.append(posts[i+1]?link('‹ Entry '+num(posts[i+1]),posts[i+1]):element('span'),link('All entries',null),posts[i-1]?link('Entry '+num(posts[i-1])+' ›',posts[i-1]):element('span'));return nav}
class DiaryLife extends HTMLElement{
 connectedCallback(){
  if(this.cleanup)return;
  const canvas=element('canvas');this.append(canvas);
  const number=Number(this.dataset.entry)||1,ambient=this.hasAttribute('data-ambient'),organism=ambient?createDiaryAmbient(Number(this.dataset.ambient),canvas):createDiaryOrganism(number,canvas);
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
  const cadence=ambient?360+Number(this.dataset.ambient)*37:132+(number%7)*7;
  const sync=()=>{clearInterval(timer);if(visible&&!motion.matches&&!document.hidden)timer=setInterval(()=>organism.tick(),cadence);else if(motion.matches)organism.reset()};
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});io.observe(this);
  motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('diarylayoutchange',snap);
  this.cleanup=()=>{clearInterval(timer);cancelAnimationFrame(raf);resize.disconnect();io.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('diarylayoutchange',snap);this.replaceChildren();this.cleanup=null}
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-diary-life'))customElements.define('tr-diary-life',DiaryLife)
function preview(post){
 const wrap=element('div','','tr-diary-thumb');wrap.setAttribute('aria-hidden','true');
 const organism=document.createElement('tr-diary-life');organism.dataset.entry=Number(post.entryNumber)||1;
 wrap.append(organism);return wrap
}
function dateLabel(post){
 const date=new Date(post.date+'T00:00:00Z'),time=element('time');
 time.dateTime=post.date||'';
 time.textContent=Number.isNaN(date.getTime())?(post.date||''):new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);
 return time
}
export function diaryMosaic(posts){
 const shell=element('div','','tr-diary-layout');
 const grid=element('div','','tr-diary-mosaic');
 const modes=[['original','Original'],['editorial','Editorial'],['arcade','Arcade']];
 const controls=element('div','','tr-diary-layout-switch');controls.setAttribute('role','group');controls.setAttribute('aria-label','Diary layout');
 let selected='editorial';try{const saved=localStorage.getItem('tr-diary-layout');if(modes.some(([id])=>id===saved))selected=saved}catch{}
 const buttons=[];
 function select(mode){grid.dataset.layout=mode;for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===mode));for(const label of grid.querySelectorAll('.tr-diary-id'))label.textContent=(mode==='original'?'Entry ':'')+label.dataset.number;try{localStorage.setItem('tr-diary-layout',mode)}catch{};window.dispatchEvent(new Event('diarylayoutchange'))}
 for(const [id,label] of modes){const b=element('button',label);b.type='button';b.addEventListener('click',()=>select(id));buttons.push([id,b]);controls.append(b)}
 shell.append(controls,grid);
 const field=element('div','','tr-diary-field');field.setAttribute('aria-hidden','true');
 for(let i=0;i<6;i++){const life=document.createElement('tr-diary-life');life.dataset.ambient=i;field.append(life)}
 grid.append(field);
 for(const p of posts){
  const a=link('',p,'tr-diary-tile'),meta=element('div','','tr-diary-tile-number');
  const id=element('span',num(p),'tr-diary-id');id.dataset.number=num(p);id.setAttribute('aria-label','Entry '+num(p));meta.append(id,dateLabel(p));
  const color=['#c2c9dc','#c7a6ee','#e1b572','#83c5ed','#e4a4c4','#efc17d','#bda7ed','#9cd1df','#82d9d2'][(Number(p.entryNumber)-1)%9]||'#c5a5ef';a.style.setProperty('--diary-label-color',color);
  a.append(preview(p),element('h3',title(p)),meta);grid.append(a)
 }
 select(selected);return shell
}
