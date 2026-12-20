const menuToggle=document.querySelector('#tr-threshold-toggle'),menuPanel=document.querySelector('#tr-threshold-panel'),publicMenu=document.querySelector('#tr-threshold-menu');
if(menuToggle&&menuPanel){
 const soundButton=document.querySelector('#tr-threshold-sound'),languageButton=document.querySelector('#tr-threshold-language'),languages=document.querySelector('#tr-threshold-languages');
 const labels={
  en:['Home','Project','Appalachian Diaries','Mineral Atlas','Ulu Studio','Sound','On','Off','Language','English'],
  fr:['Accueil','Projet','Carnets des Appalaches','Atlas minéral','Atelier Ulu','Son','Oui','Non','Langue','Français'],
  tr:['Ana sayfa','Proje','Apalaş Günlükleri','Mineral Atlası','Ulu Stüdyosu','Ses','Açık','Kapalı','Dil','Türkçe'],
  zh:['首页','项目','阿巴拉契亚日记','矿物图谱','Ulu 工作室','声音','开启','关闭','语言','中文']
 };
 const refresh=()=>{
  const lang=localStorage.getItem('tr-language')||'en',t=labels[lang]||labels.en,on=localStorage.getItem('tr-sound')==='on';
  const brand=document.querySelector('.tr-studio-public .tr-brand-glyphs');if(brand){const names={en:'ᎢᏲᎥᏁᏥᎥᏁᎶ ᎡᎾᏟᏥᎦ',fr:'Roches pensantes',tr:'Düşünen Kayalar',zh:'思考的岩石'},isEnglish=!names[lang]||lang==='en';brand.textContent=names[lang]||names.en;brand.classList.toggle('tr-latin-title',!isEnglish);brand.parentElement.setAttribute('aria-label',isEnglish?'Thinking Rocks':names[lang]);}
  ['home','project','archive','atlas','studio'].forEach((key,i)=>{for(const a of document.querySelectorAll('[data-threshold-label="'+key+'"],[data-threshold-desktop="'+key+'"]'))a.textContent=t[i]});const settings=({en:'Settings',fr:'Réglages',tr:'Ayarlar',zh:'设置'})[lang]||'Settings';for(const a of document.querySelectorAll('[data-threshold-label="controls"],[data-threshold-desktop="controls"]'))a.textContent=settings;
  soundButton.textContent=t[5]+': '+t[on?6:7];soundButton.setAttribute('aria-pressed',String(on));
  languageButton.textContent=t[8]+': '+t[9];
  languages.querySelectorAll('[data-threshold-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.thresholdLang===(labels[lang]?lang:'en'))));
 };
 const setLanguages=open=>{languageButton.setAttribute('aria-expanded',String(open));languages.hidden=!open;languages.inert=!open};
 const setMenu=open=>{menuToggle.setAttribute('aria-expanded',String(open));menuPanel.hidden=!open;menuPanel.inert=!open;if(!open)setLanguages(false);else refresh()};
 menuToggle.addEventListener('click',()=>setMenu(menuPanel.hidden));
 soundButton.addEventListener('click',()=>{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');refresh();document.dispatchEvent(new Event('public-preferences'));});
 languageButton.addEventListener('click',()=>setLanguages(languages.hidden));
 languages.querySelectorAll('[data-threshold-lang]').forEach(b=>b.addEventListener('click',()=>{localStorage.setItem('tr-language',b.dataset.thresholdLang);refresh();setLanguages(false);languageButton.focus();document.dispatchEvent(new Event('public-preferences'))}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menuPanel.hidden){if(!languages.hidden){setLanguages(false);languageButton.focus()}else{setMenu(false);menuToggle.focus()}}});
 document.addEventListener('pointerdown',e=>{if(!menuPanel.hidden&&!publicMenu.contains(e.target))setMenu(false)});
 window.addEventListener('storage',e=>{if(e.key==='tr-language'||e.key==='tr-sound'){refresh();document.dispatchEvent(new Event('public-preferences'))}});
 setMenu(false);refresh();
 document.addEventListener('studio-access',()=>{setMenu(false);refresh()});
}

// Silent public guide. Keep the outgoing decoded frame below the incoming clip.
const guide=document.querySelector('.tr-threshold-guide'),login=document.querySelector('#login');
if(guide&&login){
 const clips=[...guide.querySelectorAll('video')],reduced=matchMedia('(prefers-reduced-motion: reduce)'),order=['idle','wave','bored'];let active=0,step=0,running=false,changing=false,ticket=0,settle=0;
 const visible=()=>document.body.classList.contains('studio-locked')&&!login.hidden&&!document.hidden&&guide.getClientRects().length>0;
 function prepare(){const v=clips[1-active],name=order[(step+1)%order.length];if(v.dataset.guideClip!==name){v.dataset.guideClip=name;v.preload='auto';v.src='/assets/ulu/'+name+'.mp4';v.load()}return v}
 function stop(){running=false;changing=false;ticket++;clearTimeout(settle);for(const v of clips){v.pause();v.classList.remove('is-entering')}clips[active].classList.add('is-current');clips[1-active].classList.remove('is-current')}
 function firstFrame(v){return new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve()};const timer=setTimeout(finish,230);if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(finish);else if(v.readyState>=2)requestAnimationFrame(finish);else v.addEventListener('loadeddata',finish,{once:true})})}
 async function next(){
  if(!running||changing||!visible())return;changing=true;const id=++ticket,old=clips[active],i=1-active,v=prepare();
  try{v.currentTime=0;await v.play();await firstFrame(v);if(!running||id!==ticket||!visible()){v.pause();return}
   // The old frame remains fully opaque throughout the incoming fade.
   v.classList.add('is-entering');active=i;step=(step+1)%order.length;
   settle=setTimeout(()=>{if(id!==ticket||!running)return;v.classList.add('is-current');v.classList.remove('is-entering');old.classList.remove('is-current');old.pause();changing=false;prepare()},240)
  }catch(e){if(id===ticket&&running){old.currentTime=0;void old.play().catch(()=>{});changing=false}}
 }
 function sync(){if(!visible()||reduced.matches){stop();return}if(running)return;running=true;clips[active].classList.add('is-current');void clips[active].play().catch(()=>{});prepare()}
 clips[0].dataset.guideClip='idle';clips[0].classList.add('is-current');for(const v of clips){v.addEventListener('ended',()=>{if(v===clips[active])void next()});v.addEventListener('timeupdate',()=>{if(v===clips[active]&&Number.isFinite(v.duration)&&v.duration-v.currentTime<.42)void next()})}
 const mo=new MutationObserver(sync);mo.observe(document.body,{attributes:true,attributeFilter:['class']});mo.observe(login,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',sync);document.addEventListener('studio-access',sync);reduced.addEventListener('change',sync);sync();
}
