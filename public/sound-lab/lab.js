import * as v7 from '/sound-lab-v7.js?v=1';
import * as v8 from '/lithic-breath-v8.js?v=1';
import * as v9 from '/lithic-breath-v9.js?v=1';
import * as v10 from '/lithic-breath-v10.js?v=1';
import * as v1 from '/sound-lab-v1.js?v=1';
import * as v2 from '/sound-lab-v2.js?v=1';
import * as v3 from '/sound-lab-v3.js?v=1';
import * as v4 from '/sound-lab-v4.js?v=1';
import * as v5 from '/sound-lab-v5.js?v=1';
import * as v6 from '/sound-lab-v6.js?v=1';
const versions={1:v1,2:v2,3:v3,4:v4,5:v5,6:v6,7:v7,8:v8,9:v9,10:v10},names={crystal:'Crystal melody',percussion:'Digital percussion',bass:'Bassline',pad:'Atmospheric synth',flute:'Cedar flute',drone:'Geological drone'};
const $=id=>document.getElementById(id);
let version=10,playing=false,request=0,solo=null;
const levels=Object.fromEntries(Object.keys(names).map(k=>[k,100])),muted=new Set();
function engine(){return versions[version]}
function mix(){for(const k of Object.keys(names))engine().setLabMix?.(k,muted.has(k)||(solo&&solo!==k)?0:levels[k]/100);renderMix()}
function renderMix(){document.querySelector('.mixer').hidden=version<7;document.querySelectorAll('.channel').forEach(row=>{row.style.display=version===10&&['bass','drone'].includes(row.dataset.track)?'none':''});for(const k of Object.keys(names)){$('level-'+k).value=levels[k];$('value-'+k).textContent=levels[k]+'%';$('mute-'+k).setAttribute('aria-pressed',String(muted.has(k)));$('solo-'+k).setAttribute('aria-pressed',String(solo===k))}}
for(const [k,n] of Object.entries(names)){
 const row=document.createElement('div');row.className='channel';row.dataset.track=k;
 row.innerHTML='<label for="level-'+k+'">'+n+'</label><input id="level-'+k+'" type="range" min="0" max="200" value="100" step="5"><output id="value-'+k+'">100%</output><button id="mute-'+k+'" aria-label="Mute '+n+'" aria-pressed="false">M</button><button id="solo-'+k+'" aria-label="Solo '+n+'" aria-pressed="false">S</button>';
 $('channels').append(row);
 $('level-'+k).oninput=e=>{levels[k]=Number(e.target.value);mix()};
 $('mute-'+k).onclick=()=>{muted.has(k)?muted.delete(k):muted.add(k);mix()};
 $('solo-'+k).onclick=()=>{solo=solo===k?null:k;mix()};
}
function reset(){for(const k of Object.keys(names))levels[k]=100;muted.clear();solo=null;mix()}
function stop(){request++;playing=false;engine().stopLab();$('status').textContent='Stopped';$('play').disabled=false;$('progress').style.width='0%';$('time').textContent='00:00'}
async function play(){if(playing)return;const id=++request;playing=true;mix();$('play').disabled=true;$('status').textContent='Preparing instrument samples…';try{await engine().playLab();if(id!==request)return;const s=engine().labStatus();if(!s.active){playing=false;$('play').disabled=false;$('status').textContent='Audio did not start. Tap Play again.'}}catch(e){if(id===request){playing=false;$('play').disabled=false;$('status').textContent='Audio unavailable. Tap Play to retry.'}}}
$('play').onclick=play;$('stop').onclick=stop;$('restart').onclick=()=>{stop();void play()};
$('reset').onclick=reset;$('electronic').onclick=()=>{solo=null;muted.clear();muted.add('flute');mix()};$('all').onclick=()=>{solo=null;muted.clear();mix()};
const stages={7:[[0,'Awakening'],[6.4,'Rhythm'],[12.8,'Ancestral entrance'],[38.4,'Withdrawal'],[51.2,'Return']],8:[[0,'Awakening'],[9.6,'Organization'],[19.2,'Ancestral presence'],[38.4,'Dialogue'],[60.8,'Deepening'],[80,'Return']]};
stages[9]=stages[8];stages[10]=[[0,'Awakening'],[13.33,'Harmonic discovery'],[26.67,'Mineral rhythm'],[40,'Ancestral presence'],[66.67,'Withdrawal'],[80,'Dialogue'],[106.67,'Return'],[120,'Dissolution']];
function score(){solo=null;muted.clear();if(version<7){$('duration').textContent='∞';$('score').textContent='Open-ended generative composition. Original arrangement preserved.';$('movement').textContent='Generative';return}const list=stages[version],len=version===10?133.333333:version>=8?89.6:64;$('duration').textContent=version===10?'02:13':version>=8?'01:30':'01:04';$('score').replaceChildren();list.forEach(([t,n],i)=>{const row=document.createElement('div');row.className='score-row';const time=document.createElement('span');time.textContent=Math.round(t)+'–'+Math.round(list[i+1]?.[0]??len)+' s';const title=document.createElement('div');title.textContent=n;row.append(time,title);$('score').append(row)});$('movement').textContent=list[0][1]}
document.querySelectorAll('[data-version]').forEach(b=>b.onclick=()=>{if(+b.dataset.version===version)return;stop();version=+b.dataset.version;document.querySelectorAll('[data-version]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.version===version)));score();mix();void play()});
function clock(){if(!playing)return;const s=engine().labStatus();if(!s.ready){if(s.failed){stop();$('status').textContent='Essential instrument samples could not be loaded or tuned. Reload to retry.';return}$('status').textContent='Preparing ensemble · '+s.loaded+' samples';return}const len=version===10?133.333333:version>=8?89.6:64,t=version<7?s.elapsed:s.elapsed%len;const sec=Math.floor(t);$('time').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');$('progress').style.width=version<7?'0%':(t/len*100)+'%';$('movement').textContent=version<7?'Generative':stages[version].filter(x=>x[0]<=t).at(-1)?.[1]||'Awakening';$('status').textContent=version<7?'Playing · open-ended':'Playing · cycle '+(Math.floor(s.elapsed/len)+1)}
setInterval(clock,100);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop);score();mix();