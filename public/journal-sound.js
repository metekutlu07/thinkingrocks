import { colourScenes } from './journal-sound-data.js?v=1';
import { sharedAudioContext } from '/audio-context.js';
import { classifyAtlasColour } from '/mineral-atlas-sound.js?v=8';

const sampleRoot = '/assets/';
const labPaths = [
  '/sound-lab-v1.js', '/sound-lab-v2.js', '/sound-lab-v3.js', '/sound-lab-v4.js', '/sound-lab-v5.js',
  '/sound-lab-v6.js', '/sound-lab-v7.js', '/lithic-breath-v8.js', '/lithic-breath-v9.js', '/lithic-breath-v10.js',
];
const studies = [
  'procedural synthesis',
  'synthesized pulse and shifting harmony',
  'generative composition with white cedar flute',
  'flute over a generative electronic score',
  'open-ended study for electronics and flute',
  'open-ended ensemble study',
  'a repeating score in five movements',
  'a six-part repeating score',
  'a variation on the six-part score',
  'an eight-part repeating score',
];
const studyTitle = index => 'Lytic Breath ' + (index + 1);
const atlasTitles = {early:'Lithic Metamorphosis', current:'Chromatic Voices'};
const earlyTitles = {orange:'Wood and breath'};
const earlyTempos = {red:124, orange:112, yellow:148, green:78, cyan:142, blue:54, violet:94, pink:70, white:58, black:45};
const colours = {
  red:[206,48,42], orange:[232,124,45], yellow:[225,210,35], green:[78,174,94],
  cyan:[28,180,193], blue:[76,110,211], violet:[132,70,190], pink:[220,100,161],
  white:[225,222,215], black:[35,35,38],
};
const controllers = new WeakMap();

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function cssColour(colour) {
  return 'rgb(' + colours[colour].join(',') + ')';
}

function swatch(colour) {
  const tile = node('span', '', 'tr-sound-swatch');
  tile.style.setProperty('--swatch', cssColour(colour));
  tile.setAttribute('aria-hidden', 'true');
  return tile;
}

function track(parent, title, description, player, action, colour) {
  const row = node('div', '', 'tr-sound-track');
  const button = node('button', '▶', 'tr-listening-control');
  button.type = 'button';
  const setPlaying = playing => {
    button.textContent = playing ? '■' : '▶';
    button.setAttribute('aria-label', (playing ? 'Stop ' : 'Play ') + title);
    row.classList.toggle('is-playing', playing);
  };
  setPlaying(false);
  button.addEventListener('click', () => player.toggle(button, setPlaying, action));
  const copy = node('div');
  if (colour) copy.append(node('span', colour, 'tr-sound-colour-name'));
  copy.append(node('strong', title), node('span', description, 'tr-sound-track-note'));
  row.append(button, copy);
  parent.append(row);
  return row;
}

function link(name, url) {
  const a = node('a', name);
  a.href = url;
  return a;
}

function controller(main) {
  if (controllers.has(main)) return controllers.get(main);
  let stopAudio, request = 0, currentStatus, routeObserver, playbackListeners, activeTrack;
  function endPlayback(release) {
    request++;
    activeTrack?.setPlaying(false);
    activeTrack = null;
    stopAudio?.();
    stopAudio = null;
    routeObserver?.disconnect();
    routeObserver = null;
    playbackListeners?.abort();
    playbackListeners = null;
    if (release && currentStatus) {
      currentStatus.textContent = currentStatus.dataset.probe ? '' : 'Stopped';
      currentStatus = null;
    }
  }
  function stop() { endPlayback(true); }
  function toggle(button, setPlaying, action) {
    if (activeTrack?.button === button) { stop(); return; }
    action();
    activeTrack = {button, setPlaying};
    setPlaying(true);
  }
  function begin(status, title) {
    if (currentStatus && currentStatus !== status) currentStatus.textContent = currentStatus.dataset.probe ? '' : 'Stopped';
    endPlayback(false);
    currentStatus = status;
    status.textContent = 'Loading ' + title + '…';
    routeObserver = new MutationObserver(() => {
      if (!main.isConnected || document.body.dataset.publicView !== 'research') stop();
    });
    routeObserver.observe(document.body, {attributes:true, attributeFilter:['data-public-view']});
    const archive = document.getElementById('archive');
    if (archive) routeObserver.observe(archive, {childList:true});
    playbackListeners = new AbortController();
    const {signal} = playbackListeners;
    document.addEventListener('tr-diary-route', stop, {signal});
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, {signal});
    window.addEventListener('pagehide', stop, {signal});
    return request;
  }
  function fail(status, token) {
    if (token !== request) return;
    stop();
    status.textContent = status.dataset.probe
      ? 'Playback could not start. Choose a score or tap a region to try again.'
      : 'Playback could not start. Press Play to try again.';
  }
  function playClip(title, source, status, transport) {
    const token = begin(status, title);
    stopAudio = () => { transport.pause(); transport.removeAttribute('src'); transport.load(); transport.hidden = true; };
    transport.src = source;
    transport.setAttribute('aria-label', title);
    transport.onended = () => {
      if (token !== request) return;
      stop();
      status.textContent = 'Finished, ' + title;
    };
    transport.hidden = false;
    transport.play().then(() => {
      if (token === request) status.textContent = 'Playing, ' + title;
    }).catch(() => fail(status, token));
  }
  async function playLab(index, status) {
    const title = studyTitle(index);
    const token = begin(status, title);
    try {
      const engine = await import(labPaths[index]);
      if (token !== request) return;
      let check;
      stopAudio = () => { clearInterval(check); engine.stopLab(); };
      await engine.playLab();
      if (token !== request) return;
      const report = () => {
        if (token !== request) return;
        const state = engine.labStatus();
        if (!state.active || state.failed) { fail(status, token); return; }
        status.textContent = state.ready ? 'Playing, ' + title : 'Preparing instrument samples…';
      };
      check = setInterval(report, 500);
      report();
    } catch { fail(status, token); }
  }
  function playAtlas(version, status, wave, showColour, initialSample) {
    const title = atlasTitles[version];
    const token = begin(status, title);
    let sample = initialSample, engine;
    void start();
    return next => {
      if (token !== request) return;
      sample = next;
      engine?.setAtlasSample(sample);
    };

    async function start() {
      try {
        if (version === 'current') void sharedAudioContext()?.resume().catch(() => {});
        const module = version === 'early'
          ? await import('/sound-lab/pre-slice-result.js?v=wave')
          : await import('/mineral-atlas-live.js?v=1');
        if (token !== request) return;
        engine = module;
        let displayTimer, playingColour;
        const ctx = wave?.getContext('2d');
        stopAudio = () => {
          clearInterval(displayTimer);
          showColour?.(null);
          engine.setAtlasPresence?.(false);
          engine.stopAtlasSound();
          if (wave) wave.hidden = true;
        };
        engine.setAtlasPresence?.(true);
        engine.setAtlasSample(sample);
        if (!await engine.startAtlasSound(.4)) return fail(status, token);
        if (token !== request) return;
        if (wave) wave.hidden = !engine.atlasWaveform || !ctx;

        function display() {
          const colour = engine.atlasSoundStatus().profile?.mode;
          if (colour && colour !== playingColour) {
            playingColour = colour;
            showColour?.(colour);
            status.textContent = showColour ? '' : title + ', ' + colour;
          }
          if (!wave || wave.hidden) return;
          const data = engine.atlasWaveform();
          if (!data) return;
          ctx.clearRect(0, 0, wave.width, wave.height);
          ctx.strokeStyle = cssColour(playingColour || 'violet');
          ctx.beginPath();
          for (let i=0;i<data.length;i++) {
            const x = i * wave.width / (data.length-1), y = data[i] * wave.height / 255;
            if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
        display();
        displayTimer = setInterval(display, 100);
      } catch { fail(status, token); }
    }
  }
  const result = {playClip, playAtlas, playLab, toggle,
    isActive: status => currentStatus === status,
    stopIfActive: status => { if (currentStatus === status) stop(); },
  };
  controllers.set(main, result);
  return result;
}

function playerPanel(main, label) {
  const panel = node('section', '', 'tr-diary-listening');
  panel.setAttribute('aria-label', label);
  const buttons = node('div', '', 'tr-listening-options');
  const status = node('p', '', 'tr-listening-status');
  status.setAttribute('role','status');
  panel.append(buttons, status);
  main.append(panel);
  return {panel, buttons, status, ...controller(main)};
}

function audioTransport() {
  const audio = node('audio');
  audio.preload = 'none';
  audio.controls = true;
  audio.hidden = true;
  return audio;
}

function addClip(parent, title, description, source, player, audio, colour) {
  track(parent, title, description, player, () => player.playClip(title, source, player.status, audio), colour);
}

function numberedStudy(player, index) {
  track(player.buttons, studyTitle(index), studies[index], player,
    () => player.playLab(index, player.status)).classList.add('tr-sound-numbered-study');
}

function recordingsLink(main) {
  const recordings = link('Hear the source recordings', '#entry011-source-recordings');
  recordings.className = 'tr-sound-recordings-link';
  main.append(recordings);
}

function renderResources(main) {
  const sources = playerPanel(main, 'Source recordings');
  sources.panel.id = 'entry011-source-recordings';
  const audio = audioTransport();
  sources.panel.append(audio);
  const fluteRoot = '/assets/cedar-flute/WhiteCedarFlute_';
  addClip(sources.buttons, 'White cedar flute, melodic line', 'Tchin, performed recording',
    fluteRoot + 'MelodicLine.wav', sources, audio);
  addClip(sources.buttons, 'White cedar flute, sustained note', 'Tchin, Note 1',
    fluteRoot + 'Note1.wav', sources, audio);
  addClip(sources.buttons, 'White cedar flute, flutter', 'Tchin, Note 1 with flutter',
    fluteRoot + 'Note1_Flutter.wav', sources, audio);
  addClip(sources.buttons, 'FM electric piano', 'FreePats, C4',
    '/assets/electric-piano/C4v80.wav', sources, audio);
  addClip(sources.buttons, 'Synth pad', 'FreePats, C4',
    '/assets/synth-pad/C4.wav', sources, audio);
  for (const number of ['01', '33', '112']) {
    addClip(sources.buttons, 'Beach stone ' + number, 'Signature Sounds, percussion sample',
      '/assets/mineral-percussion/Beach%20Stones%20Percussion-' + number + '.wav', sources, audio);
  }

  const credits = node('p', '', 'tr-listening-note');
  credits.append('Tchin, white cedar flute. Recorded by Omisha Chaitanya for the ',
    link('Berklee Intersectional Soundbox Archive','https://remix.berklee.edu/bisa-white-cedar-flute/'), ', ',
    link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'), '.');
  sources.panel.append(credits);
  const banks = node('p', '', 'tr-listening-note');
  banks.append('The later Lytic Breath studies also use FreePats ',
    link('FM electric piano','https://freepats.zenvoid.org/ElectricPiano/synthesized-piano.html'), ' and ',
    link('synth pads','https://freepats.zenvoid.org/Synthesizer/synth-pad.html'),
    ', ',
    link('Beach Stones Percussion','https://signaturesounds.org/store/p/beach-rocks-percussion-samples-free-download-cc0-wav-sample-pack-'),
    ' by Signature Sounds, and tones generated in the scores.');
  sources.panel.append(banks);
  const reference = node('p', '', 'tr-listening-note');
  reference.append('Cherokee account of Judaculla Rock, ',
    link('Eastern Band of Cherokee Indians','https://visitcherokeenc.com/tsul-kalu/'), '.');
  sources.panel.append(reference);

}

function renderAtlasPalette(main, version) {
  const title = atlasTitles[version];
  const recorded = version === 'current';
  const player = playerPanel(main, title + ' colour palette');
  player.panel.prepend(node('h3', title), node('p', recorded
    ? 'Experiment 2, ten finished mixes built from Splice recordings. The recordings appear below each mix.'
    : 'Experiment 1, ten colour families that change the tempo, pitch and texture of a score generated live.',
    'tr-listening-note'));
  player.buttons.classList.add('tr-sound-mixes');
  const audio = recorded ? audioTransport() : null;
  if (audio) player.panel.append(audio);
  for (const [colour, scene] of Object.entries(colourScenes)) {
    const card = node('div', '', 'tr-sound-mix');
    card.style.setProperty('--scene-colour', cssColour(colour));
    if (colour === 'black') card.style.setProperty('--scene-colour', '#77747c');
    if (recorded) {
      addClip(card, scene.name, scene.mood.replace(' / ', ', '),
        sampleRoot + 'ancestral-resonance/' + colour + '.mp3', player, audio, colour);
      const files = node('ul', '', 'tr-sound-sample-files');
      for (const sample of scene.samples) files.append(node('li', sample.replace(/\.wav$/i, '').replaceAll('_', ' ')));
      card.append(files);
    } else {
      track(card, earlyTitles[colour] || scene.name, earlyTempos[colour] + ' BPM', player,
        () => player.playAtlas('early', player.status, null, null, {rgb:colours[colour]}), colour);
    }
    player.buttons.append(card);
  }
  if (recorded) player.panel.append(node('p',
    'Earlier sample-led studies are documented in the project archive. Their individual audition files were kept with the local sample bank.',
    'tr-listening-note'));
}

function renderMicrograph(main) {
  const player = playerPanel(main, 'Listen to the plagioclase specimen');
  player.status.dataset.probe = 'true';
  const figure = node('figure', '', 'tr-sound-specimen');
  const surface = node('div', '', 'tr-sound-surface');
  surface.tabIndex = 0;
  surface.setAttribute('role','group');
  surface.setAttribute('aria-label','Zoned plagioclase phenocrysts, use arrow keys to select a region');
  const photo = node('img');
  photo.src = '/assets/bg/07.jpg';
  photo.width = 3200;
  photo.height = 2140;
  photo.alt = 'Zoned plagioclase phenocrysts in polarized light';
  photo.decoding = 'async';
  photo.draggable = false;
  const outline = node('canvas', '', 'tr-sound-region-outline');
  outline.width = 960;
  outline.height = 642;
  outline.setAttribute('aria-hidden','true');
  surface.append(photo, outline);
  figure.append(surface, node('figcaption', 'Zoned plagioclase phenocrysts, Mike McNamee, Science Photo Library.'));
  const heading = node('h3', 'Listen to the stone', 'tr-sound-specimen-title');
  const directions = node('p', 'Choose a score, then explore the coloured regions.', 'tr-sound-specimen-instruction');
  const readout = node('div', '', 'tr-sound-probe');
  readout.setAttribute('role', 'status');
  const tile = swatch('violet');
  tile.hidden = true;
  const colourName = node('span');
  readout.append(tile, colourName);
  const wave = node('canvas', '', 'tr-listening-wave');
  wave.width = 480;
  wave.height = 54;
  wave.setAttribute('aria-hidden','true');
  wave.hidden = true;
  const display = node('div', '', 'tr-sound-wave-display');
  display.append(wave, readout);

  let version = 'current';
  let grid, send, cursor = [.5,.5], lastColour, audibleColour, imageSample, selected = -1;
  function show(audible) {
    audibleColour = audible;
    const colour = audible || lastColour;
    if (!colour) return;
    tile.hidden = false;
    tile.style.setProperty('--swatch', cssColour(colour));
    colourName.textContent = (audible ? 'Now playing ' : 'Selected ') + colour;
  }
  function drawRegion(id) {
    const {cells, ids, width, height, paths} = grid;
    const ctx = outline.getContext('2d');
    if (!ctx) return;
    let path = paths.get(id);
    if (!path) {
      path = new Path2D();
      const dx = outline.width/width, dy = outline.height/height;
      const line = (x,y,a,b) => { path.moveTo(x*dx,y*dy); path.lineTo(a*dx,b*dy); };
      for (const i of cells[id]) {
        const x=i%width, y=Math.floor(i/width);
        if (!y || ids[i-width]!==id) line(x,y,x+1,y);
        if (y===height-1 || ids[i+width]!==id) line(x,y+1,x+1,y+1);
        if (!x || ids[i-1]!==id) line(x,y,x,y+1);
        if (x===width-1 || ids[i+1]!==id) line(x+1,y,x+1,y+1);
      }
      paths.set(id, path);
    }
    ctx.clearRect(0,0,outline.width,outline.height);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#000a';
    ctx.stroke(path);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke(path);
  }
  function sampleAt(x, y) {
    cursor = [x, y].map(value => Math.min(1, Math.max(0, value)));
    if (!grid) return;
    const [u,v] = cursor;
    const {width,height,ids,colours:regionColours} = grid;
    const index = Math.min(height-1, Math.floor(v*height))*width + Math.min(width-1, Math.floor(u*width));
    const id = ids[index];
    if (id===selected) return;
    selected=id;
    drawRegion(id);
    const rgb = Array.from(regionColours.subarray(id*3,id*3+3));
    imageSample = {rgb, brightness:(rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722)/255};
    lastColour = classifyAtlasColour(rgb);
    if (!audibleColour) show(null);
    send?.(imageSample);
  }
  (async () => {
    try {
      // Export of the Mineral Atlas coarse colour labels and connected regions for specimen 07.
      const response = await fetch('/assets/diaries/entry011/zoned-plagioclase-regions.bin');
      if (!response.ok) throw Error('Map unavailable');
      const data = await response.arrayBuffer();
      const view = new DataView(data);
      const width=view.getUint16(0,true), height=view.getUint16(2,true), count=view.getUint16(4,true);
      const size=width*height, offset=6+size*2;
      if (!size || !count || offset+count*3!==data.byteLength) throw Error('Invalid map');
      const ids=new Uint16Array(size), cells=Array.from({length:count},()=>[]);
      for (let i=0;i<size;i++) {
        const id=view.getUint16(6+i*2,true);
        ids[i]=id;
        cells[id].push(i);
      }
      grid={width,height,ids,cells,colours:new Uint8Array(data,offset),paths:new Map()};
      sampleAt(...cursor);
    } catch { colourName.textContent = 'Region selection is unavailable'; }
  })();
  function listen({allowInitialSample = false} = {}) {
    if ((!imageSample && !allowInitialSample) || player.isActive(player.status)) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      player.status.textContent = 'Click or tap a region to enable sound.';
      return;
    }
    send = player.playAtlas(version, player.status, wave, show, imageSample || {rgb:colours.violet});
  }
  function point(event) {
    const box = surface.getBoundingClientRect();
    if (!box.width || !box.height) return;
    sampleAt((event.clientX-box.left)/box.width, (event.clientY-box.top)/box.height);
  }
  surface.addEventListener('pointermove', event => {
    point(event);
    if (event.pointerType === 'mouse') listen();
  });
  surface.addEventListener('click', event => { point(event); listen(); });
  surface.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') player.stopIfActive(player.status);
  });
  const keys = {ArrowLeft:[-.032,0], ArrowRight:[.032,0], ArrowUp:[0,-.045], ArrowDown:[0,.045]};
  surface.addEventListener('keydown', event => {
    const delta = keys[event.key];
    if (!delta) return;
    event.preventDefault();
    sampleAt(cursor[0]+delta[0], cursor[1]+delta[1]);
    listen();
  });
  player.buttons.classList.add('tr-sound-score-options');
  player.buttons.setAttribute('role','group');
  player.buttons.setAttribute('aria-label','Listening score');
  const scores = new Map(Object.entries(atlasTitles).reverse().map(([key,title]) => {
    const option = node('button', title);
    option.type = 'button';
    option.setAttribute('aria-pressed', String(version === key));
    option.addEventListener('click', () => {
      if (version !== key) {
        player.stopIfActive(player.status);
        version = key;
        for (const [id,button] of scores) button.setAttribute('aria-pressed', String(id === version));
      }
      listen({allowInitialSample:true});
    });
    player.buttons.append(option);
    return [key,option];
  }));
  player.panel.prepend(heading, directions);
  player.status.before(display);
  player.panel.append(figure);
}

export function journalSoundStudy(main, type) {
  if (type === 'resources') {
    renderResources(main);
    return;
  }
  if (type === 'opening') {
    const player = playerPanel(main, 'Homepage compositions');
    const audio = audioTransport();
    player.panel.append(audio);
    numberedStudy(player, 2);
    addClip(player.buttons, 'Crystal and Breath', 'Homepage soundtrack, generated with Stable Audio',
      sampleRoot + 'stable-audio-01.wav', player, audio);
    return;
  }
  if (type === 'micrograph') {
    renderMicrograph(main);
    return;
  }
  if (type === 'atlas') {
    recordingsLink(main);
    renderAtlasPalette(main, 'early');
    renderAtlasPalette(main, 'current');
    return;
  }
  const player = playerPanel(main, 'Other Lytic Breath studies');
  for (const index of studies.keys()) {
    if (index !== 2) numberedStudy(player, index);
  }
}
