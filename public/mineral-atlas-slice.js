import {sharedAudioContext} from '/audio-context.js';
import {profiles} from '/atlas-slice-profiles.js';
import {readClip,hasBank} from '/atlas-slice-bank.js';
import {classifyAtlasColour} from '/mineral-atlas-sound.js?v=8';
let waveformAnalyser,waveformData,sampleGate,samplePresent=true,gateMotion=null;
let cache4=new Map(),pending4=new Map(),cedar4=[],cedarPromise=null,nctx=null,master4=null,timer4=null,active4=false,generation4=0,current4=null,loading4=false,target='violet',targetSince=0,pendingMode=null,stopTimer4=0,startRequest4=0;
const volumes4={voice:1,drum:.9,crystal:1,elec:.4};
const sourceNotes=[76.77,67.08,69.04,71.25,72.9,74.73,77.88];
const midi4=n=>440*Math.pow(2,(n-69)/12);
function g4(v=0){const n=nctx.createGain();n.gain.value=v;return n}
function set4(g,v,t,tau=.08){if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}g.setTargetAtTime(v,t,tau)}
function init4(){if(nctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio is unavailable');nctx=sharedAudioContext();master4=g4(.78);const c=nctx.createDynamicsCompressor();c.threshold.value=-12;c.knee.value=9;c.ratio.value=5;c.attack.value=.004;c.release.value=.15;waveformAnalyser=nctx.createAnalyser();waveformAnalyser.fftSize=256;waveformData=new Uint8Array(256);sampleGate=g4(samplePresent?1:0);master4.connect(c).connect(sampleGate).connect(waveformAnalyser).connect(nctx.destination)}
function rms4(buf){let sum=0,n=0;for(let ch=0;ch<buf.numberOfChannels;ch++){const a=buf.getChannelData(ch);for(let i=0;i<a.length;i+=12){sum+=a[i]*a[i];n++}}return Math.sqrt(sum/Math.max(1,n))}
async function decode4(name){if(cache4.has(name))return cache4.get(name);if(pending4.has(name))return pending4.get(name);const promise=(async()=>{const clip=await readClip(name);if(!clip)throw Error('Local recording unavailable');let bytes=await clip.bytes.arrayBuffer();if(clip.method===8)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();const buf=await nctx.decodeAudioData(bytes);const result={buf,rms:rms4(buf)};cache4.set(name,result);return result})().finally(()=>pending4.delete(name));pending4.set(name,promise);return promise}
async function loadCedar4(){if(cedarPromise)return cedarPromise;cedarPromise=(async()=>{for(const i of [2,3,4,5,6,7,1]){const r=await fetch('/assets/cedar-flute/WhiteCedarFlute_Note'+i+'.wav');if(!r.ok)continue;const buf=await nctx.decodeAudioData(await r.arrayBuffer());cedar4.push({buf,rms:rms4(buf),offset:.08,duration:Math.max(.15,buf.duration-.15),midi:sourceNotes[i-1]})}})().catch(()=>{});return cedarPromise}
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
 
}
function synth4(s,midi,t,d,amp,type='triangle',cut=1500,pan=0){const o=nctx.createOscillator(),g=g4(),p=stereo4(pan),f=nctx.createBiquadFilter();o.type=type;o.frequency.value=midi4(midi);f.type='lowpass';f.frequency.value=cut;o.connect(f).connect(g).connect(p).connect(s.bus.elec);envelope4(g,t,d,amp,.012,d*.7);o.start(t);o.stop(t+d+.02);track4(s,o,[g,p,f])}
function cedarNote4(s,t,midi,d){if(!cedar4.length)return;const find=cedar4.map(a=>({a,dist:Math.abs(a.midi-midi)})).sort((a,b)=>a.dist-b.dist)[0].a;const rate=Math.pow(2,(midi-find.midi)/12),len=Math.min(d,find.duration/rate);clip4(s,find,'voice',t,find.offset,len,rate,Math.min(1.7,.105/Math.max(.025,find.rms)),.045,.16,.22);}

function tickBeat4(s,n,t){const p=s.spec,b=60/p.bpm,k=n%8,root=p.root;for(const l of p.layers)if(n%l.every===l.at)layer4(s,l,t);
 // No extra electronic track in orange, yellow, violet or white. Other
 // colours get a small, isolated procedural accent only, not a third loop.
 if(s.mode==='red'&&k===0)synth4(s,root,t,b*.65,.07,'sawtooth',460);
 if(s.mode==='cyan'&&k===4)synth4(s,root,t,b*.75,.05,'triangle',950);
 if(s.mode==='black'&&k===0)synth4(s,root-12,t,b*2,.09,'sine',350);
 // Cedar flute is reserved for the spaces between two lead phrases, never red/orange.
 if((s.mode==='green'||s.mode==='pink')&&[12,14,28,30].includes(n%32))cedarNote4(s,t,root+24+p.flute[Math.floor(n/2)%p.flute.length],b*1.1);
}
function tick4(){if(!active4||nctx.state!=='running')return;const now=nctx.currentTime;
 if(target!==current4?.mode&&target!==pendingMode&&!loading4&&performance.now()-targetSince>=220)void choose4(target);
 if(!current4)return;const s=current4,beat=60/s.spec.bpm;if(s.t<now-.3){const skip=Math.ceil((now-s.t)/beat);s.n+=skip;s.t+=skip*beat;}let count=0;while(s.t<now+.17&&count++<4){tickBeat4(s,s.n++,s.t);s.t+=beat}}
async function choose4(mode){if(!active4||loading4)return;const token=++generation4,profile=profiles[mode];loading4=true;pendingMode=mode;
 try{await Promise.all(profile.layers.map(l=>decode4(l.file)));if(token!==generation4||!active4)return;if(mode!==target&&current4)return;const old=current4;current4=createScene4(mode);retire4(old);if(mode==='green'||mode==='pink')void loadCedar4();document.body.dataset.atlasSonicState=mode;document.body.dataset.atlasSonicTempo=String(profile.bpm);tick4()}catch(e){if(token===generation4){console.warn('Atlas study could not decode',e);targetSince=performance.now()+1500}}finally{if(token===generation4){loading4=false;pendingMode=null}}}
export function setAtlasSample(sample){if(!sample)return;const next=classifyAtlasColour(sample.rgb);if(next!==target){target=next;targetSince=performance.now()}}
export function unlockAtlasSound(){try{init4();if(nctx.state!=='running')void nctx.resume().catch(()=>{})}catch(e){console.warn('Audio activation unavailable',e)}}
export async function startAtlasSound(duration=.85){clearTimeout(stopTimer4);const request=++startRequest4;try{init4();await nctx.resume();if(nctx.state!=='running'||!await hasBank()||request!==startRequest4)return false;if(!active4){active4=true;master4.gain.setValueAtTime(0,nctx.currentTime);clearInterval(timer4);timer4=setInterval(tick4,35);await choose4(target)}if(request!==startRequest4)return false;if(!current4){stopAtlasSound();return false}set4(master4.gain,.78,nctx.currentTime,Math.max(.03,duration/3));return true}catch(e){console.warn('Atlas trial unavailable',e);stopAtlasSound();return false}}
function stopNow4(){++startRequest4;++generation4;active4=false;loading4=false;pendingMode=null;clearInterval(timer4);clearTimeout(stopTimer4);const old=current4;current4=null;retire4(old);if(nctx){master4.gain.cancelScheduledValues(nctx.currentTime);master4.gain.setValueAtTime(0,nctx.currentTime);void nctx.suspend().catch(()=>{})}}
export function fadeAtlasSound(duration=.42){if(!nctx)return;++startRequest4;clearTimeout(stopTimer4);const g=master4.gain,now=nctx.currentTime;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else g.cancelScheduledValues(now);g.linearRampToValueAtTime(0,now+Math.max(.02,duration));stopTimer4=setTimeout(stopNow4,duration*1000+25)}
export function stopAtlasSound(){stopNow4()}
export function atlasSoundStatus(){return {active:active4,context:nctx?.state||'uninitialized',samples:cache4.size,profile:{mode:current4?.mode,target,bpm:current4?.spec.bpm}}}


export function setAtlasPresence(inside){
 inside=!!inside;if(inside===samplePresent)return;samplePresent=inside;
 if(!sampleGate||!nctx)return;const now=nctx.currentTime,g=sampleGate.gain,target=inside?1:0;
 const smooth=t=>t*t*(3-2*t);
 let from=inside?0:1;
 if(gateMotion){const m=gateMotion,f=Math.max(0,Math.min(1,(now-m.time)/m.duration))*8,k=Math.min(7,Math.floor(f)),fraction=f-k;
  const progress=smooth(k/8)+(smooth((k+1)/8)-smooth(k/8))*fraction;from=m.from+(m.to-m.from)*progress;}
 if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else g.cancelScheduledValues(now);
 g.setValueAtTime(from,now);const duration=inside?1.05:.95;gateMotion={from,to:target,time:now,duration};
 for(let i=1;i<=8;i++){const t=i/8;g.linearRampToValueAtTime(from+(target-from)*smooth(t),now+duration*t)}
}
export function atlasWaveform(){if(!active4||!waveformAnalyser)return null;waveformAnalyser.getByteTimeDomainData(waveformData);return waveformData}
