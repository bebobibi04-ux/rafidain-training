import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { leftIn, progressOf } from '../src/lib/activePlan'
import { buildContent, changeId, visible } from '../src/lib/content'
import { addDays, daysBetween, mondayOf } from '../src/lib/dates'
import type { Row } from '../src/lib/db'
import { libraryItems } from '../src/lib/library'
import type { Settings, TodayAnswers } from '../src/lib/model'
import type { Activity, Log } from '../src/lib/results'
import { answersFromLogs, benchmarkDue, decide, didPitchOn, isComplete, pickSession, reasonsAgainstPitch, warningsFor } from '../src/lib/today'
import { canFreeze, setFrozen, setPeriod, weekOf } from '../src/lib/week'

const row = (r: Pick<Row, 'id' | 'kind' | 'data'>): Row => ({ ...r, removed: false, changedAt: '', waiting: 0 })
const rows = libraryItems(JSON.parse(readFileSync('data/library.json', 'utf8'))).map(row)
const content = buildContent(rows)
const withHidden = (...codes: string[]) =>
  buildContent([...rows, ...codes.map((c) => row({ id: changeId('session', c), kind: 'own_change', data: { hidden: { at: '', why: null } } }))])

const TODAY = '2026-12-30' // A Wednesday.
const good: TodayAnswers = { body: 'fresh', matchTomorrow: false, heavyYesterday: false, pitchOpen: true, minutes: 40 }

function log(sessionCode: string | null, day: string, more: Partial<Log> = {}): Log {
  const type = sessionCode ? content.session.get(sessionCode)!.type : 'free'
  return { id: `${sessionCode}${day}`, removed: false, sessionCode, type, startedAt: new Date(`${day}T12:00:00`).toISOString(), sets: [{ skipped: false }], ...more } as Log
}
const activity = (type: Activity['type'], date: string, heavy = true, removed = false) => ({ id: date, type, date, heavy, removed }) as Activity

test('the kind of session, for every combination of answers', () => {
  let count = 0
  for (const body of ['fresh', 'okay', 'tired', 'pain'] as const)
    for (const matchTomorrow of [true, false])
      for (const heavyYesterday of [true, false])
        for (const pitchOpen of [true, false])
          for (const minutes of [15, 25, 40] as const)
            for (const pitchYesterday of [true, false]) {
              count++
              const expected =
                body === 'pain'
                  ? 'rest'
                  : body === 'tired' || minutes === 15
                    ? 'mini'
                    : !matchTomorrow && !heavyYesterday && !pitchYesterday && pitchOpen && minutes === 40
                      ? 'pitch'
                      : 'tunnel'
              const answers = { body, matchTomorrow, heavyYesterday, pitchOpen, minutes }
              expect(decide(answers, pitchYesterday)).toBe(expected)
              // The text for a mini or tunnel session always has a reason to tell.
              if (expected === 'mini' || expected === 'tunnel') expect(reasonsAgainstPitch(answers, pitchYesterday)).not.toEqual([])
            }
  expect(count).toBe(192)
})

test('all reasons are told, in the approved order', () => {
  expect(reasonsAgainstPitch({ body: 'tired', matchTomorrow: true, heavyYesterday: true, pitchOpen: false, minutes: 25 }, true)).toEqual([
    'matchTomorrow', 'heavyYesterday', 'pitchYesterday', 'noPitch', 'noTime', 'tired'
  ])
  expect(reasonsAgainstPitch(good, false)).toEqual([])
})

test('the app warns, but only for a pitch session against the advice or training with pain', () => {
  expect(warningsFor('pitch', { ...good, matchTomorrow: true }, false)).toEqual(['againstPitch'])
  expect(warningsFor('pitch', good, false)).toEqual([])
  expect(warningsFor('tunnel', { ...good, matchTomorrow: true }, false)).toEqual([])
  expect(warningsFor('mini', { ...good, body: 'pain' }, false)).toEqual(['pain'])
  expect(warningsFor('pitch', { ...good, body: 'pain', pitchOpen: false }, false)).toEqual(['pain', 'againstPitch'])
  expect(warningsFor('rest', { ...good, body: 'pain' }, false)).toEqual([])
})

test('no suggestion before every question is answered', () => {
  expect(isComplete(good)).toBe(true)
  for (const key of Object.keys(good) as (keyof TodayAnswers)[]) expect(isComplete({ ...good, [key]: undefined }), key).toBe(false)
})

test('the logs answer what they know, and never guess a no', () => {
  const yesterday = addDays(TODAY, -1)
  const tomorrow = addDays(TODAY, 1)
  expect(answersFromLogs(TODAY, [], [])).toEqual({})
  expect(answersFromLogs(TODAY, [], [activity('match', tomorrow, false)])).toEqual({ matchTomorrow: true })
  expect(answersFromLogs(TODAY, [], [activity('team_training', tomorrow, false), activity('gym', tomorrow)])).toEqual({})
  expect(answersFromLogs(TODAY, [], [activity('gym', yesterday)])).toEqual({ heavyYesterday: true })
  expect(answersFromLogs(TODAY, [], [activity('gym', yesterday, false), activity('match', yesterday, true, true)])).toEqual({})
  expect(answersFromLogs(TODAY, [log('TEST', yesterday)], [])).toEqual({ heavyYesterday: true })
  expect(answersFromLogs(TODAY, [log('FT1', yesterday), log('BC1', yesterday, { removed: true })], [])).toEqual({})
  // The benchmark counts as a pitch session, also when he changes the answer himself.
  expect(decide(good, didPitchOn(yesterday, [log('TEST', yesterday)]))).toBe('tunnel')
})

test('without a plan: never done and easiest first, then the one from the longest ago', () => {
  const codes = (type: string) => visible(content.session).filter((s) => s.type === type)
  const first = pickSession('tunnel', good, content, [], null)!
  expect(first).toMatchObject({ session: { code: 'FT1' }, short: false, fromPlan: false })
  let logs: Log[] = []
  const order: string[] = []
  for (let i = 0; i < codes('tunnel').length; i++) {
    const { session } = pickSession('tunnel', good, content, logs, null)!
    order.push(session.code)
    logs = [log(session.code, addDays(TODAY, i - 40)), ...logs]
  }
  expect(new Set(order).size).toBe(codes('tunnel').length)
  expect(order.map((c) => content.session.get(c)!.difficulty)).toEqual(order.map((c) => content.session.get(c)!.difficulty).sort())
  expect(pickSession('tunnel', good, content, logs, null)!.session.code).toBe(order[0])
  expect(pickSession('tunnel', good, withHidden('FT1'), [], null)!.session.code).not.toBe('FT1')
})

test('time and place decide the version', () => {
  expect(pickSession('tunnel', { ...good, minutes: 25 }, content, [], null)!.short).toBe(true)
  expect(pickSession('tunnel', good, content, [], null)!.short).toBe(false)
  const minis = visible(content.session).filter((s) => s.type === 'mini')
  let logs: Log[] = []
  for (let i = 0; i < minis.length; i++) {
    const { session, short } = pickSession('mini', { ...good, pitchOpen: false }, content, logs, null)!
    expect([session.surface, short]).toEqual(['wall', false])
    logs = [log(session.code, addDays(TODAY, i - 40)), ...logs]
  }
  expect(pickSession('rest', good, content, [], null)).toBeNull()
  // The benchmark never comes because it was a long time ago.
  const allDone = visible(content.session).filter((s) => s.type === 'pitch').map((s) => log(s.code, TODAY))
  expect(pickSession('pitch', good, content, allDone, null)!.session.type).toBe('pitch')
})

test('the benchmark is due after four weeks, or when it was never done', () => {
  expect(benchmarkDue(TODAY, content, [])).toMatchObject({ weeks: 'never' })
  expect(benchmarkDue(TODAY, content, [log('TEST', addDays(TODAY, -27))])).toBeNull()
  expect(benchmarkDue(TODAY, content, [log('TEST', addDays(TODAY, -28))])).toMatchObject({ weeks: 4 })
  expect(benchmarkDue(TODAY, withHidden('TEST'), [])).toBeNull()
})

// Plans -------------------------------------------------------------------

const w2a = content.plan.get('W2A')!
const START = new Date('2026-12-28T08:00:00').toISOString() // A Monday.
const at = (day: string) => new Date(`${day}T20:00:00`).getTime()
const progress = (logs: Log[], day: string, c = content) => progressOf(w2a, START, logs, c, at(day))

test('a plan follows the logs, and a new week opens on a Monday when the must sessions are done', () => {
  const [one, two] = w2a.weeks
  expect(progress([log(one.must[0], '2026-12-27')], '2026-12-28').slots.every((s) => !s.doneBy)).toBe(true)
  const first = log(one.must[1], '2026-12-29')
  const p = progress([first], '2026-12-30')
  expect(p.slots.filter((s) => s.doneBy).map((s) => s.code)).toEqual([one.must[1]])
  expect(leftIn(p)[0].code).toBe(one.must[0])
  // One must session left: still week 1, also three weeks later.
  expect(progress([first], '2027-01-20').week).toBe(0)
  const both = [log(one.must[0], '2026-12-30'), first]
  expect(progress(both, '2027-01-03').week).toBe(0)
  expect(progress(both, '2027-01-04').week).toBe(1)
  const all = [...both, ...two.must.map((c, i) => log(c, addDays('2027-01-05', i)))]
  expect(progress(all, '2027-01-10')).toMatchObject({ week: 1, finished: false })
  expect(progress(all, '2027-01-11').finished).toBe(true)
  expect(leftIn(progress(all, '2027-01-11'))).toEqual([])
})

test('every plan can be done from start to end, and asks for nothing twice', () => {
  for (const plan of visible(content.plan)) {
    let logs: Log[] = []
    let day = '2026-12-28'
    for (let i = 0; i < 80; i++, day = addDays(day, 1)) {
      const p = progressOf(plan, START, logs, content, at(day))
      if (p.finished) break
      const next = leftIn(p)[0]
      if (next) logs = [log(next.session.code, day), ...logs]
    }
    expect(progressOf(plan, START, logs, content, at(day)).finished, plan.code).toBe(true)
    expect(logs, plan.code).toHaveLength(plan.weeks.reduce((n, w) => n + w.must.length + w.bonus.length, 0))
  }
})

test('a hidden session in a plan is replaced by one like it, and that one counts', () => {
  const hidden = withHidden(w2a.weeks[0].must[0])
  const [slot] = progress([], '2026-12-28', hidden).slots
  expect(slot.session.code).not.toBe(slot.code)
  expect(slot.session.surface).toBe(content.session.get(slot.code)!.surface)
  expect(progress([log(slot.session.code, '2026-12-28')], '2026-12-28', hidden).slots[0].doneBy).not.toBeNull()
})

test('the plan comes first, but only with the right kind of session', () => {
  const p = progress([], '2026-12-28')
  expect(pickSession('tunnel', good, content, [], p)).toMatchObject({ fromPlan: true, session: { code: w2a.weeks[0].must[0] } })
  expect(pickSession('mini', good, content, [], p)).toMatchObject({ fromPlan: false, session: { type: 'mini' } })
})

// The week ----------------------------------------------------------------

test('the goal counts sessions that were done, not single exercises or taken out logs', () => {
  const logs = [log('LF1', TODAY), log(null, TODAY), log('FT1', TODAY, { removed: true }), log('T1', TODAY, { sets: [{ skipped: true }] as never })]
  expect(weekOf(TODAY, logs, {})).toMatchObject({ goal: 4, done: [{ sessionCode: 'LF1' }], streak: 0 })
})

test('streak: this week breaks nothing, a missed week does, and a frozen week neither breaks nor adds', () => {
  const settings: Settings = setPeriod({}, 'season', '2026-10-01')
  const monday = mondayOf(TODAY)
  const week = (back: number) => [0, 2].map((d) => log('LF1', addDays(monday, d - back * 7), { id: `${back}-${d}` }))
  const past = [...week(1), ...week(2), ...week(4)]
  expect(weekOf(TODAY, past, settings).streak).toBe(2)
  expect(weekOf(TODAY, [...week(0), ...past], settings).streak).toBe(3)
  const frozen = setFrozen(settings, addDays(monday, -21), true)
  expect(weekOf(TODAY, past, frozen).streak).toBe(3)
  expect(weekOf(TODAY, [], settings).streak).toBe(0)
})

test('a new period does not change the weeks before it', () => {
  const monday = mondayOf(TODAY)
  const last = [0, 1, 2].map((d) => log('LF1', addDays(monday, d - 7), { id: `${d}` }))
  const preseason = setPeriod({}, 'preseason', addDays(monday, -20))
  expect(weekOf(TODAY, last, preseason)).toMatchObject({ goal: 3, streak: 1 })
  const now = setPeriod(preseason, 'christmas', TODAY)
  expect(weekOf(TODAY, last, now)).toMatchObject({ goal: 4, streak: 1 })
  expect(setPeriod(now, 'season', TODAY).periods).toHaveLength(2)
})

test('one frozen week in a month, this week or last week', () => {
  const monday = mondayOf(TODAY) // 28 December
  expect([0, -7, -14, 7].map((d) => canFreeze(addDays(monday, d), TODAY, {}))).toEqual([true, true, false, false])
  const one = setFrozen({}, monday, true)
  expect(canFreeze(addDays(monday, -7), TODAY, one)).toBe(false)
  expect(canFreeze('2027-01-04', '2027-01-06', one)).toBe(true)
  expect(setFrozen(one, monday, false).frozenWeeks).toEqual([])
})

test('weeks are right when the clocks change', () => {
  expect(mondayOf('2027-01-03')).toBe('2026-12-28')
  expect(mondayOf('2027-03-29')).toBe('2027-03-29')
  expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
  expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
  expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
})
