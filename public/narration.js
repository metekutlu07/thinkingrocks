import { api, element } from './transcript.js'
import { spokenText } from './voice.js?v=voicefix6'
import { combineWaves, silentWave, splitPassage } from './narration-audio.js?v=voicefix3'

const spokenLanguages = new Set(['en-US', 'fr-FR', 'zh-CN'])
const voiceNames = { Dylan: 'Beijing-Xiaodong' }

const examples = {
  'en-US': 'Look at the narrow boundary between the two grains. I’d photograph that same spot again with the polarizers crossed. If the boundary stays visible while the colours change, we have a useful comparison.',
  'fr-FR': 'Regarde la limite entre les deux grains. Je reprendrais la même image en lumière polarisée analysée. Si la limite reste visible tandis que les couleurs changent, on aura un point de comparaison.',
  'zh-CN': '看这两个矿物颗粒之间的细窄边界。我会在正交偏光下对同一位置再拍一张。如果颜色变了而边界仍然可见，我们就有了一个有用的对照。'
}

export function createNarration({ panel, form, script, full, shorten, example, language, voice, clips, status, count, auto, cancel, spoken, spokenStatus, voicePicker, stopDeviceVoice, onReplySettled = () => {}, onReplyFailed = () => {}, allowAutoReply = () => true }) {
  const button = form.querySelector('button[type=submit]')
  let enabled = false
  let latest = ''
  let busy = false
  let running = null
  let silenceUrl = ''
  let spokenClip = ''
  let prefetch = null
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

  function cancelPrefetch(){if(prefetch){prefetch.controller.abort();prefetch=null}}

  function pause() {
    cancelPrefetch()
    if (running) running.abort()
    for (const clip of prepared.values()) clip.player.pause()
    spoken.pause()
  }

  function clear() {
    pause()
    for (const clip of prepared.values()) URL.revokeObjectURL(clip.url)
    prepared.clear()
    clips.replaceChildren()
    if (silenceUrl) URL.revokeObjectURL(silenceUrl)
    silenceUrl = ''
    spokenClip = ''
    spoken.removeAttribute('src')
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
  voice.onchange = () => { voicePicker.textContent = 'Reply voice · ' + (voiceNames[voice.value] || voice.value) }
  voicePicker.onclick = () => {
    panel.open = true
    voice.focus()
  }
  spoken.onplay = () => {
    if (!spokenClip) return
    stopDeviceVoice()
    for (const clip of prepared.values()) clip.player.pause()
  }
  cancel.onclick = pause
  auto.onchange = () => { if (!auto.checked) pause() }

  async function tryPlay(clip, name, note = status) {
    try {
      await clip.player.play()
      note.textContent = 'Playing ' + name + '.'
    } catch {
      note.textContent = name + ' is ready. Tap play to listen.'
    }
  }

  async function playClip(clip, name, isSpokenReply) {
    if (isSpokenReply) {
      spokenClip = clip.url
      spoken.src = clip.url
      spoken.hidden = false
      await tryPlay({ player: spoken }, name, spokenStatus)
    } else {
      clips.prepend(clip.row)
      clip.player.currentTime = 0
      await tryPlay(clip, name)
    }
  }

  function fetchWave(script,options,signal,timing){
    if(signal.aborted) return Promise.reject(new Error('Audio canceled'))
    timing?.request()
    return api('voice-clip',{...options,script},{signal}).then(({audio})=>{const wave=Uint8Array.from(atob(audio),c=>c.charCodeAt(0));if(!signal.aborted)timing?.mark('first audio');return wave})
  }

  function prefetchReply(partial,locale,timing){
    if(!allowAutoReply() || !enabled || busy || prefetch || !spokenLanguages.has(locale) || partial.length<30 || !/[.!?。！？]/.test(partial))return
    const text=spokenText(partial)
    const sentences=typeof Intl.Segmenter==='function'
      ? Array.from(new Intl.Segmenter(locale,{granularity:'sentence'}).segment(text),item=>item.segment.trim())
      : text.match(/[^.!?。！？]+[.!?。！？]*|[.!?。！？]+/gu)||[]
    // At least the next sentence must have started. Never guess at unfinished wording.
    if(sentences.length<2)return
    const prefix=sentences[0]
    if(prefix.length<24 || prefix.length>540 || !/[.!?。！？]["'”’）)]*$/.test(prefix))return
    const options={voice:voice.value,locale}
    const controller=new AbortController()
    const promise=fetchWave(prefix,options,controller.signal,timing).then(wave=>({wave}),error=>({error}))
    prefetch={prefix,options,controller,promise}
  }

  async function generate(passage, description, spokenLocale, timing) {
    if (!enabled || busy || !passage) return
    const isSpokenReply = Boolean(spokenLocale)
    const note = isSpokenReply ? spokenStatus : status
    const options = { voice: voice.value, locale: spokenLocale || language.value }
    const name = voiceNames[options.voice] || options.voice
    const key = JSON.stringify({ ...options, passage })
    if (prepared.has(key)) {
      cancelPrefetch()
      const clip = prepared.get(key)
      timing?.setStatus('cached audio');timing?.mark('audio ready')
      try { await playClip(clip, name, isSpokenReply) } finally { if(isSpokenReply) onReplySettled() }
      return
    }

    const candidate=prefetch
    prefetch=null
    const early=isSpokenReply && candidate && candidate.options.locale===options.locale &&
      candidate.options.voice===options.voice && (passage===candidate.prefix||passage.startsWith(candidate.prefix+' ')) ? candidate : null
    if(candidate&&!early)candidate.controller.abort()
    stopDeviceVoice()
    pause()
    const controller = early?.controller || new AbortController()
    running = controller
    busy = true
    controls()
    const passages = splitPassage(early?passage.slice(early.prefix.length).trim():passage, options.locale)
    try {
      const offset=early?1:0
      const waves=new Array(passages.length+offset)
      let cursor=0, completed=0
      note.textContent='Preparing '+name+'’s reply…'
      async function worker(){
        while(cursor<passages.length && !controller.signal.aborted){
          const index=cursor++
          waves[index+offset]=await fetchWave(passages[index],options,controller.signal,timing)
          completed++
          if(passages.length>1)note.textContent='Preparing '+name+'’s reply · '+(completed)+' / '+passages.length+'…'
        }
      }
      // Independent clips use bounded parallel requests, then join in their original order.
      const jobs=Array.from({length:Math.min(early?2:3,passages.length)},()=>worker())
      if(early)jobs.push(early.promise.then(async result=>{
        waves[0]=result.wave||await fetchWave(early.prefix,options,controller.signal,timing)
      }))
      await Promise.all(jobs)
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(combineWaves(waves))
      timing?.mark('audio ready')
      const row = element('div', '', 'narration-clip')
      const player = element('audio')
      player.controls = true
      player.preload = 'metadata'
      player.src = url
      player.setAttribute('aria-label', options.voice + ' · ' + description)
      player.onplay = () => {
        spoken.pause()
        stopDeviceVoice()
        for (const clip of prepared.values()) if (clip.player !== player) clip.player.pause()
      }
      player.onerror = () => { status.textContent = 'The browser couldn’t play this audio.' }
      row.append(element('p', name + ' · ' + description, 'meta'), player)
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
      await playClip(clip, name, isSpokenReply)
    } catch (error) {
      const wasAborted=controller.signal.aborted
      if(!wasAborted)controller.abort()
      note.textContent = wasAborted ? 'Audio generation canceled.' : error.message
      if(wasAborted) timing?.setStatus('canceled')
      else if(isSpokenReply){timing?.setStatus('hosted audio failed');onReplyFailed(passage,timing)}
    } finally {
      running = null
      busy = false
      controls()
      if(isSpokenReply) onReplySettled()
    }
  }

  form.onsubmit = event => {
    event.preventDefault()
    const passage = spokenText(script.value)
    void generate(passage, passage === spokenText(latest) ? 'Full reply' : 'Passage')
  }

  window.addEventListener('pagehide', event => { if (!event.persisted) clear() })
  function replyLocale(spokenLocale) {
    if (!enabled) return ''
    if (spokenLocale) return spokenLanguages.has(spokenLocale) ? spokenLocale : ''
    return auto.checked ? language.value : ''
  }

  controls()
  return {
    configure(value) {
      enabled = value === true
      panel.hidden = !enabled
      voicePicker.hidden = !enabled
    },
    prepareReply(spokenLocale) {
      const selected = replyLocale(spokenLocale)
      if (!allowAutoReply() || !selected) return ''
      if (!silenceUrl) silenceUrl = URL.createObjectURL(silentWave())
      spoken.hidden = true
      spokenClip = ''
      spokenStatus.textContent = ''
      spoken.src = silenceUrl
      spoken.play().catch(() => {})
      return selected
    },
    prefetchReply,
    cancelPrefetch,
    setLatest(answer) { latest = answer || ''; controls() },
    speakText(answer, selected, timing) {
      if (!selected || !enabled || !answer || busy || !spokenLanguages.has(selected)) return false
      void generate(spokenText(answer), 'Full reply', selected,timing)
      return true
    },
    get generating(){ return busy },
    speakLatest(selected,timing) {
      if (!allowAutoReply() || !selected || !enabled || !latest || busy || !spokenLanguages.has(selected)) return false
      void generate(spokenText(latest), 'Full reply', selected,timing)
      return true
    },
    clearReply() {
      pause()
      spokenClip = ''
      spoken.hidden = true
      spokenStatus.textContent = ''
      spoken.removeAttribute('src')
    },
    pause
  }
}
