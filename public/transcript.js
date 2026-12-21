export function element(tag, value, className) {
  const item = document.createElement(tag)
  if (value) item.textContent = value
  if (className) item.className = className
  return item
}

export function renderTurn(turn) {
  const article = element('article')
  if (turn.model || turn.usedMaterials) {
    article.append(element('p', [turn.model, turn.usedMaterials && 'Field material supplied'].filter(Boolean).join(' · '), 'meta'))
  }
  const question=element('p','','transcript question')
  if(turn.images?.length){
    const attachments=element('span','','tr-message-images')
    for(const image of turn.images){
      const picture=element('img');picture.src=image.url;picture.alt=image.caption||'Attached image';picture.loading='lazy';picture.width=116;picture.height=116;picture.style.objectFit='contain';
      attachments.append(picture)
    }
    question.append(attachments)
  }
  if(turn.documentNames?.length){const list=element('span','','ulu-message-documents');for(const name of turn.documentNames)list.append(element('span',name,'ulu-document-chip'));question.append(list)}
  question.append(document.createTextNode(turn.question))
  article.append(question)
  const details = element('details')
  const thinking = element('p', turn.thinking, 'transcript thinking')
  details.append(element('summary', 'Thinking'), thinking)
  details.hidden = !turn.thinking
  const answer = element('p', turn.answer, 'transcript')
  article.append(details, answer)
  if (turn.consulted?.length) {
    article.append(element('p', turn.consulted.map((title, index) => '[S' + (index + 1) + '] ' + title).join(' · '), 'meta consulted'))
  }
  return { article, details, thinking, answer }
}

export function renderEntry(entry) {
  const container = element('article')
  container.append(element('h2', entry.title), element('p', [entry.model, entry.source].filter(Boolean).join(' · '), 'meta'))
  if (entry.notes) container.append(element('p', entry.notes, 'field-text'))
  if (entry.images?.length) {
    const gallery = element('div', '', 'image-grid archive-images')
    for (const image of entry.images) {
      const figure = element('figure')
      const picture = element('img')
      picture.src = image.url
      picture.alt = image.caption || 'Study image'
      picture.loading = 'lazy'
      figure.append(picture)
      if (image.caption) figure.append(element('figcaption', image.caption))
      gallery.append(figure)
    }
    container.append(gallery)
  }
  for (const turn of entry.turns) container.append(renderTurn(turn).article)
  return container
}

export async function api(path, payload, { signal } = {}) {
  const response = await fetch('/api/' + path, payload === undefined ? {} : {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  const value = await response.json()
  if (!response.ok) throw new Error(value.error || 'Request failed.')
  return value
}
