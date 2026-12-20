import * as pre from '/sound-lab/pre-slice-result.js?v=1';
import {installBank,hasBank,clearBank} from '/atlas-slice-bank.js';
const $=id=>document.getElementById(id),key='tr-atlas-audio-study';
let ready=false;const colors={red:[220,45,36],orange:[240,120,30],yellow:[235,220,40],green:[45,190,85],cyan:[25,205,220],blue:[38,62,220],violet:[135,57,185],pink:[224,110,182],white:[220,220,220],black:[20,20,20]};
for(const [name,rgb] of Object.entries(colors)){const button=document.createElement('button');button.className='mode';button.style.setProperty('--sw',`rgb(${rgb.join(',')})`);button.innerHTML='<span class="swatch"></span><strong>'+name.toUpperCase()+'</strong>';button.onclick=()=>{pre.setAtlasSample({rgb});document.querySelectorAll('#precolors button').forEach(b=>b.classList.toggle('active',b===button))};$('precolors').append(button)}
$('preplay').onclick=()=>pre.startAtlasSound(.4);$('prestop').onclick=()=>pre.fadeAtlasSound(.3);window.addEventListener('pagehide',()=>pre.stopAtlasSound());
function status(){ $('enable').disabled=!ready;$('status').textContent=ready?(localStorage.getItem(key)==='slice-05'?'Study 05 selected in this browser. Open Mineral Atlas to hear the new compositions.':'Pre-slice is currently selected. Click Try in Mineral Atlas to switch to Study 05.'):'Pre-slice is currently selected. Load your original Archive.zip to enable Study 05.'; }
void hasBank().then(x=>{ready=x;status()});
$('zip').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('enable').disabled=true;$('status').textContent='Preparing local recordings…';try{await installBank(f);ready=true;localStorage.setItem(key,'slice-05');localStorage.setItem('tr-sound','on');status()}catch(err){ready=await hasBank();$('enable').disabled=!ready;$('status').textContent=err.message}};
$('enable').onclick=()=>{if(!ready)return;pre.stopAtlasSound();localStorage.setItem(key,'slice-05');localStorage.setItem('tr-sound','on');location.href='/mineral-atlas'};
$('original').onclick=()=>{localStorage.removeItem(key);status();$('status').textContent='Pre-slice result restored. The local recordings remain available for another trial.'};
$('remove').onclick=async()=>{localStorage.removeItem(key);try{await clearBank();ready=false;status()}catch(e){$('status').textContent=e.message}};
