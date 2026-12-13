import { api, element, renderEntry, renderTurn } from './transcript.js'

const get = id => document.getElementById(id)
const status = text => { get('status').textContent = text }
let turns = []
let model = ''
let enteredModel = ''

function activate(session) {
  enteredModel = session.model
  get('model').textContent = enteredModel
  get('login').hidden = true
  get('studio').hidden = false
  get('logout').hidden = false
}

async function refreshEntries() {
  const [entries, published] = await Promise.all([api('entries'), api('archive')])
  const publicEntries = new Map(published.map(entry => [entry.id, entry]))
  get('entries').replaceChildren()
  for (const entry of entries) {
    const current = publicEntries.get(entry.id)
    const container = renderEntry(entry)
    const state = element('p', current ? 'Published' : 'Draft', 'meta')
    const label = element('label', ' Include thinking text in public entry')
    const checkbox = element('input')
    checkbox.type = 'checkbox'
    checkbox.checked = Boolean(current?.turns.some(turn => turn.thinking))
    label.prepend(checkbox)
    const publish = element('button', current ? 'Update public entry' : 'Publish')
    const unpublish = element('button', 'Unpublish')
    unpublish.hidden = !current
    async function setPublished(value) {
      publish.disabled = unpublish.disabled = true
      try {
        await api('publication', { id: entry.id, publish: value, showThinking: checkbox.checked })
        await refreshEntries()
        status(value ? 'Entry published.' : 'Entry removed from public view.')
      } catch (error) {
        status(error.message)
      } finally {
        publish.disabled = unpublish.disabled = false
      }
    }
    publish.onclick = () => setPublished(true)
    unpublish.onclick = () => setPublished(false)
    container.append(state, label, publish, unpublish)
    get('entries').append(container)
  }
}

async function start() {
  try {
    activate(await api('session'))
    await refreshEntries()
  } catch (error) {
    if (get('studio').hidden) get('login').hidden = false
    else status(error.message)
  }
}

get('login').onsubmit = async event => {
  event.preventDefault()
  const button = event.currentTarget.querySelector('button')
  button.disabled = true
  try {
    activate(await api('login', { password: get('password').value }))
    get('password').value = ''
    status('')
    await refreshEntries()
  } catch (error) { status(error.message) }
  finally { button.disabled = false }
}

get('logout').onclick = async () => {
  try {
    await api('logout', {})
    location.reload()
  } catch (error) { status(error.message) }
}

async function streamReply(response, onDelta) {
  if (!response.ok) {
    const data = await response.json()
    throw new Error(data.error)
  }
  let pending = ''
  let done = false
  for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
    pending += chunk
    const lines = pending.split('\n')
    pending = lines.pop()
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const value = line.slice(5).trim()
      if (value === '[DONE]') { done = true; break }
      const event = JSON.parse(value)
      if (event.error) throw new Error('Qwen interrupted the reply.')
      if (event.choices?.[0]?.delta) onDelta(event.choices[0].delta)
    }
    if (done) break
  }
  if (!done) throw new Error('The reply stream ended early. Retry the question.')
}

get('reset').onclick = () => {
  if (!turns.length || confirm('Start a new conversation? Unsaved exchanges will be cleared.')) {
    turns = []
    get('conversation').replaceChildren()
    get('save').hidden = true
    get('title').value = ''
    get('question').value = ''
    status('')
  }
}

get('chat').onsubmit = async event => {
  event.preventDefault()
  if (turns.length === 8) { status('Save this conversation and start a new one to continue.'); return }
  const question = get('question').value.trim()
  if (!question) return
  const controls = [...get('chat').querySelectorAll('button, textarea'), get('save').querySelector('button')]
  controls.forEach(control => { control.disabled = true })
  const turn = { question, thinking: '', answer: '' }
  const row = renderTurn(turn)
  get('conversation').append(row.article)
  status('Waiting for Qwen…')
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, previous: turns })
    })
    let startedThinking = false
    await streamReply(response, delta => {
      if (delta.reasoning_content) {
        turn.thinking += delta.reasoning_content
        row.details.hidden = false
        if (!startedThinking) { row.details.open = true; startedThinking = true }
        row.thinking.textContent = turn.thinking
      }
      if (delta.content) {
        turn.answer += delta.content
        row.answer.textContent = turn.answer
      }
      status('')
    })
    if (!turn.answer.trim()) throw new Error('Qwen returned an empty answer. Try a shorter prompt.')
    model = response.headers.get('X-Qwen-Model') || enteredModel
    turns.push(turn)
    get('question').value = ''
    get('save').hidden = false
  } catch (error) {
    row.article.remove()
    status(error.message)
  } finally { controls.forEach(control => { control.disabled = false }) }
}

async function saveDraft(event, entry, resetForm = false) {
  event.preventDefault()
  const form = event.currentTarget
  const button = form.querySelector('button')
  button.disabled = true
  try {
    await api('entries', entry)
    if (resetForm) form.reset()
    status('Draft saved.')
    await refreshEntries()
  } catch (error) { status(error.message) }
  finally { button.disabled = false }
}

get('save').onsubmit = event => saveDraft(event, { title: get('title').value, model, turns })
get('import').onsubmit = event => saveDraft(event, {
  title: get('importTitle').value,
  model: get('importModel').value,
  source: 'Imported transcript',
  turns: [{ question: get('importQuestion').value, thinking: get('importThinking').value, answer: get('importAnswer').value }]
}, true)

await start()
