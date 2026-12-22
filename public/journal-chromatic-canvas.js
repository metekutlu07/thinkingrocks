const sampleWidth = 210, sampleHeight = 140;
const width = 420, height = 350, rows = 84;
const weights = [1.35, 1.26, .48, .89, .64, 1.42, 1.19, .47, .8, 1.26, .49, 1.36];
const gaps = [.06, .43, .19, .57, .08, .13, .61, .29, .12, .48, .06];
const interval = 125;
const loopMs = 52000;
const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const [redShift, greenShift, blueShift, alphaShift] = littleEndian ? [0,8,16,24] : [24,16,8,0];
const opaque = 255 << alphaShift;
let sampleRequest;

function loadSamples() {
  sampleRequest ??= fetch('/assets/diaries/entry010/study/dunite-chromatic-sample.bin')
    .then(async response => {
      if (!response.ok) throw new Error('Dunite colour samples unavailable');
      const data = await response.arrayBuffer();
      if (data.byteLength !== sampleWidth * sampleHeight * 3) throw new Error('Dunite colour sample size mismatch');
      return new Uint8Array(data);
    })
    .catch(error => {
      sampleRequest = null;
      throw error;
    });
  return sampleRequest;
}

function layout(columns) {
  const pitch = width / columns;
  const span = width - gaps.slice(0, columns - 1).reduce((sum, gap) => sum + gap * pitch, 0);
  const total = weights.slice(0, columns).reduce((a, b) => a + b, 0);
  const cells = [];
  let left = 0;
  for (let col = 0; col < columns; col++) {
    const stripWidth = span * weights[col] / total;
    const x = Math.round(left);
    for (let row = 0; row < rows; row++) {
      const y = Math.floor(row * height / rows) + 1;
      const jitter = .22 * Math.sin(row * 1.73 + col * 2.7);
      cells.push({
        start:y * width + x,
        stop:Math.floor((row + 1) * height / rows) * width + x,
        pixels:Math.round(left + stripWidth) - x,
        offsetX:((col + .5 + jitter) / columns - .5) * sampleWidth * .13,
        offsetY:((row + .5) / rows - .5) * sampleWidth * .13,
      });
    }
    left += stripWidth + (gaps[col] || 0) * pitch;
  }
  return cells;
}

export function mountChromaticCanvas(frame, scrolling) {
  const canvas = document.createElement('canvas');
  canvas.className = 'tr-diary-chromatic-canvas';
  canvas.width = width;
  canvas.height = height;
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const raster = ctx.createImageData(width, height);
  const pixels = new Uint32Array(raster.data.buffer);
  pixels.fill(opaque);
  frame.append(canvas);
  const mobile = matchMedia('(max-width: 620px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let cells = layout(mobile.matches ? 9 : 12);
  let samples, visible = false, loading = false, failed = false, timer = null, last = 0;
  let elapsed = loopMs * 1.38 / (2 * Math.PI);
  let peak = 0, slowPaints = 0;

  function stop() {
    clearTimeout(timer);
    timer = null;
    last = 0;
  }

  function paint() {
    const start = performance.now();
    const phase = elapsed * 2 * Math.PI / loopMs;
    const centreX = sampleWidth * (.5 - .33 * Math.cos(phase));
    const centreY = sampleHeight * (.52 + .19 * Math.sin(phase));
    for (const cell of cells) {
      const x = centreX + cell.offsetX, y = centreY + cell.offsetY;
      const px = Math.floor(x), py = Math.floor(y);
      const dx = x - px, dy = y - py;
      const top = (py * sampleWidth + px) * 3, bottom = top + sampleWidth * 3;
      const a = (1 - dx) * (1 - dy), b = dx * (1 - dy), c = (1 - dx) * dy, d = dx * dy;
      const r = Math.round(samples[top] * a + samples[top + 3] * b + samples[bottom] * c + samples[bottom + 3] * d);
      const g = Math.round(samples[top + 1] * a + samples[top + 4] * b + samples[bottom + 1] * c + samples[bottom + 4] * d);
      const blue = Math.round(samples[top + 2] * a + samples[top + 5] * b + samples[bottom + 2] * c + samples[bottom + 5] * d);
      const pixel = opaque | (r << redShift) | (g << greenShift) | (blue << blueShift);
      for (let i = cell.start; i < cell.stop; i += width) pixels.fill(pixel, i, i + cell.pixels);
    }
    ctx.putImageData(raster, 0, 0);
    const duration = performance.now() - start;
    if (Math.ceil(duration) > peak) {
      peak = Math.ceil(duration);
      canvas.dataset.maxPaintMs = String(peak);
    }
    if (duration > 12) slowPaints++;
    else slowPaints = 0;
    if (slowPaints >= 3) {
      failed = true;
      canvas.hidden = true;
    } else canvas.hidden = false;
  }

  function active() {
    return frame.isConnected && visible && !scrolling && !document.hidden && !reduced.matches && !failed;
  }

  function tick() {
    timer = null;
    if (!active()) { stop(); return; }
    const now = performance.now();
    if (last) elapsed = (elapsed + Math.min(now - last, interval * 1.5)) % loopMs;
    last = now;
    paint();
    if (!failed) timer = setTimeout(tick, interval);
  }

  function update() {
    if (!active()) {
      if (reduced.matches) canvas.hidden = true;
      stop();
      return;
    }
    if (samples) {
      if (timer === null) tick();
    } else if (!loading) {
      loading = true;
      loadSamples().then(data => {
        samples = data;
        update();
      }).catch(() => { failed = true; });
    }
  }

  function changeColumns() {
    cells = layout(mobile.matches ? 9 : 12);
    canvas.hidden = true;
    pixels.fill(opaque);
    if (samples && active()) paint();
  }

  let wasConnected = false;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (frame.isConnected) wasConnected = true;
    if (!visible && wasConnected && !frame.isConnected) {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      reduced.removeEventListener('change', update);
      mobile.removeEventListener('change', changeColumns);
    }
    update();
  });
  observer.observe(frame);
  frame.addEventListener('diary-scroll', event => {
    scrolling = event.detail;
    update();
  });
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', update);
  mobile.addEventListener('change', changeColumns);
}
