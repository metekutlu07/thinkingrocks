const captions = {
  emergence: 'Dunite, animated reconstruction',
  chromatic: 'Dunite chromatic map, colours sampled from one area of the micrograph',
  elements: 'Olivine in dunite, (Mg,Fe)₂SiO₄',
};

function chromaticMap() {
  const picture = document.createElement('picture');
  const mobile = document.createElement('source');
  mobile.media = '(max-width: 620px)';
  mobile.srcset = '/assets/diaries/entry010/chromatic-mobile.png';
  const image = document.createElement('img');
  image.className = 'tr-diary-chromatic';
  image.src = '/assets/diaries/entry010/chromatic-desktop.png';
  image.alt = 'Dunite chromatic map, narrow horizontal colour swatches in columns';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.width = 1200;
  image.height = 1000;
  picture.append(mobile, image);
  return picture;
}

function reconstruction() {
  const stage = document.createElement('div');
  stage.className = 'tr-dunite-video';
  const video = document.createElement('video');
  video.controls = true;
  video.preload = 'none';
  video.playsInline = true;
  video.width = 480;
  video.height = 344;
  video.src = '/assets/diaries/entry010/study/dunite-reconstruction.mp4';
  video.setAttribute('aria-label', 'Play the animated reconstruction of dunite');
  video.textContent = 'Your browser does not support video playback.';
  stage.append(video);
  return stage;
}

function olivineElements() {
  const grid = document.createElement('div');
  grid.className = 'tr-diary-element-grid';
  grid.setAttribute('role','img');
  grid.setAttribute('aria-label','Element symbols in olivine: magnesium, iron, silicon and oxygen');
  const symbols = ['Mg','Fe','Si','O','O','O','O'];
  for (let i=0; i<60; i++) {
    const cell = document.createElement('span');
    cell.setAttribute('aria-hidden','true');
    const index = (i*3+Math.floor(i/10)*2+(i%3)*2)%symbols.length;
    cell.textContent = symbols[index];
    cell.dataset.tone = String((i*3+Math.floor(i/5))%4);
    grid.append(cell);
  }
  return grid;
}

export function journalDunite(main, name) {
  const figure = document.createElement('figure');
  figure.className = 'tr-dunite-embed tr-dunite-embed-' + name;
  const frame = document.createElement('div');
  frame.className = 'tr-dunite-window';
  frame.append(name==='chromatic' ? chromaticMap() : name==='emergence' ? reconstruction() : olivineElements());
  const label = document.createElement('figcaption');
  label.textContent = captions[name];
  figure.append(frame,label);
  main.append(figure);
}
