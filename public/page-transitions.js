/* Route choreography is independent of the Atlas renderer. Only compositor opacity changes. */
(()=>{
 const html=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const delay=ms=>new Promise(r=>setTimeout(r,reduced.matches?0:ms));
 const frame=()=>new Promise(r=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);r()};const timer=setTimeout(finish,160);requestAnimationFrame(()=>requestAnimationFrame(finish))});
 const audio=(kind,duration)=>document.dispatchEvent(new CustomEvent('tr-route-audio-'+kind,{detail:{duration:reduced.matches?50:duration}}));
 const classes=['tr-route-boot','tr-route-black-out','tr-route-body-fade','tr-route-home-text-hidden','tr-route-home-text-fade','tr-route-atlas-header-hidden','tr-route-atlas-header-fade','tr-route-loading-atlas'];
 let busy=false,replaying=false,serial=0,lastView=null,atlasPromise=null;
 const clear=()=>html.classList.remove(...classes);
 function hold(){html.classList.add('tr-route-boot');html.classList.remove('tr-route-black-out','tr-route-body-fade')}
 function waitHome(){
  const home=document.getElementById('public-home');
  if(!home||home.classList.contains('tr-weave-ready'))return Promise.resolve();
  return new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);observer.disconnect();resolve()};const observer=new MutationObserver(()=>{if(home.classList.contains('tr-weave-ready'))done()});observer.observe(home,{attributes:true,attributeFilter:['class']});timer=setTimeout(()=>{if(!home.classList.contains('tr-weave-ready')){const bg=home.querySelector('.tr-hero-background');if(bg&&!bg.style.backgroundImage)bg.style.backgroundImage='url("/assets/bg/06.jpg")';home.classList.add('tr-weave-ready')}done()},2600)});
 }
 async function reveal(view,force=false){
  if(!force&&lastView===view&&!busy&&!html.classList.contains('tr-route-boot'))return;
  if(!force&&lastView===view&&html.classList.contains('tr-route-revealing'))return;
  lastView=view;const id=++serial;html.classList.add('tr-route-revealing');hold();
  if(view==='public-home'){
   html.classList.add('tr-route-home-text-hidden','tr-route-home-text-fade');
   document.dispatchEvent(new Event('tr-home-reveal-start'));
   await waitHome();if(id!==serial)return;
   // Animate a cheap black layer instead of compositing the whole animated page.
   const veil=document.createElement('div');veil.className='tr-home-reveal-veil';veil.setAttribute('aria-hidden','true');document.body.append(veil);
   await frame();if(id!==serial){veil.remove();return}
   html.classList.remove('tr-route-boot');
   await frame();if(id!==serial){veil.remove();return}
   audio('in',900);
   const a=!reduced.matches&&veil.animate?veil.animate([{opacity:1},{opacity:0}],{duration:900,easing:'ease-in-out',fill:'both'}):null;
   if(a){try{await Promise.race([a.finished,delay(1050)])}catch{}}
   veil.remove();if(id!==serial)return;
   // Establish the text's hidden compositor layer before changing its opacity.
   await frame();if(id!==serial)return;
   const textParts=[...document.querySelectorAll('.tr-public-header,#public-home>.tr-poster,#public-home>.tr-va-logo,#public-home>.tr-mineral-caption')];
   const animations=!reduced.matches?textParts.map(el=>el.animate?.([{opacity:0},{opacity:1}],{duration:900,easing:'ease-in-out',fill:'both'})).filter(Boolean):[];
   html.classList.remove('tr-route-home-text-hidden','tr-route-home-text-fade');
   if(animations.length){try{await Promise.race([Promise.all(animations.map(a=>a.finished)),delay(1020)])}catch{}animations.forEach(a=>a.cancel())}else await delay(900);
   if(id!==serial)return;
   clear();html.classList.remove('tr-route-revealing');busy=false;
   document.dispatchEvent(new Event('tr-home-reveal-end'));return;
  }
  await frame();if(id!==serial)return;
  html.classList.add('tr-route-body-fade');html.classList.remove('tr-route-boot');audio('in',460);
  await delay(460);if(id!==serial)return;
  clear();html.classList.remove('tr-route-revealing');busy=false;
 }
 function atlasReady(project,returning=false){
  if(atlasPromise)return atlasPromise;
  atlasPromise=(async()=>{
   ++serial;lastView='minerals';
   if(returning){project?.();await frame();html.classList.add('tr-route-body-fade');html.classList.remove('tr-route-boot','tr-route-black-out','tr-route-loading-atlas');audio('in',460);await delay(460);clear();busy=false;return}
   if(document.fonts?.ready)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,180))]);
   project?.();html.classList.add('tr-route-atlas-header-hidden','tr-route-atlas-header-fade');
   await frame();html.classList.remove('tr-route-boot','tr-route-black-out','tr-route-loading-atlas');
   await frame();
   audio('in',1000);
   const header=document.querySelector('.tr-experiment-header');
   // Explicit compositor keyframes: never depend on style-transition coalescing.
   const fade=!reduced.matches&&header?.animate?header.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease-in-out',fill:'both'}):null;
   html.classList.remove('tr-route-atlas-header-hidden');
   if(fade){try{await Promise.race([fade.finished,delay(550)])}catch{}fade.cancel()}else await delay(450);
   html.classList.remove('tr-route-atlas-header-fade');busy=false;
  })();
  return atlasPromise;
 }
 const routePath=u=>u.pathname.replace(/\/$/,'')||'/';
 const routes=new Set(['/','/project','/appalachian-diaries','/mineral-atlas','/studio','/controls']);
 document.addEventListener('click',async e=>{
  if(replaying||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  const a=e.target.closest?.('a[href]');if(!a||a.download||a.target&&a.target!=='_self')return;
  const u=new URL(a.href,location.href),path=routePath(u);
  if(u.origin!==location.origin||u.hash||!routes.has(path)||path===routePath(location))return;
  // The Enter gesture must retain its native fullscreen and audio activation.
  if(document.body.classList.contains('controls-page'))return;
  e.preventDefault();e.stopImmediatePropagation();if(busy)return;
  busy=true;++serial;html.classList.remove('tr-route-revealing','tr-route-boot','tr-route-body-fade','tr-route-atlas-header-hidden','tr-route-atlas-header-fade');
  const leavingHome=document.body.dataset.publicView==='public-home'&&document.body.classList.contains('archive-page'),toAtlas=path==='/mineral-atlas';audio('out',leavingHome?(toAtlas?670:1070):420);
  if(leavingHome){
   html.classList.add('tr-route-home-text-fade','tr-route-home-text-hidden');
   await delay(toAtlas?330:650);
  }
  html.classList.add('tr-route-black-out');await delay(toAtlas?340:420);if(toAtlas)html.classList.add('tr-route-loading-atlas');
  if(path==='/'&&!document.body.classList.contains('controls-page')&&(!document.querySelector('#archive-scene')||document.body.dataset.publicView==='minerals')){
   try{sessionStorage.setItem('tr-home-nav',String(Date.now()))}catch{}
  }
  if(path==='/'&&window.parent!==window&&document.body.dataset.publicView==='minerals'){
   try{if(window.parent.location.origin===location.origin&&window.parent.TRReturnHome?.())return}catch{}
  }
  replaying=true;try{if(a.isConnected)a.click();else location.assign(u.href)}finally{replaying=false}
  // A cancelled or failed navigation should never leave the current page black.
  const ticket=serial;setTimeout(()=>{if(ticket===serial&&busy)reveal(lastView||document.body.dataset.publicView||'other',true)},5000);
 },true);
 function hostReady(){++serial;clear();html.classList.remove('tr-route-revealing');busy=false;lastView='host'}
 window.TRPageTransition={reveal,atlasReady,hostReady};
 document.addEventListener('DOMContentLoaded',()=>{
  if(!document.body.dataset.shell&&document.body.classList.contains('studio-page'))void reveal('studio');
 });
 window.addEventListener('pageshow',e=>{if(e.persisted){busy=false;void reveal(document.body.dataset.publicView||lastView||'other',true)}});
 setTimeout(()=>{if(html.classList.contains('tr-route-boot')&&!html.classList.contains('tr-route-revealing')&&!atlasPromise&&!document.querySelector('[data-atlas-restoring]'))void reveal(document.body.dataset.publicView||'other',true)},2500);
})();
