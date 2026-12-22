// Four columns of colours sampled around the centre of the Dunite micrograph.
const colours = [
  '33bfa2 33bfad bf923f 33bfba d59554 d59455 b9bf78 bf958c 42bf7b bfae95 6bbf71 9bbfa7 bfbbb2 bbbfad 78bfa9 88babf'.split(' '),
  'c0934a bf9035 bf9838 bf924f bfa26e bf9d5d cd964d bfb976 8abf7c 83bf69 6ebf5e 56bf7b 41bf6b a8bfa8 46bf76 a4bfbc'.split(' '),
  'aebf96 ded554 bfa943 c09a3b b9bf5c ca9d3d afbf8c b5bf7c 8bbf6e 70bf60 bfbf76 75bf59 afd7bf cddba4 bf9fb1 9cbfac'.split(' '),
  'e1d648 e6ce38 eac933 e6cf33 70bf6b 8ebf6c 84bf64 81bf62 87bf68 8dbf72 bfa741 c5913b b6bf8a bf8986 bf9e99 bf9a85'.split(' '),
];
const symbols = ['Mg', 'Fe', 'Si', 'O'];
const rows = 16;
const cadence = 125;

export function mountElementGrid(frame, scrolling) {
  const canvas = document.createElement('canvas');
  canvas.className = 'tr-inline-element-grid';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Animated chemical symbols for olivine in dunite: Mg, Fe, Si and O');
  frame.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, timer = null, step = 0;
  let width = 0, height = 0, columns, pitchX, pitchY, gridLeft, cells = [];

  function paintCell(index) {
    const row = Math.floor(index / columns), column = index % columns;
    const x = gridLeft + column * pitchX, y = row * pitchY;
    ctx.clearRect(x, y, pitchX, pitchY);
    ctx.fillStyle = '#' + colours[column % colours.length][row];
    ctx.globalAlpha = cells[index].opacity;
    ctx.fillText(cells[index].symbol, x + pitchX / 2, y + pitchY / 2);
  }

  function draw() {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    columns = width >= 570 ? 15 : 10;
    pitchY = height / rows;
    pitchX = columns === 10 ? Math.min(width / columns, pitchY * 1.24) : width / columns;
    gridLeft = (width - columns * pitchX) / 2;
    ctx.font = Math.min(18, pitchY * .58, pitchX * .63) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    cells = Array.from({length:rows * columns}, (_, i) => cells[i] ?? {
      symbol:symbols[(i + Math.floor(i / columns)) % symbols.length],
      opacity:.65 + (i % 9) * .035,
    });
    for (let i = 0; i < cells.length; i++) paintCell(i);
    canvas.dataset.columns = String(columns);
    canvas.dataset.rows = String(rows);
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
  }

  function tick() {
    timer = null;
    if (!frame.isConnected || !visible || scrolling || document.hidden || reducedMotion.matches) return;
    const count = cells.length, changes = Math.round(count * .15);
    for (let j = 0; j < changes; j++) {
      const i = (step * 37 + j * 17) % count;
      cells[i].symbol = symbols[Math.floor(Math.random() * symbols.length)];
      cells[i].opacity = .65 + Math.random() * .32;
      paintCell(i);
    }
    step++;
    timer = setTimeout(tick, cadence);
  }

  function update() {
    if (!visible || !width || !height || scrolling || document.hidden) { stop(); return; }
    if (reducedMotion.matches) { stop(); return; }
    if (timer === null) timer = setTimeout(tick, cadence);
  }

  const sizeObserver = new ResizeObserver(([entry]) => {
    ({width,height} = entry.contentRect);
    if (width > 0 && height > 0) draw();
    update();
  });
  let wasConnected = false;
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (frame.isConnected) wasConnected = true;
    if (!visible && wasConnected && !frame.isConnected) {
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', update);
      reducedMotion.removeEventListener('change', update);
    }
    update();
  });
  sizeObserver.observe(frame);
  visibilityObserver.observe(frame);
  canvas.addEventListener('diary-scroll', event => {
    scrolling = event.detail;
    update();
  });
  document.addEventListener('visibilitychange', update);
  reducedMotion.addEventListener('change', update);
}
