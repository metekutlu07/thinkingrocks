// Lithic Breath IX: original composition with Tchin's CC BY white cedar flute samples (Berklee BISA, 2025).
let ctx,master,bus,voices=[],timer,active=false,epoch=0,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,unlocking=false,installed=false;
const tracks={},levels={crystal:1,percussion:1,bass:1,pad:1,flute:1,drone:1};let labMode=false,labPlaying=false;
const sampleBank=new Map();let loadingSamples=null,samplesFinished=false,rootHz=0,phraseIndex=0,gridOrigin=0,gridStep=0,nextGrid=0,padAt=0,padIndex=0,echoBus,arranged=false,fluteUntil=0,bedStarted=false;
function analyzeSample(buffer){
 const a=buffer.getChannelData(0),sr=buffer.sampleRate,block=Math.max(1,Math.floor(sr*.01));let peak=0,start=0,end=a.length;
 for(let i=0;i<a.length;i+=block){let sum=0;for(let j=i;j<Math.min(i+block,a.length);j++)sum+=a[j]*a[j];peak=Math.max(peak,Math.sqrt(sum/block))}
 const threshold=peak*.065;let first=-1,last=0;
 for(let i=0;i<a.length;i+=block){let sum=0;for(let j=i;j<Math.min(i+block,a.length);j++)sum+=a[j]*a[j];if(Math.sqrt(sum/block)>threshold){if(first<0)first=i;last=i+block}}
 if(first>=0){start=Math.max(0,first-sr*.055);end=Math.min(a.length,last+sr*.09)}
 // Normalized autocorrelation at the sustained center; detect pitch without retuning the recording.
 const stride=Math.max(1,Math.floor(sr/11025)),rate=sr/stride,n=Math.floor(rate*.075),mid=Math.floor((start+end)/2),x=new Float32Array(n+Math.ceil(rate/100)+2);
 for(let i=0;i<x.length;i++)x[i]=a[Math.min(a.length-1,Math.max(0,mid-Math.floor(n*stride/2)+i*stride))]||0;
 let mean=x.reduce((s,v)=>s+v,0)/x.length;for(let i=0;i<x.length;i++)x[i]-=mean;
 const lo=Math.floor(rate/1500),hi=Math.floor(rate/100),corr=[];let best=0;
 for(let lag=lo;lag<=hi;lag++){let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){ab+=x[i]*x[i+lag];aa+=x[i]*x[i];bb+=x[i+lag]*x[i+lag]}corr[lag]=ab/(Math.sqrt(aa*bb)||1);best=Math.max(best,corr[lag])}
 let hz=0;for(let lag=lo+1;lag<hi;lag++)if(corr[lag]>.72&&corr[lag]>=best*.92&&corr[lag]>=corr[lag-1]&&corr[lag]>=corr[lag+1]){const left=corr[lag-1],center=corr[lag],right=corr[lag+1],den=left-2*center+right;hz=rate/(lag+(Math.abs(den)>1e-8?Math.max(-.5,Math.min(.5,.5*(left-right)/den)):0));break}
 return {buffer,offset:start/sr,duration:Math.max(.05,(end-start)/sr),peak,hz};
}
function loadSamples(){
 if(loadingSamples)return loadingSamples;
 const tasks=[];for(const kind of ['','Short','Flutter'])for(let i=1;i<=5;i++)tasks.push([i,kind]);
 loadingSamples=(async()=>{let index=0;async function worker(){while(index<tasks.length){const [i,kind]=tasks[index++];try{const url='/assets/cedar-flute/WhiteCedarFlute_Note'+i+(kind?'_'+kind:'')+'.wav';const res=await fetch(url);if(!res.ok)throw Error(res.status);const bytes=await res.arrayBuffer();const buf=await new Promise((ok,fail)=>{ctx.decodeAudioData(bytes,ok,fail)});const sample=analyzeSample(buf);sampleBank.set(i+':'+kind,sample);if(i===1&&sample.hz&&(!rootHz||kind===''))rootHz=sample.hz}catch(err){console.warn('Cedar flute sample unavailable',i,kind,err)}}}await Promise.all([worker(),worker(),worker()]);samplesFinished=true;})();return loadingSamples;
}
function tunedRoot(){if(!rootHz)return 0;let f=rootHz;while(f>110)f/=2;while(f<55)f*=2;return f}
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function gain(v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function pan(x){if(!ctx.createStereoPanner)return gain(1);const p=ctx.createStereoPanner();p.pan.value=x;return p}
function noise(){const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
function voice(freq,type,level,when,duration,attack,release,dest,position=0){const o=ctx.createOscillator(),g=gain(),p=pan(position);o.type=type;o.frequency.value=freq;o.connect(g).connect(p).connect(dest);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(level,when+attack);g.gain.setValueAtTime(level,Math.max(when+attack,when+duration-release));g.gain.linearRampToValueAtTime(0,when+duration);o.start(when);o.stop(when+duration+.03);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();p.disconnect()};return o}
function init(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}ctx=new AC();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(ctx.destination);bus=gain(.65);bus.connect(master);for(const name of Object.keys(levels)){tracks[name]=gain(levels[name]);tracks[name].connect(bus)}
noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.24);bus.connect(reverb).connect(wet).connect(master);echoBus=gain(1);echoBus.connect(tracks.crystal);const delay=ctx.createDelay(1.5),feedback=gain(.17),echoLevel=gain(.17),tone=filter('lowpass',3600);delay.delayTime.value=.6;echoBus.connect(delay);delay.connect(tone).connect(feedback).connect(delay);tone.connect(echoLevel).connect(tracks.crystal);void loadSamples();return true}
// Stable lithic fundamental, slowly changing upper partials, no metrical loop.
function bed(){
 const now=ctx.currentTime;droneGains=[];harmonyIndex=0;
 for(const [ratio,v] of [[1,.030],[2,.024],[3,.014],[4,.007],[6,.004],[8,.003],[9,.002],[12,.002]]){
  const f=(tunedRoot()||55)*ratio;
  const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.55,.55));o.frequency.value=f+rand(-.16,.16);o.connect(g).connect(p).connect(tracks.drone);
  g.gain.linearRampToValueAtTime(v*.13,now+rand(3,6));o.start();voices.push(o);droneGains.push({g,v:v*.13,o,ratio});
  const l=ctx.createOscillator(),lg=gain(v*.018);l.frequency.value=rand(.018,.055);l.connect(lg).connect(g.gain);l.start();voices.push(l);
 }
 const n=noise(),f=filter('lowpass',820),g=gain(0);n.connect(f).connect(g).connect(tracks.drone);g.gain.linearRampToValueAtTime(.0017,now+5);n.start();voices.push(n);
}
function harmony(now){
 const patterns=[[1,1,1,.6,1,.15,.25,.5],[1,.8,.55,1,.15,1,.5,.75],[.8,1,.8,.7,.5,.25,1,.9],[1,1,.75,.7,.9,.35,.15,.4]];
 harmonyIndex=(harmonyIndex+1)%patterns.length;const weights=patterns[harmonyIndex];
 droneGains.forEach(({g,v,o,ratio},i)=>{if(rootHz)o.frequency.setTargetAtTime(tunedRoot()*ratio,now,1.8);g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(v*weights[i],now,3.7)});
 harmonyAt=now+rand(17,29)
}
// Use real recorded attacks and breath. No synthetic flute fallback.
function flute(i,t,d,p,accent,kind){
 const s=sampleBank.get(i+':'+kind)||sampleBank.get(i+':')||sampleBank.get(i+':Short');if(!s)return 0;
 const source=ctx.createBufferSource(),g=gain(0),pos=pan(p);source.buffer=s.buffer;
 const rate=rand(.997,1.003);source.playbackRate.value=rate;const len=Math.min(d,s.duration/rate),attack=Math.min(.025,len*.12),release=Math.min(.22,len*.28);
 const level=Math.min(1.9,.052/Math.max(.012,s.peak))*accent;
 source.connect(g).connect(pos).connect(tracks.flute);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.setValueAtTime(level,t+Math.max(attack,len-release));g.gain.linearRampToValueAtTime(0,t+len);
 source.start(t,s.offset,len*rate);voices.push(source);source.onended=()=>{voices=voices.filter(v=>v!==source);source.disconnect();g.disconnect();pos.disconnect()};return len;
}
// Fixed 28-bar score (89.6 s); subsequent cycles repeat the same composed architecture.
const beat=.8,step=.4,barLength=3.2,cycleLength=89.6;
const arrangement=[
 // lead, rhythm, bass, pad: independent foreground choices per bar
 [1,0,0,0],[1,0,0,0],[1,0,0,0],
 [1,.75,0,0],[1,.85,1,0],[.9,.85,1,.65],
 [.18,.45,.65,.85],[.12,.45,.55,.85],[.15,.45,.55,.75],[.85,.7,.8,.65],
 [.18,.45,.65,.8],[.12,.4,.55,.8],[.16,.45,.6,.7],[1,.85,.85,.7],
 [1,.85,1,.8],[.85,.75,.9,.8],[.25,.4,.65,.85],[.15,.4,.55,.8],
 [.2,.45,.55,.7],[.9,.65,.8,.7],[.8,.7,.9,.8],[.65,.45,.65,1],
 [.18,.2,.4,.9],[.12,.2,.3,.85],[.2,.3,.45,.75],[1,.55,.65,.55],
 [.8,.25,.35,.3],[.75,0,0,0]
];
const phrases={
 6:[[1,1.6,.4],[3,.7,.1],[4,1.6,.4],[3,.8,.2],[2,.7,.1],[1,2.1,0]],
 10:[[1,1.6,.4],[3,.7,.1],[4,1.4,.2],[5,.7,.1],[4,1.2,.2],[3,2,0]],
 16:[[4,1.4,.2],[3,.7,.1],[2,1.4,.2],[3,.7,.2],[1,2.5,0]],
 22:[[1,1.6,.4],[3,.7,.1],[4,1.6,.3],[3,.7,.1],[2,.7,.1],[1,2.3,0]]
};
function phrase(t,bar){
 const motif=phrases[bar];if(!motif)return;
 let at=t+.12;
 motif.forEach(([i,len,gap],k)=>{flute(i,at,len,0,k===2?.99:.86,len<.8?'Short':'');at+=len+gap});
 fluteUntil=at;
}
function pitch(i,middle){
 const hz=sampleBank.get(i+':')?.hz||sampleBank.get(i+':Short')?.hz;
 if(!hz||!Number.isFinite(hz))return 0;
 // Preserve the instrument's recorded pitch classes and use a consistent tonic register.
 let root=rootHz;while(root<middle)root*=2;while(root>=middle*2)root/=2;
 let ratio=hz/rootHz;while(ratio<.97)ratio*=2;while(ratio>=1.97)ratio/=2;
 return root*ratio;
}
// Crystal keys: a struck resonator with warm fundamental, slowly beating partials,
// and a brief, velocity-dependent glass attack. No external recordings.
function digitalNote(f,t,amp,p,hold=.9){
 if(!f||amp<=0)return;
 const partials=[[1,.48,1],[1.002,.12,.92],[2,.19,.81],[3.001,.11,.62],[4.006,.065,.43],[5.01,.035,.28],[7.08,.018,.13]];
 for(const [ratio,weight,length] of partials){
  const hz=f*ratio;if(hz>ctx.sampleRate*.43)continue;
  const duration=Math.max(.08,hold*length),o=ctx.createOscillator(),g=gain(0),pos=pan(Math.max(-1,Math.min(1,p+(ratio>1.5?(ratio%2-.5)*.24:0))));
  o.frequency.value=hz;o.connect(g).connect(pos).connect(echoBus);
  const a=Math.min(.016,duration*.15);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*weight,t+a);
  g.gain.exponentialRampToValueAtTime(Math.max(.00001,amp*weight*.44),t+duration*.35);
  g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  o.start(t);o.stop(t+duration+.02);voices.push(o);
  o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();pos.disconnect()};
 }
}
// Mineral percussion: a short friction transient excites several damped
// inharmonic modes. Tactile stone/glass colour rather than white-noise ticks.
function grain(t,p,amp,bright=false){
 const n=noise(),b=filter('bandpass',bright?4900:2100,1.1),g=gain(0),pos=pan(p);
 n.connect(b).connect(g).connect(pos).connect(tracks.percussion);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*.54,t+.003);g.gain.exponentialRampToValueAtTime(.00001,t+(bright?.035:.055));
 n.start(t,rand(0,2));n.stop(t+.065);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();b.disconnect();g.disconnect();pos.disconnect()};
 const base=bright?1830:660;
 for(const [ratio,weight,d] of [[1,.16,.13],[1.47,.085,.085],[2.13,.045,.055],[3.17,.022,.035]]){
  voice(base*ratio,'sine',amp*weight,t,d,.002,d-.004,tracks.percussion,p);
 }
}
function kick(t,base,amp){
 const o=ctx.createOscillator(),g=gain(0);o.frequency.setValueAtTime(base*1.6,t);o.frequency.exponentialRampToValueAtTime(base,t+.12);
 o.connect(g).connect(tracks.percussion);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.38);
 o.start(t);o.stop(t+.4);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect()};
}
function bass(t,degree,amp){
 const f=pitch(degree,65);if(!f)return;
 voice(f,'sine',amp,t,1.45,.07,.5,tracks.bass,0);
 voice(f*2,'sine',amp*.2,t,1.15,.1,.5,tracks.bass,0);
}
// Spectral clouds: gently detuned, band-limited harmonic spectra with
// independent envelopes and stereo motion. The existing voicing is retained.
function pad(t,flutePlaying,amp){
 const degrees=flutePlaying?[1,1]:[1,3,4];
 degrees.forEach((i,j)=>{
  const f=pitch(i,j===0?130:260);if(!f)return;
  const duration=5.6,p=(j-1)*.34;
  const cloud=gain(0),tone=filter('lowpass',720,.65),pos=pan(p);
  cloud.connect(tone).connect(pos).connect(tracks.pad);
  const level=amp*(j===0?.025:.014);
  cloud.gain.setValueAtTime(0,t);cloud.gain.linearRampToValueAtTime(level,t+1.5);
  cloud.gain.setValueAtTime(level*.92,t+3.2);cloud.gain.linearRampToValueAtTime(0,t+duration);
  tone.frequency.setValueAtTime(650,t);tone.frequency.exponentialRampToValueAtTime(2100,t+2.7);tone.frequency.exponentialRampToValueAtTime(850,t+duration);
  const oscillators=[];
  for(const [ratio,weight,cents] of [[1,.45,-4],[1,.39,4],[2,.24,2],[3,.12,-2],[4,.07,5],[5,.025,-5]]){
   const o=ctx.createOscillator(),g=gain(weight);o.frequency.value=f*ratio;o.detune.value=cents;o.connect(g).connect(cloud);
   o.start(t);o.stop(t+duration+.03);voices.push(o);oscillators.push(o);
   o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();if(o===oscillators[oscillators.length-1]){cloud.disconnect();tone.disconnect();pos.disconnect()}};
  }
 });
}
// Four-bar electronic melody. Repeated contour, then a clearly resolved answer.
const score=[
 [[0,1,.95],[3,3,.9],[6,4,.95]],
 [[0,3,1],[3,2,.75],[6,1,1.2]],
 [[0,1,.95],[3,3,.9],[6,4,.95]],
 [[0,5,.9],[3,4,.85],[6,3,1.15]]
];
function sequence(now){
 if(!arranged)return;
 if(nextGrid<now-.2){gridStep=Math.max(gridStep,Math.ceil((now-gridOrigin)/step));nextGrid=gridOrigin+gridStep*step}
 while(nextGrid<now+.22){
  const k=gridStep%8,bar=Math.floor(gridStep/8)%28,t=Math.max(now+.012,nextGrid);
  const [lead,drums,low,atmos]=arrangement[bar];
  if(k===0&&phrases[bar])phrase(t,bar);
  const flutePlaying=t<fluteUntil;
  const item=score[bar%4].find(n=>n[0]===k);
  // Opening melody has a stronger, longer envelope and a quiet octave shadow.
  if(item&&(!flutePlaying||k===0)){
   const f=pitch(item[1],260);
   digitalNote(f,t,.105*lead,k===3?.18:-.18,item[2]);
   if(!flutePlaying&&bar%2===0&&k===0)digitalNote(f*2,t+.012,.023*lead,.3,1.15);
  }
  if(drums){
   if(k===2||k===6)grain(t,k===2?-.25:.25,.11*drums,true);
   if(k===4)grain(t,.12,.08*drums,false);
   if(k===0||(bar%4===3&&k===6))kick(t,pitch(1,65)||tunedRoot(),.084*drums);
  }
  if(low&&(k===0||k===4))bass(t,k===0||flutePlaying?1:bar%4===3?3:1,.056*low);
  if(atmos&&k===0&&bar%2===0)pad(t,flutePlaying,atmos);
  if(!flutePlaying&&lead>.7&&k===7&&[9,13,15,19,25].includes(bar))digitalNote(pitch(4,520),t,.022,.4,.85);
  gridStep++;nextGrid=gridOrigin+gridStep*step;
 }
}
function tick(){
 if(!active||ctx.state!=='running')return;
 const now=ctx.currentTime;
 if(!arranged){
  if(![1,2,3,4,5].every(i=>sampleBank.get(i+':')?.hz))return;
  arranged=true;gridOrigin=now+.08;gridStep=0;nextGrid=gridOrigin;
 }
 // Only a very quiet mineral bed behind the central movement.
 if(!bedStarted&&now>=gridOrigin+16){bedStarted=true;bed();harmonyAt=now+18}
 if(bedStarted&&now>=harmonyAt)harmony(now);
 if(bedStarted){const position=(now-gridOrigin)%cycleLength;tracks.drone.gain.setTargetAtTime(levels.drone*(position>=16&&position<80?1:0),now,.8)}
 sequence(now);
}
function wanted(){return labMode?labPlaying&&!document.hidden:document.body.classList.contains('archive-page')&&!document.hidden&&localStorage.getItem('tr-sound')==='on'}
function stop(){if(!active)return;active=false;clearInterval(timer);const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.16);const old=voices.slice();voices=[];if(labMode){for(const o of old)try{o.stop()}catch{}}else setTimeout(()=>{for(const o of old)try{o.stop()}catch{}},900)}
async function sync(gesture=false){if(!wanted()){stop();return}if(unlocking)return;if(!ctx&&!gesture)return;unlocking=true;try{if(!ctx&&!init())return;if(ctx.state!=='running'){if(!gesture)return;await ctx.resume()}if(!wanted()||ctx.state!=='running'||active)return;active=true;const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.95,now,.3);arranged=false;bedStarted=false;fluteUntil=0;gridStep=0;phraseIndex=0;phraseAt=Infinity;harmonyAt=Infinity;timer=setInterval(tick,85)}catch(e){stop();console.warn('Lithic Breath audio unavailable',e)}finally{unlocking=false}}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',()=>void sync(true),{capture:true,passive:true});document.addEventListener('touchend',()=>{if(wanted())prepareSoundscape()},{passive:true});document.addEventListener('click',()=>void sync(true));document.addEventListener('keydown',()=>void sync(true));document.addEventListener('public-preferences',()=>void sync(true));document.addEventListener('visibilitychange',()=>void sync());new MutationObserver(()=>void sync()).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>void sync());}
export function prepareSoundscape(){if(localStorage.getItem('tr-sound')!=='on')return;try{if(!ctx&&!init())return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,128,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0);const resume=ctx.resume();Promise.resolve(resume).then(()=>sync()).catch(e=>console.warn('Audio unlock failed',e));}catch(e){console.warn('Audio preparation failed',e)}}
export function startSoundscape(){return sync(true)}
export function opticalResonance(x,strength){if(labMode)return;if(!active||!arranged||ctx.currentTime-gridOrigin<12.8||ctx.currentTime<fluteUntil||strength<.55||ctx.currentTime-epoch<8)return;epoch=ctx.currentTime;const f=pitch(1,1040);if(f)voice(f,'sine',.002*strength,epoch,2.5,.55,1.8,tracks.crystal,x*2-1)}

export function setLabMix(name,value){if(!(name in levels))return;levels[name]=Math.max(0,Math.min(2,Number(value)||0));if(tracks[name])tracks[name].gain.setTargetAtTime(levels[name],ctx.currentTime,.035)}
export function playLab(){labMode=true;labPlaying=true;return sync(true)}
export function stopLab(){labPlaying=false;if(!ctx)return;stop();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}
export function labStatus(){return {active,ready:arranged,elapsed:arranged&&active?Math.max(0,ctx.currentTime-gridOrigin):0,loaded:sampleBank.size,failed:samplesFinished&&![1,2,3,4,5].every(i=>sampleBank.get(i+':')?.hz),state:ctx?.state||'idle'}}
