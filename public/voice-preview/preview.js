import { silentWave, waveEnvelope } from '../narration-audio.js'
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
let envelope = []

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

function findReference(text) {
  const matchers = [/\bolivine\b/i, /\b(feldspar|plagioclase|twinning)\b/i, /\b(quartz|silica|silicon)\b/i]
  return references[matchers.findIndex(pattern => pattern.test(text))]
}

const crystal = document.querySelector('.crystal')
const reflection = get('reflection')
let recallTimer

function renderReference(reference) {
  const specimen = get('specimen')
  clearTimeout(recallTimer)
  crystal.removeAttribute('data-recalling')
  reflection.hidden = true
  specimen.hidden = true
  if (!reference) return
  const { image, title, source, author, licenseUrl, license, method } = reference
  const src = '/reference/' + image
  get('specimen-image').src = src
  get('specimen-image').alt = title + ' · ' + method
  get('specimen-link').href = src
  get('specimen-title').textContent = title
  get('specimen-method').textContent = method
  get('image-credit').href = source
  get('image-credit').textContent = author
  get('image-license').href = licenseUrl
  get('image-license').textContent = 'CC BY-SA ' + license

  reflection.src = src
  reflection.hidden = false
  crystal.setAttribute('data-recalling', '')
  const revealCard = () => { specimen.hidden = false }
  if (reducedMotion.matches) revealCard()
  else recallTimer = setTimeout(revealCard, 740)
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
  envelope = []
  usingBrowserVoice = false
  question.value = ''
  heard.hidden = false
  heard.textContent = prompt
  reply.textContent = ''
  form.hidden = true
  show('thinking', 'Ulu is thinking')
  renderReference()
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
    renderReference(findReference(prompt) ?? findReference(latest))
    if (result.audio) {
      const bytes = Uint8Array.from(atob(result.audio), character => character.charCodeAt(0))
      envelope = waveEnvelope(bytes)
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

const canvas = get('filament')
const context = canvas.getContext('2d')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
// Coordinates traced over the natural inclusion in the square specimen portrait.
const points = [[193, 391], [213, 337], [240, 264], [257, 243], [336, 97]]
const segments = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
const length = segments.reduce((sum, segment) => sum + segment, 0)
let level = 0

function pointOnFilament(position) {
  let distance = Math.min(1, Math.max(0, position)) * length
  for (const [i, segment] of segments.entries()) {
    if (distance <= segment) {
      const t = distance / segment
      return points[i].map((coord, axis) => coord + (points[i + 1][axis] - coord) * t)
    }
    distance -= segment
  }
  return points.at(-1)
}

function render(now) {
  const scale = canvas.width / 512
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, 512, 512)
  const speaking = phase === 'speaking'
  const time = clip ? audio.currentTime : now / 1000
  const voiced = envelope.length ? envelope[Math.floor(time * 40)] ?? 0 : .36
  const target = speaking ? .23 + voiced * .77
    : phase === 'thinking' || phase === 'finishing' ? .42
    : phase === 'listening' && now < soundUntil ? .65
    : phase === 'listening' ? .14 : 0
  level += (target - level) * .17

  if (level > .012) {
    const position = speaking && !reducedMotion.matches ? .11 + (time / 3 % 1) * .79 : .43
    const [x, y] = pointOnFilament(position)
    const radius = 4 + level * 13
    const glow = context.createRadialGradient(x, y, 0, x, y, radius)
    glow.addColorStop(0, 'rgba(255,215,179,' + Math.min(level * 1.3, 1) + ')')
    glow.addColorStop(.24, 'rgba(255,103,63,' + level * .67 + ')')
    glow.addColorStop(1, 'rgba(255,46,22,0)')
    context.fillStyle = glow
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  requestAnimationFrame(render)
}

if (context) {
  const resize = () => {
    canvas.width = canvas.height = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)))
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  requestAnimationFrame(render)
}

typeButton.hidden = !hasLink || !mic.disabled
show('idle', !hasLink ? 'Open the full preview link to speak' :
  mic.disabled ? 'Microphone unavailable in this browser' : 'Ready to listen')
