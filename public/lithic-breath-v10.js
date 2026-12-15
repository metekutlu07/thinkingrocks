// Lithic Breath X: sampled ensemble, original score. original composition with Tchin's CC BY white cedar flute samples (Berklee BISA, 2025).
let ctx,master,bus,voices=[],timer,active=false,epoch=0,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,unlocking=false,installed=false;
const tracks={},levels={crystal:1,percussion:1,bass:1,pad:1,flute:1,drone:1};let labMode=false,labPlaying=false;
const instruments=new Map();let bankReady=false,bankFailed=false;const sampleBank=new Map();let loadingSamples=null,samplesFinished=false,rootHz=0,phraseIndex=0,gridOrigin=0,gridStep=0,nextGrid=0,padAt=0,padIndex=0,echoBus,arranged=false,fluteUntil=0,bedStarted=false;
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
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.24);bus.connect(reverb).connect(wet).connect(master);echoBus=gain(1);echoBus.connect(tracks.crystal);const delay=ctx.createDelay(1.5),feedback=gain(.17),echoLevel=gain(.17),tone=filter('lowpass',3600);delay.delayTime.value=.6;echoBus.connect(delay);delay.connect(tone).connect(feedback).connect(delay);tone.connect(echoLevel).connect(tracks.crystal);void loadSamples();void loadEnsemble();return true}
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
// Four instruments, 40 bars at 72 BPM, 133.33 seconds. No independent bass or drone.
// Source notes are mapped from filenames, since SFZ files were not included.
const beat=60/72,step=beat/2,cycleLength=40*4*beat;
const midiHz=n=>440*Math.pow(2,(n-69)/12);
const pianoNotes=[48,54,60,66,72,78],padNotes=[48,54,60,66,72];
const stoneIds=[1,4,11,18,33,57,79,112];
const filename=n=>(n%12===6?'Fs':'C')+(Math.floor(n/12)-1);
async function loadEnsemble(){
 const jobs=[];
 for(const n of pianoNotes)for(const v of [60,80])jobs.push(['keys:'+n+':'+v,'/assets/electric-piano/'+encodeURIComponent(filename(n)+'v'+v+'.wav')]);
 for(const n of padNotes)jobs.push(['pad:'+n,'/assets/synth-pad/'+encodeURIComponent(filename(n)+'.wav')]);
 for(const n of stoneIds)jobs.push(['stone:'+n,'/assets/mineral-percussion/'+encodeURIComponent('Beach Stones Percussion-'+String(n).padStart(2,'0')+'.wav')]);
 let j=0;async function worker(){while(j<jobs.length){const [key,url]=jobs[j++];try{
 const res=await fetch(url);if(!res.ok)throw Error(res.status);const buf=await ctx.decodeAudioData(await res.arrayBuffer());
 const sample=analyzeSample(buf);instruments.set(key,sample);
 }catch(e){console.warn('Ensemble sample unavailable',key,e)}}}
 await Promise.all([worker(),worker(),worker(),worker()]);
 bankReady=jobs.every(([k])=>instruments.has(k));bankFailed=!bankReady;
}
function rootMidi(){return Math.round(69+12*Math.log2(rootHz/440))}
function scale(){
 // Fold recorded pitches into one octave, sort by pitch, retain measured tuning.
 const notes=[1,2,3,4,5].map(i=>{let r=sampleBank.get(i+':').hz/rootHz;while(r<.98)r*=2;while(r>=1.98)r/=2;return {i,r}}).sort((a,b)=>a.r-b.r);
 return notes;
}
function note(degree,octave=0){
 const sc=scale(),n=sc[((degree%5)+5)%5],o=Math.floor(degree/5)+octave;
 let root=rootHz;while(root<220)root*=2;while(root>=440)root/=2;
 return root*n.r*Math.pow(2,o);
}
function playSample(s,t,f,base,d,amp,dest,p=0,attack=.012,release=.45){
 if(!s||amp<=0)return;
 const rate=base?f/base:1,len=Math.min(d,s.duration/rate);if(len<.04)return;
 const o=ctx.createBufferSource(),g=gain(0),pos=pan(p);o.buffer=s.buffer;o.playbackRate.value=rate;
 const a=Math.min(attack,len*.25),r=Math.min(release,len*.45);
 const volume=Math.min(2.5,amp/Math.max(.015,s.peak));
 o.connect(g).connect(pos).connect(dest);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+a);g.gain.setValueAtTime(volume,Math.max(t+a,t+len-r));g.gain.linearRampToValueAtTime(0,t+len);
 o.start(t,s.offset,len*rate);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();pos.disconnect()};
}
function keys(t,f,d,vel,amp,p=0){
 const n=pianoNotes.reduce((a,b)=>Math.abs(Math.log(f/midiHz(a)))<Math.abs(Math.log(f/midiHz(b)))?a:b);
 const v=vel>72?80:60;
 playSample(instruments.get('keys:'+n+':'+v),t,f,midiHz(n),d,amp,tracks.crystal,p,.008,.65);
}
function padNote(t,f,d,amp,p){
 const n=padNotes.reduce((a,b)=>Math.abs(Math.log(f/midiHz(a)))<Math.abs(Math.log(f/midiHz(b)))?a:b);
 playSample(instruments.get('pad:'+n),t,f,midiHz(n),d,amp,tracks.pad,p,1.1,1.4);
}
function stone(t,id,amp,p){
 playSample(instruments.get('stone:'+id),t,1,1,1.1,amp,tracks.percussion,p,.003,.12);
}
// Modal chord voicings are derived from the flute's measured five pitches,
// with changing roots and inversions. No equal-tempered thirds imposed on it.
const chords=[[0,2,4],[1,3,5],[2,4,6],[0,2,5],[3,5,7],[1,3,5],[2,4,7],[0,2,4]];
const melody=[
 [[0,0],[3,2],[6,3]],[[1,4],[4,2]],
 [[0,1],[3,2],[6,4]],[[0,3],[4,0]],
 [[0,0],[3,2],[6,3]],[[1,4],[4,5]],
 [[0,4],[3,2],[6,1]],[[0,2],[4,0]]
];
const fluteBars={12:[0,2,3,2,0],16:[1,2,4,3,2],24:[3,2,1,2,0],32:[0,2,3,2,0]};
function phrase(t,bar){
 const motif=fluteBars[bar];if(!motif)return;const sc=scale();
 const timings=[[0,1.55],[2.0,.8],[3.3,1.7],[5.5,.9],[7.0,2.1]];
 motif.forEach((degree,i)=>flute(sc[degree].i,t+.18+timings[i][0],timings[i][1],-.06,i===2?.99:.83,timings[i][1]<1?'Short':''));
 fluteUntil=t+9.3;
}
function sequence(now){
 if(!arranged)return;
 if(nextGrid<now-.2){gridStep=Math.max(gridStep,Math.ceil((now-gridOrigin)/step));nextGrid=gridOrigin+gridStep*step}
 while(nextGrid<now+.22){
 const k=gridStep%8,bar=Math.floor(gridStep/8)%40,t=Math.max(now+.012,nextGrid);
 if(k===0&&fluteBars[bar])phrase(t,bar);
 const flutePlaying=t<fluteUntil;
 const chord=chords[Math.floor(bar/2)%chords.length];
 const lead=bar<12?1:flutePlaying?.22:bar>=36?.65:.88;
 const item=melody[bar%8].find(x=>x[0]===k);
 if(item&&(!flutePlaying||k===0)){
 const degree=item[1],f=note(degree,0);
 keys(t,f,k===6?1.4:2.1,k===0?80:60,.065*lead,k===3?.16:-.12);
 }
 // Sparse broken chord in the piano's lower register, never a separate bassline.
 if(bar>=4&&bar<36&&!flutePlaying&&k===4)keys(t,note(chord[0],-1),2.3,60,.021,-.08);
 if(bar>=4&&bar<38&&k===0&&bar%2===0){
 chord.forEach((degree,i)=>padNote(t+i*.035,note(degree,i===0?-1:0),6.6,(flutePlaying?.013:.019)*(i===0?.8:1),(i-1)*.32));
 }
 // Four-on-eight syncopated stone rhythm, soft accents, withdrawn at the ending.
 if(bar>=8&&bar<37&&!(bar>=20&&bar<23)){
 const strength=flutePlaying?.58:bar>=34?.6:1;
 if(k===0||k===5)stone(t, k===0?1:4,.042*strength,-.13);
 if(k===2||k===6)stone(t,k===2?11:18,.024*strength,k===2?-.4:.4);
 if(k===4&&bar%2===1)stone(t,33,.022*strength,.22);
 if(k===7&&bar%4===3)stone(t,57,.014*strength,-.25);
 }
 gridStep++;nextGrid=gridOrigin+gridStep*step;
 }
}
function tick(){
 if(!active||ctx.state!=='running')return;
 const now=ctx.currentTime;
 if(!arranged){
 if(!bankReady||![1,2,3,4,5].every(i=>sampleBank.get(i+':')?.hz))return;
 arranged=true;gridOrigin=now+.08;gridStep=0;nextGrid=gridOrigin;
 }
 sequence(now);
}
function wanted(){return labMode?labPlaying&&!document.hidden:document.body.classList.contains('archive-page')&&!document.hidden&&localStorage.getItem('tr-sound')==='on'}
function stop(){if(!active)return;active=false;clearInterval(timer);const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.16);const old=voices.slice();voices=[];if(labMode){for(const o of old)try{o.stop()}catch{}}else setTimeout(()=>{for(const o of old)try{o.stop()}catch{}},900)}
async function sync(gesture=false){if(!wanted()){stop();return}if(unlocking)return;if(!ctx&&!gesture)return;unlocking=true;try{if(!ctx&&!init())return;if(ctx.state!=='running'){if(!gesture)return;await ctx.resume()}if(!wanted()||ctx.state!=='running'||active)return;active=true;const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.95,now,.3);arranged=false;bedStarted=false;fluteUntil=0;gridStep=0;phraseIndex=0;phraseAt=Infinity;harmonyAt=Infinity;timer=setInterval(tick,85)}catch(e){stop();console.warn('Lithic Breath audio unavailable',e)}finally{unlocking=false}}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',()=>void sync(true),{capture:true,passive:true});document.addEventListener('touchend',()=>{if(wanted())prepareSoundscape()},{passive:true});document.addEventListener('click',()=>void sync(true));document.addEventListener('keydown',()=>void sync(true));document.addEventListener('public-preferences',()=>void sync(true));document.addEventListener('visibilitychange',()=>void sync());new MutationObserver(()=>void sync()).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>void sync());}
export function prepareSoundscape(){if(localStorage.getItem('tr-sound')!=='on')return;try{if(!ctx&&!init())return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,128,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0);const resume=ctx.resume();Promise.resolve(resume).then(()=>sync()).catch(e=>console.warn('Audio unlock failed',e));}catch(e){console.warn('Audio preparation failed',e)}}
export function startSoundscape(){return sync(true)}
export function opticalResonance(x,strength){}

export function setLabMix(name,value){if(!(name in levels))return;levels[name]=Math.max(0,Math.min(2,Number(value)||0));if(tracks[name])tracks[name].gain.setTargetAtTime(levels[name],ctx.currentTime,.035)}
export function playLab(){labMode=true;labPlaying=true;return sync(true)}
export function stopLab(){labPlaying=false;if(!ctx)return;stop();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}
export function labStatus(){return {active,ready:arranged,elapsed:arranged&&active?Math.max(0,ctx.currentTime-gridOrigin):0,loaded:sampleBank.size+instruments.size,failed:bankFailed||samplesFinished&&![1,2,3,4,5].every(i=>sampleBank.get(i+':')?.hz),state:ctx?.state||'idle'}}
