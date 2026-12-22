import { z } from 'zod'
import {
  generate,
  modes,
  profiles,
  roundSchema,
  planSchema,
  evaluate,
  incidentFor,
} from '../../src/game'

export default async function handler(request: Request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 })
  const input = await request.json().catch(() => null)
  const requestData = z
    .discriminatedUnion('action', [
      z.object({ action: z.literal('scenario'), mode: modes }),
      z.object({
        action: z.literal('event'),
        round: roundSchema,
        plan: planSchema,
      }),
    ])
    .safeParse(input)
  if (!requestData.success) return new Response(null, { status: 400 })
  const body = requestData.data
  const mode = body.action === 'scenario' ? body.mode : body.round.mode
  if (body.action === 'event' && !evaluate(body.round, body.plan).valid)
    return new Response(null, { status: 400 })
  const event =
    body.action === 'event' ? incidentFor(body.round, body.plan) : null
  const key = process.env.GEMINI_API_KEY
  if (key) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
      const prompt = event
        ? 'Select one affected friend for this ' +
          event.type +
          ' incident from ' +
          JSON.stringify(event.names) +
          '. Return only JSON {"name":"chosen name"}.'
        : 'Create four fictional friends for ' +
          mode +
          '. Return only a JSON array of four objects with distinct first name (name, 2-16 ASCII letters), budget (integer RM15-60), buffer (integer 0-5) and diet (Any, Vegan, Vegetarian or Halal).'
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' +
          encodeURIComponent(model) +
          ':generateContent',
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': key,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              thinkingConfig: { thinkingBudget: 0 },
            },
          }),
          signal: AbortSignal.timeout(8000),
        },
      )
      if (response.ok) {
        const data = await response.json()
        const text = data.candidates[0].content.parts
          .map((p: { text: string }) => p.text)
          .join('')
        if (event) {
          const name = JSON.parse(text).name
          if (event.names.includes(name)) return Response.json({ name })
        } else
          return Response.json(generate(mode, profiles.parse(JSON.parse(text))))
      }
    } catch {
      /* Use the same verified local generator on provider failure. */
    }
  }
  return Response.json(event ? { name: event.names[0] } : generate(mode))
}
