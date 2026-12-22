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
  let large;
  let request = 0;
  let opener;
  const label = document.createElement('p');
  const credit = document.createElement('p');
  credit.className = 'tr-micrograph-credit';
  const status = document.createElement('p');
  status.className = 'tr-micrograph-load-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  viewer.append(close, label, credit);
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    large?.remove();
    large = null;
    opener?.focus({preventScroll:true});
  });

  for (const [file, name, photographer] of referenceMicrographs) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    const thumbnail = document.createElement('img');
    thumbnail.src = '/assets/diaries/entry010/micrographs/' + file.replace(/\.jpe?g$/, '.webp');
    thumbnail.alt = name;
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';
    button.append(thumbnail);
    button.addEventListener('click', async () => {
      const current = ++request;
      opener?.removeAttribute('aria-busy');
      opener = button;
      button.setAttribute('aria-busy', 'true');
      status.hidden = true;
      const image = new Image();
      image.decoding = 'async';
      image.alt = name + ', polarized-light micrograph';
      image.src = '/assets/bg/' + file;
      try {
        await image.decode();
        if (current !== request || !viewer.isConnected) return;
        viewer.setAttribute('aria-label', name);
        label.textContent = name;
        credit.textContent = photographer || 'Image credit not recorded';
        large?.remove();
        large = image;
        viewer.insertBefore(image, label);
        viewer.showModal();
      } catch {
        if (current !== request || !viewer.isConnected) return;
        status.textContent = 'The full image could not be loaded. Select the thumbnail to try again.';
        status.hidden = false;
      } finally {
        if (current === request) button.removeAttribute('aria-busy');
      }
    });
    grid.append(button);
  }
  figure.append(grid, caption, status, viewer);
  main.append(figure);
}

export function journalContourStills(main) {
  const group = document.createElement('div');
  group.className = 'tr-contour-stills';
  for (const [index, [file, name]] of referenceMicrographs.entries()) {
    const figure = document.createElement('figure');
    figure.className = 'tr-dunite-embed';
    const image = document.createElement('img');
    image.src = '/assets/diaries/entry010/contours-fine/' + file.replace(/\.jpe?g$/, '.webp');
    image.alt = 'Completed coloured pixel contours over dimmed ' + name.toLowerCase();
    image.width = 900;
    image.height = 581;
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    const number = document.createElement('span');
    number.className = 'tr-specimen-number';
    number.textContent = 'Specimen ' + String(index + 1).padStart(2, '0');
    caption.append(number, name + ', completed pixel contours');
    figure.append(image, caption);
    group.append(figure);
  }
  main.append(group);
}
