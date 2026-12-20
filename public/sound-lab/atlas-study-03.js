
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
 tickNewLayers(now);
}
function ramp(value,duration){if(!ctx||!master)return;const now=ctx.currentTime,g=master.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{const v=g.value;g.cancelScheduledValues(now);g.setValueAtTime(v,now)}g.linearRampToValueAtTime(value,now+Math.max(.02,duration))}
function stopNow(){clearNewLayers();clearTimeout(stopTimer);stopTimer=0;clearInterval(timer);active=false;if(master&&ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}const old=voices;voices=[];for(const o of old){try{o.stop()}catch{}try{o.disconnect()}catch{}}for(const n of stateBuses)try{n.disconnect()}catch{}stateBuses.clear();scene=null;droneGains=[];if(ctx?.state==='running')void ctx.suspend().catch(()=>{})}
async function startAtlasSound(duration=.9){wanted=true;clearTimeout(stopTimer);stopTimer=0;const id=++request;try{if(!ctx&&!init())return false;if(ctx.state!=='running')await ctx.resume();if(id!==request||!wanted||ctx.state!=='running')return false;if(!active){active=true;stepCounts={};bed();changeMode(targetMode,ctx.currentTime);timer=setInterval(tick,35)}ramp(.82,duration);return true}catch(e){if(id===request){stopNow();console.warn('Mineral Atlas audio unavailable',e)}return false}}
function fadeAtlasSound(duration=.42){wanted=false;++request;clearTimeout(stopTimer);if(!active){stopNow();return}ramp(0,duration);stopTimer=setTimeout(stopNow,duration*1000+30)}
function stopAtlasSound(){wanted=false;++request;stopNow()}
function atlasSoundStatus(){return {active,context:ctx?.state||'uninitialized',samples:sampleBank.size,profile:{mode:currentMode,target:targetMode,bpm:scores[currentMode].bpm,voices:voices.length,...lastTexture}}}



const scenes={"red": {"voice": ["SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav", "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav", "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav"], "drum": ["SC_NS_150_perc_loop_handdrum_overtone.wav"], "crystal": ["TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav"], "mood": "Chant / hand drum / pulse"}, "orange": {"voice": ["SC_NS_150_vocal_chant_lower_builder_Amaj.wav", "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav"], "drum": ["SC_NS_150_perc_loop_handdrum_overtone.wav", "SC_NS_100_perc_loop_shells_shaker_build.wav"], "crystal": ["TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav"], "mood": "Kalimba / drum / cedar flute"}, "yellow": {"voice": ["SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav"], "drum": ["SC_NS_100_perc_loop_shells_shaker_build.wav", "SC_NS_92_perc_loop_shells_radio.wav"], "crystal": ["TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav", "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav"], "mood": "Mallets / shells / voices"}, "green": {"voice": ["SC_NS_flute_riff_mystic_Fmin.wav", "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav"], "drum": ["SC_NS_92_perc_loop_shells_radio.wav"], "crystal": ["TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav", "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav"], "mood": "Flute / kalimba / shells"}, "cyan": {"voice": ["SC_NS_flute_riff_birds_big_D.wav", "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav"], "drum": ["SC_NS_100_perc_loop_shells_shaker_build.wav"], "crystal": ["SC_CVET_110_synth_octave_arp_bubbles_Am.wav", "MNT_LR_100_modular_loop_glass_C.wav"], "mood": "Bubbles / flute / electronics"}, "blue": {"voice": ["SC_NS_140_vocal_chant_lower_march_Gbmaj.wav", "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav"], "drum": ["SC_NS_92_perc_loop_shells_radio.wav"], "crystal": ["Tape_SingingStone_01_90_C.wav", "MNT_LR_100_modular_loop_glass_C.wav"], "mood": "Low voices / stone resonance"}, "violet": {"voice": ["SC_NS_140_vocal_riff_higher_glow_Bbmin.wav", "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav"], "drum": ["SC_NS_150_perc_loop_handdrum_overtone.wav"], "crystal": ["TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav", "SC_CVET_110_synth_octave_arp_bubbles_Am.wav"], "mood": "Glowing voice / crystal mallets"}, "pink": {"voice": ["SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav", "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav"], "drum": ["SC_NS_100_perc_loop_shells_shaker_build.wav"], "crystal": ["TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav", "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav"], "mood": "Voice / cedar flute / kalimba"}, "white": {"voice": ["SC_NS_flute_riff_birds_big_D.wav"], "crystal": ["TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav", "Tape_SingingStone_01_90_C.wav", "Tape_SingingStone_02_90_C.wav", "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav"], "mood": "Singing stone / bright mallets"}, "black": {"voice": ["SC_NS_140_vocal_chant_lower_march_Gbmaj.wav", "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav"], "drum": ["SC_NS_150_perc_loop_handdrum_overtone.wav"], "crystal": ["Tape_SingingStone_02_90_C.wav"], "mood": "Lower chant / deep drum"}}, meta={"SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav": {"name": "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav", "duration": 3.429, "sample_rate": "44100", "channels": 2}, "SC_CVET_110_synth_octave_arp_bubbles_Am.wav": {"name": "SC_CVET_110_synth_octave_arp_bubbles_Am.wav", "duration": 4.364, "sample_rate": "44100", "channels": 2}, "TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav": {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav", "duration": 24.0, "sample_rate": "44100", "channels": 2}, "MNT_LR_100_modular_loop_glass_C.wav": {"name": "MNT_LR_100_modular_loop_glass_C.wav", "duration": 9.6, "sample_rate": "44100", "channels": 2}, "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav": {"name": "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, "SC_NS_150_perc_loop_handdrum_overtone.wav": {"name": "SC_NS_150_perc_loop_handdrum_overtone.wav", "duration": 3.2, "sample_rate": "44100", "channels": 2}, "SC_NS_flute_riff_birds_big_D.wav": {"name": "SC_NS_flute_riff_birds_big_D.wav", "duration": 3.896, "sample_rate": "44100", "channels": 2}, "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav": {"name": "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav", "duration": 6.867, "sample_rate": "44100", "channels": 2}, "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav": {"name": "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav": {"name": "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, "SC_NS_92_perc_loop_shells_radio.wav": {"name": "SC_NS_92_perc_loop_shells_radio.wav", "duration": 10.435, "sample_rate": "44100", "channels": 2}, "SC_NS_100_perc_loop_shells_shaker_build.wav": {"name": "SC_NS_100_perc_loop_shells_shaker_build.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, "SC_NS_flute_riff_mystic_Fmin.wav": {"name": "SC_NS_flute_riff_mystic_Fmin.wav", "duration": 8.812, "sample_rate": "44100", "channels": 2}, "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav": {"name": "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, "Tape_SingingStone_01_90_C.wav": {"name": "Tape_SingingStone_01_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, "Tape_SingingStone_02_90_C.wav": {"name": "Tape_SingingStone_02_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, "SC_NS_150_vocal_chant_lower_builder_Amaj.wav": {"name": "SC_NS_150_vocal_chant_lower_builder_Amaj.wav", "duration": 3.2, "sample_rate": "44100", "channels": 2}, "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav": {"name": "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav", "duration": 17.455, "sample_rate": "44100", "channels": 2}}, keys={"TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav": 0, "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav": 0, "SC_CVET_110_synth_octave_arp_bubbles_Am.wav": 9, "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav": 10, "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav": 7, "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav": 6, "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav": 3, "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav": 7, "SC_NS_150_vocal_chant_lower_builder_Amaj.wav": 9, "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav": 0, "Tape_SingingStone_01_90_C.wav": 0, "Tape_SingingStone_02_90_C.wav": 0, "MNT_LR_100_modular_loop_glass_C.wav": 0, "SC_NS_flute_riff_birds_big_D.wav": 2, "SC_NS_flute_riff_mystic_Fmin.wav": 5}, bpms={"TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav": 80, "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav": 100, "SC_CVET_110_synth_octave_arp_bubbles_Am.wav": 110, "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav": 140, "SC_NS_150_perc_loop_handdrum_overtone.wav": 150, "SC_NS_100_perc_loop_shells_shaker_build.wav": 100, "SC_NS_92_perc_loop_shells_radio.wav": 92, "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav": 140, "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav": 140, "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav": 140, "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav": 140, "SC_NS_150_vocal_chant_lower_builder_Amaj.wav": 150, "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav": 110, "Tape_SingingStone_01_90_C.wav": 90, "Tape_SingingStone_02_90_C.wav": 90, "MNT_LR_100_modular_loop_glass_C.wav": 100};
const palette={red:'#d54147',orange:'#dc8234',yellow:'#f1d24a',green:'#56a56a',cyan:'#42bcc4',blue:'#355ab2',violet:'#8456c5',pink:'#dc87b5',white:'#e9e9d8',black:'#232427'};
const rgb={red:[220,45,36],orange:[240,120,30],yellow:[235,220,40],green:[45,190,85],cyan:[25,205,220],blue:[38,62,220],violet:[135,57,185],pink:[224,110,182],white:[220,220,220],black:[20,20,20]};
let reader=null,entries=new Map(),sampleCache=new Map(),pending=new Map(),loadedNames=new Set(),sceneToken=0,layerScene=null,stableMode=null,stableSince=0,layerNext={},lastUsed={},cycleTimer=0,enriched=true,voiceMix=.8,crystalMix=.6;
const $=id=>document.getElementById(id);
async function indexZip(f){
 const b=await f.arrayBuffer(),v=new DataView(b);let e=-1;
 for(let i=b.byteLength-22;i>=Math.max(0,b.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw Error('ZIP directory not found');
 const n=v.getUint16(e+10,true);let offset=v.getUint32(e+16,true);const out=new Map(),decoder=new TextDecoder();
 for(let i=0;i<n;i++){if(v.getUint32(offset,true)!==0x02014b50)throw Error('Invalid ZIP entry');const nl=v.getUint16(offset+28,true),el=v.getUint16(offset+30,true),cl=v.getUint16(offset+32,true),method=v.getUint16(offset+10,true),size=v.getUint32(offset+20,true),local=v.getUint32(offset+42,true);const path=decoder.decode(new Uint8Array(b,offset+46,nl));const name=path.split('/').pop();if(!path.startsWith('__MACOSX/')&&!name.startsWith('._')&&name.toLowerCase().endsWith('.wav')){const start=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);out.set(name,{start,size,method})}offset+=46+nl+el+cl}
 return {b,out};
}
async function decodeSample(name){
 if(sampleCache.has(name))return sampleCache.get(name);
 if(pending.has(name))return pending.get(name);
 if(!reader||!entries.has(name)||!ctx)return null;
 const owner=reader;
 const task=(async()=>{try{const {start,size,method}=entries.get(name);let data=owner.slice(start,start+size);if(method===8)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();else if(method!==0)throw Error('Unsupported compression');const buf=await ctx.decodeAudioData(data);if(owner!==reader)return null;
 let sum=0,n=0;for(let ch=0;ch<buf.numberOfChannels;ch++){const a=buf.getChannelData(ch);for(let i=0;i<a.length;i+=16){sum+=a[i]*a[i];n++}}
 const rms=Math.sqrt(sum/Math.max(1,n)),res={buf,rms};sampleCache.set(name,res);loadedNames.add(name);return res}catch(e){console.warn(name,e);return null}finally{pending.delete(name)}})();pending.set(name,task);return task
}

function clearNewLayers(){sceneToken++;const old=layerScene;layerScene=null;stableMode=null;layerNext={};if(!old||!ctx)return;const now=ctx.currentTime;for(const bus of Object.values(old)){try{if(bus.gain.cancelAndHoldAtTime)bus.gain.cancelAndHoldAtTime(now);else bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(0,now,.095)}catch{}}setTimeout(()=>{for(const bus of Object.values(old))try{bus.disconnect()}catch{}},550)}
function modePitch(name){if(!(name in keys))return 1;const root=tunedRoot()||65.4;const pc=((Math.round(69+12*Math.log2(root/440))%12)+12)%12;let delta=(pc-keys[name]+18)%12-6;return Math.pow(2,delta/12)}
function startLayer(name,kind,token,when){
 const dest=layerScene?.[kind];if(!dest)return;
 decodeSample(name).then(s=>{if(!s||token!==sceneToken||!active||!enriched||voices.length>100)return;const now=ctx.currentTime;
 const t=Math.max(now+.02,when),source=ctx.createBufferSource(),g=gain(),p=pan(kind==='voice'?rand(-.16,.16):rand(-.45,.45));source.buffer=s.buf;
 const bpm=scores[currentMode].bpm,beat=60/bpm,originalBeat=60/(bpms[name]||bpm);
 let rate=kind==='drum'?Math.max(.5,Math.min(1.7,bpm/(bpms[name]||bpm))):modePitch(name);
 // Pitched fragments are rearticulated as instruments. Vocals stay recognizably human.
 if(kind==='voice')rate=Math.max(.84,Math.min(1.19,rate));source.playbackRate.value=rate;
 const total=s.buf.duration;let offset=0,len=total/rate;
 if(kind==='crystal'){const notes=name.includes('SingingStone')?4:2; const bars=Math.max(1,Math.floor(total/(originalBeat*4)));offset=bars>1?Math.floor(Math.random()*bars)*originalBeat*4:0;len=Math.min((total-offset)/rate,beat*notes);}
 if(kind==='drum'){len=Math.min(total/rate,beat*8)}
 if(kind==='voice')len=Math.min(len,9.5);
 const aim=kind==='voice'?.115:kind==='drum'?.085:.057,amp=Math.min(2.0,aim/Math.max(.02,s.rms));
 source.connect(g).connect(p).connect(dest);envelope(g,t,len,kind==='drum'?.025:.095,amp,kind==='voice'?.30:.18);source.start(t,offset,len*rate);source.stop(t+len+.02);track(source,[g,p]);
 const label=kind==='voice'?'Voice / flute':kind==='drum'?'Organic rhythm':'Crystal / electronic';$('log').textContent=label+' · '+name.replace(/\.wav$/,'');
 });
}
function tickNewLayers(now){
 $('fluteStatus').textContent='Cedar flute: '+sampleBank.size+'/21 original notes ready.';
 if(!enriched||!reader){if(layerScene)clearNewLayers();return}
 if(currentMode!==stableMode){clearNewLayers();stableMode=currentMode;stableSince=now;return}
 if(now-stableSince<.42)return;
 const bpm=scores[currentMode].bpm,beat=60/bpm;
 if(!layerScene){layerScene={voice:gain(0),drum:gain(0),crystal:gain(0)};for(const k in layerScene){const b=layerScene[k];b.connect(mix);b.gain.setTargetAtTime(k==='crystal'?crystalMix:voiceMix,now,.14)}layerNext={voice:now+.14,drum:now,crystal:now+.30}}
 const spec=scenes[currentMode],token=sceneToken;
 for(const kind of ['voice','drum','crystal']){
 const arr=spec[kind];if(!arr?.length||now<layerNext[kind])continue;
 const i=lastUsed[currentMode+kind]||0,name=arr[i%arr.length];lastUsed[currentMode+kind]=i+1;
 const dur=meta[name]?.duration||4;
 // Align new samples to the existing note scheduler without changing its tempo.
 const when=nextBeat>=now?nextBeat:now+.035;
 const rate=kind==='drum'?Math.max(.5,Math.min(1.7,bpm/(bpms[name]||bpm))):kind==='voice'?Math.max(.84,Math.min(1.19,modePitch(name))):modePitch(name);
 const len=kind==='voice'?Math.min(9.5,dur/rate):kind==='drum'?Math.min(dur/rate,beat*8):beat*(name.includes('SingingStone')?4:2);
 const gap=kind==='voice'?rand(2,5):kind==='drum'?beat*rand(1,3):beat*rand(2,5);
 layerNext[kind]=when+len+gap;
 startLayer(name,kind,token,when);
 }
}
function select(mode){setAtlasSample({rgb:rgb[mode],brightness:.55,contrast:.55});$('now').textContent=scores[mode].name;document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});if(!active)currentMode=mode}
for(const [mode,score] of Object.entries(scores)){let b=document.createElement('button');b.className='mode';b.dataset.mode=mode;b.style.setProperty('--sw',palette[mode]);b.innerHTML='<span class="swatch"></span><strong>'+mode.toUpperCase()+'</strong><span>'+scenes[mode].mood+'</span>';b.onclick=()=>select(mode);$('grid').append(b)}
$('zip').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('status').textContent='Reading local archive…';try{const p=await indexZip(f);clearNewLayers();reader=p.b;entries=p.out;sampleCache.clear();pending.clear();loadedNames.clear();lastUsed={};const needed=new Set(Object.values(scenes).flatMap(s=>['voice','drum','crystal'].flatMap(k=>s[k]||[])));const found=[...needed].filter(n=>entries.has(n)).length;$('status').textContent=entries.size+' WAV files available · '+found+'/'+needed.size+' assigned to version 03.';}catch(err){$('status').textContent='Could not read archive: '+err.message}};
$('play').onclick=async()=>{if(await startAtlasSound(.6)){$('play').disabled=true;$('stop').disabled=false;}};
$('stop').onclick=()=>{fadeAtlasSound(.4);$('play').disabled=false;$('stop').disabled=true};
$('enhanced').onchange=e=>{enriched=e.target.checked;clearNewLayers();$('log').textContent=enriched?'Additional instruments enabled.':'Original composition only.';};
$('vol').oninput=e=>{voiceMix=Number(e.target.value);if(layerScene)for(const k of ['voice','drum'])layerScene[k].gain.setTargetAtTime(voiceMix,ctx.currentTime,.15)};
$('crystalVol').oninput=e=>{crystalMix=Number(e.target.value);if(layerScene)layerScene.crystal.gain.setTargetAtTime(crystalMix,ctx.currentTime,.15)};
$('auto').onchange=e=>{clearInterval(cycleTimer);if(e.target.checked){let i=0;const modes=Object.keys(scores);select(modes[i]);cycleTimer=setInterval(()=>select(modes[++i%modes.length]),15000)}};
select('violet');
