const sampleUrl = '/assets/bg/01.jpg';
const families = [
  { label: 'Yellow / ochre', color: '#cfac47' },
  { label: 'Green / cyan', color: '#63ad91' },
  { label: 'Pink / violet', color: '#ca83ad' },
  { label: 'Dark / neutral', color: '#777477' },
];
let samplePromise;

function node(tag, text = '', className = '') {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function readSample() {
  if (!samplePromise) {
    samplePromise = new Promise((resolve, reject) => {
      const photo = new Image();
      photo.onload = () => {
        const grid = document.createElement('canvas');
        grid.width = 60;
        grid.height = Math.max(6, Math.round(60 * photo.naturalHeight / photo.naturalWidth));
        const context = grid.getContext('2d', { willReadFrequently: true });
        context.drawImage(photo, 0, 0, grid.width, grid.height);
        resolve({
          photo, width: grid.width, height: grid.height,
          pixels: context.getImageData(0, 0, grid.width, grid.height).data,
        });
      };
      photo.onerror = reject;
      photo.src = sampleUrl;
    });
  }
  return samplePromise;
}

function pixel(sample, index) {
  const offset = index * 4;
  return Array.from(sample.pixels.subarray(offset, offset + 3));
}

function familyOf([r, g, b]) {
  const light = Math.max(r, g, b);
  if (light < 65 || light - Math.min(r, g, b) < 19) return 3;
  if (g > r * 1.07) return 1;
  if (b > g * 1.14) return 2;
  return 0;
}

function swatchLegend() {
  const list = node('ul', '', 'tr-dunite-swatches');
  for (const { label, color } of families) {
    const item = node('li');
    const swatch = node('span');
    swatch.style.backgroundColor = color;
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, document.createTextNode(label));
    list.append(item);
  }
  return list;
}

function animateOnView(figure, duration, paint) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) {
    paint(1);
    return;
  }
  paint(0);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    let start;
    const frame = time => {
      if (!figure.isConnected) return;
      start ??= time;
      const progress = reduced.matches ? 1 : Math.min(1, (time - start) / duration);
      paint(progress);
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, { threshold: 0.1 });
  observer.observe(figure);
}

function showEmergence(figure, sample) {
  const canvas = node('canvas');
  canvas.width = sample.width * 10;
  canvas.height = sample.height * 10;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Dunite pixels coalescing into a micrograph');
  figure.prepend(canvas, swatchLegend());
  const context = canvas.getContext('2d');
  const cells = Array.from({ length: sample.width * sample.height }, (_, index) => {
    const x = index % sample.width;
    const y = Math.floor(index / sample.width);
    const color = pixel(sample, index);
    const radius = Math.hypot(x / sample.width - .5, y / sample.height - .5) / .72;
    const scatter = ((index * 7919) % 97) / 97;
    return { x, y, color, order: radius * .57 + scatter * .27 + familyOf(color) * .045 };
  }).sort((a, b) => a.order - b.order);
  let painted = 0;
  animateOnView(figure, 3600, progress => {
    while (painted < cells.length && cells[painted].order <= progress / .84) {
      const { x, y, color } = cells[painted++];
      context.fillStyle = 'rgb(' + color.join(',') + ')';
      context.fillRect(x * 10, y * 10, 10, 10);
    }
    if (progress > .84) {
      context.globalAlpha = (progress - .84) / .16;
      context.drawImage(sample.photo, 0, 0, canvas.width, canvas.height);
      context.globalAlpha = 1;
    }
  });
}

function showGrid(figure, sample, chemical) {
  const grid = node('div', '', 'tr-dunite-grid');
  grid.setAttribute('role', 'img');
  grid.setAttribute('aria-label', chemical ? 'Animated grid of olivine formula symbols: magnesium, iron, silicon and oxygen' : 'Six by six grid of colours sampled from the dunite image');
  const cells = Array.from({ length: 36 }, () => node('span'));
  cells.forEach(cell => { cell.setAttribute('aria-hidden', 'true'); grid.append(cell); });
  figure.prepend(grid);
  const symbols = ['Mg', 'O', 'Si', 'O', 'Fe', 'O'];
  let lastStep = -1;
  animateOnView(figure, 4700, progress => {
    const step = Math.floor(progress * 7);
    if (step === lastStep) return;
    lastStep = step;
    const x0 = 11 + step * 3;
    const y0 = Math.floor(sample.height * .22) + Math.round(2 * Math.sin(step * .8));
    cells.forEach((cell, index) => {
      const x = x0 + index % 6;
      const y = y0 + Math.floor(index / 6);
      const color = pixel(sample, y * sample.width + x);
      if (chemical) {
        cell.textContent = symbols[(index + step + familyOf(color)) % symbols.length];
        cell.style.color = families[familyOf(color)].color;
      } else {
        cell.style.backgroundColor = 'rgb(' + color.join(',') + ')';
      }
    });
  });
}

function showMap(figure, sample) {
  const canvas = node('canvas');
  canvas.width = sample.width * 10;
  canvas.height = sample.height * 10;
  canvas.setAttribute('role', 'img');
  const context = canvas.getContext('2d');
  const controls = node('div', '', 'tr-dunite-filters');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Visible colour family');
  const buttons = [{ label: 'All colours' }, ...families].map(({ label, color }) => {
    const button = node('button');
    button.type = 'button';
    if (color) {
      const swatch = node('span');
      swatch.style.backgroundColor = color;
      swatch.setAttribute('aria-hidden', 'true');
      button.append(swatch);
    }
    button.append(document.createTextNode(label));
    controls.append(button);
    return button;
  });
  const classified = Array.from({ length: sample.width * sample.height }, (_, index) => familyOf(pixel(sample, index)));
  function select(selection) {
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === selection + 1)));
    canvas.setAttribute('aria-label', selection < 0 ? 'Dunite micrograph, all colours' : 'Dunite micrograph highlighting ' + families[selection].label.toLowerCase() + ' pixels');
    context.drawImage(sample.photo, 0, 0, canvas.width, canvas.height);
    if (selection < 0) return;
    context.fillStyle = 'rgba(0,0,0,.79)';
    classified.forEach((family, index) => {
      if (family !== selection) context.fillRect(index % sample.width * 10, Math.floor(index / sample.width) * 10, 10, 10);
    });
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => select(index - 1)));
  figure.prepend(canvas, controls);
  select(-1);
}

const demos = {
  emergence: ['Dunite · Pixel emergence by colour family', showEmergence],
  chromatic: ['Chromatic mapping · A moving 6 × 6 sample of the dunite micrograph', (figure, sample) => showGrid(figure, sample, false)],
  map: ['Dunite · Select a colour family to reveal its distribution.', showMap],
  elements: ['Olivine · (Mg,Fe)₂SiO₄ · The drifting symbols represent constituents of the formula.', (figure, sample) => showGrid(figure, sample, true)],
};

export function journalDunite(main, name) {
  const [caption, draw] = demos[name];
  const figure = node('figure', '', 'tr-dunite-figure');
  figure.append(node('figcaption', caption));
  main.append(figure);
  readSample().then(sample => {
    if (figure.isConnected) draw(figure, sample);
  }).catch(() => figure.prepend(node('p', 'Dunite sample unavailable.')));
}
