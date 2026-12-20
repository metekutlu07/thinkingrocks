import { mountLithicLife } from './engine.js?v=3';
const canvas=document.getElementById('tr-project-life');
if(canvas&&!canvas.dataset.mounted){
  canvas.dataset.mounted='true';
  mountLithicLife(canvas,{speed:8,landscape:true});
}

const about=document.getElementById('about');
const cue=about?.querySelector('.tr-project-scroll');
const heading=about?.querySelector('.tr-project-heading');
if(about&&cue&&heading){
  const sync=()=>{cue.hidden=about.scrollTop>48;};
  about.addEventListener('scroll',sync,{passive:true});sync();
  cue.addEventListener('click',()=>heading.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
}
