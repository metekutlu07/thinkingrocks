import { installSoundscape, startSoundscape } from "/public-soundtrack.js?v=11";
installSoundscape();
document.addEventListener('public-access',()=>void startSoundscape());

const publicRoutes={'public-home':'/','about':'/project','research':'/appalachian-diaries','minerals':'/mineral-atlas'};
const publicViews=Object.keys(publicRoutes);
const viewForPath=path=>publicViews.find(id=>publicRoutes[id]===(path.replace(/\/$/,'')||'/'));
function routeView(){return (publicViews.includes(location.hash.slice(1))?location.hash.slice(1):viewForPath(location.pathname))||'public-home'}
function publicView(id){if(!publicViews.includes(id))id='public-home';if(id==='public-home'&&document.body.dataset.publicView!==id)window.TRPageTransition?.prepareHome();closePublicMenu();document.querySelector('.tr-wordmark').hidden=id==='public-home';document.body.dataset.publicView=id;for(const name of publicViews){const el=document.getElementById(name);if(!el)continue;el.hidden=name!==id;if(name===id)el.scrollTop=0;}document.querySelectorAll('.tr-public-header a').forEach(a=>{if(viewForPath(new URL(a.href,location.href).pathname)===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});void window.TRPageTransition?.reveal(id)}
function syncPublicRoute(){if(!document.body.classList.contains('archive-page'))return;const id=routeView(),url=new URL(location.href);url.pathname=publicRoutes[id];url.searchParams.delete('scene');url.hash='';if(id==='minerals'){location.replace(url.pathname+url.search);return;}if(url.href!==location.href)history.replaceState(null,'',url.pathname+url.search);publicView(id)}
document.querySelectorAll('.tr-public-header a,.tr-action,.tr-journal-link,.tr-atlas-link').forEach(a=>{const id=viewForPath(new URL(a.href,location.href).pathname);if(!id||id==='minerals')return;a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();if(location.pathname!==publicRoutes[id]||location.hash||location.search)history.pushState(null,'',publicRoutes[id]);publicView(id)})});
window.addEventListener('popstate',syncPublicRoute);document.addEventListener('public-access',syncPublicRoute);const menu=document.getElementById('tr-public-menu'),langButton=document.getElementById('tr-menu-language'),soundButton=document.getElementById('tr-menu-sound'),langOptions=document.getElementById('tr-menu-languages');
const menuToggle=document.getElementById('tr-menu-toggle'),menuPanel=document.getElementById('tr-menu-panel');
const desktopNav=document.querySelector('.tr-desktop-nav');const desktopPrefs=document.createElement('details');desktopPrefs.className='tr-desktop-prefs';desktopPrefs.innerHTML='<summary aria-label="Settings">Settings</summary><div class="tr-desktop-pref-panel"><button type="button" class="tr-desktop-sound"></button><button type="button" class="tr-desktop-fullscreen" aria-pressed="false">Full Screen: Off</button><div class="tr-desktop-langs"></div></div>';desktopNav.append(desktopPrefs);const desktopSound=desktopPrefs.querySelector('.tr-desktop-sound');desktopSound.onclick=()=>soundButton.click();document.querySelectorAll('[data-public-lang]').forEach(b=>{const copy=b.cloneNode(true);copy.removeAttribute('data-public-lang');copy.dataset.desktopLang=b.dataset.publicLang;copy.onclick=()=>{b.click();desktopPrefs.open=false};desktopPrefs.querySelector('.tr-desktop-langs').append(copy)});


const desktopFullscreen=desktopPrefs.querySelector('.tr-desktop-fullscreen');
const fullscreenLabels={en:['Full Screen','On','Off'],fr:['Plein écran','Oui','Non'],tr:['Tam ekran','Açık','Kapalı'],zh:['全屏','开启','关闭']};
let fullscreenDoc=document;try{if(window.parent!==window&&window.parent.location.origin===location.origin)fullscreenDoc=window.parent.document}catch{}
function fullscreenActive(){return !!(fullscreenDoc.fullscreenElement||fullscreenDoc.webkitFullscreenElement)}
function refreshDesktopFullscreen(){
 const t=fullscreenLabels[localStorage.getItem('tr-language')||'en']||fullscreenLabels.en;
 const active=fullscreenActive();desktopFullscreen.textContent=t[0]+': '+t[active?1:2];
 desktopFullscreen.setAttribute('aria-pressed',String(active));
 desktopFullscreen.disabled=!(fullscreenDoc.documentElement.requestFullscreen||fullscreenDoc.documentElement.webkitRequestFullscreen);
}
desktopFullscreen.addEventListener('click',async()=>{
 try{
  if(fullscreenActive()){const exit=fullscreenDoc.exitFullscreen||fullscreenDoc.webkitExitFullscreen;if(exit)await exit.call(fullscreenDoc)}
  else{const request=fullscreenDoc.documentElement.requestFullscreen||fullscreenDoc.documentElement.webkitRequestFullscreen;if(request)await request.call(fullscreenDoc.documentElement)}
  desktopFullscreen.removeAttribute('title');
 }catch(e){desktopFullscreen.title='Fullscreen is unavailable in this browser or window.';console.warn('Fullscreen unavailable',e)}
 refreshDesktopFullscreen();
});
fullscreenDoc.addEventListener('fullscreenchange',refreshDesktopFullscreen);
fullscreenDoc.addEventListener('webkitfullscreenchange',refreshDesktopFullscreen);
if(fullscreenDoc!==document){window.addEventListener('pagehide',()=>{for(const event of ['fullscreenchange','webkitfullscreenchange'])fullscreenDoc.removeEventListener(event,refreshDesktopFullscreen)});window.addEventListener('pageshow',()=>{for(const event of ['fullscreenchange','webkitfullscreenchange'])fullscreenDoc.addEventListener(event,refreshDesktopFullscreen);refreshDesktopFullscreen()})}
refreshDesktopFullscreen();

/* The exhibition poster is the desktop default; study B remains available for comparison. */
const posterStudy=new URLSearchParams(location.search).get('design')==='b'?'b':'a';
if(['a','b'].includes(posterStudy)){
 const desktopStudy=matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');
 const logo=document.querySelector('.tr-va-logo'),credit=document.querySelector('.tr-credit'),home=document.getElementById('public-home');
 const studioLink=desktopNav.querySelector('[data-desktop-label="studio"]'),prefsPanel=desktopPrefs.querySelector('.tr-desktop-pref-panel');
 function syncPosterStudy(){
  if(desktopStudy.matches){
   document.documentElement.dataset.posterStudy=posterStudy;
   if(logo&&credit&&logo.parentElement!==credit)credit.prepend(logo);
   if(studioLink&&studioLink.parentElement!==desktopNav)desktopNav.insertBefore(studioLink,desktopPrefs);
  }else{
   delete document.documentElement.dataset.posterStudy;
   if(logo&&home&&logo.parentElement!==home)home.insertBefore(logo,home.querySelector('.tr-bg-picker'));
   if(studioLink&&studioLink.parentElement!==desktopNav)desktopNav.insertBefore(studioLink,desktopPrefs);
  }
 }
 desktopStudy.addEventListener('change',syncPosterStudy);syncPosterStudy();
}

function closePublicMenu(){document.querySelector('.tr-desktop-prefs')?.removeAttribute('open');const p=document.getElementById('tr-menu-panel'),b=document.getElementById('tr-menu-toggle');p.hidden=true;p.inert=true;b.setAttribute('aria-expanded','false');const opts=document.getElementById('tr-menu-languages');opts.hidden=true;document.getElementById('tr-menu-language').setAttribute('aria-expanded','false')}
document.querySelector('[data-public-label="studio"]').addEventListener('click',closePublicMenu);document.querySelector('[data-public-label="labs"]')?.addEventListener('click',closePublicMenu);
menuPanel.inert=true;
menuToggle.onclick=()=>{if(menuPanel.hidden){menuPanel.inert=false;menuPanel.hidden=false;menuToggle.setAttribute('aria-expanded','true')}else closePublicMenu()};
const menuLabels={en:['Home','Project','Appalachian Diaries','Sound','On','Off','Language','English','Explore Appalachian Diaries'],fr:['Accueil','Projet','Carnets des Appalaches','Son','Oui','Non','Langue','Français','Explorer le carnet'],tr:['Ana sayfa','Proje','Apalaş Günlükleri','Ses','Açık','Kapalı','Dil','Türkçe','Günlüğü keşfet'],zh:['首页','项目','阿巴拉契亚日记','声音','开启','关闭','语言','中文','探索研究日志']};
if(localStorage.getItem('tr-language')==='chr')localStorage.setItem('tr-language','en');
function refreshPublicMenu(){
 refreshDesktopFullscreen();
 const lang=localStorage.getItem('tr-language')||'en',t=menuLabels[lang]||menuLabels.en,on=localStorage.getItem('tr-sound')==='on';
 const brand=document.querySelector('.tr-public-header .tr-brand-glyphs');if(brand){const names={en:'ᎢᏲᎥᏁᏥᎥᏁᎶ ᎡᎾᏟᏥᎦ',fr:'Roches pensantes',tr:'Düşünen Kayalar',zh:'思考的岩石'},isEnglish=!names[lang]||lang==='en';brand.textContent=names[lang]||names.en;brand.classList.toggle('tr-latin-title',!isEnglish);brand.parentElement.setAttribute('aria-label',isEnglish?'Thinking Rocks':names[lang]);}
 for(const [i,key] of ['home','project','archive'].entries())document.querySelector('[data-public-label="'+key+'"]').textContent=t[i];
 soundButton.textContent=t[3]+': '+t[on?4:5];soundButton.setAttribute('aria-pressed',String(on));
 desktopSound.textContent=soundButton.textContent;desktopSound.setAttribute('aria-pressed',String(on));desktopPrefs.querySelectorAll('[data-desktop-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.desktopLang===lang)));langButton.textContent=t[6]+': '+t[7];document.querySelectorAll('[data-public-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.publicLang===lang)));
 desktopPrefs.querySelector('summary').textContent=({en:'Settings',fr:'Réglages',tr:'Ayarlar',zh:'设置'})[lang]||'Settings';const controlsLabel=document.querySelector('[data-public-label="controls"]');if(controlsLabel)controlsLabel.textContent=({en:'Settings',fr:'Réglages',tr:'Ayarlar',zh:'设置'})[lang]||'Settings';const controlsEntry=document.querySelector('.tr-controls-link');if(controlsEntry)controlsEntry.textContent=({en:'Entry controls',fr:'Écran d’accueil',tr:'Giriş ayarları',zh:'入口设置'})[lang]||'Entry controls';const atlasLabel=document.querySelector('[data-public-label="atlas"]');if(atlasLabel)atlasLabel.textContent=({en:'Mineral Atlas',fr:'Atlas minéral',tr:'Mineral Atlası',zh:'矿物图谱'})[lang]||'Mineral Atlas';const action=document.querySelector('.tr-action');if(action)action.textContent=t[8];const studioLabel={en:'Ulu Studio',fr:'Atelier Ulu',tr:'Ulu Stüdyosu',zh:'Ulu 工作室',chr:'Ulu Studio'},journalLabel={en:'Appalachian Diaries',fr:'Carnets des Appalaches',tr:'Apalaş Günlükleri',zh:'阿巴拉契亚日记',chr:'Appalachian Diaries'};document.querySelector('[data-public-label="studio"]').textContent=studioLabel[lang]||studioLabel.en;const journal=document.querySelector('.tr-journal-link');if(journal)journal.firstChild.textContent=({en:'Mineral Atlas',fr:'Atlas minéral',tr:'Mineral Atlası',zh:'矿物图谱'})[lang]||'Mineral Atlas';const kicker=document.querySelector('#research .tr-diary-heading');if(kicker)kicker.textContent=journalLabel[lang]||journalLabel.en;document.querySelectorAll('[data-desktop-label]').forEach(a=>{const b=document.querySelector('[data-public-label="'+a.dataset.desktopLabel+'"]');if(b)a.textContent=b.textContent});document.querySelectorAll('.tr-cherokee-greeting,.tr-cherokee-notice').forEach(e=>e.hidden=lang!=='chr');document.documentElement.lang=lang==='chr'?'en':lang;document.documentElement.dataset.locale=lang;const heading=document.querySelector('.tr-wordmark-experiment');if(heading){const titles={en:'ᎢᏲᎥᏁᏥᎥᏁᎶ ᎡᎾᏟᏥᎦ',fr:'Roches pensantes',tr:'Düşünen Kayalar',zh:'思考的岩石'};heading.textContent=titles[lang]||titles.en;heading.parentElement.setAttribute('aria-label',lang==='en'?'Thinking Rocks':titles[lang]||'Thinking Rocks');heading.classList.toggle('tr-latin-title',lang!=='en');}const fontLab=document.querySelector('[data-public-label="fontlab"]');if(fontLab){fontLab.textContent=({en:'Cherokee Font Experiment',fr:'Expérience typographique cherokee',tr:'Çeroki Yazı Tipi Deneyi',zh:'切罗基字体实验'})[lang]||'Cherokee Font Experiment';const desktop=document.querySelector('[data-desktop-label="fontlab"]');if(desktop)desktop.textContent=fontLab.textContent;}
}
soundButton.onclick=()=>{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');refreshPublicMenu();document.dispatchEvent(new Event('public-preferences'));void startSoundscape()};
langButton.onclick=()=>{langOptions.hidden=!langOptions.hidden;langButton.setAttribute('aria-expanded',String(!langOptions.hidden))};
document.querySelectorAll('[data-public-lang]').forEach(b=>b.onclick=()=>{localStorage.setItem('tr-language',b.dataset.publicLang);document.documentElement.lang=b.dataset.publicLang;langOptions.hidden=true;langButton.setAttribute('aria-expanded','false');refreshPublicMenu();document.dispatchEvent(new Event('public-preferences'))});
document.addEventListener('pointerdown',e=>{if((!menuPanel.hidden&&!menu.contains(e.target))||(desktopPrefs.open&&!desktopPrefs.contains(e.target)))closePublicMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePublicMenu()});
document.addEventListener('public-access',refreshPublicMenu);refreshPublicMenu();syncPublicRoute();

import { referenceGallery } from './collection.js'
import { api, element, renderEntry } from './transcript.js?v=messageimages1'
import { journalArticle,journalMedia,journalHighlights,journalText,journalTranscripts } from './journal-render.js?v=2'

import { homepageBasketry } from "./homepage-basketry.js?v=21";
import { opticalLab } from "./optics.js?v=28";
const requestedTransition=Number(new URLSearchParams(location.search).get("transition"));const shaderChoice=[2,5,6].includes(requestedTransition)?requestedTransition:5;

const opticsPreview=new URLSearchParams(location.search).get("optics")==="1";
const mobileWebKit=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const optics=opticalLab(document.getElementById("public-home"),{autonomous:!opticsPreview});
if(opticsPreview)document.getElementById("public-home").classList.add("tr-show-lab");
/* Curated homepage rotation; all specimens remain available in the laboratory or explicit preview. */
const params=new URLSearchParams(location.search);
const annotatedPreview=params.get("annotations")==="1"||(!opticsPreview&&params.get("annotations")!=="0");
const specimenParam=params.get("specimen");
const specimenFiles={"01":"01.jpg","02":"02.jpeg","03":"03.jpeg","04":"04.jpeg","05":"05.jpg","06":"06.jpg","07":"07.jpg","08":"06.jpg","09":"09.jpg","10":"10.jpg","11":"11v.jpg","11v":"11v.jpg","12":"12.jpg"};
const specimenPreview=annotatedPreview&&Object.hasOwn(specimenFiles,specimenParam);
const abstractKey="abstract-grain";
const curatedFiles=["06.jpg","05.jpg",abstractKey,"01.jpg","12.jpg","10.jpg","11v.jpg","09.jpg","03.jpeg","02.jpeg"];
const allFiles=["01.jpg","02.jpeg","03.jpeg","04.jpeg","05.jpg","06.jpg","07.jpg","08.jpg","09.jpg","10.jpg","12.jpg","11v.jpg"];
const bgFiles=specimenPreview?[specimenFiles[specimenParam]]:opticsPreview?allFiles:curatedFiles;
const bgLayer=document.querySelector('.tr-hero-background'),bgCounter=document.getElementById('tr-bg-counter');
const hero=document.getElementById('public-home'),basketry=homepageBasketry(hero,{annotations:annotatedPreview});
const captions={
 "01.jpg":"Dunite, New Zealand",
 "02.jpeg":"Garnetiferous mica schist",
 "03.jpeg":"Kink-folded muscovite",
 "04.jpeg":"Lithium-rich pegmatite",
 "05.jpg":"Folded mica schist",
 "06.jpg":"Quartz porphyry",
 "07.jpg":"Zoned plagioclase phenocrysts",
 "08.jpg":"Crystal with intersecting lamellae",
 "09.jpg":"Augite-bearing syenite",
 "10.jpg":"Granite",
 "11v.jpg":"Garnet mica schist, Scotland",
 "12.jpg":"Folded muscovite mica schist"
};
const mineralCaption=hero.querySelector('.tr-mineral-caption')||document.createElement('div');
mineralCaption.className='tr-mineral-caption';
if(!mineralCaption.isConnected)hero.append(mineralCaption);
function showMineralCaption(file){
 if(file===abstractKey){const name=document.createElement('span'),method=document.createElement('span');name.textContent='Abstract mineral grain';method.textContent='Generative pixel study';mineralCaption.replaceChildren(name,method);bgLayer.setAttribute('aria-label','Generative abstract mineral grain');mineralCaption.classList.remove('tr-caption-changing');mineralCaption.dataset.ready='true';return}
 const name=document.createElement('span'),method=document.createElement('span');
 name.textContent=(annotatedPreview?({'06.jpg':'Quartz porphyry','07.jpg':'Zoned plagioclase phenocrysts','10.jpg':'Granite with quartz and feldspars'})[file]:null)||captions[file]||'Mineral thin section';
 method.textContent='Polarized light micrograph';
 const detailText=({'11v.jpg':'1.2 mm field of view','07.jpg':'×2.5 at 35 mm','12.jpg':'×2.9 at 10 cm','09.jpg':'1.2 mm field of view','05.jpg':'3 mm field of view','03.jpeg':'7 mm field of view'})[file]||(annotatedPreview&&['01.jpg','06.jpg','02.jpeg','10.jpg'].includes(file)?'Interpretive mineral labels':'');
 const rows=[name,method];if(detailText){const detail=document.createElement('span');detail.textContent=detailText;rows.push(detail)}
 mineralCaption.replaceChildren(...rows);
 bgLayer.setAttribute('aria-label',rows.map(row=>row.textContent).join(', '));
 mineralCaption.classList.remove('tr-caption-changing');
 mineralCaption.dataset.ready='true';
}

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const surface=document.createElement('canvas'),paint=surface.getContext('2d',{alpha:false});
let current=null,transition=null,animationFrame=0,bgIndex=opticsPreview&&!specimenPreview?2:0,bgRequest=0,cycleTimer=0,loading=false;
const publicSequence=bgFiles.map((_,i)=>i);let preloaded=null,initialOverlay=null,routePaused=document.documentElement.classList.contains('tr-route-revealing')&&document.body.dataset.publicView==='public-home';
// Keep optics and basketry alive behind the entry veil.
function primeNext(){if(specimenPreview)return;const i=publicSequence.indexOf(bgIndex),index=publicSequence[(i+1)%publicSequence.length];if(bgFiles[index]===abstractKey){preloaded=null;return}if(preloaded?.index===index)return;const img=new Image();img.decoding='async';img.src='/assets/bg/'+bgFiles[index];const ready=img.decode?img.decode().catch(()=>null):new Promise(resolve=>{img.onload=resolve;img.onerror=resolve});preloaded={index,img,ready};ready.then(()=>{if(img.naturalWidth&&preloaded?.img===img)void basketry.prepare(img,bgFiles[index]==='06.jpg').catch(()=>{})});}
const testSettings={enabled:true,res:92,tol:45,count:8,visible:3,rotate:true,rotation:4,colour:'bright',motion:'snake',speed:14,length:65,interval:1,opacity:88,glow:0};
const settingsReady=specimenPreview?Promise.resolve(basketry.configure({...testSettings,res:112,tol:45,count:24,visible:5,colour:'bright',motion:'snake',speed:14,length:65})):opticsPreview?Promise.resolve():fetch('/api/background-animation',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{if(annotatedPreview)basketry.configure({...testSettings,...s,enabled:true,count:Math.max(3,s?.count||8),visible:3,length:Math.max(60,s?.length||65)});else if(s)basketry.configure(s)}).catch(()=>{if(annotatedPreview)basketry.configure(testSettings)});
function active(){return !hero.hidden&&!document.hidden&&document.body.classList.contains('archive-page')}
function pauseHome(){routePaused=true;clearTimeout(cycleTimer)}
document.addEventListener('tr-home-park',()=>{pauseHome();optics.suspend(true);basketry.suspend(true)});
document.addEventListener('tr-home-unpark',()=>{optics.suspend(false);basketry.suspend(false)});
async function resumeHome(){
 routePaused=false;optics.suspend(false);basketry.suspend(false);
 if(initialOverlay&&active()){
  const first=initialOverlay;initialOverlay=null;await Promise.race([settingsReady,new Promise(r=>setTimeout(r,650))]);if(mobileWebKit&&current===first&&active())optics.image(first.img,first.right);
  if(current!==first||!active()){if(current===first)initialOverlay=first;return}
  try{await basketry.prepare(first.img,first.right);if(current!==first||!active())return;if(!basketry.activatePrepared(first.img,first.right))basketry.image(first.img,first.right)}catch(e){console.warn('Initial mineral overlay preparation',e)}
  if(current!==first||!active())return;
  const start=performance.now();const fade=now=>{if(current!==first||!active())return;const t=Math.min(1,(now-start)/400);basketry.element.style.opacity=String(t);if(t<1)requestAnimationFrame(fade);else primeNext()};requestAnimationFrame(fade);
 }
 schedule();
}
document.addEventListener('tr-home-reveal-start',pauseHome);document.addEventListener('tr-home-reveal-end',()=>{void resumeHome();if(!document.querySelector('link[data-atlas-prefetch]')){const link=document.createElement('link');link.rel='prefetch';link.href='/mineral-atlas';link.setAttribute('data-atlas-prefetch','');document.head.append(link)}});
function schedule(){clearTimeout(cycleTimer);if(!routePaused&&!specimenPreview&&!opticsPreview&&active()&&!loading)cycleTimer=setTimeout(()=>{if(active()){const i=publicSequence.indexOf(bgIndex);previewBackground(publicSequence[(i+1)%publicSequence.length])}},annotatedPreview?18000:13000)}
function sizeSurface(){const w=Math.max(1,hero.clientWidth||innerWidth),h=Math.max(1,hero.clientHeight||innerHeight),scale=Math.min(1.5,1600/Math.max(w,h));const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(surface.width!==cw)surface.width=cw;if(surface.height!==ch)surface.height=ch}
function cover(photo,alpha=1,ctx=paint){if(!photo)return;const {img,right}=photo,w=ctx.canvas.width,h=ctx.canvas.height;if(photo.abstract){ctx.globalAlpha=alpha;ctx.drawImage(img,0,0,w,h);ctx.globalAlpha=1;return}const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;ctx.globalAlpha=alpha;ctx.drawImage(img,right&&matchMedia('(orientation: portrait)').matches?w-iw:(w-iw)/2,(h-ih)/2,iw,ih);ctx.globalAlpha=1}
function prepareShader(x){const make=photo=>{const c=document.createElement('canvas');c.width=surface.width;c.height=surface.height;const g=c.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);cover(photo,1,g);return c};return optics.transition(make(x.from),make(x.to),x.from?shaderChoice:1)}
function composite(from,to,t){paint.globalAlpha=1;paint.fillStyle='#000';paint.fillRect(0,0,surface.width,surface.height);cover(from);cover(to,t)}
function finishTransition(){
 if(!transition)return;cancelAnimationFrame(animationFrame);const x=transition;transition=null;current=x.to;
 const photo=current,request=bgRequest;
 showMineralCaption(photo.abstract?abstractKey:photo.url.split('/').pop());
 if(photo.abstract){
  if(x.gpu)optics.settle();
  // Preserve the previous mineral contour field over the abstract ground (the original glitch effect).
  basketry.element.style.opacity='1';
  // The animated canvas becomes the settled source in the same optical renderer.
  surface.style.visibility='visible';composite(null,photo,1);optics.image(photo.img,false,true);
  hero.classList.add('tr-weave-ready');loading=false;startAbstract();primeNext();schedule();return;
 }
 if(!x.gpu||!optics.settle()){composite(null,photo,1);surface.style.visibility='hidden';bgLayer.style.backgroundImage='url("'+photo.url+'")';bgLayer.classList.toggle('tr-right-crop',photo.right);optics.image(photo.img,photo.right)}
 else{
  // This layer is behind an opaque WebGL canvas. Updating its fallback is not part of the final frame.
  setTimeout(()=>{if(current!==photo||bgRequest!==request)return;bgLayer.style.backgroundImage='url("'+photo.url+'")';bgLayer.classList.toggle('tr-right-crop',photo.right)},550)
 }
 hero.classList.add('tr-weave-ready');loading=false;schedule();
 if(!x.from){basketry.element.style.opacity='1';primeNext();return}
 basketry.element.style.opacity='0';
 // The old pattern is already transparent. Give the optical frame time to present.
 requestAnimationFrame(()=>setTimeout(async()=>{
  if(current!==photo||bgRequest!==request)return;
  try{if(!basketry.activatePrepared(photo.img,photo.right)){await basketry.prepare(photo.img,photo.right);if(current!==photo||bgRequest!==request)return;basketry.activatePrepared(photo.img,photo.right)}}catch(e){console.warn('Mineral overlay preparation',e)}
  if(current!==photo||bgRequest!==request)return;
  let start=null;const fade=now=>{if(current!==photo||bgRequest!==request)return;if(start===null)start=now;const t=Math.min(1,(now-start)/280);basketry.element.style.opacity=String(t*t*(3-2*t));if(t<1)requestAnimationFrame(fade);else primeNext()};requestAnimationFrame(fade)
 },80))
}
let abstractRaf=0,abstractLast=0,wasActive=active();
const abstractField=document.createElement('canvas');abstractField.width=320;abstractField.height=200;
const ag=abstractField.getContext('2d'), pixels=ag.createImageData(320,200), abstractBase=new Uint8ClampedArray(pixels.data.length);
for(let y=0;y<200;y++)for(let x=0;x<320;x++){const i=(y*320+x)*4,u=x/320,v=y/200,p=Math.max(0,1-Math.hypot((u-.35)*.8,(v-.15)*.85)),r=Math.max(0,1-Math.hypot((u-.95)*1.2,(v-.95)*1.1));abstractBase[i]=28+65*p+35*r;abstractBase[i+1]=12+32*p+9*(1-u);abstractBase[i+2]=36+57*p-35*r;pixels.data[i+3]=255}
function paintAbstract(now){const drift=2.3*Math.sin(now/2800);for(let i=0;i<pixels.data.length;i+=4){const n=(Math.random()-.5)*29;pixels.data[i]=abstractBase[i]+n+drift;pixels.data[i+1]=abstractBase[i+1]+n;pixels.data[i+2]=abstractBase[i+2]+n-drift}ag.putImageData(pixels,0,0)}

const abstractImage=document.createElement('canvas'),abstractPaint=abstractImage.getContext('2d',{alpha:false});
function refreshAbstract(now){
 paintAbstract(now);
 if(abstractImage.width!==surface.width)abstractImage.width=surface.width;
 if(abstractImage.height!==surface.height)abstractImage.height=surface.height;
 abstractPaint.imageSmoothingEnabled=false;
 abstractPaint.drawImage(abstractField,0,0,abstractImage.width,abstractImage.height);
}
function stopAbstract(){cancelAnimationFrame(abstractRaf);abstractRaf=0}
function startAbstract(){
 stopAbstract();if(!current?.abstract||!active()||reduced.matches)return;abstractLast=0;
 function animate(now){
  if(!active()||!current?.abstract||transition)return;
  if(now-abstractLast>=32){sizeSurface();refreshAbstract(now);composite(null,current,1);abstractLast=now}
  abstractRaf=requestAnimationFrame(animate)
 }
 abstractRaf=requestAnimationFrame(animate)
}
function visibility(){const now=active();if(!now){finishTransition();clearTimeout(cycleTimer);stopAbstract()}else{if(!wasActive&&current&&!transition){sizeSurface();if(current.abstract){refreshAbstract(performance.now());composite(null,current,1);surface.style.visibility='visible';optics.image(current.img,false,true);startAbstract()}else optics.image(current.img,current.right)}schedule()}wasActive=now}
reduced.addEventListener?.('change',()=>{if(reduced.matches)stopAbstract();else startAbstract()});
new MutationObserver(visibility).observe(hero,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(visibility).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',visibility);

if(opticsPreview)try{const saved=localStorage.getItem('tr-bg-preview-v2');const found=bgFiles.indexOf(saved);if(found>=0)bgIndex=found}catch{}
if(!opticsPreview){surface.className='tr-transition-surface';surface.setAttribute('aria-hidden','true');hero.insertBefore(surface,hero.querySelector('#tr-optical-canvas'));sizeSurface();composite(null,null,0);if(!mobileWebKit)optics.image(surface,false,false);else surface.style.visibility='hidden'}
function previewBackground(index){
 clearTimeout(cycleTimer);finishTransition();stopAbstract();clearTimeout(cycleTimer);loading=true;
 bgIndex=(index+bgFiles.length)%bgFiles.length;
 const file=bgFiles[bgIndex],isAbstract=file===abstractKey,url=isAbstract?null:'/assets/bg/'+file,request=++bgRequest;
 bgCounter.textContent=String(bgIndex+1).padStart(2,'0')+' / '+String(bgFiles.length).padStart(2,'0')+' · '+(isAbstract?'Grain':file.split('.')[0]);
 const cached=preloaded?.index===bgIndex?preloaded:null;const img=isAbstract?abstractImage:cached?cached.img:new Image();if(!isAbstract)img.decoding='async';
 const loaded=async()=>{if(request!==bgRequest)return;const right=file==='06.jpg',to={img,right,url,abstract:isAbstract};
  if(opticsPreview){showMineralCaption(file);bgLayer.style.backgroundImage='url("'+url+'")';bgLayer.classList.toggle('tr-right-crop',right);optics.image(img,right);hero.classList.add('tr-weave-ready');loading=false;try{localStorage.setItem('tr-bg-preview-v2',file)}catch{}return}
  // A decoded first photograph is the stable surface for the route reveal.
  // Never run the mineral shader transition and the route fade simultaneously.
  if(!current&&!isAbstract){
   current=to;surface.style.visibility='hidden';bgLayer.style.backgroundImage='url("'+url+'")';bgLayer.classList.toggle('tr-right-crop',right);
   optics.image(img,right);showMineralCaption(file);await Promise.race([settingsReady,new Promise(r=>setTimeout(r,650))]);if(request!==bgRequest)return;try{await basketry.prepare(img,right);if(request!==bgRequest)return;if(!basketry.activatePrepared(img,right))basketry.image(img,right)}catch(e){console.warn('Initial mineral overlay preparation',e);basketry.image(img,right)}if(request!==bgRequest)return;basketry.element.style.opacity='1';initialOverlay=null;optics.suspend(false);basketry.suspend(false);
   hero.classList.add('tr-weave-ready');loading=false;if(!routePaused&&active())void resumeHome();return;
  }
  await settingsReady;if(request!==bgRequest)return;
  sizeSurface();
  if(isAbstract)refreshAbstract(performance.now());
  if(!current&&!isAbstract){basketry.image(img,right);basketry.element.style.opacity='0'}
  mineralCaption.classList.add('tr-caption-changing');
  transition={from:current,to,progress:0,gpu:false};transition.gpu=prepareShader(transition);
  surface.style.visibility=transition.gpu?'hidden':'visible';if(!transition.gpu)composite(current,to,0);
  const duration=current?720:1350;
  if(reduced.matches||!active()){if(transition.gpu)optics.progress(1);finishTransition();return}
  let began=null;
  function frame(now){
   if(!transition||request!==bgRequest)return;if(!active()){finishTransition();return}
   if(began===null)began=now;const t=Math.min(1,(now-began)/duration);
   // Smooth endpoint velocity, avoiding an abrupt stop in displacement.
   const q=t*t*(3-2*t);transition.progress=q;
   if(transition.gpu)optics.progress(q);else composite(transition.from,to,q);
   basketry.element.style.opacity=String(to.abstract?1:transition.from?1-q:q);
   if(t<1)animationFrame=requestAnimationFrame(frame);
   else animationFrame=requestAnimationFrame(()=>{if(transition&&request===bgRequest)finishTransition()});
  }
  animationFrame=requestAnimationFrame(frame)
 };
 if(isAbstract){void loaded();return}
 img.onerror=()=>{if(request===bgRequest){bgCounter.textContent=file+' unavailable';hero.classList.add('tr-weave-ready');loading=false;schedule()}};
 if(cached){cached.ready.then(()=>{if(img.naturalWidth)loaded();else img.onerror()})}else{img.onload=()=>{(img.decode?img.decode().catch(()=>{}):Promise.resolve()).then(loaded)};img.src=url}
}
document.getElementById('tr-bg-prev').onclick=()=>previewBackground(bgIndex-1);
document.getElementById('tr-bg-next').onclick=()=>previewBackground(bgIndex+1);
document.addEventListener('keydown',e=>{if(!specimenPreview&&(opticsPreview||annotatedPreview)&&document.body.classList.contains('archive-page')&&!document.getElementById('public-home').hidden&& !e.target.closest('input,textarea,select') && !document.getElementById('tr-menu-toggle').matches('[aria-expanded=true]')){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();previewBackground(bgIndex+(e.key==='ArrowRight'?1:-1))}}});
previewBackground(bgIndex);

// The public Mineral Atlas is a standalone route. Do not initialize its hidden legacy canvas during Home entrance.
// Its references and instrument are loaded only if that legacy panel is explicitly exposed.
const legacyAtlas=document.getElementById('minerals');if(legacyAtlas&&!legacyAtlas.hidden){referenceGallery(document.querySelector('#reference-gallery'));void import('/mineral-atlas.js?v=5').then(m=>m.installMineralAtlas(legacyAtlas))}

let journalFeedRevision=0;
async function renderJournalFeed(){
  const rev=++journalFeedRevision;
  const archive=document.querySelector('#archive');if(!archive)return;
  archive.classList.add('tr-journal-feed')
  function observe(node,fn){
    if('IntersectionObserver' in window){const obs=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){obs.disconnect();void fn()}},{rootMargin:'350px'});obs.observe(node)}else void fn()
  }
  try{
    const [journalResult,legacyResult]=await Promise.allSettled([api('journal-feed'),api('archive')])
    if(rev!==journalFeedRevision)return;
    archive.replaceChildren();
    const journal=journalResult.status==='fulfilled'?journalResult.value:[]
    const legacy=legacyResult.status==='fulfilled'?legacyResult.value:[]
    const posts=[...journal.map(p=>({...p,editorial:true})),...legacy.map(p=>({...p,date:p.entryDate||p.createdAt.slice(0,10),time:'',editorial:false}))]
    posts.sort((a,b)=>(b.date+'T'+(b.time||'00:00')+' '+b.createdAt).localeCompare(a.date+'T'+(a.time||'00:00')+' '+a.createdAt))
    for(const post of posts){
      const {article,main}=journalArticle(post)
      const media=element('div','','tr-journal-hydrate')
      if(post.imageCount||!post.editorial)main.append(media)
      if(post.editorial){journalHighlights(main,post.highlights);journalText(main,post.body)}
      let request
      const fetchPost=()=>request||(request=api((post.editorial?'journal-feed':'archive')+'?id='+encodeURIComponent(post.id)).catch(err=>{request=null;throw err}))
      if(post.editorial){
        if(post.imageCount)observe(article,async()=>{try{journalMedia(media,(await fetchPost()).images)}catch{media.textContent='Image unavailable. Refresh to retry.'}})
        if(post.hasTranscripts)journalTranscripts(main,null,async()=>(await fetchPost()).transcripts)
      }else{
        const details=element('details','','tr-journal-transcript'),summary=element('summary','Read full entry'),content=element('div');details.append(summary,content);main.append(details);
        observe(article,async()=>{try{const data=await fetchPost();journalMedia(media,data.images);journalText(media,data.notes);if(!data.turns?.length)details.hidden=true}catch{media.textContent='Entry unavailable. Refresh to retry.'}})
        details.addEventListener('toggle',async()=>{if(!details.open||content.dataset.loaded)return;content.textContent='Loading…';try{const rendered=renderEntry(await fetchPost());rendered.querySelector('h2')?.remove();content.replaceChildren(rendered);content.dataset.loaded='true'}catch{content.textContent='Could not load entry. Close and reopen to retry.'}})
      }
      archive.append(article)
    }
    if(!posts.length)archive.append(element('p',journalResult.status==='rejected'&&legacyResult.status==='rejected'?'The journal is temporarily unavailable.':'The first entries will appear here as the research unfolds.','tr-diary-empty'))
    else if(journalResult.status==='rejected'||legacyResult.status==='rejected')archive.append(element('p','Some entries are temporarily unavailable.','tr-diary-empty'))
  }catch{if(rev===journalFeedRevision)archive.replaceChildren(element('p','The journal is temporarily unavailable.','tr-diary-empty'))}
}
void renderJournalFeed();document.addEventListener('public-access',()=>void renderJournalFeed());
