import { referenceMicrographs } from './journal-micrographs.js?v=4';
import { specimenLayerMaps } from './journal-specimen-layer-maps.js?v=1';

const assets = '/assets/diaries/entry010/study/';
const families = ['Pink', 'Green', 'Yellow', 'Red', 'Orange', 'Cyan', 'Blue', 'Violet', 'Brown', 'Neutral', 'Dark'];
let catalogueRequest;

function loadCatalogue() {
  catalogueRequest ??= fetch(assets + 'catalogue.json')
    .then(response => {
      if (!response.ok) throw new Error('Colour catalogue unavailable');
      return response.json();
    })
    .catch(error => {
      catalogueRequest = null;
      throw error;
    });
  return catalogueRequest;
}

function el(tag, label, className) {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function swatchChip(swatch, button) {
  const chip = el(button ? 'button' : 'span', '', 'tr-study-swatch');
  chip.style.setProperty('--swatch', swatch.color);
  if (button) {
    chip.type = 'button';
    chip.setAttribute('aria-label', swatch.name + ', ' + swatch.percent + '% of image area');
    chip.setAttribute('aria-pressed', 'false');
    chip.title = swatch.name;
  } else {
    chip.append(el('span', swatch.name), el('small', swatch.percent + '%'));
  }
  return chip;
}

function groupList(groups, makeSwatch) {
  const list = el('ul', '', 'tr-mineral-groups');
  for (const group of groups) {
    const row = el('li');
    const mineral = el('div', '', 'tr-mineral-identity');
    mineral.append(el('strong', group.name));
    if (group.formula) mineral.append(el('span', group.formula, 'tr-mineral-formula'));
    const swatches = el('div', '', 'tr-study-swatches');
    if (group.swatches.length) {
      for (const swatch of group.swatches) swatches.append(makeSwatch(swatch, group));
    } else swatches.append(el('small', 'Recorded mineral'));
    row.append(mineral, swatches);
    list.append(row);
  }
  return list;
}

const fineComparisons = new Set(['07.jpg', '01.jpg', '11v.jpg']);
const colourList = new Intl.ListFormat('en');

function layerFigure(file, title, layerMap, fine = false) {
  const figure = el('figure', '', 'tr-mineral-layer-map');
  const image = el('img');
  const colours = colourList.format(layerMap.colours);
  const view = fine ? 'Atlas High mode, fine-pixel mask' : 'Colour layers with enhanced contours';
  const directory = fine ? 'fine-maps/' : 'layer-maps/';
  image.src = assets + directory + file.replace(/\.jpe?g$/, '.webp');
  image.alt = title + ', ' + view.toLowerCase() + ' in ' + colours + ' over the dimmed micrograph';
  image.width = layerMap.width;
  image.height = layerMap.height;
  image.loading = 'lazy';
  image.decoding = 'async';
  figure.append(image, el('figcaption', view + ', ' + colours));
  return figure;
}

export function journalMineralReference(main) {
  const section = el('section', '', 'tr-mineral-reference');
  section.append(el('h4', 'Mineral Atlas colour reference'));
  section.append(el('p', 'Explore the Atlas’s colour families by specimen and mineral. The swatches show sampled hues, the percentages show their share of each image, and the formulas identify the elements in the associated minerals. Colour assignments are interpretive.'));
  const list = el('div', '', 'tr-mineral-reference-list');
  section.append(list);
  main.append(section);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadCatalogue().then(catalogue => {
      if (!section.isConnected) return;
      const byFile = new Map(catalogue.map(specimen => [specimen.file, specimen]));
      const blocks = referenceMicrographs.flatMap(([file, title], index) => {
        const specimen = byFile.get(file);
        const layerMap = specimenLayerMaps[file];
        if (!specimen || !layerMap) return [];
        const panel = el('section', '', 'tr-mineral-specimen');
        const heading = el('header');
        heading.append(
          el('span', 'Specimen ' + String(index + 1).padStart(2, '0'), 'tr-specimen-number'),
          el('h5', title),
        );
        panel.append(heading, layerFigure(file, title, layerMap));
        if (fineComparisons.has(file)) {
          panel.classList.add('tr-mineral-specimen-comparison');
          panel.append(layerFigure(file, title, layerMap, true));
        }
        panel.append(groupList(specimen.groups, swatch => swatchChip(swatch, false)));
        return [panel];
      });
      list.append(...blocks);
    }).catch(() => list.append(el('p', 'The colour reference could not be loaded.')));
  }, {rootMargin:'240px 0px'});
  observer.observe(section);
}

export function journalMineralMap(main) {
  const figure = el('figure', '', 'tr-dunite-embed tr-native-mineral-map');
  const frame = el('div', '', 'tr-mineral-map-frame');
  const stage = el('div', '', 'tr-mineral-map-stage');
  const photo = el('img');
  photo.alt = 'Dunite, polarised-light micrograph';
  photo.width = 2600;
  photo.height = 1732;
  photo.loading = 'lazy';
  photo.decoding = 'async';
  photo.src = assets + 'dunite-micrograph.webp';
  const map = el('canvas');
  map.setAttribute('role', 'img');
  map.hidden = true;
  stage.append(photo, map);
  const guide = el('p', 'Select colours to map the mineral sample.', 'tr-mineral-map-guide');
  const palette = el('div');
  const status = el('p', '', 'tr-mineral-map-status');
  status.setAttribute('role', 'status');
  const controls = el('div', '', 'tr-mineral-controls');
  const resolution = el('div', '', 'tr-mineral-control-group');
  resolution.setAttribute('role', 'group');
  resolution.setAttribute('aria-label', 'Mapping resolution');
  resolution.append(el('span', 'Mapping resolution'));
  const modes = el('div', '', 'tr-mineral-control-group');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', 'Map display');
  controls.append(resolution,modes);
  frame.append(stage, guide, palette, controls, status);
  figure.append(frame, el('figcaption', 'Dunite, interactive map of possible mineral associations'));
  main.append(figure);

  let level = 'low';
  let view = 'micrograph';
  let multiple = false;
  let swatches = [];
  let maskRequest;
  const decodedMasks = new Map();
  let paintId = 0;
  const selected = new Set();
  const cachedImages = new Map();

  function levelImage(key) {
    if (!cachedImages.has(key)) {
      const img = new Image();
      img.src = assets + 'dunite-' + key + '.webp';
      cachedImages.set(key, img.decode().then(() => img));
    }
    return cachedImages.get(key);
  }

  async function levelMask(key) {
    if (decodedMasks.has(key)) return decodedMasks.get(key);
    maskRequest ??= fetch(assets + 'dunite-masks.json')
      .then(response => {
        if (!response.ok) throw new Error('Colour masks unavailable');
        return response.json();
      })
      .catch(error => {
        maskRequest = null;
        throw error;
      });
    const grids = await maskRequest;
    if (!decodedMasks.has(key)) {
      const grid = grids[key];
      const bytes = atob(grid.labels);
      const labels = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) labels[i] = bytes.charCodeAt(i);
      decodedMasks.set(key, labels);
    }
    return decodedMasks.get(key);
  }

  function button(parent, label, action) {
    const node = el('button', label, 'tr-mineral-control');
    node.type = 'button';
    node.disabled = true;
    node.addEventListener('click', action);
    parent.append(node);
    return node;
  }

  const low = button(resolution, 'Low', () => { level = 'low'; if(view==='micrograph')view='full'; void paint(); });
  const high = button(resolution, 'High', () => { level = 'high'; if(view==='micrograph')view='full'; void paint(); });
  const original = button(modes, 'Micrograph', () => {
    view = view === 'micrograph' ? 'full' : 'micrograph';
    selected.clear();
    void paint();
  });
  const single = button(modes, 'Single layer', () => {
    multiple = false;
    const latest = [...selected].pop();
    selected.clear();
    if (latest) selected.add(latest);
    void paint();
  });
  const multi = button(modes, 'Multiple layers', () => { multiple = true; void paint(); });

  function press(node, state) { node.setAttribute('aria-pressed', String(state)); }

  async function paint() {
    const token = ++paintId;
    press(low, level === 'low');
    press(high, level === 'high');
    press(original, view === 'micrograph');
    press(single, !multiple);
    press(multi, multiple);
    for (const {swatch, chip} of swatches) press(chip, view === 'selection' && selected.has(swatch.name));
    if (view === 'micrograph') {
      stage.dataset.view = 'micrograph';
      photo.hidden = false;
      map.hidden = true;
      status.textContent = 'Original micrograph';
      return;
    }
    try {
      const [img, labels] = await Promise.all([
        levelImage(level),
        view === 'selection' ? levelMask(level) : null,
      ]);
      if (token !== paintId) return;
      const {width,height} = img;
      if (map.width !== width || map.height !== height) {
        map.width = width;
        map.height = height;
      }
      const ctx = map.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(img, 0, 0);
      if (labels) {
        const active = new Set([...selected].map(name => families.indexOf(name)));
        const pixels = ctx.getImageData(0, 0, width, height);
        for (let i=0; i<labels.length; i++) {
          if (active.has(labels[i])) continue;
          for (let c=0; c<3; c++) pixels.data[i*4+c] *= .16;
        }
        ctx.putImageData(pixels, 0, 0);
      }
      const percentage = swatches.reduce((sum,{swatch}) => sum + (selected.has(swatch.name) ? swatch.percent : 0), 0);
      const label = view === 'full' ? 'Full map, ' + level + ' resolution' :
        selected.size ? [...selected].join(', ') + ', ' + percentage.toFixed(1) + '% of image area' : 'No colours selected';
      map.setAttribute('aria-label', label);
      status.textContent = label;
      stage.dataset.view = view;
      photo.hidden = true;
      map.hidden = false;
    } catch {
      if (token === paintId) status.textContent = 'The map image could not be loaded.';
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadCatalogue().then(catalogue => {
      const specimen = catalogue.find(item => item.file === '01.jpg');
      palette.append(groupList(specimen.groups.filter(group => group.swatches.length), swatch => {
        const chip = swatchChip(swatch, true);
        swatches.push({swatch, chip});
        chip.addEventListener('click', () => {
          const wasSelected = selected.has(swatch.name);
          if (!multiple) selected.clear();
          if (!wasSelected) selected.add(swatch.name);
          else selected.delete(swatch.name);
          view = 'selection';
          void paint();
        });
        return chip;
      }));
      for (const control of [low,high,original,single,multi]) control.disabled = false;
      void paint();
    }).catch(() => { status.textContent = 'The mineral controls could not be loaded.'; });
  }, {rootMargin:'240px 0px'});
  observer.observe(figure);
}
