export function silentWave() {
  const size = 960
  const buffer = new ArrayBuffer(44 + size)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  const encoder = new TextEncoder()
  bytes.set(encoder.encode('RIFF'), 0)
  view.setUint32(4, size + 36, true)
  bytes.set(encoder.encode('WAVEfmt '), 8)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 8000, true)
  view.setUint32(28, 16000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  bytes.set(encoder.encode('data'), 36)
  view.setUint32(40, size, true)
  return new Blob([buffer], { type: 'audio/wav' })
}

export function splitPassage(passage, locale, limit = 540) {
  const clean = passage.replace(/\s+/gu, ' ').trim()
  if (!clean) return []
  if (clean.length <= limit) return [clean]
  const sentences = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(locale, { granularity: 'sentence' }).segment(clean), item => item.segment.trim())
    : clean.match(/[^.!?。！？]+[.!?。！？]*|[.!?。！？]+/gu) || [clean]
  const parts = []
  let current = ''
  for (let sentence of sentences) {
    if (!sentence) continue
    if (current && current.length + sentence.length + 1 <= limit) {
      current += ' ' + sentence
      continue
    }
    if (current) { parts.push(current); current = '' }
    while (sentence.length > limit) {
      let boundary = sentence.lastIndexOf(' ', limit)
      if (boundary < limit / 2) {
        boundary = limit
        const next = sentence.charCodeAt(boundary)
        if (next >= 0xDC00 && next <= 0xDFFF) boundary--
      }
      parts.push(sentence.slice(0, boundary).trim())
      sentence = sentence.slice(boundary).trimStart()
    }
    current = sentence
  }
  if (current) parts.push(current)
  return parts
}

function fourCC(view, offset) {
  return String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + offset, 4))
}

export function readWave(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.byteLength < 12 || fourCC(view, 0) !== 'RIFF' || fourCC(view, 8) !== 'WAVE') {
    throw new Error('The provider returned an unsupported audio format.')
  }
  let format
  let data
  for (let offset = 12; offset + 8 <= view.byteLength;) {
    const name = fourCC(view, offset)
    let length = view.getUint32(offset + 4, true)
    const start = offset + 8
    // Streaming encoders sometimes leave an unknown-length data chunk in the final download.
    // Recover only the actual received PCM frames, never read beyond the buffer.
    if (length > view.byteLength - start) {
      if (name !== 'data' || !format || format.length < 16) throw new Error('The provider returned an incomplete audio clip.')
      const spec = new DataView(format.buffer, format.byteOffset, format.byteLength)
      const stride = spec.getUint16(12, true)
      if (spec.getUint16(0,true) !== 1 || !stride) throw new Error('The provider returned an incomplete audio clip.')
      length = Math.floor((view.byteLength - start) / stride) * stride
    }
    if (name === 'fmt ') format = bytes.subarray(start, start + length)
    if (name === 'data') data = bytes.subarray(start, start + length)
    offset = start + length + (length % 2)
  }
  if (!format || format.length < 16 || !data?.length) throw new Error('The provider returned an unreadable audio clip.')
  return { format, data }
}

export function combineWaves(clips) {
  const waves = clips.map(readWave)
  // Normalize quiet TTS audio before playback, including on iOS.
  const pcm16 = waves.every(({format}) => {const v=new DataView(format.buffer,format.byteOffset,format.byteLength);return v.getUint16(0,true)===1 && v.getUint16(14,true)===16})
  if(pcm16){
    let peak=0;
    for(const {data} of waves){const v=new DataView(data.buffer,data.byteOffset,data.byteLength);for(let i=0;i+1<v.byteLength;i+=2)peak=Math.max(peak,Math.abs(v.getInt16(i,true)))}
    const gain=peak?Math.min(4,Math.max(1,30000/peak)):1;
    for(const wave of waves){const data=wave.data.slice();const v=new DataView(data.buffer);for(let i=0;i+1<v.byteLength;i+=2)v.setInt16(i,Math.round(v.getInt16(i,true)*gain),true);wave.data=data}
  }
  const { format } = waves[0]
  let length = 0
  for (const clip of waves) {
    if (clip.format.length !== format.length || clip.format.some((byte, index) => byte !== format[index])) {
      throw new Error('The voice provider returned incompatible audio segments.')
    }
    length += clip.data.length
  }
  const header = new Uint8Array(28 + format.length + (format.length % 2))
  const view = new DataView(header.buffer)
  const encoder = new TextEncoder()
  header.set(encoder.encode('RIFF'), 0)
  view.setUint32(4, header.length + length + (length % 2) - 8, true)
  header.set(encoder.encode('WAVEfmt '), 8)
  view.setUint32(16, format.length, true)
  header.set(format, 20)
  header.set(encoder.encode('data'), header.length - 8)
  view.setUint32(header.length - 4, length, true)
  return new Blob([header, ...waves.map(clip => clip.data), new Uint8Array(length % 2)], { type: 'audio/wav' })
}


// Downsample 16-bit PCM levels to 40 frames per second for voice animation.
export function waveEnvelope(bytes) {
  try {
    const { format, data } = readWave(bytes)
    const spec = new DataView(format.buffer, format.byteOffset, format.byteLength)
    const rate = spec.getUint32(4, true)
    const stride = spec.getUint16(12, true)
    if (spec.getUint16(0, true) !== 1 || spec.getUint16(14, true) !== 16 || stride < 2 || rate < 40) return []
    const samples = new DataView(data.buffer, data.byteOffset, data.byteLength)
    const frames = Math.floor(samples.byteLength / stride)
    const energy = []
    for (let bin = 0; Math.floor(bin * rate / 40) < frames; bin++) {
      const start = Math.floor(bin * rate / 40)
      const end = Math.min(frames, Math.floor((bin + 1) * rate / 40))
      let squares = 0
      for (let frame = start; frame < end; frame++) {
        const sample = samples.getInt16(frame * stride, true) / 32768
        squares += sample * sample
      }
      energy.push(Math.min(1, Math.sqrt(squares / (end - start)) * 4))
    }
    return energy
  } catch {
    return []
  }
}
