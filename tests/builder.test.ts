import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { progressOf } from '../src/lib/activePlan'
import { benchmarkLines } from '../src/lib/benchmark'
import { blockFor, compose, draftFrom, emptyDraft, LENGTHS, move, nextCode, paceOf, toSession, totalsOf, withDose, withFoot, wrongPlace } from '../src/lib/builder'
import { buildContent, changeId, visible } from '../src/lib/content'
import { addDays } from '../src/lib/dates'
import type { Row } from '../src/lib/db'
import { placesOf, trainable } from '../src/lib/filters'
import { libraryItems } from '../src/lib/library'
import type { Session } from '../src/lib/model'
import { placesOfTest, testOf, testSession } from '../src/lib/planTest'
import type { Log } from '../src/lib/results'
import { runPlanTest, runSession, step, toLog, type Run } from '../src/lib/run'
import { benchmarkDue, didPitchOn, pickSession } from '../src/lib/today'

const row = (r: Pick<Row, 'id' | 'kind' | 'data'>, removed = false): Row => ({ ...r, removed, changedAt: '', waiting: 0 })
const rows = libraryItems(JSON.parse(readFileSync('data/library.json', 'utf8'))).map((r) => row(r))
const content = buildContent(rows)
const pace = paceOf(content)
const exercise = (code: string) => content.exercise.get(code)!
const own = (s: Session, removed = false) => row({ id: `own/session/${s.code}`, kind: 'session', data: s }, removed)
const START = Date.parse('2026-12-28T10:00:00Z')

/** Goes through a whole session with the same result in every set. */
function doAll(run: Run, result: number, id = 'x'): Log {
  let at = START
  while (run.phase !== 'finish') {
    if (run.phase === 'ready') run = step(run, { do: 'play', now: (at += 1000) })
    if (run.phase === 'countdown') run = step(run, { do: 'go', now: (at += 3000) })
    if (run.phase === 'work') run = step(run, { do: 'done', now: (at += 30_000) })
    if (run.phase === 'result') run = step(run, { do: 'result', value: result, now: (at += 1000) })
    if (run.phase === 'rest') run = step(run, { do: 'skipRest', now: (at += 1000) })
  }
  return { ...toLog(run, content.exercise, false), id, removed: false }
}

test('the guessed time of a block is close to what the library plans for it', () => {
  const far = [...content.session.values()].flatMap((s) =>
    s.blocks.filter((b) => b.dosage?.sets).map((b) => Math.abs(withDose(b, b.dosage!, pace).minutes - b.minutes))
  )
  expect(far.filter((n) => n > 2).length / far.length).toBeLessThan(0.05)
})

test('an exercise starts with its own dose, and the feet and the time follow when it is changed', () => {
  const block = blockFor(exercise('M1'), pace)
  expect(block.dosage).toMatchObject({ sets: 3, reps: 10, perFoot: { left: 20, right: 10 } })
  expect(block).toMatchObject({ setPlan: ['left', 'right', 'left'], scoreKind: 'clean_of' })
  const more = withDose(block, { ...block.dosage!, sets: 5 }, pace)
  expect(more.setPlan).toEqual(['left', 'right', 'left', 'left', 'right'])
  expect(more.dosage!.perFoot).toEqual({ left: 30, right: 20 })
  expect(more.minutes).toBeGreaterThan(block.minutes)
  expect(withFoot(more, 0, 'both').dosage!.perFoot).toEqual({ left: 25, right: 25 })
  expect(withDose(block, { ...block.dosage!, reps: null, seconds: 45 }, pace).dosage!.perFoot).toBeNull()
  expect(move([0, 1, 2, 3], 3, 1)).toEqual([0, 3, 1, 2])
})

test('every exercise in the library can be put in a session and run', () => {
  for (const e of visible(content.exercise)) {
    const surface = placesOf(e.surface)[0]
    const draft = { ...emptyDraft(surface), name: 'Mine', blocks: [...emptyDraft().blocks, blockFor(e, pace)] }
    expect(wrongPlace(draft, content), e.code).toEqual([])
    const session = toSession(draft, 'OWN1', content)
    expect(session.minutes, e.code).toBeGreaterThan(5)
    const log = doAll(runSession(session, content.exercise, 'whole', 'x', START), 1)
    expect(log.sets, e.code).toHaveLength(session.blocks[1].dosage!.sets!)
  }
})

test('place, equipment, kind and level come from the exercises', () => {
  const draft = { ...emptyDraft('wall'), name: ' Mine ', blocks: [...emptyDraft().blocks, blockFor(exercise('V1'), pace), blockFor(exercise('N5'), pace)] }
  expect(wrongPlace(draft, content).map((e) => e.code)).toEqual(['N5'])
  const session = toSession({ ...draft, blocks: draft.blocks.slice(0, 2) }, 'OWN1', content)
  expect(session).toMatchObject({ name: 'Mine', type: 'mini', surface: 'wall', equipment: { wall: true }, focus: content.skill.get(exercise('V1').skills.primary!)!.name })
  const n5 = exercise('N5')
  expect(totalsOf({ blocks: [blockFor(n5, pace)], surface: 'turf' }, content).headers).toBe(n5.dosage.sets! * n5.dosage.reps! * n5.limits.headersPerRep)
})

test('a copy is a new session, and a code is never used twice', () => {
  const ft1 = content.session.get('FT1')!
  expect(draftFrom(ft1, true)).toMatchObject({ code: null, blocks: ft1.blocks })
  expect(draftFrom(ft1, false).code).toBe('FT1')
  expect(nextCode(content)).toBe('OWN1')
  const mine = toSession(draftFrom(ft1, true), 'OWN1', content)
  const with2 = buildContent([...rows, own(mine), own({ ...mine, code: 'OWN2' }, true)])
  expect(with2.session.get('OWN1')).toMatchObject({ own: true, hidden: null })
  expect(with2.session.get('FT1')!.own).toBe(false)
  expect(nextCode(with2)).toBe('OWN3')
})

test('a session built from skills keeps to the time and the place, for every skill', () => {
  for (const skill of trainable(content))
    for (const place of ['turf', 'wall'] as const)
      for (const length of LENGTHS) {
        const draft = compose(content, [skill], place, length, [])
        const { minutes } = totalsOf(draft, content)
        const name = `${skill} ${place} ${length}: ${minutes} min`
        expect(minutes, name).toBeLessThanOrEqual(length)
        expect(wrongPlace(draft, content), name).toEqual([])
        expect(new Set(draft.blocks.map((b) => b.exerciseCode)).size, name).toBe(draft.blocks.length)
      }
  const two = compose(content, ['receiving', 'passing'], 'turf', 40, [])
  expect(totalsOf(two, content).minutes).toBeGreaterThan(33)
  expect(totalsOf(two, content).skills).toEqual(expect.arrayContaining(['receiving', 'passing']))
  // Among equally good exercises, what was just done waits.
  const done = [{ removed: false, startedAt: '2026-12-28', sets: two.blocks.slice(1).map((b) => ({ exerciseCode: b.exerciseCode, skipped: false })) }] as Log[]
  const codes = (d: typeof two) => d.blocks.map((b) => b.exerciseCode)
  expect(codes(compose(content, ['receiving', 'passing'], 'turf', 40, done))).not.toEqual(codes(two))
})

test('an own session that is too long is not suggested when there are 25 minutes', () => {
  const mine = { ...toSession(draftFrom(content.session.get('FT1')!, true), 'OWN1', content), difficulty: 1 as const }
  const answers = { body: 'fresh', matchTomorrow: false, heavyYesterday: false, pitchOpen: false, minutes: 25 } as const
  const others = visible(content.session).filter((s) => s.type === 'tunnel').map((s) => row({ id: changeId('session', s.code), kind: 'own_change', data: { hidden: { at: '', why: null } } }))
  const only = (minutes: number) => buildContent([...rows, ...others, own({ ...mine, minutes })])
  expect(pickSession('tunnel', answers, only(38), [], null)).toBeNull()
  expect(pickSession('tunnel', answers, only(28), [], null)).toMatchObject({ session: { code: 'OWN1' }, short: false })
  expect(pickSession('tunnel', { ...answers, minutes: 40 }, only(38), [], null)).toMatchObject({ session: { code: 'OWN1' } })
})

test('the test of every plan can be done, and is compared before and after', () => {
  for (const plan of visible(content.plan)) {
    const places = placesOfTest(plan, content)
    expect(places.length, plan.code).toBeGreaterThan(0)
    const run = (when: 'before' | 'after') => {
      const session = testSession(plan, content)
      return session
        ? { ...runSession(session, content.exercise, 'whole', when, START), planTest: { plan: plan.code, when } }
        : runPlanTest(plan, when, places[0], content.exercise, when, START)
    }
    const startedAt = '2026-12-28T00:00:00Z'
    const progress = progressOf(plan, startedAt, [], content, START)
    expect(testOf(progress, startedAt, [], content), plan.code).toMatchObject({ due: 'before', lines: [] })
    const before = doAll(run('before'), 1, 'before')
    const after = doAll(run('after'), 2, 'after')
    expect(testOf(progress, startedAt, [before], content), plan.code).toMatchObject({ due: null })
    expect(testOf({ ...progress, finished: true }, startedAt, [before], content).due, plan.code).toBe('after')
    const both = testOf({ ...progress, finished: true }, startedAt, [after, before], content)
    expect(both.due, plan.code).toBeNull()
    expect(both.lines.length, plan.code).toBeGreaterThan(0)
    for (const line of both.lines) expect(line.better, `${plan.code} ${line.name}`).toBe(line.before!.measure !== 'time')
    // A test from an earlier time with the same plan does not count.
    expect(testOf(progress, '2027-01-01T00:00:00Z', [before], content).due).toBe('before')
  }
})

const bench = content.session.get('TEST')!
const done = (days: number, result: number, version: 'whole' | 'wall' = 'whole', session: Session = bench): Log => ({
  ...doAll(runSession(session, content.exercise, version, 'x', START), result, `${days}${version}`),
  startedAt: `${addDays('2026-12-01', days)}T12:00:00.000Z`
})

test('the benchmark is compared with the time before, and the wall tests only with each other', () => {
  const wall = runSession(bench, content.exercise, 'wall', 'x', START)
  expect(wall).toMatchObject({ surface: 'wall', shortVersion: true, plannedMinutes: 16 })
  expect([...new Set(wall.sets.map((s) => s.blockIndex))]).toEqual([0, 1, 2])

  const logs = [done(9, 9, 'wall'), done(8, 3), done(4, 4), done(0, 2)]
  const lines = benchmarkLines(bench, logs)
  const speed = lines.filter((l) => l.latest.measure === 'count' && l.latest.foot === 'left')
  expect(speed.map((l) => [l.latest.value, l.before?.value, l.first?.value, l.better])).toEqual([[9, undefined, undefined, null], [3, 4, 2, false]])
  expect(lines.find((l) => l.latest.measure === 'time')).toMatchObject({ better: true })
})

test('own distances are shown and saved, and results from other distances are not compared', () => {
  const moved = buildContent([...rows, row({ id: changeId('session', 'TEST'), kind: 'own_change', data: { distances: { 7: 'Left 15 m, right 25 m' } } })]).session.get('TEST')!
  expect(moved.blocks[7].distance).toBe('Left 15 m, right 25 m')
  expect(bench.blocks[7].distance).not.toBe('Left 15 m, right 25 m')
  const lines = benchmarkLines(moved, [done(8, 3, 'whole', moved), done(0, 2)])
  expect(lines.filter((l) => l.moved).map((l) => l.latest.exerciseCode)).toEqual(['L13', 'L13'])
  expect(lines.filter((l) => l.moved).every((l) => l.better === null)).toBe(true)
  expect(lines.filter((l) => !l.moved && l.better !== null).length).toBeGreaterThan(5)
})

test('only the wall tests is neither a pitch session nor the whole benchmark', () => {
  const day = addDays('2026-12-01', 9)
  expect(didPitchOn(day, [done(9, 1, 'wall')])).toBe(false)
  expect(didPitchOn(day, [done(9, 1)])).toBe(true)
  expect(benchmarkDue(day, content, [done(9, 1, 'wall')])).toMatchObject({ weeks: 'never' })
  expect(benchmarkDue(day, content, [done(9, 1)])).toBeNull()
})

test('a benchmark with a skipped set is not compared with a whole one', () => {
  const part = done(8, 1)
  const at = part.sets.findIndex((s) => s.exerciseCode === 'M7')
  part.sets[at] = { ...part.sets[at], skipped: true, result: null }
  const m7 = benchmarkLines(bench, [part, done(0, 2)]).find((l) => l.latest.exerciseCode === 'M7')!
  expect(m7).toMatchObject({ before: null, better: null })
})

test('weeks that are over in a plan still show what was done', () => {
  const plan = visible(content.plan).find((p) => p.lengthWeeks >= 2 && p.weeks[0].must.length > 1)!
  const logs = plan.weeks[0].must.map((code, i) => ({ ...done(i, 1), id: code, sessionCode: code, startedAt: `${addDays('2026-12-01', i)}T12:00:00.000Z` }))
  const progress = progressOf(plan, '2026-11-30T00:00:00Z', logs, content, Date.parse('2026-12-20T12:00:00Z'))
  expect(progress.week).toBe(1)
  expect(progress.weeks[0].filter((s) => s.must).every((s) => s.doneBy)).toBe(true)
  expect(progress.weeks[1].some((s) => s.doneBy)).toBe(false)
})

test('a plan from an older library, without blocks for its test, can not start it', () => {
  const plan = visible(content.plan).find((p) => p.test.blocks)!
  expect(placesOfTest({ ...plan, test: { ...plan.test, blocks: undefined } }, content)).toEqual([])
})
