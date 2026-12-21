// Entry 004: a schematic replay, not an original timed token trace.
const excerpt="First, I need to make sure they know I'm a digital entity, not made of flesh or bones. Maybe they're confused because they think all things are physical, or they're just curious about how I function.\n\nLooking at their question, they might be a student learning about biology, or someone interested in AI. But since it's a basic question, probably a student or just someone exploring. I should keep it simple but informative.";
const rates=[{label:'CPU',rate:8.14,display:'8.14'},{label:'GPU · Vulkan',rate:39,display:'≈39'}];
// Approximate visual segmentation. Preserve the exact excerpt, including spaces and punctuation.
export const segments=excerpt.match(/\s*[\p{L}\p{N}]+|\s*[^\s\p{L}\p{N}]|\s+$/gu)||[];
export const replayLength=segments.length;
const make=(tag,cls='',text='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
class InferenceExhibit extends HTMLElement{
 connectedCallback(){
  if(this.cleanup)return;
  this.replaceChildren();
  const figure=make('figure','tr-inference-figure'),grid=make('div','tr-inference-grid'),panels=[];
  figure.append(grid);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  for(const item of rates){
   const panel=make('section','tr-inference-panel'),header=make('div','tr-inference-header');
   const name=make('h4','',item.label),speed=make('div','tr-inference-speed');
   speed.append(make('strong','',item.display),make('span','',' tokens/s'));
   header.append(name,speed);
   const area=make('div','tr-inference-text'),layout=make('div','tr-inference-reserve',excerpt),output=make('div','tr-inference-output');
   layout.setAttribute('aria-hidden','true');output.setAttribute('aria-label',excerpt);
   const words=make('span'),cursor=make('span','tr-inference-cursor','▍');cursor.setAttribute('aria-hidden','true');output.append(words,cursor);
   area.append(layout,output);
   const time=make('span','tr-inference-time','0.0 s');
   panel.append(header,area,time);grid.append(panel);
   panels.push({...item,words,cursor,time,count:-1});
  }
  const caption=make('figcaption','','Excerpt from Qwen’s generated reasoning in Entry 001, replayed at reported CPU and Vulkan generation rates. Approximate token segmentation; not an original timing trace. First-token latency is excluded.');
  const control=make('button','tr-inference-control','Replay');control.type='button';
  figure.append(caption,control);this.append(figure);
  const duration=replayLength/Math.min(...rates.map(p=>p.rate))*1000;
  let elapsed=reduced.matches?duration:0,previous=null,frame=0,visible=false,playing=!reduced.matches,finished=reduced.matches;
  const render=()=>{
   for(const p of panels){
    const t=Math.min(elapsed/1000,replayLength/p.rate);
    const count=Math.min(replayLength,Math.floor(t*p.rate+1e-8));
    if(p.count!==count){p.words.textContent=segments.slice(0,count).join('');p.count=count}
    p.cursor.hidden=count===replayLength;
    p.time.textContent=t.toFixed(1)+' s';
   }
   control.textContent=finished?'Replay':playing?'Pause':'Resume';
  };
  const cancel=()=>{if(frame)cancelAnimationFrame(frame);frame=0;previous=null};
  const active=()=>playing&&!finished&&visible&&!document.hidden&&this.isConnected;
  const tick=now=>{
   frame=0;if(!active()){previous=null;return}
   if(previous!==null)elapsed=Math.min(duration,elapsed+Math.max(0,now-previous));previous=now;
   if(elapsed>=duration){finished=true;playing=false;previous=null}
   render();if(active())frame=requestAnimationFrame(tick);
  };
  const schedule=()=>{if(!active()){cancel();return}if(!frame)frame=requestAnimationFrame(tick)};
  const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);schedule()},{threshold:.1});
  io.observe(grid);
  const onMotion=()=>{if(reduced.matches){playing=false;finished=true;elapsed=duration;render();schedule()}};
  control.addEventListener('click',()=>{
   if(finished){elapsed=0;finished=false;playing=true;previous=null}
   else playing=!playing;
   render();schedule();
  });
  document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',onMotion);
  render();this.cleanup=()=>{cancel();io.disconnect();document.removeEventListener('visibilitychange',schedule);reduced.removeEventListener('change',onMotion);this.cleanup=null};
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-inference-exhibit'))customElements.define('tr-inference-exhibit',InferenceExhibit);
export function journalInferenceSpeed(main){main.append(document.createElement('tr-inference-exhibit'))}
