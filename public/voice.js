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
  let recognition = null
  let finishDraft = null
  let phase = 'idle'
  let busy = false
  let playback = null

  function sync() {
    toolbar.dataset.listening = String(phase === 'listening')
    mic.disabled = !Recognition || busy || phase === 'starting' || phase === 'finishing'
    mic.setAttribute('aria-pressed', String(phase === 'listening'))
    micLabel.textContent = phase === 'listening' ? 'Finish dictation' : 'Dictate'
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

  function cancelDictation() {
    if (!recognition) return
    const activeRecognition = recognition
    recognition = null
    phase = 'idle'
    finishDraft?.()
    finishDraft = null
    activeRecognition.abort()
    sync()
  }

  function toggleDictation() {
    if (recognition && phase === 'listening') {
      phase = 'finishing'
      sync()
      recognition.stop()
      announce('Finishing transcription…')
      return
    }
    if (!Recognition || busy || recognition) return
    stopSpeaking()
    const activeRecognition = new Recognition()
    recognition = activeRecognition
    activeRecognition.lang = locale.value
    activeRecognition.continuous = false
    activeRecognition.interimResults = true
    const initial = question.value
    const selections = []
    let failure = ''
    finishDraft = () => {
      const transcript = selections.filter(part => part?.final).map(part => part.text).join(' ').trim()
      question.value = transcript
        ? [initial.trimEnd(), transcript].filter(Boolean).join(' ').slice(0, question.maxLength)
        : initial
      return transcript
    }
    phase = 'starting'
    announce('Waiting for microphone…')
    sync()

    activeRecognition.onstart = () => {
      if (recognition !== activeRecognition) return
      phase = 'listening'
      announce('Listening…')
      sync()
    }
    activeRecognition.onresult = event => {
      if (recognition !== activeRecognition) return
      selections.length = event.results.length
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const part = event.results[index]
        selections[index] = { text: part[0].transcript, final: part.isFinal }
      }
      question.value = [initial.trimEnd(), selections.map(part => part?.text).join(' ').trim()].filter(Boolean).join(' ').slice(0, question.maxLength)
    }
    activeRecognition.onerror = event => {
      if (recognition !== activeRecognition) return
      failure = recognitionErrors[event.error] || 'Dictation stopped. You can still type your question.'
      announce(failure)
    }
    activeRecognition.onend = () => {
      if (recognition !== activeRecognition) return
      recognition = null
      const transcript = finishDraft()
      finishDraft = null
      phase = 'idle'
      sync()
      announce(failure || (transcript ? 'Dictation ready. Review the question before sending.' : 'No speech detected.'))
      if (!busy && transcript) question.focus()
    }
    try {
      activeRecognition.start()
    } catch {
      recognition = null
      finishDraft = null
      phase = 'idle'
      sync()
      announce('Could not start dictation. Check your browser microphone settings.')
    }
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
