// Lithic Breath IV: original composition with Tchin's CC BY white cedar flute samples (Berklee BISA, 2025).
let ctx,master,bus,voices=[],timer,active=false,epoch=0,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,unlocking=false,installed=false;
const sampleBank=new Map();let loadingSamples=null,rootHz=0,phraseIndex=0,lastPhraseEnd=0,lastFluteHz=0;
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
 let hz=0;for(let lag=lo+1;lag<hi;lag++)if(corr[lag]>.72&&corr[lag]>=best*.92&&corr[lag]>=corr[lag-1]&&corr[lag]>=corr[lag+1]){hz=rate/lag;break}
 return {buffer,offset:start/sr,duration:Math.max(.05,(end-start)/sr),peak,hz};
}
function loadSamples(){
 if(loadingSamples)return loadingSamples;
 const tasks=[];for(const kind of ['Short','','Flutter'])for(let i=1;i<=7;i++)tasks.push([i,kind]);
 loadingSamples=(async()=>{let index=0;async function worker(){while(index<tasks.length){const [i,kind]=tasks[index++];try{const url='/assets/cedar-flute/WhiteCedarFlute_Note'+i+(kind?'_'+kind:'')+'.wav';const res=await fetch(url);if(!res.ok)throw Error(res.status);const bytes=await res.arrayBuffer();const buf=await new Promise((ok,fail)=>{ctx.decodeAudioData(bytes,ok,fail)});const sample=analyzeSample(buf);sampleBank.set(i+':'+kind,sample);if(i===1&&sample.hz&&!rootHz)rootHz=sample.hz}catch(err){console.warn('Cedar flute sample unavailable',i,kind,err)}}}await Promise.all([worker(),worker(),worker()]);})();return loadingSamples;
}
function tunedRoot(){if(!rootHz)return 0;let f=rootHz;while(f>110)f/=2;while(f<55)f*=2;return f}
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function gain(v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function pan(x){if(!ctx.createStereoPanner)return gain(1);const p=ctx.createStereoPanner();p.pan.value=x;return p}
function noise(){const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
function voice(freq,type,level,when,duration,attack,release,dest,position=0){const o=ctx.createOscillator(),g=gain(),p=pan(position);o.type=type;o.frequency.value=freq;o.connect(g).connect(p).connect(dest);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(level,when+attack);g.gain.setValueAtTime(level,Math.max(when+attack,when+duration-release));g.gain.linearRampToValueAtTime(0,when+duration);o.start(when);o.stop(when+duration+.03);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();p.disconnect()};return o}
function init(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}ctx=new AC();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(ctx.destination);bus=gain(.65);bus.connect(master);
noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.34);bus.connect(reverb).connect(wet).connect(master);void loadSamples();return true}
// Stable lithic fundamental, slowly changing upper partials, no metrical loop.
function bed(){
 const now=ctx.currentTime;droneGains=[];harmonyIndex=0;
 for(const [ratio,v] of [[1,.030],[2,.024],[3,.014],[4,.007],[6,.004],[8,.003],[9,.002],[12,.002]]){
  const f=(tunedRoot()||55)*ratio;
  const volume=v*.65;
  const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.55,.55));o.frequency.value=f+rand(-.16,.16);o.connect(g).connect(p).connect(bus);
  g.gain.linearRampToValueAtTime(volume,now+rand(4,8));o.start();voices.push(o);droneGains.push({g,v:volume,o,ratio});
  const l=ctx.createOscillator(),lg=gain(volume*.24);l.frequency.value=rand(.018,.055);l.connect(lg).connect(g.gain);l.start();voices.push(l);
 }
 const n=noise(),f=filter('lowpass',820),g=gain(0);n.connect(f).connect(g).connect(bus);g.gain.linearRampToValueAtTime(.007,now+5);n.start();voices.push(n);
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
 const rate=rand(.997,1.003);source.playbackRate.value=rate;const len=Math.min(d,s.duration/rate),attack=Math.min(.025,len*.12),release=Math.min(.32,len*.3);
 const level=Math.min(2.4,.063/Math.max(.012,s.peak))*accent;
 source.connect(g).connect(pos).connect(bus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.setValueAtTime(level,t+Math.max(attack,len-release));g.gain.linearRampToValueAtTime(0,t+len);
 source.start(t,s.offset,len*rate);voices.push(source);source.onended=()=>{voices=voices.filter(v=>v!==source);source.disconnect();g.disconnect();pos.disconnect()};return len;
}
// A composed four-phrase arc: statement, answer, development, return.
// Pitch comes from the actual instrument; no borrowed song or synthetic flute.
const score=[
 [[1,1.35,.20,.82],[3,.65,.08,.72],[4,1.75,.28,1],[3,.95,.18,.83],[2,.75,.12,.68],[1,2.4,0,.79]],
 [[1,1.35,.20,.80],[3,.65,.08,.72],[4,1.55,.14,.95],[5,.8,.10,.86],[4,1.2,.18,.82],[3,2.25,0,.76]],
 [[3,1.15,.22,.78],[4,.65,.09,.75],[5,1.35,.20,.94],[4,.85,.12,.80],[3,1.45,.20,.82],[2,1.9,0,.73]],
 [[1,1.35,.20,.82],[3,.65,.08,.72],[4,1.75,.28,1],[3,.95,.18,.83],[2,.75,.12,.68],[1,3.0,0,.74]]
];
function phrase(now){
 if(!rootHz||![1,2,3,4,5].every(i=>sampleBank.has(i+':'))){phraseAt=now+.65;return}
 const section=phraseIndex++%score.length;
 let t=now+.12;const p=rand(-.10,.10),pace=rand(.96,1.06);
 for(let k=0;k<score[section].length;k++){
  const [i,len,gap,accent]=score[section][k],d=len*pace,last=k===score[section].length-1;
  const kind=len<.8?'Short':(section===2&&k===2?'Flutter':'');
  const sample=sampleBank.get(i+':'+kind)||sampleBank.get(i+':')||sampleBank.get(i+':Short');
  const actual=flute(i,t,d,p,accent*rand(.96,1.04),kind);
  if(last&&actual){
   lastFluteHz=sample?.hz||sampleBank.get(i+':')?.hz||rootHz;
   lastPhraseEnd=t+actual;
   // The final acoustic note passes into a faint, pitched crystalline afterimage.
   const onset=t+Math.max(.05,actual-.65);
   for(const [ratio,amp,duration,side] of [[1,.007,4.2,0],[2,.005,5.6,-.38],[3.002,.0017,6.2,.44],[4.006,.0011,4.7,-.52]]){
    voice(lastFluteHz*ratio,'sine',amp,onset,duration,1.15,duration-1.3,bus,side);
   }
  }
  t+=Math.max(actual,.25)+gap*pace;
 }
 phraseAt=t+(section===3?rand(6,7.5):rand(2.8,3.8));
}
function crystal(now){
 // Independent glints only in the spaces between phrases, tuned to the last flute note.
 if(!lastFluteHz||now<lastPhraseEnd+.4||phraseAt-now<2){crystalAt=now+1;return}
 const f=lastFluteHz*pick([2,3,4]),p=rand(-.65,.65),d=rand(3.2,5);
 voice(f,'sine',.0035,now+.03,d,.8,d-1,bus,p);
 voice(f*2.003,'sine',.0009,now+.10,d*.8,.7,d*.8-.9,bus,-p);
 crystalAt=now+rand(6,10);
}
function pulse(now){
 const t=now+.04;const n=noise(),f=filter('lowpass',180),g=gain(0),p=pan(rand(-.22,.22));n.connect(f).connect(g).connect(p).connect(bus);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.007,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.7);n.start(t);n.stop(t+.8);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();f.disconnect();g.disconnect();p.disconnect()};
 voice((tunedRoot()||55)*1.5,'sine',.004,t,.65,.045,.58,bus);pulseAt=now+rand(24,40)
}
function tick(){if(!active||ctx.state!=='running')return;const now=ctx.currentTime;if(now>=phraseAt)phrase(now);if(now>=crystalAt)crystal(now);if(now>=pulseAt)pulse(now);if(now>=harmonyAt)harmony(now)}
let labPlaying=false,labStart=0;
function wanted(){return labPlaying&&!document.hidden}
function stop(){if(!active)return;active=false;clearInterval(timer);const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.16);const old=voices.slice();voices=[];for(const o of old)try{o.stop()}catch{}}
async function sync(gesture=false){if(!wanted()){stop();return}if(unlocking)return;if(!ctx&&!gesture)return;unlocking=true;try{if(!ctx&&!init())return;if(ctx.state!=='running'){if(!gesture)return;await ctx.resume()}if(!wanted()||ctx.state!=='running'||active)return;active=true;const now=ctx.currentTime;labStart=now;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.85,now,.7);bed();phraseIndex=0;lastPhraseEnd=0;lastFluteHz=0;phraseAt=now+.5;crystalAt=now+12;pulseAt=now+25;harmonyAt=now+18;timer=setInterval(tick,250)}catch(e){stop();console.warn('Lithic Breath audio unavailable',e)}finally{unlocking=false}}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',()=>void sync(true),{capture:true,passive:true});document.addEventListener('touchend',()=>{if(wanted())prepareSoundscape()},{passive:true});document.addEventListener('click',()=>void sync(true));document.addEventListener('keydown',()=>void sync(true));document.addEventListener('public-preferences',()=>void sync(true));document.addEventListener('visibilitychange',()=>void sync());new MutationObserver(()=>void sync()).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>void sync());}
export function prepareSoundscape(){if(localStorage.getItem('tr-sound')!=='on')return;try{if(!ctx&&!init())return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,128,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0);const resume=ctx.resume();Promise.resolve(resume).then(()=>sync()).catch(e=>console.warn('Audio unlock failed',e));}catch(e){console.warn('Audio preparation failed',e)}}
export function startSoundscape(){return sync(true)}
export function opticalResonance(x,strength){if(!active||!lastFluteHz||strength<.4||ctx.currentTime-epoch<5)return;epoch=ctx.currentTime;voice(lastFluteHz*2,'sine',.0025*strength,epoch,3,.8,2,bus,x*2-1)}

export function playLab(){labPlaying=true;return sync(true)}
export function stopLab(){labPlaying=false;if(!ctx)return;stop();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}
export function labStatus(){return {active,ready:active,elapsed:active?ctx.currentTime-labStart:0}}
