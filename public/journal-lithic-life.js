import {LithicLife,paint,mountLithicLife} from './lithic-life/engine.js?v=3';

const make=(tag,cls='',text='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
const motifs=[
 ['Rosette','rosette',[1,2]],['Diamond','diamond',[3,5]],['Chevron','chevron',[4,2]],
 ['Stairway','stairs',[1,6]],['Lithic Weaving VII','archive',[1,3]]
];
const travelers=[['Glider','glider',3],['Lightweight Spaceship','ship',5],['Pulsar','oscillator',2]];
const rules=[
 ['Birth',false,3,'A dead cell with three living neighbors becomes alive.'],
 ['Survival',true,2,'A living cell with two or three neighbors survives.'],
 ['Underpopulation',true,1,'A living cell with fewer than two neighbors dies.'],
 ['Overpopulation',true,4,'A living cell with more than three neighbors dies.']
];
class LithicExhibit extends HTMLElement{
 connectedCallback(){
  if(this.cleanup)return;
  this.replaceChildren();
  const figs=[], motion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=motion.matches, timer=0,mainAPI=null;
  const hero=make('figure','tr-life-hero'), main=make('canvas');
  main.setAttribute('role','img');main.setAttribute('aria-label','A continuously evolving cellular composition in mineral interference colors');
  const mainWrap=make('div','tr-life-hero-canvas');mainWrap.append(main);hero.append(mainWrap);
  const caption=make('figcaption','','Ulunsuti, a Game of Life. Cellular automata, mineral interference colors and geometries inspired by Cherokee basketry and Indigenous beadwork.');
  const control=make('button','tr-life-pause',paused?'Play animations':'Pause animations');control.type='button';
  caption.append(control);hero.append(caption);this.append(hero);
  const buildGroup=(label,items,geometric)=>{
   const section=make('section','tr-life-group'),grid=make('div','tr-life-grid');
   for(const [name,type,color] of items){
    const figure=make('figure'),canvas=make('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',name+' cellular evolution');
    figure.append(canvas,make('figcaption','',name));grid.append(figure);
    const world=new LithicLife(geometric?40:28,geometric?40:28,{mode:geometric?'weave':'conway',landscape:true,regenerate:false,symmetry:false}).reset({empty:true});
    const reset=()=>{
     world.reset({empty:true});
     if(geometric)world.stamp(type,20,20,type==='archive'?10:10,0,{pin:9,colors:color});
     else world.traveler(type==='glider'?4: type==='ship'?22:14,type==='glider'?4:14,type,0,color);
    };
    reset();paint(canvas,world);
    let age=0;
    figs.push({canvas,tick(){if(++age>= (geometric?54:64)){reset();age=0}else world.step({seed:false});paint(canvas,world)}});
   }
   section.append(grid,make('p','tr-life-group-caption',label));this.append(section);
  };
  buildGroup('Geometric organisms',motifs,true);
  buildGroup('Cellular organisms',travelers,false);
  const section=make('section','tr-life-group'),ruleGrid=make('div','tr-life-rules');
  section.append(make('h4','','Rules of the Game of Life'),ruleGrid);
  for(const [label,alive,count,description] of rules){
   const fig=make('figure'),canvas=make('canvas'),status=make('span','tr-life-rule-stage','Initial state');
   canvas.width=canvas.height=420;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label+': '+description);
   const getWorld=()=>{const w=new LithicLife(7,7,{mode:'conway',landscape:true,regenerate:false}).reset({empty:true});
    if(alive)w.put(3,3,2);const positions=[[3,2],[4,3],[2,3],[3,4]];for(let i=0;i<count;i++)w.put(...positions[i],1);return w};
   let initial=getWorld(), next=getWorld().step({seed:false}), age=0;
   const draw=(w)=>{const ctx=canvas.getContext('2d');ctx.setTransform(3,0,0,3,0,0);ctx.fillStyle='#080808';ctx.fillRect(0,0,140,140);
    for(let i=0;i<49;i++){const x=i%7*20,y=Math.floor(i/7)*20;ctx.strokeStyle='#28242c';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,19,19);
     if(w.cells[i]){ctx.fillStyle=i===24?'#bd9af6':'#cbd5e7';ctx.fillRect(x+1,y+1,18,18)}}
    if(!w.cells[24]){ctx.strokeStyle='#bd9af6';ctx.lineWidth=1.5;ctx.strokeRect(61.75,61.75,16.5,16.5);}
   };
   draw(initial);fig.append(canvas,status,make('figcaption','',label),make('p','tr-life-rule-description',description));ruleGrid.append(fig);
   figs.push({canvas,tick(){age=(age+1)%24;const after=age>=12;status.textContent=after?'Next generation':'Initial state';draw(after?next:initial)}});
  }
  section.append(make('p','tr-life-group-caption','John Conway, Game of Life (1970). B3/S23. Lavender identifies the cell under observation.'));this.append(section);
  const visible=new Set();
  const stop=()=>{if(timer)clearTimeout(timer);timer=0};
  const schedule=()=>{stop();if(paused||document.hidden||!visible.size||!this.isConnected)return;timer=setTimeout(()=>{timer=0;for(const f of visible)f.tick();schedule()},160)};
  const io=new IntersectionObserver(entries=>{for(const e of entries){const f=figs.find(f=>f.canvas===e.target);if(e.isIntersecting)visible.add(f);else visible.delete(f)}schedule()});
  for(const f of figs)io.observe(f.canvas);
  mainAPI=mountLithicLife(main,{speed:8,landscape:true,lab:true});
  const sync=()=>{control.textContent=paused?'Play animations':'Pause animations';if(mainAPI.paused!==paused)mainAPI.toggle();schedule()};
  control.addEventListener('click',()=>{paused=!paused;sync()});
  const motionChange=()=>{paused=motion.matches;sync()};
  document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',motionChange);
  sync();
  this.cleanup=()=>{stop();io.disconnect();mainAPI.dispose();document.removeEventListener('visibilitychange',schedule);motion.removeEventListener('change',motionChange);this.cleanup=null};
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-lithic-exhibit'))customElements.define('tr-lithic-exhibit',LithicExhibit);
export function journalLithicLife(main){main.append(document.createElement('tr-lithic-exhibit'))}
