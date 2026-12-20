import { api, element } from './transcript.js'
import { spokenText } from './voice.js?v=voicefix9'
import { playOrderedAudio } from './narration-progressive.js?v=2'
import { pcmPart, fetchPcmPart, playPcmParts } from './narration-stream.js?v=1'
import { combineWaves, silentWave, splitPassage, readWave } from './narration-audio.js?v=stream1'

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
  let progressive = null
  let audioContext = null
  function unlockAudio(){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    try{if(!audioContext||audioContext.state==='closed')audioContext=new Audio();audioContext.resume().catch(()=>{})}catch{}
  }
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
    if (running) {
      const current=running
      running=null
      current.abort()
      if(progressive?.stream && audioContext?.state==='suspended')audioContext.resume().catch(()=>{})
      busy=false
      if(progressive?.controller===current){
        progressive=null
        spokenClip=''
        spoken.hidden=true
        spoken.removeAttribute('src')
      }
      controls()
      onReplySettled()
    }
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
      spoken.playbackRate=1; spoken.preservesPitch=true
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

  async function fetchStreamingWave(script,options,signal,timing,part){
    try{
      let wave
      try{wave=await fetchPcmPart(script,options,signal,timing,part)}
      catch(error){
        if(signal.aborted||part.hasAudio)throw error
        timing?.setStatus('WAV fallback')
        wave=await fetchWave(script,options,signal,timing)
        const {format,data}=readWave(wave),v=new DataView(format.buffer,format.byteOffset,format.byteLength)
        if(v.getUint16(0,true)!==1||v.getUint16(2,true)!==1||v.getUint32(4,true)!==24000||v.getUint16(14,true)!==16)throw new Error('Unsupported fallback audio format.')
        part.push(data)
        wave=part.wave()
      }
      part.finish();return wave
    }catch(error){part.finish(error);throw error}
  }

  function prefetchReply(partial,locale,timing){
    if(!allowAutoReply() || !enabled || busy || prefetch || !spokenLanguages.has(locale) || partial.length<60 || !/[.!?。！？]/.test(partial))return
    const text=spokenText(partial)
    const sentences=typeof Intl.Segmenter==='function'
      ? Array.from(new Intl.Segmenter(locale,{granularity:'sentence'}).segment(text),item=>item.segment.trim())
      : text.match(/[^.!?。！？]+[.!?。！？]*|[.!?。！？]+/gu)||[]
    // At least the next sentence must have started. Never guess at unfinished wording.
    if(sentences.length<2)return
    const prefix=sentences[0]
    if(prefix.length<12 || prefix.length>540 || !/[.!?。！？]["'”’）)]*$/.test(prefix))return
    const options={voice:voice.value,locale}
    const controller=new AbortController()
    const part=audioContext&&audioContext.state!=='closed'?pcmPart():null
    const promise=(part?fetchStreamingWave(prefix,options,controller.signal,timing,part):fetchWave(prefix,options,controller.signal,timing)).then(wave=>({wave}),error=>({error}))
    prefetch={prefix,options,controller,promise,part}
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
    let passages = splitPassage(early?passage.slice(early.prefix.length).trim():passage, options.locale)
    // If prefetch wasn't possible, send a short first complete sentence separately.
    if(isSpokenReply&&!early&&passage.length>180){
      const sentences=typeof Intl.Segmenter==='function'
        ? Array.from(new Intl.Segmenter(options.locale,{granularity:'sentence'}).segment(passage),item=>item.segment.trim())
        : passage.match(/[^.!?。！？]+[.!?。！？]*/gu)||[]
      if(sentences.length>1&&sentences[0].length<=240){
        const prefix=sentences[0].trim()
        passages=[prefix,...splitPassage(passage.slice(prefix.length).trim(),options.locale)]
      }
    }
    try {
      const offset=early?1:0
      const waves=new Array(passages.length+offset)
      const streaming=isSpokenReply&&Boolean(audioContext&&audioContext.state!=='closed')&&(!early||Boolean(early.part))
      const streamParts=streaming?Array.from({length:waves.length},(_,i)=>i===0&&early?early.part:pcmPart()):null
      if(streaming)timing?.setStatus('PCM streaming')
      const pending=Array.from({length:waves.length},()=>{
        let resolve
        const promise=new Promise(done=>{resolve=done})
        return {promise,resolve}
      })
      let cursor=0
      const settle=(index,result)=>{if(result.wave){waves[index]=result.wave;if(index===0&&!streaming)timing?.mark('ordered audio')}pending[index].resolve(result)}
      note.textContent='Preparing '+name+'’s reply…'
      async function worker(){
        while(cursor<passages.length && !controller.signal.aborted){
          const index=cursor++
          try{settle(index+offset,{wave:await (streaming?fetchStreamingWave(passages[index],options,controller.signal,timing,streamParts[index+offset]):fetchWave(passages[index],options,controller.signal,timing))})}
          catch(error){settle(index+offset,{error});throw error}
        }
      }
      const jobs=Array.from({length:Math.min(early?2:3,passages.length)},()=>worker())
      if(early)jobs.push(early.promise.then(async result=>{
        try{settle(0,{wave:result.wave||(!streaming?await fetchWave(early.prefix,options,controller.signal,timing):(()=>{throw result.error})())})}
        catch(error){settle(0,{error});throw error}
      }))
      // Observe all worker failures immediately and unblock every waiting segment on cancellation.
      const all=Promise.all(jobs).then(()=>({ok:true}),error=>({error}))
      const release=()=>{for(const entry of pending)entry.resolve({error:new Error('Audio canceled')})}
      controller.signal.addEventListener('abort',release,{once:true})
      let playback=null
      if(streaming){
        progressive={controller,timing,stream:true,paused:false}
        spokenClip='stream';spoken.hidden=true;spoken.pause()
        playback=playPcmParts({context:audioContext,parts:streamParts,signal:controller.signal,
          onFirstPlayable:()=>timing?.mark('ordered audio'),
          onFirstPlaying:()=>{if(progressive?.controller===controller)progressive.started=true;timing?.mark('voice started');note.textContent='Playing '+name+'.';onReplySettled()},
          onFinished:()=>{timing?.mark('voice ended');note.textContent=''}
        }).then(played=>({played}),error=>({error}))
      }else if(isSpokenReply){
        progressive={controller,timing}
        spokenClip='progressive'
        spoken.hidden=false
        spoken.defaultPlaybackRate=1;spoken.playbackRate=1;spoken.preservesPitch=true; if('webkitPreservesPitch' in spoken)spoken.webkitPreservesPitch=true
        playback=playOrderedAudio({
          player:spoken,parts:pending.map(entry=>entry.promise),signal:controller.signal,
          makeUrl:wave=>URL.createObjectURL(combineWaves([wave])),
          onFirstPlaying:()=>{if(progressive?.controller===controller)progressive.started=true;timing?.mark('voice started');note.textContent='Playing '+name+'.'},
          onGap:()=>{note.textContent='Playing '+name+'.'},
          onFinished:()=>{timing?.mark('voice ended');note.textContent=''},
          onBlocked:()=>{spoken.hidden=true;spoken.removeAttribute('src');timing?.setStatus('tap to play');note.textContent='Audio ready soon. Tap Read reply aloud.'}
        }).then(played=>({played}),error=>({error}))
      }
      const result=await all
      if(result.error)throw result.error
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
      if(playback){
        const result=await playback
        if(result.error)throw result.error
        if(controller.signal.aborted)return
        // The next tap replays the complete cached reply, never just the final segment.
        progressive=null
        spokenClip=''
        spoken.hidden=true
        spoken.removeAttribute('src')
        if(result.played===false)note.textContent='Tap Read reply aloud to listen.'
      }else await playClip(clip, name, false)
    } catch (error) {
      const wasAborted=controller.signal.aborted
      if(!wasAborted)controller.abort()
      const partiallyPlayed=progressive?.controller===controller&&progressive.started
      const wasStreaming=progressive?.controller===controller&&progressive.stream
      if(progressive?.controller===controller){
        progressive=null;spokenClip='';spoken.hidden=true;spoken.removeAttribute('src')
      }
      if(running!==controller)return
      note.textContent = wasAborted ? 'Audio generation canceled.' : error.message
      if(wasAborted) timing?.setStatus('canceled')
      else if(isSpokenReply){timing?.setStatus('hosted audio failed');if(!partiallyPlayed&&!wasStreaming)onReplyFailed(passage,timing);else note.textContent='Ethan audio interrupted. Tap Read reply aloud to retry.'}
    } finally {
      if(running===controller){
        running=null
        busy=false
        controls()
        if(isSpokenReply) onReplySettled()
      }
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
      unlockAudio()
      if (!silenceUrl) silenceUrl = URL.createObjectURL(silentWave())
      spoken.hidden = true
      spokenClip = ''
      spokenStatus.textContent = ''
      if(!audioContext){spoken.src = silenceUrl;spoken.play().catch(() => {})}
      return selected
    },
    prefetchReply,
    cancelPrefetch,
    setLatest(answer) { latest = answer || ''; controls() },
    speakText(answer, selected, timing) {
      if (!selected || !enabled || !answer || busy || !spokenLanguages.has(selected)) return false
      unlockAudio()
      void generate(spokenText(answer), 'Full reply', selected,timing)
      return true
    },
    get generating(){ return busy },
    get progressiveActive(){return Boolean(progressive)},
    get streamActive(){return Boolean(progressive?.stream)},
    get streamPlaying(){return Boolean(progressive?.stream&&progressive.started&&!progressive.paused)},
    toggleStream(){if(!progressive?.stream)return;progressive.paused=!progressive.paused;const action=progressive.paused?audioContext.suspend():audioContext.resume();action.catch(()=>{});onReplySettled()},
    get canResume(){return Boolean(progressive?.stream&&progressive.paused)||Boolean(progressive&&!spoken.hidden&&spoken.getAttribute('src')&&!spoken.ended&&spoken.paused)},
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
