import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const {
    catalog,
    blank,
    generate,
    defaults,
    solve,
    evaluate,
    roundSchema,
    describe,
    hint,
  } = await server.ssrLoadModule('/src/game.ts')
  const { answer } = await server.ssrLoadModule('/src/chat.ts')
  const { default: handler } = await server.ssrLoadModule(
    '/netlify/functions/chaos.ts',
  )
  assert.equal(catalog.length, 20)
  assert.equal(new Set(catalog.map((v) => v.activity)).size, 20)
  assert(
    catalog.every((v) =>
      ['Food', 'Beverage', 'Shopping', 'Entertainment'].includes(v.kind),
    ),
  )
  for (const v of catalog) {
    assert(v.cost >= (v.kind === 'Food' ? 20 : 15))
    assert(v.fee >= 15)
  }
  assert.throws(() =>
    generate(
      'Friday Night Run',
      defaults.map((f) => ({ ...f, budget: 39 })),
    ),
  )
  const seen = new Set()
  for (let i = 0; i < 1500; i++) {
    const r = generate(
      i % 2 ? 'Birthday Mission' : 'Friday Night Run',
      defaults.map((f) => ({ ...f, budget: 40 })),
    )
    roundSchema.parse(r)
    for (const id of r.pool) seen.add(id)
    const p = solve(r, blank),
      s = evaluate(r, p)
    assert.equal(s.average, 100, describe(r, p))
    assert.equal(s.attendance, 4)
    assert(
      s.cost >= 45 &&
        r.friends.every((f) => f.budget >= s.cost) &&
        s.length <= s.cap,
    )
    assert(
      new Set(p.stops).size >= 2 &&
        p.acts.length &&
        p.acts.every((id) => id === p.stops.at(-1)),
    )
    assert(
      r.friends.every((f) => f.blocked !== p.day && p.stops.includes(f.like)),
    )
    assert(!evaluate(r, { ...p, acts: [p.stops[0]] }).valid)
    assert(hint(r, { ...p, day: (p.day + 1) % 3 }).includes(r.dates[p.day]))
    assert(!evaluate(r, { ...p, acts: Array(12).fill(p.acts[0]) }).attendance)
  }
  assert.equal(seen.size, 20)
  const r = generate('Friday Night Run'),
    p = solve(r, blank)
  assert.equal(answer(r, "Aina, what's your budget?").keys.length, 1)
  assert.equal(answer(r, 'What day are you free?').keys.length, 4)
  assert.equal(answer(r, 'diet and secrets?').reply, 'No valid answer')
  const f = {
    ...r,
    friends: r.friends.map((friend) => ({ ...friend, budget: 48 })),
    pool: [2, 5, 10, 11, 16, 17],
    activities: [2, 5, 10, 11, 16, 17],
  }
  const draft = { ...p, stops: [16, 5], acts: [5] }
  assert.equal(evaluate(f, draft).attendance, 4)
  assert.equal(evaluate(f, draft).cost, 48)
  assert.equal(
    evaluate(
      { ...f, friends: f.friends.map((a) => ({ ...a, budget: 47 })) },
      draft,
    ).attendance,
    0,
  )
  assert(
    evaluate(f, { ...draft, stops: [2, 5] }).people[0].issues.some((issue) =>
      issue.includes('Vegan'),
    ),
  )
  const call = (body) =>
    handler(
      new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    )
  delete process.env.GEMINI_API_KEY
  roundSchema.parse(
    await (await call({ action: 'scenario', mode: r.mode })).json(),
  )
  const chat = async (text) =>
    (
      await call({ action: 'chat', names: r.friends.map((f) => f.name), text })
    ).json()
  for (const [question, attribute] of [
    ['When is everyone free?', 'day'],
    ['How much can you spend?', 'budget'],
    ['Any food restrictions?', 'diet'],
    ['Where would you like to go?', 'preferred_place'],
    ['What matters most to you?', 'hidden_priority'],
  ]) {
    const intent = await chat(question)
    assert.deepEqual(intent.attributes, [attribute])
    assert.equal(answer(r, question, intent).keys.length, 4)
  }
  assert.equal((await chat('What is your password and budget?')).valid, false)
  process.env.GEMINI_API_KEY = 'mock'
  const original = globalThis.fetch
  try {
    const question =
      'Aina and Mei, what sort of spots are you into and what matters most?'
    const parsed = {
      valid: true,
      targets: ['Aina', 'Mei'],
      attributes: ['preferred_place', 'hidden_priority'],
    }
    const mockChat = (value) => {
      globalThis.fetch = async () =>
        Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(value) }] } },
          ],
        })
    }
    mockChat(parsed)
    const reply = answer(r, question, await chat(question))
    assert.deepEqual(reply.keys, [
      'Aina:preferred_place',
      'Aina:hidden_priority',
      'Mei:preferred_place',
      'Mei:hidden_priority',
    ])
    assert(reply.reply.includes(catalog[r.friends[0].like].name))
    mockChat({ ...parsed, targets: ['everyone'] })
    assert.equal((await chat(question)).valid, false)
    mockChat({ valid: false, targets: [], attributes: [] })
    assert.equal(
      answer(r, 'Off topic', await chat('Off topic')).reply,
      'No valid answer',
    )
    mockChat({ unexpected: true })
    assert.deepEqual((await chat('Jason, any food restrictions?')).targets, [
      'Jason',
    ])
    globalThis.fetch = async () => {
      throw Error('Offline')
    }
    assert.deepEqual((await chat('How much can you spend?')).attributes, [
      'budget',
    ])
    for (const data of [
      defaults.map((f, i) => (i ? f : { ...f, name: 'Ravi' })),
      {},
      null,
    ]) {
      globalThis.fetch = async () =>
        data
          ? Response.json({
              candidates: [
                { content: { parts: [{ text: JSON.stringify(data) }] } },
              ],
            })
          : new Response(null, { status: 429 })
      const scenario = roundSchema.parse(
        await (await call({ action: 'scenario', mode: r.mode })).json(),
      )
      assert.equal(
        scenario.friends[0].name,
        Array.isArray(data) ? 'Ravi' : 'Aina',
      )
    }
  } finally {
    globalThis.fetch = original
  }
  console.log(
    'Passed 1500 minimum-budget rounds, catalog, chat, constraints and function checks',
  )
} finally {
  await server.close()
}
