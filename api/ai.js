import Anthropic from '@anthropic-ai/sdk'

// Server-side Anthropic proxy. The API key never reaches the browser:
// the client POSTs { messages, system?, max_tokens? } and gets the raw
// Messages API response back. Model is pinned here, not client-supplied.
const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS_CAP = 8192

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY is not configured on the server' })
  }

  // Phase 2 (Clerk): once CLERK_SECRET_KEY is set in Vercel, every request
  // must carry a valid Clerk session token. Until then the endpoint is open
  // (acceptable for solo use, same basis as running without RLS).
  if (process.env.CLERK_SECRET_KEY) {
    try {
      const { verifyToken } = await import('@clerk/backend')
      const authHeader = req.headers.authorization || ''
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
      if (!token) throw new Error('missing token')
      await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY })
    } catch {
      return res.status(401).json({ error: 'Unauthorized — sign in required' })
    }
  }

  const { messages, system, max_tokens: maxTokens } = req.body || {}
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Request body must include a non-empty messages array' })
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: Math.min(Number(maxTokens) || 4000, MAX_TOKENS_CAP),
      ...(system ? { system } : {}),
      messages,
    })
    return res.status(200).json(response)
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      return res.status(err.status ?? 502).json({ error: err.message })
    }
    return res.status(500).json({ error: 'Extraction request failed — try again' })
  }
}
