export async function streamReply(response, onDelta) {
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.error || 'Qwen request failed. Please try again.')
  }

  let pending = ''
  let done = false
  let finished = false
  function consume(text, flush = false) {
    pending += text
    const lines = pending.split('\n')
    pending = flush ? '' : lines.pop()
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const value = line.slice(5).trim()
      if (value === '[DONE]') {
        done = true
        break
      }
      if (!value) continue
      let event
      try {
        event = JSON.parse(value)
      } catch {
        throw new Error('Qwen returned an unreadable reply. Please try again.')
      }
      if (event.error) throw new Error('Qwen interrupted the reply.')
      const choice = event.choices?.[0]
      if (choice?.delta) onDelta(choice.delta)
      if (choice?.finish_reason) finished = true
    }
  }

  if (typeof response.body?.getReader !== 'function') {
    consume(await response.text(), true)
  } else {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    try {
      while (!done) {
        const chunk = await reader.read()
        if (chunk.done) {
          consume(decoder.decode(), true)
          break
        }
        consume(decoder.decode(chunk.value, { stream: true }))
      }
    } finally {
      reader.releaseLock()
    }
  }

  if (!done && !finished) throw new Error('The reply stream ended early. Retry the question.')
}
