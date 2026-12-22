import { useState, useEffect, useRef, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { MotionConfig, motion } from 'framer-motion'
import {
  Navigation,
  Coffee,
  ShoppingBag,
  Gamepad2,
  Utensils,
  GripVertical,
} from 'lucide-react'
import {
  rules,
  incidentFor,
  blank,
  defaults,
  describe,
  evaluate,
  generate,
  hint,
  item,
  modes,
  roundSchema,
  planSchema,
  shuffled,
  solve,
  tools,
  type Plan,
  type Round,
} from './game'
import { answer, field, topics, labels, intentSchema } from './chat'
import './style.css'

const saveKey = 'plan-lah-v3'

const colors = ['#ffba75', '#aac1ff', '#f4a6d0', '#9fe3bd']
function fresh(round: Round, runs = 0) {
  return {
    round,
    runs,
    p: blank,
    selected: round.pool[0],
    scouted: [] as number[],
    used: [] as number[],
    messages: [] as { text: string; reply: string }[],
    revealed: [] as string[],
    retry: false,
    feedback: '',
    report: '',
    snapshot: '',
    stage: 'locations',
    backup: null as Plan | null,
  }
}
type State = ReturnType<typeof fresh>
function restore() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(saveKey) || 'null',
    ) as State | null
    if (saved) {
      saved.messages = saved.messages.filter((m) => m.reply)
      roundSchema.parse(saved.round)
      planSchema.parse(saved.p)
      solve(saved.round, saved.p)
      return saved
    }
  } catch {
    /* Fall back to a fresh round. */
  }
  let runs = 0
  try {
    runs =
      Number(
        JSON.parse(localStorage.getItem('plan-lah-v1') || 'null')?.state?.runs,
      ) || 0
  } catch {}
  return fresh(generate('Friday Night Run'), runs)
}
function Row({
  id,
  label,
  remove,
}: {
  id: string
  label: string
  remove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id })
  return (
    <div
      className="slot"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="grip"
        {...attributes}
        {...listeners}
        aria-label={'Reorder ' + label}
      >
        <GripVertical size={16} />
      </button>
      <span>{label}</span>
      <button aria-label={'Remove ' + label} onClick={remove}>
        ✕
      </button>
    </div>
  )
}
function List({
  ids,
  activity = false,
  change,
}: {
  ids: number[]
  activity?: boolean
  change: (ids: number[]) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const keys = ids.map((id, i) => id + '-' + i)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over)
          change(
            arrayMove(
              ids,
              keys.indexOf(String(active.id)),
              keys.indexOf(String(over.id)),
            ),
          )
      }}
    >
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        {ids.map((id, i) => (
          <Row
            key={keys[i]}
            id={keys[i]}
            label={activity ? item(id).activity : item(id).name}
            remove={() => change(ids.filter((_, j) => j !== i))}
          />
        ))}
      </SortableContext>
    </DndContext>
  )
}
const live =
  (import.meta.env.PROD || import.meta.env.VITE_LIVE_AI === 'true') &&
  location.protocol !== 'file:'
function App() {
  const [initial] = useState(() => {
    try {
      return !localStorage.getItem(saveKey)
    } catch {
      return true
    }
  })
  const [s, set] = useState(restore)
  const [text, type] = useState('')
  const [busy, wait] = useState(false)
  const [step, move] = useState(-1)
  const [sim, simulate] = useState<Plan | null>(null)
  const [extra, charge] = useState(0)
  const feed = useRef<HTMLDivElement>(null)
  const { round: r, p, stage, selected, used } = s
  const result = stage === 'results'
  const planning = stage === 'locations'
  const goal = useMemo(() => solve(r, p), [r, p.shield, p.booking])
  const score = evaluate(r, p)
  const ideal = evaluate(r, goal)
  const host = p.stops.at(-1)
  const choice = item(selected)
  const ready = s.scouted.includes(selected)
  const unlocked = Math.min(6, 3 + s.runs)
  const update = (patch: Partial<State>) => set((old) => ({ ...old, ...patch }))
  const edit = (patch: Partial<Plan>) =>
    update({ p: { ...p, ...patch }, feedback: '' })
  const fingerprint = JSON.stringify(p)
  const opening = r.friends.map((f) => f.name).join(', ')
  useEffect(() => {
    try {
      localStorage.setItem(saveKey, JSON.stringify(s))
    } catch {}
  }, [s])
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [s.messages])
  async function restart(mode: Round['mode']) {
    wait(true)
    let next = generate(mode, shuffled(defaults))
    if (live) {
      try {
        const response = await fetch('/.netlify/functions/chaos', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'scenario', mode }),
          signal: AbortSignal.timeout(9500),
        })
        if (response.ok) {
          const data = roundSchema.parse(await response.json())
          solve(data, blank)
          next = data
        }
      } catch {
        /* Local play remains available. */
      }
    }
    expand(false)
    set(fresh(next, s.runs))
    type('')
    simulate(null)
    showIncident(false)
    wait(false)
  }
  const init = useRef(false)
  useEffect(() => {
    if (!init.current && initial && live) {
      void restart(r.mode)
    }
    init.current = true
  }, [])
  const [pending, setPending] = useState(false)
  const [details, expand] = useState(false)
  async function send() {
    const question = text.trim()
    if (pending || !question || s.messages.length >= 8) return
    const index = s.messages.length
    type('')
    setPending(true)
    update({ messages: [...s.messages, { text: question, reply: '' }] })
    let result = answer(r, question)
    if (live) {
      try {
        const response = await fetch('/.netlify/functions/chaos', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'chat',
            text: question,
            names: r.friends.map((f) => f.name),
          }),
          signal: AbortSignal.timeout(5500),
        })
        if (response.ok)
          result = answer(
            r,
            question,
            intentSchema.parse(await response.json()),
          )
      } catch {
        /* Keep the local answer on timeout or malformed data. */
      }
    }
    set((old) =>
      old.round !== r
        ? old
        : {
            ...old,
            messages: old.messages.map((m, i) =>
              i === index ? { ...m, reply: result.reply } : m,
            ),
            revealed: [...new Set([...old.revealed, ...result.keys])],
          },
    )
    setPending(false)
  }
  const notes = [
    'Reveal group favourites included in the ideal route.',
    'Check this draft against every budget including headroom and Shield. Editing makes this report stale.',
    'Book your final stop or the ideal host for 20 extra session minutes',
    'Save the best route for the outing',
    'Highlight the ideal final venue',
    'Increase each limit by RM8',
  ]
  function power(i: number) {
    const patch: Partial<State> = { used: [...used, i] }
    const bestHost = goal.stops[1]
    if (i === 2) patch.p = { ...p, booking: host ?? bestHost }
    if (i === 5) patch.p = { ...p, shield: true }
    if (i === 1) {
      patch.snapshot = fingerprint
      patch.report =
        'RM' +
        score.cost +
        ' each · Ideal RM' +
        ideal.cost +
        ' · ' +
        score.people
          .map(
            (f) =>
              f.name +
              ' ' +
              (score.cost > f.limit
                ? 'over by RM' + (score.cost - f.limit)
                : 'fits'),
          )
          .join(' · ')
    }
    if (i === 3) patch.backup = goal
    if (i === 4) patch.selected = bestHost
    if (patch.p) patch.feedback = ''
    update(patch)
  }
  function submit() {
    if (!score.valid) return
    if (!s.retry && score.grade !== 'S')
      update({ retry: true, feedback: hint(r, p) })
    else update({ stage: 'results', runs: s.runs + 1, feedback: '' })
  }
  const route = sim ?? p
  const sequence = [...route.stops, ...route.acts]
  const points = r.pool.map((_, i) => ({
    x: i % 2 ? 72 : 28,
    y: 18 + Math.floor(i / 2) * 32,
  }))
  const point = (id: number) => points[r.pool.indexOf(id)]
  const pin = goal.stops[1]
  const session = evaluate(r, route, extra)
  const [person, choose] = useState('')
  const affected =
    score.people.find((f) => f.name === person) ?? score.people[0]
  async function outing() {
    const incident = incidentFor(r, p)
    let name = incident.names[0]
    if (live) {
      wait(true)
      try {
        const response = await fetch('/.netlify/functions/chaos', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'event', round: r, plan: p }),
          signal: AbortSignal.timeout(9500),
        })
        if (response.ok) {
          const data = await response.json()
          if (incident.names.includes(data.name)) name = data.name
        }
      } catch {
        /* The deterministic incident is already available. */
      }
      wait(false)
    }
    choose(name)
    showIncident(true)
  }
  const cancellation = score.attendance < 4
  const [absent, drop] = useState('')
  const [incident, showIncident] = useState(false)
  function begin(plan: Plan, fee = 0, without = '') {
    simulate(plan)
    charge(fee)
    drop(without)
    move(0)
    showIncident(false)
  }
  const showGoal = result && score.grade !== 'S' && !sim
  const path = showGoal ? goal.stops : route.stops
  return (
    <MotionConfig reducedMotion="user">
      <div className="shell">
        <header className="top">
          <div className="brand">
            <span className="logo">
              <Navigation size={20} />
            </span>
            <div>
              Plan Lah!<small>The Impossible Hangout</small>
            </div>
          </div>
          <div className="phase">
            {busy
              ? 'Preparing…'
              : result
                ? 'RESULTS'
                : planning
                  ? '01 / LOCATIONS'
                  : '02 / ACTIVITIES'}
          </div>
          <select
            aria-label="Mode"
            className="outline"
            disabled={busy}
            value={r.mode}
            onChange={(e) => void restart(modes.parse(e.target.value))}
          >
            {modes.options.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <button
            className="outline"
            disabled={busy}
            onClick={() => void restart(r.mode)}
          >
            New round
          </button>
        </header>
        <fieldset disabled={busy}>
          <section className="panel friends">
            <h2 className="panel-title">
              Friends Overview{' '}
              <small>
                {r.mode === 'Birthday Mission'
                  ? 'Surprise for ' + r.friends[0].name
                  : 'Ask the group to reveal preferences'}
              </small>
            </h2>
            <div className="friend-grid">
              {r.friends.map((f, i) => (
                <article key={f.name}>
                  <div className="friend-head">
                    <span className="avatar" style={{ background: colors[i] }}>
                      {f.name[0]}
                    </span>
                    <strong>{f.name}</strong>
                  </div>
                  {topics.map((k) => (
                    <small key={k}>
                      <b>{labels[k]}</b> ·{' '}
                      {result || s.revealed.includes(f.name + ':' + k)
                        ? field(f, k)
                        : '???'}
                    </small>
                  ))}
                </article>
              ))}
            </div>
            <div className="legend">
              <p>
                <b>Attendance</b> Pick 2+ distinct stops and a final-stop
                activity. Avoid blocked days and incompatible food. Stay within{' '}
                {score.cap} min and each budget plus private headroom
                {p.shield ? ' and RM' + rules.shield + ' Shield' : ''}. A
                conflict scores zero.
              </p>
              <p>
                <b>Score</b> {rules.base} base · Favourite +{rules.favourite} ·
                Preferred day +{rules.preferred} · Within stated budget +
                {rules.budget} · Activity +{rules.activity}
                {r.mode === 'Birthday Mission'
                  ? ' · Birthday +' + rules.birthday
                  : ''}
                . Priority is a clue with no extra points. Scores cap at 100. S
                requires all four and a {rules.threshold}% average.
              </p>
            </div>
          </section>
          <main className="workspace">
            <section className="panel chat">
              <h2 className="panel-title">
                Group chat <small>{s.messages.length} / 8</small>
              </h2>
              <div ref={feed} role="log">
                <small>
                  {opening} joined the chat. Ask everyone or mention one name.
                </small>
                {s.messages.map((m, i) => (
                  <div key={i}>
                    <b>You · {m.text}</b>
                    <p>{m.reply || 'Typing…'}</p>
                  </div>
                ))}
              </div>
              {!result && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      send()
                    }}
                  >
                    <input
                      aria-label="Message"
                      placeholder={r.friends[0].name + ', what’s your budget?'}
                      value={text}
                      maxLength={140}
                      disabled={s.messages.length >= 8}
                      onChange={(e) => type(e.target.value)}
                    />
                    <button
                      className="outline"
                      type="submit"
                      disabled={
                        pending || !text.trim() || s.messages.length >= 8
                      }
                    >
                      Send
                    </button>
                  </form>
                  <div className="quick">
                    {[
                      'Budget?',
                      'Dietary requirements?',
                      'Preferred day?',
                      'Favourite place?',
                      'Hidden priority?',
                    ].map((q) => (
                      <button
                        className="outline"
                        key={q}
                        disabled={s.messages.length >= 8}
                        onClick={() => type(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
            <div>
              {(planning || result) && (
                <section className="panel city">
                  <h2 className="panel-title">
                    City map <small>KUALA LUMPUR</small>
                  </h2>
                  <div className="map">
                    {(!result || sim || showGoal) && (
                      <svg
                        aria-label={showGoal ? 'Ideal path' : 'Your route'}
                        className={showGoal ? 'map-route ideal' : 'map-route'}
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                      >
                        <polyline
                          points={path
                            .map((i) => point(i).x + ',' + point(i).y)
                            .join(' ')}
                          fill="none"
                          stroke="#a5f1c8"
                          strokeWidth="2"
                          strokeDasharray="5 5"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                    )}
                    {r.pool.map((id, i) => {
                      const v = item(id),
                        Icon = {
                          Food: Utensils,
                          Entertainment: Gamepad2,
                          Beverage: Coffee,
                          Shopping: ShoppingBag,
                        }[v.kind]
                      return (
                        <button
                          className={
                            'marker ' + (id === selected ? 'selected' : '')
                          }
                          key={id}
                          style={{
                            left: points[i].x + '%',
                            top: points[i].y + '%',
                            color: colors[i % 4],
                          }}
                          aria-pressed={id === selected}
                          onClick={() => update({ selected: id })}
                        >
                          <span>
                            <Icon size={20} />
                          </span>
                          <strong>
                            {showGoal && path.includes(id)
                              ? path.indexOf(id) + 1 + '. '
                              : ''}
                            {v.name}
                            {!result && used.includes(4) && pin === id
                              ? ' ★'
                              : ''}
                          </strong>
                        </button>
                      )
                    })}
                    {sim &&
                      session.people.map(
                        (f, i) =>
                          f.name !== absent &&
                          f.score > 0 && (
                            <motion.div
                              key={f.name}
                              className="you friend-pin"
                              animate={{
                                left:
                                  point(sequence[step]).x + (i - 1.5) * 6 + '%',
                                top: point(sequence[step]).y - 11 + '%',
                              }}
                              style={{ background: colors[i] }}
                            >
                              {f.name[0]}
                            </motion.div>
                          ),
                      )}
                  </div>
                  {showGoal && (
                    <div className="pathnote">
                      Ideal path · {r.dates[goal.day]} · RM{ideal.cost} · Finish
                      with {item(pin).activity}
                    </div>
                  )}
                  <div className="venue-bar">
                    <div>
                      <strong>{choice.name}</strong>
                      <small>
                        {choice.kind} ·{' '}
                        {choice.food.join(', ') || 'No food service'}
                      </small>
                      {(ready || result) && (
                        <small>
                          RM{choice.cost} · {choice.length} min ·{' '}
                          {choice.activity} +RM{choice.fee}
                        </small>
                      )}
                    </div>
                    {planning &&
                      (ready ? (
                        <button
                          className="outline"
                          onClick={() =>
                            edit({ stops: [...p.stops, selected], acts: [] })
                          }
                        >
                          Add stop
                        </button>
                      ) : (
                        <button
                          className="outline"
                          onClick={() =>
                            update({ scouted: [...s.scouted, selected] })
                          }
                        >
                          Scout
                        </button>
                      ))}
                  </div>
                </section>
              )}
              {!planning && !result && (
                <section className="panel activities">
                  <h2 className="panel-title">
                    Choose activities <small>STEP 2</small>
                  </h2>
                  <p>
                    Activities take place at your final stop. Switching hosts
                    moves that stop to the end and replaces its activities.
                  </p>
                  {Array.from(new Set([...p.stops].reverse()))
                    .filter((id) => r.activities.includes(id))
                    .map((id) => (
                      <button
                        key={id}
                        className="slot"
                        onClick={() => {
                          if (id === host) edit({ acts: [...p.acts, id] })
                          else {
                            const stops = p.stops.slice()
                            stops.splice(stops.lastIndexOf(id), 1)
                            edit({ stops: [...stops, id], acts: [id] })
                          }
                        }}
                      >
                        <span>
                          <strong>{item(id).activity}</strong>
                          <small>
                            {item(id).name} · RM{item(id).fee} · {item(id).play}{' '}
                            min
                          </small>
                        </span>
                        {id === host
                          ? 'Add +'
                          : p.acts.length
                            ? 'Move last & replace'
                            : 'Move last & add'}
                      </button>
                    ))}
                </section>
              )}
            </div>
            <div>
              <aside className="panel side">
                <h2 className="panel-title">
                  {result ? 'Run results' : 'Your itinerary'}
                </h2>
                <div className="side-body">
                  {result ? (
                    <>
                      <div className="grade">{score.grade}</div>
                      <h3>
                        {
                          (
                            {
                              S: 'It Actually Happened',
                              A: 'Solid Plan',
                              B: 'Close Enough',
                              C: 'Needs Work',
                              D: 'Barely Made It',
                              F: 'Next Time Lah',
                            } as Record<string, string>
                          )[score.grade]
                        }
                      </h3>
                      <p>
                        {score.attendance}/4 attending · {score.average}%
                        satisfaction
                      </p>
                      {s.runs <= 3 && <p>Unlocked {tools[2 + s.runs]}</p>}
                      <p>{describe(r, p)}</p>
                    </>
                  ) : (
                    <>
                      <label className="time">
                        Date
                        <select
                          value={p.day}
                          onChange={(e) =>
                            edit({ day: Number(e.target.value) })
                          }
                        >
                          {r.dates.map((d, i) => (
                            <option key={d} value={i}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </label>
                      {planning ? (
                        <List
                          ids={p.stops}
                          change={(stops) => edit({ stops, acts: [] })}
                        />
                      ) : (
                        <>
                          <p>{p.stops.map((i) => item(i).name).join(' → ')}</p>
                          <List
                            ids={p.acts}
                            activity
                            change={(acts) => edit({ acts })}
                          />
                          <button
                            className="outline"
                            onClick={() => update({ stage: 'locations' })}
                          >
                            Edit locations
                          </button>
                        </>
                      )}
                      {!p.stops.length && (
                        <div className="empty">
                          Scout a map pin to add your first stop.
                        </div>
                      )}
                    </>
                  )}
                  <div className="cost">
                    Per person <strong>RM{score.cost}</strong>
                  </div>
                  <p>
                    Session · {score.length} / {score.cap} min
                  </p>
                  {!result ? (
                    <>
                      <div role="status">
                        {s.retry && <p>One retry left. {s.feedback}</p>}
                      </div>
                      {planning ? (
                        <button
                          className="primary"
                          disabled={new Set(p.stops).size < 2}
                          onClick={() => update({ stage: 'activities' })}
                        >
                          Choose activities
                        </button>
                      ) : (
                        <button
                          className="primary"
                          disabled={!score.valid}
                          onClick={submit}
                        >
                          {s.retry ? 'Submit final plan' : 'Send the plan'}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        className="outline"
                        aria-expanded={details}
                        onClick={() => expand(!details)}
                      >
                        {details ? 'Show less' : 'Learn more'}
                      </button>
                      {details &&
                        score.people.map((f) => (
                          <p key={f.name}>
                            <strong>
                              {f.name} · {f.score}%
                            </strong>
                            <small>
                              {rules.base +
                                ' base · ' +
                                f.bonuses
                                  .map((b) => b.label + ' +' + b.points)
                                  .join(' · ') +
                                ' (max 100)'}
                              {f.issues.length > 0 && (
                                <strong>
                                  {' '}
                                  · Attendance blocked, score set to zero.{' '}
                                  {f.issues.join(' · ')}
                                </strong>
                              )}
                            </small>
                          </p>
                        ))}
                      {!sim && !incident && (
                        <button
                          className="primary"
                          onClick={() => void outing()}
                        >
                          Try the outing
                        </button>
                      )}
                      {incident && (
                        <div className="responses">
                          <p>
                            {affected.name}
                            {cancellation
                              ? ' may cancel. ' + affected.issues.join(', ')
                              : ' needs help covering a shared expense.'}
                          </p>
                          <button className="outline" onClick={() => begin(p)}>
                            Keep the plan
                          </button>
                          {!cancellation && (
                            <button
                              className="outline"
                              onClick={() => begin(p, 8)}
                            >
                              Cover RM8 each
                            </button>
                          )}
                          {s.backup && (
                            <button
                              className="outline"
                              onClick={() =>
                                begin({
                                  ...s.backup!,
                                  shield: p.shield,
                                  booking: p.booking,
                                })
                              }
                            >
                              Use backup
                            </button>
                          )}
                          <button
                            className="outline"
                            onClick={() => begin(p, 0, affected.name)}
                          >
                            Continue without {affected.name}
                          </button>
                        </div>
                      )}
                      {sim && (
                        <>
                          <p>
                            Outing ·{' '}
                            {step < sim.stops.length
                              ? item(sequence[step]).name
                              : item(sequence[step]).activity}{' '}
                            ·{' '}
                            {
                              session.people.filter(
                                (f) => f.score && f.name !== absent,
                              ).length
                            }{' '}
                            attending · RM{session.cost}
                          </p>
                          <button
                            className="primary"
                            onClick={() =>
                              step + 1 === sequence.length
                                ? simulate(null)
                                : move(step + 1)
                            }
                          >
                            {step + 1 === sequence.length
                              ? 'Finish outing'
                              : 'Next step'}
                          </button>
                        </>
                      )}
                      <button
                        className="primary"
                        onClick={() => void restart(r.mode)}
                      >
                        Play again
                      </button>
                    </>
                  )}
                </div>
              </aside>
              {!result && (
                <section className="panel toolkit">
                  <h2 className="panel-title">
                    Planning Toolkit{' '}
                    <small>{unlocked - used.length} USES LEFT</small>
                  </h2>
                  <div className="tools">
                    {tools.map((name, i) => (
                      <div className="power" key={name}>
                        <button
                          className="outline"
                          aria-describedby={'tip' + i}
                          aria-disabled={used.includes(i) || i >= unlocked}
                          onClick={() => {
                            if (!used.includes(i) && i < unlocked) power(i)
                          }}
                        >
                          {name}
                          <b>
                            {i >= unlocked
                              ? 'Locked'
                              : used.includes(i)
                                ? '0'
                                : '1'}
                          </b>
                        </button>
                        <span role="tooltip" id={'tip' + i}>
                          {notes[i]}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="tool-status" aria-live="polite">
                    {used.includes(0) && (
                      <p>
                        Group favourites ·{' '}
                        {goal.stops.map((i) => item(i).name).join(', ')}
                      </p>
                    )}
                    {s.report && (
                      <p>
                        {s.snapshot !== fingerprint ? 'Stale · ' : ''}
                        {s.report}
                      </p>
                    )}
                    {p.booking !== null && (
                      <p>
                        Booked {item(p.booking).name} ·{' '}
                        {p.booking === host
                          ? '20 extra session minutes'
                          : 'inactive until last stop'}{' '}
                        · Ideal host {item(pin).name}
                      </p>
                    )}
                    {s.backup && <p>Saved · {describe(r, s.backup)}</p>}
                    {used.includes(4) && (
                      <p>
                        ★ {item(pin).name} · {item(pin).activity}
                      </p>
                    )}
                    {p.shield && (
                      <p>RM8 extra per friend · ideal RM{ideal.cost} each</p>
                    )}
                  </div>
                </section>
              )}
            </div>
          </main>
        </fieldset>
      </div>
    </MotionConfig>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
