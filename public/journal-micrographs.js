const pasieka = 'Alfred Pasieka, Science Photo Library';
export const referenceMicrographs = [
  ['07.jpg', 'Zoned plagioclase phenocrysts', 'Mike McNamee, Science Photo Library'],
  ['06.jpg', 'Quartz porphyry', pasieka],
  ['01.jpg', 'Dunite, New Zealand'],
  ['02.jpeg', 'Garnetiferous mica schist', 'Power and Syred, Science Photo Library'],
  ['03.jpeg', 'Kink-folded muscovite', 'Alex Strekeisen, Petrography Collection'],
  ['04.jpeg', 'Lithium-rich pegmatite', 'Zybnek Burival (2015)'],
  ['05.jpg', 'Folded mica schist', pasieka],
  ['08.jpg', 'Crystal with intersecting lamellae'],
  ['09.jpg', 'Augite-bearing syenite', pasieka],
  ['10.jpg', 'Granite', pasieka],
  ['11v.jpg', 'Garnet mica schist, Scotland', pasieka],
  ['12.jpg', 'Folded muscovite mica schist'],
];

export function journalMicrographs(main) {
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-reference-micrographs';
  const grid = document.createElement('div');
  grid.className = 'tr-micrograph-grid';
  const caption = document.createElement('figcaption');
  caption.textContent = 'Reference micrographs for the initial experiments, drawn from scientific image collections.';
  const viewer = document.createElement('dialog');
  viewer.className = 'tr-micrograph-viewer';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  const large = document.createElement('img');
  large.decoding = 'async';
  const label = document.createElement('p');
  const credit = document.createElement('p');
  credit.className = 'tr-micrograph-credit';
  viewer.append(close, large, label, credit);
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => large.removeAttribute('src'));

  for (const [file, name, photographer] of referenceMicrographs) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    const thumbnail = document.createElement('img');
    thumbnail.src = '/assets/diaries/entry010/micrograph-thumbs/' + file.replace(/\.jpe?g$/, '.webp');
    thumbnail.alt = name;
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';
    button.append(thumbnail);
    button.addEventListener('click', () => {
      viewer.setAttribute('aria-label', name);
      large.alt = name + ', polarized-light micrograph';
      large.src = '/assets/bg/' + file;
      label.textContent = name;
      credit.textContent = photographer || 'Image credit not recorded';
      viewer.showModal();
    });
    grid.append(button);
  }
  figure.append(grid, caption, viewer);
  main.append(figure);
}

export function journalContourStills(main) {
  const group = document.createElement('div');
  group.className = 'tr-contour-stills';
  for (const file of ['07.jpg', '12.jpg', '11v.jpg']) {
    const [, name] = referenceMicrographs.find(specimen => specimen[0] === file);
    const figure = document.createElement('figure');
    figure.className = 'tr-dunite-embed';
    const image = document.createElement('img');
    image.src = '/assets/diaries/entry010/contours-fine/' + file.replace(/\.jpg$/, '.webp');
    image.alt = 'Completed coloured pixel contours over dimmed ' + name.toLowerCase();
    image.width = 800;
    image.height = 516;
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    caption.textContent = name + ', completed pixel contours';
    figure.append(image, caption);
    group.append(figure);
  }
  main.append(group);
}
