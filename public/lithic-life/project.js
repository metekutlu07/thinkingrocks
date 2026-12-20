import { mountLithicLife, LithicLife, mineralPalette } from './engine.js?v=3';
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

// Two independent miniature Life populations drift through the desktop margins.
// The canvas is transparent and non-interactive; no per-cell DOM or filters.
const ambient=about?.querySelector('.tr-project-ambient');
const lifeFigure=about?.querySelector('.tr-project-life');
if(ambient&&lifeFigure){
  const desktop=matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ctx=ambient.getContext('2d',{alpha:true});
  const shapes=['rosette','diamond','chevron','stairs'];
  const colors=[[1,2],[3,5],[1,6],[4,2],[1,3]];
  const random=(a,b)=>a+Math.random()*(b-a);
  let timer=0, figures=[], width=0,height=0, tick=0;
  function seed(side,delay=0){
    const world=new LithicLife(28,28,{landscape:true,regenerate:false,symmetry:false,seed:Math.floor(Math.random()*2**31)}).reset({empty:true});
    const type=shapes[Math.floor(random(0,shapes.length))];
    world.stamp(type,14,14,Math.floor(random(4,7)),Math.floor(random(0,4)),{immediate:true,pin:Math.floor(random(7,14)),colors:colors[Math.floor(random(0,colors.length))]});
    const lifetime=Math.floor(random(65,110));
    return {world,side,age:-delay,lifetime,y:random(.15,.83),x:random(.18,.75),phase:random(0,Math.PI*2),speed:random(.12,.28),size:random(4.5,6),direction:Math.random()<.5?-1:1,overlap:Math.random()<.24};
  }
  function resize(){
    const w=ambient.clientWidth,h=ambient.clientHeight;
    if(!w||!h)return false;
    if(w!==width||h!==height){width=w;height=h;ambient.width=w;ambient.height=h;}
    return true;
  }
  function active(){
    return !!ctx&&desktop.matches&&!motion.matches&&!document.hidden&&!about.hidden&&about.getClientRects().length>0&&about.scrollTop>lifeFigure.offsetHeight*.8;
  }
  function stop(){
    if(timer)clearTimeout(timer);timer=0;ambient.classList.remove('is-active');
    if(ctx)ctx.clearRect(0,0,width,height);
  }
  function frame(){
    timer=0;if(!active()||!resize()){stop();return;}
    ambient.classList.add('is-active');ctx.clearRect(0,0,width,height);tick++;
    if(!figures.length)figures=[seed(-1),seed(1,Math.floor(random(3,30)))];
    const column=Math.min(800,width*.9),margin=(width-column)/2;
    for(let i=0;i<figures.length;i++){
      let f=figures[i];f.age++;
      if(f.age<0)continue;
      if(f.age>=f.lifetime||(!f.world.live&&f.age>15)){figures[i]=seed(f.side,Math.floor(random(8,38)));continue;}
      if(f.age>0)f.world.step({seed:false});
      const size=Math.max(2.5,Math.min(f.size,margin/18));
      const drift=Math.sin(f.age*.065+f.phase);
      const inset=f.overlap?margin+14+drift*25:Math.max(size*6,Math.min(margin-size*5,margin*f.x+drift*14));
      const cx=f.side<0?inset:width-inset;
      const cy=Math.max(42,Math.min(height-42,height*f.y+f.direction*f.age*f.speed+Math.sin(f.age*.035+f.phase)*18));
      const fade=Math.min(1,f.age/10,(f.lifetime-f.age)/16);
      const {cells,w,h}=f.world;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const color=cells[y*w+x];if(!color)continue;
        const px=Math.round(cx+(x-14)*size),py=Math.round(cy+(y-14)*size);
        const underText=px>margin-8&&px<width-margin+8;
        ctx.globalAlpha=fade*(underText?.105:.58);
        const rgb=mineralPalette[color];ctx.fillStyle='rgb('+rgb.join(',')+')';
        ctx.fillRect(px,py,Math.ceil(size),Math.ceil(size));
      }
    }
    ctx.globalAlpha=1;
    timer=setTimeout(frame,140);
  }
  function sync(){
    if(active()){if(!timer)frame();}
    else stop();
  }
  about.addEventListener('scroll',sync,{passive:true});
  document.addEventListener('visibilitychange',sync);
  desktop.addEventListener('change',sync);motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(about,{attributes:true,attributeFilter:['hidden','class','style']});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-public-view','class']});
  sync();
}
