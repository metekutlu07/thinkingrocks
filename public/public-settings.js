// In-place preferences shared by the public archive and mineral atlas.
const labels={en:['Settings','Language','Sound','Full screen','On','Off','Close'],fr:['Réglages','Langue','Son','Plein écran','Oui','Non','Fermer'],tr:['Ayarlar','Dil','Ses','Tam ekran','Açık','Kapalı','Kapat'],zh:['设置','语言','声音','全屏','开启','关闭','关闭']};
let dialog,trigger,fullDoc=document;
try{if(window.parent!==window&&window.parent.location.origin===location.origin)fullDoc=window.parent.document}catch{}
const full=()=>!!(fullDoc.fullscreenElement||fullDoc.webkitFullscreenElement);
function refresh(){
 const lang=localStorage.getItem('tr-language')||'en',t=labels[lang]||labels.en;
 const summary=document.querySelector('.tr-desktop-prefs>summary');if(summary){summary.textContent=t[0];summary.setAttribute('aria-label',t[0])}
 if(!dialog)return;
 dialog.querySelector('h2').textContent=t[0];dialog.querySelector('[data-label="language"]').textContent=t[1];dialog.querySelector('[data-label="sound"]').textContent=t[2];dialog.querySelector('[data-label="fullscreen"]').textContent=t[3];dialog.querySelector('[data-close]').textContent=t[6];
 const on=localStorage.getItem('tr-sound')==='on';for(const b of dialog.querySelectorAll('[data-setting]')){const [key,val]=b.dataset.setting.split(':');b.setAttribute('aria-pressed',String(key==='lang'?val===lang:key==='sound'?(val==='on')===on:(val==='on')===full()));if(key!=='lang')b.textContent=t[val==='on'?4:5]}
 dialog.querySelector('[data-fullscreen]').hidden=matchMedia('(hover:none), (pointer:coarse), (display-mode:standalone)').matches||!(fullDoc.documentElement.requestFullscreen||fullDoc.documentElement.webkitRequestFullscreen);
}
function closeNavigation(){const p=document.querySelector('#tr-menu-panel'),b=document.querySelector('#tr-menu-toggle');if(p&&!p.hidden)b?.click();document.querySelector('.tr-desktop-prefs')?.removeAttribute('open')}
function show(triggerElement){
 trigger=triggerElement;closeNavigation();
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='tr-public-settings';dialog.setAttribute('aria-labelledby','tr-settings-title');dialog.innerHTML='<header><h2 id="tr-settings-title">Settings</h2><button type="button" data-close>Close</button></header><section><p data-label="language">Language</p><div class="tr-settings-options"><button data-setting="lang:en">English</button><button data-setting="lang:fr">Français</button><button data-setting="lang:zh">中文</button><button data-setting="lang:tr">Türkçe</button></div></section><section><p data-label="sound">Sound</p><div class="tr-settings-options"><button data-setting="sound:on">On</button><button data-setting="sound:off">Off</button></div></section><section data-fullscreen><p data-label="fullscreen">Full screen</p><div class="tr-settings-options"><button data-setting="full:on">On</button><button data-setting="full:off">Off</button></div></section>';
  document.body.append(dialog);
  dialog.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b){if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}return}if(b.hasAttribute('data-close')){dialog.close();return}const [key,val]=b.dataset.setting.split(':');if(key==='lang'){document.querySelector('[data-public-lang="'+val+'"]')?.click();b.focus()}else if(key==='sound'){if((localStorage.getItem('tr-sound')==='on')!==(val==='on'))document.querySelector('#tr-menu-sound')?.click()}else if(key==='full'){try{if(val==='on'&&!full()){const el=fullDoc.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}else if(val==='off'&&full())await (fullDoc.exitFullscreen||fullDoc.webkitExitFullscreen).call(fullDoc)}catch(err){console.warn('Fullscreen unavailable',err)}}refresh()});
  dialog.addEventListener('close',()=>{if(trigger?.getClientRects().length)trigger.focus();else document.querySelector('#tr-menu-toggle')?.focus()});
 }
 refresh();if(!dialog.open)dialog.showModal();
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-public-label="controls"],[data-desktop-label="controls"],.tr-desktop-prefs>summary');if(!b)return;e.preventDefault();e.stopImmediatePropagation();show(b)},true);
document.addEventListener('public-preferences',refresh);
for(const event of ['fullscreenchange','webkitfullscreenchange'])fullDoc.addEventListener(event,refresh);
window.addEventListener('storage',refresh);
document.documentElement.classList.add('tr-settings-ready');
refresh();
