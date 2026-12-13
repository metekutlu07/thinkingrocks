export function element(tag, value, className) {
  const item = document.createElement(tag)
  if (value) item.textContent = value
  if (className) item.className = className
  return item
}

export function renderTurn(turn) {
  const article = element('article')
  article.append(element('p', turn.question, 'transcript'))
  const details = element('details')
  const thinking = element('p', turn.thinking, 'transcript thinking')
  details.append(element('summary', 'Thinking'), thinking)
  details.hidden = !turn.thinking
  const answer = element('p', turn.answer, 'transcript')
  article.append(details, answer)
  return { article, details, thinking, answer }
}

export function renderEntry(entry) {
  const container = element('article')
  container.append(element('h2', entry.title), element('p', entry.model + ' · ' + entry.source, 'meta'))
  for (const turn of entry.turns) container.append(renderTurn(turn).article)
  return container
}

export async function api(path, payload) {
  const response = await fetch('/api/' + path, payload === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  const value = await response.json()
  if (!response.ok) throw new Error(value.error || 'Request failed.')
  return value
}
