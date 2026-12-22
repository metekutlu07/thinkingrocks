import { homepageBasketry } from './homepage-basketry.js?v=22';
import { referenceMicrographs } from './journal-micrographs.js?v=4';

const settings = {enabled:true,res:92,tol:45,count:8,visible:3,rotate:true,rotation:4,colour:'bright',motion:'snake',speed:14,length:65,interval:1,opacity:88,glow:0};

export function journalContourStudy(main) {
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-diary-contours-inline';
  const picker = document.createElement('details');
  picker.className = 'tr-diary-specimen-picker';
  const trigger = document.createElement('summary');
  trigger.setAttribute('aria-label', 'Specimen, ' + referenceMicrographs[0][1]);
  trigger.textContent = referenceMicrographs[0][1];
  const options = document.createElement('ul');
  options.className = 'tr-diary-specimen-options';
  const buttons = [];
  let selected = 0;
  for (const [index, [, name]] of referenceMicrographs.entries()) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    if (index === selected) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => {
      picker.open = false;
      trigger.focus({preventScroll:true});
      if (index === selected) return;
      buttons[selected].removeAttribute('aria-current');
      selected = index;
      button.setAttribute('aria-current', 'true');
      trigger.textContent = name;
      trigger.setAttribute('aria-label', 'Specimen, ' + name);
      void start();
    });
    buttons.push(button);
    row.append(button);
    options.append(row);
  }
  picker.append(trigger, options);
  function closeOutside(event) {
    if (picker.contains(event.target)) return;
    picker.open = false;
    document.removeEventListener('pointerdown', closeOutside);
  }
  picker.addEventListener('toggle', () => {
    if (picker.open) document.addEventListener('pointerdown', closeOutside);
    else document.removeEventListener('pointerdown', closeOutside);
  });
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.open) {
      event.preventDefault();
      picker.open = false;
      trigger.focus({preventScroll:true});
      return;
    }
    const index = buttons.indexOf(event.target);
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    picker.open = true;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
      index < 0 ? selected : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[target].focus();
  });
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
  figure.append(picker, hero, status, caption);
  main.append(figure);

  let renderer, ready = false, started = false, visible = false, scrolling = false, request = 0;
  let settingsReady;
  function updateMotion() {
    renderer?.suspend(!ready || !visible || scrolling || document.hidden);
  }
  async function show() {
    started = true;
    const token = ++request;
    const [file,name] = referenceMicrographs[selected];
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
