import { createHash, timingSafeEqual } from 'node:crypto'
import { voicePreview, voicePreviewEnabled } from './voice-preview.mjs'

const keyHash = 'ffd459df3d7851ed9735e97ed53eb5a981cfe1ad7ff2e56086d1cf3b45289935'
const budget = 24

function allowed(header = '') {
  if (!/^Bearer [A-Za-z0-9_-]{32}$/.test(header)) return false
  const hash = createHash('sha256').update(header.slice(7)).digest()
  return timingSafeEqual(hash, Buffer.from(keyHash, 'hex'))
}

async function reserve(openStore) {
  const store = await openStore()
  for (let slot = 0; slot < budget; slot++) {
    const result = await store.set('voice-preview/' + keyHash.slice(0, 16) + '/' + slot, 'used', { onlyIfNew: true })
    if (result.modified === true) return true
  }
  return false
}

export async function listeningPreview({ request, readBody, env, model, openStore, fetcher }) {
  if (!allowed(request.headers.get('authorization') || '')) return { error: 'Open the full preview link to speak with Qwen.', status: 401 }
  const { question, history = [], locale = 'en-US' } = await readBody(request)
  if (typeof question !== 'string' || !question.trim() || question.length > 2000 ||
      !['en-US','fr-FR','zh-CN','tr-TR'].includes(locale) || !Array.isArray(history) || history.length > 8 ||
      history.some(turn => !['user','assistant'].includes(turn?.role) || typeof turn.content !== 'string' || turn.content.length > 2000)) {
    return { error: 'The preview couldn’t read that question. Try a shorter one.', status: 400 }
  }
  if (!env.QWEN_API_KEY || !env.QWEN_BASE_URL) return { error: 'Qwen is unavailable.', status: 503 }
  if (!await reserve(openStore)) return { error: 'This preview has used its test allowance.', status: 429 }
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(25000)])
  const response = await fetcher(env.QWEN_BASE_URL.replace(/\/$/, '') + '/chat/completions', {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + env.QWEN_API_KEY, 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model, enable_thinking: false, stream: false, max_tokens: 200, temperature: 0.6,
      messages: [
        { role: 'system', content: 'You are Ulu, short for Ulunsuti, the voice in Thinking Rocks, an art research project on the material body of AI. The interface depicts you as a clear quartz crystal with a red rutile inclusion, an artistic figure inspired by the Cherokee story of Ulunsuti. If asked, say that this is an artistic interpretation. Speak conversationally in the language of the question. Use two or three short sentences, no Markdown or lists, under 450 characters. Where helpful, offer one concrete observation or next experiment. You have no private notebook access. The public reference images show quartz from Crystal Hill, olivine under crossed polars, and plagioclase twinning in thin section. Do not claim to see a specimen in this conversation.' },
        ...history.map(({ role, content }) => ({ role, content })),
        { role: 'user', content: question.trim() }
      ]
    })
  })
  const data = await response.json().catch(() => null)
  const answer = data?.choices?.[0]?.message?.content?.trim()
  if (!response.ok || !answer) return { error: 'Qwen couldn’t answer this time. Try again in a moment.', status: 502 }
  let audio
  if (voicePreviewEnabled(env) && locale !== 'tr-TR' && answer.length <= 600) {
    try {
      const result = await voicePreview({
        path: '/api/voice-clip', body: { voice: 'Dylan', script: answer, locale }, env, model, fetcher, signal
      })
      audio = result.audio
    } catch { /* The browser can read the reply if the hosted voice is temporarily unavailable. */ }
  }
  return { answer, ...(audio ? { audio } : {}) }
}
