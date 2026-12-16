// Native video playback preserves the original encoded resolution and frame rate.
const names=['idle','thinking','speaking','wave','bored'],status=document.querySelector('#status'),stage=document.querySelector('#stage'),videos=new Map();
let current='idle',pending=null,sequence=false,running=false,rate=1,ticket=0;
const report=t=>status.textContent=t;
for(const name of names){
 const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload=name==='idle'?'auto':'metadata';v.src='/assets/ulu/'+name+'.mp4';v.hidden=name!=='idle';v.setAttribute('aria-label','Ulu '+name);stage.append(v);videos.set(name,v);
 v.addEventListener('ended',()=>{if(current!==name||!running)return;void play(pending||(sequence?names[(names.indexOf(name)+1)%names.length]:name),true)});
 v.addEventListener('error',()=>{if(current===name){running=false;report('Unable to load '+name+' — select a state to retry')}});
}
function highlight(){document.querySelectorAll('#states button').forEach(b=>b.classList.toggle('active',b.dataset.state===current))}
async function play(name,restart){
 const id=++ticket,v=videos.get(name),previous=videos.get(current);pending=null;running=true;v.playbackRate=rate;
 if(restart||v.ended){try{v.currentTime=0}catch{}}
 // Keep the previous frame visible until the next original video is ready.
 try{await v.play()}catch(e){if(id===ticket){running=false;report('Tap Start / Resume to play '+name)}return}
 if(id!==ticket||!running){if(v!==videos.get(current)||!running)v.pause();return}
 for(const [key,other] of videos){if(key!==name){other.pause();other.hidden=true}}
 v.hidden=false;current=name;highlight();report('Playing '+name);
 const next=videos.get(names[(names.indexOf(name)+1)%names.length]);if(sequence)next.preload='auto';
}
for(const name of names){const b=document.createElement('button');b.textContent=name;b.dataset.state=name;b.onclick=()=>{sequence=false;if(running&&!videos.get(current).ended&&document.querySelector('#boundary').checked&&name!==current){pending=name;report(current+' → '+name)}else void play(name,true)};document.querySelector('#states').append(b)}
document.querySelector('#all').onclick=()=>{sequence=true;void play('idle',true)};
document.querySelector('#start').onclick=()=>void play(current,false);
document.querySelector('#pause').onclick=()=>{++ticket;running=false;for(const v of videos.values())v.pause();report('Paused')};
document.querySelector('#speed').oninput=e=>{rate=+e.target.value;for(const v of videos.values())v.playbackRate=rate};
window.addEventListener('pagehide',()=>{++ticket;running=false;for(const v of videos.values())v.pause()});
highlight();report('Tap Play all or choose an animation.');
