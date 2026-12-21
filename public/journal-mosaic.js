import {element} from './transcript.js?v=messageimages1'
import {createDiaryOrganism,createDiaryAmbient} from './journal-organisms.js?v=3'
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
  const motion=matchMedia('(prefers-reduced-motion: reduce)');let timer,visible=false;
  const sync=()=>{clearInterval(timer);if(visible&&!motion.matches&&!document.hidden)timer=setInterval(()=>organism.tick(),ambient?250:125);else if(motion.matches)organism.reset()};
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});io.observe(this);
  motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  this.cleanup=()=>{clearInterval(timer);io.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);this.replaceChildren();this.cleanup=null}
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
 const grid=element('div','','tr-diary-mosaic');
 const field=element('div','','tr-diary-field');field.setAttribute('aria-hidden','true');
 for(let i=0;i<6;i++){const life=document.createElement('tr-diary-life');life.dataset.ambient=i;field.append(life)}
 grid.append(field);
 for(const p of posts){
  const a=link('',p,'tr-diary-tile'),meta=element('div','','tr-diary-tile-number');
  meta.append(element('span','Entry '+num(p)),dateLabel(p));
  a.append(preview(p),element('h3',title(p)),meta);grid.append(a)
 }
 return grid
}
