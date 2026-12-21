// Entry 005. The timeline is a schematic, not a reconstruction of individual traces.
const el=(tag,cls='',str='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
const palette=['#d8d5e0','#c8a9f3','#86c9ce','#a7b3ed'];
const duration=12;
const tracks=[
 {name:'Whisper',sub:'Transcription · 1.50 s',blocks:[[0,1.5,'Speech → text']]},
 {name:'Qwen',sub:'First sentence · 2.28 s',blocks:[[1.5,2.28,'Sentence 1'],[3.78,1.7,'Sentence 2'],[5.48,2.05,'Sentence 3']]},
 {name:'Kokoro',sub:'First audio · 1.73 s',blocks:[[3.78,1.73,'Audio 1'],[5.51,1.65,'Audio 2'],[7.53,1.65,'Audio 3']]},
 {name:'Ulu',sub:'Speech + movement',blocks:[[5.78,1.8,'Speech 1'],[7.58,1.8,'Speech 2'],[9.38,1.8,'Speech 3']]}
];
const figures=[
 {name:'Before adaptive buffering',gap:.95,start:5.02,n:7},
 {name:'Final build',gap:.01,start:5.78,n:7}
];
class VoiceStudies extends HTMLElement{
 connectedCallback(){
  if(this.cleanup)return;
  this.replaceChildren();
  const figure=el('figure','tr-voice-figure');
  const chart=el('div','tr-voice-timeline');
  chart.append(el('div','tr-voice-kicker','Time after end of user speech'));
  const axis=el('div','tr-voice-axis');
  for(let i=0;i<=12;i+=2){const label=el('span','',i+' s');label.style.left=(i/duration*100)+'%';axis.append(label)}
  chart.append(axis);
  const surface=el('div','tr-voice-surface'),blocks=[];
  tracks.forEach((track,i)=>{
   const row=el('div','tr-voice-row'),label=el('div','tr-voice-label');
   label.append(el('strong','',track.name),el('span','',track.sub));row.append(label);
   const lane=el('div','tr-voice-lane');
   for(const [start,len,name] of track.blocks){
    const block=el('div','tr-voice-block');block.style.left=(100*start/duration)+'%';block.style.width=(100*len/duration)+'%';block.style.setProperty('--tone',palette[i]);block.title=name;
    const fill=el('div','tr-voice-fill');block.append(fill);lane.append(block);blocks.push({start,len,fill});
   }
   row.append(lane);surface.append(row);
  });
  const cursor=el('div','tr-voice-cursor');surface.append(cursor);chart.append(surface);
  const clock=el('span','tr-voice-clock','0.0 s'),button=el('button','tr-voice-button','Pause');button.type='button';
  const foot=el('div','tr-voice-foot');foot.append(clock,button);chart.append(foot);
  figure.append(chart,el('figcaption','','Anatomy of a conversation. Schematic based on observed startup stages; sentence durations and continuing overlaps are illustrative.'));
  this.append(figure);
  const comparison=el('figure','tr-voice-figure tr-voice-comparison');
  comparison.append(el('h4','','Continuity of speech'));
  const comparables=[];
  for(const f of figures){
   const section=el('section','tr-voice-case'),heading=el('div','tr-voice-case-head');heading.append(el('span','',f.name),el('strong','',f.gap.toFixed(2)+' s'));section.append(heading);
   const bar=el('div','tr-voice-gap-bar'),gap=el('div','tr-voice-gap');
   gap.style.width=(f.gap/1*100)+'%';bar.append(gap);section.append(bar);
   section.append(el('div','tr-voice-case-meta','Mean time to first speech: '+f.start.toFixed(2)+' s · '+f.n+' observations'));
   comparison.append(section);comparables.push({gap,seconds:f.gap});
  }
  comparison.append(el('figcaption','','Mean longest playback interruption per response, before adaptive buffering and in the final build. Bars share a one-second scale. The startup delay increased by 0.76 s. Source: local experiment report, 17 December 2026.'));
  this.append(comparison);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed=motion.matches?duration:0,playing=!motion.matches,visible=false,raf=0,previous=null;
  const render=()=>{
   for(const b of blocks)b.fill.style.width=(Math.max(0,Math.min(1,(elapsed-b.start)/b.len))*100)+'%';
   cursor.style.setProperty('--progress',elapsed/duration);clock.textContent=elapsed.toFixed(1)+' s';
   button.textContent=elapsed>=duration?'Replay':playing?'Pause':'Resume';
  };
  const cancel=()=>{if(raf)cancelAnimationFrame(raf);raf=0;previous=null};
  const tick=t=>{raf=0;if(!playing||!visible||document.hidden){previous=null;return}if(previous!==null)elapsed=Math.min(duration,elapsed+(t-previous)/1000);previous=t;if(elapsed>=duration)playing=false;render();if(playing)raf=requestAnimationFrame(tick)};
  const schedule=()=>{if(!playing||!visible||document.hidden){cancel();return}if(!raf)raf=requestAnimationFrame(tick)};
  const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);schedule()},{threshold:.1});io.observe(chart);
  const change=()=>{if(motion.matches){elapsed=duration;playing=false;render();schedule()}};
  button.addEventListener('click',()=>{if(elapsed>=duration){elapsed=0;playing=true;previous=null}else playing=!playing;render();schedule()});
  document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',change);
  this.cleanup=()=>{cancel();io.disconnect();document.removeEventListener('visibilitychange',schedule);motion.removeEventListener('change',change);this.cleanup=null};render();
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-voice-studies'))customElements.define('tr-voice-studies',VoiceStudies);
export function journalVoiceStudies(main){main.append(document.createElement('tr-voice-studies'))}
