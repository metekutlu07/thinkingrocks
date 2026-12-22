import { colourScenes } from './journal-sound-data.js?v=1';
import { sharedAudioContext } from '/audio-context.js';

const sampleRoot = '/assets/';
const labPaths = [
  '/sound-lab-v1.js', '/sound-lab-v2.js', '/sound-lab-v3.js', '/sound-lab-v4.js', '/sound-lab-v5.js',
  '/sound-lab-v6.js', '/sound-lab-v7.js', '/lithic-breath-v8.js', '/lithic-breath-v9.js', '/lithic-breath-v10.js',
];
const numerals = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const comparison = [
  ['Violet', [132, 70, 190]], ['Yellow', [225, 210, 35]], ['Cyan', [28, 180, 193]], ['Pink', [220, 100, 161]],
];
const controllers = new WeakMap();

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function control(text, action) {
  const button = node('button', text, 'tr-listening-control');
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function link(name, url) {
  const a = node('a', name);
  a.href = url;
  return a;
}

function controller(main) {
  if (controllers.has(main)) return controllers.get(main);
  let stopAudio, request = 0, currentStatus, routeObserver, playbackListeners;
  function endPlayback(release) {
    request++;
    stopAudio?.();
    stopAudio = null;
    routeObserver?.disconnect();
    routeObserver = null;
    playbackListeners?.abort();
    playbackListeners = null;
    if (release && currentStatus) {
      currentStatus.textContent = 'Stopped';
      currentStatus = null;
      document.dispatchEvent(new CustomEvent('tr-journal-audio-focus', {detail:false}));
    }
  }
  function stop() { endPlayback(true); }
  function begin(status, title) {
    if (currentStatus && currentStatus !== status) currentStatus.textContent = 'Stopped';
    endPlayback(false);
    currentStatus = status;
    status.textContent = 'Loading ' + title + '…';
    document.dispatchEvent(new CustomEvent('tr-journal-audio-focus', {detail:true}));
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
    status.textContent = 'Playback could not start. Press Play to try again.';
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
    const title = 'Lithic Breath ' + numerals[index];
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
  async function playAtlas(version, status, wave) {
    const title = version === 'early' ? 'Original Atlas score' : 'Current Atlas score';
    const token = begin(status, title);
    try {
      if (version === 'current') void sharedAudioContext()?.resume().catch(() => {});
      const engine = version === 'early'
        ? await import('/sound-lab/pre-slice-result.js')
        : await import('/mineral-atlas-live.js?v=1');
      if (token !== request) return;
      let changeTimer, waveTimer;
      const ctx = wave.getContext('2d');
      wave.hidden = !engine.atlasWaveform || !ctx;
      stopAudio = () => {
        clearTimeout(changeTimer);
        clearInterval(waveTimer);
        engine.setAtlasPresence?.(false);
        engine.stopAtlasSound();
        wave.hidden = true;
      };
      const sample = index => {
        const [name, rgb] = comparison[index];
        engine.setAtlasSample({rgb});
        status.textContent = title + ', ' + name;
      };
      engine.setAtlasPresence?.(true);
      engine.setAtlasSample({rgb:comparison[0][1]});
      const started = await engine.startAtlasSound(.4);
      if (token !== request) return;
      if (!started) { fail(status, token); return; }
      let index = 0;
      function step() {
        if (token !== request) return;
        if (index >= comparison.length) {
          stop();
          status.textContent = 'Finished, ' + title;
          return;
        }
        sample(index++);
        changeTimer = setTimeout(step, 6000);
      }
      step();
      if (!wave.hidden) waveTimer = setInterval(() => {
        const data = engine.atlasWaveform();
        if (!data) return;
        ctx.clearRect(0,0,wave.width,wave.height);
        ctx.strokeStyle = '#c9aff4';
        ctx.beginPath();
        for (let i=0;i<data.length;i++) {
          const x = i * wave.width / (data.length-1), y = data[i] * wave.height / 255;
          if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
        ctx.stroke();
      },100);
    } catch { fail(status, token); }
  }
  const result = {playClip, playAtlas, playLab, stop};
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

export function journalSoundStudy(main, type) {
  if (type === 'resources') {
    const list = node('ul');
    const cedar = node('li');
    cedar.append('White cedar flute notes and articulations, performed by Tchin and engineered by Omisha Chaitanya. ',
      link('Berklee Intersectional Soundbox Archive','https://remix.berklee.edu/bisa-white-cedar-flute/'), ', ',
      link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'), '. Notes are sampled and recomposed in the scores.');
    const freepats = node('li');
    freepats.append('FreePats ',link('FM Synthesized Piano','https://freepats.zenvoid.org/ElectricPiano/synthesized-piano.html'),
      ' and ',link('synth-pad samples','https://freepats.zenvoid.org/Synthesizer/synth-pad.html'), ', used in the later Lithic Breath studies.');
    list.append(cedar, freepats,
      node('li','Beach Stones Percussion, Signature Sounds Perc’. Stone strikes used for the later Lithic Breath rhythms.'),
      node('li','Electronic tones, pulses, drones and filtered noise generated inside the scores.'),
      node('li','Stable Audio, the generated composition used as the site soundtrack.'));
    const samples = node('details');
    samples.append(node('summary','Sample list for the ten Atlas colour scenes'));
    const layers = node('ul');
    for (const [colour, scene] of Object.entries(colourScenes)) {
      const row = node('li');
      row.append(node('strong',scene.name+' ('+colour+')'));
      const files=node('ul');
      for(const sample of scene.samples)files.append(node('li',sample.replace(/\.wav$/i,'').replaceAll('_',' ')));
      row.append(files);
      layers.append(row);
    }
    const label=node('p','Source recordings from the project’s Splice sample archive, credited here alongside the finished mixes.');
    samples.append(label,layers);
    main.append(list,samples);
    return;
  }
  if (type === 'opening') {
    const {panel,buttons,status,playClip,stop} = playerPanel(main,'Stable Audio composition');
    const audio = node('audio');
    audio.preload = 'none';
    audio.controls = true;
    audio.hidden = true;
    panel.append(audio);
    buttons.append(control('Play · Stable Audio 01', () => playClip('Stable Audio 01',sampleRoot+'stable-audio-01.wav',status,audio)),control('Stop',stop));
    return;
  }
  if (type === 'atlas') {
    const {panel,buttons,status,playAtlas,playClip,stop} = playerPanel(main,'Atlas sound comparisons');
    const wave = node('canvas', '', 'tr-listening-wave');
    wave.width = 480;
    wave.height = 54;
    wave.setAttribute('aria-hidden','true');
    wave.hidden = true;
    panel.append(wave);
    buttons.append(control('Play original score', () => playAtlas('early',status,wave)),
      control('Play current score', () => playAtlas('current',status,wave)),control('Stop',stop));
    panel.append(node('p','Violet, yellow, cyan, pink. Each colour is held for six seconds.','tr-listening-note'));
    const mixes = node('details');
    mixes.append(node('summary','Listen to all ten colour scenes'));
    const choices = node('div','', 'tr-listening-options');
    const transport = node('audio');
    transport.preload = 'none';
    transport.controls = true;
    transport.hidden = true;
    for (const [colour, scene] of Object.entries(colourScenes)) {
      const title = scene.name + ' · ' + colour;
      choices.append(control(title, () => playClip(title,sampleRoot+'ancestral-resonance/'+colour+'.mp3',status,transport)));
    }
    mixes.append(choices,transport);
    panel.append(mixes);
    return;
  }
  const {panel,buttons,status,playLab,stop} = playerPanel(main,'Lithic Breath studies');
  numerals.forEach((roman,index) => buttons.append(control('Play '+roman,() => playLab(index,status))));
  buttons.append(control('Stop',stop));
  panel.append(node('p','Studies I–VI are open-ended. VII–X have a repeating form.','tr-listening-note'));
}
