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
  ['home','project','archive','atlas','studio'].forEach((key,i)=>menuPanel.querySelector('[data-threshold-label="'+key+'"]').textContent=t[i]);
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
