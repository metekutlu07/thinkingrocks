const recognitionErrors = {
  'audio-capture': 'The browser could not access a microphone.',
  'no-speech': 'No speech detected. You can try the microphone again.',
  'not-allowed': 'Microphone access was denied. Allow it in your browser’s site settings, or type your question.',
  'service-not-allowed': 'Speech recognition is unavailable in this browser session.',
  'network': 'The browser’s speech recognition service could not connect.',
  'language-not-supported': 'Try a different voice language, or type your question.'
}

export function spokenText(markdown) {
  return markdown
    .replace(/\x60{3}[\s\S]*?\x60{3}/g, ' ')
    .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[S\d+\]/gi, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+|[-*_]{3,}\s*$)/gm, '')
    .replace(/[*_\x60#]/g, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function speechChunks(markdown, locale) {
  const clean = spokenText(markdown)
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

// Normalize likely character-name errors only in microphone transcripts.
export function normalizeUluDictation(text) {
  return text.replace(/\b(?:hulu|lulu|ulu|oulou|oulouh|oulu)\b/gi,'Ulu')
    .replace(/\b(hello|hey|hi|bonjour|salut|merhaba)([\s,]+)(?:hello|allo|allô)(?=\s*[.!?,;:]?\s*$|\s*[,!?])/gi,'$1$2Ulu')
}
export function createVoiceControls({ browser = globalThis, mic, play, stop, autoplay, locale, question, send, toolbar, announce, onState = () => {}, onSound = () => {} }) {
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition
  const synth = browser.speechSynthesis
  const canSpeak = Boolean(synth && browser.SpeechSynthesisUtterance)
  const micLabel = mic.querySelector('.voice-label')
  let dictation = null
  let phase = 'idle'
  let busy = false
  let playback = null
  let latest = ''
  let spokenLocale = ''
  let primer = null
  let primed = false

  function sync() {
    const active = Boolean(dictation)
    toolbar.dataset.listening = String(active)
    mic.disabled = !Recognition || (!active && busy) || phase === 'finishing'
    mic.setAttribute('aria-pressed', String(active))
    micLabel.textContent = active ? 'Done speaking' : 'Speak'
    locale.disabled = busy || phase !== 'idle'
    autoplay.disabled = !canSpeak
    send.disabled = busy || phase !== 'idle'
    question.readOnly = phase !== 'idle'
    play.hidden = !canSpeak || !latest || Boolean(playback?.started)
    play.disabled = busy
    stop.hidden = !playback?.started
    stop.disabled = false
    onState({ phase, speaking: Boolean(playback?.started) })
  }

  function stopSpeaking(report = false) {
    if (!playback) return
    browser.clearTimeout(playback.startTimer)
    playback = null
    synth.cancel()
    sync()
    if (report) announce('Playback stopped.')
  }

  function updateDraft(job) {
    const live = normalizeUluDictation(job.parts.map(part => part?.text).join(' ').trim())
    question.value = [job.initial, ...job.segments, live].filter(Boolean).join(' ').slice(0, question.maxLength)
    return live
  }

  function finishDictation(job, message, abort = false) {
    if (dictation !== job) return
    dictation = null
    browser.clearTimeout(job.retryTimer)
    browser.clearTimeout(job.finishTimer)
    phase = 'idle'
    const captured = updateDraft(job)
    if (job.segments.length || captured) spokenLocale = job.language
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
      ? 'Voice question ready. Review it, then send.'
      : 'No speech captured.'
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
    activeRecognition.maxAlternatives = 3
    try { if ('phrases' in activeRecognition && browser.SpeechRecognitionPhrase) activeRecognition.phrases = [new browser.SpeechRecognitionPhrase('Ulu', 10)] } catch { /* Optional contextual biasing. */ }
    activeRecognition.onstart = () => {
      if (!isCurrent()) return
      phase = 'listening'
      announce('Listening. Tap Done speaking when you’re ready.')
      sync()
    }
    activeRecognition.onsoundstart = () => { if (isCurrent()) onSound(true) }
    activeRecognition.onsoundend = () => { if (isCurrent()) onSound(false) }
    activeRecognition.onresult = event => {
      if (!isCurrent()) return
      job.parts.length = event.results.length
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const part = event.results[index]
        let text = part[0].transcript
        if (/\b(?:lulu|hulu|hello|oulu)\b/i.test(text)) {
          for (let alt=1;alt<part.length;alt++) {
            if (/\bulu\b/i.test(part[alt].transcript) && normalizeUluDictation(text).toLowerCase()===normalizeUluDictation(part[alt].transcript).toLowerCase()) {text=part[alt].transcript;break}
          }
        }
        job.parts[index] = { text, final: part.isFinal }
      }
      updateDraft(job)
      onSound(true)
    }
    activeRecognition.onerror = event => {
      if (!isCurrent() || job.stopping || event.error === 'no-speech') return
      finishDictation(job, recognitionErrors[event.error] || 'The microphone stopped. Tap Speak to continue.', true)
    }
    activeRecognition.onend = () => {
      if (!isCurrent()) return
      const finalized = normalizeUluDictation(job.parts.filter(part => part?.final).map(part => part.text).join(' ').trim())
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
        finishDictation(job, 'The microphone paused. Tap Speak to continue.')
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
      finishDictation(job, 'The microphone didn’t start. Tap Speak to try again.', true)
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

  function prepareReply() {
    if (!canSpeak || !autoplay.checked || primed) return
    // Safari can ignore speech queued after the network round trip. Initialize it
    // synchronously from Send, while the submit gesture is still active.
    primer = new browser.SpeechSynthesisUtterance('.')
    primer.lang = locale.value
    primer.volume = 0
    primer.onend = () => { primer = null }
    primer.onerror = () => { primer = null; primed = false }
    try {
      primed = true
      synth.speak(primer)
    } catch {
      primer = null
      primed = false
    }
  }

  function speak(answer) {
    if (!canSpeak) return
    stopSpeaking()
    cancelDictation()
    if (primer) {
      primer = null
      synth.cancel()
    }
    const language = locale.value
    const chunks = speechChunks(answer, language)
    if (!chunks.length) return
    const job = { index: 0, started: false }
    playback = job
    sync()
    const voices = synth.getVoices()
    const prefix = language.split('-')[0]
    const matching = voices.filter(voice => voice.lang.split('-')[0] === prefix)
    const voice = matching.find(item => item.lang === language && item.localService) ||
      matching.find(item => item.localService) || matching.find(item => item.lang === language) || matching[0]

    function failed() {
      if (playback !== job) return
      stopSpeaking()
      announce('Playback didn’t start. Tap Play reply to try again.')
    }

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
      utterance.onstart = () => {
        if (playback !== job) return
        browser.clearTimeout(job.startTimer)
        job.started = true
        sync()
        announce('Reading Qwen’s reply…')
      }
      utterance.onend = () => {
        browser.clearTimeout(job.startTimer)
        next()
      }
      utterance.onerror = failed
      job.startTimer = browser.setTimeout(failed, 3000)
      try {
        synth.speak(utterance)
      } catch {
        failed()
      }
    }
    announce('Starting audio…')
    next()
  }

  question.addEventListener('input', () => { if (!question.value.trim()) spokenLocale = '' })
  mic.addEventListener('click', toggleDictation)
  play.addEventListener('click', () => { if (latest) speak(latest) })
  stop.addEventListener('click', () => stopSpeaking(true))
  autoplay.addEventListener('change', () => { if (!autoplay.checked) stopSpeaking(true) })
  if (!Recognition) announce('Dictation is unavailable in this browser. You can type your question.')
  if (!canSpeak) autoplay.title = 'Speech playback is unavailable in this browser.'
  sync()
  return {
    canSpeak,
    get recording() { return phase !== 'idle' },
    get spokenLocale() { return spokenLocale },
    clearSpoken() { spokenLocale = '' },
    setBusy(value) { busy = value; sync() },
    prepareReply,
    setLatest(answer) { latest = answer || ''; sync() },
    speak,
    speakReply(answer) { if (autoplay.checked) speak(answer) },
    stopSpeaking,
    close() {
      cancelDictation()
      spokenLocale = ''
      stopSpeaking()
      if (Recognition) announce('')
    }
  }
}
