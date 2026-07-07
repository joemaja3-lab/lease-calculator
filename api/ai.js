import Anthropic from '@anthropic-ai/sdk'

// The Anthropic key lives server-side only (ANTHROPIC_API_KEY, no VITE_ prefix)
// so it never ships in the browser bundle.
const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS_CAP = 8192

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed — use POST' })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error: 'ANTHROPIC_API_KEY is not configured on the server. Add it in Vercel → Settings → Environment Variables.',
    })
  }

  const { prompt, max_tokens: maxTokens } = req.body ?? {}
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Request body must include a non-empty "prompt" string' })
  }

  const client = new Anthropic()

  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: Math.min(Number.isInteger(maxTokens) && maxTokens > 0 ? maxTokens : 4096, MAX_TOKENS_CAP),
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('')

    return res.status(200).json({ text, model: message.model, usage: message.usage })
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ error: 'Rate limited by the AI provider — wait a moment and try again' })
    }
    if (error instanceof Anthropic.AuthenticationError) {
      return res.status(500).json({ error: 'The server AI key was rejected — check ANTHROPIC_API_KEY in Vercel' })
    }
    if (error instanceof Anthropic.APIError) {
      return res.status(502).json({ error: `AI provider error (${error.status}): ${error.message}` })
    }
    console.error('Unexpected /api/ai failure:', error)
    return res.status(500).json({ error: 'Extraction failed unexpectedly — try again' })
  }
}
