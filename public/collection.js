import { references } from './references.js'
import { element } from './transcript.js'

export function sourceCredits(reference) {
  const credits = element('div', '', 'credit')
  const source = element('a', reference.author + ' · Wikimedia Commons')
  source.href = reference.source
  const license = element('a', 'CC BY-SA ' + reference.license)
  license.href = reference.licenseUrl
  credits.append(source, document.createTextNode(' / '), license)
  if (!reference.preserveFrame) credits.append(document.createTextNode(' · cropped preview'))
  return credits
}

export function referenceGallery(target, onSelect) {
  target.replaceChildren(...references.map(reference => {
    const card = element('article', '', 'specimen reference-card')
    const source = element('a', '', 'specimen-image' + (reference.preserveFrame ? ' framed' : ''))
    source.href = '/reference/' + reference.image
    const picture = element('img')
    picture.src = source.href
    picture.alt = reference.title + ' · ' + reference.method
    picture.loading = 'lazy'
    source.append(picture)
    const information = element('div', '', 'specimen-details')
    information.append(element('p', reference.method, 'meta'), element('h3', reference.title),
      element('p', reference.description, 'specimen-description'), sourceCredits(reference))
    if (onSelect) {
      const button = element('button', 'Add to dialogue')
      button.type = 'button'
      button.onclick = () => onSelect(reference)
      information.append(button)
    }
    card.append(source, information)
    return card
  }))
}
