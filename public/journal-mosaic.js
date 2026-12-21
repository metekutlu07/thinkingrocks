import {element} from './transcript.js?v=messageimages1'
import {LithicLife,paint} from './lithic-life/engine.js?v=3'
const num=p=>String(p.entryNumber||0).padStart(3,'0')
const title=p=>p.title.replace(/^Entry \d+\s*[·:–-]\s*/i,'')
export const diaryURL=p=>'/appalachian-diaries'+(p?'?entry='+num(p):'')
function link(label,p,cls){const a=element('a',label,cls);a.href=diaryURL(p);a.dataset.diaryRoute='';return a}
export function diaryReturn(){return link('‹ Appalachian Diaries',null,'tr-diary-return')}
export function diaryNavigation(posts,p){const nav=element('nav','','tr-diary-nav');nav.setAttribute('aria-label','Diary entries');const i=posts.indexOf(p);nav.append(posts[i+1]?link('‹ Entry '+num(posts[i+1]),posts[i+1]):element('span'),link('All entries',null),posts[i-1]?link('Entry '+num(posts[i-1])+' ›',posts[i-1]):element('span'));return nav}
class DiaryLife extends HTMLElement{
 connectedCallback(){if(this.cleanup)return;const canvas=element('canvas');this.append(canvas);const world=new LithicLife(54,36,{mode:'weave',landscape:true,regenerate:true,symmetry:true}).reset();paint(canvas,world);let timer;const motion=matchMedia('(prefers-reduced-motion: reduce)');const io=new IntersectionObserver(([entry])=>{clearInterval(timer);if(entry.isIntersecting&&!motion.matches)timer=setInterval(()=>{if(!document.hidden){world.step();paint(canvas,world)}},170)});io.observe(this);this.cleanup=()=>{clearInterval(timer);io.disconnect();this.replaceChildren();this.cleanup=null}}
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-diary-life'))customElements.define('tr-diary-life',DiaryLife)
function preview(post){
 const wrap=element('div','','tr-diary-thumb');wrap.setAttribute('aria-hidden','true');
 const image=src=>{const img=element('img');img.src=src;img.alt='';img.loading='lazy';img.decoding='async';wrap.append(img)};
 const terminal=(q,a)=>{const box=element('div','','tr-diary-terminal-preview');box.append(element('div',q),element('div',a,'tr-diary-answer'));wrap.append(box)};
 const bands=(labels,cls)=>{const box=element('div','','tr-diary-mini '+cls);labels.forEach((s,i)=>{const b=element('div',s);box.append(b)});wrap.append(box)}
 switch(Number(post.entryNumber)){
 case 1:terminal('>>> Mete: What is your body made of?','I don’t have a physical body.');break;
 case 2:image('/assets/ulu-studies/47-thumb.webp');break;
 case 3:wrap.append(document.createElement('tr-diary-life'));break;
 case 4:{const b=element('div','','tr-diary-speed-preview');b.append(element('span','8.14'),element('span','→'),element('strong','≈39'),element('small','tokens/s'));wrap.append(b);break}
 case 5:bands(['Transcription','Text generation','Voice synthesis','Playback'],'tr-diary-mini-timing');break;
 case 6:terminal('>>> Mete: Could you be a thinking rock?','You’re stardust that learned to wonder; I’m sand that learned to answer.');break;
 case 7:bands(['CHIP','DATA','PIXEL','MYTH'],'tr-diary-mini-bodies');break;
 case 8:bands(['Constitutive','Working','Experiential','Editorial'],'tr-diary-mini-memory');break;
 case 9:image('/assets/diaries/entry009/chip.jpeg');break;
 default:wrap.append(element('span',title(post),'tr-diary-fallback'));
 }return wrap
}
export function diaryMosaic(posts){const grid=element('div','','tr-diary-mosaic');for(const p of posts){const a=link('',p,'tr-diary-tile');a.append(preview(p),element('div','Entry '+num(p),'tr-diary-tile-number'),element('h3',title(p)));grid.append(a)}return grid}
