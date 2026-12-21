import { correctSpeechPronunciation } from './ulu-pronunciation.js?v=1'
import {openPcmRecorder} from './recording-pcm.js?v=1'
import { detectLocale } from './studio-language.js?v=1'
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
// Safari can finish with only the finalized prefix, dropping its last interim result.
export function preserveDictationTail(previous,current) {
  const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
  const before=tokens(previous),after=tokens(current)
  if(before.length>after.length && after.every((word,i)=>word===before[i]))return previous
  return current||previous
}
export function createVoiceControls({ browser = globalThis, mic, play, stop, autoplay, locale, question, send, toolbar, announce, onState = () => {}, onSound = () => {}, onLevel = () => {}, onTranscription = () => {} }) {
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
  let recorded = null
  const canDecode=Boolean((browser.AudioContext||browser.webkitAudioContext)&&(browser.OfflineAudioContext||browser.webkitOfflineAudioContext))
  const formats=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus','audio/ogg',...(canDecode?['audio/mp4','audio/mp4;codecs=mp4a.40.2']:[])]
  const supportedFormats=formats.filter(type=>{try{return browser.MediaRecorder?.isTypeSupported?.(type)}catch{return false}})
  const Audio=browser.AudioContext||browser.webkitAudioContext
  const canPCM=Boolean(Audio?.prototype?.createScriptProcessor)
  const isAppleMobile=/iPad|iPhone|iPod/.test(browser.navigator?.userAgent||'')||(browser.navigator?.platform==='MacIntel'&&browser.navigator?.maxTouchPoints>1)
  const canMedia=Boolean(browser.MediaRecorder&&(supportedFormats.length||canDecode))
  const canRecord = Boolean((canPCM||canMedia)&&browser.navigator?.mediaDevices?.getUserMedia&&browser.fetch&&browser.FileReader)
  function openRecorder(stream){
    let lastError
    for(const mimeType of [...supportedFormats,'']){
      try{
        const recorder=mimeType?new browser.MediaRecorder(stream,{mimeType}):new browser.MediaRecorder(stream)
        const actual=(recorder.mimeType||mimeType).split(';')[0]
        if(actual&&!/^(audio\/(webm|ogg|mp4|wav))$/.test(actual)&&!canDecode)continue
        recorder.start()
        return recorder
      }catch(error){lastError=error}
    }
    throw lastError||new Error('No compatible recording format')
  }
  function stopMeter(job){
    if(job.meterFrame!=null)browser.cancelAnimationFrame?.(job.meterFrame)
    try{job.meterSource?.disconnect();job.meterAnalyser?.disconnect()}catch{}
    const contexts=new Set([job.meterContext,job.captureContext].filter(Boolean))
    for(const ctx of contexts)if(ctx.state!=='closed')void ctx.close().catch(()=>{})
    job.meterContext=null;job.captureContext=null;if(recorded===job||!recorded){onLevel(null);onSound(false)}
  }
  function startMeter(job){
    const Audio=browser.AudioContext||browser.webkitAudioContext
    if(!Audio||!browser.requestAnimationFrame)return
    try{
      const ctx=job.meterContext=job.captureContext||new Audio()
      const analyser=job.meterAnalyser=ctx.createAnalyser()
      analyser.fftSize=512
      const source=job.meterSource=ctx.createMediaStreamSource(job.stream)
      source.connect(analyser)
      const samples=new Uint8Array(analyser.fftSize)
      void ctx.resume().catch(()=>{})
      const tick=()=>{
        if(recorded!==job&&dictation!==job)return
        if(phase==='listening'&&ctx.state==='running'){
          analyser.getByteTimeDomainData(samples)
          let sum=0;for(const sample of samples)sum+=((sample-128)/128)**2
          onLevel(Math.min(1,Math.max(0,(Math.sqrt(sum/samples.length)-.003)*9)))
        }
        job.meterFrame=browser.requestAnimationFrame(tick)
      }
      tick()
    }catch{stopMeter(job)}
  }
  // SpeechRecognition supplies words, not microphone samples. Open an optional
  // local-only analyser stream for the waveform; never upload its audio.
  function stopLiveMeter(job){
    job.meterDisabled=true
    stopMeter(job)
    job.stream?.getTracks().forEach(track=>track.stop())
    job.stream=null
  }
  async function startLiveMeter(job){
    if(job.meterDisabled||job.meterRequested||!Audio||!browser.navigator?.mediaDevices?.getUserMedia||!browser.requestAnimationFrame)return
    job.meterRequested=true
    try{
      const stream=await browser.navigator.mediaDevices.getUserMedia({audio:true})
      if(dictation!==job||job.stopping||job.meterDisabled){stream.getTracks().forEach(track=>track.stop());return}
      job.stream=stream
      startMeter(job)
    }catch{ /* Keep live dictation working if simultaneous input is unavailable. */ }
  }
  function retryWithoutMeter(job,message){
    if(!job.meterRequested||job.meterDisabled)return false
    const recognizer=job.recognition
    job.recognition=null
    browser.clearTimeout(job.startTimer)
    const current=normalizeUluDictation(job.parts.map(part=>part?.text).join(' ').trim())
    const segment=preserveDictationTail(job.lastDraft||'',current)
    if(segment)job.segments.push(segment)
    job.parts=[];job.lastDraft='';job.stopSnapshot=''
    stopLiveMeter(job)
    try{recognizer?.abort()}catch{}
    updateDraft(job)
    phase='starting';sync();announce(message)
    job.retryTimer=browser.setTimeout(()=>beginRecognition(job),180)
    return true
  }
  let preferRecording = canRecord
  const now=()=>browser.performance?.now?.()??Date.now()
  function reportTranscription(job,mode){
    const ended=now();onTranscription({mode,first:job.firstResultAt==null?null:job.firstResultAt-job.startedAt,final:job.stoppedAt==null?null:ended-job.stoppedAt})
  }
  // Safari rejects microphone access before permission when the audio session is playback-only.
  function captureSession(job){
    const session=browser.navigator?.audioSession
    if(!session)return
    try{job.audioSession=session;job.previousAudioType=session.type;session.type='play-and-record'}catch{}
  }
  function releaseSession(job){
    if(job.audioSession)try{job.audioSession.type=job.previousAudioType||'auto'}catch{}
    job.audioSession=null
  }

  function sync() {
    const active = Boolean(dictation || recorded)
    toolbar.dataset.listening = String(active)
    mic.disabled = (!Recognition && !canRecord) || (!active && busy) || phase === 'finishing' || phase === 'starting' && Boolean(recorded)
    mic.setAttribute('aria-pressed', String(active))
    micLabel.textContent = phase === 'finishing' && recorded ? 'Transcribing…' : active ? 'Done speaking' : 'Speak'
    locale.disabled = busy || phase !== 'idle'
    autoplay.disabled = false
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

  function updateDraft(job,override) {
    const live = override??normalizeUluDictation(job.parts.map(part => part?.text).join(' ').trim())
    question.value = [job.initial, ...job.segments, live].filter(Boolean).join(' ').slice(0, question.maxLength)
    question.dispatchEvent(new Event('input',{bubbles:true}))
    return live
  }

  function finishDictation(job, message, abort = false) {
    if (dictation !== job) return
    dictation = null
    browser.clearTimeout(job.startTimer)
    browser.clearTimeout(job.retryTimer)
    browser.clearTimeout(job.finishTimer)
    phase = 'idle'
    const current=normalizeUluDictation(job.parts.map(part=>part?.text).join(' ').trim())
    const captured=updateDraft(job,preserveDictationTail(job.stopSnapshot||job.lastDraft||'',current))
    stopLiveMeter(job)
    onSound(false)
    releaseSession(job)
    if (job.segments.length || captured) {spokenLocale=detectLocale([...job.segments,captured].join(' '),job.language);locale.value=spokenLocale;if(job.stopping)reportTranscription(job,'Live dictation')}
    if (abort && job.recognition) {
      try { job.recognition.abort() } catch { /* The browser may have already closed the session. */ }
    }
    sync()
    if (message) announce(message)
  }

  function cancelDictation() {
    if (dictation) finishDictation(dictation, '', true)
    if (recorded) cancelRecorded()
  }

  function discardRecording() {
    const job=dictation||recorded
    if(!job)return
    cancelDictation()
    question.value=job.original??job.initial
    spokenLocale=job.previousLocale||''
    question.dispatchEvent(new Event('input',{bubbles:true}))
    onSound(false)
    announce('Recording cancelled.')
  }

  function readyMessage(job) {
    return job.segments.length || job.parts.some(part => part?.text.trim())
      ? 'Voice question ready. Review it, then send.'
      : 'No speech captured.'
  }

  function beginRecognition(job) {
    if (dictation !== job) return
    let activeRecognition
    try { activeRecognition = new Recognition() } catch { recognitionFailed(job, 'Browser speech recognition could not start.'); return }
    job.recognition = activeRecognition
    job.parts = [];job.lastDraft='';job.stopSnapshot=''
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
      browser.clearTimeout(job.startTimer)
      phase = 'listening'
      announce('Listening · tap stop to finish.')
      sync()
      void startLiveMeter(job)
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
      const current=normalizeUluDictation(job.parts.map(part=>part?.text).join(' ').trim())
      job.lastDraft=job.stopping?preserveDictationTail(job.stopSnapshot||job.lastDraft,current):preserveDictationTail(job.lastDraft,current)
      if(job.lastDraft&&job.firstResultAt==null)job.firstResultAt=now()
      updateDraft(job,job.lastDraft)
      onSound(true)
    }
    activeRecognition.onerror = event => {
      if (!isCurrent() || job.stopping || event.error === 'no-speech') return
      if(retryWithoutMeter(job,'Resuming live dictation…'))return
      recognitionFailed(job, recognitionErrors[event.error] || 'The microphone stopped.', event.error === 'not-allowed' || event.error === 'audio-capture')
    }
    activeRecognition.onend = () => {
      if (!isCurrent()) return
      browser.clearTimeout(job.startTimer)
      const current = normalizeUluDictation(job.parts.map(part=>part?.text).join(' ').trim())
      const segment=preserveDictationTail(job.stopSnapshot||job.lastDraft||'',current)
      if(segment)job.segments.push(segment)
      job.parts = [];job.lastDraft='';job.stopSnapshot=''
      onSound(false)
      job.recognition = null
      updateDraft(job)
      if (job.stopping) {
        finishDictation(job, readyMessage(job))
        return
      }
      job.emptyRestarts = segment ? 0 : job.emptyRestarts + 1
      if (job.emptyRestarts > 1 && retryWithoutMeter(job,'Resuming live dictation…')){job.emptyRestarts=0;return}
      if (job.emptyRestarts > 2) {
        recognitionFailed(job, 'The browser microphone session ended.')
        return
      }
      phase = 'starting'
      announce('Resuming microphone…')
      sync()
      job.retryTimer = browser.setTimeout(() => beginRecognition(job), 180)
    }
    try {
      activeRecognition.start()
      job.startTimer = browser.setTimeout(() => { if (isCurrent() && phase === 'starting') recognitionFailed(job, 'The browser speech service did not start.') }, 8500)
    } catch {
      recognitionFailed(job, 'The microphone didn’t start.')
    }
  }

  function recognitionFailed(job, message, permissions = false) {
    if (canRecord && !permissions) { preferRecording = true; message += ' Tap Speak again to record with Qwen transcription.' }
    finishDictation(job, message, true)
  }

  function cancelRecorded() {
    const job=recorded
    if(!job)return
    recorded=null
    browser.clearTimeout(job.timer)
    job.controller.abort()
    stopMeter(job)
    if(job.recorder?.state==='recording')try{job.recorder.stop()}catch{}
    job.stream?.getTracks().forEach(track=>track.stop())
    releaseSession(job)
    phase='idle'
    sync()
  }

  async function beginRecorded() {
    if (recorded || busy) return
    stopSpeaking()
    const job={original:question.value,previousLocale:spokenLocale,initial:question.value.trimEnd(),language:locale.value,parts:[],controller:new AbortController(),startedAt:now()}
    recorded=job
    phase='starting'
    sync()
    announce('Allow microphone access. Your recording will be transcribed by Qwen.')
    captureSession(job)
    // Request input before creating a playback AudioContext or awaiting anything.
    // On iOS the initial permission call must be the simplest possible capture request.
    let stage='microphone access'
    try {
      let stream
      try{const permission=browser.navigator.mediaDevices.getUserMedia({audio:true});if(Audio)try{job.captureContext=new Audio();void job.captureContext.resume().catch(()=>{})}catch{};stream=await permission}
      catch(error){if(error.name!=='InvalidStateError'||recorded!==job)throw error;try{if(job.audioSession)job.audioSession.type='auto'}catch{};if(recorded!==job)return;stream=await browser.navigator.mediaDevices.getUserMedia({audio:true})}
      if(recorded!==job){stream.getTracks().forEach(track=>track.stop());return}
      job.stream=stream
      if(Audio&&!job.captureContext)try{job.captureContext=new Audio();void job.captureContext.resume().catch(()=>{})}catch{}
      stage='recorder startup'
      let recorder
      let pcm=false
      async function tryPCM(){
        const ctx=job.captureContext
        if(!ctx||!canPCM)return null
        try{
          if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise((_,reject)=>browser.setTimeout(()=>reject(new Error('Audio context did not resume')),1800))])
          if(recorded!==job||ctx.state!=='running')return null
          return openPcmRecorder(stream,ctx,{makeWave:pcmWav,onLevel:value=>{if(recorded===job&&phase==='listening')onLevel(value)}})
        }catch(error){console.warn('Ulu PCM startup:',error.name,error.message);return null}
      }
      if(isAppleMobile||!canMedia){recorder=await tryPCM();pcm=Boolean(recorder)}
      if(recorded!==job){recorder?.stop();return}
      if(!recorder){
        try{recorder=openRecorder(stream)}
        catch(error){recorder=await tryPCM();pcm=Boolean(recorder);if(!recorder)throw error}
      }
      if(recorded!==job){recorder?.stop();return}
      job.recorder=recorder
      const recordingSeconds=/^audio\/(webm|ogg)/.test(recorder.mimeType)?60:30
      recorder.ondataavailable=event=>{if(event.data.size)job.parts.push(event.data)}
      recorder.onerror=()=>{if(recorded===job){cancelRecorded();announce('Recording failed. Check your microphone and try Speak again.')}}
      recorder.onstop=async()=>{
        stopMeter(job)
        stream.getTracks().forEach(track=>track.stop())
        browser.clearTimeout(job.timer)
        if(recorded!==job)return
        job.stoppedAt??=now();phase='finishing';sync();announce('Transcribing with Qwen…')
        try {
          const actual=(job.parts.find(part=>part.type)?.type||recorder.mimeType||'').split(';')[0]
          let blob=new Blob(job.parts,{type:actual})
          if(!/^audio\/(webm|ogg|wav)$/.test(actual)&&blob.size>=500)blob=await convertToWav(blob,browser)
          if(blob.size<500)throw new Error('No speech captured. Try Speak again.')
          if(blob.size>1200000)throw new Error('Recording is too long. Try a shorter question.')
          const audio=await new Promise((resolve,reject)=>{const reader=new browser.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read the recording.'));reader.readAsDataURL(blob)})
          if(recorded!==job)return
          const response=await browser.fetch('/api/voice-transcribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio,locale:job.language}),signal:job.controller.signal})
          const payload=await response.json().catch(()=>({}))
          if(!response.ok)throw new Error(payload.error||'Qwen transcription failed. Try again or type your question.')
          if(recorded!==job)return
          const transcript=normalizeUluDictation((payload.text||'').trim())
          if(!transcript)throw new Error('No speech recognized. Try again.')
          question.value=[job.initial,transcript].filter(Boolean).join(' ').slice(0,question.maxLength)
    question.dispatchEvent(new Event('input',{bubbles:true}))
          spokenLocale=detectLocale(transcript,job.language);locale.value=spokenLocale
          job.firstResultAt=now();reportTranscription(job,'Qwen recording')
          cancelRecorded()
          announce('Voice question ready. Review it, then send.')
        }catch(error){if(recorded===job){cancelRecorded();if(Recognition)preferRecording=false;announce((error.message||'Transcription failed.')+(Recognition?' Tap Speak to try browser dictation.':''))}}
      }
      phase='listening';sync();if(!pcm)startMeter(job)
      announce('Recording · tap stop to transcribe (up to '+recordingSeconds+' seconds).')
      job.timer=browser.setTimeout(()=>{if(recorded===job&&recorder.state==='recording'){job.stoppedAt=now();phase='finishing';sync();recorder.stop()}},recordingSeconds*1000)
    } catch (error) {
      if(recorded!==job)return
      cancelRecorded()
      if(error.name==='NotAllowedError'||error.name==='SecurityError')announce('Microphone access denied. Allow microphone access in your browser’s site settings, then try again.')
      else if(error.name==='NotFoundError'||error.name==='NotReadableError')announce('No usable microphone. Check the selected input device and other apps using it.')
      else {console.warn('Ulu recorder startup failed:',stage,error.name,error.message);if(Recognition){preferRecording=false;toggleDictation();if(dictation)announce('Trying browser dictation.')}else announce('Could not start '+stage+' ('+(error.name||'unknown error')+'). Tap the microphone to retry.')}
    }
  }

  function toggleDictation() {
    if(recorded){if(phase==='listening'&&recorded.recorder?.state==='recording'){recorded.stoppedAt=now();phase='finishing';sync();onSound(false);recorded.recorder.stop()}return}
    if(!dictation && preferRecording){void beginRecorded();return}
    if (dictation) {
      const job = dictation
      if (job.stopping) return
      job.stopping = true
      job.stoppedAt=now()
      stopLiveMeter(job)
      job.stopSnapshot=job.lastDraft||normalizeUluDictation(job.parts.map(part=>part?.text).join(' ').trim())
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
    // Browser dictation is a one-session fallback; retry Qwen capture next time.
    preferRecording=canRecord
    stopSpeaking()
    const job = { original: question.value, previousLocale:spokenLocale, initial: question.value.trimEnd(), language: locale.value, segments: [], parts: [], emptyRestarts: 0, startedAt:now() }
    dictation = job
    captureSession(job)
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

  function speak(answer,timing) {
    if (!canSpeak) return
    stopSpeaking()
    cancelDictation()
    if (primer) {
      primer = null
      synth.cancel()
    }
    const language = detectLocale(answer,locale.value)
    const chunks = speechChunks(answer, language)
    if (!chunks.length) return
    timing?.setStatus('device voice')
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
      timing?.setStatus('device playback failed')
      announce('Playback didn’t start. Tap Play reply to try again.')
    }

    function next() {
      if (playback !== job) return
      if (job.index === chunks.length) {
        playback = null
        sync()
        timing?.mark('voice ended')
        announce('Playback finished.')
        return
      }
      const utterance = new browser.SpeechSynthesisUtterance(correctSpeechPronunciation(chunks[job.index++],language))
      utterance.lang = language
      utterance.rate = 1.05
      if (voice) utterance.voice = voice
      job.utterance = utterance
      utterance.onstart = () => {
        if (playback !== job) return
        browser.clearTimeout(job.startTimer)
        job.started = true
        timing?.mark('voice started')
        sync()
        announce('Reading Qwen’s reply…')
      }
      utterance.onend = () => {
        browser.clearTimeout(job.startTimer)
        next()
      }
      utterance.onerror = failed
      job.startTimer = browser.setTimeout(failed, 7000)
      try {
        synth.resume?.()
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
  if (!Recognition && !canRecord) announce('Dictation is unavailable in this browser. You can type your question.')
  if (!canSpeak) autoplay.title = 'Hosted speech playback only.'
  sync()
  return {
    canSpeak,
    get recording() { return phase !== 'idle' },
    get spokenLocale() { return spokenLocale },
    clearSpoken() { spokenLocale = '' },
    setBusy(value) { busy = value; sync() },
    prepareReply,
    discardRecording,
    finishRecording(){if(dictation||recorded)toggleDictation()},
    setLatest(answer) { latest = answer || ''; sync() },
    speak,
    speakReply(answer,timing) { if (autoplay.checked) speak(answer,timing) },
    stopSpeaking,
    close() {
      cancelDictation()
      spokenLocale = ''
      stopSpeaking()
      if (Recognition) announce('')
    }
  }
}

// Older Safari records AAC/MP4. Convert locally to the ASR model's supported WAV format.
export async function convertToWav(blob,browser) {
  const Audio=browser.AudioContext||browser.webkitAudioContext
  const Offline=browser.OfflineAudioContext||browser.webkitOfflineAudioContext
  const ctx=new Audio()
  let decoded
  try {decoded=await ctx.decodeAudioData(await blob.arrayBuffer())}
  finally {await ctx.close().catch(()=>{})}
  const rate=16000, frames=Math.min(Math.ceil(decoded.duration*rate),rate*35)
  if(frames<1)throw new Error('Empty recording.')
  const offline=new Offline(1,frames,rate),source=offline.createBufferSource()
  source.buffer=decoded;source.connect(offline.destination);source.start()
  const mono=(await offline.startRendering()).getChannelData(0)
  return pcmWav(mono,rate)
}
export function pcmWav(samples,rate=16000) {
  const buffer=new ArrayBuffer(44+samples.length*2),view=new DataView(buffer)
  const tag=(at,value)=>{for(let i=0;i<value.length;i++)view.setUint8(at+i,value.charCodeAt(i))}
  tag(0,'RIFF');view.setUint32(4,buffer.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ')
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true)
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true)
  view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,samples.length*2,true)
  for(let i=0;i<samples.length;i++){const s=Math.max(-1,Math.min(1,samples[i]));view.setInt16(44+i*2,s<0?s*32768:s*32767,true)}
  return new Blob([buffer],{type:'audio/wav'})
}
