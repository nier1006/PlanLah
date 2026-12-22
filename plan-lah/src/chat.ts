import { days, type Round, type Friend } from './game'
const patterns = {
  budget:
    /^(budget(s)?|how much is (your |the )?budget|how much can you afford|how much (can|could) (you|we|everyone|i) spend|spending limit|how much money (do you have|can you spend))$/,
  diet: /^(diet(s)?|dietary (requirements?|needs|restrictions?|preferences?)|food (restrictions?|preferences?|requirements?)|what can you eat|what do you eat|can you eat (anything|everything))$/,
  day: /^(day(s)?|date(s)?|preferred (day|date)|availability|available days|when (are you|is everyone) (available|free)|what (day|date)s? (are you (available|free)|works?( for you)?|do you prefer|can you (go|make it))|are you free)$/,
}
export type Topic = keyof typeof patterns
export function field(f: Friend, key: Topic) {
  if (key === 'budget') return 'RM' + f.budget
  if (key === 'diet') return f.diet
  return days[f.preferred] + ' preferred · ' + days[f.blocked] + ' unavailable'
}
export function answer(r: Round, input: string) {
  let q = input
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[?!.,:@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const targets = r.friends.filter((f) =>
    q.split(' ').includes(f.name.toLowerCase()),
  )
  const invalid = { reply: 'No valid answer', keys: [] as string[] }
  if (targets.length > 1) return invalid
  if (targets.length)
    q = q
      .split(' ')
      .filter((w) => w !== targets[0].name.toLowerCase())
      .join(' ')
  q = q
    .replace(/^(hi|hey|hello) /, '')
    .replace(/^(everyone|guys|group) /, '')
    .replace(
      /^(what( is| are)?(?= (your|the|everyone|group|budget|diet|preferred|availability))|tell me|show me|do you have) /,
      '',
    )
    .replace(/^(your|the|everyone|any|group) /, '')
    .replace(/ (please|everyone|guys)$/, '')
  const weekday = q.match(
    /^(?:are you (?:free|available) (?:on )?|can you make it (?:on )?)(friday|saturday|sunday)$/,
  )
  if (weekday) q = 'day'
  const key = (Object.keys(patterns) as Topic[]).find((k) =>
    patterns[k].test(q),
  )
  if (!key) return invalid
  const people = targets.length ? targets : r.friends
  return {
    reply: people
      .map(
        (f) =>
          f.name +
          ' · ' +
          (weekday
            ? days[f.blocked].toLowerCase() === weekday[1]
              ? 'Unavailable. '
              : 'Available. '
            : '') +
          field(f, key),
      )
      .join('\n'),
    keys: people.map((f) => f.name + ':' + key),
  }
}
