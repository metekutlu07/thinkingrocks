import { api, element, renderEntry } from './transcript.js'

const archive = document.querySelector('#archive')
try {
  const entries = await api('archive')
  if (entries.length) archive.replaceChildren(...entries.map(renderEntry))
  else archive.append(element('p', 'No published entries yet.', 'meta'))
} catch {
  archive.append(element('p', 'The archive is temporarily unavailable.', 'meta'))
}
