import { referenceMicrographs } from './journal-micrographs.js?v=4';

export function journalContourStudy(main) {
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-diary-contours-inline';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Specimen');
  for (const [file, name] of referenceMicrographs) select.add(new Option(name,file));
  const hero = document.createElement('div');
  hero.className = 'tr-diary-contour-image';
  const photo = document.createElement('img');
  photo.width = 480;
  photo.height = 310;
  photo.loading = 'lazy';
  photo.decoding = 'async';
  function show() {
    const [file,name] = referenceMicrographs.find(item => item[0] === select.value);
    photo.src = '/assets/diaries/entry010/contour-previews/' + file.split('.')[0] + '.webp';
    photo.alt = name + ', colour contours over a polarised-light micrograph';
  }
  select.addEventListener('change', show);
  show();
  hero.append(photo);
  const caption = document.createElement('figcaption');
  caption.textContent = 'Interpretive colour contours from the Thinking Rocks homepage experiment';
  figure.append(select, hero, caption);
  main.append(figure);
}
