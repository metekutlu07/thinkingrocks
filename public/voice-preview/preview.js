import { silentWave } from '../narration-audio.js'
import { references } from '../references.js'
import { createVoiceControls } from '../voice.js'

const get = id => document.getElementById(id)
const room = get('room')
const button = get('main-button')
const question = get('question-proxy')
const mic = get('mic-proxy')
const audio = get('audio')
const key = location.hash.slice(1)
const hasLink = /^[\w-]{32}$/.test(key)
const history = []
const hint = get('state')
const heard = get('heard')
const reply = get('reply')
const form = get('typing')
const typeButton = get('type-button')

let phase = 'idle'
let pendingSend = false
let soundUntil = 0
let latest = ''
let clip = ''
let primed = false
let usingBrowserVoice = false

function show(next, message) {
  phase = next
  room.dataset.phase = next
  const label = { idle: 'Speak', listening: 'Send', finishing: 'Transcribing', thinking: 'Waiting', speaking: 'Stop', ready: 'Play reply' }[next]
  get('action-label').textContent = label
  button.setAttribute('aria-label', label)
  button.disabled = !hasLink || ['finishing', 'thinking'].includes(next) ||
    (next === 'idle' && mic.disabled)
  hint.textContent = message
}

const voice = createVoiceControls({
  mic, play: get('play-proxy'), stop: get('stop-proxy'), autoplay: get('autoplay-proxy'),
  locale: get('locale-proxy'), question, send: get('send-proxy'), toolbar: room,
  onSound(active) { soundUntil = active ? performance.now() + 450 : 0 },
  onState({ phase: micPhase }) {
    if (micPhase === 'idle' && pendingSend) {
      pendingSend = false
      queueMicrotask(() => {
        if (question.value.trim()) ask(question.value)
        else show('idle', 'Try speaking again')
      })
    }
  },
  announce(message) {
    if (usingBrowserVoice) {
      if (message.startsWith('Reading')) show('speaking', 'Speaking · device voice')
      if (message === 'Playback finished.') show('idle', 'Ready to listen')
      if (message.startsWith('Playback didn’t')) show('ready', 'Tap to hear the reply')
      return
    }
    if (pendingSend || phase === 'finishing' || phase !== 'listening') return
    if (message.startsWith('Listening')) show('listening', 'Listening')
    if (message.startsWith('Resuming')) show('listening', 'Resuming microphone')
    if (/stopped|paused|denied|unavailable|didn’t start|could not|couldn’t/i.test(message)) {
      typeButton.hidden = false
      show('idle', message)
    }
  }
})

function setImage(text) {
  const matchers = [/\bolivine\b/i, /\b(feldspar|plagioclase|twinning)\b/i, /\b(quartz|silica|silicon)\b/i]
  const index = matchers.findIndex(pattern => pattern.test(text))
  if (index < 0) return
  const { image, title, source, author, licenseUrl, license } = references[index]
  get('image').src = '/reference/' + image
  get('image-credit').href = source
  get('image-credit').textContent = title + ' · ' + author
  get('image-license').href = licenseUrl
  get('image-license').textContent = 'CC BY-SA ' + license
}

function primeAudio() {
  voice.prepareReply()
  if (primed || clip) return
  // Initialize the same media element within the Send gesture for iOS.
  const url = URL.createObjectURL(silentWave())
  audio.src = url
  primed = true
  audio.play().catch(() => { primed = false }).finally(() => URL.revokeObjectURL(url))
}

function speak() {
  if (clip) {
    usingBrowserVoice = false
    show('ready', 'Starting audio')
    audio.play().catch(() => show('ready', 'Tap to hear the reply'))
    return
  }
  if (!voice.canSpeak) {
    show('idle', 'Audio is unavailable in this browser')
    return
  }
  usingBrowserVoice = true
  show('ready', 'Starting audio')
  voice.speak(latest)
}

audio.addEventListener('playing', () => { if (clip) show('speaking', 'Speaking') })
audio.addEventListener('ended', () => {
  if (!clip) return
  audio.currentTime = 0
  show('idle', 'Ready to listen')
})
audio.addEventListener('error', () => {
  if (!clip) return
  URL.revokeObjectURL(clip)
  clip = ''
  speak()
})

async function ask(draft) {
  const prompt = draft.trim()
  if (!prompt || !hasLink) return
  audio.pause()
  if (clip) URL.revokeObjectURL(clip)
  clip = ''
  usingBrowserVoice = false
  question.value = ''
  heard.hidden = false
  heard.textContent = prompt
  reply.textContent = ''
  form.hidden = true
  show('thinking', 'Qwen is responding')
  setImage(prompt)
  try {
    const response = await fetch('/api/listening-preview', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: prompt, history: history.slice(-8) })
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error)
    latest = result.answer
    history.push({ role: 'user', content: prompt }, { role: 'assistant', content: latest })
    if (history.length > 8) history.splice(0, 2)
    reply.textContent = latest
    if (result.audio) {
      const bytes = Uint8Array.from(atob(result.audio), character => character.charCodeAt(0))
      clip = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
      audio.src = clip
    }
    speak()
  } catch (error) {
    question.value = prompt
    show('idle', error instanceof SyntaxError ? 'The preview couldn’t connect. Try again.' : error.message)
  }
}

button.addEventListener('click', () => {
  if (phase === 'speaking') {
    audio.pause()
    if (clip) audio.currentTime = 0
    voice.stopSpeaking()
    usingBrowserVoice = false
    show('idle', 'Ready to listen')
  } else if (phase === 'ready') {
    speak()
  } else if (phase === 'listening') {
    pendingSend = true
    show('finishing', 'Transcribing')
    mic.click()
    primeAudio()
  } else if (phase === 'idle') {
    usingBrowserVoice = false
    form.hidden = true
    show('listening', 'Opening microphone')
    mic.click()
  }
})
typeButton.addEventListener('click', () => {
  form.hidden = !form.hidden
  if (!form.hidden) {
    get('typed').value = question.value
    get('typed').focus()
  }
})
form.addEventListener('submit', event => {
  event.preventDefault()
  if (phase !== 'idle') return
  primeAudio()
  ask(get('typed').value)
})

const canvas = get('wave')
const context = canvas.getContext('2d')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let width = 0
let height = 0
let level = 0

function render(now) {
  const ratio = Math.min(devicePixelRatio, 2)
  context.clearRect(0, 0, width, height)
  const active = phase === 'listening' && now < soundUntil
  const target = active || phase === 'speaking' ? .92 : phase === 'thinking' ? .47 : .13
  level += (target - level) * .12
  const t = reducedMotion.matches ? 0 : now / 1000
  context.fillStyle = phase === 'speaking' ? '#ceebeb' : '#c9b0ff'
  context.shadowColor = context.fillStyle
  context.shadowBlur = 12 * ratio * level
  const count = 47
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * width / count
    const envelope = Math.sin(Math.PI * (i + .5) / count) ** .75
    const motion = .24 + .76 * Math.abs(Math.sin(i * .39 - t * 7) * Math.cos(i * .19 + t * 10))
    const bar = height * level * envelope * motion + 2 * ratio
    const barWidth = Math.max(1.5 * ratio, width / 180)
    context.globalAlpha = .45 + envelope * .5
    context.fillRect(x - barWidth / 2, (height - bar) / 2, barWidth, bar)
  }
  requestAnimationFrame(render)
}

if (context) {
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2)
    width = canvas.width = Math.round(canvas.clientWidth * ratio)
    height = canvas.height = Math.round(canvas.clientHeight * ratio)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  requestAnimationFrame(render)
}

typeButton.hidden = !hasLink || !mic.disabled
show('idle', !hasLink ? 'Open the full preview link to speak' :
  mic.disabled ? 'Microphone unavailable in this browser' : 'Ready to listen')
