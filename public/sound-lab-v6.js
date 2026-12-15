// Lithic Breath VI: original composition with Tchin's CC BY white cedar flute samples (Berklee BISA, 2025).
let ctx,master,bus,voices=[],timer,active=false,epoch=0,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,unlocking=false,installed=false;
const sampleBank=new Map();let loadingSamples=null,rootHz=0,phraseIndex=0,gridOrigin=0,gridStep=0,nextGrid=0,padAt=0,padIndex=0,echoBus;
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
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.29);bus.connect(reverb).connect(wet).connect(master);echoBus=gain(1);echoBus.connect(bus);const delay=ctx.createDelay(1.5),feedback=gain(.23),echoLevel=gain(.24),tone=filter('lowpass',3600);delay.delayTime.value=.585;echoBus.connect(delay);delay.connect(tone).connect(feedback).connect(delay);tone.connect(echoLevel).connect(bus);void loadSamples();return true}
// Stable lithic fundamental, slowly changing upper partials, no metrical loop.
function bed(){
 const now=ctx.currentTime;droneGains=[];harmonyIndex=0;
 for(const [ratio,v] of [[1,.030],[2,.024],[3,.014],[4,.007],[6,.004],[8,.003],[9,.002],[12,.002]]){
  const f=(tunedRoot()||55)*ratio;
  const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.55,.55));o.frequency.value=f+rand(-.16,.16);o.connect(g).connect(p).connect(bus);
  g.gain.linearRampToValueAtTime(v*.48,now+rand(2,5));o.start();voices.push(o);droneGains.push({g,v:v*.48,o,ratio});
  const l=ctx.createOscillator(),lg=gain(v*.07);l.frequency.value=rand(.018,.055);l.connect(lg).connect(g.gain);l.start();voices.push(l);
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
 const rate=rand(.997,1.003);source.playbackRate.value=rate;const len=Math.min(d,s.duration/rate),attack=Math.min(.025,len*.12),release=Math.min(.22,len*.28);
 const level=Math.min(1.9,.052/Math.max(.012,s.peak))*accent;
 source.connect(g).connect(pos).connect(bus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.setValueAtTime(level,t+Math.max(attack,len-release));g.gain.linearRampToValueAtTime(0,t+len);
 source.start(t,s.offset,len*rate);voices.push(source);source.onended=()=>{voices=voices.filter(v=>v!==source);source.disconnect();g.disconnect();pos.disconnect()};return len;
}
function phrase(now){
 if(!rootHz||sampleBank.size<7){phraseAt=now+.8;return}
 // One returning theme, interpreted with measured pauses and recorded articulations.
 const motifs=[[[1,1.8],[3,.7],[4,2.1],[3,1.3],[2,.8],[1,2.6]],[[1,1.4],[3,.65],[4,1.7],[5,.85],[4,1.5],[3,2.4]],[[4,1.6],[3,.65],[2,1.5],[3,.8],[1,3]],[[1,2.2],[3,1.1],[4,2.6],[3,.75],[1,3.2]]];
 let t=now+.12;const p=rand(-.22,.22),pace=rand(.92,1.12),motif=motifs[phraseIndex++%motifs.length];
 for(let k=0;k<motif.length;k++){const [i,len]=motif[k],d=len*pace,kind=d<.95?'Short':(k===2&&phraseIndex%4===0?'Flutter':'');const actual=flute(i,t,d,p,rand(.78,1.13),kind);t+=Math.max(actual,.25)+rand(.12,.38)}
 phraseAt=t+rand(5,10);
}
// Independent electronic ensemble; a shared clock, repeating phrases and slow harmonic changes.
// The acoustic flute player above is intentionally unchanged.
function crystal(now){
 if(!rootHz){crystalAt=now+1;return}
 const f=tunedRoot()*pick([12,16,24]),p=rand(-.65,.65),d=rand(2.4,4);
 for(const [ratio,amp] of [[1,.018],[2.003,.009],[3.008,.003]])voice(f*ratio,'sine',amp,now+.03,d/Math.sqrt(ratio),.012,Math.max(.15,d/Math.sqrt(ratio)-.05),echoBus,p);
 crystalAt=now+rand(5,9)
}
const beat=.78;
function digitalNote(f,t,amp,p){
 // FM bell with a fast-decaying modulation index, clear pitched attack and stereo echoes.
 const carrier=ctx.createOscillator(),mod=ctx.createOscillator(),depth=gain(0),env=gain(0),pos=pan(p);
 carrier.frequency.value=f;mod.frequency.value=f*2.001;
 depth.gain.setValueAtTime(f*1.65,t);depth.gain.exponentialRampToValueAtTime(f*.018,t+.32);
 mod.connect(depth).connect(carrier.frequency);carrier.connect(env).connect(pos).connect(echoBus);
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(amp,t+.009);env.gain.exponentialRampToValueAtTime(Math.max(.00005,amp*.27),t+.16);env.gain.exponentialRampToValueAtTime(.00005,t+.68);
 carrier.start(t);mod.start(t);carrier.stop(t+.70);mod.stop(t+.70);
 voices.push(carrier,mod);carrier.onended=()=>{voices=voices.filter(v=>v!==carrier&&v!==mod);carrier.disconnect();mod.disconnect();depth.disconnect();env.disconnect();pos.disconnect()};
}
function grain(t,p,amp,bright=false){
 const n=noise(),b=filter('bandpass',bright?rand(4800,6500):rand(2100,3600),bright?1.1:1.6),g=gain(0),pos=pan(p);
 n.connect(b).connect(g).connect(pos).connect(bus);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.003);g.gain.exponentialRampToValueAtTime(.00001,t+(bright?.065:.115));
 n.start(t,rand(0,2));n.stop(t+.13);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();b.disconnect();g.disconnect();pos.disconnect()};
}
function kick(t,base,amp){
 const o=ctx.createOscillator(),g=gain(0);o.frequency.setValueAtTime(base*2.1,t);o.frequency.exponentialRampToValueAtTime(base*.85,t+.13);
 o.connect(g).connect(bus);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.32);
 o.start(t);o.stop(t+.34);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect()};
}
function pad(now){
 if(!rootHz){padAt=now+.5;return}
 // Open fifths, suspended fourths and octave voicings avoid imposing a major/minor mode on the flute.
 const chords=[[2,3,4,6],[2,8/3,4,16/3],[2,3,6,8],[2,8/3,4,6]];
 const chord=chords[padIndex++%chords.length],t=now+.05,d=12.5;
 chord.forEach((r,i)=>{
  const f=tunedRoot()*r,p=(i-1.5)*.32;
  voice(f,'triangle',.012,t,d,3.8,4.2,bus,p);
  voice(f*2.002,'sine',.0035,t+.15,d-.3,4.3,4.3,bus,-p);
 });
 padAt=now+9.36;
}
function sequence(now){
 if(!rootHz){nextGrid=now+.25;return}
 if(nextGrid<now-.2)nextGrid=now+.06;
 const steps=[0,2,3,5,7,8,11,13,16,18,19,21,23,24,27,29];
 const motifs=[[8,12,16,12,8,12,16,12,8,12,16,12,8,12,24,16],[8,16,12,16,8,12,16,12,8,16,12,16,8,12,24,16],[8,32/3,16,12,8,32/3,16,12,8,12,16,12,8,32/3,16,12],[8,12,16,12,8,12,24,16,8,12,16,12,8,12,16,8]];
 while(nextGrid<now+.35){
  const k=gridStep%32,bar=Math.floor(gridStep/32)%4,t=Math.max(now+.015,nextGrid),base=tunedRoot();
  if(steps.includes(k)){
   const idx=steps.indexOf(k),r=motifs[bar][idx],accent=k%8===0?.049:.032;
   digitalNote(base*r,t,accent,idx%2?.32:-.32);
   if([7,15,23,29].includes(k))digitalNote(base*r*1.5,t+.195,.014,idx%2?-.58:.58);
  }
  if([2,6,10,14,18,22,26,30].includes(k))grain(t,k%4===2?-.38:.38,.085,true);
  if([4,12,20,28].includes(k))grain(t,.18,.105,false);
  if([0,8,16,24].includes(k))kick(t,base,k%16===0?.065:.047);
  if(k===11||k===27)kick(t,base,.024);
  gridStep++;nextGrid+=beat/2;
 }
}
function pulse(now){
 const t=now+.04;const n=noise(),f=filter('lowpass',180),g=gain(0),p=pan(rand(-.22,.22));n.connect(f).connect(g).connect(p).connect(bus);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.7);n.start(t);n.stop(t+.8);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();f.disconnect();g.disconnect();p.disconnect()};
 voice((tunedRoot()||55)*1.5,'sine',.009,t,.65,.045,.58,bus);pulseAt=now+rand(35,55)
}
function tick(){if(!active||ctx.state!=='running')return;const now=ctx.currentTime;if(now>=phraseAt)phrase(now);if(now>=crystalAt)crystal(now);if(now>=pulseAt)pulse(now);if(now>=harmonyAt)harmony(now);if(now>=padAt)pad(now);sequence(now)}
let labPlaying=false,labStart=0;
function wanted(){return labPlaying&&!document.hidden}
function stop(){if(!active)return;active=false;clearInterval(timer);const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.16);const old=voices.slice();voices=[];for(const o of old)try{o.stop()}catch{}}
async function sync(gesture=false){if(!wanted()){stop();return}if(unlocking)return;if(!ctx&&!gesture)return;unlocking=true;try{if(!ctx&&!init())return;if(ctx.state!=='running'){if(!gesture)return;await ctx.resume()}if(!wanted()||ctx.state!=='running'||active)return;active=true;const now=ctx.currentTime;labStart=now;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.85,now,.7);bed();padIndex=0;padAt=now+.3;gridStep=0;nextGrid=now+.7;phraseIndex=0;phraseAt=now+.5;crystalAt=now+3;pulseAt=now+40;harmonyAt=now+18;timer=setInterval(tick,85)}catch(e){stop();console.warn('Lithic Breath audio unavailable',e)}finally{unlocking=false}}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',()=>void sync(true),{capture:true,passive:true});document.addEventListener('touchend',()=>{if(wanted())prepareSoundscape()},{passive:true});document.addEventListener('click',()=>void sync(true));document.addEventListener('keydown',()=>void sync(true));document.addEventListener('public-preferences',()=>void sync(true));document.addEventListener('visibilitychange',()=>void sync());new MutationObserver(()=>void sync()).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>void sync());}
export function prepareSoundscape(){if(localStorage.getItem('tr-sound')!=='on')return;try{if(!ctx&&!init())return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,128,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0);const resume=ctx.resume();Promise.resolve(resume).then(()=>sync()).catch(e=>console.warn('Audio unlock failed',e));}catch(e){console.warn('Audio preparation failed',e)}}
export function startSoundscape(){return sync(true)}
export function opticalResonance(x,strength){if(!active||strength<.3||ctx.currentTime-epoch<3)return;epoch=ctx.currentTime;voice((tunedRoot()||55)*8,'sine',.004*strength,epoch,2.5,.55,1.8,bus,x*2-1)}

export function playLab(){labPlaying=true;return sync(true)}
export function stopLab(){labPlaying=false;if(!ctx)return;stop();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}
export function labStatus(){return {active,ready:active,elapsed:active?ctx.currentTime-labStart:0}}
