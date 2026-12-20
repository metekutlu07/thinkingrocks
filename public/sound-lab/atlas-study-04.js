
// Mineral Atlas: Lithic Metamorphosis. Artistic audiovisual sonification,
// not a measurement of mineral vibrations. Cedar flute recordings: Tchin,
// engineer Omisha Chaitanya, Berklee Intersectional Soundbox Archive (CC BY).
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
function classifyAtlasColour(rgb){
 const [r,g,b]=(rgb||[128,80,170]).map(v=>clamp(v/255)),v=Math.max(r,g,b),delta=v-Math.min(r,g,b),sat=v?delta/v:0;
 if(v<.18||v<.29&&sat<.29)return 'black';
 if(sat<.19||delta<.075)return v<.35?'black':'white';
 const h=60*(v===r?((g-b)/delta+6)%6:v===g?(b-r)/delta+2:(r-g)/delta+4);
 if(h>=335||h<15)return h>=335&&v>.52||v>.64&&sat<.55?'pink':'red';
 if(h<45)return 'orange';if(h<76)return 'yellow';if(h<164)return 'green';if(h<204)return 'cyan';if(h<254)return 'blue';if(h<307)return 'violet';return 'pink';
}
function setAtlasSample(sample){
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
 ctx=new AC();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=5;limiter.knee.value=12;limiter.attack.value=.004;limiter.release.value=.16;master.connect(limiter).connect(ctx.destination);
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
async function startAtlasSound(duration=.9){wanted=true;clearTimeout(stopTimer);stopTimer=0;const id=++request;try{if(!ctx&&!init())return false;if(ctx.state!=='running')await ctx.resume();if(id!==request||!wanted||ctx.state!=='running')return false;if(!active){active=true;stepCounts={};bed();changeMode(targetMode,ctx.currentTime);timer=setInterval(tick,35)}ramp(.82,duration);return true}catch(e){if(id===request){stopNow();console.warn('Mineral Atlas audio unavailable',e)}return false}}
function fadeAtlasSound(duration=.42){wanted=false;++request;clearTimeout(stopTimer);if(!active){stopNow();return}ramp(0,duration);stopTimer=setTimeout(stopNow,duration*1000+30)}
function stopAtlasSound(){wanted=false;++request;stopNow()}
function atlasSoundStatus(){return {active,context:ctx?.state||'uninitialized',samples:sampleBank.size,profile:{mode:currentMode,target:targetMode,bpm:scores[currentMode].bpm,voices:voices.length,...lastTexture}}}


const profiles={"red":{"name":"Iron pulse","bpm":140,"root":43,"scale":[0,3,5,7,10],"pattern":[0,0,7,3,0,10,7,3],"flute":[7,10,12,15],"mood":"Hand drums / low chant / pulse","layers":[{"file":"SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav","group":"voice","every":32,"at":0,"shift":0,"style":"phrase","level":1.05,"src":140},{"file":"SC_NS_150_perc_loop_handdrum_overtone.wav","group":"drum","every":8,"at":0,"shift":0,"style":"drum","level":0.85,"beats":8,"src":150},{"file":"SC_NS_126_perc_loop_handdrum_off.wav","group":"drum","every":16,"at":8,"shift":0,"style":"drum","level":0.4,"beats":8,"src":126},{"file":"SC_NS_140_vocal_chant_lower_driving_Gmaj.wav","group":"voice","every":32,"at":16,"shift":0,"style":"phrase","level":0.8,"src":140}]},"orange":{"name":"Living rhythm","bpm":80,"root":48,"scale":[0,2,4,7,9],"pattern":[0,7,4,9,7,4,2,0],"flute":[4,7,9,12,9],"mood":"Kalimba / hand drum / cedar flute","layers":[{"file":"TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav","group":"crystal","every":32,"at":0,"shift":0,"style":"loop","level":1.2,"beats":32,"src":80},{"file":"SC_NS_150_perc_loop_handdrum_overtone.wav","group":"drum","every":8,"at":0,"shift":0,"style":"drum-double","level":0.9,"beats":8,"src":150},{"file":"SC_NS_92_perc_loop_shells_radio.wav","group":"drum","every":16,"at":8,"shift":0,"style":"drum","level":0.45,"beats":8,"src":92},{"file":"SC_NS_flute_riff_birds_big_D.wav","group":"voice","every":16,"at":8,"shift":-2,"style":"phrase","level":0.75}]},"yellow":{"name":"Golden lattice","bpm":100,"root":48,"scale":[0,4,7,9,12],"pattern":[0,7,12,16,7,9,4,12],"flute":[7,9,12],"mood":"Tycho mallets / celeste / shells","layers":[{"file":"TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav","group":"crystal","every":32,"at":0,"shift":0,"style":"loop","level":1.2,"beats":32,"src":100},{"file":"SC_NS_100_perc_loop_shells_shaker_build.wav","group":"drum","every":32,"at":0,"shift":0,"style":"drum","level":0.65,"beats":32,"src":100},{"file":"TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav","group":"crystal","every":8,"at":4,"shift":0,"style":"slice","level":0.65,"beats":4,"src":110},{"file":"SC_NS_flute_riff_barrel_roll_Dmaj.wav","group":"voice","every":32,"at":16,"shift":-2,"style":"phrase","level":0.7}]},"green":{"name":"Living mineral","bpm":90,"root":48,"scale":[0,2,4,7,9],"pattern":[0,4,7,9,7,2,4,7],"flute":[0,4,7,9,12,9],"mood":"Kalimba / flute / shell rattles","layers":[{"file":"TL_Kalimba_Loops_Tape_Kalimba_09_90_C.wav","group":"crystal","every":32,"at":0,"shift":0,"style":"loop","level":1.1,"beats":32,"src":90},{"file":"SC_NS_92_perc_loop_shells_radio.wav","group":"drum","every":16,"at":0,"shift":0,"style":"drum","level":0.72,"beats":16,"src":92},{"file":"SC_NS_flute_riff_trill_fast_D.wav","group":"voice","every":16,"at":4,"shift":-2,"style":"phrase","level":0.9},{"file":"TL_Kalimba_Loops_Tape_KalimbaFX_03_90_C.wav","group":"crystal","every":8,"at":4,"shift":0,"style":"slice","level":0.55,"beats":4,"src":90}]},"cyan":{"name":"Crystal computer","bpm":110,"root":45,"scale":[0,3,5,7,10],"pattern":[0,12,7,19,3,15,7,10],"flute":[7,10,12,15],"mood":"Aquatic arpeggio / modular glass / flute","layers":[{"file":"SC_CVET_110_synth_octave_arp_bubbles_Am.wav","group":"crystal","every":8,"at":0,"shift":0,"style":"loop","level":1.2,"beats":8,"src":110},{"file":"TRKTRN_LJSE_Phrase_Synth_Timeandspace_Amin.wav","group":"crystal","every":16,"at":8,"shift":0,"style":"phrase","level":0.75},{"file":"MNT_LR_100_modular_loop_glass_C.wav","group":"crystal","every":8,"at":4,"shift":-3,"style":"slice","level":0.55,"beats":4,"src":100},{"file":"SC_NS_flute_riff_dramatic_Emaj.wav","group":"voice","every":16,"at":8,"shift":0,"style":"phrase","level":0.6},{"file":"ASTB_90_drum_nitro_percussion.wav","group":"drum","every":8,"at":0,"shift":0,"style":"drum","level":0.62,"beats":8,"src":90}]},"blue":{"name":"Deep strata","bpm":81,"root":36,"scale":[0,3,5,7,10],"pattern":[0,7,10,3],"flute":[7,10,12],"mood":"Echolocation / deep keys / distant flute","layers":[{"file":"SC_CVET_81_vocal_echolocation_Cm.wav","group":"voice","every":24,"at":0,"shift":0,"style":"phrase","level":1.15,"src":81},{"file":"ASTB_90_kit_realm_keys_Cmin.wav","group":"crystal","every":8,"at":0,"shift":0,"style":"slice","level":0.85,"beats":8,"src":90},{"file":"MNT_LR_75_atmosphere_loop_whirlpool_foam_C.wav","group":"crystal","every":32,"at":0,"shift":0,"style":"phrase","level":0.42,"src":75},{"file":"SC_NS_92_perc_loop_shells_radio.wav","group":"drum","every":16,"at":8,"shift":0,"style":"drum","level":0.32,"beats":8,"src":92},{"file":"SC_NS_flute_riff_mystic_Fmin.wav","group":"voice","every":24,"at":16,"shift":-5,"style":"phrase","level":0.62}]},"violet":{"name":"Amethyst resonance","bpm":140,"root":46,"scale":[0,3,5,7,10],"pattern":[0,7,12,3,10,7,15,3],"flute":[3,7,10,12],"mood":"Higher Glow / crystalline mallets / electronics","layers":[{"file":"SC_NS_140_vocal_riff_higher_glow_Bbmin.wav","group":"voice","every":32,"at":0,"shift":0,"style":"phrase","level":1.22,"src":140},{"file":"TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav","group":"crystal","every":8,"at":0,"shift":-2,"style":"slice","level":0.82,"beats":4,"src":100},{"file":"SC_NS_140_vocal_chant_lower_march_Gbmaj.wav","group":"voice","every":32,"at":16,"shift":4,"style":"phrase","level":0.62,"src":140},{"file":"SC_NS_150_perc_loop_handdrum_overtone.wav","group":"drum","every":8,"at":0,"shift":0,"style":"drum","level":0.55,"beats":8,"src":150},{"file":"SOULSURPLUS_celestial_synth_melodic_loop_4_sequence_arpeggio_ambient_95_bpm_Ebmin.wav","group":"crystal","every":16,"at":8,"shift":-5,"style":"slice","level":0.62,"beats":8,"src":95}]},"pink":{"name":"Flute light","bpm":140,"root":51,"scale":[0,2,4,7,9],"pattern":[0,4,7,9,7,4,2,7],"flute":[4,7,9,12,9,7],"mood":"Melodic chant / cedar flute / kalimba","layers":[{"file":"SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav","group":"voice","every":16,"at":0,"shift":0,"style":"phrase","level":1.1,"src":140},{"file":"SC_NS_flute_riff_dramatic_Emaj.wav","group":"voice","every":16,"at":8,"shift":-1,"style":"phrase","level":0.88},{"file":"TL_Kalimba_Loops_Tape_KalimbaFX_04_110_C.wav","group":"crystal","every":8,"at":0,"shift":3,"style":"slice","level":0.88,"beats":4,"src":110},{"file":"SC_NS_92_perc_loop_shells_radio.wav","group":"drum","every":16,"at":0,"shift":0,"style":"drum","level":0.43,"beats":8,"src":92}]},"white":{"name":"Quartz harmonics","bpm":90,"root":48,"scale":[0,2,4,7,9],"pattern":[0,7,12,19],"flute":[7,9,12],"mood":"Singing stones / celestial mallets / glass","layers":[{"file":"Tape_SingingStone_01_90_C.wav","group":"crystal","every":32,"at":0,"shift":0,"style":"loop","level":1.1,"beats":32,"src":90},{"file":"TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav","group":"crystal","every":8,"at":0,"shift":0,"style":"slice","level":0.85,"beats":4,"src":100},{"file":"TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav","group":"crystal","every":8,"at":4,"shift":0,"style":"slice","level":0.68,"beats":4,"src":110},{"file":"SC_UZ_synth_one_shot_raindrop_sine_mid_C.wav","group":"crystal","every":16,"at":12,"shift":0,"style":"phrase","level":0.55},{"file":"Tape_SingingStone_05_90_C.wav","group":"crystal","every":32,"at":16,"shift":0,"style":"slice","level":0.55,"beats":8,"src":90}]},"black":{"name":"Subterranean","bpm":70,"root":41,"scale":[0,3,5,7,10],"pattern":[0,0,7,0],"flute":[0,3,7],"mood":"Deep analog pulse / low chant / drum","layers":[{"file":"SC_CVET_105_synth_wet_modular_pad_Fm.wav","group":"crystal","every":16,"at":0,"shift":0,"style":"phrase","level":0.85,"src":105},{"file":"SC_UZ_70_drums_loop_analog_full_pulsar_drift_C.wav","group":"drum","every":16,"at":0,"shift":0,"style":"drum","level":0.85,"beats":16,"src":70},{"file":"SC_NS_140_vocal_chant_lower_march_Gbmaj.wav","group":"voice","every":16,"at":4,"shift":-1,"style":"phrase","level":0.95,"src":140},{"file":"SC_NS_150_perc_loop_handdrum_overtone.wav","group":"drum","every":8,"at":0,"shift":0,"style":"drum-double","level":0.65,"beats":8,"src":150}]}};
async function indexZip(f){
 const b=await f.arrayBuffer(),v=new DataView(b);let e=-1;
 for(let i=b.byteLength-22;i>=Math.max(0,b.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw Error('ZIP directory not found');
 const n=v.getUint16(e+10,true);let offset=v.getUint32(e+16,true);const out=new Map(),decoder=new TextDecoder();
 for(let i=0;i<n;i++){if(v.getUint32(offset,true)!==0x02014b50)throw Error('Invalid ZIP entry');const nl=v.getUint16(offset+28,true),el=v.getUint16(offset+30,true),cl=v.getUint16(offset+32,true),method=v.getUint16(offset+10,true),size=v.getUint32(offset+20,true),local=v.getUint32(offset+42,true);const path=decoder.decode(new Uint8Array(b,offset+46,nl));const name=path.split('/').pop();if(!path.startsWith('__MACOSX/')&&!name.startsWith('._')&&name.toLowerCase().endsWith('.wav')){const start=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);out.set(name,{start,size,method})}offset+=46+nl+el+cl}
 return {b,out};
}
const $=id=>document.getElementById(id);
const palette={red:'#d54147',orange:'#dc8234',yellow:'#f1d24a',green:'#56a56a',cyan:'#42bcc4',blue:'#355ab2',violet:'#8456c5',pink:'#dc87b5',white:'#e9e9d8',black:'#232427'};
const rgb={red:[220,45,36],orange:[240,120,30],yellow:[235,220,40],green:[45,190,85],cyan:[25,205,220],blue:[38,62,220],violet:[135,57,185],pink:[224,110,182],white:[220,220,220],black:[20,20,20]};
let archive=null,entries4=new Map(),cache4=new Map(),pending4=new Map(),cedar4=[],cedarPromise=null,nctx=null,master4=null,timer4=null,active4=false,selected4='violet',generation4=0,current4=null,auto4=null,playing4=false,loading4=false,old4=false;
let volumes4={voice:1,drum:.9,crystal:1,elec:.65};
const counts4={}; const sourceNotes=[76.77,67.08,69.04,71.25,72.9,74.73,77.88];
const midi4=n=>440*Math.pow(2,(n-69)/12);
function g4(v=0){const n=nctx.createGain();n.gain.value=v;return n}
function set4(g,v,t,tau=.08){if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}g.setTargetAtTime(v,t,tau)}
function init4(){if(nctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio is unavailable');nctx=new AC();master4=g4(.78);const c=nctx.createDynamicsCompressor();c.threshold.value=-12;c.knee.value=9;c.ratio.value=5;c.attack.value=.004;c.release.value=.15;master4.connect(c).connect(nctx.destination)}
function rms4(buf){let sum=0,n=0;for(let ch=0;ch<buf.numberOfChannels;ch++){const a=buf.getChannelData(ch);for(let i=0;i<a.length;i+=12){sum+=a[i]*a[i];n++}}return Math.sqrt(sum/Math.max(1,n))}
async function decode4(name){if(cache4.has(name))return cache4.get(name);if(pending4.has(name))return pending4.get(name);if(!archive||!entries4.has(name))throw Error('Missing recording: '+name);const owner=archive;
 const promise=(async()=>{const {start,size,method}=entries4.get(name);let data=owner.slice(start,start+size);if(method===8)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();else if(method!==0)throw Error('Unsupported ZIP compression');const buf=await nctx.decodeAudioData(data);if(owner!==archive)throw Error('Archive changed');const result={buf,rms:rms4(buf)};cache4.set(name,result);return result})().finally(()=>pending4.delete(name));pending4.set(name,promise);return promise}
async function loadCedar4(){if(cedarPromise)return cedarPromise;cedarPromise=(async()=>{for(let i=1;i<=7;i++){const bytes=await (await fetch('/assets/cedar-flute/WhiteCedarFlute_Note'+i+'.wav')).arrayBuffer();const buf=await nctx.decodeAudioData(bytes);const a=analyzeSample(buf);cedar4.push({buf,rms:rms4(buf),offset:a.offset,duration:a.duration,midi:sourceNotes[i-1]})} $('fluteStatus').textContent='Cedar flute: 7 natural sustained notes ready; original engine retains all 21 variants.'})().catch(err=>{$('fluteStatus').textContent='Cedar flute unavailable: '+err.message;throw err});return cedarPromise}
function createScene4(mode){const spec=profiles[mode],s={mode,spec,bus:{},sources:new Set(),t:nctx.currentTime+.085,n:0,log:{},counters:{}};for(const k of Object.keys(volumes4)){s.bus[k]=g4(0);s.bus[k].connect(master4);s.bus[k].gain.setTargetAtTime(volumes4[k],nctx.currentTime,.12)}return s}
function retire4(s){if(!s)return;const now=nctx.currentTime;for(const b of Object.values(s.bus))set4(b.gain,0,now,.095);setTimeout(()=>{for(const a of s.sources)try{a.stop()}catch{}for(const b of Object.values(s.bus))try{b.disconnect()}catch{}},520)}
function track4(s,node,extras){s.sources.add(node);node.onended=()=>{s.sources.delete(node);try{node.disconnect()}catch{}for(const a of extras)try{a.disconnect()}catch{}}}
function envelope4(g,t,d,amp,a=.012,r=.04){a=Math.min(a,d*.25);r=Math.min(r,d*.35);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+a);g.gain.setValueAtTime(amp,Math.max(t+a,t+d-r));g.gain.linearRampToValueAtTime(0,t+d)}
function stereo4(v){if(!nctx.createStereoPanner)return g4(1);const p=nctx.createStereoPanner();p.pan.value=v;return p}
function clip4(s,data,group,t,offset,len,rate,amp,attack=.018,release=.06,pan=0){if(!data||len<.035||s.sources.size>45)return;const n=nctx.createBufferSource(),g=g4(),p=stereo4(pan);n.buffer=data.buf;n.playbackRate.value=rate;n.connect(g).connect(p).connect(s.bus[group]);envelope4(g,t,len,amp,attack,release);n.start(t,offset,Math.min(data.buf.duration-offset,len*rate));n.stop(t+len+.012);track4(s,n,[g,p])}
function layer4(s,l,t){const data=cache4.get(l.file);if(!data)return;const beat=60/s.spec.bpm,srcBeat=60/(l.src||s.spec.bpm),count=s.counters[l.file]||0;s.counters[l.file]=count+1;let rate=Math.pow(2,l.shift/12),offset=0,len=data.buf.duration/rate;
 if(l.style==='drum'||l.style==='drum-double'){const double=l.style==='drum-double'?2:1;rate=s.spec.bpm*double/(l.src||s.spec.bpm);len=Math.min(data.buf.duration/rate,beat*(l.beats||l.every));}
 else if(l.style==='loop'){len=Math.min(data.buf.duration/rate,beat*(l.beats||l.every))}
 else if(l.style==='slice'){const slice=Math.min(l.beats||4,4),totalBeats=Math.floor(data.buf.duration/srcBeat+.03),chunks=Math.max(1,Math.floor(totalBeats/slice));offset=(count%chunks)*slice*srcBeat;len=Math.min(beat*slice,(data.buf.duration-offset)/rate);}
 else len=Math.min(len,beat*l.every-.05);
 const rms={voice:.15,drum:.125,crystal:.14}[l.group],amp=Math.min(3.0,rms*l.level/Math.max(.018,data.rms));clip4(s,data,l.group,t,offset,len,rate,amp,l.group==='voice'?.035:.009,l.group==='voice'?.20:.045,l.group==='voice'?-.08:(count%2===0?-.2:.2));
 s.log[l.group]={text:l.file.replace(/\.wav$/,''),until:t+len};
}
function synth4(s,midi,t,d,amp,type='triangle',cut=1500,pan=0){const o=nctx.createOscillator(),g=g4(),p=stereo4(pan),f=nctx.createBiquadFilter();o.type=type;o.frequency.value=midi4(midi);f.type='lowpass';f.frequency.value=cut;o.connect(f).connect(g).connect(p).connect(s.bus.elec);envelope4(g,t,d,amp,.012,d*.7);o.start(t);o.stop(t+d+.02);track4(s,o,[g,p,f])}
function cedarNote4(s,t,midi,d){if(!cedar4.length)return;const find=cedar4.map(a=>({a,dist:Math.abs(a.midi-midi)})).sort((a,b)=>a.dist-b.dist)[0].a;const rate=Math.pow(2,(midi-find.midi)/12),len=Math.min(d,find.duration/rate);clip4(s,find,'voice',t,find.offset,len,rate,Math.min(1.7,.105/Math.max(.025,find.rms)),.045,.16,.22);s.log.cedar={text:'Cedar flute · pitched note',until:t+len}}
function tickBeat4(s,n,t){const p=s.spec,b=60/p.bpm,k=n%8,root=p.root;for(const l of p.layers)if(n%l.every===l.at)layer4(s,l,t);
 // Each composition has a different new electronic figure, subordinate to sampled instruments.
 const a=p.pattern[n%p.pattern.length];
 switch(s.mode){
 case 'red':if(k%2===0)synth4(s,root+(k===6?7:0),t,b*.75,.13,'sawtooth',460);if(k===2||k===6)synth4(s,root+24+a,t+b*.5,b*.35,.055,'square',2200);break;
 case 'orange':if(k===0||k===4)synth4(s,root,t,b*1.6,.065,'sine',800);if(k===3||k===7)synth4(s,root+24+a,t+b*.5,b*.35,.050,'triangle',2300);break;
 case 'yellow':if(k%2===0)synth4(s,root+24+a,t,b*.65,.042,'sine',4800,-.35);if(k%4===0)synth4(s,root+7,t,b*1.3,.037,'triangle',900);break;
 case 'green':if(k===0||k===4)synth4(s,root+7,t,b*1.9,.05,'sine',850);if(k===5)synth4(s,root+24+a,t,b*.45,.035,'triangle',1700);break;
 case 'cyan':for(let i=0;i<2;i++)synth4(s,root+24+p.pattern[(n*2+i)%p.pattern.length],t+i*b*.5,b*.27,.06,'square',2600,i?.35:-.35);if(k===0||k===4)synth4(s,root,t,b*1.5,.075,'triangle',1000);break;
 case 'blue':if(k===0||k===4)synth4(s,root,t,b*3,.075,'sine',550);if(k===3)synth4(s,root+31,t,b*1.8,.031,'sine',2000);break;
 case 'violet':if(k%2===0)synth4(s,root+a%12,t,b*.8,.08,'triangle',1000);if(k===3||k===7)synth4(s,root+24+a,t+b*.5,b*.35,.05,'sine',2500);break;
 case 'pink':if(k===0||k===4)synth4(s,root,t,b*1.2,.06,'triangle',870);if(k%2===1)synth4(s,root+24+a,t,b*.4,.043,'triangle',1450);break;
 case 'white':if(k===0||k===6)synth4(s,root+36+a,t,b*2.7,.03,'sine',4000);break;
 case 'black':if(k===0||k===4)synth4(s,root-12,t,b*3,.15,'sine',350);if(k===3)synth4(s,root+7,t,b*.85,.045,'triangle',500);break;
 }
 // Genuine cedar note phrases call and respond with the recorded vocals.
 const cycle=n%32;if(['orange','green','pink','white'].includes(s.mode)?[4,6,12,14,20,22,28,30].includes(cycle):[10,12,26,28].includes(cycle)){
 const step=Math.floor(n/2)%p.flute.length,midi=root+24+p.flute[step];cedarNote4(s,t,midi,b*1.4);
 }
}
function updateLog4(){if(!current4)return;const now=nctx.currentTime;const txt=Object.entries(current4.log).filter(([,v])=>v.until>now).map(([k,v])=>({voice:'VOICE',drum:'RHYTHM',crystal:'SAMPLE',cedar:'FLUTE'}[k]||k)+': '+v.text).join('\n');if($('tracks').textContent!==txt)$('tracks').textContent=txt;}
function tick4(){if(!active4||!current4||nctx.state!=='running')return;const s=current4,beat=60/s.spec.bpm,now=nctx.currentTime;if(s.t<now-.3){const skip=Math.ceil((now-s.t)/beat);s.n+=skip;s.t+=skip*beat;}let count=0;while(s.t<now+.17&&count++<4){tickBeat4(s,s.n++,s.t);s.t+=beat}updateLog4()}
async function choose4(mode){const token=++generation4,profile=profiles[mode];$('log').textContent='Preparing '+profile.name+'…';loading4=true;
 try{await Promise.all(profile.layers.map(l=>decode4(l.file)));if(token!==generation4||!active4)return;const old=current4;current4=createScene4(mode);retire4(old);$('log').textContent=profile.bpm+' BPM · '+profile.mood;tick4()}catch(e){if(token===generation4)$('log').textContent='Could not load composition: '+e.message}finally{if(token===generation4)loading4=false}}
async function startNew4(){if(!archive)return;init4();await nctx.resume();if(!playing4||old4)return;active4=true;set4(master4.gain,.78,nctx.currentTime,.08);clearInterval(timer4);timer4=setInterval(tick4,35);void loadCedar4().catch(()=>{});await choose4(selected4)}
function stopNew4(){++generation4;active4=false;loading4=false;clearInterval(timer4);const old=current4;current4=null;retire4(old);$('tracks').textContent='';}
function select4(mode){selected4=mode;setAtlasSample({rgb:rgb[mode],brightness:.55,contrast:.55});$('now').textContent=profiles[mode].name;document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});if(active4&&!old4)void choose4(mode);}
for(const [mode,s] of Object.entries(profiles)){let b=document.createElement('button');b.className='mode';b.dataset.mode=mode;b.style.setProperty('--sw',palette[mode]);b.innerHTML='<span class="swatch"></span><strong>'+mode.toUpperCase()+' · '+s.bpm+'</strong><span>'+s.mood+'</span>';b.onclick=()=>select4(mode);$('grid').append(b)}
$('zip').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('status').textContent='Reading local archive…';try{const p=await indexZip(f);if(playing4){stopNew4();stopAtlasSound();playing4=false;$('stop').disabled=true;}archive=p.b;entries4=p.out;cache4.clear();pending4.clear();const needed=new Set(Object.values(profiles).flatMap(s=>s.layers.map(l=>l.file))),missing=[...needed].filter(n=>!entries4.has(n));$('status').textContent=missing.length?'Archive incomplete: '+missing.length+' recordings missing. Use the original ZIP.':entries4.size+' recordings found · '+needed.size+' used across 10 compositions.';$('play').disabled=missing.length>0&&!old4;}catch(e){$('status').textContent='Could not open archive: '+e.message}};
$('play').onclick=async()=>{playing4=true;$('play').disabled=true;$('stop').disabled=false;try{if(old4){$('log').textContent='Original Mineral Atlas engine';await startAtlasSound(.5)}else await startNew4()}catch(e){$('log').textContent=e.message;playing4=false;$('play').disabled=false;$('stop').disabled=true}};
$('stop').onclick=()=>{playing4=false;stopNew4();fadeAtlasSound(.3);$('stop').disabled=true;$('play').disabled=!archive&&!old4;};
$('original').onchange=async e=>{old4=e.target.checked;if(!playing4){$('play').disabled=!archive&&!old4;return}if(old4){stopNew4();$('log').textContent='Original Mineral Atlas engine';await startAtlasSound(.4)}else{fadeAtlasSound(.3);if(archive)await startNew4();else{playing4=false;$('play').disabled=true;$('stop').disabled=true;$('log').textContent='Load Archive.zip first.'}}};
for(const [id,k] of [['voiceVol','voice'],['drumVol','drum'],['crystalVol','crystal'],['elecVol','elec']])$(id).oninput=e=>{volumes4[k]=Number(e.target.value);if(current4)set4(current4.bus[k].gain,volumes4[k],nctx.currentTime)};
$('auto').onchange=e=>{clearInterval(auto4);if(e.target.checked){let i=0,m=Object.keys(profiles);select4(m[i]);auto4=setInterval(()=>select4(m[++i%m.length]),26000)}};
select4('violet');
