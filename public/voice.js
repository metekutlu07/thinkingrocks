const recognitionErrors = {
  'audio-capture': 'The browser could not access a microphone.',
  'no-speech': 'No speech detected. You can try the microphone again.',
  'not-allowed': 'Microphone access was denied. Allow it in your browser’s site settings, or type your question.',
  'service-not-allowed': 'Speech recognition is unavailable in this browser session.',
  'network': 'The browser’s speech recognition service could not connect.',
  'language-not-supported': 'Try a different voice language, or type your question.'
}

export function speechChunks(markdown, locale) {
  const clean = markdown
    .replace(/\x60{3}[\s\S]*?\x60{3}/g, ' ')
    .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[S\d+\]/gi, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+|[-*_]{3,}\s*$)/gm, '')
    .replace(/[*_\x60#]/g, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return []
  const sentences = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(clean)].map(item => item.segment.trim())
    : clean.match(/[^.!?。！？]+[.!?。！？]*|[.!?。！？]+/gu) || [clean]
  return sentences.flatMap(line => {
    const pieces = []
    let remaining = Array.from(line.trim())
    while (remaining.length > 200) {
      const breakAt = remaining.slice(0, 200).lastIndexOf(' ')
      pieces.push(remaining.splice(0, breakAt > 90 ? breakAt : 200).join('').trim())
    }
    if (remaining.length) pieces.push(remaining.join('').trim())
    return pieces
  }).filter(Boolean)
}

export function createVoiceControls({ browser = globalThis, mic, stop, autoplay, locale, question, send, toolbar, announce }) {
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition
  const synth = browser.speechSynthesis
  const canSpeak = Boolean(synth && browser.SpeechSynthesisUtterance)
  const micLabel = mic.querySelector('.voice-label')
  let dictation = null
  let phase = 'idle'
  let busy = false
  let playback = null

  function sync() {
    const active = Boolean(dictation)
    toolbar.dataset.listening = String(active)
    mic.disabled = !Recognition || (!active && busy) || phase === 'finishing'
    mic.setAttribute('aria-pressed', String(active))
    micLabel.textContent = active ? 'Finish dictation' : 'Dictate'
    locale.disabled = busy || phase !== 'idle'
    autoplay.disabled = !canSpeak
    send.disabled = busy || phase !== 'idle'
    question.readOnly = phase !== 'idle'
    stop.hidden = !playback
    stop.disabled = false
  }

  function stopSpeaking(report = false) {
    if (!playback) return
    playback = null
    synth.cancel()
    sync()
    if (report) announce('Playback stopped.')
  }

  function updateDraft(job) {
    const live = job.parts.map(part => part?.text).join(' ').trim()
    question.value = [job.initial, ...job.segments, live].filter(Boolean).join(' ').slice(0, question.maxLength)
    return live
  }

  function finishDictation(job, message, abort = false) {
    if (dictation !== job) return
    dictation = null
    browser.clearTimeout(job.retryTimer)
    browser.clearTimeout(job.finishTimer)
    phase = 'idle'
    updateDraft(job)
    if (abort && job.recognition) {
      try { job.recognition.abort() } catch { /* The browser may have already closed the session. */ }
    }
    sync()
    if (message) announce(message)
  }

  function cancelDictation() {
    if (dictation) finishDictation(dictation, '', true)
  }

  function readyMessage(job) {
    return job.segments.length || job.parts.some(part => part?.text.trim())
      ? 'Dictation ready. Review the question before sending.'
      : 'Dictation stopped. No speech detected.'
  }

  function beginRecognition(job) {
    if (dictation !== job) return
    const activeRecognition = new Recognition()
    job.recognition = activeRecognition
    job.parts = []
    phase = 'starting'
    sync()
    const isCurrent = () => dictation === job && job.recognition === activeRecognition

    activeRecognition.lang = job.language
    activeRecognition.continuous = true
    activeRecognition.interimResults = true
    activeRecognition.onstart = () => {
      if (!isCurrent()) return
      phase = 'listening'
      announce('Listening. Tap Finish dictation when you’re done.')
      sync()
    }
    activeRecognition.onresult = event => {
      if (!isCurrent()) return
      job.parts.length = event.results.length
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const part = event.results[index]
        job.parts[index] = { text: part[0].transcript, final: part.isFinal }
      }
      updateDraft(job)
    }
    activeRecognition.onerror = event => {
      if (!isCurrent() || job.stopping || event.error === 'no-speech') return
      finishDictation(job, recognitionErrors[event.error] || 'Dictation stopped. Tap Dictate to continue.', true)
    }
    activeRecognition.onend = () => {
      if (!isCurrent()) return
      const finalized = job.parts.filter(part => part?.final).map(part => part.text).join(' ').trim()
      const segment = finalized || updateDraft(job)
      if (segment) job.segments.push(segment)
      job.parts = []
      job.recognition = null
      updateDraft(job)
      if (job.stopping) {
        finishDictation(job, readyMessage(job))
        return
      }
      job.emptyRestarts = segment ? 0 : job.emptyRestarts + 1
      if (job.emptyRestarts > 2) {
        finishDictation(job, 'The browser paused dictation. Tap Dictate to continue.')
        return
      }
      phase = 'starting'
      announce('Resuming microphone…')
      sync()
      job.retryTimer = browser.setTimeout(() => beginRecognition(job), 180)
    }
    try {
      activeRecognition.start()
    } catch {
      finishDictation(job, 'The browser couldn’t start dictation. Tap Dictate to try again.', true)
    }
  }

  function toggleDictation() {
    if (dictation) {
      const job = dictation
      if (job.stopping) return
      job.stopping = true
      if (phase !== 'listening' || !job.recognition) {
        finishDictation(job, readyMessage(job), true)
        return
      }
      phase = 'finishing'
      sync()
      announce('Finishing transcription…')
      job.finishTimer = browser.setTimeout(() => finishDictation(job, readyMessage(job), true), 2500)
      try {
        job.recognition.stop()
      } catch {
        finishDictation(job, readyMessage(job), true)
      }
      return
    }
    if (!Recognition || busy) return
    stopSpeaking()
    const job = { initial: question.value.trimEnd(), language: locale.value, segments: [], parts: [], emptyRestarts: 0 }
    dictation = job
    announce('Waiting for microphone…')
    beginRecognition(job)
  }

  function speak(answer) {
    if (!canSpeak) return
    stopSpeaking()
    cancelDictation()
    const language = locale.value
    const chunks = speechChunks(answer, language)
    if (!chunks.length) return
    const job = { chunks, index: 0 }
    playback = job
    sync()
    const voices = synth.getVoices()
    const prefix = language.split('-')[0]
    const matching = voices.filter(voice => voice.lang.split('-')[0] === prefix)
    const voice = matching.find(item => item.lang === language && item.localService) ||
      matching.find(item => item.localService) || matching.find(item => item.lang === language) || matching[0]
    function next() {
      if (playback !== job) return
      if (job.index === chunks.length) {
        playback = null
        sync()
        announce('Playback finished.')
        return
      }
      const utterance = new browser.SpeechSynthesisUtterance(chunks[job.index++])
      utterance.lang = language
      utterance.rate = 0.94
      if (voice) utterance.voice = voice
      job.utterance = utterance
      utterance.onend = next
      utterance.onerror = () => {
        if (playback !== job) return
        playback = null
        sync()
        announce('Playback couldn’t start or was interrupted. Try Read reply.')
      }
      synth.speak(utterance)
    }
    announce('Reading Qwen’s reply…')
    next()
  }

  mic.addEventListener('click', toggleDictation)
  stop.addEventListener('click', () => stopSpeaking(true))
  autoplay.addEventListener('change', () => { if (!autoplay.checked) stopSpeaking(true) })
  if (!Recognition) announce('Dictation is unavailable in this browser. You can type your question.')
  if (!canSpeak) autoplay.title = 'Speech playback is unavailable in this browser.'
  sync()
  return {
    canSpeak,
    get recording() { return phase !== 'idle' },
    setBusy(value) { busy = value; sync() },
    speak,
    speakReply(answer) { if (autoplay.checked) speak(answer) },
    stopSpeaking,
    close() {
      cancelDictation()
      stopSpeaking()
      if (Recognition) announce('')
    }
  }
}
