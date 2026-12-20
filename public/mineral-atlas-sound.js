import {sharedAudioContext} from '/audio-context.js';
// Mineral Atlas: Lithic Metamorphosis. Artistic audiovisual sonification,
// not a measurement of mineral vibrations. Cedar flute recordings: Tchin,
// engineer Omisha Chaitanya, Berklee Intersectional Soundbox Archive (CC BY).
let waveformAnalyser,waveformData,sampleGate,samplePresent=true,gateMotion=null;
let ctx,master,mix,foundation,noiseBuffer,airBus,voices=[],timer,active=false,stopTimer=0,request=0,wanted=false,droneGains=[];
let scene=null,sceneSince=0,nextBeat=0,currentMode='violet',targetMode='violet',stateBuses=new Set(),lastTexture={brightness:.5,contrast:.5},stepCounts={};
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:.5));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
// Distinct miniature scores, not volume presets. Each has an independent
// metre, pitch vocabulary, articulation, register, and instrumental palette.
const scores={
 red:   {bpm:124,sub:2,scale:[0,0,3,7,0,10,7,3],name:'Iron pulse'},
 orange:{bpm:112,sub:2,scale:[0,2,5,7,9,7,5,2],name:'Wood and breath'},
 yellow:{bpm:148,sub:2,scale:[0,7,12,16,19,12,7,14],name:'Golden lattice'},
 green: {bpm:78,sub:2,scale:[0,2,5,7,9,5],name:'Living mineral'},
 cyan:  {bpm:142,sub:4,scale:[0,7,12,19,14,7,9,16],name:'Crystal computer'},
 blue:  {bpm:54,sub:1,scale:[0,7,10,5],name:'Deep strata'},
 violet:{bpm:94,sub:2,scale:[0,3,7,10,12,7,3,15],name:'Amethyst resonance'},
 pink:  {bpm:70,sub:1,scale:[0,2,4,7,9,7,4,2],name:'Flute light'},
 white: {bpm:58,sub:1,scale:[0,7,12,19],name:'Quartz harmonics'},
 black: {bpm:45,sub:1,scale:[0,0,5,0],name:'Subterranean'}
};
export function classifyAtlasColour(rgb){
 const [r,g,b]=(rgb||[128,80,170]).map(v=>clamp(v/255)),v=Math.max(r,g,b),delta=v-Math.min(r,g,b),sat=v?delta/v:0;
 if(v<.18||v<.29&&sat<.29)return 'black';
 if(sat<.19||delta<.075)return v<.35?'black':'white';
 const h=60*(v===r?((g-b)/delta+6)%6:v===g?(b-r)/delta+2:(r-g)/delta+4);
 if(h>=335||h<15)return h>=335&&v>.52||v>.64&&sat<.55?'pink':'red';
 if(h<45)return 'orange';if(h<76)return 'yellow';if(h<164)return 'green';if(h<204)return 'cyan';if(h<254)return 'blue';if(h<307)return 'violet';return 'pink';
}
export function setAtlasSample(sample){
 if(!sample)return;targetMode=classifyAtlasColour(sample.rgb);
 if(Number.isFinite(sample.brightness))lastTexture.brightness=clamp(sample.brightness);
 if(Number.isFinite(sample.contrast))lastTexture.contrast=clamp(sample.contrast);
}
const sampleBank=new Map();let loadingSamples=null,rootHz=0;
function analyzeSample(buffer,detectPitch=false){
 const a=buffer.getChannelData(0),sr=buffer.sampleRate,block=Math.max(1,Math.floor(sr*.01));let peak=0,start=0,end=a.length;
 for(let i=0;i<a.length;i+=block){let sum=0;for(let j=i;j<Math.min(i+block,a.length);j+=4)sum+=a[j]*a[j];peak=Math.max(peak,Math.sqrt(sum*4/block))}
 const threshold=peak*.065;let first=-1,last=0;
 for(let i=0;i<a.length;i+=block){let sum=0;for(let j=i;j<Math.min(i+block,a.length);j+=4)sum+=a[j]*a[j];if(Math.sqrt(sum*4/block)>threshold){if(first<0)first=i;last=i+block}}
 if(first>=0){start=Math.max(0,first-sr*.055);end=Math.min(a.length,last+sr*.09)}
 if(!detectPitch)return {buffer,offset:start/sr,duration:Math.max(.05,(end-start)/sr),peak,hz:0};
 // Normalized autocorrelation at the sustained center; detect pitch without retuning the recording.
 const stride=Math.max(1,Math.floor(sr/11025)),rate=sr/stride,n=Math.floor(rate*.075),mid=Math.floor((start+end)/2),x=new Float32Array(n+Math.ceil(rate/100)+2);
 for(let i=0;i<x.length;i++)x[i]=a[Math.min(a.length-1,Math.max(0,mid-Math.floor(n*stride/2)+i*stride))]||0;
 let mean=x.reduce((s,v)=>s+v,0)/x.length;for(let i=0;i<x.length;i++)x[i]-=mean;
 const lo=Math.floor(rate/1500),hi=Math.floor(rate/100),corr=[];let best=0;
 for(let lag=lo;lag<=hi;lag++){let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){ab+=x[i]*x[i+lag];aa+=x[i]*x[i];bb+=x[i+lag]*x[i+lag]}corr[lag]=ab/(Math.sqrt(aa*bb)||1);best=Math.max(best,corr[lag])}
 let hz=0;for(let lag=lo+1;lag<hi;lag++)if(corr[lag]>.72&&corr[lag]>=best*.92&&corr[lag]>=corr[lag-1]&&corr[lag]>=corr[lag+1]){hz=rate/lag;break}
 return {buffer,offset:start/sr,duration:Math.max(.05,(end-start)/sr),peak,hz};
}
function loadSamples(){
 if(loadingSamples)return loadingSamples;
 const tasks=[];for(const kind of ['Short','','Flutter'])for(let i=1;i<=7;i++)tasks.push([i,kind]);
 loadingSamples=(async()=>{let index=0;async function worker(){while(index<tasks.length){const [i,kind]=tasks[index++];try{const url='/assets/cedar-flute/WhiteCedarFlute_Note'+i+(kind?'_'+kind:'')+'.wav';const res=await fetch(url);if(!res.ok)throw Error(res.status);const bytes=await res.arrayBuffer();const buf=await new Promise((ok,fail)=>{ctx.decodeAudioData(bytes,ok,fail)});const sample=analyzeSample(buf,i===1&&!rootHz);sampleBank.set(i+':'+kind,sample);if(i===1&&sample.hz&&!rootHz){rootHz=sample.hz;if(active)for(const {o,ratio} of droneGains)o.frequency.setTargetAtTime(tunedRoot()*ratio,ctx.currentTime,.5)}}catch(err){console.warn('Cedar flute sample unavailable',i,kind,err)}}}await Promise.all([worker(),worker()]);if(document.body?.dataset.publicView==='minerals')document.body.dataset.atlasSamples=String(sampleBank.size);})();return loadingSamples;
}
function tunedRoot(){if(!rootHz)return 0;let f=rootHz;while(f>110)f/=2;while(f<55)f*=2;return f}

function gain(v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function pan(x){if(!ctx.createStereoPanner)return gain(1);const p=ctx.createStereoPanner();p.pan.value=x;return p}
function noise(){const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
function track(source,nodes){voices.push(source);source.onended=()=>{voices=voices.filter(v=>v!==source);try{source.disconnect()}catch{}for(const n of nodes)try{n.disconnect()}catch{}}}
function envelope(g,t,d,a,level,release){a=Math.min(a,d*.5);release=Math.min(release,d-a);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+a);g.gain.setValueAtTime(level,Math.max(t+a,t+d-release));g.gain.linearRampToValueAtTime(0,t+d)}
function tone(freq,type,level,t,d,dest,{attack=.015,release=.14,position=0,cutoff=2500,slide=0}={}){
 if(voices.length>100)return;
 const o=ctx.createOscillator(),g=gain(),p=pan(position),f=filter('lowpass',cutoff);o.type=type;o.frequency.value=freq;if(slide){o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(slide,t+Math.min(.18,d*.7))}
 o.connect(f).connect(g).connect(p).connect(dest);envelope(g,t,d,attack,level,release);o.start(t);o.stop(t+d+.03);track(o,[g,p,f]);
}
function strike(t,d,level,hz,dest,type='bandpass',q=1.6){
 if(voices.length>100)return;const n=noise(),f=filter(type,hz,q),g=gain();n.connect(f).connect(g).connect(dest);
 envelope(g,t,d,.005,level,d*.87);n.start(t,rand(0,1.8));n.stop(t+d+.02);track(n,[f,g])
}
function hz(semi){return (tunedRoot()||65.4)*Math.pow(2,semi/12)}
function bell(semi,t,d,dest,amp=.065){const f=hz(semi);tone(f,'sine',amp,t,d,dest,{attack:.006,release:d*.92,position:rand(-.6,.6)});tone(f*2.013,'sine',amp*.20,t,d*.65,dest,{attack:.004,release:d*.58,position:rand(-.65,.65)});}
function kick(t,dest,amp=.22){tone(115,'sine',amp,t,.29,dest,{attack:.006,release:.24,slide:43});}
function pluck(semi,t,d,dest,amp=.095){tone(hz(semi),'triangle',amp,t,d,dest,{attack:.005,release:d*.82,cutoff:2300+lastTexture.brightness*3500,position:rand(-.32,.32)});}
function pad(notes,t,d,dest,amp=.04,type='triangle'){for(const [i,n] of notes.entries())tone(hz(n),type,amp,t,d,dest,{attack:Math.min(.24,d*.18),release:d*.45,cutoff:800+lastTexture.brightness*1300,position:(i-1)*.43});}
function flute(i,t,d,dest,level=1,kind=''){
 const s=sampleBank.get(i+':'+kind)||sampleBank.get(i+':')||sampleBank.get(i+':Short');if(!s)return false;
 const source=ctx.createBufferSource(),g=gain(),pos=pan(rand(-.3,.3));source.buffer=s.buffer;const rate=rand(.997,1.003);source.playbackRate.value=rate;
 const len=Math.min(d,s.duration/rate),amp=Math.min(2.4,.085/Math.max(.012,s.peak))*level;
 source.connect(g).connect(pos).connect(dest);envelope(g,t,len,Math.min(.024,len*.12),amp,Math.min(.19,len*.32));source.start(t,s.offset,len*rate);track(source,[g,pos]);return true
}
function init(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 ctx=sharedAudioContext();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=5;limiter.knee.value=12;limiter.attack.value=.004;limiter.release.value=.16;waveformAnalyser=ctx.createAnalyser();waveformAnalyser.fftSize=256;waveformData=new Uint8Array(256);sampleGate=gain(samplePresent?1:0);master.connect(limiter).connect(sampleGate).connect(waveformAnalyser).connect(ctx.destination);
 mix=gain(.78);mix.connect(master);foundation=gain(.48);foundation.connect(mix);
 noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const ir=ctx.createBuffer(2,ctx.sampleRate*2.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.8)*.28}
 const reverb=ctx.createConvolver();reverb.buffer=ir;airBus=gain(.19);airBus.connect(reverb).connect(master);foundation.connect(airBus);void loadSamples();return true
}
function bed(){
 const t=ctx.currentTime;droneGains=[];
 for(const [ratio,amp] of [[1,.019],[2,.013],[3,.006]]){
 const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.4,.4));o.frequency.value=(tunedRoot()||65.4)*ratio;o.connect(g).connect(p).connect(foundation);g.gain.linearRampToValueAtTime(amp,t+1.6);o.start();track(o,[g,p]);droneGains.push({o,ratio})}
}
// Each mode has a recognizable attack and its own ongoing rhythm. Notes are
// scheduled just before playback; nothing queues an entire old phrase.
function motif(mode,n,t,dest,enter=false){
 const p=scores[mode],step=60/p.bpm/p.sub,k=n%8,semi=p.scale[n%p.scale.length],rich=lastTexture.contrast>.42;
 switch(mode){
 case 'red':
  if(enter||k===0||k===4||k===6)kick(t,dest);
  if(k===2||k===6)strike(t,.13,.09,1600,dest,'bandpass',.8);
  if(k%2===1||rich)strike(t,.045,.045,6700,dest,'highpass');
  if(k%2===0||enter)tone(hz(semi+12),'sawtooth',.105,t,step*1.7,dest,{cutoff:720,release:step*.78});
  break;
 case 'orange':
  if(enter||k===0||k===3||k===6)tone(hz(19+(k%3)*5),'triangle',.13,t,.22,dest,{attack:.006,release:.20,cutoff:1600});
  if(k===2||k===5||rich&&k===7)strike(t,.10,.045,1300,dest,'bandpass',5);
  if(enter||k===0||k===4){if(!flute([1,3,4,2][Math.floor(n/4)%4],t,.63,dest,1,'Short'))pluck(semi+24,t,.4,dest,.06)}
  break;
 case 'yellow':
  bell(semi+24,t,.48,dest,k%3===0?.12:.071);
  if(enter||k%3===0)bell(semi+36,t,.32,dest,.043);
  if(k===0||k===4)strike(t,.08,.035,5600,dest,'highpass');
  break;
 case 'green':
  if(enter||n%3===0){if(!flute([1,3,2,5,4,2][Math.floor(n/3)%6],t,1.20,dest,1.18))pad([12,19,24],t,1.12,dest,.040);}
  if(n%3===1)bell(semi+19,t,.78,dest,.031);
  if(n%6===0)pad([12,17,19],t,2.1,dest,.027);
  break;
 case 'cyan':
  pluck(semi+24,t,step*.92,dest,k%4===0?.14:.093);
  if(k%4===0||enter)tone(hz(semi+12),'triangle',.07,t,step*3.1,dest,{cutoff:1100,release:.13});
  if(k===3||k===7)strike(t,.036,.045,8000,dest,'highpass');
  break;
 case 'blue':
  if(enter||n%4===0)pad([0,7,10,19],t,3.8,dest,.064,'sine');
  if(n%4===2||enter)tone(hz(7),'sine',.085,t,2.1,dest,{attack:.18,release:1.55});
  if(n%4===3)bell(semi+19,t,1.7,dest,.028);
  break;
 case 'violet':
  if(enter||k===0||k===3||k===6){bell(semi+19,t,1.35,dest,.095);tone(hz(semi+31)*1.007,'sine',.024,t,.85,dest,{attack:.04,release:.72})}
  if(k===0||enter)pad([12,15,22],t,2.2,dest,.038);
  if(k===4)flute(4,t,.92,dest,.78,'Flutter');
  if(k===7&&rich)pluck(semi+24,t,.25,dest,.045);
  break;
 case 'pink':
  if(!flute([5,6,7,6,4,5,3,5][k],t,.91,dest,1.22,n%4===3?'Short':''))bell(semi+36,t,.85,dest,.065);
  if(enter||k===0||k===4)pad([19,24,28],t,2.2,dest,.024,'sine');
  break;
 case 'white':
  if(enter||k%2===0){bell(semi+36,t,2.4,dest,.082);bell(semi+48,t,1.55,dest,.025)}
  if(k%4===0)pad([24,31,36],t,3.1,dest,.023,'sine');
  break;
 case 'black':
  if(enter||n%2===0){tone(hz(-5),'sine',.17,t,2.3,dest,{attack:.09,release:1.4});tone(hz(0),'sine',.085,t,2.5,dest,{attack:.12,release:1.9})}
  if(n%4===2||enter)strike(t,.70,.075,95,dest,'lowpass');
  break;
 }
}
function retire(node,now){
 if(!node)return;const g=node.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now)}g.setTargetAtTime(0,now,.095);
 setTimeout(()=>{if(stateBuses.delete(node))try{node.disconnect()}catch{}},650)
}
function changeMode(mode,now){
 retire(scene,now);scene=gain(0);stateBuses.add(scene);scene.connect(mix);scene.connect(airBus);scene.gain.setTargetAtTime(1,now,.075);
 currentMode=mode;sceneSince=now;const p=scores[mode],step=60/p.bpm/p.sub;
 const index=stepCounts[mode]||0;motif(mode,index,now+.025,scene,true);stepCounts[mode]=index+1;nextBeat=now+.025+step;
 if(document.body){document.body.dataset.atlasSonicState=mode;document.body.dataset.atlasSonicTempo=String(p.bpm)}
}
function tick(){
 if(!active||ctx.state!=='running')return;const now=ctx.currentTime;
 // A 140ms residence avoids rapid pixel-boundary chatter, while a new
 // region gets an immediate characteristic musical event.
 if(!scene||targetMode!==currentMode&&now-sceneSince>.14)changeMode(targetMode,now);
 const p=scores[currentMode],step=60/p.bpm/p.sub;if(nextBeat<now-.10)nextBeat=now+.015;
 let count=0;while(nextBeat<now+.065&&count++<3){const i=stepCounts[currentMode]||0;motif(currentMode,i,nextBeat,scene);stepCounts[currentMode]=i+1;nextBeat+=step}
}
function ramp(value,duration){if(!ctx||!master)return;const now=ctx.currentTime,g=master.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{const v=g.value;g.cancelScheduledValues(now);g.setValueAtTime(v,now)}g.linearRampToValueAtTime(value,now+Math.max(.02,duration))}
function stopNow(){clearTimeout(stopTimer);stopTimer=0;clearInterval(timer);active=false;if(master&&ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}const old=voices;voices=[];for(const o of old){try{o.stop()}catch{}try{o.disconnect()}catch{}}for(const n of stateBuses)try{n.disconnect()}catch{}stateBuses.clear();scene=null;droneGains=[];if(ctx?.state==='running')void ctx.suspend().catch(()=>{})}
export function unlockAtlasSound(){try{if(!ctx&&!init())return;if(ctx.state!=='running')void ctx.resume().catch(()=>{})}catch(e){console.warn('Audio activation unavailable',e)}}
export async function startAtlasSound(duration=.9){wanted=true;clearTimeout(stopTimer);stopTimer=0;const id=++request;try{if(!ctx&&!init())return false;if(ctx.state!=='running')await ctx.resume();if(id!==request||!wanted||ctx.state!=='running')return false;if(!active){active=true;stepCounts={};bed();changeMode(targetMode,ctx.currentTime);timer=setInterval(tick,35)}ramp(.82,duration);return true}catch(e){if(id===request){stopNow();console.warn('Mineral Atlas audio unavailable',e)}return false}}
export function fadeAtlasSound(duration=.42){wanted=false;++request;clearTimeout(stopTimer);if(!active){stopNow();return}ramp(0,duration);stopTimer=setTimeout(stopNow,duration*1000+30)}
export function stopAtlasSound(){wanted=false;++request;stopNow()}
export function atlasSoundStatus(){return {active,context:ctx?.state||'uninitialized',samples:sampleBank.size,profile:{mode:currentMode,target:targetMode,bpm:scores[currentMode].bpm,voices:voices.length,...lastTexture}}}


export function setAtlasPresence(inside){
 inside=!!inside;if(inside===samplePresent)return;samplePresent=inside;
 if(!sampleGate||!ctx)return;const now=ctx.currentTime,g=sampleGate.gain,target=inside?1:0;
 const smooth=t=>t*t*(3-2*t);
 let from=inside?0:1;
 if(gateMotion){const m=gateMotion,f=Math.max(0,Math.min(1,(now-m.time)/m.duration))*8,k=Math.min(7,Math.floor(f)),fraction=f-k;
  const progress=smooth(k/8)+(smooth((k+1)/8)-smooth(k/8))*fraction;from=m.from+(m.to-m.from)*progress;}
 if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else g.cancelScheduledValues(now);
 g.setValueAtTime(from,now);const duration=inside?1.05:.95;gateMotion={from,to:target,time:now,duration};
 for(let i=1;i<=8;i++){const t=i/8;g.linearRampToValueAtTime(from+(target-from)*smooth(t),now+duration*t)}
}
export function atlasWaveform(){if(!active||!waveformAnalyser)return null;waveformAnalyser.getByteTimeDomainData(waveformData);return waveformData}
