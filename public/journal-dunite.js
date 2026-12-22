const captions = {
  emergence: ['Dunite reconstruction', 'Dunite · Mineral Atlas reconstruction'],
  chromatic: ['Dunite chromatic map', 'Chromatic map · Four columns of tinted cells'],
  map: ['Interactive dunite mineral map', 'Dunite · Select Atlas colour layers to explore possible mineral associations.'],
  elements: ['Animated dunite element symbols', 'Elements · Animated symbols from the mineral formulas associated with this specimen.'],
};

export function journalDunite(main, name) {
  const [title, caption] = captions[name];
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + name;
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.loading = 'lazy';
  frame.src = '/mineral-atlas/dunite-study.html?v=3&view=' + name;
  const label = document.createElement('figcaption');
  label.textContent = caption;
  figure.append(frame, label);
  main.append(figure);
}
