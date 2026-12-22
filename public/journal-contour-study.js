import { homepageBasketry } from './homepage-basketry.js?v=22';
import { referenceMicrographs } from './journal-micrographs.js?v=3';

const settings = {enabled:true,res:92,tol:45,count:8,visible:3,rotate:true,rotation:4,colour:'bright',motion:'snake',speed:14,length:65,interval:1,opacity:88,glow:0};

export function journalContourStudy(main) {
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-diary-contours-inline';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Specimen');
  for (const [file, name] of referenceMicrographs) select.add(new Option(name,file));
  const hero = document.createElement('div');
  hero.className = 'tr-diary-contour-image';
  const photo = document.createElement('img');
  photo.alt = referenceMicrographs[0][1] + ', polarised-light micrograph';
  photo.src = '/assets/diaries/entry010/micrographs/07.webp';
  photo.loading = 'lazy';
  photo.decoding = 'async';
  hero.append(photo);
  const status = document.createElement('span');
  status.className = 'tr-diary-contour-status';
  status.setAttribute('role','status');
  const caption = document.createElement('figcaption');
  caption.textContent = 'Interpretive contour mapping, a visual experiment from the Thinking Rocks homepage';
  figure.append(select, hero, status, caption);
  main.append(figure);

  let renderer, ready = false, started = false, visible = false, scrolling = false, request = 0;
  let settingsReady;
  function updateMotion() {
    renderer?.suspend(!ready || !visible || scrolling || document.hidden);
  }
  async function show() {
    started = true;
    const token = ++request;
    const [file,name] = referenceMicrographs.find(item => item[0] === select.value);
    const image = new Image();
    image.src = '/assets/bg/' + file;
    try {
      await image.decode();
      if (token !== request || !figure.isConnected) return;
      if (!renderer) {
        const currentSettings = await settingsReady;
        if (token !== request || !figure.isConnected) return;
        renderer = homepageBasketry(hero,{annotations:true, labels:false, frameInterval:48});
        renderer.suspend(true);
        renderer.configure(currentSettings);
      }
      await renderer.prepare(image,file==='06.jpg');
      if (token !== request || !figure.isConnected) return;
      if (!renderer.activatePrepared(image,file==='06.jpg')) renderer.image(image,file==='06.jpg');
      photo.src = image.src;
      photo.alt = name + ', polarised-light micrograph';
      ready = true;
      hero.dataset.ready = 'true';
      status.textContent = '';
      updateMotion();
    } catch {
      if (token === request) status.textContent = 'This specimen could not be loaded.';
    }
  }
  function start() {
    settingsReady ??= fetch('/api/background-animation',{cache:'no-store'}).then(response => response.ok ? response.json() : null)
      .then(saved => ({...settings,...saved,enabled:true,count:Math.max(3,saved?.count||8),visible:3,colour:'bright',glow:0}))
      .catch(() => settings);
    return show();
  }
  select.addEventListener('change', () => { void start(); });
  const visibility = new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    if (visible && !scrolling && !started) void start();
    updateMotion();
  });
  visibility.observe(hero);
  figure.addEventListener('diary-scroll', event=>{
    scrolling = event.detail;
    if (visible && !scrolling && !started) void start();
    updateMotion();
  });
}
