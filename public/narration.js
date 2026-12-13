import { api, element } from './transcript.js'
import { spokenText } from './voice.js'
import { combineWaves, splitPassage } from './narration-audio.js'

const examples = {
  'en-US': 'Look at the narrow boundary between the two grains. I’d photograph that same spot again with the polarizers crossed. If the boundary stays visible while the colours change, we have a useful comparison.',
  'fr-FR': 'Regarde la limite entre les deux grains. Je reprendrais la même image en lumière polarisée analysée. Si la limite reste visible tandis que les couleurs changent, on aura un point de comparaison.',
  'zh-CN': '看这两个矿物颗粒之间的细窄边界。我会在正交偏光下对同一位置再拍一张。如果颜色变了而边界仍然可见，我们就有了一个有用的对照。'
}

export function createNarration({ panel, form, script, full, shorten, example, language, voice, clips, status, count, auto, cancel, stopDeviceVoice }) {
  const button = form.querySelector('button[type=submit]')
  let enabled = false
  let latest = ''
  let busy = false
  let running = null
  const prepared = new Map()

  function updateCount() {
    const passage = spokenText(script.value)
    const parts = splitPassage(passage, language.value).length
    count.textContent = parts
      ? passage.length.toLocaleString() + ' characters · ' + parts + (parts === 1 ? ' speech request' : ' speech requests')
      : ''
  }

  function controls() {
    full.disabled = shorten.disabled = busy || !latest
    example.disabled = busy
    button.disabled = busy
    script.readOnly = busy
    voice.disabled = busy
    language.disabled = busy
    cancel.hidden = !running
    updateCount()
  }

  function pause() {
    if (running) running.abort()
    for (const clip of prepared.values()) clip.player.pause()
  }

  function clear() {
    pause()
    for (const clip of prepared.values()) URL.revokeObjectURL(clip.url)
    prepared.clear()
    clips.replaceChildren()
  }

  full.onclick = () => {
    script.value = latest
    updateCount()
    status.textContent = 'Latest answer loaded. The audio keeps the wording and omits formatting.'
  }

  shorten.onclick = async () => {
    if (!latest || busy) return
    busy = true
    controls()
    status.textContent = 'Preparing a shorter spoken version…'
    try {
      const result = await api('voice-script', { answer: latest, locale: language.value })
      script.value = result.script
      status.textContent = 'Review the passage, then generate audio.'
    } catch (error) {
      status.textContent = error.message
    } finally {
      busy = false
      controls()
    }
  }

  example.onclick = () => {
    script.value = examples[language.value]
    updateCount()
    status.textContent = 'Use the same passage with different voices to compare them.'
  }
  script.oninput = updateCount
  language.onchange = updateCount
  cancel.onclick = pause
  auto.onchange = () => { if (!auto.checked) pause() }

  async function tryPlay(clip, name) {
    try {
      await clip.player.play()
      status.textContent = 'Playing ' + name + '.'
    } catch {
      status.textContent = name + ' is ready. Tap play on the audio below.'
    }
  }

  async function generate(passage, description) {
    if (!enabled || busy || !passage) return
    const options = { voice: voice.value, locale: language.value }
    const key = JSON.stringify({ ...options, passage })
    if (prepared.has(key)) {
      const clip = prepared.get(key)
      clips.prepend(clip.row)
      clip.player.currentTime = 0
      await tryPlay(clip, options.voice)
      return
    }

    stopDeviceVoice()
    pause()
    const controller = new AbortController()
    running = controller
    busy = true
    controls()
    const passages = splitPassage(passage, options.locale)
    try {
      const waves = []
      for (const [index, part] of passages.entries()) {
        status.textContent = 'Generating ' + options.voice + ' · part ' + (index + 1) + ' of ' + passages.length + '…'
        const { audio } = await api('voice-clip', { ...options, script: part }, { signal: controller.signal })
        waves.push(Uint8Array.from(atob(audio), character => character.charCodeAt(0)))
      }
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(combineWaves(waves))
      const row = element('div', '', 'narration-clip')
      const player = element('audio')
      player.controls = true
      player.preload = 'metadata'
      player.src = url
      player.setAttribute('aria-label', options.voice + ' · ' + description)
      player.onplay = () => {
        stopDeviceVoice()
        for (const clip of prepared.values()) if (clip.player !== player) clip.player.pause()
      }
      player.onerror = () => { status.textContent = 'The browser couldn’t play this audio.' }
      row.append(element('p', options.voice + ' · ' + description, 'meta'), player)
      clips.prepend(row)
      const clip = { player, url, row }
      prepared.set(key, clip)
      if (prepared.size > 4) {
        const [oldKey, old] = prepared.entries().next().value
        old.player.pause()
        old.row.remove()
        URL.revokeObjectURL(old.url)
        prepared.delete(oldKey)
      }
      running = null
      await tryPlay(clip, options.voice)
    } catch (error) {
      status.textContent = controller.signal.aborted ? 'Audio generation canceled.' : error.message
    } finally {
      running = null
      busy = false
      controls()
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    const passage = spokenText(script.value)
    void generate(passage, passage === spokenText(latest) ? 'Full reply' : 'Passage')
  }

  window.addEventListener('pagehide', event => { if (!event.persisted) clear() })
  controls()
  return {
    configure(value) { enabled = value === true; panel.hidden = !enabled },
    setLatest(answer) { latest = answer || ''; controls() },
    speakLatest() {
      if (!enabled || !auto.checked || !latest || busy) return false
      panel.open = true
      script.value = latest
      void generate(spokenText(latest), 'Full reply')
      return true
    },
    pause
  }
}
