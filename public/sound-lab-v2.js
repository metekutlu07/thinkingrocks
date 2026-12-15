// Lithic Breath: original procedural soundscape. No recordings or borrowed melodies.
let ctx,master,bus,voices=[],timer,active=false,epoch=0,phraseAt=0,crystalAt=0,pulseAt=0,harmonyAt=0,harmonyIndex=0,droneGains=[],noiseBuffer,unlocking=false,installed=false;
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function gain(v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function pan(x){if(!ctx.createStereoPanner)return gain(1);const p=ctx.createStereoPanner();p.pan.value=x;return p}
function noise(){const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
function voice(freq,type,level,when,duration,attack,release,dest,position=0){const o=ctx.createOscillator(),g=gain(),p=pan(position);o.type=type;o.frequency.value=freq;o.connect(g).connect(p).connect(dest);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(level,when+attack);g.gain.setValueAtTime(level,Math.max(when+attack,when+duration-release));g.gain.linearRampToValueAtTime(0,when+duration);o.start(when);o.stop(when+duration+.03);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();p.disconnect()};return o}
function init(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}ctx=new AC();master=gain(0);const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;master.connect(limiter).connect(ctx.destination);bus=gain(.65);bus.connect(master);
noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
const ir=ctx.createBuffer(2,ctx.sampleRate*5.2,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*.35}const reverb=ctx.createConvolver();reverb.buffer=ir;const wet=gain(.43);bus.connect(reverb).connect(wet).connect(master);return true}
// Stable lithic fundamental, slowly changing upper partials, no metrical loop.
function bed(){
 const now=ctx.currentTime;droneGains=[];harmonyIndex=0;
 for(const [f,v] of [[55,.045],[110,.039],[165,.026],[220,.014],[261.63,.011],[293.66,.011],[329.63,.012],[392,.009]]){
  const o=ctx.createOscillator(),g=gain(0),p=pan(rand(-.55,.55));o.frequency.value=f+rand(-.16,.16);o.connect(g).connect(p).connect(bus);
  g.gain.linearRampToValueAtTime(v,now+rand(2,5));o.start();voices.push(o);droneGains.push({g,v});
  const l=ctx.createOscillator(),lg=gain(v*.16);l.frequency.value=rand(.018,.055);l.connect(lg).connect(g.gain);l.start();voices.push(l);
 }
 const n=noise(),f=filter('lowpass',820),g=gain(0);n.connect(f).connect(g).connect(bus);g.gain.linearRampToValueAtTime(.011,now+5);n.start();voices.push(n);
}
function harmony(now){
 const patterns=[[1,1,1,.6,1,.15,.25,.5],[1,.8,.55,1,.15,1,.5,.75],[.8,1,.8,.7,.5,.25,1,.9],[1,1,.75,.7,.9,.35,.15,.4]];
 harmonyIndex=(harmonyIndex+1)%patterns.length;const weights=patterns[harmonyIndex];
 droneGains.forEach(({g,v},i)=>{g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(v*weights[i],now,3.7)});
 harmonyAt=now+rand(17,29)
}
// Breath-shaped additive reedless flute model with continuous vibrato, pressure and pitch bends.
function flute(f,t,d,p,accent=1,bend=-25){
 const g=gain(0),b=filter('lowpass',1900),position=pan(p),a=rand(.16,.42),r=Math.min(d*.48,rand(.35,.8));
 g.connect(b).connect(position).connect(bus);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.72*accent,t+a);g.gain.linearRampToValueAtTime(accent,t+d*.55);g.gain.linearRampToValueAtTime(.66*accent,t+d-r*.55);g.gain.linearRampToValueAtTime(0,t+d);
 b.frequency.setValueAtTime(1250,t);b.frequency.linearRampToValueAtTime(2450,t+a+.15);b.frequency.linearRampToValueAtTime(1350,t+d);
 const vibrato=ctx.createOscillator(),vg=gain(0);vibrato.frequency.value=rand(4.1,5.1);vibrato.connect(vg);vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(rand(10,21),t+d*.48);vg.gain.linearRampToValueAtTime(5,t+d);vibrato.start(t);vibrato.stop(t+d+.05);voices.push(vibrato);vibrato.onended=()=>{voices=voices.filter(v=>v!==vibrato);vibrato.disconnect();vg.disconnect()};
 for(const [h,level] of [[1,.051],[2,.014],[3,.006],[4,.0018],[5,.001]]){
  const o=ctx.createOscillator(),amp=gain(level);o.frequency.value=f*h;o.detune.setValueAtTime(bend,t);o.detune.linearRampToValueAtTime(rand(-3,3),t+a+.06);o.detune.linearRampToValueAtTime(rand(-11,-3),t+d);vg.connect(o.detune);o.connect(amp).connect(g);o.start(t);o.stop(t+d+.03);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();amp.disconnect()};
 }
 const n=noise(),bp=filter('bandpass',f*3.1,1.05),ng=gain(0);ng.gain.setValueAtTime(.033,t);ng.gain.linearRampToValueAtTime(.016,t+a+.12);ng.gain.linearRampToValueAtTime(.027,t+d-r*.5);n.connect(bp).connect(ng).connect(g);n.start(t);n.stop(t+d+.08);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();bp.disconnect();ng.disconnect();g.disconnect();b.disconnect();position.disconnect()};
}
function phrase(now){
 // Original minor-pentatonic motifs, not a reconstruction of Cherokee repertoire.
 const notes=[220,261.63,293.66,329.63,392,440];
 const motifs=[[[0,1.5],[1,.65],[2,1.15],[3,2.4],[2,1.65],[1,2.1]],[[3,1.2],[4,.6],[5,1.85],[4,1.2],[3,2.6]],[[2,1.7],[1,.65],[0,2.3],[1,.8],[2,1.4],[0,2.6]],[[0,2.2],[2,1.25],[3,.7],[2,1.5],[1,2.25]]];
 let t=now+.12;const p=rand(-.35,.35),pace=rand(.88,1.17);for(const [i,len] of pick(motifs)){const d=len*pace;flute(notes[i],t,d,p+rand(-.12,.12),rand(.64,1),rand(-38,-12));t+=d+rand(.08,.38)}
 phraseAt=t+rand(6,14);
}
function crystal(now){
 const f=pick([440,523.26,587.32,659.26,784]);const p=rand(-.8,.8),d=rand(4,7);
 for(const [ratio,amp] of [[1,.012],[2.01,.0038],[3.007,.0015]])voice(f*ratio,'sine',amp,now+.03,d/Math.sqrt(ratio),.36,Math.max(.5,d/Math.sqrt(ratio)-.5),bus,p);
 crystalAt=now+rand(4,10)
}
function pulse(now){
 const t=now+.04;const n=noise(),f=filter('lowpass',180),g=gain(0),p=pan(rand(-.22,.22));n.connect(f).connect(g).connect(p).connect(bus);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.7);n.start(t);n.stop(t+.8);voices.push(n);n.onended=()=>{voices=voices.filter(v=>v!==n);n.disconnect();f.disconnect();g.disconnect();p.disconnect()};
 voice(82.5,'sine',.009,t,.65,.045,.58,bus);pulseAt=now+rand(4,12)
}
function tick(){if(!active||ctx.state!=='running')return;const now=ctx.currentTime;if(now>=phraseAt)phrase(now);if(now>=crystalAt)crystal(now);if(now>=pulseAt)pulse(now);if(now>=harmonyAt)harmony(now)}
let labPlaying=false,labStart=0;
function wanted(){return labPlaying&&!document.hidden}
function stop(){if(!active)return;active=false;clearInterval(timer);const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(0,now,.16);const old=voices.slice();voices=[];for(const o of old)try{o.stop()}catch{}}
async function sync(gesture=false){if(!wanted()){stop();return}if(unlocking)return;if(!ctx&&!gesture)return;unlocking=true;try{if(!ctx&&!init())return;if(ctx.state!=='running'){if(!gesture)return;await ctx.resume()}if(!wanted()||ctx.state!=='running'||active)return;active=true;const now=ctx.currentTime;labStart=now;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(.85,now,.7);bed();phraseAt=now+1.1;crystalAt=now+3;pulseAt=now+8;harmonyAt=now+18;timer=setInterval(tick,250)}catch(e){stop();console.warn('Lithic Breath audio unavailable',e)}finally{unlocking=false}}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',()=>void sync(true),{capture:true,passive:true});document.addEventListener('touchend',()=>{if(wanted())prepareSoundscape()},{passive:true});document.addEventListener('click',()=>void sync(true));document.addEventListener('keydown',()=>void sync(true));document.addEventListener('public-preferences',()=>void sync(true));document.addEventListener('visibilitychange',()=>void sync());new MutationObserver(()=>void sync()).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',stop);window.addEventListener('pageshow',()=>void sync());}
export function prepareSoundscape(){if(localStorage.getItem('tr-sound')!=='on')return;try{if(!ctx&&!init())return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,128,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0);const resume=ctx.resume();Promise.resolve(resume).then(()=>sync()).catch(e=>console.warn('Audio unlock failed',e));}catch(e){console.warn('Audio preparation failed',e)}}
export function startSoundscape(){return sync(true)}
export function opticalResonance(x,strength){if(!active||strength<.3||ctx.currentTime-epoch<3)return;epoch=ctx.currentTime;voice(330+110*x,'sine',.008*strength,epoch,2.5,.55,1.8,bus,x*2-1)}

export function playLab(){labPlaying=true;return sync(true)}
export function stopLab(){labPlaying=false;if(!ctx)return;stop();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(0,ctx.currentTime)}
export function labStatus(){return {active,ready:active,elapsed:active?ctx.currentTime-labStart:0}}
