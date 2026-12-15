// Public soundtrack: fixed Stable Audio recording; generative versions are isolated in Sound Laboratory.
let audio,installed=false;
function enabled(){return localStorage.getItem('tr-sound')==='on'}
function wanted(){return enabled()&&!document.hidden&&document.body.classList.contains('archive-page')}
function player(){if(!audio){audio=new Audio('/assets/stable-audio-01.wav');audio.loop=true;audio.preload='auto';audio.volume=1;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}}return audio}
function sync(){if(!wanted()){audio?.pause();return}const a=player();if(a.paused)void a.play().catch(e=>console.warn('Soundtrack playback awaiting gesture',e))}
export function installSoundscape(){if(installed)return;installed=true;document.addEventListener('pointerdown',sync,{capture:true,passive:true});document.addEventListener('click',sync);document.addEventListener('touchend',sync,{passive:true});document.addEventListener('keydown',sync);document.addEventListener('public-preferences',sync);document.addEventListener('visibilitychange',sync);new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});window.addEventListener('pagehide',()=>audio?.pause());window.addEventListener('pageshow',sync)}
export function prepareSoundscape(){if(!enabled()){audio?.pause();return}const a=player();if(wanted())sync();else { // unlock playback during entry gesture, pause immediately unless public scene has opened
 const promise=a.play();if(!wanted())a.pause();promise?.catch(()=>{});}}
export function startSoundscape(){sync()}
export function opticalResonance(){}
