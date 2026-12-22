const rows = 84;
const widths = [1.35, 1.26, .48, .89, .64, 1.42, 1.19, .47, .8, 1.26, .49, 1.36];
const gaps = [.06, .43, .19, .57, .08, .13, .61, .29, .12, .48, .06];

export function journalChromatic(frame, title) {
  const view = document.createElement('canvas');
  view.className = 'tr-diary-chromatic';
  view.width = 432;
  view.height = 360;
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', title);
  frame.append(view);

  const ctx = view.getContext('2d', {alpha:false});
  const mask = document.createElement('canvas');
  mask.width = view.width;
  mask.height = view.height;
  const maskCtx = mask.getContext('2d');
  const strip = document.createElement('canvas');
  strip.height = rows;
  const stripCtx = strip.getContext('2d');
  const photo = new Image();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let sample, sw, sh, columns, strips, colours, scanTime = 0;
  let visible = false, scrolling = false, timer = 0, last = 0;

  function layout() {
    const next = frame.clientWidth < 550 ? 9 : 12;
    if (next === columns) return;
    columns = next;
    strip.width = columns;
    colours = stripCtx.createImageData(columns, rows);
    const pitch = view.width / columns;
    const available = view.width - gaps.slice(0, columns - 1).reduce((sum, gap) => sum + gap * pitch, 0);
    const total = widths.slice(0, columns).reduce((sum, width) => sum + width, 0);
    maskCtx.clearRect(0, 0, mask.width, mask.height);
    let offset = 0;
    strips = widths.slice(0, columns).map((weight, col) => {
      const width = available * weight / total;
      const left = Math.round(offset);
      const right = Math.round(offset + width);
      const step = view.height / rows;
      for (let row = 0; row < rows; row++) {
        const height = step * (.85 + .06 * (.5 + .5 * Math.sin(col * .88 + row * .43)));
        maskCtx.fillRect(left, row * step + (step - height) / 2, right - left, height);
      }
      offset += width + (gaps[col] || 0) * pitch;
      return [left, right - left];
    });
  }

  const cells = document.createElement('canvas');
  cells.width = view.width;
  cells.height = view.height;
  const cellCtx = cells.getContext('2d');
  cellCtx.imageSmoothingEnabled = false;
  function paint() {
    layout();
    const phase = scanTime / 52000 * Math.PI * 2;
    const x = sw * (.5 - .33 * Math.cos(phase));
    const y = sh * (.52 + .19 * Math.sin(phase));
    const span = sw * .13;
    for (let row = 0; row < rows; row++) {
      const sy = y + ((row + .5) / rows - .5) * span;
      const top = Math.floor(sy);
      const fy = sy - top;
      for (let col = 0; col < columns; col++) {
        const jitter = .22 * Math.sin(row * 1.73 + col * 2.7);
        const sx = x + ((col + .5 + jitter) / columns - .5) * span;
        const left = Math.floor(sx);
        const fx = sx - left;
        const a = (top * sw + left) * 4;
        const b = a + sw * 4;
        const out = (row * columns + col) * 4;
        for (let channel = 0; channel < 3; channel++) {
          const upper = sample[a + channel] * (1 - fx) + sample[a + 4 + channel] * fx;
          const lower = sample[b + channel] * (1 - fx) + sample[b + 4 + channel] * fx;
          colours.data[out + channel] = upper * (1 - fy) + lower * fy;
        }
        colours.data[out + 3] = 255;
      }
    }
    stripCtx.putImageData(colours, 0, 0);
    cellCtx.globalCompositeOperation = 'source-over';
    for (let col = 0; col < columns; col++) {
      const [left, width] = strips[col];
      cellCtx.drawImage(strip, col, 0, 1, rows, left, 0, width, view.height);
    }
    cellCtx.globalCompositeOperation = 'destination-in';
    cellCtx.drawImage(mask, 0, 0);
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.drawImage(cells, 0, 0);
  }

  function tick() {
    timer = 0;
    if (!view.isConnected || !visible || scrolling || document.hidden || !sample) {
      last = 0;
      return;
    }
    const now = performance.now();
    if (last) scanTime += Math.min(140, now - last);
    last = now;
    paint();
    if (!motion.matches) timer = setTimeout(tick, 80);
  }
  function update() {
    clearTimeout(timer);
    last = 0;
    tick();
  }
  frame.addEventListener('diary-scroll', event => { scrolling = event.detail; update(); });
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  visibility.observe(frame);
  photo.onload = () => {
    sw = photo.naturalWidth;
    sh = photo.naturalHeight;
    const input = document.createElement('canvas');
    input.width = sw;
    input.height = sh;
    const inputCtx = input.getContext('2d', {willReadFrequently:true});
    inputCtx.drawImage(photo, 0, 0);
    sample = inputCtx.getImageData(0, 0, sw, sh).data;
    if (view.isConnected) paint();
    update();
  };
  photo.src = '/assets/diaries/entry010/micrographs/01.webp';
}
