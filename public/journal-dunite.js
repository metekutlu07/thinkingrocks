const captions = {
  emergence: ['Dunite reconstruction', 'Dunite · Mineral Atlas reconstruction'],
  chromatic: ['Dunite chromatic map', 'Chromatic map · Eight columns of tinted cells'],
  map: ['Interactive dunite mineral map', 'Dunite · Select Atlas colour layers to explore possible mineral associations.'],
  elements: ['Animated dunite element symbols', 'Dunite · Elements from olivine, phlogopite, chromite and calcite.'],
};

export function journalDunite(main, name) {
  const [title, caption] = captions[name];
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + name;
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.loading = name === 'emergence' ? 'eager' : 'lazy';
  frame.style.width = '1px';
  frame.style.minWidth = '100%';
  frame.style.maxWidth = '100%';
  frame.src = '/mineral-atlas/dunite-study.html?v=4&view=' + name;
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(frame, label);
  main.append(figure);
}
