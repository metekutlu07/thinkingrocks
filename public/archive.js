const publicViews=['public-home','research','about'];
function publicView(id){document.getElementById('tr-public-menu').open=false;if(!publicViews.includes(id))id='public-home';document.querySelector('.tr-wordmark').hidden=id==='public-home';for(const name of publicViews){const el=document.getElementById(name);el.hidden=name!==id;if(name===id)el.scrollTop=0;}document.querySelectorAll('.tr-public-header a[href^="#"]').forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
document.querySelectorAll('.tr-public-header a[href^="#"],.tr-action[href^="#"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();publicView(a.hash.slice(1))}));
document.addEventListener('public-access',()=>publicView('public-home'));publicView('public-home');
const menu=document.getElementById('tr-public-menu'),langButton=document.getElementById('tr-menu-language'),soundButton=document.getElementById('tr-menu-sound'),langOptions=document.getElementById('tr-menu-languages');
const menuLabels={en:['Home','Project','Archive','Sound','On','Off','Language','English','Explore the archive'],fr:['Accueil','Projet','Archives','Son','Oui','Non','Langue','Français','Explorer les archives'],tr:['Ana sayfa','Proje','Arşiv','Ses','Açık','Kapalı','Dil','Türkçe','Arşivi keşfet'],zh:['首页','项目','档案','声音','开启','关闭','语言','中文','探索档案']};
function refreshPublicMenu(){
 const lang=localStorage.getItem('tr-language')||'en',t=menuLabels[lang]||menuLabels.en,on=localStorage.getItem('tr-sound')==='on';
 for(const [i,key] of ['home','project','archive'].entries())document.querySelector('[data-public-label="'+key+'"]').textContent=t[i];
 soundButton.textContent=t[3]+': '+t[on?4:5];soundButton.setAttribute('aria-pressed',String(on));
 langButton.textContent=t[6]+': '+t[7];document.querySelectorAll('[data-public-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.publicLang===lang)));
 document.querySelector('.tr-action').textContent=t[8];
}
soundButton.onclick=()=>{localStorage.setItem('tr-sound',localStorage.getItem('tr-sound')==='on'?'off':'on');refreshPublicMenu();document.dispatchEvent(new Event('public-preferences'))};
langButton.onclick=()=>{langOptions.hidden=!langOptions.hidden;langButton.setAttribute('aria-expanded',String(!langOptions.hidden))};
document.querySelectorAll('[data-public-lang]').forEach(b=>b.onclick=()=>{localStorage.setItem('tr-language',b.dataset.publicLang);document.documentElement.lang=b.dataset.publicLang;langOptions.hidden=true;langButton.setAttribute('aria-expanded','false');refreshPublicMenu();document.dispatchEvent(new Event('public-preferences'))});
document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});
document.addEventListener('public-access',refreshPublicMenu);refreshPublicMenu();

import { referenceGallery } from './collection.js'
import { api, element, renderEntry } from './transcript.js'

referenceGallery(document.querySelector('#reference-gallery'))

const archive = document.querySelector('#archive')
try {
  const entries = await api('archive')
  for (const entry of entries) {
    const article = element('article', '', 'archive-card')
    const details = element('details')
    const summary = element('summary')
    summary.append(element('span', entry.title), element('span', [
      entry.imageCount ? entry.imageCount + (entry.imageCount === 1 ? ' image' : ' images') : '',
      entry.turnCount ? 'Dialogue' : ''
    ].filter(Boolean).join(' · ') || 'Field note', 'meta'))
    const content = element('div')
    details.append(summary, content)
    article.append(details)
    let loading = false
    let loaded = false
    details.addEventListener('toggle', async () => {
      if (!details.open || loading || loaded) return
      loading = true
      content.textContent = 'Loading entry…'
      try {
        const rendered = renderEntry(await api('archive?id=' + encodeURIComponent(entry.id)))
        rendered.querySelector('h2').remove()
        content.replaceChildren(rendered)
        loaded = true
      } catch {
        content.textContent = 'This entry could not be opened.'
      } finally { loading = false }
    })
    archive.append(article)
  }
  if (!entries.length) archive.append(element('p', 'No published entries yet.', 'meta'))
} catch {
  archive.append(element('p', 'The archive is temporarily unavailable.', 'meta'))
}
