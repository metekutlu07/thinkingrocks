// Mineral Atlas: interactive adaptation of Lithic Breath III. White cedar flute recorded by Tchin, engineered by Omisha Chaitanya, Berklee Intersectional Soundbox Archive (CC BY).
let ctx,master,bus,tracks={},voices=[],timer,active=false,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,stopTimer=0,request=0,wanted=false;
const clamp=(v)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:.5));
const neutral={flute:.65,crystal:.65,drone:.72,air:.5,pulse:.38,brightness:.5,density:.4,warmth:.5,complexity:.5};
let target={...neutral},current={...neutral};
// Artistic associations, not measured frequencies or mineral identification.
const profiles=[[/quartz/i,[.73,.95,.48,.65,.25]],[/feldspar|plagioclase/i,[.68,.78,.62,.48,.48]],[/muscovite|mica|lepidolite|phlogopite/i,[.95,.58,.52,.9,.28]],[/biotite|chromite|magnetite/i,[.44,.32,.94,.37,.45]],[/garnet/i,[.52,.62,.88,.45,.65]],[/olivine/i,[.63,.66,.68,.52,.72]],[/augite|pyroxene/i,[.55,.5,.82,.46,.56]]];
// A continuous score whose orchestration is driven by local optical colour.
// Rows: hue angle, flute, crystal, drone, air, pulse, rhythmic density.
const hueVoices=[[0,1.42,.12,.48,.20,1.30,.80],[58,.32,1.65,.23,.44,1.45,.95],[120,.92,.72,.24,1.45,.30,.55],[185,.18,1.55,.48,1.22,.13,.38],[240,.15,.25,1.45,.65,.10,.12],[300,1.35,1.18,.27,.25,.48,.70],[360,1.42,.12,.48,.20,1.30,.80]];
export function setAtlasSample(sample){
 if(!sample)return;const p=profiles.find(([re])=>re.test(sample.name||''))?.[1]||[.68,.63,.70,.58,.43];
 const [r,g,b]=(sample.rgb||[128,128,128]).map(x=>x/255),v=Math.max(r,g,b),min=Math.min(r,g,b),delta=v-min,sat=v?delta/v:0;
 const hue=!delta?0:60*(v===r?((g-b)/delta+6)%6:v===g?(b-r)/delta+2:(r-g)/delta+4);
 const k=Math.max(0,hueVoices.findIndex((a,i)=>i<hueVoices.length-1&&hue>=a[0]&&hue<=hueVoices[i+1][0])),a=hueVoices[k],z=hueVoices[k+1],f=(hue-a[0])/(z[0]-a[0]);
 const dark=[.08,.12,1.52,.25,.80,.23],neutralLight=[.76,1.18,.35,.80,.14,.30],l=clamp(sample.brightness),c=clamp(sample.contrast),chrom=clamp(sat*1.65)*clamp((v-.12)/.35),light=clamp((v-.12)/.62),mix=a.slice(1).map((x,i)=>chrom*(x+(z[i+1]-x)*f)+(1-chrom)*(dark[i]+(neutralLight[i]-dark[i])*light));
 target={flute:mix[0]*(.87+.28*p[0]),crystal:mix[1]*(.87+.28*p[1]),drone:mix[2]*(.87+.28*p[2]),air:mix[3],pulse:mix[4],brightness:clamp(.65*v+.35*l),density:clamp(.85*mix[5]+.15*c),warmth:clamp((r-b+1)/2),complexity:clamp(.25+.55*c+.18*sat)};
}
function modulate(now){for(const k of Object.keys(current))current[k]+=(target[k]-current[k])*.42;for(const k of ['flute','crystal','drone','air','pulse'])tracks[k].gain.setTargetAtTime(current[k],now,.19)}
const sampleBank=new Map();let loadingSamples=null,rootHz=0,phraseIndex=0;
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
 loadingSamples=(async()=>{let index=0;async function worker(){while(index<tasks.length){const [i,kind]=tasks[index++];try{const url='/assets/cedar-flute/WhiteCedarFlute_Note'+i+(kind?'_'+kind:'')+'.wav';const res=await fetch(url);if(!res.ok)throw Error(res.status);const bytes=await res.arrayBuffer();const buf=await new Promise((ok,fail)=>{ctx.decodeAudioData(bytes,ok,fail)});const sample=analyzeSample(buf,i===1&&!rootHz);sampleBank.set(i+':'+kind,sample);if(i===1&&sample.hz&&!rootHz){rootHz=sample.hz;if(active)for(const {o,ratio} of droneGains)o.frequency.setTargetAtTime(tunedRoot()*ratio,ctx.currentTime,.5)}}catch(err){console.warn('Cedar flute sample unavailable',i,kind,err)}}}await Promise.all([worker(),worker()]);if(document.body.dataset.publicView==='minerals')document.body.dataset.atlasSamples=String(sampleBank.size);})();return loadingSamples;
}
function tunedRoot(){if(!rootHz)return 0;let f=rootHz;while(f>110)f/=2;while(f<55)f*=2;return f}
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function gain(v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function pan(x){if(!ctx.createStereoPanner)return gain(1);const p=ctx.createStereoPanner();p.pan.value=x;return p}
function noise(){const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
function voice(freq,type,level,when,duration,attack,release,dest,position=0){const o=ctx.createOscillator(),g=gain(),p=pan(position);o.type=type;o.frequency.value=freq;o.connect(g).connect(p).connect(dest);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(level,when+attack);g.gain.setValueAtTime(level,Math.max(when+attack,when+duration-release));g.gain.linearRampToValueAtTime(0,when+duration);o.start(when);o.stop(when+duration+.03);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();p.disconnect()};return o}
function init(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}ctx=new AC();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(ctx.destination);bus=gain(.65);bus.connect(master);for(const k of ['flute','crystal','drone','air','pulse']){tracks[k]=gain(current[k]);tracks[k].connect(bus)}
noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.43);bus.connect(reverb).connect(wet).connect(master);void loadSamples();return true}
// Stable lithic fundamental, slowly changing upper partials, no metrical loop.
function bed(){
 const now=ctx.currentTime;droneGains=[];harmonyIndex=0;
 for(const [ratio,v] of [[1,.030],[2,.024],[3,.014],[4,.007],[6,.009],[8,.007],[9,.004],[12,.003]]){
  const f=(tunedRoot()||55)*ratio;
  const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.55,.55));o.frequency.value=f+rand(-.16,.16);o.connect(g).connect(p).connect(ratio>=6?tracks.crystal:tracks.drone);
  g.gain.linearRampToValueAtTime(v,now+rand(2,5));o.start();voices.push(o);droneGains.push({g,v,o,ratio});
  const l=ctx.createOscillator(),lg=gain(v*.16);l.frequency.value=rand(.018,.055);l.connect(lg).connect(g.gain);l.start();voices.push(l);
 }
 const n=noise(),f=filter('lowpass',820),g=gain(0);n.connect(f).connect(g).connect(tracks.air);g.gain.linearRampToValueAtTime(.011,now+5);n.start();voices.push(n);
}
function harmony(now){
 const patterns=[[1,1,1,.6,1,.15,.25,.5],[1,.8,.55,1,.15,1,.5,.75],[.8,1,.8,.7,.5,.25,1,.9],[1,1,.75,.7,.9,.35,.15,.4]];
 harmonyIndex=(harmonyIndex+1)%patterns.length;const weights=patterns[harmonyIndex];
 droneGains.forEach(({g,v,o,ratio},i)=>{if(rootHz)o.frequency.setTargetAtTime(tunedRoot()*ratio,now,1.8);g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(v*weights[i]*(i<2?1:.6+.65*current.complexity),now,3.7)});
 harmonyAt=now+rand(17,29)*(1.12-.25*current.complexity)
}
// Use real recorded attacks and breath. No synthetic flute fallback.
function flute(i,t,d,p,accent,kind){
 const s=sampleBank.get(i+':'+kind)||sampleBank.get(i+':')||sampleBank.get(i+':Short');if(!s)return 0;
 const source=ctx.createBufferSource(),g=gain(0),pos=pan(p);source.buffer=s.buffer;
 const rate=rand(.997,1.003);source.playbackRate.value=rate;const len=Math.min(d,s.duration/rate),attack=Math.min(.025,len*.12),release=Math.min(.22,len*.28);
 const level=Math.min(1.7,.045/Math.max(.012,s.peak))*accent;
 source.connect(g).connect(pos).connect(tracks.flute);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.setValueAtTime(level,t+Math.max(attack,len-release));g.gain.linearRampToValueAtTime(0,t+len);
 source.start(t,s.offset,len*rate);voices.push(source);source.onended=()=>{voices=voices.filter(v=>v!==source);source.disconnect();g.disconnect();pos.disconnect()};return len;
}
function phrase(now){
 if(!rootHz||sampleBank.size<7){phraseAt=now+.8;return}
 // One returning theme, interpreted with measured pauses and recorded articulations.
 const motifs=[[[1,1.8],[3,.7],[4,2.1],[3,1.3],[2,.8],[1,2.6]],[[1,1.4],[3,.65],[4,1.7],[5,.85],[4,1.5],[3,2.4]],[[4,1.6],[3,.65],[2,1.5],[3,.8],[1,3]],[[1,2.2],[3,1.1],[4,2.6],[3,.75],[1,3.2]]];
 let t=now+.12;const p=rand(-.22,.22),pace=rand(.97,1.15)*(1.22-.50*current.density),motif=motifs[phraseIndex++%motifs.length];
 for(let k=0;k<motif.length;k++){const [i,len]=motif[k],d=len*pace,kind=d<.95?'Short':(k===2&&phraseIndex%4===0?'Flutter':'');const actual=flute(i,t,d,p,rand(.78,1.13),kind);t+=Math.max(actual,.25)+rand(.12,.38)}
 phraseAt=t+rand(3,8)*(1.25-.90*current.density);
}
function crystal(now){
 if(!rootHz){crystalAt=now+2;return}const f=tunedRoot()*pick(current.brightness>.53?[8,9,12,16]:[4,6,8,9,12]);const p=rand(-.8,.8),d=rand(4,7);
 for(const [ratio,amp] of [[1,.012],[2.01,.0038],[3.007,.0015]])voice(f*ratio,'sine',amp,now+.03,d/Math.sqrt(ratio),.36,Math.max(.5,d/Math.sqrt(ratio)-.5),tracks.crystal,p);
 crystalAt=now+rand(3,8)*(1.35-1.10*current.density)
}
function pulse(now){
 const t=now+.04;const n=noise(),f=filter('lowpass',125+current.warmth*105),g=gain(0),p=pan(rand(-.22,.22));n.connect(f).connect(g).connect(p).connect(tracks.pulse);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.7);n.start(t);n.stop(t+.8);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();f.disconnect();g.disconnect();p.disconnect()};
 voice((tunedRoot()||55)*1.5,'sine',.009,t,.65,.045,.58,tracks.pulse);pulseAt=now+rand(5,13)*(1.25-1.02*current.density)
}
function tick(){if(!active||ctx.state!=='running')return;const now=ctx.currentTime;modulate(now);if(now>=phraseAt)phrase(now);if(now>=crystalAt)crystal(now);if(now>=pulseAt)pulse(now);if(now>=harmonyAt)harmony(now)}

function ramp(value,duration){if(!ctx||!master)return;const now=ctx.currentTime,g=master.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{const v=g.value;g.cancelScheduledValues(now);g.setValueAtTime(v,now)}g.linearRampToValueAtTime(value,now+Math.max(.02,duration));}
function stopNow(){clearTimeout(stopTimer);stopTimer=0;clearInterval(timer);active=false;if(master&&ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}const old=voices;voices=[];for(const o of old){try{o.stop()}catch{}try{o.disconnect()}catch{}}droneGains=[];if(ctx?.state==='running')void ctx.suspend().catch(()=>{});}
export async function startAtlasSound(duration=.9){
 wanted=true;clearTimeout(stopTimer);stopTimer=0;const id=++request;
 try{
  if(!ctx&&!init())return false;
  if(ctx.state!=='running')await ctx.resume();
  if(id!==request||!wanted||ctx.state!=='running')return false;
  if(!active){active=true;const now=ctx.currentTime;current={...target};for(const k of ['flute','crystal','drone','air','pulse'])tracks[k].gain.value=current[k];bed();phraseIndex=0;phraseAt=now+.65;crystalAt=now+2.7;pulseAt=now+3;harmonyAt=now+18;timer=setInterval(tick,250);}
  ramp(.85,duration);return true;
 }catch(e){if(id===request){stopNow();console.warn('Mineral Atlas audio unavailable',e)}return false;}
}
export function fadeAtlasSound(duration=.42){wanted=false;++request;clearTimeout(stopTimer);if(!active){stopNow();return}ramp(0,duration);stopTimer=setTimeout(stopNow,duration*1000+30);}
export function stopAtlasSound(){wanted=false;++request;stopNow();}
export function atlasSoundStatus(){return {active,context:ctx?.state||'uninitialized',samples:sampleBank.size,profile:{...current}}}
