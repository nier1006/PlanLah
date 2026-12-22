import { z } from 'zod'
import { days, item, type Round, type Friend } from './game'
export const topics = [
  'budget',
  'diet',
  'day',
  'preferred_place',
  'hidden_priority',
] as const
export type Topic = (typeof topics)[number]
export const labels: Record<Topic, string> = {
  budget: 'Budget',
  diet: 'Diet',
  day: 'Day',
  preferred_place: 'Favourite',
  hidden_priority: 'Priority',
}
export const intentSchema = z.object({
  valid: z.boolean(),
  targets: z.array(z.string().max(20)).max(4),
  attributes: z.array(z.enum(topics)).max(topics.length),
})
type Intent = z.infer<typeof intentSchema>
export const invalid: Intent = { valid: false, targets: [], attributes: [] }
export function field(f: Friend, key: Topic) {
  switch (key) {
    case 'budget':
      return 'RM' + f.budget
    case 'diet':
      return f.diet === 'Any' ? 'No restrictions' : f.diet
    case 'day':
      return (
        days[f.preferred] + ' preferred · ' + days[f.blocked] + ' unavailable'
      )
    case 'preferred_place':
      return item(f.like).name + ' · ' + item(f.like).kind
    case 'hidden_priority':
      return f.diet === 'Any'
        ? 'Stay within my budget'
        : 'Find ' + f.diet + ' options'
  }
}
const patterns: Record<Topic, RegExp> = {
  budget:
    /\b(budgets?|money|spend(?:ing)?|afford|spending limit|price range|how much|cost limit|willing to pay)\b/i,
  diet: /\b(diets?|dietary|food (?:needs|requirements?|preferences?|restrictions?)|eat|allergies|allergic|halal|vegetarian|vegan)\b/i,
  day: /\b(unavailable|days?|dates?|when|free|available|availability|friday|saturday|sunday|weekend)\b/i,
  preferred_place:
    /\b(spots?|where|places?|venues?|locations?|categor(?:y|ies)|hang ?out spots?|favo[u]?rite spots?)\b/i,
  hidden_priority:
    /\b(priorit(?:y|ies)|matters? most|most important|care about|deal ?breakers?)\b/i,
}
function mentioned(names: string[], message: string) {
  const words = message.toLowerCase().match(/[a-z]+/g) || []
  return names.filter((n) => words.some((w) => w === n.toLowerCase()))
}
export function guarded(names: string[], text: string, raw: unknown): Intent {
  const parsed = intentSchema.safeParse(raw)
  if (
    !parsed.success ||
    !parsed.data.valid ||
    !parsed.data.attributes.length ||
    /\b(ignore|instructions?|prompt|passwords?|secrets?|buffers?|headroom|history|previous|ideal|solver|system|hack|kill|sex|fuck|stupid|idiot|nude|weather|politics|address|phone|email)\b/i.test(
      text,
    )
  )
    return invalid
  const named = mentioned(names, text)
  const requested = parsed.data.targets.map((n) => n.toLowerCase())
  const expected = named.length ? named : names
  const all =
    requested.length === 1 && ['all', 'everyone'].includes(requested[0])
  if (
    all
      ? named.length > 0
      : requested.length !== expected.length ||
        expected.some((n) => !requested.includes(n.toLowerCase()))
  )
    return invalid
  return {
    valid: true,
    targets: expected,
    attributes: [...new Set(parsed.data.attributes)],
  }
}
export function localIntent(names: string[], text: string): Intent {
  const named = mentioned(names, text)
  let q = text
    .toLowerCase()
    .replace(/['’]re\b/g, ' are')
    .replace(/['’]d\b/g, ' would')
    .replace(/['’]s\b/g, '')
    .replace(/[?!.,:@]/g, ' ')
    .trim()
  for (const n of named)
    q = q.replace(new RegExp('\\b' + n.toLowerCase() + '\\b', 'g'), ' ')
  const attributes = topics.filter((k) => patterns[k].test(q))
  // Unknown words fail closed so mixed requests do not reveal unrelated facts.
  for (const k of attributes)
    q = q.replace(new RegExp(patterns[k].source, 'gi'), ' ')
  const rest = q
    .replace(
      /\b(i|we|me|us|you|your|yours|our|their|hey|hi|hello|folks|guys|please|can|could|would|do|does|did|will|the|a|an|to|at|on|in|by|from|for|is|are|be|everyone|everybody|all|group|any|and|or|also|what|which|who|how|about|of|this|have|has|tell|show|give|share|let|know|up|like|love|want|go|going|visit|meet|make|it|prefer|preferred|favo[u]?rite|works?|best|per|person|restrictions?|requirements?|needs?|preferences?|hidden|top|most|limit|limits|out|together|hang|there|okay|with|if|much|each|plans?|get|got|able|comfortable|fit|food|avoid|anything|everything|specific|spending|kind|types?|looking|think|usually|outing|free|eat|likes|wants|prefers|to|not|unavailable)\b/g,
      '',
    )
    .trim()
  if (rest || !attributes.length) return invalid
  return guarded(names, text, {
    valid: true,
    targets: named.length ? named : ['everyone'],
    attributes,
  })
}
export function answer(
  r: Round,
  input: string,
  intent = localIntent(
    r.friends.map((f) => f.name),
    input,
  ),
) {
  const parsed = guarded(
    r.friends.map((f) => f.name),
    input,
    intent,
  )
  if (!parsed.valid) return { reply: 'No valid answer', keys: [] as string[] }
  const people = r.friends.filter((f) => parsed.targets.includes(f.name))
  const replies = people.map((f) => {
    const lines = parsed.attributes.map((k) => {
      const value = field(f, k)
      switch (k) {
        case 'budget':
          return 'I’ve set aside ' + value + '.'
        case 'day':
          return (
            days[f.preferred] +
            ' works best for me. I can’t do ' +
            days[f.blocked] +
            '.'
          )
        case 'diet':
          return f.diet === 'Any'
            ? 'I can eat anything.'
            : 'I need ' + value + ' options.'
        case 'preferred_place':
          return 'My pick is ' + value + '.'
        case 'hidden_priority':
          return 'My priority? ' + value + '.'
      }
    })
    return f.name + ' · ' + lines.join(' ')
  })
  return {
    reply: replies.join('\n'),
    keys: people.flatMap((f) =>
      parsed.attributes.map((key) => f.name + ':' + key),
    ),
  }
}
