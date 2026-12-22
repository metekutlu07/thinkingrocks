const captions = {
  emergence: ['Dunite reconstruction', 'Dunite, animated reconstruction'],
  garnet: ['Garnet mica schist reconstruction', 'Garnet mica schist, animated reconstruction'],
  contours: ['Select a mineral micrograph for contour mapping', 'Interpretive contour mapping, a visual experiment from the Thinking Rocks homepage'],
  chromatic: ['Dunite chromatic map', 'Dunite chromatic map, colours sampled from one area of the micrograph'],
  map: ['Interactive dunite mineral map', 'Dunite, interactive map of possible mineral associations'],
  elements: ['Animated dunite element symbols', 'Olivine in dunite, (Mg,Fe)₂SiO₄'],
};

let scrollQuietTimer;
const pendingFrames = new Map();
let mountTimer;
function loadNextStudy() {
  clearTimeout(mountTimer);
  if (scrolling || !pendingFrames.size) return;
  for (const [frame, url] of pendingFrames) {
    pendingFrames.delete(frame);
    if (!frame.isConnected || frame.hasAttribute('src')) continue;
    frame.src = url;
    break;
  }
  if (pendingFrames.size) mountTimer = setTimeout(loadNextStudy, 180);
}
const nearbyStudies = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for (const entry of entries) {
    const frame = entry.target;
    if (entry.isIntersecting) pendingFrames.set(frame, frame.dataset.studySource);
    else pendingFrames.delete(frame);
  }
  loadNextStudy();
}, {rootMargin:'300px 0px'}) : null;
let scrolling = false;
function sendScrollState(frame) {
  frame.contentWindow?.postMessage({type:'diary-scroll', scrolling}, location.origin);
}
function setScrolling(next) {
  if (next === scrolling) return;
  scrolling = next;
  document.querySelectorAll('.tr-dunite-window iframe[src]').forEach(sendScrollState);
  if(!next)loadNextStudy();
}
window.addEventListener('scroll', () => {
  if (!document.querySelector('.tr-dunite-window iframe, .tr-dunite-window [data-study-source]')) return;
  setScrolling(true);
  clearTimeout(scrollQuietTimer);
  scrollQuietTimer = setTimeout(() => setScrolling(false), 130);
}, {passive:true});

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.type !== 'dunite-study-ready') return;
  const frame = [...document.querySelectorAll('.tr-dunite-window iframe')]
    .find(candidate => candidate.contentWindow === event.source);
  if (!frame?.isConnected) return;
  const height = event.data.height;
  if (Number.isFinite(height) && height > 0 && height < 1100) {
    const size = height + 'px';
    if (frame.style.height !== size) frame.style.height = size;
  }
  if (!frame.hasAttribute('data-painted')) {
    frame.setAttribute('data-painted', '');
    sendScrollState(frame);
    frame.style.opacity = '1';
  }
});

const scrollReveal = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    scrollReveal.unobserve(entry.target);
    entry.target.classList.remove('tr-dunite-awaiting-scroll');
  }
}, {threshold:.05}) : null;

export function journalDunite(main, name) {
  const [title, caption] = captions[name];
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + (name==='garnet'?'emergence':name);
  if(scrollReveal && name!=='chromatic')figure.classList.add('tr-dunite-awaiting-scroll');
  const windowFrame = document.createElement('div');
  windowFrame.className = 'tr-dunite-window';
  if (name === 'emergence' || name === 'garnet') {
    const preview = name === 'garnet' ? '11v.webp' : '01.webp';
    windowFrame.style.setProperty('--tr-diary-preview', 'url(/assets/diaries/entry010/micrographs/' + preview + ')');
  }
  if (name === 'chromatic') {
    const picture = document.createElement('picture');
    const mobile = document.createElement('source');
    mobile.media = '(max-width: 620px)';
    mobile.srcset = '/assets/diaries/entry010/chromatic-mobile.png';
    const image = document.createElement('img');
    image.className = 'tr-diary-chromatic';
    image.src = '/assets/diaries/entry010/chromatic-desktop.png';
    image.alt = title + ', narrow horizontal colour swatches in columns';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.width = 1200;
    image.height = 1000;
    picture.append(mobile, image);
    windowFrame.append(picture);
  }
  else {
    const frame = document.createElement('iframe');
    frame.title = title;
    if (name==='emergence'||name==='garnet'||name==='elements') frame.tabIndex=-1;
    frame.style.width = '1px';
    frame.style.minWidth = '100%';
    frame.style.maxWidth = '100%';
    frame.style.opacity = '0';
    const source = name==='contours' ? '/mineral-atlas/diary-contours/?v=3' : '/mineral-atlas/dunite-study.html?v=10&view=' + (name==='garnet'?'emergence&sample=garnet':name);
    windowFrame.append(frame);
    frame.addEventListener('load', () => sendScrollState(frame));
    if(nearbyStudies){
      frame.dataset.studySource = source;
      nearbyStudies.observe(frame);
      frame.addEventListener('load', () => {
        if(frame.hasAttribute('src'))nearbyStudies.unobserve(frame);
      });
    }else frame.src=source;
  }
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(windowFrame, label);
  main.append(figure);
  if(name!=='chromatic')scrollReveal?.observe(figure);
}

