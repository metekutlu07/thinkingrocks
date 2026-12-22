import {sharedAudioContext} from '/audio-context.js';
// Route-aware music: fixed soundtrack on public pages, interactive Lithic Breath in the Atlas.
// The sound engine must never block the visual route from loading.
let atlasRouter=null,lastAtlasSample=null,atlasRequest=0,atlasPresent=false;
const atlasRouterReady=import('/atlas-audio-router.js?v=7').then(m=>{atlasRouter=m;m.setAtlasPresence(atlasPresent);if(lastAtlasSample)m.setAtlasSample(lastAtlasSample);return m}).catch(e=>{console.warn('Optional Atlas sound unavailable',e);return null});
export function setAtlasSample(sample){lastAtlasSample=sample;atlasRouter?.setAtlasSample(sample)}
export function setAtlasPresence(inside){atlasPresent=!!inside;atlasRouter?.setAtlasPresence(atlasPresent)}
export function atlasWaveform(){return atlasRouter?.atlasWaveform()||null}
export function atlasSoundStatus(){return atlasRouter?.atlasSoundStatus()||{active:false}}
async function startAtlasSound(duration){const id=++atlasRequest,m=atlasRouter||await atlasRouterReady;if(id!==atlasRequest||!m)return false;return m.startAtlasSound(duration)}
function fadeAtlasSound(duration){++atlasRequest;atlasRouter?.fadeAtlasSound(duration)}
function stopAtlasSound(){++atlasRequest;atlasRouter?.stopAtlasSound()}
let audio,homeCtx,homeGain,installed=false,mode='',homeTimer=0,homeRamp=0,routeReady=!document.documentElement.classList.contains('tr-route-boot'),routeLeaving=false;
function enabled(){try{return localStorage.getItem('tr-sound')==='on'}catch{return false}}
function isAtlas(){return document.body.dataset.publicView==='minerals'}
export function isListeningDiary(url=location){
 return url.pathname.replace(/\/$/,'')==='/appalachian-diaries'&&new URLSearchParams(url.search).get('entry')==='011';
}
function wanted(){return enabled()&&!isListeningDiary()&&!document.hidden&&document.body.classList.contains('archive-page')&&routeReady&&!routeLeaving}
function player(){
 if(audio)return audio;
 const primed=window.__trPrimedHome;
 if(primed){audio=primed.audio;homeCtx=primed.ctx;homeGain=primed.gain;delete window.__trPrimedHome;return audio}
 audio=new Audio('/assets/stable-audio-01.wav');audio.loop=true;audio.preload='auto';audio.volume=0;
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){homeCtx=sharedAudioContext();const input=homeCtx.createMediaElementSource(audio);homeGain=homeCtx.createGain();homeGain.gain.value=0;input.connect(homeGain).connect(homeCtx.destination);audio.volume=1}}catch{homeCtx=null;homeGain=null;audio.volume=0}
 return audio
}
function rampHome(to,seconds){
 if(!audio)return;cancelAnimationFrame(homeRamp);
 if(homeGain&&homeCtx){const g=homeGain.gain,t=homeCtx.currentTime;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}g.linearRampToValueAtTime(to,t+Math.max(.02,seconds));return}
 const from=audio.volume,t0=performance.now();function step(now){const p=Math.min(1,(now-t0)/(seconds*1000||1));audio.volume=from+(to-from)*p;if(p<1)homeRamp=requestAnimationFrame(step)}homeRamp=requestAnimationFrame(step)
}
function fadeHome(seconds=.42){clearTimeout(homeTimer);if(!audio)return;rampHome(0,seconds);homeTimer=setTimeout(()=>{if(mode!=='home'||!wanted())audio.pause()},seconds*1000+25)}
function stopEverything(immediate=false){mode='';if(immediate){clearTimeout(homeTimer);cancelAnimationFrame(homeRamp);audio?.pause();if(homeGain&&homeCtx){homeGain.gain.cancelScheduledValues(homeCtx.currentTime);homeGain.gain.setValueAtTime(0,homeCtx.currentTime)}stopAtlasSound()}else{fadeHome(.28);fadeAtlasSound(.28)}}
function sync(duration=.85){
 if(!wanted()){
  if(isListeningDiary()){if(mode||audio&&!audio.paused)stopEverything(true)}
  else if(mode)stopEverything(document.hidden);
  return
 }
 const next=isAtlas()?'atlas':'home',changing=mode!==next;mode=next;
 if(next==='atlas'){
  if(changing)fadeHome(.25);
  if(changing||!atlasSoundStatus().active)void startAtlasSound(duration).then(ok=>{if(mode==='atlas'&&wanted())document.body.dataset.atlasSound=ok?'playing':'awaiting-gesture'});
  return
 }
 if(changing)fadeAtlasSound(.25);clearTimeout(homeTimer);
 const a=player();if(homeCtx?.state!=='running')void homeCtx?.resume().catch(()=>{});
 if(changing||a.paused){rampHome(1,duration);void a.play().catch(e=>console.warn('Soundtrack playback awaiting gesture',e))}
}
export function installSoundscape(){
 if(installed)return;installed=true;
 for(const e of ['pointerdown','pointerup','click','touchstart','touchend','keydown','public-preferences'])document.addEventListener(e,()=>{
  if(enabled()&&isAtlas()){try{const ctx=sharedAudioContext();if(ctx&&ctx.state!=='running')void ctx.resume().catch(()=>{})}catch{}atlasRouter?.unlockAtlasSound();}
  sync();
 },{passive:true,capture:true});
 const syncRoute=()=>queueMicrotask(()=>sync(.3));
 document.addEventListener('tr-diary-route',syncRoute);
 window.addEventListener('popstate',syncRoute);
 document.addEventListener('tr-route-audio-prepare',()=>{routeReady=false;routeLeaving=false});
 document.addEventListener('tr-route-audio-out',e=>{routeLeaving=true;routeReady=false;const seconds=(e.detail?.duration||420)/1000;mode='';fadeHome(seconds);fadeAtlasSound(seconds)});
 document.addEventListener('tr-route-audio-in',e=>{routeLeaving=false;routeReady=true;sync((e.detail?.duration||850)/1000)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEverything(true);else sync()});
 new MutationObserver(()=>sync()).observe(document.body,{attributes:true,attributeFilter:['class']});
 window.addEventListener('storage',e=>{if(e.key==='tr-sound')sync();else if(e.key==='tr-atlas-audio-study'){stopEverything(true);sync()}});
 window.addEventListener('pagehide',()=>stopEverything(true));window.addEventListener('pageshow',e=>{if(!e.persisted)sync()})
}
export function prepareSoundscape(){
 if(!enabled()||isListeningDiary())return;
 if(isAtlas()){if(wanted())sync();return}
 const a=player();if(homeCtx?.state!=='running')void homeCtx?.resume().catch(()=>{});
 if(wanted())sync();else{rampHome(0,.02);const p=a.play();p?.catch(()=>{});clearTimeout(homeTimer);homeTimer=setTimeout(()=>{if(!wanted()&&mode!=='home')a.pause()},8000)}
}
export function startSoundscape(){sync()}
export function opticalResonance(){}
