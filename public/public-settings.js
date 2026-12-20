// Compact in-place menu shared by every public header.
const labels={en:['Settings','Sound','Full screen','On','Off'],fr:['Réglages','Son','Plein écran','Oui','Non'],tr:['Ayarlar','Ses','Tam ekran','Açık','Kapalı'],zh:['设置','声音','全屏','开启','关闭']};
const selector='[data-public-label="controls"],[data-desktop-label="controls"],[data-threshold-label="controls"],[data-threshold-desktop="controls"],.tr-desktop-prefs>summary';
let panel,trigger,fullDoc=document;
const mobileSettings=[];
function setupMobileSettings(){
 for(const menu of document.querySelectorAll('#tr-menu-panel,#tr-threshold-panel')){
  const section=document.createElement('section');
  section.className='tr-mobile-settings';
  section.innerHTML='<button data-setting="sound" type="button"></button><div class="tr-settings-languages"><button type="button" data-lang="en">EN</button><button type="button" data-lang="fr">FR</button><button type="button" data-lang="zh">中文</button><button type="button" data-lang="tr">TR</button></div>';
  menu.append(section);mobileSettings.push(section);
  section.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.lang){const native=menu.querySelector('[data-public-lang="'+b.dataset.lang+'"],[data-threshold-lang="'+b.dataset.lang+'"]');if(native)native.click();else{localStorage.setItem('tr-language',b.dataset.lang);document.dispatchEvent(new Event('public-preferences'))}}
   else if(b.dataset.setting==='sound'){const native=menu.querySelector('#tr-menu-sound,#tr-threshold-sound');if(native)native.click();else{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');document.dispatchEvent(new Event('public-preferences'))}}
   refresh();b.focus();
  });
 }
}
try{if(window.parent!==window&&window.parent.location.origin===location.origin)fullDoc=window.parent.document}catch{}
const full=()=>!!(fullDoc.fullscreenElement||fullDoc.webkitFullscreenElement);
function refresh(){
 const lang=localStorage.getItem('tr-language')||'en',t=labels[lang]||labels.en;
 for(const el of document.querySelectorAll(selector)){if(el.matches('.tr-desktop-prefs>summary,[data-threshold-label],[data-threshold-desktop]')){el.textContent=t[0];el.setAttribute('aria-label',t[0])}}
 const on=localStorage.getItem('tr-sound')==='on';
 for(const section of mobileSettings){
  section.setAttribute('aria-label',t[0]);
  const button=section.querySelector('[data-setting="sound"]');button.textContent=t[1]+': '+t[on?3:4];button.setAttribute('aria-pressed',String(on));
  section.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===lang)));
 }
 if(!panel)return;
 const f=full(),s=panel.querySelector('[data-setting="sound"]'),b=panel.querySelector('[data-setting="full"]');
 s.textContent=t[1]+': '+t[on?3:4];s.setAttribute('aria-pressed',String(on));b.textContent=t[2]+': '+t[f?3:4];b.setAttribute('aria-pressed',String(f));
 b.hidden=matchMedia('(hover:none),(pointer:coarse),(display-mode:standalone)').matches||!(fullDoc.documentElement.requestFullscreen||fullDoc.documentElement.webkitRequestFullscreen);
 panel.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===lang)));
}
function position(){
 if(!trigger||!panel||panel.hidden)return;let r=trigger.getBoundingClientRect();const glyphs=[...trigger.querySelectorAll('.tr-optical-glyph')].map(e=>e.getBoundingClientRect());
 if(glyphs.length)r={left:Math.min(...glyphs.map(g=>g.left)),right:Math.max(...glyphs.map(g=>g.right)),top:Math.min(...glyphs.map(g=>g.top)),bottom:Math.max(...glyphs.map(g=>g.bottom))};
 const w=panel.offsetWidth,h=panel.offsetHeight,center=trigger.matches('[data-public-label],[data-threshold-label]');
 const left=center?(r.left+r.right-w)/2:r.right-w;
 panel.style.left=Math.max(12,Math.min(innerWidth-w-12,left))+'px';panel.style.top=Math.max(10,Math.min(innerHeight-h-12,r.bottom+10))+'px';
}
function hide(focus=false){if(!panel||panel.hidden)return;panel.hidden=true;try{panel.hidePopover?.()}catch{}trigger?.setAttribute('aria-expanded','false');if(focus)trigger?.focus()}
function show(el){
 if(panel&&!panel.hidden&&trigger===el){hide(true);return}if(panel&&!panel.hidden)hide();trigger=el;
 if(!panel){panel=document.createElement('section');panel.id='tr-public-settings';panel.setAttribute('aria-label','Settings');panel.setAttribute('popover','manual');panel.hidden=true;panel.innerHTML='<button data-setting="sound" type="button"></button><button data-setting="full" type="button"></button><div class="tr-settings-languages"><button type="button" data-lang="en">EN</button><button type="button" data-lang="fr">FR</button><button type="button" data-lang="zh">中文</button><button type="button" data-lang="tr">TR</button></div>';document.body.append(panel);
 panel.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.lang){const btn=document.querySelector('[data-public-lang="'+b.dataset.lang+'"],[data-threshold-lang="'+b.dataset.lang+'"]');if(btn)btn.click();else {localStorage.setItem('tr-language',b.dataset.lang);document.dispatchEvent(new Event('public-preferences'))}}
 else if(b.dataset.setting==='sound'){const btn=document.querySelector('#tr-menu-sound,#tr-threshold-sound');if(btn)btn.click();else{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');document.dispatchEvent(new Event('public-preferences'))}}
 else if(b.dataset.setting==='full'){try{if(!full()){const root=fullDoc.documentElement;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}else await (fullDoc.exitFullscreen||fullDoc.webkitExitFullscreen).call(fullDoc)}catch(err){console.warn('Fullscreen unavailable',err)}}refresh();position();b.focus()});
 }
 refresh();panel.hidden=false;try{panel.showPopover?.()}catch{}el.setAttribute('aria-expanded','true');el.setAttribute('aria-controls',panel.id);position()
}
document.addEventListener('click',e=>{const b=e.target.closest?.(selector);if(!b)return;e.preventDefault();e.stopImmediatePropagation();show(b)},true);
document.addEventListener('pointerdown',e=>{if(panel&&!panel.hidden&&!panel.contains(e.target)&&!e.target.closest?.(selector))hide();else if(panel?.contains(e.target))e.stopPropagation()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();hide(true)}},true);
document.addEventListener('public-preferences',refresh);window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true});for(const event of ['fullscreenchange','webkitfullscreenchange'])fullDoc.addEventListener(event,()=>{refresh();position()});window.addEventListener('storage',refresh);
setupMobileSettings();document.documentElement.classList.add('tr-settings-ready');refresh();

