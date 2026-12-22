import { z } from 'zod'
import mock from './mock.json'

export const modes = z.enum(['Friday Night Run', 'Birthday Mission'])
export const days = ['Friday', 'Saturday', 'Sunday'] as const
export const diets = ['Any', 'Vegan', 'Vegetarian', 'Halal'] as const
type Category = 'Entertainment' | 'Food' | 'Beverage' | 'Shopping'
export type Item = {
  name: string
  kind: Category
  cost: number
  length: number
  food: string[]
  activity: string
  fee: number
  play: number
}
const all = diets.slice(1)
function place(
  kind: Category,
  name: string,
  cost: number,
  length: number,
  activity: string,
  fee: number,
  play: number,
  food: string[] = [],
): Item {
  return { name, kind, cost, length, activity, fee, play, food }
}
// Each venue has a signature activity with an explicit host.
export const catalog = [
  place('Food', 'Mamak Corner', 7, 35, 'Roti tasting', 3, 15, all),
  place('Food', 'Rice Kitchen', 9, 30, 'Rice bowl workshop', 6, 25, all),
  place('Food', 'Noodle House', 12, 35, 'Dumpling class', 9, 30, ['Halal']),
  place('Food', 'Garden Bistro', 10, 35, 'Salad workshop', 5, 20, all),
  place('Food', 'Pizza Studio', 15, 40, 'Pizza making', 12, 35, ['Vegetarian']),
  place('Beverage', 'Tea Garden', 5, 25, 'Tea blending', 4, 20, all),
  place('Beverage', 'Kopi Club', 6, 25, 'Coffee cupping', 5, 20, all),
  place('Beverage', 'Cocoa Café', 8, 25, 'Latte art', 7, 20, [
    'Vegetarian',
    'Halal',
  ]),
  place('Beverage', 'Juice Bar', 5, 20, 'Smoothie lab', 4, 20, all),
  place('Beverage', 'Matcha Loft', 7, 25, 'Matcha whisking', 5, 20, all),
  place('Shopping', 'Mall District', 0, 25, 'Window shopping challenge', 0, 20),
  place('Shopping', 'Book Arcade', 0, 25, 'Book swap', 0, 20),
  place('Shopping', 'Art Market', 0, 30, 'Postcard design', 4, 20),
  place('Shopping', 'Craft Bazaar', 0, 25, 'Bead workshop', 6, 25),
  place('Shopping', 'Vinyl Shop', 0, 25, 'Record listening', 0, 20),
  place('Entertainment', 'Karaoke Tower', 18, 40, 'Duet contest', 2, 20),
  place('Entertainment', 'Game Lounge', 8, 35, 'Board game tournament', 4, 35),
  place('Entertainment', 'Arcade Hall', 10, 30, 'Dance challenge', 3, 20),
  place('Entertainment', 'Art Gallery', 0, 30, 'Sketch circle', 0, 20),
  place('Entertainment', 'Bowling Club', 12, 35, 'Team bowling', 8, 30),
]
export const profile = z.object({
  name: z
    .string()
    .regex(/^[A-Za-z]{2,16}$/)
    .refine(
      (n) =>
        !/^(everyone|friend|group|you|budget|day|diet|date|guys|what|who|any|free|when|your)$/i.test(
          n,
        ),
    ),
  budget: z.number().int().min(15).max(100),
  diet: z.enum(diets),
  buffer: z.number().int().min(0).max(5),
})
export const profiles = z
  .array(profile)
  .length(4)
  .refine((a) => new Set(a.map((f) => f.name.toLowerCase())).size === 4)
export const defaults = profiles.parse(mock)
export type Friend = z.infer<typeof profile> & {
  preferred: number
  blocked: number
  like: number
}
export type Round = {
  friends: Friend[]
  pool: number[]
  activities: number[]
  dates: string[]
  mode: z.infer<typeof modes>
}
export type Plan = {
  day: number
  stops: number[]
  acts: number[]
  shield: boolean
  booking: number | null
}
export const blank: Plan = {
  day: 0,
  stops: [],
  acts: [],
  shield: false,
  booking: null,
}
export const tools = [
  'Poll Bomb',
  'Budget Check',
  'Early Booking',
  'Backup Plan',
  'Location Pin',
  'Split Bill Shield',
]
export const item = (id: number) => catalog[id]
const idSchema = z
  .number()
  .int()
  .min(0)
  .max(catalog.length - 1)
const daySchema = z.number().int().min(0).max(2)
const poolSchema = z
  .array(idSchema)
  .length(6)
  .refine((ids) => new Set(ids).size === 6)
export const roundSchema = z
  .object({
    friends: z
      .array(
        profile.extend({
          preferred: daySchema,
          blocked: daySchema,
          like: idSchema,
        }),
      )
      .length(4),
    dates: z.array(z.string().min(1)).length(3),
    pool: poolSchema,
    activities: poolSchema,
    mode: modes,
  })
  .refine(
    (r) =>
      profiles.safeParse(r.friends).success &&
      r.friends.every(
        (f) => r.pool.includes(f.like) && f.blocked !== f.preferred,
      ) &&
      r.activities.every((i) => r.pool.includes(i)),
  )
export const planSchema = z.object({
  day: daySchema,
  stops: z.array(idSchema),
  acts: z.array(idSchema),
  shield: z.boolean(),
  booking: idSchema.nullable(),
})
export function shuffled<T>(values: T[]) {
  const a = values.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function generate(mode: Round['mode'], people = defaults): Round {
  const group = profiles.parse(people)
  const ids = catalog.map((_, i) => i)
  // Reserve a free browsing stop and an inclusive café/meal with an affordable workshop.
  const pick = (a: number[]) => shuffled(a)[0]
  const first = pick([10, 11, 12, 13, 14, 18])
  const host = pick([0, 1, 3, 5, 6, 8, 9])
  const pool = shuffled([
    first,
    host,
    ...shuffled(ids.filter((i) => i !== first && i !== host)).slice(0, 4),
  ])
  const shared = pick([0, 1, 2])
  const friends = group.map((f, i) => {
    const blocked = (shared + 1 + (i % 2)) % 3
    return {
      ...f,
      blocked,
      preferred: i < 2 ? shared : 3 - shared - blocked,
      like: i % 2 ? host : first,
    }
  })
  const dates = days.map((day, i) => {
    const d = new Date()
    d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7) + i)
    return (
      day +
      ' ' +
      d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    )
  })
  const round = { friends, pool, activities: shuffled(pool), dates, mode }
  solve(round, blank)
  return round
}
export const rules = {
  base: 82,
  favourite: 12,
  preferred: 4,
  budget: 3,
  activity: 3,
  birthday: 5,
  shield: 8,
  session: 150,
  booking: 20,
  threshold: 90,
}
export function evaluate(r: Round, p: Plan, extra = 0) {
  const { stops, acts, day } = p
  const host = stops.at(-1)
  const valid =
    days[day] !== undefined &&
    new Set(stops).size >= 2 &&
    stops.every((id) => r.pool.includes(id)) &&
    acts.length > 0 &&
    acts.every((id) => id === host && r.activities.includes(id))
  const cost =
    stops.reduce((n, id) => n + item(id).cost, extra) +
    acts.reduce((n, id) => n + item(id).fee, 0)
  const length =
    stops.reduce((n, id) => n + item(id).length, 0) +
    acts.reduce((n, id) => n + item(id).play, 0)
  const cap =
    p.booking === host && host !== undefined
      ? rules.session + rules.booking
      : rules.session
  const people = r.friends.map((f) => {
    const limit = f.budget + f.buffer + (p.shield ? rules.shield : 0)
    const issues: string[] = []
    if (!valid)
      issues.push(
        'Choose two distinct locations and an activity hosted at the last stop',
      )
    if (day === f.blocked) issues.push('Unavailable on ' + days[day])
    if (cost > limit) issues.push('Over budget by RM' + (cost - limit))
    if (length > cap) issues.push('Session exceeds ' + cap + ' min')
    const mismatch = stops
      .map(item)
      .find(
        (v) => v.food.length && !v.food.includes(f.diet) && f.diet !== 'Any',
      )
    if (mismatch) issues.push(mismatch.name + ' has no ' + f.diet + ' option')
    const bonuses = [
      {
        label: 'Favourite stop',
        points: stops.includes(f.like) ? rules.favourite : 0,
      },
      {
        label: 'Preferred day',
        points: day === f.preferred ? rules.preferred : 0,
      },
      {
        label: 'Within stated budget',
        points: cost <= f.budget ? rules.budget : 0,
      },
      { label: 'Hosted activity', points: valid ? rules.activity : 0 },
      {
        label: 'Birthday surprise',
        points: r.mode === 'Birthday Mission' ? rules.birthday : 0,
      },
    ].filter((b) => b.points)
    return {
      ...f,
      limit,
      issues,
      bonuses,
      score: issues.length
        ? 0
        : Math.min(100, rules.base + bonuses.reduce((n, b) => n + b.points, 0)),
    }
  })
  const attendance = people.filter((f) => !f.issues.length).length
  const average = people.reduce((n, f) => n + f.score, 0) / 4
  const grade =
    attendance === 4
      ? average >= rules.threshold
        ? 'S'
        : 'A'
      : 'FDCB'[attendance]
  return { people, attendance, average, grade, cost, length, cap, valid }
}
export function solve(r: Round, p: Plan) {
  let best: Plan | undefined
  let price = Infinity
  for (const day of [0, 1, 2])
    for (const first of r.pool)
      for (const host of r.activities) {
        if (first === host) continue
        const candidate = { ...p, day, stops: [first, host], acts: [host] }
        const result = evaluate(r, candidate)
        if (result.valid && result.average === 100 && result.cost < price) {
          best = candidate
          price = result.cost
        }
      }
  if (!best) throw Error('No perfect route')
  return best
}
export function describe(r: Round, p: Plan) {
  return [
    r.dates[p.day],
    ...p.stops.map((i) => item(i).name),
    ...p.acts.map((i) => item(i).activity),
  ].join(' → ')
}
export function hint(r: Round, p: Plan) {
  const goal = solve(r, p)
  const result = evaluate(r, p)
  const conflict = result.people.find((f) => f.issues.length)
  if (conflict) {
    const issue = conflict.issues[0]
    const advice = issue.startsWith('Unavailable')
      ? 'Try ' + r.dates[goal.day]
      : issue.startsWith('Over')
        ? 'Aim for RM' + evaluate(r, goal).cost + ' per person'
        : issue.startsWith('Session')
          ? 'Try a ' + evaluate(r, goal).length + ' min session'
          : 'Try ' +
            item(goal.stops[1]).name +
            ' with ' +
            item(goal.acts[0]).activity
    return conflict.name + ' · ' + issue + '. ' + advice + '.'
  }
  const missing = goal.stops.find((id) => !p.stops.includes(id))
  return missing !== undefined
    ? 'Include the group favourite ' + item(missing).name
    : 'Try ' +
        item(goal.acts[0]).activity +
        ' at ' +
        item(goal.stops[1]).name +
        ' on ' +
        r.dates[goal.day]
}

export function incidentFor(r: Round, p: Plan) {
  const score = evaluate(r, p)
  const atRisk = score.people.filter((f) => f.issues.length)
  const candidates = atRisk.length
    ? atRisk
    : score.people.filter(
        (f) => f.limit === Math.min(...score.people.map((g) => g.limit)),
      )
  return {
    type: atRisk.length ? 'cancellation' : 'expense',
    names: candidates.map((f) => f.name),
  }
}
