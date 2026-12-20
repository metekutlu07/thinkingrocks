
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
function loadSamples(){return Promise.resolve()}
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
function hz(semi){return (previewRoot()||tunedRoot()||65.4)*Math.pow(2,semi/12)}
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
 const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.4,.4));o.frequency.value=(previewRoot()||tunedRoot()||65.4)*ratio;o.connect(g).connect(p).connect(foundation);g.gain.linearRampToValueAtTime(amp,t+1.6);o.start();track(o,[g,p]);droneGains.push({o,ratio})}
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
 currentMode=mode;sceneSince=now;retunePreviewBed(now);const p=scores[mode],step=60/p.bpm/p.sub;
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
 tickSamples(now);
}
function ramp(value,duration){if(!ctx||!master)return;const now=ctx.currentTime,g=master.gain;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{const v=g.value;g.cancelScheduledValues(now);g.setValueAtTime(v,now)}g.linearRampToValueAtTime(value,now+Math.max(.02,duration))}
function stopNow(){clearSampleScene();clearTimeout(stopTimer);stopTimer=0;clearInterval(timer);active=false;if(master&&ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}const old=voices;voices=[];for(const o of old){try{o.stop()}catch{}try{o.disconnect()}catch{}}for(const n of stateBuses)try{n.disconnect()}catch{}stateBuses.clear();scene=null;droneGains=[];if(ctx?.state==='running')void ctx.suspend().catch(()=>{})}
async function startAtlasSound(duration=.9){wanted=true;clearTimeout(stopTimer);stopTimer=0;const id=++request;try{if(!ctx&&!init())return false;if(ctx.state!=='running')await ctx.resume();if(id!==request||!wanted||ctx.state!=='running')return false;if(!active){active=true;stepCounts={};bed();changeMode(targetMode,ctx.currentTime);timer=setInterval(tick,35)}ramp(.82,duration);return true}catch(e){if(id===request){stopNow();console.warn('Mineral Atlas audio unavailable',e)}return false}}
function fadeAtlasSound(duration=.42){wanted=false;++request;clearTimeout(stopTimer);if(!active){stopNow();return}ramp(0,duration);stopTimer=setTimeout(stopNow,duration*1000+30)}
function stopAtlasSound(){wanted=false;++request;stopNow()}
function atlasSoundStatus(){return {active,context:ctx?.state||'uninitialized',samples:sampleBank.size,profile:{mode:currentMode,target:targetMode,bpm:scores[currentMode].bpm,voices:voices.length,...lastTexture}}}



const scenes={"red": {"root": 7, "tempo": 140, "rhythm": ["SC_NS_126_perc_loop_handdrum_limp.wav", "SC_NS_126_perc_loop_handdrum_off.wav"], "phrase": ["SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav"], "mood": "Hand drum / chant"}, "orange": {"root": 9, "tempo": 150, "rhythm": ["SC_NS_150_perc_loop_handdrum_overtone.wav"], "phrase": ["SC_NS_150_vocal_chant_lower_builder_Amaj.wav"], "mood": "Drum / warm voice"}, "yellow": {"root": 0, "tempo": 100, "bed": ["TL_Synth_Bells_Loops_Tape_TychoMallet_02_100_C.wav", "TL_Synth_Bells_Loops_Tape_TychoMallet_10_100_C.wav"], "rhythm": ["SC_NS_100_perc_loop_shells_shaker_build.wav"], "mood": "Mallets / shell rattles"}, "green": {"root": 5, "tempo": 105, "bed": ["SC_CVET_105_synth_wet_modular_pad_Fm.wav"], "phrase": ["SC_NS_flute_riff_mystic_Fmin.wav"], "mood": "Wet modular / flute"}, "cyan": {"root": 9, "tempo": 110, "bed": ["SC_CVET_110_synth_octave_arp_bubbles_Am.wav"], "phrase": ["TRKTRN_LJSE_Phrase_Synth_Timeandspace_Amin.wav"], "mood": "Aquatic arpeggio / synthesis"}, "blue": {"root": 0, "tempo": 70, "bed": ["ASTB_90_kit_realm_keys_Cmin.wav"], "phrase": ["SC_CVET_81_vocal_echolocation_Cm.wav"], "mood": "Deep keys / echolocation"}, "violet": {"root": 10, "tempo": 140, "phrase": ["SC_NS_140_vocal_riff_higher_glow_Bbmin.wav"], "mood": "Higher vocal / electronic bells"}, "pink": {"root": 3, "tempo": 140, "phrase": ["SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav", "SC_NS_140_vocal_fx_lower_possibility_reverb_Ebmaj.wav"], "mood": "Voice / soft electronics"}, "white": {"root": 0, "tempo": 90, "bed": ["Tape_SingingStone_01_90_C.wav", "Tape_SingingStone_02_90_C.wav", "Tape_SingingStone_05_90_C.wav"], "phrase": ["SC_UZ_synth_one_shot_raindrop_sine_mid_C.wav"], "mood": "Singing stone / water"}, "black": {"root": 5, "tempo": 45, "bed": ["SC_CVET_105_synth_wet_modular_pad_Fm.wav"], "mood": "Dark pad / low oscillators"}};
const meta=[{"name": "ASTB_120_fx_blazer.wav", "duration": 8.0, "sample_rate": "44100", "channels": 2}, {"name": "ASTB_90_drum_nitro_percussion.wav", "duration": 5.333, "sample_rate": "44100", "channels": 2}, {"name": "ASTB_90_kit_realm_keys_Cmin.wav", "duration": 10.667, "sample_rate": "44100", "channels": 2}, {"name": "ASTB_90_kit_void_full_Fmin.wav", "duration": 10.667, "sample_rate": "44100", "channels": 2}, {"name": "MNT_LR_100_modular_loop_glass_C.wav", "duration": 9.6, "sample_rate": "44100", "channels": 2}, {"name": "MNT_LR_75_atmosphere_loop_whirlpool_foam_C.wav", "duration": 25.6, "sample_rate": "44100", "channels": 2}, {"name": "MNT_LR_75_atmosphere_loop_whirlpool_glisten_C.wav", "duration": 12.8, "sample_rate": "44100", "channels": 2}, {"name": "MagicalTwinkle_S08CT.107.wav", "duration": 4.389, "sample_rate": "96000", "channels": 2}, {"name": "MagicalTwinkle_S08CT.108.wav", "duration": 9.376, "sample_rate": "96000", "channels": 2}, {"name": "SC_CVET_105_synth_wet_modular_pad_Fm.wav", "duration": 9.143, "sample_rate": "44100", "channels": 2}, {"name": "SC_CVET_110_synth_octave_arp_bubbles_Am.wav", "duration": 4.364, "sample_rate": "44100", "channels": 2}, {"name": "SC_CVET_114_synth_octave_arp_bubbles_Em.wav", "duration": 4.211, "sample_rate": "44100", "channels": 2}, {"name": "SC_CVET_72_fx_analogue_lazer.wav", "duration": 6.667, "sample_rate": "44100", "channels": 2}, {"name": "SC_CVET_81_vocal_echolocation_Cm.wav", "duration": 11.852, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_100_perc_loop_shells_shaker_build.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_126_perc_loop_handdrum_limp.wav", "duration": 7.619, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_126_perc_loop_handdrum_off.wav", "duration": 7.619, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_chant_lower_driving_Gmaj.wav", "duration": 6.867, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_chant_lower_major_tones_Ebmaj.wav", "duration": 3.429, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_chant_lower_march_Gbmaj.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_chant_lower_with_drums_Gmin.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_fx_lower_possibility_reverb_Ebmaj.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_140_vocal_riff_higher_glow_Bbmin.wav", "duration": 6.857, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_150_perc_loop_handdrum_overtone.wav", "duration": 3.2, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_150_vocal_chant_lower_builder_Amaj.wav", "duration": 3.2, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_150_vocal_chant_lower_huge_Ebmaj.wav", "duration": 12.8, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_150_vocal_riff_lower_exclaim_energy_distorted_Bbmin.wav", "duration": 3.2, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_90_songstarter_market_exclaim_Eb.wav", "duration": 5.333, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_92_perc_loop_shells_radio.wav", "duration": 10.435, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_barrel_roll_Dmaj.wav", "duration": 4.159, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_birds_big_D.wav", "duration": 3.896, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_defeat_F#.wav", "duration": 3.609, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_dramatic_Emaj.wav", "duration": 2.23, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_mystic_Fmin.wav", "duration": 8.812, "sample_rate": "44100", "channels": 2}, {"name": "SC_NS_flute_riff_trill_fast_D.wav", "duration": 3.907, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_120_synth_loop_serum_pufferfish_group_Amin.wav", "duration": 16.0, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_125_synth_loop_moog_arp_splash_F#maj.wav", "duration": 7.68, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_150_synth_loop_serum_tidal_passage_group_full_Amin.wav", "duration": 12.8, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_70_drums_loop_analog_full_pulsar_drift_C.wav", "duration": 13.714, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_coral_glide_C.wav", "duration": 6.0, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_moog_flash_F#maj.wav", "duration": 9.6, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_moog_glisten_F#maj.wav", "duration": 8.92, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_moog_reflection_F#maj.wav", "duration": 7.68, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_raindrop_sine_mid_C.wav", "duration": 8.0, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_serum_pufferfish_drum_high.wav", "duration": 2.0, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_sylenth_kelp_forest_C9.wav", "duration": 3.0, "sample_rate": "44100", "channels": 2}, {"name": "SC_UZ_synth_one_shot_sylenth_tides_Cmaj7.wav", "duration": 8.0, "sample_rate": "44100", "channels": 2}, {"name": "SOULSURPLUS_celestial_synth_melodic_loop_4_sequence_arpeggio_ambient_95_bpm_Ebmin.wav", "duration": 10.105, "sample_rate": "44100", "channels": 2}, {"name": "SOULSURPLUS_celestial_synth_one_shot_chord_spring_vibrato_Bb13.wav", "duration": 1.437, "sample_rate": "44100", "channels": 2}, {"name": "TL_Glockenspiel_Loops_Tape_Celeste_05_110_C.wav", "duration": 17.455, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_03_80_C.wav", "duration": 24.0, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_03_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_04_110_C.wav", "duration": 17.455, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_05_120_C.wav", "duration": 12.0, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_06_110_C.wav", "duration": 17.455, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_KalimbaFX_06_120_C.wav", "duration": 16.0, "sample_rate": "44100", "channels": 2}, {"name": "TL_Kalimba_Loops_Tape_Kalimba_09_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, {"name": "TL_Synth_Bells_Loops_Tape_TychoMallet_01_100_C.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, {"name": "TL_Synth_Bells_Loops_Tape_TychoMallet_02_100_C.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, {"name": "TL_Synth_Bells_Loops_Tape_TychoMallet_10_100_C.wav", "duration": 19.2, "sample_rate": "44100", "channels": 2}, {"name": "TRKTRN_LJSE_Phrase_Synth_Timeandspace_Amin.wav", "duration": 4.005, "sample_rate": "44100", "channels": 2}, {"name": "Tape_SingingStone_01_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, {"name": "Tape_SingingStone_02_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}, {"name": "Tape_SingingStone_05_90_C.wav", "duration": 21.333, "sample_rate": "44100", "channels": 2}];
const palette={red:'#d54147',orange:'#dc8234',yellow:'#f1d24a',green:'#56a56a',cyan:'#42bcc4',blue:'#355ab2',violet:'#8456c5',pink:'#dc87b5',white:'#e9e9d8',black:'#232427'};
const rgb={red:[220,45,36],orange:[240,120,30],yellow:[235,220,40],green:[45,190,85],cyan:[25,205,220],blue:[38,62,220],violet:[135,57,185],pink:[224,110,182],white:[220,220,220],black:[20,20,20]};
const originalBpm=Object.fromEntries(Object.entries(scores).map(([m,s])=>[m,s.bpm]));
let reader=null,entries=new Map(),sampleCache=new Map(),pending=new Map(),sceneToken=0,layerScene=null,stableMode=null,stableSince=0,cycleTimer=0,layerNext={},lastUsed={},loadedNames=new Set(),sampleMix=.70,enriched=true,selected='violet';
const $=id=>document.getElementById(id);
function previewRoot(){if(!enriched||!reader)return 0;return 65.406*Math.pow(2,scenes[currentMode].root/12)}
function retunePreviewBed(t){for(const {o,ratio} of droneGains)o.frequency.setTargetAtTime((previewRoot()||65.4)*ratio,t,.3)}
function updateTempo(){for(const mode in scores)scores[mode].bpm=enriched&&reader?scenes[mode].tempo:originalBpm[mode];if(active){nextBeat=ctx.currentTime+.02;retunePreviewBed(ctx.currentTime)}}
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
function clearSampleScene(){sceneToken++;if(layerScene&&ctx){const bus=layerScene;try{bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setTargetAtTime(0,ctx.currentTime,.12);setTimeout(()=>{try{bus.disconnect()}catch{}},800)}catch{}}layerScene=null;stableMode=null;layerNext={};}
function startSample(name,kind,token,when){
 const dest=layerScene;if(!dest||!name)return;
 decodeSample(name).then(s=>{if(!s||token!==sceneToken||!active||!enriched||!dest)return;const now=ctx.currentTime;
 const t=Math.max(now+.025,when),source=ctx.createBufferSource(),g=gain(0),p=pan(kind==='phrase'?rand(-.18,.18):rand(-.32,.32));source.buffer=s.buf;
 let rate=1;if(kind==='rhythm'){const m=name.match(/SC_NS_(\d+)_/);if(m){const ratio=scores[currentMode].bpm/Number(m[1]);if(ratio>.82&&ratio<1.20)rate=ratio;}}source.playbackRate.value=rate;
 const len=s.buf.duration/rate,aim=kind==='bed'?.052:kind==='rhythm'?.071:.077,amp=Math.min(1.15,aim/Math.max(.018,s.rms));
 source.connect(g).connect(p).connect(dest);envelope(g,t,len,kind==='rhythm'?.035:.22,amp,kind==='phrase'?.24:.42);source.start(t);source.stop(t+len+.02);track(source,[g,p]);$('log').textContent=(kind==='phrase'?'Phrase':kind==='bed'?'Texture':'Rhythm')+' · '+name;
 })
}
function tickSamples(now){
 if(!enriched||!reader){if(layerScene)clearSampleScene();return}
 if(currentMode!==stableMode){clearSampleScene();stableMode=currentMode;stableSince=now;return}
 // Colour sampling remains instant in the electronic engine. Samples require
 // a longer residence to avoid chatter, half-phrases and overlapping voices.
 if(now-stableSince<.9)return;
 if(!layerScene){layerScene=gain(0);layerScene.connect(mix);layerScene.gain.linearRampToValueAtTime(sampleMix,now+.65);layerNext={bed:now,rhythm:now+.3,phrase:now+2.2};}
 const spec=scenes[currentMode],token=sceneToken;
 for(const kind of ['bed','rhythm','phrase']){
  const arr=spec[kind];if(!arr?.length||now<layerNext[kind])continue;
  const name=arr[(lastUsed[currentMode+kind]||0)%arr.length];lastUsed[currentMode+kind]=(lastUsed[currentMode+kind]||0)+1;
  const dur=meta.find(x=>x.name===name)?.duration||5;
  layerNext[kind]=now+dur+(kind==='phrase'?rand(12,21):kind==='rhythm'?rand(1.1,3):rand(2,5));
  startSample(name,kind,token,now+.04);
 }
}
function select(mode){selected=mode;setAtlasSample({rgb:rgb[mode],brightness:.55,contrast:.55});$('now').textContent=scores[mode].name;document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode))});if(!active)currentMode=mode}
for(const [mode,score] of Object.entries(scores)){let b=document.createElement('button');b.className='mode';b.dataset.mode=mode;b.style.setProperty('--sw',palette[mode]);b.innerHTML='<span class="swatch"></span><strong>'+mode.toUpperCase()+'</strong><span>'+scenes[mode].mood+'</span>';b.onclick=()=>select(mode);$('grid').append(b)}
$('zip').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('status').textContent='Reading local archive…';try{const p=await indexZip(f);clearSampleScene();reader=p.b;entries=p.out;sampleCache.clear();pending.clear();loadedNames.clear();updateTempo();const needed=new Set(Object.values(scenes).flatMap(s=>['bed','rhythm','phrase'].flatMap(k=>s[k]||[])));const found=[...needed].filter(n=>entries.has(n)).length;$('status').textContent=entries.size+' WAV files available · '+found+'/'+needed.size+' assigned to this study. Decoded on demand.';if(active){stableMode=null}}catch(err){$('status').textContent='Could not read archive: '+err.message}}
$('play').onclick=async()=>{if(await startAtlasSound(.6)){$('play').disabled=true;$('stop').disabled=false;updateTempo();}};
$('stop').onclick=()=>{fadeAtlasSound(.4);$('play').disabled=false;$('stop').disabled=true};
$('enhanced').onchange=e=>{enriched=e.target.checked;clearSampleScene();updateTempo();if(active)changeMode(targetMode,ctx.currentTime)};
$('vol').oninput=e=>{sampleMix=Number(e.target.value);if(layerScene)layerScene.gain.setTargetAtTime(sampleMix,ctx.currentTime,.15)};
$('auto').onchange=e=>{clearInterval(cycleTimer);if(e.target.checked){let i=0;const modes=Object.keys(scores);select(modes[i]);cycleTimer=setInterval(()=>select(modes[++i%modes.length]),16000)}};
select('violet');
