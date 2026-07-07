import { getAuthToken } from './auth'

const PROMPT_VERSION = 'v2'

// Field labels for display
export const FIELD_LABELS = {
  building_name: 'Building Name',
  street_address: 'Street Address',
  suburb: 'Suburb',
  precinct: 'Precinct / Market',
  floor_level: 'Floor / Level',
  area_sqm: 'Area (sqm NLA)',
  face_rent: 'Face Rent ($/sqm/pa net)',
  incentive: 'Incentive',
  effective_rent: 'Effective Rent ($/sqm/pa net)',
  lease_term: 'Lease Term',
  car_parking: 'Car Parking',
  availability_date: 'Availability Date',
  fitout_condition: 'Fitout Condition',
  end_of_trip: 'End of Trip Facilities',
  nabers_rating: 'NABERS Rating',
  building_grade: 'Building Grade',
  agent_name: 'Agent Name',
  agent_contact: 'Agent Contact',
  source_url: 'Source / URL',
}

export const FIELD_KEYS = Object.keys(FIELD_LABELS)

async function loadPrompt() {
  const response = await fetch('/prompts/listing-extraction-v2.txt')
  if (!response.ok) throw new Error('Could not load extraction prompt')
  return response.text()
}

export async function extractListing(inputText) {
  const prompt = await loadPrompt()
  const fullPrompt = `${prompt}\n\n---\n\nLISTING INPUT:\n\n${inputText}`

  // Calls the server-side proxy (api/ai.js) — the Anthropic key and the
  // model string live there, never in the browser bundle.
  const headers = { 'Content-Type': 'application/json' }
  const token = await getAuthToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch('/api/ai', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      max_tokens: 4000,
      messages: [{ role: 'user', content: fullPrompt }],
    }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    const message = typeof err.error === 'string' ? err.error : err.error?.message
    throw new Error(message || 'Extraction API call failed')
  }

  const data = await response.json()
  const raw = data.content[0].text.trim()

  // Strip any accidental markdown fences
  const clean = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim()

  let parsed
  try {
    parsed = JSON.parse(clean)
  } catch {
    throw new Error('AI returned unexpected format — try again or simplify input')
  }

  return parsed
}

export function listingToRows(listing) {
  return FIELD_KEYS.map(key => ({
    key,
    label: FIELD_LABELS[key],
    value: listing[key] || '',
    confidence: listing.confidence?.[key] || 'High',
    edited: false,
  }))
}
