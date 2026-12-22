import { mountChromaticCanvas } from './journal-chromatic-canvas.js?v=3';
import { mountElementGrid } from './journal-element-grid.js?v=1';
import { mountReconstruction } from './journal-dunite-inline.js?v=2';

const captions = {
  emergence: ['Dunite reconstruction', 'Dunite, animated reconstruction'],
  garnet: ['Garnet mica schist reconstruction', 'Garnet mica schist, animated reconstruction'],
  chromatic: ['Dunite chromatic map', 'Dunite chromatic map, colours sampled along a path across the micrograph'],
  elements: ['Animated dunite element symbols', 'Olivine in dunite, (Mg,Fe)₂SiO₄'],
};

const animatedStudies = '.tr-diary-contours-inline, .tr-inline-reconstruction-stage, .tr-inline-element-grid, .tr-inline-chromatic-stage';
let scrollQuietTimer;
let scrolling = false;

function setScrolling(next) {
  if (next === scrolling) return;
  scrolling = next;
  document.querySelectorAll(animatedStudies).forEach(study => {
    study.dispatchEvent(new CustomEvent('diary-scroll', {detail:next}));
  });
}

window.addEventListener('scroll', () => {
  if (!scrolling && !document.querySelector(animatedStudies)) return;
  setScrolling(true);
  clearTimeout(scrollQuietTimer);
  scrollQuietTimer = setTimeout(() => setScrolling(false), 130);
}, {passive:true});

export function journalDunite(main, name) {
  const [title, caption] = captions[name];
  const figure = document.createElement('figure');
  const isReconstruction = name === 'emergence' || name === 'garnet';
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + (isReconstruction ? 'emergence' : name);
  const windowFrame = document.createElement('div');
  windowFrame.className = 'tr-dunite-window';
  if (isReconstruction) {
    windowFrame.classList.add('tr-inline-reconstruction-stage');
    mountReconstruction(windowFrame, name === 'garnet' ? 'garnet' : 'dunite', scrolling);
  } else if (name === 'chromatic') {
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
    windowFrame.classList.add('tr-inline-chromatic-stage');
    mountChromaticCanvas(windowFrame, scrolling);
  } else {
    mountElementGrid(windowFrame, scrolling);
  }
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(windowFrame, label);
  main.append(figure);
}

