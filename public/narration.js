import { api, element } from './transcript.js'

const examples = {
  'en-US': 'Look at the narrow boundary between the two grains. I’d photograph that same spot again with the polarizers crossed. If the boundary stays visible while the colours change, we have a useful comparison.',
  'fr-FR': 'Regarde la limite entre les deux grains. Je reprendrais la même image en lumière polarisée analysée. Si la limite reste visible tandis que les couleurs changent, on aura un point de comparaison.',
  'zh-CN': '看这两个矿物颗粒之间的细窄边界。我会在正交偏光下对同一位置再拍一张。如果颜色变了而边界仍然可见，我们就有了一个有用的对照。'
}

export function createNarration({ panel, form, script, shorten, example, language, voice, clips, status, stopDeviceVoice }) {
  const button = form.querySelector('button[type=submit]')
  let latest = ''
  let busy = false
  const prepared = new Map()

  function controls() {
    shorten.disabled = busy || !latest
    example.disabled = busy
    button.disabled = busy
    script.readOnly = busy
    voice.disabled = busy
    language.disabled = busy
  }

  function pause() {
    for (const clip of prepared.values()) clip.player.pause()
  }

  function clear() {
    pause()
    for (const clip of prepared.values()) URL.revokeObjectURL(clip.url)
    prepared.clear()
    clips.replaceChildren()
  }

  shorten.onclick = async () => {
    if (!latest || busy) return
    busy = true
    controls()
    status.textContent = 'Preparing a shorter spoken version…'
    try {
      const result = await api('voice-script', { answer: latest, locale: language.value })
      script.value = result.script
      status.textContent = 'Review the passage, then generate a clip.'
    } catch (error) {
      status.textContent = error.message
    } finally {
      busy = false
      controls()
    }
  }

  example.onclick = () => {
    script.value = examples[language.value]
    status.textContent = 'Use the same passage with both voices to compare them.'
  }

  form.onsubmit = async event => {
    event.preventDefault()
    if (busy) return
    const passage = script.value.replace(/\s+/gu, ' ').trim()
    if (!passage) return
    const options = { script: passage, voice: voice.value, locale: language.value }
    const key = JSON.stringify(options)
    if (prepared.has(key)) {
      status.textContent = options.voice + ' is ready below. Tap play to listen.'
      return
    }
    busy = true
    controls()
    status.textContent = 'Generating ' + options.voice + '…'
    try {
      const { audio } = await api('voice-clip', options)
      const bytes = Uint8Array.from(atob(audio), character => character.charCodeAt(0))
      const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
      const row = element('div', '', 'narration-clip')
      const player = element('audio')
      player.controls = true
      player.preload = 'metadata'
      player.src = url
      player.setAttribute('aria-label', options.voice + ' audition')
      player.onplay = () => {
        stopDeviceVoice()
        for (const clip of prepared.values()) if (clip.player !== player) clip.player.pause()
      }
      player.onerror = () => { status.textContent = 'The browser couldn’t play this clip.' }
      row.append(element('p', options.voice + ' · ' + options.locale, 'meta'), player)
      clips.prepend(row)
      prepared.set(key, { player, url, row })
      if (prepared.size > 4) {
        const [oldKey, old] = prepared.entries().next().value
        old.player.pause()
        old.row.remove()
        URL.revokeObjectURL(old.url)
        prepared.delete(oldKey)
      }
      status.textContent = options.voice + ' is ready. Tap play to listen.'
    } catch (error) {
      status.textContent = error.message
    } finally {
      busy = false
      controls()
    }
  }

  window.addEventListener('pagehide', event => { if (!event.persisted) clear() })
  controls()
  return {
    configure(enabled) { panel.hidden = !enabled },
    setLatest(answer) { latest = answer || ''; controls() },
    pause
  }
}
