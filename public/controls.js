const $=id=>document.getElementById(id),dict={en:['Language','Sound','Full screen','On','Off','Enter','Studio','Install web app','In Safari, tap Share, then Add to Home Screen. In other browsers, use the install option in the menu.'],fr:['Langue','Son','Plein écran','Oui','Non','Entrer','Studio','Installer l’application','Dans Safari, touchez Partager, puis Sur l’écran d’accueil.'],tr:['Dil','Ses','Tam ekran','Açık','Kapalı','Giriş','Stüdyo','Web uygulamasını yükle','Safari’de Paylaş, ardından Ana Ekrana Ekle seçeneğini kullanın.'],zh:['语言','声音','全屏','开启','关闭','进入','工作室','安装网页应用','在 Safari 中点击分享，然后选择添加到主屏幕。']},keys=['language','sound','fullscreen','on','off','enter','studio','install'];
const ua=navigator.userAgent;
const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const chromium=!ios&&/(Chrome|Chromium|Edg|OPR)\//.test(ua);
const macSafari=!ios&&/Macintosh/.test(ua)&&/Version\/[^ ]+ Safari\//.test(ua);
const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
const root=document.documentElement,req=root.requestFullscreen||root.webkitRequestFullscreen,exit=document.exitFullscreen||document.webkitExitFullscreen;
let lang=localStorage.getItem('tr-language')||'en',sound=localStorage.getItem('tr-sound')==='on',prompt=null,installed=false;
if(!dict[lang])lang='en';
const inApp=()=>standalone.matches||navigator.standalone===true||document.referrer.startsWith('android-app://');
const fullActive=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fullAvailable=()=>!inApp()&&!!req&&!!exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true);
const guides={
en:{ios:'Tap Share, then Add to Home Screen, then Add. Open Thinking Rocks from your home screen.',chromeIOS:'Open the browser’s Share menu, choose Add to Home Screen if available, then Add. Otherwise open this page in Safari.',mac:'Safari on macOS Sonoma 14 or later: File → Add to Dock → Add. On Ventura or earlier, use Chrome.',android:'Chrome menu (⋮) → Add to home screen → Install.',other:'Use the Install app option in your browser menu if available.',full:'Full screen could not be activated in this browser.'},
fr:{ios:'Touchez Partager, puis Sur l’écran d’accueil et Ajouter.',chromeIOS:'Dans le menu Partager, choisissez Sur l’écran d’accueil si disponible, sinon ouvrez dans Safari.',mac:'Safari sur macOS Sonoma 14 ou ultérieur : Fichier → Ajouter au Dock. Sur Ventura, utilisez Chrome.',android:'Menu Chrome (⋮) → Ajouter à l’écran d’accueil → Installer.',other:'Utilisez l’option Installer l’application du navigateur.',full:'Le plein écran n’a pas pu être activé.'},
tr:{ios:'Paylaş → Ana Ekrana Ekle → Ekle.',chromeIOS:'Paylaş menüsünden Ana Ekrana Ekle seçeneğini kullanın veya Safari’de açın.',mac:'macOS Sonoma 14 ve sonrası: Safari → Dosya → Dock’a Ekle. Ventura için Chrome kullanın.',android:'Chrome menüsü (⋮) → Ana ekrana ekle → Yükle.',other:'Tarayıcı menüsündeki uygulama yükleme seçeneğini kullanın.',full:'Tam ekran etkinleştirilemedi.'},
zh:{ios:'点击分享，然后添加到主屏幕，再点击添加。',chromeIOS:'在分享菜单中选择添加到主屏幕（如可用），否则使用 Safari 打开。',mac:'macOS Sonoma 14 或更新版本：Safari → 文件 → 添加到程序坞。Ventura 请使用 Chrome。',android:'Chrome 菜单（⋮）→ 添加到主屏幕 → 安装。',other:'请使用浏览器菜单中的安装应用选项。',full:'无法启用全屏。'}};
function toggle(id,on,label){const b=$(id);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',dict[lang][label]);b.textContent=dict[lang][on?3:4]}
function syncAppControls(){
 $('install').hidden=inApp()||installed||(chromium&&!android&&!prompt);
 $('fullscreen-section').hidden=false;
 $('full-toggle').disabled=inApp()||!fullAvailable();
 $('full-toggle').title=inApp()?'Already in app mode':!fullAvailable()?'Fullscreen unavailable in this browser':'';
}
function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=dict[lang][keys.indexOf(x.dataset.t)]);
 document.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===lang)));
 toggle('sound-toggle',sound,1);toggle('full-toggle',inApp()||fullActive(),2);syncAppControls();
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;syncAppControls()});
window.addEventListener('appinstalled',()=>{installed=true;prompt=null;$('install-guide').close();syncAppControls()});
standalone.addEventListener?.('change',syncAppControls);
window.addEventListener('pageshow',render);
document.querySelectorAll('[data-lang]').forEach(x=>x.onclick=()=>{lang=x.dataset.lang;localStorage.setItem('tr-language',lang);render()});
$('sound-toggle').onclick=()=>{sound=!sound;localStorage.setItem('tr-sound',sound?'on':'off');render()};
$('full-toggle').onclick=async()=>{if(!fullAvailable())return;try{await (fullActive()?exit.call(document):req.call(root));$('full-status').hidden=true}catch{$('full-status').textContent=guides[lang].full;$('full-status').hidden=false}render()};
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,render);
$('install').onclick=async()=>{
 if(prompt){const p=prompt;prompt=null;try{await p.prompt();await p.userChoice;return}catch{}finally{syncAppControls()}}
 if(chromium&&!android)return;
 const key=ios?(/CriOS|FxiOS|EdgiOS/.test(ua)?'chromeIOS':'ios'):macSafari?'mac':android?'android':'other';
 $('install-title').textContent=dict[lang][7];$('install-help').textContent=guides[lang][key];$('install-close').textContent={en:'Close',fr:'Fermer',tr:'Kapat',zh:'关闭'}[lang];$('install-guide').showModal();
};
$('install-close').onclick=()=>$('install-guide').close();
$('install-guide').addEventListener('click',e=>{if(e.target===$('install-guide'))$('install-guide').close()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
render();
