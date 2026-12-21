// Entry 005. Browser timings transcribed from two author-provided screenshots, 21 December 2026.
const el=(tag,cls='',str='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
const palette=['#d8d5e0','#c8a9f3','#86c9ce','#a7b3ed'];
const sec=n=>n.toFixed(2)+' s';
const round=n=>Math.round(n*100)/100;
const observations=[
 {question:'Where is your body?',chars:160,stt:2.27,firstText:2.23,text:2.71,request:2.71,firstAudio:3.45,ready:5.13,speaking:3.54,finished:13.37},
 {question:'Hello, who are you?',chars:107,stt:2.27,firstText:1.89,text:1.97,request:1.97,firstAudio:3.00,ready:4.09,speaking:3.10,finished:11.40}
];
const observationsLocal=[
 {name:'Before adaptive buffering',gap:.95,start:5.02,n:7},
 {name:'Final build',gap:.01,start:5.78,n:7}
];
function studioData(t){
 const at=k=>round(t.stt+t[k]),end=at('finished'),speech=at('speaking');
 return {
  duration:end,scale:16,origin:t.stt,axisTitle:'Seconds relative to Send · transcription before 0 s',
  ticks:[0,4,8,12].map(x=>[t.stt+x,x+' s']),
  trackData:[
   {name:'Transcription',sub:'Qwen ASR · '+sec(t.stt),blocks:[[0,t.stt,'Transcription after recording stops']]},
   {name:'Text generation',sub:'Qwen · '+sec(t.text),blocks:[[t.stt,t.text,'Request to completed reply']],markers:[[at('firstText'),'First text']]},
   {name:'Voice synthesis',sub:'Qwen TTS · '+sec(round(t.ready-t.request)),blocks:[[at('request'),round(t.ready-t.request),'Voice request to all audio ready']],markers:[[at('firstAudio'),'First audio']]},
   {name:'Playback',sub:'Ethan · '+sec(round(t.finished-t.speaking)),blocks:[[speech,round(t.finished-t.speaking),'Speech playback']]}
  ],
  summary:[['Send to first speech',sec(t.speaking)]],
  details:'After Send: first text '+sec(t.firstText)+' · first audio '+sec(t.firstAudio)+' · all audio ready '+sec(t.ready)+'.'
 };
}
function renderTimeline(owner,{duration,scale,origin=0,axisTitle,ticks,trackData,summary,details}){
 const chart=el('div','tr-voice-timeline');
 chart.classList.add('tr-voice-relative');
 chart.append(el('div','tr-voice-kicker',axisTitle));
 const axis=el('div','tr-voice-axis');
 for(const [at,labelText] of ticks){const label=el('span','',labelText);label.style.left=(at/scale*100)+'%';axis.append(label)}
 chart.append(axis);
 const surface=el('div','tr-voice-surface'),blocks=[],markers=[];
 for(const [at] of ticks){const line=el('div','tr-voice-gridline'+(at===origin?' tr-voice-origin':''));line.style.setProperty('--pos',at/scale);surface.append(line)}
 trackData.forEach((track,i)=>{
  const row=el('div','tr-voice-row'),label=el('div','tr-voice-label');
  label.append(el('strong','',track.name),el('span','',track.sub));row.append(label);
  const lane=el('div','tr-voice-lane');
  for(const [start,len,name] of track.blocks){
   const block=el('div','tr-voice-block');block.style.left=(100*start/scale)+'%';block.style.width=(100*len/scale)+'%';block.style.setProperty('--tone',palette[i]);block.title=name;
   const fill=el('div','tr-voice-fill');block.append(fill);lane.append(block);blocks.push({start,len,fill});
  }
  for(const [at,name] of track.markers||[]){
   const marker=el('span','tr-voice-marker');marker.style.left=(100*at/scale)+'%';marker.title=name+' · '+sec(round(at-origin));marker.setAttribute('aria-label',marker.title);lane.append(marker);markers.push({at,marker});
  }
  row.append(lane);surface.append(row);
 });
 const cursor=el('div','tr-voice-cursor');surface.append(cursor);chart.append(surface);
 const clock=el('span','tr-voice-clock',''),button=el('button','tr-voice-button','Pause');button.type='button';
 const foot=el('div','tr-voice-foot');foot.append(clock,button);chart.append(foot);
 if(summary){const totals=el('div','tr-voice-totals');for(const [label,value] of summary){const item=el('div');item.append(el('span','',label),el('strong','',value));totals.append(item)}chart.append(totals)}
 if(details)chart.append(el('div','tr-voice-detail',details));
 owner.append(chart);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let elapsed=motion.matches?duration:0,playing=!motion.matches,visible=false,raf=0,previous=null;
 const render=()=>{
  for(const b of blocks)b.fill.style.width=(Math.max(0,Math.min(1,(elapsed-b.start)/b.len))*100)+'%';
  for(const m of markers)m.marker.classList.toggle('reached',elapsed>=m.at);
  cursor.style.setProperty('--progress',elapsed/scale);clock.textContent=(elapsed<origin?'−':'')+Math.abs(elapsed-origin).toFixed(2)+' s';
  button.textContent=elapsed>=duration?'Replay':playing?'Pause':'Resume';
 };
 const cancel=()=>{if(raf)cancelAnimationFrame(raf);raf=0;previous=null};
 const tick=t=>{raf=0;if(!playing||!visible||document.hidden){previous=null;return}if(previous!==null)elapsed=Math.min(duration,elapsed+(t-previous)/1000);previous=t;if(elapsed>=duration)playing=false;render();if(playing)raf=requestAnimationFrame(tick)};
 const schedule=()=>{if(!playing||!visible||document.hidden){cancel();return}if(!raf)raf=requestAnimationFrame(tick)};
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);schedule()},{threshold:.1});io.observe(chart);
 const change=()=>{if(motion.matches){elapsed=duration;playing=false;render();schedule()}};
 button.addEventListener('click',()=>{if(elapsed>=duration){elapsed=0;playing=true;previous=null}else playing=!playing;render();schedule()});
 document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',change);
 render();return ()=>{cancel();io.disconnect();document.removeEventListener('visibilitychange',schedule);motion.removeEventListener('change',change);chart.remove()};
}
function renderArchitecture(owner){
 const figure=el('figure','tr-voice-figure tr-voice-architecture');
 figure.append(el('h4','tr-voice-title','Anatomy of a conversation'));
 const stages=[
  ['Speech recognition','Whisper','Qwen ASR',palette[0]],
  ['Language generation','Qwen (local)','Qwen (cloud)',palette[1]],
  ['Voice synthesis','Kokoro','Qwen TTS',palette[2]],
  ['Speech and facial animation','Ulu · queued audio','Ulu · PCM streaming',palette[3]]
 ];
 const head=el('div','tr-voice-flow-head');head.append(el('span','','Local prototype'),el('span','','Ulu Studio'));
 const flow=el('ol','tr-voice-flow');
 stages.forEach(([label,local,studio,tone],i)=>{
  const item=el('li','tr-voice-flow-item');
  item.style.setProperty('--tone',tone);
  if(i){const arrows=el('div','tr-voice-flow-arrows');arrows.setAttribute('aria-hidden','true');arrows.append(el('span','','↓'),el('span','','↓'));item.append(arrows)}
  item.append(el('strong','tr-voice-flow-label',label));
  const tools=el('div','tr-voice-flow-tools');
  tools.append(el('div','tr-voice-flow-box',local),el('div','tr-voice-flow-box',studio));
  item.append(tools);flow.append(item);
 });
 figure.append(head,flow,el('figcaption','','Speech-processing architecture of the local prototype and Ulu Studio. The arrows indicate the sequence of operations; the timing studies below show their overlap.'));
 owner.append(figure);
}
class VoiceStudies extends HTMLElement{
 connectedCallback(){
  if(this.cleanup)return;
  this.replaceChildren();
  renderArchitecture(this);
  const current=el('figure','tr-voice-figure');
  current.append(el('h4','tr-voice-title','Ulu Studio · 21 December 2026'));
  const controls=el('div','tr-voice-tests'),body=el('div'),choices=[];
  observations.forEach((t,index)=>{
   const b=el('button','tr-voice-button',t.question);b.type='button';b.addEventListener('click',()=>select(index));controls.append(b);choices.push(b);
  });
  const meta=el('div','tr-voice-test-meta');
  current.append(controls,meta,body,el('figcaption','','Two voice exchanges in Chat mode, mobile browser over 5G. One TTS request per reply. Zero marks submission of the text question. Transcription is shown before zero; the unmeasured review interval is omitted. Timings are browser observations, not server-only execution times.'));
  this.append(current);
  let stopCurrent;
  function select(index){
   stopCurrent?.();choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   const t=observations[index];meta.textContent=t.chars+' characters · 1 speech synthesis request';stopCurrent=renderTimeline(body,studioData(t));
  }
  select(0);
  const historical=el('figure','tr-voice-figure');
  historical.append(el('h4','tr-voice-title','Local prototype · 17 December 2026'));
  this.append(historical);
  const stopHistorical=renderTimeline(historical,{
   duration:5.78,scale:6,origin:1.5,axisTitle:'Seconds relative to text submission · transcription before 0 s',
   ticks:[0,2,4].map(x=>[1.5+x,x+' s']),
   trackData:[
   {name:'Transcription',sub:'Whisper · 1.50 s',blocks:[[0,1.5,'Mean transcription']]},
   {name:'Text generation',sub:'Qwen · 2.28 s',blocks:[[1.5,2.28,'Mean time to first sentence']]},
   {name:'Voice synthesis',sub:'Kokoro · 1.73 s',blocks:[[3.78,1.73,'Mean time to first audio']]},
   {name:'Playback',sub:'First speech · ≈4.28 s',blocks:[],markers:[[5.78,'Mean first speech']]}
   ],
   summary:[['Text submission to first speech','≈4.28 s']],
   details:'Estimated from the mean startup time (5.78 s) minus mean transcription (1.50 s).'
  });
  historical.append(el('figcaption','','Local Qwen3-VL-4B-Instruct with llama.cpp / llama-server, GPU acceleration via Vulkan and MoltenVK. Sentence-by-sentence synthesis; aggregate startup measurements. Source: local experiment report, 17 December 2026.'));
  const comparison=el('figure','tr-voice-figure tr-voice-comparison');
  comparison.append(el('h4','','Local prototype: continuity of speech'));
  for(const f of observationsLocal){
   const section=el('section','tr-voice-case'),heading=el('div','tr-voice-case-head');heading.append(el('span','',f.name),el('strong','',sec(f.gap)));section.append(heading);
   const bar=el('div','tr-voice-gap-bar'),gap=el('div','tr-voice-gap');gap.style.width=(f.gap*100)+'%';bar.append(gap);section.append(bar);
   section.append(el('div','tr-voice-case-meta','Mean first speech incl. transcription: '+sec(f.start)+' · '+f.n+' observations'));comparison.append(section);
  }
  comparison.append(el('figcaption','','Mean longest playback interruption per response, before adaptive buffering and in the final build. Bars share a one-second scale. Source: local experiment report, 17 December 2026.'));
  this.append(comparison);
  this.cleanup=()=>{stopCurrent?.();stopHistorical();this.cleanup=null};
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-voice-studies'))customElements.define('tr-voice-studies',VoiceStudies);
export function journalVoiceStudies(main){main.append(document.createElement('tr-voice-studies'))}
