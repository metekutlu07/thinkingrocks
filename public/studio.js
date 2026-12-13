import { api, element, renderTurn } from './transcript.js'

const get = id => document.getElementById(id)
const status = text => { get('status').textContent = text }
const chatStatus = text => { get('chat-status').textContent = text }
let model = ''
let publications = new Map()
let active = blankEntry()
let dirty = false
let busy = false

function blankEntry() {
  return { title: '', notes: '', images: [], turns: [], model: '', source: 'Studio notebook' }
}

function activate(session) {
  model = session.model
  get('model').textContent = model
  get('login').hidden = true
  get('studio').hidden = false
  get('logout').hidden = false
}

function updateControls() {
  const snapshot = publications.get(active.id)
  get('entry-state').textContent = dirty
    ? 'Unsaved changes'
    : snapshot ? 'Published copy' : active.id ? 'Private draft' : 'New entry'
  get('publish').textContent = snapshot ? 'Update public copy' : 'Publish saved entry'
  get('publish').disabled = dirty || busy
  get('unpublish').hidden = !snapshot
  get('publication').hidden = !active.id
  get('image-count').textContent = active.images.length + ' / 3'
  for (const id of ['save-button', 'reset', 'new-entry', 'logout', 'unpublish', 'image-files']) {
    get(id).disabled = busy || (id === 'image-files' && active.images.length >= 3)
  }
  for (const input of document.querySelectorAll('#chat button, #chat input, #chat textarea, #import button, #images input, #images button, #entries button')) {
    input.disabled = busy
  }
  get('title').readOnly = busy
  get('notes').readOnly = busy
}

function setBusy(value) {
  busy = value
  updateControls()
}

function change() {
  dirty = true
  updateControls()
}

function renderImages() {
  const figures = active.images.map((image, index) => {
    const figure = element('figure')
    const picture = element('img')
    picture.src = image.url
    picture.alt = image.caption || 'Study image ' + (index + 1)
    const caption = element('input')
    caption.type = 'text'
    caption.placeholder = 'Caption or specimen reference'
    caption.maxLength = 220
    caption.value = image.caption
    caption.setAttribute('aria-label', 'Caption for image ' + (index + 1))
    caption.oninput = () => {
      image.caption = caption.value
      picture.alt = image.caption || 'Study image ' + (index + 1)
      change()
    }
    const remove = element('button', 'Remove image')
    remove.type = 'button'
    remove.onclick = () => {
      active.images.splice(index, 1)
      renderImages()
      change()
    }
    figure.append(picture, caption, remove)
    return figure
  })
  get('images').replaceChildren(...figures)
}

function openEntry(entry) {
  active = { ...blankEntry(), ...entry }
  dirty = false
  get('title').value = active.title
  get('notes').value = active.notes
  get('question').value = ''
  get('use-material').checked = false
  get('publish-thinking').checked = Boolean(publications.get(active.id)?.hasThinking)
  get('conversation').replaceChildren(...active.turns.map(turn => renderTurn(turn).article))
  renderImages()
  for (const button of get('entries').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.id === active.id))
  }
  chatStatus('')
  updateControls()
}

async function refreshEntries() {
  const [entries, published] = await Promise.all([api('entries'), api('archive')])
  publications = new Map(published.map(entry => [entry.id, entry]))
  const buttons = entries.map(entry => {
    const button = element('button', '', 'entry-link')
    button.type = 'button'
    button.dataset.id = entry.id
    button.setAttribute('aria-pressed', String(entry.id === active.id))
    button.append(element('strong', entry.title), element('span', publications.has(entry.id) ? 'Published copy' : 'Draft', 'meta'))
    button.onclick = async () => {
      if (busy || entry.id === active.id || !canLeave()) return
      setBusy(true)
      try {
        openEntry(await api('entries?id=' + encodeURIComponent(entry.id)))
        status('')
      } catch (error) { status(error.message) }
      finally { setBusy(false) }
    }
    return button
  })
  get('entries').replaceChildren(...(buttons.length ? buttons : [element('p', 'No saved entries yet.', 'meta')]))
  updateControls()
}

function canLeave() {
  return !dirty || confirm('Leave this entry? Unsaved changes will be cleared.')
}

window.addEventListener('beforeunload', event => {
  if (!dirty) return
  event.preventDefault()
  event.returnValue = true
})

get('title').oninput = () => { active.title = get('title').value; change() }
get('notes').oninput = () => { active.notes = get('notes').value; change() }

get('new-entry').onclick = () => {
  if (!canLeave()) return
  openEntry(blankEntry())
  status('')
  get('title').focus()
}

async function studyImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20000000) {
    throw new Error('Choose a JPG, PNG or WebP under 20 MB.')
  }
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  try {
    let edge = 1600
    while (edge >= 400) {
      const ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      context.fillStyle = '#090909'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', 0.83)
      if (url.startsWith('data:image/jpeg;base64,') && url.length <= 380000) {
        return { url, caption: file.name.slice(0, 220) }
      }
      edge = Math.floor(edge * 0.76)
    }
    throw new Error('Could not make a study copy of this image.')
  } finally { bitmap.close() }
}

get('image-files').onchange = async event => {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length) return
  if (files.length > 3 - active.images.length) { status('Each entry holds up to three images.'); return }
  setBusy(true)
  try {
    for (const file of files) {
      active.images.push(await studyImage(file))
      change()
    }
    status('Study copies added. Save the draft to keep them.')
  } catch (error) { status(error.message || 'This image could not be opened.') }
  finally { renderImages(); setBusy(false) }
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
  if (!canLeave()) return
  try {
    await api('logout', {})
    dirty = false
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
  if (!done && pending.trim() !== 'data: [DONE]') throw new Error('The reply stream ended early. Retry the question.')
}

get('reset').onclick = () => {
  if (active.turns.length && !confirm('Clear the dialogue in this entry?')) return
  if (active.turns.length) change()
  active.turns = []
  active.model = ''
  get('conversation').replaceChildren()
  get('question').value = ''
  chatStatus('')
}

get('chat').onsubmit = async event => {
  event.preventDefault()
  if (busy) return
  if (active.turns.length >= 8) { chatStatus('This entry holds eight exchanges. Start a new entry to continue.'); return }
  const question = get('question').value.trim()
  if (!question) return
  const material = get('use-material').checked && (active.notes.trim() || active.images.length)
    ? { notes: active.notes, images: active.images } : undefined
  const turn = { question, thinking: '', answer: '', model, usedMaterials: Boolean(material) }
  const row = renderTurn(turn)
  setBusy(true)
  get('conversation').append(row.article)
  chatStatus('Waiting for Qwen…')
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, previous: active.turns, material })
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
      get('conversation').scrollTop = get('conversation').scrollHeight
    })
    if (!turn.answer.trim()) throw new Error('Qwen returned an empty answer. Try a shorter prompt.')
    turn.model = response.headers.get('X-Qwen-Model') || model
    if (!active.model) active.model = turn.model
    active.turns.push(turn)
    get('question').value = ''
    change()
    chatStatus('Reply complete.')
  } catch (error) {
    row.article.remove()
    chatStatus(error.message)
  } finally { setBusy(false) }
}

get('save').onsubmit = async event => {
  event.preventDefault()
  if (busy) return
  setBusy(true)
  try {
    const entry = await api('entries', active)
    active = { ...blankEntry(), ...entry }
    dirty = false
    await refreshEntries()
    status(publications.has(entry.id) ? 'Draft saved. The public copy is unchanged.' : 'Private draft saved.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

get('import').onsubmit = async event => {
  event.preventDefault()
  if (busy || !canLeave()) return
  const form = event.currentTarget
  setBusy(true)
  try {
    const entry = await api('entries', {
      title: get('importTitle').value, model: get('importModel').value, source: 'Imported transcript',
      turns: [{ question: get('importQuestion').value, thinking: get('importThinking').value, answer: get('importAnswer').value }]
    })
    form.reset()
    form.closest('details').open = false
    openEntry(entry)
    await refreshEntries()
    status('Transcript saved as a private draft.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

async function publish(value) {
  if (busy || !active.id || (value && dirty)) return
  if (value && !confirm('Share this saved entry, including its notes and images, on the public archive?')) return
  setBusy(true)
  try {
    await api('publication', { id: active.id, publish: value, showThinking: get('publish-thinking').checked })
    await refreshEntries()
    status(value ? 'Entry published.' : 'Entry removed from public view.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

get('publish').onclick = () => publish(true)
get('unpublish').onclick = () => publish(false)
await start()
