let soundscape=null;const prefs={getItem:k=>{try{return window.localStorage.getItem(k)}catch{return null}},setItem:(k,v)=>{try{window.localStorage.setItem(k,v)}catch{}}};
import("/public-soundtrack.js?v=13").then(m=>{soundscape=m;m.installSoundscape();if(document.body.classList.contains('archive-page'))void m.startSoundscape()}).catch(e=>console.warn("Optional soundscape unavailable",e));
const $=id=>document.getElementById(id),dict={en:['Language','Sound','Full screen','On','Off','Enter','Studio','Install web app','In Safari, tap Share, then Add to Home Screen. In other browsers, use the install option in the menu.'],fr:['Langue','Son','Plein écran','Oui','Non','Entrer','Studio','Installer l’application','Dans Safari, touchez Partager, puis Sur l’écran d’accueil.'],tr:['Dil','Ses','Tam ekran','Açık','Kapalı','Giriş','Stüdyo','Web uygulamasını yükle','Safari’de Paylaş, ardından Ana Ekrana Ekle seçeneğini kullanın.'],zh:['语言','声音','全屏','开启','关闭','进入','工作室','安装网页应用','在 Safari 中点击分享，然后选择添加到主屏幕。']},keys=['language','sound','fullscreen','on','off','enter','studio','install'];
// Cherokee locale is staged; keep unreviewed interface strings in English.
dict.en[6]='Ulu Studio';dict.fr[6]='Studio Ulu';dict.tr[6]='Ulu Stüdyosu';dict.zh[6]='Ulu 工作室';dict.en[7]='Install app';if(prefs.getItem('tr-language')==='chr')prefs.setItem('tr-language','en');
const ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const chromium=!ios&&/(Chrome|Chromium|Edg|OPR)\//.test(ua);
const macSafari=!ios&&/Macintosh/.test(ua)&&/Version\/[^ ]+ Safari\//.test(ua);
const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
const framed=window.parent!==window;
let fullDoc=document;try{if(framed&&window.parent.location.origin===location.origin)fullDoc=window.parent.document}catch{}
const root=fullDoc.documentElement,req=root.requestFullscreen||root.webkitRequestFullscreen,exit=fullDoc.exitFullscreen||fullDoc.webkitExitFullscreen;
let wantFull=!!(fullDoc.fullscreenElement||fullDoc.webkitFullscreenElement);
let lang=prefs.getItem('tr-language')||'en',sound=false,prompt=null,installed=false;
if(!dict[lang])lang='en';
sound=prefs.getItem('tr-sound')==='on';
const inApp=()=>standalone.matches||navigator.standalone===true||document.referrer.startsWith('android-app://');
const fullActive=()=>!!(fullDoc.fullscreenElement||fullDoc.webkitFullscreenElement);
const fullAvailable=()=>!ios&&!android&&matchMedia('(hover: hover) and (pointer: fine)').matches&&!inApp()&&!!req&&!!exit&&(fullDoc.fullscreenEnabled??fullDoc.webkitFullscreenEnabled??true);
const guides={
en:{ios:'Tap Share, then Add to Home Screen, then Add. Open Thinking Rocks from your home screen.',chromeIOS:'Open the browser’s Share menu, choose Add to Home Screen if available, then Add. Otherwise open this page in Safari.',mac:'Safari on macOS Sonoma 14 or later: File → Add to Dock → Add. On Ventura or earlier, use Chrome.',android:'Chrome menu (⋮) → Add to home screen → Install.',other:'Use the Install app option in your browser menu if available.',full:'Full screen could not be activated in this browser.'},
fr:{ios:'Touchez Partager, puis Sur l’écran d’accueil et Ajouter.',chromeIOS:'Dans le menu Partager, choisissez Sur l’écran d’accueil si disponible, sinon ouvrez dans Safari.',mac:'Safari sur macOS Sonoma 14 ou ultérieur : Fichier → Ajouter au Dock. Sur Ventura, utilisez Chrome.',android:'Menu Chrome (⋮) → Ajouter à l’écran d’accueil → Installer.',other:'Utilisez l’option Installer l’application du navigateur.',full:'Le plein écran n’a pas pu être activé.'},
tr:{ios:'Paylaş → Ana Ekrana Ekle → Ekle.',chromeIOS:'Paylaş menüsünden Ana Ekrana Ekle seçeneğini kullanın veya Safari’de açın.',mac:'macOS Sonoma 14 ve sonrası: Safari → Dosya → Dock’a Ekle. Ventura için Chrome kullanın.',android:'Chrome menüsü (⋮) → Ana ekrana ekle → Yükle.',other:'Tarayıcı menüsündeki uygulama yükleme seçeneğini kullanın.',full:'Tam ekran etkinleştirilemedi.'},
zh:{ios:'点击分享，然后添加到主屏幕，再点击添加。',chromeIOS:'在分享菜单中选择添加到主屏幕（如可用），否则使用 Safari 打开。',mac:'macOS Sonoma 14 或更新版本：Safari → 文件 → 添加到程序坞。Ventura 请使用 Chrome。',android:'Chrome 菜单（⋮）→ 添加到主屏幕 → 安装。',other:'请使用浏览器菜单中的安装应用选项。',full:'无法启用全屏。'}};

function toggle(id,on,label){const b=$(id);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',dict[lang][label]);b.textContent=dict[lang][on?3:4]}
function syncAppControls(){
 $('install').hidden=inApp()||installed;
 $('fullscreen-section').hidden=ios||android||inApp()||!fullAvailable();
 if($('fullscreen-section').hidden)wantFull=false;
 $('full-toggle').disabled=false;
 $('full-toggle').title=inApp()?'Already in app mode':!fullAvailable()?'Fullscreen unavailable in this browser':'';
}
function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=dict[lang][keys.indexOf(x.dataset.t)]);
 document.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===lang)));
 toggle('sound-toggle',sound,1);toggle('full-toggle',inApp()||wantFull,2);syncAppControls();
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;syncAppControls()});
window.addEventListener('appinstalled',()=>{installed=true;prompt=null;$('install-guide').close();syncAppControls()});
standalone.addEventListener?.('change',syncAppControls);
window.addEventListener('pageshow',render);
document.querySelectorAll('[data-lang]').forEach(x=>x.onclick=()=>{lang=x.dataset.lang;prefs.setItem('tr-language',lang);render()});
$('sound-toggle').onclick=()=>{sound=!sound;prefs.setItem('tr-sound',sound?'on':'off');render();if(sound)primeGestureAudio()};
$('full-toggle').onclick=()=>{wantFull=!wantFull;render()};
const fullChanged=()=>{wantFull=fullActive();render()};
for(const event of ['fullscreenchange','webkitfullscreenchange'])fullDoc.addEventListener(event,fullChanged);
if(framed){window.addEventListener('pagehide',()=>{for(const event of ['fullscreenchange','webkitfullscreenchange'])fullDoc.removeEventListener(event,fullChanged)});window.addEventListener('pageshow',()=>{for(const event of ['fullscreenchange','webkitfullscreenchange'])fullDoc.addEventListener(event,fullChanged);fullChanged()})}
$('install').onclick=async()=>{
 if(prompt){const p=prompt;prompt=null;try{await p.prompt();await p.userChoice;return}catch{}finally{syncAppControls()}}
 const key=ios?(/CriOS|FxiOS|EdgiOS/.test(ua)?'chromeIOS':'ios'):macSafari?'mac':android?'android':'other';
 $('install-title').textContent=dict[lang][7];$('install-help').textContent=guides[lang][key];$('install-close').textContent={en:'Close',fr:'Fermer',tr:'Kapat',zh:'关闭'}[lang];$('install-guide').showModal();
};
$('install-close').onclick=()=>$('install-guide').close();
$('install-guide').addEventListener('click',e=>{if(e.target===$('install-guide'))$('install-guide').close()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
render();

document.addEventListener('public-preferences',()=>{lang=prefs.getItem('tr-language')||'en';sound=prefs.getItem('tr-sound')==='on';render()});
let scene=null,studioModule=null,archiveModule=null,changing=false;
let shellStyles=null;
function prepareShell(){
 if(shellStyles)return shellStyles;
 const pending=[];
 for(const link of document.querySelectorAll('link[data-shell-style]')){
  const href=link.dataset.shellStyle;
  if(href.startsWith('/'))pending.push(new Promise(resolve=>{link.addEventListener('load',resolve,{once:true});link.addEventListener('error',resolve,{once:true})}));
  link.href=href;link.removeAttribute('data-shell-style');
 }
 for(const node of document.querySelectorAll('[data-shell-module]')){
  const src=node.dataset.shellModule;void import(src).catch(e=>console.warn('Optional interface module unavailable',src,e));node.remove();
 }
 shellStyles=Promise.race([Promise.all(pending),new Promise(resolve=>setTimeout(resolve,1500))]);
 return shellStyles;
}
function recoverShell(){
 const h=document.documentElement;h.classList.remove('tr-direct-entry','tr-shell-entering');$('entry-gate').classList.remove('tr-gate-leaving');
 h.classList.remove('tr-route-boot','tr-route-black-out','tr-route-revealing','tr-route-home-text-hidden','tr-route-home-text-fade');
 document.querySelectorAll('.tr-home-reveal-veil').forEach(el=>el.remove());
}
function fallbackArchive(){
 const routes={'/project':'about','/appalachian-diaries':'research'},view=routes[location.pathname.replace(/\/$/,'')]||'public-home';
 document.body.className='archive-page';document.body.dataset.publicView=view;
 $('entry-gate').hidden=true;$('studio-scene').hidden=true;$('archive-scene').hidden=false;
 for(const id of ['public-home','about','research','minerals'])$(id).hidden=id!==view;
 const home=$('public-home');if(view==='public-home'){
  const bg=home.querySelector('.tr-hero-background');if(bg&&!bg.style.backgroundImage)bg.style.backgroundImage='url("/assets/bg/06.jpg")';home.classList.add('tr-weave-ready');
 }
 const menu=$('tr-menu-toggle'),panel=$('tr-menu-panel');if(menu&&panel&&!menu.onclick)menu.onclick=()=>{panel.hidden=!panel.hidden;panel.inert=panel.hidden;menu.setAttribute('aria-expanded',String(!panel.hidden))};
 scene='archive';recoverShell();
}
function primeGestureAudio(){
 if(prefs.getItem('tr-sound')!=='on'||(location.pathname.replace(/\/$/,'')==='/appalachian-diaries'&&new URLSearchParams(location.search).get('entry')==='011'))return;
 try{const AC=fullDoc.defaultView.AudioContext||fullDoc.defaultView.webkitAudioContext;if(AC){const w=fullDoc.defaultView;w.__trAudioContext=w.__trAudioContext||new AC();void w.__trAudioContext.resume().catch(()=>{})}}catch{}
 try{
  if(soundscape){soundscape.prepareSoundscape();return}
  // A fast click can arrive before the optional audio module. Prime the same media element now.
  const w=fullDoc.defaultView,ctx=w.__trAudioContext;
  if(ctx&&!w.__trPrimedHome){const audio=new Audio('/assets/stable-audio-01.wav');audio.loop=true;audio.preload='auto';const gain=ctx.createGain();gain.gain.value=0;ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);w.__trPrimedHome={audio,ctx,gain}}
  const a=w.__trPrimedHome?.audio;if(a)void a.play().catch(()=>{});
 }catch{}
}
function applyFullscreen(){
 if(inApp())return;
 if(wantFull&&!fullAvailable()){console.info('Document fullscreen is unavailable in this browser; standalone mode remains available.');return}
 try{const p=wantFull&&!fullActive()?req.call(root):!wantFull&&fullActive()?exit.call(fullDoc):null;p?.catch?.(error=>console.warn('Fullscreen request rejected',error));}catch(error){console.warn('Fullscreen request rejected',error)}
}
async function showScene(next,push=true,destination){
 if(changing||next===scene)return;
 if(scene==='studio'&&!document.dispatchEvent(new CustomEvent('studio-leave',{cancelable:true})))return;
 changing=true;
 try{
  if(push)history.pushState({scene:next},'',destination||(next==='controls'?'/controls':next==='studio'?'/?scene=studio':'/'));
  const leavingGate=scene==='controls'&&next!=='controls';
  if(leavingGate){primeGestureAudio();$('entry-gate').classList.add('tr-gate-leaving');document.documentElement.classList.add('tr-shell-entering');applyFullscreen();}
  if(next!=='controls'){
   if(next==='archive')document.dispatchEvent(new Event('tr-route-audio-prepare'));

   const status=$('tr-entry-loading'),timer=setTimeout(()=>{if(status)status.hidden=false},650);
   try{await Promise.all([prepareShell(),leavingGate?new Promise(r=>setTimeout(r,350)):Promise.resolve()])}finally{clearTimeout(timer);if(status)status.hidden=true}
  }
  document.documentElement.classList.remove('tr-direct-entry','tr-shell-entering');
  if(next==='studio'){
   document.body.className='studio-page studio-locked';
   $('entry-gate').hidden=true;$('archive-scene').hidden=true;$('studio-scene').hidden=false;
   if(!studioModule)studioModule=import('/studio.js?v=studio94mineralfrontier');
   await studioModule;
   document.dispatchEvent(new Event('studio-access'));
  }else if(next==='archive'){
   if(['/', '/archive', '/archive/'].includes(location.pathname))window.TRPageTransition?.prepareHome();
   document.body.className='archive-page';
   $('entry-gate').hidden=true;$('studio-scene').hidden=true;$('archive-scene').hidden=false;
   if(!archiveModule)archiveModule=import('/archive.js?v=cherokee14frontier');
   let timer;const loaded=await Promise.race([archiveModule.then(()=>true),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),3500)})]);clearTimeout(timer);
   if(!loaded){fallbackArchive();archiveModule.then(()=>{const menu=$('tr-menu-toggle');if(menu)menu.onclick=null;document.dispatchEvent(new Event('public-access'));void soundscape?.startSoundscape()}).catch(e=>console.warn('Archive module unavailable',e));return}
   document.dispatchEvent(new Event('public-access'));void soundscape?.startSoundscape();
  }else{
   document.body.className='controls-page';$('studio-scene').hidden=true;$('archive-scene').hidden=true;$('entry-gate').hidden=false;render();
  }
  if(next==='archive'||next==='studio'){try{sessionStorage.setItem('tr-entered','1')}catch{}}
  scene=next;window.scrollTo(0,0);if(next==='controls')recoverShell();else if(next!=='archive')void window.TRPageTransition?.reveal(next);

 }catch(e){console.error(e);if(next==='archive'){fallbackArchive();return}
 document.body.className='controls-page';$('studio-scene').hidden=true;$('archive-scene').hidden=true;$('entry-gate').hidden=false;scene='controls';recoverShell();}
 finally{changing=false}
}
const sceneForLocation=()=>new URLSearchParams(location.search).get('scene')==='studio'?'studio':location.pathname.replace(/\/$/,'')==='/controls'?'controls':'archive';
// Preserve the fullscreen document across routes that load standalone pages.
 let fullHost=null,hostTimer=0;
window.TRAtlasPaintReady=child=>{if(fullHost&&fullHost.contentWindow===child)fullHost.classList.remove('tr-host-pending')};
window.TRReturnHome=()=>{
 if(!fullHost||!archiveModule)return false;
 window.TRPageTransition?.prepareHome();clearInterval(hostTimer);fullHost.remove();fullHost=null;history.replaceState({scene:'archive'},'','/');
 document.body.className='archive-page';$('archive-scene').hidden=false;$('studio-scene').hidden=true;$('entry-gate').hidden=true;scene='archive';
 document.dispatchEvent(new Event('tr-home-unpark'));document.dispatchEvent(new Event('public-access'));void soundscape?.startSoundscape();return true;
};
 function startFullHost(url){
  if(framed||fullHost)return;
  sessionStorage.setItem('tr-entered','1');
  fullHost=document.createElement('iframe');fullHost.id='tr-fullscreen-host';fullHost.title='Thinking Rocks';fullHost.allow='autoplay; fullscreen';if(url.pathname.replace(/\/$/,'')==='/mineral-atlas')fullHost.classList.add('tr-host-pending');fullHost.src=url.pathname+url.search+url.hash;
  document.dispatchEvent(new Event('tr-home-park'));
  document.body.className='tr-fullscreen-host-page';
  for(const id of ['entry-gate','archive-scene','studio-scene']) $(id).hidden=true;
  document.body.append(fullHost);scene='host';window.TRPageTransition?.hostReady();
  const syncLocation=()=>{try{const u=fullHost.contentWindow.location;if(u.origin===location.origin&&(u.pathname+u.search+u.hash!==location.pathname+location.search+location.hash))history.replaceState({scene:'host'},'',u.pathname+u.search+u.hash)}catch{}};
  const host=fullHost;
  fullHost.addEventListener('load',()=>{syncLocation();if(fullHost!==host)return;try{if(host.contentWindow.location.href==='about:blank')return}catch{}requestAnimationFrame(()=>{if(fullHost===host)host.classList.remove('tr-host-pending')})});
  hostTimer=setInterval(syncLocation,350);
 }
 const publicPaths=new Set(['/','/project','/appalachian-diaries','/mineral-atlas','/archive/','/archive']);
document.addEventListener('click',e=>{
 if(fullHost||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 const link=e.target.closest('a[href]');if(!link||link.target&&link.target!=='_self')return;
 const url=new URL(link.href,location.href);if(url.origin!==location.origin||url.hash)return;
 const path=url.pathname.replace(/\/$/,'')||'/';
 if(!['/','/project','/appalachian-diaries','/mineral-atlas','/studio','/controls'].includes(path))return;
 if(framed){if(scene==='controls'&&path==='/studio')applyFullscreen();return}
 if(scene==='controls'&&path==='/studio'&&wantFull&&fullAvailable()){
  e.preventDefault();e.stopImmediatePropagation();primeGestureAudio();applyFullscreen();startFullHost(url);
 }else if((fullActive()&&['/mineral-atlas','/studio'].includes(path))||((macSafari||ios)&&scene==='archive'&&path==='/mineral-atlas')){
  e.preventDefault();e.stopImmediatePropagation();startFullHost(url);
 }
 },true);
 document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.hash)return;
 const next=url.pathname.replace(/\/$/,'')==='/controls'?'controls':publicPaths.has(url.pathname)?'archive':null;
 if(next&&next!==scene){e.preventDefault();void showScene(next,true,url.pathname+(url.searchParams.has('enter')?'':url.search))}
});
window.addEventListener('popstate',()=>{if(!fullHost)void showScene(sceneForLocation(),false)});
document.addEventListener('studio-signed-out',()=>{document.dispatchEvent(new Event('studio-access'))});
// Direct visits start at the welcome controls; internal Home navigation bypasses it.
let returningHome=false;
try{const stamp=Number(sessionStorage.getItem('tr-home-nav'));returningHome=stamp>0&&Date.now()-stamp<30000;sessionStorage.removeItem('tr-home-nav')}catch{}
const backForward=performance.getEntriesByType?.('navigation')?.[0]?.type==='back_forward';
const plainRoot=[...new URLSearchParams(location.search).keys()].every(key=>key==='revision');
if(!framed&&location.pathname==='/'&&plainRoot&&!location.hash&&!returningHome&&!backForward){
 history.replaceState({scene:'controls'},'','/controls');
}
void showScene(sceneForLocation(),false);




