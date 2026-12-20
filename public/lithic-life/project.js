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

// Document-anchored, independent Conway fields, one common integer cell lattice.
// Only cell births, deaths and survival can advance the figures. No sprite motion or fades.
const ambient=about?.querySelector('.tr-project-ambient');
const diagrams=about?.querySelector('.tr-project-diagrams');
const credits=about?.querySelector('.tr-project-credits');
if(ambient&&heading){
  const desktop=matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=[[1,2],[3,5],[1,6],[4,2],[1,3]];
  const shapes=['rosette','diamond','chevron','stairs'];
  const randomInt=n=>Math.floor(Math.random()*n);
  let fields=[],visible=new Set(),timer=0,layoutKey='';
  const active=()=>desktop.matches&&!motion.matches&&!document.hidden&&!about.hidden&&about.getClientRects().length>0;
  function paint(f){
    const {world,ctx,size}=f;ctx.clearRect(0,0,f.canvas.width,f.canvas.height);
    for(let i=0;i<world.cells.length;i++){
      const c=world.cells[i];if(!c)continue;
      ctx.fillStyle='rgb('+mineralPalette[c].join(',')+')';
      ctx.fillRect((i%world.w)*size,Math.floor(i/world.w)*size,size,size);
    }
  }
  function introduce(f,initial=false){
    const w=f.world,c=1+randomInt(6);
    // Geometric seeds are released directly into Conway's rules; travelers propagate on their own.
    if(initial&&f.index%3===0)w.stamp(shapes[randomInt(shapes.length)],Math.floor(w.w/2),Math.floor(w.h/2),Math.min(7,Math.floor(w.w/3)),randomInt(4),{immediate:true,colors:colors[randomInt(colors.length)]});
    else if(f.index%3===1||!initial)w.traveler(4,4,'glider',0,c);
    else w.traveler(w.w-4,Math.floor(w.h/2),'ship',0,c);
  }
  function step(f){
    const w=f.world;w.step({seed:false});
    // Open boundaries: cells leave the field rather than teleporting to the opposite edge.
    for(let x=0;x<w.w;x++){w.put(x,0,0);w.put(x,w.h-1,0);}
    for(let y=1;y<w.h-1;y++){w.put(0,y,0);w.put(w.w-1,y,0);}
    if(w.generation%48===0&&w.live<20&&w.liveIn(4,4,3)===0)introduce(f);
    paint(f);
  }
  function schedule(){
    if(timer||!active()||!visible.size)return;
    timer=setTimeout(()=>{timer=0;if(!active())return;visible.forEach(step);schedule();},135);
  }
  function stop(){if(timer)clearTimeout(timer);timer=0;}
  const io=new IntersectionObserver(entries=>{
    for(const entry of entries){const f=fields.find(x=>x.canvas===entry.target);if(!f)continue;if(entry.isIntersecting)visible.add(f);else visible.delete(f);}
    if(visible.size)schedule();else stop();
  },{root:about,threshold:0});
  function layout(){
    if(!active()){stop();return;}
    const width=ambient.clientWidth, column=Math.min(800,width*.9), margin=(width-column)/2;
    const size=Math.max(2,Math.min(7,Math.floor((margin-20)/25)));
    const cols=Math.max(16,Math.min(32,Math.floor((margin-16)/size))),rows=36;
    const top=heading.getBoundingClientRect().top-about.getBoundingClientRect().top+about.scrollTop;
    const end=credits?credits.getBoundingClientRect().bottom-about.getBoundingClientRect().top+about.scrollTop:about.scrollHeight;
    // Continue through all research diagrams and credits; 15% higher spatial density.
    const spacing=Math.round(Math.max(510,about.clientHeight*.72)/1.15);
    const key=[width,size,cols,Math.round(top),Math.round(end),spacing].join(':');
    if(key===layoutKey){schedule();return;}
    layoutKey=key;stop();io.disconnect();visible.clear();ambient.replaceChildren();fields=[];
    // Distribute from the first paragraph to the final credits, with a field near the bottom.
    const start=top+80,last=Math.max(start,end-rows*size-24);
    const count=Math.max(1,Math.round((last-start)/spacing)+1);
    for(let i=0;i<count;i++){
      const y=start+(last-start)*(count===1?0:i/(count-1));
      const c=document.createElement('canvas');c.width=cols*size;c.height=rows*size;
      const room=Math.max(0,margin-c.width),offset=Math.max(0,Math.floor(room*(.25+Math.random()*.5)/size)*size);
      c.style.left=(i%2===0?offset:Math.floor((width-c.width-offset)/size)*size)+'px';
      c.style.top=Math.floor(Math.min(last,y+randomInt(65))/size)*size+'px';
      c.setAttribute('aria-hidden','true');
      const world=new LithicLife(cols,rows,{mode:'conway',landscape:true,regenerate:false,symmetry:false,seed:randomInt(2**30)}).reset({empty:true});
      const f={canvas:c,ctx:c.getContext('2d',{alpha:true}),size,world,index:i};
      if(!f.ctx)continue;introduce(f,true);paint(f);fields.push(f);ambient.append(c);io.observe(c);
    }
  }
  const ro=new ResizeObserver(layout);ro.observe(about);ro.observe(heading);
  if(diagrams)ro.observe(diagrams);
  if(credits)ro.observe(credits);
  for(const article of about.querySelectorAll(':scope > article'))ro.observe(article);
  const sync=()=>{if(active()){layout();schedule();}else stop();};
  desktop.addEventListener('change',sync);motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(about,{attributes:true,attributeFilter:['hidden','class','style']});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-public-view','class']});
  sync();
}
