const captions = {
  emergence: ['Dunite reconstruction', 'Dunite, animated reconstruction'],
  chromatic: ['Dunite chromatic map', 'Dunite chromatic map, a moving sample of the micrograph'],
  map: ['Interactive dunite mineral map', 'Dunite, interactive map of possible mineral associations'],
  elements: ['Animated dunite element symbols', 'Dunite, animated element symbols for olivine, phlogopite, chromite and calcite'],
};

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.type !== 'dunite-study-ready') return;
  const frame = [...document.querySelectorAll('.tr-dunite-window iframe')]
    .find(candidate => candidate.contentWindow === event.source);
  if (!frame?.isConnected) return;
  const height = event.data.height;
  if (Number.isFinite(height) && height > 0 && height < 1100) {
    frame.style.height = height + 'px';
  }
  frame.style.opacity = '1';
});

export function journalDunite(main, name) {
  const [title, caption] = captions[name];
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + name;
  const windowFrame = document.createElement('div');
  windowFrame.className = 'tr-dunite-window';
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.loading = name === 'emergence' ? 'eager' : 'lazy';
  frame.style.width = '1px';
  frame.style.minWidth = '100%';
  frame.style.maxWidth = '100%';
  frame.style.opacity = '0';
  frame.src = '/mineral-atlas/dunite-study.html?v=5&view=' + name;
  windowFrame.append(frame);
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(windowFrame, label);
  main.append(figure);
}
